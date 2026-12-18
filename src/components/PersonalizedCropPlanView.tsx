import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Droplets,
  Edit3,
  Info,
  Printer,
  RotateCcw,
  Save,
  Sprout,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CROP_MAP } from '../data/cropsCatalog.ts';
import { ADVISOR_COPY } from '../i18n/advisorTranslations.ts';
import type { AdvisorAnalysisResult, AdvisorLanguage } from '../types/advisor.ts';
import { AnnualRotationCalendar } from './AnnualRotationCalendar.tsx';
import { CropRecommendationCard } from './CropRecommendationCard.tsx';
import { ProfitChart } from './ProfitChart.tsx';

interface PersonalizedCropPlanViewProps {
  result: AdvisorAnalysisResult;
  language: AdvisorLanguage;
  onEditAnswers: () => void;
  onRestart: () => void;
}

export const PersonalizedCropPlanView: React.FC<PersonalizedCropPlanViewProps> = ({
  result,
  language,
  onEditAnswers,
  onRestart,
}) => {
  const copy = ADVISOR_COPY[language] ?? ADVISOR_COPY.en;
  const top = result.topRecommendation;
  const topCatalog = top ? CROP_MAP[top.cropId] : undefined;

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const [customPrice, setCustomPrice] = useState<number>(
    top?.sellingPriceInrPerKg ?? 24,
  );
  const [customProdKg, setCustomProdKg] = useState<number>(
    top?.expectedProductionKg ?? 2000,
  );
  const [customCostInr, setCustomCostInr] = useState<number>(
    top?.totalProductionCostInr ?? 30000,
  );

  const liveAdjustedMath = useMemo(() => {
    const prod = Math.max(1, Number(customProdKg) || 0);
    const price = Math.max(0, Number(customPrice) || 0);
    const cost = Math.max(0, Number(customCostInr) || 0);
    const revenue = Math.round(prod * price);
    const netProfit = revenue - cost;
    const breakEven = Number((cost / prod).toFixed(2));
    return { revenue, netProfit, breakEven };
  }, [customProdKg, customPrice, customCostInr]);

  const topBadges: string[] = [];
  if (top) {
    if (top.cropId === result.highlights.highestProfitCropId) {
      topBadges.push('Highest Estimated Profit');
    }
    if (top.cropId === result.highlights.bestSuitabilityCropId) {
      topBadges.push('Best Suitability');
    }
    if (top.cropId === result.highlights.lowestWaterCropId) {
      topBadges.push('Lowest Water Requirement');
    }
  }

  const handleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!top) return;

    const speechText =
      language === 'hi'
        ? `आपके खेत के लिए सर्वोत्तम अनुशंसित फसल ${top.cropNameHi} है, ${top.season} मौसम के लिए। उपयुक्तता स्कोर ${top.suitabilityScore} में से 100 है। अनुमानित शुद्ध लाभ ${top.estimatedNetProfitInr.toLocaleString()} रुपये है।`
        : language === 'mr'
          ? `तुमच्या शेतासाठी सर्वोत्तम शिफारस केलेले पीक ${top.cropName} आहे, ${top.season} हंगामासाठी. योग्यता गुण 100 पैकी ${top.suitabilityScore} आहेत. अंदाजे निव्वळ नफा ${top.estimatedNetProfitInr.toLocaleString()} रुपये आहे.`
          : `Your top recommended crop is ${top.cropName} for the ${top.season} season. Suitability score is ${top.suitabilityScore} out of 100. Estimated net profit is ${top.estimatedNetProfitInr.toLocaleString()} rupees with ${top.riskLevel.toLowerCase()} risk.`;

    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSavePlan = () => {
    try {
      const existingRaw = localStorage.getItem('agrismart_saved_advisor_plans');
      const existing = existingRaw ? (JSON.parse(existingRaw) as AdvisorAnalysisResult[]) : [];
      const next = [result, ...existing.filter((p) => p.id !== result.id)].slice(0, 12);
      localStorage.setItem('agrismart_saved_advisor_plans', JSON.stringify(next));
      setSavedNotice('Personalized crop plan saved locally on this device.');
    } catch {
      setSavedNotice('Unable to save plan to browser storage.');
    }
  };

  const handleDownloadReport = () => {
    const lines = [
      'AgriSmart AI - Personalized Crop Plan',
      `Generated: ${new Date(result.createdAt).toLocaleString()}`,
      `Location: ${result.answers.villageOrCity ? result.answers.villageOrCity + ', ' : ''}${result.answers.district}, ${result.answers.state}`,
      `Farm Area: ${result.answers.farmArea} ${result.answers.areaUnit}`,
      `Soil: ${result.answers.soilChoice} (Mapped: ${result.mappedSoilType})`,
      `Irrigation: ${result.answers.irrigationChoice} (${result.answers.waterSupply} supply)`,
      `Goal: ${result.answers.farmingGoal}`,
      '',
      top
        ? `TOP RECOMMENDED CROP: ${top.cropName} (${top.season})`
        : 'No single crop matched strictly.',
      top
        ? `Suitability Score: ${top.suitabilityScore}/100 | Water: ${top.waterRequirement} | Risk: ${top.riskLevel}`
        : '',
      top
        ? `Planting Window: ${top.plantingWindow} | Harvest Window: ${top.harvestWindow}`
        : '',
      top
        ? `Estimated Revenue: Rs ${liveAdjustedMath.revenue.toLocaleString()} | Cost: Rs ${customCostInr.toLocaleString()} | Net Profit: Rs ${liveAdjustedMath.netProfit.toLocaleString()}`
        : '',
      top ? `Break-Even Price: Rs ${liveAdjustedMath.breakEven}/kg` : '',
      '',
      'Why Suitable for Your Farm:',
      ...result.whySuitableForFarm.map((w) => `- ${w}`),
      '',
      'Assumptions & Uncertainty:',
      ...result.assumptionsUsed.map((a) => `- ${a}`),
      '',
      'Top 3 Crop Comparison:',
      ...result.topThreeComparison.map(
        (c) =>
          `- ${c.cropName} (${c.season}): Suitability ${c.suitabilityScore}/100, Water ${c.waterRequirement}, Cost Rs ${c.totalProductionCostInr.toLocaleString()}, Net Profit Rs ${c.estimatedNetProfitInr.toLocaleString()}, Risk ${c.riskLevel}`,
      ),
      '',
      'Disclaimer: Financial and yield estimates depend on local weather, input quality, and prevailing mandi prices and are not guaranteed returns.',
    ];

    const blob = new Blob([lines.filter(Boolean).join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `agrismart-crop-plan-${result.answers.district.toLowerCase().replace(/\s+/g, '-')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Action Bar */}
      <section className="agri-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[var(--primary)] uppercase tracking-wider">
            {result.answers.district}, {result.answers.state} · {result.answers.farmArea}{' '}
            {result.answers.areaUnit}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
            {copy.planTitle}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Confidence & Uncertainty: <strong className="text-[var(--text-primary)]">{result.uncertaintyLevel}</strong> · Goal:{' '}
            <strong className="text-[var(--text-primary)]">{result.answers.farmingGoal}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {typeof window !== 'undefined' && 'speechSynthesis' in window && top && (
            <button
              type="button"
              onClick={handleReadAloud}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{speaking ? copy.stopReading : copy.readAloud}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onEditAnswers}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{copy.editAnswers}</span>
          </button>
          <button
            type="button"
            onClick={handleSavePlan}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Plan</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            className="agri-btn-press px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{copy.downloadReport}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            title="Print summary"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--surface)] border border-[var(--border)] text-[var(--gold)] hover:border-[var(--gold)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{copy.restart}</span>
          </button>
        </div>
      </section>

      {savedNotice && (
        <div className="bg-[var(--primary)]/15 border border-[var(--primary)]/35 rounded-xl px-4 py-3 text-xs font-medium text-[var(--text-primary)] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[var(--primary)]" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Featured Crop Recommendation Card */}
      {top && <CropRecommendationCard crop={top} badges={topBadges} featured />}

      {/* Explainable AI Panel */}
      <section className="agri-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Sprout className="w-5 h-5 text-[var(--primary)]" />
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Why AgriSmart Recommends This Crop
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Compares your actual farm conditions with documented crop requirements.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-bold text-[var(--primary)] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Suitable Conditions</span>
            </h4>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
              {result.whySuitableForFarm.map((reason, idx) => (
                <li key={idx}>• {reason}</li>
              ))}
            </ul>
          </div>

          <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-bold text-[var(--gold)] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[var(--gold)]" />
              <span>Conditions Needing Attention</span>
            </h4>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
              {top && <li>• {top.whyThisCrop.marketWeatherRisks}</li>}
              {topCatalog && <li>• {topCatalog.regionalCaveats}</li>}
              {result.budgetConstrained && result.budgetPerAcreInr && (
                <li>
                  • Estimated cost slightly exceeds your ₹{result.budgetPerAcreInr.toLocaleString()}/acre target.
                </li>
              )}
            </ul>
          </div>

          <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[var(--primary)]" />
              <span>Missing Info & Assumptions</span>
            </h4>
            {result.assumptionsUsed.length > 0 ? (
              <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                {result.assumptionsUsed.map((note, idx) => (
                  <li key={idx}>• {note}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Soil texture, pH, and NPK values were directly provided by the farmer.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Preferred Crop Evaluation */}
      {result.preferredCropAssessment && (
        <section className="agri-card p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Assessment of Your Preferred Crop: {result.preferredCropAssessment.cropName}
            </h3>
            <span
              className={`text-xs font-semibold ${
                result.preferredCropAssessment.suitable ? 'text-[var(--primary)]' : 'text-[var(--danger-text)]'
              }`}
            >
              {result.preferredCropAssessment.suitable ? 'Suitable' : 'Not Recommended'} · Risk:{' '}
              {result.preferredCropAssessment.riskLevel}
            </span>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">{result.preferredCropAssessment.summary}</p>
          {result.preferredCropAssessment.limitations.length > 0 && (
            <ul className="space-y-1 text-xs text-[var(--gold)] list-disc pl-5">
              {result.preferredCropAssessment.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Three Alternative / Comparison Crop Cards */}
      {result.topThreeComparison.length > 0 && (
        <section className="space-y-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Compare Three Best Crops
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Side-by-side comparison cards highlighting Highest Estimated Profit, Best Suitability, and Lowest Water Requirement.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {result.topThreeComparison.map((c) => {
              const badges: string[] = [];
              if (c.cropId === result.highlights.highestProfitCropId) {
                badges.push('Highest Estimated Profit');
              }
              if (c.cropId === result.highlights.bestSuitabilityCropId) {
                badges.push('Best Suitability');
              }
              if (c.cropId === result.highlights.lowestWaterCropId) {
                badges.push('Lowest Water Requirement');
              }
              return (
                <CropRecommendationCard
                  key={`${c.season}-${c.cropId}`}
                  crop={c}
                  badges={badges}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Profit Visualization & Editable Calculator */}
      {result.profitScenarios && top && (
        <section className="agri-card p-6 space-y-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[var(--primary)]" />
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Profit Visualization & Interactive Calculator ({top.cropName})
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Compare Low / Expected / High scenarios and customize expected yield, selling price, or cost below.
              </p>
            </div>
          </div>

          <ProfitChart
            cropName={top.cropName}
            scenarios={result.profitScenarios}
            comparisonCrops={result.seasonalOptimization.allSuitable}
          />

          <div className="border-t border-[var(--border)] pt-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-end">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Expected Output (kg)</span>
              <input
                type="number"
                min={1}
                value={customProdKg}
                onChange={(e) => setCustomProdKg(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Selling Price (₹/kg)</span>
              <input
                type="number"
                min={1}
                step="0.5"
                value={customPrice}
                onChange={(e) => setCustomPrice(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Total Input Cost (₹)</span>
              <input
                type="number"
                min={0}
                step="500"
                value={customCostInr}
                onChange={(e) => setCustomCostInr(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] font-mono-data"
              />
            </label>
            <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3">
              <span className="text-[11px] text-[var(--text-secondary)] block">Custom Revenue</span>
              <span className="text-sm font-bold text-[var(--text-primary)] font-mono-data">
                ₹{liveAdjustedMath.revenue.toLocaleString()}
              </span>
            </div>
            <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3">
              <span className="text-[11px] text-[var(--text-secondary)] block">Custom Net Profit</span>
              <span
                className={`text-sm font-bold font-mono-data ${
                  liveAdjustedMath.netProfit >= 0 ? 'text-[var(--primary)]' : 'text-[var(--danger-text)]'
                }`}
              >
                ₹{liveAdjustedMath.netProfit.toLocaleString()}
              </span>
            </div>
            <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3">
              <span className="text-[11px] text-[var(--text-secondary)] block">Break-Even Price</span>
              <span className="text-sm font-bold text-[var(--text-primary)] font-mono-data">
                ₹{liveAdjustedMath.breakEven}/kg
              </span>
            </div>
          </div>

          <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-4 text-xs text-[var(--text-secondary)] space-y-1">
            <p className="font-semibold text-[var(--text-primary)]">Data Sources & Dates:</p>
            <ul className="list-disc pl-5 space-y-0.5">
              {result.dataSourcesAndDates.map((src, idx) => (
                <li key={idx}>{src}</li>
              ))}
            </ul>
            <p className="pt-1 text-[var(--gold)] font-medium">
              Financial Disclaimer: Market prices, input expenses, and crop yields are planning estimates only and are not guaranteed financial returns.
            </p>
          </div>
        </section>
      )}

      {/* 12-Month Farming Calendar */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-[var(--primary)]">
          <Droplets className="w-4 h-4" />
          <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Your Personalized 12-Month Crop Calendar
          </h3>
        </div>
        <AnnualRotationCalendar plans={result.seasonalOptimization.annualPlans} />
      </section>
    </div>
  );
};
