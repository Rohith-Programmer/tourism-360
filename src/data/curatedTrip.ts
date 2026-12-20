import { DayItineraryItem, RecommendedHotel, TripPlan } from '../types/tourism';

export const CURATED_TRIP_ID = 'trip_hidden_community_curated_v1';

export const CURATED_DESTINATION_IDS: string[] = [
  'hi-temple-ramappa',
  'hi-loom-pochampally',
  'hi-food-sarva-pindi',
  'ce-rural-pochampally-pembarthi',
  'hi-fall-katiki-talakona',
  'ce-ap-etikoppaka',
];

export const CURATED_TRAVEL_PREFERENCES: string[] = [
  'Temples',
  'Nature',
  'Handlooms',
  'Culture',
  'Food',
];

export const CURATED_RECOMMENDED_HOTELS: RecommendedHotel[] = [
  {
    name: 'Hotel Daspalla, Jubilee Hills, Hyderabad',
    area: 'Road No. 37, Jubilee Hills, Hyderabad, Telangana',
    approxPricePerNight: 'Approx ₹4,800 – ₹7,500 / night (verify live)',
    type: '4★ Business & Leisure Hotel',
    rating: '4★',
  },
  {
    name: 'Taj Falaknuma Palace',
    area: 'Engine Bowli, Falaknuma, Hyderabad, Telangana',
    approxPricePerNight: 'Luxury heritage tariff (verify on official Taj portal)',
    type: '5★ Heritage Palace Hotel',
    rating: '5★',
  },
  {
    name: 'Hotel Daspalla, Visakhapatnam',
    area: 'Suryabagh, Jagadamba Junction, Visakhapatnam, Andhra Pradesh',
    approxPricePerNight: 'Approx ₹4,200 – ₹6,800 / night (verify live)',
    type: '4★ City & Coastal Access Hotel',
    rating: '4★',
  },
];

function formatFutureDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

export function buildCuratedHiddenCommunityTrip(
  userId: string,
  language: 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml' | 'bn' | 'mr' = 'en'
): Omit<TripPlan, 'createdAt' | 'updatedAt'> {
  const day1 = formatFutureDate(14);
  const day2 = formatFutureDate(15);
  const day3 = formatFutureDate(16);
  const day4 = formatFutureDate(17);

  const itinerary: DayItineraryItem[] = [
    {
      day: 1,
      date: day1,
      title: 'Pochampally Double Ikat & Pembarthi Living Craft Villages',
      morning:
        '08:30 AM – 12:00 PM: Depart Hyderabad for Bhoodan Pochampally Handloom Park & pit-loom weaver studios to watch mathematical tie-dye Ikat weaving firsthand.',
      afternoon:
        '12:45 PM – 04:00 PM: Traditional Telangana lunch followed by Pembarthi village bronze sheet-embossing workshops along the Warangal highway.',
      evening:
        '04:30 PM – 07:30 PM: Continue by train/cab to Warangal city, stroll around quiet evening markets, and check in for overnight stay.',
      foodAndRestaurants:
        'Sarva Pindi & Sakinalu at Kakatiya Telangana Kitchen (Hanamkonda) and Subedari Home-Style Pindi Vantalu.',
      openingHoursAndDuration:
        'Pochampally weaver studios: 09:30 AM – 06:00 PM (2.5 hrs); Pembarthi brass workshops: 10:00 AM – 05:30 PM (1.5 hrs).',
      estimatedTravelTime: '3 hrs 30 mins',
      places: [
        'Pochampally Double Ikat Sarees & Telia Rumal',
        'Pochampally & Pembarthi Living Craft Villages',
        'Telangana Sarva Pindi & Sakinalu',
      ],
      timings: '08:30 AM – 07:30 PM',
      distanceKm: 155,
      transportSuggestion: 'Local cab / TSRTC bus via Yadadri highway to Warangal',
      estimatedExpenseInr: 3600,
      highlights:
        'Direct artisan purchases in Pochampally and Pembarthi support rural weaving and metalcraft cooperatives.',
    },
    {
      day: 2,
      date: day2,
      title: 'Ramappa (UNESCO Kakatiya) Temple & Lake Sunset',
      morning:
        '08:00 AM – 12:30 PM: Drive to Palampet to explore Ramappa (Rudreswara) Temple and nearby Kota Gullu surroundings, admiring floating porous bricks and black basalt bracket sculptures.',
      afternoon:
        '01:00 PM – 04:00 PM: Lakeside local lunch near Ramappa Lake followed by relaxed exploration of nearby serene irrigation tank trails.',
      evening:
        '04:30 PM – 09:30 PM: Return to Warangal railway station for an overnight train toward Visakhapatnam (Godavari/Visakha Express class).',
      foodAndRestaurants:
        'Local Telangana thali near Ramappa Lake entrance; Hanamkonda Chowrasta stalls for evening snacks before boarding.',
      openingHoursAndDuration:
        'Ramappa Temple: 06:00 AM – 06:00 PM daily (allow 2.5–3 hrs for temple and surroundings).',
      estimatedTravelTime: '3 hrs road + overnight train',
      places: ['Ramappa (Rudreswara) & Kota Gullu Surroundings', 'Ramappa Lake'],
      timings: '08:00 AM – 09:30 PM',
      distanceKm: 140,
      transportSuggestion: 'Shared cab/bus Warangal–Palampet + Overnight Train to Visakhapatnam',
      estimatedExpenseInr: 4200,
      highlights:
        'UNESCO-listed 13th-century sandbox foundation engineering surrounded by tranquil Mulugu hills.',
    },
    {
      day: 3,
      date: day3,
      title: 'Eastern Ghats Escape: Katiki Forest Waterfall & Tribal Valley',
      morning:
        '07:30 AM – 12:00 PM: Scenic rail/road ascent from Visakhapatnam to Borra region; take a shared 4x4 jeep and short bamboo-valley trek to Katiki Waterfalls.',
      afternoon:
        '12:30 PM – 04:30 PM: Enjoy Eastern Ghats viewpoint stops, local organic coffee tastings, and bamboo-cooked tribal delicacies.',
      evening:
        '05:00 PM – 08:00 PM: Return to Visakhapatnam, check into Hotel Daspalla Visakhapatnam, and relax after the hill trail.',
      foodAndRestaurants:
        'Local tribal bamboo chicken & millet stalls near Katiki trailhead; authentic Andhra meals at Hotel Daspalla Jagadamba Junction.',
      openingHoursAndDuration:
        'Katiki Falls trail: 07:00 AM – 04:30 PM (avoid dusk trek; allow 3–4 hrs including jeep leg).',
      estimatedTravelTime: '4 hrs 30 mins',
      places: ['Katiki & Talakona Forest Falls', 'Araku Valley Coffee Viewpoints'],
      timings: '07:30 AM – 08:00 PM',
      distanceKm: 190,
      transportSuggestion: 'Morning Kirandul Passenger Train / cab + local 4x4 jeep for Katiki',
      estimatedExpenseInr: 4600,
      highlights:
        'Lush misty ghats, natural spring waterfall, and locally run coffee & food stalls.',
    },
    {
      day: 4,
      date: day4,
      title: 'Etikoppaka Lacquerware Artisan Cooperative & Coastal Departure',
      morning:
        '08:30 AM – 12:30 PM: Visit Etikoppaka Village (Anakapalli District) to meet GI-tagged lacquerware toy artisans crafting natural-dye Ankudu wood art.',
      afternoon:
        '01:00 PM – 04:00 PM: Lunch in Anakapalli/Visakhapatnam followed by free coastal walk at Rushikonda or Ramakrishna Beach corridor before departure.',
      evening:
        '04:30 PM – 07:00 PM: Collect handcrafted souvenirs and head to Visakhapatnam Railway Station or Airport for onward journey.',
      foodAndRestaurants:
        'Coastal Andhra thali & Atreyapuram-style Jaggery Pootharekulu sweets in Visakhapatnam Suryabagh market.',
      openingHoursAndDuration:
        'Etikoppaka cooperative workshops: 09:30 AM – 05:30 PM (2 hrs guided visit).',
      estimatedTravelTime: '2 hrs 45 mins',
      places: ['Etikoppaka Lacquerware Artisan Cooperative', 'Visakhapatnam Coast'],
      timings: '08:30 AM – 07:00 PM',
      distanceKm: 135,
      transportSuggestion: 'APSRTC bus / cab between Visakhapatnam and Etikoppaka',
      estimatedExpenseInr: 3600,
      highlights:
        'Eco-friendly natural-dye toy making by families preserving a 400-year-old Anakapalli craft heritage.',
    },
  ];

  return {
    id: CURATED_TRIP_ID,
    userId,
    title: 'Telangana & Andhra Hidden Gems & Community Trail',
    coverImage: '/src/assets/images/hi_handloom_silk_1795272645269.jpg',
    startingPoint: 'Hyderabad, Telangana',
    endingPoint: 'Visakhapatnam, Andhra Pradesh',
    days: 4,
    travellers: 2,
    startDate: day1,
    endDate: day4,
    transportationPreference: 'Train',
    travelPreferences: CURATED_TRAVEL_PREFERENCES,
    selectedLanguage: language,
    selectedDestinationIds: CURATED_DESTINATION_IDS,
    budgetPerPerson: 8000,
    totalBudget: 16000,
    realisticMinimumEstimate: 14500,
    budgetBreakdown: {
      transportation: 4800,
      accommodation: 5400,
      food: 3000,
      localTravel: 1900,
      other: 900,
    },
    itinerary,
    aiNotes:
      'Curated Tourism 360 route combining Hidden India heritage (Ramappa UNESCO Temple, Pochampally Double Ikat, Sarva Pindi food trail, Katiki Waterfalls) with Community Empowerment & Rural Tourism (Pembarthi Living Craft Village & Etikoppaka Lacquerware Artisan Cooperative) plus verified 4★/5★ hotels in Hyderabad and Visakhapatnam.',
    weatherAndSafetyAlerts:
      'Best between October and March with pleasant mornings (18°C–28°C) across Telangana and Eastern Ghats. Wear sturdy grip shoes for the Katiki Falls trek and start before 11 AM. Carry cash for remote village weaver cooperatives and tribal stalls; follow modest dress codes inside Ramappa Temple.',
    recommendedHotels: CURATED_RECOMMENDED_HOTELS,
    status: 'planned',
  };
}
