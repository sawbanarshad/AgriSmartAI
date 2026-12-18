import React from 'react';
import { Sparkles } from 'lucide-react';

interface SuggestedQuestionsProps {
  questions: string[];
  onSelect: (question: string) => void;
  disabled?: boolean;
}

export const SuggestedQuestions: React.FC<SuggestedQuestionsProps> = ({
  questions,
  onSelect,
  disabled,
}) => {
  if (!questions.length) return null;

  return (
    <div className="flex flex-wrap gap-1.5 pt-2">
      {questions.map((q) => (
        <button
          key={q}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(q)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition text-left cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-3 h-3 text-[var(--primary)] shrink-0" />
          <span>{q}</span>
        </button>
      ))}
    </div>
  );
};
