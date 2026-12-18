import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Menu, X } from 'lucide-react';
import { useAgri } from '../../context/AgriContext.tsx';
import { ThemeToggle } from '../ThemeToggle.tsx';

export const LandingNavbar: React.FC = () => {
  const { language, setLanguage } = useAgri();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '#top', label: language === 'hi' ? 'होम' : 'Home', isAnchor: true },
    {
      href: '#how-it-works',
      label: language === 'hi' ? 'कार्यप्रणाली' : 'How It Works',
      isAnchor: true,
    },
    { href: '#features', label: language === 'hi' ? 'विशेषताएं' : 'Features', isAnchor: true },
    {
      href: '/seasonal-planner',
      label: language === 'hi' ? 'मौसमी योजनाकार' : 'Seasonal Planner',
      isAnchor: false,
    },
    { href: '#about', label: language === 'hi' ? 'परिचय' : 'About', isAnchor: true },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[var(--surface)]/88 backdrop-blur-md border-b border-[var(--border)] transition-colors">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand wordmark with distinctive leaf symbol */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[var(--text-primary)] font-display font-bold text-lg whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-xl bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center">
            <Leaf className="w-4 h-4" />
          </span>
          <span>AgriSmart AI</span>
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
          aria-label="Landing Navigation"
        >
          {navLinks.map((item) =>
            item.isAnchor ? (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[var(--text-primary)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                to={item.href}
                className="hover:text-[var(--text-primary)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        {/* Zone 3: Theme Toggle + Language toggle + Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />

          <div
            className="hidden sm:flex items-center bg-[var(--surface-raised)] p-0.5 rounded-lg border border-[var(--border)]"
            role="group"
            aria-label="Language selector"
          >
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                language === 'en'
                  ? 'bg-[var(--primary)] text-[var(--primary-contrast)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                language === 'hi'
                  ? 'bg-[var(--primary)] text-[var(--primary-contrast)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              हिं
            </button>
          </div>

          <Link
            to="/advisor"
            className="agri-btn-press px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--primary-contrast)] bg-[var(--primary)] hover:opacity-90 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {language === 'hi' ? 'मूल्यांकन शुरू करें' : 'Start Farm Assessment'}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="lg:hidden p-2 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-raised)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden bg-[var(--surface)] border-t border-[var(--border)] px-4 py-4 space-y-2">
          {navLinks.map((item) =>
            item.isAnchor ? (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2 px-3 rounded-lg text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-raised)]"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2 px-3 rounded-lg text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--surface-raised)]"
              >
                {item.label}
              </Link>
            ),
          )}
          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-secondary)]">Language</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                  language === 'en'
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                    : 'bg-[var(--surface-raised)] text-[var(--text-primary)]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                  language === 'hi'
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                    : 'bg-[var(--surface-raised)] text-[var(--text-primary)]'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
