import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export const Footer: React.FC = () => (
  <footer id="about" className="bg-[var(--surface)] border-t border-[var(--border)] text-[var(--text-primary)]">
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
      {/* Brand & Project Info */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 font-display font-bold text-lg text-[var(--text-primary)]">
          <span className="w-7 h-7 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center">
            <Leaf className="w-3.5 h-3.5" />
          </span>
          <span>AgriSmart AI</span>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Smart Crop Recommendation & Seasonal Profit Planning platform designed to help farmers, students, and advisors evaluate soil, climate, water availability, and seasonal returns transparently.
        </p>
      </div>

      {/* Quick Navigation */}
      <div className="space-y-2.5 text-xs">
        <h3 className="font-display font-bold text-sm text-[var(--text-primary)]">Quick Navigation</h3>
        <ul className="space-y-2 text-[var(--text-secondary)]">
          <li>
            <Link to="/advisor" className="hover:text-[var(--primary)] hover:underline">
              AI Farmer Assessment
            </Link>
          </li>
          <li>
            <Link to="/dashboard" className="hover:text-[var(--primary)] hover:underline">
              Farmer Dashboard
            </Link>
          </li>
          <li>
            <Link to="/seasonal-planner" className="hover:text-[var(--primary)] hover:underline">
              Seasonal Crop Planner
            </Link>
          </li>
          <li>
            <Link to="/compare" className="hover:text-[var(--primary)] hover:underline">
              Compare Crops
            </Link>
          </li>
        </ul>
      </div>

      {/* Features */}
      <div className="space-y-2.5 text-xs">
        <h3 className="font-display font-bold text-sm text-[var(--text-primary)]">Platform Features</h3>
        <ul className="space-y-2 text-[var(--text-secondary)]">
          <li>
            <Link to="/recommend" className="hover:text-[var(--primary)] hover:underline">
              Soil & NPK Analysis
            </Link>
          </li>
          <li>
            <Link to="/weather" className="hover:text-[var(--primary)] hover:underline">
              Weather Insights
            </Link>
          </li>
          <li>
            <Link to="/profitability" className="hover:text-[var(--primary)] hover:underline">
              Profit & Break-Even Estimator
            </Link>
          </li>
          <li>
            <Link to="/explorer" className="hover:text-[var(--primary)] hover:underline">
              Verified Crop Explorer
            </Link>
          </li>
        </ul>
      </div>

      {/* Data Sources & Privacy */}
      <div className="space-y-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
        <h3 className="font-display font-bold text-sm text-[var(--text-primary)]">
          Data Sources & Privacy
        </h3>
        <p>
          <strong>Agronomic & Weather Sources:</strong> ICAR Crop Manuals, FAO EcoCrop profiles, Agmarknet/MSP reference baselines, and Open-Meteo live forecasts.
        </p>
        <p>
          <strong>Privacy:</strong> Farm inputs and saved plans stay in your browser and local project store. Profit and yield figures are estimates, not guaranteed financial returns.
        </p>
      </div>
    </div>

    <div className="border-t border-[var(--border)] py-4 px-4 sm:px-8 text-xs text-[var(--text-secondary)] max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
      <span>AgriSmart AI – Smart Crop Recommendation System</span>
      <span>Built for transparent, farmer-accessible agricultural planning</span>
    </div>
  </footer>
);
