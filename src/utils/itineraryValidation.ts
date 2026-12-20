import type { DayItineraryItem, RecommendedHotel } from '../types/tourism';

export interface ItineraryAlternative {
  name: string;
  state: string;
  reason: string;
}

export interface ValidatedItineraryResponse {
  itinerary: DayItineraryItem[];
  aiNotes: string;
  weatherAndSafetyAlerts: string;
  recommendedHotels: RecommendedHotel[];
  alternatives: ItineraryAlternative[];
  totalEstimatedExpenseInr: number;
  requestedDays: number;
}

export function computeIsoDateOffset(startDateStr: string | undefined, offsetDays: number): string {
  if (!startDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(startDateStr.trim())) {
    return '';
  }
  const dt = new Date(`${startDateStr.trim()}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return '';
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return dt.toISOString().split('T')[0];
}

function asTrimmedString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function asFiniteNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.round(value));
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9.-]/g, '');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      return Math.max(0, Math.round(parsed));
    }
  }
  return fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => asTrimmedString(entry))
    .filter((entry) => entry.length > 0);
}

/**
 * Extracts a JSON object from raw model output, rejecting HTML responses
 * and gracefully handling optional markdown code fences.
 */
export function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    throw new Error('The AI service returned an empty response. Please try again.');
  }
  if (/^<!doctype\s|^<html[\s>]/i.test(trimmed)) {
    throw new Error('Received an unexpected HTML response instead of JSON from the server.');
  }

  // Strip optional ```json ... ``` fences
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    throw new Error('AI response JSON must be an object.');
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = candidate.slice(firstBrace, lastBrace + 1);
      const parsed = JSON.parse(sliced);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    }
    throw new Error('The AI response was not valid JSON. Please try generating again.');
  }
}

export function normalizeDayItem(
  raw: unknown,
  fallbackDayNumber: number,
  startDate?: string
): DayItineraryItem {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const dayNum = asFiniteNumber(obj.day, fallbackDayNumber) || fallbackDayNumber;
  const computedDate = computeIsoDateOffset(startDate, dayNum - 1);
  const rawDate = asTrimmedString(obj.date);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : computedDate;

  const title = asTrimmedString(obj.title);
  if (!title) {
    throw new Error(`Day ${dayNum} in the generated itinerary is missing a title.`);
  }

  const places = asStringArray(obj.places);
  const morning = asTrimmedString(obj.morning);
  const afternoon = asTrimmedString(obj.afternoon);
  const evening = asTrimmedString(obj.evening);

  if (!morning && !afternoon && !evening && places.length === 0) {
    throw new Error(`Day ${dayNum} in the generated itinerary is incomplete.`);
  }

  return {
    day: dayNum,
    date,
    title,
    morning,
    afternoon,
    evening,
    foodAndRestaurants: asTrimmedString(obj.foodAndRestaurants),
    openingHoursAndDuration: asTrimmedString(obj.openingHoursAndDuration),
    estimatedTravelTime: asTrimmedString(obj.estimatedTravelTime),
    places,
    timings: asTrimmedString(obj.timings, '08:30 AM - 08:00 PM'),
    distanceKm: asFiniteNumber(obj.distanceKm, 0),
    transportSuggestion: asTrimmedString(obj.transportSuggestion),
    estimatedExpenseInr: asFiniteNumber(obj.estimatedExpenseInr, 0),
    highlights: asTrimmedString(obj.highlights),
  };
}

export function validateAndNormalizeDayItem(
  raw: unknown,
  expectedDayNumber: number,
  fallbackDate?: string
): DayItineraryItem {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const normalized = normalizeDayItem(obj, expectedDayNumber);
  return {
    ...normalized,
    day: expectedDayNumber,
    date: normalized.date || fallbackDate || '',
  };
}

export function validateAndNormalizeItineraryResponse(
  raw: unknown,
  requestedDays: number,
  startDate?: string
): ValidatedItineraryResponse {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid itinerary response format from server.');
  }

  const obj = raw as Record<string, unknown>;
  const safeRequestedDays = Math.min(Math.max(Math.round(Number(requestedDays) || 1), 1), 14);

  if (!Array.isArray(obj.itinerary) || obj.itinerary.length === 0) {
    throw new Error('The generated itinerary did not contain any days. Please try again.');
  }

  const normalizedDays: DayItineraryItem[] = obj.itinerary.map((item, idx) =>
    normalizeDayItem(item, idx + 1, startDate)
  );

  // Deduplicate and order by day number (falling back to array order when day numbers are missing/duplicate)
  const seenDays = new Set<number>();
  const uniqueDays: DayItineraryItem[] = [];
  for (let i = 0; i < normalizedDays.length; i++) {
    const entry = normalizedDays[i];
    const targetDay = seenDays.has(entry.day) || entry.day < 1 ? i + 1 : entry.day;
    seenDays.add(targetDay);
    uniqueDays.push({
      ...entry,
      day: targetDay,
      date: entry.date || computeIsoDateOffset(startDate, targetDay - 1),
    });
  }

  uniqueDays.sort((a, b) => a.day - b.day);

  // Ensure every requested day 1..safeRequestedDays is present
  const presentDayNumbers = new Set(uniqueDays.map((d) => d.day));
  const missingDays: number[] = [];
  for (let d = 1; d <= safeRequestedDays; d++) {
    if (!presentDayNumbers.has(d)) {
      missingDays.push(d);
    }
  }

  if (missingDays.length > 0) {
    throw new Error(
      `The AI response was incomplete (missing Day ${missingDays.join(', ')} of ${safeRequestedDays}). Please try again.`
    );
  }

  const finalDays = uniqueDays.slice(0, safeRequestedDays);

  const recommendedHotels: RecommendedHotel[] = Array.isArray(obj.recommendedHotels)
    ? obj.recommendedHotels
        .map((h) => {
          const item = h && typeof h === 'object' ? (h as Record<string, unknown>) : {};
          const name = asTrimmedString(item.name);
          if (!name) return null;
          const hotel: RecommendedHotel = {
            name,
            area: asTrimmedString(item.area),
            approxPricePerNight: asTrimmedString(item.approxPricePerNight),
            type: asTrimmedString(item.type, 'Hotel'),
          };
          const rating = asTrimmedString(item.rating);
          if (rating) hotel.rating = rating;
          return hotel;
        })
        .filter((h): h is RecommendedHotel => h !== null)
        .slice(0, 6)
    : [];

  const alternatives: ItineraryAlternative[] = Array.isArray(obj.alternatives)
    ? obj.alternatives
        .map((a) => {
          const item = a && typeof a === 'object' ? (a as Record<string, unknown>) : {};
          const name = asTrimmedString(item.name);
          if (!name) return null;
          return {
            name,
            state: asTrimmedString(item.state),
            reason: asTrimmedString(item.reason),
          };
        })
        .filter((a): a is ItineraryAlternative => a !== null)
        .slice(0, 6)
    : [];

  const totalEstimatedExpenseInr = finalDays.reduce(
    (sum, day) => sum + (Number.isFinite(day.estimatedExpenseInr) ? day.estimatedExpenseInr : 0),
    0
  );

  return {
    itinerary: finalDays,
    aiNotes: asTrimmedString(obj.aiNotes),
    weatherAndSafetyAlerts: asTrimmedString(obj.weatherAndSafetyAlerts),
    recommendedHotels,
    alternatives,
    totalEstimatedExpenseInr,
    requestedDays: safeRequestedDays,
  };
}

/**
 * Safely parses a fetch Response as JSON, turning HTML error pages or
 * gateway timeouts into readable error messages instead of SyntaxError.
 */
export async function parseJsonResponseSafely(
  response: Response
): Promise<{ data: Record<string, unknown> | null; errorText: string | null }> {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawText = await response.text();
  const trimmed = rawText.trim();

  if (!trimmed) {
    return {
      data: null,
      errorText: `Empty response received from server (HTTP ${response.status}).`,
    };
  }

  const looksLikeHtml =
    contentType.includes('text/html') || /^<!doctype\s|^<html[\s>]/i.test(trimmed);

  if (looksLikeHtml) {
    return {
      data: null,
      errorText:
        response.status === 504 || response.status === 502 || response.status === 503
          ? `The server timed out or was temporarily unavailable (HTTP ${response.status}). Please try again.`
          : `The API endpoint returned an HTML page instead of JSON (HTTP ${response.status}). Please ensure the backend server is running and handling /api routes.`,
    };
  }

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { data: parsed as Record<string, unknown>, errorText: null };
    }
    return {
      data: null,
      errorText: 'Unexpected response structure received from the server.',
    };
  } catch {
    return {
      data: null,
      errorText: `Invalid JSON response received from the server (HTTP ${response.status}). Please try again.`,
    };
  }
}
