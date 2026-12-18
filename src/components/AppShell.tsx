import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarRange,
  CloudSun,
  Compass,
  GitCompare,
  History,
  LayoutDashboard,
  Leaf,
  Menu,
  MessageSquare,
  Settings,
  Sprout,
  TrendingUp,
  X,
} from 'lucide-react';
import { useAgri } from '../context/AgriContext.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';

export const AppShell: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, actions, children }) => {
  const { language, setLanguage, t, farmInput } = useAgri();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { to: '/dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { to: '/advisor', label: t.navFarmerAssistant, icon: MessageSquare },
    { to: '/recommend', label: t.navRecommend, icon: Sprout },
    { to: '/seasonal-planner', label: t.navSeasonalPlanner, icon: CalendarRange },
    { to: '/weather', label: t.navWeather, icon: CloudSun },
    { to: '/explorer', label: t.navExplorer, icon: Compass },
    { to: '/compare', label: t.navCompare, icon: GitCompare },
    { to: '/profitability', label: t.navProfitability, icon: TrendingUp },
    { to: '/history', label: t.navHistory, icon: History },
    { to: '/model', label: t.navModelInsights, icon: BarChart3 },
    { to: '/settings', label: t.navSettings, icon: Settings },
  ];

  const mobileBottomNav = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/advisor', label: 'AI Advisor', icon: MessageSquare },
    { to: '/seasonal-planner', label: 'Seasons', icon: CalendarRange },
    { to: '/weather', label: 'Weather', icon: CloudSun },
  ];

  const locationLabel = farmInput
    ? `${farmInput.district}, ${farmInput.state}`
    : t.noLocationSelected;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[var(--surface)] border-r border-[var(--border)] z-30">
        <div className="h-16 px-6 flex items-center border-b border-[var(--border)]">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[var(--text-primary)] font-display font-bold text-lg whitespace-nowrap"
          >
            <span className="w-7 h-7 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center">
              <Leaf className="w-3.5 h-3.5" />
            </span>
            <span>{t.brand}</span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary Sidebar">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--primary)] text-[var(--primary-contrast)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border)] text-xs text-[var(--text-secondary)] space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2 text-[var(--primary)] font-semibold hover:underline"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Landing Overview</span>
          </Link>
          <p className="leading-relaxed truncate">{locationLabel}</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[var(--surface)] h-full flex flex-col border-r border-[var(--border)] z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--border)]">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 text-[var(--text-primary)] font-display font-bold text-lg"
              >
                <Leaf className="w-5 h-5 text-[var(--primary)]" />
                <span>{t.brand}</span>
              </Link>
              <div className="flex items-center gap-1.5">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-raised)]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium ${
                      active
                        ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="h-16 bg-[var(--surface)]/92 backdrop-blur-md border-b border-[var(--border)] px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-raised)]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden sm:block text-xs text-[var(--text-secondary)] truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {actions}
            <ThemeToggle />
            <div
              className="flex items-center bg-[var(--surface-raised)] p-0.5 rounded-lg border border-[var(--border)]"
              role="group"
              aria-label="Language selector"
            >
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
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
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  language === 'hi'
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                हिं
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 pb-24 lg:pb-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[var(--surface)]/96 backdrop-blur-md border-t border-[var(--border)] grid grid-cols-4 no-print"
      >
        {mobileBottomNav.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                active ? 'text-[var(--primary)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[var(--primary)]' : ''}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
