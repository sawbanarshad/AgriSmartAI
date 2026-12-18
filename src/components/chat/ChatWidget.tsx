import React, { useEffect, useRef } from 'react';
import { MessageSquareText, Sprout } from 'lucide-react';
import { useChat } from '../../context/ChatContext.tsx';
import { ChatHeader } from './ChatHeader.tsx';
import { ChatInput } from './ChatInput.tsx';
import { ChatMessage } from './ChatMessage.tsx';

export const ChatWidget: React.FC = () => {
  const {
    isOpen,
    isExpanded,
    messages,
    loading,
    chatLanguage,
    toggleChat,
    closeChat,
    toggleExpand,
    setChatLanguage,
    sendMessage,
    clearChat,
  } = useChat();

  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, loading]);

  const latestAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant')?.id;

  return (
    <div className="no-print">
      {/* Floating Chat Trigger */}
      {!isOpen && (
        <button
          type="button"
          onClick={toggleChat}
          aria-label="Open AgriSmart Assistant"
          className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 group flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[var(--primary)] text-[var(--primary-contrast)] font-semibold text-sm shadow-lg border border-[var(--primary-bright)]/40 hover:opacity-95 active:scale-95 transition-all cursor-pointer"
        >
          <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-black/15">
            <Sprout className="w-4 h-4" />
          </span>
          <span className="hidden sm:inline">AgriSmart Assistant</span>
          <MessageSquareText className="w-4 h-4 sm:hidden" />
        </button>
      )}

      {/* Expandable Chat Window */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="AgriSmart Assistant Chatbot"
          className={`fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl transition-all duration-200 ${
            isExpanded
              ? 'inset-2 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[560px] sm:h-[680px] sm:max-h-[88vh]'
              : 'inset-2 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[400px] sm:h-[580px] sm:max-h-[85vh]'
          }`}
        >
          <ChatHeader
            language={chatLanguage}
            isExpanded={isExpanded}
            onLanguageChange={setChatLanguage}
            onClear={clearChat}
            onToggleExpand={toggleExpand}
            onClose={closeChat}
          />

          <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-4 bg-[var(--background-secondary)]/55">
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                language={chatLanguage}
                isLatestAssistant={msg.id === latestAssistantId}
                onSelectQuestion={(q) => void sendMessage(q)}
                onNavigate={closeChat}
                disabled={loading}
              />
            ))}

            {loading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[var(--primary)]/15 border border-[var(--primary)]/30 flex items-center justify-center shrink-0">
                  <Sprout className="w-4 h-4 text-[var(--primary)] animate-pulse" />
                </div>
                <div className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-[var(--surface-raised)] border border-[var(--border)] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-bounce" />
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          <ChatInput
            language={chatLanguage}
            loading={loading}
            onSend={(text) => void sendMessage(text)}
          />
        </div>
      )}
    </div>
  );
};
