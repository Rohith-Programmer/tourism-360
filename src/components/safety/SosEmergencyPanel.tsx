import React, { useState } from 'react';
import {
  AlertOctagon,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquare,
  PhoneCall,
  Share2,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { EmergencyContact } from '../../types/tourism';
import {
  INDIA_EMERGENCY_HELPLINES,
  buildEmergencyShareMessage,
  buildGoogleMapsLocationUrl,
  buildSmsHref,
  buildWhatsAppHref,
  digitsOnlyPhone,
  formatCoordinates,
  isValidCoordinates,
} from '../../utils/safetyUtils';

interface SosEmergencyPanelProps {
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
  onRecordSosShare: (params: {
    latitude: number | null;
    longitude: number | null;
    accuracyMeters: number | null;
    manualLocationText: string;
    contactIds: string[];
    note: string;
  }) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const SosEmergencyPanel: React.FC<SosEmergencyPanelProps> = ({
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
  onRecordSosShare,
  onNotify,
}) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sosActive, setSosActive] = useState(false);
  const [sosNote, setSosNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [pendingCall, setPendingCall] = useState<{ label: string; number: string } | null>(null);
  const [recording, setRecording] = useState(false);

  const primaryContacts = contacts.filter((c) => c.isPrimary);
  const targetContacts = primaryContacts.length > 0 ? primaryContacts : contacts;
  const hasGps = isValidCoordinates(latitude, longitude);
  const mapsUrl = hasGps ? buildGoogleMapsLocationUrl(latitude, longitude) : null;

  const shareMessage = buildEmergencyShareMessage({
    latitude,
    longitude,
    manualLocationText,
    customNote: sosNote,
    userName,
    isSos: true,
  });

  const handleConfirmActivateSos = async () => {
    setConfirmOpen(false);
    setSosActive(true);
    const coords = await onRequestLocation();
    if (coords) {
      onNotify('GPS location captured. Review options below to call or message contacts.');
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      onNotify('Emergency message copied. Paste it into SMS, WhatsApp, or email to send.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onNotify('Could not copy automatically. Please select and copy the message text.', 'error');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SOS Emergency Location',
          text: shareMessage,
        });
        setRecording(true);
        await onRecordSosShare({
          latitude,
          longitude,
          accuracyMeters,
          manualLocationText,
          contactIds: targetContacts.map((c) => c.id),
          note: sosNote || 'SOS emergency share initiated via device share sheet',
        });
        onNotify('Share sheet opened. Confirm that your message was sent in your chosen app.');
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          onNotify('Could not open device share sheet. Use Copy, SMS, or WhatsApp instead.', 'error');
        }
      } finally {
        setRecording(false);
      }
    } else {
      await handleCopyMessage();
    }
  };

  const handleLogManualShareIntent = async (methodLabel: string) => {
    setRecording(true);
    try {
      await onRecordSosShare({
        latitude,
        longitude,
        accuracyMeters,
        manualLocationText,
        contactIds: targetContacts.map((c) => c.id),
        note: sosNote || `Prepared SOS ${methodLabel} message (send confirmed by user in messaging app)`,
      });
    } finally {
      setRecording(false);
    }
  };

  const smsHref = buildSmsHref(
    targetContacts.map((c) => c.phone),
    shareMessage
  );
  const whatsappHref = buildWhatsAppHref(targetContacts[0]?.phone, shareMessage);

  return (
    <div className="space-y-5">
      {/* Main SOS Card */}
      <div className="bg-white border border-red-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
              <ShieldAlert className="w-4 h-4" />
              <span>Emergency Assistance · India</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
              SOS Emergency Button
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Activating SOS asks permission for your current GPS location and opens confirmed
              options to call <strong>112</strong> / <strong>108</strong> or share your location
              with trusted contacts. Tourism 360 does <strong>not</strong> place calls or send
              alerts automatically without your confirmation.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="w-full md:w-44 h-44 md:h-40 rounded-2xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white shadow-lg border-2 border-red-300 flex flex-col items-center justify-center gap-2 transition-colors shrink-0 focus:outline-none focus:ring-4 focus:ring-red-200"
            aria-label="Activate SOS Emergency Assistance"
          >
            <AlertOctagon className="w-10 h-10" />
            <span className="font-display text-2xl font-bold tracking-wide">SOS</span>
            <span className="text-[11px] font-medium text-red-50 px-2 text-center">
              Tap to confirm &amp; open help
            </span>
          </button>
        </div>

        {/* Active SOS / Location Status Panel */}
        {(sosActive || locationStatus !== 'idle') && (
          <div className="border-t border-red-100 pt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <MapPin className="w-4 h-4 text-red-600" />
                <span>
                  {locationStatus === 'loading'
                    ? 'Requesting GPS location permission...'
                    : hasGps
                      ? 'Current GPS Location Captured'
                      : 'Location Entry Required'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRequestLocation()}
                  disabled={locationStatus === 'loading'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                >
                  {locationStatus === 'loading' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5" />
                  )}
                  <span>{hasGps ? 'Refresh GPS' : 'Try GPS Again'}</span>
                </button>
                {sosActive && (
                  <button
                    type="button"
                    onClick={() => setSosActive(false)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close SOS Panel</span>
                  </button>
                )}
              </div>
            </div>

            {locationError && (
              <div
                role="alert"
                className="bg-amber-50 border border-amber-200 text-amber-950 rounded-lg px-3.5 py-2.5 text-xs leading-relaxed"
              >
                {locationError}
              </div>
            )}

            {hasGps && mapsUrl ? (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-emerald-900">Captured Coordinates</p>
                  <p className="text-sm font-mono-tabular text-slate-900">
                    {formatCoordinates(latitude as number, longitude as number, 6)}
                    {typeof accuracyMeters === 'number' && (
                      <span className="text-xs text-slate-600 font-sans ml-2">
                        (±{Math.round(accuracyMeters)} m accuracy)
                      </span>
                    )}
                  </p>
                </div>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="sos-manual-location"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Manual Location Entry (use when GPS is denied or unavailable)
                </label>
                <input
                  id="sos-manual-location"
                  type="text"
                  maxLength={240}
                  value={manualLocationText}
                  onChange={(e) => onManualLocationChange(e.target.value)}
                  placeholder="Example: Near Hawa Mahal main gate, Jaipur, Rajasthan"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="sos-note" className="block text-xs font-semibold text-slate-700">
                Optional Emergency Note
              </label>
              <input
                id="sos-note"
                type="text"
                maxLength={200}
                value={sosNote}
                onChange={(e) => setSosNote(e.target.value)}
                placeholder="Example: Need medical help / vehicle breakdown near highway milestone"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {/* Prepared Message Preview */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">
                  Prepared Message ({targetContacts.length}{' '}
                  {targetContacts.length === 1 ? 'contact' : 'contacts'} selected
                  {primaryContacts.length > 0 ? ' — Primary' : ''})
                </p>
                {recording && (
                  <span className="text-[11px] text-emerald-700 inline-flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> Logging share request…
                  </span>
                )}
              </div>
              <pre className="text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
                {shareMessage}
              </pre>
            </div>

            {/* Honest Manual Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Location</span>
              </button>
              <a
                href={smsHref}
                onClick={() => handleLogManualShareIntent('SMS')}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Prepare SMS</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleLogManualShareIntent('WhatsApp')}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-900 text-xs font-semibold rounded-lg transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Prepare WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy Message'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Note: Opening SMS, WhatsApp, or your device share sheet only prepares the message. No
              alert is delivered until you press <strong>Send</strong> in that app.
              {contacts.length === 0 && (
                <> Add trusted emergency contacts in the Emergency Contacts section to pre-fill numbers.</>
              )}
            </p>
          </div>
        )}
      </div>

      {/* Verified India Emergency Helplines */}
      <div className="bg-white border border-emerald-100 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Verified India Emergency Helplines
            </h3>
            <p className="text-xs text-slate-600">
              Official public numbers. Calls only open after you confirm in the prompt.
            </p>
          </div>
          <a
            href="https://112.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
          >
            <span>ERSS 112 Portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {INDIA_EMERGENCY_HELPLINES.map((line) => {
            const isPrimary = line.priority === 'primary';
            return (
              <div
                key={line.id}
                className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                  isPrimary
                    ? 'bg-red-50/50 border-red-200'
                    : 'bg-[#FBFDFB] border-emerald-100'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">{line.label}</span>
                    <span
                      className={`font-mono-tabular text-lg font-bold ${
                        isPrimary ? 'text-red-700' : 'text-emerald-800'
                      }`}
                    >
                      {line.number}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{line.description}</p>
                  {line.note && <p className="text-[11px] text-amber-800">{line.note}</p>}
                </div>

                <button
                  type="button"
                  onClick={() => setPendingCall({ label: line.label, number: line.number })}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    isPrimary
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Call {line.number}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmation Modal: Activate SOS */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sos-confirm-title"
        >
          <div className="bg-white rounded-2xl border border-red-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <AlertOctagon className="w-5 h-5 text-red-600" />
              </div>
              <div className="space-y-1">
                <h3 id="sos-confirm-title" className="font-display text-xl font-semibold text-slate-900">
                  Activate SOS Assistance?
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  We will request your current GPS location (with your browser&apos;s permission) and
                  prepare emergency call and sharing options. No emergency call or message will be
                  sent automatically.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleConfirmActivateSos}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg"
              >
                <MapPin className="w-4 h-4" />
                <span>Confirm &amp; Get Location</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="py-2.5 px-4 border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Place Emergency Call */}
      {pendingCall && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="call-confirm-title"
        >
          <div className="bg-white rounded-2xl border border-red-200 shadow-2xl max-w-sm w-full p-6 space-y-4">
            <div className="space-y-1.5">
              <h3 id="call-confirm-title" className="font-display text-xl font-semibold text-slate-900">
                Confirm Emergency Call
              </h3>
              <p className="text-sm text-slate-600">
                Open your phone dialer to call <strong>{pendingCall.label}</strong> (
                <span className="font-mono-tabular font-bold text-red-700">
                  {pendingCall.number}
                </span>
                )?
              </p>
              <p className="text-[11px] text-slate-500">
                On desktop devices without calling apps, please dial{' '}
                <strong className="font-mono-tabular">{pendingCall.number}</strong> directly on
                your phone.
              </p>
            </div>
            <div className="flex gap-2.5">
              <a
                href={`tel:${digitsOnlyPhone(pendingCall.number)}`}
                onClick={() => setPendingCall(null)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Dial {pendingCall.number}</span>
              </a>
              <button
                type="button"
                onClick={() => setPendingCall(null)}
                className="py-2.5 px-4 border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
