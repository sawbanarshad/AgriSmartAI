import React from 'react';
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

export const LoadingState: React.FC<{ label?: string }> = ({
  label = 'Loading agricultural data...',
}) => (
  <div
    className="agri-card p-6 sm:p-8 space-y-5"
    role="status"
    aria-live="polite"
  >
    <div className="flex items-center gap-3">
      <Loader2 className="w-5 h-5 text-[var(--primary)] animate-spin shrink-0" />
      <p className="text-sm font-semibold text-[var(--text-primary)]">{label}</p>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-pulse">
      <div className="h-20 rounded-xl bg-[var(--surface-raised)]" />
      <div className="h-20 rounded-xl bg-[var(--surface-raised)]" />
      <div className="h-20 rounded-xl bg-[var(--surface-raised)]" />
    </div>
  </div>
);

export const ErrorMessage: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = 'Unable to complete request', message, onRetry }) => (
  <div
    className="bg-[var(--danger-bg)] border border-[var(--danger-border)] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    role="alert"
  >
    <div className="flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-[var(--danger-text)] shrink-0 mt-0.5" />
      <div>
        <h4 className="text-sm font-semibold text-[var(--danger-text)]">{title}</h4>
        <p className="text-sm text-[var(--danger-text)]/90 mt-0.5">{message}</p>
      </div>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--surface)] border border-[var(--danger-border)] text-[var(--danger-text)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Try Again
      </button>
    )}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="agri-card p-8 text-center flex flex-col items-center justify-center gap-3">
    <div className="w-11 h-11 rounded-xl bg-[var(--surface-raised)] flex items-center justify-center text-[var(--primary)]">
      <Inbox className="w-5 h-5" />
    </div>
    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{title}</h3>
    <p className="text-sm text-[var(--text-secondary)] max-w-md">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="agri-btn-press mt-1 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
