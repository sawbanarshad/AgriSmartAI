export type LanguageCode = 'en' | 'hi';

export type SoilType =
  | 'Loamy'
  | 'Sandy'
  | 'Clay'
  | 'Silty'
  | 'Sandy loam'
  | 'Other or unknown';

export type GrowingSeason =
  | 'Kharif'
  | 'Rabi'
  | 'Zaid'
  | 'Year-round';

export type IrrigationAvailability =
  | 'Full irrigation'
  | 'Supplemental irrigation'
  | 'Rainfed only';

export type WaterAvailability = 'High' | 'Moderate' | 'Low';

export type AreaUnit = 'hectares' | 'acres';

export interface CropInfo {
  id: string;
  name: string;
  nameHi: string;
  scientificName: string;
  category: 'Cereal' | 'Pulse' | 'Cash Crop' | 'Oilseed' | 'Fruit';
  categoryHi: string;
  imageUrl?: string;
  illustrationKey: string;
  preferredPhMin: number;
  preferredPhMax: number;
  preferredTempMin: number;
  preferredTempMax: number;
  preferredHumidityMin: number;
  preferredHumidityMax: number;
  preferredRainfallMin: number;
  preferredRainfallMax: number;
  preferredNMin: number;
  preferredNMax: number;
  preferredPMin: number;
  preferredPMax: number;
  preferredKMin: number;
  preferredKMax: number;
  waterRequirement: 'High' | 'Moderate' | 'Low';
  waterRequirementMm: string;
  growingSeasons: GrowingSeason[];
  suitableSoilTypes: SoilType[];
  durationDaysMin: number;
  durationDaysMax: number;
  referenceYieldKgPerHa: number;
  samplePriceInrPerKg: number;
  sampleCostInrPerHa: number;
  source: string;
  regionalCaveats: string;
  regionalCaveatsHi: string;
  summary: string;
  summaryHi: string;
}

export interface RecommendationInput {
  country: string;
  state: string;
  district: string;
  latitude?: number | null;
  longitude?: number | null;
  season: GrowingSeason;
  farmArea: number;
  areaUnit: AreaUnit;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  soilType: SoilType;
  soilMoisture?: number | null;
  soilDataSource: 'Laboratory soil test' | 'Field estimate / demo';
  temperature: number;
  humidity: number;
  rainfall: number;
  rainfallPeriod: 'Seasonal total (mm)' | 'Annualized estimate (mm)';
  irrigation: IrrigationAvailability;
  waterAvailability: WaterAvailability;
  previousCrop?: string;
  demoScenarioId?: string | null;
}

export interface CompatibilityAssessment {
  status: 'optimal' | 'compatible' | 'caution' | 'unsuitable';
  detail: string;
  detailHi: string;
}

export interface RankedCropRecommendation {
  rank: number;
  cropId: string;
  cropName: string;
  cropNameHi: string;
  category: string;
  categoryHi: string;
  imageUrl?: string;
  illustrationKey: string;
  mlProbability: number;
  ruleAdjustment: number;
  suitabilityScore: number;
  suitabilityCategory: 'Highly Suitable' | 'Moderately Suitable' | 'Marginally Suitable' | 'Low Suitability';
  suitabilityCategoryHi: string;
  waterRequirement: 'High' | 'Moderate' | 'Low';
  growingSeasons: GrowingSeason[];
  durationDays: string;
  soilCompatibility: CompatibilityAssessment;
  temperatureCompatibility: CompatibilityAssessment;
  rainfallCompatibility: CompatibilityAssessment;
  seasonCompatibility: CompatibilityAssessment;
  supportingFactors: string[];
  supportingFactorsHi: string[];
  limitingFactors: string[];
  limitingFactorsHi: string[];
  missingInformation: string[];
  missingInformationHi: string[];
  regionalCaveats: string;
  regionalCaveatsHi: string;
}

export interface FeatureImportanceItem {
  feature: string;
  label: string;
  importance: number;
}

export interface RecommendationResponse {
  id: string;
  createdAt: string;
  mode: 'trained-model' | 'demonstration-fallback';
  modelVersion: string;
  modelAccuracy: number;
  input: RecommendationInput;
  recommendations: RankedCropRecommendation[];
  featureImportances: FeatureImportanceItem[];
  limitationsNote: string;
}

export interface WeatherForecastDay {
  date: string;
  tempMax: number;
  tempMin: number;
  precipitationMm: number;
  humidityMean: number | null;
  windSpeedMax: number | null;
  weatherCode: number;
  condition: string;
}

export interface WeatherNotice {
  severity: 'info' | 'warning';
  title: string;
  message: string;
}

export interface WeatherResponse {
  locationName: string;
  latitude: number;
  longitude: number;
  source: string;
  forecastPeriod: string;
  fetchedAt: string;
  isFallback: boolean;
  fallbackReason?: string;
  current: {
    temperature: number;
    humidity: number;
    precipitation: number;
    windSpeed: number;
    weatherCode: number;
    condition: string;
  };
  daily: WeatherForecastDay[];
  notices: WeatherNotice[];
}

export interface ProfitabilityInput {
  cropId: string;
  cropName: string;
  farmArea: number;
  areaUnit: AreaUnit;
  yieldPerUnitArea: number;
  yieldUnit: 'kg' | 'quintal' | 'tonne';
  sellingPricePerKg: number;
  productionCostTotal: number;
  otherExpenses: number;
  priceSource: 'User-entered' | 'Sample reference data (Demo)';
}

export interface ProfitabilityResult {
  cropId: string;
  cropName: string;
  estimatedProductionKg: number;
  estimatedRevenueInr: number;
  productionCostInr: number;
  otherExpensesInr: number;
  totalCostInr: number;
  estimatedNetReturnInr: number;
  breakEvenPricePerKg: number | null;
  priceSource: string;
  disclaimer: string;
}

export interface HistoryRecord {
  id: string;
  createdAt: string;
  farmLocation: string;
  input: RecommendationInput;
  topCropId: string;
  topCropName: string;
  topSuitabilityScore: number;
  mode: 'trained-model' | 'demonstration-fallback';
  modelVersion: string;
  response: RecommendationResponse;
}

export interface ModelEvaluationMetrics {
  modelType: string;
  modelVersion: string;
  trainedAt: string;
  datasetRows: number;
  trainRows: number;
  testRows: number;
  numTrees: number;
  accuracy: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  labels: string[];
  confusionMatrix: number[][];
  featureImportances: FeatureImportanceItem[];
  edaSummary: Array<{
    crop: string;
    count: number;
    avgN: number;
    avgP: number;
    avgK: number;
    avgTemp: number;
    avgHumidity: number;
    avgPh: number;
    avgRainfall: number;
  }>;
}

export type RiskLevel = 'Low' | 'Medium' | 'High';

export type OptimizationGoal =
  | 'highest-profit'
  | 'balanced-profit-risk'
  | 'lowest-water';

export interface RegionalSeasonWindow {
  regionKey: string;
  regionLabel: string;
  kharifSowing: string;
  rabiSowing: string;
  zaidSowing: string;
}

export interface CropSeasonProfile {
  cropId: string;
  season: 'Kharif' | 'Rabi' | 'Zaid';
  plantingStartDayOfYear: number;
  plantingEndDayOfYear: number;
  plantingWindowLabel: string;
  harvestWindowLabel: string;
  sowingMonths: number[]; // 1-12
  growingMonths: number[]; // 1-12
  harvestMonths: number[]; // 1-12
  durationDays: number;
  baseRisk: RiskLevel;
  priceVolatilityPct: number;
  weatherRiskNote: string;
}

export interface MarketPriceRecord {
  cropId: string;
  marketLocation: string;
  recentPriceInrPerKg: number;
  recentPriceInrPerQuintal: number;
  harvestForecastMinInrPerKg: number;
  harvestForecastMaxInrPerKg: number;
  updatedAt: string;
  sourceLabel: string;
  isSampleData: boolean;
  historicalTrend: Array<{ month: string; pricePerKg: number }>;
}

export interface SeasonalPlannerInput {
  state: string;
  district: string;
  farmArea: number;
  areaUnit: AreaUnit;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  soilType: SoilType;
  irrigation: IrrigationAvailability;
  waterAvailability: WaterAvailability;
  targetSeason?: 'Kharif' | 'Rabi' | 'Zaid' | 'All';
  referenceDate?: string; // YYYY-MM-DD
  customPricesInrPerKg?: Record<string, number>;
  seasonalClimate?: {
    Kharif?: { temperature: number; humidity: number; rainfall: number };
    Rabi?: { temperature: number; humidity: number; rainfall: number };
    Zaid?: { temperature: number; humidity: number; rainfall: number };
  };
}

export interface SeasonalCropEvaluation {
  cropId: string;
  cropName: string;
  cropNameHi: string;
  category: string;
  season: 'Kharif' | 'Rabi' | 'Zaid';
  suitabilityScore: number;
  mlProbability: number;
  waterRequirement: 'High' | 'Moderate' | 'Low';
  durationDays: number;
  plantingWindow: string;
  harvestWindow: string;
  plantingStartDayOfYear: number;
  plantingEndDayOfYear: number;
  sowingMonths: number[];
  growingMonths: number[];
  harvestMonths: number[];
  isPlantingOpenNow: boolean;
  daysRemainingInWindow: number;
  expectedYieldKgPerUnit: number;
  expectedProductionKg: number;
  sellingPriceInrPerKg: number;
  priceSource: 'Farmer-entered' | 'Sample market reference';
  marketLocation: string;
  harvestPriceRangeInrPerKg: [number, number];
  totalProductionCostInr: number;
  estimatedRevenueInr: number;
  estimatedNetProfitInr: number;
  breakEvenPriceInrPerKg: number;
  profitPerAcreInr: number;
  profitPerHectareInr: number;
  riskLevel: RiskLevel;
  optimizationCompositeScore: number;
  excluded: boolean;
  exclusionReason?: string;
  whyThisCrop: {
    seasonFit: string;
    soilClimateFit: string;
    profitDrivers: string;
    marketWeatherRisks: string;
    stableAlternatives: string;
  };
}

export interface BestBySeasonCard {
  season: 'Kharif' | 'Rabi' | 'Zaid';
  seasonDescription: string;
  regionalSowingNote: string;
  topCrops: SeasonalCropEvaluation[];
  bestProfitCrop: SeasonalCropEvaluation | null;
}

export interface BestToGrowNowResult {
  referenceDate: string;
  currentSeasonPhase: string;
  openWindowCrops: SeasonalCropEvaluation[];
  upcomingWindowCrops: SeasonalCropEvaluation[];
  recommendedNow: SeasonalCropEvaluation | null;
  advisory: string;
}

export interface AnnualRotationCropStep {
  season: 'Kharif' | 'Rabi' | 'Zaid';
  cropId: string;
  cropName: string;
  plantingWindow: string;
  harvestWindow: string;
  sowingMonths: number[];
  growingMonths: number[];
  harvestMonths: number[];
  durationDays: number;
  waterRequirement: 'High' | 'Moderate' | 'Low';
  suitabilityScore: number;
  estimatedNetProfitInr: number;
  riskLevel: RiskLevel;
}

export interface AnnualRotationPlan {
  id: string;
  title: string;
  steps: AnnualRotationCropStep[];
  totalAnnualNetProfitInr: number;
  totalProfitPerAcreInr: number;
  overallRisk: RiskLevel;
  waterBalanceNote: string;
  rotationBenefitNote: string;
  totalOccupiedDays: number;
  turnaroundVerified: boolean;
}

export interface SeasonalOptimizationResponse {
  generatedAt: string;
  regionProfile: RegionalSeasonWindow;
  input: SeasonalPlannerInput;
  bestBySeason: BestBySeasonCard[];
  bestToGrowNow: BestToGrowNowResult;
  allSuitable: SeasonalCropEvaluation[];
  excludedCrops: SeasonalCropEvaluation[];
  categoryWinners: {
    highestProfit: SeasonalCropEvaluation | null;
    bestBalanced: SeasonalCropEvaluation | null;
    lowestWater: SeasonalCropEvaluation | null;
  };
  annualPlans: AnnualRotationPlan[];
  marketData: MarketPriceRecord[];
  disclaimer: string;
}

