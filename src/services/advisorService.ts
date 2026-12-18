import crypto from 'crypto';
import { CROP_MAP } from '../data/cropsCatalog.ts';
import { MARKET_MAP } from '../data/seasonalMarketData.ts';
import type { SerializedRandomForest } from '../ml/randomForest.ts';
import type {
  AdvisorAnalysisResult,
  AdvisorAnswers,
  PreferredCropAssessment,
  ProfitScenarioCase,
} from '../types/advisor.ts';
import type {
  IrrigationAvailability,
  SeasonalCropEvaluation,
  SoilType,
  WaterAvailability,
} from '../types/agri.ts';
import { runSeasonalOptimization } from './seasonalOptimizationService.ts';

function mapSoilChoice(choice: AdvisorAnswers['soilChoice']): SoilType {
  switch (choice) {
    case 'Black soil':
    case 'Clay soil':
      return 'Clay';
    case 'Red soil':
      return 'Sandy loam';
    case 'Alluvial soil':
    case 'Loamy soil':
      return 'Loamy';
    case 'Sandy soil':
      return 'Sandy';
    default:
      return 'Other or unknown';
  }
}

function mapAreaToAcres(answers: AdvisorAnswers): number {
  if (Number.isFinite(answers.farmArea) && answers.farmArea > 0) {
    return answers.areaUnit === 'hectares'
      ? answers.farmArea * 2.47105
      : answers.farmArea;
  }
  switch (answers.landSizeBand) {
    case 'Less than 1 acre':
      return 0.75;
    case '1–3 acres':
      return 2;
    case '3–5 acres':
      return 4;
    case '5–10 acres':
      return 7.5;
    case 'More than 10 acres':
      return 12;
    default:
      return 2;
  }
}

function mapIrrigation(choice: AdvisorAnswers['irrigationChoice']): IrrigationAvailability {
  if (choice === 'Rainwater only' || choice === 'No reliable water source') {
    return 'Rainfed only';
  }
  if (choice === 'Drip irrigation') return 'Supplemental irrigation';
  return 'Full irrigation';
}

function mapWaterAvailability(
  supply: AdvisorAnswers['waterSupply'],
  irrigation: AdvisorAnswers['irrigationChoice'],
): WaterAvailability {
  if (irrigation === 'Rainwater only' || irrigation === 'No reliable water source') {
    return 'Low';
  }
  if (supply === 'Limited') return 'Low';
  if (supply === 'Regular supply') return 'High';
  return 'Moderate';
}

function buildSeasonalClimates(answers: AdvisorAnswers) {
  const rainFactor =
    answers.rainfallChoice === 'Low'
      ? 0.48
      : answers.rainfallChoice === 'High'
        ? 1.32
        : 1.0;

  const tempShift =
    answers.weatherChoice === 'Hot and dry'
      ? 3.5
      : answers.weatherChoice === 'Hot and humid'
        ? 2.0
        : answers.weatherChoice === 'Cold'
          ? -3.5
          : 0;

  const humBase =
    answers.weatherChoice === 'Hot and dry'
      ? 45
      : answers.weatherChoice === 'Hot and humid' ||
          answers.weatherChoice === 'Heavy rainfall'
        ? 84
        : 65;

  return {
    Kharif: {
      temperature: Number((28.5 + tempShift).toFixed(1)),
      humidity: Math.min(92, Math.max(35, humBase + 8)),
      rainfall: Math.round(170 * rainFactor),
    },
    Rabi: {
      temperature: Number((19.0 + tempShift * 0.6).toFixed(1)),
      humidity: Math.min(82, Math.max(30, humBase - 8)),
      rainfall: Math.round(55 * rainFactor),
    },
    Zaid: {
      temperature: Number((32.5 + tempShift * 0.6).toFixed(1)),
      humidity: Math.min(75, Math.max(25, humBase - 14)),
      rainfall: Math.round(38 * rainFactor),
    },
  };
}

function scoreCropForGoal(
  crop: SeasonalCropEvaluation,
  goal: AdvisorAnswers['farmingGoal'],
  budgetPerAcre: number | null,
  areaInAcres: number,
): number {
  const costPerAcre = crop.totalProductionCostInr / Math.max(0.01, areaInAcres);
  const withinBudgetBonus =
    budgetPerAcre !== null
      ? costPerAcre <= budgetPerAcre
        ? 18
        : -25
      : 0;

  const riskScore = crop.riskLevel === 'Low' ? 20 : crop.riskLevel === 'Medium' ? 10 : 0;
  const waterScore =
    crop.waterRequirement === 'Low' ? 20 : crop.waterRequirement === 'Moderate' ? 10 : 0;
  const durationScore = Math.max(0, 20 - (crop.durationDays - 75) * 0.2);

  switch (goal) {
    case 'Maximum estimated profit':
      return crop.profitPerAcreInr / 1000 + crop.suitabilityScore * 0.35 + withinBudgetBonus;
    case 'Lower financial risk':
      return riskScore * 2.5 + crop.suitabilityScore * 0.6 + crop.profitPerAcreInr / 2000 + withinBudgetBonus;
    case 'Minimum water use':
      return waterScore * 2.5 + crop.suitabilityScore * 0.6 + crop.profitPerAcreInr / 2500 + withinBudgetBonus;
    case 'Short growing duration':
      return durationScore * 2.5 + crop.suitabilityScore * 0.6 + crop.profitPerAcreInr / 2500 + withinBudgetBonus;
    default:
      return crop.optimizationCompositeScore + withinBudgetBonus;
  }
}

export function runAdvisorAnalysis(
  answers: AdvisorAnswers,
  forest: SerializedRandomForest | null,
): AdvisorAnalysisResult {
  const assumptionsUsed: string[] = [];
  const mappedSoilType = mapSoilChoice(answers.soilChoice);

  if (answers.soilChoice === "I don't know") {
    assumptionsUsed.push(
      'Soil type was marked as unknown; recommendations include greater uncertainty until soil texture is confirmed.',
    );
  }

  let ph = 6.8;
  if (answers.phKnown && answers.phValue !== null && answers.phValue !== undefined) {
    ph = Math.min(9.5, Math.max(3.5, Number(answers.phValue)));
  } else {
    assumptionsUsed.push(
      'Soil pH was unknown; near-neutral pH (6.8) was assumed for estimation and should be verified with a field/lab test.',
    );
  }

  let nitrogen = 68;
  let phosphorus = 44;
  let potassium = 38;
  if (
    answers.nutrientsTested &&
    answers.nitrogen !== null &&
    answers.nitrogen !== undefined &&
    answers.phosphorus !== null &&
    answers.phosphorus !== undefined &&
    answers.potassium !== null &&
    answers.potassium !== undefined
  ) {
    nitrogen = Number(answers.nitrogen);
    phosphorus = Number(answers.phosphorus);
    potassium = Number(answers.potassium);
  } else {
    assumptionsUsed.push(
      'Soil nutrient levels (N, P, K) were not lab-tested; moderate baseline values (N:68, P:44, K:38 kg/ha) were assumed.',
    );
  }

  if (answers.rainfallChoice === "I don't know") {
    assumptionsUsed.push(
      'Seasonal rainfall was marked as unknown; moderate regional rainfall baselines were assumed.',
    );
  }

  if (answers.liveWeatherNote) {
    assumptionsUsed.push(answers.liveWeatherNote);
  }

  const areaInAcres = mapAreaToAcres(answers);
  const irrigation = mapIrrigation(answers.irrigationChoice);
  const waterAvailability = mapWaterAvailability(answers.waterSupply, answers.irrigationChoice);

  let targetSeason: 'Kharif' | 'Rabi' | 'Zaid' | 'All' = 'All';
  if (answers.startTiming === 'Kharif' || answers.startTiming === 'Rabi' || answers.startTiming === 'Zaid') {
    targetSeason = answers.startTiming;
  }

  const referenceDate =
    answers.startTiming === 'Choose a date' && answers.chosenDate
      ? answers.chosenDate
      : new Date().toISOString().slice(0, 10);

  const customPricesInrPerKg: Record<string, number> = {};
  if (
    answers.knowsLocalPrice &&
    answers.customPriceInr &&
    answers.customPriceInr > 0 &&
    answers.preferredCropId
  ) {
    const perKg =
      answers.customPriceUnit === 'quintal'
        ? answers.customPriceInr / 100
        : answers.customPriceInr;
    customPricesInrPerKg[answers.preferredCropId] = Number(perKg.toFixed(2));
  }

  const seasonalOptimization = runSeasonalOptimization(
    {
      state: answers.state || 'Punjab',
      district: answers.district || 'Selected District',
      farmArea: answers.farmArea > 0 ? answers.farmArea : areaInAcres,
      areaUnit: answers.areaUnit || 'acres',
      nitrogen,
      phosphorus,
      potassium,
      ph,
      soilType: mappedSoilType,
      irrigation,
      waterAvailability,
      targetSeason,
      referenceDate,
      customPricesInrPerKg,
      seasonalClimate: buildSeasonalClimates(answers),
    },
    forest,
  );

  // Compute per-acre budget constraint if entered
  let budgetPerAcreInr: number | null = null;
  if (answers.budgetAmountInr && answers.budgetAmountInr > 0) {
    budgetPerAcreInr =
      answers.budgetUnit === 'total'
        ? Math.round(answers.budgetAmountInr / Math.max(0.1, areaInAcres))
        : Math.round(answers.budgetAmountInr);
  }

  // Filter pool by selected start timing
  const candidatePool =
    targetSeason !== 'All'
      ? seasonalOptimization.allSuitable.filter((c) => c.season === targetSeason)
      : answers.startTiming === 'Now' && seasonalOptimization.bestToGrowNow.openWindowCrops.length > 0
        ? seasonalOptimization.bestToGrowNow.openWindowCrops
        : seasonalOptimization.allSuitable;

  const activePool = candidatePool.length > 0 ? candidatePool : seasonalOptimization.allSuitable;

  const goalRanked = [...activePool].sort(
    (a, b) =>
      scoreCropForGoal(b, answers.farmingGoal, budgetPerAcreInr, areaInAcres) -
      scoreCropForGoal(a, answers.farmingGoal, budgetPerAcreInr, areaInAcres),
  );

  const topRecommendation = goalRanked[0] ?? null;
  const topThreeComparison = goalRanked.slice(0, 3);

  const budgetConstrained = Boolean(
    budgetPerAcreInr !== null &&
      topRecommendation &&
      topRecommendation.totalProductionCostInr / Math.max(0.1, areaInAcres) > budgetPerAcreInr,
  );

  if (budgetPerAcreInr !== null) {
    assumptionsUsed.push(
      `Budget preference applied: approximately ₹${budgetPerAcreInr.toLocaleString()} per acre.`,
    );
  }

  // Assess farmer's preferred crop (Q12) if chosen
  let preferredCropAssessment: PreferredCropAssessment | null = null;
  if (answers.hasPreferredCrop && answers.preferredCropId) {
    const prefId = answers.preferredCropId;
    const prefSuitable = seasonalOptimization.allSuitable.find(
      (c) => c.cropId === prefId && (targetSeason === 'All' || c.season === targetSeason),
    ) ?? seasonalOptimization.allSuitable.find((c) => c.cropId === prefId);

    const prefExcluded = seasonalOptimization.excludedCrops.find((c) => c.cropId === prefId);
    const catalogCrop = CROP_MAP[prefId];

    if (prefSuitable) {
      const limitations: string[] = [];
      if (budgetPerAcreInr !== null) {
        const costAc = Math.round(prefSuitable.totalProductionCostInr / Math.max(0.1, areaInAcres));
        if (costAc > budgetPerAcreInr) {
          limitations.push(
            `Estimated input cost (₹${costAc.toLocaleString()}/acre) exceeds your stated budget (₹${budgetPerAcreInr.toLocaleString()}/acre).`,
          );
        }
      }
      if (prefSuitable.riskLevel === 'High') {
        limitations.push(prefSuitable.whyThisCrop.marketWeatherRisks);
      }
      preferredCropAssessment = {
        cropId: prefId,
        cropName: prefSuitable.cropName,
        suitable: true,
        suitabilityScore: prefSuitable.suitabilityScore,
        estimatedNetProfitInr: prefSuitable.estimatedNetProfitInr,
        riskLevel: prefSuitable.riskLevel,
        summary: `${prefSuitable.cropName} is viable in ${prefSuitable.season} (Suitability ${prefSuitable.suitabilityScore}/100, Est. Net Profit ₹${prefSuitable.estimatedNetProfitInr.toLocaleString()}).`,
        limitations,
      };
    } else if (prefExcluded) {
      preferredCropAssessment = {
        cropId: prefId,
        cropName: prefExcluded.cropName,
        suitable: false,
        suitabilityScore: prefExcluded.suitabilityScore,
        estimatedNetProfitInr: prefExcluded.estimatedNetProfitInr,
        riskLevel: prefExcluded.riskLevel,
        summary: `${prefExcluded.cropName} is not recommended under your current farm conditions.`,
        limitations: [prefExcluded.exclusionReason ?? 'Unsuitable for local soil, water, or season constraints.'],
      };
    } else if (catalogCrop) {
      preferredCropAssessment = {
        cropId: prefId,
        cropName: catalogCrop.name,
        suitable: false,
        suitabilityScore: 35,
        estimatedNetProfitInr: 0,
        riskLevel: 'High',
        summary: `${catalogCrop.name} (${catalogCrop.growingSeasons.join('/')}) does not align with your selected ${targetSeason} window.`,
        limitations: [catalogCrop.regionalCaveats],
      };
    }
  }

  // Highlights among top 3 comparison crops
  const highestProfitCropId =
    [...topThreeComparison].sort((a, b) => b.estimatedNetProfitInr - a.estimatedNetProfitInr)[0]
      ?.cropId ?? null;
  const bestSuitabilityCropId =
    [...topThreeComparison].sort((a, b) => b.suitabilityScore - a.suitabilityScore)[0]?.cropId ??
    null;
  const lowestWaterCropId =
    [...topThreeComparison].sort((a, b) => {
      const rank = (w: string) => (w === 'Low' ? 0 : w === 'Moderate' ? 1 : 2);
      return rank(a.waterRequirement) - rank(b.waterRequirement);
    })[0]?.cropId ?? null;

  // Low / Expected / High profit scenarios for topRecommendation
  let profitScenarios: AdvisorAnalysisResult['profitScenarios'] = null;
  if (topRecommendation) {
    const market = MARKET_MAP[topRecommendation.cropId];
    const minPrice =
      topRecommendation.priceSource === 'Farmer-entered'
        ? Number((topRecommendation.sellingPriceInrPerKg * 0.9).toFixed(2))
        : market?.harvestForecastMinInrPerKg ??
          Number((topRecommendation.sellingPriceInrPerKg * 0.9).toFixed(2));
    const maxPrice =
      topRecommendation.priceSource === 'Farmer-entered'
        ? Number((topRecommendation.sellingPriceInrPerKg * 1.1).toFixed(2))
        : market?.harvestForecastMaxInrPerKg ??
          Number((topRecommendation.sellingPriceInrPerKg * 1.1).toFixed(2));

    const makeScenario = (
      label: string,
      yieldMult: number,
      pricePerKg: number,
    ): ProfitScenarioCase => {
      const prodKg = Math.round(topRecommendation.expectedProductionKg * yieldMult);
      const rev = Math.round(prodKg * pricePerKg);
      const cost = topRecommendation.totalProductionCostInr;
      const net = rev - cost;
      const be = prodKg > 0 ? Number((cost / prodKg).toFixed(2)) : 0;
      return {
        label,
        yieldMultiplier: yieldMult,
        expectedProductionKg: prodKg,
        sellingPriceInrPerKg: pricePerKg,
        estimatedRevenueInr: rev,
        totalCostInr: cost,
        estimatedNetProfitInr: net,
        breakEvenPriceInrPerKg: be,
      };
    };

    profitScenarios = {
      low: makeScenario('Low / Conservative', 0.82, minPrice),
      expected: makeScenario('Expected Baseline', 1.0, topRecommendation.sellingPriceInrPerKg),
      high: makeScenario('High / Favorable', 1.12, maxPrice),
    };
  }

  // Personalized Why This Crop Is Suitable for Your Farm
  const whySuitableForFarm: string[] = [];
  if (topRecommendation) {
    whySuitableForFarm.push(
      `Based on your farm in ${answers.district}, ${answers.state} (${answers.farmArea} ${answers.areaUnit}), ${topRecommendation.cropName} aligns with the ${topRecommendation.season} season (${topRecommendation.plantingWindow} sowing).`,
    );
    whySuitableForFarm.push(
      `Your soil selection (${answers.soilChoice}${answers.phKnown && answers.phValue ? `, pH ${answers.phValue}` : ', estimated pH 6.8'}) matches ${topRecommendation.cropName}'s preferred growing profile (${topRecommendation.suitabilityScore}/100 suitability).`,
    );
    whySuitableForFarm.push(
      `With ${answers.irrigationChoice.toLowerCase()} and ${answers.waterSupply.toLowerCase()} water supply, ${topRecommendation.cropName}'s ${topRecommendation.waterRequirement.toLowerCase()} water demand is manageable without excessive stress.`,
    );
    if (answers.previousCrop && answers.previousCrop !== 'No previous crop') {
      whySuitableForFarm.push(
        `Following your previous ${answers.previousCrop} harvest, rotating into ${topRecommendation.cropName} supports balanced field nutrient planning.`,
      );
    }
    whySuitableForFarm.push(
      `For your goal (${answers.farmingGoal}), estimated net profit is ₹${topRecommendation.estimatedNetProfitInr.toLocaleString()} (₹${topRecommendation.profitPerAcreInr.toLocaleString()}/acre) with ${topRecommendation.riskLevel.toLowerCase()} financial risk.`,
    );
  }

  const uncertaintyLevel: AdvisorAnalysisResult['uncertaintyLevel'] =
    !answers.phKnown || !answers.nutrientsTested || answers.soilChoice === "I don't know"
      ? 'Higher (estimated inputs)'
      : answers.rainfallChoice === "I don't know"
        ? 'Moderate'
        : 'Low';

  const dataSourcesAndDates = [
    `Crop Agronomic Profiles: ICAR Crop Manuals & FAO EcoCrop`,
    `ML Classification: Random Forest (${seasonalOptimization.input.state} regional profile, version rf-agriset-1.0.0)`,
    `Market Reference: Agmarknet & MSP Sample Baseline (updated 2026-12-10)${answers.knowsLocalPrice ? ' + Farmer-entered price' : ''}`,
    `Weather Data: ${answers.liveWeatherNote ? 'Open-Meteo Live Forecast + Seasonal Climate Averages' : 'Regional Seasonal Climate Averages'}`,
  ];

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    answers,
    mappedSoilType,
    assumptionsUsed,
    uncertaintyLevel,
    budgetPerAcreInr,
    budgetConstrained,
    preferredCropAssessment,
    topRecommendation,
    topThreeComparison,
    highlights: {
      highestProfitCropId,
      bestSuitabilityCropId,
      lowestWaterCropId,
    },
    whySuitableForFarm,
    profitScenarios,
    seasonalOptimization,
    dataSourcesAndDates,
  };
}
