import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export interface AssessmentStageItem {
  id: number;
  label: string;
  firstStepIndex: number;
}

export const ASSESSMENT_STAGES: AssessmentStageItem[] = [
  { id: 1, label: 'Farm Location', firstStepIndex: 0 },
  { id: 2, label: 'Soil Details', firstStepIndex: 2 },
  { id: 3, label: 'Weather', firstStepIndex: 5 },
  { id: 4, label: 'Water', firstStepIndex: 7 },
  { id: 5, label: 'Farming Goals', firstStepIndex: 9 },
  { id: 6, label: 'Recommendations', firstStepIndex: 15 },
];

export function getStageForStepId(stepId: string): number {
  if (stepId === 'location' || stepId === 'land') return 1;
  if (
    stepId === 'soil' ||
    stepId === 'ph' ||
    stepId === 'nutrientsTested' ||
    stepId === 'nutrientsValues'
  ) {
    return 2;
  }
  if (stepId === 'rainfall' || stepId === 'weather') return 3;
  if (
    stepId === 'irrigation' ||
    stepId === 'rainfallDependence' ||
    stepId === 'waterSupply'
  ) {
    return 4;
  }
  return 5;
}

interface AssessmentProgressProps {
  activeStage: number; // 1-6
  maxReachedStage: number;
  onSelectStage?: (stage: AssessmentStageItem) => void;
}

export const AssessmentProgress: React.FC<AssessmentProgressProps> = ({
  activeStage,
  maxReachedStage,
  onSelectStage,
}) => (
  <nav
    aria-label="Assessment stages"
    className="agri-card p-4 sm:px-6 overflow-x-auto"
  >
    <ol className="flex items-center justify-between gap-2 min-w-[620px]">
      {ASSESSMENT_STAGES.map((stage, idx) => {
        const isDone = stage.id < activeStage;
        const isActive = stage.id === activeStage;
        const canJump = Boolean(onSelectStage && stage.id <= maxReachedStage && stage.id < 6);

        return (
          <React.Fragment key={stage.id}>
            <li className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!canJump}
                onClick={() => canJump && onSelectStage?.(stage)}
                className={`flex items-center gap-2 text-xs font-semibold rounded-xl px-2.5 py-1.5 transition-colors ${
                  isActive
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                    : isDone
                      ? 'bg-[var(--surface-raised)] text-[var(--primary)] hover:border-[var(--primary)] cursor-pointer'
                      : 'text-[var(--text-secondary)]/60 cursor-default'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0" />
                ) : (
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-mono-data flex items-center justify-center ${
                      isActive
                        ? 'bg-black/20 text-current'
                        : 'bg-[var(--surface-raised)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {stage.id}
                  </span>
                )}
                <span className="whitespace-nowrap">{stage.label}</span>
              </button>
            </li>
            {idx < ASSESSMENT_STAGES.length - 1 && (
              <div
                aria-hidden="true"
                className={`h-[1px] flex-1 min-w-[16px] ${
                  stage.id < activeStage ? 'bg-[var(--primary)]/50' : 'bg-[var(--border)]'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </ol>
  </nav>
);
