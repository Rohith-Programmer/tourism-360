import React, { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import {
  Building2,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  Navigation,
  PhoneCall,
  Search,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { FacilityCategory, NearbyFacilityItem } from '../../types/tourism';
import {
  buildGoogleMapsFacilitySearchLinks,
  digitsOnlyPhone,
  formatFriendlyTimestamp,
  isValidCoordinates,
  resolveDestinationCoordinates,
} from '../../utils/safetyUtils';

interface FacilitiesResponse {
  configured: boolean;
  source: string | null;
  facilities: NearbyFacilityItem[];
  fallbackLinks: Array<{ category: string; label: string; url: string }>;
  lastUpdated?: string;
  message?: string;
  error?: string;
}

interface NearbyFacilitiesPanelProps {
  mapsApiKey: string;
  destination: string;
  latitude: number | null;
  longitude: number | null;
  locationStatus: 'idle' | 'loading' | 'granted' | 'denied' | 'error';
  locationError: string | null;
  onRequestLocation: () => Promise<{ latitude: number; longitude: number; accuracy: number } | null>;
}

const CATEGORIES: Array<{ id: FacilityCategory; label: string }> = [
  { id: 'all', label: 'All Emergency' },
  { id: 'hospital', label: 'Hospitals' },
  { id: 'police', label: 'Police Stations' },
  { id: 'medical_clinic', label: 'Emergency Clinics' },
  { id: 'pharmacy', label: 'Pharmacies' },
];

export const NearbyFacilitiesPanel: React.FC<NearbyFacilitiesPanelProps> = ({
  mapsApiKey,
  destination,
  latitude,
  longitude,
  locationStatus,
  locationError,
  onRequestLocation,
}) => {
  const { language } = useLanguage();
  const [category, setCategory] = useState<FacilityCategory>('all');
  const [radiusMeters, setRadiusMeters] = useState(5000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FacilitiesResponse | null>(null);
  const [selectedFacility, setSelectedFacility] = useState<NearbyFacilityItem | null>(null);

  const hasGps = isValidCoordinates(latitude, longitude);
  const destFallbackCoords = !hasGps ? resolveDestinationCoordinates(destination) : null;
  const fallbackLinks =
    result?.fallbackLinks ||
    buildGoogleMapsFacilitySearchLinks(
      hasGps ? latitude : destFallbackCoords?.lat,
      hasGps ? longitude : destFallbackCoords?.lng,
      destination || 'India'
    );

  const runSearch = async (coords: { latitude: number; longitude: number }, nextCat = category, nextRadius = radiusMeters) => {
    setLoading(true);
    setError(null);
    setSelectedFacility(null);
    try {
      const res = await fetch('/api/safety/nearby-facilities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: coords.latitude,
          longitude: coords.longitude,
          category: nextCat,
          radiusMeters: nextRadius,
          language,
        }),
      });
      const json = (await res.json()) as FacilitiesResponse;
      if (!res.ok) {
        setResult(json);
        throw new Error(json?.error || 'Unable to fetch nearby emergency facilities.');
      }
      setResult(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to search nearby facilities.');
    } finally {
      setLoading(false);
    }
  };

  const handlePermissionAndSearch = async () => {
    const coords = await onRequestLocation();
    if (coords) {
      await runSearch(coords);
    }
  };

  const handleCategoryChange = async (nextCat: FacilityCategory) => {
    setCategory(nextCat);
    if (hasGps && result?.configured) {
      await runSearch({ latitude: latitude as number, longitude: longitude as number }, nextCat, radiusMeters);
    }
  };

  const handleRadiusChange = async (nextRadius: number) => {
    setRadiusMeters(nextRadius);
    if (hasGps && result?.configured) {
      await runSearch({ latitude: latitude as number, longitude: longitude as number }, category, nextRadius);
    }
  };

  return (
    <div className="bg-white border border-emerald-100 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <Building2 className="w-4 h-4" />
            <span>Hospitals, Police Stations, Clinics &amp; Pharmacies</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Nearby Emergency Facilities
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Location permission is requested only when you click search. Facility data comes solely
            from verified map lookups — never generated or invented.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePermissionAndSearch}
          disabled={loading || locationStatus === 'loading'}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg shrink-0"
        >
          {loading || locationStatus === 'loading' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          <span>{hasGps ? 'Search Near My GPS' : 'Allow Location & Search'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleCategoryChange(c.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                category === c.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="facility-radius" className="font-medium text-slate-600">
            Radius:
          </label>
          <select
            id="facility-radius"
            value={radiusMeters}
            onChange={(e) => handleRadiusChange(Number(e.target.value))}
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs font-medium"
          >
            <option value={2000}>2 km</option>
            <option value={5000}>5 km</option>
            <option value={10000}>10 km</option>
            <option value={25000}>25 km</option>
          </select>
        </div>
      </div>

      {locationError && (
        <div role="alert" className="text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
          {locationError}
        </div>
      )}

      {error && (
        <div role="alert" className="text-xs text-orange-900 bg-orange-50 border border-orange-200 rounded-lg px-3.5 py-2.5">
          {error}
        </div>
      )}

      {result?.message && (
        <div className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5 leading-relaxed">
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <span>{result.message}</span>
        </div>
      )}

      {/* Embedded Map when Google Maps JS API key is configured and facilities returned */}
      {mapsApiKey && hasGps && result && result.facilities.length > 0 && (
        <div className="w-full h-[300px] rounded-xl overflow-hidden border border-emerald-200 bg-emerald-50/40">
          <APIProvider
            key={language}
            apiKey={mapsApiKey}
            language={language}
            region="IN"
            libraries={['marker']}
          >
            <GoogleMap
              defaultCenter={{ lat: latitude as number, lng: longitude as number }}
              defaultZoom={13}
              mapId="DEMO_MAP_ID"
              gestureHandling="greedy"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <AdvancedMarker
                position={{ lat: latitude as number, lng: longitude as number }}
                title="Your GPS Location"
              >
                <Pin background="#047857" borderColor="#FFFFFF" glyphColor="#FFFFFF" />
              </AdvancedMarker>

              {result.facilities.map((fac) => (
                <AdvancedMarker
                  key={fac.id}
                  position={{ lat: fac.latitude, lng: fac.longitude }}
                  title={fac.name}
                  onClick={() => setSelectedFacility(fac)}
                >
                  <Pin
                    background={
                      fac.primaryType.includes('police')
                        ? '#1E40AF'
                        : fac.primaryType.includes('pharmacy') || fac.primaryType.includes('drugstore')
                          ? '#EA580C'
                          : '#DC2626'
                    }
                    borderColor="#FFFFFF"
                    glyphColor="#FFFFFF"
                  />
                </AdvancedMarker>
              ))}

              {selectedFacility && (
                <InfoWindow
                  position={{ lat: selectedFacility.latitude, lng: selectedFacility.longitude }}
                  onCloseClick={() => setSelectedFacility(null)}
                >
                  <div className="p-1 max-w-[220px] space-y-1">
                    <p className="text-xs font-semibold text-slate-900">{selectedFacility.name}</p>
                    <p className="text-[11px] text-slate-600">{selectedFacility.address}</p>
                    <p className="text-[11px] font-mono-tabular text-emerald-800">
                      {selectedFacility.distanceKm.toFixed(2)} km away
                    </p>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      )}

      {/* Facility Result Cards */}
      {result && result.facilities.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              Source: <strong className="text-emerald-950">{result.source}</strong> ({result.facilities.length} found)
            </span>
            {result.lastUpdated && (
              <span className="font-mono-tabular text-[11px]">
                Updated: {formatFriendlyTimestamp(result.lastUpdated)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {result.facilities.map((fac) => (
              <div
                key={fac.id}
                className="border border-emerald-100 rounded-xl p-4 bg-[#FBFDFB] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[11px] font-semibold text-emerald-700 capitalize">
                        {fac.category}
                      </span>
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {fac.name}
                      </h3>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-orange-700 shrink-0">
                      {fac.distanceKm.toFixed(2)} km
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{fac.address}</span>
                  </p>

                  {fac.openNow !== null && fac.openNow !== undefined && (
                    <p
                      className={`text-[11px] font-semibold ${
                        fac.openNow ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {fac.openNow ? 'Open now (per Google Places)' : 'Closed now (per Google Places)'}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-emerald-100">
                  <a
                    href={fac.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Directions</span>
                  </a>
                  {fac.phone && (
                    <a
                      href={`tel:${digitsOnlyPhone(fac.phone)}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-emerald-200 hover:bg-emerald-50 text-emerald-900 text-xs font-semibold rounded-lg font-mono-tabular"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>{fac.phone}</span>
                    </a>
                  )}
                  <a
                    href={fac.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg"
                  >
                    <span>Map Details</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Direct Verified Google Maps Search Shortcuts */}
      <div className="space-y-2.5 pt-2 border-t border-emerald-100">
        <p className="text-xs font-semibold text-slate-700">
          Direct Google Maps Search Links{' '}
          <span className="font-normal text-slate-500">
            ({hasGps ? 'centered on your GPS coordinates' : `area: ${destination.trim() || 'India'}`})
          </span>
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {fallbackLinks.map((link) => (
            <a
              key={link.category}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-between gap-2 px-3.5 py-2.5 border border-emerald-200 hover:bg-emerald-50 text-emerald-900 text-xs font-semibold rounded-lg transition-colors"
            >
              <span>{link.label}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          Map and place results are informational tourist lookup aids and are not a substitute for
          official emergency dispatch services (call <strong>112</strong> or <strong>108</strong>).
        </p>
      </div>
    </div>
  );
};
