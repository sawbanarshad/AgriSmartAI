import React, { useState } from 'react';
import { Calendar, CheckCircle2 } from 'lucide-react';
import type { AnnualRotationPlan } from '../types/agri.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const AnnualRotationCalendar: React.FC<{ plans: AnnualRotationPlan[] }> = ({
  plans,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (plans.length === 0) {
    return (
      <div className="agri-card p-6 text-sm text-[var(--text-secondary)]">
        No multi-season non-overlapping rotation plan satisfied your current soil and water constraints. Adjust irrigation or soil parameters to explore annual sequences.
      </div>
    );
  }

  const activePlan = plans[selectedIdx] ?? plans[0];

  const getMonthPhase = (
    monthNum: number,
    sowing: number[],
    growing: number[],
    harvest: number[],
  ): 'sowing' | 'growing' | 'harvest' | null => {
    if (sowing.includes(monthNum)) return 'sowing';
    if (harvest.includes(monthNum)) return 'harvest';
    if (growing.includes(monthNum)) return 'growing';
    return null;
  };

  return (
    <div className="agri-card p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--primary)]">
            <Calendar className="w-4 h-4" />
            <span>Full-Year Non-Overlapping Rotation Planner</span>
          </div>
          <h3 className="font-display text-lg font-bold text-[var(--text-primary)] mt-1">
            Interactive 12-Month Crop Calendar
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Verifies planting dates, harvest dates, ≥10-day turnaround gaps, and annual water balance without double-counting land.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {plans.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold text-left transition-colors cursor-pointer ${
                idx === selectedIdx
                  ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                  : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--primary)]'
              }`}
            >
              <span className="block">{p.title}</span>
              <span className="font-mono-data text-[11px] opacity-85">
                ₹{p.totalAnnualNetProfitInr.toLocaleString()}/yr
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Selected Plan Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-lg p-3.5">
          <span className="text-xs text-[var(--text-secondary)] block">Estimated Annual Net Profit</span>
          <span className="text-xl font-bold text-[var(--primary)] font-mono-data">
            ₹{activePlan.totalAnnualNetProfitInr.toLocaleString()}
          </span>
        </div>
        <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-lg p-3.5">
          <span className="text-xs text-[var(--text-secondary)] block">Annual Profit / Acre</span>
          <span className="text-xl font-bold text-[var(--text-primary)] font-mono-data">
            ₹{activePlan.totalProfitPerAcreInr.toLocaleString()}
          </span>
        </div>
        <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-lg p-3.5">
          <span className="text-xs text-[var(--text-secondary)] block">Land Occupancy</span>
          <span className="text-xl font-bold text-[var(--text-primary)] font-mono-data">
            {activePlan.totalOccupiedDays} / 365 days
          </span>
        </div>
        <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-lg p-3.5">
          <span className="text-xs text-[var(--text-secondary)] block">Rotation Risk Level</span>
          <span className="text-xl font-bold text-[var(--gold)]">
            {activePlan.overallRisk}
          </span>
        </div>
      </div>

      {/* 12-Month Visual Timeline Grid */}
      <div className="overflow-x-auto border border-[var(--border)] rounded-xl">
        <table className="w-full text-xs text-left min-w-[740px]">
          <thead className="bg-[var(--surface-raised)] border-b border-[var(--border)] text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3 font-semibold w-48">Crop & Season</th>
              {MONTHS.map((m) => (
                <th key={m} className="px-2 py-3 text-center font-mono-data">
                  {m}
                </th>
              ))}
              <th className="px-4 py-3 text-right font-semibold">Est. Profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {activePlan.steps.map((step) => (
              <tr key={`${step.season}-${step.cropId}`}>
                <td className="px-4 py-3.5">
                  <div className="font-semibold text-[var(--text-primary)]">{step.cropName}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {step.season} · {step.durationDays}d · Water: {step.waterRequirement}
                  </div>
                  <div className="text-[11px] text-[var(--primary)] font-mono-data">
                    Sow {step.plantingWindow}
                  </div>
                </td>
                {MONTHS.map((m, mIdx) => {
                  const phase = getMonthPhase(
                    mIdx + 1,
                    step.sowingMonths,
                    step.growingMonths,
                    step.harvestMonths,
                  );
                  return (
                    <td key={m} className="px-1 py-3.5 text-center">
                      {phase === 'sowing' && (
                        <div
                          title={`${step.cropName}: Sowing`}
                          className="h-7 rounded bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center text-[10px] font-semibold"
                        >
                          Sow
                        </div>
                      )}
                      {phase === 'growing' && (
                        <div
                          title={`${step.cropName}: Growing`}
                          className="h-7 rounded bg-[var(--primary)]/20 text-[var(--text-primary)] flex items-center justify-center text-[10px] font-medium"
                        >
                          Grow
                        </div>
                      )}
                      {phase === 'harvest' && (
                        <div
                          title={`${step.cropName}: Harvest`}
                          className="h-7 rounded bg-[var(--gold)] text-[#08150E] flex items-center justify-center text-[10px] font-semibold"
                        >
                          Harv
                        </div>
                      )}
                    </td>
                  );
                })}
                <td className="px-4 py-3.5 text-right font-mono-data font-semibold text-[var(--primary)]">
                  ₹{step.estimatedNetProfitInr.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend & Rotation Constraints Verification */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[var(--primary)] inline-block" />
            <span>Sowing</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[var(--primary)]/25 inline-block" />
            <span>Vegetative Growth</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[var(--gold)] inline-block" />
            <span>Harvest</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[var(--primary)] font-medium">
          <CheckCircle2 className="w-4 h-4" />
          <span>Turnaround & non-overlapping dates verified</span>
        </div>
      </div>

      <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-lg p-4 text-xs text-[var(--text-secondary)] space-y-1">
        <p>
          <strong className="text-[var(--text-primary)]">Agronomic Rotation Note:</strong> {activePlan.rotationBenefitNote}
        </p>
        <p>
          <strong className="text-[var(--text-primary)]">Water Balance Check:</strong> {activePlan.waterBalanceNote}
        </p>
      </div>
    </div>
  );
};
