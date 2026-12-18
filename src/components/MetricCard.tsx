import React from 'react';

interface MetricCardProps {
  label: string;
  value: string;
  helper?: string;
  emptyText?: string;
  isEmpty?: boolean;
  icon?: React.ReactNode;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  helper,
  emptyText = 'Not entered yet',
  isEmpty = false,
  icon,
}) => {
  return (
    <div className="agri-card p-5 flex flex-col justify-between gap-2 transition-colors hover:border-[var(--primary)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
        {icon && <span className="text-[var(--primary)] shrink-0">{icon}</span>}
      </div>
      <div>
        {isEmpty ? (
          <p className="text-base font-medium text-[var(--text-secondary)]/70">{emptyText}</p>
        ) : (
          <p className="text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
            {value}
          </p>
        )}
        {helper && (
          <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{helper}</p>
        )}
      </div>
    </div>
  );
};
