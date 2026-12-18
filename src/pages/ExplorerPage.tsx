import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { AppShell } from '../components/AppShell.tsx';
import { CropVisual } from '../components/CropVisual.tsx';
import { EmptyState } from '../components/StateFeedback.tsx';
import { useAgri } from '../context/AgriContext.tsx';
import { CROPS_CATALOG } from '../data/cropsCatalog.ts';

export const ExplorerPage: React.FC = () => {
  const { language, t } = useAgri();
  const [search, setSearch] = useState('');
  const [season, setSeason] = useState('All');
  const [water, setWater] = useState('All');
  const [category, setCategory] = useState('All');
  const [soilType, setSoilType] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CROPS_CATALOG.filter((c) => {
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.nameHi.toLowerCase().includes(q) &&
        !c.scientificName.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (season !== 'All' && !c.growingSeasons.includes(season as any)) return false;
      if (water !== 'All' && c.waterRequirement !== water) return false;
      if (category !== 'All' && c.category !== category) return false;
      if (soilType !== 'All' && !c.suitableSoilTypes.includes(soilType as any)) return false;
      return true;
    });
  }, [search, season, water, category, soilType]);

  const resetFilters = () => {
    setSearch('');
    setSeason('All');
    setWater('All');
    setCategory('All');
    setSoilType('All');
  };

  return (
    <AppShell
      title={t.navExplorer}
      subtitle="Documented crop directory backed by ICAR and FAO EcoCrop agronomic ranges"
    >
      <div className="space-y-6">
        {/* Search & Filters */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search crops by name or botanical name..."
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>

            <select
              aria-label="Filter by season"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            >
              <option value="All">All Seasons</option>
              <option value="Kharif">Kharif</option>
              <option value="Rabi">Rabi</option>
              <option value="Zaid">Zaid</option>
              <option value="Year-round">Year-round</option>
            </select>

            <select
              aria-label="Filter by water requirement"
              value={water}
              onChange={(e) => setWater(e.target.value)}
              className="px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            >
              <option value="All">All Water Levels</option>
              <option value="Low">Low Water</option>
              <option value="Moderate">Moderate Water</option>
              <option value="High">High Water</option>
            </select>

            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            >
              <option value="All">All Categories</option>
              <option value="Cereal">Cereal</option>
              <option value="Pulse">Pulse</option>
              <option value="Oilseed">Oilseed</option>
              <option value="Cash Crop">Cash Crop</option>
              <option value="Fruit">Fruit</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[var(--text-secondary)]">Soil type:</span>
              {(['All', 'Loamy', 'Clay', 'Sandy', 'Sandy loam', 'Silty'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSoilType(st)}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                    soilType === st
                      ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                      : 'bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--primary)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <span className="text-[var(--text-secondary)] tabular-nums">
              Showing {filtered.length} of {CROPS_CATALOG.length} documented crops
            </span>
          </div>
        </div>

        {/* Crop Directory Grid */}
        {filtered.length === 0 ? (
          <EmptyState
            title="No matching crops found"
            description="Adjust your search query or reset the season, water, category, and soil filters."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((crop) => (
              <article
                key={crop.id}
                className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[var(--primary)] transition-colors"
              >
                <div>
                  <CropVisual
                    imageUrl={crop.imageUrl}
                    illustrationKey={crop.illustrationKey}
                    name={crop.name}
                    className="w-full h-44"
                  />
                  <div className="p-5 space-y-3">
                    <div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {language === 'hi' ? crop.categoryHi : crop.category} ·{' '}
                        {crop.growingSeasons.join(', ')}
                      </div>
                      <h2 className="text-lg font-semibold text-[var(--text-primary)] mt-0.5">
                        {language === 'hi' ? crop.nameHi : crop.name}
                      </h2>
                      <p className="text-xs italic text-[var(--text-secondary)]">
                        {crop.scientificName}
                      </p>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {language === 'hi' ? crop.summaryHi : crop.summary}
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)] text-xs">
                      <div>
                        <span className="text-[var(--text-secondary)] block">Temperature</span>
                        <span className="font-mono-data font-semibold text-[var(--text-primary)]">
                          {crop.preferredTempMin}–{crop.preferredTempMax}°C
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)] block">Soil pH</span>
                        <span className="font-mono-data font-semibold text-[var(--text-primary)]">
                          {crop.preferredPhMin}–{crop.preferredPhMax}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)] block">Water Demand</span>
                        <span className="font-semibold text-[var(--primary)]">
                          {crop.waterRequirement}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)] block">Cycle Duration</span>
                        <span className="font-mono-data font-semibold text-[var(--text-primary)]">
                          {crop.durationDaysMin}–{crop.durationDaysMax} days
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <Link
                    to={`/crops/${crop.id}`}
                    className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--primary)] hover:border-[var(--primary)] flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{t.viewDetails}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};
