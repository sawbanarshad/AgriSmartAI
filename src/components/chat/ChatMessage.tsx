import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sprout, Volume2, VolumeX, ArrowUpRight } from 'lucide-react';
import type { ChatMessageItem } from '../../types/chat.ts';
import { ChatCropCard } from './ChatCropCard.tsx';
import { SuggestedQuestions } from './SuggestedQuestions.tsx';

interface ChatMessageProps {
  message: ChatMessageItem;
  language: 'en' | 'hi';
  isLatestAssistant: boolean;
  onSelectQuestion: (q: string) => void;
  onNavigate?: () => void;
  disabled?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  language,
  isLatestAssistant,
  onSelectQuestion,
  onNavigate,
  disabled,
}) => {
  const navigate = useNavigate();
  const [speaking, setSpeaking] = useState(false);

  const isUser = message.role === 'user';

  const toggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(message.content);
    utter.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    utter.rate = 0.96;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm px-3.5 py-2.5 bg-[var(--primary)] text-[var(--primary-contrast)] text-sm font-medium leading-relaxed shadow-sm">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5">
      <div className="w-7 h-7 rounded-lg bg-[var(--primary)]/15 border border-[var(--primary)]/30 flex items-center justify-center shrink-0 mt-0.5">
        <Sprout className="w-4 h-4 text-[var(--primary)]" />
      </div>

      <div className="flex-1 min-w-0 space-y-2">
        <div className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--text-primary)] text-sm leading-relaxed">
          <p className="whitespace-pre-line">{message.content}</p>

          <div className="flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-[var(--border)]/70">
            <span className="text-[10px] text-[var(--text-secondary)] truncate">
              {message.dataSourceNote ?? 'AgriSmart Agronomic Assistant'}
            </span>
            {typeof window !== 'undefined' && 'speechSynthesis' in window && (
              <button
                type="button"
                onClick={toggleSpeak}
                aria-label={speaking ? 'Stop reading response' : 'Read response aloud'}
                title={speaking ? 'Stop audio' : 'Read aloud'}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--primary)] transition shrink-0 cursor-pointer"
              >
                {speaking ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Listen</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {message.cropCards && message.cropCards.length > 0 && (
          <div className="space-y-2">
            {message.cropCards.map((crop) => (
              <ChatCropCard
                key={`${message.id}-${crop.cropId}-${crop.season}`}
                crop={crop}
                language={language}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        )}

        {message.actions && message.actions.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.actions.map((act) => (
              <button
                key={`${message.id}-${act.label}-${act.route}`}
                type="button"
                onClick={() => {
                  onNavigate?.();
                  navigate(act.route);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  act.variant === 'primary'
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)] hover:opacity-90'
                    : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--primary)]'
                }`}
              >
                <span>{act.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        )}

        {isLatestAssistant && message.suggestedQuestions && message.suggestedQuestions.length > 0 && (
          <SuggestedQuestions
            questions={message.suggestedQuestions}
            onSelect={onSelectQuestion}
            disabled={disabled}
          />
        )}
      </div>
    </div>
  );
};
