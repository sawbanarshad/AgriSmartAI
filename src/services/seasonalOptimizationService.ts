import { CROP_MAP } from '../data/cropsCatalog.ts';
import {
  CROP_SEASON_PROFILES,
  DEFAULT_SEASONAL_CLIMATE,
  MARKET_MAP,
  SAMPLE_MARKET_DATA,
  resolveRegionWindow,
} from '../data/seasonalMarketData.ts';
import { evaluateCropWithAgronomicRules } from '../ml/agronomicRules.ts';
import {
  type SerializedRandomForest,
  predictForestProbabilities,
} from '../ml/randomForest.ts';
import type {
  AnnualRotationCropStep,
  AnnualRotationPlan,
  BestBySeasonCard,
  BestToGrowNowResult,
  RecommendationInput,
  RiskLevel,
  SeasonalCropEvaluation,
  SeasonalOptimizationResponse,
  SeasonalPlannerInput,
} from '../types/agri.ts';

const SEASONS: Array<'Kharif' | 'Rabi' | 'Zaid'> = ['Kharif', 'Rabi', 'Zaid'];

function getDayOfYear(dateStr?: string): { doy: number; isoDate: string } {
  const d = dateStr ? new Date(dateStr) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  const start = new Date(valid.getFullYear(), 0, 0);
  const diff = valid.getTime() - start.getTime();
  const doy = Math.max(1, Math.min(365, Math.floor(diff / 86400000)));
  return { doy, isoDate: valid.toISOString().slice(0, 10) };
}

function daysUntilWindowStart(doy: number, startDoy: number): number {
  if (startDoy >= doy) return startDoy - doy;
  return 365 - doy + startDoy;
}

function computeRiskLevel(
  baseRisk: RiskLevel,
  suitabilityScore: number,
  waterReq: 'High' | 'Moderate' | 'Low',
  irrigation: SeasonalPlannerInput['irrigation'],
  waterAvailability: SeasonalPlannerInput['waterAvailability'],
  priceVolatilityPct: number,
): RiskLevel {
  let riskScore = baseRisk === 'Low' ? 1 : baseRisk === 'Medium' ? 2 : 3;

  if (suitabilityScore < 58) riskScore += 1;
  if (waterReq === 'High' && irrigation !== 'Full irrigation') riskScore += 1;
  if (waterReq === 'Moderate' && waterAvailability === 'Low') riskScore += 1;
  if (priceVolatilityPct >= 18) riskScore += 0.5;
  if (suitabilityScore >= 78 && waterReq === 'Low') riskScore -= 0.5;

  if (riskScore <= 1.5) return 'Low';
  if (riskScore <= 2.6) return 'Medium';
  return 'High';
}

function riskPenalty(risk: RiskLevel): number {
  if (risk === 'Low') return 0;
  if (risk === 'Medium') return 8;
  return 18;
}

export function runSeasonalOptimization(
  input: SeasonalPlannerInput,
  forest: SerializedRandomForest | null,
): SeasonalOptimizationResponse {
  const regionProfile = resolveRegionWindow(input.state || '');
  const { doy, isoDate } = getDayOfYear(input.referenceDate);

  const areaInHectares =
    input.areaUnit === 'acres' ? input.farmArea * 0.404686 : input.farmArea;
  const areaInAcres =
    input.areaUnit === 'acres' ? input.farmArea : input.farmArea * 2.47105;

  const evaluations: SeasonalCropEvaluation[] = [];

  for (const profile of CROP_SEASON_PROFILES) {
    const crop = CROP_MAP[profile.cropId];
    const market = MARKET_MAP[profile.cropId];
    if (!crop || !market) continue;

    const climate =
      input.seasonalClimate?.[profile.season] ?? DEFAULT_SEASONAL_CLIMATE[profile.season];

    const recInput: RecommendationInput = {
      country: 'India',
      state: input.state || 'Punjab',
      district: input.district || 'Selected District',
      season: profile.season,
      farmArea: input.farmArea,
      areaUnit: input.areaUnit,
      nitrogen: input.nitrogen,
      phosphorus: input.phosphorus,
      potassium: input.potassium,
      ph: input.ph,
      soilType: input.soilType,
      soilDataSource: 'Field estimate / demo',
      temperature: climate.temperature,
      humidity: climate.humidity,
      rainfall: climate.rainfall,
      rainfallPeriod: 'Seasonal total (mm)',
      irrigation: input.irrigation,
      waterAvailability: input.waterAvailability,
    };

    let mlProb = 0.25;
    if (forest && forest.trees.length > 0) {
      const probs = predictForestProbabilities(forest, [
        input.nitrogen,
        input.phosphorus,
        input.potassium,
        climate.temperature,
        climate.humidity,
        input.ph,
        climate.rainfall,
      ]);
      const match = probs.find((p) => p.label === crop.id);
      mlProb = match ? match.probability : 0.05;
    }

    const agronomic = evaluateCropWithAgronomicRules(crop.id, mlProb, recInput);

    // Check strict exclusion criteria (unsuitable crops must be excluded even if nominal profit is high)
    let excluded = false;
    let exclusionReason: string | undefined;

    if (input.ph < crop.preferredPhMin - 0.8 || input.ph > crop.preferredPhMax + 0.8) {
      excluded = true;
      exclusionReason = `Soil pH (${input.ph.toFixed(1)}) is outside the viable range (${crop.preferredPhMin}–${crop.preferredPhMax}) for ${crop.name}.`;
    } else if (
      crop.waterRequirement === 'High' &&
      input.waterAvailability === 'Low'
    ) {
      excluded = true;
      exclusionReason = `${crop.name} has high water demand (${crop.waterRequirementMm}), which is unsuitable under low water availability.`;
    } else if (
      crop.waterRequirement === 'High' &&
      input.irrigation === 'Rainfed only' &&
      climate.rainfall < 140
    ) {
      excluded = true;
      exclusionReason = `${crop.name} requires dependable irrigation when seasonal rainfall (${climate.rainfall} mm) is below 140 mm.`;
    } else if (
      profile.season === 'Zaid' &&
      input.irrigation === 'Rainfed only'
    ) {
      excluded = true;
      exclusionReason = `Zaid summer cultivation of ${crop.name} requires supplemental or full irrigation.`;
    } else if (agronomic.suitabilityScore < 42) {
      excluded = true;
      exclusionReason = `Overall agronomic suitability (${agronomic.suitabilityScore}/100) is too low for ${profile.season} conditions here.`;
    }

    // Yield and financial formulas
    const yieldFactor =
      agronomic.suitabilityScore >= 75
        ? 1.0
        : agronomic.suitabilityScore >= 58
          ? 0.9
          : 0.78;
    const expectedYieldKgPerHa = crop.referenceYieldKgPerHa * yieldFactor;
    const expectedYieldKgPerUnit = Number(
      (
        input.areaUnit === 'acres'
          ? expectedYieldKgPerHa * 0.404686
          : expectedYieldKgPerHa
      ).toFixed(1),
    );
    const expectedProductionKg = Number(
      (expectedYieldKgPerUnit * input.farmArea).toFixed(1),
    );

    const customPrice = input.customPricesInrPerKg?.[crop.id];
    const hasCustomPrice =
      customPrice !== undefined && Number.isFinite(customPrice) && customPrice > 0;
    const sellingPriceInrPerKg = hasCustomPrice
      ? Number(customPrice.toFixed(2))
      : market.recentPriceInrPerKg;

    const totalProductionCostInr = Math.round(crop.sampleCostInrPerHa * areaInHectares);
    const estimatedRevenueInr = Math.round(
      expectedYieldKgPerUnit * input.farmArea * sellingPriceInrPerKg,
    );
    const estimatedNetProfitInr = estimatedRevenueInr - totalProductionCostInr;
    const breakEvenPriceInrPerKg =
      expectedProductionKg > 0
        ? Number((totalProductionCostInr / expectedProductionKg).toFixed(2))
        : 0;

    const profitPerAcreInr = Math.round(estimatedNetProfitInr / Math.max(0.01, areaInAcres));
    const profitPerHectareInr = Math.round(
      estimatedNetProfitInr / Math.max(0.01, areaInHectares),
    );

    const riskLevel = computeRiskLevel(
      profile.baseRisk,
      agronomic.suitabilityScore,
      crop.waterRequirement,
      input.irrigation,
      input.waterAvailability,
      profile.priceVolatilityPct,
    );

    // Composite optimization score balances profit/acre, suitability, water efficiency, and risk
    const normalizedProfit = Math.max(0, Math.min(100, (profitPerAcreInr / 42000) * 100));
    const waterBonus =
      crop.waterRequirement === 'Low' ? 8 : crop.waterRequirement === 'Moderate' ? 4 : 0;
    const optimizationCompositeScore = Number(
      Math.max(
        1,
        normalizedProfit * 0.45 +
          agronomic.suitabilityScore * 0.45 +
          waterBonus -
          riskPenalty(riskLevel),
      ).toFixed(1),
    );

    const isPlantingOpenNow =
      doy >= profile.plantingStartDayOfYear && doy <= profile.plantingEndDayOfYear;
    const daysRemainingInWindow = isPlantingOpenNow
      ? profile.plantingEndDayOfYear - doy
      : 0;

    evaluations.push({
      cropId: crop.id,
      cropName: crop.name,
      cropNameHi: crop.nameHi,
      category: crop.category,
      season: profile.season,
      suitabilityScore: agronomic.suitabilityScore,
      mlProbability: agronomic.mlProbability,
      waterRequirement: crop.waterRequirement,
      durationDays: profile.durationDays,
      plantingWindow: profile.plantingWindowLabel,
      harvestWindow: profile.harvestWindowLabel,
      plantingStartDayOfYear: profile.plantingStartDayOfYear,
      plantingEndDayOfYear: profile.plantingEndDayOfYear,
      sowingMonths: profile.sowingMonths,
      growingMonths: profile.growingMonths,
      harvestMonths: profile.harvestMonths,
      isPlantingOpenNow,
      daysRemainingInWindow,
      expectedYieldKgPerUnit,
      expectedProductionKg,
      sellingPriceInrPerKg,
      priceSource: hasCustomPrice ? 'Farmer-entered' : 'Sample market reference',
      marketLocation: market.marketLocation,
      harvestPriceRangeInrPerKg: [
        market.harvestForecastMinInrPerKg,
        market.harvestForecastMaxInrPerKg,
      ],
      totalProductionCostInr,
      estimatedRevenueInr,
      estimatedNetProfitInr,
      breakEvenPriceInrPerKg,
      profitPerAcreInr,
      profitPerHectareInr,
      riskLevel,
      optimizationCompositeScore,
      excluded,
      exclusionReason,
      whyThisCrop: {
        seasonFit: `${crop.name} fits the ${profile.season} cycle (${profile.plantingWindowLabel} sowing, ${profile.durationDays}-day duration, harvest ${profile.harvestWindowLabel}).`,
        soilClimateFit: `${agronomic.soilCompatibility.detail} ${agronomic.temperatureCompatibility.detail}`,
        profitDrivers: `Expected ${expectedProductionKg.toLocaleString()} kg across ${input.farmArea} ${input.areaUnit} at ₹${sellingPriceInrPerKg}/kg (${hasCustomPrice ? 'farmer price' : 'sample mandi reference'}) yields ₹${estimatedRevenueInr.toLocaleString()} gross revenue against ₹${totalProductionCostInr.toLocaleString()} estimated cost (break-even ₹${breakEvenPriceInrPerKg}/kg).`,
        marketWeatherRisks: `Harvest price forecast ranges ₹${market.harvestForecastMinInrPerKg}–₹${market.harvestForecastMaxInrPerKg}/kg (±${profile.priceVolatilityPct}% typical seasonal volatility). ${profile.weatherRiskNote}`,
        stableAlternatives: '',
      },
    });
  }

  const allSuitable = evaluations
    .filter((e) => !e.excluded)
    .sort((a, b) => b.optimizationCompositeScore - a.optimizationCompositeScore);

  const excludedCrops = evaluations.filter((e) => e.excluded);

  // Populate stable alternatives text using actual eligible crops
  for (const item of allSuitable) {
    const sameSeasonStable = allSuitable.filter(
      (other) =>
        other.season === item.season &&
        other.cropId !== item.cropId &&
        (other.riskLevel === 'Low' || other.waterRequirement === 'Low'),
    );
    item.whyThisCrop.stableAlternatives =
      sameSeasonStable.length > 0
        ? `Lower-risk or lower-water alternatives in ${item.season}: ${sameSeasonStable
            .slice(0, 2)
            .map(
              (a) =>
                `${a.cropName} (Risk: ${a.riskLevel}, Water: ${a.waterRequirement}, Est. ₹${a.profitPerAcreInr.toLocaleString()}/acre)`,
            )
            .join('; ')}.`
        : `No lower-risk alternative cleared suitability checks in ${item.season}; consider diversifying acreage across seasons.`;
  }

  // Best by Season cards
  const bestBySeason: BestBySeasonCard[] = SEASONS.map((season) => {
    const seasonCrops = allSuitable
      .filter((c) => c.season === season)
      .sort((a, b) => b.optimizationCompositeScore - a.optimizationCompositeScore);

    const bestProfitCrop =
      [...seasonCrops].sort((a, b) => b.estimatedNetProfitInr - a.estimatedNetProfitInr)[0] ??
      null;

    const regionalSowingNote =
      season === 'Kharif'
        ? regionProfile.kharifSowing
        : season === 'Rabi'
          ? regionProfile.rabiSowing
          : regionProfile.zaidSowing;

    const seasonDescription =
      season === 'Kharif'
        ? 'Monsoon cropping season aligned with southwest rainfall onset.'
        : season === 'Rabi'
          ? 'Cool winter season relying on residual moisture and scheduled irrigation.'
          : 'Short summer window between Rabi harvest and monsoon onset.';

    return {
      season,
      seasonDescription,
      regionalSowingNote,
      topCrops: seasonCrops.slice(0, 3),
      bestProfitCrop,
    };
  });

  // Best Crop to Grow Now
  const openWindowCrops = allSuitable
    .filter((c) => c.isPlantingOpenNow)
    .sort((a, b) => b.optimizationCompositeScore - a.optimizationCompositeScore);

  const upcomingWindowCrops = allSuitable
    .filter((c) => !c.isPlantingOpenNow)
    .sort(
      (a, b) =>
        daysUntilWindowStart(doy, a.plantingStartDayOfYear) -
        daysUntilWindowStart(doy, b.plantingStartDayOfYear),
    )
    .slice(0, 3);

  const recommendedNow = openWindowCrops[0] ?? upcomingWindowCrops[0] ?? null;

  const currentSeasonPhase =
    doy >= 150 && doy <= 220
      ? 'Kharif Sowing Window Active'
      : doy >= 285 && doy <= 355
        ? 'Rabi Sowing Window Active'
        : doy >= 45 && doy <= 115
          ? 'Zaid Sowing Window Active'
          : 'Inter-Season Preparation Window';

  const bestToGrowNow: BestToGrowNowResult = {
    referenceDate: isoDate,
    currentSeasonPhase,
    openWindowCrops: openWindowCrops.slice(0, 4),
    upcomingWindowCrops,
    recommendedNow,
    advisory:
      openWindowCrops.length > 0
        ? `As of ${isoDate}, ${openWindowCrops[0].cropName} (${openWindowCrops[0].season}) has an active planting window with ${openWindowCrops[0].daysRemainingInWindow} days remaining (${openWindowCrops[0].plantingWindow}).`
        : upcomingWindowCrops.length > 0
          ? `As of ${isoDate}, major sowing windows are currently closed; prepare land for ${upcomingWindowCrops[0].cropName} (${upcomingWindowCrops[0].season}, opens ${upcomingWindowCrops[0].plantingWindow}).`
          : 'No suitable planting windows match the current constraints; review irrigation or soil inputs.',
  };

  // Scope winners to targetSeason if selected (else across all seasons)
  const pool =
    input.targetSeason && input.targetSeason !== 'All'
      ? allSuitable.filter((c) => c.season === input.targetSeason)
      : allSuitable;

  const highestProfit =
    [...pool].sort((a, b) => b.estimatedNetProfitInr - a.estimatedNetProfitInr)[0] ?? null;
  const bestBalanced =
    [...pool].sort((a, b) => b.optimizationCompositeScore - a.optimizationCompositeScore)[0] ??
    null;
  const lowestWater =
    [...pool].sort((a, b) => {
      const wRank = (w: string) => (w === 'Low' ? 0 : w === 'Moderate' ? 1 : 2);
      return (
        wRank(a.waterRequirement) - wRank(b.waterRequirement) ||
        b.estimatedNetProfitInr - a.estimatedNetProfitInr
      );
    })[0] ?? null;

  const annualPlans = generateAnnualRotationPlans(allSuitable, areaInAcres, input);

  return {
    generatedAt: new Date().toISOString(),
    regionProfile,
    input,
    bestBySeason,
    bestToGrowNow,
    allSuitable,
    excludedCrops,
    categoryWinners: {
      highestProfit,
      bestBalanced,
      lowestWater,
    },
    annualPlans,
    marketData: SAMPLE_MARKET_DATA,
    disclaimer:
      'Estimates are not guaranteed earnings. Actual farm returns depend on seasonal weather variability, pest pressure, realized crop yields, input costs, and local mandi prices.',
  };
}

function toStep(c: SeasonalCropEvaluation): AnnualRotationCropStep {
  return {
    season: c.season,
    cropId: c.cropId,
    cropName: c.cropName,
    plantingWindow: c.plantingWindow,
    harvestWindow: c.harvestWindow,
    sowingMonths: c.sowingMonths,
    growingMonths: c.growingMonths,
    harvestMonths: c.harvestMonths,
    durationDays: c.durationDays,
    waterRequirement: c.waterRequirement,
    suitabilityScore: c.suitabilityScore,
    estimatedNetProfitInr: c.estimatedNetProfitInr,
    riskLevel: c.riskLevel,
  };
}

export function generateAnnualRotationPlans(
  suitableCrops: SeasonalCropEvaluation[],
  areaInAcres: number,
  input: SeasonalPlannerInput,
): AnnualRotationPlan[] {
  const kharifList = suitableCrops.filter((c) => c.season === 'Kharif').slice(0, 4);
  const rabiList = suitableCrops.filter((c) => c.season === 'Rabi').slice(0, 4);
  const zaidList = suitableCrops.filter((c) => c.season === 'Zaid').slice(0, 3);

  const plans: AnnualRotationPlan[] = [];
  const seenKeys = new Set<string>();

  const legumes = new Set(['chickpea', 'soybean', 'lentil', 'groundnut']);

  // 1. 2-crop sequences (Kharif -> Rabi)
  for (const k of kharifList) {
    const kharifHarvestDoy = k.plantingStartDayOfYear + k.durationDays;
    for (const r of rabiList) {
      // Avoid repeating identical crop back-to-back
      if (k.cropId === r.cropId) continue;
      // Ensure Rabi sowing window allows >= 10 days after Kharif harvest
      if (r.plantingEndDayOfYear < kharifHarvestDoy + 10) continue;

      const totalOccupiedDays = k.durationDays + r.durationDays;
      if (totalOccupiedDays > 335) continue;

      if (
        input.waterAvailability === 'Low' &&
        (k.waterRequirement === 'High' || r.waterRequirement === 'High')
      ) {
        continue;
      }

      const key = `${k.cropId}-${r.cropId}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const totalProfit = k.estimatedNetProfitInr + r.estimatedNetProfitInr;
      const hasLegume = legumes.has(k.cropId) || legumes.has(r.cropId);

      const overallRisk: RiskLevel =
        k.riskLevel === 'High' || r.riskLevel === 'High'
          ? 'High'
          : k.riskLevel === 'Low' && r.riskLevel === 'Low'
            ? 'Low'
            : 'Medium';

      plans.push({
        id: `plan-${key}`,
        title: `${k.cropName} (Kharif) → ${r.cropName} (Rabi)`,
        steps: [toStep(k), toStep(r)],
        totalAnnualNetProfitInr: totalProfit,
        totalProfitPerAcreInr: Math.round(totalProfit / Math.max(0.01, areaInAcres)),
        overallRisk,
        waterBalanceNote:
          k.waterRequirement === 'High' || r.waterRequirement === 'High'
            ? 'High monsoon/winter water demand; relies on dependable irrigation.'
            : 'Balanced seasonal water usage compatible with moderate or supplemental irrigation.',
        rotationBenefitNote: hasLegume
          ? 'Includes a nitrogen-fixing legume crop that supports soil fertility for the following season.'
          : 'Non-overlapping two-crop rotation with adequate field turnaround between harvest and next sowing.',
        totalOccupiedDays,
        turnaroundVerified: true,
      });
    }
  }

  // 2. 3-crop intensive sequences (Kharif -> Rabi -> Zaid) where water & dates allow
  if (input.irrigation !== 'Rainfed only' && input.waterAvailability !== 'Low') {
    for (const k of kharifList) {
      const kharifHarvestDoy = k.plantingStartDayOfYear + k.durationDays;
      for (const r of rabiList) {
        if (k.cropId === r.cropId) continue;
        if (r.plantingEndDayOfYear < kharifHarvestDoy + 10) continue;

        const rabiStartDoy = Math.max(r.plantingStartDayOfYear, kharifHarvestDoy + 10);
        const rabiHarvestDoy = (rabiStartDoy + r.durationDays) % 365;

        for (const z of zaidList) {
          if (z.cropId === r.cropId || z.cropId === k.cropId) continue;
          // Rabi must finish at least 10 days before Zaid latest sowing
          if (rabiHarvestDoy > z.plantingEndDayOfYear - 10) continue;

          const zaidStartDoy = Math.max(z.plantingStartDayOfYear, rabiHarvestDoy + 10);
          const zaidHarvestDoy = zaidStartDoy + z.durationDays;
          // Zaid must finish at least 10 days before Kharif starts
          if (zaidHarvestDoy > k.plantingStartDayOfYear - 10) continue;

          const totalOccupiedDays = k.durationDays + r.durationDays + z.durationDays;
          if (totalOccupiedDays > 335) continue;

          const key = `${k.cropId}-${r.cropId}-${z.cropId}`;
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);

          const totalProfit =
            k.estimatedNetProfitInr + r.estimatedNetProfitInr + z.estimatedNetProfitInr;

          plans.push({
            id: `plan-${key}`,
            title: `${k.cropName} (Kharif) → ${r.cropName} (Rabi) → ${z.cropName} (Zaid)`,
            steps: [toStep(k), toStep(r), toStep(z)],
            totalAnnualNetProfitInr: totalProfit,
            totalProfitPerAcreInr: Math.round(totalProfit / Math.max(0.01, areaInAcres)),
            overallRisk:
              k.riskLevel === 'High' || r.riskLevel === 'High' || z.riskLevel === 'High'
                ? 'High'
                : 'Medium',
            waterBalanceNote:
              '3-crop annual sequence requires assured irrigation during Rabi and Zaid summer months.',
            rotationBenefitNote:
              legumes.has(k.cropId) || legumes.has(r.cropId) || legumes.has(z.cropId)
                ? 'Full-year non-overlapping rotation incorporating a legume phase to help maintain soil nitrogen.'
                : 'Intensive 3-crop rotation verified for >=10-day field turnaround between each harvest and sowing.',
            totalOccupiedDays,
            turnaroundVerified: true,
          });
        }
      }
    }
  }

  return plans
    .sort((a, b) => b.totalAnnualNetProfitInr - a.totalAnnualNetProfitInr)
    .slice(0, 6);
}
