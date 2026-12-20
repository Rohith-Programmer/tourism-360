import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStarterTripFromExperience,
  buildTripPayloadForFirestore,
  formatFriendlyFirestoreError,
  mergeExperienceIntoTrip,
  removeExperienceFromTrip,
  resolveExperienceMetadata,
  sortTripsByMostRecent,
  stripUndefinedDeep,
} from './tripPersistence';
import type { TripPlan } from '../types/tourism';

test('resolveExperienceMetadata resolves Hidden India and Community Empowerment items cleanly', () => {
  const hidden = resolveExperienceMetadata('hi-temple-ramappa');
  assert.ok(hidden);
  assert.equal(hidden.pillar, 'Hidden India');
  assert.equal(hidden.state, 'Telangana');
  assert.ok(hidden.name.length > 0);
  assert.ok(hidden.location.length > 0);
  assert.ok(hidden.description.length > 0);
  assert.ok(hidden.category.length > 0);

  const community = resolveExperienceMetadata('ce-ap-etikoppaka');
  assert.ok(community);
  assert.equal(community.pillar, 'Culture & Community Empowerment');
  assert.equal(community.state, 'Andhra Pradesh');
  assert.ok(community.googleMapsUrl?.includes('google.com/maps'));

  assert.equal(resolveExperienceMetadata('non-existent-id'), null);
});

test('mergeExperienceIntoTrip adds new item and prevents duplicates', () => {
  const hidden = resolveExperienceMetadata('hi-temple-ramappa')!;
  const community = resolveExperienceMetadata('ce-ap-etikoppaka')!;

  const first = mergeExperienceIntoTrip(
    { selectedDestinationIds: [hidden.id], savedExperiences: [hidden] },
    community
  );
  assert.equal(first.updated, true);
  assert.equal(first.duplicate, false);
  assert.equal(first.limitReached, false);
  assert.deepEqual(first.selectedDestinationIds, [hidden.id, community.id]);
  assert.equal(first.savedExperiences.length, 2);

  // Adding the same item again must NOT create duplicates
  const dup = mergeExperienceIntoTrip(
    {
      selectedDestinationIds: first.selectedDestinationIds,
      savedExperiences: first.savedExperiences,
    },
    community
  );
  assert.equal(dup.updated, false);
  assert.equal(dup.duplicate, true);
  assert.equal(dup.selectedDestinationIds.length, 2);
  assert.equal(dup.savedExperiences.length, 2);
});

test('mergeExperienceIntoTrip rejects when max 30 stops reached', () => {
  const ids = Array.from({ length: 30 }, (_, i) => `stop-${i}`);
  const community = resolveExperienceMetadata('ce-ap-etikoppaka')!;
  const result = mergeExperienceIntoTrip({ selectedDestinationIds: ids }, community);
  assert.equal(result.updated, false);
  assert.equal(result.limitReached, true);
});

test('removeExperienceFromTrip removes id and metadata consistently', () => {
  const hidden = resolveExperienceMetadata('hi-temple-ramappa')!;
  const community = resolveExperienceMetadata('ce-ap-etikoppaka')!;
  const res = removeExperienceFromTrip(
    { selectedDestinationIds: [hidden.id, community.id], savedExperiences: [hidden, community] },
    hidden.id
  );
  assert.equal(res.changed, true);
  assert.deepEqual(res.selectedDestinationIds, [community.id]);
  assert.deepEqual(res.savedExperiences.map((e) => e.id), [community.id]);
});

test('stripUndefinedDeep removes undefined keys recursively without touching plain values', () => {
  const cleaned = stripUndefinedDeep({
    a: 1,
    b: undefined,
    nested: { c: 'ok', d: undefined, list: [{ x: 1, y: undefined }] },
  });
  assert.deepEqual(cleaned, {
    a: 1,
    nested: { c: 'ok', list: [{ x: 1 }] },
  });
});

test('buildTripPayloadForFirestore enforces Firestore rule constraints and integers', () => {
  const payload = buildTripPayloadForFirestore({
    id: 'trip_test_1',
    userId: 'user_abc_123',
    title: 'Jaipur Weekend',
    startingPoint: 'New Delhi',
    endingPoint: 'Jaipur',
    days: 3.7,
    travellers: 2.2,
    startDate: '2027-01-05',
    transportationPreference: 'Train',
    selectedDestinationIds: ['hi-temple-ramappa', 'hi-temple-ramappa'],
    budgetPerPerson: Number.NaN,
    totalBudget: 12000,
    realisticMinimumEstimate: -500,
    budgetBreakdown: {
      transportation: 3000,
      food: 2500,
      accommodation: 4000,
      localTravel: 1500,
      other: Number.NaN,
    },
    itinerary: [
      {
        day: 1,
        title: 'Arrival',
        places: ['Jaipur'],
        timings: '09:00 AM - 06:00 PM',
        distanceKm: 20,
        transportSuggestion: 'Train',
        estimatedExpenseInr: 4000,
        highlights: 'Old city walk',
        morning: undefined,
      },
    ],
    aiNotes: 'Note',
  });

  assert.equal(payload.days, 4);
  assert.equal(payload.travellers, 2);
  assert.equal(payload.budgetPerPerson, 6000);
  assert.equal(payload.realisticMinimumEstimate, 0);
  assert.equal(payload.budgetBreakdown.other, 0);
  assert.deepEqual(payload.selectedDestinationIds, ['hi-temple-ramappa']);
  assert.equal(payload.savedExperiences?.length, 1);
  assert.equal('morning' in payload.itinerary[0], false);
});

test('buildStarterTripFromExperience produces valid TripPlan with experience persisted', () => {
  const community = resolveExperienceMetadata('ce-ap-etikoppaka')!;
  const starter = buildStarterTripFromExperience('user_123', community, 'en', 'trip_starter_1');
  assert.equal(starter.id, 'trip_starter_1');
  assert.equal(starter.userId, 'user_123');
  assert.deepEqual(starter.selectedDestinationIds, [community.id]);
  assert.equal(starter.savedExperiences?.[0].name, community.name);
  assert.equal(starter.status, 'planned');
});

test('sortTripsByMostRecent orders newly updated trips ahead of older curated trips', () => {
  const base: Omit<TripPlan, 'id' | 'updatedAt'> = {
    userId: 'u1',
    title: 'Trip',
    startingPoint: 'A',
    endingPoint: 'B',
    days: 2,
    travellers: 2,
    startDate: '2027-01-01',
    transportationPreference: 'Train',
    selectedDestinationIds: [],
    budgetPerPerson: 1000,
    totalBudget: 2000,
    realisticMinimumEstimate: 2000,
    budgetBreakdown: { transportation: 0, food: 0, accommodation: 0, localTravel: 0, other: 0 },
    itinerary: [],
    aiNotes: '',
    status: 'planned',
  };
  const sorted = sortTripsByMostRecent([
    { ...base, id: 'trip_hidden_community_curated_v1', updatedAt: { seconds: 1000 } },
    { ...base, id: 'trip_1797000000001', updatedAt: { seconds: 2000 } },
  ]);
  assert.equal(sorted[0].id, 'trip_1797000000001');
});

test('formatFriendlyFirestoreError maps common Firestore errors clearly', () => {
  assert.match(formatFriendlyFirestoreError(new Error('Missing or insufficient permissions.')), /permission/i);
  assert.match(formatFriendlyFirestoreError(new Error('Quota exceeded')), /quota/i);
  assert.match(formatFriendlyFirestoreError(new Error('Client is offline')), /internet connection/i);
});
