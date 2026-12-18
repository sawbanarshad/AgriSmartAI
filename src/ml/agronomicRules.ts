import { CROP_MAP } from '../data/cropsCatalog.ts';
import type {
  CompatibilityAssessment,
  CropInfo,
  FeatureImportanceItem,
  RankedCropRecommendation,
  RecommendationInput,
} from '../types/agri.ts';

function assessRange(
  value: number,
  min: number,
  max: number,
  tolerance: number,
  unit: string,
  metricLabel: string,
  metricLabelHi: string,
): CompatibilityAssessment {
  if (value >= min && value <= max) {
    return {
      status: 'optimal',
      detail: `${metricLabel} (${value}${unit}) is within the documented preferred range (${min}–${max}${unit}).`,
      detailHi: `${metricLabelHi} (${value}${unit}) अनुशंसित सीमा (${min}–${max}${unit}) के भीतर है।`,
    };
  }
  if (value >= min - tolerance && value <= max + tolerance) {
    return {
      status: 'compatible',
      detail: `${metricLabel} (${value}${unit}) is close to the preferred range (${min}–${max}${unit}).`,
      detailHi: `${metricLabelHi} (${value}${unit}) अनुशंसित सीमा (${min}–${max}${unit}) के निकट है।`,
    };
  }
  if (value < min - tolerance) {
    return {
      status: 'caution',
      detail: `${metricLabel} (${value}${unit}) is below the typical range (${min}–${max}${unit}).`,
      detailHi: `${metricLabelHi} (${value}${unit}) सामान्य सीमा (${min}–${max}${unit}) से कम है।`,
    };
  }
  return {
    status: 'caution',
    detail: `${metricLabel} (${value}${unit}) exceeds the typical range (${min}–${max}${unit}).`,
    detailHi: `${metricLabelHi} (${value}${unit}) सामान्य सीमा (${min}–${max}${unit}) से अधिक है।`,
  };
}

function getSuitabilityCategory(score: number): {
  en: RankedCropRecommendation['suitabilityCategory'];
  hi: string;
} {
  if (score >= 75) return { en: 'Highly Suitable', hi: 'अत्यंत उपयुक्त' };
  if (score >= 55) return { en: 'Moderately Suitable', hi: 'मध्यम उपयुक्त' };
  if (score >= 38) return { en: 'Marginally Suitable', hi: 'आंशिक रूप से उपयुक्त' };
  return { en: 'Low Suitability', hi: 'कम उपयुक्त' };
}

export function evaluateCropWithAgronomicRules(
  cropId: string,
  mlProbabilityRaw: number,
  input: RecommendationInput,
): RankedCropRecommendation {
  const crop: CropInfo = CROP_MAP[cropId];
  const mlProbabilityPct = Number((mlProbabilityRaw * 100).toFixed(1));

  // Assess soil pH, temperature, rainfall, season separately from ML probability
  const soilPhCheck = assessRange(
    input.ph,
    crop.preferredPhMin,
    crop.preferredPhMax,
    0.6,
    '',
    'Soil pH',
    'मिट्टी का pH',
  );
  const tempCheck = assessRange(
    input.temperature,
    crop.preferredTempMin,
    crop.preferredTempMax,
    4,
    '°C',
    'Average temperature',
    'औसत तापमान',
  );

  // Rainfall compatibility considers irrigation support
  let rainfallCheck = assessRange(
    input.rainfall,
    crop.preferredRainfallMin,
    crop.preferredRainfallMax,
    25,
    ' mm',
    'Rainfall',
    'वर्षा',
  );
  if (
    input.rainfall < crop.preferredRainfallMin - 25 &&
    input.irrigation === 'Full irrigation'
  ) {
    rainfallCheck = {
      status: 'compatible',
      detail: `Rainfall (${input.rainfall} mm) is below ${crop.preferredRainfallMin} mm, but full irrigation can compensate.`,
      detailHi: `वर्षा (${input.rainfall} मिमी) कम है, लेकिन पूर्ण सिंचाई इसकी पूर्ति कर सकती है।`,
    };
  } else if (
    input.rainfall < crop.preferredRainfallMin - 25 &&
    input.irrigation === 'Rainfed only'
  ) {
    rainfallCheck = {
      status: 'unsuitable',
      detail: `Rainfall (${input.rainfall} mm) is insufficient for ${crop.name} without irrigation.`,
      detailHi: `बिना सिंचाई के ${crop.nameHi} के लिए वर्षा (${input.rainfall} मिमी) अपर्याप्त है।`,
    };
  }

  // Season compatibility
  const seasonMatches = crop.growingSeasons.includes(input.season);
  const seasonCheck: CompatibilityAssessment = seasonMatches
    ? {
        status: 'optimal',
        detail: `${input.season} matches the documented growing season (${crop.growingSeasons.join(' / ')}).`,
        detailHi: `${input.season} इस फसल के उपयुक्त बुवाई मौसम (${crop.growingSeasons.join(' / ')}) से मेल खाता है।`,
      }
    : {
        status: 'caution',
        detail: `${input.season} is outside the primary growing season (${crop.growingSeasons.join(' / ')}).`,
        detailHi: `${input.season} मुख्य बुवाई मौसम (${crop.growingSeasons.join(' / ')}) से अलग है।`,
      };

  // Transparent rule-based score component (0–100) + signed adjustment relative to ML estimate
  let agronomicScore = 60;
  const supportingFactors: string[] = [];
  const supportingFactorsHi: string[] = [];
  const limitingFactors: string[] = [];
  const limitingFactorsHi: string[] = [];
  const missingInformation: string[] = [];
  const missingInformationHi: string[] = [];

  // Soil pH
  if (soilPhCheck.status === 'optimal') {
    agronomicScore += 10;
    supportingFactors.push(soilPhCheck.detail);
    supportingFactorsHi.push(soilPhCheck.detailHi);
  } else if (soilPhCheck.status === 'caution') {
    agronomicScore -= 12;
    limitingFactors.push(soilPhCheck.detail);
    limitingFactorsHi.push(soilPhCheck.detailHi);
  }

  // Temperature
  if (tempCheck.status === 'optimal') {
    agronomicScore += 10;
    supportingFactors.push(tempCheck.detail);
    supportingFactorsHi.push(tempCheck.detailHi);
  } else if (tempCheck.status === 'caution') {
    agronomicScore -= 12;
    limitingFactors.push(tempCheck.detail);
    limitingFactorsHi.push(tempCheck.detailHi);
  }

  // Rainfall & Irrigation
  if (rainfallCheck.status === 'optimal') {
    agronomicScore += 10;
    supportingFactors.push(rainfallCheck.detail);
    supportingFactorsHi.push(rainfallCheck.detailHi);
  } else if (rainfallCheck.status === 'compatible') {
    agronomicScore += 4;
    supportingFactors.push(rainfallCheck.detail);
    supportingFactorsHi.push(rainfallCheck.detailHi);
  } else if (rainfallCheck.status === 'unsuitable') {
    agronomicScore -= 24;
    limitingFactors.push(rainfallCheck.detail);
    limitingFactorsHi.push(rainfallCheck.detailHi);
  } else {
    agronomicScore -= 10;
    limitingFactors.push(rainfallCheck.detail);
    limitingFactorsHi.push(rainfallCheck.detailHi);
  }

  // Water availability vs crop demand
  if (crop.waterRequirement === 'High' && input.waterAvailability === 'Low') {
    agronomicScore -= 18;
    limitingFactors.push(
      `${crop.name} has high water demand (${crop.waterRequirementMm}), which conflicts with low farm water availability.`,
    );
    limitingFactorsHi.push(
      `${crop.nameHi} की जल आवश्यकता अधिक है, जो खेत में कम जल उपलब्धता से मेल नहीं खाती।`,
    );
  } else if (crop.waterRequirement === 'Low' && input.waterAvailability === 'Low') {
    agronomicScore += 8;
    supportingFactors.push(
      `Low water requirement (${crop.waterRequirementMm}) fits limited water availability.`,
    );
    supportingFactorsHi.push(`कम जल आवश्यकता सीमित पानी वाली परिस्थितियों के अनुकूल है।`);
  }

  // Season rule
  if (seasonMatches) {
    agronomicScore += 10;
    supportingFactors.push(seasonCheck.detail);
    supportingFactorsHi.push(seasonCheck.detailHi);
  } else {
    agronomicScore -= 18;
    limitingFactors.push(seasonCheck.detail);
    limitingFactorsHi.push(seasonCheck.detailHi);
  }

  // Soil type rule (transparently separated from ML features)
  if (input.soilType === 'Other or unknown') {
    missingInformation.push('Specific soil texture (loamy, clay, sandy) was not specified.');
    missingInformationHi.push('मिट्टी का सटीक प्रकार (दोमट, चिकनी, बलुई) निर्दिष्ट नहीं किया गया है।');
  } else if (crop.suitableSoilTypes.includes(input.soilType)) {
    agronomicScore += 6;
    supportingFactors.push(
      `${input.soilType} soil is well suited for ${crop.name.toLowerCase()} cultivation.`,
    );
    supportingFactorsHi.push(`${input.soilType} मिट्टी ${crop.nameHi} की खेती के लिए उपयुक्त है।`);
  } else {
    agronomicScore -= 8;
    limitingFactors.push(
      `${input.soilType} soil is less ideal than preferred ${crop.suitableSoilTypes.join(', ')} soils.`,
    );
    limitingFactorsHi.push(
      `${input.soilType} मिट्टी अनुशंसित (${crop.suitableSoilTypes.join(', ')}) की तुलना में कम उपयुक्त है।`,
    );
  }

  // Nutrient check (N, P, K in kg/ha)
  if (input.nitrogen >= crop.preferredNMin && input.nitrogen <= crop.preferredNMax) {
    supportingFactors.push(
      `Nitrogen (${input.nitrogen} kg/ha) aligns with documented crop demand (${crop.preferredNMin}–${crop.preferredNMax} kg/ha).`,
    );
    supportingFactorsHi.push(
      `नाइट्रोजन (${input.nitrogen} kg/ha) फसल की आवश्यकता (${crop.preferredNMin}–${crop.preferredNMax} kg/ha) के अनुरूप है।`,
    );
  } else if (input.nitrogen < crop.preferredNMin) {
    limitingFactors.push(
      `Nitrogen (${input.nitrogen} kg/ha) is below the typical range (${crop.preferredNMin}–${crop.preferredNMax} kg/ha); basal supplementation may be needed.`,
    );
    limitingFactorsHi.push(
      `नाइट्रोजन (${input.nitrogen} kg/ha) सामान्य आवश्यकता से कम है; उर्वरक प्रबंधन की आवश्यकता हो सकती है।`,
    );
  }

  // Crop rotation note
  if (
    input.previousCrop &&
    ['Chickpea', 'Soybean', 'Lentil', 'Groundnut'].some((legume) =>
      input.previousCrop?.toLowerCase().includes(legume.toLowerCase()),
    ) &&
    crop.category === 'Cereal'
  ) {
    agronomicScore += 4;
    supportingFactors.push(
      `Previous legume crop (${input.previousCrop}) supports soil nitrogen carryover for ${crop.name.toLowerCase()}.`,
    );
    supportingFactorsHi.push(
      `पिछली दलहन फसल (${input.previousCrop}) से मिट्टी में बचा नाइट्रोजन ${crop.nameHi} के लिए लाभकारी है।`,
    );
  }

  if (input.soilMoisture === null || input.soilMoisture === undefined) {
    missingInformation.push('Current soil moisture percentage was not provided.');
    missingInformationHi.push('वर्तमान मिट्टी की नमी (%) दर्ज नहीं की गई है।');
  }
  if (!input.previousCrop) {
    missingInformation.push('Previous crop rotation history was not entered.');
    missingInformationHi.push('पिछली फसल का विवरण दर्ज नहीं किया गया है।');
  }
  if (input.soilDataSource === 'Field estimate / demo') {
    missingInformation.push('Soil NPK/pH values are marked as estimates rather than a certified lab test.');
    missingInformationHi.push('मिट्टी के NPK/pH मान अनुमानित हैं, प्रयोगशाला जांच आधारित नहीं।');
  }

  const clampedAgronomic = Math.max(5, Math.min(100, agronomicScore));
  // Combine Random Forest class probability (60% weight) with transparent agronomic compatibility (40% weight)
  const combinedRaw = mlProbabilityPct * 0.6 + clampedAgronomic * 0.4;
  const suitabilityScore = Math.max(5, Math.min(98, Math.round(combinedRaw)));
  const ruleAdjustment = Number((suitabilityScore - mlProbabilityPct).toFixed(1));
  const categoryLabel = getSuitabilityCategory(suitabilityScore);

  return {
    rank: 0,
    cropId: crop.id,
    cropName: crop.name,
    cropNameHi: crop.nameHi,
    category: crop.category,
    categoryHi: crop.categoryHi,
    imageUrl: crop.imageUrl,
    illustrationKey: crop.illustrationKey,
    mlProbability: mlProbabilityPct,
    ruleAdjustment,
    suitabilityScore,
    suitabilityCategory: categoryLabel.en,
    suitabilityCategoryHi: categoryLabel.hi,
    waterRequirement: crop.waterRequirement,
    growingSeasons: crop.growingSeasons,
    durationDays: `${crop.durationDaysMin}–${crop.durationDaysMax} days`,
    soilCompatibility: soilPhCheck,
    temperatureCompatibility: tempCheck,
    rainfallCompatibility: rainfallCheck,
    seasonCompatibility: seasonCheck,
    supportingFactors,
    supportingFactorsHi,
    limitingFactors,
    limitingFactorsHi,
    missingInformation,
    missingInformationHi,
    regionalCaveats: crop.regionalCaveats,
    regionalCaveatsHi: crop.regionalCaveatsHi,
  };
}

export const FEATURE_LABELS: Record<string, string> = {
  N: 'Nitrogen (kg/ha)',
  P: 'Phosphorus (kg/ha)',
  K: 'Potassium (kg/ha)',
  temperature: 'Temperature (°C)',
  humidity: 'Relative Humidity (%)',
  ph: 'Soil pH',
  rainfall: 'Seasonal Rainfall (mm)',
};

export function formatFeatureImportances(
  features: string[],
  importances: number[],
): FeatureImportanceItem[] {
  return features
    .map((f, idx) => ({
      feature: f,
      label: FEATURE_LABELS[f] ?? f,
      importance: Number(((importances[idx] ?? 0) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.importance - a.importance);
}
