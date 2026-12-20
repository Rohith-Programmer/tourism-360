import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CloudSun,
  Compass,
  Edit3,
  Eye,
  Hotel,
  IndianRupee,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Users,
  Utensils,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { COMMUNITY_INITIATIVES } from '../data/communityEmpowerment';
import { POPULAR_DESTINATIONS } from '../data/destinations';
import { HIDDEN_INDIA_CULTURE } from '../data/hiddenIndia';
import { HIDDEN_INDIA_PLACES } from '../data/hiddenIndiaPlaces';
import { useLanguage } from '../i18n/LanguageContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { TripPlan } from '../types/tourism';
import {
  FALLBACK_TRIP_COVER,
  formatFriendlyFirestoreError,
  removeExperienceFromTrip,
  resolveExperiencesByIds,
} from '../utils/tripPersistence';
import { MyTripMap } from './MyTripMap';

interface MyTripViewProps {
  userId: string;
  trips: TripPlan[];
  loading: boolean;
  mapsApiKey: string;
  initialSelectedTripId?: string | null;
  onSelectTripId?: (tripId: string | null) => void;
  onNotify?: (message: string, type?: 'success' | 'error') => void;
  onReplanTrip: (trip: TripPlan) => void;
  onGoToPlanner: () => void;
}

export const MyTripView: React.FC<MyTripViewProps> = ({
  userId,
  trips,
  loading,
  mapsApiKey,
  initialSelectedTripId = null,
  onSelectTripId,
  onNotify,
  onReplanTrip,
  onGoToPlanner,
}) => {
  const { t, language, translateJson, isTranslating } = useLanguage();
  const [selectedTripId, setSelectedTripId] = useState<string | null>(initialSelectedTripId);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [removingStopId, setRemovingStopId] = useState<string | null>(null);
  const [selectedMapDay, setSelectedMapDay] = useState<number | null>(null);

  useEffect(() => {
    if (initialSelectedTripId) {
      setSelectedTripId(initialSelectedTripId);
    }
  }, [initialSelectedTripId]);

  const handleSelectTrip = (id: string | null) => {
    setSelectedTripId(id);
    setSelectedMapDay(null);
    onSelectTripId?.(id);
  };

  const [translatedTripData, setTranslatedTripData] = useState<{
    tripId: string;
    lang: string;
    itinerary: TripPlan['itinerary'];
    aiNotes: string;
    weatherAndSafetyAlerts: string;
  } | null>(null);

  const activeTrip = trips.find((tItem) => tItem.id === selectedTripId) || trips[0] || null;

  // Auto-translate active saved trip content when user selects another language
  useEffect(() => {
    if (!activeTrip) {
      setTranslatedTripData(null);
      return;
    }
    const baseLang = activeTrip.selectedLanguage || 'en';
    if (language === baseLang) {
      setTranslatedTripData(null);
      return;
    }

    let cancelled = false;
    const key = `saved_trip_${activeTrip.id}_${activeTrip.itinerary?.length || 0}_${(activeTrip.aiNotes || '').length}`;
    translateJson(key, {
      itinerary: activeTrip.itinerary || [],
      aiNotes: activeTrip.aiNotes || '',
      weatherAndSafetyAlerts: activeTrip.weatherAndSafetyAlerts || '',
    }).then((res) => {
      if (!cancelled && res) {
        setTranslatedTripData({
          tripId: activeTrip.id,
          lang: language,
          itinerary: res.itinerary || activeTrip.itinerary || [],
          aiNotes: res.aiNotes ?? activeTrip.aiNotes,
          weatherAndSafetyAlerts:
            res.weatherAndSafetyAlerts ?? activeTrip.weatherAndSafetyAlerts ?? '',
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeTrip, language, translateJson]);

  const activeItinerary =
    translatedTripData &&
    activeTrip &&
    translatedTripData.tripId === activeTrip.id &&
    translatedTripData.lang === language
      ? translatedTripData.itinerary
      : activeTrip?.itinerary || [];

  const activeNotes =
    translatedTripData &&
    activeTrip &&
    translatedTripData.tripId === activeTrip.id &&
    translatedTripData.lang === language
      ? translatedTripData.aiNotes
      : activeTrip?.aiNotes || '';

  const activeAlerts =
    translatedTripData &&
    activeTrip &&
    translatedTripData.tripId === activeTrip.id &&
    translatedTripData.lang === language
      ? translatedTripData.weatherAndSafetyAlerts
      : activeTrip?.weatherAndSafetyAlerts || '';

  const resolveTripCover = (trip: TripPlan): string => {
    if (trip.coverImage) return trip.coverImage;
    const firstId = trip.selectedDestinationIds?.[0];
    if (firstId) {
      const p = POPULAR_DESTINATIONS.find((d) => d.id === firstId);
      if (p?.imagePath) return p.imagePath;
      const h = HIDDEN_INDIA_PLACES.find((d) => d.id === firstId);
      if (h?.imagePath) return h.imagePath;
      const c = COMMUNITY_INITIATIVES.find((d) => d.id === firstId);
      if (c?.imagePath) return c.imagePath;
      const hc = HIDDEN_INDIA_CULTURE.find((d) => d.id === firstId);
      if (hc?.imagePath) return hc.imagePath;
    }
    return FALLBACK_TRIP_COVER;
  };

  const resolvedStops = useMemo(() => {
    if (!activeTrip) return [];
    return resolveExperiencesByIds(
      activeTrip.selectedDestinationIds || [],
      activeTrip.savedExperiences
    );
  }, [activeTrip]);

  const handleRemoveStopFromTrip = async (trip: TripPlan, experienceId: string) => {
    if (trip.status === 'completed' || removingStopId) return;
    const removed = removeExperienceFromTrip(trip, experienceId);
    if (!removed.changed) return;

    setRemovingStopId(experienceId);
    const path = `users/${userId}/trips/${trip.id}`;
    try {
      await updateDoc(doc(db, 'users', userId, 'trips', trip.id), {
        selectedDestinationIds: removed.selectedDestinationIds,
        savedExperiences: removed.savedExperiences,
        updatedAt: serverTimestamp(),
      });
      onNotify?.('Removed experience from trip.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        // Logged above
      }
      onNotify?.(formatFriendlyFirestoreError(err), 'error');
    } finally {
      setRemovingStopId(null);
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    setDeletingId(tripId);
    const path = `users/${userId}/trips/${tripId}`;
    try {
      await deleteDoc(doc(db, 'users', userId, 'trips', tripId));
      setConfirmDeleteId(null);
      if (selectedTripId === tripId) {
        handleSelectTrip(null);
      }
      onNotify?.('Trip deleted.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch {
        // Logged above
      }
      onNotify?.(formatFriendlyFirestoreError(err), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusChange = async (
    trip: TripPlan,
    nextStatus: 'planned' | 'active' | 'completed'
  ) => {
    if (trip.status === 'completed') return;
    setUpdatingStatusId(trip.id);
    const path = `users/${userId}/trips/${trip.id}`;
    try {
      await updateDoc(doc(db, 'users', userId, 'trips', trip.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        // Logged above
      }
      onNotify?.(formatFriendlyFirestoreError(err), 'error');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center max-w-3xl mx-auto space-y-2 pb-1">
        <p className="text-xs font-medium text-emerald-700">{t.myTripsTagline}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900">
          {t.myTripsHeading}
        </h1>
        <p className="text-sm sm:text-base text-slate-600">{t.myTripsSubtitle}</p>

        <div className="pt-2 flex justify-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => (activeTrip ? onReplanTrip(activeTrip) : onGoToPlanner())}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            {t.replanMyTripBtn}
          </button>
          <button
            type="button"
            onClick={onGoToPlanner}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {t.navTripPlanner}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 h-64 bg-white border border-emerald-100 rounded-xl animate-pulse" />
          <div className="lg:col-span-8 h-96 bg-white border border-emerald-100 rounded-xl animate-pulse" />
        </div>
      ) : trips.length === 0 ? (
        <div className="bg-white border border-emerald-100 rounded-xl p-10 text-center space-y-3">
          <Compass className="w-8 h-8 text-emerald-700 mx-auto" />
          <h2 className="font-display text-xl font-semibold text-slate-900">
            {t.noSavedTripsTitle}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{t.noSavedTripsDesc}</p>
          <button
            type="button"
            onClick={onGoToPlanner}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t.createFirstTripBtn}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Saved Trip Cards Grid (always visible so users see cards with cover image, View/Edit/Delete) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {trips.map((trip) => {
              const isSelected = activeTrip?.id === trip.id;
              const cover = resolveTripCover(trip);
              const stopCount = trip.selectedDestinationIds?.length || 0;
              const isConfirming = confirmDeleteId === trip.id;

              return (
                <article
                  key={trip.id}
                  className={`bg-white border rounded-xl overflow-hidden flex flex-col transition-all ${
                    isSelected
                      ? 'border-emerald-600 shadow-md ring-1 ring-emerald-600/20'
                      : 'border-emerald-100 hover:shadow-sm'
                  }`}
                >
                  <div className="relative h-40 w-full bg-emerald-950 overflow-hidden">
                    <img
                      src={cover}
                      alt={trip.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_TRIP_COVER;
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
                      <span className="text-[11px] font-semibold uppercase tracking-wide bg-emerald-700/90 px-2 py-0.5 rounded">
                        {t.statusLabels[trip.status] || trip.status}
                      </span>
                      <span className="font-mono-tabular text-sm font-bold text-orange-200">
                        ₹{trip.totalBudget.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-semibold text-slate-900 line-clamp-1">
                        {trip.title}
                      </h3>
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span className="truncate">
                          {trip.startingPoint} → {trip.endingPoint}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pt-1">
                        <span className="font-mono-tabular">
                          {trip.days} {t.daysUnit}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {stopCount} {t.destinationsUnit}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {trip.travellers} {t.travellersUnit}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono-tabular">
                        <Calendar className="w-3 h-3 inline mr-1 -mt-0.5 text-orange-600" />
                        {trip.startDate}
                        {trip.endDate ? ` → ${trip.endDate}` : ''}
                      </p>
                    </div>

                    {isConfirming ? (
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                        <span className="text-orange-800 font-medium">{t.confirmDeleteMsg}</span>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={deletingId === trip.id}
                            onClick={() => handleDeleteTrip(trip.id)}
                            className="px-2.5 py-1 bg-orange-600 text-white rounded font-semibold hover:bg-orange-700"
                          >
                            {deletingId === trip.id ? t.deleting : t.confirm}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded font-medium hover:bg-slate-200"
                          >
                            {t.cancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectTrip(trip.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t.viewTripBtn}</span>
                        </button>
                        {trip.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => onReplanTrip(trip)}
                            className="inline-flex items-center justify-center gap-1 py-1.5 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{t.editTripBtn}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(trip.id)}
                          aria-label={`${t.deleteTripBtn} ${trip.title}`}
                          className="inline-flex items-center justify-center p-1.5 bg-white border border-slate-200 hover:border-orange-300 hover:text-orange-700 text-slate-600 text-xs rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Side-by-Side Trip Details (Left) + Live Google Map (Right) */}
          {activeTrip && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left: Trip Overview, Budget, Alerts, Hotels & Rich Day-Wise Itinerary */}
              <section className="xl:col-span-7 bg-white border border-emerald-100 rounded-xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="capitalize font-medium text-emerald-800">
                        {t.statusLabel}: {t.statusLabels[activeTrip.status] || activeTrip.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.transportLabels[activeTrip.transportationPreference] ||
                          activeTrip.transportationPreference}
                      </span>
                      {isTranslating && (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          {t.translatingContent}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-slate-900">
                      {activeTrip.title}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      {activeTrip.startingPoint} → {activeTrip.endingPoint}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {activeTrip.status !== 'completed' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onReplanTrip(activeTrip)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          {t.replanMyTripBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => onReplanTrip(activeTrip)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-emerald-50 text-slate-700 text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          {t.edit}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeTrip.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:border-orange-300 hover:text-orange-700 text-slate-600 text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t.delete}
                    </button>
                  </div>
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-emerald-50/70 rounded-lg p-3">
                    <div className="flex items-center gap-1 text-xs text-emerald-900 mb-0.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{t.startDateLabel}</span>
                    </div>
                    <p className="font-mono-tabular text-sm font-semibold text-slate-900">
                      {activeTrip.startDate}
                    </p>
                  </div>
                  <div className="bg-emerald-50/70 rounded-lg p-3">
                    <div className="flex items-center gap-1 text-xs text-emerald-900 mb-0.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>{t.travellersUnit} / {t.daysUnit}</span>
                    </div>
                    <p className="font-mono-tabular text-sm font-semibold text-slate-900">
                      {activeTrip.travellers} · {activeTrip.days} {t.daysUnit}
                    </p>
                  </div>
                  <div className="bg-orange-50/70 rounded-lg p-3">
                    <div className="flex items-center gap-1 text-xs text-orange-900 mb-0.5">
                      <IndianRupee className="w-3.5 h-3.5" />
                      <span>{t.plannedTotalBudget}</span>
                    </div>
                    <p className="font-mono-tabular text-sm font-semibold text-slate-900">
                      ₹{activeTrip.totalBudget.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="bg-orange-50/70 rounded-lg p-3">
                    <div className="flex items-center gap-1 text-xs text-orange-900 mb-0.5">
                      <IndianRupee className="w-3.5 h-3.5" />
                      <span>{t.perPersonLabel}</span>
                    </div>
                    <p className="font-mono-tabular text-sm font-semibold text-slate-900">
                      ₹{activeTrip.budgetPerPerson.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                {/* Status Controls */}
                {activeTrip.status !== 'completed' && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500">{t.tripProgressLabel}:</span>
                    {(['planned', 'active', 'completed'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={updatingStatusId === activeTrip.id}
                        onClick={() => handleStatusChange(activeTrip, st)}
                        className={`px-3 py-1 rounded-md font-medium transition-colors ${
                          activeTrip.status === st
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-emerald-100'
                        }`}
                      >
                        {st === 'completed' ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> {t.markCompleted}
                          </span>
                        ) : (
                          t.statusLabels[st] || st
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {/* Selected Destinations, Hidden Culture & Community Experiences */}
                {resolvedStops.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-700">
                      {t.selectedStops} ({resolvedStops.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {resolvedStops.map((stop) => (
                        <div
                          key={stop.id}
                          className="flex items-start gap-2.5 bg-emerald-50/50 border border-emerald-100 rounded-lg p-2.5 text-xs"
                        >
                          <img
                            src={stop.imagePath || FALLBACK_TRIP_COVER}
                            alt={stop.name}
                            className="w-12 h-12 rounded-md object-cover shrink-0 bg-emerald-100"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = FALLBACK_TRIP_COVER;
                            }}
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-start justify-between gap-1.5">
                              <p className="font-semibold text-slate-900 line-clamp-1">{stop.name}</p>
                              {activeTrip.status !== 'completed' && (
                                <button
                                  type="button"
                                  disabled={removingStopId === stop.id}
                                  onClick={() => handleRemoveStopFromTrip(activeTrip, stop.id)}
                                  aria-label={`Remove ${stop.name} from trip`}
                                  className="text-slate-400 hover:text-orange-600 shrink-0 disabled:opacity-40"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                            <p className="text-[11px] text-orange-700 font-medium line-clamp-1">
                              {stop.category} · {stop.location}, {stop.state}
                            </p>
                            {stop.description && (
                              <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                                {stop.description}
                              </p>
                            )}
                            {stop.estimatedPrice && (
                              <p className="text-[11px] font-mono-tabular font-semibold text-emerald-800">
                                {stop.estimatedPrice}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Travel Preferences */}
                {activeTrip.travelPreferences && activeTrip.travelPreferences.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700">{t.travelPrefsLabel}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeTrip.travelPreferences.map((pref) => (
                        <span
                          key={pref}
                          className="inline-flex items-center text-xs font-medium text-orange-900 bg-orange-50 border border-orange-200 rounded-md px-2.5 py-1"
                        >
                          {t.prefLabels[pref] || pref}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Budget Breakdown */}
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    {t.budgetBreakdownTitle}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {[
                      { label: t.transportationLabel, value: activeTrip.budgetBreakdown.transportation },
                      { label: t.accommodationLabel, value: activeTrip.budgetBreakdown.accommodation },
                      { label: t.foodDiningLabel, value: activeTrip.budgetBreakdown.food },
                      { label: t.localTravelLabel, value: activeTrip.budgetBreakdown.localTravel },
                      { label: t.otherExpensesLabel, value: activeTrip.budgetBreakdown.other },
                    ].map((item) => (
                      <div key={item.label} className="border border-slate-200 rounded-lg p-2.5">
                        <p className="text-[11px] text-slate-500 truncate">{item.label}</p>
                        <p className="font-mono-tabular text-sm font-semibold text-slate-900 mt-0.5">
                          ₹{item.value.toLocaleString('en-IN')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Trip Notes & Weather Alerts */}
                {activeNotes && (
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 text-xs text-emerald-950 leading-relaxed">
                    <strong className="font-semibold">{t.tripNotesTitle}:</strong> {activeNotes}
                  </div>
                )}

                {activeAlerts && (
                  <div className="bg-orange-50/80 border border-orange-200 rounded-lg p-3.5 text-xs text-orange-950 leading-relaxed flex items-start gap-2">
                    <CloudSun className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-semibold">{t.weatherSafetyTitle}:</strong> {activeAlerts}
                    </div>
                  </div>
                )}

                {/* Recommended Hotels saved with trip */}
                {activeTrip.recommendedHotels && activeTrip.recommendedHotels.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-display text-base font-semibold text-slate-900 flex items-center gap-1.5">
                      <Hotel className="w-4 h-4 text-emerald-700" />
                      {t.recommendedHotelsTitle}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeTrip.recommendedHotels.map((h, idx) => (
                        <div key={idx} className="border border-slate-200 rounded-lg p-3 text-xs space-y-0.5">
                          <p className="font-semibold text-slate-900">{h.name}</p>
                          <p className="text-slate-600">{h.area} · {h.type}</p>
                          <p className="font-mono-tabular font-semibold text-emerald-800">{h.approxPricePerNight}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Day-Wise Itinerary */}
                {activeItinerary.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {t.dayWiseItineraryTitle}
                    </h3>
                    <div className="space-y-3">
                      {activeItinerary.map((day) => {
                        const isMapSelected = selectedMapDay === day.day;
                        return (
                        <div
                          key={day.day}
                          className={`border rounded-xl p-4 space-y-2.5 bg-[#FBFDFB] transition-colors ${
                            isMapSelected
                              ? 'border-orange-500 ring-1 ring-orange-400/40'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedMapDay((prev) => (prev === day.day ? null : day.day))
                              }
                              aria-pressed={isMapSelected}
                              className={`inline-flex items-center gap-1 font-semibold rounded px-1.5 py-0.5 transition-colors ${
                                isMapSelected
                                  ? 'bg-orange-600 text-white'
                                  : 'text-orange-700 hover:bg-orange-50'
                              }`}
                            >
                              <MapPin className="w-3 h-3" />
                              {t.dayLabel} {day.day}
                              {day.date ? ` (${day.date})` : ''}
                            </button>
                            <span className="text-slate-600">· {day.timings}</span>
                            <span className="font-mono-tabular text-emerald-800 font-semibold">
                              ~₹{Number(day.estimatedExpenseInr || 0).toLocaleString('en-IN')} · {day.distanceKm} km
                            </span>
                          </div>
                          <p className="font-display text-base font-semibold text-slate-900">
                            {day.title}
                          </p>

                          {(day.morning || day.afternoon || day.evening) && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                              {day.morning && (
                                <div className="bg-amber-50/70 rounded-lg p-2 space-y-0.5">
                                  <p className="font-semibold text-amber-900 flex items-center gap-1">
                                    <Sunrise className="w-3 h-3 text-orange-600" /> {t.morningLabel}
                                  </p>
                                  <p className="text-slate-700">{day.morning}</p>
                                </div>
                              )}
                              {day.afternoon && (
                                <div className="bg-orange-50/60 rounded-lg p-2 space-y-0.5">
                                  <p className="font-semibold text-orange-900 flex items-center gap-1">
                                    <Sun className="w-3 h-3 text-orange-600" /> {t.afternoonLabel}
                                  </p>
                                  <p className="text-slate-700">{day.afternoon}</p>
                                </div>
                              )}
                              {day.evening && (
                                <div className="bg-emerald-50/70 rounded-lg p-2 space-y-0.5">
                                  <p className="font-semibold text-emerald-950 flex items-center gap-1">
                                    <Sunset className="w-3 h-3 text-emerald-700" /> {t.eveningLabel}
                                  </p>
                                  <p className="text-slate-700">{day.evening}</p>
                                </div>
                              )}
                            </div>
                          )}

                          {day.places?.length > 0 && (
                            <p className="text-xs text-slate-700">
                              <strong className="font-medium">{t.selectedStops}:</strong>{' '}
                              {day.places.join(' → ')}
                            </p>
                          )}

                          {day.foodAndRestaurants && (
                            <p className="text-xs text-slate-700 flex items-start gap-1.5">
                              <Utensils className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                              <span>
                                <strong>{t.foodRestaurantsLabel}:</strong> {day.foodAndRestaurants}
                              </span>
                            </p>
                          )}

                          {day.openingHoursAndDuration && (
                            <p className="text-xs text-slate-600 flex items-start gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                              <span>
                                <strong>{t.openingHoursLabel}:</strong> {day.openingHoursAndDuration}
                              </span>
                            </p>
                          )}

                          <p className="text-xs text-slate-600 leading-relaxed">{day.highlights}</p>
                          <p className="text-[11px] text-emerald-800 pt-1 border-t border-slate-100">
                            {t.transportLabel}: {day.transportSuggestion}
                            {day.estimatedTravelTime ? ` · ${t.travelTimeLabel}: ${day.estimatedTravelTime}` : ''}
                          </p>
                        </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* Right: Live Google Map Beside the Trip */}
              <aside className="xl:col-span-5 xl:sticky xl:top-24 bg-white border border-emerald-100 rounded-xl p-5 sm:p-6">
                <MyTripMap
                  trip={{ ...activeTrip, itinerary: activeItinerary }}
                  mapsApiKey={mapsApiKey}
                  selectedDay={selectedMapDay}
                  onSelectDay={setSelectedMapDay}
                />
              </aside>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
