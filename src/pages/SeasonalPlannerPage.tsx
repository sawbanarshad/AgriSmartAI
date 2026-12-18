import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  Droplets,
  Loader2,
  RefreshCw,
  Scale,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { AnnualRotationCalendar } from '../components/AnnualRotationCalendar.tsx';
import { AppShell } from '../components/AppShell.tsx';
import { ErrorMessage, LoadingState } from '../components/StateFeedback.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { SAMPLE_BENCHMARK_TABLE } from '../data/seasonalMarketData.ts';
import { apiClient } from '../services/apiClient.ts';
import type {
  AreaUnit,
  IrrigationAvailability,
  OptimizationGoal,
  SeasonalCropEvaluation,
  SeasonalOptimizationResponse,
  SeasonalPlannerInput,
  SoilType,
  WaterAvailability,
} from '../types/agri.ts';

export const SeasonalPlannerPage: React.FC = () => {
  const { farmInput, language } = useAgri();
  const [searchParams] = useSearchParams();
  const compareSectionRef = useRef<HTMLDivElement>(null);
  const annualSectionRef = useRef<HTMLDivElement>(null);

  const paramSeason = searchParams.get('season');
  const initialSeason =
    paramSeason === 'Kharif' || paramSeason === 'Rabi' || paramSeason === 'Zaid'
      ? paramSeason
      : 'All';

  const [form, setForm] = useState<SeasonalPlannerInput>(() => ({
    state: farmInput?.state ?? 'Punjab',
    district: farmInput?.district ?? 'Ludhiana',
    farmArea: farmInput?.farmArea ?? 5,
    areaUnit: farmInput?.areaUnit ?? 'acres',
    nitrogen: farmInput?.nitrogen ?? 92,
    phosphorus: farmInput?.phosphorus ?? 50,
    potassium: farmInput?.potassium ?? 42,
    ph: farmInput?.ph ?? 6.8,
    soilType: farmInput?.soilType ?? 'Loamy',
    irrigation: farmInput?.irrigation ?? 'Full irrigation',
    waterAvailability: farmInput?.waterAvailability ?? 'Moderate',
    targetSeason: initialSeason,
    referenceDate: new Date().toISOString().slice(0, 10),
    customPricesInrPerKg: {},
  }));

  const [customPrices, setCustomPrices] = useState<Record<string, string>>({});
  const [data, setData] = useState<SeasonalOptimizationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [goal, setGoal] = useState<OptimizationGoal>('balanced-profit-risk');
  const [selectedCropKey, setSelectedCropKey] = useState<string | null>(null);
  const [showBenchmarkTable, setShowBenchmarkTable] = useState(false);

  const runPlanner = async (overrideInput?: SeasonalPlannerInput) => {
    setLoading(true);
    setError(null);
    const parsedCustom: Record<string, number> = {};
    for (const [k, v] of Object.entries(customPrices)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) parsedCustom[k] = n;
    }
    const payload = overrideInput ?? { ...form, customPricesInrPerKg: parsedCustom };
    try {
      const res = await apiClient.runSeasonalOptimization(payload);
      setData(res);
      if (res.allSuitable.length > 0) {
        const first = res.categoryWinners.bestBalanced ?? res.allSuitable[0];
        setSelectedCropKey(`${first.season}-${first.cropId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to optimize seasonal plan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runPlanner().then(() => {
      if (searchParams.get('view') === 'annual' && annualSectionRef.current) {
        window.setTimeout(() => {
          annualSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 250);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const applyRegionalPreset = (preset: 'punjab' | 'odisha' | 'rajasthan') => {
    const map: Record<typeof preset, Partial<SeasonalPlannerInput>> = {
      punjab: {
        state: 'Punjab',
        district: 'Ludhiana',
        nitrogen: 95,
        phosphorus: 52,
        potassium: 44,
        ph: 6.8,
        soilType: 'Loamy',
        irrigation: 'Full irrigation',
        waterAvailability: 'Moderate',
      },
      odisha: {
        state: 'Odisha',
        district: 'Cuttack',
        nitrogen: 85,
        phosphorus: 46,
        potassium: 40,
        ph: 6.2,
        soilType: 'Clay',
        irrigation: 'Full irrigation',
        waterAvailability: 'High',
      },
      rajasthan: {
        state: 'Rajasthan',
        district: 'Jodhpur',
        nitrogen: 45,
        phosphorus: 36,
        potassium: 30,
        ph: 7.4,
        soilType: 'Sandy',
        irrigation: 'Rainfed only',
        waterAvailability: 'Low',
      },
    };
    const next = { ...form, ...map[preset], customPricesInrPerKg: {} };
    setForm(next);
    setCustomPrices({});
    runPlanner(next);
  };

  const handleDownloadReport = () => {
    if (!data) return;
    const winner =
      goal === 'highest-profit'
        ? data.categoryWinners.highestProfit
        : goal === 'lowest-water'
          ? data.categoryWinners.lowestWater
          : data.categoryWinners.bestBalanced;

    const lines = [
      'AgriSmart AI — Seasonal Crop & Profit Optimization Report',
      `Generated: ${new Date(data.generatedAt).toLocaleString()}`,
      `Location: ${data.input.district}, ${data.input.state} (${data.regionProfile.regionLabel})`,
      `Farm Area: ${data.input.farmArea} ${data.input.areaUnit} | Soil: ${data.input.soilType} (pH ${data.input.ph})`,
      `Water: ${data.input.irrigation} (${data.input.waterAvailability} availability)`,
      '',
      '--- FINAL RECOMMENDATION ---',
      winner
        ? `${winner.cropName} (${winner.season}) | Planting: ${winner.plantingWindow} | Harvest: ${winner.harvestWindow} | Est. Net Profit: INR ${winner.estimatedNetProfitInr.toLocaleString()} (INR ${winner.profitPerAcreInr.toLocaleString()}/acre) | Suitability: ${winner.suitabilityScore}/100 | Risk: ${winner.riskLevel}`
        : 'No suitable crop found.',
      '',
      '--- SUITABLE SEASONAL OPTIONS ---',
      ...data.allSuitable.map(
        (c) =>
          `${c.cropName} (${c.season}): Est. Net Profit INR ${c.estimatedNetProfitInr.toLocaleString()} | INR ${c.profitPerAcreInr.toLocaleString()}/acre | Break-even INR ${c.breakEvenPriceInrPerKg}/kg | Suitability ${c.suitabilityScore}/100 | Water ${c.waterRequirement} | Risk ${c.riskLevel}`,
      ),
      '',
      '--- FEASIBLE ANNUAL ROTATIONS ---',
      ...data.annualPlans.map(
        (p) =>
          `${p.title}: Est. Annual Net Profit INR ${p.totalAnnualNetProfitInr.toLocaleString()} | Occupied ${p.totalOccupiedDays} days | Risk ${p.overallRisk}`,
      ),
      '',
      `Disclaimer: ${data.disclaimer}`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agrismart-seasonal-plan-${data.input.district.toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeWinner: SeasonalCropEvaluation | null = data
    ? goal === 'highest-profit'
      ? data.categoryWinners.highestProfit
      : goal === 'lowest-water'
        ? data.categoryWinners.lowestWater
        : data.categoryWinners.bestBalanced
    : null;

  const activeExplanationCrop =
    data?.allSuitable.find((c) => `${c.season}-${c.cropId}` === selectedCropKey) ??
    activeWinner ??
    data?.allSuitable[0] ??
    null;

  const filteredComparisonCrops = (data?.allSuitable ?? []).filter(
    (c) => form.targetSeason === 'All' || c.season === form.targetSeason,
  );

  const profitChartData = filteredComparisonCrops.slice(0, 8).map((c) => ({
    name: `${c.cropName} (${c.season.slice(0, 2)})`,
    'Net Profit (₹)': c.estimatedNetProfitInr,
    'Production Cost (₹)': c.totalProductionCostInr,
    'Profit/Acre (₹)': c.profitPerAcreInr,
    'Duration (days)': c.durationDays,
  }));

  return (
    <AppShell
      title={language === 'hi' ? 'मौसमी फसल व लाभ योजनाकार' : 'Seasonal Crop Profit Planner'}
      subtitle="Optimize Kharif, Rabi, and Zaid crop choices for suitability, water, risk, and estimated farm profit"
      actions={
        data && (
          <button
            type="button"
            onClick={handleDownloadReport}
            className="no-print px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Report</span>
          </button>
        )
      }
    >
      <div className="space-y-8">
        {/* Input Control Bar */}
        <section className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Farm & Seasonal Optimization Inputs
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {data?.regionProfile.regionLabel ?? 'Configure location, soil, water, and reference planting date'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyRegionalPreset('punjab')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] cursor-pointer"
              >
                Punjab Irrigated
              </button>
              <button
                type="button"
                onClick={() => applyRegionalPreset('odisha')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] cursor-pointer"
              >
                Odisha Coastal
              </button>
              <button
                type="button"
                onClick={() => applyRegionalPreset('rajasthan')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] cursor-pointer"
              >
                Rajasthan Dryland
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                State / Region
              </label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                Farm Area & Unit
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  value={form.farmArea}
                  onChange={(e) => setForm({ ...form, farmArea: Number(e.target.value) })}
                  className="w-24 px-3 py-2 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
                />
                <select
                  value={form.areaUnit}
                  onChange={(e) => setForm({ ...form, areaUnit: e.target.value as AreaUnit })}
                  className="flex-1 px-2.5 py-2 text-sm bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
                >
                  <option value="acres">Acres</option>
                  <option value="hectares">Hectares</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                Soil Type & pH
              </label>
              <div className="flex gap-2">
                <select
                  value={form.soilType}
                  onChange={(e) => setForm({ ...form, soilType: e.target.value as SoilType })}
                  className="flex-1 px-2.5 py-2 text-sm bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
                >
                  <option value="Loamy">Loamy</option>
                  <option value="Clay">Clay</option>
                  <option value="Sandy">Sandy</option>
                  <option value="Sandy loam">Sandy loam</option>
                  <option value="Silty">Silty</option>
                </select>
                <input
                  type="number"
                  step="0.1"
                  min="3.5"
                  max="9.5"
                  value={form.ph}
                  onChange={(e) => setForm({ ...form, ph: Number(e.target.value) })}
                  className="w-20 px-2.5 py-2 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                Irrigation & Water Supply
              </label>
              <div className="flex gap-2">
                <select
                  value={form.irrigation}
                  onChange={(e) =>
                    setForm({ ...form, irrigation: e.target.value as IrrigationAvailability })
                  }
                  className="flex-1 px-2 py-2 text-xs bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
                >
                  <option value="Full irrigation">Full irrigation</option>
                  <option value="Supplemental irrigation">Supplemental</option>
                  <option value="Rainfed only">Rainfed only</option>
                </select>
                <select
                  value={form.waterAvailability}
                  onChange={(e) =>
                    setForm({ ...form, waterAvailability: e.target.value as WaterAvailability })
                  }
                  className="w-24 px-2 py-2 text-xs bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
                >
                  <option value="High">High</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                Soil NPK (kg/ha)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="number"
                  aria-label="Nitrogen kg/ha"
                  value={form.nitrogen}
                  onChange={(e) => setForm({ ...form, nitrogen: Number(e.target.value) })}
                  className="px-2 py-2 text-xs font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
                />
                <input
                  type="number"
                  aria-label="Phosphorus kg/ha"
                  value={form.phosphorus}
                  onChange={(e) => setForm({ ...form, phosphorus: Number(e.target.value) })}
                  className="px-2 py-2 text-xs font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
                />
                <input
                  type="number"
                  aria-label="Potassium kg/ha"
                  value={form.potassium}
                  onChange={(e) => setForm({ ...form, potassium: Number(e.target.value) })}
                  className="px-2 py-2 text-xs font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                Target Season Filter
              </label>
              <select
                value={form.targetSeason ?? 'All'}
                onChange={(e) =>
                  setForm({
                    ...form,
                    targetSeason: e.target.value as SeasonalPlannerInput['targetSeason'],
                  })
                }
                className="w-full px-3 py-2 text-sm bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
              >
                <option value="All">All Seasons (Kharif, Rabi, Zaid)</option>
                <option value="Kharif">Kharif (Monsoon)</option>
                <option value="Rabi">Rabi (Winter)</option>
                <option value="Zaid">Zaid (Summer)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                Planting Reference Date
              </label>
              <input
                type="date"
                value={form.referenceDate ?? ''}
                onChange={(e) => setForm({ ...form, referenceDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => runPlanner()}
                disabled={loading}
                className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span>Optimize Seasonal Plan</span>
              </button>
            </div>
          </div>
        </section>

        {error && <ErrorMessage message={error} onRetry={() => runPlanner()} />}
        {loading && !data && <LoadingState label="Evaluating seasonal crops, market prices, and annual rotations..." />}

        {data && (
          <>
            {/* Part 8: Final Recommendation Card with 3 Optimization Goals */}
            <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[var(--gold)]">
                    Final Seasonal Optimization Recommendation
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                    Select Your Optimization Priority
                  </h2>
                </div>

                <div
                  className="flex flex-wrap gap-1.5 bg-[var(--surface-raised)] p-1 rounded-xl border border-[var(--border)]"
                  role="tablist"
                >
                  {[
                    {
                      id: 'highest-profit' as const,
                      label: 'Highest Estimated Profit',
                      icon: TrendingUp,
                    },
                    {
                      id: 'balanced-profit-risk' as const,
                      label: 'Best Balance of Profit & Risk',
                      icon: Scale,
                    },
                    {
                      id: 'lowest-water' as const,
                      label: 'Lowest Water Requirement',
                      icon: Droplets,
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={goal === tab.id}
                        onClick={() => setGoal(tab.id)}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                          goal === tab.id
                            ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--primary)]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeWinner ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <h3 className="font-display text-3xl font-bold text-[var(--primary-bright)]">
                        {activeWinner.cropName}
                      </h3>
                      <span className="text-sm font-medium text-[var(--text-secondary)]">
                        {activeWinner.season} Season · Suitability{' '}
                        <strong className="font-mono-data text-[var(--primary)]">
                          {activeWinner.suitabilityScore}/100
                        </strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5">
                        <span className="text-xs text-[var(--text-secondary)] block">Estimated Net Profit</span>
                        <span className="text-xl font-bold text-[var(--primary-bright)] font-mono-data">
                          ₹{activeWinner.estimatedNetProfitInr.toLocaleString()}
                        </span>
                        <span className="block text-[11px] text-[var(--text-secondary)] font-mono-data">
                          ₹{activeWinner.profitPerAcreInr.toLocaleString()} / acre
                        </span>
                      </div>

                      <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5">
                        <span className="text-xs text-[var(--text-secondary)] block">Planting & Harvest</span>
                        <span className="text-sm font-semibold text-[var(--text-primary)] block mt-0.5">
                          Sow: {activeWinner.plantingWindow}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)] block">
                          Harvest: {activeWinner.harvestWindow}
                        </span>
                      </div>

                      <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5">
                        <span className="text-xs text-[var(--text-secondary)] block">Risk & Water Need</span>
                        <span className="text-sm font-semibold text-[var(--gold)] block mt-0.5">
                          {activeWinner.riskLevel} Risk
                        </span>
                        <span className="text-xs text-[var(--text-secondary)] block">
                          {activeWinner.waterRequirement} Water · Break-even ₹
                          {activeWinner.breakEvenPriceInrPerKg}/kg
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          compareSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                        }
                        className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 cursor-pointer"
                      >
                        Compare Seasons
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          annualSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                        }
                        className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] cursor-pointer"
                      >
                        Generate Annual Crop Plan
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadReport}
                        className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] cursor-pointer"
                      >
                        Download Report
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5 bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl p-5 space-y-3 text-xs">
                    <h4 className="font-semibold text-[var(--text-primary)]">
                      Alternative Crops & Data Assumptions
                    </h4>
                    <div className="space-y-1.5">
                      {data.allSuitable
                        .filter((c) => c.cropId !== activeWinner.cropId || c.season !== activeWinner.season)
                        .slice(0, 3)
                        .map((alt) => (
                          <div
                            key={`${alt.season}-${alt.cropId}`}
                            className="flex items-center justify-between py-1 border-b border-[var(--border)] last:border-0"
                          >
                            <span className="font-medium text-[var(--text-primary)]">
                              {alt.cropName} ({alt.season})
                            </span>
                            <span className="font-mono-data text-[var(--primary)]">
                              ₹{alt.profitPerAcreInr.toLocaleString()}/ac · {alt.riskLevel} risk
                            </span>
                          </div>
                        ))}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      <strong className="text-[var(--text-primary)]">Assumptions:</strong> Yield scaled by Random Forest + agronomic suitability; pricing uses{' '}
                      {activeWinner.priceSource} (₹{activeWinner.sellingPriceInrPerKg}/kg, {activeWinner.marketLocation}).{' '}
                      {data.disclaimer}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[var(--warn-text)]">
                  No crop met minimum agronomic suitability for the selected season filter. Try selecting "All Seasons" or adjusting soil/water inputs.
                </p>
              )}
            </section>

            {/* Part 3: Best Crop to Grow Now + Best Crops by Season */}
            <section className="space-y-4">
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--primary)]">
                    <CalendarClock className="w-4 h-4 text-[var(--primary)]" />
                    <span>
                      Best Crop to Grow Now · Reference Date: {data.bestToGrowNow.referenceDate} ·{' '}
                      {data.bestToGrowNow.currentSeasonPhase}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-primary)]">{data.bestToGrowNow.advisory}</p>
                </div>

                {data.bestToGrowNow.recommendedNow && (
                  <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg px-4 py-3 shrink-0">
                    <span className="text-[11px] text-[var(--text-secondary)] block">Top Immediate Option</span>
                    <span className="text-base font-bold text-[var(--primary-bright)]">
                      {data.bestToGrowNow.recommendedNow.cropName} (
                      {data.bestToGrowNow.recommendedNow.season})
                    </span>
                    <span className="block text-xs font-mono-data text-[var(--text-secondary)]">
                      Est. ₹{data.bestToGrowNow.recommendedNow.profitPerAcreInr.toLocaleString()}/acre
                    </span>
                  </div>
                )}
              </div>

              <div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-3">
                  Best Crops by Season
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {data.bestBySeason.map((card) => (
                    <div
                      key={card.season}
                      className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-lg font-bold text-[var(--primary)]">
                            {card.season} Season
                          </h3>
                          <span className="text-xs text-[var(--gold)] font-medium">
                            {card.regionalSowingNote}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">{card.seasonDescription}</p>

                        {card.bestProfitCrop ? (
                          <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5 space-y-1.5 text-xs">
                            <div className="flex items-baseline justify-between">
                              <span className="font-semibold text-[var(--text-primary)]">
                                Top Profit: {card.bestProfitCrop.cropName}
                              </span>
                              <span className="font-bold text-[var(--primary-bright)] font-mono-data">
                                ₹{card.bestProfitCrop.estimatedNetProfitInr.toLocaleString()}
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] grid grid-cols-2 gap-1">
                              <span>Sow: {card.bestProfitCrop.plantingWindow}</span>
                              <span>Harvest: {card.bestProfitCrop.harvestWindow}</span>
                              <span>Water: {card.bestProfitCrop.waterRequirement}</span>
                              <span>
                                Score: {card.bestProfitCrop.suitabilityScore}/100 · Risk:{' '}
                                {card.bestProfitCrop.riskLevel}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-[var(--warn-bg)] border border-[var(--gold)]/30 rounded-lg p-3 text-xs text-[var(--warn-text)]">
                            No suitable crops cleared irrigation/soil checks for {card.season}.
                          </div>
                        )}

                        {card.topCrops.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                              Recommended {card.season} Crops
                            </span>
                            {card.topCrops.map((c) => (
                              <button
                                key={`${c.season}-${c.cropId}`}
                                type="button"
                                onClick={() => setSelectedCropKey(`${c.season}-${c.cropId}`)}
                                className="w-full text-left px-3 py-2 rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] hover:border-[var(--primary)] flex items-center justify-between text-xs cursor-pointer"
                              >
                                <span className="font-medium text-[var(--text-primary)]">
                                  {c.cropName} ({c.suitabilityScore}/100)
                                </span>
                                <span className="font-mono-data text-[var(--primary)] font-semibold">
                                  ₹{c.profitPerAcreInr.toLocaleString()}/ac · {c.riskLevel}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Part 5: Seasonal Profit Comparison Charts & Table */}
            <section ref={compareSectionRef} className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    Seasonal Profit, Cost & Duration Comparison
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Calculated dynamically for {data.input.farmArea} {data.input.areaUnit} in{' '}
                    {data.input.state}. Unsuitable crops are excluded.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBenchmarkTable((v) => !v)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] cursor-pointer whitespace-nowrap"
                >
                  {showBenchmarkTable ? 'Hide Sample Benchmark Table' : 'View Sample Benchmark Table'}
                </button>
              </div>

              {showBenchmarkTable && (
                <div className="bg-[var(--surface)] border border-[var(--gold)]/40 rounded-xl overflow-hidden">
                  <div className="px-5 py-3 bg-[var(--warn-bg)] border-b border-[var(--gold)]/30 text-xs text-[var(--warn-text)] font-medium">
                    Sample Demonstration Benchmark — Illustrative reference values per acre (not live earnings guarantees).
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[var(--surface-raised)] text-[var(--text-secondary)]">
                        <tr>
                          <th className="px-4 py-2.5">Crop</th>
                          <th className="px-4 py-2.5">Season</th>
                          <th className="px-4 py-2.5 text-right">Estimated profit/acre</th>
                          <th className="px-4 py-2.5">Water need</th>
                          <th className="px-4 py-2.5">Risk</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] text-[var(--text-primary)]">
                        {SAMPLE_BENCHMARK_TABLE.map((row) => (
                          <tr key={`${row.crop}-${row.season}`}>
                            <td className="px-4 py-2.5 font-semibold">{row.crop}</td>
                            <td className="px-4 py-2.5">{row.season}</td>
                            <td className="px-4 py-2.5 text-right font-mono-data font-semibold">
                              ₹{row.profitPerAcreInr.toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5">{row.waterNeed}</td>
                            <td className="px-4 py-2.5">{row.risk}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 space-y-3">
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    Estimated Net Profit vs Production Cost (₹)
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={profitChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
                        <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--text-primary)',
                            borderRadius: '10px',
                          }}
                          formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, '']}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--text-secondary)' }} />
                        <Bar dataKey="Net Profit (₹)" fill="#43C477" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Production Cost (₹)" fill="#D9A441" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 space-y-3">
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    Profit per Acre (₹) & Growing Duration (Days)
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={profitChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
                        <YAxis yAxisId="p" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
                        <YAxis yAxisId="d" orientation="right" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} unit="d" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--text-primary)',
                            borderRadius: '10px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--text-secondary)' }} />
                        <Bar yAxisId="p" dataKey="Profit/Acre (₹)" fill="#43C477" radius={[4, 4, 0, 0]} />
                        <Bar yAxisId="d" dataKey="Duration (days)" fill="#D9A441" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Calculated Comparison Table */}
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[var(--surface-raised)] border-b border-[var(--border)] text-[var(--text-secondary)]">
                      <tr>
                        <th className="px-4 py-3">Crop</th>
                        <th className="px-4 py-3">Season</th>
                        <th className="px-4 py-3 text-right">Suitability</th>
                        <th className="px-4 py-3 text-right">Est. Profit / Acre</th>
                        <th className="px-4 py-3 text-right">Total Net Profit</th>
                        <th className="px-4 py-3 text-right">Break-even Price</th>
                        <th className="px-4 py-3">Water</th>
                        <th className="px-4 py-3 text-right">Duration</th>
                        <th className="px-4 py-3">Risk</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] text-[var(--text-primary)]">
                      {filteredComparisonCrops.map((c) => (
                        <tr
                          key={`${c.season}-${c.cropId}`}
                          onClick={() => setSelectedCropKey(`${c.season}-${c.cropId}`)}
                          className={`cursor-pointer hover:bg-[var(--surface-raised)]/60 ${
                            selectedCropKey === `${c.season}-${c.cropId}` ? 'bg-[var(--primary)]/12' : ''
                          }`}
                        >
                          <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">{c.cropName}</td>
                          <td className="px-4 py-3">{c.season}</td>
                          <td className="px-4 py-3 text-right font-mono-data">{c.suitabilityScore}/100</td>
                          <td className="px-4 py-3 text-right font-mono-data font-semibold text-[var(--primary)]">
                            ₹{c.profitPerAcreInr.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-data">
                            ₹{c.estimatedNetProfitInr.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-data">
                            ₹{c.breakEvenPriceInrPerKg}/kg
                          </td>
                          <td className="px-4 py-3">{c.waterRequirement}</td>
                          <td className="px-4 py-3 text-right font-mono-data">{c.durationDays}d</td>
                          <td className="px-4 py-3 font-semibold text-[var(--gold)]">{c.riskLevel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {data.excludedCrops.length > 0 && (
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--gold)]">
                    <ShieldAlert className="w-4 h-4" />
                    <span>
                      Excluded Crops ({data.excludedCrops.length} unsuitable for your soil, water, or season)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-[var(--text-secondary)]">
                    {data.excludedCrops.map((ex) => (
                      <div key={`${ex.season}-${ex.cropId}`} className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3">
                        <strong className="text-[var(--text-primary)]">
                          {ex.cropName} ({ex.season}):
                        </strong>{' '}
                        {ex.exclusionReason}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Part 6: Why This Crop? Explanation Panel */}
            {activeExplanationCrop && (
              <section className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      Why This Crop? — {activeExplanationCrop.cropName} ({activeExplanationCrop.season})
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Click any row in the comparison table above to inspect its agronomic & financial rationale.
                    </p>
                  </div>
                  <span className="text-xs font-mono-data font-semibold text-[var(--primary)]">
                    Composite Score: {activeExplanationCrop.optimizationCompositeScore}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[var(--text-secondary)] leading-relaxed">
                  <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-4 space-y-1">
                    <span className="font-semibold text-[var(--primary)] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--primary)]" />
                      <span>Seasonal Fit</span>
                    </span>
                    <p>{activeExplanationCrop.whyThisCrop.seasonFit}</p>
                  </div>

                  <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-4 space-y-1">
                    <span className="font-semibold text-[var(--primary)] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--primary)]" />
                      <span>Soil & Climate Match</span>
                    </span>
                    <p>{activeExplanationCrop.whyThisCrop.soilClimateFit}</p>
                  </div>

                  <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-4 space-y-1">
                    <span className="font-semibold text-[var(--primary)] flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-[var(--primary)]" />
                      <span>Profitability Drivers</span>
                    </span>
                    <p>{activeExplanationCrop.whyThisCrop.profitDrivers}</p>
                  </div>

                  <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-4 space-y-1">
                    <span className="font-semibold text-[var(--gold)] flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-[var(--gold)]" />
                      <span>Market & Weather Risks</span>
                    </span>
                    <p>{activeExplanationCrop.whyThisCrop.marketWeatherRisks}</p>
                  </div>
                </div>

                <div className="text-xs text-[var(--text-secondary)] bg-[var(--primary)]/12 border border-[var(--primary)]/20 rounded-lg px-4 py-3">
                  <strong className="text-[var(--text-primary)]">More Stable Alternatives:</strong>{' '}
                  {activeExplanationCrop.whyThisCrop.stableAlternatives}
                </div>
              </section>
            )}

            {/* Part 4: Market Intelligence & Farmer Price Overrides */}
            <section className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    Market Intelligence & Custom Price Overrides
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Sample Agmarknet/MSP reference prices and 6-month trends. Enter your local buyer or mandi price to re-rank profits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => runPlanner()}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  Recalculate with My Prices
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.marketData.map((m) => (
                  <div
                    key={m.cropId}
                    className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-bold text-[var(--text-primary)] capitalize">
                        {m.cropId}
                      </h3>
                      <span className="text-xs font-mono-data font-semibold text-[var(--primary)]">
                        ₹{m.recentPriceInrPerKg}/kg (₹{m.recentPriceInrPerQuintal}/qtl)
                      </span>
                    </div>

                    <div className="text-[11px] text-[var(--text-secondary)] space-y-0.5">
                      <p>{m.marketLocation} · Updated {m.updatedAt}</p>
                      <p>
                        Harvest forecast range:{' '}
                        <strong className="font-mono-data text-[var(--text-primary)]">
                          ₹{m.harvestForecastMinInrPerKg}–₹{m.harvestForecastMaxInrPerKg}/kg
                        </strong>
                      </p>
                      <p className="text-[var(--gold)]">{m.sourceLabel}</p>
                    </div>

                    <div className="h-20">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={m.historicalTrend}>
                          <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'var(--chart-axis)' }} />
                          <YAxis hide domain={['dataMin - 2', 'dataMax + 2']} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                              color: 'var(--text-primary)',
                              borderRadius: '10px',
                            }}
                            formatter={(v: any) => [`₹${v}/kg`, 'Price']}
                          />
                          <Line
                            type="monotone"
                            dataKey="pricePerKg"
                            stroke="#43C477"
                            strokeWidth={2}
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <label className="text-[11px] font-medium text-[var(--text-secondary)] whitespace-nowrap">
                        My Price (₹/kg):
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        placeholder={String(m.recentPriceInrPerKg)}
                        value={customPrices[m.cropId] ?? ''}
                        onChange={(e) =>
                          setCustomPrices((prev) => ({
                            ...prev,
                            [m.cropId]: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono-data bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] rounded-md"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Part 7: Interactive 12-Month Crop Rotation Calendar */}
            <section ref={annualSectionRef}>
              <AnnualRotationCalendar plans={data.annualPlans} />
            </section>

            <p className="text-xs text-[var(--text-secondary)] text-center leading-relaxed pb-4">
              {data.disclaimer}
            </p>
          </>
        )}
      </div>
    </AppShell>
  );
};
