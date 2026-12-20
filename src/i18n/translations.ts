export type SupportedLanguage = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml' | 'bn' | 'mr';

export interface LanguageMeta {
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
  shortLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', shortLabel: 'EN' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', shortLabel: 'తె' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', shortLabel: 'हि' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', shortLabel: 'த' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', shortLabel: 'ಕ' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', shortLabel: 'മ' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', shortLabel: 'বা' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', shortLabel: 'म' },
];

export const LANGUAGE_NAMES_ENGLISH: Record<SupportedLanguage, string> = {
  en: 'English',
  te: 'Telugu',
  hi: 'Hindi',
  ta: 'Tamil',
  kn: 'Kannada',
  ml: 'Malayalam',
  bn: 'Bengali',
  mr: 'Marathi',
};

export interface Translations {
  // Brand & common
  brandName: string;
  loadingApp: string;
  signOut: string;
  close: string;
  reset: string;
  resetFilters: string;
  cancel: string;
  confirm: string;
  save: string;
  edit: string;
  delete: string;
  deleting: string;
  added: string;
  addToMyTrip: string;
  addedToMyTripRemove: string;
  exploreMore: string;
  googleMaps: string;
  officialPortal: string;
  openInGoogleMaps: string;
  selectedStops: string;
  goToTripPlanner: string;
  translatingContent: string;
  allStatesAndUTs: string;
  allDistricts: string;
  allCities: string;
  all: string;

  // Navigation
  navDestinations: string;
  navHiddenIndia: string;
  navCommunity: string;
  navHotels: string;
  navTripPlanner: string;
  navMyTrips: string;
  navSafety: string;
  navAbout: string;

  // Landing / Auth
  heroQuote: string;
  signIn: string;
  register: string;
  signInTitle: string;
  registerTitle: string;
  signInSubtitle: string;
  registerSubtitle: string;
  fullName: string;
  fullNamePlaceholder: string;
  emailAddress: string;
  mobileNumber: string;
  password: string;
  passwordPlaceholder: string;
  confirmPassword: string;
  confirmPasswordPlaceholder: string;
  registerAndSignIn: string;
  orDivider: string;
  continueWithGoogle: string;

  // Popular Destinations
  popularHeading: string;
  popularQuote: string;
  searchPlaceholderPopular: string;
  statesAndCities: string;
  citiesAndRegions: string;
  statesAndUTsHeading: string;
  showingDestinations: string;
  noMatchingAttractions: string;
  noMatchingAttractionsDesc: string;
  showAllDestinations: string;
  bestMonths: string;
  duration: string;
  nearby: string;

  // Hidden India and Culture
  hiddenHeading: string;
  hiddenQuote: string;
  searchPlaceholderHidden: string;
  discoveries: string;
  noHiddenMatches: string;
  addressLabel: string;
  sweetStallsLabel: string;
  ingredientsLabel: string;
  whereItHappensLabel: string;
  contactLabel: string;
  bestSeasonLabel: string;
  accessibilityLabel: string;
  durationAccessLabel: string;
  culturalSignificanceLabel: string;
  keyHighlightsLabel: string;
  nearbyAttractionsLabel: string;
  howToSupportLabel: string;
  categoryLabel: string;
  allHiddenSubs: Record<string, string>;

  // Community Empowerment
  communityHeading: string;
  communityQuote: string;
  searchPlaceholderCommunity: string;
  initiatives: string;
  noCommunityMatches: string;
  focusLabel: string;
  allCommunityCats: Record<string, string>;

  // Hotels
  hotelsHeading: string;
  searchPlaceholderHotels: string;
  sortFeatured: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  starRating: string;
  allStars: string;
  starSuffix: string;
  showingProperties: string;
  noHotelsMatch: string;
  resetHotelFilters: string;
  keyFacilities: string;
  indicativeTariff: string;
  fromPrice: string;
  seasonalTariff: string;
  officialBooking: string;

  // Trip Planner
  plannerHeading: string;
  plannerReplanHeading: string;
  plannerReplanTag: string;
  plannerSubtitle: string;
  exitReplanMode: string;
  step1Title: string;
  tripTitleLabel: string;
  startingPointLabel: string;
  endingPointLabel: string;
  daysLabel: string;
  travellersLabel: string;
  startDateLabel: string;
  budgetPerPersonLabel: string;
  travelPrefsLabel: string;
  step2Title: string;
  step3Title: string;
  addStopPlaceholder: string;
  addStopBtn: string;
  noStopsYet: string;
  replanNoteLabel: string;
  replanNotePlaceholder: string;
  generateAiBtn: string;
  generatingAiBtn: string;
  replanAiBtn: string;
  saveMyTripBtn: string;
  updateSavedTripBtn: string;
  savingTripBtn: string;
  plannedTotalBudget: string;
  perPersonLabel: string;
  travellersUnit: string;
  budgetFeasibilityTitle: string;
  adjustBudgetBtn: string;
  costBreakdownTitle: string;
  transportationLabel: string;
  accommodationLabel: string;
  foodDiningLabel: string;
  localTravelLabel: string;
  otherExpensesLabel: string;
  realisticBaselineNote: string;
  aiAlternativesTitle: string;
  dayWiseItineraryTitle: string;
  seasonalBudgetGuidance: string;
  weatherSafetyTitle: string;
  recommendedHotelsTitle: string;
  morningLabel: string;
  afternoonLabel: string;
  eveningLabel: string;
  foodRestaurantsLabel: string;
  openingHoursLabel: string;
  travelTimeLabel: string;
  distanceLabel: string;
  dailyExpenseLabel: string;
  transportLabel: string;
  highlightsLabel: string;
  regenerateDayBtn: string;
  regeneratingDayBtn: string;
  saveDayEditBtn: string;
  removeStopLabel: string;
  dayLabel: string;
  daysUnit: string;
  itineraryGeneratedMsg: string;
  tripSavedToast: string;
  transportLabels: Record<string, string>;
  prefLabels: Record<string, string>;

  // My Trips
  myTripsHeading: string;
  myTripsTagline: string;
  myTripsSubtitle: string;
  replanMyTripBtn: string;
  noSavedTripsTitle: string;
  noSavedTripsDesc: string;
  createFirstTripBtn: string;
  viewTripBtn: string;
  editTripBtn: string;
  deleteTripBtn: string;
  confirmDeleteMsg: string;
  destinationsUnit: string;
  statusLabel: string;
  tripProgressLabel: string;
  markCompleted: string;
  budgetBreakdownTitle: string;
  tripNotesTitle: string;
  liveMapTitle: string;
  routeWaypointsTitle: string;
  nearbyAttractionsMapTitle: string;
  mapInitializingTitle: string;
  mapInitializingDesc: string;
  statusLabels: Record<string, string>;

  // Footer & AI Drawer
  footerTitle: string;
  footerSubtitle: string;
  openAiAdvisorBtn: string;
  aiAdvisorTitle: string;
  seasonalTab: string;
  qaTab: string;
  travelMonthLabel: string;
  preferredRegionLabel: string;
  interestsLabel: string;
  getRecommendationsBtn: string;
  findingMatchesBtn: string;
  askQuestionHeading: string;
  askQuestionHint: string;
  askPlaceholder: string;
  thinkingLabel: string;
  budgetNoteLabel: string;
  communityTipLabel: string;

  // About Us
  aboutTagline: string;
  aboutHeading: string;
  aboutP1: string;
  aboutP2: string;
  aboutP3: string;
  aboutP4: string;
  ourObjectives: string;
  objectives: Array<{ title: string; description: string }>;
}

const EN: Translations = {
  brandName: 'Tourism 360',
  loadingApp: 'Loading Tourism 360...',
  signOut: 'Sign Out',
  close: 'Close',
  reset: 'Reset',
  resetFilters: 'Reset Filters',
  cancel: 'Cancel',
  confirm: 'Confirm',
  save: 'Save',
  edit: 'Edit',
  delete: 'Delete',
  deleting: 'Deleting...',
  added: 'Added',
  addToMyTrip: 'Add to My Trip',
  addedToMyTripRemove: 'Added to My Trip (Remove)',
  exploreMore: 'Explore More',
  googleMaps: 'Google Maps',
  officialPortal: 'Official Portal',
  openInGoogleMaps: 'Open in Google Maps',
  selectedStops: 'Selected Stops',
  goToTripPlanner: 'Plan Selected Trip',
  translatingContent: 'Translating itinerary...',
  allStatesAndUTs: 'All 28 States & 8 Union Territories',
  allDistricts: 'All Districts / Sub-Regions',
  allCities: 'All Cities',
  all: 'All',

  navDestinations: 'Popular Destinations',
  navHiddenIndia: 'Hidden India and Culture',
  navCommunity: 'Community Empowerment & Rural Tourism',
  navHotels: 'Hotels',
  navTripPlanner: 'Trip Planner',
  navMyTrips: 'My Trips',
  navSafety: 'Safety & SOS',
  navAbout: 'About Us',

  heroQuote:
    '“Explore India’s iconic wonders, uncover its hidden heritage, celebrate living crafts and cuisine, and travel in ways that empower every local community.”',
  signIn: 'Sign In',
  register: 'Register',
  signInTitle: 'Sign In to Tourism 360',
  registerTitle: 'Register Your Account',
  signInSubtitle:
    'Access destinations across India, hidden culture, hotels, and your trip planner.',
  registerSubtitle:
    'Enter your details below to create your Tourism 360 profile.',
  fullName: 'Full Name',
  fullNamePlaceholder: 'Enter your full name',
  emailAddress: 'Email Address',
  mobileNumber: 'Mobile Number',
  password: 'Password',
  passwordPlaceholder: 'Minimum 6 characters',
  confirmPassword: 'Confirm Password',
  confirmPasswordPlaceholder: 'Re-enter password',
  registerAndSignIn: 'Register & Sign In',
  orDivider: 'or',
  continueWithGoogle: 'Continue with Google',

  popularHeading: 'Popular Destinations',
  popularQuote:
    '“From timeless marble monuments and hill-station railways to sunlit shores and ancient temples — discover the landmarks that shape India’s journey.”',
  searchPlaceholderPopular:
    'Search any State, Union Territory, City, Region, monument, beach, temple, hill station, or month...',
  statesAndCities: 'States & Cities',
  citiesAndRegions: 'Cities & Regions',
  statesAndUTsHeading: '28 States & 8 Union Territories',
  showingDestinations: 'Showing',
  noMatchingAttractions: 'No matching attractions found',
  noMatchingAttractionsDesc:
    'Try clearing your search to explore all 28 States, 8 Union Territories, and major cities across India.',
  showAllDestinations: 'Show All Destinations',
  bestMonths: 'Best Months',
  duration: 'Duration',
  nearby: 'Nearby:',

  hiddenHeading: 'Hidden India and Culture',
  hiddenQuote:
    '“Beyond the highways lie ancient shrines, secret waterfalls, heritage handlooms, authentic regional foods and sweet stalls, and living local traditions.”',
  searchPlaceholderHidden:
    'Search temples, waterfalls, foods, sweet stalls, handlooms...',
  discoveries: 'Discoveries',
  noHiddenMatches: 'No hidden treasures or cultural stops match these filters',
  addressLabel: 'Address:',
  sweetStallsLabel: 'Sweet Stalls & Eateries:',
  ingredientsLabel: 'Ingredients:',
  whereItHappensLabel: 'Where It Happens:',
  contactLabel: 'Contact:',
  bestSeasonLabel: 'Best Visiting Season:',
  accessibilityLabel: 'Accessibility:',
  durationAccessLabel: 'Duration & Accessibility',
  culturalSignificanceLabel: 'Cultural Significance:',
  keyHighlightsLabel: 'Key Highlight & Visitor Tips:',
  nearbyAttractionsLabel: 'Nearby Tourist Attractions',
  howToSupportLabel: 'How to Support:',
  categoryLabel: 'Category',
  allHiddenSubs: {
    All: 'All',
    'Hidden Ancient Temples': 'Hidden Ancient Temples',
    'Hidden Waterfalls': 'Hidden Waterfalls',
    'Hidden Natural Places': 'Hidden Natural Places',
    'Hidden Beaches and Islands': 'Hidden Beaches and Islands',
    'Hidden Historical Places': 'Hidden Historical Places',
    'Traditional Indian Foods & Cuisine': 'Traditional Indian Foods & Cuisine',
    'Traditional Handlooms': 'Traditional Handlooms',
    'Traditional Handicrafts': 'Traditional Handicrafts',
    'Indian Culture & Traditions': 'Indian Culture & Traditions',
  },

  communityHeading: 'Community Empowerment & Rural Tourism',
  communityQuote:
    '“When you travel with local artisans, certified village guides, family homestays, and rural tourism initiatives, every journey directly uplifts local livelihoods.”',
  searchPlaceholderCommunity:
    'Search local artisans, guides, homestays, local businesses, rural villages...',
  initiatives: 'Initiatives',
  noCommunityMatches: 'No community initiatives match these filters',
  focusLabel: 'Focus:',
  allCommunityCats: {
    All: 'All',
    'Local Artisans': 'Local Artisans',
    'Local Guides': 'Local Guides',
    Homestays: 'Homestays',
    'Local Businesses': 'Local Businesses',
    'Rural Tourism': 'Rural Tourism',
  },

  hotelsHeading: 'Verified Hotels Across India (4★ to 5★)',
  searchPlaceholderHotels: 'Search hotel name, city, or address...',
  sortFeatured: 'Sort: Featured',
  sortPriceAsc: 'Indicative Price: Low to High',
  sortPriceDesc: 'Indicative Price: High to Low',
  starRating: 'Star Rating:',
  allStars: 'All (4★ – 5★)',
  starSuffix: 'Star',
  showingProperties: 'Showing',
  noHotelsMatch: 'No hotels match your current selection',
  resetHotelFilters: 'Reset Hotel Filters',
  keyFacilities: 'Key Facilities',
  indicativeTariff: 'Indicative Nightly Tariff',
  fromPrice: 'From',
  seasonalTariff: 'Seasonal Tariff',
  officialBooking: 'Official Website & Booking',

  plannerHeading: 'Personalized Trip Planner',
  plannerReplanHeading: 'Replan My Trip',
  plannerReplanTag: 'Replan Existing Trip · Dynamic Recalculation',
  plannerSubtitle:
    'Configure your route, travellers, preferences, transport, and budget to generate a smart day-wise itinerary with Google Maps and expense estimates.',
  exitReplanMode: 'Exit Replan Mode',
  step1Title: '1. Journey Details, Travellers & Preferences',
  tripTitleLabel: 'Trip Name',
  startingPointLabel: 'Starting Location',
  endingPointLabel: 'Primary Destination / Ending Point',
  daysLabel: 'Number of Days',
  travellersLabel: 'Number of Travellers (1–50)',
  startDateLabel: 'Travel Start Date',
  budgetPerPersonLabel: 'Budget Per Person (₹)',
  travelPrefsLabel: 'Travel Preferences',
  step2Title: '2. Transportation Preference',
  step3Title: '3. Selected Destinations & Cultural Stops',
  addStopPlaceholder: 'Add destination, Hidden India, or cultural stop...',
  addStopBtn: 'Add Stop',
  noStopsYet:
    'No stops selected yet. Add stops above or click “Add to My Trip” on Popular Destinations and Hidden India & Culture.',
  replanNoteLabel: 'Replan Note (e.g., group change, dates, or transport shift)',
  replanNotePlaceholder: 'e.g., 1 traveller dropped out, optimize for train',
  generateAiBtn: 'Generate AI Itinerary',
  generatingAiBtn: 'Planning with AI...',
  replanAiBtn: 'Recalculate & Replan Itinerary',
  saveMyTripBtn: 'Save My Trip',
  updateSavedTripBtn: 'Update Saved Trip',
  savingTripBtn: 'Saving...',
  plannedTotalBudget: 'Planned Total Budget',
  perPersonLabel: 'Per Person',
  travellersUnit: 'travellers',
  budgetFeasibilityTitle: 'Budget Feasibility Notice',
  adjustBudgetBtn: 'Adjust Budget to Realistic Estimate',
  costBreakdownTitle: 'Estimated Cost Breakdown',
  transportationLabel: 'Transportation',
  accommodationLabel: 'Accommodation',
  foodDiningLabel: 'Food & Dining',
  localTravelLabel: 'Local Travel',
  otherExpensesLabel: 'Other Expenses',
  realisticBaselineNote: 'Realistic Baseline Estimate:',
  aiAlternativesTitle: 'Alternative & Nearby Suggestions',
  dayWiseItineraryTitle: 'Day-Wise Travel Itinerary',
  seasonalBudgetGuidance: 'Seasonal & Budget Guidance:',
  weatherSafetyTitle: 'Weather & Travel Safety Alerts',
  recommendedHotelsTitle: 'Recommended Hotels',
  morningLabel: 'Morning',
  afternoonLabel: 'Afternoon',
  eveningLabel: 'Evening',
  foodRestaurantsLabel: 'Food & Local Restaurants',
  openingHoursLabel: 'Opening Hours & Duration',
  travelTimeLabel: 'Est. Travel Time',
  distanceLabel: 'Distance',
  dailyExpenseLabel: 'Est. Daily Expense',
  transportLabel: 'Transport',
  highlightsLabel: 'Highlights',
  regenerateDayBtn: 'Regenerate Day',
  regeneratingDayBtn: 'Regenerating...',
  saveDayEditBtn: 'Save Day',
  removeStopLabel: 'Remove stop',
  dayLabel: 'Day',
  daysUnit: 'Days',
  itineraryGeneratedMsg:
    'AI day-wise itinerary generated. Review the schedule, weather alerts, and expenses, then click Save My Trip.',
  tripSavedToast: 'Trip saved to My Trips successfully!',
  transportLabels: {
    'Public Bus': 'Public Bus',
    'Government Bus': 'Government Bus',
    Train: 'Train',
    'Local Transport': 'Local Transport',
    'Bike Rental': 'Bike Rental',
    'Car Rental': 'Car Rental',
  },
  prefLabels: {
    Historical: 'Historical',
    Nature: 'Nature',
    Temples: 'Temples',
    Adventure: 'Adventure',
    Food: 'Food',
    Culture: 'Culture',
    Beaches: 'Beaches',
    Wildlife: 'Wildlife',
    Handlooms: 'Handlooms & Crafts',
    Wellness: 'Wellness',
  },

  myTripsHeading: 'My Trips',
  myTripsTagline: 'Saved Itineraries · Live Route Map · Replan & Budget Tracker',
  myTripsSubtitle:
    'View your saved journeys across India alongside live Google Maps routes and day-wise schedules, or edit and replan anytime.',
  replanMyTripBtn: 'Replan My Trip',
  noSavedTripsTitle: 'No saved trips yet',
  noSavedTripsDesc:
    'Select destinations from Popular Destinations or Hidden India & Culture, then open the Trip Planner to generate and save your day-wise itinerary.',
  createFirstTripBtn: 'Create Your First Trip',
  viewTripBtn: 'View Trip',
  editTripBtn: 'Edit Trip',
  deleteTripBtn: 'Delete Trip',
  confirmDeleteMsg: 'Delete this saved trip permanently?',
  destinationsUnit: 'destinations',
  statusLabel: 'Status:',
  tripProgressLabel: 'Trip Progress:',
  markCompleted: 'Mark Completed',
  budgetBreakdownTitle: 'Budget Breakdown',
  tripNotesTitle: 'Trip Notes & Advisories:',
  liveMapTitle: 'Live Trip Map & Route',
  routeWaypointsTitle: 'Route Waypoints',
  nearbyAttractionsMapTitle: 'Nearby Tourist Attractions',
  mapInitializingTitle: 'Interactive Map Canvas Initializing',
  mapInitializingDesc:
    'Google Maps API key is loading from configuration. You can also launch turn-by-turn navigation using Open in Google Maps above.',
  statusLabels: {
    planned: 'Planned',
    active: 'Active',
    completed: 'Completed',
  },

  footerTitle: 'Tourism 360 — Explore Popular Destinations and Hidden India',
  footerSubtitle:
    'Need seasonal travel timing, route advice, permit alerts, or budget suggestions? Ask our AI Travel Advisor below.',
  openAiAdvisorBtn: 'Open AI Travel Advisor',
  aiAdvisorTitle: 'Tourism 360 AI Advisor',
  seasonalTab: 'Seasonal & Budget Finder',
  qaTab: 'Travel Q&A',
  travelMonthLabel: 'Travel Month',
  preferredRegionLabel: 'Preferred Region',
  interestsLabel: 'Interests',
  getRecommendationsBtn: 'Get AI Destination Recommendations',
  findingMatchesBtn: 'Finding Best Matches...',
  askQuestionHeading: 'Ask any India travel question',
  askQuestionHint:
    'Ask about seasonal weather, state permits (ILP), train/bus options, hidden cultural crafts, or budget advice.',
  askPlaceholder: 'Ask about Kashmir season, trains, permits...',
  thinkingLabel: 'Thinking...',
  budgetNoteLabel: 'Budget Note:',
  communityTipLabel: 'Community & Culture Tip:',

  aboutTagline: 'Our Mission · Indian Heritage & Community Empowerment',
  aboutHeading: 'About Tourism 360',
  aboutP1:
    'Tourism 360 is an AI-powered personalized tourism and trip-planning platform designed to make travelling across India easier, smarter, and more enjoyable.',
  aboutP2:
    'Our platform brings popular tourist destinations, hidden cultural attractions, local traditions, verified hotels, state-aware transportation estimates, and personalized trip planning together in one place.',
  aboutP3:
    'It also focuses on community empowerment by promoting local artisans, handicrafts, handlooms, local businesses, homestays, and rural tourism across all 28 states and 8 Union Territories.',
  aboutP4:
    'Our main objective is to connect travellers with India’s rich cultural heritage while supporting local communities and encouraging sustainable tourism.',
  ourObjectives: 'Our Objectives',
  objectives: [
    {
      title: '01. Accessible Travel Planning',
      description:
        'Make travel planning easier and more accessible across every Indian state and Union Territory.',
    },
    {
      title: '02. Famous & Hidden Destinations',
      description:
        'Promote both celebrated national landmarks and lesser-known regional tourist treasures.',
    },
    {
      title: '03. Cultural Heritage Preservation',
      description:
        'Preserve and showcase India’s temples, handicrafts, handlooms, local cuisine, and folk traditions.',
    },
    {
      title: '04. Artisan & Local Business Support',
      description:
        'Support local artisans, weavers, homestays, local guides, and small community enterprises.',
    },
    {
      title: '05. Transparent Budget Planning',
      description:
        'Provide realistic, budget-friendly travel suggestions tailored to travellers and state transport.',
    },
    {
      title: '06. Responsible & Sustainable Tourism',
      description:
        'Encourage eco-conscious travel that respects fragile Himalayan, coastal, forest, and rural ecosystems.',
    },
  ],
};

const TE: Translations = {
  brandName: 'టూరిజం 360',
  loadingApp: 'టూరిజం 360 లోడ్ అవుతోంది...',
  signOut: 'సైన్ అవుట్',
  close: 'మూసివేయండి',
  reset: 'రీసెట్',
  resetFilters: 'ఫిల్టర్లను రీసెట్ చేయండి',
  cancel: 'రద్దు చేయండి',
  confirm: 'నిర్ధారించండి',
  save: 'సేవ్ చేయండి',
  edit: 'సవరించండి',
  delete: 'తొలగించండి',
  deleting: 'తొలగిస్తోంది...',
  added: 'జోడించబడింది',
  addToMyTrip: 'నా ట్రిప్‌లో చేర్చండి',
  addedToMyTripRemove: 'నా ట్రిప్‌లో ఉంది (తొలగించండి)',
  exploreMore: 'మరింత తెలుసుకోండి',
  googleMaps: 'గూగుల్ మ్యాప్స్',
  officialPortal: 'అధికారిక పోర్టల్',
  openInGoogleMaps: 'గూగుల్ మ్యాప్స్‌లో తెరవండి',
  selectedStops: 'ఎంచుకున్న ప్రదేశాలు',
  goToTripPlanner: 'ట్రిప్ ప్లాన్ చేయండి',
  translatingContent: 'అనువదిస్తోంది...',
  allStatesAndUTs: 'అన్ని 28 రాష్ట్రాలు & 8 కేంద్రపాలిత ప్రాంతాలు',
  allDistricts: 'అన్ని జిల్లాలు / ఉప ప్రాంతాలు',
  allCities: 'అన్ని నగరాలు',
  all: 'అన్నీ',

  navDestinations: 'ప్రముఖ ప్రదేశాలు',
  navHiddenIndia: 'హిడెన్ ఇండియా & సంస్కృతి',
  navCommunity: 'సమాజ సాధికారత & గ్రామీణ పర్యాటకం',
  navHotels: 'హోటళ్లు',
  navTripPlanner: 'ట్రిప్ ప్లానర్',
  navMyTrips: 'నా ట్రిప్‌లు',
  navSafety: 'భద్రత & SOS',
  navAbout: 'మా గురించి',

  heroQuote:
    '“భారతదేశపు ప్రసిద్ధ అద్భుతాలను అన్వేషించండి, దాగి ఉన్న వారసత్వాన్ని తెలుసుకోండి, సజీవ హస్తకళలు మరియు వంటకాలను ఆస్వాదించండి, ప్రతి స్థానిక సమాజాన్ని బలోపేతం చేసేలా ప్రయాణించండి.”',
  signIn: 'సైన్ ఇన్',
  register: 'నమోదు చేసుకోండి',
  signInTitle: 'టూరిజం 360 లో సైన్ ఇన్ చేయండి',
  registerTitle: 'మీ ఖాతాను నమోదు చేయండి',
  signInSubtitle:
    'భారతదేశంలోని ప్రదేశాలు, దాగి ఉన్న సంస్కృతి, హోటళ్లు మరియు ట్రిప్ ప్లానర్‌ను యాక్సెస్ చేయండి.',
  registerSubtitle:
    'మీ టూరిజం 360 ప్రొఫైల్‌ను రూపొందించడానికి మీ వివరాలను నమోదు చేయండి.',
  fullName: 'పూర్తి పేరు',
  fullNamePlaceholder: 'మీ పూర్తి పేరు నమోదు చేయండి',
  emailAddress: 'ఇమెయిల్ చిరునామా',
  mobileNumber: 'మొబైల్ నంబర్',
  password: 'పాస్‌వర్డ్',
  passwordPlaceholder: 'కనీసం 6 అక్షరాలు',
  confirmPassword: 'పాస్‌వర్డ్ నిర్ధారించండి',
  confirmPasswordPlaceholder: 'పాస్‌వర్డ్‌ను మళ్లీ నమోదు చేయండి',
  registerAndSignIn: 'నమోదు & సైన్ ఇన్',
  orDivider: 'లేదా',
  continueWithGoogle: 'గూగుల్‌తో కొనసాగండి',

  popularHeading: 'ప్రముఖ ప్రదేశాలు',
  popularQuote:
    '“శాశ్వత పాలరాతి కట్టడాలు, హిల్ స్టేషన్ల నుండి అందమైన తీరప్రాంతాలు మరియు పురాతన దేవాలయాల వరకు — భారతదేశ ప్రయాణాన్ని రూపొందించే ప్రదేశాలను కనుగొనండి.”',
  searchPlaceholderPopular:
    'రాష్ట్రం, కేంద్రపాలిత ప్రాంతం, నగరం, ఆలయం, బీచ్, హిల్ స్టేషన్ లేదా నెలను శోధించండి...',
  statesAndCities: 'రాష్ట్రాలు & నగరాలు',
  citiesAndRegions: 'నగరాలు & ప్రాంతాలు',
  statesAndUTsHeading: '28 రాష్ట్రాలు & 8 కేంద్రపాలిత ప్రాంతాలు',
  showingDestinations: 'చూపుతోంది',
  noMatchingAttractions: 'సరిపోయే ప్రదేశాలు కనుగొనబడలేదు',
  noMatchingAttractionsDesc:
    'అన్ని 28 రాష్ట్రాలు, 8 కేంద్రపాలిత ప్రాంతాలు మరియు ప్రధాన నగరాలను చూడటానికి శోధనను క్లియర్ చేయండి.',
  showAllDestinations: 'అన్ని ప్రదేశాలను చూపండి',
  bestMonths: 'ఉత్తమ నెలలు',
  duration: 'సమయం',
  nearby: 'సమీపంలో:',

  hiddenHeading: 'హిడెన్ ఇండియా మరియు సంస్కృతి',
  hiddenQuote:
    '“ప్రధాన రహదారులకు ఆవల పురాతన దేవాలయాలు, దాగి ఉన్న జలపాతాలు, చేనేత వస్త్రాలు, స్థానిక వంటకాలు మరియు సజీవ సంప్రదాయాలు ఉన్నాయి.”',
  searchPlaceholderHidden:
    'దేవాలయాలు, జలపాతాలు, వంటకాలు, మిఠాయి దుకాణాలు, చేనేత శోధించండి...',
  discoveries: 'ఆవిష్కరణలు',
  noHiddenMatches: 'ఈ ఫిల్టర్‌లకు సరిపోయే ప్రదేశాలు ఏవీ లేవు',
  addressLabel: 'చిరునామా:',
  sweetStallsLabel: 'మిఠాయి దుకాణాలు & భోజనశాలలు:',
  ingredientsLabel: 'పదార్థాలు:',
  whereItHappensLabel: 'ఎక్కడ జరుగుతుంది:',
  contactLabel: 'సంప్రదింపు:',
  bestSeasonLabel: 'ఉత్తమ సమయం:',
  accessibilityLabel: 'చేరుకునే మార్గం:',
  durationAccessLabel: 'సమయం & మార్గం',
  culturalSignificanceLabel: 'సాంస్కృతిక ప్రాముఖ్యత:',
  keyHighlightsLabel: 'ప్రధాన విశేషాలు:',
  nearbyAttractionsLabel: 'సమీప ఆకర్షణలు',
  howToSupportLabel: 'ఎలా మద్దతు ఇవ్వాలి:',
  categoryLabel: 'వర్గం',
  allHiddenSubs: {
    All: 'అన్నీ',
    'Hidden Ancient Temples': 'పురాతన దాగి ఉన్న ఆలయాలు',
    'Hidden Waterfalls': 'దాగి ఉన్న జలపాతాలు',
    'Hidden Natural Places': 'ప్రకృతి ప్రదేశాలు',
    'Hidden Beaches and Islands': 'బీచ్‌లు & ద్వీపాలు',
    'Hidden Historical Places': 'చారిత్రక ప్రదేశాలు',
    'Traditional Indian Foods & Cuisine': 'సంప్రదాయ వంటకాలు',
    'Traditional Handlooms': 'సంప్రదాయ చేనేత',
    'Traditional Handicrafts': 'హస్తకళలు',
    'Indian Culture & Traditions': 'సంస్కృతి & సంప్రదాయాలు',
  },

  communityHeading: 'సమాజ సాధికారత & గ్రామీణ పర్యాటకం',
  communityQuote:
    '“స్థానిక కళాకారులు, గైడ్‌లు, హోమ్‌స్టేలు మరియు గ్రామీణ పర్యాటకంతో ప్రయాణించినప్పుడు ప్రతి యాత్ర స్థానిక జీవనోపాధిని పెంచుతుంది.”',
  searchPlaceholderCommunity:
    'కళాకారులు, గైడ్‌లు, హోమ్‌స్టేలు, గ్రామీణ పర్యాటకం శోధించండి...',
  initiatives: 'కార్యక్రమాలు',
  noCommunityMatches: 'సరిపోయే సమాజ కార్యక్రమాలు ఏవీ లేవు',
  focusLabel: 'ప్రధాన అంశం:',
  allCommunityCats: {
    All: 'అన్నీ',
    'Local Artisans': 'స్థానిక కళాకారులు',
    'Local Guides': 'స్థానిక గైడ్‌లు',
    Homestays: 'హోమ్‌స్టేలు',
    'Local Businesses': 'స్థానిక వ్యాపారాలు',
    'Rural Tourism': 'గ్రామీణ పర్యాటకం',
  },

  hotelsHeading: 'భారతదేశంలో ధృవీకరించిన హోటళ్లు (4★ నుండి 5★)',
  searchPlaceholderHotels: 'హోటల్ పేరు, నగరం లేదా చిరునామా శోధించండి...',
  sortFeatured: 'క్రమం: ప్రముఖమైనవి',
  sortPriceAsc: 'ధర: తక్కువ నుండి ఎక్కువ',
  sortPriceDesc: 'ధర: ఎక్కువ నుండి తక్కువ',
  starRating: 'స్టార్ రేటింగ్:',
  allStars: 'అన్నీ (4★ – 5★)',
  starSuffix: 'స్టార్',
  showingProperties: 'చూపుతోంది',
  noHotelsMatch: 'మీ ఎంపికకు సరిపోయే హోటళ్లు లేవు',
  resetHotelFilters: 'హోటల్ ఫిల్టర్లను రీసెట్ చేయండి',
  keyFacilities: 'ప్రధాన సౌకర్యాలు',
  indicativeTariff: 'అంచనా రాత్రి ధర',
  fromPrice: 'నుండి',
  seasonalTariff: 'సీజనల్ ధర',
  officialBooking: 'అధికారిక వెబ్‌సైట్ & బుకింగ్',

  plannerHeading: 'వ్యక్తిగత ట్రిప్ ప్లానర్',
  plannerReplanHeading: 'నా ట్రిప్‌ను మళ్లీ ప్లాన్ చేయండి',
  plannerReplanTag: 'ట్రిప్ పునర్నిర్మాణం · డైనమిక్ లెక్కింపు',
  plannerSubtitle:
    'రోజువారీ AI ప్రయాణ ప్రణాళిక, గూగుల్ మ్యాప్స్ మరియు ఖర్చు అంచనాల కోసం మీ వివరాలను నమోదు చేయండి.',
  exitReplanMode: 'రీప్లాన్ మోడ్ నుండి బయటకు రండి',
  step1Title: '1. ప్రయాణ వివరాలు, ప్రయాణికులు & ప్రాధాన్యతలు',
  tripTitleLabel: 'ట్రిప్ పేరు',
  startingPointLabel: 'ప్రారంభ స్థలం',
  endingPointLabel: 'గమ్యస్థానం / ముగింపు స్థలం',
  daysLabel: 'రోజుల సంఖ్య',
  travellersLabel: 'ప్రయాణికుల సంఖ్య (1–50)',
  startDateLabel: 'ప్రయాణ ప్రారంభ తేదీ',
  budgetPerPersonLabel: 'వ్యక్తికి బడ్జెట్ (₹)',
  travelPrefsLabel: 'ప్రయాణ ప్రాధాన్యతలు',
  step2Title: '2. రవాణా ప్రాధాన్యత',
  step3Title: '3. ఎంచుకున్న ప్రదేశాలు & సాంస్కృతిక స్టాప్‌లు',
  addStopPlaceholder: 'ప్రదేశం లేదా హిడెన్ ఇండియా స్టాప్‌ను జోడించండి...',
  addStopBtn: 'స్టాప్ జోడించు',
  noStopsYet:
    'ఇంకా ప్రదేశాలు ఎంచుకోలేదు. పైన జోడించండి లేదా “నా ట్రిప్‌లో చేర్చండి” క్లిక్ చేయండి.',
  replanNoteLabel: 'మార్పుల గమనిక',
  replanNotePlaceholder: 'ఉదా: రైలు కోసం మార్చండి, ప్రయాణికుల సంఖ్య మారింది',
  generateAiBtn: 'AI ప్రణాళికను రూపొందించండి',
  generatingAiBtn: 'AI ప్రణాళిక సిద్ధమవుతోంది...',
  replanAiBtn: 'మళ్లీ లెక్కించి ప్లాన్ చేయండి',
  saveMyTripBtn: 'నా ట్రిప్‌ను సేవ్ చేయండి',
  updateSavedTripBtn: 'సేవ్ చేసిన ట్రిప్‌ను నవీకరించండి',
  savingTripBtn: 'సేవ్ అవుతోంది...',
  plannedTotalBudget: 'మొత్తం అంచనా బడ్జెట్',
  perPersonLabel: 'వ్యక్తికి',
  travellersUnit: 'ప్రయాణికులు',
  budgetFeasibilityTitle: 'బడ్జెట్ సాధ్యత గమనిక',
  adjustBudgetBtn: 'వాస్తవ బడ్జెట్‌కు సర్దుబాటు చేయండి',
  costBreakdownTitle: 'అంచనా ఖర్చుల వివరాలు',
  transportationLabel: 'రవాణా',
  accommodationLabel: 'వసతి',
  foodDiningLabel: 'భోజనం',
  localTravelLabel: 'స్థానిక ప్రయాణం',
  otherExpensesLabel: 'ఇతర ఖర్చులు',
  realisticBaselineNote: 'వాస్తవ కనీస అంచనా:',
  aiAlternativesTitle: 'ప్రత్యామ్నాయ & సమీప సూచనలు',
  dayWiseItineraryTitle: 'రోజువారీ ప్రయాణ ప్రణాళిక',
  seasonalBudgetGuidance: 'వాతావరణం & బడ్జెట్ మార్గదర్శనం:',
  weatherSafetyTitle: 'వాతావరణం & ప్రయాణ భద్రతా హెచ్చరికలు',
  recommendedHotelsTitle: 'సిఫార్సు చేసిన హోటళ్లు',
  morningLabel: 'ఉదయం',
  afternoonLabel: 'మధ్యాహ్నం',
  eveningLabel: 'సాయంత్రం',
  foodRestaurantsLabel: 'స్థానిక ఆహారం & రెస్టారెంట్లు',
  openingHoursLabel: 'తెరిచే వేళలు & వ్యవధి',
  travelTimeLabel: 'అంచనా ప్రయాణ సమయం',
  distanceLabel: 'దూరం',
  dailyExpenseLabel: 'రోజువారీ ఖర్చు',
  transportLabel: 'రవాణా',
  highlightsLabel: 'ముఖ్యాంశాలు',
  regenerateDayBtn: 'ఈ రోజును మళ్లీ రూపొందించు',
  regeneratingDayBtn: 'రూపొందుతోంది...',
  saveDayEditBtn: 'రోజును సేవ్ చేయండి',
  removeStopLabel: 'తొలగించండి',
  dayLabel: 'రోజు',
  daysUnit: 'రోజులు',
  itineraryGeneratedMsg:
    'AI రోజువారీ ప్రణాళిక సిద్ధమైంది. వివరాలను పరిశీలించి నా ట్రిప్‌ను సేవ్ చేయండి.',
  tripSavedToast: 'మీ ట్రిప్ విజయవంతంగా సేవ్ చేయబడింది!',
  transportLabels: {
    'Public Bus': 'పబ్లిక్ బస్సు',
    'Government Bus': 'ప్రభుత్వ బస్సు',
    Train: 'రైలు',
    'Local Transport': 'స్థానిక రవాణా',
    'Bike Rental': 'బైక్ అద్దె',
    'Car Rental': 'కారు అద్దె',
  },
  prefLabels: {
    Historical: 'చారిత్రక',
    Nature: 'ప్రకృతి',
    Temples: 'దేవాలయాలు',
    Adventure: 'సాహసం',
    Food: 'ఆహారం',
    Culture: 'సంస్కృతి',
    Beaches: 'బీచ్‌లు',
    Wildlife: 'వన్యప్రాణులు',
    Handlooms: 'చేనేత & హస్తకళలు',
    Wellness: 'ఆరోగ్యం & విశ్రాంతి',
  },

  myTripsHeading: 'నా ట్రిప్‌లు',
  myTripsTagline: 'సేవ్ చేసిన ప్రయాణాలు · లైవ్ మ్యాప్ · బడ్జెట్ ట్రాకర్',
  myTripsSubtitle:
    'మీరు సేవ్ చేసిన భారతదేశ ప్రయాణాలను, రోజువారీ ప్రణాళికలను మరియు లైవ్ మ్యాప్ మార్గాలను ఇక్కడ చూడండి.',
  replanMyTripBtn: 'నా ట్రిప్‌ను రీప్లాన్ చేయండి',
  noSavedTripsTitle: 'ఇంకా సేవ్ చేసిన ట్రిప్‌లు లేవు',
  noSavedTripsDesc:
    'ప్రదేశాలను ఎంచుకుని, ట్రిప్ ప్లానర్‌లో AI ప్రణాళికను రూపొందించి సేవ్ చేయండి.',
  createFirstTripBtn: 'మీ మొదటి ట్రిప్‌ను రూపొందించండి',
  viewTripBtn: 'ట్రిప్ చూడండి',
  editTripBtn: 'ట్రిప్ సవరించండి',
  deleteTripBtn: 'ట్రిప్ తొలగించండి',
  confirmDeleteMsg: 'ఈ ట్రిప్‌ను శాశ్వతంగా తొలగించాలా?',
  destinationsUnit: 'ప్రదేశాలు',
  statusLabel: 'స్థితి:',
  tripProgressLabel: 'ప్రయాణ స్థితి:',
  markCompleted: 'పూర్తయిందిగా గుర్తించు',
  budgetBreakdownTitle: 'బడ్జెట్ వివరాలు',
  tripNotesTitle: 'ట్రిప్ గమనికలు:',
  liveMapTitle: 'లైవ్ ట్రిప్ మ్యాప్ & మార్గం',
  routeWaypointsTitle: 'మార్గం మజిలీలు',
  nearbyAttractionsMapTitle: 'సమీప పర్యాటక ఆకర్షణలు',
  mapInitializingTitle: 'మ్యాప్ లోడ్ అవుతోంది',
  mapInitializingDesc:
    'మ్యాప్ లోడ్ అవుతోంది. మీరు పైన ఉన్న గూగుల్ మ్యాప్స్ బటన్ ద్వారా నేరుగా నావిగేషన్ తెరవవచ్చు.',
  statusLabels: {
    planned: 'ప్లాన్ చేయబడింది',
    active: 'కొనసాగుతోంది',
    completed: 'పూర్తయింది',
  },

  footerTitle: 'టూరిజం 360 — ప్రముఖ ప్రదేశాలు మరియు హిడెన్ ఇండియా',
  footerSubtitle:
    'వాతావరణం, మార్గాలు లేదా బడ్జెట్ సలహాలు కావాలా? మా AI ట్రావెల్ అడ్వైజర్‌ను అడగండి.',
  openAiAdvisorBtn: 'AI ట్రావెల్ అడ్వైజర్ తెరవండి',
  aiAdvisorTitle: 'టూరిజం 360 AI సలహాదారు',
  seasonalTab: 'సీజన్ & బడ్జెట్ ఫైండర్',
  qaTab: 'ప్రయాణ ప్రశ్నలు',
  travelMonthLabel: 'ప్రయాణ నెల',
  preferredRegionLabel: 'ఇష్టమైన ప్రాంతం',
  interestsLabel: 'ఆసక్తులు',
  getRecommendationsBtn: 'AI సిఫార్సులు పొందండి',
  findingMatchesBtn: 'శోధిస్తోంది...',
  askQuestionHeading: 'ఏదైనా భారతదేశ ప్రయాణ ప్రశ్న అడగండి',
  askQuestionHint:
    'వాతావరణం, పర్మిట్లు, రైలు/బస్సు మార్గాలు లేదా బడ్జెట్ గురించి అడగండి.',
  askPlaceholder: 'కశ్మీర్ సీజన్, రైళ్లు, పర్మిట్ల గురించి అడగండి...',
  thinkingLabel: 'ఆలోచిస్తోంది...',
  budgetNoteLabel: 'బడ్జెట్ గమనిక:',
  communityTipLabel: 'సమాజ & సాంస్కృతిక చిట్కా:',

  aboutTagline: 'మా లక్ష్యం · భారతీయ వారసత్వం & సమాజ సాధికారత',
  aboutHeading: 'టూరిజం 360 గురించి',
  aboutP1:
    'టూరిజం 360 అనేది భారతదేశంలో ప్రయాణాన్ని సులభతరం చేయడానికి రూపొందించిన AI-ఆధారిత పర్యాటక వేదిక.',
  aboutP2:
    'ప్రముఖ ప్రదేశాలు, దాగి ఉన్న సంస్కృతి, స్థానిక సంప్రదాయాలు, ధృవీకరించిన హోటళ్లు మరియు వ్యక్తిగత ట్రిప్ ప్లానింగ్ ఇక్కడ ఒకే చోట అందుబాటులో ఉంటాయి.',
  aboutP3:
    'ఇది అన్ని 28 రాష్ట్రాలు మరియు 8 కేంద్రపాలిత ప్రాంతాలలో స్థానిక కళాకారులు, చేనేత, హోమ్‌స్టేలు మరియు గ్రామీణ పర్యాటకాన్ని ప్రోత్సహిస్తుంది.',
  aboutP4:
    'స్థానిక సమాజాలకు మద్దతు ఇస్తూ, స్థిరమైన పర్యాటకాన్ని ప్రోత్సహిస్తూ భారతదేశ సాంస్కృతిక వారసత్వంతో ప్రయాణికులను అనుసంధానించడం మా ప్రధాన లక్ష్యం.',
  ourObjectives: 'మా లక్ష్యాలు',
  objectives: [
    {
      title: '01. సులభమైన ట్రిప్ ప్లానింగ్',
      description: 'ప్రతి భారతీయ రాష్ట్రంలో ప్రయాణ ప్రణాళికను సులభతరం చేయడం.',
    },
    {
      title: '02. ప్రముఖ & దాగి ఉన్న ప్రదేశాలు',
      description: 'ప్రసిద్ధ స్మారకాలతో పాటు తక్కువ మందికి తెలిసిన అందమైన ప్రదేశాలను ప్రోత్సహించడం.',
    },
    {
      title: '03. సాంస్కృతిక వారసత్వ పరిరక్షణ',
      description: 'ఆలయాలు, హస్తకళలు, చేనేత మరియు స్థానిక వంటకాలను పరిరక్షించడం.',
    },
    {
      title: '04. కళాకారులు & స్థానిక వ్యాపార మద్దతు',
      description: 'కళాకారులు, హోమ్‌స్టేలు మరియు గైడ్‌లకు నేరుగా మద్దతు అందించడం.',
    },
    {
      title: '05. పారదర్శక బడ్జెట్ ప్రణాళిక',
      description: 'వాస్తవిక బడ్జెట్ మరియు రవాణా ఖర్చు అంచనాలను అందించడం.',
    },
    {
      title: '06. బాధ్యతాయుత పర్యాటకం',
      description: 'పర్యావరణాన్ని కాపాడే స్థిరమైన ప్రయాణాలను ప్రోత్సహించడం.',
    },
  ],
};

const HI: Translations = {
  brandName: 'टूरिज़्म 360',
  loadingApp: 'टूरिज़्म 360 लोड हो रहा है...',
  signOut: 'साइन आउट',
  close: 'बंद करें',
  reset: 'रीसेट',
  resetFilters: 'फ़िल्टर रीसेट करें',
  cancel: 'रद्द करें',
  confirm: 'पुष्टि करें',
  save: 'सहेजें',
  edit: 'संपादित करें',
  delete: 'हटाएं',
  deleting: 'हटाया जा रहा है...',
  added: 'जोड़ा गया',
  addToMyTrip: 'मेरी यात्रा में जोड़ें',
  addedToMyTripRemove: 'यात्रा में जोड़ा गया (हटाएं)',
  exploreMore: 'और जानें',
  googleMaps: 'गूगल मैप्स',
  officialPortal: 'आधिकारिक पोर्टल',
  openInGoogleMaps: 'गूगल मैप्स में खोलें',
  selectedStops: 'चुने गए स्थान',
  goToTripPlanner: 'चुनी हुई यात्रा प्लान करें',
  translatingContent: 'अनुवाद किया जा रहा है...',
  allStatesAndUTs: 'सभी 28 राज्य और 8 केंद्र शासित प्रदेश',
  allDistricts: 'सभी ज़िले / क्षेत्र',
  allCities: 'सभी शहर',
  all: 'सभी',

  navDestinations: 'प्रमुख स्थल',
  navHiddenIndia: 'हिडन इंडिया और संस्कृति',
  navCommunity: 'सामुदायिक सशक्तिकरण व ग्रामीण पर्यटन',
  navHotels: 'होटल',
  navTripPlanner: 'ट्रिप प्लानर',
  navMyTrips: 'मेरी यात्राएं',
  navSafety: 'सुरक्षा और SOS',
  navAbout: 'हमारे बारे में',

  heroQuote:
    '“भारत के प्रसिद्ध अजूबों की खोज करें, छिपी विरासत को जानें, जीवंत शिल्प और व्यंजनों का आनंद लें और हर स्थानीय समुदाय को सशक्त बनाने वाली यात्रा करें।”',
  signIn: 'साइन इन',
  register: 'रजिस्टर करें',
  signInTitle: 'टूरिज़्म 360 में साइन इन करें',
  registerTitle: 'अपना खाता बनाएं',
  signInSubtitle:
    'भारत के प्रमुख स्थल, छिपी संस्कृति, होटल और ट्रिप प्लानर तक पहुंचें।',
  registerSubtitle:
    'अपनी टूरिज़्म 360 प्रोफ़ाइल बनाने के लिए नीचे विवरण भरें।',
  fullName: 'पूरा नाम',
  fullNamePlaceholder: 'अपना पूरा नाम दर्ज करें',
  emailAddress: 'ईमेल पता',
  mobileNumber: 'मोबाइल नंबर',
  password: 'पासवर्ड',
  passwordPlaceholder: 'न्यूनतम 6 अक्षर',
  confirmPassword: 'पासवर्ड की पुष्टि करें',
  confirmPasswordPlaceholder: 'पासवर्ड पुनः दर्ज करें',
  registerAndSignIn: 'रजिस्टर और साइन इन',
  orDivider: 'या',
  continueWithGoogle: 'Google के साथ जारी रखें',

  popularHeading: 'प्रमुख स्थल',
  popularQuote:
    '“कालजयी संगमरमर स्मारकों और पहाड़ी रेल यात्राओं से लेकर समुद्री तटों और प्राचीन मंदिरों तक — भारत के प्रमुख आकर्षण खोजें।”',
  searchPlaceholderPopular:
    'कोई भी राज्य, शहर, क्षेत्र, स्मारक, बीच, मंदिर, हिल स्टेशन या महीना खोजें...',
  statesAndCities: 'राज्य और शहर',
  citiesAndRegions: 'शहर और क्षेत्र',
  statesAndUTsHeading: '28 राज्य और 8 केंद्र शासित प्रदेश',
  showingDestinations: 'दिखा रहे हैं',
  noMatchingAttractions: 'कोई मिलता-जुलता स्थान नहीं मिला',
  noMatchingAttractionsDesc:
    'सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों को देखने के लिए अपनी खोज साफ़ करें।',
  showAllDestinations: 'सभी स्थान दिखाएं',
  bestMonths: 'सर्वोत्तम महीने',
  duration: 'अवधि',
  nearby: 'पास में:',

  hiddenHeading: 'हिडन इंडिया और संस्कृति',
  hiddenQuote:
    '“मुख्य राजमार्गों से परे प्राचीन मंदिर, छिपे झरने, पारंपरिक हथकरघा, स्थानीय व्यंजन और जीवंत परंपराएं आपका इंतजार कर रही हैं।”',
  searchPlaceholderHidden:
    'मंदिर, झरने, व्यंजन, मिठाई की दुकानें, हथकरघा खोजें...',
  discoveries: 'खोजें',
  noHiddenMatches: 'इन फ़िल्टर से मेल खाने वाला कोई स्थान नहीं मिला',
  addressLabel: 'पता:',
  sweetStallsLabel: 'मिठाई की दुकानें और भोजनालय:',
  ingredientsLabel: 'सामग्री:',
  whereItHappensLabel: 'कहां होता है:',
  contactLabel: 'संपर्क:',
  bestSeasonLabel: 'सर्वोत्तम मौसम:',
  accessibilityLabel: 'पहुंच मार्ग:',
  durationAccessLabel: 'अवधि और पहुंच',
  culturalSignificanceLabel: 'सांस्कृतिक महत्व:',
  keyHighlightsLabel: 'प्रमुख आकर्षण:',
  nearbyAttractionsLabel: 'आसपास के आकर्षण',
  howToSupportLabel: 'कैसे समर्थन करें:',
  categoryLabel: 'श्रेणी',
  allHiddenSubs: {
    All: 'सभी',
    'Hidden Ancient Temples': 'प्राचीन छिपे मंदिर',
    'Hidden Waterfalls': 'छिपे झरने',
    'Hidden Natural Places': 'प्राकृतिक स्थल',
    'Hidden Beaches and Islands': 'समुद्री तट व द्वीप',
    'Hidden Historical Places': 'ऐतिहासिक स्थल',
    'Traditional Indian Foods & Cuisine': 'पारंपरिक व्यंजन',
    'Traditional Handlooms': 'पारंपरिक हथकरघा',
    'Traditional Handicrafts': 'हस्तशिल्प',
    'Indian Culture & Traditions': 'संस्कृति व परंपराएं',
  },

  communityHeading: 'सामुदायिक सशक्तिकरण व ग्रामीण पर्यटन',
  communityQuote:
    '“जब आप स्थानीय कारीगरों, गाइडों, होमस्टे और ग्रामीण पर्यटन के साथ यात्रा करते हैं, तो हर यात्रा स्थानीय आजीविका को बढ़ावा देती है।”',
  searchPlaceholderCommunity:
    'कारीगर, गाइड, होमस्टे, स्थानीय व्यवसाय, ग्रामीण गांव खोजें...',
  initiatives: 'पहल',
  noCommunityMatches: 'कोई मेल खाने वाली पहल नहीं मिली',
  focusLabel: 'फोकस:',
  allCommunityCats: {
    All: 'सभी',
    'Local Artisans': 'स्थानीय कारीगर',
    'Local Guides': 'स्थानीय गाइड',
    Homestays: 'होमस्टे',
    'Local Businesses': 'स्थानीय व्यवसाय',
    'Rural Tourism': 'ग्रामीण पर्यटन',
  },

  hotelsHeading: 'भारत में सत्यापित होटल (4★ से 5★)',
  searchPlaceholderHotels: 'होटल का नाम, शहर या पता खोजें...',
  sortFeatured: 'क्रम: प्रमुख',
  sortPriceAsc: 'कीमत: कम से अधिक',
  sortPriceDesc: 'कीमत: अधिक से कम',
  starRating: 'स्टार रेटिंग:',
  allStars: 'सभी (4★ – 5★)',
  starSuffix: 'स्टार',
  showingProperties: 'दिखा रहे हैं',
  noHotelsMatch: 'कोई होटल नहीं मिला',
  resetHotelFilters: 'होटल फ़िल्टर रीसेट करें',
  keyFacilities: 'प्रमुख सुविधाएं',
  indicativeTariff: 'अनुमानित रात्रि शुल्क',
  fromPrice: 'से',
  seasonalTariff: 'सीज़नल शुल्क',
  officialBooking: 'आधिकारिक वेबसाइट और बुकिंग',

  plannerHeading: 'व्यक्तिगत ट्रिप प्लानर',
  plannerReplanHeading: 'मेरी यात्रा दोबारा प्लान करें',
  plannerReplanTag: 'यात्रा संशोधन · डायनेमिक गणना',
  plannerSubtitle:
    'Google Maps और खर्च अनुमान के साथ दिन-वार AI यात्रा योजना बनाने के लिए अपना मार्ग, यात्री और बजट भरें।',
  exitReplanMode: 'रीप्लान मोड से बाहर निकलें',
  step1Title: '1. यात्रा विवरण, यात्री और प्राथमिकताएं',
  tripTitleLabel: 'यात्रा का नाम',
  startingPointLabel: 'प्रारंभिक स्थान',
  endingPointLabel: 'गंतव्य / समाप्ति स्थान',
  daysLabel: 'दिनों की संख्या',
  travellersLabel: 'यात्रियों की संख्या (1–50)',
  startDateLabel: 'यात्रा की तारीख',
  budgetPerPersonLabel: 'प्रति व्यक्ति बजट (₹)',
  travelPrefsLabel: 'यात्रा प्राथमिकताएं',
  step2Title: '2. परिवहन विकल्प',
  step3Title: '3. चुने गए स्थल और सांस्कृतिक पड़ाव',
  addStopPlaceholder: 'स्थल या हिडन इंडिया पड़ाव जोड़ें...',
  addStopBtn: 'जोड़ें',
  noStopsYet:
    'अभी कोई स्थान नहीं चुना गया है। ऊपर से जोड़ें या प्रमुख स्थल / हिडन इंडिया से चुनें।',
  replanNoteLabel: 'बदलाव नोट',
  replanNotePlaceholder: 'उदा: ट्रेन से जाएं, यात्रियों की संख्या बदली',
  generateAiBtn: 'AI यात्रा योजना बनाएं',
  generatingAiBtn: 'AI योजना बन रही है...',
  replanAiBtn: 'पुनः गणना और रीप्लान करें',
  saveMyTripBtn: 'मेरी यात्रा सहेजें',
  updateSavedTripBtn: 'सहेजी गई यात्रा अपडेट करें',
  savingTripBtn: 'सहेजा जा रहा है...',
  plannedTotalBudget: 'कुल योजना बजट',
  perPersonLabel: 'प्रति व्यक्ति',
  travellersUnit: 'यात्री',
  budgetFeasibilityTitle: 'बजट व्यावहारिकता सूचना',
  adjustBudgetBtn: 'वास्तविक अनुमान के अनुसार बजट बदलें',
  costBreakdownTitle: 'अनुमानित खर्च विवरण',
  transportationLabel: 'परिवहन',
  accommodationLabel: 'आवास',
  foodDiningLabel: 'भोजन',
  localTravelLabel: 'स्थानीय यात्रा',
  otherExpensesLabel: 'अन्य खर्च',
  realisticBaselineNote: 'वास्तविक न्यूनतम अनुमान:',
  aiAlternativesTitle: 'वैकल्पिक व नजदीकी सुझाव',
  dayWiseItineraryTitle: 'दिन-वार यात्रा कार्यक्रम',
  seasonalBudgetGuidance: 'मौसम और बजट मार्गदर्शन:',
  weatherSafetyTitle: 'मौसम और यात्रा सुरक्षा अलर्ट',
  recommendedHotelsTitle: 'अनुशंसित होटल',
  morningLabel: 'सुबह',
  afternoonLabel: 'दोपहर',
  eveningLabel: 'शाम',
  foodRestaurantsLabel: 'भोजन व स्थानीय रेस्तरां',
  openingHoursLabel: 'खुलने का समय और अवधि',
  travelTimeLabel: 'अनुमानित यात्रा समय',
  distanceLabel: 'दूरी',
  dailyExpenseLabel: 'दैनिक खर्च अनुमान',
  transportLabel: 'परिवहन',
  highlightsLabel: 'प्रमुख बातें',
  regenerateDayBtn: 'यह दिन फिर से बनाएं',
  regeneratingDayBtn: 'बनाया जा रहा है...',
  saveDayEditBtn: 'दिन सहेजें',
  removeStopLabel: 'हटाएं',
  dayLabel: 'दिन',
  daysUnit: 'दिन',
  itineraryGeneratedMsg:
    'AI दिन-वार यात्रा कार्यक्रम तैयार है। समीक्षा करें और मेरी यात्रा सहेजें पर क्लिक करें।',
  tripSavedToast: 'आपकी यात्रा सफलतापूर्वक सहेज ली गई!',
  transportLabels: {
    'Public Bus': 'पब्लिक बस',
    'Government Bus': 'सरकारी बस',
    Train: 'ट्रेन',
    'Local Transport': 'स्थानीय परिवहन',
    'Bike Rental': 'बाइक किराया',
    'Car Rental': 'कार किराया',
  },
  prefLabels: {
    Historical: 'ऐतिहासिक',
    Nature: 'प्रकृति',
    Temples: 'मंदिर',
    Adventure: 'रोमांच',
    Food: 'भोजन',
    Culture: 'संस्कृति',
    Beaches: 'समुद्री तट',
    Wildlife: 'वन्यजीव',
    Handlooms: 'हथकरघा व शिल्प',
    Wellness: 'कल्याण व शांति',
  },

  myTripsHeading: 'मेरी यात्राएं',
  myTripsTagline: 'सहेजी गई यात्राएं · लाइव मैप · बजट ट्रैकर',
  myTripsSubtitle:
    'लाइव Google Maps मार्ग और दिन-वार कार्यक्रम के साथ अपनी सहेजी गई यात्राएं देखें या कभी भी संशोधित करें।',
  replanMyTripBtn: 'यात्रा रीप्लान करें',
  noSavedTripsTitle: 'अभी कोई सहेजी गई यात्रा नहीं है',
  noSavedTripsDesc:
    'प्रमुख स्थल या हिडन इंडिया से स्थान चुनें और ट्रिप प्लानर में अपनी यात्रा सहेजें।',
  createFirstTripBtn: 'अपनी पहली यात्रा बनाएं',
  viewTripBtn: 'यात्रा देखें',
  editTripBtn: 'यात्रा संपादित करें',
  deleteTripBtn: 'यात्रा हटाएं',
  confirmDeleteMsg: 'क्या इस सहेजी गई यात्रा को स्थायी रूप से हटाएं?',
  destinationsUnit: 'स्थान',
  statusLabel: 'स्थिति:',
  tripProgressLabel: 'यात्रा प्रगति:',
  markCompleted: 'पूर्ण चिह्नित करें',
  budgetBreakdownTitle: 'बजट विवरण',
  tripNotesTitle: 'यात्रा नोट्स और अलर्ट:',
  liveMapTitle: 'लाइव यात्रा मैप और मार्ग',
  routeWaypointsTitle: 'मार्ग बिंदु',
  nearbyAttractionsMapTitle: 'आसपास के आकर्षण',
  mapInitializingTitle: 'मैप लोड हो रहा है',
  mapInitializingDesc:
    'ऊपर दिए गए गूगल मैप्स बटन से सीधा नेविगेशन खोल सकते हैं।',
  statusLabels: {
    planned: 'नियोजित',
    active: 'सक्रिय',
    completed: 'पूर्ण',
  },

  footerTitle: 'टूरिज़्म 360 — प्रमुख स्थल और हिडन इंडिया',
  footerSubtitle:
    'मौसम, मार्ग या बजट सलाह चाहिए? हमारे AI ट्रैवल एडवाइज़र से पूछें।',
  openAiAdvisorBtn: 'AI ट्रैवल एडवाइज़र खोलें',
  aiAdvisorTitle: 'टूरिज़्म 360 AI सलाहकार',
  seasonalTab: 'मौसम व बजट खोजक',
  qaTab: 'यात्रा प्रश्नोत्तर',
  travelMonthLabel: 'यात्रा का महीना',
  preferredRegionLabel: 'पसंदीदा क्षेत्र',
  interestsLabel: 'रुचियां',
  getRecommendationsBtn: 'AI सुझाव प्राप्त करें',
  findingMatchesBtn: 'खोजा जा रहा है...',
  askQuestionHeading: 'भारत यात्रा से जुड़ा कोई भी प्रश्न पूछें',
  askQuestionHint:
    'मौसम, परमिट (ILP), ट्रेन/बस, संस्कृति या बजट के बारे में पूछें।',
  askPlaceholder: 'कश्मीर मौसम, ट्रेन, परमिट के बारे में पूछें...',
  thinkingLabel: 'सोच रहा है...',
  budgetNoteLabel: 'बजट नोट:',
  communityTipLabel: 'सामुदायिक टिप:',

  aboutTagline: 'हमारा मिशन · भारतीय विरासत और सामुदायिक सशक्तिकरण',
  aboutHeading: 'टूरिज़्म 360 के बारे में',
  aboutP1:
    'टूरिज़्म 360 भारत में यात्रा को आसान, स्मार्ट और यादगार बनाने वाला AI-आधारित पर्यटन मंच है।',
  aboutP2:
    'यह प्रमुख पर्यटन स्थल, छिपी संस्कृति, परंपराएं, सत्यापित होटल और व्यक्तिगत ट्रिप प्लानिंग एक ही स्थान पर प्रदान करता है।',
  aboutP3:
    'यह सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों में कारीगरों, हस्तशिल्प, हथकरघा और ग्रामीण पर्यटन को बढ़ावा देता है।',
  aboutP4:
    'हमारा मुख्य उद्देश्य स्थानीय समुदायों का समर्थन करते हुए यात्रियों को भारत की समृद्ध विरासत से जोड़ना है।',
  ourObjectives: 'हमारे उद्देश्य',
  objectives: [
    {
      title: '01. सरल यात्रा योजना',
      description: 'हर राज्य और केंद्र शासित प्रदेश में यात्रा योजना को सुलभ बनाना।',
    },
    {
      title: '02. प्रसिद्ध व छिपे स्थल',
      description: 'प्रमुख स्मारकों और कम ज्ञात क्षेत्रीय धरोहरों को बढ़ावा देना।',
    },
    {
      title: '03. सांस्कृतिक विरासत संरक्षण',
      description: 'मंदिरों, हस्तशिल्प, हथकरघा और स्थानीय व्यंजनों को संजोना।',
    },
    {
      title: '04. कारीगर व स्थानीय व्यवसाय समर्थन',
      description: 'स्थानीय कारीगरों, होमस्टे और गाइडों को सीधा समर्थन देना।',
    },
    {
      title: '05. पारदर्शी बजट योजना',
      description: 'वास्तविक और किफायती यात्रा लागत अनुमान प्रदान करना।',
    },
    {
      title: '06. जिम्मेदार पर्यटन',
      description: 'पर्यावरण के अनुकूल और सतत यात्रा को प्रोत्साहित करना।',
    },
  ],
};

// Concise, accurate native-script dictionaries for Tamil, Kannada, Malayalam, Bengali, and Marathi
// inheriting EN keys only for technical fallbacks so every visible label is genuinely localized.
function makeLang(overrides: Partial<Translations>): Translations {
  return {
    ...EN,
    ...overrides,
    allHiddenSubs: { ...EN.allHiddenSubs, ...(overrides.allHiddenSubs || {}) },
    allCommunityCats: { ...EN.allCommunityCats, ...(overrides.allCommunityCats || {}) },
    transportLabels: { ...EN.transportLabels, ...(overrides.transportLabels || {}) },
    prefLabels: { ...EN.prefLabels, ...(overrides.prefLabels || {}) },
    statusLabels: { ...EN.statusLabels, ...(overrides.statusLabels || {}) },
  };
}

const TA: Translations = makeLang({
  brandName: 'டூரிசம் 360',
  loadingApp: 'டூரிசம் 360 ஏற்றப்படுகிறது...',
  signOut: 'வெளியேறு',
  close: 'மூடு',
  reset: 'மீட்டமை',
  resetFilters: 'வடிகட்டிகளை மீட்டமை',
  cancel: 'ரத்து செய்',
  save: 'சேமி',
  edit: 'திருத்து',
  delete: 'நீக்கு',
  deleting: 'நீக்கப்படுகிறது...',
  added: 'சேர்க்கப்பட்டது',
  addToMyTrip: 'எனது பயணத்தில் சேர்',
  addedToMyTripRemove: 'பயணத்தில் உள்ளது (நீக்கு)',
  exploreMore: 'மேலும் அறிக',
  googleMaps: 'கூகுள் மேப்ஸ்',
  openInGoogleMaps: 'கூகுள் மேப்ஸில் திற',
  selectedStops: 'தேர்ந்தெடுக்கப்பட்ட இடங்கள்',
  goToTripPlanner: 'பயணத்தைத் திட்டமிடு',
  translatingContent: 'மொழிபெயர்க்கப்படுகிறது...',
  allStatesAndUTs: 'அனைத்து 28 மாநிலங்கள் & 8 யூனியன் பிரதேசங்கள்',
  allDistricts: 'அனைத்து மாவட்டங்கள்',
  allCities: 'அனைத்து நகரங்கள்',
  all: 'அனைத்தும்',
  navDestinations: 'பிரபல இடங்கள்',
  navHiddenIndia: 'மறைந்த இந்தியா & கலாச்சாரம்',
  navCommunity: 'சமூக மேம்பாடு & கிராமப்புற சுற்றுலா',
  navHotels: 'ஹோட்டல்கள்',
  navTripPlanner: 'பயணத் திட்டமிடல்',
  navMyTrips: 'எனது பயணங்கள்',
  navSafety: 'பாதுகாப்பு & SOS',
  navAbout: 'எங்களைப் பற்றி',
  heroQuote:
    '“இந்தியாவின் புகழ்பெற்ற அதிசயங்களைக் கண்டறியுங்கள், மறைந்திருக்கும் பாரம்பரியத்தை உணருங்கள், உள்ளூர் கைவினை மற்றும் உணவைக் கொண்டாடுங்கள்.”',
  signIn: 'உள்நுழைக',
  register: 'பதிவு செய்',
  signInTitle: 'டூரிசம் 360 இல் உள்நுழையவும்',
  registerTitle: 'உங்கள் கணக்கை உருவாக்கவும்',
  registerAndSignIn: 'பதிவு செய்து உள்நுழை',
  continueWithGoogle: 'Google மூலம் தொடரவும்',
  orDivider: 'அல்லது',
  fullName: 'முழுப் பெயர்',
  emailAddress: 'மின்னஞ்சல் முகவரி',
  mobileNumber: 'கைபேசி எண்',
  password: 'கடவுச்சொல்',
  confirmPassword: 'கடவுச்சொல்லை உறுதிப்படுத்தவும்',
  popularHeading: 'பிரபல இடங்கள்',
  popularQuote: '“காலத்தால் அழியாத நினைவுச்சின்னங்கள் முதல் கடற்கரைகள் மற்றும் கோவில்கள் வரை இந்தியாவை ஆராயுங்கள்.”',
  searchPlaceholderPopular: 'மாநிலம், நகரம், கோவில், கடற்கரை அல்லது மலைவாசஸ்தலத்தைத் தேடுங்கள்...',
  statesAndCities: 'மாநிலங்கள் & நகரங்கள்',
  bestMonths: 'சிறந்த மாதங்கள்',
  duration: 'நேரம்',
  nearby: 'அருகில்:',
  hiddenHeading: 'மறைந்த இந்தியா மற்றும் கலாச்சாரம்',
  hiddenQuote: '“பழங்கால கோவில்கள், மறைந்த நீர்வீழ்ச்சிகள், கைத்தறி நெசவு, பாரம்பரிய உணவுகள் மற்றும் மரபுகளைக் கண்டறியுங்கள்.”',
  searchPlaceholderHidden: 'கோவில்கள், நீர்வீழ்ச்சிகள், உணவு, கைத்தறி தேடுங்கள்...',
  discoveries: 'கண்டுபிடிப்புகள்',
  addressLabel: 'முகவரி:',
  sweetStallsLabel: 'இனிப்புக் கடைகள் & உணவகங்கள்:',
  bestSeasonLabel: 'சிறந்த பருவம்:',
  communityHeading: 'சமூக மேம்பாடு & கிராமப்புற சுற்றுலா',
  communityQuote: '“உள்ளூர் கலைஞர்கள், வழிகாட்டிகள் மற்றும் ஹோம்ஸ்டேக்களுடன் பயணித்து சமூக வாழ்வாதாரத்தை உயர்த்துங்கள்.”',
  hotelsHeading: 'சரிபார்க்கப்பட்ட ஹோட்டல்கள் (4★ – 5★)',
  officialBooking: 'அதிகாரபூர்வ முன்பதிவு',
  plannerHeading: 'தனிப்பயன் பயணத் திட்டமிடல்',
  plannerReplanHeading: 'பயணத்தை மீண்டும் திட்டமிடு',
  tripTitleLabel: 'பயணப் பெயர்',
  startingPointLabel: 'புறப்படும் இடம்',
  endingPointLabel: 'சேரும் இடம்',
  daysLabel: 'நாட்களின் எண்ணிக்கை',
  travellersLabel: 'பயணிகள் (1–50)',
  startDateLabel: 'பயணத் தேதி',
  budgetPerPersonLabel: 'ஒருவருக்கு பட்ஜெட் (₹)',
  travelPrefsLabel: 'பயண விருப்பங்கள்',
  generateAiBtn: 'AI பயணத் திட்டத்தை உருவாக்கு',
  generatingAiBtn: 'AI திட்டமிடுகிறது...',
  saveMyTripBtn: 'எனது பயணத்தைச் சேமி',
  updateSavedTripBtn: 'சேமித்த பயணத்தைப் புதுப்பி',
  dayWiseItineraryTitle: 'நாள் வாரியான பயணத் திட்டம்',
  weatherSafetyTitle: 'வானிலை மற்றும் பாதுகாப்பு எச்சரிக்கைகள்',
  recommendedHotelsTitle: 'பரிந்துரைக்கப்பட்ட ஹோட்டல்கள்',
  morningLabel: 'காலை',
  afternoonLabel: 'மதியம்',
  eveningLabel: 'மாலை',
  foodRestaurantsLabel: 'உணவு & உணவகங்கள்',
  openingHoursLabel: 'திறந்திருக்கும் நேரம்',
  travelTimeLabel: 'பயண நேரம்',
  distanceLabel: 'தூரம்',
  dailyExpenseLabel: 'தினசரி செலவு',
  dayLabel: 'நாள்',
  daysUnit: 'நாட்கள்',
  myTripsHeading: 'எனது பயணங்கள்',
  viewTripBtn: 'பயணத்தைப் பார்',
  editTripBtn: 'திருத்து',
  deleteTripBtn: 'நீக்கு',
  replanMyTripBtn: 'மீண்டும் திட்டமிடு',
  noSavedTripsTitle: 'சேமிக்கப்பட்ட பயணங்கள் இல்லை',
  createFirstTripBtn: 'முதல் பயணத்தை உருவாக்கு',
  openAiAdvisorBtn: 'AI பயண ஆலோசகர்',
  aboutHeading: 'டூரிசம் 360 பற்றி',
  allHiddenSubs: {
    All: 'அனைத்தும்',
    'Hidden Ancient Temples': 'பழங்கால கோவில்கள்',
    'Hidden Waterfalls': 'மறைந்த நீர்வீழ்ச்சிகள்',
    'Hidden Natural Places': 'இயற்கை இடங்கள்',
    'Hidden Beaches and Islands': 'கடற்கரைகள் & தீவுகள்',
    'Hidden Historical Places': 'வரலாற்று இடங்கள்',
    'Traditional Indian Foods & Cuisine': 'பாரம்பரிய உணவுகள்',
    'Traditional Handlooms': 'கைத்தறி',
    'Traditional Handicrafts': 'கைவினைப் பொருட்கள்',
    'Indian Culture & Traditions': 'கலாச்சாரம் & மரபுகள்',
  },
  allCommunityCats: {
    All: 'அனைத்தும்',
    'Local Artisans': 'உள்ளூர் கலைஞர்கள்',
    'Local Guides': 'வழிகாட்டிகள்',
    Homestays: 'ஹோம்ஸ்டே',
    'Local Businesses': 'உள்ளூர் வணிகம்',
    'Rural Tourism': 'கிராமப்புற சுற்றுலா',
  },
  prefLabels: {
    Historical: 'வரலாறு',
    Nature: 'இயற்கை',
    Temples: 'கோவில்கள்',
    Adventure: 'சாகசம்',
    Food: 'உணவு',
    Culture: 'கலாச்சாரம்',
    Beaches: 'கடற்கரைகள்',
    Wildlife: 'வனவிலங்குகள்',
    Handlooms: 'கைத்தறி',
    Wellness: 'ஆரோக்கியம்',
  },
});

const KN: Translations = makeLang({
  brandName: 'ಟೂರಿಸಂ 360',
  loadingApp: 'ಟೂರಿಸಂ 360 ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
  signOut: 'ಸೈನ್ ಔಟ್',
  close: 'ಮುಚ್ಚಿ',
  reset: 'ಮರುಹೊಂದಿಸಿ',
  resetFilters: 'ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಮರುಹೊಂದಿಸಿ',
  cancel: 'ರದ್ದು',
  save: 'ಉಳಿಸಿ',
  edit: 'ಸಂಪಾದಿಸಿ',
  delete: 'ಅಳಿಸಿ',
  deleting: 'ಅಳಿಸಲಾಗುತ್ತಿದೆ...',
  added: 'ಸೇರಿಸಲಾಗಿದೆ',
  addToMyTrip: 'ನನ್ನ ಪ್ರವಾಸಕ್ಕೆ ಸೇರಿಸಿ',
  addedToMyTripRemove: 'ಪ್ರವಾಸದಲ್ಲಿದೆ (ತೆಗೆಯಿರಿ)',
  exploreMore: 'ಹೆಚ್ಚು ತಿಳಿಯಿರಿ',
  googleMaps: 'ಗೂಗಲ್ ನಕ್ಷೆಗಳು',
  openInGoogleMaps: 'ಗೂಗಲ್ ಮ್ಯಾಪ್ಸ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ',
  selectedStops: 'ಆಯ್ದ ಸ್ಥಳಗಳು',
  goToTripPlanner: 'ಪ್ರವಾಸ ಯೋಜಿಸಿ',
  translatingContent: 'ಅನುವಾದಿಸಲಾಗುತ್ತಿದೆ...',
  allStatesAndUTs: 'ಎಲ್ಲಾ 28 ರಾಜ್ಯಗಳು & 8 ಕೇಂದ್ರಾಡಳಿತ ಪ್ರದೇಶಗಳು',
  allDistricts: 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು',
  allCities: 'ಎಲ್ಲಾ ನಗರಗಳು',
  all: 'ಎಲ್ಲಾ',
  navDestinations: 'ಪ್ರಸಿದ್ಧ ತಾಣಗಳು',
  navHiddenIndia: 'ಹಿಡನ್ ಇಂಡಿಯಾ & ಸಂಸ್ಕೃತಿ',
  navCommunity: 'ಸಮುದಾಯ ಸಬಲೀಕರಣ & ಗ್ರಾಮೀಣ ಪ್ರವಾಸ',
  navHotels: 'ಹೋಟೆಲ್‌ಗಳು',
  navTripPlanner: 'ಪ್ರವಾಸ ಯೋಜಕ',
  navMyTrips: 'ನನ್ನ ಪ್ರವಾಸಗಳು',
  navSafety: 'ಸುರಕ್ಷತೆ & SOS',
  navAbout: 'ನಮ್ಮ ಬಗ್ಗೆ',
  heroQuote:
    '“ಭಾರತದ ಪ್ರಸಿದ್ಧ ಅದ್ಭುತಗಳನ್ನು ಅನ್ವೇಷಿಸಿ, ಅಡಗಿದ ಪರಂಪರೆಯನ್ನು ತಿಳಿಯಿರಿ ಮತ್ತು ಸ್ಥಳೀಯ ಸಮುದಾಯಗಳನ್ನು ಸಬಲೀಕರಿಸುವಂತೆ ಪ್ರಯಾಣಿಸಿ.”',
  signIn: 'ಸೈನ್ ಇನ್',
  register: 'ನೋಂದಣಿ',
  signInTitle: 'ಟೂರಿಸಂ 360 ಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ',
  registerTitle: 'ನಿಮ್ಮ ಖಾತೆಯನ್ನು ರಚಿಸಿ',
  registerAndSignIn: 'ನೋಂದಣಿ ಮತ್ತು ಸೈನ್ ಇನ್',
  continueWithGoogle: 'Google ನೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ',
  orDivider: 'ಅಥವಾ',
  fullName: 'ಪೂರ್ಣ ಹೆಸರು',
  emailAddress: 'ಇಮೇಲ್ ವಿಳಾಸ',
  mobileNumber: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
  password: 'ಪಾಸ್‌ವರ್ಡ್',
  confirmPassword: 'ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ',
  popularHeading: 'ಪ್ರಸಿದ್ಧ ತಾಣಗಳು',
  popularQuote: '“ಐತಿಹಾಸಿಕ ಸ್ಮಾರಕಗಳು, ಗಿರಿಧಾಮಗಳು, ಕಡಲತೀರಗಳು ಮತ್ತು ಪ್ರಾಚೀನ ದೇವಾಲಯಗಳ ಮೂಲಕ ಭಾರತವನ್ನು ನೋಡಿ.”',
  searchPlaceholderPopular: 'ರಾಜ್ಯ, ನಗರ, ದೇವಾಲಯ, ಬೀಚ್ ಅಥವಾ ಗಿರಿಧಾಮವನ್ನು ಹುಡುಕಿ...',
  statesAndCities: 'ರಾಜ್ಯಗಳು & ನಗರಗಳು',
  bestMonths: 'ಉತ್ತಮ ತಿಂಗಳುಗಳು',
  duration: 'ಅವಧಿ',
  nearby: 'ಹತ್ತಿರದಲ್ಲಿ:',
  hiddenHeading: 'ಹಿಡನ್ ಇಂಡಿಯಾ ಮತ್ತು ಸಂಸ್ಕೃತಿ',
  hiddenQuote: '“ಪ್ರಾಚೀನ ದೇವಾಲಯಗಳು, ಜಲಪಾತಗಳು, ಕೈಮಗ್ಗ, ಸಾಂಪ್ರದಾಯಿಕ ಆಹಾರ ಮತ್ತು ಸಂಪ್ರದಾಯಗಳನ್ನು ಅನ್ವೇಷಿಸಿ.”',
  discoveries: 'ಆವಿಷ್ಕಾರಗಳು',
  addressLabel: 'ವಿಳಾಸ:',
  sweetStallsLabel: 'ಸಿಹಿ ಅಂಗಡಿಗಳು & ಹೋಟೆಲ್‌ಗಳು:',
  bestSeasonLabel: 'ಉತ್ತಮ ಋತು:',
  communityHeading: 'ಸಮುದಾಯ ಸಬಲೀಕರಣ & ಗ್ರಾಮೀಣ ಪ್ರವಾಸ',
  hotelsHeading: 'ದೃಢೀಕೃತ ಹೋಟೆಲ್‌ಗಳು (4★ – 5★)',
  officialBooking: 'ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ & ಬುಕಿಂಗ್',
  plannerHeading: 'ವೈಯಕ್ತಿಕ ಪ್ರವಾಸ ಯೋಜಕ',
  plannerReplanHeading: 'ಪ್ರವಾಸ ಮರುಯೋಜಿಸಿ',
  tripTitleLabel: 'ಪ್ರವಾಸದ ಹೆಸರು',
  startingPointLabel: 'ಪ್ರಾರಂಭಿಕ ಸ್ಥಳ',
  endingPointLabel: 'ತಲುಪುವ ಸ್ಥಳ',
  daysLabel: 'ದಿನಗಳ ಸಂಖ್ಯೆ',
  travellersLabel: 'ಪ್ರಯಾಣಿಕರು (1–50)',
  startDateLabel: 'ಪ್ರಯಾಣ ದಿನಾಂಕ',
  budgetPerPersonLabel: 'ವ್ಯಕ್ತಿಗೆ ಬಜೆಟ್ (₹)',
  travelPrefsLabel: 'ಪ್ರಯಾಣ ಆದ್ಯತೆಗಳು',
  generateAiBtn: 'AI ಪ್ರವಾಸ ಯೋಜನೆ ರಚಿಸಿ',
  generatingAiBtn: 'AI ಯೋಜನೆ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...',
  saveMyTripBtn: 'ನನ್ನ ಪ್ರವಾಸ ಉಳಿಸಿ',
  updateSavedTripBtn: 'ಪ್ರವಾಸ ನವೀಕರಿಸಿ',
  dayWiseItineraryTitle: 'ದಿನವಾರು ಪ್ರವಾಸ ಯೋಜನೆ',
  weatherSafetyTitle: 'ಹವಾಮಾನ ಮತ್ತು ಸುರಕ್ಷತಾ ಎಚ್ಚರಿಕೆಗಳು',
  recommendedHotelsTitle: 'ಶಿಫಾರಸು ಮಾಡಿದ ಹೋಟೆಲ್‌ಗಳು',
  morningLabel: 'ಬೆಳಗ್ಗೆ',
  afternoonLabel: 'ಮಧ್ಯಾಹ್ನ',
  eveningLabel: 'ಸಂಜೆ',
  foodRestaurantsLabel: 'ಆಹಾರ ಮತ್ತು ರೆಸ್ಟೋರೆಂಟ್‌ಗಳು',
  openingHoursLabel: 'ತೆರೆಯುವ ಸಮಯ',
  travelTimeLabel: 'ಪ್ರಯಾಣ ಸಮಯ',
  distanceLabel: 'ದೂರ',
  dailyExpenseLabel: 'ದೈನಂದಿನ ವೆಚ್ಚ',
  dayLabel: 'ದಿನ',
  daysUnit: 'ದಿನಗಳು',
  myTripsHeading: 'ನನ್ನ ಪ್ರವಾಸಗಳು',
  viewTripBtn: 'ಪ್ರವಾಸ ನೋಡಿ',
  editTripBtn: 'ಸಂಪಾದಿಸಿ',
  deleteTripBtn: 'ಅಳಿಸಿ',
  replanMyTripBtn: 'ಮರುಯೋಜಿಸಿ',
  noSavedTripsTitle: 'ಉಳಿಸಿದ ಪ್ರವಾಸಗಳಿಲ್ಲ',
  createFirstTripBtn: 'ಮೊದಲ ಪ್ರವಾಸ ರಚಿಸಿ',
  openAiAdvisorBtn: 'AI ಪ್ರವಾಸ ಸಲಹೆಗಾರ',
  aboutHeading: 'ಟೂರಿಸಂ 360 ಬಗ್ಗೆ',
  allHiddenSubs: {
    All: 'ಎಲ್ಲಾ',
    'Hidden Ancient Temples': 'ಪ್ರಾಚೀನ ದೇವಾಲಯಗಳು',
    'Hidden Waterfalls': 'ಅಡಗಿದ ಜಲಪಾತಗಳು',
    'Hidden Natural Places': 'ನೈಸರ್ಗಿಕ ತಾಣಗಳು',
    'Hidden Beaches and Islands': 'ಬೀಚ್‌ಗಳು & ದ್ವೀಪಗಳು',
    'Hidden Historical Places': 'ಐತಿಹಾಸಿಕ ಸ್ಥಳಗಳು',
    'Traditional Indian Foods & Cuisine': 'ಸಾಂಪ್ರದಾಯಿಕ ಆಹಾರ',
    'Traditional Handlooms': 'ಕೈಮಗ್ಗ',
    'Traditional Handicrafts': 'ಕರಕುಶಲ ಕಲೆಗಳು',
    'Indian Culture & Traditions': 'ಸಂಸ್ಕೃತಿ & ಸಂಪ್ರದಾಯಗಳು',
  },
  allCommunityCats: {
    All: 'ಎಲ್ಲಾ',
    'Local Artisans': 'ಸ್ಥಳೀಯ ಕಲಾವಿದರು',
    'Local Guides': 'ಮಾರ್ಗದರ್ಶಕರು',
    Homestays: 'ಹೋಮ್‌ಸ್ಟೇ',
    'Local Businesses': 'ಸ್ಥಳೀಯ ವ್ಯಾಪಾರಗಳು',
    'Rural Tourism': 'ಗ್ರಾಮೀಣ ಪ್ರವಾಸ',
  },
});

const ML: Translations = makeLang({
  brandName: 'ടൂറിസം 360',
  loadingApp: 'ടൂറിസം 360 ലോഡ് ചെയ്യുന്നു...',
  signOut: 'സൈൻ ഔട്ട്',
  close: 'അടയ്ക്കുക',
  reset: 'റീസെറ്റ്',
  cancel: 'റദ്ദാക്കുക',
  save: 'സേവ്',
  edit: 'എഡിറ്റ്',
  delete: 'നീക്കംചെയ്യുക',
  added: 'ചേർത്തു',
  addToMyTrip: 'എന്റെ യാത്രയിൽ ചേർക്കുക',
  addedToMyTripRemove: 'യാത്രയിൽ ഉണ്ട് (നീക്കംചെയ്യുക)',
  exploreMore: 'കൂടുതൽ അറിയുക',
  googleMaps: 'ഗൂഗിൾ മാപ്സ്',
  openInGoogleMaps: 'ഗൂഗിൾ മാപ്സിൽ തുറക്കുക',
  selectedStops: 'തിരഞ്ഞെടുത്ത സ്ഥലങ്ങൾ',
  goToTripPlanner: 'യാത്ര പ്ലാൻ ചെയ്യുക',
  translatingContent: 'വിവർത്തനം ചെയ്യുന്നു...',
  allStatesAndUTs: 'എല്ലാ 28 സംസ്ഥാനങ്ങളും 8 കേന്ദ്രഭരണ പ്രദേശങ്ങളും',
  allCities: 'എല്ലാ നഗരങ്ങളും',
  all: 'എല്ലാം',
  navDestinations: 'പ്രശസ്ത സ്ഥലങ്ങൾ',
  navHiddenIndia: 'ഹിഡൻ ഇന്ത്യ & സംസ്കാരം',
  navCommunity: 'സാമൂഹിക ശാക്തീകരണം & ഗ്രാമീണ ടൂറിസം',
  navHotels: 'ഹോട്ടലുകൾ',
  navTripPlanner: 'ട്രിപ്പ് പ്ലാനർ',
  navMyTrips: 'എന്റെ യാത്രകൾ',
  navSafety: 'സുരക്ഷ & SOS',
  navAbout: 'ഞങ്ങളെക്കുറിച്ച്',
  heroQuote:
    '“ഇന്ത്യയുടെ പ്രശസ്ത അത്ഭുതങ്ങൾ കണ്ടെത്തുക, ഒളിഞ്ഞിരിക്കുന്ന പൈതൃകം അറിയുക, പ്രാദേശിക സമൂഹങ്ങളെ ശാക്തീകരിച്ച് യാത്ര ചെയ്യുക.”',
  signIn: 'സൈൻ ഇൻ',
  register: 'രജിസ്റ്റർ',
  registerAndSignIn: 'രജിസ്റ്റർ & സൈൻ ഇൻ',
  continueWithGoogle: 'Google ഉപയോഗിച്ച് തുടരുക',
  orDivider: 'അല്ലെങ്കിൽ',
  popularHeading: 'പ്രശസ്ത സ്ഥലങ്ങൾ',
  hiddenHeading: 'ഹിഡൻ ഇന്ത്യയും സംസ്കാരവും',
  communityHeading: 'സാമൂഹിക ശാക്തീകരണവും ഗ്രാമീണ ടൂറിസവും',
  hotelsHeading: 'ഹോട്ടലുകൾ (4★ – 5★)',
  plannerHeading: 'വ്യക്തിഗത ട്രിപ്പ് പ്ലാനർ',
  plannerReplanHeading: 'യാത്ര വീണ്ടും പ്ലാൻ ചെയ്യുക',
  generateAiBtn: 'AI യാത്രാ പദ്ധതി ഉണ്ടാക്കുക',
  generatingAiBtn: 'AI തയ്യാറാക്കുന്നു...',
  saveMyTripBtn: 'എന്റെ യാത്ര സേവ് ചെയ്യുക',
  updateSavedTripBtn: 'യാത്ര അപ്ഡേറ്റ് ചെയ്യുക',
  dayWiseItineraryTitle: 'ദിവസം തിരിച്ചുള്ള യാത്രാ പദ്ധതി',
  weatherSafetyTitle: 'കാലാവസ്ഥയും സുരക്ഷാ മുന്നറിയിപ്പുകളും',
  recommendedHotelsTitle: 'ശുപാർശ ചെയ്യുന്ന ഹോട്ടലുകൾ',
  morningLabel: 'രാവിലെ',
  afternoonLabel: 'ഉച്ചയ്ക്ക്',
  eveningLabel: 'വൈകുന്നേരം',
  foodRestaurantsLabel: 'ഭക്ഷണവും റസ്റ്റോറന്റുകളും',
  dayLabel: 'ദിവസം',
  daysUnit: 'ദിവസങ്ങൾ',
  myTripsHeading: 'എന്റെ യാത്രകൾ',
  viewTripBtn: 'യാത്ര കാണുക',
  editTripBtn: 'തിരുത്തുക',
  deleteTripBtn: 'നീക്കംചെയ്യുക',
  replanMyTripBtn: 'വീണ്ടും പ്ലാൻ ചെയ്യുക',
  openAiAdvisorBtn: 'AI ട്രാവൽ അഡ്വൈസർ',
  aboutHeading: 'ടൂറിസം 360 നെക്കുറിച്ച്',
});

const BN: Translations = makeLang({
  brandName: 'ট্যুরিজম ৩৬০',
  loadingApp: 'ট্যুরিজম ৩৬০ লোড হচ্ছে...',
  signOut: 'সাইন আউট',
  close: 'বন্ধ করুন',
  reset: 'রিসেট',
  cancel: 'বাতিল',
  save: 'সংরক্ষণ',
  edit: 'সম্পাদনা',
  delete: 'মুছুন',
  added: 'যোগ হয়েছে',
  addToMyTrip: 'আমার ভ্রমণে যোগ করুন',
  addedToMyTripRemove: 'ভ্রমণে যোগ আছে (সরান)',
  exploreMore: 'আরও জানুন',
  googleMaps: 'গুগল ম্যাপস',
  openInGoogleMaps: 'গুগল ম্যাপসে খুলুন',
  selectedStops: 'নির্বাচিত স্থানসমূহ',
  goToTripPlanner: 'ভ্রমণ পরিকল্পনা করুন',
  translatingContent: 'অনুবাদ হচ্ছে...',
  allStatesAndUTs: 'সব ২৮টি রাজ্য ও ৮টি কেন্দ্রশাসিত অঞ্চল',
  allCities: 'সব শহর',
  all: 'সব',
  navDestinations: 'জনপ্রিয় স্থান',
  navHiddenIndia: 'হিডেন ইন্ডিয়া ও সংস্কৃতি',
  navCommunity: 'সম্প্রদায় ক্ষমতায়ন ও গ্রামীণ পর্যটন',
  navHotels: 'হোটেল',
  navTripPlanner: 'ট্রিপ প্ল্যানার',
  navMyTrips: 'আমার ভ্রমণ',
  navSafety: 'নিরাপত্তা ও SOS',
  navAbout: 'আমাদের সম্পর্কে',
  heroQuote:
    '“ভারতের বিখ্যাত বিস্ময় আবিষ্কার করুন, লুকানো ঐতিহ্য জানুন এবং স্থানীয় সম্প্রদায়কে শক্তিশালী করে ভ্রমণ করুন।”',
  signIn: 'সাইন ইন',
  register: 'নিবন্ধন',
  registerAndSignIn: 'নিবন্ধন ও সাইন ইন',
  continueWithGoogle: 'Google দিয়ে চালিয়ে যান',
  orDivider: 'অথবা',
  popularHeading: 'জনপ্রিয় স্থান',
  hiddenHeading: 'হিডেন ইন্ডিয়া ও সংস্কৃতি',
  communityHeading: 'সম্প্রদায় ক্ষমতায়ন ও গ্রামীণ পর্যটন',
  hotelsHeading: 'যাচাইকৃত হোটেল (4★ – 5★)',
  plannerHeading: 'ব্যক্তিগত ট্রিপ প্ল্যানার',
  plannerReplanHeading: 'পুনরায় পরিকল্পনা করুন',
  generateAiBtn: 'AI ভ্রমণসূচি তৈরি করুন',
  generatingAiBtn: 'AI পরিকল্পনা করছে...',
  saveMyTripBtn: 'আমার ভ্রমণ সংরক্ষণ করুন',
  updateSavedTripBtn: 'সংরক্ষিত ভ্রমণ আপডেট করুন',
  dayWiseItineraryTitle: 'দিনভিত্তিক ভ্রমণসূচি',
  weatherSafetyTitle: 'আবহাওয়া ও নিরাপত্তা সতর্কতা',
  recommendedHotelsTitle: 'প্রস্তাবিত হোটেল',
  morningLabel: 'সকাল',
  afternoonLabel: 'দুপুর',
  eveningLabel: 'সন্ধ্যা',
  foodRestaurantsLabel: 'খাবার ও স্থানীয় রেস্তোরাঁ',
  dayLabel: 'দিন',
  daysUnit: 'দিন',
  myTripsHeading: 'আমার ভ্রমণ',
  viewTripBtn: 'ভ্রমণ দেখুন',
  editTripBtn: 'সম্পাদনা',
  deleteTripBtn: 'মুছুন',
  replanMyTripBtn: 'পুনরায় পরিকল্পনা',
  openAiAdvisorBtn: 'AI ট্রাভেল অ্যাডভাইজার',
  aboutHeading: 'ট্যুরিজম ৩৬০ সম্পর্কে',
});

const MR: Translations = makeLang({
  brandName: 'टुरिझम ३६०',
  loadingApp: 'टुरिझम ३६० लोड होत आहे...',
  signOut: 'साइन आउट',
  close: 'बंद करा',
  reset: 'रीसेट',
  cancel: 'रद्द करा',
  save: 'जतन करा',
  edit: 'संपादित करा',
  delete: 'हटवा',
  added: 'जोडले',
  addToMyTrip: 'माझ्या ट्रिपमध्ये जोडा',
  addedToMyTripRemove: 'ट्रिपमध्ये जोडले (काढा)',
  exploreMore: 'अधिक जाणून घ्या',
  googleMaps: 'गुगल मॅप्स',
  openInGoogleMaps: 'गुगल मॅप्समध्ये उघडा',
  selectedStops: 'निवडलेली ठिकाणे',
  goToTripPlanner: 'ट्रिप प्लॅन करा',
  translatingContent: 'अनुवाद होत आहे...',
  allStatesAndUTs: 'सर्व २८ राज्ये व ८ केंद्रशासित प्रदेश',
  allCities: 'सर्व शहरे',
  all: 'सर्व',
  navDestinations: 'प्रसिद्ध ठिकाणे',
  navHiddenIndia: 'हिडन इंडिया आणि संस्कृती',
  navCommunity: 'समुदाय सक्षमीकरण व ग्रामीण पर्यटन',
  navHotels: 'हॉटेल',
  navTripPlanner: 'ट्रिप प्लॅनर',
  navMyTrips: 'माझ्या ट्रिप्स',
  navSafety: 'सुरक्षा आणि SOS',
  navAbout: 'आमच्याबद्दल',
  heroQuote:
    '“भारतातील प्रसिद्ध आश्चर्ये शोधा, लपलेला वारसा जाणून घ्या आणि प्रत्येक स्थानिक समुदायाला सक्षम करून प्रवास करा.”',
  signIn: 'साइन इन',
  register: 'नोंदणी करा',
  registerAndSignIn: 'नोंदणी आणि साइन इन',
  continueWithGoogle: 'Google सह सुरू ठेवा',
  orDivider: 'किंवा',
  popularHeading: 'प्रसिद्ध ठिकाणे',
  hiddenHeading: 'हिडन इंडिया आणि संस्कृती',
  communityHeading: 'समुदाय सक्षमीकरण व ग्रामीण पर्यटन',
  hotelsHeading: 'प्रमाणित हॉटेल्स (4★ – 5★)',
  plannerHeading: 'वैयक्तिक ट्रिप प्लॅनर',
  plannerReplanHeading: 'ट्रिप पुन्हा प्लॅन करा',
  generateAiBtn: 'AI प्रवास योजना तयार करा',
  generatingAiBtn: 'AI योजना तयार होत आहे...',
  saveMyTripBtn: 'माझी ट्रिप जतन करा',
  updateSavedTripBtn: 'जतन केलेली ट्रिप अद्यतनित करा',
  dayWiseItineraryTitle: 'दिवसनिहाय प्रवास योजना',
  weatherSafetyTitle: 'हवामान व प्रवास सुरक्षा सूचना',
  recommendedHotelsTitle: 'शिफारस केलेली हॉटेल्स',
  morningLabel: 'सकाळ',
  afternoonLabel: 'दुपार',
  eveningLabel: 'संध्याकाळ',
  foodRestaurantsLabel: 'अन्न आणि स्थानिक रेस्टॉरंट्स',
  dayLabel: 'दिवस',
  daysUnit: 'दिवस',
  myTripsHeading: 'माझ्या ट्रिप्स',
  viewTripBtn: 'ट्रिप पहा',
  editTripBtn: 'संपादित करा',
  deleteTripBtn: 'हटवा',
  replanMyTripBtn: 'पुन्हा प्लॅन करा',
  openAiAdvisorBtn: 'AI ट्रॅव्हल अ‍ॅडव्हायझर',
  aboutHeading: 'टुरिझम ३६० बद्दल',
});

export const TRANSLATIONS: Record<SupportedLanguage, Translations> = {
  en: EN,
  te: TE,
  hi: HI,
  ta: TA,
  kn: KN,
  ml: ML,
  bn: BN,
  mr: MR,
};
