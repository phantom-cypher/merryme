import { SUPPORTED_LANGUAGES } from '../data/translations';
import type { GreetingCardData, LanguageCode } from '../types/greeting';

export interface VoiceAvailability {
  supported: boolean;
  browserVoices: SpeechSynthesisVoice[];
  matchingVoices: SpeechSynthesisVoice[];
  reason: string;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getInstalledVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  try {
    return window.speechSynthesis.getVoices();
  } catch {
    return [];
  }
}

/**
 * Inspects actual voices available in the user's browser/OS.
 * Never claims Ghanaian language voices exist if none are installed.
 */
export function detectVoiceAvailability(language: LanguageCode): VoiceAvailability {
  if (!isSpeechSynthesisSupported()) {
    return {
      supported: false,
      browserVoices: [],
      matchingVoices: [],
      reason: 'Speech synthesis is not supported by this browser.',
    };
  }

  const allVoices = getInstalledVoices();
  const langSpec = SUPPORTED_LANGUAGES.find((l) => l.code === language);
  const prefixes = (langSpec?.speechCodes ?? [language]).map((s) => s.toLowerCase());

  const matchingVoices = allVoices.filter((voice) => {
    const vLang = voice.lang.toLowerCase();
    return prefixes.some((prefix) => vLang === prefix || vLang.startsWith(`${prefix}-`));
  });

  if (matchingVoices.length === 0) {
    if (allVoices.length === 0) {
      return {
        supported: false,
        browserVoices: [],
        matchingVoices: [],
        reason: 'Voices are still loading or unavailable on this device.',
      };
    }
    return {
      supported: false,
      browserVoices: allVoices,
      matchingVoices: [],
      reason:
        language === 'en'
          ? 'No English speech voice detected on this device.'
          : `No native ${langSpec?.name ?? language} voice is installed on this browser/OS. Native browser voices currently found only cover: ${Array.from(
              new Set(allVoices.map((v) => v.lang.split('-')[0]))
            )
              .slice(0, 6)
              .join(', ')}.`,
    };
  }

  return {
    supported: true,
    browserVoices: allVoices,
    matchingVoices,
    reason: `${matchingVoices.length} compatible ${langSpec?.name ?? language} voice${
      matchingVoices.length > 1 ? 's' : ''
    } detected.`,
  };
}

export function buildGreetingSpeechText(card: GreetingCardData): string {
  const parts = [
    card.recipientName ? `${card.recipientName}.` : '',
    card.title,
    card.message,
    card.senderName,
    card.postscript,
  ].filter(Boolean);
  return parts.join('. ');
}

export class GreetingSpeechController {
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  public speak(options: {
    text: string;
    language: LanguageCode;
    voiceURI?: string;
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (message: string) => void;
  }): boolean {
    if (!isSpeechSynthesisSupported()) {
      options.onError?.('Text-to-speech is not available in this browser.');
      return false;
    }

    const cleanText = options.text.trim();
    if (!cleanText) {
      options.onError?.('Write a greeting message first to listen.');
      return false;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = getInstalledVoices();
    const chosenVoice = options.voiceURI
      ? voices.find((v) => v.voiceURI === options.voiceURI)
      : detectVoiceAvailability(options.language).matchingVoices[0];

    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    } else {
      const fallbackPrefix =
        SUPPORTED_LANGUAGES.find((l) => l.code === options.language)?.speechCodes[0] ?? 'en';
      utterance.lang = fallbackPrefix;
    }

    utterance.rate = Math.min(1.5, Math.max(0.65, options.rate ?? 1));
    utterance.pitch = 1;

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => {
      this.currentUtterance = null;
      options.onEnd?.();
    };
    utterance.onerror = () => {
      this.currentUtterance = null;
      options.onError?.('Speech playback was interrupted or unsupported for this voice.');
    };

    this.currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
    return true;
  }

  public pause(): void {
    if (isSpeechSynthesisSupported() && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
    }
  }

  public resume(): void {
    if (isSpeechSynthesisSupported() && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  }

  public stop(): void {
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
    this.currentUtterance = null;
  }

  public isActive(): boolean {
    return Boolean(this.currentUtterance);
  }
}

export const greetingSpeech = new GreetingSpeechController();
