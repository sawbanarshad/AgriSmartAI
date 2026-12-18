import { GoogleGenAI } from '@google/genai';
import { CROP_MAP, CROPS_CATALOG } from '../data/cropsCatalog.ts';
import {
  CROP_SEASON_PROFILES,
  MARKET_MAP,
  REGIONAL_SEASON_WINDOWS,
  resolveRegionWindow,
} from '../data/seasonalMarketData.ts';
import type { SerializedRandomForest } from '../ml/randomForest.ts';
import type {
  AreaUnit,
  CropInfo,
  IrrigationAvailability,
  SeasonalCropEvaluation,
  SeasonalOptimizationResponse,
  SoilType,
  WaterAvailability,
  WeatherResponse,
} from '../types/agri.ts';
import type {
  ChatActionLink,
  ChatApiRequest,
  ChatApiResponse,
  ChatCropCardData,
  ChatSlotState,
} from '../types/chat.ts';
import { runSeasonalOptimization } from './seasonalOptimizationService.ts';
import { fetchOpenMeteoWeather, geocodeLocation } from './weatherService.ts';

const DISTRICT_STATE_MAP: Record<string, { district: string; state: string }> = {
  pune: { district: 'Pune', state: 'Maharashtra' },
  nashik: { district: 'Nashik', state: 'Maharashtra' },
  nagpur: { district: 'Nagpur', state: 'Maharashtra' },
  akola: { district: 'Akola', state: 'Maharashtra' },
  latur: { district: 'Latur', state: 'Maharashtra' },
  kolhapur: { district: 'Kolhapur', state: 'Maharashtra' },
  ludhiana: { district: 'Ludhiana', state: 'Punjab' },
  amritsar: { district: 'Amritsar', state: 'Punjab' },
  patiala: { district: 'Patiala', state: 'Punjab' },
  jodhpur: { district: 'Jodhpur', state: 'Rajasthan' },
  jaipur: { district: 'Jaipur', state: 'Rajasthan' },
  bikaner: { district: 'Bikaner', state: 'Rajasthan' },
  alwar: { district: 'Alwar', state: 'Rajasthan' },
  cuttack: { district: 'Cuttack', state: 'Odisha' },
  puri: { district: 'Puri', state: 'Odisha' },
  bhubaneswar: { district: 'Bhubaneswar', state: 'Odisha' },
  indore: { district: 'Indore', state: 'Madhya Pradesh' },
  ujjain: { district: 'Ujjain', state: 'Madhya Pradesh' },
  bhopal: { district: 'Bhopal', state: 'Madhya Pradesh' },
  sagar: { district: 'Sagar', state: 'Madhya Pradesh' },
  rajkot: { district: 'Rajkot', state: 'Gujarat' },
  gondal: { district: 'Gondal', state: 'Gujarat' },
  anand: { district: 'Anand', state: 'Gujarat' },
  karnal: { district: 'Karnal', state: 'Haryana' },
  hisar: { district: 'Hisar', state: 'Haryana' },
  kanpur: { district: 'Kanpur', state: 'Uttar Pradesh' },
  varanasi: { district: 'Varanasi', state: 'Uttar Pradesh' },
  lucknow: { district: 'Lucknow', state: 'Uttar Pradesh' },
  patna: { district: 'Patna', state: 'Bihar' },
  davangere: { district: 'Davangere', state: 'Karnataka' },
  bengaluru: { district: 'Bengaluru', state: 'Karnataka' },
  warangal: { district: 'Warangal', state: 'Telangana' },
  coimbatore: { district: 'Coimbatore', state: 'Tamil Nadu' },
  thanjavur: { district: 'Thanjavur', state: 'Tamil Nadu' },
};

const STATE_NAMES = [
  'maharashtra',
  'punjab',
  'haryana',
  'rajasthan',
  'odisha',
  'madhya pradesh',
  'uttar pradesh',
  'gujarat',
  'bihar',
  'karnataka',
  'tamil nadu',
  'telangana',
  'andhra pradesh',
  'west bengal',
  'kerala',
  'assam',
];

const SOIL_KEYWORDS: Array<{ pattern: RegExp; soilType: SoilType; label: string }> = [
  { pattern: /\b(black\s*soil|regur|kali\s*mitti|काली\s*मिट्टी)\b/i, soilType: 'Clay', label: 'Black soil (Clay/Vertisol)' },
  { pattern: /\b(red\s*soil|lal\s*mitti|लाल\s*मिट्टी)\b/i, soilType: 'Sandy loam', label: 'Red soil (Sandy loam)' },
  { pattern: /\b(alluvial|jalodh|जलोढ़)\b/i, soilType: 'Loamy', label: 'Alluvial soil (Loamy)' },
  { pattern: /\b(sandy\s*loam|balui\s*domat)\b/i, soilType: 'Sandy loam', label: 'Sandy loam' },
  { pattern: /\b(sandy|balui|रेतीली|बलुई)\b/i, soilType: 'Sandy', label: 'Sandy soil' },
  { pattern: /\b(clay|chikni|चिकनी)\b/i, soilType: 'Clay', label: 'Clay soil' },
  { pattern: /\b(silty|silt|गाद)\b/i, soilType: 'Silty', label: 'Silty soil' },
  { pattern: /\b(loamy|loam|domat|दोमट)\b/i, soilType: 'Loamy', label: 'Loamy soil' },
];

function extractSlotsFromText(text: string, current: ChatSlotState): ChatSlotState {
  const next: ChatSlotState = { ...current };
  const lower = text.toLowerCase();

  // District extraction
  for (const [key, info] of Object.entries(DISTRICT_STATE_MAP)) {
    if (new RegExp(`\\b${key}\\b`, 'i').test(lower)) {
      next.district = info.district;
      next.state = info.state;
      break;
    }
  }

  // State extraction
  for (const st of STATE_NAMES) {
    if (new RegExp(`\\b${st}\\b`, 'i').test(lower)) {
      next.state = st
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      if (!next.district) {
        next.district = next.state;
      }
      break;
    }
  }

  // Handle direct district answer when pendingQuestion === 'district'
  if (current.pendingQuestion === 'district' && !next.district) {
    const cleaned = text.trim().replace(/^(in|at|from|my farm is in|district)\s+/i, '').trim();
    if (cleaned.length >= 2 && cleaned.length <= 45) {
      next.district = cleaned.split(',')[0].trim();
      if (!next.state) next.state = 'Maharashtra';
    }
  }

  // Soil extraction
  for (const item of SOIL_KEYWORDS) {
    if (item.pattern.test(text)) {
      next.soilType = item.soilType;
      next.soilLabel = item.label;
      break;
    }
  }
  if (/don't know.*soil|not sure.*soil|unknown soil/i.test(lower)) {
    next.soilType = 'Loamy';
    next.soilLabel = 'Estimated Loamy (soil unknown)';
  }

  // Irrigation & water availability extraction
  if (/\b(rainfed|rain\s*only|no\s*irrigation|no\s*water|barani|वर्षा\s*आधारित)\b/i.test(lower)) {
    next.irrigation = 'Rainfed only';
    next.waterAvailability = 'Low';
  } else if (/\b(limited\s*irrigation|limited\s*water|low\s*water|less\s*water|supplemental|कम\s*पानी|सीमित)\b/i.test(lower)) {
    next.irrigation = 'Supplemental irrigation';
    next.waterAvailability = 'Low';
  } else if (/\b(drip|sprinkler|moderate\s*water|ड्रिप)\b/i.test(lower)) {
    next.irrigation = 'Supplemental irrigation';
    next.waterAvailability = 'Moderate';
  } else if (/\b(full\s*irrigation|canal|borewell|tubewell|assured\s*water|plenty|नहर|बोरवेल|पूरी\s*सिंचाई)\b/i.test(lower)) {
    next.irrigation = 'Full irrigation';
    next.waterAvailability = 'High';
  }

  // Farm area extraction
  const areaMatch = lower.match(/\b(\d+(?:\.\d+)?|one|two|three|four|five|ten)\s*(acres?|acre|hectares?|hectare|ha|एकड़)\b/i);
  if (areaMatch) {
    const wordMap: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10 };
    const val = wordMap[areaMatch[1]] ?? Number(areaMatch[1]);
    if (Number.isFinite(val) && val > 0) {
      next.farmArea = val;
      next.areaUnit = /hectare|ha\b/i.test(areaMatch[2]) ? 'hectares' : 'acres';
    }
  }

  // Season extraction
  if (/\b(kharif|monsoon|खरीफ|मानसून)\b/i.test(lower)) {
    next.season = 'Kharif';
  } else if (/\b(rabi|winter|रबी|सर्दियों)\b/i.test(lower)) {
    next.season = 'Rabi';
  } else if (/\b(zaid|summer|जायद|गर्मियों)\b/i.test(lower)) {
    next.season = 'Zaid';
  }

  // Budget extraction (e.g., 10,000 or 10000 or 15k)
  const budgetMatch = lower.match(/(?:₹|rs\.?|inr|budget(?:\s+of)?|with)\s*(\d[\d,]*)(?:\s*k)?/i);
  if (budgetMatch) {
    const rawNum = Number(budgetMatch[1].replace(/,/g, ''));
    if (Number.isFinite(rawNum) && rawNum >= 500) {
      next.budgetInr = /k\b/i.test(budgetMatch[0]) ? rawNum * 1000 : rawNum;
    }
  }

  return next;
}

function buildInitialSlots(req: ChatApiRequest): ChatSlotState {
  let slots: ChatSlotState = { ...(req.context?.collectedSlots ?? {}) };

  const fi = req.context?.farmInput;
  const adv = req.context?.advisorAnswers;

  if (fi) {
    if (!slots.district && fi.district) slots.district = fi.district;
    if (!slots.state && fi.state) slots.state = fi.state;
    if (!slots.soilType && fi.soilType) slots.soilType = fi.soilType;
    if (!slots.irrigation && fi.irrigation) slots.irrigation = fi.irrigation;
    if (!slots.waterAvailability && fi.waterAvailability) slots.waterAvailability = fi.waterAvailability;
    if (!slots.farmArea && fi.farmArea) slots.farmArea = fi.farmArea;
    if (!slots.areaUnit && fi.areaUnit) slots.areaUnit = fi.areaUnit;
  } else if (adv) {
    if (!slots.district && adv.district) slots.district = adv.district;
    if (!slots.state && adv.state) slots.state = adv.state;
    if (!slots.farmArea && adv.farmArea) slots.farmArea = adv.farmArea;
    if (!slots.areaUnit && adv.areaUnit) slots.areaUnit = adv.areaUnit;
    if (!slots.waterAvailability && adv.waterSupply) {
      slots.waterAvailability =
        adv.waterSupply === 'Limited'
          ? 'Low'
          : adv.waterSupply === 'Regular supply'
            ? 'High'
            : 'Moderate';
    }
  }

  // Re-scan history messages so multi-turn details are never forgotten
  for (const m of req.messages ?? []) {
    if (m.role === 'user') {
      slots = extractSlotsFromText(m.content, slots);
    }
  }

  slots = extractSlotsFromText(req.message, slots);
  return slots;
}

function toChatCropCard(item: SeasonalCropEvaluation): ChatCropCardData {
  const catalog = CROP_MAP[item.cropId];
  return {
    cropId: item.cropId,
    cropName: item.cropName,
    cropNameHi: item.cropNameHi,
    imageUrl: catalog?.imageUrl,
    illustrationKey: catalog?.illustrationKey ?? item.cropId,
    season: item.season,
    suitabilityScore: item.suitabilityScore,
    waterRequirement: item.waterRequirement,
    durationDays: item.durationDays,
    estimatedProfitPerAcreInr: item.profitPerAcreInr,
    estimatedNetProfitInr: item.estimatedNetProfitInr,
    riskLevel: item.riskLevel,
    reason: `${item.whyThisCrop.seasonFit} ${item.whyThisCrop.soilClimateFit}`.trim(),
    limitations: item.whyThisCrop.marketWeatherRisks,
  };
}

function findMentionedCrops(text: string): CropInfo[] {
  const lower = text.toLowerCase();
  const aliases: Record<string, string[]> = {
    rice: ['rice', 'paddy', 'धान', 'चावल'],
    maize: ['maize', 'corn', 'मक्का'],
    wheat: ['wheat', 'गेहूं', 'गेहूँ'],
    chickpea: ['chickpea', 'gram', 'chana', 'चना'],
    cotton: ['cotton', 'कपास'],
    soybean: ['soybean', 'soya', 'सोयाबीन'],
    lentil: ['lentil', 'masoor', 'मसूर'],
    millet: ['millet', 'bajra', 'बाजरा'],
    groundnut: ['groundnut', 'peanut', 'मूंगफली'],
    sugarcane: ['sugarcane', 'गन्ना'],
    banana: ['banana', 'केला'],
  };

  const matched: CropInfo[] = [];
  for (const crop of CROPS_CATALOG) {
    const words = aliases[crop.id] ?? [crop.id];
    if (words.some((w) => new RegExp(`\\b${w}\\b|${w}`, 'i').test(lower))) {
      matched.push(crop);
    }
  }
  return matched;
}

function defaultAreaParams(slots: ChatSlotState): { area: number; unit: AreaUnit } {
  return {
    area: slots.farmArea ?? 1,
    unit: slots.areaUnit ?? 'acres',
  };
}

function runPlannerFromSlots(
  slots: ChatSlotState,
  forest: SerializedRandomForest | null,
  targetSeason: 'Kharif' | 'Rabi' | 'Zaid' | 'All' = slots.season ?? 'All',
): SeasonalOptimizationResponse {
  const { area, unit } = defaultAreaParams(slots);
  return runSeasonalOptimization(
    {
      state: slots.state ?? 'Maharashtra',
      district: slots.district ?? 'Pune',
      farmArea: area,
      areaUnit: unit,
      nitrogen: 75,
      phosphorus: 45,
      potassium: 40,
      ph: 6.8,
      soilType: slots.soilType ?? 'Loamy',
      irrigation: slots.irrigation ?? 'Supplemental irrigation',
      waterAvailability: slots.waterAvailability ?? 'Moderate',
      targetSeason,
    },
    forest,
  );
}

async function resolveWeatherForChat(
  slots: ChatSlotState,
  contextWeather?: WeatherResponse | null,
): Promise<WeatherResponse | null> {
  if (slots.district && (!contextWeather || !contextWeather.locationName.toLowerCase().includes(slots.district.toLowerCase()))) {
    try {
      const geo = await geocodeLocation(slots.district);
      if (geo.length > 0) {
        return await fetchOpenMeteoWeather({
          latitude: geo[0].latitude,
          longitude: geo[0].longitude,
          locationName: `${geo[0].name}${geo[0].admin1 ? `, ${geo[0].admin1}` : ''}`,
        });
      }
    } catch {
      // Fall through to context weather or Pune fallback
    }
  }
  if (contextWeather) return contextWeather;

  try {
    return await fetchOpenMeteoWeather({
      latitude: 18.5204,
      longitude: 73.8567,
      locationName: slots.district ? `${slots.district}, ${slots.state ?? 'India'}` : 'Pune, Maharashtra',
    });
  } catch {
    return null;
  }
}

async function maybeEnhanceWithGemini(
  req: ChatApiRequest,
  draftReply: string,
  groundTruthSummary: string,
  lang: 'en' | 'hi',
): Promise<{ reply: string; usedGemini: boolean }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return { reply: draftReply, usedGemini: false };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const systemInstruction = [
      'You are AgriSmart Assistant, a friendly, concise agricultural advisor for Indian farmers.',
      'Strictly use ONLY the verified agronomic, weather, and market facts provided below. Never invent live weather numbers, mandi prices, or guaranteed profits.',
      'Always clarify when financial or market figures are sample estimates based on Agmarknet/MSP baselines.',
      `Respond clearly in ${lang === 'hi' ? 'simple Hindi (Devanagari)' : 'simple, farmer-friendly English'} in 2 to 4 short sentences or concise bullet points.`,
      '',
      'VERIFIED AGRISMART CONTEXT:',
      groundTruthSummary,
    ].join('\n');

    const recentHistory = (req.messages ?? [])
      .slice(-4)
      .map((m) => `${m.role === 'user' ? 'Farmer' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const userInput = recentHistory
      ? `Recent conversation:\n${recentHistory}\n\nFarmer question: ${req.message}\n\nVerified draft answer to refine clearly:\n${draftReply}`
      : `Farmer question: ${req.message}\n\nVerified draft answer to refine clearly:\n${draftReply}`;

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Gemini timeout')), 5500),
    );

    const interaction = await Promise.race([
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: userInput,
        system_instruction: systemInstruction,
        store: false,
      }),
      timeoutPromise,
    ]);

    const outputText = (interaction as { output_text?: string })?.output_text?.trim();
    if (outputText && outputText.length > 15) {
      return { reply: outputText, usedGemini: true };
    }
    return { reply: draftReply, usedGemini: false };
  } catch {
    return { reply: draftReply, usedGemini: false };
  }
}

export async function generateChatResponse(
  req: ChatApiRequest,
  forest: SerializedRandomForest | null,
): Promise<ChatApiResponse> {
  const message = String(req.message ?? '').trim();
  const lang: 'en' | 'hi' =
    req.language === 'hi' || /[\u0900-\u097F]/.test(message) ? 'hi' : 'en';
  const lower = message.toLowerCase();

  if (!message) {
    return {
      reply:
        lang === 'hi'
          ? 'नमस्ते! कृपया फसल, मौसम, मिट्टी या मुनाफे से जुड़ा कोई सवाल पूछें।'
          : 'Namaste! Please ask a question about crops, seasons, soil, weather, or estimated profits.',
      language: lang,
      cropCards: [],
      actions: [{ label: 'Start Farm Assessment', route: '/advisor', variant: 'primary' }],
      suggestedQuestions: [
        'Which crop should I grow this season?',
        'What can I grow this month?',
        'Which crops require less water?',
      ],
      collectedSlots: req.context?.collectedSlots ?? {},
      dataSourceNote: 'AgriSmart Agronomic Knowledge Base',
      usedGemini: false,
      intent: 'empty',
    };
  }

  let slots = buildInitialSlots(req);
  const mentionedCrops = findMentionedCrops(message);

  let intent = 'general';
  let draftReply = '';
  let cropCards: ChatCropCardData[] = [];
  let actions: ChatActionLink[] = [];
  let suggestedQuestions: string[] = [];
  let dataSourceNote = 'AgriSmart Random Forest + ICAR/FAO Agronomic Rules';

  // 1. Platform / Methodology / Data Source Questions
  if (
    /how.*(agrismart|recommend|work|calculat)|where.*(weather|price|data)|how accurate|data source/i.test(
      lower,
    )
  ) {
    intent = 'platform';
    if (/weather|price|data/i.test(lower)) {
      draftReply =
        lang === 'hi'
          ? 'AgriSmart AI लाइव मौसम और 7-दिन के पूर्वानुमान के लिए Open-Meteo API का उपयोग करता है। मंडी भाव और लागत के आंकड़े Agmarknet और MSP के नमूना संदर्भ पर आधारित हैं, जिन्हें आप अपनी स्थानीय मंडी की कीमत से बदल सकते हैं। यह अनुमान केवल योजना के लिए हैं, गारंटीकृत मुनाफा नहीं।'
          : 'AgriSmart AI fetches live weather and 7-day forecasts from the Open-Meteo API. Market prices and input costs come from Agmarknet/MSP sample reference baselines (demo estimates, not guaranteed harvest prices), and you can enter your local mandi price in the Profit Calculator or Seasonal Planner.';
      actions = [
        { label: 'View Weather Dashboard', route: '/weather', variant: 'primary' },
        { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'secondary' },
      ];
      dataSourceNote = 'Open-Meteo Weather API + Agmarknet/MSP Sample Baselines';
    } else {
      draftReply =
        lang === 'hi'
          ? 'AgriSmart AI दो स्तरों पर काम करता है: (1) 1,100 कृषि नमूनों पर प्रशिक्षित Random Forest मॉडल आपकी मिट्टी के N, P, K, pH, तापमान, नमी और वर्षा का विश्लेषण करता है, और (2) कृषि नियम (सीजन, सिंचाई और मिट्टी का प्रकार) अनुपयुक्त फसलों को हटाकर व्यावहारिक सुझाव देते हैं।'
          : 'AgriSmart AI combines a Random Forest model trained on 1,100 crop samples (analyzing N, P, K, pH, temperature, humidity, and rainfall) with transparent agronomic rules for season, soil texture, and irrigation. It then estimates yield, break-even price, and risk using our Seasonal Profit Planner.';
      actions = [
        { label: 'Start Farm Assessment', route: '/advisor', variant: 'primary' },
        { label: 'Model Insights', route: '/model', variant: 'secondary' },
      ];
      dataSourceNote = 'AgriSmart Random Forest Model + Agronomic Rules';
    }
    suggestedQuestions = [
      'Which crop should I grow this season?',
      'What can I grow this month?',
      'Compare wheat and chickpea profit',
    ];
  }
  // 2. Compare two specific crops (e.g., "Compare wheat and chickpea profit")
  else if (mentionedCrops.length >= 2 && /compar|vs|versus|better|profit/i.test(lower)) {
    intent = 'compare_crops';
    const plan = runPlannerFromSlots(slots, forest, 'All');
    const [c1, c2] = mentionedCrops;
    const eval1 = plan.allSuitable.find((e) => e.cropId === c1.id) ?? plan.excludedCrops.find((e) => e.cropId === c1.id);
    const eval2 = plan.allSuitable.find((e) => e.cropId === c2.id) ?? plan.excludedCrops.find((e) => e.cropId === c2.id);

    const p1 = eval1?.profitPerAcreInr ?? Math.round((c1.referenceYieldKgPerHa * c1.samplePriceInrPerKg - c1.sampleCostInrPerHa) * 0.4047);
    const p2 = eval2?.profitPerAcreInr ?? Math.round((c2.referenceYieldKgPerHa * c2.samplePriceInrPerKg - c2.sampleCostInrPerHa) * 0.4047);

    if (eval1) {
      const card1 = toChatCropCard(eval1);
      if (eval1.excluded && eval1.exclusionReason) {
        card1.reason = `Caution: ${eval1.exclusionReason}`;
      }
      cropCards.push(card1);
    }
    if (eval2) {
      const card2 = toChatCropCard(eval2);
      if (eval2.excluded && eval2.exclusionReason) {
        card2.reason = `Caution: ${eval2.exclusionReason}`;
      }
      cropCards.push(card2);
    }

    draftReply =
      lang === 'hi'
        ? `${c1.nameHi} बनाम ${c2.nameHi} (नमूना संदर्भ के आधार पर): ${c1.nameHi} का अनुमानित मुनाफा लगभग ₹${p1.toLocaleString()}/एकड़ (पानी: ${c1.waterRequirement}, जोखिम: ${eval1?.riskLevel ?? 'Medium'}) है, जबकि ${c2.nameHi} का अनुमानित मुनाफा लगभग ₹${p2.toLocaleString()}/एकड़ (पानी: ${c2.waterRequirement}, जोखिम: ${eval2?.riskLevel ?? 'Medium'}) है। ये अनुमान नमूना मंडी भाव पर आधारित हैं, गारंटी नहीं।`
        : `Estimated comparison (${defaultAreaParams(slots).area} ${defaultAreaParams(slots).unit} baseline, sample market data): ${c1.name} offers ~₹${p1.toLocaleString()}/acre (${c1.waterRequirement} water, ${eval1?.riskLevel ?? 'Medium'} risk, break-even ₹${eval1?.breakEvenPriceInrPerKg ?? '—'}/kg), while ${c2.name} offers ~₹${p2.toLocaleString()}/acre (${c2.waterRequirement} water, ${eval2?.riskLevel ?? 'Medium'} risk, break-even ₹${eval2?.breakEvenPriceInrPerKg ?? '—'}/kg). Chickpea saves water and fixes nitrogen, while wheat offers steady MSP-backed stability.`;

    actions = [
      { label: 'Compare Crops', route: `/compare?crops=${c1.id},${c2.id}`, variant: 'primary' },
      { label: 'Calculate Profit', route: `/profitability?crop=${c1.id}`, variant: 'secondary' },
    ];
    suggestedQuestions = [
      `When is the best time to plant ${c1.name.toLowerCase()}?`,
      'Which crops require less water?',
      'Which crop should I grow this season?',
    ];
    dataSourceNote = 'Sample Agmarknet/MSP Reference Data (Estimates only, not guaranteed)';
  }
  // 3. Weather / Rain / Forecast Questions
  else if (/weather|rain|forecast|temperature|heat|cold|mausam|मौसम|बारिश/i.test(lower)) {
    intent = 'weather';
    const weather = await resolveWeatherForChat(slots, req.context?.weather);
    if (weather) {
      const nextRainMm = weather.daily.slice(0, 3).reduce((acc, d) => acc + d.precipitationMm, 0);
      const maxT = Math.max(...weather.daily.slice(0, 5).map((d) => d.tempMax));
      const minT = Math.min(...weather.daily.slice(0, 5).map((d) => d.tempMin));
      const advisory =
        nextRainMm > 25
          ? 'Expected rain over the next 3 days may delay sowing or harvesting; ensure field drainage before seeding.'
          : maxT > 35
            ? 'Warm daytime highs above 35°C increase evaporation; plan light irrigation or mulching for young seedlings.'
            : 'Conditions look steady for field preparation and timely sowing or top-dressing.';

      draftReply =
        lang === 'hi'
          ? `${weather.locationName} का वर्तमान मौसम (${weather.isFallback ? 'ऑफ़लाइन अनुमानित डेटा' : 'लाइव Open-Meteo डेटा'}): तापमान ${weather.current.temperature}°C, नमी ${weather.current.humidity}%, और अगले 3 दिनों में लगभग ${nextRainMm.toFixed(1)} mm वर्षा का अनुमान है। ${nextRainMm > 25 ? 'अधिक बारिश से बुवाई या कटाई में देरी हो सकती है, खेत में जल निकासी रखें।' : 'मौसम बुवाई और खेत की तैयारी के लिए अनुकूल दिख रहा है।'}`
          : `Weather for ${weather.locationName} (${weather.isFallback ? 'fallback estimate' : 'Open-Meteo live forecast'}): currently ${weather.current.temperature}°C, ${weather.current.humidity}% humidity (${weather.current.condition}). Over the next 5 days, temperatures range ${minT}°C–${maxT}°C with ~${nextRainMm.toFixed(1)} mm rain expected in the next 3 days. ${advisory}`;
      dataSourceNote = weather.isFallback
        ? 'Fallback weather estimate (live Open-Meteo unavailable)'
        : `Open-Meteo Live Forecast (${weather.locationName})`;
    } else {
      draftReply =
        lang === 'hi'
          ? 'कृपया अपने जिले का नाम बताएं ताकि मैं Open-Meteo से मौसम का पूर्वानुमान जांच सकूं।'
          : 'Please share your district name (for example, Pune or Ludhiana) so I can check the 7-day Open-Meteo forecast for your farm.';
    }
    actions = [
      { label: 'Open Weather Dashboard', route: '/weather', variant: 'primary' },
      { label: 'Start Farm Assessment', route: '/advisor', variant: 'secondary' },
    ];
    suggestedQuestions = [
      'What can I grow this month?',
      'Which crop should I grow this season?',
      'Which crops require less water?',
    ];
  }
  // 4. Budget-constrained Farming ("What can I grow with a 10,000 budget?")
  else if (slots.budgetInr || /budget|cost|cheap|invest|low cost|expense|लागत|बजट/i.test(lower)) {
    intent = 'budget';
    const budget = slots.budgetInr ?? 12000;
    const plan = runPlannerFromSlots({ ...slots, farmArea: slots.farmArea ?? 1, areaUnit: 'acres' }, forest, 'All');
    const affordable = plan.allSuitable
      .filter((c) => c.totalProductionCostInr <= budget * 1.15)
      .sort((a, b) => b.estimatedNetProfitInr - a.estimatedNetProfitInr);

    const topAffordable = affordable.length > 0 ? affordable.slice(0, 3) : [...plan.allSuitable].sort((a, b) => a.totalProductionCostInr - b.totalProductionCostInr).slice(0, 2);
    cropCards = topAffordable.map(toChatCropCard);

    if (affordable.length > 0) {
      draftReply =
        lang === 'hi'
          ? `लगभग ₹${budget.toLocaleString()} प्रति एकड़ बजट के अंदर ${topAffordable.map((c) => `${c.cropNameHi} (अनुमानित लागत ₹${c.totalProductionCostInr.toLocaleString()}, संभावित मुनाफा ₹${c.estimatedNetProfitInr.toLocaleString()})`).join(' और ')} सबसे उपयुक्त विकल्प हैं। ये अनुमान नमूना संदर्भ डेटा पर आधारित हैं।`
          : `For an estimated budget around ₹${budget.toLocaleString()} on 1 acre, lower-input crops like ${topAffordable
              .map(
                (c) =>
                  `${c.cropName} (est. cost ₹${c.totalProductionCostInr.toLocaleString()}, est. net profit ₹${c.estimatedNetProfitInr.toLocaleString()}/acre in ${c.season})`,
              )
              .join(' and ')} fit best. Note: costs and returns are sample reference estimates, not guaranteed.`;
    } else {
      const lowestCost = topAffordable[0];
      draftReply = lowestCost
        ? `Most commercial crops on 1 acre require ₹${lowestCost.totalProductionCostInr.toLocaleString()}+ in sample input costs. ${lowestCost.cropName} (${lowestCost.season}) has our lowest estimated input cost (~₹${lowestCost.totalProductionCostInr.toLocaleString()}/acre), or you can start on a 0.5-acre plot to stay within ₹${budget.toLocaleString()}.`
        : 'Open the Profit Calculator to customize seed, fertilizer, and labor costs for your exact budget.';
    }
    actions = [
      { label: 'Calculate Profit', route: `/profitability${topAffordable[0] ? `?crop=${topAffordable[0].cropId}` : ''}`, variant: 'primary' },
      { label: 'Start Farm Assessment', route: '/advisor', variant: 'secondary' },
    ];
    suggestedQuestions = [
      'Which crops require less water?',
      'Which crop gives the highest profit?',
      'What can I grow this month?',
    ];
    dataSourceNote = 'Sample Input Cost & Agmarknet Reference Estimates (not guaranteed)';
  }
  // 5. Guided Multi-turn Recommendation Flow OR Direct Contextual Recommendation
  else if (
    slots.pendingQuestion ||
    /which crop should i grow|what should i grow|recommend.*crop|suggest.*crop|best crop for my farm|कौन सी फसल/i.test(
      lower,
    )
  ) {
    intent = 'guided_recommendation';

    // Check which critical slots are still missing
    if (!slots.district) {
      slots.pendingQuestion = 'district';
      draftReply =
        lang === 'hi'
          ? 'मैं आपके खेत के लिए सबसे अच्छी फसल चुनने में मदद करूंगा। सबसे पहले बताएं—आपका खेत किस जिले या राज्य में है? (जैसे: पुणे, लुधियाना, इंदौर, कटक या जोधपुर)'
          : 'I can help find the best crop for your farm! First, which district or state is your farm located in? (For example: Pune, Ludhiana, Indore, Cuttack, or Jodhpur)';
      suggestedQuestions = ['Pune, Maharashtra', 'Ludhiana, Punjab', 'Jodhpur, Rajasthan'];
      actions = [{ label: 'Start Farm Assessment', route: '/advisor', variant: 'secondary' }];
    } else if (!slots.irrigation) {
      slots.pendingQuestion = 'irrigation';
      draftReply =
        lang === 'hi'
          ? `बढ़िया, ${slots.district} के लिए—आपके खेत में सिंचाई की क्या व्यवस्था है? (पूर्ण सिंचाई / सीमित सिंचाई / केवल बारिश पर निर्भर)`
          : `Got it (${slots.district}). What irrigation or water supply do you have on your field — full irrigation (borewell/canal), limited/supplemental irrigation, or rainfed only?`;
      suggestedQuestions = ['Full irrigation', 'Limited irrigation', 'Rainfed only'];
      actions = [{ label: 'Start Farm Assessment', route: '/advisor', variant: 'secondary' }];
    } else if (!slots.soilType) {
      slots.pendingQuestion = 'soil';
      draftReply =
        lang === 'hi'
          ? 'अंतिम सवाल—आपके खेत की मिट्टी किस प्रकार की है? (काली मिट्टी, दोमट, लाल, बलुई, जलोढ़ या मुझे नहीं पता)'
          : 'One last detail: what type of soil do you have — Black soil, Loamy, Red, Sandy, Alluvial, or "I don\'t know"?';
      suggestedQuestions = ['Black soil', 'Loamy soil', 'Red soil', "I don't know"];
      actions = [{ label: 'Start Farm Assessment', route: '/advisor', variant: 'secondary' }];
    } else {
      slots.pendingQuestion = null;
      const plan = runPlannerFromSlots(slots, forest, slots.season ?? 'All');
      const topCrops = plan.allSuitable.slice(0, 3);
      cropCards = topCrops.map(toChatCropCard);

      if (topCrops.length > 0) {
        const top = topCrops[0];
        draftReply =
          lang === 'hi'
            ? `${slots.district} (${slots.soilLabel ?? slots.soilType}, ${slots.irrigation}) के लिए सबसे उपयुक्त फसलें: ${topCrops.map((c) => `${c.cropNameHi} (${c.season}, उपयुक्तता ${c.suitabilityScore}/100, अनुमानित मुनाफा ₹${c.profitPerAcreInr.toLocaleString()}/एकड़)`).join('; ')}। ये नमूना मंडी भाव पर आधारित अनुमान हैं।`
            : `Based on ${slots.district} (${slots.soilLabel ?? slots.soilType}, ${slots.irrigation}), your top suitable options are ${topCrops
                .map(
                  (c) =>
                    `${c.cropName} (${c.season}, ${c.suitabilityScore}/100 match, est. ₹${c.profitPerAcreInr.toLocaleString()}/acre, ${c.waterRequirement} water)`,
                )
                .join(' and ')}. High-water crops that clash with your irrigation are automatically filtered out.`;
        actions = [
          { label: 'View Crop Details', route: `/crops/${top.cropId}`, variant: 'primary' },
          { label: 'Calculate Profit', route: `/profitability?crop=${top.cropId}`, variant: 'secondary' },
          { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'secondary' },
        ];
      } else {
        draftReply =
          'No crops cleared all water and soil constraints simultaneously. Try switching to drought-tolerant crops like Millet or Chickpea in the Seasonal Planner.';
        actions = [{ label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'primary' }];
      }
      suggestedQuestions = [
        'Compare top crops profit',
        'What is the weather forecast?',
        'How much budget is needed?',
      ];
      dataSourceNote = 'AgriSmart Random Forest + Seasonal Profit Planner (Sample market baselines)';
    }
  }
  // 6. Specific Crop Suitability or Duration Questions
  else if (mentionedCrops.length === 1) {
    intent = 'single_crop';
    const crop = mentionedCrops[0];
    const plan = runPlannerFromSlots(slots, forest, 'All');
    const suitableEval = plan.allSuitable.find((c) => c.cropId === crop.id);
    const excludedEval = plan.excludedCrops.find((c) => c.cropId === crop.id);
    const cropProfile = CROP_SEASON_PROFILES.find((p) => p.cropId === crop.id);
    const market = MARKET_MAP[crop.id];

    if (suitableEval) {
      cropCards = [toChatCropCard(suitableEval)];
    }

    if (/when.*plant|sow|window|time|कब\s*बोएं/i.test(lower)) {
      const regionWin = resolveRegionWindow(slots.state ?? 'Maharashtra');
      const sowingText = cropProfile
        ? `${cropProfile.plantingWindowLabel} (${cropProfile.season} season, harvest ${cropProfile.harvestWindowLabel})`
        : crop.growingSeasons.join(', ');
      draftReply =
        lang === 'hi'
          ? `${crop.nameHi} की बुवाई का सामान्य समय ${sowingText} है। ${regionWin.regionLabel} के लिए खरीफ बुवाई ${regionWin.kharifSowing} और रबी बुवाई ${regionWin.rabiSowing} के आसपास होती है।`
          : `The typical planting window for ${crop.name} is ${sowingText}, with a ${crop.durationDaysMin}–${crop.durationDaysMax} day duration. Regional schedule (${regionWin.regionLabel}): Kharif ${regionWin.kharifSowing}, Rabi ${regionWin.rabiSowing}.`;
    } else if (/duration|short|days|time|harvest|कितने\s*दिन/i.test(lower)) {
      draftReply = `${crop.name} matures in ${crop.durationDaysMin}–${crop.durationDaysMax} days across ${crop.growingSeasons.join('/')} season(s), requiring ${crop.waterRequirement} water (${crop.waterRequirementMm}).`;
    } else if (excludedEval) {
      draftReply = `${crop.name} is currently NOT recommended for your saved/current conditions: ${excludedEval.exclusionReason} Consider lower-water alternatives like Chickpea, Lentil, or Millet.`;
    } else if (suitableEval) {
      draftReply =
        lang === 'hi'
          ? `हाँ, ${crop.nameHi} आपके वर्तमान पैरामीटर (${slots.district ?? 'चयनित क्षेत्र'}) के लिए उपयुक्त है — उपयुक्तता स्कोर ${suitableEval.suitabilityScore}/100, पानी की आवश्यकता: ${suitableEval.waterRequirement}, और नमूना मंडी भाव (₹${market?.recentPriceInrPerKg ?? crop.samplePriceInrPerKg}/kg) पर अनुमानित शुद्ध लाभ लगभग ₹${suitableEval.profitPerAcreInr.toLocaleString()}/एकड़ है।`
          : `Yes, ${crop.name} is suitable for ${slots.district ?? 'your farm profile'} (${suitableEval.season} season, ${suitableEval.suitabilityScore}/100 suitability score). It takes ${suitableEval.durationDays} days, needs ${suitableEval.waterRequirement} water, and offers an estimated ₹${suitableEval.profitPerAcreInr.toLocaleString()}/acre net return (break-even ₹${suitableEval.breakEvenPriceInrPerKg}/kg, sample reference prices).`;
    } else {
      draftReply = `${crop.name} (${crop.scientificName}) grows best in ${crop.suitableSoilTypes.join(', ')} soil at pH ${crop.preferredPhMin}–${crop.preferredPhMax}, ${crop.preferredTempMin}–${crop.preferredTempMax}°C, during ${crop.growingSeasons.join('/')} season(s).`;
    }

    actions = [
      { label: 'View Crop Details', route: `/crops/${crop.id}`, variant: 'primary' },
      { label: 'Calculate Profit', route: `/profitability?crop=${crop.id}`, variant: 'secondary' },
    ];
    suggestedQuestions = [
      `Compare ${crop.name.toLowerCase()} and chickpea`,
      'What can I grow this month?',
      'Which crop gives the highest profit?',
    ];
    dataSourceNote = 'ICAR/FAO Crop Catalog + Sample Agmarknet Reference';
  }
  // 7. "What can I grow this month?" / Current Month Planting Window
  else if (/this month|grow now|right now|current season|today|इस\s*महीने|अभी\s*क्या/i.test(lower)) {
    intent = 'grow_this_month';
    const plan = runPlannerFromSlots(slots, forest, 'All');
    const nowCrops =
      plan.bestToGrowNow.openWindowCrops.length > 0
        ? plan.bestToGrowNow.openWindowCrops.slice(0, 3)
        : plan.bestToGrowNow.upcomingWindowCrops.slice(0, 3);
    cropCards = nowCrops.map(toChatCropCard);

    draftReply =
      lang === 'hi'
        ? `वर्तमान चरण (${plan.bestToGrowNow.currentSeasonPhase}): ${plan.bestToGrowNow.advisory} शीर्ष विकल्प: ${nowCrops.map((c) => `${c.cropNameHi} (${c.season}, बुवाई: ${c.plantingWindow})`).join(', ')}।`
        : `${plan.bestToGrowNow.currentSeasonPhase} (${plan.bestToGrowNow.referenceDate}): ${plan.bestToGrowNow.advisory} Top options: ${nowCrops
            .map((c) => `${c.cropName} (${c.season}, sowing ${c.plantingWindow}, est. ₹${c.profitPerAcreInr.toLocaleString()}/acre)`)
            .join('; ')}.`;

    actions = [
      { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'primary' },
      { label: 'Start Farm Assessment', route: '/advisor', variant: 'secondary' },
    ];
    suggestedQuestions = [
      'Which crops can I grow in Kharif?',
      'What should I plant in Rabi?',
      'Which crops require less water?',
    ];
    dataSourceNote = 'Seasonal Planting Calendar + Sample Market Reference';
  }
  // 8. Seasonal Questions (Kharif / Rabi / Zaid)
  else if (/\b(kharif|rabi|zaid|summer|winter|monsoon|खरीफ|रबी|जायद)\b/i.test(lower)) {
    intent = 'seasonal';
    const targetSeason = /\b(rabi|winter|रबी)\b/i.test(lower)
      ? 'Rabi'
      : /\b(zaid|summer|जायद)\b/i.test(lower)
        ? 'Zaid'
        : 'Kharif';
    const plan = runPlannerFromSlots(slots, forest, targetSeason);
    const seasonCrops = plan.allSuitable.filter((c) => c.season === targetSeason).slice(0, 3);
    cropCards = seasonCrops.map(toChatCropCard);

    const regionNote = REGIONAL_SEASON_WINDOWS[0];
    draftReply =
      lang === 'hi'
        ? `${targetSeason} सीजन के लिए शीर्ष उपयुक्त फसलें: ${seasonCrops.map((c) => `${c.cropNameHi} (बुवाई: ${c.plantingWindow}, अनुमानित लाभ ₹${c.profitPerAcreInr.toLocaleString()}/एकड़)`).join('; ')}।`
        : `For the ${targetSeason} season (${slots.district ?? 'general farm profile'}), top suitable crops are ${seasonCrops
            .map(
              (c) =>
                `${c.cropName} (sowing ${c.plantingWindow}, ${c.waterRequirement} water, est. ₹${c.profitPerAcreInr.toLocaleString()}/acre)`,
            )
            .join('; ')}. Note that sowing dates vary by region (${regionNote.regionLabel}).`;

    actions = [
      { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'primary' },
      ...(seasonCrops[0]
        ? [{ label: 'View Crop Details', route: `/crops/${seasonCrops[0].cropId}`, variant: 'secondary' as const }]
        : []),
    ];
    suggestedQuestions = [
      'What can I grow this month?',
      'Which crop gives the highest profit?',
      'Which crops require less water?',
    ];
    dataSourceNote = 'AgriSmart Seasonal Profit Planner (Sample market reference)';
  }
  // 9. Soil Type / pH / Nutrients / Unknown Soil Questions
  else if (/black soil|red soil|alluvial|sandy|clay|loamy|soil|ph|npk|nitrogen|nutrient|मिट्टी/i.test(lower)) {
    intent = 'soil';
    if (/don't know|not sure|unknown|पता नहीं|जानकारी नहीं/i.test(lower)) {
      draftReply =
        lang === 'hi'
          ? 'यदि आपको अपनी मिट्टी का प्रकार या pH नहीं पता है, तो चिंता न करें! आप हमारे "Farm Assessment" में "I don\'t know" चुन सकते हैं—AgriSmart AI आपके जिले के आधार पर अनुमान लगाता है और स्पष्ट रूप से बताता है कि कौन से मान अनुमानित हैं। सटीक सुझाव के लिए नजदीकी कृषि विज्ञान केंद्र (KVK) से मृदा स्वास्थ्य कार्ड बनवाएं।'
          : 'No problem if you do not know your exact soil type or pH! In our Farm Assessment, simply choose "I don\'t know" — AgriSmart AI uses safe regional defaults and clearly labels the uncertainty level. For lab accuracy, you can check a Soil Health Card at your local KVK.';
      actions = [{ label: 'Start Farm Assessment', route: '/advisor', variant: 'primary' }];
    } else if (/ph\b|npk|nitrogen|phosphorus|potassium|testing/i.test(lower)) {
      draftReply =
        'Most Indian crops prefer a soil pH between 6.0 and 7.5. Nitrogen (N) drives leafy growth, Phosphorus (P) supports root and pod development (key for pulses like Chickpea and Soybean), and Potassium (K) improves drought tolerance and grain weight. Enter your soil test numbers in Recommend or Farm Assessment for a tailored match.';
      actions = [
        { label: 'Enter Soil Inputs', route: '/recommend', variant: 'primary' },
        { label: 'Start Farm Assessment', route: '/advisor', variant: 'secondary' },
      ];
    } else {
      const plan = runPlannerFromSlots(slots, forest, 'All');
      const soilMatched = plan.allSuitable.slice(0, 3);
      cropCards = soilMatched.map(toChatCropCard);
      const soilName = slots.soilLabel ?? slots.soilType ?? 'your soil';
      draftReply =
        lang === 'hi'
          ? `${soilName} के लिए उपयुक्त प्रमुख फसलें: ${soilMatched.map((c) => `${c.cropNameHi} (${c.season}, उपयुक्तता ${c.suitabilityScore}/100)`).join(', ')}।`
          : `For ${soilName}, well-matched crops include ${soilMatched
              .map(
                (c) =>
                  `${c.cropName} (${c.season}, ${c.suitabilityScore}/100 suitability, ${c.waterRequirement} water)`,
              )
              .join(', ')}.`;
      actions = [
        { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'primary' },
        ...(soilMatched[0]
          ? [{ label: 'View Crop Details', route: `/crops/${soilMatched[0].cropId}`, variant: 'secondary' as const }]
          : []),
      ];
    }
    suggestedQuestions = [
      'Which crop should I grow this season?',
      'Which crops require less water?',
      'What can I grow with a ₹10,000 budget?',
    ];
    dataSourceNote = 'AgriSmart Soil & Agronomic Compatibility Engine';
  }
  // 10. Low Water / Drought-tolerant / Shorter Duration / 1 Acre / Highest Profit Questions
  else if (/less water|low water|drought|water|dry|कम\s*पानी/i.test(lower)) {
    intent = 'low_water';
    const plan = runPlannerFromSlots(
      { ...slots, irrigation: 'Supplemental irrigation', waterAvailability: 'Low' },
      forest,
      'All',
    );
    const lowWater = plan.allSuitable
      .filter((c) => c.waterRequirement === 'Low')
      .slice(0, 3);
    cropCards = lowWater.map(toChatCropCard);
    draftReply =
      lang === 'hi'
        ? `कम पानी में उगने वाली श्रेष्ठ फसलें: ${lowWater.map((c) => `${c.cropNameHi} (${c.season}, अवधि ${c.durationDays} दिन, अनुमानित मुनाफा ₹${c.profitPerAcreInr.toLocaleString()}/एकड़)`).join('; ')}।`
        : `Low-water crops ideal for limited irrigation or rainfed conditions include ${lowWater
            .map(
              (c) =>
                `${c.cropName} (${c.season}, ${c.durationDays} days, est. ₹${c.profitPerAcreInr.toLocaleString()}/acre)`,
            )
            .join('; ')}.`;
    actions = [
      { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'primary' },
      { label: 'Start Farm Assessment', route: '/advisor', variant: 'secondary' },
    ];
    suggestedQuestions = [
      'Which crop has a shorter growing period?',
      'Compare chickpea and wheat profit',
      'What can I grow this month?',
    ];
  } else if (/short|fast|quick|growing period|कम\s*समय|जल्दी/i.test(lower)) {
    intent = 'short_duration';
    const plan = runPlannerFromSlots(slots, forest, 'All');
    const shortest = [...plan.allSuitable]
      .sort((a, b) => a.durationDays - b.durationDays)
      .slice(0, 3);
    cropCards = shortest.map(toChatCropCard);
    draftReply = `Crops with shorter growing periods are ${shortest
      .map((c) => `${c.cropName} (${c.durationDays} days in ${c.season}, ${c.waterRequirement} water)`)
      .join(', ')}. Shorter-duration crops free up the field faster for the next seasonal rotation.`;
    actions = [
      { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'primary' },
      ...(shortest[0]
        ? [{ label: 'View Crop Details', route: `/crops/${shortest[0].cropId}`, variant: 'secondary' as const }]
        : []),
    ];
    suggestedQuestions = [
      'What can I grow on one acre?',
      'Which crops require less water?',
      'What can I grow this month?',
    ];
  } else if (/profit|highest|earn|income|revenue|break-even|मुनाफा|लाभ|कमाई/i.test(lower)) {
    intent = 'highest_profit';
    const plan = runPlannerFromSlots(slots, forest, slots.season ?? 'All');
    const topProfit = [...plan.allSuitable]
      .sort((a, b) => b.profitPerAcreInr - a.profitPerAcreInr)
      .slice(0, 3);
    cropCards = topProfit.map(toChatCropCard);
    draftReply =
      lang === 'hi'
        ? `नमूना मंडी भाव के अनुसार सर्वाधिक अनुमानित मुनाफे वाली उपयुक्त फसलें: ${topProfit.map((c) => `${c.cropNameHi} (${c.season}, अनुमानित शुद्ध लाभ ₹${c.profitPerAcreInr.toLocaleString()}/एकड़, जोखिम: ${c.riskLevel})`).join('; ')}। ध्यान दें: यह गारंटीकृत आय नहीं है।`
        : `Among suitable crops for your profile, the highest estimated net profits per acre (using sample Agmarknet/MSP reference prices, not guaranteed) are: ${topProfit
            .map(
              (c) =>
                `${c.cropName} (${c.season}: ~₹${c.profitPerAcreInr.toLocaleString()}/acre, ${c.riskLevel} risk, break-even ₹${c.breakEvenPriceInrPerKg}/kg)`,
            )
            .join('; ')}.`;
    actions = [
      { label: 'Calculate Profit', route: `/profitability${topProfit[0] ? `?crop=${topProfit[0].cropId}` : ''}`, variant: 'primary' },
      { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'secondary' },
    ];
    suggestedQuestions = [
      'Compare wheat and chickpea profit',
      'What can I grow with a ₹10,000 budget?',
      'Which crops require less water?',
    ];
    dataSourceNote = 'Sample Agmarknet/MSP Market Reference (Estimates only, not guaranteed)';
  } else if (/acre|hectare|land|एकड़/i.test(lower)) {
    intent = 'farm_size';
    const { area, unit } = defaultAreaParams(slots);
    const plan = runPlannerFromSlots({ ...slots, farmArea: area, areaUnit: unit }, forest, 'All');
    const topThree = plan.allSuitable.slice(0, 3);
    cropCards = topThree.map(toChatCropCard);
    draftReply = `On ${area} ${unit} (${slots.district ?? 'general conditions'}), top practical crops are ${topThree
      .map(
        (c) =>
          `${c.cropName} (${c.season}, est. net profit ₹${c.estimatedNetProfitInr.toLocaleString()}, input cost ₹${c.totalProductionCostInr.toLocaleString()})`,
      )
      .join('; ')}.`;
    actions = [
      { label: 'Calculate Profit', route: '/profitability', variant: 'primary' },
      { label: 'Start Farm Assessment', route: '/advisor', variant: 'secondary' },
    ];
    suggestedQuestions = [
      'Which crop gives the highest profit?',
      'Which crops require less water?',
      'What can I grow this month?',
    ];
  } else {
    // 11. General Greeting / Fallback Intent
    intent = 'general_guidance';
    draftReply =
      lang === 'hi'
        ? 'नमस्ते! मैं आपकी फसल चुनने, बुवाई का सही समय जानने, मौसम जांचने और अनुमानित मुनाफे की गणना करने में मदद कर सकता हूँ। आप मुझे अपने जिले, मिट्टी या सिंचाई के बारे में बताएं या नीचे दिए गए प्रश्नों में से एक चुनें।'
        : 'Namaste! I can help you choose suitable crops, check Kharif/Rabi/Zaid planting windows, inspect weather forecasts, and estimate farm profitability. Tell me your district, soil type, and water supply — or try one of the quick questions below!';
    actions = [
      { label: 'Start Farm Assessment', route: '/advisor', variant: 'primary' },
      { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'secondary' },
    ];
    suggestedQuestions = [
      'Which crop should I grow this season?',
      'What can I grow this month?',
      'Which crops require less water?',
      'Compare wheat and chickpea profit',
    ];
  }

  // Only invoke Gemini polish on substantive advisory responses (not deterministic slot prompts)
  let usedGemini = false;
  let finalReply = draftReply;
  if (intent !== 'guided_recommendation' || !slots.pendingQuestion) {
    const cardSummary = cropCards
      .map(
        (c) =>
          `${c.cropName} (${c.season}): suitability ${c.suitabilityScore}/100, water ${c.waterRequirement}, ${c.durationDays}d, est. profit ₹${c.estimatedProfitPerAcreInr}/acre, risk ${c.riskLevel}.`,
      )
      .join(' ');
    const enhanced = await maybeEnhanceWithGemini(
      req,
      draftReply,
      `Intent: ${intent}\nData Source: ${dataSourceNote}\nDraft: ${draftReply}\nCrop Cards: ${cardSummary}`,
      lang,
    );
    finalReply = enhanced.reply;
    usedGemini = enhanced.usedGemini;
  }

  return {
    reply: finalReply,
    language: lang,
    cropCards,
    actions,
    suggestedQuestions,
    collectedSlots: slots,
    dataSourceNote,
    usedGemini,
    intent,
  };
}
