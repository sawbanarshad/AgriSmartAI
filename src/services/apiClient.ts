import type {
  CropInfo,
  HistoryRecord,
  ModelEvaluationMetrics,
  ProfitabilityInput,
  ProfitabilityResult,
  RecommendationInput,
  RecommendationResponse,
  SeasonalOptimizationResponse,
  SeasonalPlannerInput,
  WeatherResponse,
} from '../types/agri.ts';
import type { AdvisorAnalysisResult, AdvisorAnswers } from '../types/advisor.ts';
import type { ChatApiRequest, ChatApiResponse } from '../types/chat.ts';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data as { error?: string }).error ?? `Request failed (${res.status})`) as Error & {
      fields?: Record<string, string>;
    };
    err.fields = (data as { fields?: Record<string, string> }).fields;
    throw err;
  }
  return data as T;
}

export const apiClient = {
  async health() {
    const res = await fetch(`${API_BASE}/health`);
    return handleJson<{
      status: string;
      modelLoaded: boolean;
      modelVersion: string;
      modelAccuracy: number | null;
      datasetRows: number;
      cropsSupported: number;
    }>(res);
  },

  async getModelMetrics() {
    const res = await fetch(`${API_BASE}/model/metrics`);
    return handleJson<ModelEvaluationMetrics>(res);
  },

  async recommend(input: RecommendationInput & { saveToHistory?: boolean }) {
    const res = await fetch(`${API_BASE}/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return handleJson<RecommendationResponse>(res);
  },

  async getCrops(params?: {
    q?: string;
    season?: string;
    water?: string;
    category?: string;
    soilType?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.season) qs.set('season', params.season);
    if (params?.water) qs.set('water', params.water);
    if (params?.category) qs.set('category', params.category);
    if (params?.soilType) qs.set('soilType', params.soilType);
    const res = await fetch(`${API_BASE}/crops?${qs.toString()}`);
    return handleJson<{ crops: CropInfo[]; total: number }>(res);
  },

  async getCropById(cropId: string) {
    const res = await fetch(`${API_BASE}/crops/${encodeURIComponent(cropId)}`);
    return handleJson<CropInfo>(res);
  },

  async geocode(query: string) {
    const res = await fetch(`${API_BASE}/geocode?q=${encodeURIComponent(query)}`);
    return handleJson<{
      results: Array<{
        name: string;
        admin1?: string;
        country?: string;
        latitude: number;
        longitude: number;
      }>;
    }>(res);
  },

  async getWeather(lat: number, lon: number, name?: string) {
    const qs = new URLSearchParams({
      lat: String(lat),
      lon: String(lon),
      name: name ?? 'Selected Farm Location',
    });
    const res = await fetch(`${API_BASE}/weather?${qs.toString()}`);
    return handleJson<WeatherResponse>(res);
  },

  async calculateProfitability(input: ProfitabilityInput) {
    const res = await fetch(`${API_BASE}/profitability`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return handleJson<ProfitabilityResult>(res);
  },

  async getHistory() {
    const res = await fetch(`${API_BASE}/history`);
    return handleJson<{ history: HistoryRecord[] }>(res);
  },

  async saveHistory(rec: RecommendationResponse) {
    const res = await fetch(`${API_BASE}/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rec),
    });
    return handleJson<HistoryRecord>(res);
  },

  async deleteHistory(id: string) {
    const res = await fetch(`${API_BASE}/history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return handleJson<{ deleted: boolean; id: string }>(res);
  },

  async runSeasonalOptimization(input: SeasonalPlannerInput) {
    const res = await fetch(`${API_BASE}/seasonal/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return handleJson<SeasonalOptimizationResponse>(res);
  },

  async getSeasonalMarket() {
    const res = await fetch(`${API_BASE}/seasonal/market`);
    return handleJson<{
      marketData: SeasonalOptimizationResponse['marketData'];
      benchmarkTable: Array<{
        crop: string;
        season: string;
        profitPerAcreInr: number;
        waterNeed: string;
        risk: string;
      }>;
      disclaimer: string;
    }>(res);
  },

  async analyzeAdvisorInterview(answers: AdvisorAnswers) {
    const res = await fetch(`${API_BASE}/advisor/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(answers),
    });
    return handleJson<AdvisorAnalysisResult>(res);
  },

  async chat(payload: ChatApiRequest) {
    const res = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return handleJson<ChatApiResponse>(res);
  },
};
