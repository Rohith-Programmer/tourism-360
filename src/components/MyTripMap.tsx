import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Calendar,
  Compass,
  ExternalLink,
  Hotel,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Route,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { TripPlan } from '../types/tourism';
import {
  LatLngPoint,
  MapPinCategory,
  ResolvedTripMapMarker,
  TripMapCandidate,
  buildDirectionsUrlForPoint,
  buildMultiStopDirectionsUrl,
  buildPlaceSearchUrl,
  buildRouteRequestKey,
  buildTripMapCandidates,
  classifyMapsLoadError,
  formatDayLabel,
  formatDuration,
  isValidLatLng,
  sanitizeMapsExternalUrl,
  selectRouteWaypoints,
} from '../utils/tripMapUtils';

type TravelModeOption = 'DRIVING' | 'TWO_WHEELER' | 'TRANSIT' | 'WALKING';

interface ResolvedPlaceCacheEntry {
  position: LatLngPoint;
  displayName?: string;
  formattedAddress?: string;
  rating?: number | null;
  googleMapsUrl?: string | null;
  notFound?: boolean;
}

// Transient in-memory session cache (never persisted to Firestore) to avoid redundant Places billing
const PLACE_CACHE: Record<string, ResolvedPlaceCacheEntry> = {};
const IN_FLIGHT_PLACE_LOOKUPS: Record<string, Promise<ResolvedPlaceCacheEntry | null>> = {};

const AUTO_LOOKUP_CAP = 14;
const DEFAULT_INDIA_VIEW = { lat: 22.9734, lng: 78.6569 };

const CATEGORY_META: Record<
  MapPinCategory,
  { label: string; color: string; glyphColor: string; badgeClass: string }
> = {
  origin: {
    label: 'Start',
    color: '#047857',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  },
  destination: {
    label: 'Destination',
    color: '#EA580C',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-200',
  },
  saved_stop: {
    label: 'Saved Stop',
    color: '#0F766E',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-teal-100 text-teal-900 border-teal-200',
  },
  attraction: {
    label: 'Attraction',
    color: '#1E293B',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
  },
  hotel: {
    label: 'Hotel',
    color: '#6D28D9',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-200',
  },
  restaurant: {
    label: 'Restaurant',
    color: '#D97706',
    glyphColor: '#FFFFFF',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
  },
};

function isQuotaOrPermissionError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('resource_exhausted') ||
    msg.includes('over_query_limit') ||
    msg.includes('quota') ||
    msg.includes('permission_denied') ||
    msg.includes('billingnotenabled') ||
    msg.includes('not authorized')
  );
}

interface PlaceLocationLike {
  lat: (() => number) | number;
  lng: (() => number) | number;
}

interface PlaceResultLike {
  id?: string | null;
  displayName?: string | null;
  formattedAddress?: string | null;
  rating?: number | null;
  googleMapsURI?: string | null;
  location?: PlaceLocationLike | null;
}

function extractLatLngFromPlace(place: PlaceResultLike | undefined): LatLngPoint | null {
  const loc = place?.location;
  if (!loc) return null;
  const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
  const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
  if (!isValidLatLng(lat, lng)) return null;
  return { lat, lng };
}

interface MapPolyline {
  setOptions: (opts: Record<string, unknown>) => void;
  setMap: (map: unknown) => void;
}

interface NearbySpot {
  id: string;
  name: string;
  position: LatLngPoint;
  rating?: number | null;
  googleMapsUrl: string;
  address?: string;
}

interface MyTripMapProps {
  trip: TripPlan;
  mapsApiKey: string;
  selectedDay?: number | null;
  onSelectDay?: (day: number | null) => void;
}

/**
 * Monitors SDK loading status, timeouts, and auth/quota errors inside APIProvider.
 */
function MapsLoadStatusBridge({
  onStatusError,
}: {
  onStatusError: (msg: string | null) => void;
}) {
  const status = useApiLoadingStatus();
  const callbackRef = useRef(onStatusError);
  callbackRef.current = onStatusError;

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      callbackRef.current('InvalidKeyMapError: Google Maps authentication failed.');
      return;
    }
    if (status === APILoadingStatus.FAILED) {
      callbackRef.current('Google Maps JavaScript API script failed to load.');
      return;
    }
    if (status === APILoadingStatus.LOADED) {
      callbackRef.current(null);
      return;
    }

    const timer = window.setTimeout(() => {
      callbackRef.current('timeout: Google Maps script loading timed out.');
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [status]);

  return null;
}

/**
 * Handles Places API (New) Text Search resolution, Routes API polyline rendering,
 * bounds fitting, and opt-in nearby attraction discovery.
 */
function TripMapController({
  candidates,
  markers,
  routeWaypoints,
  travelMode,
  selectedDay,
  focusMarker,
  lookupLimit,
  nearbyRequestCount,
  language,
  onResolvedBatch,
  onResolvingState,
  onPlacesApiError,
  onRouteResult,
  onNearbyFound,
}: {
  candidates: TripMapCandidate[];
  markers: ResolvedTripMapMarker[];
  routeWaypoints: ResolvedTripMapMarker[];
  travelMode: TravelModeOption;
  selectedDay: number | null;
  focusMarker: ResolvedTripMapMarker | null;
  lookupLimit: number;
  nearbyRequestCount: number;
  language: string;
  onResolvedBatch: (updates: Record<string, ResolvedPlaceCacheEntry>) => void;
  onResolvingState: (state: { loading: boolean; pendingCount: number }) => void;
  onPlacesApiError: (msg: string | null) => void;
  onRouteResult: (summary: { distanceKm: number; durationMinutes: number } | null, err: string | null, loading: boolean) => void;
  onNearbyFound: (spots: NearbySpot[], loading: boolean, err: string | null) => void;
}) {
  const map = useMap();
  const coreLib = useMapsLibrary('core');
  const routesLib = useMapsLibrary('routes');
  const placesLib = useMapsLibrary('places');

  const polylinesRef = useRef<MapPolyline[]>([]);
  const lastRouteKeyRef = useRef<string>('');
  const inFlightRouteRef = useRef<{ key: string; promise: Promise<void> } | null>(null);
  const lastBoundsKeyRef = useRef<string>('');
  const stoppedPlacesRef = useRef<boolean>(false);

  const onResolvedBatchRef = useRef(onResolvedBatch);
  const onResolvingStateRef = useRef(onResolvingState);
  const onPlacesApiErrorRef = useRef(onPlacesApiError);
  const onRouteResultRef = useRef(onRouteResult);
  const onNearbyFoundRef = useRef(onNearbyFound);
  onResolvedBatchRef.current = onResolvedBatch;
  onResolvingStateRef.current = onResolvingState;
  onPlacesApiErrorRef.current = onPlacesApiError;
  onRouteResultRef.current = onRouteResult;
  onNearbyFoundRef.current = onNearbyFound;

  // Serialize primitive key of candidates that need Places lookup
  const unresolvedList = useMemo(() => {
    const missing = candidates
      .filter((c) => !c.coordinates)
      .sort((a, b) => a.priority - b.priority);
    return missing;
  }, [candidates]);

  const destBias = useMemo(() => {
    const dest = markers.find((m) => m.category === 'destination') || markers.find((m) => m.category === 'origin');
    return dest?.position || null;
  }, [markers]);

  const unresolvedKey = useMemo(
    () => `${lookupLimit}::${language}::${unresolvedList.map((c) => c.searchQuery).join('|')}`,
    [lookupLimit, language, unresolvedList]
  );

  // 1. Resolve place names to real coordinates via Places API (New) Place.searchByText
  useEffect(() => {
    if (!placesLib || stoppedPlacesRef.current) return;
    const PlaceClass = placesLib.Place;
    if (!PlaceClass?.searchByText) return;

    const cachedHits: Record<string, ResolvedPlaceCacheEntry> = {};
    const toFetch: TripMapCandidate[] = [];

    for (const c of unresolvedList) {
      const cacheKey = `${language}:${c.searchQuery.toLowerCase()}`;
      const hit = PLACE_CACHE[cacheKey];
      if (hit) {
        cachedHits[c.searchQuery] = hit;
      } else {
        toFetch.push(c);
      }
    }

    if (Object.keys(cachedHits).length > 0) {
      onResolvedBatchRef.current(cachedHits);
    }

    const batch = toFetch.slice(0, lookupLimit);
    const remainingAfterBatch = Math.max(0, toFetch.length - batch.length);

    if (batch.length === 0) {
      onResolvingStateRef.current({ loading: false, pendingCount: remainingAfterBatch });
      return;
    }

    let cancelled = false;
    onResolvingStateRef.current({ loading: true, pendingCount: remainingAfterBatch });

    const runLookups = async () => {
      const batchUpdates: Record<string, ResolvedPlaceCacheEntry> = {};
      let hitFatal = false;

      // Run in gentle chunks of 2 to avoid sudden burst 429s
      for (let i = 0; i < batch.length; i += 2) {
        if (cancelled || hitFatal) break;
        const slice = batch.slice(i, i + 2);
        await Promise.all(
          slice.map(async (candidate) => {
            const cacheKey = `${language}:${candidate.searchQuery.toLowerCase()}`;
            if (!IN_FLIGHT_PLACE_LOOKUPS[cacheKey]) {
              const req: Record<string, unknown> = {
                textQuery: candidate.searchQuery,
                fields: ['displayName', 'location', 'formattedAddress', 'rating', 'googleMapsURI'],
                maxResultCount: 1,
                region: 'IN',
                language,
                internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
              };
              if (destBias && candidate.category !== 'origin' && candidate.category !== 'destination') {
                req.locationBias = {
                  center: destBias,
                  radius: 50000,
                };
              }
              IN_FLIGHT_PLACE_LOOKUPS[cacheKey] = (PlaceClass as unknown as {
                searchByText: (r: Record<string, unknown>) => Promise<{ places?: PlaceResultLike[] }>;
              })
                .searchByText(req)
                .then(({ places }: { places?: PlaceResultLike[] }) => {
                  const first = places?.[0];
                  const pos = extractLatLngFromPlace(first);
                  const entry: ResolvedPlaceCacheEntry = pos
                    ? {
                        position: pos,
                        displayName: first?.displayName || undefined,
                        formattedAddress: first?.formattedAddress || undefined,
                        rating: first?.rating ?? null,
                        googleMapsUrl: sanitizeMapsExternalUrl(first?.googleMapsURI) || null,
                      }
                    : {
                        position: DEFAULT_INDIA_VIEW,
                        notFound: true,
                      };
                  PLACE_CACHE[cacheKey] = entry;
                  return entry;
                })
                .catch((err: unknown) => {
                  delete IN_FLIGHT_PLACE_LOOKUPS[cacheKey];
                  throw err;
                });
            }

            try {
              const entry = await IN_FLIGHT_PLACE_LOOKUPS[cacheKey];
              if (entry && !cancelled) {
                batchUpdates[candidate.searchQuery] = entry;
              }
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err || '');
              if (isQuotaOrPermissionError(err)) {
                hitFatal = true;
                stoppedPlacesRef.current = true;
                if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('resource_exhausted') || msg.toLowerCase().includes('over_query_limit')) {
                  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
                }
                if (!cancelled) {
                  onPlacesApiErrorRef.current(
                    msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('api_key')
                      ? 'Places API (New) is not enabled or restricted for this key. Showing verified catalog locations only.'
                      : 'Places API quota limit reached. Showing already resolved locations; use external Google Maps links for the rest.'
                  );
                }
              } else if (!cancelled) {
                PLACE_CACHE[cacheKey] = { position: DEFAULT_INDIA_VIEW, notFound: true };
                batchUpdates[candidate.searchQuery] = PLACE_CACHE[cacheKey];
              }
            }
          })
        );
      }

      if (!cancelled) {
        if (Object.keys(batchUpdates).length > 0) {
          onResolvedBatchRef.current(batchUpdates);
        }
        onResolvingStateRef.current({ loading: false, pendingCount: remainingAfterBatch });
      }
    };

    runLookups();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesLib, unresolvedKey]);

  // 2. Fit bounds cleanly when visible marker set or selectedDay changes
  const boundsKey = useMemo(() => {
    const active =
      selectedDay !== null
        ? markers.filter((m) => m.dayNumbers.includes(selectedDay))
        : markers;
    const target = active.length > 0 ? active : markers;
    return `${selectedDay ?? 'all'}::${target.map((m) => `${m.id}:${m.position.lat.toFixed(3)},${m.position.lng.toFixed(3)}`).join('|')}`;
  }, [markers, selectedDay]);

  useEffect(() => {
    if (!map || !coreLib || markers.length === 0) return;
    if (lastBoundsKeyRef.current === boundsKey) return;
    lastBoundsKeyRef.current = boundsKey;

    const active =
      selectedDay !== null
        ? markers.filter((m) => m.dayNumbers.includes(selectedDay))
        : markers;
    const target = active.length > 0 ? active : markers;

    if (target.length === 1) {
      map.setCenter(target[0].position);
      map.setZoom(13);
      return;
    }

    const bounds = new coreLib.LatLngBounds();
    target.forEach((m) => bounds.extend(m.position));
    map.fitBounds(bounds, 56);
  }, [map, coreLib, boundsKey, markers, selectedDay]);

  // 3. Pan cleanly when user clicks a sequence chip
  useEffect(() => {
    if (!map || !focusMarker) return;
    map.panTo(focusMarker.position);
    const z = map.getZoom() ?? 10;
    if (z < 12 && (focusMarker.category === 'attraction' || focusMarker.category === 'hotel' || focusMarker.category === 'restaurant')) {
      map.setZoom(14);
    }
  }, [map, focusMarker]);

  // 4. Compute road route via modern Routes API SDK wrapper (primitive requestKey + inFlight dedupe)
  const routeKey = useMemo(
    () => buildRouteRequestKey(routeWaypoints, travelMode),
    [routeWaypoints, travelMode]
  );

  useEffect(() => {
    if (!routesLib || !map) return;

    if (!routeKey || routeWaypoints.length < 2) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      onRouteResultRef.current(null, null, false);
      return;
    }

    if (lastRouteKeyRef.current === routeKey && polylinesRef.current.length > 0) {
      return;
    }

    let cancelled = false;
    onRouteResultRef.current(null, null, true);

    const origin = routeWaypoints[0].position;
    const destination = routeWaypoints[routeWaypoints.length - 1].position;
    const intermediates = routeWaypoints.slice(1, -1).map((wp) => wp.position);

    const request: Record<string, unknown> = {
      origin,
      destination,
      travelMode,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };
    if (intermediates.length > 0 && travelMode !== 'TRANSIT') {
      request.intermediates = intermediates;
    }
    if (travelMode === 'TRANSIT') {
      request.departureTime = new Date(Date.now() + 3600_000);
    }

    const executeRoute = () => {
      if (inFlightRouteRef.current?.key === routeKey) {
        return inFlightRouteRef.current.promise;
      }
      const p = (routesLib.Route as unknown as {
        computeRoutes: (req: Record<string, unknown>) => Promise<{ routes?: Array<Record<string, unknown>> }>;
      })
        .computeRoutes(request)
        .then((res) => {
          if (cancelled) return;
          lastRouteKeyRef.current = routeKey;
          polylinesRef.current.forEach((pl) => pl.setMap(null));
          polylinesRef.current = [];

          const routes = res?.routes || [];
          if (routes.length === 0) {
            onRouteResultRef.current(
              null,
              travelMode === 'TRANSIT'
                ? 'Live transit route is not available for this exact sequence. Try Drive mode or use Open in Google Maps.'
                : 'No direct road route found for this sequence (for example, island or ferry crossings).',
              false
            );
            return;
          }

          const primary = routes[0] as {
            createPolylines?: () => MapPolyline[];
            distanceMeters?: number;
            durationMillis?: number;
            viewport?: unknown;
          };

          const created = primary.createPolylines ? primary.createPolylines() : [];
          created.forEach((poly) => {
            poly.setOptions({
              strokeColor: selectedDay !== null ? '#EA580C' : '#047857',
              strokeWeight: 5,
              strokeOpacity: 0.9,
            });
            poly.setMap(map);
          });
          polylinesRef.current = created;

          if (primary.viewport && selectedDay !== null) {
            (map as unknown as { fitBounds: (bounds: unknown, padding?: number) => void }).fitBounds(
              primary.viewport,
              56
            );
          }

          const distM = Number(primary.distanceMeters);
          const durMs = Number(primary.durationMillis);
          if (Number.isFinite(distM) && distM > 0) {
            onRouteResultRef.current(
              {
                distanceKm: Math.max(0.1, Math.round(distM / 100) / 10),
                durationMinutes: Number.isFinite(durMs) ? Math.round(durMs / 60000) : 0,
              },
              null,
              false
            );
          } else {
            onRouteResultRef.current(null, null, false);
          }
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          // Latch failed requestKey to prevent infinite retry loops on 400/403/429
          lastRouteKeyRef.current = routeKey;
          const msg = err instanceof Error ? err.message : String(err || '');
          if (isQuotaOrPermissionError(err)) {
            if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('resource_exhausted') || msg.toLowerCase().includes('over_query_limit')) {
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            }
          }
          onRouteResultRef.current(
            null,
            msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('not enabled')
              ? 'Routes API is not enabled or restricted for this key. Markers remain interactive; use Open in Google Maps for live turn-by-turn routing.'
              : 'Live route polyline could not be computed for this segment. Use Open in Google Maps for directions.',
            false
          );
        })
        .finally(() => {
          if (inFlightRouteRef.current?.key === routeKey) {
            inFlightRouteRef.current = null;
          }
        });
      inFlightRouteRef.current = { key: routeKey, promise: p };
      return p;
    };

    executeRoute();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routesLib, map, routeKey, selectedDay]);

  // Clean up polylines on final unmount
  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  // 5. Opt-in Nearby Tourist Attractions around the destination
  useEffect(() => {
    if (!placesLib || nearbyRequestCount === 0 || !destBias) return;
    let cancelled = false;
    onNearbyFoundRef.current([], true, null);

    (placesLib.Place as unknown as {
      searchNearby: (r: Record<string, unknown>) => Promise<{ places?: PlaceResultLike[] }>;
    })
      .searchNearby({
        fields: ['displayName', 'location', 'rating', 'formattedAddress', 'googleMapsURI'],
        locationRestriction: {
          center: destBias,
          radius: 15000,
        },
        includedPrimaryTypes: ['tourist_attraction'],
        maxResultCount: 5,
        language,
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      })
      .then(({ places }: { places?: PlaceResultLike[] }) => {
        if (cancelled) return;
        const mapped: NearbySpot[] = (places || [])
          .map((p: PlaceResultLike, idx: number): NearbySpot | null => {
            const pos = extractLatLngFromPlace(p);
            if (!pos) return null;
            return {
              id: p.id || `nearby-${idx}`,
              name: p.displayName || 'Nearby Attraction',
              position: pos,
              rating: p.rating ?? null,
              address: p.formattedAddress || undefined,
              googleMapsUrl:
                sanitizeMapsExternalUrl(p.googleMapsURI) || buildPlaceSearchUrl(p.displayName || 'India'),
            };
          })
          .filter((x: NearbySpot | null): x is NearbySpot => x !== null);
        onNearbyFoundRef.current(
          mapped,
          false,
          mapped.length === 0 ? 'No additional nearby attractions found within 15 km.' : null
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isQuotaOrPermissionError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onNearbyFoundRef.current([], false, 'Could not fetch nearby attractions right now.');
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesLib, nearbyRequestCount]);

  return null;
}

export const MyTripMap: React.FC<MyTripMapProps> = ({
  trip,
  mapsApiKey,
  selectedDay: controlledSelectedDay,
  onSelectDay,
}) => {
  const { t, language } = useLanguage();
  const [internalSelectedDay, setInternalSelectedDay] = useState<number | null>(null);
  const selectedDay = controlledSelectedDay !== undefined ? controlledSelectedDay : internalSelectedDay;

  const setSelectedDay = useCallback(
    (day: number | null) => {
      if (onSelectDay) onSelectDay(day);
      else setInternalSelectedDay(day);
    },
    [onSelectDay]
  );

  const [travelMode, setTravelMode] = useState<TravelModeOption>(() =>
    trip.transportationPreference === 'Bike Rental' ? 'TWO_WHEELER' : 'DRIVING'
  );
  const [resolvedMap, setResolvedMap] = useState<Record<string, ResolvedPlaceCacheEntry>>({});
  const [lookupLimit, setLookupLimit] = useState<number>(AUTO_LOOKUP_CAP);
  const [resolvingState, setResolvingState] = useState<{ loading: boolean; pendingCount: number }>({
    loading: false,
    pendingCount: 0,
  });
  const [placesError, setPlacesError] = useState<string | null>(null);

  const [routeSummary, setRouteSummary] = useState<{ distanceKm: number; durationMinutes: number } | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeLoading, setRouteLoading] = useState<boolean>(false);

  const [nearbySpots, setNearbySpots] = useState<NearbySpot[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState<boolean>(false);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [nearbyRequestCount, setNearbyRequestCount] = useState<number>(0);

  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [focusMarker, setFocusMarker] = useState<ResolvedTripMapMarker | null>(null);
  const [mapLoadError, setMapLoadError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState<number>(0);

  // Reset per-trip interactive state cleanly when switching saved trips
  useEffect(() => {
    setSelectedMarkerId(null);
    setFocusMarker(null);
    setRouteSummary(null);
    setRouteError(null);
    setPlacesError(null);
    setNearbySpots([]);
    setNearbyError(null);
    setNearbyRequestCount(0);
    setLookupLimit(AUTO_LOOKUP_CAP);
    if (controlledSelectedDay === undefined) {
      setInternalSelectedDay(null);
    }
  }, [trip.id, controlledSelectedDay]);

  // Listen to global Maps runtime auth/quota/billing error events from main.tsx
  useEffect(() => {
    const onMapError = (ev: Event) => {
      const detail = (ev as CustomEvent<{ message?: string }>).detail;
      if (detail?.message) setMapLoadError(detail.message);
    };
    const onQuota = () => {
      setMapLoadError('OverQuotaMapError: Google Maps quota limit reached.');
    };
    window.addEventListener('gmp-map-error', onMapError);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => {
      window.removeEventListener('gmp-map-error', onMapError);
      window.removeEventListener('gmp-quota-exceeded', onQuota);
    };
  }, []);

  const availableDays = useMemo(
    () =>
      Array.from(new Set((trip.itinerary || []).map((d) => Number(d.day)).filter((n) => n > 0))).sort(
        (a, b) => a - b
      ),
    [trip.itinerary]
  );

  const candidates = useMemo(() => buildTripMapCandidates(trip), [trip]);

  const { resolvedMarkers, unresolvedCandidates } = useMemo(() => {
    const resolved: ResolvedTripMapMarker[] = [];
    const unresolved: TripMapCandidate[] = [];

    for (const c of candidates) {
      if (c.coordinates && isValidLatLng(c.coordinates.lat, c.coordinates.lng)) {
        resolved.push({
          id: c.id,
          name: c.name,
          category: c.category,
          position: c.coordinates,
          locationLabel: c.locationHint,
          description: c.description,
          dayNumbers: c.dayNumbers,
          googleMapsUrl: c.googleMapsUrl || buildPlaceSearchUrl(c.searchQuery),
          priceHint: c.priceHint,
          source: 'catalog',
        });
        continue;
      }

      const lookedUp = resolvedMap[c.searchQuery] || PLACE_CACHE[`${language}:${c.searchQuery.toLowerCase()}`];
      if (lookedUp && !lookedUp.notFound && isValidLatLng(lookedUp.position.lat, lookedUp.position.lng)) {
        resolved.push({
          id: c.id,
          name: c.name,
          category: c.category,
          position: lookedUp.position,
          locationLabel: lookedUp.formattedAddress || c.locationHint,
          description: c.description,
          dayNumbers: c.dayNumbers,
          googleMapsUrl: lookedUp.googleMapsUrl || c.googleMapsUrl || buildPlaceSearchUrl(c.searchQuery),
          rating: lookedUp.rating ?? null,
          priceHint: c.priceHint,
          source: 'google_places',
        });
      } else {
        unresolved.push(c);
      }
    }

    return { resolvedMarkers: resolved, unresolvedCandidates: unresolved };
  }, [candidates, resolvedMap, language]);

  const routeWaypoints = useMemo(
    () => selectRouteWaypoints(resolvedMarkers, selectedDay),
    [resolvedMarkers, selectedDay]
  );

  const activeMarker = useMemo(
    () => resolvedMarkers.find((m) => m.id === selectedMarkerId) || null,
    [resolvedMarkers, selectedMarkerId]
  );

  const activeNearby = useMemo(
    () => nearbySpots.find((s) => s.id === selectedMarkerId) || null,
    [nearbySpots, selectedMarkerId]
  );

  const originPoint = useMemo(
    () => resolvedMarkers.find((m) => m.category === 'origin')?.position || null,
    [resolvedMarkers]
  );

  const externalFullRouteUrl = useMemo(() => {
    if (routeWaypoints.length >= 2) {
      return buildMultiStopDirectionsUrl(routeWaypoints, travelMode);
    }
    return buildMultiStopDirectionsUrl(
      [
        { name: trip.startingPoint || 'India' },
        ...(trip.itinerary || []).flatMap((d) => (d.places || []).slice(0, 2).map((p) => ({ name: p }))),
        { name: trip.endingPoint || 'India' },
      ],
      travelMode
    );
  }, [routeWaypoints, travelMode, trip]);

  const diagnosis = useMemo(() => {
    if (!mapsApiKey) return classifyMapsLoadError('', false);
    if (mapLoadError) return classifyMapsLoadError(mapLoadError, true);
    return null;
  }, [mapsApiKey, mapLoadError]);

  const handleResolvedBatch = useCallback((updates: Record<string, ResolvedPlaceCacheEntry>) => {
    setResolvedMap((prev) => ({ ...prev, ...updates }));
  }, []);

  const handleRouteResult = useCallback(
    (
      summary: { distanceKm: number; durationMinutes: number } | null,
      err: string | null,
      loading: boolean
    ) => {
      setRouteSummary(summary);
      setRouteError(err);
      setRouteLoading(loading);
    },
    []
  );

  const handleNearbyFound = useCallback(
    (spots: NearbySpot[], loading: boolean, err: string | null) => {
      setNearbySpots(spots);
      setNearbyLoading(loading);
      setNearbyError(err);
    },
    []
  );

  const handleSelectChip = (marker: ResolvedTripMapMarker) => {
    setSelectedMarkerId(marker.id);
    setFocusMarker(marker);
  };

  const handleRetryMap = () => {
    setMapLoadError(null);
    setPlacesError(null);
    setRouteError(null);
    setRetryNonce((n) => n + 1);
  };

  const initialCenter = resolvedMarkers[0]?.position || DEFAULT_INDIA_VIEW;

  return (
    <div className="space-y-3.5">
      {/* Header row with title, route stats, and external Google Maps navigation link */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700 min-w-0">
          <Route className="w-4 h-4 text-emerald-700 shrink-0" />
          <span className="font-semibold text-slate-900">{t.liveMapTitle}</span>
          {routeLoading && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Loader2 className="w-3 h-3 animate-spin" />
              Routing…
            </span>
          )}
          {!routeLoading && routeSummary && (
            <span className="font-mono-tabular text-xs font-medium text-emerald-800">
              · {routeSummary.distanceKm} km
              {routeSummary.durationMinutes > 0 ? ` · ~${formatDuration(routeSummary.durationMinutes)}` : ''}
            </span>
          )}
        </div>

        <a
          href={externalFullRouteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>{t.openInGoogleMaps}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Day filter pills + Travel mode selector */}
      {(availableDays.length > 0 || routeWaypoints.length >= 2) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {availableDays.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter map by itinerary day">
              <button
                type="button"
                onClick={() => {
                  setSelectedDay(null);
                  setSelectedMarkerId(null);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors border ${
                  selectedDay === null
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                }`}
              >
                All Days
              </button>
              {availableDays.map((dayNum) => (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => {
                    setSelectedDay(dayNum);
                    setSelectedMarkerId(null);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors border ${
                    selectedDay === dayNum
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-orange-50'
                  }`}
                >
                  {t.dayLabel} {dayNum}
                </button>
              ))}
            </div>
          ) : (
            <div />
          )}

          {mapsApiKey && !diagnosis && (
            <div className="flex items-center gap-1 text-[11px]" role="group" aria-label="Route travel mode">
              {([
                { id: 'DRIVING', label: 'Drive' },
                { id: 'TWO_WHEELER', label: '2-Wheel' },
                { id: 'TRANSIT', label: 'Transit' },
                { id: 'WALKING', label: 'Walk' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTravelMode(m.id)}
                  className={`px-2 py-1 rounded font-medium transition-colors ${
                    travelMode === m.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Non-fatal status notices */}
      {placesError && !diagnosis && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {placesError}
        </p>
      )}
      {routeError && !diagnosis && (
        <p className="text-xs text-slate-700 bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2">
          {routeError}
        </p>
      )}

      {/* Map Canvas OR Meaningful Diagnostic Fallback */}
      {diagnosis ? (
        <div
          role="alert"
          className="w-full rounded-xl border border-amber-200 bg-amber-50/70 p-5 space-y-3 text-left"
        >
          <div className="flex items-start gap-2.5">
            {diagnosis.kind === 'missing_key' ? (
              <Compass className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">{diagnosis.title}</p>
              <p className="text-xs text-slate-700 leading-relaxed">{diagnosis.message}</p>
              <p className="text-xs text-amber-900 leading-relaxed">{diagnosis.actionHint}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {mapsApiKey && (
              <button
                type="button"
                onClick={handleRetryMap}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 text-amber-950 hover:bg-amber-100 rounded-lg text-xs font-semibold transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Map
              </button>
            )}
            <a
              href={externalFullRouteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              Open Route in Google Maps
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      ) : (
        <div
          data-testid="trip-google-map-container"
          className="relative w-full h-[400px] min-h-[380px] rounded-xl overflow-hidden border border-emerald-200 bg-emerald-50/40"
        >
          {resolvingState.loading && (
            <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/95 border border-emerald-200 shadow-sm text-[11px] font-medium text-emerald-900">
              <Loader2 className="w-3 h-3 animate-spin text-emerald-700" />
              Resolving itinerary locations…
            </div>
          )}

          <APIProvider
            key={`${language}-${retryNonce}`}
            apiKey={mapsApiKey}
            language={language}
            region="IN"
            libraries={['routes', 'places', 'marker']}
          >
            <MapsLoadStatusBridge onStatusError={setMapLoadError} />

            <GoogleMap
              defaultCenter={initialCenter}
              defaultZoom={resolvedMarkers.length > 1 ? 6 : 11}
              mapId="DEMO_MAP_ID"
              gestureHandling="greedy"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <TripMapController
                key={trip.id}
                candidates={candidates}
                markers={resolvedMarkers}
                routeWaypoints={routeWaypoints}
                travelMode={travelMode}
                selectedDay={selectedDay}
                focusMarker={focusMarker}
                lookupLimit={lookupLimit}
                nearbyRequestCount={nearbyRequestCount}
                language={language}
                onResolvedBatch={handleResolvedBatch}
                onResolvingState={setResolvingState}
                onPlacesApiError={setPlacesError}
                onRouteResult={handleRouteResult}
                onNearbyFound={handleNearbyFound}
              />

              {resolvedMarkers.map((marker) => {
                const meta = CATEGORY_META[marker.category];
                const isDayActive =
                  selectedDay === null ||
                  marker.dayNumbers.includes(selectedDay) ||
                  (selectedDay !== null &&
                    (marker.category === 'hotel' ||
                      marker.category === 'origin' ||
                      marker.category === 'destination'));
                const isHighlightedDayStop =
                  selectedDay !== null && marker.dayNumbers.includes(selectedDay);
                const isSelected = selectedMarkerId === marker.id;
                const scale = isSelected ? 1.2 : isHighlightedDayStop ? 1.12 : isDayActive ? 1 : 0.78;
                const glyphText =
                  marker.category === 'origin'
                    ? 'S'
                    : marker.category === 'destination'
                      ? 'D'
                      : marker.category === 'hotel'
                        ? 'H'
                        : marker.category === 'restaurant'
                          ? 'R'
                          : marker.dayNumbers.length > 0
                            ? String(marker.dayNumbers[0])
                            : undefined;

                return (
                  <AdvancedMarker
                    key={marker.id}
                    position={marker.position}
                    title={`${marker.name}${marker.dayNumbers.length ? ` (${formatDayLabel(marker.dayNumbers)})` : ''}`}
                    zIndex={isSelected ? 50 : isHighlightedDayStop ? 30 : isDayActive ? 15 : 5}
                    onClick={() => {
                      setSelectedMarkerId(marker.id);
                      setFocusMarker(null);
                    }}
                  >
                    <div style={{ opacity: isDayActive ? 1 : 0.38 }}>
                      <Pin
                        background={isHighlightedDayStop ? '#EA580C' : meta.color}
                        borderColor="#FFFFFF"
                        glyphColor={meta.glyphColor}
                        glyphText={glyphText}
                        scale={scale}
                      />
                    </div>
                  </AdvancedMarker>
                );
              })}

              {nearbySpots.map((spot) => (
                <AdvancedMarker
                  key={spot.id}
                  position={spot.position}
                  title={spot.name}
                  zIndex={10}
                  onClick={() => {
                    setSelectedMarkerId(spot.id);
                    setFocusMarker(null);
                  }}
                >
                  <Pin background="#0EA5E9" borderColor="#FFFFFF" glyphColor="#FFFFFF" scale={0.82} />
                </AdvancedMarker>
              ))}

              {activeMarker && (
                <InfoWindow
                  position={activeMarker.position}
                  onCloseClick={() => setSelectedMarkerId(null)}
                >
                  <div className="p-1 max-w-[240px] space-y-1.5 text-slate-900">
                    <div className="flex flex-wrap items-center gap-1">
                      <span
                        className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                          CATEGORY_META[activeMarker.category].badgeClass
                        }`}
                      >
                        {CATEGORY_META[activeMarker.category].label}
                      </span>
                      {activeMarker.dayNumbers.length > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-orange-800 bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded">
                          <Calendar className="w-2.5 h-2.5" />
                          {formatDayLabel(activeMarker.dayNumbers)}
                        </span>
                      )}
                      {activeMarker.rating ? (
                        <span className="text-[10px] font-mono-tabular font-semibold text-amber-700">
                          {activeMarker.rating}★
                        </span>
                      ) : null}
                    </div>

                    <p className="text-xs font-semibold leading-snug">{activeMarker.name}</p>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      {activeMarker.locationLabel}
                    </p>
                    {activeMarker.description && (
                      <p className="text-[11px] text-slate-700 leading-snug">
                        {activeMarker.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                      <a
                        href={buildDirectionsUrlForPoint(
                          activeMarker.position,
                          activeMarker.category === 'origin' ? null : originPoint
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 hover:underline"
                      >
                        <Navigation className="w-3 h-3" />
                        Directions
                      </a>
                      <a
                        href={activeMarker.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        View Place
                      </a>
                    </div>
                  </div>
                </InfoWindow>
              )}

              {activeNearby && (
                <InfoWindow
                  position={activeNearby.position}
                  onCloseClick={() => setSelectedMarkerId(null)}
                >
                  <div className="p-1 max-w-[230px] space-y-1 text-slate-900">
                    <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border bg-sky-50 text-sky-900 border-sky-200">
                      Nearby Attraction
                    </span>
                    <p className="text-xs font-semibold">{activeNearby.name}</p>
                    {activeNearby.address && (
                      <p className="text-[11px] text-slate-600">{activeNearby.address}</p>
                    )}
                    {activeNearby.rating && (
                      <p className="text-[11px] font-mono-tabular text-amber-700">
                        Rating: {activeNearby.rating}★
                      </p>
                    )}
                    <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                      <a
                        href={buildDirectionsUrlForPoint(activeNearby.position, originPoint)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 hover:underline"
                      >
                        <Navigation className="w-3 h-3" />
                        Directions
                      </a>
                      <a
                        href={activeNearby.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        View Place
                      </a>
                    </div>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      )}

      {/* Compact color legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 inline-block" /> Start
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-600 inline-block" /> Destination / Selected Day
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-800 inline-block" /> Attractions
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-teal-700 inline-block" /> Saved Stops
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-700 inline-block" /> Hotels
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" /> Dining
        </span>
      </div>

      {/* Ordered Route Sequence */}
      <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg p-3 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-emerald-950">
            {selectedDay !== null
              ? `${t.dayLabel} ${selectedDay} Route Sequence`
              : t.routeWaypointsTitle}{' '}
            ({routeWaypoints.length})
          </p>
          <span className="text-[11px] text-slate-600">
            {resolvedMarkers.length} of {candidates.length} mapped
          </span>
        </div>

        {routeWaypoints.length > 0 ? (
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {routeWaypoints.map((wp, idx) => (
              <div
                key={wp.id}
                className="flex items-center justify-between gap-2 text-slate-700 bg-white/80 border border-emerald-100 rounded-md px-2.5 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => handleSelectChip(wp)}
                  className="flex items-center gap-2 min-w-0 text-left hover:text-emerald-900"
                >
                  <span className="w-4 h-4 rounded-full bg-emerald-700 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="truncate font-medium">{wp.name}</span>
                  {wp.dayNumbers.length > 0 && (
                    <span className="text-[10px] text-orange-700 font-semibold shrink-0">
                      {formatDayLabel(wp.dayNumbers)}
                    </span>
                  )}
                </button>
                <a
                  href={buildDirectionsUrlForPoint(wp.position, idx > 0 ? routeWaypoints[idx - 1].position : null)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Directions to ${wp.name}`}
                  className="text-orange-700 hover:text-orange-800 shrink-0"
                >
                  <Navigation className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-600">
            Add destinations or generate an itinerary to view ordered route stops.
          </p>
        )}

        {/* Quick list of mapped hotels & restaurants */}
        {resolvedMarkers.some((m) => m.category === 'hotel' || m.category === 'restaurant') && (
          <div className="pt-2 border-t border-emerald-100 space-y-1">
            <p className="text-[11px] font-semibold text-slate-700">Hotels & Dining on Map</p>
            <div className="flex flex-wrap gap-1.5">
              {resolvedMarkers
                .filter((m) => m.category === 'hotel' || m.category === 'restaurant')
                .map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectChip(m)}
                    className={`inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md border transition-colors ${
                      m.category === 'hotel'
                        ? 'bg-purple-50 text-purple-900 border-purple-200 hover:bg-purple-100'
                        : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    {m.category === 'hotel' ? (
                      <Hotel className="w-3 h-3 shrink-0" />
                    ) : (
                      <Utensils className="w-3 h-3 shrink-0" />
                    )}
                    <span className="truncate max-w-[160px]">{m.name}</span>
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Unresolved / Pending locations transparency panel */}
      {unresolvedCandidates.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-slate-800">
              Other Trip Places ({unresolvedCandidates.length})
            </p>
            {mapsApiKey && !diagnosis && !placesError && resolvingState.pendingCount > 0 && !resolvingState.loading && (
              <button
                type="button"
                onClick={() => setLookupLimit((n) => n + 10)}
                className="text-[11px] font-semibold text-emerald-700 hover:underline"
              >
                Locate more on map ({resolvingState.pendingCount} pending)
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-600">
            Places without verified coordinates yet are never faked on the map. Open any directly in Google Maps:
          </p>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {unresolvedCandidates.slice(0, 8).map((c) => (
              <a
                key={c.id}
                href={c.googleMapsUrl || buildPlaceSearchUrl(c.searchQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
              >
                <MapPin className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate max-w-[140px]">{c.name}</span>
                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Opt-in Nearby Attractions panel */}
      <div className="bg-orange-50/60 border border-orange-100 rounded-lg p-3 space-y-1.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-orange-950">
            {t.nearbyAttractionsMapTitle} {nearbySpots.length > 0 ? `(${nearbySpots.length})` : ''}
          </p>
          {mapsApiKey && !diagnosis && (
            <button
              type="button"
              disabled={nearbyLoading || resolvedMarkers.length === 0}
              onClick={() => setNearbyRequestCount((c) => c + 1)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 hover:text-orange-900 disabled:opacity-50"
            >
              {nearbyLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              {nearbySpots.length > 0 ? 'Refresh' : 'Find Nearby'}
            </button>
          )}
        </div>
        {nearbyError && <p className="text-[11px] text-slate-600">{nearbyError}</p>}
        {nearbySpots.length > 0 ? (
          <div className="space-y-1">
            {nearbySpots.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 text-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMarkerId(s.id);
                    setFocusMarker({
                      id: s.id,
                      name: s.name,
                      category: 'attraction',
                      position: s.position,
                      locationLabel: s.address || 'Nearby Attraction',
                      description: '',
                      dayNumbers: [],
                      googleMapsUrl: s.googleMapsUrl,
                      source: 'google_places',
                    });
                  }}
                  className="truncate text-left hover:text-orange-800"
                >
                  {s.name}
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  {s.rating && (
                    <span className="font-mono-tabular text-orange-700">{s.rating}★</span>
                  )}
                  <a
                    href={buildDirectionsUrlForPoint(s.position, originPoint)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Directions to ${s.name}`}
                    className="text-orange-700 hover:text-orange-900"
                  >
                    <Navigation className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          !nearbyError && (
            <p className="text-slate-600">
              Click “Find Nearby” to discover additional tourist attractions near your destination.
            </p>
          )
        )}
      </div>
    </div>
  );
};
