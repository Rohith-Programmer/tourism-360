export type ModuleId =
  | 'destinations'
  | 'hidden-india'
  | 'community'
  | 'hotels'
  | 'trip-planner'
  | 'my-trip'
  | 'safety'
  | 'about';

export type RegionType = 'State' | 'Union Territory';

export type DestinationCategory =
  | 'Heritage'
  | 'Fort & Palace'
  | 'Spiritual'
  | 'Beach'
  | 'Hill Station'
  | 'National Park'
  | 'Waterfall'
  | 'Lake & Scenic'
  | 'Museum'
  | 'Adventure'
  | 'City';

export interface Destination {
  id: string;
  name: string;
  state: string;
  city: string;
  regionType: RegionType;
  location: string;
  category: DestinationCategory;
  description: string;
  bestMonths: string;
  recommendedDuration: string;
  touristInfo: string;
  nearbyAttractions: string[];
  googleMapsUrl: string;
  coordinates: { lat: number; lng: number };
  imagePath?: string;
}

export type HiddenIndiaSubcategory =
  | 'Hidden Ancient Temples'
  | 'Hidden Waterfalls'
  | 'Hidden Natural Places'
  | 'Hidden Beaches and Islands'
  | 'Hidden Historical Places'
  | 'Traditional Indian Foods & Cuisine'
  | 'Traditional Handlooms'
  | 'Traditional Handicrafts'
  | 'Indian Culture & Traditions';

export interface HiddenIndiaPlace {
  id: string;
  name: string;
  subcategory: HiddenIndiaSubcategory;
  state: string;
  city: string;
  regionType: RegionType;
  location: string;
  description: string;
  bestSeason: string;
  accessibility: string;
  highlights: string;
  address?: string;
  sweetStallOrVenue?: string;
  ingredients?: string;
  culturalSignificance?: string;
  contactNumber?: string;
  eventLocation?: string;
  googleMapsUrl: string;
  coordinates?: { lat: number; lng: number };
  imagePath?: string;
}

export type CultureCommunitySubcategory =
  | 'Traditional Handlooms'
  | 'Traditional Handicrafts'
  | 'Traditional Indian Foods and Local Cuisine'
  | 'Indian Culture and Traditions'
  | 'Rural Tourism and Village Experiences'
  | 'Community Empowerment';

export interface CultureCommunityItem {
  id: string;
  title: string;
  subcategory: CultureCommunitySubcategory;
  state: string;
  city: string;
  regionType: RegionType;
  location: string;
  description: string;
  highlights: string;
  bestMonths?: string;
  // Culinary fields
  ingredients?: string;
  culturalSignificance?: string;
  whereToExperience?: string;
  // Handloom / Craft / Culture location & contact fields
  address?: string;
  contactNumber?: string;
  eventLocation?: string;
  // Rural / Empowerment fields
  craftOrService?: string;
  howToSupport?: string;
  contactNote?: string;
  officialReferenceUrl?: string;
  googleMapsUrl?: string;
  imagePath?: string;
}

export type HiddenCultureCategory =
  | 'Local Temples'
  | 'Handicrafts'
  | 'Handlooms'
  | 'Famous Streets'
  | 'Hidden Waterfalls'
  | 'Local Food'
  | 'Culture & Traditions';

export interface HiddenCultureItem {
  id: string;
  title: string;
  state: string;
  location: string;
  category: HiddenCultureCategory;
  description: string;
  bestMonths?: string;
  culturalHighlight: string;
  address?: string;
  contactNumber?: string;
  eventLocation?: string;
  imagePath?: string;
}

export type CommunityCategory =
  | 'Local Artisans'
  | 'Local Guides'
  | 'Homestays'
  | 'Local Businesses'
  | 'Rural Tourism';

export interface CommunityInitiative {
  id: string;
  name: string;
  state: string;
  regionType: RegionType;
  location: string;
  category: CommunityCategory;
  craftOrService: string;
  description: string;
  howToSupport: string;
  contactNote: string;
  officialReferenceUrl?: string;
  imagePath?: string;
}

export interface HotelItem {
  id: string;
  name: string;
  starRating: 4 | 4.5 | 5;
  address: string;
  city: string;
  state: string;
  contactInfo: string;
  facilities: string[];
  approxPricePerNightInr: number | null;
  priceNote: string;
  officialWebsite: string;
  imagePath?: string;
}

export type TransportMode =
  | 'Public Bus'
  | 'Government Bus'
  | 'Train'
  | 'Local Transport'
  | 'Bike Rental'
  | 'Car Rental';

export type TravelPreference =
  | 'Historical'
  | 'Nature'
  | 'Temples'
  | 'Adventure'
  | 'Food'
  | 'Culture'
  | 'Beaches'
  | 'Wildlife'
  | 'Handlooms'
  | 'Wellness';

export interface RecommendedHotel {
  name: string;
  area: string;
  approxPricePerNight: string;
  type: string;
  rating?: string;
}

export interface DayItineraryItem {
  day: number;
  date?: string;
  title: string;
  morning?: string;
  afternoon?: string;
  evening?: string;
  foodAndRestaurants?: string;
  openingHoursAndDuration?: string;
  estimatedTravelTime?: string;
  places: string[];
  timings: string;
  distanceKm: number;
  transportSuggestion: string;
  estimatedExpenseInr: number;
  highlights: string;
}

export interface BudgetBreakdown {
  transportation: number;
  food: number;
  accommodation: number;
  localTravel: number;
  other: number;
}

export type TripLanguageCode = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml' | 'bn' | 'mr';

export interface SavedTripExperience {
  id: string;
  name: string;
  location: string;
  state: string;
  city?: string;
  description: string;
  category: string;
  pillar: 'Popular Destinations' | 'Hidden India' | 'Culture & Community Empowerment';
  imagePath?: string;
  estimatedPrice?: string;
  googleMapsUrl?: string;
}

export interface TripPlan {
  id: string;
  userId: string;
  title: string;
  coverImage?: string;
  startingPoint: string;
  endingPoint: string;
  days: number;
  travellers: number;
  startDate: string;
  endDate?: string;
  transportationPreference: TransportMode;
  travelPreferences?: string[];
  selectedLanguage?: TripLanguageCode;
  selectedDestinationIds: string[];
  savedExperiences?: SavedTripExperience[];
  budgetPerPerson: number;
  totalBudget: number;
  realisticMinimumEstimate: number;
  budgetBreakdown: BudgetBreakdown;
  itinerary: DayItineraryItem[];
  aiNotes: string;
  weatherAndSafetyAlerts?: string;
  recommendedHotels?: RecommendedHotel[];
  status: 'planned' | 'active' | 'completed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExploreDetailPayload {
  id: string;
  pillar: 'Popular Destinations' | 'Hidden India' | 'Culture & Community Empowerment';
  title: string;
  categoryLabel: string;
  state: string;
  city: string;
  location: string;
  description: string;
  imagePath?: string;
  bestTime?: string;
  durationOrAccess?: string;
  highlights?: string;
  nearbyAttractions?: string[];
  ingredients?: string;
  culturalSignificance?: string;
  whereToExperience?: string;
  addressOrVenue?: string;
  contactInfo?: string;
  howToSupport?: string;
  googleMapsUrl?: string;
  officialUrl?: string;
}

export interface EmergencyContact {
  id: string;
  userId: string;
  name: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SafetyPreferences {
  userId: string;
  preferredDestination?: string;
  shareMessageTemplate?: string;
  locationConsentAcknowledged: boolean;
  updatedAt?: unknown;
}

export interface LocationShareSession {
  id: string;
  userId: string;
  status: 'active' | 'stopped';
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  manualLocationText?: string;
  mapsUrl?: string;
  sharedWithContactIds: string[];
  note?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  stoppedAt?: unknown;
}

export interface SafetyAlertItem {
  id: string;
  title: string;
  eventType: string;
  severity: 'EXTREME' | 'SEVERE' | 'MODERATE' | 'MINOR' | 'INFO' | 'UNKNOWN';
  urgency?: string;
  areaName?: string;
  description: string;
  instructions: string[];
  startTime?: string;
  expirationTime?: string;
  sourceName: string;
  sourceUrl?: string;
  isLiveOfficial: boolean;
}

export interface CurrentWeatherSummary {
  temperatureC?: number;
  feelsLikeC?: number;
  relativeHumidity?: number;
  precipitationMm?: number;
  windSpeedKmh?: number;
  windGustKmh?: number;
  conditionText: string;
  observedAt: string;
  sourceName: string;
  sourceUrl: string;
}

export type FacilityCategory = 'all' | 'hospital' | 'police' | 'medical_clinic' | 'pharmacy';

export interface NearbyFacilityItem {
  id: string;
  name: string;
  category: string;
  primaryType: string;
  address: string;
  distanceKm: number;
  latitude: number;
  longitude: number;
  phone?: string;
  openNow?: boolean | null;
  googleMapsUrl: string;
  directionsUrl: string;
  source: 'google_places';
}

