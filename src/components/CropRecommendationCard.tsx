import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Award, Droplets, TrendingUp } from 'lucide-react';
import { CROP_MAP } from '../data/cropsCatalog.ts';
import type { SeasonalCropEvaluation } from '../types/agri.ts';
import { CropVisual } from './CropVisual.tsx';

interface CropRecommendationCardProps {
  crop: SeasonalCropEvaluation;
  badges?: string[];
  featured?: boolean;
}

export const CropRecommendationCard: React.FC<CropRecommendationCardProps> = ({
  crop,
  badges = [],
  featured = false,
}) => {
  const catalog = CROP_MAP[crop.cropId];

  return (
    <article
      className={`agri-card overflow-hidden ${
        featured ? 'grid grid-cols-1 lg:grid-cols-12' : 'flex flex-col justify-between'
      }`}
    >
      <div className={featured ? 'lg:col-span-5 min-h-[240px]' : 'h-40'}>
        <CropVisual
          imageUrl={catalog?.imageUrl}
          illustrationKey={catalog?.illustrationKey ?? crop.cropId}
          name={crop.cropName}
          className="w-full h-full min-h-[160px]"
        />
      </div>

      <div className={`${featured ? 'lg:col-span-7 p-6 sm:p-7' : 'p-5 flex-1'} space-y-4`}>
        <div className="space-y-1">
          {badges.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--primary)]">
              <Award className="w-3.5 h-3.5 text-[var(--gold)]" />
              <span>{badges.join(' · ')}</span>
            </div>
          )}

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[var(--gold)] font-medium">
                {crop.season} Season · {crop.category}
              </p>
              <h3
                className={`font-display font-bold text-[var(--text-primary)] ${
                  featured ? 'text-2xl sm:text-3xl' : 'text-lg'
                }`}
              >
                {crop.cropName}{' '}
                <span className="text-sm font-normal text-[var(--text-secondary)]">
                  ({crop.cropNameHi})
                </span>
              </h3>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[11px] text-[var(--text-secondary)] block">Suitability</span>
              <span className="font-mono-data text-xl font-bold text-[var(--primary)]">
                {crop.suitabilityScore}/100
              </span>
            </div>
          </div>

          <p className="text-xs text-[var(--text-secondary)]">
            Planting: <strong className="text-[var(--text-primary)]">{crop.plantingWindow}</strong> · Duration:{' '}
            <strong className="font-mono-data text-[var(--text-primary)]">{crop.durationDays} days</strong>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3">
            <span className="text-[var(--text-secondary)] block flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-[var(--primary)]" />
              <span>Est. Profit / Acre</span>
            </span>
            <span className="font-mono-data text-sm font-bold text-[var(--primary)]">
              ₹{crop.profitPerAcreInr.toLocaleString()}
            </span>
          </div>

          <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3">
            <span className="text-[var(--text-secondary)] block flex items-center gap-1">
              <Droplets className="w-3 h-3 text-[var(--primary)]" />
              <span>Water Need</span>
            </span>
            <span className="font-semibold text-sm text-[var(--text-primary)]">
              {crop.waterRequirement}
            </span>
          </div>

          <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3 col-span-2 sm:col-span-1">
            <span className="text-[var(--text-secondary)] block">Est. Cost</span>
            <span className="font-mono-data text-sm font-semibold text-[var(--text-primary)]">
              ₹{crop.totalProductionCostInr.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-[var(--text-secondary)] bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3">
          <AlertTriangle className="w-4 h-4 text-[var(--gold)] shrink-0 mt-0.5" />
          <span>{crop.whyThisCrop.marketWeatherRisks}</span>
        </div>

        {!featured && (
          <div className="pt-1">
            <Link
              to={`/crops/${crop.cropId}`}
              className="text-xs font-semibold text-[var(--primary)] hover:underline"
            >
              Inspect Crop Profile →
            </Link>
          </div>
        )}
      </div>
    </article>
  );
};
