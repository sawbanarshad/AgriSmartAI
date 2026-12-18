import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Calendar,
  Droplets,
  FlaskConical,
  History,
  Loader2,
  MapPin,
  MessageSquare,
  Play,
  Sprout,
  Thermometer,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { AnnualRotationCalendar } from '../components/AnnualRotationCalendar.tsx';
import { AppShell } from '../components/AppShell.tsx';
import { CropCard } from '../components/CropCard.tsx';
import { MetricCard } from '../components/MetricCard.tsx';
import { SoilChart } from '../components/SoilChart.tsx';
import { EmptyState } from '../components/StateFeedback.tsx';
import { WeatherWidget } from '../components/WeatherWidget.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { DEMO_SCENARIOS } from '../data/demoScenarios.ts';
import { apiClient } from '../services/apiClient.ts';
import type { SeasonalOptimizationResponse } from '../types/agri.ts';

export const DashboardPage: React.FC = () => {
  const {
    language,
    t,
    farmerName,
    farmInput,
    latestRecommendation,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    history,
    runDemoScenario,
  } = useAgri();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [seasonalData, setSeasonalData] = useState<SeasonalOptimizationResponse | null>(null);
  const [seasonalLoading, setSeasonalLoading] = useState(false);

  const locationDisplay = farmInput
    ? `${farmInput.district}, ${farmInput.state}, ${farmInput.country}`
    : t.noLocationSelected;

  const topCrop = latestRecommendation?.recommendations[0];

  useEffect(() => {
    let mounted = true;
    const loadSeasonal = async () => {
      setSeasonalLoading(true);
      try {
        const res = await apiClient.runSeasonalOptimization({
          state: farmInput?.state ?? 'Punjab',
          district: farmInput?.district ?? 'Ludhiana',
          farmArea: farmInput?.farmArea ?? 3,
          areaUnit: farmInput?.areaUnit ?? 'acres',
          nitrogen: farmInput?.nitrogen ?? 85,
          phosphorus: farmInput?.phosphorus ?? 45,
          potassium: farmInput?.potassium ?? 40,
          ph: farmInput?.ph ?? 6.8,
          soilType: farmInput?.soilType ?? 'Loamy',
          irrigation: farmInput?.irrigation ?? 'Full irrigation',
          waterAvailability: farmInput?.waterAvailability ?? 'Moderate',
          targetSeason: 'All',
        });
        if (mounted) setSeasonalData(res);
      } catch {
        // Silent fallback if unavailable
      } finally {
        if (mounted) setSeasonalLoading(false);
      }
    };
    loadSeasonal();
    return () => {
      mounted = false;
    };
  }, [farmInput]);

  const handleLoadDemo = async (scenarioId: string) => {
    setLoadingDemo(true);
    try {
      await runDemoScenario(scenarioId);
    } finally {
      setLoadingDemo(false);
    }
  };

  const bestNow = seasonalData?.bestToGrowNow.recommendedNow;
  const bestProfit = seasonalData?.categoryWinners.highestProfit;
  const profitBarData = (seasonalData?.allSuitable ?? [])
    .slice(0, 5)
    .map((c) => ({
      name: c.cropName,
      'Profit / Acre (₹)': c.profitPerAcreInr,
    }));

  const barFill = theme === 'dark' ? '#43C477' : '#168653';

  return (
    <AppShell
      title={t.navDashboard}
      subtitle={`${locationDisplay}${farmInput?.season ? ` · ${farmInput.season} Season` : ''}`}
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/settings"
            className="hidden md:inline-flex px-3 py-2 text-xs font-semibold rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <UserCheck className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>Farm Profile</span>
          </Link>
          <Link
            to="/advisor"
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{t.navFarmerAssistant}</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-8 animate-agri-enter">
        {/* Welcome Banner */}
        <section className="agri-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--gold)]">
              <MapPin className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>{locationDisplay}</span>
              <span aria-hidden="true">·</span>
              <span>Season: {farmInput?.season ?? 'All / Not selected'}</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-1">
              {language === 'hi' ? `नमस्ते, ${farmerName}` : `Welcome back, ${farmerName}`}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
              {farmInput
                ? language === 'hi'
                  ? `सक्रिय खेत क्षेत्र: ${farmInput.farmArea} ${farmInput.areaUnit} · ${farmInput.soilType} मिट्टी · ${farmInput.season} मौसम`
                  : `Active farm profile: ${farmInput.farmArea} ${farmInput.areaUnit} · ${farmInput.soilType} soil · ${farmInput.season} season.`
                : language === 'hi'
                  ? 'अभी तक कोई खेत विवरण दर्ज नहीं किया गया है। AI किसान सहायक शुरू करें या डेमो परिदृश्य चलाएं।'
                  : 'Start the guided AI Farmer Assessment or load a demonstration farm profile below.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {DEMO_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleLoadDemo(sc.id)}
                disabled={loadingDemo}
                className="agri-btn-press px-3 py-2 text-xs font-semibold rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--primary)] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {loadingDemo ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3 h-3 text-[var(--gold)]" />
                )}
                <span>
                  {sc.id === 'high-rainfall'
                    ? 'High Rain Demo'
                    : sc.id === 'dry-farming'
                      ? 'Dry Farm Demo'
                      : 'Fertile Rabi Demo'}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 6 Dashboard Summary Cards */}
        <section
          aria-label="Farm Summary Metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <MetricCard
            label="Current Weather"
            value={
              weather
                ? `${weather.current.temperature} °C`
                : farmInput
                  ? `${farmInput.temperature} °C`
                  : ''
            }
            isEmpty={!weather && !farmInput}
            emptyText={t.notEntered}
            helper={
              weather
                ? `${weather.current.condition} · ${weather.current.humidity}% RH`
                : farmInput
                  ? `Humidity ${farmInput.humidity}%`
                  : 'Enter location or fetch live weather'
            }
            icon={<Thermometer className="w-4 h-4" />}
          />

          <MetricCard
            label="Soil Information"
            value={farmInput ? `pH ${farmInput.ph.toFixed(1)} · ${farmInput.soilType}` : ''}
            isEmpty={!farmInput}
            emptyText={t.notEntered}
            helper={
              farmInput
                ? `N:${farmInput.nitrogen} P:${farmInput.phosphorus} K:${farmInput.potassium} kg/ha`
                : 'Soil test or estimated profile'
            }
            icon={<FlaskConical className="w-4 h-4" />}
          />

          <MetricCard
            label="Water Availability"
            value={farmInput ? `${farmInput.waterAvailability}` : ''}
            isEmpty={!farmInput}
            emptyText={t.notEntered}
            helper={
              farmInput
                ? `${farmInput.irrigation} · ${farmInput.rainfall} mm`
                : 'Irrigation source & seasonal rain'
            }
            icon={<Droplets className="w-4 h-4" />}
          />

          <MetricCard
            label="Best Recommended Crop"
            value={
              topCrop
                ? `${language === 'hi' ? topCrop.cropNameHi : topCrop.cropName} (${topCrop.suitabilityScore}/100)`
                : bestNow
                  ? `${bestNow.cropName} (${bestNow.suitabilityScore}/100)`
                  : ''
            }
            isEmpty={!topCrop && !bestNow}
            emptyText={t.notEntered}
            helper={
              topCrop
                ? 'From active farm recommendation'
                : 'Illustrative baseline for current profile'
            }
            icon={<Sprout className="w-4 h-4" />}
          />

          <MetricCard
            label="Estimated Net Return"
            value={bestProfit ? `₹${bestProfit.estimatedNetProfitInr.toLocaleString()}` : ''}
            isEmpty={!bestProfit}
            emptyText={seasonalLoading ? 'Calculating...' : t.notEntered}
            helper={
              bestProfit
                ? `${bestProfit.cropName} (₹${bestProfit.profitPerAcreInr.toLocaleString()}/ac est.)`
                : 'Run seasonal planner to estimate'
            }
            icon={<TrendingUp className="w-4 h-4" />}
          />

          <MetricCard
            label="Next Planting Window"
            value={bestNow ? bestNow.plantingWindow : ''}
            isEmpty={!bestNow}
            emptyText={seasonalLoading ? 'Checking calendar...' : 'See seasonal planner'}
            helper={
              bestNow
                ? `${bestNow.cropName} (${bestNow.season}) · Harvest ${bestNow.harvestWindow}`
                : 'Open Seasonal Planner for sowing windows'
            }
            icon={<Calendar className="w-4 h-4" />}
          />
        </section>

        {/* Best Crop to Grow Now + Seasonal Recommendations */}
        {seasonalData && (
          <section className="space-y-4">
            <div className="agri-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--gold)]">
                  <Award className="w-4 h-4" />
                  <span>
                    Best Crop to Grow Now ({seasonalData.bestToGrowNow.currentSeasonPhase})
                  </span>
                </div>
                <p className="font-display text-lg font-bold text-[var(--text-primary)] mt-1">
                  {bestNow
                    ? `${bestNow.cropName} — ${bestNow.season} (${bestNow.plantingWindow})`
                    : 'No open window for current date'}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {seasonalData.bestToGrowNow.advisory}
                </p>
              </div>
              <Link
                to="/seasonal-planner"
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 whitespace-nowrap self-start sm:self-center"
              >
                Open Seasonal Planner →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {seasonalData.bestBySeason.map((card) => (
                <div key={card.season} className="agri-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[var(--primary)]">
                      {card.season} Season
                    </h3>
                    <span className="text-[11px] font-medium text-[var(--gold)]">
                      Regional Window
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{card.regionalSowingNote}</p>
                  {card.topCrops.slice(0, 2).map((c) => (
                    <div
                      key={`${card.season}-${c.cropId}`}
                      className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[var(--text-primary)] block">{c.cropName}</span>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          Suitability {c.suitabilityScore}/100 · {c.riskLevel} risk
                        </span>
                      </div>
                      <span className="font-mono-data font-bold text-[var(--primary)]">
                        ₹{c.profitPerAcreInr.toLocaleString()}/ac
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Weather Overview, Profit Comparison & Soil Health */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {t.weatherOverview}
              </h2>
              <Link to="/weather" className="text-xs font-semibold text-[var(--primary)] hover:underline">
                Full Weather Forecast →
              </Link>
            </div>
            <WeatherWidget
              weather={weather}
              loading={weatherLoading}
              error={weatherError}
              onRetry={() => {
                if (farmInput?.latitude && farmInput?.longitude) {
                  refreshWeather(
                    farmInput.latitude,
                    farmInput.longitude,
                    `${farmInput.district}, ${farmInput.state}`,
                  );
                } else {
                  refreshWeather(28.6139, 77.209, 'New Delhi, India');
                }
              }}
              compact
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Profit Comparison (Estimated ₹/Acre)
              </h2>
              <Link
                to="/profitability"
                className="text-xs font-semibold text-[var(--primary)] hover:underline"
              >
                Profit Estimator →
              </Link>
            </div>
            <div className="agri-card p-5 space-y-3">
              {profitBarData.length > 0 ? (
                <>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Estimated net profit per acre across top suitable crops (sample market prices, not guaranteed).
                  </p>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={profitBarData}
                        layout="vertical"
                        margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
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
                          formatter={(val: any) => `₹${Number(val).toLocaleString()}/ac`}
                        />
                        <Bar
                          dataKey="Profit / Acre (₹)"
                          fill={barFill}
                          radius={[0, 6, 6, 0]}
                          barSize={22}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[var(--text-secondary)] py-10 text-center">
                  Loading seasonal profit comparison...
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Soil Health + Top Recommended Crops */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {t.soilHealthOverview}
              </h2>
              <Link
                to="/recommend"
                className="text-xs font-semibold text-[var(--primary)] hover:underline"
              >
                Update Soil Data →
              </Link>
            </div>
            <SoilChart input={farmInput} />
          </div>

          <div className="xl:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {t.recommendedCrops}
              </h2>
              {latestRecommendation && (
                <Link
                  to="/results"
                  className="text-xs font-semibold text-[var(--primary)] hover:underline"
                >
                  Full Explanations →
                </Link>
              )}
            </div>
            {latestRecommendation && latestRecommendation.recommendations.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {latestRecommendation.recommendations.slice(0, 2).map((rec) => (
                  <CropCard
                    key={rec.cropId}
                    item={rec}
                    onViewDetails={(cropId) => navigate(`/crops/${cropId}`)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No crop recommendations generated yet"
                description="Run the AI Farmer Assessment or load a demonstration profile above to generate explainable crop recommendations."
                actionLabel="Start Farm Assessment"
                onAction={() => navigate('/advisor')}
              />
            )}
          </div>
        </section>

        {/* Annual Crop Calendar */}
        {seasonalData && (
          <section className="space-y-3">
            <AnnualRotationCalendar plans={seasonalData.annualPlans} />
          </section>
        )}

        {/* Recent Assessments */}
        <section className="agri-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[var(--primary)]" />
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Recent Assessments
              </h2>
            </div>
            <Link to="/history" className="text-xs font-semibold text-[var(--primary)] hover:underline">
              View All History →
            </Link>
          </div>

          {history.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {history.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3.5 text-xs space-y-1"
                >
                  <div className="font-semibold text-[var(--primary)]">
                    {item.topCropName} ({item.topSuitabilityScore}/100)
                  </div>
                  <div className="text-[var(--text-secondary)]">{item.farmLocation}</div>
                  <div className="text-[var(--text-secondary)]/80 font-mono-data">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              No saved assessments yet. Completed analyses appear here automatically.
            </p>
          )}
        </section>
      </div>
    </AppShell>
  );
};
