import test from 'node:test';
import assert from 'node:assert/strict';
import type { TripPlan } from '../types/tourism';
import {
  buildDirectionsUrlForPoint,
  buildMultiStopDirectionsUrl,
  buildRouteRequestKey,
  buildTripMapCandidates,
  classifyMapsLoadError,
  extractRestaurantMentions,
  formatDayLabel,
  formatDuration,
  isValidLatLng,
  resolveCatalogCoordinates,
  selectRouteWaypoints,
  type ResolvedTripMapMarker,
} from './tripMapUtils';

const SAMPLE_TRIP: TripPlan = {
  id: 'trip_jaipur_1',
  userId: 'user_1',
  title: 'Royal Jaipur Weekend',
  startingPoint: 'New Delhi, Delhi',
  endingPoint: 'Jaipur, Rajasthan',
  days: 2,
  travellers: 2,
  startDate: '2026-12-20',
  transportationPreference: 'Car Rental',
  selectedDestinationIds: [],
  budgetPerPerson: 6000,
  totalBudget: 12000,
  realisticMinimumEstimate: 10000,
  budgetBreakdown: {
    transportation: 3000,
    food: 2500,
    accommodation: 4000,
    localTravel: 1500,
    other: 1000,
  },
  itinerary: [
    {
      day: 1,
      title: 'Amber & Pink City Icons',
      places: ['Amber Fort', 'Hawa Mahal', 'City Palace Jaipur'],
      timings: '9:00 AM - 7:00 PM',
      distanceKm: 28,
      transportSuggestion: 'Car Rental',
      estimatedExpenseInr: 5500,
      highlights: 'Explore hilltop fort and pink sandstone palaces.',
      foodAndRestaurants: 'Lunch at Laxmi Misthan Bhandar, dinner at Chokhi Dhani Restaurant',
    },
    {
      day: 2,
      title: 'Observatory & Forts',
      places: ['Hawa Mahal', 'Jantar Mantar', 'Nahargarh Fort'],
      timings: '9:00 AM - 6:30 PM',
      distanceKm: 22,
      transportSuggestion: 'Auto-rickshaw',
      estimatedExpenseInr: 4500,
      highlights: 'Solar instruments and sunset fortress views.',
      foodAndRestaurants: 'Try traditional local vegetarian street food',
    },
  ],
  recommendedHotels: [
    {
      name: 'Pearl Palace Heritage',
      area: 'Hathroi Fort',
      approxPricePerNight: '₹3,200/night',
      type: 'Heritage Hotel',
    },
  ],
  aiNotes: 'Carry water and start early.',
  status: 'planned',
};

test('isValidLatLng rejects invalid, NaN, out-of-bounds, and null-island coords', () => {
  assert.equal(isValidLatLng(26.9124, 75.7873), true);
  assert.equal(isValidLatLng(0, 0), false);
  assert.equal(isValidLatLng(95, 75), false);
  assert.equal(isValidLatLng(26, 200), false);
  assert.equal(isValidLatLng(NaN, 75), false);
  assert.equal(isValidLatLng('26.9', 75), false);
});

test('resolveCatalogCoordinates matches known places and returns null for unknown ones (no fake India center)', () => {
  const delhi = resolveCatalogCoordinates('New Delhi, Delhi');
  assert.ok(delhi);
  assert.ok(isValidLatLng(delhi.lat, delhi.lng));

  const unknown = resolveCatalogCoordinates('Totally Fictional Landmark XYZ 999');
  assert.equal(unknown, null);
});

test('extractRestaurantMentions pulls explicit eateries and skips generic food prose', () => {
  const mentions = extractRestaurantMentions(
    'Lunch at Laxmi Misthan Bhandar, dinner at Chokhi Dhani Restaurant'
  );
  assert.ok(mentions.length >= 1);
  assert.ok(mentions.some((m) => /Laxmi Misthan Bhandar/i.test(m)));

  const generic = extractRestaurantMentions('Try traditional local vegetarian street food');
  assert.equal(generic.length, 0);
});

test('buildTripMapCandidates includes origin, destination, day-merged attractions, hotels, and restaurants', () => {
  const candidates = buildTripMapCandidates(SAMPLE_TRIP);

  const origin = candidates.find((c) => c.category === 'origin');
  const dest = candidates.find((c) => c.category === 'destination');
  const hawa = candidates.find((c) => c.name === 'Hawa Mahal');
  const hotel = candidates.find((c) => c.category === 'hotel');
  const rest = candidates.find((c) => c.category === 'restaurant');

  assert.ok(origin);
  assert.ok(dest);
  assert.ok(hawa);
  assert.deepEqual(hawa.dayNumbers, [1, 2]);
  assert.ok(hotel);
  assert.equal(hotel.name, 'Pearl Palace Heritage');
  assert.ok(rest);
});

test('selectRouteWaypoints filters cleanly by selected day and deduplicates identical coordinates', () => {
  const markers: ResolvedTripMapMarker[] = [
    {
      id: 'origin',
      name: 'New Delhi',
      category: 'origin',
      position: { lat: 28.6139, lng: 77.209 },
      locationLabel: 'Delhi',
      description: 'Origin',
      dayNumbers: [],
      googleMapsUrl: 'https://www.google.com/maps/',
      source: 'catalog',
    },
    {
      id: 'a1',
      name: 'Amber Fort',
      category: 'attraction',
      position: { lat: 26.9855, lng: 75.8513 },
      locationLabel: 'Jaipur',
      description: 'Fort',
      dayNumbers: [1],
      googleMapsUrl: 'https://www.google.com/maps/',
      source: 'google_places',
    },
    {
      id: 'a2',
      name: 'Hawa Mahal',
      category: 'attraction',
      position: { lat: 26.9239, lng: 75.8267 },
      locationLabel: 'Jaipur',
      description: 'Palace',
      dayNumbers: [1, 2],
      googleMapsUrl: 'https://www.google.com/maps/',
      source: 'google_places',
    },
    {
      id: 'a3',
      name: 'Hawa Mahal Duplicate',
      category: 'saved_stop',
      position: { lat: 26.9239, lng: 75.8267 },
      locationLabel: 'Jaipur',
      description: 'Dup',
      dayNumbers: [],
      googleMapsUrl: 'https://www.google.com/maps/',
      source: 'catalog',
    },
    {
      id: 'dest',
      name: 'Jaipur',
      category: 'destination',
      position: { lat: 26.9124, lng: 75.7873 },
      locationLabel: 'Jaipur',
      description: 'Dest',
      dayNumbers: [],
      googleMapsUrl: 'https://www.google.com/maps/',
      source: 'catalog',
    },
  ];

  const day1 = selectRouteWaypoints(markers, 1);
  assert.deepEqual(
    day1.map((m) => m.name),
    ['Amber Fort', 'Hawa Mahal']
  );

  const fullTrip = selectRouteWaypoints(markers, null);
  assert.equal(fullTrip.length, 4); // Duplicate coord dropped
  assert.ok(buildRouteRequestKey(fullTrip, 'DRIVING').startsWith('DRIVING::'));
});

test('URL builders generate valid Google Maps directions URLs', () => {
  const single = buildDirectionsUrlForPoint({ lat: 26.9239, lng: 75.8267 }, { lat: 28.6139, lng: 77.209 });
  assert.ok(single.startsWith('https://www.google.com/maps/dir/?'));
  assert.ok(single.includes('origin=28.613900%2C77.209000'));
  assert.ok(single.includes('destination=26.923900%2C75.826700'));

  const multi = buildMultiStopDirectionsUrl(
    [
      { name: 'Delhi', position: { lat: 28.6139, lng: 77.209 } },
      { name: 'Amber Fort', position: { lat: 26.9855, lng: 75.8513 } },
      { name: 'Jaipur', position: { lat: 26.9124, lng: 75.7873 } },
    ],
    'DRIVING'
  );
  assert.ok(multi.includes('waypoints='));
  assert.ok(multi.includes('travelmode=driving'));
});

test('formatting and error classification helpers return clear outputs', () => {
  assert.equal(formatDayLabel([2, 1, 2]), 'Days 1, 2');
  assert.equal(formatDayLabel([3]), 'Day 3');
  assert.equal(formatDayLabel([]), '');
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatDuration(120), '2h');
  assert.equal(formatDuration(135), '2h 15m');

  assert.equal(classifyMapsLoadError('', false).kind, 'missing_key');
  assert.equal(classifyMapsLoadError('BillingNotEnabledMapError', true).kind, 'billing');
  assert.equal(classifyMapsLoadError('OverQuotaMapError', true).kind, 'quota_exceeded');
  assert.equal(classifyMapsLoadError('ApiNotActivatedMapError', true).kind, 'api_disabled');
  assert.equal(classifyMapsLoadError('InvalidKeyMapError', true).kind, 'auth_failure');
});
