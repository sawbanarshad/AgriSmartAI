import React, { createContext, useCallback, useContext, useState } from 'react';
import { apiClient } from '../services/apiClient.ts';
import type { ChatMessageItem, ChatSlotState } from '../types/chat.ts';
import type { AdvisorAnswers } from '../types/advisor.ts';
import { useAgri } from './AgriContext.tsx';

export const CHAT_WELCOME_EN =
  'Namaste! I’m your AgriSmart Assistant. Ask me about crops, farming seasons, soil, weather, or estimated profits. I can also help you choose a crop for your farm.';

export const CHAT_WELCOME_HI =
  'नमस्ते! मैं आपका AgriSmart सहायक हूँ। मुझसे फसलों, खेती के मौसम, मिट्टी, मौसम पूर्वानुमान या अनुमानित मुनाफे के बारे में पूछें। मैं आपके खेत के लिए सही फसल चुनने में भी मदद कर सकता हूँ।';

const DEFAULT_SUGGESTIONS_EN = [
  'Which crop should I grow this season?',
  'What can I grow this month?',
  'Which crops require less water?',
  'Compare wheat and chickpea profit',
];

const DEFAULT_SUGGESTIONS_HI = [
  'इस सीजन में कौन सी फसल उगाऊं?',
  'कम पानी में कौन सी फसल अच्छी है?',
  'इस महीने क्या बोया जा सकता है?',
  'गेहूं और चने के मुनाफे की तुलना करें',
];

const STORAGE_MESSAGES_KEY = 'agrismart_chat_messages_v1';
const STORAGE_SLOTS_KEY = 'agrismart_chat_slots_v1';

function createWelcomeMessage(lang: 'en' | 'hi'): ChatMessageItem {
  return {
    id: 'welcome-msg',
    role: 'assistant',
    content: lang === 'hi' ? CHAT_WELCOME_HI : CHAT_WELCOME_EN,
    timestamp: new Date().toISOString(),
    suggestedQuestions: lang === 'hi' ? DEFAULT_SUGGESTIONS_HI : DEFAULT_SUGGESTIONS_EN,
    actions: [
      { label: 'Start Farm Assessment', route: '/advisor', variant: 'primary' },
      { label: 'Open Seasonal Planner', route: '/seasonal-planner', variant: 'secondary' },
    ],
  };
}

function readSavedAdvisorAnswers(): Partial<AdvisorAnswers> | null {
  try {
    const raw = localStorage.getItem('agrismart_advisor_state_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { answers?: Partial<AdvisorAnswers> };
    return parsed?.answers ?? null;
  } catch {
    return null;
  }
}

interface ChatContextValue {
  isOpen: boolean;
  isExpanded: boolean;
  messages: ChatMessageItem[];
  loading: boolean;
  chatLanguage: 'en' | 'hi';
  openChat: (prefillPrompt?: string) => void;
  closeChat: () => void;
  toggleChat: () => void;
  toggleExpand: () => void;
  setChatLanguage: (lang: 'en' | 'hi') => void;
  sendMessage: (text: string) => Promise<void>;
  clearChat: () => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { farmInput, weather, language: appLanguage } = useAgri();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [chatLanguage, setChatLanguageState] = useState<'en' | 'hi'>(appLanguage);

  const [collectedSlots, setCollectedSlots] = useState<ChatSlotState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SLOTS_KEY);
      return saved ? (JSON.parse(saved) as ChatSlotState) : {};
    } catch {
      return {};
    }
  });

  const [messages, setMessages] = useState<ChatMessageItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MESSAGES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessageItem[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore parse errors
    }
    return [createWelcomeMessage(appLanguage)];
  });

  const persistMessages = (next: ChatMessageItem[]) => {
    setMessages(next);
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(next.slice(-30)));
    } catch {
      // Ignore storage quota issues
    }
  };

  const setChatLanguage = (lang: 'en' | 'hi') => {
    setChatLanguageState(lang);
    if (messages.length === 1 && messages[0].id === 'welcome-msg') {
      persistMessages([createWelcomeMessage(lang)]);
    }
  };

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || loading) return;

      const userMsg: ChatMessageItem = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
      };

      const updatedMessages = [...messages, userMsg];
      persistMessages(updatedMessages);
      setLoading(true);

      try {
        const res = await apiClient.chat({
          message: text,
          language: chatLanguage,
          messages: updatedMessages
            .filter((m) => m.id !== 'welcome-msg')
            .slice(-10)
            .map((m) => ({ role: m.role, content: m.content })),
          context: {
            farmInput,
            advisorAnswers: readSavedAdvisorAnswers(),
            weather,
            language: chatLanguage,
            collectedSlots,
          },
        });

        setCollectedSlots(res.collectedSlots);
        try {
          localStorage.setItem(STORAGE_SLOTS_KEY, JSON.stringify(res.collectedSlots));
        } catch {
          // Ignore storage errors
        }

        const assistantMsg: ChatMessageItem = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toISOString(),
          cropCards: res.cropCards,
          actions: res.actions,
          suggestedQuestions: res.suggestedQuestions,
          dataSourceNote: res.dataSourceNote,
          usedGemini: res.usedGemini,
        };

        persistMessages([...updatedMessages, assistantMsg]);
      } catch (err) {
        const errorMsg: ChatMessageItem = {
          id: `assistant-err-${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? `I hit a temporary connection issue (${err.message}). Please try again or open the Farm Assessment tool.`
              : 'I hit a temporary connection issue. Please try again in a moment.',
          timestamp: new Date().toISOString(),
          actions: [{ label: 'Start Farm Assessment', route: '/advisor', variant: 'primary' }],
        };
        persistMessages([...updatedMessages, errorMsg]);
      } finally {
        setLoading(false);
      }
    },
    [chatLanguage, collectedSlots, farmInput, loading, messages, weather],
  );

  const openChat = useCallback(
    (prefillPrompt?: string) => {
      setIsOpen(true);
      if (prefillPrompt && prefillPrompt.trim()) {
        void sendMessage(prefillPrompt);
      }
    },
    [sendMessage],
  );

  const closeChat = () => setIsOpen(false);
  const toggleChat = () => setIsOpen((prev) => !prev);
  const toggleExpand = () => setIsExpanded((prev) => !prev);

  const clearChat = () => {
    setCollectedSlots({});
    try {
      localStorage.removeItem(STORAGE_SLOTS_KEY);
    } catch {
      // Ignore
    }
    persistMessages([createWelcomeMessage(chatLanguage)]);
  };

  return (
    <ChatContext.Provider
      value={{
        isOpen,
        isExpanded,
        messages,
        loading,
        chatLanguage,
        openChat,
        closeChat,
        toggleChat,
        toggleExpand,
        setChatLanguage,
        sendMessage,
        clearChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
}
