import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CloudSun,
  Crosshair,
  Loader2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Search,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AppShell } from '../components/AppShell.tsx';
import {
  AssessmentProgress,
  getStageForStepId,
} from '../components/advisor/AssessmentProgress.tsx';
import {
  SeasonChoiceSymbol,
  SoilTextureIllustration,
} from '../components/advisor/FarmerChat.tsx';
import { FarmProfileSummary } from '../components/advisor/FarmProfileSummary.tsx';
import { AssistantAvatar, FarmerAvatar } from '../components/FarmerAvatars.tsx';
import { PersonalizedCropPlanView } from '../components/PersonalizedCropPlanView.tsx';
import { ADVISOR_DEMO_PROFILES } from '../data/advisorDemoProfiles.ts';
import { CROPS_CATALOG } from '../data/cropsCatalog.ts';
import { ADVISOR_COPY } from '../i18n/advisorTranslations.ts';
import { apiClient } from '../services/apiClient.ts';
import type {
  AdvisorAnalysisResult,
  AdvisorAnswers,
  AdvisorLanguage,
  FarmingGoalChoice,
  IrrigationChoice,
  LandSizeBand,
  RainfallChoice,
  SoilChoice,
  StartTimingChoice,
  WaterSupplyChoice,
  WeatherChoice,
} from '../types/advisor.ts';
import type { WeatherResponse } from '../types/agri.ts';

type AssistantStage = 'welcome' | 'interview' | 'analyzing' | 'results';

type StepId =
  | 'location'
  | 'land'
  | 'soil'
  | 'ph'
  | 'nutrientsTested'
  | 'nutrientsValues'
  | 'rainfall'
  | 'weather'
  | 'irrigation'
  | 'rainfallDependence'
  | 'waterSupply'
  | 'startTiming'
  | 'previousCrop'
  | 'preferredCrop'
  | 'goal'
  | 'budget'
  | 'sellingPrice';

const STORAGE_KEY = 'agrismart_advisor_state_v1';

const DEFAULT_ANSWERS: AdvisorAnswers = {
  language: 'en',
  state: 'Maharashtra',
  district: 'Nashik',
  villageOrCity: '',
  latitude: null,
  longitude: null,
  landSizeBand: '1–3 acres',
  farmArea: 2,
  areaUnit: 'acres',
  soilChoice: 'Black soil',
  phKnown: false,
  phValue: null,
  nutrientsTested: false,
  nitrogen: null,
  phosphorus: null,
  potassium: null,
  rainfallChoice: 'Moderate',
  weatherChoice: 'Moderate',
  liveWeatherTemp: null,
  liveWeatherHumidity: null,
  liveWeatherNote: '',
  irrigationChoice: 'Well or borewell',
  rainfallDependenceNote: '',
  waterSupply: 'Moderate',
  startTiming: 'Now',
  chosenDate: new Date().toISOString().slice(0, 10),
  previousCrop: 'Soybean',
  hasPreferredCrop: false,
  preferredCropId: 'wheat',
  farmingGoal: 'Balanced profit and risk',
  budgetAmountInr: 18000,
  budgetUnit: 'per_acre',
  knowsLocalPrice: false,
  customPriceInr: null,
  customPriceUnit: 'kg',
  demoProfileId: null,
};

const ANALYSIS_STEPS = [
  'Soil assessment',
  'Weather assessment',
  'Seasonal suitability',
  'Water availability',
  'Market price analysis',
  'Profit estimation',
  'Crop ranking',
];

const STEP_HINTS: Record<StepId, string> = {
  location: 'Your district determines seasonal sowing windows and regional weather patterns.',
  land: 'Area lets us estimate total yield, input budget, and potential net return.',
  soil: 'Pick the closest visual match—if unsure, choose "I don\'t know" to continue safely.',
  ph: 'Soil acidity affects nutrient uptake. Skip if you have not tested your soil pH.',
  nutrientsTested: 'Only enter NPK test results if you already have a soil health card.',
  nutrientsValues: 'Enter N, P, and K in kg/ha from your soil test report.',
  rainfall: 'Helps balance crop water needs against typical seasonal monsoon/winter rain.',
  weather: 'Local temperature and humidity prevent recommending heat- or frost-sensitive crops.',
  irrigation: 'Determines whether water-intensive crops are feasible or too risky.',
  rainfallDependence: 'Clarifies moisture risk when reliable canal or borewell water is absent.',
  waterSupply: 'Matches crop irrigation frequency to what your farm can actually supply.',
  startTiming: 'Filters crops whose sowing window aligns with when you want to plant.',
  previousCrop: 'Supports healthy crop rotation and soil nutrient recovery.',
  preferredCrop: 'We will check whether your preferred crop fits your soil, water, and budget.',
  goal: 'Ranks recommendations toward maximum return, lower risk, water savings, or quick harvest.',
  budget: 'Helps highlight affordable crops when input capital is limited.',
  sellingPrice: 'Optional local mandi price override; otherwise we use documented market baselines.',
};

const SPEECH_LANG_MAP: Record<AdvisorLanguage, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
};

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export const FarmerAssistantPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [stage, setStage] = useState<AssistantStage>('welcome');
  const [answers, setAnswers] = useState<AdvisorAnswers>(DEFAULT_ANSWERS);
  const [stepIdx, setStepIdx] = useState(0);
  const [maxReachedStage, setMaxReachedStage] = useState(1);
  const [analysisResult, setAnalysisResult] = useState<AdvisorAnalysisResult | null>(null);
  const [hasSavedSession, setHasSavedSession] = useState(false);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  const [geoQuery, setGeoQuery] = useState('');
  const [geoResults, setGeoResults] = useState<
    Array<{ name: string; admin1?: string; country?: string; latitude: number; longitude: number }>
  >([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [localWeather, setLocalWeather] = useState<WeatherResponse | null>(null);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  const [analysisProgressIdx, setAnalysisProgressIdx] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [speakingQuestion, setSpeakingQuestion] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const language = answers.language;
  const copy = ADVISOR_COPY[language] ?? ADVISOR_COPY.en;

  const persistState = (
    nextAnswers: AdvisorAnswers,
    nextStepIdx: number,
    nextResult: AdvisorAnalysisResult | null,
  ) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          answers: nextAnswers,
          stepIdx: nextStepIdx,
          analysisResult: nextResult,
          updatedAt: new Date().toISOString(),
        }),
      );
      setHasSavedSession(true);
    } catch {
      // Ignore storage limits
    }
  };

  const activeSteps: StepId[] = useMemo(() => {
    const steps: StepId[] = ['location', 'land', 'soil', 'ph', 'nutrientsTested'];
    if (answers.nutrientsTested) {
      steps.push('nutrientsValues');
    }
    steps.push('rainfall', 'weather', 'irrigation');
    if (
      answers.irrigationChoice === 'Rainwater only' ||
      answers.irrigationChoice === 'No reliable water source'
    ) {
      steps.push('rainfallDependence');
    }
    steps.push(
      'waterSupply',
      'startTiming',
      'previousCrop',
      'preferredCrop',
      'goal',
      'budget',
      'sellingPrice',
    );
    return steps;
  }, [answers.nutrientsTested, answers.irrigationChoice]);

  const safeStepIdx = Math.min(stepIdx, activeSteps.length - 1);
  const currentStepId = activeSteps[safeStepIdx] ?? 'location';
  const activeStageNum = stage === 'results' ? 6 : getStageForStepId(currentStepId);

  useEffect(() => {
    setMaxReachedStage((prev) => Math.max(prev, activeStageNum));
  }, [activeStageNum]);

  const runAnalysisFlow = async (targetAnswers: AdvisorAnswers) => {
    setStage('analyzing');
    setAnalysisError(null);
    setAnalysisProgressIdx(0);

    const timer = window.setInterval(() => {
      setAnalysisProgressIdx((prev) =>
        prev < ANALYSIS_STEPS.length - 1 ? prev + 1 : prev,
      );
    }, 200);

    try {
      const result = await apiClient.analyzeAdvisorInterview(targetAnswers);
      window.clearInterval(timer);
      setAnalysisProgressIdx(ANALYSIS_STEPS.length - 1);
      setAnalysisResult(result);
      persistState(targetAnswers, activeSteps.length - 1, result);
      window.setTimeout(() => {
        setStage('results');
      }, 260);
    } catch (err) {
      window.clearInterval(timer);
      setAnalysisError(
        err instanceof Error ? err.message : 'Unable to analyze farm conditions.',
      );
      setStage('interview');
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { answers?: AdvisorAnswers };
        if (parsed.answers) setHasSavedSession(true);
      }
    } catch {
      // Ignore corrupt storage
    }

    const demoParam = searchParams.get('demo');
    const voiceParam = searchParams.get('voice');
    if (demoParam) {
      const profile = ADVISOR_DEMO_PROFILES.find((p) => p.id === demoParam);
      if (profile) {
        setAnswers(profile.answers);
        runAnalysisFlow(profile.answers);
        return;
      }
    }
    if (voiceParam === '1') {
      setStepIdx(0);
      setStage('interview');
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const getQuestionPrompt = (id: StepId): string => {
    switch (id) {
      case 'location':
        return copy.questions.location;
      case 'land':
        return copy.questions.land;
      case 'soil':
        return copy.questions.soil;
      case 'ph':
        return copy.questions.ph;
      case 'nutrientsTested':
        return copy.questions.nutrientsTested;
      case 'nutrientsValues':
        return copy.questions.nutrientsValues;
      case 'rainfall':
        return copy.questions.rainfall;
      case 'weather':
        return copy.questions.weather;
      case 'irrigation':
        return copy.questions.irrigation;
      case 'rainfallDependence':
        return copy.questions.rainfallDependence;
      case 'waterSupply':
        return copy.questions.waterSupply;
      case 'startTiming':
        return copy.questions.startTiming;
      case 'previousCrop':
        return copy.questions.previousCrop;
      case 'preferredCrop':
        return copy.questions.preferredCrop;
      case 'goal':
        return copy.questions.goal;
      case 'budget':
        return copy.questions.budget;
      case 'sellingPrice':
        return copy.questions.sellingPrice;
    }
  };

  const getStepAnswerSummary = (id: StepId): string => {
    switch (id) {
      case 'location':
        return `${answers.villageOrCity ? answers.villageOrCity + ', ' : ''}${answers.district}, ${answers.state}`;
      case 'land':
        return `${answers.landSizeBand} (${answers.farmArea} ${answers.areaUnit})`;
      case 'soil':
        return answers.soilChoice;
      case 'ph':
        return answers.phKnown && answers.phValue ? `pH ${answers.phValue}` : "I don't know";
      case 'nutrientsTested':
        return answers.nutrientsTested ? 'Yes, tested' : 'No';
      case 'nutrientsValues':
        return `N:${answers.nitrogen ?? '-'} P:${answers.phosphorus ?? '-'} K:${answers.potassium ?? '-'} kg/ha`;
      case 'rainfall':
        return answers.rainfallChoice;
      case 'weather':
        return answers.weatherChoice;
      case 'irrigation':
        return answers.irrigationChoice;
      case 'rainfallDependence':
        return answers.rainfallDependenceNote || 'Seasonal rainfall dependent';
      case 'waterSupply':
        return answers.waterSupply;
      case 'startTiming':
        return answers.startTiming === 'Choose a date'
          ? `Date: ${answers.chosenDate}`
          : answers.startTiming;
      case 'previousCrop':
        return answers.previousCrop;
      case 'preferredCrop':
        return answers.hasPreferredCrop
          ? CROPS_CATALOG.find((c) => c.id === answers.preferredCropId)?.name ?? 'Selected crop'
          : 'No, suggest best crop';
      case 'goal':
        return answers.farmingGoal;
      case 'budget':
        return answers.budgetAmountInr
          ? `₹${answers.budgetAmountInr.toLocaleString()} (${answers.budgetUnit === 'per_acre' ? 'per acre' : 'total'})`
          : 'Not specified';
      case 'sellingPrice':
        return answers.knowsLocalPrice && answers.customPriceInr
          ? `₹${answers.customPriceInr} / ${answers.customPriceUnit}`
          : 'Use available market data';
    }
  };

  const updateAnswers = (patch: Partial<AdvisorAnswers>) => {
    setValidationMsg(null);
    const next = { ...answers, ...patch };
    setAnswers(next);
    persistState(next, safeStepIdx, analysisResult);
  };

  const handleContinuePrevious = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        answers?: AdvisorAnswers;
        stepIdx?: number;
        analysisResult?: AdvisorAnalysisResult | null;
      };
      if (parsed.answers) setAnswers(parsed.answers);
      if (typeof parsed.stepIdx === 'number') setStepIdx(parsed.stepIdx);
      if (parsed.analysisResult) {
        setAnalysisResult(parsed.analysisResult);
        setStage('results');
      } else {
        setStage('interview');
      }
    } catch {
      setStage('interview');
    }
  };

  const handleRestart = () => {
    const fresh: AdvisorAnswers = { ...DEFAULT_ANSWERS, language: answers.language };
    setAnswers(fresh);
    setStepIdx(0);
    setMaxReachedStage(1);
    setAnalysisResult(null);
    setLocalWeather(null);
    setGpsNotice(null);
    setVoiceMessage(null);
    setValidationMsg(null);
    persistState(fresh, 0, null);
    setStage('interview');
  };

  const handleTryDemo = (profileId: string) => {
    const profile = ADVISOR_DEMO_PROFILES.find((p) => p.id === profileId);
    if (!profile) return;
    const demoAnswers: AdvisorAnswers = {
      ...profile.answers,
      language: answers.language,
    };
    setAnswers(demoAnswers);
    runAnalysisFlow(demoAnswers);
  };

  const handleGeocodeSearch = async () => {
    if (geoQuery.trim().length < 2) return;
    try {
      const res = await apiClient.geocode(geoQuery.trim());
      setGeoResults(res.results);
    } catch {
      setGeoResults([]);
    }
  };

  const fetchLiveWeatherForCoords = async (lat: number, lon: number, label: string) => {
    setWeatherLoading(true);
    try {
      const w = await apiClient.getWeather(lat, lon, label);
      setLocalWeather(w);
      updateAnswers({
        latitude: lat,
        longitude: lon,
        liveWeatherTemp: w.current.temperature,
        liveWeatherHumidity: w.current.humidity,
        liveWeatherNote: w.isFallback
          ? `Weather fallback used for ${label} (short-term sample forecast, distinct from seasonal climate averages).`
          : `Live Open-Meteo 7-day forecast fetched for ${label} (${w.current.temperature}°C, ${w.current.humidity}% RH; distinct from seasonal climate averages).`,
      });
    } catch {
      setGpsNotice('Weather fetch failed; seasonal climate averages will be used.');
    } finally {
      setWeatherLoading(false);
    }
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNotice('Browser GPS is not available on this device. Please type your location.');
      return;
    }
    setGpsNotice('Requesting GPS permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setGpsNotice(
          `GPS coordinates captured (${latitude.toFixed(3)}, ${longitude.toFixed(3)}). Fetching live weather...`,
        );
        fetchLiveWeatherForCoords(
          latitude,
          longitude,
          `${answers.district || 'GPS Farm'}, ${answers.state || 'India'}`,
        );
      },
      () => {
        setGpsNotice('GPS permission declined or unavailable. Please enter your State and District.');
      },
      { timeout: 6000 },
    );
  };

  const handleSpeakQuestion = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingQuestion) {
      window.speechSynthesis.cancel();
      setSpeakingQuestion(false);
      return;
    }
    const text = getQuestionPrompt(currentStepId);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG_MAP[language];
    u.onend = () => setSpeakingQuestion(false);
    u.onerror = () => setSpeakingQuestion(false);
    window.speechSynthesis.cancel();
    setSpeakingQuestion(true);
    window.speechSynthesis.speak(u);
  };

  const applySpokenTranscript = (transcript: string) => {
    const clean = transcript.trim();
    const lower = clean.toLowerCase();
    setVoiceMessage(`Heard: "${clean}"`);

    const numMatch = lower.match(/(\d+(\.\d+)?)/);
    const parsedNum = numMatch ? Number(numMatch[1]) : null;

    switch (currentStepId) {
      case 'location':
        updateAnswers({ district: clean });
        break;
      case 'land':
        if (parsedNum && parsedNum > 0) {
          updateAnswers({ landSizeBand: 'Exact area', farmArea: parsedNum });
        }
        break;
      case 'soil':
        if (lower.includes('black')) updateAnswers({ soilChoice: 'Black soil' });
        else if (lower.includes('red')) updateAnswers({ soilChoice: 'Red soil' });
        else if (lower.includes('alluvial')) updateAnswers({ soilChoice: 'Alluvial soil' });
        else if (lower.includes('sandy')) updateAnswers({ soilChoice: 'Sandy soil' });
        else if (lower.includes('clay')) updateAnswers({ soilChoice: 'Clay soil' });
        else if (lower.includes('loam')) updateAnswers({ soilChoice: 'Loamy soil' });
        else if (lower.includes('know')) updateAnswers({ soilChoice: "I don't know" });
        break;
      case 'ph':
        if (parsedNum && parsedNum >= 3.5 && parsedNum <= 9.5) {
          updateAnswers({ phKnown: true, phValue: parsedNum });
        } else if (lower.includes('know') || lower.includes('no')) {
          updateAnswers({ phKnown: false, phValue: null });
        }
        break;
      case 'nutrientsTested':
        if (lower.includes('yes') || lower.includes('हाँ') || lower.includes('होय')) {
          updateAnswers({ nutrientsTested: true });
        } else if (lower.includes('no') || lower.includes('नहीं') || lower.includes('नाही')) {
          updateAnswers({ nutrientsTested: false });
        }
        break;
      case 'rainfall':
        if (lower.includes('low') || lower.includes('कम')) updateAnswers({ rainfallChoice: 'Low' });
        else if (lower.includes('high') || lower.includes('अधिक')) updateAnswers({ rainfallChoice: 'High' });
        else if (lower.includes('moderate') || lower.includes('मध्यम')) updateAnswers({ rainfallChoice: 'Moderate' });
        break;
      case 'waterSupply':
        if (lower.includes('limit') || lower.includes('कम')) updateAnswers({ waterSupply: 'Limited' });
        else if (lower.includes('regular') || lower.includes('नियमित')) updateAnswers({ waterSupply: 'Regular supply' });
        else updateAnswers({ waterSupply: 'Moderate' });
        break;
      case 'budget':
        if (parsedNum && parsedNum > 0) {
          updateAnswers({ budgetAmountInr: parsedNum });
        }
        break;
      case 'sellingPrice':
        if (parsedNum && parsedNum > 0) {
          updateAnswers({ knowsLocalPrice: true, customPriceInr: parsedNum });
        }
        break;
      default:
        break;
    }
  };

  const handleToggleVoiceInput = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      setVoiceMessage(copy.micUnsupported);
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = SPEECH_LANG_MAP[language];
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const text = event.results[0]?.[0]?.transcript ?? '';
        if (text) applySpokenTranscript(text);
      };
      rec.onerror = () => {
        setVoiceMessage(copy.micUnsupported);
        setListening(false);
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      setVoiceMessage(copy.micListening);
      rec.start();
    } catch {
      setVoiceMessage(copy.micUnsupported);
      setListening(false);
    }
  };

  const validateCurrentStep = (): boolean => {
    if (currentStepId === 'location') {
      if (!answers.state.trim() || !answers.district.trim()) {
        setValidationMsg('Please enter both your State and District so we can match seasonal sowing windows.');
        return false;
      }
    }
    if (currentStepId === 'land' && (!Number.isFinite(answers.farmArea) || answers.farmArea <= 0)) {
      setValidationMsg('Please enter a valid farm area greater than zero.');
      return false;
    }
    if (currentStepId === 'ph' && answers.phKnown) {
      const v = Number(answers.phValue);
      if (!Number.isFinite(v) || v < 3.5 || v > 9.5) {
        setValidationMsg('Soil pH should be between 3.5 and 9.5, or select "I don\'t know".');
        return false;
      }
    }
    setValidationMsg(null);
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (safeStepIdx < activeSteps.length - 1) {
      const nextIdx = safeStepIdx + 1;
      setStepIdx(nextIdx);
      persistState(answers, nextIdx, analysisResult);
      setVoiceMessage(null);
    } else {
      runAnalysisFlow(answers);
    }
  };

  const handleBack = () => {
    setValidationMsg(null);
    if (safeStepIdx > 0) {
      const prevIdx = safeStepIdx - 1;
      setStepIdx(prevIdx);
      setVoiceMessage(null);
    }
  };

  const handleSkip = () => {
    setValidationMsg(null);
    switch (currentStepId) {
      case 'soil':
        updateAnswers({ soilChoice: "I don't know" });
        break;
      case 'ph':
        updateAnswers({ phKnown: false, phValue: null });
        break;
      case 'nutrientsTested':
        updateAnswers({ nutrientsTested: false });
        break;
      case 'rainfall':
        updateAnswers({ rainfallChoice: "I don't know" });
        break;
      case 'weather':
        updateAnswers({ weatherChoice: "I don't know" });
        break;
      case 'preferredCrop':
        updateAnswers({ hasPreferredCrop: false });
        break;
      case 'budget':
        updateAnswers({ budgetAmountInr: null });
        break;
      case 'sellingPrice':
        updateAnswers({ knowsLocalPrice: false, customPriceInr: null });
        break;
      default:
        break;
    }
    handleNext();
  };

  const handleJumpToStepKey = (key: string) => {
    const idx = activeSteps.indexOf(key as StepId);
    if (idx >= 0) {
      setStage('interview');
      setStepIdx(idx);
      setValidationMsg(null);
    }
  };

  const answeredSteps = activeSteps.slice(0, safeStepIdx);

  return (
    <AppShell
      title={copy.assistantName}
      subtitle="Guided AI Farm Assessment & Crop Advisor"
      actions={
        <div
          className="flex items-center bg-[var(--surface-raised)] p-0.5 rounded-lg border border-[var(--border)]"
          role="group"
          aria-label={copy.selectLanguage}
        >
          {(
            [
              { code: 'en', label: 'EN' },
              { code: 'hi', label: 'हिं' },
              { code: 'mr', label: 'मरा' },
            ] as Array<{ code: AdvisorLanguage; label: string }>
          ).map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => updateAnswers({ language: item.code })}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                language === item.code
                  ? 'bg-[var(--primary)] text-[var(--primary-contrast)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      }
    >
      {/* STAGE 1: WELCOME GREETING */}
      {stage === 'welcome' && (
        <div className="max-w-4xl mx-auto space-y-6 animate-agri-enter">
          <section className="agri-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start gap-5">
              <AssistantAvatar size={64} />
              <div className="space-y-2 flex-1">
                <p className="text-xs font-semibold text-[var(--primary)] uppercase tracking-wider">
                  {copy.assistantName}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-snug">
                  {copy.greeting}
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Simple one-question-at-a-time guidance covering your land, soil, rainfall, irrigation, budget, and preferred crops. No soil test report required.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStepIdx(0);
                  setStage('interview');
                }}
                className="agri-btn-press px-6 py-3.5 rounded-xl text-sm font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{copy.startAssessment}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setStepIdx(0);
                  setStage('interview');
                  window.setTimeout(() => handleToggleVoiceInput(), 250);
                }}
                className="agri-btn-press px-5 py-3.5 rounded-xl text-sm font-semibold bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>{copy.useVoiceInput}</span>
              </button>

              <div className="flex items-center gap-1.5 bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl px-3 py-2">
                <span className="text-xs font-medium text-[var(--text-secondary)] mr-1">
                  {copy.selectLanguage}:
                </span>
                {(
                  [
                    { code: 'en', label: 'English' },
                    { code: 'hi', label: 'हिन्दी' },
                    { code: 'mr', label: 'मराठी' },
                  ] as Array<{ code: AdvisorLanguage; label: string }>
                ).map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => updateAnswers({ language: l.code })}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                      language === l.code
                        ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface)]'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

              {hasSavedSession && (
                <button
                  type="button"
                  onClick={handleContinuePrevious}
                  className="px-5 py-3.5 rounded-xl text-sm font-semibold bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] transition-colors cursor-pointer"
                >
                  {copy.continuePrevious}
                </button>
              )}
            </div>
          </section>

          {/* Hackathon Try Demo Section */}
          <section className="agri-card p-6 space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {copy.tryDemo} — Interactive Farmer Profiles
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Test the full assessment and personalized crop plan immediately using three contrasting Indian farm profiles.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {ADVISOR_DEMO_PROFILES.map((prof) => (
                <div
                  key={prof.id}
                  className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                      {language === 'hi' ? prof.titleHi : prof.title}
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] mt-1.5">{prof.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTryDemo(prof.id)}
                    className="agri-btn-press w-full py-2.5 px-3 rounded-xl text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{copy.tryDemo}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* STAGE 2: TWO-COLUMN GUIDED FARM ASSESSMENT */}
      {stage === 'interview' && (
        <div className="space-y-5 pb-16 lg:pb-0">
          <AssessmentProgress
            activeStage={activeStageNum}
            maxReachedStage={maxReachedStage}
            onSelectStage={(s) => {
              const targetIdx = Math.min(s.firstStepIndex, activeSteps.length - 1);
              setStepIdx(targetIdx);
              setValidationMsg(null);
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT PANEL: Guided Chat & Touch Cards */}
            <div className="lg:col-span-7 space-y-4">
              {analysisError && (
                <div className="bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[var(--danger-text)] rounded-xl px-4 py-3 text-xs">
                  {analysisError}
                </div>
              )}

              {/* Compact Answered History */}
              {answeredSteps.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {answeredSteps.map((sId, idx) => (
                    <div
                      key={sId}
                      className="flex items-center justify-between gap-3 bg-[var(--surface)] border border-[var(--border)] rounded-xl px-4 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FarmerAvatar size={26} />
                        <div className="min-w-0">
                          <p className="text-[var(--text-secondary)] truncate">{getQuestionPrompt(sId)}</p>
                          <p className="font-semibold text-[var(--primary)] truncate">
                            {getStepAnswerSummary(sId)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStepIdx(idx)}
                        className="text-[var(--primary)] font-semibold hover:underline shrink-0 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Active Question Card */}
              <section className="agri-card p-5 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-[var(--primary)] font-mono-data">
                    Question {safeStepIdx + 1} of {activeSteps.length}
                  </span>
                  <div className="flex items-center gap-3">
                    {analysisResult && (
                      <button
                        type="button"
                        onClick={() => setStage('results')}
                        className="font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        {copy.viewRecommendations} →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="font-medium text-[var(--gold)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{copy.restart}</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <AssistantAvatar size={46} />
                    <div>
                      <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                        {getQuestionPrompt(currentStepId)}
                      </h2>
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                        {STEP_HINTS[currentStepId]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                      <button
                        type="button"
                        onClick={handleSpeakQuestion}
                        title={speakingQuestion ? copy.stopReading : copy.readAloud}
                        aria-label={speakingQuestion ? copy.stopReading : copy.readAloud}
                        className="p-2.5 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] cursor-pointer"
                      >
                        {speakingQuestion ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleToggleVoiceInput}
                      title={listening ? copy.micListening : copy.micStart}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                        listening
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)]'
                      }`}
                    >
                      {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      <span className="hidden sm:inline">
                        {listening ? copy.micListening : copy.micStart}
                      </span>
                    </button>
                  </div>
                </div>

                {voiceMessage && (
                  <p className="text-xs text-[var(--warn-text)] bg-[var(--warn-bg)] border border-[var(--gold)]/30 rounded-xl px-3.5 py-2">
                    {voiceMessage}
                  </p>
                )}

                {validationMsg && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[var(--danger-text)] bg-[var(--danger-bg)] border border-[var(--danger-border)] rounded-xl px-3.5 py-2.5"
                  >
                    {validationMsg}
                  </p>
                )}

                {/* STEP INPUTS */}
                <div className="space-y-4">
                  {currentStepId === 'location' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-[var(--text-secondary)]">State *</span>
                          <input
                            type="text"
                            value={answers.state}
                            onChange={(e) => updateAnswers({ state: e.target.value })}
                            placeholder="e.g. Maharashtra"
                            className="w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)]"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-[var(--text-secondary)]">District *</span>
                          <input
                            type="text"
                            value={answers.district}
                            onChange={(e) => updateAnswers({ district: e.target.value })}
                            placeholder="e.g. Nashik"
                            className="w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)]"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-[var(--text-secondary)]">Village or City</span>
                          <input
                            type="text"
                            value={answers.villageOrCity}
                            onChange={(e) => updateAnswers({ villageOrCity: e.target.value })}
                            placeholder="Optional"
                            className="w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)]"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
                          <input
                            type="text"
                            value={geoQuery}
                            onChange={(e) => setGeoQuery(e.target.value)}
                            placeholder="Search town/district for live weather..."
                            className="flex-1 px-3 py-2.5 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
                          />
                          <button
                            type="button"
                            onClick={handleGeocodeSearch}
                            className="px-3.5 py-2.5 text-xs font-semibold rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Search className="w-3.5 h-3.5" />
                            <span>Find</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleUseGps}
                          className="px-3.5 py-2.5 text-xs font-semibold rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                          <span>Use GPS</span>
                        </button>
                      </div>

                      {geoResults.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {geoResults.slice(0, 4).map((g, i) => (
                            <button
                              key={`${g.name}-${i}`}
                              type="button"
                              onClick={() => {
                                updateAnswers({
                                  villageOrCity: g.name,
                                  district: g.name,
                                  state: g.admin1 || answers.state,
                                  latitude: g.latitude,
                                  longitude: g.longitude,
                                });
                                setGeoResults([]);
                                fetchLiveWeatherForCoords(
                                  g.latitude,
                                  g.longitude,
                                  `${g.name}, ${g.admin1 ?? g.country ?? ''}`,
                                );
                              }}
                              className="px-3 py-2 text-xs rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] cursor-pointer"
                            >
                              {g.name}
                              {g.admin1 ? `, ${g.admin1}` : ''}
                            </button>
                          ))}
                        </div>
                      )}

                      {gpsNotice && <p className="text-xs text-[var(--text-secondary)]">{gpsNotice}</p>}
                      {weatherLoading && (
                        <p className="text-xs text-[var(--primary)] inline-flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Fetching live Open-Meteo short-term weather...</span>
                        </p>
                      )}
                      {localWeather && (
                        <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl p-3.5 text-xs space-y-1">
                          <div className="flex items-center gap-2 font-semibold text-[var(--primary)]">
                            <CloudSun className="w-4 h-4 text-[var(--primary)]" />
                            <span>
                              {localWeather.locationName}: {localWeather.current.temperature}°C ·{' '}
                              {localWeather.current.humidity}% RH ({localWeather.current.condition})
                            </span>
                          </div>
                          <p className="text-[var(--text-secondary)]">
                            Source: {localWeather.source} — {localWeather.forecastPeriod}.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {currentStepId === 'land' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {(
                          [
                            { band: 'Less than 1 acre', area: 0.75 },
                            { band: '1–3 acres', area: 2 },
                            { band: '3–5 acres', area: 4 },
                            { band: '5–10 acres', area: 7.5 },
                            { band: 'More than 10 acres', area: 12 },
                            { band: 'Exact area', area: answers.farmArea || 2 },
                          ] as Array<{ band: LandSizeBand; area: number }>
                        ).map((opt) => (
                          <button
                            key={opt.band}
                            type="button"
                            onClick={() =>
                              updateAnswers({
                                landSizeBand: opt.band,
                                farmArea: opt.band === 'Exact area' ? answers.farmArea : opt.area,
                                areaUnit: opt.band === 'Exact area' ? answers.areaUnit : 'acres',
                              })
                            }
                            className={`min-h-[48px] p-3.5 rounded-xl text-xs font-semibold border text-left transition-colors cursor-pointer ${
                              answers.landSizeBand === opt.band
                                ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                                : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--primary)]'
                            }`}
                          >
                            {opt.band}
                          </button>
                        ))}
                      </div>
                      {answers.landSizeBand === 'Exact area' && (
                        <div className="flex items-center gap-3 pt-1">
                          <input
                            type="number"
                            min={0.1}
                            step="0.5"
                            value={answers.farmArea}
                            onChange={(e) => updateAnswers({ farmArea: Number(e.target.value) })}
                            className="w-32 px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
                          />
                          <select
                            value={answers.areaUnit}
                            onChange={(e) =>
                              updateAnswers({ areaUnit: e.target.value as 'acres' | 'hectares' })
                            }
                            className="px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)]"
                          >
                            <option value="acres">Acres</option>
                            <option value="hectares">Hectares</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  {currentStepId === 'soil' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(
                          [
                            'Black soil',
                            'Red soil',
                            'Alluvial soil',
                            'Sandy soil',
                            'Clay soil',
                            'Loamy soil',
                            "I don't know",
                          ] as SoilChoice[]
                        ).map((soil) => (
                          <button
                            key={soil}
                            type="button"
                            onClick={() => updateAnswers({ soilChoice: soil })}
                            className={`min-h-[56px] p-3 rounded-xl text-xs font-semibold border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                              answers.soilChoice === soil
                                ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                                : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--primary)]'
                            }`}
                          >
                            <SoilTextureIllustration soil={soil} />
                            <span>{soil}</span>
                          </button>
                        ))}
                      </div>
                      {answers.soilChoice === "I don't know" && (
                        <p className="text-xs text-[var(--warn-text)] bg-[var(--warn-bg)] border border-[var(--gold)]/30 rounded-xl px-3.5 py-2.5">
                          No problem—we will use balanced baseline soil assumptions and flag the added uncertainty clearly in your plan.
                        </p>
                      )}
                    </div>
                  )}

                  {currentStepId === 'ph' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => updateAnswers({ phKnown: true, phValue: answers.phValue ?? 6.8 })}
                          className={`min-h-[48px] px-4 py-3 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            answers.phKnown
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                          }`}
                        >
                          Enter pH value from soil test
                        </button>
                        <button
                          type="button"
                          onClick={() => updateAnswers({ phKnown: false, phValue: null })}
                          className={`min-h-[48px] px-4 py-3 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            !answers.phKnown
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                          }`}
                        >
                          I don&apos;t know (estimate near neutral)
                        </button>
                      </div>
                      {answers.phKnown && (
                        <label className="block space-y-1 max-w-xs">
                          <span className="text-xs text-[var(--text-secondary)]">Soil pH (3.5 – 9.5)</span>
                          <input
                            type="number"
                            min={3.5}
                            max={9.5}
                            step="0.1"
                            value={answers.phValue ?? 6.8}
                            onChange={(e) => updateAnswers({ phValue: Number(e.target.value) })}
                            className="w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
                          />
                        </label>
                      )}
                    </div>
                  )}

                  {currentStepId === 'nutrientsTested' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => updateAnswers({ nutrientsTested: true })}
                        className={`min-h-[52px] p-3.5 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                          answers.nutrientsTested
                            ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                            : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                        }`}
                      >
                        Yes, I have soil NPK measurements
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateAnswers({
                            nutrientsTested: false,
                            nitrogen: null,
                            phosphorus: null,
                            potassium: null,
                          })
                        }
                        className={`min-h-[52px] p-3.5 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                          !answers.nutrientsTested
                            ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                            : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                        }`}
                      >
                        No, skip technical NPK values
                      </button>
                    </div>
                  )}

                  {currentStepId === 'nutrientsValues' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[var(--text-secondary)]">Nitrogen (N kg/ha)</span>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          value={answers.nitrogen ?? 70}
                          onChange={(e) => updateAnswers({ nitrogen: Number(e.target.value) })}
                          className="w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[var(--text-secondary)]">Phosphorus (P kg/ha)</span>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={answers.phosphorus ?? 45}
                          onChange={(e) => updateAnswers({ phosphorus: Number(e.target.value) })}
                          className="w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-[var(--text-secondary)]">Potassium (K kg/ha)</span>
                        <input
                          type="number"
                          min={0}
                          max={250}
                          value={answers.potassium ?? 40}
                          onChange={(e) => updateAnswers({ potassium: Number(e.target.value) })}
                          className="w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
                        />
                      </label>
                    </div>
                  )}

                  {currentStepId === 'rainfall' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {(['Low', 'Moderate', 'High', "I don't know"] as RainfallChoice[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => updateAnswers({ rainfallChoice: r })}
                          className={`min-h-[48px] p-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                            answers.rainfallChoice === r
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  )}

                  {currentStepId === 'weather' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {(
                        [
                          'Hot and dry',
                          'Hot and humid',
                          'Moderate',
                          'Cold',
                          'Heavy rainfall',
                          "I don't know",
                        ] as WeatherChoice[]
                      ).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => updateAnswers({ weatherChoice: w })}
                          className={`min-h-[48px] p-3 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            answers.weatherChoice === w
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  )}

                  {currentStepId === 'irrigation' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(
                        [
                          'Well or borewell',
                          'Canal irrigation',
                          'Drip irrigation',
                          'Rainwater only',
                          'No reliable water source',
                        ] as IrrigationChoice[]
                      ).map((irr) => (
                        <button
                          key={irr}
                          type="button"
                          onClick={() => updateAnswers({ irrigationChoice: irr })}
                          className={`min-h-[48px] p-3.5 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            answers.irrigationChoice === irr
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {irr}
                        </button>
                      ))}
                    </div>
                  )}

                  {currentStepId === 'rainfallDependence' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        'Fully dependent on seasonal monsoon showers',
                        'Have minor farm pond / rainwater harvesting backup',
                      ].map((note) => (
                        <button
                          key={note}
                          type="button"
                          onClick={() => updateAnswers({ rainfallDependenceNote: note })}
                          className={`min-h-[52px] p-3.5 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            answers.rainfallDependenceNote === note
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                          }`}
                        >
                          {note}
                        </button>
                      ))}
                    </div>
                  )}

                  {currentStepId === 'waterSupply' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(['Limited', 'Moderate', 'Regular supply'] as WaterSupplyChoice[]).map((ws) => (
                        <button
                          key={ws}
                          type="button"
                          onClick={() => updateAnswers({ waterSupply: ws })}
                          className={`min-h-[48px] p-3.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                            answers.waterSupply === ws
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {ws}
                        </button>
                      ))}
                    </div>
                  )}

                  {currentStepId === 'startTiming' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {(['Now', 'Kharif', 'Rabi', 'Zaid', 'Choose a date'] as StartTimingChoice[]).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateAnswers({ startTiming: st })}
                              className={`min-h-[64px] p-3 rounded-xl text-xs font-semibold border flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                                answers.startTiming === st
                                  ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                                  : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--primary)]'
                              }`}
                            >
                              <SeasonChoiceSymbol timing={st} />
                              <span>{st}</span>
                            </button>
                          ),
                        )}
                      </div>
                      {answers.startTiming === 'Choose a date' && (
                        <input
                          type="date"
                          value={answers.chosenDate ?? new Date().toISOString().slice(0, 10)}
                          onChange={(e) => updateAnswers({ chosenDate: e.target.value })}
                          className="px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
                        />
                      )}
                    </div>
                  )}

                  {currentStepId === 'previousCrop' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[
                        'Rice',
                        'Wheat',
                        'Maize',
                        'Cotton',
                        'Soybean',
                        'Pulses',
                        'Other',
                        'No previous crop',
                      ].map((prev) => (
                        <button
                          key={prev}
                          type="button"
                          onClick={() => updateAnswers({ previousCrop: prev })}
                          className={`min-h-[48px] p-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                            answers.previousCrop === prev
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {prev}
                        </button>
                      ))}
                    </div>
                  )}

                  {currentStepId === 'preferredCrop' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => updateAnswers({ hasPreferredCrop: false })}
                          className={`min-h-[48px] p-3.5 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            !answers.hasPreferredCrop
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                          }`}
                        >
                          No, suggest the best crop
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateAnswers({
                              hasPreferredCrop: true,
                              preferredCropId: answers.preferredCropId || 'wheat',
                            })
                          }
                          className={`min-h-[48px] p-3.5 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            answers.hasPreferredCrop
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                          }`}
                        >
                          Yes, select crop to check suitability
                        </button>
                      </div>
                      {answers.hasPreferredCrop && (
                        <select
                          value={answers.preferredCropId ?? 'wheat'}
                          onChange={(e) => updateAnswers({ preferredCropId: e.target.value })}
                          className="w-full sm:w-72 px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)]"
                        >
                          {CROPS_CATALOG.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.nameHi})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  {currentStepId === 'goal' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(
                        [
                          'Maximum estimated profit',
                          'Lower financial risk',
                          'Minimum water use',
                          'Short growing duration',
                          'Balanced profit and risk',
                        ] as FarmingGoalChoice[]
                      ).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => updateAnswers({ farmingGoal: g })}
                          className={`min-h-[48px] p-3.5 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            answers.farmingGoal === g
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  )}

                  {currentStepId === 'budget' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        {[10000, 15000, 20000, 30000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() =>
                              updateAnswers({ budgetAmountInr: amt, budgetUnit: 'per_acre' })
                            }
                            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border font-mono-data cursor-pointer ${
                              answers.budgetAmountInr === amt && answers.budgetUnit === 'per_acre'
                                ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                                : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                            }`}
                          >
                            ₹{amt.toLocaleString()}/acre
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          min={0}
                          step="1000"
                          value={answers.budgetAmountInr ?? ''}
                          onChange={(e) =>
                            updateAnswers({
                              budgetAmountInr: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          placeholder="Enter budget in ₹"
                          className="w-44 px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
                        />
                        <select
                          value={answers.budgetUnit}
                          onChange={(e) =>
                            updateAnswers({
                              budgetUnit: e.target.value as 'per_acre' | 'total',
                            })
                          }
                          className="px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)]"
                        >
                          <option value="per_acre">₹ per acre</option>
                          <option value="total">Total ₹ budget</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {currentStepId === 'sellingPrice' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            updateAnswers({ knowsLocalPrice: false, customPriceInr: null })
                          }
                          className={`min-h-[48px] p-3.5 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            !answers.knowsLocalPrice
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                          }`}
                        >
                          No, use available market data
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateAnswers({
                              knowsLocalPrice: true,
                              customPriceInr: answers.customPriceInr ?? 24,
                            })
                          }
                          className={`min-h-[48px] p-3.5 rounded-xl text-xs font-semibold border text-left cursor-pointer ${
                            answers.knowsLocalPrice
                              ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                              : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                          }`}
                        >
                          Yes, enter price and unit
                        </button>
                      </div>
                      {answers.knowsLocalPrice && (
                        <div className="flex flex-wrap items-center gap-3">
                          <select
                            value={answers.preferredCropId ?? 'wheat'}
                            onChange={(e) =>
                              updateAnswers({
                                hasPreferredCrop: true,
                                preferredCropId: e.target.value,
                              })
                            }
                            className="px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)]"
                          >
                            {CROPS_CATALOG.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            step="1"
                            value={answers.customPriceInr ?? 24}
                            onChange={(e) =>
                              updateAnswers({ customPriceInr: Number(e.target.value) })
                            }
                            className="w-32 px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
                          />
                          <select
                            value={answers.customPriceUnit}
                            onChange={(e) =>
                              updateAnswers({
                                customPriceUnit: e.target.value as 'kg' | 'quintal',
                              })
                            }
                            className="px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)]"
                          >
                            <option value="kg">₹ per kg</option>
                            <option value="quintal">₹ per quintal</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Desktop & Tablet Action Controls */}
                <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleBack}
                      disabled={safeStepIdx === 0}
                      className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{copy.back}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSkip}
                      className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>{copy.skip}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="agri-btn-press min-h-[44px] px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>
                      {safeStepIdx === activeSteps.length - 1
                        ? copy.viewRecommendations
                        : copy.next}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </section>
            </div>

            {/* RIGHT PANEL: Live Farm Profile Summary */}
            <div className="lg:col-span-5">
              <FarmProfileSummary answers={answers} onJumpToStep={handleJumpToStepKey} />
            </div>
          </div>
        </div>
      )}

      {/* STAGE 3: AUTOMATIC FARM ANALYSIS PROGRESS */}
      {stage === 'analyzing' && (
        <div className="max-w-xl mx-auto agri-card p-8 space-y-6 animate-agri-enter">
          <div className="flex items-center gap-4">
            <AssistantAvatar size={52} />
            <div>
              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                {copy.analyzingTitle}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Evaluating {answers.district}, {answers.state} ({answers.farmArea} {answers.areaUnit})
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {ANALYSIS_STEPS.map((label, idx) => {
              const done = idx < analysisProgressIdx;
              const active = idx === analysisProgressIdx;
              return (
                <div
                  key={label}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm border ${
                    done
                      ? 'bg-[var(--primary)]/15 border-[var(--primary)]/35 text-[var(--primary-bright)]'
                      : active
                        ? 'bg-[var(--surface-raised)] border-[var(--primary)] text-[var(--text-primary)] font-semibold'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span>{label}</span>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--primary)]" />
                  ) : active ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" />
                  ) : (
                    <span className="text-xs font-mono-data">Pending</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STAGE 4: PERSONALIZED CROP PLAN RESULTS */}
      {stage === 'results' && analysisResult && (
        <div className="space-y-5 animate-agri-enter">
          <AssessmentProgress activeStage={6} maxReachedStage={6} />
          <PersonalizedCropPlanView
            result={analysisResult}
            language={language}
            onEditAnswers={() => {
              setStepIdx(0);
              setStage('interview');
            }}
            onRestart={handleRestart}
          />
        </div>
      )}
    </AppShell>
  );
};
