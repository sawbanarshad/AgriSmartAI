import type {
  AreaUnit,
  RiskLevel,
  SeasonalCropEvaluation,
  SeasonalOptimizationResponse,
  SoilType,
} from './agri.ts';

export type AdvisorLanguage = 'en' | 'hi' | 'mr';

export type LandSizeBand =
  | 'Less than 1 acre'
  | '1–3 acres'
  | '3–5 acres'
  | '5–10 acres'
  | 'More than 10 acres'
  | 'Exact area';

export type SoilChoice =
  | 'Black soil'
  | 'Red soil'
  | 'Alluvial soil'
  | 'Sandy soil'
  | 'Clay soil'
  | 'Loamy soil'
  | "I don't know";

export type RainfallChoice = 'Low' | 'Moderate' | 'High' | "I don't know";

export type WeatherChoice =
  | 'Hot and dry'
  | 'Hot and humid'
  | 'Moderate'
  | 'Cold'
  | 'Heavy rainfall'
  | "I don't know";

export type IrrigationChoice =
  | 'Well or borewell'
  | 'Canal irrigation'
  | 'Drip irrigation'
  | 'Rainwater only'
  | 'No reliable water source';

export type WaterSupplyChoice = 'Limited' | 'Moderate' | 'Regular supply';

export type StartTimingChoice = 'Now' | 'Kharif' | 'Rabi' | 'Zaid' | 'Choose a date';

export type FarmingGoalChoice =
  | 'Maximum estimated profit'
  | 'Lower financial risk'
  | 'Minimum water use'
  | 'Short growing duration'
  | 'Balanced profit and risk';

export interface AdvisorAnswers {
  language: AdvisorLanguage;
  // Q1 Location
  state: string;
  district: string;
  villageOrCity: string;
  latitude?: number | null;
  longitude?: number | null;
  // Q2 Land
  landSizeBand: LandSizeBand;
  farmArea: number;
  areaUnit: AreaUnit;
  // Q3 Soil Type
  soilChoice: SoilChoice;
  // Q4 Soil pH
  phKnown: boolean;
  phValue?: number | null;
  // Q5 Nutrients
  nutrientsTested: boolean;
  nitrogen?: number | null;
  phosphorus?: number | null;
  potassium?: number | null;
  // Q6 & Q7 Weather
  rainfallChoice: RainfallChoice;
  weatherChoice: WeatherChoice;
  liveWeatherTemp?: number | null;
  liveWeatherHumidity?: number | null;
  liveWeatherNote?: string;
  // Q8 & Q9 Water
  irrigationChoice: IrrigationChoice;
  rainfallDependenceNote?: string;
  waterSupply: WaterSupplyChoice;
  // Q10, Q11, Q12 Season & Crop History
  startTiming: StartTimingChoice;
  chosenDate?: string;
  previousCrop: string;
  hasPreferredCrop: boolean;
  preferredCropId?: string;
  // Q13, Q14, Q15 Financial Goals
  farmingGoal: FarmingGoalChoice;
  budgetAmountInr?: number | null;
  budgetUnit: 'per_acre' | 'total';
  knowsLocalPrice: boolean;
  customPriceInr?: number | null;
  customPriceUnit: 'kg' | 'quintal';
  demoProfileId?: string | null;
}

export interface ProfitScenarioCase {
  label: string;
  yieldMultiplier: number;
  expectedProductionKg: number;
  sellingPriceInrPerKg: number;
  estimatedRevenueInr: number;
  totalCostInr: number;
  estimatedNetProfitInr: number;
  breakEvenPriceInrPerKg: number;
}

export interface PreferredCropAssessment {
  cropId: string;
  cropName: string;
  suitable: boolean;
  suitabilityScore: number;
  estimatedNetProfitInr: number;
  riskLevel: RiskLevel;
  summary: string;
  limitations: string[];
}

export interface AdvisorAnalysisResult {
  id: string;
  createdAt: string;
  answers: AdvisorAnswers;
  mappedSoilType: SoilType;
  assumptionsUsed: string[];
  uncertaintyLevel: 'Low' | 'Moderate' | 'Higher (estimated inputs)';
  budgetPerAcreInr: number | null;
  budgetConstrained: boolean;
  preferredCropAssessment: PreferredCropAssessment | null;
  topRecommendation: SeasonalCropEvaluation | null;
  topThreeComparison: SeasonalCropEvaluation[];
  highlights: {
    highestProfitCropId: string | null;
    bestSuitabilityCropId: string | null;
    lowestWaterCropId: string | null;
  };
  whySuitableForFarm: string[];
  profitScenarios: {
    low: ProfitScenarioCase;
    expected: ProfitScenarioCase;
    high: ProfitScenarioCase;
  } | null;
  seasonalOptimization: SeasonalOptimizationResponse;
  dataSourcesAndDates: string[];
}
