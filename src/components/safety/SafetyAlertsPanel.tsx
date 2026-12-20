import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CloudRain,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import type { CurrentWeatherSummary, SafetyAlertItem } from '../../types/tourism';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  VERIFIED_SAFETY_PORTALS,
  formatFriendlyTimestamp,
  isValidCoordinates,
} from '../../utils/safetyUtils';

interface AlertsResponse {
  locationResolved: boolean;
  locationLabel: string;
  officialAlertsAvailable: boolean;
  liveAlertsSource: string;
  liveWeatherSource: string | null;
  lastUpdated: string;
  alerts: SafetyAlertItem[];
  currentWeather: CurrentWeatherSummary | null;
  message?: string;
  verifiedPortals: Array<{ name: string; description: string; url: string }>;
  generalSafetyTips: Array<{ id: string; title: string; description: string }>;
}

interface SafetyAlertsPanelProps {
  destination: string;
  onDestinationChange: (val: string) => void;
  latitude: number | null;
  longitude: number | null;
  onRequestLocation: () => Promise<{ latitude: number; longitude: number; accuracy: number } | null>;
}

export const SafetyAlertsPanel: React.FC<SafetyAlertsPanelProps> = ({
  destination,
  onDestinationChange,
  latitude,
  longitude,
  onRequestLocation,
}) => {
  const { language } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AlertsResponse | null>(null);

  const fetchAlerts = async (coords?: { latitude: number; longitude: number } | null) => {
    setLoading(true);
    setError(null);
    const useLat = coords?.latitude ?? latitude;
    const useLng = coords?.longitude ?? longitude;
    try {
      const res = await fetch('/api/safety/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: isValidCoordinates(useLat, useLng) ? useLat : undefined,
          longitude: isValidCoordinates(useLat, useLng) ? useLng : undefined,
          destination: destination.trim() || undefined,
          language,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Could not load safety alerts.');
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach safety alerts service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUseGps = async () => {
    const coords = await onRequestLocation();
    if (coords) {
      await fetchAlerts(coords);
    }
  };

  const severityStyle = (sev: SafetyAlertItem['severity']) => {
    switch (sev) {
      case 'EXTREME':
      case 'SEVERE':
        return 'bg-red-50 border-red-200 text-red-900';
      case 'MODERATE':
        return 'bg-amber-50 border-amber-200 text-amber-950';
      case 'MINOR':
        return 'bg-orange-50 border-orange-200 text-orange-950';
      default:
        return 'bg-slate-50 border-slate-200 text-slate-900';
    }
  };

  return (
    <div className="bg-white border border-emerald-100 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <AlertTriangle className="w-4 h-4 text-orange-600" />
            <span>Verified Sources &amp; Live Weather Observations</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Real-Time Safety Alerts
          </h2>
          <p className="text-xs text-slate-600">
            Displays official weather warnings when connected and real-time meteorological
            observations. We never generate fake live alerts using AI.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchAlerts({ latitude: NaN, longitude: NaN });
          }}
          className="flex flex-wrap items-center gap-2 w-full md:w-auto"
        >
          <input
            type="text"
            maxLength={120}
            value={destination}
            onChange={(e) => onDestinationChange(e.target.value)}
            placeholder="City or state (e.g., Goa, Kerala, Shimla)"
            aria-label="Destination for safety alerts"
            className="flex-1 md:w-56 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>Check Area</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleUseGps}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-emerald-200 hover:bg-emerald-50 text-emerald-900 text-xs font-semibold rounded-lg"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Use GPS</span>
          </button>
        </form>
      </div>

      {error && (
        <div role="alert" className="text-xs text-orange-900 bg-orange-50 border border-orange-200 rounded-lg px-3.5 py-2.5">
          {error}
        </div>
      )}

      {/* Source & Timestamp Bar */}
      {data && (
        <div className="bg-emerald-50/60 border border-emerald-100 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <div className="space-y-0.5">
            <p>
              <strong className="text-emerald-950">Area:</strong> {data.locationLabel}
              {' · '}
              <strong className="text-emerald-950">Alert Feed:</strong> {data.liveAlertsSource}
            </p>
            {data.liveWeatherSource && (
              <p>
                <strong className="text-emerald-950">Weather Observations:</strong>{' '}
                {data.liveWeatherSource}
              </p>
            )}
          </div>
          <span className="font-mono-tabular text-[11px] text-slate-600 shrink-0">
            Updated: {formatFriendlyTimestamp(data.lastUpdated)}
          </span>
        </div>
      )}

      {/* Current Live Weather Observation */}
      {data?.currentWeather && (
        <div className="border border-emerald-200 rounded-xl p-4 bg-[#FBFDFB] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CloudRain className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                Current Live Weather: {data.currentWeather.conditionText}
              </h3>
            </div>
            <a
              href={data.currentWeather.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-medium text-emerald-700 hover:underline inline-flex items-center gap-1"
            >
              <span>Source: {data.currentWeather.sourceName}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white border border-emerald-100 rounded-lg p-2.5">
              <p className="text-slate-500">Temperature</p>
              <p className="font-mono-tabular text-base font-semibold text-slate-900">
                {typeof data.currentWeather.temperatureC === 'number'
                  ? `${data.currentWeather.temperatureC.toFixed(1)} °C`
                  : '—'}
              </p>
            </div>
            <div className="bg-white border border-emerald-100 rounded-lg p-2.5">
              <p className="text-slate-500">Precipitation</p>
              <p className="font-mono-tabular text-base font-semibold text-slate-900">
                {typeof data.currentWeather.precipitationMm === 'number'
                  ? `${data.currentWeather.precipitationMm.toFixed(1)} mm`
                  : '—'}
              </p>
            </div>
            <div className="bg-white border border-emerald-100 rounded-lg p-2.5">
              <p className="text-slate-500">Humidity</p>
              <p className="font-mono-tabular text-base font-semibold text-slate-900">
                {typeof data.currentWeather.relativeHumidity === 'number'
                  ? `${data.currentWeather.relativeHumidity}%`
                  : '—'}
              </p>
            </div>
            <div className="bg-white border border-emerald-100 rounded-lg p-2.5">
              <p className="text-slate-500 inline-flex items-center gap-1">
                <Wind className="w-3 h-3" /> Wind
              </p>
              <p className="font-mono-tabular text-base font-semibold text-slate-900">
                {typeof data.currentWeather.windSpeedKmh === 'number'
                  ? `${Math.round(data.currentWeather.windSpeedKmh)} km/h`
                  : '—'}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Observed at: {formatFriendlyTimestamp(data.currentWeather.observedAt)}
          </p>
        </div>
      )}

      {/* Active Alerts or Honest Status Message */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          Active Alerts &amp; Observations
        </h3>

        {data?.message && (
          <div className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5 leading-relaxed">
            <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <span>{data.message}</span>
          </div>
        )}

        {data && data.alerts.length > 0 && (
          <div className="space-y-3">
            {data.alerts.map((alert) => (
              <div
                key={alert.id}
                className={`border rounded-xl p-4 space-y-2 ${severityStyle(alert.severity)}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/80 border border-current/20">
                      {alert.isLiveOfficial ? 'Official Live Alert' : 'Live Weather Observation'}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wide">
                      {alert.severity}
                    </span>
                  </div>
                  {alert.startTime && (
                    <span className="font-mono-tabular text-[11px] opacity-80">
                      {formatFriendlyTimestamp(alert.startTime)}
                    </span>
                  )}
                </div>
                <h4 className="font-display text-base font-semibold">{alert.title}</h4>
                {alert.areaName && <p className="text-xs opacity-90">Area: {alert.areaName}</p>}
                <p className="text-xs leading-relaxed">{alert.description}</p>
                {alert.instructions.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1 text-xs">
                    {alert.instructions.map((ins, i) => (
                      <li key={i}>{ins}</li>
                    ))}
                  </ul>
                )}
                <p className="text-[11px] pt-1 opacity-90">
                  Source:{' '}
                  {alert.sourceUrl ? (
                    <a
                      href={alert.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold"
                    >
                      {alert.sourceName}
                    </a>
                  ) : (
                    alert.sourceName
                  )}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Verified Official Indian Portals */}
      <div className="space-y-3 pt-2 border-t border-emerald-100">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          Verified Official Disaster &amp; Weather Portals
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(data?.verifiedPortals || VERIFIED_SAFETY_PORTALS).map((portal) => (
            <a
              key={portal.url}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group border border-emerald-100 hover:border-emerald-300 bg-[#FBFDFB] rounded-xl p-4 space-y-1.5 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-emerald-900 group-hover:underline">
                  {portal.name}
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{portal.description}</p>
            </a>
          ))}
        </div>
      </div>

      {/* General Safety Information (distinct from live alerts) */}
      {data?.generalSafetyTips && data.generalSafetyTips.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-emerald-100">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <h3 className="font-display text-lg font-semibold text-slate-900">
              General Travel Safety Information
            </h3>
            <span className="text-[11px] text-slate-500">(Not a live alert)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.generalSafetyTips.map((tip) => (
              <div
                key={tip.id}
                className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1"
              >
                <p className="text-xs font-semibold text-slate-900">{tip.title}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{tip.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
