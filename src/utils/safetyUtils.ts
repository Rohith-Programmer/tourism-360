import { INDIAN_STATES_AND_UTS } from '../data/indianStates';
import { POPULAR_DESTINATIONS } from '../data/destinations';
import type { EmergencyContact, FacilityCategory } from '../types/tourism';
import { stripUndefinedDeep } from './tripPersistence';

export const MAX_EMERGENCY_CONTACTS = 15;

export interface VerifiedHelpline {
  id: string;
  label: string;
  number: string;
  description: string;
  priority: 'primary' | 'secondary';
  note?: string;
}

export const INDIA_EMERGENCY_HELPLINES: ReadonlyArray<VerifiedHelpline> = [
  {
    id: 'erss-112',
    label: 'National Emergency Response',
    number: '112',
    description: 'Single pan-India number for Police, Fire, Ambulance & Disaster Response (ERSS).',
    priority: 'primary',
  },
  {
    id: 'ambulance-108',
    label: 'Ambulance & Medical Emergency',
    number: '108',
    description: 'Emergency medical ambulance dispatch (where available across Indian states/UTs).',
    priority: 'primary',
    note: 'Dial 112 if 108 is unavailable in your region.',
  },
  {
    id: 'tourist-1363',
    label: 'Tourist Helpline (India)',
    number: '1363',
    description: '24x7 toll-free multilingual tourist support helpline (Ministry of Tourism).',
    priority: 'secondary',
  },
  {
    id: 'women-181',
    label: 'Women Helpline',
    number: '181',
    description: '24x7 helpline for women in distress (also reachable via 112).',
    priority: 'secondary',
  },
  {
    id: 'child-1098',
    label: 'Childline India',
    number: '1098',
    description: '24x7 emergency helpline for children in need of care and protection.',
    priority: 'secondary',
  },
];

export interface VerifiedAuthorityPortal {
  name: string;
  description: string;
  url: string;
}

export const VERIFIED_SAFETY_PORTALS: ReadonlyArray<VerifiedAuthorityPortal> = [
  {
    name: 'NDMA Sachet (Disaster Alerts)',
    description: 'Official Common Alerting Protocol portal for flood, cyclone, landslide, and disaster alerts across India.',
    url: 'https://sachet.ndma.gov.in/',
  },
  {
    name: 'India Meteorological Department (IMD)',
    description: 'Official weather warnings, cyclone bulletins, heatwave and heavy rainfall advisories.',
    url: 'https://mausam.imd.gov.in/',
  },
  {
    name: 'ERSS 112 India',
    description: 'Official Emergency Response Support System portal for pan-India emergency assistance.',
    url: 'https://112.gov.in/',
  },
];

export interface GeoCoords {
  latitude: number;
  longitude: number;
}

export function isValidCoordinates(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function formatCoordinates(lat: number, lng: number, precision = 5): string {
  if (!isValidCoordinates(lat, lng)) return '';
  return `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`;
}

/**
 * Generates an exact Google Maps link from validated latitude/longitude coordinates.
 * Returns null if coordinates are invalid.
 */
export function buildGoogleMapsLocationUrl(lat: unknown, lng: unknown): string | null {
  if (!isValidCoordinates(lat, lng)) return null;
  const fixedLat = (lat as number).toFixed(6);
  const fixedLng = (lng as number).toFixed(6);
  return `https://www.google.com/maps/search/?api=1&query=${fixedLat},${fixedLng}`;
}

export function buildGoogleMapsDirectionsUrl(
  destLat: number,
  destLng: number,
  originLat?: number | null,
  originLng?: number | null
): string {
  if (!isValidCoordinates(destLat, destLng)) {
    return 'https://www.google.com/maps/';
  }
  const dest = `${destLat.toFixed(6)},${destLng.toFixed(6)}`;
  if (isValidCoordinates(originLat, originLng)) {
    const origin = `${(originLat as number).toFixed(6)},${(originLng as number).toFixed(6)}`;
    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

export interface FacilitySearchLink {
  category: Exclude<FacilityCategory, 'all'>;
  label: string;
  url: string;
}

export function buildGoogleMapsFacilitySearchLinks(
  lat: unknown,
  lng: unknown,
  areaFallback?: string
): FacilitySearchLink[] {
  const hasCoords = isValidCoordinates(lat, lng);
  const suffix = hasCoords
    ? `${(lat as number).toFixed(5)},${(lng as number).toFixed(5)}`
    : (areaFallback || 'India').trim();

  const items: Array<{ category: Exclude<FacilityCategory, 'all'>; label: string; term: string }> = [
    { category: 'hospital', label: 'Hospitals', term: 'hospital' },
    { category: 'police', label: 'Police Stations', term: 'police station' },
    { category: 'medical_clinic', label: 'Emergency Clinics', term: 'emergency medical clinic' },
    { category: 'pharmacy', label: 'Pharmacies', term: 'pharmacy' },
  ];

  return items.map((item) => ({
    category: item.category,
    label: item.label,
    url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      hasCoords ? `${item.term} near ${suffix}` : `${item.term} in ${suffix}`
    )}`,
  }));
}

export function computeDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

const SAFE_PHONE_RE = /^\+?[0-9\s\-()]{5,24}$/;

export function normalizePhoneNumber(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 24);
}

export function digitsOnlyPhone(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
}

export interface ContactValidationResult {
  valid: boolean;
  error?: string;
  sanitized?: {
    name: string;
    phone: string;
    relationship: string;
    isPrimary: boolean;
    notes?: string;
  };
}

export function validateEmergencyContactInput(input: {
  name: string;
  phone: string;
  relationship: string;
  isPrimary?: boolean;
  notes?: string;
}): ContactValidationResult {
  const name = (input.name || '').trim().slice(0, 120);
  const phone = normalizePhoneNumber(input.phone || '');
  const relationship = (input.relationship || '').trim().slice(0, 60);
  const notes = (input.notes || '').trim().slice(0, 200);

  if (name.length < 1) {
    return { valid: false, error: 'Please enter a contact name.' };
  }
  const digitCount = phone.replace(/\D/g, '').length;
  if (!SAFE_PHONE_RE.test(phone) || digitCount < 5) {
    return {
      valid: false,
      error: 'Please enter a valid phone number (digits, optional +, spaces, or hyphens).',
    };
  }
  if (relationship.length < 1) {
    return { valid: false, error: 'Please specify a relationship (e.g., Family, Friend, Host).' };
  }

  return {
    valid: true,
    sanitized: stripUndefinedDeep({
      name,
      phone,
      relationship,
      isPrimary: Boolean(input.isPrimary),
      notes: notes || undefined,
    }),
  };
}

export function buildEmergencyContactPayload(params: {
  id: string;
  userId: string;
  name: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
  notes?: string;
}) {
  return stripUndefinedDeep({
    id: params.id.slice(0, 128),
    userId: params.userId.slice(0, 128),
    name: params.name.trim().slice(0, 120),
    phone: normalizePhoneNumber(params.phone),
    relationship: params.relationship.trim().slice(0, 60),
    isPrimary: Boolean(params.isPrimary),
    notes: params.notes?.trim() ? params.notes.trim().slice(0, 200) : undefined,
  });
}

export function buildEmergencyShareMessage(params: {
  latitude?: number | null;
  longitude?: number | null;
  manualLocationText?: string;
  customNote?: string;
  userName?: string;
  isSos?: boolean;
}): string {
  const prefix = params.isSos
    ? `SOS / Emergency Help Needed${params.userName ? ` — ${params.userName}` : ''}!`
    : `Location update${params.userName ? ` from ${params.userName}` : ''} via Tourism 360:`;

  const lines: string[] = [prefix];

  const mapsUrl = buildGoogleMapsLocationUrl(params.latitude, params.longitude);
  if (mapsUrl && isValidCoordinates(params.latitude, params.longitude)) {
    lines.push(
      `GPS Coordinates: ${formatCoordinates(params.latitude as number, params.longitude as number, 6)}`
    );
    lines.push(`Google Maps: ${mapsUrl}`);
  } else if (params.manualLocationText?.trim()) {
    lines.push(`Approximate Location (manual entry): ${params.manualLocationText.trim().slice(0, 240)}`);
  } else {
    lines.push('Location: Not yet captured. Please contact me to confirm where I am.');
  }

  if (params.customNote?.trim()) {
    lines.push(`Note: ${params.customNote.trim().slice(0, 300)}`);
  }

  if (params.isSos) {
    lines.push('India Emergency Response: 112 | Ambulance: 108');
  }

  return lines.join('\n');
}

export function buildSmsHref(phones: string[], message: string): string {
  const cleaned = phones
    .map((p) => digitsOnlyPhone(p))
    .filter((p) => p.length >= 5)
    .slice(0, 10);
  const body = encodeURIComponent(message);
  return cleaned.length > 0 ? `sms:${cleaned.join(',')}?body=${body}` : `sms:?body=${body}`;
}

export function buildWhatsAppHref(phone: string | null | undefined, message: string): string {
  const encoded = encodeURIComponent(message);
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.length >= 7) {
      return `https://wa.me/${digits}?text=${encoded}`;
    }
  }
  return `https://wa.me/?text=${encoded}`;
}

export function sortEmergencyContacts(contacts: EmergencyContact[]): EmergencyContact[] {
  return [...contacts].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export function buildLocationSharePayload(params: {
  id: string;
  userId: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracyMeters?: number | null;
  manualLocationText?: string;
  sharedWithContactIds: string[];
  note?: string;
}) {
  const hasCoords = isValidCoordinates(params.latitude, params.longitude);
  const mapsUrl = hasCoords ? buildGoogleMapsLocationUrl(params.latitude, params.longitude) : null;
  const contactIds = Array.from(
    new Set(params.sharedWithContactIds.filter((id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id)))
  ).slice(0, 15);

  return stripUndefinedDeep({
    id: params.id.slice(0, 128),
    userId: params.userId.slice(0, 128),
    status: 'active' as const,
    latitude: hasCoords ? Number((params.latitude as number).toFixed(6)) : undefined,
    longitude: hasCoords ? Number((params.longitude as number).toFixed(6)) : undefined,
    accuracyMeters:
      hasCoords && typeof params.accuracyMeters === 'number' && Number.isFinite(params.accuracyMeters)
        ? Math.max(0, Math.min(100000, Math.round(params.accuracyMeters)))
        : undefined,
    manualLocationText: params.manualLocationText?.trim()
      ? params.manualLocationText.trim().slice(0, 240)
      : undefined,
    mapsUrl: mapsUrl || undefined,
    sharedWithContactIds: contactIds,
    note: params.note?.trim() ? params.note.trim().slice(0, 300) : undefined,
  });
}

export function resolveDestinationCoordinates(
  queryText: string | undefined
): { lat: number; lng: number; matchedLabel: string } | null {
  if (!queryText || !queryText.trim()) return null;
  const q = queryText.trim().toLowerCase();

  const destMatch = POPULAR_DESTINATIONS.find(
    (d) =>
      d.name.toLowerCase() === q ||
      q.includes(d.name.toLowerCase()) ||
      d.city.toLowerCase() === q ||
      q.includes(d.location.toLowerCase())
  );
  if (destMatch) {
    return {
      lat: destMatch.coordinates.lat,
      lng: destMatch.coordinates.lng,
      matchedLabel: `${destMatch.name}, ${destMatch.state}`,
    };
  }

  const stateMatch = INDIAN_STATES_AND_UTS.find(
    (s) =>
      s.name.toLowerCase() === q ||
      q.includes(s.name.toLowerCase()) ||
      s.capital.toLowerCase() === q ||
      q.includes(s.capital.toLowerCase())
  );
  if (stateMatch) {
    return {
      lat: stateMatch.coordinates.lat,
      lng: stateMatch.coordinates.lng,
      matchedLabel: `${stateMatch.capital}, ${stateMatch.name}`,
    };
  }

  return null;
}

const WMO_WEATHER_LABELS: Record<number, { label: string; isSevere: boolean; advisory?: string }> = {
  0: { label: 'Clear sky', isSevere: false },
  1: { label: 'Mainly clear', isSevere: false },
  2: { label: 'Partly cloudy', isSevere: false },
  3: { label: 'Overcast', isSevere: false },
  45: { label: 'Fog', isSevere: false, advisory: 'Reduced road visibility reported; travel cautiously.' },
  48: { label: 'Depositing rime fog', isSevere: false, advisory: 'Low visibility and slippery roads possible.' },
  51: { label: 'Light drizzle', isSevere: false },
  53: { label: 'Moderate drizzle', isSevere: false },
  55: { label: 'Dense drizzle', isSevere: false },
  61: { label: 'Slight rain', isSevere: false },
  63: { label: 'Moderate rain', isSevere: false },
  65: { label: 'Heavy rain', isSevere: true, advisory: 'Heavy rainfall observed — avoid waterlogged roads, riverbanks, and landslide-prone slopes.' },
  71: { label: 'Slight snowfall', isSevere: false },
  73: { label: 'Moderate snowfall', isSevere: false },
  75: { label: 'Heavy snowfall', isSevere: true, advisory: 'Heavy snowfall observed — check mountain pass closures before traveling.' },
  80: { label: 'Slight rain showers', isSevere: false },
  81: { label: 'Moderate rain showers', isSevere: false },
  82: { label: 'Violent rain showers', isSevere: true, advisory: 'Violent rain showers observed — seek sturdy shelter and monitor official IMD/NDMA bulletins.' },
  85: { label: 'Slight snow showers', isSevere: false },
  86: { label: 'Heavy snow showers', isSevere: true, advisory: 'Heavy snow showers observed — avoid exposed high-altitude routes.' },
  95: { label: 'Thunderstorm', isSevere: true, advisory: 'Thunderstorm activity observed — stay indoors away from tall trees, metal poles, and open water.' },
  96: { label: 'Thunderstorm with slight hail', isSevere: true, advisory: 'Thunderstorm and hail observed — stay indoors and protect vehicles/exposed areas.' },
  99: { label: 'Thunderstorm with heavy hail', isSevere: true, advisory: 'Severe thunderstorm with heavy hail observed — shelter immediately and check official NDMA/IMD alerts.' },
};

export function describeWmoWeatherCode(code: unknown): {
  label: string;
  isSevere: boolean;
  advisory?: string;
} {
  const num = typeof code === 'number' ? code : Number(code);
  if (!Number.isFinite(num)) {
    return { label: 'Current conditions unavailable', isSevere: false };
  }
  return (
    WMO_WEATHER_LABELS[num] || {
      label: `Weather code ${num}`,
      isSevere: false,
    }
  );
}

const URGENT_SAFETY_RE =
  /\b(emergency|help me|sos|bleeding|unconscious|heart attack|chest pain|breathing|choking|stroke|poison|snake ?bite|drowning|fire|earthquake|flood|landslide|attack|assault|kidnap|robbed|mugged|accident|crash|fracture|severe burn|suicid|immediate danger|trapped|lost in)\b/i;

export function detectUrgentSafetyQuery(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  return URGENT_SAFETY_RE.test(text);
}

export function formatFriendlyTimestamp(isoOrDate: string | undefined): string {
  if (!isoOrDate) return 'Unavailable';
  const dt = new Date(isoOrDate);
  if (Number.isNaN(dt.getTime())) return isoOrDate;
  return dt.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function sanitizeExternalUrl(url: string | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
