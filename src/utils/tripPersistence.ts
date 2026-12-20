import { COMMUNITY_INITIATIVES } from '../data/communityEmpowerment';
import { POPULAR_DESTINATIONS } from '../data/destinations';
import { HIDDEN_INDIA_CULTURE } from '../data/hiddenIndia';
import { HIDDEN_INDIA_PLACES } from '../data/hiddenIndiaPlaces';
import type {
  BudgetBreakdown,
  DayItineraryItem,
  RecommendedHotel,
  SavedTripExperience,
  TransportMode,
  TripLanguageCode,
  TripPlan,
} from '../types/tourism';

export const MAX_SAVED_STOPS = 30;
export const FALLBACK_TRIP_COVER = '/src/assets/images/hero_india_panorama_1795249606332.jpg';

const ALLOWED_TRANSPORT_MODES: ReadonlySet<TransportMode> = new Set([
  'Public Bus',
  'Government Bus',
  'Train',
  'Local Transport',
  'Bike Rental',
  'Car Rental',
]);

const ALLOWED_LANGUAGES: ReadonlySet<TripLanguageCode> = new Set([
  'en',
  'te',
  'hi',
  'ta',
  'kn',
  'ml',
  'bn',
  'mr',
]);

const ALLOWED_STATUSES: ReadonlySet<TripPlan['status']> = new Set([
  'planned',
  'active',
  'completed',
]);

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function safeStr(value: unknown, maxLen: number, fallback = ''): string {
  const s = typeof value === 'string' ? value.trim() : fallback;
  return s.slice(0, maxLen);
}

function safeNonNegNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n));
}

function safeClampedInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function mapsSearchLink(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/**
 * Recursively strips `undefined` values from objects/arrays because Firestore
 * rejects any document containing `Unsupported field value: undefined`.
 */
export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    // Preserve non-plain objects such as Firestore FieldValue / serverTimestamp / Date
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        clean[k] = stripUndefinedDeep(v);
      }
    }
    return clean as T;
  }
  return value;
}

export function sanitizeSavedExperience(exp: SavedTripExperience): SavedTripExperience {
  const result: SavedTripExperience = {
    id: safeStr(exp.id, 128),
    name: safeStr(exp.name, 160, 'Saved Experience'),
    location: safeStr(exp.location, 200, 'India'),
    state: safeStr(exp.state, 80, 'India'),
    description: safeStr(exp.description, 400),
    category: safeStr(exp.category, 80, 'Experience'),
    pillar: exp.pillar,
  };
  if (exp.city) result.city = safeStr(exp.city, 100);
  if (exp.imagePath) result.imagePath = safeStr(exp.imagePath, 400);
  if (exp.estimatedPrice) result.estimatedPrice = safeStr(exp.estimatedPrice, 100);
  if (exp.googleMapsUrl) result.googleMapsUrl = safeStr(exp.googleMapsUrl, 400);
  return stripUndefinedDeep(result);
}

/**
 * Resolves any destination, hidden India place/culture item, or community initiative ID
 * into a sanitized SavedTripExperience record suitable for Firestore persistence.
 */
export function resolveExperienceMetadata(id: string): SavedTripExperience | null {
  const cleanId = (id || '').trim();
  if (!VALID_ID_RE.test(cleanId)) return null;

  const pop = POPULAR_DESTINATIONS.find((d) => d.id === cleanId);
  if (pop) {
    return sanitizeSavedExperience({
      id: pop.id,
      name: pop.name,
      location: pop.location,
      state: pop.state,
      city: pop.city,
      description: pop.description,
      category: pop.category,
      pillar: 'Popular Destinations',
      imagePath: pop.imagePath,
      googleMapsUrl: pop.googleMapsUrl,
    });
  }

  const hiddenPlace = HIDDEN_INDIA_PLACES.find((p) => p.id === cleanId);
  if (hiddenPlace) {
    return sanitizeSavedExperience({
      id: hiddenPlace.id,
      name: hiddenPlace.name,
      location: hiddenPlace.location,
      state: hiddenPlace.state,
      city: hiddenPlace.city,
      description: hiddenPlace.description,
      category: hiddenPlace.subcategory,
      pillar: 'Hidden India',
      imagePath: hiddenPlace.imagePath,
      googleMapsUrl: hiddenPlace.googleMapsUrl,
    });
  }

  const community = COMMUNITY_INITIATIVES.find((c) => c.id === cleanId);
  if (community) {
    return sanitizeSavedExperience({
      id: community.id,
      name: community.name,
      location: community.location,
      state: community.state,
      city: community.location,
      description: community.description,
      category: community.category,
      pillar: 'Culture & Community Empowerment',
      imagePath: community.imagePath,
      googleMapsUrl: mapsSearchLink(`${community.name} ${community.location} ${community.state}`),
    });
  }

  const hiddenCulture = HIDDEN_INDIA_CULTURE.find((h) => h.id === cleanId);
  if (hiddenCulture) {
    return sanitizeSavedExperience({
      id: hiddenCulture.id,
      name: hiddenCulture.title,
      location: hiddenCulture.location,
      state: hiddenCulture.state,
      city: hiddenCulture.location,
      description: hiddenCulture.description,
      category: hiddenCulture.category,
      pillar: 'Hidden India',
      imagePath: hiddenCulture.imagePath,
      googleMapsUrl: mapsSearchLink(`${hiddenCulture.title} ${hiddenCulture.location} ${hiddenCulture.state}`),
    });
  }

  return null;
}

export function resolveExperiencesByIds(
  ids: string[],
  existingExperiences?: SavedTripExperience[]
): SavedTripExperience[] {
  const existingMap = new Map<string, SavedTripExperience>();
  if (Array.isArray(existingExperiences)) {
    for (const exp of existingExperiences) {
      if (exp?.id && !existingMap.has(exp.id)) {
        existingMap.set(exp.id, sanitizeSavedExperience(exp));
      }
    }
  }

  const seen = new Set<string>();
  const resolved: SavedTripExperience[] = [];
  for (const rawId of ids) {
    const id = (rawId || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const fromExisting = existingMap.get(id);
    if (fromExisting) {
      resolved.push(fromExisting);
      continue;
    }
    const fromCatalog = resolveExperienceMetadata(id);
    if (fromCatalog) {
      resolved.push(fromCatalog);
    }
    if (resolved.length >= MAX_SAVED_STOPS) break;
  }
  return resolved;
}

export interface MergeExperienceResult {
  updated: boolean;
  duplicate: boolean;
  limitReached: boolean;
  selectedDestinationIds: string[];
  savedExperiences: SavedTripExperience[];
}

export function mergeExperienceIntoTrip(
  trip: Pick<TripPlan, 'selectedDestinationIds' | 'savedExperiences'>,
  experience: SavedTripExperience
): MergeExperienceResult {
  const sanitized = sanitizeSavedExperience(experience);
  const currentIds = Array.from(new Set(trip.selectedDestinationIds || []));
  const currentExps = resolveExperiencesByIds(currentIds, trip.savedExperiences);

  const idExists = currentIds.includes(sanitized.id);
  const expExists = currentExps.some((e) => e.id === sanitized.id);

  if (idExists && expExists) {
    return {
      updated: false,
      duplicate: true,
      limitReached: false,
      selectedDestinationIds: currentIds,
      savedExperiences: currentExps,
    };
  }

  if (!idExists && currentIds.length >= MAX_SAVED_STOPS) {
    return {
      updated: false,
      duplicate: false,
      limitReached: true,
      selectedDestinationIds: currentIds,
      savedExperiences: currentExps,
    };
  }

  const nextIds = idExists ? currentIds : [...currentIds, sanitized.id];
  const nextExps = expExists ? currentExps : [...currentExps, sanitized];

  return {
    updated: true,
    duplicate: idExists,
    limitReached: false,
    selectedDestinationIds: nextIds.slice(0, MAX_SAVED_STOPS),
    savedExperiences: nextExps.slice(0, MAX_SAVED_STOPS),
  };
}

export function removeExperienceFromTrip(
  trip: Pick<TripPlan, 'selectedDestinationIds' | 'savedExperiences'>,
  experienceId: string
): {
  changed: boolean;
  selectedDestinationIds: string[];
  savedExperiences: SavedTripExperience[];
} {
  const currentIds = Array.from(new Set(trip.selectedDestinationIds || []));
  const currentExps = resolveExperiencesByIds(currentIds, trip.savedExperiences);
  const nextIds = currentIds.filter((id) => id !== experienceId);
  const nextExps = currentExps.filter((exp) => exp.id !== experienceId);
  return {
    changed: nextIds.length !== currentIds.length || nextExps.length !== currentExps.length,
    selectedDestinationIds: nextIds,
    savedExperiences: nextExps,
  };
}

function getTodayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function computeEndIsoDate(startDate: string, days: number): string {
  const dt = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return startDate;
  dt.setUTCDate(dt.getUTCDate() + Math.max(1, days) - 1);
  return dt.toISOString().split('T')[0];
}

export function sanitizeBudgetBreakdown(breakdown: Partial<BudgetBreakdown> | undefined): BudgetBreakdown {
  return {
    transportation: safeNonNegNumber(breakdown?.transportation, 0),
    food: safeNonNegNumber(breakdown?.food, 0),
    accommodation: safeNonNegNumber(breakdown?.accommodation, 0),
    localTravel: safeNonNegNumber(breakdown?.localTravel, 0),
    other: safeNonNegNumber(breakdown?.other, 0),
  };
}

export function sanitizeDayItineraryItem(item: DayItineraryItem, fallbackDay: number): DayItineraryItem {
  const clean: DayItineraryItem = {
    day: safeClampedInt(item.day, 1, 60, fallbackDay),
    title: safeStr(item.title, 200, `Day ${fallbackDay}`),
    places: Array.isArray(item.places)
      ? item.places.map((p) => safeStr(p, 160)).filter(Boolean).slice(0, 20)
      : [],
    timings: safeStr(item.timings, 120, '08:00 AM – 06:30 PM'),
    distanceKm: safeNonNegNumber(item.distanceKm, 0),
    transportSuggestion: safeStr(item.transportSuggestion, 300),
    estimatedExpenseInr: safeNonNegNumber(item.estimatedExpenseInr, 0),
    highlights: safeStr(item.highlights, 1000),
  };
  if (item.date) clean.date = safeStr(item.date, 32);
  if (item.morning) clean.morning = safeStr(item.morning, 1200);
  if (item.afternoon) clean.afternoon = safeStr(item.afternoon, 1200);
  if (item.evening) clean.evening = safeStr(item.evening, 1200);
  if (item.foodAndRestaurants) clean.foodAndRestaurants = safeStr(item.foodAndRestaurants, 600);
  if (item.openingHoursAndDuration) clean.openingHoursAndDuration = safeStr(item.openingHoursAndDuration, 600);
  if (item.estimatedTravelTime) clean.estimatedTravelTime = safeStr(item.estimatedTravelTime, 120);
  return clean;
}

export function buildTripPayloadForFirestore(input: {
  id: string;
  userId: string;
  title: string;
  coverImage?: string;
  startingPoint: string;
  endingPoint: string;
  days: number;
  travellers: number;
  startDate: string;
  endDate?: string;
  transportationPreference: TransportMode;
  travelPreferences?: string[];
  selectedLanguage?: TripLanguageCode;
  selectedDestinationIds: string[];
  savedExperiences?: SavedTripExperience[];
  budgetPerPerson: number;
  totalBudget: number;
  realisticMinimumEstimate: number;
  budgetBreakdown: BudgetBreakdown;
  itinerary: DayItineraryItem[];
  aiNotes: string;
  weatherAndSafetyAlerts?: string;
  recommendedHotels?: RecommendedHotel[];
  status?: TripPlan['status'];
}): Omit<TripPlan, 'createdAt' | 'updatedAt'> {
  const safeDays = safeClampedInt(input.days, 1, 60, 1);
  const safeTravellers = safeClampedInt(input.travellers, 1, 100, 1);
  const rawStartDate = safeStr(input.startDate, 32);
  const safeStartDate = rawStartDate.length >= 4 ? rawStartDate : getTodayIso();
  const safeEndDate = safeStr(input.endDate || computeEndIsoDate(safeStartDate, safeDays), 32);
  const safeTotalBudget = safeNonNegNumber(input.totalBudget, 0);
  const safeBudgetPerPerson = safeNonNegNumber(
    input.budgetPerPerson,
    Math.round(safeTotalBudget / safeTravellers)
  );
  const safeIds = Array.from(
    new Set((input.selectedDestinationIds || []).filter((x) => typeof x === 'string' && x.trim().length > 0))
  ).slice(0, MAX_SAVED_STOPS);
  const safeExperiences = resolveExperiencesByIds(safeIds, input.savedExperiences);

  const safeTransport: TransportMode = ALLOWED_TRANSPORT_MODES.has(input.transportationPreference)
    ? input.transportationPreference
    : 'Train';
  const safeLang: TripLanguageCode =
    input.selectedLanguage && ALLOWED_LANGUAGES.has(input.selectedLanguage)
      ? input.selectedLanguage
      : 'en';
  const safeStatus: TripPlan['status'] =
    input.status && ALLOWED_STATUSES.has(input.status) ? input.status : 'planned';

  const safeHotels: RecommendedHotel[] = Array.isArray(input.recommendedHotels)
    ? input.recommendedHotels.slice(0, 6).map((h) => {
        const clean: RecommendedHotel = {
          name: safeStr(h.name, 120),
          area: safeStr(h.area, 120),
          approxPricePerNight: safeStr(h.approxPricePerNight, 80),
          type: safeStr(h.type, 60, 'Hotel'),
        };
        if (h.rating) clean.rating = safeStr(h.rating, 24);
        return clean;
      })
    : [];

  const safeItinerary = Array.isArray(input.itinerary)
    ? input.itinerary.slice(0, 60).map((item, idx) => sanitizeDayItineraryItem(item, idx + 1))
    : [];

  const payload: Omit<TripPlan, 'createdAt' | 'updatedAt'> = {
    id: safeStr(input.id, 128),
    userId: safeStr(input.userId, 128),
    title: safeStr(input.title, 160, 'India Discovery Trip'),
    coverImage: safeStr(input.coverImage || FALLBACK_TRIP_COVER, 500),
    startingPoint: safeStr(input.startingPoint, 160, 'India'),
    endingPoint: safeStr(input.endingPoint, 160, 'India'),
    days: safeDays,
    travellers: safeTravellers,
    startDate: safeStartDate,
    endDate: safeEndDate,
    transportationPreference: safeTransport,
    travelPreferences: Array.isArray(input.travelPreferences)
      ? input.travelPreferences.map((p) => safeStr(p, 40)).filter(Boolean).slice(0, 15)
      : [],
    selectedLanguage: safeLang,
    selectedDestinationIds: safeIds,
    savedExperiences: safeExperiences,
    budgetPerPerson: safeBudgetPerPerson,
    totalBudget: safeTotalBudget,
    realisticMinimumEstimate: safeNonNegNumber(input.realisticMinimumEstimate, safeTotalBudget),
    budgetBreakdown: sanitizeBudgetBreakdown(input.budgetBreakdown),
    itinerary: safeItinerary,
    aiNotes: safeStr(input.aiNotes, 4000),
    weatherAndSafetyAlerts: safeStr(input.weatherAndSafetyAlerts, 2000),
    recommendedHotels: safeHotels,
    status: safeStatus,
  };

  return stripUndefinedDeep(payload);
}

/**
 * Builds a complete TripPlan document when a user clicks Add to Trip on a
 * Hidden Culture / Community Empowerment / Destination card and has no editable
 * trip yet in My Trips.
 */
export function buildStarterTripFromExperience(
  userId: string,
  experience: SavedTripExperience,
  language: TripLanguageCode = 'en',
  tripId?: string
): Omit<TripPlan, 'createdAt' | 'updatedAt'> {
  const sanitized = sanitizeSavedExperience(experience);
  const startDateObj = new Date();
  startDateObj.setDate(startDateObj.getDate() + 14);
  const startDate = startDateObj.toISOString().split('T')[0];
  const safeId = tripId || `trip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return buildTripPayloadForFirestore({
    id: safeId,
    userId,
    title: `${sanitized.state} Cultural Discovery`,
    coverImage: sanitized.imagePath || FALLBACK_TRIP_COVER,
    startingPoint: sanitized.city || sanitized.state,
    endingPoint: `${sanitized.location}, ${sanitized.state}`,
    days: 2,
    travellers: 2,
    startDate,
    transportationPreference: 'Train',
    travelPreferences: ['Culture', 'Food'],
    selectedLanguage: language,
    selectedDestinationIds: [sanitized.id],
    savedExperiences: [sanitized],
    budgetPerPerson: 3000,
    totalBudget: 6000,
    realisticMinimumEstimate: 6000,
    budgetBreakdown: {
      transportation: 1800,
      accommodation: 2000,
      food: 1200,
      localTravel: 600,
      other: 400,
    },
    itinerary: [
      {
        day: 1,
        date: startDate,
        title: `Explore ${sanitized.name}`,
        places: [sanitized.name, sanitized.location],
        timings: '09:00 AM – 06:00 PM',
        distanceKm: 25,
        transportSuggestion: 'Local Transport',
        estimatedExpenseInr: 3000,
        highlights: sanitized.description || `Saved from ${sanitized.pillar}.`,
      },
    ],
    aiNotes: `Created automatically from your saved ${sanitized.pillar} pick: ${sanitized.name} (${sanitized.location}, ${sanitized.state}). Open Trip Planner anytime to customize dates, budget, or generate an AI itinerary.`,
    status: 'planned',
  });
}

function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === 'object') {
    const obj = ts as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof obj.toMillis === 'function') {
      try {
        return obj.toMillis();
      } catch {
        return 0;
      }
    }
    if (typeof obj.seconds === 'number') {
      return obj.seconds * 1000 + Math.round((obj.nanoseconds || 0) / 1e6);
    }
  }
  return 0;
}

/**
 * Sorts trips with most recently updated/created first so newly saved trips
 * always appear at the top of My Trips.
 */
export function sortTripsByMostRecent(trips: TripPlan[]): TripPlan[] {
  return [...trips].sort((a, b) => {
    const aTime = getTimestampMillis(a.updatedAt) || getTimestampMillis(a.createdAt);
    const bTime = getTimestampMillis(b.updatedAt) || getTimestampMillis(b.createdAt);
    if (aTime !== bTime) {
      return bTime - aTime;
    }
    return a.id < b.id ? 1 : -1;
  });
}

export function formatFriendlyFirestoreError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (/quota exceeded/i.test(raw)) {
    return 'Database write quota has been reached for today. Please try again tomorrow.';
  }
  if (/permission[-_ ]denied|missing or insufficient permissions/i.test(raw)) {
    return 'You do not have permission to save this trip. Please sign out, sign back in, and try again.';
  }
  if (/offline|unavailable|network/i.test(raw)) {
    return 'Unable to reach the database right now. Please check your internet connection and retry.';
  }
  if (/invalid data|unsupported field value/i.test(raw)) {
    return 'Some trip details were formatted incorrectly. Please check your inputs and try again.';
  }
  return 'Could not save your trip details right now. Please try again.';
}
