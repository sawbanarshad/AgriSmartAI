import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CloudSun,
  Compass,
  FlaskConical,
  Loader2,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/AppShell.tsx';
import { ErrorMessage } from '../components/StateFeedback.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { DEMO_SCENARIOS } from '../data/demoScenarios.ts';
import { apiClient } from '../services/apiClient.ts';
import type {
  AreaUnit,
  GrowingSeason,
  IrrigationAvailability,
  RecommendationInput,
  SoilType,
  WaterAvailability,
} from '../types/agri.ts';

const DEFAULT_FORM: RecommendationInput = {
  country: 'India',
  state: 'Punjab',
  district: 'Ludhiana',
  latitude: 30.901,
  longitude: 75.8573,
  season: 'Rabi',
  farmArea: 2.0,
  areaUnit: 'hectares',
  nitrogen: 90,
  phosphorus: 50,
  potassium: 40,
  ph: 6.7,
  soilType: 'Loamy',
  soilMoisture: 45,
  soilDataSource: 'Field estimate / demo',
  temperature: 19,
  humidity: 58,
  rainfall: 65,
  rainfallPeriod: 'Seasonal total (mm)',
  irrigation: 'Full irrigation',
  waterAvailability: 'Moderate',
  previousCrop: '',
  demoScenarioId: null,
};

export const RecommendPage: React.FC = () => {
  const {
    language,
    t,
    farmInput,
    setFarmInput,
    setLatestRecommendation,
    setCompareCropIds,
    refreshHistory,
    refreshWeather,
  } = useAgri();
  const navigate = useNavigate();

  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<RecommendationInput>(farmInput ?? DEFAULT_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Location search & weather auto-fill
  const [locQuery, setLocQuery] = useState('');
  const [locResults, setLocResults] = useState<
    Array<{
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>
  >([]);
  const [searchingLoc, setSearchingLoc] = useState(false);
  const [locNotice, setLocNotice] = useState<string | null>(null);
  const [fetchingWeather, setFetchingWeather] = useState(false);
  const [weatherNote, setWeatherNote] = useState<string | null>(null);

  const updateField = <K extends keyof RecommendationInput>(
    key: K,
    value: RecommendationInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const applyDemoScenario = (scenarioId: string) => {
    const found = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
    if (!found) return;
    setForm(found.input);
    setFieldErrors({});
    setSubmitError(null);
    setLocNotice(`Loaded "${found.title}" (${found.subtitle}).`);
  };

  const handleSearchLocation = async () => {
    if (locQuery.trim().length < 2) {
      setLocNotice('Enter at least 2 characters to search a town or district.');
      return;
    }
    setSearchingLoc(true);
    setLocNotice(null);
    try {
      const res = await apiClient.geocode(locQuery.trim());
      setLocResults(res.results);
      if (res.results.length === 0) {
        setLocNotice('No matching locations found. You can still type District and State manually.');
      }
    } catch (err) {
      setLocNotice(
        err instanceof Error ? err.message : 'Location search is currently unavailable.',
      );
    } finally {
      setSearchingLoc(false);
    }
  };

  const handleUseBrowserGeo = () => {
    if (!navigator.geolocation) {
      setLocNotice('Browser geolocation is not supported in this browser.');
      return;
    }
    setLocNotice('Requesting browser coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateField('latitude', Number(pos.coords.latitude.toFixed(4)));
        updateField('longitude', Number(pos.coords.longitude.toFixed(4)));
        setLocNotice(
          `Detected coordinates: ${pos.coords.latitude.toFixed(3)}°, ${pos.coords.longitude.toFixed(3)}°.`,
        );
      },
      (err) => {
        setLocNotice(`Location permission declined or unavailable (${err.message}).`);
      },
      { timeout: 6000 },
    );
  };

  const handleFetchWeatherForClimate = async () => {
    const lat = form.latitude ?? 28.6139;
    const lon = form.longitude ?? 77.209;
    setFetchingWeather(true);
    setWeatherNote(null);
    try {
      const w = await apiClient.getWeather(lat, lon, `${form.district}, ${form.state}`);
      updateField('temperature', w.current.temperature);
      updateField('humidity', w.current.humidity);
      setWeatherNote(
        w.isFallback
          ? `Weather service unavailable; loaded sample conditions (${w.current.temperature}°C, ${w.current.humidity}%). Note: enter your expected seasonal rainfall total separately below.`
          : `Populated current temperature (${w.current.temperature}°C) and humidity (${w.current.humidity}%) from Open-Meteo for ${w.locationName}. Short-term 7-day forecast precipitation is ${w.daily.reduce((s, d) => s + d.precipitationMm, 0).toFixed(1)} mm; adjust Seasonal Rainfall (mm) below for full growing-season totals.`,
      );
      refreshWeather(lat, lon, `${form.district}, ${form.state}`);
    } catch (err) {
      setWeatherNote(
        err instanceof Error ? err.message : 'Unable to fetch Open-Meteo weather.',
      );
    } finally {
      setFetchingWeather(false);
    }
  };

  const validateStep = (currentStep: number): boolean => {
    const errs: Record<string, string> = {};
    if (currentStep === 1) {
      if (!form.country.trim()) errs.country = 'Country is required.';
      if (!form.state.trim()) errs.state = 'State or region is required.';
      if (!form.district.trim()) errs.district = 'District or city is required.';
      if (!Number.isFinite(form.farmArea) || form.farmArea <= 0) {
        errs.farmArea = 'Farm area must be greater than 0.';
      }
    }
    if (currentStep === 2) {
      if (form.nitrogen < 0 || form.nitrogen > 250) errs.nitrogen = 'Nitrogen must be 0–250 kg/ha.';
      if (form.phosphorus < 0 || form.phosphorus > 250) errs.phosphorus = 'Phosphorus must be 0–250 kg/ha.';
      if (form.potassium < 0 || form.potassium > 300) errs.potassium = 'Potassium must be 0–300 kg/ha.';
      if (form.ph < 3.5 || form.ph > 9.5) errs.ph = 'Soil pH must be between 3.5 and 9.5.';
    }
    if (currentStep === 3) {
      if (form.temperature < -5 || form.temperature > 55) {
        errs.temperature = 'Temperature must be between -5°C and 55°C.';
      }
      if (form.humidity < 5 || form.humidity > 100) {
        errs.humidity = 'Humidity must be between 5% and 100%.';
      }
      if (form.rainfall < 0 || form.rainfall > 1500) {
        errs.rainfall = 'Rainfall must be between 0 and 1500 mm.';
      }
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(4, s + 1));
    }
  };

  const handleAnalyze = async () => {
    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});
    try {
      setFarmInput(form);
      const response = await apiClient.recommend({ ...form, saveToHistory: true });
      setLatestRecommendation(response);
      setCompareCropIds(response.recommendations.slice(0, 3).map((r) => r.cropId));
      await refreshHistory();
      if (form.latitude && form.longitude) {
        refreshWeather(form.latitude, form.longitude, `${form.district}, ${form.state}`);
      }
      navigate('/results');
    } catch (err) {
      const typed = err as Error & { fields?: Record<string, string> };
      if (typed.fields) setFieldErrors(typed.fields);
      setSubmitError(typed.message || 'Unable to run crop recommendation analysis.');
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    language === 'hi' ? '1. स्थान और मौसम' : '1. Location & Season',
    language === 'hi' ? '2. मिट्टी की जानकारी' : '2. Soil Information',
    language === 'hi' ? '3. जलवायु और संसाधन' : '3. Climate & Resources',
    language === 'hi' ? '4. विश्लेषण करें' : '4. Review & Analyze',
  ];

  return (
    <AppShell
      title={t.navRecommend}
      subtitle={
        language === 'hi'
          ? 'सटीक फसल रैंकिंग के लिए 4-चरणीय कृषि फॉर्म'
          : '4-step agronomic input workflow powered by Random Forest & rule checks'
      }
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Stepper Header */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 sm:p-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stepLabels.map((label, idx) => {
              const sNum = idx + 1;
              const active = step === sNum;
              const completed = step > sNum;
              return (
                <button
                  key={sNum}
                  type="button"
                  onClick={() => {
                    if (sNum < step || validateStep(step)) setStep(sNum);
                  }}
                  className={`px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                      : completed
                        ? 'bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/25'
                        : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hackathon Demo Quick-Load Bar */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--primary)]">{t.loadDemoValues}: </span>
            <span>Populate realistic documented units in one click.</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => applyDemoScenario(sc.id)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] cursor-pointer whitespace-nowrap"
              >
                {sc.id === 'high-rainfall'
                  ? 'High Rainfall'
                  : sc.id === 'dry-farming'
                    ? 'Dry Farming'
                    : 'Fertile Moderate'}
              </button>
            ))}
          </div>
        </div>

        {submitError && <ErrorMessage message={submitError} />}

        {/* Step 1: Location & Season */}
        {step === 1 && (
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {language === 'hi' ? 'चरण 1 — स्थान और बुवाई मौसम' : 'Step 1 — Location and Season'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Search for a district or use optional browser geolocation to link coordinates for weather lookups.
              </p>
            </div>

            {/* Location Search */}
            <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl p-4 space-y-3">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Location Lookup (Open-Meteo Geocoding)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={locQuery}
                    onChange={(e) => setLocQuery(e.target.value)}
                    placeholder="Search city or district (e.g. Nashik, Pune, Patna)"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-[var(--surface)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSearchLocation}
                  disabled={searchingLoc}
                  className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  {searchingLoc ? 'Searching...' : 'Search Place'}
                </button>
                <button
                  type="button"
                  onClick={handleUseBrowserGeo}
                  className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Use GPS</span>
                </button>
              </div>

              {locNotice && <p className="text-xs text-[var(--text-secondary)]">{locNotice}</p>}

              {locResults.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {locResults.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        updateField('district', r.name);
                        updateField('state', r.admin1 ?? r.name);
                        updateField('country', r.country ?? 'India');
                        updateField('latitude', Number(r.latitude.toFixed(4)));
                        updateField('longitude', Number(r.longitude.toFixed(4)));
                        setLocResults([]);
                        setLocNotice(`Selected ${r.name}, ${r.admin1 ?? ''} (${r.latitude.toFixed(2)}, ${r.longitude.toFixed(2)})`);
                      }}
                      className="text-left p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--primary)] text-xs cursor-pointer"
                    >
                      <span className="font-semibold text-[var(--text-primary)]">{r.name}</span>
                      <span className="text-[var(--text-secondary)]">
                        {' '}
                        · {[r.admin1, r.country].filter(Boolean).join(', ')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Country
                </label>
                <input
                  type="text"
                  value={form.country}
                  onChange={(e) => updateField('country', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                {fieldErrors.country && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.country}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  State or Region
                </label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => updateField('state', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                {fieldErrors.state && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.state}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  District or City
                </label>
                <input
                  type="text"
                  value={form.district}
                  onChange={(e) => updateField('district', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                {fieldErrors.district && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.district}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Latitude (optional)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={form.latitude ?? ''}
                  onChange={(e) =>
                    updateField('latitude', e.target.value === '' ? null : Number(e.target.value))
                  }
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Longitude (optional)
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={form.longitude ?? ''}
                  onChange={(e) =>
                    updateField('longitude', e.target.value === '' ? null : Number(e.target.value))
                  }
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Growing Season
                </label>
                <select
                  value={form.season}
                  onChange={(e) => updateField('season', e.target.value as GrowingSeason)}
                  className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                >
                  <option value="Kharif">Kharif (Monsoon: Jun–Oct)</option>
                  <option value="Rabi">Rabi (Winter: Nov–Apr)</option>
                  <option value="Zaid">Zaid (Summer: Mar–Jun)</option>
                  <option value="Year-round">Year-round / Perennial</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Farm Area & Unit
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0.05"
                    step="0.1"
                    value={form.farmArea}
                    onChange={(e) => updateField('farmArea', Number(e.target.value))}
                    className="w-24 px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  />
                  <select
                    value={form.areaUnit}
                    onChange={(e) => updateField('areaUnit', e.target.value as AreaUnit)}
                    className="flex-1 px-2.5 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  >
                    <option value="hectares">Hectares</option>
                    <option value="acres">Acres</option>
                  </select>
                </div>
                {fieldErrors.farmArea && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.farmArea}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Soil Information */}
        {step === 2 && (
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {language === 'hi' ? 'चरण 2 — मिट्टी की जानकारी' : 'Step 2 — Soil Information'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Enter available Nitrogen, Phosphorus, and Potassium strictly in <strong className="text-[var(--text-primary)]">kg/ha</strong> to match the trained Random Forest dataset.
                </p>
              </div>
              <span className="text-xs font-medium text-[var(--gold)] flex items-center gap-1">
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Units: kg/ha & pH</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Nitrogen (N) — kg/ha
                </label>
                <input
                  type="number"
                  step="1"
                  value={form.nitrogen}
                  onChange={(e) => updateField('nitrogen', Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <p className="text-[11px] text-[var(--text-secondary)] mt-1">Typical range: 0–150 kg/ha</p>
                {fieldErrors.nitrogen && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.nitrogen}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Phosphorus (P) — kg/ha
                </label>
                <input
                  type="number"
                  step="1"
                  value={form.phosphorus}
                  onChange={(e) => updateField('phosphorus', Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <p className="text-[11px] text-[var(--text-secondary)] mt-1">Typical range: 5–145 kg/ha</p>
                {fieldErrors.phosphorus && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.phosphorus}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Potassium (K) — kg/ha
                </label>
                <input
                  type="number"
                  step="1"
                  value={form.potassium}
                  onChange={(e) => updateField('potassium', Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <p className="text-[11px] text-[var(--text-secondary)] mt-1">Typical range: 5–205 kg/ha</p>
                {fieldErrors.potassium && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.potassium}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Soil pH (3.5 – 9.5)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={form.ph}
                  onChange={(e) => updateField('ph', Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <p className="text-[11px] text-[var(--text-secondary)] mt-1">Neutral is 6.5–7.5</p>
                {fieldErrors.ph && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.ph}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Soil Type
                </label>
                <select
                  value={form.soilType}
                  onChange={(e) => updateField('soilType', e.target.value as SoilType)}
                  className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                >
                  <option value="Loamy">Loamy</option>
                  <option value="Sandy">Sandy</option>
                  <option value="Clay">Clay</option>
                  <option value="Silty">Silty</option>
                  <option value="Sandy loam">Sandy loam</option>
                  <option value="Other or unknown">Other or unknown</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Soil Moisture % (optional)
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  value={form.soilMoisture ?? ''}
                  onChange={(e) =>
                    updateField(
                      'soilMoisture',
                      e.target.value === '' ? null : Number(e.target.value),
                    )
                  }
                  placeholder="Optional"
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border)]">
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                Measurement Source (for transparent reporting)
              </label>
              <div className="flex flex-wrap gap-3">
                {(['Laboratory soil test', 'Field estimate / demo'] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => updateField('soilDataSource', src)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                      form.soilDataSource === src
                        ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                        : 'bg-[var(--surface-raised)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {src}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Climate & Resources */}
        {step === 3 && (
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {language === 'hi'
                    ? 'चरण 3 — जलवायु और सिंचाई संसाधन'
                    : 'Step 3 — Climate and Resources'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Enter seasonal climate expectations. Current weather is helpful for temperature/humidity, while rainfall should reflect the growing period.
                </p>
              </div>
              <button
                type="button"
                onClick={handleFetchWeatherForClimate}
                disabled={fetchingWeather}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] text-[var(--primary)] border border-[var(--border)] hover:border-[var(--primary)] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {fetchingWeather ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudSun className="w-3.5 h-3.5" />
                )}
                <span>Fetch Location Weather</span>
              </button>
            </div>

            {weatherNote && (
              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                {weatherNote}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Average Temperature (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={form.temperature}
                  onChange={(e) => updateField('temperature', Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                {fieldErrors.temperature && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.temperature}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Relative Humidity (%)
                </label>
                <input
                  type="number"
                  step="1"
                  value={form.humidity}
                  onChange={(e) => updateField('humidity', Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                {fieldErrors.humidity && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.humidity}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Rainfall (mm)
                </label>
                <input
                  type="number"
                  step="1"
                  value={form.rainfall}
                  onChange={(e) => updateField('rainfall', Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                {fieldErrors.rainfall && (
                  <p className="text-xs text-[var(--danger-text)] mt-1">{fieldErrors.rainfall}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Rainfall Reference Period
                </label>
                <select
                  value={form.rainfallPeriod}
                  onChange={(e) =>
                    updateField(
                      'rainfallPeriod',
                      e.target.value as RecommendationInput['rainfallPeriod'],
                    )
                  }
                  className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                >
                  <option value="Seasonal total (mm)">Seasonal total (mm)</option>
                  <option value="Annualized estimate (mm)">Annualized estimate (mm)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Irrigation Availability
                </label>
                <select
                  value={form.irrigation}
                  onChange={(e) =>
                    updateField('irrigation', e.target.value as IrrigationAvailability)
                  }
                  className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                >
                  <option value="Full irrigation">Full irrigation (Canal / Borewell)</option>
                  <option value="Supplemental irrigation">Supplemental irrigation</option>
                  <option value="Rainfed only">Rainfed only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  Water Availability
                </label>
                <select
                  value={form.waterAvailability}
                  onChange={(e) =>
                    updateField('waterAvailability', e.target.value as WaterAvailability)
                  }
                  className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                >
                  <option value="High">High</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Previous Crop (optional, for rotation insight)
              </label>
              <input
                type="text"
                value={form.previousCrop ?? ''}
                onChange={(e) => updateField('previousCrop', e.target.value)}
                placeholder="e.g. Chickpea, Wheat, Soybean"
                className="w-full sm:max-w-sm px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
          </div>
        )}

        {/* Step 4: Review & Analyze */}
        {step === 4 && (
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {language === 'hi'
                  ? 'चरण 4 — समीक्षा और फसल विश्लेषण'
                  : 'Step 4 — Review Farm Profile & Analyze'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Verify your entries below before running the Random Forest classifier and agronomic compatibility checks.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Location & Season</span>
                </div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {form.district}, {form.state}, {form.country}
                </p>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  Season: {form.season} · Area: {form.farmArea} {form.areaUnit}
                </p>
              </div>

              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Soil Profile ({form.soilDataSource})</span>
                </div>
                <p className="text-sm font-semibold text-[var(--text-primary)] font-mono-data">
                  N:{form.nitrogen} · P:{form.phosphorus} · K:{form.potassium} kg/ha
                </p>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  pH {form.ph.toFixed(1)} · Type: {form.soilType}
                  {form.soilMoisture !== null && form.soilMoisture !== undefined
                    ? ` · Moisture ${form.soilMoisture}%`
                    : ''}
                </p>
              </div>

              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
                  <CloudSun className="w-3.5 h-3.5" />
                  <span>Climate & Water</span>
                </div>
                <p className="text-sm font-semibold text-[var(--text-primary)] font-mono-data">
                  {form.temperature}°C · {form.humidity}% RH · {form.rainfall} mm
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {form.irrigation} · {form.waterAvailability} water
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[var(--border)]">
              <p className="text-xs text-[var(--text-secondary)] max-w-lg">
                Results rank the top 5 crops using the trained Random Forest probabilities alongside transparent rules for season, soil texture, and water access.
              </p>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={submitting}
                className="px-6 py-3.5 text-sm font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing Conditions...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{t.analyzeAndRecommend}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Wizard Navigation Footer */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="px-4 py-2.5 text-sm font-medium rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] disabled:opacity-40 inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          {step < 4 && (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
};
