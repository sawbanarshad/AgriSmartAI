import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, X } from 'lucide-react';
import { AppShell } from '../components/AppShell.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { CROP_MAP, CROPS_CATALOG } from '../data/cropsCatalog.ts';

export const ComparePage: React.FC = () => {
  const {
    language,
    t,
    compareCropIds,
    setCompareCropIds,
    farmInput,
    latestRecommendation,
  } = useAgri();

  const selectedCrops = compareCropIds
    .map((id) => CROP_MAP[id])
    .filter(Boolean);

  const handleAddCrop = (id: string) => {
    if (!id || compareCropIds.includes(id) || compareCropIds.length >= 4) return;
    setCompareCropIds([...compareCropIds, id]);
  };

  const handleRemoveCrop = (id: string) => {
    if (compareCropIds.length <= 2) return;
    setCompareCropIds(compareCropIds.filter((c) => c !== id));
  };

  const handleReplaceCrop = (index: number, newId: string) => {
    if (compareCropIds.includes(newId)) return;
    const next = [...compareCropIds];
    next[index] = newId;
    setCompareCropIds(next);
  };

  const getScoreForCrop = (cropId: string): number | null => {
    const found = latestRecommendation?.recommendations.find((r) => r.cropId === cropId);
    return found ? found.suitabilityScore : null;
  };

  const checkTemp = (min: number, max: number) => {
    if (!farmInput) return 'Enter farm climate to check';
    if (farmInput.temperature >= min && farmInput.temperature <= max) return 'Compatible';
    if (farmInput.temperature >= min - 4 && farmInput.temperature <= max + 4) return 'Near range';
    return 'Outside range';
  };

  const checkPh = (min: number, max: number) => {
    if (!farmInput) return 'Enter soil pH to check';
    if (farmInput.ph >= min && farmInput.ph <= max) return 'Compatible';
    if (farmInput.ph >= min - 0.6 && farmInput.ph <= max + 0.6) return 'Near range';
    return 'Outside range';
  };

  const chartData = selectedCrops.map((c) => ({
    name: language === 'hi' ? c.nameHi : c.name,
    'Max Duration (days)': c.durationDaysMax,
    'Sample Revenue (₹k/ha)': Math.round((c.referenceYieldKgPerHa * c.samplePriceInrPerKg) / 1000),
  }));

  const availableToAdd = CROPS_CATALOG.filter((c) => !compareCropIds.includes(c.id));

  return (
    <AppShell
      title={t.navCompare}
      subtitle="Select 2 to 4 crops to compare agronomic fit, water demand, duration, and sample revenue baselines"
    >
      <div className="space-y-6">
        {/* Crop Selection Bar */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {selectedCrops.map((crop, idx) => (
              <div
                key={crop.id}
                className="flex items-center gap-1.5 bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg px-2.5 py-1.5"
              >
                <select
                  aria-label={`Replace crop ${idx + 1}`}
                  value={crop.id}
                  onChange={(e) => handleReplaceCrop(idx, e.target.value)}
                  className="text-xs font-semibold text-[var(--primary)] bg-[var(--surface-raised)] focus:outline-none cursor-pointer"
                >
                  {CROPS_CATALOG.map((opt) => (
                    <option
                      key={opt.id}
                      value={opt.id}
                      disabled={opt.id !== crop.id && compareCropIds.includes(opt.id)}
                    >
                      {language === 'hi' ? opt.nameHi : opt.name}
                    </option>
                  ))}
                </select>
                {selectedCrops.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCrop(crop.id)}
                    aria-label={`Remove ${crop.name}`}
                    className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--danger-text)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {selectedCrops.length < 4 && availableToAdd.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <Plus className="w-4 h-4 text-[var(--primary)]" />
              <select
                aria-label="Add crop to comparison"
                defaultValue=""
                onChange={(e) => {
                  handleAddCrop(e.target.value);
                  e.target.value = '';
                }}
                className="px-3 py-2 text-xs font-medium bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              >
                <option value="" disabled>
                  Add crop (max 4)...
                </option>
                {availableToAdd.map((c) => (
                  <option key={c.id} value={c.id}>
                    {language === 'hi' ? c.nameHi : c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Comparison Table */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--surface-raised)] border-b border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)]">
                <tr>
                  <th className="px-5 py-3.5">Metric</th>
                  {selectedCrops.map((c) => (
                    <th key={c.id} className="px-5 py-3.5 text-[var(--primary)]">
                      {language === 'hi' ? c.nameHi : c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-xs text-[var(--text-primary)]">
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[var(--text-secondary)]">Suitability Score</td>
                  {selectedCrops.map((c) => {
                    const s = getScoreForCrop(c.id);
                    return (
                      <td key={c.id} className="px-5 py-3.5 font-mono-data font-semibold">
                        {s !== null ? `${s}/100` : 'Not in active top-5'}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[var(--text-secondary)]">
                    Temperature Compatibility
                  </td>
                  {selectedCrops.map((c) => {
                    const status = checkTemp(c.preferredTempMin, c.preferredTempMax);
                    return (
                      <td key={c.id} className="px-5 py-3.5">
                        <span
                          className={`font-semibold ${
                            status === 'Compatible'
                              ? 'text-[var(--primary)]'
                              : status === 'Outside range'
                                ? 'text-[var(--danger-text)]'
                                : 'text-[var(--warn-text)]'
                          }`}
                        >
                          {status}
                        </span>
                        <span className="block text-[11px] text-[var(--text-secondary)] font-mono-data">
                          {c.preferredTempMin}–{c.preferredTempMax}°C
                        </span>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[var(--text-secondary)]">
                    Soil pH Compatibility
                  </td>
                  {selectedCrops.map((c) => {
                    const status = checkPh(c.preferredPhMin, c.preferredPhMax);
                    return (
                      <td key={c.id} className="px-5 py-3.5">
                        <span
                          className={`font-semibold ${
                            status === 'Compatible'
                              ? 'text-[var(--primary)]'
                              : status === 'Outside range'
                                ? 'text-[var(--danger-text)]'
                                : 'text-[var(--warn-text)]'
                          }`}
                        >
                          {status}
                        </span>
                        <span className="block text-[11px] text-[var(--text-secondary)] font-mono-data">
                          pH {c.preferredPhMin}–{c.preferredPhMax}
                        </span>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[var(--text-secondary)]">Water Requirement</td>
                  {selectedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3.5">
                      <span className="font-semibold text-[var(--text-primary)]">{c.waterRequirement}</span>
                      <span className="block text-[11px] text-[var(--text-secondary)]">
                        {c.waterRequirementMm}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[var(--text-secondary)]">Growing Duration</td>
                  {selectedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3.5 font-mono-data">
                      {c.durationDaysMin}–{c.durationDaysMax} days
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[var(--text-secondary)]">
                    Reference Yield (Sample Baseline)
                  </td>
                  {selectedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3.5 font-mono-data">
                      {c.referenceYieldKgPerHa.toLocaleString()} kg/ha
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[var(--text-secondary)]">
                    Sample Gross Revenue (Demo)
                  </td>
                  {selectedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3.5 font-mono-data font-semibold text-[var(--primary)]">
                      ₹{Math.round(c.referenceYieldKgPerHa * c.samplePriceInrPerKg).toLocaleString()} / ha
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-[var(--surface-raised)] border-t border-[var(--border)] text-[11px] text-[var(--text-secondary)]">
            Sample reference yield and gross revenue figures are indicative baselines for comparison only; actual market prices and harvests vary by season and region.
          </div>
        </div>

        {/* Comparison Chart */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Sample Gross Revenue (₹ thousands/ha) & Cycle Duration Comparison
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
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
                />
                <Bar dataKey="Sample Revenue (₹k/ha)" fill="#43C477" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Max Duration (days)" fill="#D9A441" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
