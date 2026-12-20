import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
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
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { db } from '../lib/firebase';
import type { EmergencyContact, LocationShareSession } from '../types/tourism';
import {
  buildLocationSharePayload,
  sortEmergencyContacts,
} from '../utils/safetyUtils';
import { formatFriendlyFirestoreError } from '../utils/tripPersistence';
import { AiSafetyAssistantPanel } from './safety/AiSafetyAssistantPanel';
import { EmergencyContactsPanel } from './safety/EmergencyContactsPanel';
import { LocationSharingPanel } from './safety/LocationSharingPanel';
import { NearbyFacilitiesPanel } from './safety/NearbyFacilitiesPanel';
import { SafetyAlertsPanel } from './safety/SafetyAlertsPanel';
import { SosEmergencyPanel } from './safety/SosEmergencyPanel';

type SafetySectionId = 'sos' | 'contacts' | 'sharing' | 'alerts' | 'assistant' | 'facilities';

interface SafetyEmergencyViewProps {
  userId: string;
  userName: string;
  defaultDestination: string;
  mapsApiKey: string;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const SECTION_TABS: Array<{
  id: SafetySectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'sos', label: 'SOS & Helplines', icon: ShieldCheck },
  { id: 'contacts', label: 'Emergency Contacts', icon: Users },
  { id: 'sharing', label: 'Location Sharing', icon: MapPin },
  { id: 'alerts', label: 'Safety Alerts', icon: AlertTriangle },
  { id: 'assistant', label: 'AI Safety Assistant', icon: Sparkles },
  { id: 'facilities', label: 'Nearby Facilities', icon: Building2 },
];

export const SafetyEmergencyView: React.FC<SafetyEmergencyViewProps> = ({
  userId,
  userName,
  defaultDestination,
  mapsApiKey,
  onNotify,
}) => {
  const [activeSection, setActiveSection] = useState<SafetySectionId>('sos');
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [activeShare, setActiveShare] = useState<LocationShareSession | null>(null);

  // Explicit on-demand GPS state (never collected silently on mount)
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [locationStatus, setLocationStatus] = useState<
    'idle' | 'loading' | 'granted' | 'denied' | 'error'
  >('idle');
  const [locationError, setLocationError] = useState<string | null>(null);
  const [manualLocationText, setManualLocationText] = useState('');
  const [destination, setDestination] = useState(defaultDestination || '');

  // Keep default destination synced if user has not typed a custom one yet
  useEffect(() => {
    if (!destination && defaultDestination) {
      setDestination(defaultDestination);
    }
  }, [defaultDestination, destination]);

  // Firestore real-time listeners strictly scoped to authenticated owner
  useEffect(() => {
    if (!userId) return;

    setContactsLoading(true);
    const contactsQuery = query(
      collection(db, 'users', userId, 'emergencyContacts'),
      where('userId', '==', userId)
    );
    const unsubContacts = onSnapshot(
      contactsQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as EmergencyContact);
        setContacts(sortEmergencyContacts(list));
        setContactsLoading(false);
      },
      (err) => {
        setContactsLoading(false);
        console.error('Emergency contacts listener error:', err);
        onNotify(formatFriendlyFirestoreError(err), 'error');
      }
    );

    const sharesQuery = query(
      collection(db, 'users', userId, 'safetyShares'),
      where('userId', '==', userId)
    );
    const unsubShares = onSnapshot(
      sharesQuery,
      (snap) => {
        const active = snap.docs
          .map((d) => d.data() as LocationShareSession)
          .filter((s) => s.status === 'active')
          .sort((a, b) => (a.id < b.id ? 1 : -1));
        setActiveShare(active[0] || null);
      },
      (err) => {
        console.error('Safety shares listener error:', err);
      }
    );

    return () => {
      unsubContacts();
      unsubShares();
    };
  }, [userId, onNotify]);

  const requestGpsLocation = useCallback(async () => {
    if (!('geolocation' in navigator)) {
      setLocationStatus('error');
      setLocationError(
        'Your browser does not support GPS geolocation. Please enter your location manually below.'
      );
      return null;
    }

    setLocationStatus('loading');
    setLocationError(null);

    return await new Promise<{ latitude: number; longitude: number; accuracy: number } | null>(
      (resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            const acc = pos.coords.accuracy;
            setLatitude(lat);
            setLongitude(lng);
            setAccuracyMeters(acc);
            setLocationStatus('granted');
            setLocationError(null);

            // Persist consent acknowledgment flag only (never store background GPS history)
            setDoc(
              doc(db, 'users', userId, 'safetyPreferences', 'settings'),
              {
                userId,
                preferredDestination: (destination || defaultDestination || '').slice(0, 120),
                locationConsentAcknowledged: true,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            ).catch(() => {
              // Non-blocking preference save
            });

            resolve({ latitude: lat, longitude: lng, accuracy: acc });
          },
          (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              setLocationStatus('denied');
              setLocationError(
                'Location permission was denied. Enable location access in your browser settings or enter your current landmark/address manually below.'
              );
            } else if (err.code === err.TIMEOUT) {
              setLocationStatus('error');
              setLocationError(
                'GPS location timed out. Move to an open area, retry, or enter your location manually below.'
              );
            } else {
              setLocationStatus('error');
              setLocationError(
                'Could not determine your GPS coordinates. Please enter your location manually below.'
              );
            }
            resolve(null);
          },
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
        );
      }
    );
  }, [userId, destination, defaultDestination]);

  const handleClearLocalLocation = useCallback(() => {
    setLatitude(null);
    setLongitude(null);
    setAccuracyMeters(null);
    setLocationStatus('idle');
    setLocationError(null);
  }, []);

  const handleStartShareSession = useCallback(
    async (params: {
      latitude: number | null;
      longitude: number | null;
      accuracyMeters: number | null;
      manualLocationText: string;
      contactIds: string[];
      note: string;
    }) => {
      try {
        const shareId = `share_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const payload = buildLocationSharePayload({
          id: shareId,
          userId,
          latitude: params.latitude,
          longitude: params.longitude,
          accuracyMeters: params.accuracyMeters,
          manualLocationText: params.manualLocationText,
          sharedWithContactIds: params.contactIds,
          note: params.note,
        });
        await setDoc(doc(db, 'users', userId, 'safetyShares', shareId), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify(
          'Location share snapshot saved to your account. Use Share/SMS/WhatsApp to send it to contacts.'
        );
      } catch (err) {
        onNotify(formatFriendlyFirestoreError(err), 'error');
      }
    },
    [userId, onNotify]
  );

  const handleStopShareSession = useCallback(
    async (shareId: string) => {
      try {
        await updateDoc(doc(db, 'users', userId, 'safetyShares', shareId), {
          status: 'stopped',
          stoppedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onNotify('Location sharing session stopped.');
      } catch (err) {
        onNotify(formatFriendlyFirestoreError(err), 'error');
      }
    },
    [userId, onNotify]
  );

  const handleDeleteShareSession = useCallback(
    async (shareId: string) => {
      try {
        await deleteDoc(doc(db, 'users', userId, 'safetyShares', shareId));
        onNotify('Location share record deleted.');
      } catch (err) {
        onNotify(formatFriendlyFirestoreError(err), 'error');
      }
    },
    [userId, onNotify]
  );

  return (
    <div className="space-y-6">
      {/* Header matching Tourism-360 aesthetic */}
      <div className="border-b border-emerald-100 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-orange-600" />
            <span>Tourist Safety Dashboard</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900">
            Safety &amp; Emergency Assistance
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Verified India emergency numbers, private trusted contacts, consent-based GPS
            location sharing, real-time safety advisories, AI guidance, and nearby emergency
            facilities.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs">
          <a
            href="tel:112"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg"
          >
            <span>ERSS 112</span>
          </a>
          <a
            href="tel:108"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 font-semibold rounded-lg"
          >
            <span>Ambulance 108</span>
          </a>
        </div>
      </div>

      {/* Section Navigation */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
        role="tablist"
        aria-label="Safety & Emergency sections"
      >
        {SECTION_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSection(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                active
                  ? tab.id === 'sos'
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-emerald-100 hover:bg-emerald-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.id === 'contacts' && contacts.length > 0 && (
                <span className="font-mono-tabular text-[11px] opacity-85">
                  ({contacts.length})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Section Panel */}
      {activeSection === 'sos' && (
        <SosEmergencyPanel
          userName={userName}
          contacts={contacts}
          latitude={latitude}
          longitude={longitude}
          accuracyMeters={accuracyMeters}
          locationStatus={locationStatus}
          locationError={locationError}
          manualLocationText={manualLocationText}
          onManualLocationChange={setManualLocationText}
          onRequestLocation={requestGpsLocation}
          onRecordSosShare={handleStartShareSession}
          onNotify={onNotify}
        />
      )}

      {activeSection === 'contacts' && (
        <EmergencyContactsPanel
          userId={userId}
          userName={userName}
          contacts={contacts}
          loading={contactsLoading}
          latitude={latitude}
          longitude={longitude}
          manualLocationText={manualLocationText}
          onNotify={onNotify}
        />
      )}

      {activeSection === 'sharing' && (
        <LocationSharingPanel
          userName={userName}
          contacts={contacts}
          latitude={latitude}
          longitude={longitude}
          accuracyMeters={accuracyMeters}
          locationStatus={locationStatus}
          locationError={locationError}
          manualLocationText={manualLocationText}
          onManualLocationChange={setManualLocationText}
          onRequestLocation={requestGpsLocation}
          onClearLocalLocation={handleClearLocalLocation}
          activeShare={activeShare}
          onStartShareSession={handleStartShareSession}
          onStopShareSession={handleStopShareSession}
          onDeleteShareSession={handleDeleteShareSession}
          onNotify={onNotify}
        />
      )}

      {activeSection === 'alerts' && (
        <SafetyAlertsPanel
          destination={destination}
          onDestinationChange={setDestination}
          latitude={latitude}
          longitude={longitude}
          onRequestLocation={requestGpsLocation}
        />
      )}

      {activeSection === 'assistant' && (
        <AiSafetyAssistantPanel
          destination={destination}
          onDestinationChange={setDestination}
          hasGpsCoordinates={latitude !== null && longitude !== null}
        />
      )}

      {activeSection === 'facilities' && (
        <NearbyFacilitiesPanel
          mapsApiKey={mapsApiKey}
          destination={destination}
          latitude={latitude}
          longitude={longitude}
          locationStatus={locationStatus}
          locationError={locationError}
          onRequestLocation={requestGpsLocation}
        />
      )}
    </div>
  );
};
