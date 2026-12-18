import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useAgri } from '../context/AgriContext.tsx';
import type { RankedCropRecommendation } from '../types/agri.ts';
import { CropVisual } from './CropVisual.tsx';

interface CropCardProps {
  item: RankedCropRecommendation;
  onViewDetails: (cropId: string) => void;
}

export const CropCard: React.FC<CropCardProps> = ({ item, onViewDetails }) => {
  const { language, t } = useAgri();
  const displayName = language === 'hi' ? item.cropNameHi : item.cropName;
  const displayCategory = language === 'hi' ? item.categoryHi : item.category;
  const displaySuitability =
    language === 'hi' ? item.suitabilityCategoryHi : item.suitabilityCategory;
  const reasons =
    language === 'hi' ? item.supportingFactorsHi : item.supportingFactors;

  return (
    <article className="agri-card overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
      <div>
        <CropVisual
          imageUrl={item.imageUrl}
          illustrationKey={item.illustrationKey}
          name={item.cropName}
          className="w-full h-40"
        />
        <div className="p-5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span>#{item.rank}</span>
            <span aria-hidden="true">·</span>
            <span>{displayCategory}</span>
            <span aria-hidden="true">·</span>
            <span>{item.growingSeasons.join(', ')}</span>
          </div>

          <div className="mt-1.5 flex items-baseline justify-between gap-3">
            <h3 className="text-lg font-semibold text-[var(--text-primary)]">{displayName}</h3>
            <span className="text-sm font-semibold text-[var(--primary)] tabular-nums">
              {item.suitabilityScore}/100
            </span>
          </div>

          <div className="mt-2 w-full h-1.5 bg-[var(--surface-raised)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--primary)] rounded-full"
              style={{ width: `${Math.min(100, item.suitabilityScore)}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>{displaySuitability}</span>
            <span>Water: {item.waterRequirement}</span>
          </div>

          <ul className="mt-4 space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
            {reasons.slice(0, 2).map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-[var(--primary)] font-semibold mt-0.5">•</span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="px-5 pb-5 pt-2 border-t border-[var(--border)]">
        <button
          type="button"
          onClick={() => onViewDetails(item.cropId)}
          className="w-full py-2.5 px-4 text-sm font-medium text-[var(--text-primary)] bg-[var(--surface-raised)] hover:bg-[var(--primary)] hover:text-[var(--primary-contrast)] rounded-lg flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
        >
          <span>{t.viewDetails}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
};
