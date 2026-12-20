import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Share2,
  StopCircle,
  Trash2,
} from 'lucide-react';
import type { EmergencyContact, LocationShareSession } from '../../types/tourism';
import {
  buildEmergencyShareMessage,
  buildGoogleMapsLocationUrl,
  buildSmsHref,
  buildWhatsAppHref,
  formatCoordinates,
  isValidCoordinates,
} from '../../utils/safetyUtils';

interface LocationSharingPanelProps {
  userName: string;
  contacts: EmergencyContact[];
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  locationStatus: 'idle' | 'loading' | 'granted' | 'denied' | 'error';
  locationError: string | null;
  manualLocationText: string;
  onManualLocationChange: (val: string) => void;
  onRequestLocation: () => Promise<{ latitude: number; longitude: number; accuracy: number } | null>;
  onClearLocalLocation: () => void;
  activeShare: LocationShareSession | null;
  onStartShareSession: (params: {
    latitude: number | null;
    longitude: number | null;
    accuracyMeters: number | null;
    manualLocationText: string;
    contactIds: string[];
    note: string;
  }) => Promise<void>;
  onStopShareSession: (shareId: string) => Promise<void>;
  onDeleteShareSession: (shareId: string) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const LocationSharingPanel: React.FC<LocationSharingPanelProps> = ({
  userName,
  contacts,
  latitude,
  longitude,
  accuracyMeters,
  locationStatus,
  locationError,
  manualLocationText,
  onManualLocationChange,
  onRequestLocation,
  onClearLocalLocation,
  activeShare,
  onStartShareSession,
  onStopShareSession,
  onDeleteShareSession,
  onNotify,
}) => {
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const hasGps = isValidCoordinates(latitude, longitude);
  const mapsUrl = hasGps ? buildGoogleMapsLocationUrl(latitude, longitude) : null;
  const activeRecipients =
    selectedContactIds.length > 0
      ? contacts.filter((c) => selectedContactIds.includes(c.id))
      : contacts.filter((c) => c.isPrimary);

  const shareMessage = buildEmergencyShareMessage({
    latitude,
    longitude,
    manualLocationText,
    customNote: note,
    userName,
    isSos: false,
  });

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStartSharing = async () => {
    if (!hasGps && !manualLocationText.trim()) {
      onNotify('Capture your GPS location or enter your location manually before sharing.', 'error');
      return;
    }
    setBusy(true);
    try {
      await onStartShareSession({
        latitude,
        longitude,
        accuracyMeters,
        manualLocationText,
        contactIds: activeRecipients.map((c) => c.id),
        note,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleStopSharing = async () => {
    if (!activeShare) {
      onClearLocalLocation();
      return;
    }
    setBusy(true);
    try {
      await onStopShareSession(activeShare.id);
      onClearLocalLocation();
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (text: string, type: 'link' | 'msg') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'link') {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2200);
        onNotify('Google Maps location link copied.');
      } else {
        setCopiedMsg(true);
        window.setTimeout(() => setCopiedMsg(false), 2200);
        onNotify('Share message copied.');
      }
    } catch {
      onNotify('Could not copy automatically. Please copy manually.', 'error');
    }
  };

  const handleWebShare = async () => {
    if (!navigator.share) {
      await handleCopy(shareMessage, 'msg');
      return;
    }
    try {
      await navigator.share({
        title: 'My Current Location — Tourism 360',
        text: shareMessage,
        url: mapsUrl || undefined,
      });
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        onNotify('Device share failed. Use Copy, SMS, or WhatsApp.', 'error');
      }
    }
  };

  return (
    <div className="bg-white border border-emerald-100 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <Navigation className="w-4 h-4" />
            <span>On-Demand GPS Snapshot Sharing</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Location Sharing
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Share your current GPS coordinates as a Google Maps link with trusted contacts only when
            you explicitly click below. Tourism 360 does <strong>not</strong> run continuous
            background tracking or store unnecessary location history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRequestLocation()}
          disabled={locationStatus === 'loading'}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors"
        >
          {locationStatus === 'loading' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <MapPin className="w-4 h-4" />
          )}
          <span>{hasGps ? 'Update Current GPS' : 'Allow & Get GPS Location'}</span>
        </button>
      </div>

      {locationError && (
        <div role="alert" className="text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
          {locationError}
        </div>
      )}

      {/* Active Sharing Banner */}
      {activeShare && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-emerald-900">
              Active Location Share Snapshot Saved
            </p>
            <p className="text-xs text-slate-700">
              {activeShare.mapsUrl ? (
                <a
                  href={activeShare.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-mono-tabular text-emerald-800 break-all"
                >
                  {activeShare.mapsUrl}
                </a>
              ) : (
                activeShare.manualLocationText || 'Manual location saved'
              )}
            </p>
            <p className="text-[11px] text-slate-500">
              Reminder: Stop sharing whenever you want to close this request, or delete it from your
              account.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={handleStopSharing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg"
            >
              <StopCircle className="w-4 h-4" />
              <span>Stop Sharing</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onDeleteShareSession(activeShare.id)}
              title="Delete saved share record"
              aria-label="Delete saved share record"
              className="p-2 border border-slate-300 bg-white hover:bg-red-50 hover:text-red-700 text-slate-600 rounded-lg"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Coordinates or Manual Location */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#FBFDFB] border border-emerald-100 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Current Location Snapshot
          </h3>

          {hasGps && mapsUrl ? (
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-slate-600">Latitude / Longitude</span>
                <span className="text-sm font-mono-tabular font-semibold text-slate-900">
                  {formatCoordinates(latitude as number, longitude as number, 6)}
                </span>
              </div>
              {typeof accuracyMeters === 'number' && (
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-slate-600">Reported Accuracy</span>
                  <span className="text-xs font-mono-tabular text-slate-700">
                    ±{Math.round(accuracyMeters)} meters
                  </span>
                </div>
              )}
              <div className="bg-white border border-emerald-200 rounded-lg p-2.5 flex items-center justify-between gap-2">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono-tabular text-emerald-800 hover:underline truncate"
                >
                  {mapsUrl}
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(mapsUrl, 'link')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold border border-emerald-200 rounded-md text-emerald-800 hover:bg-emerald-50 shrink-0"
                >
                  {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onClearLocalLocation}
                className="text-xs font-medium text-slate-500 hover:text-red-600 inline-flex items-center gap-1"
              >
                <StopCircle className="w-3.5 h-3.5" />
                <span>Clear captured GPS coordinates from screen</span>
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-600 leading-relaxed">
              No GPS coordinates captured yet. Click <strong>Allow &amp; Get GPS Location</strong>{' '}
              above, or enter a landmark/address manually below.
            </p>
          )}

          <div className="pt-2 border-t border-emerald-100">
            <label
              htmlFor="share-manual-location"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Manual Location Description (optional fallback)
            </label>
            <input
              id="share-manual-location"
              type="text"
              maxLength={240}
              value={manualLocationText}
              onChange={(e) => onManualLocationChange(e.target.value)}
              placeholder="e.g., MG Road Metro Station, Bengaluru"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        {/* Select Contacts & Note */}
        <div className="bg-[#FBFDFB] border border-emerald-100 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Trusted Recipients &amp; Note
          </h3>

          {contacts.length > 0 ? (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {contacts.map((c) => {
                const checked = selectedContactIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-100 bg-white text-xs cursor-pointer hover:bg-emerald-50/40"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleContact(c.id)}
                        className="rounded border-slate-300 text-emerald-700"
                      />
                      <span className="font-medium text-slate-900 truncate">{c.name}</span>
                      <span className="text-slate-500 truncate">({c.relationship})</span>
                    </span>
                    <span className="font-mono-tabular text-slate-500 shrink-0">{c.phone}</span>
                  </label>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              No saved emergency contacts yet. You can still generate and share your Google Maps
              link using Copy, SMS, WhatsApp, or your device share menu.
            </p>
          )}

          <div>
            <label htmlFor="share-note" className="block text-xs font-semibold text-slate-700 mb-1">
              Note to include (optional)
            </label>
            <input
              id="share-note"
              type="text"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Reached hotel safely / taking cab to station"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2.5 pt-1">
        <button
          type="button"
          disabled={busy || (!hasGps && !manualLocationText.trim())}
          onClick={handleStartSharing}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
          <span>Save Active Share Snapshot</span>
        </button>

        <button
          type="button"
          onClick={handleWebShare}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg"
        >
          <Share2 className="w-4 h-4" />
          <span>Share via Device</span>
        </button>

        <a
          href={buildSmsHref(
            activeRecipients.map((c) => c.phone),
            shareMessage
          )}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-emerald-200 hover:bg-emerald-50 text-emerald-900 text-xs font-semibold rounded-lg"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Open SMS</span>
        </a>

        <a
          href={buildWhatsAppHref(activeRecipients[0]?.phone, shareMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg"
        >
          <ExternalLink className="w-4 h-4" />
          <span>Open WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={() => handleCopy(shareMessage, 'msg')}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg"
        >
          {copiedMsg ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
          <span>{copiedMsg ? 'Copied' : 'Copy Full Message'}</span>
        </button>
      </div>
    </div>
  );
};
