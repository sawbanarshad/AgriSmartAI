import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Printer, Search, Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell.tsx';
import { EmptyState, LoadingState } from '../components/StateFeedback.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import type { HistoryRecord } from '../types/agri.ts';

export const HistoryPage: React.FC = () => {
  const {
    t,
    history,
    historyLoading,
    deleteHistoryItem,
    setLatestRecommendation,
    setFarmInput,
  } = useAgri();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [seasonFilter, setSeasonFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((item) => {
      if (
        q &&
        !item.farmLocation.toLowerCase().includes(q) &&
        !item.topCropName.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (seasonFilter !== 'All' && item.input.season !== seasonFilter) return false;
      return true;
    });
  }, [history, search, seasonFilter]);

  const handleViewResults = (record: HistoryRecord) => {
    setFarmInput(record.input);
    setLatestRecommendation(record.response);
    navigate('/results');
  };

  const handlePrintExport = (record: HistoryRecord) => {
    setFarmInput(record.input);
    setLatestRecommendation(record.response);
    navigate('/results');
    setTimeout(() => window.print(), 250);
  };

  return (
    <AppShell
      title={t.navHistory}
      subtitle="Review, filter, export printable reports, or delete saved crop recommendation analyses"
    >
      <div className="space-y-6">
        {/* Search & Filter */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by location or crop name..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <select
            aria-label="Filter history by growing season"
            value={seasonFilter}
            onChange={(e) => setSeasonFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg"
          >
            <option value="All">All Seasons</option>
            <option value="Kharif">Kharif</option>
            <option value="Rabi">Rabi</option>
            <option value="Zaid">Zaid</option>
            <option value="Year-round">Year-round</option>
          </select>
        </div>

        {historyLoading ? (
          <LoadingState label="Loading saved recommendation history..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No saved recommendation entries"
            description="Run a crop recommendation analysis or hackathon demo scenario to store results here."
            actionLabel={t.ctaGetRecs}
            onAction={() => navigate('/recommend')}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.input.season}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.mode === 'trained-model'
                        ? `Random Forest (${item.modelVersion})`
                        : 'Demo Fallback'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-3">
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {item.farmLocation}
                    </h3>
                    <span className="text-sm font-semibold text-[var(--primary)] tabular-nums">
                      Top Crop: {item.topCropName} ({item.topSuitabilityScore}/100)
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono-data text-[var(--text-secondary)]">
                    <span>
                      Soil: N:{item.input.nitrogen} P:{item.input.phosphorus} K:
                      {item.input.potassium} kg/ha · pH {item.input.ph}
                    </span>
                    <span>
                      Climate: {item.input.temperature}°C · {item.input.humidity}% RH ·{' '}
                      {item.input.rainfall} mm
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleViewResults(item)}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Results</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintExport(item)}
                    className="px-3 py-2 text-xs font-medium rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Export Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteHistoryItem(item.id)}
                    aria-label={`Delete recommendation for ${item.farmLocation}`}
                    className="px-3 py-2 text-xs font-medium rounded-lg bg-[var(--danger-bg)] border border-[var(--danger-border)] text-[var(--danger-text)] hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
