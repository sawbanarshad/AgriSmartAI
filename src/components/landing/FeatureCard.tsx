import React from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight } from 'lucide-react';

interface FeatureCardProps {
  title: string;
  description: string;
  to: string;
  icon: LucideIcon;
  actionLabel?: string;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({
  title,
  description,
  to,
  icon: Icon,
  actionLabel = 'Open tool',
}) => (
  <Link
    to={to}
    className="agri-card agri-card-interactive p-6 flex flex-col justify-between gap-5 group"
  >
    <div className="space-y-3">
      <div className="w-11 h-11 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] flex items-center justify-center text-[var(--primary)] group-hover:bg-[var(--primary)] group-hover:text-[var(--primary-contrast)] transition-colors">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{description}</p>
    </div>

    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
      <span>{actionLabel}</span>
      <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </div>
  </Link>
);
