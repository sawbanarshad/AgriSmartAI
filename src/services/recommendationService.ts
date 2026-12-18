import crypto from 'crypto';
import { CROP_MAP, CROPS_CATALOG } from '../data/cropsCatalog.ts';
import {
  evaluateCropWithAgronomicRules,
  formatFeatureImportances,
} from '../ml/agronomicRules.ts';
import {
  type SerializedRandomForest,
  predictForestProbabilities,
} from '../ml/randomForest.ts';
import type {
  RecommendationInput,
  RecommendationResponse,
} from '../types/agri.ts';

export class InputValidationError extends Error {
  fields: Record<string, string>;
  constructor(message: string, fields: Record<string, string>) {
    super(message);
    this.name = 'InputValidationError';
    this.fields = fields;
  }
}

export function validateRecommendationInput(
  raw: Partial<RecommendationInput>,
): RecommendationInput {
  const errors: Record<string, string> = {};

  const num = (v: unknown, name: string, min: number, max: number): number => {
    const parsed = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(parsed)) {
      errors[name] = `${name} must be a valid number.`;
      return 0;
    }
    if (parsed < min || parsed > max) {
      errors[name] = `${name} must be between ${min} and ${max}.`;
    }
    return parsed;
  };

  const nitrogen = num(raw.nitrogen, 'nitrogen', 0, 250);
  const phosphorus = num(raw.phosphorus, 'phosphorus', 0, 250);
  const potassium = num(raw.potassium, 'potassium', 0, 300);
  const ph = num(raw.ph, 'ph', 3.5, 9.5);
  const temperature = num(raw.temperature, 'temperature', -5, 55);
  const humidity = num(raw.humidity, 'humidity', 5, 100);
  const rainfall = num(raw.rainfall, 'rainfall', 0, 1500);
  const farmArea = num(raw.farmArea ?? 1, 'farmArea', 0.05, 50000);

  if (!raw.country || !String(raw.country).trim()) {
    errors.country = 'Country is required.';
  }
  if (!raw.state || !String(raw.state).trim()) {
    errors.state = 'State or region is required.';
  }
  if (!raw.district || !String(raw.district).trim()) {
    errors.district = 'District or city is required.';
  }

  const validSeasons = ['Kharif', 'Rabi', 'Zaid', 'Year-round'];
  const season = validSeasons.includes(String(raw.season))
    ? (raw.season as RecommendationInput['season'])
    : 'Kharif';

  const validSoils = ['Loamy', 'Sandy', 'Clay', 'Silty', 'Sandy loam', 'Other or unknown'];
  const soilType = validSoils.includes(String(raw.soilType))
    ? (raw.soilType as RecommendationInput['soilType'])
    : 'Other or unknown';

  const validIrrigation = ['Full irrigation', 'Supplemental irrigation', 'Rainfed only'];
  const irrigation = validIrrigation.includes(String(raw.irrigation))
    ? (raw.irrigation as RecommendationInput['irrigation'])
    : 'Supplemental irrigation';

  const validWater = ['High', 'Moderate', 'Low'];
  const waterAvailability = validWater.includes(String(raw.waterAvailability))
    ? (raw.waterAvailability as RecommendationInput['waterAvailability'])
    : 'Moderate';

  if (Object.keys(errors).length > 0) {
    throw new InputValidationError(
      'Please correct the highlighted farm and soil input fields.',
      errors,
    );
  }

  return {
    country: String(raw.country).trim(),
    state: String(raw.state).trim(),
    district: String(raw.district).trim(),
    latitude:
      raw.latitude !== undefined && raw.latitude !== null && Number.isFinite(Number(raw.latitude))
        ? Number(raw.latitude)
        : null,
    longitude:
      raw.longitude !== undefined && raw.longitude !== null && Number.isFinite(Number(raw.longitude))
        ? Number(raw.longitude)
        : null,
    season,
    farmArea,
    areaUnit: raw.areaUnit === 'acres' ? 'acres' : 'hectares',
    nitrogen,
    phosphorus,
    potassium,
    ph,
    soilType,
    soilMoisture:
      raw.soilMoisture !== undefined &&
      raw.soilMoisture !== null &&
      String(raw.soilMoisture) !== '' &&
      Number.isFinite(Number(raw.soilMoisture))
        ? Number(raw.soilMoisture)
        : null,
    soilDataSource:
      raw.soilDataSource === 'Laboratory soil test'
        ? 'Laboratory soil test'
        : 'Field estimate / demo',
    temperature,
    humidity,
    rainfall,
    rainfallPeriod:
      raw.rainfallPeriod === 'Annualized estimate (mm)'
        ? 'Annualized estimate (mm)'
        : 'Seasonal total (mm)',
    irrigation,
    waterAvailability,
    previousCrop: raw.previousCrop ? String(raw.previousCrop).trim() : '',
    demoScenarioId: raw.demoScenarioId ?? null,
  };
}

function deterministicFallbackProbabilities(input: RecommendationInput) {
  return CROPS_CATALOG.map((crop) => {
    const phMid = (crop.preferredPhMin + crop.preferredPhMax) / 2;
    const tMid = (crop.preferredTempMin + crop.preferredTempMax) / 2;
    const rMid = (crop.preferredRainfallMin + crop.preferredRainfallMax) / 2;
    const hMid = (crop.preferredHumidityMin + crop.preferredHumidityMax) / 2;

    const dist =
      Math.abs(input.ph - phMid) / 1.5 +
      Math.abs(input.temperature - tMid) / 8 +
      Math.abs(input.rainfall - rMid) / 80 +
      Math.abs(input.humidity - hMid) / 25;

    return {
      label: crop.id,
      rawWeight: Math.exp(-dist),
    };
  });
}

export function runRecommendationEngine(
  rawInput: Partial<RecommendationInput>,
  forest: SerializedRandomForest | null,
): RecommendationResponse {
  const input = validateRecommendationInput(rawInput);

  let mode: RecommendationResponse['mode'] = 'trained-model';
  let probPairs: Array<{ label: string; probability: number }>;

  if (forest && forest.trees.length > 0) {
    const features = [
      input.nitrogen,
      input.phosphorus,
      input.potassium,
      input.temperature,
      input.humidity,
      input.ph,
      input.rainfall,
    ];
    probPairs = predictForestProbabilities(forest, features);
  } else {
    mode = 'demonstration-fallback';
    const raw = deterministicFallbackProbabilities(input);
    const sum = raw.reduce((acc, r) => acc + r.rawWeight, 0) || 1;
    probPairs = raw.map((r) => ({ label: r.label, probability: r.rawWeight / sum }));
  }

  const evaluated = probPairs
    .filter((p) => Boolean(CROP_MAP[p.label]))
    .map((p) => evaluateCropWithAgronomicRules(p.label, p.probability, input))
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore || b.mlProbability - a.mlProbability)
    .slice(0, 5)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const featureImportances = forest
    ? formatFeatureImportances(forest.features, forest.featureImportances)
    : [
        { feature: 'rainfall', label: 'Seasonal Rainfall (mm)', importance: 24.0 },
        { feature: 'humidity', label: 'Relative Humidity (%)', importance: 18.5 },
        { feature: 'K', label: 'Potassium (kg/ha)', importance: 15.0 },
        { feature: 'P', label: 'Phosphorus (kg/ha)', importance: 14.0 },
        { feature: 'N', label: 'Nitrogen (kg/ha)', importance: 12.5 },
        { feature: 'temperature', label: 'Temperature (°C)', importance: 10.0 },
        { feature: 'ph', label: 'Soil pH', importance: 6.0 },
      ];

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    mode,
    modelVersion: forest ? forest.modelVersion : 'demo-deterministic-1.0',
    modelAccuracy: forest ? Number((forest.accuracy * 100).toFixed(1)) : 0,
    input,
    recommendations: evaluated,
    featureImportances,
    limitationsNote:
      'Random Forest class probabilities reflect statistical similarity to the 7-feature agricultural dataset (N, P, K, temperature, humidity, pH, rainfall) and do not guarantee yield. Season, soil texture, and irrigation checks are applied transparently via documented agronomic rules.',
  };
}
