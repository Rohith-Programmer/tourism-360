import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEmergencyContactPayload,
  buildEmergencyShareMessage,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsFacilitySearchLinks,
  buildGoogleMapsLocationUrl,
  buildLocationSharePayload,
  buildSmsHref,
  buildWhatsAppHref,
  computeDistanceKm,
  describeWmoWeatherCode,
  detectUrgentSafetyQuery,
  isValidCoordinates,
  resolveDestinationCoordinates,
  sanitizeExternalUrl,
  sortEmergencyContacts,
  validateEmergencyContactInput,
} from './safetyUtils';

test('isValidCoordinates enforces strict numeric bounds', () => {
  assert.equal(isValidCoordinates(28.6139, 77.209), true);
  assert.equal(isValidCoordinates(-90, 180), true);
  assert.equal(isValidCoordinates(91, 77.2), false);
  assert.equal(isValidCoordinates(28.6, 181), false);
  assert.equal(isValidCoordinates(NaN, 77.2), false);
  assert.equal(isValidCoordinates('28.6', '77.2'), false);
});

test('buildGoogleMapsLocationUrl builds exact Maps link only for valid coordinates', () => {
  assert.equal(
    buildGoogleMapsLocationUrl(28.6139, 77.209),
    'https://www.google.com/maps/search/?api=1&query=28.613900,77.209000'
  );
  assert.equal(buildGoogleMapsLocationUrl(200, 77.209), null);
  assert.equal(buildGoogleMapsLocationUrl(null, undefined), null);
});

test('buildGoogleMapsDirectionsUrl includes origin when provided', () => {
  assert.equal(
    buildGoogleMapsDirectionsUrl(19.076, 72.8777, 19.05, 72.85),
    'https://www.google.com/maps/dir/?api=1&origin=19.050000,72.850000&destination=19.076000,72.877700'
  );
  assert.equal(
    buildGoogleMapsDirectionsUrl(19.076, 72.8777),
    'https://www.google.com/maps/dir/?api=1&destination=19.076000,72.877700'
  );
});

test('buildGoogleMapsFacilitySearchLinks returns all 4 emergency categories', () => {
  const links = buildGoogleMapsFacilitySearchLinks(17.385, 78.4867);
  assert.equal(links.length, 4);
  assert.deepEqual(
    links.map((l) => l.category),
    ['hospital', 'police', 'medical_clinic', 'pharmacy']
  );
  assert.ok(links.every((l) => l.url.startsWith('https://www.google.com/maps/search/?api=1&query=')));
});

test('computeDistanceKm calculates accurate haversine distance', () => {
  assert.equal(computeDistanceKm(28.6139, 77.209, 28.6139, 77.209), 0);
  // Delhi to Jaipur ~235-245 km straight-line
  const dist = computeDistanceKm(28.6139, 77.209, 26.9124, 75.7873);
  assert.ok(dist > 220 && dist < 260, `Expected ~238 km, got ${dist}`);
});

test('validateEmergencyContactInput validates fields and blocks unsafe phone strings', () => {
  const badPhone = validateEmergencyContactInput({
    name: 'Asha',
    phone: 'javascript:alert(1)',
    relationship: 'Sister',
  });
  assert.equal(badPhone.valid, false);

  const missingName = validateEmergencyContactInput({
    name: '  ',
    phone: '+91 98765 43210',
    relationship: 'Friend',
  });
  assert.equal(missingName.valid, false);

  const good = validateEmergencyContactInput({
    name: '  Ravi Kumar  ',
    phone: '+91 98765 43210',
    relationship: 'Brother',
    isPrimary: true,
    notes: 'Speaks Telugu & English',
  });
  assert.equal(good.valid, true);
  assert.equal(good.sanitized?.name, 'Ravi Kumar');
  assert.equal(good.sanitized?.isPrimary, true);
});

test('buildEmergencyContactPayload and buildLocationSharePayload strip undefined fields', () => {
  const contact = buildEmergencyContactPayload({
    id: 'contact_1',
    userId: 'user_abc',
    name: 'Meera',
    phone: '+91 90000 12345',
    relationship: 'Mother',
    isPrimary: true,
    notes: undefined,
  });
  assert.equal('notes' in contact, false);

  const share = buildLocationSharePayload({
    id: 'share_1',
    userId: 'user_abc',
    latitude: 12.9716,
    longitude: 77.5946,
    accuracyMeters: 25.4,
    sharedWithContactIds: ['contact_1', 'contact_1', 'bad id with spaces'],
  });
  assert.equal(share.status, 'active');
  assert.deepEqual(share.sharedWithContactIds, ['contact_1']);
  assert.equal(share.accuracyMeters, 25);
  assert.ok(share.mapsUrl?.startsWith('https://www.google.com/maps/'));
  assert.equal('manualLocationText' in share, false);
});

test('buildEmergencyShareMessage, sms, and whatsapp links format cleanly', () => {
  const msg = buildEmergencyShareMessage({
    latitude: 13.0827,
    longitude: 80.2707,
    userName: 'Ananya',
    isSos: true,
  });
  assert.ok(msg.includes('SOS'));
  assert.ok(msg.includes('https://www.google.com/maps/search/?api=1&query=13.082700,80.270700'));
  assert.ok(msg.includes('112'));
  assert.ok(msg.includes('108'));

  assert.ok(buildSmsHref(['+91 98765 43210'], msg).startsWith('sms:+919876543210?body='));
  assert.ok(buildWhatsAppHref('+91 98765 43210', msg).startsWith('https://wa.me/919876543210?text='));
});

test('sortEmergencyContacts places primary contacts first', () => {
  const sorted = sortEmergencyContacts([
    { id: '2', userId: 'u', name: 'Zara', phone: '12345', relationship: 'Friend', isPrimary: false },
    { id: '1', userId: 'u', name: 'Bob', phone: '12345', relationship: 'Brother', isPrimary: true },
    { id: '3', userId: 'u', name: 'Asha', phone: '12345', relationship: 'Host', isPrimary: false },
  ]);
  assert.deepEqual(
    sorted.map((c) => c.id),
    ['1', '3', '2']
  );
});

test('weather decoding, urgency detection, destination lookup, and URL sanitization work properly', () => {
  const storm = describeWmoWeatherCode(95);
  assert.equal(storm.isSevere, true);
  assert.ok(storm.advisory && storm.advisory.length > 0);

  const clear = describeWmoWeatherCode(0);
  assert.equal(clear.isSevere, false);

  assert.equal(detectUrgentSafetyQuery('My friend has severe chest pain and needs help'), true);
  assert.equal(detectUrgentSafetyQuery('What are common taxi tips in Jaipur?'), false);

  const jaipur = resolveDestinationCoordinates('Jaipur');
  assert.ok(jaipur && jaipur.lat > 26 && jaipur.lat < 28);

  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('https://sachet.ndma.gov.in/'), 'https://sachet.ndma.gov.in/');
});
