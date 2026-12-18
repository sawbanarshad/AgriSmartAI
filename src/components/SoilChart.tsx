import React from 'react';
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
import { useTheme } from '../context/ThemeContext.tsx';
import type { RecommendationInput } from '../types/agri.ts';

interface SoilChartProps {
  input: RecommendationInput | null;
}

export const SoilChart: React.FC<SoilChartProps> = ({ input }) => {
  const { theme } = useTheme();

  if (!input) {
    return (
      <div className="agri-card p-6 text-sm text-[var(--text-secondary)]">
        Enter soil NPK and pH measurements in the recommendation workflow or load a hackathon demo scenario to visualize soil health indicators.
      </div>
    );
  }

  const nutrientData = [
    {
      name: 'Nitrogen (N)',
      value: input.nitrogen,
      unit: 'kg/ha',
      color: theme === 'dark' ? '#43C477' : '#123D2A',
    },
    {
      name: 'Phosphorus (P)',
      value: input.phosphorus,
      unit: 'kg/ha',
      color: theme === 'dark' ? '#75E69A' : '#168653',
    },
    {
      name: 'Potassium (K)',
      value: input.potassium,
      unit: 'kg/ha',
      color: '#D9A441',
    },
  ];

  const phPct = Math.min(100, Math.max(0, ((input.ph - 4.0) / 5.0) * 100));

  return (
    <div className="agri-card p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            Soil Nutrients & Acidity
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Source: {input.soilDataSource} · Texture: {input.soilType}
          </p>
        </div>
        <span className="text-xs text-[var(--text-secondary)] font-mono-data">
          Units: kg/ha (N, P, K)
        </span>
      </div>

      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={nutrientData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} />
            <YAxis tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} unit=" kg" />
            <Tooltip
              formatter={(value: any) => [`${value} kg/ha`, 'Level']}
              contentStyle={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
                borderRadius: '10px',
                fontSize: '12px',
              }}
            />
            <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56}>
              {nutrientData.map((entry, index) => (
                <Cell key={index} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-[var(--text-primary)]">Soil pH Scale (4.0 – 9.0)</span>
            <span className="font-semibold text-[var(--primary)] tabular-nums">
              pH {input.ph.toFixed(1)}
            </span>
          </div>
          <div className="relative h-2.5 rounded-full bg-gradient-to-r from-[#DC2626] via-[#43C477] to-[#D9A441]">
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[var(--surface)] border-2 border-[var(--text-primary)]"
              style={{ left: `calc(${phPct}% - 7px)` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-[var(--text-secondary)] mt-1">
            <span>Acidic (4.0)</span>
            <span>Neutral (7.0)</span>
            <span>Alkaline (9.0)</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-[var(--text-primary)]">Soil Moisture</span>
            <span className="font-semibold text-[var(--primary)] tabular-nums">
              {input.soilMoisture !== null && input.soilMoisture !== undefined
                ? `${input.soilMoisture}%`
                : 'Not recorded'}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Nutrient figures reflect available N, P, and K in kg/ha matching the Random Forest training dataset units.
          </p>
        </div>
      </div>
    </div>
  );
};
