import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DEMO_SCENARIOS } from '../src/data/demoScenarios.ts';
import { ensureTrainedModelArtifact } from '../src/ml/trainModel.ts';
import { LocalDatabase } from '../src/services/databaseService.ts';
import { calculateProfitability } from '../src/services/profitabilityService.ts';
import {
  InputValidationError,
  runRecommendationEngine,
} from '../src/services/recommendationService.ts';
import { fetchOpenMeteoWeather } from '../src/services/weatherService.ts';
import { runSeasonalOptimization } from '../src/services/seasonalOptimizationService.ts';
import { ADVISOR_DEMO_PROFILES } from '../src/data/advisorDemoProfiles.ts';
import { runAdvisorAnalysis } from '../src/services/advisorService.ts';
import { generateChatResponse } from '../src/services/chatService.ts';
import type { ChatSlotState } from '../src/types/chat.ts';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agrismart-test-'));
const csvPath = path.join(tmpDir, 'crop_dataset.csv');
const modelPath = path.join(tmpDir, 'model_artifact.json');
const dbPath = path.join(tmpDir, 'store.json');

const forest = ensureTrainedModelArtifact(csvPath, modelPath);

test('Random Forest model trains with stratified split and measurable accuracy', () => {
  assert.equal(forest.datasetRows, 1100);
  assert.equal(forest.trainRows + forest.testRows, 1100);
  assert.ok(forest.accuracy > 0.85, `Expected accuracy > 0.85, got ${forest.accuracy}`);
  assert.equal(forest.labels.length, 11);
  assert.equal(forest.confusionMatrix.length, 11);
});

test('Valid recommendation inputs return top 5 ranked crops with explainability', () => {
  const highRain = DEMO_SCENARIOS.find((s) => s.id === 'high-rainfall')!.input;
  const result = runRecommendationEngine(highRain, forest);

  assert.equal(result.mode, 'trained-model');
  assert.equal(result.recommendations.length, 5);
  assert.equal(result.recommendations[0].rank, 1);
  assert.equal(result.recommendations[0].cropId, 'rice');
  for (let i = 1; i < result.recommendations.length; i++) {
    assert.ok(
      result.recommendations[i - 1].suitabilityScore >=
        result.recommendations[i].suitabilityScore,
    );
  }
  assert.ok(result.recommendations[0].supportingFactors.length > 0);
});

test('Dry farming scenario adapts ranking away from high-water crops', () => {
  const dry = DEMO_SCENARIOS.find((s) => s.id === 'dry-farming')!.input;
  const result = runRecommendationEngine(dry, forest);

  assert.equal(result.recommendations.length, 5);
  assert.notEqual(result.recommendations[0].cropId, 'rice');
  assert.ok(['millet', 'chickpea', 'groundnut'].includes(result.recommendations[0].cropId));
});

test('Invalid or missing soil values raise InputValidationError with field messages', () => {
  assert.throws(
    () =>
      runRecommendationEngine(
        {
          country: 'India',
          state: 'Punjab',
          district: 'Ludhiana',
          nitrogen: -10,
          phosphorus: 40,
          potassium: 40,
          ph: 12.5,
          temperature: 20,
          humidity: 60,
          rainfall: 80,
        },
        forest,
      ),
    (err: unknown) => {
      assert.ok(err instanceof InputValidationError);
      assert.ok(err.fields.nitrogen);
      assert.ok(err.fields.ph);
      return true;
    },
  );
});

test('Profitability calculation computes production, revenue, net return, and break-even price', () => {
  const calc = calculateProfitability({
    cropId: 'wheat',
    cropName: 'Wheat',
    farmArea: 2,
    areaUnit: 'hectares',
    yieldPerUnitArea: 35,
    yieldUnit: 'quintal',
    sellingPricePerKg: 24,
    productionCostTotal: 70000,
    otherExpenses: 10000,
    priceSource: 'User-entered',
  });

  assert.equal(calc.estimatedProductionKg, 7000);
  assert.equal(calc.estimatedRevenueInr, 168000);
  assert.equal(calc.totalCostInr, 80000);
  assert.equal(calc.estimatedNetReturnInr, 88000);
  assert.equal(calc.breakEvenPricePerKg, 11.43);
});

test('Weather service falls back gracefully when Open-Meteo endpoint fails', async () => {
  const prevUrl = process.env.OPEN_METEO_FORECAST_URL;
  process.env.OPEN_METEO_FORECAST_URL = 'http://127.0.0.1:9/unreachable';
  try {
    const weather = await fetchOpenMeteoWeather({
      latitude: 28.61,
      longitude: 77.2,
      locationName: 'Test Farm',
    });
    assert.equal(weather.isFallback, true);
    assert.ok(weather.fallbackReason);
    assert.equal(weather.daily.length, 7);
  } finally {
    if (prevUrl) process.env.OPEN_METEO_FORECAST_URL = prevUrl;
    else delete process.env.OPEN_METEO_FORECAST_URL;
  }
});

test('Recommendation history saves, lists, and deletes entries', () => {
  const db = new LocalDatabase(dbPath);
  const moderate = DEMO_SCENARIOS.find((s) => s.id === 'moderate-fertile')!.input;
  const rec = runRecommendationEngine(moderate, forest);

  db.saveRecommendation(rec);
  const list1 = db.listHistory();
  assert.equal(list1.length, 1);
  assert.equal(list1[0].id, rec.id);

  const deleted = db.deleteHistory(rec.id);
  assert.equal(deleted, true);
  assert.equal(db.listHistory().length, 0);
});

test('Seasonal optimizer excludes high-water crops under rainfed low-water conditions', () => {
  const result = runSeasonalOptimization(
    {
      state: 'Rajasthan',
      district: 'Jodhpur',
      farmArea: 4,
      areaUnit: 'acres',
      nitrogen: 50,
      phosphorus: 38,
      potassium: 32,
      ph: 7.4,
      soilType: 'Sandy',
      irrigation: 'Rainfed only',
      waterAvailability: 'Low',
      targetSeason: 'All',
      referenceDate: '2026-07-05',
    },
    forest,
  );

  assert.ok(result.excludedCrops.some((c) => c.cropId === 'rice'));
  assert.ok(result.allSuitable.every((c) => c.waterRequirement !== 'High'));
  assert.ok(result.bestToGrowNow.openWindowCrops.length > 0);
});

test('Seasonal optimizer applies custom farmer price overrides and generates non-overlapping annual rotations', () => {
  const base = runSeasonalOptimization(
    {
      state: 'Punjab',
      district: 'Ludhiana',
      farmArea: 5,
      areaUnit: 'acres',
      nitrogen: 95,
      phosphorus: 52,
      potassium: 44,
      ph: 6.8,
      soilType: 'Loamy',
      irrigation: 'Full irrigation',
      waterAvailability: 'Moderate',
      targetSeason: 'All',
      referenceDate: '2026-11-10',
    },
    forest,
  );

  assert.equal(base.bestBySeason.length, 3);
  assert.ok(base.annualPlans.length > 0);
  for (const plan of base.annualPlans) {
    assert.equal(plan.turnaroundVerified, true);
    assert.ok(plan.totalOccupiedDays <= 335);
    const stepSum = plan.steps.reduce((acc, s) => acc + s.estimatedNetProfitInr, 0);
    assert.equal(plan.totalAnnualNetProfitInr, stepSum);
  }

  const custom = runSeasonalOptimization(
    {
      state: 'Punjab',
      district: 'Ludhiana',
      farmArea: 5,
      areaUnit: 'acres',
      nitrogen: 95,
      phosphorus: 52,
      potassium: 44,
      ph: 6.8,
      soilType: 'Loamy',
      irrigation: 'Full irrigation',
      waterAvailability: 'Moderate',
      targetSeason: 'Rabi',
      customPricesInrPerKg: { wheat: 32 },
    },
    forest,
  );
  const wheat = custom.allSuitable.find((c) => c.cropId === 'wheat' && c.season === 'Rabi');
  assert.ok(wheat);
  assert.equal(wheat.priceSource, 'Farmer-entered');
  assert.equal(wheat.sellingPriceInrPerKg, 32);
});

test('Conversational AI advisor handles all 3 demo profiles, unknown soil/pH uncertainty, preferred crop assessment, and Low/Expected/High scenarios', () => {
  // Profile 1: High rainfall & fertile soil
  const highRainDemo = ADVISOR_DEMO_PROFILES.find((p) => p.id === 'demo-high-rain-fertile')!;
  const res1 = runAdvisorAnalysis(highRainDemo.answers, forest);
  assert.ok(res1.topRecommendation);
  assert.equal(res1.uncertaintyLevel, 'Low');
  assert.ok(res1.topThreeComparison.length >= 1 && res1.topThreeComparison.length <= 3);
  assert.ok(res1.profitScenarios);
  assert.ok(
    res1.profitScenarios!.low.estimatedNetProfitInr <
      res1.profitScenarios!.expected.estimatedNetProfitInr &&
      res1.profitScenarios!.expected.estimatedNetProfitInr <
        res1.profitScenarios!.high.estimatedNetProfitInr,
  );

  // Profile 2: Dry soil & limited irrigation with unknown pH/NPK
  const dryDemo = ADVISOR_DEMO_PROFILES.find((p) => p.id === 'demo-dry-limited-water')!;
  const res2 = runAdvisorAnalysis(dryDemo.answers, forest);
  assert.equal(res2.uncertaintyLevel, 'Higher (estimated inputs)');
  assert.ok(res2.assumptionsUsed.some((a) => a.toLowerCase().includes('ph')));
  assert.ok(res2.assumptionsUsed.some((a) => a.toLowerCase().includes('nutrient')));
  assert.ok(res2.topRecommendation);
  assert.notEqual(res2.topRecommendation?.waterRequirement, 'High');

  // Profile 3: Irrigated farm with limited budget and preferred crop (wheat)
  const budgetDemo = ADVISOR_DEMO_PROFILES.find((p) => p.id === 'demo-irrigated-limited-budget')!;
  const res3 = runAdvisorAnalysis(budgetDemo.answers, forest);
  assert.ok(res3.preferredCropAssessment);
  assert.equal(res3.preferredCropAssessment?.cropId, 'wheat');
  assert.equal(res3.preferredCropAssessment?.suitable, true);
  assert.ok(res3.whySuitableForFarm.length >= 3);
});

test('AgriSmart chatbot handles multi-turn slot filling and excludes high-water crops on limited irrigation', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    let slots: ChatSlotState = {};
    const step1 = await generateChatResponse(
      { message: 'Which crop should I grow this season?', context: { collectedSlots: slots } },
      forest,
    );
    assert.equal(step1.collectedSlots.pendingQuestion, 'district');
    slots = step1.collectedSlots;

    const step2 = await generateChatResponse(
      { message: 'Pune', context: { collectedSlots: slots } },
      forest,
    );
    assert.equal(step2.collectedSlots.district, 'Pune');
    assert.equal(step2.collectedSlots.pendingQuestion, 'irrigation');
    slots = step2.collectedSlots;

    const step3 = await generateChatResponse(
      { message: 'limited irrigation', context: { collectedSlots: slots } },
      forest,
    );
    assert.equal(step3.collectedSlots.waterAvailability, 'Low');
    assert.equal(step3.collectedSlots.pendingQuestion, 'soil');
    slots = step3.collectedSlots;

    const step4 = await generateChatResponse(
      { message: 'black soil', context: { collectedSlots: slots } },
      forest,
    );
    assert.equal(step4.usedGemini, false);
    assert.equal(step4.collectedSlots.pendingQuestion, null);
    assert.ok(step4.cropCards.length > 0);
    assert.ok(step4.actions.length > 0);
    assert.ok(step4.cropCards.every((c) => c.cropId !== 'rice'));
  } finally {
    if (prevKey) process.env.GEMINI_API_KEY = prevKey;
  }
});

test('AgriSmart chatbot answers comparison, budget, data-source, and Hindi queries', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const cmp = await generateChatResponse({ message: 'Compare wheat and chickpea profit' }, forest);
    assert.equal(cmp.intent, 'compare_crops');
    assert.equal(cmp.cropCards.length, 2);
    assert.ok(/sample|estimate|not guaranteed/i.test(`${cmp.reply} ${cmp.dataSourceNote}`));

    const budget = await generateChatResponse({ message: 'What can I grow with a 10000 budget?' }, forest);
    assert.equal(budget.intent, 'budget');
    assert.ok(budget.actions.some((a) => a.route.startsWith('/profitability')));

    const source = await generateChatResponse({ message: 'Where do weather and price data come from?' }, forest);
    assert.equal(source.intent, 'platform');
    assert.ok(/Open-Meteo/i.test(source.reply));
    assert.ok(/Agmarknet|MSP/i.test(source.reply));

    const hindi = await generateChatResponse(
      { message: 'कम पानी में कौन सी फसल उगाएं?', language: 'hi' },
      forest,
    );
    assert.equal(hindi.language, 'hi');
    assert.ok(hindi.reply.length > 10);
    assert.ok(/[\u0900-\u097F]/.test(hindi.reply));
  } finally {
    if (prevKey) process.env.GEMINI_API_KEY = prevKey;
  }
});


