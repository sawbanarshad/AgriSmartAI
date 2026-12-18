import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '../components/AppShell.tsx';
import { ErrorMessage, LoadingState } from '../components/StateFeedback.tsx';
import { apiClient } from '../services/apiClient.ts';
import type { ModelEvaluationMetrics } from '../types/agri.ts';

export const ModelInsightsPage: React.FC = () => {
  const [metrics, setMetrics] = useState<ModelEvaluationMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getModelMetrics();
      setMetrics(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load model metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  return (
    <AppShell
      title="ML Model Evaluation & Exploratory Analysis"
      subtitle="Measured out-of-sample metrics on a stratified 80/20 split of the documented 1,100-row crop dataset"
    >
      {loading ? (
        <LoadingState label="Loading trained Random Forest evaluation report..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadMetrics} />
      ) : metrics ? (
        <div className="space-y-6">
          {/* Measured Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
              <span className="text-xs text-[var(--text-secondary)]">Measured Test Accuracy</span>
              <p className="text-2xl font-bold text-[var(--primary)] font-mono-data mt-1">
                {(metrics.accuracy * 100).toFixed(1)}%
              </p>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {metrics.testRows} held-out test samples
              </span>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
              <span className="text-xs text-[var(--text-secondary)]">Macro Precision</span>
              <p className="text-2xl font-bold text-[var(--text-primary)] font-mono-data mt-1">
                {(metrics.macroPrecision * 100).toFixed(1)}%
              </p>
              <span className="text-[11px] text-[var(--text-secondary)]">Across {metrics.labels.length} crop classes</span>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
              <span className="text-xs text-[var(--text-secondary)]">Macro Recall</span>
              <p className="text-2xl font-bold text-[var(--text-primary)] font-mono-data mt-1">
                {(metrics.macroRecall * 100).toFixed(1)}%
              </p>
              <span className="text-[11px] text-[var(--text-secondary)]">Stratified 80/20 split</span>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
              <span className="text-xs text-[var(--text-secondary)]">Macro F1 Score</span>
              <p className="text-2xl font-bold text-[var(--primary-bright)] font-mono-data mt-1">
                {(metrics.macroF1 * 100).toFixed(1)}%
              </p>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {metrics.numTrees} trees · {metrics.modelVersion}
              </span>
            </div>
          </div>

          {/* Feature Importance Chart */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Gini Feature Importance (%)
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Importance reflects impurity reduction across the 7 dataset features only. Season, soil texture, and irrigation are evaluated separately via transparent rules.
              </p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.featureImportances}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 40, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis type="number" unit="%" tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={140}
                    tick={{ fontSize: 12, fill: 'var(--chart-axis)' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-primary)',
                      borderRadius: '10px',
                    }}
                    formatter={(v: any) => [`${v}%`, 'Importance']}
                  />
                  <Bar dataKey="importance" fill="#43C477" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Confusion Matrix */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border)]">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Confusion Matrix (Held-Out 20% Test Split)
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Rows represent true crop labels; columns represent predicted crop labels.
              </p>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full text-xs text-center font-mono-data">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-[var(--text-secondary)]">Actual \ Pred</th>
                    {metrics.labels.map((l) => (
                      <th key={l} className="p-2 capitalize text-[var(--primary)]">
                        {l.slice(0, 5)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {metrics.confusionMatrix.map((row, rIdx) => (
                    <tr key={metrics.labels[rIdx]} className="border-t border-[var(--border)]">
                      <td className="p-2 text-left font-semibold capitalize text-[var(--text-primary)]">
                        {metrics.labels[rIdx]}
                      </td>
                      {row.map((val, cIdx) => (
                        <td
                          key={cIdx}
                          className={`p-2 ${
                            rIdx === cIdx && val > 0
                              ? 'bg-[var(--primary)]/18 font-bold text-[var(--primary-bright)]'
                              : val > 0
                                ? 'bg-[var(--warn-bg)] text-[var(--warn-text)]'
                                : 'text-[var(--text-secondary)]/50'
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dataset EDA Table */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border)]">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Dataset Exploratory Summary ({metrics.datasetRows} cleaned samples)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[var(--surface-raised)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Crop</th>
                    <th className="px-4 py-3 text-right">Samples</th>
                    <th className="px-4 py-3 text-right">Avg N (kg/ha)</th>
                    <th className="px-4 py-3 text-right">Avg P (kg/ha)</th>
                    <th className="px-4 py-3 text-right">Avg K (kg/ha)</th>
                    <th className="px-4 py-3 text-right">Avg Temp (°C)</th>
                    <th className="px-4 py-3 text-right">Avg Humidity (%)</th>
                    <th className="px-4 py-3 text-right">Avg pH</th>
                    <th className="px-4 py-3 text-right">Avg Rain (mm)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono-data text-[var(--text-primary)]">
                  {metrics.edaSummary.map((row) => (
                    <tr key={row.crop} className="hover:bg-[var(--surface-raised)]/50">
                      <td className="px-4 py-2.5 font-sans font-semibold capitalize">{row.crop}</td>
                      <td className="px-4 py-2.5 text-right">{row.count}</td>
                      <td className="px-4 py-2.5 text-right">{row.avgN}</td>
                      <td className="px-4 py-2.5 text-right">{row.avgP}</td>
                      <td className="px-4 py-2.5 text-right">{row.avgK}</td>
                      <td className="px-4 py-2.5 text-right">{row.avgTemp}</td>
                      <td className="px-4 py-2.5 text-right">{row.avgHumidity}</td>
                      <td className="px-4 py-2.5 text-right">{row.avgPh}</td>
                      <td className="px-4 py-2.5 text-right">{row.avgRainfall}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
};
