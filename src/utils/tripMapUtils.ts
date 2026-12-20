import { COMMUNITY_INITIATIVES } from '../data/communityEmpowerment';
import { POPULAR_DESTINATIONS } from '../data/destinations';
import { HIDDEN_INDIA_CULTURE } from '../data/hiddenIndia';
import { HIDDEN_INDIA_PLACES } from '../data/hiddenIndiaPlaces';
import { INDIAN_STATES_AND_UTS } from '../data/indianStates';
import type { TripPlan } from '../types/tourism';

export type MapPinCategory =
  | 'origin'
  | 'destination'
  | 'saved_stop'
  | 'attraction'
  | 'hotel'
  | 'restaurant';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface TripMapCandidate {
  id: string;
  name: string;
  category: MapPinCategory;
  /** Query string used for Places API (New) Text Search if coordinates are missing. */
  searchQuery: string;
  /** Human-readable location/context string before Google Places resolution. */
  locationHint: string;
  description: string;
  /** All itinerary day numbers associated with this place (empty for trip-level pins). */
  dayNumbers: number[];
  /** Verified coordinates from the catalog if already known; undefined means resolve via Places API. */
  coordinates?: LatLngPoint;
  coordinateSource?: 'catalog';
  googleMapsUrl?: string;
  priceHint?: string;
  /** Lower number = resolved earlier when capping automatic Places lookups. */
  priority: number;
}

export interface ResolvedTripMapMarker {
  id: string;
  name: string;
  category: MapPinCategory;
  position: LatLngPoint;
  locationLabel: string;
  description: string;
  dayNumbers: number[];
  googleMapsUrl: string;
  rating?: number | null;
  priceHint?: string;
  source: 'catalog' | 'google_places';
}

export type MapsErrorKind =
  | 'missing_key'
  | 'auth_failure'
  | 'api_disabled'
  | 'quota_exceeded'
  | 'billing'
  | 'network_or_load'
  | 'timeout';

export interface MapsErrorDiagnosis {
  kind: MapsErrorKind;
  title: string;
  message: string;
  actionHint: string;
}

/**
 * Validates that lat/lng are finite numbers within WGS84 bounds and not the null-island placeholder (0, 0).
 */
export function isValidLatLng(lat: unknown, lng: unknown): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001) return false;
  return true;
}

export function normalizePlaceKey(value: string): string {
  return (value || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function sanitizeMapsExternalUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function buildPlaceSearchUrl(query: string): string {
  const clean = (query || '').trim() || 'India';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean)}`;
}

export function buildDirectionsUrlForPoint(
  destination: LatLngPoint | string,
  origin?: LatLngPoint | string | null
): string {
  const params = new URLSearchParams({ api: '1' });
  if (origin) {
    if (typeof origin === 'string' && origin.trim()) {
      params.set('origin', origin.trim());
    } else if (typeof origin === 'object' && isValidLatLng(origin.lat, origin.lng)) {
      params.set('origin', `${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}`);
    }
  }
  if (typeof destination === 'string') {
    params.set('destination', destination.trim() || 'India');
  } else if (isValidLatLng(destination.lat, destination.lng)) {
    params.set('destination', `${destination.lat.toFixed(6)},${destination.lng.toFixed(6)}`);
  } else {
    return 'https://www.google.com/maps/';
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildMultiStopDirectionsUrl(
  stops: Array<{ position?: LatLngPoint; searchQuery?: string; name: string }>,
  travelMode?: 'DRIVING' | 'TWO_WHEELER' | 'TRANSIT' | 'WALKING'
): string {
  if (stops.length === 0) return 'https://www.google.com/maps/';

  const formatStop = (s: { position?: LatLngPoint; searchQuery?: string; name: string }) => {
    if (s.position && isValidLatLng(s.position.lat, s.position.lng)) {
      return `${s.position.lat.toFixed(6)},${s.position.lng.toFixed(6)}`;
    }
    return (s.searchQuery || s.name).trim();
  };

  if (stops.length === 1) {
    return buildDirectionsUrlForPoint(formatStop(stops[0]));
  }

  const origin = formatStop(stops[0]);
  const destination = formatStop(stops[stops.length - 1]);
  const intermediates = stops.slice(1, -1).slice(0, 9).map(formatStop);

  const params = new URLSearchParams({
    api: '1',
    origin,
    destination,
  });
  if (intermediates.length > 0) {
    params.set('waypoints', intermediates.join('|'));
  }
  if (travelMode === 'WALKING') params.set('travelmode', 'walking');
  else if (travelMode === 'TRANSIT') params.set('travelmode', 'transit');
  else if (travelMode === 'TWO_WHEELER') params.set('travelmode', 'two-wheeler');
  else if (travelMode === 'DRIVING') params.set('travelmode', 'driving');

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/**
 * Looks up verified coordinates from the app's curated destination/state catalogs.
 * Returns null when no genuine match exists — never falls back to a fake center-of-India pin.
 */
export function resolveCatalogCoordinates(placeText: string): LatLngPoint | null {
  const q = normalizePlaceKey(placeText);
  if (!q) return null;

  // 1. Exact/strong match against Popular Destinations
  const destMatch = POPULAR_DESTINATIONS.find((d) => {
    const name = normalizePlaceKey(d.name);
    const city = normalizePlaceKey(d.city);
    const loc = normalizePlaceKey(d.location);
    return (
      (name.length >= 3 && (q === name || q.includes(name) || name.includes(q))) ||
      (city.length >= 3 && (q === city || q.includes(city))) ||
      (loc.length >= 4 && q.includes(loc))
    );
  });
  if (destMatch && isValidLatLng(destMatch.coordinates.lat, destMatch.coordinates.lng)) {
    return { lat: destMatch.coordinates.lat, lng: destMatch.coordinates.lng };
  }

  // 2. Hidden India places that explicitly carry verified coordinates
  const hiddenMatch = HIDDEN_INDIA_PLACES.find((p) => {
    if (!p.coordinates || !isValidLatLng(p.coordinates.lat, p.coordinates.lng)) return false;
    const name = normalizePlaceKey(p.name);
    return name.length >= 4 && (q === name || q.includes(name));
  });
  if (hiddenMatch?.coordinates) {
    return { lat: hiddenMatch.coordinates.lat, lng: hiddenMatch.coordinates.lng };
  }

  // 3. State capitals / state names (only when input genuinely names that capital or state)
  const stateMatch = INDIAN_STATES_AND_UTS.find((s) => {
    const capital = normalizePlaceKey(s.capital);
    const stateName = normalizePlaceKey(s.name);
    return (
      (capital.length >= 3 && q.includes(capital)) ||
      (stateName.length >= 4 && q === stateName)
    );
  });
  if (stateMatch && isValidLatLng(stateMatch.coordinates.lat, stateMatch.coordinates.lng)) {
    return { lat: stateMatch.coordinates.lat, lng: stateMatch.coordinates.lng };
  }

  return null;
}

/**
 * Extracts explicit short restaurant/cafe/eatery names from a day's foodAndRestaurants note.
 * Avoids emitting generic prose sentences as bogus map searches.
 */
export function extractRestaurantMentions(text?: string): string[] {
  if (!text || typeof text !== 'string') return [];
  const trimmed = text.trim();
  if (!trimmed) return [];

  // Split by common separators and keep concise venue-like fragments
  const rawParts = trimmed
    .split(/[\n;|•]+|(?:\s+and\s+)/i)
    .flatMap((chunk) => chunk.split(','))
    .map((s) =>
      s
        .replace(/^(breakfast|lunch|dinner|snacks?|try|visit|eat at|dine at|lunch at|dinner at|breakfast at|meal at|food)\s*[:\-–]?\s*/i, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/[.!?]+$/g, '')
        .trim()
    )
    .filter(Boolean);

  const venueKeywordRe =
    /\b(restaurant|cafe|café|dhaba|kitchen|bhojanalaya|bhojnalaya|bhavan|bhawan|sweets|sweet shop|misthan|bhandar|bakery|halwai|house|palace|hotel|mess|tiffins?|tiffin|darbar|mahal|lassi|chaat|chai|paratha|biryani|bistro|eatery|canteen|garden)\b/i;
  const genericSkipRe =
    /^(local|traditional|authentic|street food|vegetarian|non-veg|veg|home-?cooked|regional|seasonal|south indian|north indian|breakfast|lunch|dinner|snacks?|tea|coffee|fresh|budget|mid-range|meals?)\b/i;

  const seen = new Set<string>();
  const results: string[] = [];

  for (const part of rawParts) {
    if (part.length < 4 || part.length > 56) continue;
    const words = part.split(/\s+/);
    if (words.length > 7) continue;
    if (genericSkipRe.test(part) && !venueKeywordRe.test(part)) continue;
    // Require either a venue keyword or Title-Cased proper noun style (at least 2 capitalized words)
    const capWords = words.filter((w) => /^[A-Z][a-z'’\-]+/.test(w)).length;
    if (!venueKeywordRe.test(part) && capWords < 2) continue;

    const key = normalizePlaceKey(part);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    results.push(part);
    if (results.length >= 2) break;
  }

  return results;
}

function shortenText(text: string | undefined, maxLen = 150): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function getCatalogEntryById(id: string): {
  name: string;
  location: string;
  state: string;
  description: string;
  category: string;
  coordinates?: LatLngPoint;
  googleMapsUrl?: string;
} | null {
  const pop = POPULAR_DESTINATIONS.find((d) => d.id === id);
  if (pop) {
    return {
      name: pop.name,
      location: pop.location,
      state: pop.state,
      description: pop.description,
      category: pop.category,
      coordinates: isValidLatLng(pop.coordinates.lat, pop.coordinates.lng)
        ? { lat: pop.coordinates.lat, lng: pop.coordinates.lng }
        : undefined,
      googleMapsUrl: pop.googleMapsUrl,
    };
  }

  const hidden = HIDDEN_INDIA_PLACES.find((p) => p.id === id);
  if (hidden) {
    return {
      name: hidden.name,
      location: hidden.location,
      state: hidden.state,
      description: hidden.description,
      category: hidden.subcategory,
      coordinates:
        hidden.coordinates && isValidLatLng(hidden.coordinates.lat, hidden.coordinates.lng)
          ? { lat: hidden.coordinates.lat, lng: hidden.coordinates.lng }
          : undefined,
      googleMapsUrl: hidden.googleMapsUrl,
    };
  }

  const community = COMMUNITY_INITIATIVES.find((c) => c.id === id);
  if (community) {
    return {
      name: community.name,
      location: community.location,
      state: community.state,
      description: community.description,
      category: community.category,
      googleMapsUrl: buildPlaceSearchUrl(`${community.name} ${community.location} ${community.state}`),
    };
  }

  const culture = HIDDEN_INDIA_CULTURE.find((h) => h.id === id);
  if (culture) {
    return {
      name: culture.title,
      location: culture.location,
      state: culture.state,
      description: culture.description,
      category: culture.category,
      googleMapsUrl: buildPlaceSearchUrl(`${culture.title} ${culture.location} ${culture.state}`),
    };
  }

  return null;
}

/**
 * Builds an ordered, deduplicated list of real map candidates from a TripPlan:
 * origin, destination, saved stops, day-wise itinerary attractions, recommended hotels,
 * and explicit dining mentions.
 */
export function buildTripMapCandidates(trip: TripPlan): TripMapCandidate[] {
  const candidates: TripMapCandidate[] = [];
  const byNormalizedName: Record<string, TripMapCandidate> = {};

  const destinationContext = (trip.endingPoint || '').trim() || 'India';

  const addOrMerge = (candidate: TripMapCandidate) => {
    const key = normalizePlaceKey(candidate.name);
    if (!key) return;
    const existing = byNormalizedName[key];
    if (existing) {
      for (const d of candidate.dayNumbers) {
        if (!existing.dayNumbers.includes(d)) {
          existing.dayNumbers.push(d);
        }
      }
      existing.dayNumbers.sort((a, b) => a - b);
      if (!existing.coordinates && candidate.coordinates) {
        existing.coordinates = candidate.coordinates;
        existing.coordinateSource = candidate.coordinateSource;
      }
      if (!existing.description && candidate.description) {
        existing.description = candidate.description;
      }
      if (!existing.priceHint && candidate.priceHint) {
        existing.priceHint = candidate.priceHint;
      }
      if (candidate.priority < existing.priority) {
        existing.priority = candidate.priority;
      }
      return;
    }
    byNormalizedName[key] = candidate;
    candidates.push(candidate);
  };

  // 1. Origin
  if (trip.startingPoint?.trim()) {
    const originText = trip.startingPoint.trim();
    const coords = resolveCatalogCoordinates(originText);
    addOrMerge({
      id: 'origin',
      name: originText,
      category: 'origin',
      searchQuery: `${originText}, India`,
      locationHint: originText,
      description: 'Trip starting point',
      dayNumbers: [],
      coordinates: coords ?? undefined,
      coordinateSource: coords ? 'catalog' : undefined,
      googleMapsUrl: buildPlaceSearchUrl(`${originText}, India`),
      priority: 1,
    });
  }

  // 2. Saved stops / experiences from Popular Destinations, Hidden India, Community Empowerment
  const savedById: Record<string, NonNullable<TripPlan['savedExperiences']>[number]> = {};
  for (const exp of trip.savedExperiences || []) {
    if (exp?.id) savedById[exp.id] = exp;
  }

  const allStopIds = Array.from(
    new Set([
      ...(trip.selectedDestinationIds || []),
      ...Object.keys(savedById),
    ])
  );

  for (const id of allStopIds) {
    const catalog = getCatalogEntryById(id);
    const saved = savedById[id];
    const name = saved?.name || catalog?.name;
    if (!name) continue;
    const loc = saved?.location || catalog?.location || '';
    const state = saved?.state || catalog?.state || '';
    const locHint = [loc, state].filter(Boolean).join(', ') || destinationContext;
    const coords = catalog?.coordinates;
    addOrMerge({
      id: `stop-${id}`,
      name,
      category: 'saved_stop',
      searchQuery: `${name}, ${locHint}, India`,
      locationHint: locHint,
      description: shortenText(saved?.description || catalog?.description || saved?.category || catalog?.category),
      dayNumbers: [],
      coordinates: coords,
      coordinateSource: coords ? 'catalog' : undefined,
      googleMapsUrl:
        sanitizeMapsExternalUrl(saved?.googleMapsUrl) ||
        sanitizeMapsExternalUrl(catalog?.googleMapsUrl) ||
        buildPlaceSearchUrl(`${name} ${locHint}`),
      priceHint: saved?.estimatedPrice,
      priority: 2,
    });
  }

  // 3. Day-wise itinerary attractions
  for (const day of trip.itinerary || []) {
    const dayNum = Number(day.day) || 0;
    const daySummary = shortenText(day.highlights || day.title || day.timings, 140);
    for (let i = 0; i < (day.places || []).length; i++) {
      const rawPlace = (day.places[i] || '').trim();
      if (!rawPlace) continue;
      // Only reuse catalog coordinates if the place matches a known destination/hidden place closely
      const exactCatalog = POPULAR_DESTINATIONS.find(
        (d) => normalizePlaceKey(d.name) === normalizePlaceKey(rawPlace)
      );
      const exactHidden = HIDDEN_INDIA_PLACES.find(
        (p) =>
          p.coordinates &&
          isValidLatLng(p.coordinates.lat, p.coordinates.lng) &&
          normalizePlaceKey(p.name) === normalizePlaceKey(rawPlace)
      );
      const coords = exactCatalog?.coordinates
        ? { lat: exactCatalog.coordinates.lat, lng: exactCatalog.coordinates.lng }
        : exactHidden?.coordinates
          ? { lat: exactHidden.coordinates.lat, lng: exactHidden.coordinates.lng }
          : undefined;

      addOrMerge({
        id: `day-${dayNum}-place-${i}`,
        name: rawPlace,
        category: 'attraction',
        searchQuery: `${rawPlace}, ${destinationContext}, India`,
        locationHint: destinationContext,
        description: daySummary || `Planned stop for Day ${dayNum}`,
        dayNumbers: dayNum > 0 ? [dayNum] : [],
        coordinates: coords,
        coordinateSource: coords ? 'catalog' : undefined,
        googleMapsUrl: buildPlaceSearchUrl(`${rawPlace} ${destinationContext}`),
        priority: 3 + Math.min(dayNum, 10) * 0.05,
      });
    }
  }

  // 4. Primary destination (endingPoint)
  if (trip.endingPoint?.trim()) {
    const destText = trip.endingPoint.trim();
    const coords = resolveCatalogCoordinates(destText);
    const sameAsOrigin =
      trip.startingPoint && normalizePlaceKey(trip.startingPoint) === normalizePlaceKey(destText);
    if (!sameAsOrigin) {
      addOrMerge({
        id: 'destination',
        name: destText,
        category: 'destination',
        searchQuery: `${destText}, India`,
        locationHint: destText,
        description: 'Primary trip destination',
        dayNumbers: [],
        coordinates: coords ?? undefined,
        coordinateSource: coords ? 'catalog' : undefined,
        googleMapsUrl: buildPlaceSearchUrl(`${destText}, India`),
        priority: 1.5,
      });
    }
  }

  // 5. Recommended hotels
  for (let i = 0; i < (trip.recommendedHotels || []).length; i++) {
    const h = trip.recommendedHotels?.[i];
    if (!h?.name?.trim()) continue;
    const areaText = (h.area || '').trim();
    const locHint = areaText ? `${areaText}, ${destinationContext}` : destinationContext;
    addOrMerge({
      id: `hotel-${i}`,
      name: h.name.trim(),
      category: 'hotel',
      searchQuery: `${h.name.trim()}, ${locHint}, India`,
      locationHint: locHint,
      description: shortenText([h.type, h.approxPricePerNight].filter(Boolean).join(' · ')),
      dayNumbers: [],
      googleMapsUrl: buildPlaceSearchUrl(`${h.name.trim()} ${locHint}`),
      priceHint: h.approxPricePerNight,
      priority: 5,
    });
  }

  // 6. Explicit restaurant / eatery mentions from itinerary days
  for (const day of trip.itinerary || []) {
    const dayNum = Number(day.day) || 0;
    const mentions = extractRestaurantMentions(day.foodAndRestaurants);
    for (let i = 0; i < mentions.length; i++) {
      const restName = mentions[i];
      addOrMerge({
        id: `rest-${dayNum}-${i}`,
        name: restName,
        category: 'restaurant',
        searchQuery: `${restName}, ${destinationContext}, India`,
        locationHint: destinationContext,
        description: shortenText(`Suggested dining for Day ${dayNum}`),
        dayNumbers: dayNum > 0 ? [dayNum] : [],
        googleMapsUrl: buildPlaceSearchUrl(`${restName} ${destinationContext}`),
        priority: 6,
      });
    }
  }

  return candidates;
}

/**
 * Selects ordered route waypoints for either the full trip or a specific selected day.
 * Capped to respect Google Routes API waypoint limits (origin + destination + up to 23 intermediates).
 */
export function selectRouteWaypoints(
  markers: ResolvedTripMapMarker[],
  selectedDay: number | null
): ResolvedTripMapMarker[] {
  if (markers.length === 0) return [];

  if (selectedDay !== null) {
    const dayMarkers = markers.filter(
      (m) =>
        m.dayNumbers.includes(selectedDay) &&
        (m.category === 'attraction' || m.category === 'restaurant' || m.category === 'saved_stop')
    );
    if (dayMarkers.length >= 2) {
      return dayMarkers.slice(0, 25);
    }
    if (dayMarkers.length === 1) {
      const anchor =
        markers.find((m) => m.category === 'destination') ||
        markers.find((m) => m.category === 'origin');
      if (anchor && anchor.id !== dayMarkers[0].id) {
        return [anchor, dayMarkers[0]];
      }
      return dayMarkers;
    }
  }

  const origin = markers.find((m) => m.category === 'origin');
  const destination = markers.find((m) => m.category === 'destination');
  const stops = markers.filter(
    (m) => m.category === 'saved_stop' || m.category === 'attraction'
  );

  // Deduplicate waypoints that share nearly identical coordinates so Routes API draws a clean path
  const ordered: ResolvedTripMapMarker[] = [];
  const pushUniqueCoord = (m: ResolvedTripMapMarker | undefined) => {
    if (!m) return;
    const isDup = ordered.some(
      (existing) =>
        Math.abs(existing.position.lat - m.position.lat) < 0.0005 &&
        Math.abs(existing.position.lng - m.position.lng) < 0.0005
    );
    if (!isDup) ordered.push(m);
  };

  pushUniqueCoord(origin);
  for (const s of stops) {
    if (ordered.length >= 24) break;
    pushUniqueCoord(s);
  }
  pushUniqueCoord(destination);

  return ordered.slice(0, 25);
}

export function buildRouteRequestKey(
  waypoints: ResolvedTripMapMarker[],
  travelMode: string
): string {
  if (waypoints.length < 2) return '';
  const coords = waypoints
    .map((w) => `${w.position.lat.toFixed(4)},${w.position.lng.toFixed(4)}`)
    .join('|');
  return `${travelMode}::${coords}`;
}

export function formatDayLabel(dayNumbers: number[]): string {
  if (dayNumbers.length === 0) return '';
  const sorted = Array.from(new Set(dayNumbers)).sort((a, b) => a - b);
  if (sorted.length === 1) return `Day ${sorted[0]}`;
  return `Days ${sorted.join(', ')}`;
}

export function formatDuration(durationMinutes: number): string {
  const mins = Math.max(0, Math.round(durationMinutes));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function classifyMapsLoadError(rawMessage: string, hasApiKey: boolean): MapsErrorDiagnosis {
  if (!hasApiKey) {
    return {
      kind: 'missing_key',
      title: 'Google Maps API key not configured',
      message:
        'No Google Maps Platform API key is currently loaded for this app, so the interactive map cannot render.',
      actionHint:
        'Configure VITE_GOOGLE_MAPS_API_KEY (or GOOGLE_MAPS_API_KEY) with Maps JavaScript API, Places API (New), and Routes API enabled, then refresh.',
    };
  }

  const msg = (rawMessage || '').toLowerCase();

  if (msg.includes('overquota') || msg.includes('quota') || msg.includes('resource_exhausted') || msg.includes('over_query_limit')) {
    return {
      kind: 'quota_exceeded',
      title: 'Google Maps quota limit reached',
      message:
        'The configured Google Maps API key has hit its request quota for now.',
      actionHint:
        'Wait for the quota to reset or upgrade billing/quotas in Google Cloud Console. You can still open directions directly in Google Maps below.',
    };
  }

  if (msg.includes('billingnotenabled')) {
    return {
      kind: 'billing',
      title: 'Billing not enabled on Google Cloud project',
      message:
        'Google Maps Platform requires an active billing account linked to the project owning this API key.',
      actionHint:
        'Enable billing in Google Cloud Console and reload the page.',
    };
  }

  if (
    msg.includes('apinotactivated') ||
    msg.includes('legacyapinotf') ||
    msg.includes('maps javascript api') ||
    msg.includes('permission_denied') ||
    msg.includes('not authorized')
  ) {
    return {
      kind: 'api_disabled',
      title: 'Required Google Maps API not enabled or restricted',
      message:
        'The API key does not currently have permission to use one or more required Google Maps Platform APIs (Maps JavaScript API, Places API (New), or Routes API).',
      actionHint:
        'Verify API enablement and HTTP referrer restrictions in Google Cloud Console.',
    };
  }

  if (msg.includes('auth') || msg.includes('invalidkey') || msg.includes('referer') || msg.includes('referrer')) {
    return {
      kind: 'auth_failure',
      title: 'Google Maps authentication failed',
      message:
        'The API key was rejected (invalid key, billing issue, or current website domain not allowed by key referrer restrictions).',
      actionHint:
        'Check VITE_GOOGLE_MAPS_API_KEY and verify your app domain is allowed in HTTP referrer restrictions.',
    };
  }

  if (msg.includes('timeout')) {
    return {
      kind: 'timeout',
      title: 'Google Maps took too long to load',
      message:
        'The map script did not finish initializing in time. A network firewall, ad blocker, or slow connection may be blocking maps.googleapis.com.',
      actionHint:
        'Check your connection or browser extensions, then retry. External Google Maps links remain available below.',
    };
  }

  return {
    kind: 'network_or_load',
    title: 'Unable to load Google Maps',
    message:
      rawMessage?.trim() ||
      'An unexpected error prevented the interactive Google Map from loading.',
    actionHint:
      'Use the external Google Maps links below for navigation, or retry loading the map.',
  };
}
