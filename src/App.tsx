import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Info,
  Loader2,
  LogOut,
  Luggage,
  MapPin,
  Menu,
  Route,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { AboutUsView } from './components/AboutUsView';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { CommunityEmpowermentView } from './components/CommunityEmpowermentView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HiddenIndiaView } from './components/HiddenIndiaView';
import { HotelsView } from './components/HotelsView';
import { LandingHomePage } from './components/LandingHomePage';
import { MyTripView } from './components/MyTripView';
import { PopularDestinationsView } from './components/PopularDestinationsView';
import { SafetyEmergencyView } from './components/SafetyEmergencyView';
import { TripPlannerView } from './components/TripPlannerView';
import { COMMUNITY_INITIATIVES } from './data/communityEmpowerment';
import {
  CURATED_DESTINATION_IDS,
  CURATED_TRIP_ID,
  buildCuratedHiddenCommunityTrip,
} from './data/curatedTrip';
import { POPULAR_DESTINATIONS } from './data/destinations';
import { HIDDEN_INDIA_CULTURE } from './data/hiddenIndia';
import { HIDDEN_INDIA_PLACES } from './data/hiddenIndiaPlaces';
import { LanguageProvider, LanguageSelector, useLanguage } from './i18n/LanguageContext';
import { SUPPORTED_LANGUAGES, SupportedLanguage } from './i18n/translations';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { ModuleId, TripPlan } from './types/tourism';
import {
  MAX_SAVED_STOPS,
  buildStarterTripFromExperience,
  formatFriendlyFirestoreError,
  mergeExperienceIntoTrip,
  removeExperienceFromTrip,
  resolveExperienceMetadata,
  sortTripsByMostRecent,
} from './utils/tripPersistence';

function Tourism360Shell({
  onBindLanguagePersist,
}: {
  onBindLanguagePersist: (fn: (lang: SupportedLanguage) => void) => void;
}) {
  const { t, language, setLanguage } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeModule, setActiveModule] = useState<ModuleId>('destinations');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  const [selectedDestinationIds, setSelectedDestinationIds] = useState<string[]>([]);
  const [trips, setTrips] = useState<TripPlan[]>([]);
  const [tripsLoading, setTripsLoading] = useState(true);
  const [editingTrip, setEditingTrip] = useState<TripPlan | null>(null);
  const [activeMyTripId, setActiveMyTripId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const selectedIdsRef = useRef<string[]>([]);
  const tripsRef = useRef<TripPlan[]>([]);
  const togglingIdsRef = useRef<Set<string>>(new Set());
  const hasSyncedLangFromFirestoreRef = useRef<string | null>(null);
  const hasAttemptedSeedRef = useRef<string | null>(null);

  selectedIdsRef.current = selectedDestinationIds;
  tripsRef.current = trips;

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ message: msg, type });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, type === 'error' ? 4200 : 3000);
  }, []);

  const navItems: Array<{
    id: ModuleId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = useMemo(
    () => [
      { id: 'destinations', label: t.navDestinations, icon: MapPin },
      { id: 'hidden-india', label: t.navHiddenIndia, icon: Compass },
      { id: 'community', label: t.navCommunity, icon: HeartHandshake },
      { id: 'hotels', label: t.navHotels, icon: Building2 },
      { id: 'trip-planner', label: t.navTripPlanner, icon: Route },
      { id: 'my-trip', label: t.navMyTrips, icon: Luggage },
      { id: 'safety', label: t.navSafety, icon: ShieldAlert },
      { id: 'about', label: t.navAbout, icon: Info },
    ],
    [t]
  );

  const [mapsApiKey, setMapsApiKey] = useState<string>(
    (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || ''
  );
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Listen to Google Maps Platform quota events
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Load Google Maps API key from server config if not baked into VITE_ env
  useEffect(() => {
    if (mapsApiKey) return;
    fetch('/api/public-config')
      .then((r) => r.json())
      .then((d) => {
        if (d?.mapsApiKey) setMapsApiKey(d.mapsApiKey);
      })
      .catch(() => {
        // Non-blocking
      });
  }, [mapsApiKey]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setSelectedDestinationIds([]);
        setTrips([]);
        setActiveMyTripId(null);
        setTripsLoading(false);
        hasSyncedLangFromFirestoreRef.current = null;
        hasAttemptedSeedRef.current = null;
      }
    });
    return () => unsub();
  }, []);

  // Persist preferred language changes to Firestore for signed-in users
  useEffect(() => {
    onBindLanguagePersist((nextLang: SupportedLanguage) => {
      if (!user) return;
      const clamped = Array.from(new Set(selectedIdsRef.current)).slice(0, 30);
      setDoc(
        doc(db, 'users', user.uid, 'preferences', 'planner'),
        {
          userId: user.uid,
          selectedDestinationIds: clamped,
          preferredLanguage: nextLang,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch((err) => {
        console.error('Language preference sync error:', err);
        showToast(formatFriendlyFirestoreError(err), 'error');
      });
    });
  }, [user, onBindLanguagePersist, showToast]);

  // Firestore real-time listeners (strictly after auth is ready and user is signed in)
  useEffect(() => {
    if (!authReady || !user) return;

    const prefPath = `users/${user.uid}/preferences/planner`;
    const prefRef = doc(db, 'users', user.uid, 'preferences', 'planner');
    const unsubPrefs = onSnapshot(
      prefRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data?.selectedDestinationIds)) {
            setSelectedDestinationIds(Array.from(new Set(data.selectedDestinationIds)));
          }
          if (
            hasSyncedLangFromFirestoreRef.current !== user.uid &&
            typeof data?.preferredLanguage === 'string' &&
            SUPPORTED_LANGUAGES.some((l) => l.code === data.preferredLanguage)
          ) {
            hasSyncedLangFromFirestoreRef.current = user.uid;
            setLanguage(data.preferredLanguage as SupportedLanguage);
          }
        }
      },
      (err) => {
        console.error('Preferences listener error:', err);
      }
    );

    setTripsLoading(true);
    const tripsQuery = query(
      collection(db, 'users', user.uid, 'trips'),
      where('userId', '==', user.uid)
    );
    const unsubTrips = onSnapshot(
      tripsQuery,
      (snapshot) => {
        const list: TripPlan[] = sortTripsByMostRecent(
          snapshot.docs.map((d) => d.data() as TripPlan)
        );
        setTrips(list);
        setTripsLoading(false);
      },
      (err) => {
        setTripsLoading(false);
        console.error('Trips listener error:', err);
        showToast(formatFriendlyFirestoreError(err), 'error');
      }
    );

    return () => {
      unsubPrefs();
      unsubTrips();
    };
  }, [authReady, user, setLanguage]);

  // One-time save of curated Hidden India + Community + Preferences + Hotels trip into user's Firestore My Trip
  useEffect(() => {
    if (!authReady || !user || tripsLoading) return;
    if (hasAttemptedSeedRef.current === user.uid) return;
    hasAttemptedSeedRef.current = user.uid;

    const seedFlagKey = `tourism360_seeded_curated_v1_${user.uid}`;
    let alreadySeeded = false;
    try {
      alreadySeeded = localStorage.getItem(seedFlagKey) === 'done';
    } catch {
      alreadySeeded = false;
    }

    const existsInFirestore = trips.some((tr) => tr.id === CURATED_TRIP_ID);
    if (alreadySeeded || existsInFirestore) {
      return;
    }

    const curatedTrip = buildCuratedHiddenCommunityTrip(user.uid, language);
    const mergedIds = Array.from(
      new Set([...CURATED_DESTINATION_IDS, ...selectedIdsRef.current])
    ).slice(0, 30);

    Promise.all([
      setDoc(doc(db, 'users', user.uid, 'trips', CURATED_TRIP_ID), {
        ...curatedTrip,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      setDoc(
        doc(db, 'users', user.uid, 'preferences', 'planner'),
        {
          userId: user.uid,
          selectedDestinationIds: mergedIds,
          preferredLanguage: language,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ])
      .then(() => {
        try {
          localStorage.setItem(seedFlagKey, 'done');
        } catch {
          // Ignore storage errors
        }
        setSelectedDestinationIds(mergedIds);
        showToast(t.tripSavedToast);
      })
      .catch((err) => {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/trips/${CURATED_TRIP_ID}`);
      });
  }, [authReady, user, tripsLoading, trips, language, showToast, t.tripSavedToast]);

  const persistSelectedIds = useCallback(
    async (nextIds: string[]) => {
      if (!user) return false;
      const clamped = Array.from(new Set(nextIds)).slice(0, MAX_SAVED_STOPS);
      const path = `users/${user.uid}/preferences/planner`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'preferences', 'planner'), {
          userId: user.uid,
          selectedDestinationIds: clamped,
          preferredLanguage: language,
          updatedAt: serverTimestamp(),
        });
        setSelectedDestinationIds(clamped);
        return true;
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, path);
        } catch {
          // Structured error logged above
        }
        showToast(formatFriendlyFirestoreError(err), 'error');
        return false;
      }
    },
    [user, language, showToast]
  );

  const handleToggleDestination = useCallback(
    async (id: string) => {
      if (!user) {
        showToast('Please sign in to save items to My Trips.', 'error');
        return;
      }
      if (togglingIdsRef.current.has(id)) return;
      togglingIdsRef.current.add(id);

      try {
        const currentIds = selectedIdsRef.current;
        const existsInSelection = currentIds.includes(id);
        const currentTrips = tripsRef.current;
        const editableTrips = currentTrips.filter((tr) => tr.status !== 'completed');
        const targetTrip =
          editableTrips.find((tr) => tr.id === activeMyTripId) || editableTrips[0] || null;
        const metadata = resolveExperienceMetadata(id);

        if (!existsInSelection) {
          if (!metadata) {
            showToast('Could not find details for this experience.', 'error');
            return;
          }
          if (currentIds.length >= MAX_SAVED_STOPS) {
            showToast(`You can save up to ${MAX_SAVED_STOPS} stops per planner list. Remove one to add another.`, 'error');
            return;
          }

          const nextIds = Array.from(new Set([...currentIds, id]));
          let savedTripId: string | null = null;
          let savedTripTitle = '';
          let wasDuplicate = false;

          if (targetTrip) {
            const merged = mergeExperienceIntoTrip(targetTrip, metadata);
            if (merged.limitReached) {
              showToast(`"${targetTrip.title}" already has the maximum of ${MAX_SAVED_STOPS} saved stops.`, 'error');
              return;
            }
            if (merged.updated) {
              const tripPath = `users/${user.uid}/trips/${targetTrip.id}`;
              try {
                await updateDoc(doc(db, 'users', user.uid, 'trips', targetTrip.id), {
                  selectedDestinationIds: merged.selectedDestinationIds,
                  savedExperiences: merged.savedExperiences,
                  updatedAt: serverTimestamp(),
                });
              } catch (err) {
                try {
                  handleFirestoreError(err, OperationType.UPDATE, tripPath);
                } catch {
                  // Logged above
                }
                showToast(formatFriendlyFirestoreError(err), 'error');
                return;
              }
            } else if (merged.duplicate) {
              wasDuplicate = true;
            }
            savedTripId = targetTrip.id;
            savedTripTitle = targetTrip.title;
          } else {
            const starterTrip = buildStarterTripFromExperience(user.uid, metadata, language);
            const tripPath = `users/${user.uid}/trips/${starterTrip.id}`;
            try {
              await setDoc(doc(db, 'users', user.uid, 'trips', starterTrip.id), {
                ...starterTrip,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              try {
                handleFirestoreError(err, OperationType.CREATE, tripPath);
              } catch {
                // Logged above
              }
              showToast(formatFriendlyFirestoreError(err), 'error');
              return;
            }
            savedTripId = starterTrip.id;
            savedTripTitle = starterTrip.title;
          }

          const prefsOk = await persistSelectedIds(nextIds);
          if (savedTripId) {
            setActiveMyTripId(savedTripId);
          }
          if (prefsOk) {
            showToast(
              wasDuplicate
                ? `"${metadata.name}" is already saved in "${savedTripTitle}".`
                : `Added "${metadata.name}" to "${savedTripTitle}" in My Trips.`
            );
          }
        } else {
          // Remove cleanly from preferences AND any editable trips that contain this stop
          const tripsContaining = editableTrips.filter(
            (tr) =>
              tr.selectedDestinationIds?.includes(id) ||
              tr.savedExperiences?.some((exp) => exp.id === id)
          );

          for (const tr of tripsContaining) {
            const removed = removeExperienceFromTrip(tr, id);
            if (!removed.changed) continue;
            const tripPath = `users/${user.uid}/trips/${tr.id}`;
            try {
              await updateDoc(doc(db, 'users', user.uid, 'trips', tr.id), {
                selectedDestinationIds: removed.selectedDestinationIds,
                savedExperiences: removed.savedExperiences,
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              try {
                handleFirestoreError(err, OperationType.UPDATE, tripPath);
              } catch {
                // Logged above
              }
              showToast(formatFriendlyFirestoreError(err), 'error');
              return;
            }
          }

          const nextIds = currentIds.filter((item) => item !== id);
          const prefsOk = await persistSelectedIds(nextIds);
          if (prefsOk) {
            showToast(metadata ? `Removed "${metadata.name}" from My Trips.` : t.removeStopLabel);
          }
        }
      } finally {
        togglingIdsRef.current.delete(id);
      }
    },
    [user, activeMyTripId, language, persistSelectedIds, showToast, t.removeStopLabel]
  );

  const selectedDestinationsSummary = useMemo(() => {
    const byId = new Map<string, string>();
    POPULAR_DESTINATIONS.forEach((d) => byId.set(d.id, `${d.name} (${d.state})`));
    HIDDEN_INDIA_PLACES.forEach((p) => {
      if (!byId.has(p.id)) byId.set(p.id, `${p.name} (${p.state})`);
    });
    COMMUNITY_INITIATIVES.forEach((c) => {
      if (!byId.has(c.id)) byId.set(c.id, `${c.name} (${c.state})`);
    });
    HIDDEN_INDIA_CULTURE.forEach((h) => {
      if (!byId.has(h.id)) byId.set(h.id, `${h.title} (${h.state})`);
    });
    return selectedDestinationIds
      .map((id) => byId.get(id))
      .filter((label): label is string => Boolean(label))
      .join(', ');
  }, [selectedDestinationIds]);

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveModule('destinations');
    setEditingTrip(null);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F9FBF9] flex items-center justify-center">
        <div className="flex items-center gap-3 text-emerald-800">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm font-medium">{t.loadingApp}</span>
        </div>
      </div>
    );
  }

  // Strictly minimal Home Page when signed out (includes top-right language selector)
  if (!user) {
    return <LandingHomePage />;
  }

  const currentNav = navItems.find((n) => n.id === activeModule) || navItems[0];
  const showFloatingSelectionBar =
    selectedDestinationIds.length > 0 &&
    (activeModule === 'destinations' ||
      activeModule === 'hidden-india' ||
      activeModule === 'community');

  return (
    <div className="min-h-screen bg-[#F9FBF9] flex flex-col">
      {/* Maps Demo Key Quota Banner */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Mobile Drawer Navigation (< lg) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl flex flex-col z-10">
            <div className="px-5 py-4 border-b border-emerald-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="w-6 h-6 text-orange-600" />
                <span className="font-display text-xl font-semibold text-emerald-950">
                  {t.brandName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={t.close}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 pt-3 pb-1 border-b border-emerald-50 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Language</span>
              <LanguageSelector variant="light" />
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Mobile dashboard navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      if (item.id !== 'trip-planner') setEditingTrip(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'trip-planner' && selectedDestinationIds.length > 0 && (
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${
                          isActive ? 'text-emerald-100' : 'text-orange-700'
                        }`}
                      >
                        {selectedDestinationIds.length}
                      </span>
                    )}
                    {item.id === 'my-trip' && trips.length > 0 && (
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${
                          isActive ? 'text-emerald-100' : 'text-emerald-800'
                        }`}
                      >
                        {trips.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-emerald-100 space-y-3">
              <div className="text-xs">
                <p className="font-semibold text-slate-900 truncate">
                  {user.displayName || 'Traveller'}
                </p>
                <p className="text-slate-500 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.signOut}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Top Horizontal Dashboard Bar */}
      <header className="bg-white border-b border-emerald-100 sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          {/* Left: Brand + Mobile Menu Button + All Horizontal Dashboards */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-700 hover:bg-emerald-50 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveModule('destinations');
                setEditingTrip(null);
              }}
              className="flex items-center gap-2 shrink-0 pr-3 lg:border-r lg:border-emerald-100"
            >
              <Compass className="w-6 h-6 sm:w-7 sm:h-7 text-orange-600 shrink-0" />
              <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-emerald-950 whitespace-nowrap">
                {t.brandName}
              </span>
            </button>

            <span className="lg:hidden text-sm font-semibold text-slate-900 truncate">
              {currentNav.label}
            </span>

            <nav
              aria-label="Dashboard modules"
              className="hidden lg:flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      if (item.id !== 'trip-planner') setEditingTrip(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-950'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-emerald-700'}`} />
                    <span>{item.label}</span>
                    {item.id === 'trip-planner' && selectedDestinationIds.length > 0 && (
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold ${
                          isActive ? 'text-emerald-100' : 'text-orange-700'
                        }`}
                      >
                        ({selectedDestinationIds.length})
                      </span>
                    )}
                    {item.id === 'my-trip' && trips.length > 0 && (
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold ${
                          isActive ? 'text-emerald-100' : 'text-emerald-800'
                        }`}
                      >
                        ({trips.length})
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Top-Right Language Selector + User Account & Sign Out */}
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSelector variant="light" compact />

            <span className="hidden 2xl:inline text-xs font-medium text-slate-600 max-w-[140px] truncate px-1">
              {user.displayName || user.email}
            </span>

            <button
              type="button"
              onClick={handleSignOut}
              title={`${t.signOut} (${user.displayName || user.email || 'Traveller'})`}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 hover:border-orange-300 hover:text-orange-700 rounded-lg text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Module Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
        {activeModule === 'destinations' && (
          <PopularDestinationsView
            selectedIds={selectedDestinationIds}
            onToggleDestination={handleToggleDestination}
          />
        )}

        {activeModule === 'hidden-india' && (
          <HiddenIndiaView
            selectedIds={selectedDestinationIds}
            onToggleDestination={handleToggleDestination}
          />
        )}

        {activeModule === 'community' && (
          <CommunityEmpowermentView
            selectedIds={selectedDestinationIds}
            onToggleDestination={handleToggleDestination}
          />
        )}

        {activeModule === 'hotels' && <HotelsView />}

        {activeModule === 'trip-planner' && (
          <TripPlannerView
            userId={user.uid}
            selectedDestinationIds={selectedDestinationIds}
            onToggleDestination={handleToggleDestination}
            editingTrip={editingTrip}
            onClearEditingTrip={() => setEditingTrip(null)}
            onTripSaved={(savedTripId) => {
              setActiveMyTripId(savedTripId);
              showToast(t.tripSavedToast);
              setActiveModule('my-trip');
            }}
            mapsApiKey={mapsApiKey}
          />
        )}

        {activeModule === 'my-trip' && (
          <MyTripView
            userId={user.uid}
            trips={trips}
            loading={tripsLoading}
            mapsApiKey={mapsApiKey}
            initialSelectedTripId={activeMyTripId}
            onSelectTripId={setActiveMyTripId}
            onNotify={showToast}
            onReplanTrip={(trip) => {
              setEditingTrip(trip);
              setActiveModule('trip-planner');
            }}
            onGoToPlanner={() => {
              setEditingTrip(null);
              setActiveModule('trip-planner');
            }}
          />
        )}

        {activeModule === 'safety' && (
          <SafetyEmergencyView
            userId={user.uid}
            userName={user.displayName || user.email?.split('@')[0] || 'Traveller'}
            defaultDestination={
              trips.find((tr) => tr.id === activeMyTripId)?.endingPoint ||
              trips[0]?.endingPoint ||
              ''
            }
            mapsApiKey={mapsApiKey}
            onNotify={showToast}
          />
        )}

        {activeModule === 'about' && <AboutUsView />}
      </main>

      {/* Subtle Floating Selected Stops Bar */}
      {showFloatingSelectionBar && (
        <div className="fixed bottom-5 right-5 z-40">
          <button
            type="button"
            onClick={() => {
              setEditingTrip(null);
              setActiveModule('trip-planner');
            }}
            className="inline-flex items-center gap-2.5 px-4 py-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-lg border border-emerald-600 transition-transform hover:scale-[1.02]"
          >
            <Route className="w-4 h-4 text-orange-300" />
            <span>
              {t.selectedStops}: {selectedDestinationIds.length} · {t.goToTripPlanner}
            </span>
          </button>
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-4 py-2.5 text-white text-xs sm:text-sm font-medium rounded-xl shadow-xl border ${
            toast.type === 'error'
              ? 'bg-orange-800 border-orange-600'
              : 'bg-emerald-950 border-emerald-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-orange-200 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Bottom Bar with AI Travel Advisor Below the Website */}
      <footer className="bg-white border-t border-emerald-100 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-center sm:text-left">
            <Compass className="w-5 h-5 text-orange-600 shrink-0 hidden sm:block" />
            <div>
              <p className="font-display text-base font-semibold text-emerald-950">
                {t.footerTitle}
              </p>
              <p className="text-xs text-slate-600">{t.footerSubtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAiDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.openAiAdvisorBtn}</span>
          </button>
        </div>
      </footer>

      <AiAssistantDrawer
        isOpen={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        selectedDestinationsSummary={selectedDestinationsSummary}
      />
    </div>
  );
}

export default function App() {
  const persistRef = useRef<((lang: SupportedLanguage) => void) | null>(null);

  const handleLanguagePersist = useCallback((lang: SupportedLanguage) => {
    persistRef.current?.(lang);
  }, []);

  const bindLanguagePersist = useCallback((fn: (lang: SupportedLanguage) => void) => {
    persistRef.current = fn;
  }, []);

  return (
    <ErrorBoundary>
      <LanguageProvider onLanguagePersist={handleLanguagePersist}>
        <Tourism360Shell onBindLanguagePersist={bindLanguagePersist} />
      </LanguageProvider>
    </ErrorBoundary>
  );
}
