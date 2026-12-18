import React from 'react';
import { Maximize2, Minimize2, RotateCcw, Sprout, X } from 'lucide-react';

interface ChatHeaderProps {
  language: 'en' | 'hi';
  isExpanded: boolean;
  onLanguageChange: (lang: 'en' | 'hi') => void;
  onClear: () => void;
  onToggleExpand: () => void;
  onClose: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  language,
  isExpanded,
  onLanguageChange,
  onClear,
  onToggleExpand,
  onClose,
}) => {
  return (
    <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-[var(--primary)] text-[var(--primary-contrast)] flex items-center justify-center shrink-0 shadow-sm">
          <Sprout className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[var(--text-primary)] leading-tight truncate">
            AgriSmart Assistant
          </h3>
          <p className="text-[11px] text-[var(--text-secondary)] truncate">
            {language === 'hi' ? 'फसल, मौसम व मुनाफा सलाहकार' : 'Crops, Seasons, Weather & Profit'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <div className="flex rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className={`px-1.5 py-0.5 rounded transition cursor-pointer ${
              language === 'en'
                ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('hi')}
            className={`px-1.5 py-0.5 rounded transition cursor-pointer ${
              language === 'hi'
                ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            हिं
          </button>
        </div>

        <button
          type="button"
          onClick={onClear}
          title="Clear chat history"
          aria-label="Clear chat history"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleExpand}
          title={isExpanded ? 'Minimize chat window' : 'Maximize chat window'}
          aria-label={isExpanded ? 'Minimize chat window' : 'Maximize chat window'}
          className="hidden sm:flex h-8 w-8 rounded-lg items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition cursor-pointer"
        >
          {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onClose}
          title="Close assistant"
          aria-label="Close assistant"
          className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
