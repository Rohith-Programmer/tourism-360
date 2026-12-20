import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  CloudSun,
  Compass,
  Edit3,
  ExternalLink,
  Hotel,
  IndianRupee,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Train,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { COMMUNITY_INITIATIVES } from '../data/communityEmpowerment';
import { POPULAR_DESTINATIONS } from '../data/destinations';
import { HIDDEN_INDIA_CULTURE } from '../data/hiddenIndia';
import { HIDDEN_INDIA_PLACES } from '../data/hiddenIndiaPlaces';
import { VERIFIED_HOTELS } from '../data/hotels';
import { INDIAN_STATES_AND_UTS, estimateStateAwareTripBudget } from '../data/indianStates';
import { useLanguage } from '../i18n/LanguageContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DayItineraryItem,
  RecommendedHotel,
  TransportMode,
  TravelPreference,
  TripPlan,
} from '../types/tourism';
import { MyTripMap } from './MyTripMap';
import {
  parseJsonResponseSafely,
  validateAndNormalizeDayItem,
  validateAndNormalizeItineraryResponse,
} from '../utils/itineraryValidation';
import {
  buildTripPayloadForFirestore,
  formatFriendlyFirestoreError,
  resolveExperiencesByIds,
} from '../utils/tripPersistence';

interface TripPlannerViewProps {
  userId: string;
  selectedDestinationIds: string[];
  onToggleDestination: (id: string) => void;
  editingTrip: TripPlan | null;
  onClearEditingTrip: () => void;
  onTripSaved: (tripId: string) => void;
  mapsApiKey: string;
}

const TRANSPORT_MODES: TransportMode[] = [
  'Train',
  'Government Bus',
  'Public Bus',
  'Local Transport',
  'Bike Rental',
  'Car Rental',
];

const TRAVEL_PREFERENCES: TravelPreference[] = [
  'Historical',
  'Nature',
  'Temples',
  'Adventure',
  'Food',
  'Culture',
  'Beaches',
  'Wildlife',
  'Handlooms',
  'Wellness',
];

const DEFAULT_PER_PERSON_BUDGET = 1000;
const FALLBACK_COVER_IMAGE = '/src/assets/images/hero_india_panorama_1795249606332.jpg';

function computeEndDate(startDate: string, days: number): string {
  if (!startDate) return '';
  const dt = new Date(startDate + 'T00:00:00');
  if (Number.isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + Math.max(1, days) - 1);
  return dt.toISOString().split('T')[0];
}

function computeDayDate(startDate: string, dayNumber: number): string {
  if (!startDate) return '';
  const dt = new Date(startDate + 'T00:00:00');
  if (Number.isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + Math.max(0, dayNumber - 1));
  return dt.toISOString().split('T')[0];
}

interface ResolvedPlannerStop {
  id: string;
  name: string;
  city?: string;
  location: string;
  state: string;
  category?: string;
  bestMonths: string;
  description: string;
  coordinates?: { lat: number; lng: number };
  imagePath?: string;
}

export const TripPlannerView: React.FC<TripPlannerViewProps> = ({
  userId,
  selectedDestinationIds,
  onToggleDestination,
  editingTrip,
  onClearEditingTrip,
  onTripSaved,
  mapsApiKey,
}) => {
  const { t, language, translateJson, isTranslating } = useLanguage();

  const [title, setTitle] = useState('India Discovery Trip');
  const [startingPoint, setStartingPoint] = useState('New Delhi, Delhi');
  const [endingPoint, setEndingPoint] = useState('Jaipur, Rajasthan');
  const [days, setDays] = useState(3);
  const [travellers, setTravellers] = useState(2);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [transportationPreference, setTransportationPreference] = useState<TransportMode>('Train');
  const [travelPreferences, setTravelPreferences] = useState<string[]>([
    'Historical',
    'Culture',
    'Food',
  ]);
  const [budgetPerPerson, setBudgetPerPerson] = useState<number>(DEFAULT_PER_PERSON_BUDGET);
  const [customTotalBudget, setCustomTotalBudget] = useState<number | null>(null);
  const [replanReason, setReplanReason] = useState('');
  const [itinerary, setItinerary] = useState<DayItineraryItem[]>([]);
  const [aiNotes, setAiNotes] = useState('');
  const [weatherAndSafetyAlerts, setWeatherAndSafetyAlerts] = useState('');
  const [recommendedHotels, setRecommendedHotels] = useState<RecommendedHotel[]>([]);
  const [alternatives, setAlternatives] = useState<Array<{ name: string; state: string; reason: string }>>([]);

  // Track language in which current itinerary content was produced/translated
  const itineraryBaseLangRef = useRef<string>('en');
  const [displayedContent, setDisplayedContent] = useState<{
    itinerary: DayItineraryItem[];
    aiNotes: string;
    weatherAndSafetyAlerts: string;
    recommendedHotels: RecommendedHotel[];
    alternatives: Array<{ name: string; state: string; reason: string }>;
  } | null>(null);

  const [generating, setGenerating] = useState(false);
  const [regeneratingDay, setRegeneratingDay] = useState<number | null>(null);
  const [editingDayNum, setEditingDayNum] = useState<number | null>(null);
  const [dayDraft, setDayDraft] = useState<DayItineraryItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [addDestId, setAddDestId] = useState('');
  const [editingDestIds, setEditingDestIds] = useState<string[] | null>(null);
  const [selectedMapDay, setSelectedMapDay] = useState<number | null>(null);
  const generateInFlightRef = useRef(false);
  const regenerateDayInFlightRef = useRef<number | null>(null);
  const saveInFlightRef = useRef(false);

  // Populate when replanning/editing an existing trip
  useEffect(() => {
    if (editingTrip) {
      setTitle(editingTrip.title);
      setStartingPoint(editingTrip.startingPoint);
      setEndingPoint(editingTrip.endingPoint);
      setDays(editingTrip.days);
      setTravellers(editingTrip.travellers);
      setStartDate(editingTrip.startDate);
      setTransportationPreference(editingTrip.transportationPreference);
      setTravelPreferences(
        editingTrip.travelPreferences && editingTrip.travelPreferences.length > 0
          ? editingTrip.travelPreferences
          : ['Historical', 'Culture', 'Food']
      );
      setBudgetPerPerson(editingTrip.budgetPerPerson);
      setCustomTotalBudget(editingTrip.totalBudget);
      setItinerary(editingTrip.itinerary || []);
      setAiNotes(editingTrip.aiNotes || '');
      setWeatherAndSafetyAlerts(editingTrip.weatherAndSafetyAlerts || '');
      setRecommendedHotels(editingTrip.recommendedHotels || []);
      setAlternatives([]);
      setEditingDestIds(Array.from(new Set(editingTrip.selectedDestinationIds || [])));
      itineraryBaseLangRef.current = editingTrip.selectedLanguage || 'en';
      setDisplayedContent(null);
      setSuccessMsg(null);
      setError(null);
    } else {
      setEditingDestIds(null);
    }
  }, [editingTrip]);

  // Translate existing itinerary/notes on language switch if already generated in another language
  useEffect(() => {
    if (itinerary.length === 0 && !aiNotes) {
      setDisplayedContent(null);
      return;
    }
    if (language === itineraryBaseLangRef.current) {
      setDisplayedContent(null);
      return;
    }

    let cancelled = false;
    const rawKey = `${editingTrip?.id || 'draft'}_${itinerary.length}_${(itinerary[0]?.title || '').slice(0, 24)}_${aiNotes.length}`;
    const payload = {
      itinerary,
      aiNotes,
      weatherAndSafetyAlerts,
      recommendedHotels,
      alternatives,
    };

    translateJson(rawKey, payload).then((translated) => {
      if (!cancelled && translated) {
        setDisplayedContent(translated);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    language,
    itinerary,
    aiNotes,
    weatherAndSafetyAlerts,
    recommendedHotels,
    alternatives,
    editingTrip?.id,
    translateJson,
  ]);

  const activeItinerary = displayedContent?.itinerary ?? itinerary;
  const activeAiNotes = displayedContent?.aiNotes ?? aiNotes;
  const activeWeatherAlerts = displayedContent?.weatherAndSafetyAlerts ?? weatherAndSafetyAlerts;
  const activeRecommendedHotels = displayedContent?.recommendedHotels ?? recommendedHotels;
  const activeAlternatives = displayedContent?.alternatives ?? alternatives;

  const endDate = useMemo(() => computeEndDate(startDate, days), [startDate, days]);

  const activeDestIds = useMemo(() => {
    if (editingTrip && editingDestIds !== null) {
      return editingDestIds;
    }
    return selectedDestinationIds;
  }, [editingTrip, editingDestIds, selectedDestinationIds]);

  const handlePlannerToggleStop = (id: string) => {
    if (editingTrip && editingDestIds !== null) {
      setEditingDestIds((prev) => {
        const list = prev || [];
        return list.includes(id)
          ? list.filter((item) => item !== id)
          : Array.from(new Set([...list, id])).slice(0, 30);
      });
      return;
    }
    onToggleDestination(id);
  };

  const selectedDestinations = useMemo<ResolvedPlannerStop[]>(() => {
    const map = new Map<string, ResolvedPlannerStop>();

    POPULAR_DESTINATIONS.forEach((d) =>
      map.set(d.id, {
        id: d.id,
        name: d.name,
        city: d.city,
        location: d.location,
        state: d.state,
        category: d.category,
        bestMonths: d.bestMonths,
        description: d.description,
        coordinates: d.coordinates,
        imagePath: d.imagePath,
      })
    );

    HIDDEN_INDIA_PLACES.forEach((p) => {
      if (map.has(p.id)) return;
      const stateMeta = INDIAN_STATES_AND_UTS.find((s) => s.name === p.state);
      map.set(p.id, {
        id: p.id,
        name: p.name,
        city: p.city,
        location: p.location,
        state: p.state,
        category: p.subcategory,
        bestMonths: p.bestSeason,
        description: p.description,
        coordinates: p.coordinates || stateMeta?.coordinates,
        imagePath: p.imagePath,
      });
    });

    COMMUNITY_INITIATIVES.forEach((c) => {
      if (map.has(c.id)) return;
      const stateMeta = INDIAN_STATES_AND_UTS.find((s) => s.name === c.state);
      map.set(c.id, {
        id: c.id,
        name: c.name,
        location: c.location,
        state: c.state,
        category: c.category,
        bestMonths: 'October to March',
        description: c.description,
        coordinates: stateMeta?.coordinates,
        imagePath: c.imagePath,
      });
    });

    HIDDEN_INDIA_CULTURE.forEach((h) => {
      if (map.has(h.id)) return;
      const stateMeta = INDIAN_STATES_AND_UTS.find((s) => s.name === h.state);
      map.set(h.id, {
        id: h.id,
        name: h.title,
        location: h.location,
        state: h.state,
        category: h.category,
        bestMonths: h.bestMonths || 'October to March',
        description: h.description,
        coordinates: stateMeta?.coordinates,
        imagePath: h.imagePath,
      });
    });

    return activeDestIds
      .map((id) => map.get(id))
      .filter((stop): stop is ResolvedPlannerStop => Boolean(stop));
  }, [activeDestIds]);

  const coverImage = useMemo(() => {
    const firstWithImage = selectedDestinations.find((d) => d.imagePath);
    return firstWithImage?.imagePath || editingTrip?.coverImage || FALLBACK_COVER_IMAGE;
  }, [selectedDestinations, editingTrip?.coverImage]);

  const matchingVerifiedHotels = useMemo(() => {
    const endLower = endingPoint.toLowerCase();
    const stateSet = new Set(selectedDestinations.map((d) => d.state.toLowerCase()));
    return VERIFIED_HOTELS.filter(
      (h) =>
        endLower.includes(h.city.toLowerCase()) ||
        endLower.includes(h.state.toLowerCase()) ||
        stateSet.has(h.state.toLowerCase())
    ).slice(0, 3);
  }, [endingPoint, selectedDestinations]);

  useEffect(() => {
    if (!editingTrip && selectedDestinations.length > 0) {
      const last = selectedDestinations[selectedDestinations.length - 1];
      setEndingPoint(`${last.location}, ${last.state}`);
      setTitle(
        selectedDestinations.length === 1
          ? `${selectedDestinations[0].name} Journey`
          : `${selectedDestinations[0].state} & ${last.state} Circuit`
      );
    }
  }, [selectedDestinations, editingTrip]);

  const totalBudget = useMemo(() => {
    if (customTotalBudget !== null) return customTotalBudget;
    return Math.max(1, travellers) * Math.max(0, budgetPerPerson);
  }, [travellers, budgetPerPerson, customTotalBudget]);

  const fareEstimate = useMemo(() => {
    const startStateMatch = INDIAN_STATES_AND_UTS.find(
      (s) =>
        startingPoint.toLowerCase().includes(s.name.toLowerCase()) ||
        startingPoint.toLowerCase().includes(s.capital.toLowerCase())
    );
    const lastDest = selectedDestinations[selectedDestinations.length - 1];
    const endStateMatch =
      INDIAN_STATES_AND_UTS.find(
        (s) =>
          endingPoint.toLowerCase().includes(s.name.toLowerCase()) ||
          endingPoint.toLowerCase().includes(s.capital.toLowerCase())
      ) || (lastDest ? INDIAN_STATES_AND_UTS.find((s) => s.name === lastDest.state) : undefined);

    return estimateStateAwareTripBudget({
      startCoords: startStateMatch?.coordinates,
      endCoords: lastDest?.coordinates || endStateMatch?.coordinates,
      destinationStateName: lastDest?.state || endStateMatch?.name,
      days: Math.max(1, days),
      travellers: Math.max(1, travellers),
      transportMode: transportationPreference,
      userTotalBudget: totalBudget,
    });
  }, [startingPoint, endingPoint, selectedDestinations, days, travellers, transportationPreference, totalBudget]);

  const isBudgetUnrealistic = totalBudget < fareEstimate.minimumRealisticTripCostInr;

  const handleTravellersChange = (newCount: number) => {
    const safeCount = Math.max(1, Math.min(50, newCount));
    setTravellers(safeCount);
    setCustomTotalBudget(null);
  };

  const togglePreference = (pref: TravelPreference) => {
    setTravelPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );
  };

  const handleGenerateItinerary = async (reasonOverride?: string) => {
    if (generateInFlightRef.current) return;

    setError(null);
    setSuccessMsg(null);
    if (!startingPoint.trim() || !endingPoint.trim()) {
      setError('Please enter both a Starting Point and an Ending Point.');
      return;
    }

    const requestedDays = Math.min(Math.max(Math.round(Number(days) || 1), 1), 14);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 58_000);

    generateInFlightRef.current = true;
    setGenerating(true);
    try {
      const response = await fetch('/api/ai/generate-itinerary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          startingPoint: startingPoint.trim(),
          endingPoint: endingPoint.trim(),
          days: requestedDays,
          travellers: Math.max(1, Math.round(Number(travellers) || 1)),
          startDate,
          transportationPreference,
          travelPreferences,
          language,
          destinations: selectedDestinations.map((d) => ({
            name: d.name,
            city: d.city,
            state: d.state,
            category: d.category,
            bestMonths: d.bestMonths,
          })),
          budgetPerPerson,
          totalBudget,
          realisticMinimumEstimate: fareEstimate.minimumRealisticTripCostInr,
          replanReason: reasonOverride || replanReason || undefined,
        }),
      });

      const { data, errorText } = await parseJsonResponseSafely(response);
      if (errorText || !data) {
        throw new Error(errorText || 'Failed to parse AI itinerary response.');
      }
      if (!response.ok) {
        throw new Error(
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : `Failed to generate AI itinerary (HTTP ${response.status}).`
        );
      }

      const validated = validateAndNormalizeItineraryResponse(data, requestedDays, startDate);

      setItinerary(validated.itinerary);
      setAiNotes(validated.aiNotes);
      setWeatherAndSafetyAlerts(validated.weatherAndSafetyAlerts);
      setRecommendedHotels(validated.recommendedHotels);
      setAlternatives(validated.alternatives);
      itineraryBaseLangRef.current = language;
      setDisplayedContent(null);
      setEditingDayNum(null);
      setDayDraft(null);
      setSuccessMsg(t.itineraryGeneratedMsg);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('AI itinerary generation exceeded the 60-second time limit. Please try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to generate itinerary right now.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      generateInFlightRef.current = false;
      setGenerating(false);
    }
  };

  const handleRegenerateSingleDay = async (dayItem: DayItineraryItem) => {
    if (regenerateDayInFlightRef.current !== null) return;

    setError(null);
    regenerateDayInFlightRef.current = dayItem.day;
    setRegeneratingDay(dayItem.day);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45_000);

    try {
      const avoidPlaces = activeItinerary
        .filter((d) => d.day !== dayItem.day)
        .flatMap((d) => d.places || []);

      const response = await fetch('/api/ai/regenerate-day', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          dayNumber: dayItem.day,
          date: dayItem.date || computeDayDate(startDate, dayItem.day),
          startingPoint: startingPoint.trim(),
          endingPoint: endingPoint.trim(),
          travellers,
          transportationPreference,
          travelPreferences,
          language,
          avoidPlaces,
          currentDayTitle: dayItem.title,
        }),
      });

      const { data, errorText } = await parseJsonResponseSafely(response);
      if (errorText || !data) {
        throw new Error(errorText || 'Failed to parse regenerated day response.');
      }
      if (!response.ok || !data.dayItem) {
        throw new Error(
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : 'Failed to regenerate day'
        );
      }

      const updated = validateAndNormalizeDayItem(
        data.dayItem,
        dayItem.day,
        dayItem.date || computeDayDate(startDate, dayItem.day)
      );

      setItinerary((prev) => prev.map((d) => (d.day === dayItem.day ? updated : d)));
      setDisplayedContent((prev) =>
        prev
          ? {
              ...prev,
              itinerary: prev.itinerary.map((d) => (d.day === dayItem.day ? updated : d)),
            }
          : null
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Regenerating this day took too long. Please try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to regenerate day right now.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      regenerateDayInFlightRef.current = null;
      setRegeneratingDay(null);
    }
  };

  const handleRemovePlaceFromDay = (dayNum: number, placeIndex: number) => {
    const updater = (list: DayItineraryItem[]) =>
      list.map((d) =>
        d.day === dayNum
          ? { ...d, places: d.places.filter((_, idx) => idx !== placeIndex) }
          : d
      );
    setItinerary(updater);
    setDisplayedContent((prev) => (prev ? { ...prev, itinerary: updater(prev.itinerary) } : null));
  };

  const handleStartEditDay = (dayItem: DayItineraryItem) => {
    setEditingDayNum(dayItem.day);
    setDayDraft({ ...dayItem });
  };

  const handleSaveDayEdit = () => {
    if (!dayDraft) return;
    const updater = (list: DayItineraryItem[]) =>
      list.map((d) => (d.day === dayDraft.day ? { ...dayDraft } : d));
    setItinerary(updater);
    setDisplayedContent((prev) => (prev ? { ...prev, itinerary: updater(prev.itinerary) } : null));
    setEditingDayNum(null);
    setDayDraft(null);
  };

  const handleSaveTrip = async () => {
    if (saveInFlightRef.current) return;

    setError(null);
    setSuccessMsg(null);

    if (!userId) {
      setError('Please sign in before saving your trip.');
      return;
    }

    if (!startingPoint.trim() || !endingPoint.trim() || !title.trim()) {
      setError('Trip title, starting point, and ending point are required.');
      return;
    }

    if (editingTrip?.status === 'completed') {
      setError('Completed trips cannot be modified. Exit replan mode to create a new trip.');
      return;
    }

    const effectiveItinerary: DayItineraryItem[] =
      activeItinerary.length > 0
        ? activeItinerary
        : Array.from({ length: Math.min(Math.max(1, Math.round(days)), 14) }, (_, idx) => {
            const dest = selectedDestinations[idx % Math.max(1, selectedDestinations.length)];
            return {
              day: idx + 1,
              date: computeDayDate(startDate, idx + 1),
              title:
                idx === 0
                  ? `Departure from ${startingPoint.trim()}`
                  : dest
                    ? `Explore ${dest.name}`
                    : `Day ${idx + 1} in ${endingPoint.trim()}`,
              places: dest ? [dest.name, dest.location] : [endingPoint.trim()],
              timings: '08:00 AM – 06:30 PM',
              distanceKm: idx === 0 ? fareEstimate.estimatedDistanceKm : 35,
              transportSuggestion: transportationPreference,
              estimatedExpenseInr: Math.round(
                fareEstimate.minimumRealisticTripCostInr / Math.max(1, days)
              ),
              highlights: dest
                ? dest.description
                : `Local heritage and community exploration around ${endingPoint.trim()}.`,
            };
          });

    const safeTripId = editingTrip?.id || `trip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const tripPath = `users/${userId}/trips/${safeTripId}`;
    const savedExperiences = resolveExperiencesByIds(activeDestIds, editingTrip?.savedExperiences);

    const payload = buildTripPayloadForFirestore({
      id: safeTripId,
      userId,
      title: title.trim(),
      coverImage,
      startingPoint: startingPoint.trim(),
      endingPoint: endingPoint.trim(),
      days,
      travellers,
      startDate,
      endDate: endDate || startDate,
      transportationPreference,
      travelPreferences,
      selectedLanguage: language,
      selectedDestinationIds: activeDestIds,
      savedExperiences,
      budgetPerPerson: Math.round(totalBudget / Math.max(1, travellers)),
      totalBudget: Math.round(totalBudget),
      realisticMinimumEstimate: Math.round(fareEstimate.minimumRealisticTripCostInr),
      budgetBreakdown: fareEstimate.breakdown,
      itinerary: effectiveItinerary,
      aiNotes: activeAiNotes || fareEstimate.rateExplanation,
      weatherAndSafetyAlerts: activeWeatherAlerts,
      recommendedHotels: activeRecommendedHotels,
      status: editingTrip?.status || 'planned',
    });

    saveInFlightRef.current = true;
    setSaving(true);
    try {
      if (editingTrip) {
        await updateDoc(doc(db, 'users', userId, 'trips', safeTripId), {
          title: payload.title,
          coverImage: payload.coverImage,
          startingPoint: payload.startingPoint,
          endingPoint: payload.endingPoint,
          days: payload.days,
          travellers: payload.travellers,
          startDate: payload.startDate,
          endDate: payload.endDate,
          transportationPreference: payload.transportationPreference,
          travelPreferences: payload.travelPreferences,
          selectedLanguage: payload.selectedLanguage,
          selectedDestinationIds: payload.selectedDestinationIds,
          savedExperiences: payload.savedExperiences,
          budgetPerPerson: payload.budgetPerPerson,
          totalBudget: payload.totalBudget,
          realisticMinimumEstimate: payload.realisticMinimumEstimate,
          budgetBreakdown: payload.budgetBreakdown,
          itinerary: payload.itinerary,
          aiNotes: payload.aiNotes,
          weatherAndSafetyAlerts: payload.weatherAndSafetyAlerts,
          recommendedHotels: payload.recommendedHotels,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', userId, 'trips', safeTripId), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setSuccessMsg(t.tripSavedToast);
      onClearEditingTrip();
      onTripSaved(safeTripId);
    } catch (err) {
      try {
        handleFirestoreError(err, editingTrip ? OperationType.UPDATE : OperationType.CREATE, tripPath);
      } catch {
        // Logged structured Firestore error; display readable message to user below
      }
      setError(formatFriendlyFirestoreError(err));
    } finally {
      saveInFlightRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center max-w-3xl mx-auto space-y-2 pb-1">
        {editingTrip && (
          <p className="text-xs font-medium text-emerald-700">{t.plannerReplanTag}</p>
        )}
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900">
          {editingTrip ? t.plannerReplanHeading : t.plannerHeading}
        </h1>
        <p className="text-sm sm:text-base text-slate-600">{t.plannerSubtitle}</p>

        {editingTrip && (
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={onClearEditingTrip}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              {t.exitReplanMode}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 bg-orange-50 border border-orange-200 rounded-xl text-sm text-orange-900">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Trip Configuration Form */}
        <section className="lg:col-span-7 bg-white border border-emerald-100 rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {t.step1Title}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="trip-title" className="block text-xs font-medium text-slate-700 mb-1">
                {t.tripTitleLabel}
              </label>
              <input
                id="trip-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="trip-start" className="block text-xs font-medium text-slate-700 mb-1">
                {t.startingPointLabel}
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-emerald-700 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="trip-start"
                  type="text"
                  value={startingPoint}
                  onChange={(e) => setStartingPoint(e.target.value)}
                  placeholder="City, State (e.g. Pune, Maharashtra)"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="trip-end" className="block text-xs font-medium text-slate-700 mb-1">
                {t.endingPointLabel}
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-orange-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="trip-end"
                  type="text"
                  value={endingPoint}
                  onChange={(e) => setEndingPoint(e.target.value)}
                  placeholder="City, State (e.g. Jaipur, Rajasthan)"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="trip-days" className="block text-xs font-medium text-slate-700 mb-1">
                {t.daysLabel}
              </label>
              <input
                id="trip-days"
                type="number"
                min={1}
                max={30}
                value={days}
                onChange={(e) => setDays(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="trip-travellers" className="block text-xs font-medium text-slate-700 mb-1">
                {t.travellersLabel}
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleTravellersChange(travellers - 1)}
                  aria-label="Decrease travellers"
                  className="px-3 py-2 border border-slate-200 rounded-lg hover:bg-emerald-50 text-sm font-semibold"
                >
                  −
                </button>
                <div className="relative flex-1">
                  <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="trip-travellers"
                    type="number"
                    min={1}
                    max={50}
                    value={travellers}
                    onChange={(e) => handleTravellersChange(Number(e.target.value) || 1)}
                    className="w-full pl-9 pr-3 py-2 text-sm font-mono-tabular border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleTravellersChange(travellers + 1)}
                  aria-label="Increase travellers"
                  className="px-3 py-2 border border-slate-200 rounded-lg hover:bg-emerald-50 text-sm font-semibold"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="trip-date" className="block text-xs font-medium text-slate-700 mb-1">
                {t.startDateLabel}
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="trip-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono-tabular border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              {endDate && (
                <p className="text-[11px] text-slate-500 mt-1 font-mono-tabular">
                  {startDate} → {endDate}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="trip-budget-pp" className="block text-xs font-medium text-slate-700 mb-1">
                {t.budgetPerPersonLabel}
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-emerald-700 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="trip-budget-pp"
                  type="number"
                  min={500}
                  step={500}
                  value={budgetPerPerson}
                  onChange={(e) => {
                    setBudgetPerPerson(Math.max(0, Number(e.target.value) || 0));
                    setCustomTotalBudget(null);
                  }}
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono-tabular border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Travel Preferences */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="block text-xs font-medium text-slate-700">
              {t.travelPrefsLabel}
            </label>
            <div className="flex flex-wrap gap-2">
              {TRAVEL_PREFERENCES.map((pref) => {
                const active = travelPreferences.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => togglePreference(pref)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-orange-600 text-white border-orange-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-orange-50'
                    }`}
                  >
                    {t.prefLabels[pref] || pref}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transportation Preference */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="block text-xs font-medium text-slate-700">
              {t.step2Title}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TRANSPORT_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTransportationPreference(mode)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    transportationPreference === mode
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {mode === 'Train' ? (
                    <Train className="w-3.5 h-3.5 shrink-0" />
                  ) : mode.includes('Bus') ? (
                    <Bus className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Compass className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{t.transportLabels[mode] || mode}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-600 bg-emerald-50/70 rounded-lg p-3 leading-relaxed">
              {fareEstimate.rateExplanation} ~{fareEstimate.estimatedDistanceKm} km (₹{fareEstimate.farePerPersonInr.toLocaleString('en-IN')}/{t.perPersonLabel}).
            </p>
          </div>

          {/* Selected Tourist & Cultural Stops */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-medium text-slate-700">
                {t.step3Title} ({selectedDestinations.length})
              </label>
            </div>

            <div className="flex gap-2">
              <select
                value={addDestId}
                onChange={(e) => setAddDestId(e.target.value)}
                aria-label={t.addStopPlaceholder}
                className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">{t.addStopPlaceholder}</option>
                <optgroup label={t.navDestinations}>
                  {POPULAR_DESTINATIONS.filter((d) => !activeDestIds.includes(d.id)).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.city}, {d.state})
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t.navHiddenIndia}>
                  {HIDDEN_INDIA_PLACES.filter((p) => !activeDestIds.includes(p.id)).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.subcategory} ({p.state})
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t.navCommunity}>
                  {COMMUNITY_INITIATIVES.filter((c) => !activeDestIds.includes(c.id)).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.category} ({c.state})
                    </option>
                  ))}
                </optgroup>
              </select>
              <button
                type="button"
                disabled={!addDestId}
                onClick={() => {
                  if (addDestId) {
                    handlePlannerToggleStop(addDestId);
                    setAddDestId('');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {t.addStopBtn}
              </button>
            </div>

            {selectedDestinations.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selectedDestinations.map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => handlePlannerToggleStop(dest.id)}
                    title={t.removeStopLabel}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-950 hover:border-orange-300"
                  >
                    <span>{dest.name}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-emerald-700">{dest.state}</span>
                    <span className="ml-1 text-slate-500">×</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">{t.noStopsYet}</p>
            )}
          </div>

          {editingTrip && (
            <div className="pt-2 border-t border-slate-100">
              <label htmlFor="replan-note" className="block text-xs font-medium text-slate-700 mb-1">
                {t.replanNoteLabel}
              </label>
              <input
                id="replan-note"
                type="text"
                value={replanReason}
                onChange={(e) => setReplanReason(e.target.value)}
                placeholder={t.replanNotePlaceholder}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              disabled={generating}
              onClick={() => handleGenerateItinerary()}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : editingTrip ? (
                <RefreshCw className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {generating
                  ? t.generatingAiBtn
                  : editingTrip
                    ? t.replanAiBtn
                    : t.generateAiBtn}
              </span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveTrip}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>
                {saving
                  ? t.savingTripBtn
                  : editingTrip
                    ? t.updateSavedTripBtn
                    : t.saveMyTripBtn}
              </span>
            </button>
          </div>
        </section>

        {/* Right: Dynamic Budget Calculator & Realism Check */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-emerald-100 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs text-slate-500">{t.plannedTotalBudget}</p>
                <p className="font-mono-tabular text-2xl font-bold text-slate-900">
                  ₹{totalBudget.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">
                  {t.perPersonLabel} ({travellers} {t.travellersUnit})
                </p>
                <p className="font-mono-tabular text-base font-semibold text-emerald-800">
                  ₹{Math.round(totalBudget / Math.max(1, travellers)).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            {isBudgetUnrealistic && (
              <div
                role="status"
                className="p-3.5 bg-orange-50 border border-orange-200 rounded-xl space-y-2"
              >
                <div className="flex items-start gap-2 text-orange-900">
                  <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold">
                      {t.budgetFeasibilityTitle}: ₹{Math.round(totalBudget / Math.max(1, travellers)).toLocaleString('en-IN')}/{t.perPersonLabel}
                    </p>
                    <p className="mt-1 text-orange-800">
                      {days} {t.daysUnit} · {travellers} {t.travellersUnit} · {t.transportLabels[transportationPreference] || transportationPreference} · ~{fareEstimate.estimatedDistanceKm} km —{' '}
                      <strong className="font-mono-tabular">
                        ₹{fareEstimate.minimumRealisticTripCostInr.toLocaleString('en-IN')}
                      </strong>{' '}
                      (₹
                      {Math.round(
                        fareEstimate.minimumRealisticTripCostInr / Math.max(1, travellers)
                      ).toLocaleString('en-IN')}
                      /{t.perPersonLabel}).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const recommendedPP =
                      Math.ceil(
                        fareEstimate.minimumRealisticTripCostInr / Math.max(1, travellers) / 100
                      ) * 100;
                    setBudgetPerPerson(recommendedPP);
                    setCustomTotalBudget(null);
                  }}
                  className="w-full py-1.5 px-3 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  {t.adjustBudgetBtn}
                </button>
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-800">
                {t.costBreakdownTitle} (₹{totalBudget.toLocaleString('en-IN')})
              </p>
              {[
                { label: t.transportationLabel, value: fareEstimate.breakdown.transportation },
                { label: t.accommodationLabel, value: fareEstimate.breakdown.accommodation },
                { label: t.foodDiningLabel, value: fareEstimate.breakdown.food },
                { label: t.localTravelLabel, value: fareEstimate.breakdown.localTravel },
                { label: t.otherExpensesLabel, value: fareEstimate.breakdown.other },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-b-0"
                >
                  <span className="text-slate-600">{row.label}</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    ₹{row.value.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            <div className="text-xs text-slate-500 pt-1">
              {t.realisticBaselineNote}:{' '}
              <span className="font-mono-tabular font-semibold text-slate-800">
                ₹{fareEstimate.minimumRealisticTripCostInr.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {activeAlternatives.length > 0 && (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 space-y-3">
              <h3 className="font-display text-base font-semibold text-emerald-950">
                {t.aiAlternativesTitle}
              </h3>
              <div className="space-y-2.5">
                {activeAlternatives.map((alt, idx) => (
                  <div key={idx} className="bg-white border border-emerald-100 rounded-lg p-3 text-xs">
                    <p className="font-semibold text-slate-900">
                      {alt.name} · <span className="text-emerald-700">{alt.state}</span>
                    </p>
                    <p className="text-slate-600 mt-1 leading-relaxed">{alt.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommended Hotels Card (AI + Verified Directory) */}
          {(activeRecommendedHotels.length > 0 || matchingVerifiedHotels.length > 0) && (
            <div className="bg-white border border-emerald-100 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Hotel className="w-4 h-4 text-emerald-700" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {t.recommendedHotelsTitle}
                </h3>
              </div>
              <div className="space-y-2.5">
                {activeRecommendedHotels.map((h, idx) => (
                  <div key={`ai-h-${idx}`} className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-3 text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">{h.name}</p>
                      <span className="text-orange-700 font-medium">{h.type}</span>
                    </div>
                    <p className="text-slate-600">{h.area}</p>
                    <p className="font-mono-tabular font-semibold text-emerald-800">{h.approxPricePerNight}</p>
                  </div>
                ))}
                {matchingVerifiedHotels.map((vh) => (
                  <div key={vh.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">{vh.name}</p>
                      <span className="text-orange-600 font-semibold">{vh.starRating}★</span>
                    </div>
                    <p className="text-slate-600">{vh.city}, {vh.state}</p>
                    <a
                      href={vh.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                    >
                      <span>{t.officialPortal}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Day-Wise Itinerary + Live Google Map Side by Side After Planning */}
      {(activeItinerary.length > 0 || activeAiNotes || activeWeatherAlerts) && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <section className="xl:col-span-7 bg-white border border-emerald-100 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  {t.dayWiseItineraryTitle}
                </h2>
                {isTranslating && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {t.translatingContent}
                  </span>
                )}
              </div>
              <span className="text-xs font-mono-tabular text-emerald-800 font-medium">
                {activeItinerary.length} {t.daysUnit} · {travellers} {t.travellersUnit} ·{' '}
                {t.transportLabels[transportationPreference] || transportationPreference}
              </span>
            </div>

            {activeAiNotes && (
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-4 text-sm text-emerald-950 leading-relaxed">
                <strong className="font-semibold">{t.seasonalBudgetGuidance}:</strong> {activeAiNotes}
              </div>
            )}

            {activeWeatherAlerts && (
              <div className="bg-orange-50/80 border border-orange-200 rounded-xl p-4 text-sm text-orange-950 leading-relaxed flex items-start gap-2.5">
                <CloudSun className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold">{t.weatherSafetyTitle}:</strong>{' '}
                  <span>{activeWeatherAlerts}</span>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {activeItinerary.map((dayItem) => {
                const isEditing = editingDayNum === dayItem.day && dayDraft;
                const isRegen = regeneratingDay === dayItem.day;
                const isMapSelected = selectedMapDay === dayItem.day;
                const displayDate = dayItem.date || computeDayDate(startDate, dayItem.day);

                return (
                  <div
                    key={dayItem.day}
                    className={`border rounded-xl p-4 sm:p-5 space-y-3 bg-[#FBFDFB] transition-colors ${
                      isMapSelected
                        ? 'border-orange-500 ring-1 ring-orange-400/40'
                        : 'border-emerald-200/80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedMapDay((prev) => (prev === dayItem.day ? null : dayItem.day))
                            }
                            aria-pressed={isMapSelected}
                            className={`inline-flex items-center gap-1 font-bold rounded px-1.5 py-0.5 transition-colors ${
                              isMapSelected
                                ? 'bg-orange-600 text-white'
                                : 'text-orange-700 hover:bg-orange-50'
                            }`}
                          >
                            <MapPin className="w-3 h-3" />
                            {t.dayLabel} {dayItem.day}
                          </button>
                          {displayDate && (
                            <span className="font-mono-tabular text-slate-500">({displayDate})</span>
                          )}
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-600">{dayItem.timings}</span>
                        </div>
                        {isEditing ? (
                          <input
                            type="text"
                            value={dayDraft.title}
                            onChange={(e) => setDayDraft({ ...dayDraft, title: e.target.value })}
                            className="w-full sm:w-96 mt-1 px-2.5 py-1.5 text-sm font-semibold border border-emerald-300 rounded-lg bg-white"
                          />
                        ) : (
                          <h3 className="font-display text-lg font-semibold text-slate-900">
                            {dayItem.title}
                          </h3>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-tabular text-xs font-semibold text-emerald-800 mr-1">
                          ~₹{Number(dayItem.estimatedExpenseInr || 0).toLocaleString('en-IN')} · {dayItem.distanceKm} km
                        </span>

                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={handleSaveDayEdit}
                              className="px-2.5 py-1 text-xs font-semibold bg-emerald-700 text-white rounded-md hover:bg-emerald-800"
                            >
                              {t.saveDayEditBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDayNum(null);
                                setDayDraft(null);
                              }}
                              className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 text-slate-600 rounded-md hover:bg-slate-50"
                            >
                              {t.cancel}
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEditDay(dayItem)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-md hover:bg-emerald-50"
                            >
                              <Edit3 className="w-3 h-3" />
                              {t.edit}
                            </button>
                            <button
                              type="button"
                              disabled={isRegen}
                              onClick={() => handleRegenerateSingleDay(dayItem)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-orange-50 border border-orange-200 text-orange-800 rounded-md hover:bg-orange-100 disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3 h-3 ${isRegen ? 'animate-spin' : ''}`} />
                              {isRegen ? t.regeneratingDayBtn : t.regenerateDayBtn}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Morning / Afternoon / Evening Schedule */}
                    {isEditing ? (
                      <div className="grid grid-cols-1 gap-2.5 text-xs">
                        <div>
                          <label className="font-semibold text-slate-700">{t.morningLabel}</label>
                          <textarea
                            rows={2}
                            value={dayDraft.morning || ''}
                            onChange={(e) => setDayDraft({ ...dayDraft, morning: e.target.value })}
                            className="w-full mt-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-slate-700">{t.afternoonLabel}</label>
                          <textarea
                            rows={2}
                            value={dayDraft.afternoon || ''}
                            onChange={(e) => setDayDraft({ ...dayDraft, afternoon: e.target.value })}
                            className="w-full mt-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-slate-700">{t.eveningLabel}</label>
                          <textarea
                            rows={2}
                            value={dayDraft.evening || ''}
                            onChange={(e) => setDayDraft({ ...dayDraft, evening: e.target.value })}
                            className="w-full mt-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="font-semibold text-slate-700">{t.foodRestaurantsLabel}</label>
                            <input
                              type="text"
                              value={dayDraft.foodAndRestaurants || ''}
                              onChange={(e) =>
                                setDayDraft({ ...dayDraft, foodAndRestaurants: e.target.value })
                              }
                              className="w-full mt-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                            />
                          </div>
                          <div>
                            <label className="font-semibold text-slate-700">{t.dailyExpenseLabel} (₹)</label>
                            <input
                              type="number"
                              value={dayDraft.estimatedExpenseInr}
                              onChange={(e) =>
                                setDayDraft({
                                  ...dayDraft,
                                  estimatedExpenseInr: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full mt-1 px-2.5 py-1.5 font-mono-tabular border border-slate-200 rounded-lg bg-white"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="font-semibold text-slate-700">{t.highlightsLabel}</label>
                          <textarea
                            rows={2}
                            value={dayDraft.highlights || ''}
                            onChange={(e) => setDayDraft({ ...dayDraft, highlights: e.target.value })}
                            className="w-full mt-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        {(dayItem.morning || dayItem.afternoon || dayItem.evening) && (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                            {dayItem.morning && (
                              <div className="bg-amber-50/70 border border-amber-100 rounded-lg p-2.5 space-y-1">
                                <div className="flex items-center gap-1 font-semibold text-amber-900">
                                  <Sunrise className="w-3.5 h-3.5 text-orange-600" />
                                  <span>{t.morningLabel}</span>
                                </div>
                                <p className="text-slate-700 leading-relaxed">{dayItem.morning}</p>
                              </div>
                            )}
                            {dayItem.afternoon && (
                              <div className="bg-orange-50/60 border border-orange-100 rounded-lg p-2.5 space-y-1">
                                <div className="flex items-center gap-1 font-semibold text-orange-900">
                                  <Sun className="w-3.5 h-3.5 text-orange-600" />
                                  <span>{t.afternoonLabel}</span>
                                </div>
                                <p className="text-slate-700 leading-relaxed">{dayItem.afternoon}</p>
                              </div>
                            )}
                            {dayItem.evening && (
                              <div className="bg-emerald-50/70 border border-emerald-100 rounded-lg p-2.5 space-y-1">
                                <div className="flex items-center gap-1 font-semibold text-emerald-950">
                                  <Sunset className="w-3.5 h-3.5 text-emerald-700" />
                                  <span>{t.eveningLabel}</span>
                                </div>
                                <p className="text-slate-700 leading-relaxed">{dayItem.evening}</p>
                              </div>
                            )}
                          </div>
                        )}

                        {dayItem.places?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            {dayItem.places.map((pl, idx) => (
                              <span
                                key={`${dayItem.day}-${idx}`}
                                className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700"
                              >
                                <MapPin className="w-3 h-3 text-emerald-700" />
                                <span>{pl}</span>
                                <button
                                  type="button"
                                  aria-label={`${t.removeStopLabel}: ${pl}`}
                                  onClick={() => handleRemovePlaceFromDay(dayItem.day, idx)}
                                  className="text-slate-400 hover:text-orange-600 ml-0.5"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          {dayItem.foodAndRestaurants && (
                            <div className="flex items-start gap-2 bg-white border border-slate-100 rounded-lg p-2.5">
                              <Utensils className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold text-slate-800">{t.foodRestaurantsLabel}</p>
                                <p className="text-slate-600 leading-relaxed">{dayItem.foodAndRestaurants}</p>
                              </div>
                            </div>
                          )}

                          {dayItem.openingHoursAndDuration && (
                            <div className="flex items-start gap-2 bg-white border border-slate-100 rounded-lg p-2.5">
                              <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold text-slate-800">{t.openingHoursLabel}</p>
                                <p className="text-slate-600 leading-relaxed">{dayItem.openingHoursAndDuration}</p>
                              </div>
                            </div>
                          )}
                        </div>

                        {dayItem.highlights && (
                          <p className="text-xs text-slate-600 leading-relaxed">{dayItem.highlights}</p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-800 pt-2 border-t border-slate-100">
                          <span>
                            <strong>{t.transportLabel}:</strong> {dayItem.transportSuggestion}
                          </span>
                          <span className="font-mono-tabular">
                            {dayItem.estimatedTravelTime ? `${t.travelTimeLabel}: ${dayItem.estimatedTravelTime} · ` : ''}
                            {t.distanceLabel}: {dayItem.distanceKm} km
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="xl:col-span-5 xl:sticky xl:top-24 bg-white border border-emerald-100 rounded-xl p-5 sm:p-6">
            <MyTripMap
              trip={{
                id: editingTrip?.id || 'preview_planned_trip',
                userId,
                title: title.trim() || 'Planned Trip',
                coverImage,
                startingPoint: startingPoint.trim() || 'New Delhi, Delhi',
                endingPoint: endingPoint.trim() || 'Jaipur, Rajasthan',
                days,
                travellers,
                startDate,
                endDate,
                transportationPreference,
                travelPreferences,
                selectedLanguage: language,
                selectedDestinationIds: activeDestIds,
                budgetPerPerson: Math.round(totalBudget / Math.max(1, travellers)),
                totalBudget: Math.round(totalBudget),
                realisticMinimumEstimate: Math.round(fareEstimate.minimumRealisticTripCostInr),
                budgetBreakdown: fareEstimate.breakdown,
                itinerary: activeItinerary,
                aiNotes: activeAiNotes,
                weatherAndSafetyAlerts: activeWeatherAlerts,
                recommendedHotels: activeRecommendedHotels,
                status: 'planned',
              }}
              mapsApiKey={mapsApiKey}
              selectedDay={selectedMapDay}
              onSelectDay={setSelectedMapDay}
            />
          </aside>
        </div>
      )}
    </div>
  );
};
