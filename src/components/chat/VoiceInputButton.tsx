import React, { useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface VoiceInputButtonProps {
  language: 'en' | 'hi';
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  language,
  onTranscript,
  disabled,
}) => {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const SpeechRec =
    typeof window !== 'undefined'
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRec);

  const handleToggle = () => {
    if (!isSupported || disabled) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      rec.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript;
        if (transcript) {
          onTranscript(transcript);
        }
      };
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={!isSupported || disabled}
      aria-label={listening ? 'Stop voice input' : 'Use voice input'}
      title={
        !isSupported
          ? 'Voice input is not supported in this browser'
          : listening
            ? 'Stop listening'
            : 'Speak your question'
      }
      className={`h-9 w-9 rounded-lg border flex items-center justify-center shrink-0 transition cursor-pointer ${
        listening
          ? 'bg-red-500/15 border-red-400/50 text-red-400 animate-pulse'
          : isSupported
            ? 'bg-[var(--surface-raised)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--primary)] hover:border-[var(--primary)]'
            : 'bg-[var(--surface-raised)] border-[var(--border)] text-[var(--text-secondary)] opacity-45 cursor-not-allowed'
      }`}
    >
      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </button>
  );
};
