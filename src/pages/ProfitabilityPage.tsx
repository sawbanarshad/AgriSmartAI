import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calculator } from 'lucide-react';
import { AppShell } from '../components/AppShell.tsx';
import { ErrorMessage } from '../components/StateFeedback.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { CROP_MAP, CROPS_CATALOG } from '../data/cropsCatalog.ts';
import { apiClient } from '../services/apiClient.ts';
import type { AreaUnit, ProfitabilityResult } from '../types/agri.ts';

export const ProfitabilityPage: React.FC = () => {
  const { language, t, farmInput } = useAgri();
  const [searchParams] = useSearchParams();
  const initialCropId = searchParams.get('crop') ?? 'wheat';
  const initialCrop = CROP_MAP[initialCropId] ?? CROPS_CATALOG[0];

  const [cropId, setCropId] = useState(initialCrop.id);
  const [farmArea, setFarmArea] = useState<number>(farmInput?.farmArea ?? 2);
  const [areaUnit, setAreaUnit] = useState<AreaUnit>(farmInput?.areaUnit ?? 'hectares');
  const [yieldPerUnitArea, setYieldPerUnitArea] = useState<number>(
    initialCrop.referenceYieldKgPerHa,
  );
  const [yieldUnit, setYieldUnit] = useState<'kg' | 'quintal' | 'tonne'>('kg');
  const [sellingPricePerKg, setSellingPricePerKg] = useState<number>(
    initialCrop.samplePriceInrPerKg,
  );
  const [productionCostTotal, setProductionCostTotal] = useState<number>(
    initialCrop.sampleCostInrPerHa * 2,
  );
  const [otherExpenses, setOtherExpenses] = useState<number>(6000);
  const [priceSource, setPriceSource] = useState<'User-entered' | 'Sample reference data (Demo)'>(
    'Sample reference data (Demo)',
  );

  const [result, setResult] = useState<ProfitabilityResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCropChange = (newId: string) => {
    setCropId(newId);
    const crop = CROP_MAP[newId];
    if (!crop) return;
    const haEquivalent = areaUnit === 'acres' ? farmArea * 0.4047 : farmArea;
    const unitYield =
      areaUnit === 'acres'
        ? Math.round(crop.referenceYieldKgPerHa * 0.4047)
        : crop.referenceYieldKgPerHa;
    setYieldUnit('kg');
    setYieldPerUnitArea(unitYield);
    setSellingPricePerKg(crop.samplePriceInrPerKg);
    setProductionCostTotal(Math.round(crop.sampleCostInrPerHa * haEquivalent));
    setPriceSource('Sample reference data (Demo)');
  };

  const runCalculation = async () => {
    setLoading(true);
    setError(null);
    const crop = CROP_MAP[cropId] ?? CROPS_CATALOG[0];
    try {
      const res = await apiClient.calculateProfitability({
        cropId,
        cropName: language === 'hi' ? crop.nameHi : crop.name,
        farmArea,
        areaUnit,
        yieldPerUnitArea,
        yieldUnit,
        sellingPricePerKg,
        productionCostTotal,
        otherExpenses,
        priceSource,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Calculation failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runCalculation();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const chartData = result
    ? [
        { name: 'Estimated Revenue', amount: result.estimatedRevenueInr, color: '#43C477' },
        { name: 'Total Costs', amount: result.totalCostInr, color: '#D9A441' },
        {
          name: 'Net Return',
          amount: result.estimatedNetReturnInr,
          color: result.estimatedNetReturnInr >= 0 ? '#168653' : '#DC2626',
        },
      ]
    : [];

  return (
    <AppShell
      title={t.navProfitability}
      subtitle="Estimate production volume, gross revenue, total cost, net return, and break-even selling price"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Inputs */}
        <div className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Farm & Market Assumptions
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Source: <strong className="text-[var(--text-primary)]">{priceSource}</strong>
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">Crop</label>
            <select
              value={cropId}
              onChange={(e) => handleCropChange(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            >
              {CROPS_CATALOG.map((c) => (
                <option key={c.id} value={c.id}>
                  {language === 'hi' ? c.nameHi : c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Farm Area
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={farmArea}
                onChange={(e) => {
                  setFarmArea(Number(e.target.value));
                  setPriceSource('User-entered');
                }}
                className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Area Unit
              </label>
              <select
                value={areaUnit}
                onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)]"
              >
                <option value="hectares">Hectares</option>
                <option value="acres">Acres</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Yield per {areaUnit === 'hectares' ? 'Hectare' : 'Acre'}
              </label>
              <input
                type="number"
                step="10"
                min="0"
                value={yieldPerUnitArea}
                onChange={(e) => {
                  setYieldPerUnitArea(Number(e.target.value));
                  setPriceSource('User-entered');
                }}
                className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Yield Unit
              </label>
              <select
                value={yieldUnit}
                onChange={(e) => setYieldUnit(e.target.value as any)}
                className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)]"
              >
                <option value="kg">kg</option>
                <option value="quintal">quintal (100 kg)</option>
                <option value="tonne">tonne (1,000 kg)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
              Expected Selling Price (₹ per kg)
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={sellingPricePerKg}
              onChange={(e) => {
                setSellingPricePerKg(Number(e.target.value));
                setPriceSource('User-entered');
              }}
              className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Production Cost (₹ total)
              </label>
              <input
                type="number"
                step="500"
                min="0"
                value={productionCostTotal}
                onChange={(e) => {
                  setProductionCostTotal(Number(e.target.value));
                  setPriceSource('User-entered');
                }}
                className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                Other Expenses (₹)
              </label>
              <input
                type="number"
                step="500"
                min="0"
                value={otherExpenses}
                onChange={(e) => {
                  setOtherExpenses(Number(e.target.value));
                  setPriceSource('User-entered');
                }}
                className="w-full px-3 py-2.5 text-sm font-mono-data bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={runCalculation}
            disabled={loading}
            className="w-full py-3 px-4 text-sm font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Calculator className="w-4 h-4" />
            <span>{loading ? 'Calculating...' : 'Calculate Profitability'}</span>
          </button>
        </div>

        {/* Outputs & Chart */}
        <div className="lg:col-span-7 space-y-6">
          {error && <ErrorMessage message={error} />}

          {result && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
                  <span className="text-xs text-[var(--text-secondary)]">Estimated Production</span>
                  <p className="text-2xl font-bold text-[var(--text-primary)] font-mono-data mt-1">
                    {result.estimatedProductionKg.toLocaleString()} kg
                  </p>
                </div>

                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
                  <span className="text-xs text-[var(--text-secondary)]">Estimated Revenue</span>
                  <p className="text-2xl font-bold text-[var(--primary)] font-mono-data mt-1">
                    ₹{result.estimatedRevenueInr.toLocaleString()}
                  </p>
                </div>

                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
                  <span className="text-xs text-[var(--text-secondary)]">Total Costs</span>
                  <p className="text-2xl font-bold text-[var(--gold)] font-mono-data mt-1">
                    ₹{result.totalCostInr.toLocaleString()}
                  </p>
                </div>

                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 sm:col-span-2">
                  <span className="text-xs text-[var(--text-secondary)]">Estimated Net Return</span>
                  <p
                    className={`text-3xl font-bold font-mono-data mt-1 ${
                      result.estimatedNetReturnInr >= 0
                        ? 'text-[var(--primary-bright)]'
                        : 'text-[var(--danger-text)]'
                    }`}
                  >
                    ₹{result.estimatedNetReturnInr.toLocaleString()}
                  </p>
                </div>

                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
                  <span className="text-xs text-[var(--text-secondary)]">Break-Even Price</span>
                  <p className="text-2xl font-bold text-[var(--text-primary)] font-mono-data mt-1">
                    {result.breakEvenPricePerKg !== null
                      ? `₹${result.breakEvenPricePerKg}/kg`
                      : 'N/A'}
                  </p>
                </div>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                    Revenue vs Total Costs (₹)
                  </h3>
                  <span className="text-xs text-[var(--text-secondary)]">{result.priceSource}</span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 16, left: 6, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} />
                      <YAxis tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--text-primary)',
                          borderRadius: '10px',
                        }}
                        formatter={(v: any) => [`₹${Number(v).toLocaleString()}`, 'Amount']}
                      />
                      <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={72}>
                        {chartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-[var(--warn-text)] bg-[var(--warn-bg)] border border-[var(--gold)]/25 rounded-lg px-4 py-3 leading-relaxed">
                  {result.disclaimer}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
};
