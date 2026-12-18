import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.tsx';

export const ThemeToggle: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="agri-btn-press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-primary)] hover:border-[var(--primary)] transition-colors cursor-pointer whitespace-nowrap shrink-0 text-xs font-semibold"
    >
      <span className="transition-transform duration-200">
        {isDark ? (
          <Sun className="w-3.5 h-3.5 text-[#D9A441]" />
        ) : (
          <Moon className="w-3.5 h-3.5 text-[var(--primary)]" />
        )}
      </span>
      {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
};
