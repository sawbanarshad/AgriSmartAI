import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, GitCompare, TrendingUp } from 'lucide-react';
import { AppShell } from '../components/AppShell.tsx';
import { CropVisual } from '../components/CropVisual.tsx';
import { EmptyState } from '../components/StateFeedback.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { CROP_MAP } from '../data/cropsCatalog.ts';

export const CropDetailPage: React.FC = () => {
  const { cropId } = useParams();
  const navigate = useNavigate();
  const { language, toggleCompareCrop, compareCropIds } = useAgri();
  const crop = cropId ? CROP_MAP[cropId.toLowerCase()] : undefined;

  if (!crop) {
    return (
      <AppShell title="Crop Not Found">
        <EmptyState
          title="Documented crop profile not found"
          description="This crop ID is not present in the curated ICAR/FAO crop catalog."
          actionLabel="Return to Crop Explorer"
          onAction={() => navigate('/explorer')}
        />
      </AppShell>
    );
  }

  const inCompare = compareCropIds.includes(crop.id);

  return (
    <AppShell
      title={language === 'hi' ? crop.nameHi : crop.name}
      subtitle={`${crop.scientificName} · ${language === 'hi' ? crop.categoryHi : crop.category}`}
      actions={
        <Link
          to="/explorer"
          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Crops</span>
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 min-h-[280px]">
            <CropVisual
              imageUrl={crop.imageUrl}
              illustrationKey={crop.illustrationKey}
              name={crop.name}
              className="w-full h-full min-h-[280px]"
            />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
            <div>
              <p className="text-xs font-medium text-[var(--gold)]">
                {crop.scientificName} · Seasons: {crop.growingSeasons.join(', ')}
              </p>
              <h2 className="font-display text-3xl font-bold text-[var(--text-primary)] mt-1">
                {language === 'hi' ? crop.nameHi : crop.name}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                {language === 'hi' ? crop.summaryHi : crop.summary}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5">
                <span className="text-xs text-[var(--text-secondary)] block">Temperature Range</span>
                <span className="text-base font-bold text-[var(--text-primary)] font-mono-data">
                  {crop.preferredTempMin}–{crop.preferredTempMax}°C
                </span>
              </div>
              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5">
                <span className="text-xs text-[var(--text-secondary)] block">Soil pH Range</span>
                <span className="text-base font-bold text-[var(--text-primary)] font-mono-data">
                  {crop.preferredPhMin}–{crop.preferredPhMax}
                </span>
              </div>
              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5">
                <span className="text-xs text-[var(--text-secondary)] block">Humidity Range</span>
                <span className="text-base font-bold text-[var(--text-primary)] font-mono-data">
                  {crop.preferredHumidityMin}–{crop.preferredHumidityMax}%
                </span>
              </div>
              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5">
                <span className="text-xs text-[var(--text-secondary)] block">Seasonal Rainfall</span>
                <span className="text-base font-bold text-[var(--text-primary)] font-mono-data">
                  {crop.preferredRainfallMin}–{crop.preferredRainfallMax} mm
                </span>
              </div>
              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5">
                <span className="text-xs text-[var(--text-secondary)] block">Water Requirement</span>
                <span className="text-base font-bold text-[var(--primary)]">
                  {crop.waterRequirement}
                </span>
              </div>
              <div className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg p-3.5">
                <span className="text-xs text-[var(--text-secondary)] block">Growing Duration</span>
                <span className="text-base font-bold text-[var(--text-primary)] font-mono-data">
                  {crop.durationDaysMin}–{crop.durationDaysMax} days
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (!inCompare) toggleCompareCrop(crop.id);
                  navigate('/compare');
                }}
                className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 inline-flex items-center gap-2 cursor-pointer"
              >
                <GitCompare className="w-4 h-4" />
                <span>{inCompare ? 'View in Comparison' : 'Add to Compare'}</span>
              </button>
              <Link
                to={`/profitability?crop=${crop.id}`}
                className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-2"
              >
                <TrendingUp className="w-4 h-4" />
                <span>Estimate Profitability</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Nutrient & Regional Caveats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Soil Nutrient & Texture Profile (kg/ha)
            </h3>
            <div className="space-y-2 text-sm text-[var(--text-secondary)]">
              <p>
                <strong className="text-[var(--text-primary)]">Nitrogen (N):</strong>{' '}
                <span className="font-mono-data">
                  {crop.preferredNMin}–{crop.preferredNMax} kg/ha
                </span>
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">Phosphorus (P):</strong>{' '}
                <span className="font-mono-data">
                  {crop.preferredPMin}–{crop.preferredPMax} kg/ha
                </span>
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">Potassium (K):</strong>{' '}
                <span className="font-mono-data">
                  {crop.preferredKMin}–{crop.preferredKMax} kg/ha
                </span>
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">Suitable Soil Types:</strong> {crop.suitableSoilTypes.join(', ')}
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">Water Equivalent:</strong> {crop.waterRequirementMm}
              </p>
            </div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-3">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Source Attribution & Regional Caveats
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {language === 'hi' ? crop.regionalCaveatsHi : crop.regionalCaveats}
            </p>
            <div className="pt-2 border-t border-[var(--border)] text-xs text-[var(--text-secondary)] space-y-1">
              <p>
                <strong className="text-[var(--text-primary)]">Agronomic Source:</strong> {crop.source}
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">Sample Reference Yield:</strong>{' '}
                <span className="font-mono-data">
                  {crop.referenceYieldKgPerHa.toLocaleString()} kg/ha
                </span>{' '}
                (indicative baseline; local hybrids and rainfall vary significantly)
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
};
