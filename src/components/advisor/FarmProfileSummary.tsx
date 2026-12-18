import React from 'react';
import {
  Calendar,
  CloudSun,
  Droplets,
  Edit3,
  FlaskConical,
  MapPin,
  Sprout,
  Target,
} from 'lucide-react';
import type { AdvisorAnswers } from '../../types/advisor.ts';
import { CROPS_CATALOG } from '../../data/cropsCatalog.ts';

interface FarmProfileSummaryProps {
  answers: AdvisorAnswers;
  onJumpToStep: (stepKey: string) => void;
}

export const FarmProfileSummary: React.FC<FarmProfileSummaryProps> = ({
  answers,
  onJumpToStep,
}) => {
  const preferredName = answers.hasPreferredCrop
    ? CROPS_CATALOG.find((c) => c.id === answers.preferredCropId)?.name ?? 'Selected'
    : 'Best suggested match';

  const rows = [
    {
      stepKey: 'location',
      icon: MapPin,
      label: 'Farm Location',
      value: `${answers.villageOrCity ? answers.villageOrCity + ', ' : ''}${answers.district}, ${answers.state}`,
    },
    {
      stepKey: 'land',
      icon: Sprout,
      label: 'Land Area',
      value: `${answers.farmArea} ${answers.areaUnit} (${answers.landSizeBand})`,
    },
    {
      stepKey: 'soil',
      icon: FlaskConical,
      label: 'Soil Information',
      value: `${answers.soilChoice} · ${
        answers.phKnown && answers.phValue ? `pH ${answers.phValue}` : 'pH estimated'
      }${
        answers.nutrientsTested && answers.nitrogen !== null
          ? ` · N:${answers.nitrogen} P:${answers.phosphorus} K:${answers.potassium}`
          : ' · NPK baseline'
      }`,
    },
    {
      stepKey: 'rainfall',
      icon: CloudSun,
      label: 'Weather & Rainfall',
      value: `${answers.rainfallChoice} rainfall · ${answers.weatherChoice}`,
    },
    {
      stepKey: 'irrigation',
      icon: Droplets,
      label: 'Water Availability',
      value: `${answers.irrigationChoice} · ${answers.waterSupply}`,
    },
    {
      stepKey: 'startTiming',
      icon: Calendar,
      label: 'Selected Season & History',
      value: `${answers.startTiming === 'Choose a date' ? answers.chosenDate : answers.startTiming} · Prev: ${answers.previousCrop}`,
    },
    {
      stepKey: 'goal',
      icon: Target,
      label: 'Goal & Budget',
      value: `${answers.farmingGoal} · ${
        answers.budgetAmountInr
          ? `₹${answers.budgetAmountInr.toLocaleString()} (${answers.budgetUnit === 'per_acre' ? '/acre' : 'total'})`
          : 'Flexible budget'
      } · Crop: ${preferredName}`,
    },
  ];

  return (
    <aside className="agri-card p-5 sm:p-6 space-y-4 lg:sticky lg:top-20">
      <div className="border-b border-[var(--border)] pb-3.5">
        <p className="text-[11px] font-semibold text-[var(--primary)] uppercase tracking-wider">
          Live Farm Profile
        </p>
        <h3 className="font-display text-lg font-bold text-[var(--text-primary)] mt-0.5">
          Your Farm Summary
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Updates automatically as you answer. Click any row to edit.
        </p>
      </div>

      <div className="space-y-2.5">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.stepKey}
              type="button"
              onClick={() => onJumpToStep(row.stepKey)}
              className="w-full text-left bg-[var(--surface-raised)] hover:border-[var(--primary)] border border-[var(--border)] rounded-xl p-3 transition-colors flex items-start justify-between gap-2.5 cursor-pointer group"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Icon className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="text-[11px] text-[var(--text-secondary)] block">{row.label}</span>
                  <span className="text-xs font-semibold text-[var(--text-primary)] block break-words">
                    {row.value}
                  </span>
                </div>
              </div>
              <Edit3 className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:text-[var(--primary)] shrink-0 mt-1" />
            </button>
          );
        })}
      </div>

      {(!answers.phKnown || !answers.nutrientsTested || answers.soilChoice === "I don't know") && (
        <p className="text-[11px] text-[var(--warn-text)] bg-[var(--warn-bg)] border border-[var(--gold)]/35 rounded-xl p-3 leading-relaxed">
          Unknown soil texture, pH, or NPK values are handled transparently using baseline estimates—no lab report required to continue.
        </p>
      )}
    </aside>
  );
};
