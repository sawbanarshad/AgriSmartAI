import React, { useState } from 'react';
import { AppShell } from '../components/AppShell.tsx';
import { useAgri } from '../context/AgriContext.tsx';

export const SettingsPage: React.FC = () => {
  const {
    language,
    setLanguage,
    t,
    farmerName,
    setFarmerName,
    setLatestRecommendation,
  } = useAgri();
  const [nameDraft, setNameDraft] = useState(farmerName);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFarmerName(nameDraft.trim() || 'Farmer');
    setNotice('Preferences updated.');
  };

  const handleClearSession = () => {
    localStorage.removeItem('agrismart_farm_input');
    localStorage.removeItem('agrismart_latest_rec');
    setLatestRecommendation(null);
    setNotice('Cleared active browser farm session state. Saved backend history remains intact.');
  };

  return (
    <AppShell
      title={t.navSettings}
      subtitle="Configure display name, interface language, and local workspace preferences"
    >
      <div className="max-w-2xl space-y-6">
        <form
          onSubmit={handleSave}
          className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-5"
        >
          <div>
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
              Farmer / Advisor Name
            </label>
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-[var(--surface-raised)] border border-[var(--border)] rounded-lg text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
              Interface Language
            </label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                  language === 'en'
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                    : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                }`}
              >
                English (EN)
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                  language === 'hi'
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--primary)]'
                    : 'bg-[var(--surface-raised)] text-[var(--text-primary)] border-[var(--border)]'
                }`}
              >
                हिन्दी (Hindi)
              </button>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90 cursor-pointer"
            >
              Save Settings
            </button>
            <button
              type="button"
              onClick={handleClearSession}
              className="px-4 py-2.5 text-xs font-medium rounded-lg bg-[var(--warn-bg)] border border-[var(--gold)]/30 text-[var(--warn-text)] hover:opacity-90 cursor-pointer"
            >
              Clear Active Session Inputs
            </button>
          </div>

          {notice && (
            <p className="text-xs font-medium text-[var(--primary-bright)]">{notice}</p>
          )}
        </form>

        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-6 space-y-2 text-xs text-[var(--text-secondary)] leading-relaxed">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Data Transparency & Agronomic Scope
          </h2>
          <p>
            • Soil N, P, K values use <strong className="text-[var(--text-primary)]">kg/ha</strong> to align with the trained Random Forest dataset.
          </p>
          <p>
            • Live weather relies on Open-Meteo current observations and 7-day short-term forecasts, clearly distinguished from full growing-season rainfall inputs.
          </p>
          <p>
            • Profitability sample baselines are demonstration estimates only; always verify local mandi rates and input prices.
          </p>
        </div>
      </div>
    </AppShell>
  );
};
