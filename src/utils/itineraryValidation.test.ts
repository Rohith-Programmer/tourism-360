import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeIsoDateOffset,
  extractJsonObject,
  parseJsonResponseSafely,
  validateAndNormalizeDayItem,
  validateAndNormalizeItineraryResponse,
} from './itineraryValidation';

function makeDay(day: number, expense = 3000) {
  return {
    day,
    date: '',
    title: `Day ${day} Heritage Walk`,
    morning: '08:30 AM - 12:00 PM: Visit fort (Entry: INR 50)',
    afternoon: '01:00 PM - 04:30 PM: Local museum and lunch',
    evening: '05:00 PM - 08:00 PM: Sunset market walk',
    foodAndRestaurants: 'Local thali at heritage bazaar',
    openingHoursAndDuration: '09:00 AM - 05:30 PM (3 hrs)',
    estimatedTravelTime: '1 hr 30 mins',
    places: ['Amber Fort', 'City Palace'],
    timings: '08:30 AM - 08:00 PM',
    distanceKm: 28,
    transportSuggestion: 'Train + local auto',
    estimatedExpenseInr: expense,
    highlights: 'Architectural highlights and local craft market',
  };
}

test('computeIsoDateOffset adds UTC days accurately', () => {
  assert.equal(computeIsoDateOffset('2027-01-02', 0), '2027-01-02');
  assert.equal(computeIsoDateOffset('2027-01-02', 2), '2027-01-04');
  assert.equal(computeIsoDateOffset('invalid', 1), '');
});

test('extractJsonObject parses plain and markdown-fenced JSON', () => {
  assert.deepEqual(extractJsonObject('{"ok":true}'), { ok: true });
  assert.deepEqual(extractJsonObject('```json\n{"ok":true,"n":2}\n```'), { ok: true, n: 2 });
  assert.deepEqual(extractJsonObject('Result: {"ok":true} end'), { ok: true });
});

test('extractJsonObject rejects HTML responses clearly', () => {
  assert.throws(
    () => extractJsonObject('<!doctype html><html><body>Error</body></html>'),
    /HTML response/i
  );
  assert.throws(() => extractJsonObject(''), /empty response/i);
});

test('validateAndNormalizeItineraryResponse validates days, dates, and total expenses', () => {
  const result = validateAndNormalizeItineraryResponse(
    {
      itinerary: [makeDay(1, 3200), makeDay(2, 4100), makeDay(3, 2700)],
      aiNotes: 'Realistic budget tips.',
      weatherAndSafetyAlerts: 'Carry water.',
      recommendedHotels: [
        { name: 'Hotel Pearl', area: 'MI Road', approxPricePerNight: 'INR 2500-3500', type: 'Heritage' },
      ],
      alternatives: [{ name: 'Bundi', state: 'Rajasthan', reason: 'Quiet stepwells' }],
    },
    3,
    '2027-01-02'
  );

  assert.equal(result.itinerary.length, 3);
  assert.equal(result.itinerary[0].date, '2027-01-02');
  assert.equal(result.itinerary[2].date, '2027-01-04');
  assert.equal(result.totalEstimatedExpenseInr, 10000);
  assert.equal(result.requestedDays, 3);
  assert.equal(result.recommendedHotels.length, 1);
  assert.equal(result.alternatives.length, 1);
});

test('validateAndNormalizeItineraryResponse rejects incomplete day counts', () => {
  assert.throws(
    () =>
      validateAndNormalizeItineraryResponse(
        {
          itinerary: [makeDay(1), makeDay(2)],
        },
        3,
        '2027-01-02'
      ),
    /missing Day 3 of 3/i
  );
});

test('validateAndNormalizeItineraryResponse rejects empty itinerary', () => {
  assert.throws(
    () => validateAndNormalizeItineraryResponse({ itinerary: [] }, 2, '2027-01-02'),
    /did not contain any days/i
  );
});

test('validateAndNormalizeDayItem enforces day number and fallback date', () => {
  const item = validateAndNormalizeDayItem(makeDay(9, 2500), 2, '2027-01-03');
  assert.equal(item.day, 2);
  assert.equal(item.date, '2027-01-03');
  assert.equal(item.estimatedExpenseInr, 2500);
});

test('parseJsonResponseSafely converts HTML response into friendly error instead of SyntaxError', async () => {
  const htmlResp = new Response('<!doctype html><html><head></head><body>Not found</body></html>', {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
  const parsedHtml = await parseJsonResponseSafely(htmlResp);
  assert.equal(parsedHtml.data, null);
  assert.match(parsedHtml.errorText || '', /HTML page instead of JSON/i);

  const gatewayResp = new Response('<!doctype html><html><body>504 Gateway Timeout</body></html>', {
    status: 504,
    headers: { 'content-type': 'text/html' },
  });
  const parsedGateway = await parseJsonResponseSafely(gatewayResp);
  assert.equal(parsedGateway.data, null);
  assert.match(parsedGateway.errorText || '', /timed out|unavailable/i);

  const jsonResp = new Response(JSON.stringify({ itinerary: [1, 2] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
  const parsedJson = await parseJsonResponseSafely(jsonResp);
  assert.equal(parsedJson.errorText, null);
  assert.deepEqual(parsedJson.data, { itinerary: [1, 2] });
});
