import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Droplets, IndianRupee, ShieldAlert } from 'lucide-react';
import type { ChatCropCardData } from '../../types/chat.ts';
import { CropVisual } from '../CropVisual.tsx';

interface ChatCropCardProps {
  crop: ChatCropCardData;
  language: 'en' | 'hi';
  onNavigate?: () => void;
}

export const ChatCropCard: React.FC<ChatCropCardProps> = ({
  crop,
  language,
  onNavigate,
}) => {
  const navigate = useNavigate();

  const handleGo = (path: string) => {
    onNavigate?.();
    navigate(path);
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] overflow-hidden">
      <div className="flex items-stretch gap-3 p-2.5">
        <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-[var(--border)]">
          <CropVisual
            imageUrl={crop.imageUrl}
            illustrationKey={crop.illustrationKey}
            name={crop.cropName}
            className="w-full h-full"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[var(--text-primary)] leading-tight">
                {language === 'hi' ? crop.cropNameHi : crop.cropName}
              </h4>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {crop.season} · {crop.durationDays} days
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-[var(--primary)]/15 text-[var(--primary)] text-[11px] font-bold font-mono-data shrink-0">
              {crop.suitabilityScore}/100
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 mt-2 text-[11px]">
            <div className="flex items-center gap-1 text-[var(--text-secondary)]">
              <IndianRupee className="w-3 h-3 text-[var(--gold)] shrink-0" />
              <span className="font-mono-data font-semibold text-[var(--text-primary)] truncate">
                ₹{crop.estimatedProfitPerAcreInr.toLocaleString()}/ac
              </span>
            </div>
            <div className="flex items-center gap-1 text-[var(--text-secondary)]">
              <Droplets className="w-3 h-3 text-[var(--primary)] shrink-0" />
              <span className="truncate">{crop.waterRequirement}</span>
            </div>
            <div className="flex items-center gap-1 text-[var(--text-secondary)]">
              <ShieldAlert className="w-3 h-3 text-[var(--gold)] shrink-0" />
              <span className="truncate">{crop.riskLevel} risk</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-2.5 pb-2.5 space-y-2">
        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed line-clamp-2">
          {crop.reason}
        </p>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => handleGo(`/crops/${crop.cropId}`)}
            className="px-2.5 py-1 rounded-md bg-[var(--primary)] text-[var(--primary-contrast)] text-[11px] font-semibold hover:opacity-90 transition cursor-pointer"
          >
            View Crop Details
          </button>
          <button
            type="button"
            onClick={() => handleGo(`/profitability?crop=${crop.cropId}`)}
            className="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] text-[11px] font-medium hover:border-[var(--primary)] transition cursor-pointer"
          >
            Calculate Profit
          </button>
          <button
            type="button"
            onClick={() => handleGo(`/seasonal-planner`)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] text-[11px] font-medium hover:text-[var(--text-primary)] transition cursor-pointer"
          >
            <Calendar className="w-3 h-3" />
            Planner
          </button>
        </div>
      </div>
    </div>
  );
};
