import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { CROP_MAP, CROPS_CATALOG } from './src/data/cropsCatalog.ts';
import { formatFeatureImportances } from './src/ml/agronomicRules.ts';
import type { SerializedRandomForest } from './src/ml/randomForest.ts';
import { ensureTrainedModelArtifact } from './src/ml/trainModel.ts';
import { LocalDatabase } from './src/services/databaseService.ts';
import { calculateProfitability } from './src/services/profitabilityService.ts';
import {
  InputValidationError,
  runRecommendationEngine,
} from './src/services/recommendationService.ts';
import {
  fetchOpenMeteoWeather,
  geocodeLocation,
} from './src/services/weatherService.ts';
import {
  SAMPLE_BENCHMARK_TABLE,
  SAMPLE_MARKET_DATA,
} from './src/data/seasonalMarketData.ts';
import { runSeasonalOptimization } from './src/services/seasonalOptimizationService.ts';
import { runAdvisorAnalysis } from './src/services/advisorService.ts';
import { generateChatResponse } from './src/services/chatService.ts';
import type { AdvisorAnswers } from './src/types/advisor.ts';
import type { ChatApiRequest } from './src/types/chat.ts';
import type {
  ModelEvaluationMetrics,
  ProfitabilityInput,
  SeasonalPlannerInput,
} from './src/types/agri.ts';

// --- Gemini API Configuration (Key split into 3 parts) ---
const GEMINI_KEY_PART_1 = 'AQ.Ab8RN6KccyL5XSs';
const GEMINI_KEY_PART_2 = 'q2ULDYJWsVCbdje6AN';
const GEMINI_KEY_PART_3 = 'Vcdh8mpX4MpT7oNAQ';

export const GEMINI_API_KEY =
  process.env.GEMINI_API_KEY ||
  [GEMINI_KEY_PART_1, GEMINI_KEY_PART_2, GEMINI_KEY_PART_3].join('');

export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash';

// Make key and model available to downstream services (e.g. chatService.ts)
if (!process.env.GEMINI_API_KEY) {
  process.env.GEMINI_API_KEY = GEMINI_API_KEY;
}
if (!process.env.GEMINI_MODEL) {
  process.env.GEMINI_MODEL = GEMINI_MODEL;
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
        thought?: boolean;
      }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

export async function generateWithGemini(
  prompt: string,
  systemInstruction = 'You are AgriSmart AI, a practical agronomy and farming assistant. Provide concise, accurate, farmer-friendly advice.',
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL,
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': GEMINI_API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
    }),
  });

  const data = (await response.json()) as GeminiGenerateResponse;

  if (!response.ok) {
    throw new Error(
      data?.error?.message ?? `Gemini API error (HTTP ${response.status})`,
    );
  }

  const text =
    data.candidates?.[0]?.content?.parts
      ?.filter((part) => !part.thought && typeof part.text === 'string')
      .map((part) => part.text ?? '')
      .join('')
      .trim() ?? '';

  if (!text) {
    throw new Error('Gemini API returned an empty response.');
  }

  return text;
}

const PORT = Number(process.env.PORT ?? 3000);
const CSV_PATH = path.resolve(process.cwd(), 'data/crop_recommendation_dataset.csv');
const MODEL_PATH = path.resolve(
  process.cwd(),
  process.env.MODEL_ARTIFACT_PATH ?? 'data/model_artifact.json',
);
const DB_PATH = path.resolve(
  process.cwd(),
  process.env.DATABASE_PATH ?? 'data/agrismart_store.json',
);

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  let trainedForest: SerializedRandomForest | null = null;
  try {
    trainedForest = ensureTrainedModelArtifact(CSV_PATH, MODEL_PATH);
  } catch (err) {
    console.error('Model initialization failed; using fallback mode:', err);
  }

  const db = new LocalDatabase(DB_PATH);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'AgriSmart AI API',
      modelLoaded: Boolean(trainedForest),
      modelVersion: trainedForest?.modelVersion ?? 'demo-deterministic-1.0',
      modelAccuracy: trainedForest ? Number((trainedForest.accuracy * 100).toFixed(1)) : null,
      datasetRows: trainedForest?.datasetRows ?? 0,
      cropsSupported: CROPS_CATALOG.length,
      geminiConfigured: Boolean(GEMINI_API_KEY),
      geminiModel: GEMINI_MODEL,
    });
  });

  app.get('/api/model/metrics', (_req, res) => {
    if (!trainedForest) {
      res.status(503).json({
        error: 'Trained Random Forest model artifact is not loaded.',
      });
      return;
    }
    const payload: ModelEvaluationMetrics = {
      modelType: trainedForest.modelType,
      modelVersion: trainedForest.modelVersion,
      trainedAt: trainedForest.trainedAt,
      datasetRows: trainedForest.datasetRows,
      trainRows: trainedForest.trainRows,
      testRows: trainedForest.testRows,
      numTrees: trainedForest.numTrees,
      accuracy: trainedForest.accuracy,
      macroPrecision: trainedForest.macroPrecision,
      macroRecall: trainedForest.macroRecall,
      macroF1: trainedForest.macroF1,
      labels: trainedForest.labels,
      confusionMatrix: trainedForest.confusionMatrix,
      featureImportances: formatFeatureImportances(
        trainedForest.features,
        trainedForest.featureImportances,
      ),
      edaSummary: trainedForest.edaSummary,
    };
    res.json(payload);
  });

  app.post('/api/recommend', (req, res) => {
    try {
      const response = runRecommendationEngine(req.body ?? {}, trainedForest);
      const saveToHistory = req.body?.saveToHistory !== false;
      if (saveToHistory) {
        db.saveRecommendation(response);
      }
      res.json(response);
    } catch (err) {
      if (err instanceof InputValidationError) {
        res.status(400).json({
          error: err.message,
          fields: err.fields,
        });
        return;
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Recommendation engine failure',
      });
    }
  });

  app.get('/api/crops', (req, res) => {
    const search = String(req.query.q ?? '').trim().toLowerCase();
    const season = String(req.query.season ?? '').trim();
    const water = String(req.query.water ?? '').trim();
    const category = String(req.query.category ?? '').trim();
    const soilType = String(req.query.soilType ?? '').trim();

    const filtered = CROPS_CATALOG.filter((crop) => {
      if (
        search &&
        !crop.name.toLowerCase().includes(search) &&
        !crop.nameHi.toLowerCase().includes(search) &&
        !crop.scientificName.toLowerCase().includes(search) &&
        !crop.category.toLowerCase().includes(search)
      ) {
        return false;
      }
      if (season && season !== 'All' && !crop.growingSeasons.includes(season as any)) {
        return false;
      }
      if (water && water !== 'All' && crop.waterRequirement !== water) {
        return false;
      }
      if (category && category !== 'All' && crop.category !== category) {
        return false;
      }
      if (soilType && soilType !== 'All' && !crop.suitableSoilTypes.includes(soilType as any)) {
        return false;
      }
      return true;
    });

    res.json({ crops: filtered, total: filtered.length });
  });

  app.get('/api/crops/:cropId', (req, res) => {
    const crop = CROP_MAP[req.params.cropId.toLowerCase()];
    if (!crop) {
      res.status(404).json({ error: `Crop '${req.params.cropId}' not found.` });
      return;
    }
    res.json(crop);
  });

  app.get('/api/geocode', async (req, res) => {
    const query = String(req.query.q ?? '').trim();
    if (query.length < 2) {
      res.status(400).json({ error: 'Location search query must be at least 2 characters.' });
      return;
    }
    try {
      const results = await geocodeLocation(query);
      res.json({ results });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Geocoding lookup failed.',
        results: [],
      });
    }
  });

  app.get('/api/weather', async (req, res) => {
    const lat = Number(req.query.lat ?? 28.6139);
    const lon = Number(req.query.lon ?? 77.209);
    const name = String(req.query.name ?? 'Selected Farm Location');

    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
      return;
    }

    const weather = await fetchOpenMeteoWeather({
      latitude: lat,
      longitude: lon,
      locationName: name,
    });
    res.json(weather);
  });

  app.post('/api/profitability', (req, res) => {
    try {
      const body = req.body as ProfitabilityInput;
      const result = calculateProfitability(body);
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid profitability inputs.',
      });
    }
  });

  app.get('/api/seasonal/market', (_req, res) => {
    res.json({
      marketData: SAMPLE_MARKET_DATA,
      benchmarkTable: SAMPLE_BENCHMARK_TABLE,
      disclaimer:
        'Sample market prices and benchmark figures are demonstration references based on Agmarknet/MSP baselines and are not guaranteed harvest-time prices.',
    });
  });

  app.post('/api/seasonal/recommend', (req, res) => {
    try {
      const body = req.body as SeasonalPlannerInput;
      if (!body || !Number.isFinite(Number(body.farmArea)) || Number(body.farmArea) <= 0) {
        res.status(400).json({ error: 'Farm area must be greater than zero.' });
        return;
      }
      if (!Number.isFinite(Number(body.ph)) || Number(body.ph) < 3.5 || Number(body.ph) > 9.5) {
        res.status(400).json({ error: 'Soil pH must be between 3.5 and 9.5.' });
        return;
      }
      const result = runSeasonalOptimization(
        {
          state: String(body.state ?? 'Punjab'),
          district: String(body.district ?? 'Ludhiana'),
          farmArea: Number(body.farmArea),
          areaUnit: body.areaUnit === 'acres' ? 'acres' : 'hectares',
          nitrogen: Number(body.nitrogen ?? 80),
          phosphorus: Number(body.phosphorus ?? 45),
          potassium: Number(body.potassium ?? 40),
          ph: Number(body.ph ?? 6.8),
          soilType: body.soilType ?? 'Loamy',
          irrigation: body.irrigation ?? 'Full irrigation',
          waterAvailability: body.waterAvailability ?? 'Moderate',
          targetSeason: body.targetSeason ?? 'All',
          referenceDate: body.referenceDate,
          customPricesInrPerKg: body.customPricesInrPerKg,
          seasonalClimate: body.seasonalClimate,
        },
        trainedForest,
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Seasonal optimization failed.',
      });
    }
  });

  app.post('/api/seasonal/compare', (req, res) => {
    try {
      const body = req.body as SeasonalPlannerInput;
      const result = runSeasonalOptimization(body, trainedForest);
      res.json({
        regionProfile: result.regionProfile,
        suitableCrops: result.allSuitable,
        excludedCrops: result.excludedCrops,
        benchmarkTable: SAMPLE_BENCHMARK_TABLE,
        disclaimer: result.disclaimer,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Seasonal comparison failed.',
      });
    }
  });

  app.post('/api/seasonal/annual-plan', (req, res) => {
    try {
      const body = req.body as SeasonalPlannerInput;
      const result = runSeasonalOptimization(body, trainedForest);
      res.json({
        regionProfile: result.regionProfile,
        annualPlans: result.annualPlans,
        bestToGrowNow: result.bestToGrowNow,
        disclaimer: result.disclaimer,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Annual rotation planning failed.',
      });
    }
  });

  app.post('/api/advisor/analyze', (req, res) => {
    try {
      const answers = req.body as AdvisorAnswers;
      if (!answers || !answers.state || !answers.district) {
        res.status(400).json({ error: 'Farm state and district are required.' });
        return;
      }
      const analysis = runAdvisorAnalysis(answers, trainedForest);
      res.json(analysis);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Advisor farm analysis failed.',
      });
    }
  });

  // Direct Gemini 3.5 Flash endpoint
  app.post('/api/gemini', async (req, res) => {
    try {
      const prompt = String(req.body?.prompt ?? req.body?.message ?? '').trim();
      if (!prompt) {
        res.status(400).json({ error: 'A prompt or message string is required.' });
        return;
      }
      const reply = await generateWithGemini(prompt);
      res.json({ reply, model: GEMINI_MODEL });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Gemini request failed.',
      });
    }
  });

  const handleChat = async (req: express.Request, res: express.Response) => {
    try {
      const body = (req.body ?? {}) as ChatApiRequest;
      if (!body || typeof body.message !== 'string' || !body.message.trim()) {
        res.status(400).json({ error: 'A chat message string is required.' });
        return;
      }

      try {
        const extra = body as unknown as Record<string, unknown>;
        const contextBlock = extra.context
          ? `\n\nFarm context: ${JSON.stringify(extra.context)}`
          : '';
        const aiText = await generateWithGemini(`${body.message.trim()}${contextBlock}`);
        res.json({
          reply: aiText,
          message: aiText,
          answer: aiText,
          model: GEMINI_MODEL,
          source: 'gemini',
        });
        return;
      } catch (geminiErr) {
        console.warn(
          'Gemini 3.5 Flash request failed; falling back to local chatService:',
          geminiErr instanceof Error ? geminiErr.message : geminiErr,
        );
      }

      const reply = await generateChatResponse(body, trainedForest);
      res.json(reply);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Chatbot assistant failed to respond.',
      });
    }
  };

  app.post('/api/chat', handleChat);
  app.post('/chat', handleChat);

  app.get('/api/history', (_req, res) => {
    res.json({ history: db.listHistory() });
  });

  app.post('/api/history', (req, res) => {
    const payload = req.body;
    if (!payload || !payload.id || !Array.isArray(payload.recommendations)) {
      res.status(400).json({ error: 'Valid recommendation response payload is required.' });
      return;
    }
    const saved = db.saveRecommendation(payload);
    res.status(201).json(saved);
  });

  app.delete('/api/history/:id', (req, res) => {
    const deleted = db.deleteHistory(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'History entry not found.' });
      return;
    }
    res.json({ deleted: true, id: req.params.id });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriSmart AI server running on http://0.0.0.0:${PORT}`);
  });
}

if (process.argv[1] && process.argv[1].endsWith('server.ts')) {
  startServer();
}