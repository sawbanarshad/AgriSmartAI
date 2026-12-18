import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  Edit3,
  GitCompare,
  Info,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { AppShell } from '../components/AppShell.tsx';
import { CropVisual } from '../components/CropVisual.tsx';
import { EmptyState } from '../components/StateFeedback.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { apiClient } from '../services/apiClient.ts';
import type { CompatibilityAssessment } from '../types/agri.ts';

function statusBadgeStyle(status: CompatibilityAssessment['status']) {
  switch (status) {
    case 'optimal':
      return 'text-[var(--primary-bright)] bg-[var(--primary)]/18 border border-[var(--primary)]/30';
    case 'compatible':
      return 'text-[var(--primary)] bg-[var(--primary)]/12 border border-[var(--primary)]/20';
    case 'caution':
      return 'text-[var(--warn-text)] bg-[var(--warn-bg)] border border-[var(--gold)]/30';
    case 'unsuitable':
      return 'text-[var(--danger-text)] bg-[var(--danger-bg)] border border-[var(--danger-border)]';
  }
}

export const ResultsPage: React.FC = () => {
  const {
    language,
    t,
    latestRecommendation,
    setCompareCropIds,
    refreshHistory,
  } = useAgri();
  const navigate = useNavigate();

  const [selectedRankIdx, setSelectedRankIdx] = useState(0);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  if (!latestRecommendation || latestRecommendation.recommendations.length === 0) {
    return (
      <AppShell title={t.yourSmartRecs}>
        <EmptyState
          title="No recommendation results yet"
          description="Enter your farm, soil, and climate details or run a hackathon demo scenario to view ranked crop recommendations."
          actionLabel={t.ctaGetRecs}
          onAction={() => navigate('/recommend')}
        />
      </AppShell>
    );
  }

  const recs = latestRecommendation.recommendations;
  const featured = recs[0];
  const others = recs.slice(1);
  const activeExplain = recs[selectedRankIdx] ?? featured;

  const chartData = recs.map((r) => ({
    name: language === 'hi' ? r.cropNameHi : r.cropName,
    Suitability: r.suitabilityScore,
    'ML Probability (%)': r.mlProbability,
  }));

  const handleSave = async () => {
    try {
      await apiClient.saveHistory(latestRecommendation);
      await refreshHistory();
      setSavedNotice('Recommendation saved to history.');
    } catch {
      setSavedNotice('Already recorded in local history.');
    }
  };

  const handleCompare = () => {
    setCompareCropIds(recs.slice(0, 3).map((r) => r.cropId));
    navigate('/compare');
  };

  return (
    <AppShell
      title={t.yourSmartRecs}
      subtitle={`${latestRecommendation.input.district}, ${latestRecommendation.input.state} · ${
        latestRecommendation.mode === 'trained-model'
          ? `Random Forest (${latestRecommendation.modelVersion})`
          : 'Demonstration Fallback Mode'
      }`}
      actions={
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Report</span>
        </button>
      }
    >
      <div className="space-y-8">
        {/* Action Toolbar */}
        <div className="no-print bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--primary)]">
              {latestRecommendation.mode === 'trained-model'
                ? `Trained Random Forest (Measured Test Accuracy: ${latestRecommendation.modelAccuracy}%)`
                : 'Demonstration Mode'}
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Analyzed {new Date(latestRecommendation.createdAt).toLocaleString()}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCompare}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>{t.compareCrops}</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>{t.saveRecommendation}</span>
            </button>
            <Link
              to="/recommend"
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t.editFarmDetails}</span>
            </Link>
            <Link
              to="/recommend"
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.startNewAnalysis}</span>
            </Link>
          </div>
        </div>

        {savedNotice && (
          <div className="bg-[var(--primary)]/15 border border-[var(--primary)]/35 rounded-lg px-4 py-2.5 text-xs font-medium text-[var(--primary-bright)]">
            {savedNotice}
          </div>
        )}

        {/* Featured #1 Crop Recommendation Card */}
        <section className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 min-h-[260px]">
            <CropVisual
              imageUrl={featured.imageUrl}
              illustrationKey={featured.illustrationKey}
              name={featured.cropName}
              className="w-full h-full min-h-[260px]"
            />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--primary)]">
                  #1 Top Recommended Crop · {language === 'hi' ? featured.categoryHi : featured.category}
                </span>
                <span>Duration: {featured.durationDays}</span>
              </div>

              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
                <h2 className="font-display text-3xl font-bold text-[var(--text-primary)]">
                  {language === 'hi' ? featured.cropNameHi : featured.cropName}
                </h2>
                <div className="text-right">
                  <span className="text-3xl font-bold text-[var(--primary-bright)] tabular-nums">
                    {featured.suitabilityScore}
                  </span>
                  <span className="text-sm text-[var(--text-secondary)]">/100</span>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                {language === 'hi'
                  ? featured.suitabilityCategoryHi
                  : featured.suitabilityCategory}{' '}
                — Combined rating from Random Forest model probability estimate (
                <span className="font-mono-data font-medium text-[var(--text-primary)]">{featured.mlProbability}%</span>
                ) and agronomic rule checks (
                <span className="font-mono-data font-medium text-[var(--text-primary)]">
                  {featured.ruleAdjustment >= 0
                    ? `+${featured.ruleAdjustment}`
                    : featured.ruleAdjustment}
                </span>{' '}
                pts). Model probabilities are statistical estimates, not guarantees of harvest yield.
              </p>

              {/* Compatibility Grid */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { label: 'Soil pH Compatibility', item: featured.soilCompatibility },
                  { label: 'Temperature Compatibility', item: featured.temperatureCompatibility },
                  { label: 'Rainfall & Irrigation', item: featured.rainfallCompatibility },
                  { label: 'Season Compatibility', item: featured.seasonCompatibility },
                ].map((c, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-[var(--surface-raised)] border border-[var(--border)]"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">{c.label}</span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded ${statusBadgeStyle(
                          c.item.status,
                        )}`}
                      >
                        {c.item.status}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {language === 'hi' ? c.item.detailHi : c.item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-[var(--gold)]">
                Water Requirement: <strong>{featured.waterRequirement}</strong> ·{' '}
                {language === 'hi' ? featured.regionalCaveatsHi : featured.regionalCaveats}
              </span>
              <Link
                to={`/crops/${featured.cropId}`}
                className="font-semibold text-[var(--primary)] hover:underline whitespace-nowrap"
              >
                Open Full Crop Profile →
              </Link>
            </div>
          </div>
        </section>

        {/* Ranked #2 to #5 Recommendations */}
        {others.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Next Ranked Alternatives (#2–#{recs.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {others.map((rec, idx) => (
                <div
                  key={rec.cropId}
                  className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <CropVisual
                      imageUrl={rec.imageUrl}
                      illustrationKey={rec.illustrationKey}
                      name={rec.cropName}
                      className="w-full h-32"
                    />
                    <div className="p-4 space-y-2">
                      <div className="text-xs text-[var(--text-secondary)]">
                        #{rec.rank} · {language === 'hi' ? rec.categoryHi : rec.category}
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">
                          {language === 'hi' ? rec.cropNameHi : rec.cropName}
                        </h3>
                        <span className="text-sm font-bold text-[var(--primary)] tabular-nums">
                          {rec.suitabilityScore}/100
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        ML Estimate: <span className="font-mono-data">{rec.mlProbability}%</span> · Water:{' '}
                        {rec.waterRequirement}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                        {(language === 'hi'
                          ? rec.supportingFactorsHi[0]
                          : rec.supportingFactors[0]) ??
                          (language === 'hi'
                            ? rec.limitingFactorsHi[0]
                            : rec.limitingFactors[0])}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedRankIdx(idx + 1)}
                      className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Inspect Why
                    </button>
                    <Link
                      to={`/crops/${rec.cropId}`}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--primary)]"
                    >
                      Details →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Comparison Chart + Explainable AI Panel */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Top 5 Suitability vs ML Model Estimate
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Compares combined suitability score against raw Random Forest probability estimates.
              </p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-primary)',
                      borderRadius: '10px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--text-secondary)' }} />
                  <Bar dataKey="Suitability" fill="#43C477" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ML Probability (%)" fill="#D9A441" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Explainable AI: Why This Crop? */}
          <div className="lg:col-span-7 bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {t.whyThisCrop} —{' '}
                  {language === 'hi' ? activeExplain.cropNameHi : activeExplain.cropName}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Source:{' '}
                  {latestRecommendation.mode === 'trained-model'
                    ? 'Model-based (Random Forest + Agronomic Rules)'
                    : 'Demonstration-based fallback'}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {recs.map((r, i) => (
                  <button
                    key={r.cropId}
                    type="button"
                    onClick={() => setSelectedRankIdx(i)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      i === selectedRankIdx
                        ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                        : 'bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--primary)]'
                    }`}
                  >
                    #{r.rank} {r.cropName}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[var(--primary)] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[var(--primary)]" />
                  <span>Supporting Factors</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {(language === 'hi'
                    ? activeExplain.supportingFactorsHi
                    : activeExplain.supportingFactors
                  ).map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                  {activeExplain.supportingFactors.length === 0 && (
                    <li className="text-[var(--text-secondary)]">
                      No strong positive match beyond statistical distance.
                    </li>
                  )}
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[var(--gold)] flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-[var(--gold)]" />
                  <span>Limiting Conditions</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {(language === 'hi'
                    ? activeExplain.limitingFactorsHi
                    : activeExplain.limitingFactors
                  ).map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                  {activeExplain.limitingFactors.length === 0 && (
                    <li className="text-[var(--text-secondary)]">
                      No major climate, pH, or water conflicts detected in entered inputs.
                    </li>
                  )}
                </ul>
              </div>
            </div>

            {activeExplain.missingInformation.length > 0 && (
              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5 text-xs text-[var(--text-secondary)] space-y-1">
                <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>Missing or Unverified Information</span>
                </p>
                {(language === 'hi'
                  ? activeExplain.missingInformationHi
                  : activeExplain.missingInformation
                ).map((m, i) => (
                  <p key={i}>• {m}</p>
                ))}
              </div>
            )}

            {/* Global Gini Feature Importances */}
            <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  Random Forest Global Feature Importance (Gini Impurity Reduction)
                </span>
                <Link to="/model" className="text-[var(--primary)] font-medium hover:underline">
                  Full Confusion Matrix →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {latestRecommendation.featureImportances.slice(0, 4).map((fi) => (
                  <div key={fi.feature} className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-2.5">
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">{fi.label}</p>
                    <p className="text-sm font-bold text-[var(--primary)] tabular-nums mt-0.5">
                      {fi.importance}%
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                {latestRecommendation.limitationsNote} {t.advisoryNotice}
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
};
