import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, CloudSun, FlaskConical, TrendingUp } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.tsx';

const SAMPLE_CROPS_DATA = [
  { crop: 'Rice', suitability: 91, profitPerAcre: 28000 },
  { crop: 'Wheat', suitability: 88, profitPerAcre: 25500 },
  { crop: 'Maize', suitability: 84, profitPerAcre: 22000 },
  { crop: 'Soybean', suitability: 79, profitPerAcre: 21000 },
  { crop: 'Chickpea', suitability: 86, profitPerAcre: 24500 },
];

const SAMPLE_MONTHS = [
  { m: 'Jun', phase: 'Sow', color: 'bg-[var(--primary)] text-[var(--primary-contrast)]' },
  { m: 'Jul', phase: 'Grow', color: 'bg-[var(--primary)]/20 text-[var(--text-primary)]' },
  { m: 'Aug', phase: 'Grow', color: 'bg-[var(--primary)]/20 text-[var(--text-primary)]' },
  { m: 'Sep', phase: 'Grow', color: 'bg-[var(--primary)]/20 text-[var(--text-primary)]' },
  { m: 'Oct', phase: 'Harv', color: 'bg-[var(--gold)] text-[#08150E]' },
  { m: 'Nov', phase: 'Sow', color: 'bg-[var(--primary)] text-[var(--primary-contrast)]' },
  { m: 'Dec', phase: 'Grow', color: 'bg-[var(--primary)]/20 text-[var(--text-primary)]' },
  { m: 'Jan', phase: 'Grow', color: 'bg-[var(--primary)]/20 text-[var(--text-primary)]' },
  { m: 'Feb', phase: 'Grow', color: 'bg-[var(--primary)]/20 text-[var(--text-primary)]' },
  { m: 'Mar', phase: 'Harv', color: 'bg-[var(--gold)] text-[#08150E]' },
  { m: 'Apr', phase: 'Prep', color: 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)]' },
  { m: 'May', phase: 'Prep', color: 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)]' },
];

export const DashboardPreview: React.FC = () => {
  const [chartMode, setChartMode] = useState<'suitability' | 'profit'>('profit');
  const { theme } = useTheme();
  const barColor =
    chartMode === 'profit'
      ? theme === 'dark'
        ? '#43C477'
        : '#168653'
      : theme === 'dark'
        ? '#75E69A'
        : '#123D2A';

  return (
    <div className="agri-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <p className="text-xs font-semibold text-[var(--gold)]">
            Interactive Dashboard Preview · Labeled Demonstration Data
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-1">
            See Your Farm Conditions, Profits, and Crop Calendar Together
          </h3>
        </div>
        <div
          className="flex items-center gap-1 p-1 bg-[var(--surface-raised)] rounded-xl border border-[var(--border)] self-start sm:self-auto"
          role="group"
          aria-label="Preview metric switcher"
        >
          <button
            type="button"
            onClick={() => setChartMode('profit')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              chartMode === 'profit'
                ? 'bg-[var(--primary)] text-[var(--primary-contrast)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Est. Profit / Acre
          </button>
          <button
            type="button"
            onClick={() => setChartMode('suitability')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              chartMode === 'suitability'
                ? 'bg-[var(--primary)] text-[var(--primary-contrast)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Suitability Score
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Recharts Suitability & Profit Comparison */}
        <div className="lg:col-span-7 bg-[var(--surface-raised)] border border-[var(--border)] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[var(--primary)]" />
              <span>
                {chartMode === 'profit'
                  ? 'Sample Estimated Net Profit per Acre (₹)'
                  : 'Sample Crop Suitability Score (0–100)'}
              </span>
            </span>
            <span className="text-[var(--text-secondary)]">Sample Preview</span>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={SAMPLE_CROPS_DATA}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 6, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis
                  type="number"
                  domain={chartMode === 'suitability' ? [0, 100] : [0, 32000]}
                  tick={{ fontSize: 11, fill: 'var(--chart-axis)' }}
                />
                <YAxis
                  dataKey="crop"
                  type="category"
                  width={72}
                  tick={{ fontSize: 12, fill: 'var(--text-primary)', fontWeight: 600 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)',
                    borderRadius: '12px',
                  }}
                  formatter={(v: any) =>
                    chartMode === 'profit'
                      ? [`₹${Number(v).toLocaleString()} / acre`, 'Est. Profit']
                      : [`${v} / 100`, 'Suitability']
                  }
                />
                <Bar
                  dataKey={chartMode === 'profit' ? 'profitPerAcre' : 'suitability'}
                  fill={barColor}
                  radius={[0, 6, 6, 0]}
                  barSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Weather + Soil Health Cards */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <CloudSun className="w-4 h-4 text-[var(--gold)]" />
                <span>Weather Snapshot (Sample)</span>
              </span>
              <span className="font-mono-data text-[var(--text-secondary)]">Ludhiana · Clear</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-2.5">
                <span className="text-[11px] text-[var(--text-secondary)] block">Temp</span>
                <span className="font-bold font-mono-data text-[var(--text-primary)]">24.5°C</span>
              </div>
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-2.5">
                <span className="text-[11px] text-[var(--text-secondary)] block">Humidity</span>
                <span className="font-bold font-mono-data text-[var(--text-primary)]">62%</span>
              </div>
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-2.5">
                <span className="text-[11px] text-[var(--text-secondary)] block">7d Rain</span>
                <span className="font-bold font-mono-data text-[var(--text-primary)]">14 mm</span>
              </div>
            </div>
          </div>

          <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <FlaskConical className="w-4 h-4 text-[var(--primary)]" />
                <span>Soil Health Profile (Sample kg/ha)</span>
              </span>
              <span className="font-mono-data text-[var(--primary)] font-semibold">pH 6.8</span>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { label: 'Nitrogen (N)', val: 88, max: 140, color: 'bg-[var(--primary)]' },
                { label: 'Phosphorus (P)', val: 48, max: 100, color: 'bg-[var(--primary-bright)]' },
                { label: 'Potassium (K)', val: 42, max: 100, color: 'bg-[var(--gold)]' },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">{item.label}</span>
                    <span className="font-mono-data font-semibold text-[var(--text-primary)]">{item.val} kg/ha</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${Math.round((item.val / item.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Sample 12-Month Calendar Strip */}
      <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[var(--primary)]" />
            <span>Sample Annual Rotation Preview (Kharif Rice → Rabi Wheat)</span>
          </span>
          <Link to="/dashboard" className="font-semibold text-[var(--primary)] hover:underline">
            Open Live Dashboard →
          </Link>
        </div>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
          {SAMPLE_MONTHS.map((cell) => (
            <div key={cell.m} className="text-center space-y-1">
              <span className="text-[10px] font-mono-data text-[var(--text-secondary)] block">{cell.m}</span>
              <div className={`py-1.5 rounded-lg text-[10px] font-semibold ${cell.color}`}>
                {cell.phase}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
