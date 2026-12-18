import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext.tsx';
import type { ProfitScenarioCase } from '../types/advisor.ts';
import type { SeasonalCropEvaluation } from '../types/agri.ts';

interface ProfitChartProps {
  cropName: string;
  scenarios: {
    low: ProfitScenarioCase;
    expected: ProfitScenarioCase;
    high: ProfitScenarioCase;
  };
  comparisonCrops?: SeasonalCropEvaluation[];
}

export const ProfitChart: React.FC<ProfitChartProps> = ({
  cropName,
  scenarios,
  comparisonCrops = [],
}) => {
  const { theme } = useTheme();
  const revColor = theme === 'dark' ? '#75E69A' : '#123D2A';
  const netColor = theme === 'dark' ? '#43C477' : '#168653';
  const costColor = '#D9A441';

  const scenarioData = [
    {
      caseName: 'Low',
      Revenue: scenarios.low.estimatedRevenueInr,
      Cost: scenarios.low.totalCostInr,
      'Net Profit': scenarios.low.estimatedNetProfitInr,
    },
    {
      caseName: 'Expected',
      Revenue: scenarios.expected.estimatedRevenueInr,
      Cost: scenarios.expected.totalCostInr,
      'Net Profit': scenarios.expected.estimatedNetProfitInr,
    },
    {
      caseName: 'High',
      Revenue: scenarios.high.estimatedRevenueInr,
      Cost: scenarios.high.totalCostInr,
      'Net Profit': scenarios.high.estimatedNetProfitInr,
    },
  ];

  const horizontalData = comparisonCrops.slice(0, 5).map((c) => ({
    name: c.cropName,
    'Profit / Acre (₹)': c.profitPerAcreInr,
    'Net Profit (₹)': c.estimatedNetProfitInr,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-2xl p-5 space-y-3">
        <div>
          <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
            {cropName} — Low / Expected / High Profit Scenarios
          </h4>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Estimated revenue, input costs, and net profit under conservative, baseline, and favorable harvest prices.
          </p>
        </div>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scenarioData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="caseName" tick={{ fontSize: 12, fill: 'var(--text-primary)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                  borderRadius: '10px',
                }}
                formatter={(val: any) => `₹${Number(val).toLocaleString()}`}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--text-secondary)' }} />
              <Bar dataKey="Revenue" fill={revColor} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Cost" fill={costColor} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Net Profit" fill={netColor} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {horizontalData.length > 0 && (
        <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-2xl p-5 space-y-3">
          <div>
            <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Profit Comparison Across Top Suitable Crops
            </h4>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Horizontal bar comparison of estimated net profit per acre (planning estimate only).
            </p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={horizontalData}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={76}
                  tick={{ fontSize: 12, fill: 'var(--text-primary)', fontWeight: 600 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)',
                    borderRadius: '10px',
                  }}
                  formatter={(val: any) => `₹${Number(val).toLocaleString()}`}
                />
                <Bar
                  dataKey="Profit / Acre (₹)"
                  fill={netColor}
                  radius={[0, 6, 6, 0]}
                  barSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
