import type {
  AreaUnit,
  IrrigationAvailability,
  RecommendationInput,
  RiskLevel,
  SoilType,
  WaterAvailability,
  WeatherResponse,
} from './agri.ts';
import type { AdvisorAnswers } from './advisor.ts';

export type ChatRole = 'user' | 'assistant';

export interface ChatCropCardData {
  cropId: string;
  cropName: string;
  cropNameHi: string;
  imageUrl?: string;
  illustrationKey: string;
  season: string;
  suitabilityScore: number;
  waterRequirement: 'High' | 'Moderate' | 'Low';
  durationDays: number | string;
  estimatedProfitPerAcreInr: number;
  estimatedNetProfitInr: number;
  riskLevel: RiskLevel;
  reason: string;
  limitations?: string;
}

export interface ChatActionLink {
  label: string;
  route: string;
  variant?: 'primary' | 'secondary';
}

export interface ChatSlotState {
  district?: string;
  state?: string;
  soilType?: SoilType;
  soilLabel?: string;
  irrigation?: IrrigationAvailability;
  waterAvailability?: WaterAvailability;
  farmArea?: number;
  areaUnit?: AreaUnit;
  season?: 'Kharif' | 'Rabi' | 'Zaid' | 'All';
  budgetInr?: number;
  pendingQuestion?: 'district' | 'irrigation' | 'soil' | null;
}

export interface ChatMessageItem {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
  cropCards?: ChatCropCardData[];
  actions?: ChatActionLink[];
  suggestedQuestions?: string[];
  dataSourceNote?: string;
  usedGemini?: boolean;
}

export interface ChatContextPayload {
  farmInput?: Partial<RecommendationInput> | null;
  advisorAnswers?: Partial<AdvisorAnswers> | null;
  weather?: WeatherResponse | null;
  language?: 'en' | 'hi';
  collectedSlots?: ChatSlotState;
}

export interface ChatApiRequest {
  message: string;
  language?: 'en' | 'hi';
  messages?: Array<{ role: ChatRole; content: string }>;
  context?: ChatContextPayload;
}

export interface ChatApiResponse {
  reply: string;
  language: 'en' | 'hi';
  cropCards: ChatCropCardData[];
  actions: ChatActionLink[];
  suggestedQuestions: string[];
  collectedSlots: ChatSlotState;
  dataSourceNote: string;
  usedGemini: boolean;
  intent: string;
}
