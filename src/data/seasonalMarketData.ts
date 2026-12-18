import type {
  CropSeasonProfile,
  MarketPriceRecord,
  RegionalSeasonWindow,
} from '../types/agri.ts';

export const REGIONAL_SEASON_WINDOWS: RegionalSeasonWindow[] = [
  {
    regionKey: 'north-plains',
    regionLabel: 'North & Indo-Gangetic Plains (Punjab, Haryana, UP, Bihar)',
    kharifSowing: 'Mid-June – Late July',
    rabiSowing: 'Late October – Late November',
    zaidSowing: 'March – Mid-April',
  },
  {
    regionKey: 'eastern-coastal',
    regionLabel: 'Eastern & Coastal Belt (Odisha, West Bengal, Andhra Pradesh)',
    kharifSowing: 'Early June – Mid-July',
    rabiSowing: 'November – Mid-December',
    zaidSowing: 'February – March',
  },
  {
    regionKey: 'western-arid',
    regionLabel: 'Western & Central Semi-Arid (Rajasthan, Gujarat, MP, Maharashtra)',
    kharifSowing: 'Late June – July (Monsoon onset)',
    rabiSowing: 'Mid-October – November',
    zaidSowing: 'Late February – March',
  },
  {
    regionKey: 'southern-peninsular',
    regionLabel: 'Southern Peninsular (Karnataka, Tamil Nadu, Telangana, Kerala)',
    kharifSowing: 'June – July',
    rabiSowing: 'October – December',
    zaidSowing: 'January – March',
  },
];

export function resolveRegionWindow(state: string): RegionalSeasonWindow {
  const s = state.toLowerCase();
  if (
    ['odisha', 'west bengal', 'assam', 'andhra', 'coastal'].some((k) => s.includes(k))
  ) {
    return REGIONAL_SEASON_WINDOWS[1];
  }
  if (
    ['rajasthan', 'gujarat', 'maharashtra', 'madhya pradesh', 'mp'].some((k) =>
      s.includes(k),
    )
  ) {
    return REGIONAL_SEASON_WINDOWS[2];
  }
  if (
    ['karnataka', 'tamil nadu', 'telangana', 'kerala'].some((k) => s.includes(k))
  ) {
    return REGIONAL_SEASON_WINDOWS[3];
  }
  return REGIONAL_SEASON_WINDOWS[0];
}

export const DEFAULT_SEASONAL_CLIMATE = {
  Kharif: { temperature: 29, humidity: 78, rainfall: 175 },
  Rabi: { temperature: 19, humidity: 56, rainfall: 55 },
  Zaid: { temperature: 33, humidity: 45, rainfall: 38 },
};

export const CROP_SEASON_PROFILES: CropSeasonProfile[] = [
  // Kharif profiles
  {
    cropId: 'rice',
    season: 'Kharif',
    plantingStartDayOfYear: 155, // early June
    plantingEndDayOfYear: 210,   // late July
    plantingWindowLabel: 'Jun 5 – Jul 30',
    harvestWindowLabel: 'Oct 15 – Nov 20',
    sowingMonths: [6, 7],
    growingMonths: [8, 9],
    harvestMonths: [10, 11],
    durationDays: 125,
    baseRisk: 'Medium',
    priceVolatilityPct: 12,
    weatherRiskNote: 'Sensitive to mid-season dry spells if canal/borewell backup is absent.',
  },
  {
    cropId: 'maize',
    season: 'Kharif',
    plantingStartDayOfYear: 160,
    plantingEndDayOfYear: 205,
    plantingWindowLabel: 'Jun 10 – Jul 25',
    harvestWindowLabel: 'Sep 20 – Oct 25',
    sowingMonths: [6, 7],
    growingMonths: [8],
    harvestMonths: [9, 10],
    durationDays: 100,
    baseRisk: 'Medium',
    priceVolatilityPct: 14,
    weatherRiskNote: 'Waterlogging during early vegetative growth can reduce plant stand.',
  },
  {
    cropId: 'soybean',
    season: 'Kharif',
    plantingStartDayOfYear: 165,
    plantingEndDayOfYear: 200,
    plantingWindowLabel: 'Jun 15 – Jul 20',
    harvestWindowLabel: 'Sep 28 – Oct 25',
    sowingMonths: [6, 7],
    growingMonths: [8, 9],
    harvestMonths: [10],
    durationDays: 102,
    baseRisk: 'Medium',
    priceVolatilityPct: 18,
    weatherRiskNote: 'Pod-filling dry spells or excessive late rain at harvest affect seed quality.',
  },
  {
    cropId: 'cotton',
    season: 'Kharif',
    plantingStartDayOfYear: 135, // mid-May in irrigated North / June in rainfed
    plantingEndDayOfYear: 195,
    plantingWindowLabel: 'May 15 – Jul 15',
    harvestWindowLabel: 'Nov 1 – Dec 20',
    sowingMonths: [5, 6, 7],
    growingMonths: [8, 9, 10],
    harvestMonths: [11, 12],
    durationDays: 165,
    baseRisk: 'High',
    priceVolatilityPct: 22,
    weatherRiskNote: 'Long cycle crop; bollworm pressure and unseasonal October rain can impact lint.',
  },
  {
    cropId: 'millet',
    season: 'Kharif',
    plantingStartDayOfYear: 170,
    plantingEndDayOfYear: 215,
    plantingWindowLabel: 'Jun 20 – Aug 5',
    harvestWindowLabel: 'Sep 15 – Oct 15',
    sowingMonths: [6, 7],
    growingMonths: [8],
    harvestMonths: [9, 10],
    durationDays: 85,
    baseRisk: 'Low',
    priceVolatilityPct: 11,
    weatherRiskNote: 'Drought-resilient; heavy rain at flowering lowers grain set.',
  },
  {
    cropId: 'groundnut',
    season: 'Kharif',
    plantingStartDayOfYear: 165,
    plantingEndDayOfYear: 205,
    plantingWindowLabel: 'Jun 15 – Jul 25',
    harvestWindowLabel: 'Oct 5 – Nov 5',
    sowingMonths: [6, 7],
    growingMonths: [8, 9],
    harvestMonths: [10],
    durationDays: 110,
    baseRisk: 'Medium',
    priceVolatilityPct: 16,
    weatherRiskNote: 'Requires dry harvest conditions to prevent aflatoxin and pod sprouting.',
  },

  // Rabi profiles
  {
    cropId: 'wheat',
    season: 'Rabi',
    plantingStartDayOfYear: 298, // Oct 25
    plantingEndDayOfYear: 355,   // Dec 21
    plantingWindowLabel: 'Oct 25 – Dec 20',
    harvestWindowLabel: 'Mar 20 – Apr 25',
    sowingMonths: [11, 12],
    growingMonths: [1, 2],
    harvestMonths: [3, 4],
    durationDays: 130,
    baseRisk: 'Low',
    priceVolatilityPct: 8,
    weatherRiskNote: 'Late March heat waves above 32°C can reduce grain weight; MSP provides price floor.',
  },
  {
    cropId: 'chickpea',
    season: 'Rabi',
    plantingStartDayOfYear: 288, // Oct 15
    plantingEndDayOfYear: 345,   // Dec 10
    plantingWindowLabel: 'Oct 15 – Dec 10',
    harvestWindowLabel: 'Feb 20 – Mar 30',
    sowingMonths: [10, 11],
    growingMonths: [12, 1],
    harvestMonths: [2, 3],
    durationDays: 115,
    baseRisk: 'Medium',
    priceVolatilityPct: 15,
    weatherRiskNote: 'Winter fog or excessive irrigation increases wilt and pod borer risk.',
  },
  {
    cropId: 'lentil',
    season: 'Rabi',
    plantingStartDayOfYear: 290,
    plantingEndDayOfYear: 348,
    plantingWindowLabel: 'Oct 18 – Dec 14',
    harvestWindowLabel: 'Feb 25 – Mar 25',
    sowingMonths: [10, 11],
    growingMonths: [12, 1],
    harvestMonths: [2, 3],
    durationDays: 115,
    baseRisk: 'Low',
    priceVolatilityPct: 13,
    weatherRiskNote: 'Tolerates dry winter conditions well; avoid waterlogged pockets.',
  },
  {
    cropId: 'maize',
    season: 'Rabi',
    plantingStartDayOfYear: 295,
    plantingEndDayOfYear: 350,
    plantingWindowLabel: 'Oct 22 – Dec 16',
    harvestWindowLabel: 'Mar 1 – Apr 10',
    sowingMonths: [11, 12],
    growingMonths: [1, 2],
    harvestMonths: [3, 4],
    durationDays: 115,
    baseRisk: 'Low',
    priceVolatilityPct: 12,
    weatherRiskNote: 'Winter maize typically yields higher than monsoon maize with lower pest load.',
  },

  // Zaid (Summer) profiles
  {
    cropId: 'millet',
    season: 'Zaid',
    plantingStartDayOfYear: 55,  // late Feb
    plantingEndDayOfYear: 110,   // Apr 20
    plantingWindowLabel: 'Feb 25 – Apr 20',
    harvestWindowLabel: 'May 15 – Jun 10',
    sowingMonths: [3],
    growingMonths: [4],
    harvestMonths: [5],
    durationDays: 80,
    baseRisk: 'Low',
    priceVolatilityPct: 11,
    weatherRiskNote: 'Well adapted to dry summer heat; needs 2–3 light irrigations during flowering.',
  },
  {
    cropId: 'groundnut',
    season: 'Zaid',
    plantingStartDayOfYear: 45,  // mid-Feb
    plantingEndDayOfYear: 95,    // Apr 5
    plantingWindowLabel: 'Feb 15 – Apr 5',
    harvestWindowLabel: 'May 25 – Jun 15',
    sowingMonths: [2, 3],
    growingMonths: [4],
    harvestMonths: [5, 6],
    durationDays: 105,
    baseRisk: 'Medium',
    priceVolatilityPct: 16,
    weatherRiskNote: 'Summer groundnut gives clean pods but requires assured supplemental irrigation.',
  },
  {
    cropId: 'maize',
    season: 'Zaid',
    plantingStartDayOfYear: 50,
    plantingEndDayOfYear: 105,
    plantingWindowLabel: 'Feb 20 – Apr 15',
    harvestWindowLabel: 'May 20 – Jun 15',
    sowingMonths: [2, 3],
    growingMonths: [4],
    harvestMonths: [5],
    durationDays: 95,
    baseRisk: 'Medium',
    priceVolatilityPct: 14,
    weatherRiskNote: 'High summer evapotranspiration demands scheduled irrigation during silking.',
  },
];

export const SAMPLE_MARKET_DATA: MarketPriceRecord[] = [
  {
    cropId: 'rice',
    marketLocation: 'Cuttack / Karnal APMC (Sample)',
    recentPriceInrPerKg: 23.0,
    recentPriceInrPerQuintal: 2300,
    harvestForecastMinInrPerKg: 21.5,
    harvestForecastMaxInrPerKg: 25.0,
    updatedAt: '2026-12-10',
    sourceLabel: 'Agmarknet & MSP Reference (Sample Demonstration Data)',
    isSampleData: true,
    historicalTrend: [
      { month: 'Jul', pricePerKg: 21.8 },
      { month: 'Aug', pricePerKg: 22.1 },
      { month: 'Sep', pricePerKg: 22.5 },
      { month: 'Oct', pricePerKg: 22.9 },
      { month: 'Nov', pricePerKg: 23.2 },
      { month: 'Dec', pricePerKg: 23.0 },
    ],
  },
  {
    cropId: 'wheat',
    marketLocation: 'Ludhiana / Khanna Mandi (Sample)',
    recentPriceInrPerKg: 24.5,
    recentPriceInrPerQuintal: 2450,
    harvestForecastMinInrPerKg: 23.5,
    harvestForecastMaxInrPerKg: 26.0,
    updatedAt: '2026-12-10',
    sourceLabel: 'Agmarknet & MSP Reference (Sample Demonstration Data)',
    isSampleData: true,
    historicalTrend: [
      { month: 'Jul', pricePerKg: 23.0 },
      { month: 'Aug', pricePerKg: 23.4 },
      { month: 'Sep', pricePerKg: 23.8 },
      { month: 'Oct', pricePerKg: 24.1 },
      { month: 'Nov', pricePerKg: 24.3 },
      { month: 'Dec', pricePerKg: 24.5 },
    ],
  },
  {
    cropId: 'maize',
    marketLocation: 'Davangere / Gulabbagh Mandi (Sample)',
    recentPriceInrPerKg: 22.2,
    recentPriceInrPerQuintal: 2220,
    harvestForecastMinInrPerKg: 20.0,
    harvestForecastMaxInrPerKg: 24.5,
    updatedAt: '2026-12-10',
    sourceLabel: 'Agmarknet Reference (Sample Demonstration Data)',
    isSampleData: true,
    historicalTrend: [
      { month: 'Jul', pricePerKg: 21.0 },
      { month: 'Aug', pricePerKg: 21.6 },
      { month: 'Sep', pricePerKg: 21.2 },
      { month: 'Oct', pricePerKg: 21.8 },
      { month: 'Nov', pricePerKg: 22.0 },
      { month: 'Dec', pricePerKg: 22.2 },
    ],
  },
  {
    cropId: 'chickpea',
    marketLocation: 'Indore / Bikaner Mandi (Sample)',
    recentPriceInrPerKg: 58.0,
    recentPriceInrPerQuintal: 5800,
    harvestForecastMinInrPerKg: 52.0,
    harvestForecastMaxInrPerKg: 63.0,
    updatedAt: '2026-12-10',
    sourceLabel: 'Agmarknet & MSP Reference (Sample Demonstration Data)',
    isSampleData: true,
    historicalTrend: [
      { month: 'Jul', pricePerKg: 54.0 },
      { month: 'Aug', pricePerKg: 55.2 },
      { month: 'Sep', pricePerKg: 56.5 },
      { month: 'Oct', pricePerKg: 57.0 },
      { month: 'Nov', pricePerKg: 57.6 },
      { month: 'Dec', pricePerKg: 58.0 },
    ],
  },
  {
    cropId: 'soybean',
    marketLocation: 'Ujjain / Latur Mandi (Sample)',
    recentPriceInrPerKg: 48.0,
    recentPriceInrPerQuintal: 4800,
    harvestForecastMinInrPerKg: 43.0,
    harvestForecastMaxInrPerKg: 53.0,
    updatedAt: '2026-12-10',
    sourceLabel: 'Agmarknet & MSP Reference (Sample Demonstration Data)',
    isSampleData: true,
    historicalTrend: [
      { month: 'Jul', pricePerKg: 46.5 },
      { month: 'Aug', pricePerKg: 47.0 },
      { month: 'Sep', pricePerKg: 46.2 },
      { month: 'Oct', pricePerKg: 47.4 },
      { month: 'Nov', pricePerKg: 47.8 },
      { month: 'Dec', pricePerKg: 48.0 },
    ],
  },
  {
    cropId: 'cotton',
    marketLocation: 'Rajkot / Akola APMC (Sample)',
    recentPriceInrPerKg: 70.0,
    recentPriceInrPerQuintal: 7000,
    harvestForecastMinInrPerKg: 62.0,
    harvestForecastMaxInrPerKg: 76.0,
    updatedAt: '2026-12-10',
    sourceLabel: 'CCI & Agmarknet Reference (Sample Demonstration Data)',
    isSampleData: true,
    historicalTrend: [
      { month: 'Jul', pricePerKg: 67.5 },
      { month: 'Aug', pricePerKg: 68.0 },
      { month: 'Sep', pricePerKg: 69.0 },
      { month: 'Oct', pricePerKg: 69.5 },
      { month: 'Nov', pricePerKg: 70.2 },
      { month: 'Dec', pricePerKg: 70.0 },
    ],
  },
  {
    cropId: 'lentil',
    marketLocation: 'Sagar / Kanpur Mandi (Sample)',
    recentPriceInrPerKg: 64.0,
    recentPriceInrPerQuintal: 6400,
    harvestForecastMinInrPerKg: 59.0,
    harvestForecastMaxInrPerKg: 69.0,
    updatedAt: '2026-12-10',
    sourceLabel: 'Agmarknet & MSP Reference (Sample Demonstration Data)',
    isSampleData: true,
    historicalTrend: [
      { month: 'Jul', pricePerKg: 61.5 },
      { month: 'Aug', pricePerKg: 62.0 },
      { month: 'Sep', pricePerKg: 62.8 },
      { month: 'Oct', pricePerKg: 63.4 },
      { month: 'Nov', pricePerKg: 63.8 },
      { month: 'Dec', pricePerKg: 64.0 },
    ],
  },
  {
    cropId: 'millet',
    marketLocation: 'Jodhpur / Alwar Mandi (Sample)',
    recentPriceInrPerKg: 26.5,
    recentPriceInrPerQuintal: 2650,
    harvestForecastMinInrPerKg: 24.5,
    harvestForecastMaxInrPerKg: 28.5,
    updatedAt: '2026-12-10',
    sourceLabel: 'Agmarknet & MSP Reference (Sample Demonstration Data)',
    isSampleData: true,
    historicalTrend: [
      { month: 'Jul', pricePerKg: 25.2 },
      { month: 'Aug', pricePerKg: 25.6 },
      { month: 'Sep', pricePerKg: 26.0 },
      { month: 'Oct', pricePerKg: 26.2 },
      { month: 'Nov', pricePerKg: 26.4 },
      { month: 'Dec', pricePerKg: 26.5 },
    ],
  },
  {
    cropId: 'groundnut',
    marketLocation: 'Gondal / Bikaner Mandi (Sample)',
    recentPriceInrPerKg: 63.0,
    recentPriceInrPerQuintal: 6300,
    harvestForecastMinInrPerKg: 57.0,
    harvestForecastMaxInrPerKg: 68.0,
    updatedAt: '2026-12-10',
    sourceLabel: 'Agmarknet & MSP Reference (Sample Demonstration Data)',
    isSampleData: true,
    historicalTrend: [
      { month: 'Jul', pricePerKg: 60.0 },
      { month: 'Aug', pricePerKg: 61.2 },
      { month: 'Sep', pricePerKg: 61.8 },
      { month: 'Oct', pricePerKg: 62.4 },
      { month: 'Nov', pricePerKg: 62.8 },
      { month: 'Dec', pricePerKg: 63.0 },
    ],
  },
];

export const MARKET_MAP: Record<string, MarketPriceRecord> = Object.fromEntries(
  SAMPLE_MARKET_DATA.map((m) => [m.cropId, m]),
);

// Illustrative benchmark table explicitly requested in Part 5 (clearly labeled as sample data)
export const SAMPLE_BENCHMARK_TABLE = [
  { crop: 'Rice', season: 'Kharif', profitPerAcreInr: 28000, waterNeed: 'High', risk: 'Medium' },
  { crop: 'Maize', season: 'Kharif', profitPerAcreInr: 22000, waterNeed: 'Medium', risk: 'Medium' },
  { crop: 'Soybean', season: 'Kharif', profitPerAcreInr: 25000, waterNeed: 'Medium', risk: 'Medium' },
  { crop: 'Wheat', season: 'Rabi', profitPerAcreInr: 30000, waterNeed: 'Medium', risk: 'Low' },
  { crop: 'Chickpea', season: 'Rabi', profitPerAcreInr: 32000, waterNeed: 'Low', risk: 'Medium' },
];
