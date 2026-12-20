import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  extractJsonObject,
  validateAndNormalizeDayItem,
  validateAndNormalizeItineraryResponse,
} from './src/utils/itineraryValidation.ts';
import {
  VERIFIED_SAFETY_PORTALS,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsFacilitySearchLinks,
  buildGoogleMapsLocationUrl,
  computeDistanceKm,
  describeWmoWeatherCode,
  detectUrgentSafetyQuery,
  isValidCoordinates,
  resolveDestinationCoordinates,
  sanitizeExternalUrl,
} from './src/utils/safetyUtils.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT) || 3000;

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
  ta: 'Tamil (தமிழ்)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
  bn: 'Bengali (বাংলা)',
  mr: 'Marathi (मराठी)',
};

function resolveLanguageName(code?: string): string {
  if (!code || !LANGUAGE_NAMES[code]) return 'English';
  return LANGUAGE_NAMES[code];
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function computeIsoDate(startDateStr: string | undefined, offsetDays: number): string {
  if (!startDateStr) return '';
  const dt = new Date(startDateStr + 'T00:00:00');
  if (Number.isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + offsetDays);
  return dt.toISOString().split('T')[0];
}

const ITINERARY_TOTAL_TIMEOUT_MS = 52_000;
const SINGLE_ATTEMPT_TIMEOUT_MS = 32_000;

const ITINERARY_MODEL_CHAIN: Array<{ model: string; thinkingLevel: 'minimal' | 'low' }> = [
  { model: 'gemini-helium', thinkingLevel: 'minimal' },
  { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal' },
];

function isNonRetryableGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /API_KEY_INVALID|PERMISSION_DENIED|INVALID_ARGUMENT/i.test(msg);
}

function isTimeoutError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /timed?\s*out|aborted/i.test(msg);
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function createValidatedJsonWithFallback<T>(params: {
  ai: GoogleGenAI;
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  validate: (parsed: Record<string, unknown>) => T;
  totalTimeoutMs?: number;
  label: string;
}): Promise<T> {
  const deadline = Date.now() + (params.totalTimeoutMs ?? ITINERARY_TOTAL_TIMEOUT_MS);
  let lastError: unknown = null;

  for (let i = 0; i < ITINERARY_MODEL_CHAIN.length; i++) {
    const { model, thinkingLevel } = ITINERARY_MODEL_CHAIN[i];
    const remainingMs = deadline - Date.now();
    if (remainingMs < 3000) {
      break;
    }

    const attemptTimeoutMs =
      i === ITINERARY_MODEL_CHAIN.length - 1
        ? remainingMs
        : Math.min(SINGLE_ATTEMPT_TIMEOUT_MS, remainingMs - 5000);

    try {
      const interaction = await withTimeout(
        params.ai.interactions.create({
          model,
          store: false,
          system_instruction: params.systemInstruction,
          input: params.input,
          generation_config: {
            thinking_level: thinkingLevel,
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: params.schema,
          },
        }),
        Math.max(5000, attemptTimeoutMs),
        `${params.label} (${model})`
      );

      const rawText = (interaction.output_text || '').trim();
      const parsed = extractJsonObject(rawText);
      return params.validate(parsed);
    } catch (err) {
      lastError = err;
      console.warn(`[${params.label}] Model ${model} failed:`, err instanceof Error ? err.message : err);
      if (isNonRetryableGeminiError(err)) {
        break;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`${params.label} failed to produce a valid itinerary within the time limit.`);
}

const DAY_ITINERARY_SCHEMA = {
  type: 'object',
  properties: {
    day: { type: 'integer' },
    date: { type: 'string' },
    title: { type: 'string' },
    morning: { type: 'string' },
    afternoon: { type: 'string' },
    evening: { type: 'string' },
    foodAndRestaurants: { type: 'string' },
    openingHoursAndDuration: { type: 'string' },
    estimatedTravelTime: { type: 'string' },
    places: {
      type: 'array',
      items: { type: 'string' },
    },
    timings: { type: 'string' },
    distanceKm: { type: 'number' },
    transportSuggestion: { type: 'string' },
    estimatedExpenseInr: { type: 'number' },
    highlights: { type: 'string' },
  },
  required: [
    'day',
    'date',
    'title',
    'morning',
    'afternoon',
    'evening',
    'foodAndRestaurants',
    'openingHoursAndDuration',
    'estimatedTravelTime',
    'places',
    'timings',
    'distanceKm',
    'transportSuggestion',
    'estimatedExpenseInr',
    'highlights',
  ],
};

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/public-config', (_req, res) => {
  res.json({
    mapsApiKey: process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '',
  });
});

app.post('/api/ai/generate-itinerary', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const {
    startingPoint,
    endingPoint,
    days,
    travellers,
    startDate,
    transportationPreference,
    travelPreferences,
    language,
    destinations,
    budgetPerPerson,
    totalBudget,
    realisticMinimumEstimate,
    replanReason,
  } = req.body || {};

  const rawDays = Number(days);
  const rawTravellers = Number(travellers);
  if (
    typeof startingPoint !== 'string' ||
    !startingPoint.trim() ||
    typeof endingPoint !== 'string' ||
    !endingPoint.trim() ||
    !Number.isFinite(rawDays) ||
    rawDays < 1 ||
    !Number.isFinite(rawTravellers) ||
    rawTravellers < 1
  ) {
    res.status(400).json({ error: 'Starting point, ending point, valid days, and travellers are required.' });
    return;
  }

  const clampedDays = Math.min(Math.max(Math.round(rawDays), 1), 14);
  const clampedTravellers = Math.min(Math.max(Math.round(rawTravellers), 1), 100);
  const langName = resolveLanguageName(language);
  const prefsText =
    Array.isArray(travelPreferences) && travelPreferences.length > 0
      ? travelPreferences.join(', ')
      : 'Balanced (Heritage, Nature, Local Culture, Food)';

  const destinationList =
    Array.isArray(destinations) && destinations.length > 0
      ? destinations
          .map(
            (d: { name?: string; state?: string; city?: string; category?: string; bestMonths?: string }) =>
              `${d.name || ''} (${d.city ? d.city + ', ' : ''}${d.state || ''}; Type: ${d.category || 'Attraction'}; Best: ${d.bestMonths || ''})`
          )
          .join('; ')
      : `${endingPoint} local attractions`;

  const dayDateSchedule = Array.from({ length: clampedDays }, (_, i) => {
    const iso = computeIsoDate(startDate, i);
    return `Day ${i + 1}${iso ? ` (${iso})` : ''}`;
  }).join(', ');

  const prompt = `Plan a practical, geographically optimized, rich day-wise Indian travel itinerary.

Output Language: Write all descriptive text, titles, notes, morning/afternoon/evening schedules, food recommendations, weather alerts, and highlights in ${langName}. Preserve official proper destination names, city names, restaurant names, and hotel names clearly (you may include the English proper name in parentheses if writing in an Indic script so Google Maps lookups stay accurate).

Trip Parameters:
- Starting Point: ${startingPoint}
- Ending Point / Primary Destination: ${endingPoint}
- Number of Days: ${clampedDays} (${dayDateSchedule})
- Number of Travellers: ${clampedTravellers}
- Travel Start Date: ${startDate || 'Upcoming'}
- Transportation Preference: ${transportationPreference || 'Train'}
- Travel Preferences: ${prefsText}
- Selected Destinations: ${destinationList}
- User Target Budget: INR ${totalBudget ?? 0} total (INR ${budgetPerPerson ?? 0} per person)
- Estimated Realistic Minimum Cost: INR ${realisticMinimumEstimate ?? 0} total
${replanReason ? `- Replan Adjustment Note: ${replanReason}` : ''}

Strict Requirements:
1. Generate exactly ${clampedDays} day entries numbered 1 to ${clampedDays} with matching date strings (YYYY-MM-DD). Keep each field concise, crisp, and actionable.
2. Avoid repeating the same destinations unnecessarily across days. Group nearby spots together geographically on the same day to minimize travel distance and transit time.
3. For EACH day include:
   - morning: specific attractions, timings (e.g., 08:30 AM - 12:00 PM), and approximate entry ticket/activity cost in INR where reliable
   - afternoon: specific attractions, lunch/explore timings (e.g., 01:00 PM - 04:30 PM), and approximate entry ticket/activity cost in INR where reliable
   - evening: sunset, cultural experience, market walk, or leisure activities (e.g., 05:00 PM - 08:00 PM) and estimated cost if ticketed
   - foodAndRestaurants: authentic local dishes and well-known dining areas/restaurants near that day's route
   - openingHoursAndDuration: realistic opening hours & recommended duration per attraction (mention typical weekly closing days where applicable)
   - estimatedTravelTime: total inter-stop travel time for that day (e.g., "2 hrs 15 mins")
   - distanceKm: realistic total road/transit distance in km for that day
   - transportSuggestion: tailored to ${transportationPreference || 'Train'}
   - estimatedExpenseInr: realistic total INR expense for all ${clampedTravellers} travellers for that day (tickets + food + local transit + share of stay)
   - places: concise list of place names visited that day (keep proper names clean for map plotting!)
   - timings: overall day time window (e.g., "08:00 AM - 08:30 PM")
   - highlights: key takeaway or tip for the day
4. Be honest about Indian travel costs. If totalBudget < realisticMinimumEstimate, explicitly note the gap and give practical budget-saving tips inside aiNotes.
5. Provide accurate seasonal weather forecasts (typical conditions for the travel month) and practical travel safety alerts (health, road/hill safety, dress codes, temple norms, monsoon/heat precautions) in weatherAndSafetyAlerts.
6. Recommend 3 well-known real hotels/stays near the route in recommendedHotels with realistic approximate INR price ranges (clearly marked as approx ranges).
7. Recommend 2-3 nearby or alternative Indian destinations (including hidden or community tourism gems) in alternatives.`;

  try {
    const validated = await createValidatedJsonWithFallback({
      ai,
      label: 'generate-itinerary',
      totalTimeoutMs: ITINERARY_TOTAL_TIMEOUT_MS,
      systemInstruction:
        'You are an expert Indian tourism planner for Tourism 360. Provide grounded, concise, realistic, geographically optimized, culturally respectful day-wise travel itineraries across all 28 Indian states and 8 Union Territories. Never invent fake phone numbers or misleading prices. Respond strictly in the requested JSON schema.',
      input: prompt,
      schema: {
        type: 'object',
        properties: {
          itinerary: {
            type: 'array',
            items: DAY_ITINERARY_SCHEMA,
          },
          aiNotes: { type: 'string' },
          weatherAndSafetyAlerts: { type: 'string' },
          recommendedHotels: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                area: { type: 'string' },
                approxPricePerNight: { type: 'string' },
                type: { type: 'string' },
                rating: { type: 'string' },
              },
              required: ['name', 'area', 'approxPricePerNight', 'type'],
            },
          },
          alternatives: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                state: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['name', 'state', 'reason'],
            },
          },
        },
        required: ['itinerary', 'aiNotes', 'weatherAndSafetyAlerts', 'recommendedHotels', 'alternatives'],
      },
      validate: (parsed) => validateAndNormalizeItineraryResponse(parsed, clampedDays, startDate),
    });

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json(validated);
  } catch (err) {
    console.error('Gemini itinerary error:', err);
    const statusCode = isTimeoutError(err) ? 504 : 502;
    const message = isTimeoutError(err)
      ? 'AI itinerary generation exceeded the time limit. Please try again.'
      : err instanceof Error
        ? err.message
        : 'Failed to generate AI itinerary';
    res.status(statusCode).json({ error: message });
  }
});

app.post('/api/ai/regenerate-day', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const {
    dayNumber,
    date,
    startingPoint,
    endingPoint,
    travellers,
    transportationPreference,
    travelPreferences,
    language,
    avoidPlaces,
    currentDayTitle,
  } = req.body || {};

  if (!dayNumber || !endingPoint) {
    res.status(400).json({ error: 'dayNumber and endingPoint are required.' });
    return;
  }

  const langName = resolveLanguageName(language);
  const avoidList = Array.isArray(avoidPlaces) && avoidPlaces.length > 0 ? avoidPlaces.join(', ') : 'none';
  const prefsText =
    Array.isArray(travelPreferences) && travelPreferences.length > 0
      ? travelPreferences.join(', ')
      : 'Heritage, Nature, Local Food, Culture';

  const prompt = `Regenerate Day ${dayNumber}${date ? ` (${date})` : ''} of an Indian travel itinerary from ${startingPoint || endingPoint} to ${endingPoint} for ${travellers || 2} travellers.
Output Language: ${langName} (preserve proper place names clearly for Google Maps).
Previous day title (offer a fresh alternative plan): ${currentDayTitle || 'N/A'}
Places ALREADY visited on other days (DO NOT repeat these!): ${avoidList}
Transport Preference: ${transportationPreference || 'Train'}
Travel Preferences: ${prefsText}

Produce a realistic, geographically clustered day plan with morning, afternoon, evening, foodAndRestaurants, openingHoursAndDuration, estimatedTravelTime, distanceKm, transportSuggestion, estimatedExpenseInr, places, timings, title, date, and highlights.`;

  const safeDayNumber = Math.max(1, Math.round(Number(dayNumber)));
  try {
    const dayItem = await createValidatedJsonWithFallback({
      ai,
      label: 'regenerate-day',
      totalTimeoutMs: 40_000,
      systemInstruction:
        'You are Tourism 360 AI Travel Planner. Generate a single concise, non-repetitive, geographically sensible day itinerary item in strict JSON.',
      input: prompt,
      schema: DAY_ITINERARY_SCHEMA,
      validate: (parsed) => validateAndNormalizeDayItem(parsed, safeDayNumber, date),
    });

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({ dayItem });
  } catch (err) {
    console.error('Gemini regenerate-day error:', err);
    const statusCode = isTimeoutError(err) ? 504 : 502;
    res.status(statusCode).json({
      error: isTimeoutError(err)
        ? 'Regenerating this day took too long. Please try again.'
        : err instanceof Error
          ? err.message
          : 'Failed to regenerate itinerary day',
    });
  }
});

app.post('/api/ai/translate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini API key is not configured on the server.',
    });
    return;
  }

  const { targetLanguage, payload } = req.body || {};
  if (!targetLanguage || !LANGUAGE_NAMES[targetLanguage] || payload === undefined) {
    res.status(400).json({ error: 'Valid targetLanguage and payload are required.' });
    return;
  }

  if (targetLanguage === 'en') {
    res.json({ translated: payload });
    return;
  }

  const serialized = JSON.stringify(payload);
  if (serialized.length > 45000) {
    res.status(400).json({ error: 'Translation payload exceeds allowed size.' });
    return;
  }

  const langName = resolveLanguageName(targetLanguage);

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction:
        `You are a professional Indian multilingual translator for Tourism 360. Translate the human-readable descriptive string values inside the provided JSON into ${langName}. Preserve the exact JSON structure, all object keys, array lengths, numbers, booleans, dates, URLs, currency codes/amounts, and proper Indian destination/place names (you may transliterate or keep English proper names intact where appropriate so users can still search them). Output ONLY the valid JSON object/array matching the exact input structure.`,
      input: serialized,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
      },
    });

    const raw = (interaction.output_text || '').trim();
    const translated = JSON.parse(raw);
    res.json({ translated });
  } catch (err) {
    console.error('Gemini translate error:', err);
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to translate content',
    });
  }
});

app.post('/api/ai/recommendations', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { travelMonth, budgetPerPerson, interests, preferredRegion, language } = req.body || {};
  const langName = resolveLanguageName(language);

  const prompt = `Recommend 4 Indian tourist destinations in ${langName} (preserve proper destination and state names clearly) based on:
- Travel Month: ${travelMonth || 'October'}
- Budget per person: INR ${budgetPerPerson || 1000}
- Interests: ${interests || 'Heritage, Nature, Local Culture'}
- Preferred Region in India: ${preferredRegion || 'Any'}

Include accurate best-to-visit seasonal reasoning, realistic budget feasibility note (explicitly state if INR ${budgetPerPerson || 1000} covers only a day trip or requires adjusting for stay/intercity travel), and 1 hidden cultural or community tourism tip for each.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction:
        'You are Tourism 360 AI Travel Advisor specializing in all 28 Indian states and 8 Union Territories. Never fabricate fake prices or contact details.',
      input: prompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  destination: { type: 'string' },
                  state: { type: 'string' },
                  bestMonths: { type: 'string' },
                  seasonMatch: { type: 'string' },
                  budgetGuidance: { type: 'string' },
                  communityTip: { type: 'string' },
                },
                required: ['destination', 'state', 'bestMonths', 'seasonMatch', 'budgetGuidance', 'communityTip'],
              },
            },
            summary: { type: 'string' },
          },
          required: ['recommendations', 'summary'],
        },
      },
    });

    const parsed = JSON.parse((interaction.output_text || '{}').trim());
    res.json(parsed);
  } catch (err) {
    console.error('Gemini recommendations error:', err);
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to load AI recommendations',
    });
  }
});

app.post('/api/ai/ask', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { question, context, language } = req.body || {};
  if (!question || typeof question !== 'string') {
    res.status(400).json({ error: 'A travel question is required.' });
    return;
  }

  const langName = resolveLanguageName(language);

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      store: false,
      system_instruction:
        `You are the Tourism 360 India Travel Expert. Answer concisely and accurately in ${langName} (preserving proper place names) about Indian states, Union Territories, seasonal weather, realistic public transport/train options, hidden cultural heritage, and responsible community tourism. Never invent fake phone numbers, addresses, or guaranteed hotel tariffs.`,
      input: `Context: ${context || 'User is exploring India on Tourism 360'}\n\nQuestion: ${question}`,
    });

    res.json({ answer: interaction.output_text || 'No response generated.' });
  } catch (err) {
    console.error('Gemini Q&A error:', err);
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to answer travel question',
    });
  }
});

// =====================================================================
// Safety & Emergency Assistance API Routes
// =====================================================================

const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function getServerMapsApiKey(): string {
  return (process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
}

function getGeneralSafetyTips(destinationLabel?: string): Array<{
  id: string;
  title: string;
  description: string;
}> {
  const destNote = destinationLabel ? ` in ${destinationLabel}` : ' across India';
  return [
    {
      id: 'tip-erss',
      title: 'Keep Official Emergency Numbers Ready',
      description:
        'Save 112 (pan-India Police, Fire, Ambulance & Disaster Response) and 108 (Ambulance where available), plus the 24x7 Tourist Helpline 1363.',
    },
    {
      id: 'tip-docs',
      title: 'Carry Copies of Essential Documents',
      description: `Keep digital and printed copies of your ID/passport, hotel booking, and local contact details while travelling${destNote}.`,
    },
    {
      id: 'tip-transport',
      title: 'Use Verified Local Transport',
      description:
        'Prefer pre-paid taxi counters at stations/airports or verified app-based cabs, and share your ride details with a trusted contact.',
    },
    {
      id: 'tip-weather',
      title: 'Verify Local Weather & Advisories',
      description:
        'Before visiting hills, coastal areas, forests, or riverbanks, always check official bulletins from IMD (mausam.imd.gov.in) and NDMA Sachet (sachet.ndma.gov.in).',
    },
  ];
}

// 1. AI-Powered Safety Assistant (strictly distinct from verified live alerts)
app.post('/api/safety/assistant', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { question, destination, language, hasGpsCoordinates } = req.body || {};
  if (typeof question !== 'string' || !question.trim()) {
    res.status(400).json({ error: 'Please enter a safety question.' });
    return;
  }

  const cleanQuestion = question.trim().slice(0, 800);
  const cleanDestination =
    typeof destination === 'string' && destination.trim() ? destination.trim().slice(0, 120) : 'India';
  const langName = resolveLanguageName(language);
  const clientUrgentFlag = detectUrgentSafetyQuery(cleanQuestion);

  const prompt = `Provide practical, responsible tourist safety guidance for a traveller in ${cleanDestination}.
Output Language: ${langName} (preserve proper destination names, law terms, and official agency names clearly).
User has shared GPS coordinates with app: ${hasGpsCoordinates ? 'Yes' : 'No'}
Traveller question: ${cleanQuestion}

Respond concisely covering:
1. Direct safety answer tailored to ${cleanDestination} where relevant (local laws, cultural precautions, common tourist scams, travel safety tips, basic first-aid awareness, or how to locate emergency facilities safely).
2. Honest caveats where conditions vary locally.
3. Never invent emergency phone numbers, specific hospital names/addresses/numbers, or live disaster alerts. For India, the ONLY verified numbers you may cite are 112 (Emergency Response), 108 (Ambulance where available), 1363 (Tourist Helpline), 181 (Women Helpline), and 1098 (Childline).`;

  try {
    const validated = await createValidatedJsonWithFallback({
      ai,
      label: 'safety-assistant',
      totalTimeoutMs: 30_000,
      systemInstruction:
        'You are the Tourism 360 AI Safety Assistant. Give calm, factual, non-alarmist tourist safety guidance. NEVER invent phone numbers, hospital addresses, doctors, or real-time disaster alerts. NEVER act as a doctor or replace emergency dispatch. If a situation sounds urgent or medical, set urgencyLevel to "urgent" and advise contacting 112 / 108 immediately.',
      input: prompt,
      schema: {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          urgencyLevel: { type: 'string', enum: ['general', 'caution', 'urgent'] },
          recommendedAction: { type: 'string' },
        },
        required: ['answer', 'urgencyLevel', 'recommendedAction'],
      },
      validate: (parsed) => {
        const answer = typeof parsed.answer === 'string' ? parsed.answer.trim().slice(0, 3000) : '';
        if (!answer) {
          throw new Error('AI Safety Assistant returned an empty response.');
        }
        const rawUrgency = String(parsed.urgencyLevel || 'general').toLowerCase();
        let urgencyLevel: 'general' | 'caution' | 'urgent' =
          rawUrgency === 'urgent' || rawUrgency === 'caution' ? rawUrgency : 'general';
        if (clientUrgentFlag) {
          urgencyLevel = 'urgent';
        }
        const recommendedAction =
          typeof parsed.recommendedAction === 'string' && parsed.recommendedAction.trim()
            ? parsed.recommendedAction.trim().slice(0, 500)
            : urgencyLevel === 'urgent'
              ? 'If you are in immediate danger or need urgent medical help, call 112 (Emergency Response) or 108 (Ambulance) immediately.'
              : 'Verify local conditions with official authorities and local tourism desks before travelling.';
        return { answer, urgencyLevel, recommendedAction };
      },
    });

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      ...validated,
      sourceType: 'ai_guidance',
      disclaimer:
        'AI-generated general guidance only — not live verified alerts, legal counsel, or medical advice. In emergencies, contact 112 / 108 immediately.',
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Safety assistant error:', err);
    const statusCode = isTimeoutError(err) ? 504 : 502;
    res.status(statusCode).json({
      error: isTimeoutError(err)
        ? 'The AI Safety Assistant timed out. For urgent help, call 112 or 108 immediately.'
        : err instanceof Error
          ? err.message
          : 'Unable to load AI safety guidance right now.',
    });
  }
});

// 2. Real-Time Safety Alerts (Google Weather API when keyed + Open-Meteo live conditions)
app.post('/api/safety/alerts', async (req, res) => {
  const { latitude, longitude, destination, language } = req.body || {};
  let lat: number | null = typeof latitude === 'number' ? latitude : null;
  let lng: number | null = typeof longitude === 'number' ? longitude : null;
  let locationLabel =
    typeof destination === 'string' && destination.trim() ? destination.trim().slice(0, 120) : '';

  if (!isValidCoordinates(lat, lng)) {
    const resolved = resolveDestinationCoordinates(locationLabel);
    if (resolved) {
      lat = resolved.lat;
      lng = resolved.lng;
      if (!locationLabel) locationLabel = resolved.matchedLabel;
    } else {
      lat = null;
      lng = null;
    }
  }

  const nowIso = new Date().toISOString();
  const generalSafetyTips = getGeneralSafetyTips(locationLabel || undefined);

  if (!isValidCoordinates(lat, lng)) {
    res.json({
      locationResolved: false,
      locationLabel: locationLabel || 'India',
      coordinates: null,
      officialAlertsAvailable: false,
      liveAlertsSource: 'None (location coordinates required)',
      liveWeatherSource: null,
      lastUpdated: nowIso,
      alerts: [],
      currentWeather: null,
      message:
        'Enter an Indian city/state or share GPS location to check live weather conditions and alerts for that area.',
      verifiedPortals: VERIFIED_SAFETY_PORTALS,
      generalSafetyTips,
    });
    return;
  }

  const validLat = lat as number;
  const validLng = lng as number;
  const mapsApiKey = getServerMapsApiKey();
  const langCode = typeof language === 'string' && /^[a-z]{2}$/.test(language) ? language : 'en';

  const alerts: Array<{
    id: string;
    title: string;
    eventType: string;
    severity: 'EXTREME' | 'SEVERE' | 'MODERATE' | 'MINOR' | 'INFO' | 'UNKNOWN';
    urgency?: string;
    areaName?: string;
    description: string;
    instructions: string[];
    startTime?: string;
    expirationTime?: string;
    sourceName: string;
    sourceUrl?: string;
    isLiveOfficial: boolean;
  }> = [];

  let officialAlertsAvailable = false;
  let liveAlertsSource = 'Google Maps Platform Weather API not configured';
  let liveWeatherSource: string | null = null;
  let currentWeather: {
    temperatureC?: number;
    feelsLikeC?: number;
    relativeHumidity?: number;
    precipitationMm?: number;
    windSpeedKmh?: number;
    windGustKmh?: number;
    conditionText: string;
    observedAt: string;
    sourceName: string;
    sourceUrl: string;
  } | null = null;
  let statusMessage = '';

  // Attempt official Google Maps Platform Weather API alerts + currentConditions if server key is configured
  if (mapsApiKey) {
    try {
      const alertUrl = new URL('https://weather.googleapis.com/v1/publicAlerts:lookup');
      alertUrl.searchParams.set('key', mapsApiKey);
      alertUrl.searchParams.set('location.latitude', String(validLat));
      alertUrl.searchParams.set('location.longitude', String(validLng));
      alertUrl.searchParams.set('languageCode', langCode);

      const currentUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
      currentUrl.searchParams.set('key', mapsApiKey);
      currentUrl.searchParams.set('location.latitude', String(validLat));
      currentUrl.searchParams.set('location.longitude', String(validLng));
      currentUrl.searchParams.set('unitsSystem', 'METRIC');

      const [alertRes, currentRes] = await Promise.all([
        withTimeout(
          fetch(alertUrl.toString(), {
            headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
          }),
          8000,
          'Weather alerts'
        ),
        withTimeout(
          fetch(currentUrl.toString(), {
            headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
          }),
          8000,
          'Current weather'
        ),
      ]);

      if (alertRes.ok) {
        const alertJson = (await alertRes.json()) as { weatherAlerts?: any[] };
        officialAlertsAvailable = true;
        liveAlertsSource = 'Google Maps Platform Weather API (Official Public Alerts)';
        const rawAlerts = Array.isArray(alertJson.weatherAlerts) ? alertJson.weatherAlerts : [];
        for (const item of rawAlerts.slice(0, 12)) {
          const sev = String(item?.severity || 'UNKNOWN').toUpperCase();
          const normalizedSeverity =
            sev === 'EXTREME' || sev === 'SEVERE' || sev === 'MODERATE' || sev === 'MINOR'
              ? sev
              : 'UNKNOWN';
          const instructions: string[] = Array.isArray(item?.instruction)
            ? item.instruction.filter((s: unknown) => typeof s === 'string').slice(0, 6)
            : [];
          if (Array.isArray(item?.safetyRecommendations)) {
            for (const rec of item.safetyRecommendations.slice(0, 4)) {
              const line = [rec?.directive, rec?.subtext].filter(Boolean).join(' — ');
              if (line) instructions.push(line);
            }
          }
          alerts.push({
            id: String(item?.alertId || `alert-${alerts.length}`),
            title: String(item?.alertTitle?.text || item?.eventType || 'Weather Alert'),
            eventType: String(item?.eventType || 'WEATHER_ALERT'),
            severity: normalizedSeverity,
            urgency: typeof item?.urgency === 'string' ? item.urgency : undefined,
            areaName: typeof item?.areaName === 'string' ? item.areaName : undefined,
            description: String(item?.description || 'Check issuing agency portal for full bulletin.'),
            instructions,
            startTime: typeof item?.startTime === 'string' ? item.startTime : undefined,
            expirationTime: typeof item?.expirationTime === 'string' ? item.expirationTime : undefined,
            sourceName: String(item?.dataSource?.name || item?.dataSource?.publisher || 'Official Weather Authority'),
            sourceUrl: sanitizeExternalUrl(item?.dataSource?.authorityUri) || 'https://mausam.imd.gov.in/',
            isLiveOfficial: true,
          });
        }
      } else {
        liveAlertsSource = `Official Weather Alerts API unavailable (HTTP ${alertRes.status})`;
      }

      if (currentRes.ok) {
        const cur = (await currentRes.json()) as any;
        currentWeather = {
          temperatureC:
            typeof cur?.temperature?.degrees === 'number' ? cur.temperature.degrees : undefined,
          feelsLikeC:
            typeof cur?.feelsLikeTemperature?.degrees === 'number'
              ? cur.feelsLikeTemperature.degrees
              : undefined,
          relativeHumidity:
            typeof cur?.relativeHumidity === 'number' ? cur.relativeHumidity : undefined,
          precipitationMm:
            typeof cur?.precipitation?.qpf?.quantity === 'number'
              ? cur.precipitation.qpf.quantity
              : undefined,
          windSpeedKmh:
            typeof cur?.wind?.speed?.value === 'number' ? cur.wind.speed.value : undefined,
          windGustKmh:
            typeof cur?.wind?.gust?.value === 'number' ? cur.wind.gust.value : undefined,
          conditionText: String(cur?.weatherCondition?.description?.text || 'Live observation'),
          observedAt: String(cur?.currentTime || nowIso),
          sourceName: 'Google Maps Platform Weather API',
          sourceUrl: 'https://developers.google.com/maps/documentation/weather?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
        };
        liveWeatherSource = 'Google Maps Platform Weather API';
      }
    } catch (err) {
      console.warn('Google Weather API lookup failed:', err instanceof Error ? err.message : err);
      liveAlertsSource = 'Official Weather Alerts API could not be reached';
    }
  }

  // Fallback to verified public Open-Meteo current observations if Weather API key is absent or failed
  if (!currentWeather) {
    try {
      const omUrl = new URL('https://api.open-meteo.com/v1/forecast');
      omUrl.searchParams.set('latitude', validLat.toFixed(5));
      omUrl.searchParams.set('longitude', validLng.toFixed(5));
      omUrl.searchParams.set(
        'current',
        'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_gusts_10m'
      );
      omUrl.searchParams.set('timezone', 'auto');

      const omRes = await withTimeout(fetch(omUrl.toString()), 8000, 'Open-Meteo weather');
      if (omRes.ok) {
        const omJson = (await omRes.json()) as any;
        const cur = omJson?.current;
        if (cur) {
          const decoded = describeWmoWeatherCode(cur.weather_code);
          currentWeather = {
            temperatureC: typeof cur.temperature_2m === 'number' ? cur.temperature_2m : undefined,
            feelsLikeC:
              typeof cur.apparent_temperature === 'number' ? cur.apparent_temperature : undefined,
            relativeHumidity:
              typeof cur.relative_humidity_2m === 'number' ? cur.relative_humidity_2m : undefined,
            precipitationMm: typeof cur.precipitation === 'number' ? cur.precipitation : undefined,
            windSpeedKmh: typeof cur.wind_speed_10m === 'number' ? cur.wind_speed_10m : undefined,
            windGustKmh: typeof cur.wind_gusts_10m === 'number' ? cur.wind_gusts_10m : undefined,
            conditionText: decoded.label,
            observedAt: typeof cur.time === 'string' ? cur.time : nowIso,
            sourceName: 'Open-Meteo Live Weather API',
            sourceUrl: 'https://open-meteo.com/',
          };
          liveWeatherSource = 'Open-Meteo Live Weather API';

          // Surface transparent, observation-based advisories (explicitly NOT official disaster warnings)
          if (decoded.isSevere && decoded.advisory) {
            alerts.push({
              id: `obs-wmo-${cur.weather_code}`,
              title: `Observed Weather Condition: ${decoded.label}`,
              eventType: 'WEATHER_OBSERVATION',
              severity: 'MODERATE',
              areaName: locationLabel || `${validLat.toFixed(3)}, ${validLng.toFixed(3)}`,
              description: decoded.advisory,
              instructions: [
                'Check official IMD and NDMA Sachet bulletins below for authoritative flood, cyclone, or disaster warnings.',
              ],
              startTime: typeof cur.time === 'string' ? cur.time : nowIso,
              sourceName: 'Open-Meteo Meteorological Observation (Not an Official Disaster Alert)',
              sourceUrl: 'https://open-meteo.com/',
              isLiveOfficial: false,
            });
          } else if (typeof cur.wind_gusts_10m === 'number' && cur.wind_gusts_10m >= 55) {
            alerts.push({
              id: 'obs-wind-gust',
              title: `Strong Wind Gusts Observed (${Math.round(cur.wind_gusts_10m)} km/h)`,
              eventType: 'HIGH_WIND_OBSERVATION',
              severity: 'MINOR',
              areaName: locationLabel || `${validLat.toFixed(3)}, ${validLng.toFixed(3)}`,
              description:
                'Strong gusts detected in current meteorological readings. Exercise caution near coastal, hill, or wooded areas.',
              instructions: ['Check IMD warnings before boating, trekking, or highway travel.'],
              startTime: typeof cur.time === 'string' ? cur.time : nowIso,
              sourceName: 'Open-Meteo Meteorological Observation (Not an Official Disaster Alert)',
              sourceUrl: 'https://open-meteo.com/',
              isLiveOfficial: false,
            });
          } else if (typeof cur.temperature_2m === 'number' && cur.temperature_2m >= 40) {
            alerts.push({
              id: 'obs-heat',
              title: `High Heat Observed (${cur.temperature_2m.toFixed(1)} °C)`,
              eventType: 'HEAT_OBSERVATION',
              severity: 'MODERATE',
              areaName: locationLabel || `${validLat.toFixed(3)}, ${validLng.toFixed(3)}`,
              description:
                'Current air temperature is 40 °C or higher. Stay hydrated and limit direct midday sun exposure.',
              instructions: ['Carry drinking water, rest in shade, and watch for signs of heat exhaustion.'],
              startTime: typeof cur.time === 'string' ? cur.time : nowIso,
              sourceName: 'Open-Meteo Meteorological Observation (Not an Official Disaster Alert)',
              sourceUrl: 'https://open-meteo.com/',
              isLiveOfficial: false,
            });
          }
        }
      }
    } catch (err) {
      console.warn('Open-Meteo fallback failed:', err instanceof Error ? err.message : err);
    }
  }

  if (!officialAlertsAvailable) {
    statusMessage = currentWeather
      ? 'Showing live meteorological observations from Open-Meteo. Official government flood/disaster alerts require GOOGLE_MAPS_API_KEY (Weather API) or checking NDMA Sachet / IMD directly below.'
      : 'Live weather and official alert feeds are currently unavailable. Check NDMA Sachet and IMD directly below.';
  } else if (alerts.length === 0) {
    statusMessage =
      'No active official weather alerts were returned for these coordinates at this time. Continue checking NDMA Sachet / IMD for local updates.';
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.json({
    locationResolved: true,
    locationLabel: locationLabel || `${validLat.toFixed(4)}, ${validLng.toFixed(4)}`,
    coordinates: { latitude: validLat, longitude: validLng },
    officialAlertsAvailable,
    liveAlertsSource,
    liveWeatherSource,
    lastUpdated: nowIso,
    alerts,
    currentWeather,
    message: statusMessage,
    verifiedPortals: VERIFIED_SAFETY_PORTALS,
    generalSafetyTips,
  });
});

// 3. Nearby Emergency Facilities (Google Places API (New) proxy — no client CORS, no fabricated data)
app.post('/api/safety/nearby-facilities', async (req, res) => {
  const { latitude, longitude, category, radiusMeters, language } = req.body || {};
  if (!isValidCoordinates(latitude, longitude)) {
    res.status(400).json({
      error: 'Valid GPS latitude and longitude are required to search nearby emergency facilities.',
    });
    return;
  }

  const validLat = latitude as number;
  const validLng = longitude as number;
  const allowedCategories = new Set(['all', 'hospital', 'police', 'medical_clinic', 'pharmacy']);
  const selectedCategory =
    typeof category === 'string' && allowedCategories.has(category) ? category : 'all';
  const clampedRadius = Math.max(500, Math.min(25000, Math.round(Number(radiusMeters) || 5000)));
  const langCode = typeof language === 'string' && /^[a-z]{2}$/.test(language) ? language : 'en';
  const fallbackLinks = buildGoogleMapsFacilitySearchLinks(validLat, validLng);

  const mapsApiKey = getServerMapsApiKey();
  if (!mapsApiKey) {
    res.json({
      configured: false,
      source: null,
      coordinates: { latitude: validLat, longitude: validLng },
      radiusMeters: clampedRadius,
      category: selectedCategory,
      facilities: [],
      fallbackLinks,
      message:
        'Live facility lookup requires GOOGLE_MAPS_API_KEY (Places API New) configured on the server. Use the verified Google Maps search buttons below for immediate directions to nearby hospitals, police stations, clinics, and pharmacies.',
    });
    return;
  }

  const includedTypes =
    selectedCategory === 'all'
      ? ['hospital', 'general_hospital', 'police', 'medical_clinic', 'pharmacy']
      : selectedCategory === 'hospital'
        ? ['hospital', 'general_hospital']
        : selectedCategory === 'medical_clinic'
          ? ['medical_clinic', 'medical_center']
          : selectedCategory === 'police'
            ? ['police']
            : ['pharmacy', 'drugstore'];

  const fieldMask = [
    'places.id',
    'places.displayName',
    'places.primaryType',
    'places.primaryTypeDisplayName',
    'places.formattedAddress',
    'places.location',
    'places.nationalPhoneNumber',
    'places.internationalPhoneNumber',
    'places.currentOpeningHours',
    'places.googleMapsUri',
    'places.googleMapsLinks',
  ].join(',');

  try {
    // Per Places API (New) guardrails: do NOT auto-retry 400/403/429 responses
    const placesRes = await withTimeout(
      fetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': mapsApiKey,
          'X-Goog-FieldMask': fieldMask,
          'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
        },
        body: JSON.stringify({
          includedTypes,
          maxResultCount: 12,
          rankPreference: 'DISTANCE',
          languageCode: langCode,
          regionCode: 'in',
          locationRestriction: {
            circle: {
              center: { latitude: validLat, longitude: validLng },
              radius: clampedRadius,
            },
          },
        }),
      }),
      10_000,
      'Places Nearby Search'
    );

    if (!placesRes.ok) {
      const errText = await placesRes.text().catch(() => '');
      console.warn('Places Nearby Search failed:', placesRes.status, errText.slice(0, 300));
      const isQuota = placesRes.status === 429;
      res.status(placesRes.status === 429 ? 429 : 502).json({
        configured: true,
        error: isQuota
          ? 'Google Maps Places quota reached. Please use the direct Google Maps search links below.'
          : `Unable to fetch live nearby facilities (HTTP ${placesRes.status}). Use the direct Google Maps search links below.`,
        facilities: [],
        fallbackLinks,
      });
      return;
    }

    const data = (await placesRes.json()) as { places?: any[] };
    const rawPlaces = Array.isArray(data.places) ? data.places : [];
    const facilities = rawPlaces
      .filter((p) => isValidCoordinates(p?.location?.latitude, p?.location?.longitude))
      .map((p) => {
        const fLat = p.location.latitude as number;
        const fLng = p.location.longitude as number;
        const safeMapsUri =
          sanitizeExternalUrl(p?.googleMapsUri) ||
          sanitizeExternalUrl(p?.googleMapsLinks?.placeUri) ||
          buildGoogleMapsLocationUrl(fLat, fLng) ||
          'https://www.google.com/maps/';
        const safeDirectionsUri =
          sanitizeExternalUrl(p?.googleMapsLinks?.directionsUri) ||
          buildGoogleMapsDirectionsUrl(fLat, fLng, validLat, validLng);

        return {
          id: String(p.id || `${fLat}-${fLng}`),
          name: String(p?.displayName?.text || 'Emergency Facility'),
          category: String(p?.primaryTypeDisplayName?.text || p?.primaryType || 'Facility'),
          primaryType: String(p?.primaryType || 'facility'),
          address: String(p?.formattedAddress || 'Address not listed by Google Places'),
          distanceKm: computeDistanceKm(validLat, validLng, fLat, fLng),
          latitude: fLat,
          longitude: fLng,
          phone:
            typeof p?.nationalPhoneNumber === 'string'
              ? p.nationalPhoneNumber
              : typeof p?.internationalPhoneNumber === 'string'
                ? p.internationalPhoneNumber
                : undefined,
          openNow:
            typeof p?.currentOpeningHours?.openNow === 'boolean'
              ? p.currentOpeningHours.openNow
              : null,
          googleMapsUrl: safeMapsUri,
          directionsUrl: safeDirectionsUri,
          source: 'google_places' as const,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json({
      configured: true,
      source: 'Google Maps Platform — Places API (New)',
      coordinates: { latitude: validLat, longitude: validLng },
      radiusMeters: clampedRadius,
      category: selectedCategory,
      facilities,
      fallbackLinks,
      lastUpdated: new Date().toISOString(),
      message:
        facilities.length === 0
          ? `No matching facilities returned within ${(clampedRadius / 1000).toFixed(1)} km. Try increasing the radius or using Google Maps search links below.`
          : '',
    });
  } catch (err) {
    console.error('Nearby facilities error:', err);
    res.status(isTimeoutError(err) ? 504 : 502).json({
      configured: true,
      error: isTimeoutError(err)
        ? 'Nearby facilities search timed out. Use the direct Google Maps search links below.'
        : 'Unable to fetch nearby facilities right now. Use the direct Google Maps search links below.',
      facilities: [],
      fallbackLinks,
    });
  }
});

// Ensure unmatched /api/* routes always return JSON instead of index.html
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Ensure Express errors (such as invalid JSON bodies) on /api/* always return JSON
app.use(
  (
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (req.path.startsWith('/api/')) {
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const message =
        status === 400
          ? 'Invalid JSON request payload.'
          : err instanceof Error
            ? err.message
            : 'Internal server error.';
      res.status(status).json({ error: message });
      return;
    }
    next(err);
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tourism 360 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
