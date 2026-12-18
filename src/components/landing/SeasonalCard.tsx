import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Droplets } from 'lucide-react';

interface SeasonalCardProps {
  season: 'Kharif' | 'Rabi' | 'Zaid';
  title: string;
  imageUrl: string;
  plantingPeriod: string;
  exampleCrops: string;
  waterNote: string;
}

export const SeasonalCard: React.FC<SeasonalCardProps> = ({
  season,
  title,
  imageUrl,
  plantingPeriod,
  exampleCrops,
  waterNote,
}) => (
  <article className="agri-card agri-card-interactive overflow-hidden flex flex-col justify-between">
    <div>
      <div className="relative h-48 bg-[var(--surface-raised)] overflow-hidden">
        <img
          src={imageUrl}
          alt={`${title} agricultural landscape`}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#08150E]/85 via-transparent to-transparent"
        />
        <div className="absolute bottom-3.5 left-4 right-4 text-[#F1F5F2]">
          <span className="text-xs font-medium text-[#D9A441]">Regional Season Guide</span>
          <h3 className="font-display text-xl font-bold">{title}</h3>
        </div>
      </div>

      <div className="p-5 space-y-3 text-xs sm:text-sm">
        <div className="flex items-start gap-2 text-[var(--text-secondary)]">
          <Calendar className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
          <div>
            <span className="text-xs text-[var(--text-secondary)] block">Typical Regional Planting</span>
            <span className="font-semibold text-[var(--text-primary)]">{plantingPeriod}</span>
          </div>
        </div>

        <div className="bg-[var(--surface-raised)] border border-[var(--border)]/60 rounded-xl p-3">
          <span className="text-[11px] font-medium text-[var(--gold)] block">
            Illustrative Example Crops
          </span>
          <span className="text-xs font-semibold text-[var(--text-primary)]">{exampleCrops}</span>
        </div>

        <div className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
          <Droplets className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
          <span>{waterNote}</span>
        </div>
      </div>
    </div>

    <div className="px-5 pb-5 pt-2">
      <Link
        to={`/seasonal-planner?season=${season}`}
        className="agri-btn-press w-full py-2.5 px-4 rounded-xl bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2"
      >
        <span>Explore {season} Season</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  </article>
);
