import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { VoiceInputButton } from './VoiceInputButton.tsx';

interface ChatInputProps {
  language: 'en' | 'hi';
  loading: boolean;
  onSend: (text: string) => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  language,
  loading,
  onSend,
}) => {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setText('');
    onSend(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3 border-t border-[var(--border)] bg-[var(--surface)] flex items-center gap-2"
    >
      <VoiceInputButton
        language={language}
        disabled={loading}
        onTranscript={(spoken) => {
          setText((prev) => (prev ? `${prev} ${spoken}` : spoken));
        }}
      />

      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={
          language === 'hi'
            ? 'फसल, मौसम, मिट्टी या मुनाफा पूछें...'
            : 'Ask about crops, seasons, soil, weather, or profit...'
        }
        disabled={loading}
        aria-label="Ask AgriSmart Assistant"
        className="flex-1 h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/75 focus:outline-none focus:border-[var(--primary)]"
      />

      <button
        type="submit"
        disabled={loading || !text.trim()}
        aria-label="Send message"
        className="h-9 px-3.5 rounded-lg bg-[var(--primary)] text-[var(--primary-contrast)] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-45 transition cursor-pointer shrink-0"
      >
        <Send className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{language === 'hi' ? 'भेजें' : 'Send'}</span>
      </button>
    </form>
  );
};
