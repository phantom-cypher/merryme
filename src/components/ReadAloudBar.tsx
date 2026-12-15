import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Mic,
  Music,
  Pause,
  Play,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, UI_TRANSLATIONS } from '../data/translations';
import type { GreetingCardData, LanguageCode } from '../types/greeting';
import { trackEvent } from '../utils/analytics';
import { checkBackendHealth, requestServerTts } from '../utils/api';
import { greetingAudio } from '../utils/audio';
import {
  buildGreetingSpeechText,
  detectVoiceAvailability,
  greetingSpeech,
  isSpeechSynthesisSupported,
} from '../utils/speech';

interface ReadAloudBarProps {
  card: GreetingCardData;
  compact?: boolean;
  onVoiceNoteChange?: (dataUrl: string | undefined) => void;
}

export const ReadAloudBar: React.FC<ReadAloudBarProps> = ({
  card,
  compact = false,
  onVoiceNoteChange,
}) => {
  const [speechLang, setSpeechLang] = useState<LanguageCode>(card.language);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [rate, setRate] = useState<number>(0.95);
  const [playbackState, setPlaybackState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [voiceTick, setVoiceTick] = useState(0);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [serverTtsReady, setServerTtsReady] = useState(false);
  const [isLoadingServerTts, setIsLoadingServerTts] = useState(false);

  // Voice recording state (lets users record authentic Twi/Ga/Ewe/Dagbani voice greetings!)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const objectAudioUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setSpeechLang(card.language);
  }, [card.language]);

  useEffect(() => {
    void checkBackendHealth().then((res) => {
      if (res.capabilities?.serverTtsConfigured) {
        setServerTtsReady(true);
      }
    });
  }, []);

  const cleanupAudioElement = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (objectAudioUrlRef.current) {
      URL.revokeObjectURL(objectAudioUrlRef.current);
      objectAudioUrlRef.current = null;
    }
  };

  useEffect(() => {
    if (!isSpeechSynthesisSupported()) return;
    const onVoicesChanged = () => setVoiceTick((t) => t + 1);
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
      greetingSpeech.stop();
      cleanupAudioElement();
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const availability = useMemo(() => {
    void voiceTick;
    return detectVoiceAvailability(speechLang);
  }, [speechLang, voiceTick]);

  const voicesForPicker =
    availability.matchingVoices.length > 0
      ? availability.matchingVoices
      : availability.browserVoices;

  useEffect(() => {
    if (availability.matchingVoices.length > 0) {
      setSelectedVoiceUri(availability.matchingVoices[0].voiceURI);
    } else if (availability.browserVoices.length > 0 && !selectedVoiceUri) {
      setSelectedVoiceUri(availability.browserVoices[0].voiceURI);
    }
  }, [availability, selectedVoiceUri]);

  const ui = UI_TRANSLATIONS[card.language] ?? UI_TRANSLATIONS.en;
  const langName = SUPPORTED_LANGUAGES.find((l) => l.code === speechLang)?.name ?? speechLang;
  const hasVoiceNote = Boolean(card.voiceNoteDataUrl);

  const playHtmlAudio = (src: string, isObjectUrl = false) => {
    cleanupAudioElement();
    if (isObjectUrl) objectAudioUrlRef.current = src;
    const audio = new Audio(src);
    audio.playbackRate = rate;
    audio.onended = () => setPlaybackState('idle');
    audio.onerror = () => {
      setPlaybackState('idle');
      setSpeechError('Could not play audio clip.');
    };
    audioElRef.current = audio;
    void audio.play();
    setPlaybackState('playing');
  };

  const handlePlayOrResume = async () => {
    setSpeechError(null);

    if (playbackState === 'paused') {
      if (audioElRef.current) {
        void audioElRef.current.play();
      } else {
        greetingSpeech.resume();
      }
      setPlaybackState('playing');
      return;
    }

    // 1. Prefer attached personal voice note if recorded
    if (card.voiceNoteDataUrl) {
      trackEvent('read_aloud_started', { language: speechLang, mode: 'voice_note' });
      playHtmlAudio(card.voiceNoteDataUrl);
      return;
    }

    const text = buildGreetingSpeechText(card);
    if (!text.trim()) {
      setSpeechError('Write a greeting message first to listen.');
      return;
    }

    // 2. If server Ghanaian/MMS-TTS is configured and browser lacks a native voice, use /api/tts
    if (!availability.supported && serverTtsReady) {
      setIsLoadingServerTts(true);
      try {
        const blob = await requestServerTts(text, speechLang);
        const url = URL.createObjectURL(blob);
        trackEvent('read_aloud_started', { language: speechLang, mode: 'server_tts' });
        playHtmlAudio(url, true);
        return;
      } catch (err) {
        setSpeechError(err instanceof Error ? err.message : 'Server TTS failed.');
      } finally {
        setIsLoadingServerTts(false);
      }
    }

    // 3. Browser Speech Synthesis
    trackEvent('read_aloud_started', { language: speechLang, mode: 'browser_tts' });
    greetingSpeech.speak({
      text,
      language: speechLang,
      voiceURI: selectedVoiceUri || undefined,
      rate,
      onStart: () => setPlaybackState('playing'),
      onEnd: () => setPlaybackState('idle'),
      onError: (msg) => {
        setPlaybackState('idle');
        setSpeechError(msg);
      },
    });
  };

  const handlePause = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    } else {
      greetingSpeech.pause();
    }
    setPlaybackState('paused');
  };

  const handleStop = () => {
    cleanupAudioElement();
    greetingSpeech.stop();
    setPlaybackState('idle');
  };

  const handleStartRecording = async () => {
    if (!onVoiceNoteChange) return;
    setSpeechError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setSpeechError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32_000 })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recTimerRef.current) {
          window.clearInterval(recTimerRef.current);
          recTimerRef.current = null;
        }
        setIsRecording(false);
        const blob = new Blob(chunks, { type: mime || 'audio/webm' });
        if (blob.size > 190_000) {
          setSpeechError('Voice recording exceeded size limit—try a shorter 8–12s greeting.');
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            onVoiceNoteChange(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setRecordingSec(0);
      recTimerRef.current = window.setInterval(() => {
        setRecordingSec((s) => {
          if (s + 1 >= 15) {
            recorder.stop();
            return 15;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setSpeechError('Microphone access was denied or unavailable.');
    }
  };

  const handleStopRecording = () => {
    recorderRef.current?.stop();
  };

  const statusBadge = hasVoiceNote
    ? { label: 'Personal Voice Note', cls: 'bg-emerald-500/20 text-emerald-200' }
    : availability.supported
      ? { label: 'Native Voice Available', cls: 'bg-emerald-500/20 text-emerald-200' }
      : serverTtsReady
        ? { label: `Server ${langName} TTS Ready`, cls: 'bg-emerald-500/20 text-emerald-200' }
        : { label: 'No Native Browser Voice', cls: 'bg-amber-500/20 text-amber-200' };

  return (
    <div className="no-print w-full rounded-2xl border border-white/15 bg-black/50 p-3 text-stone-100 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-amber-300" />
          <span className="text-xs font-semibold text-stone-100">Read Aloud</span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBadge.cls}`}>
            {statusBadge.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {playbackState === 'playing' ? (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-stone-950 transition hover:bg-amber-200"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>{ui.pauseButton}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isLoadingServerTts}
              onClick={() => void handlePlayOrResume()}
              className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-stone-950 transition hover:bg-amber-200 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              <span>
                {isLoadingServerTts
                  ? 'Synthesizing...'
                  : hasVoiceNote
                    ? 'Play Voice Note'
                    : playbackState === 'paused'
                      ? ui.resumeButton
                      : ui.listenButton}
              </span>
            </button>
          )}
          {playbackState !== 'idle' && (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Square className="h-3 w-3" />
              <span>{ui.stopButton}</span>
            </button>
          )}
          {hasVoiceNote && onVoiceNoteChange && (
            <button
              type="button"
              onClick={() => {
                handleStop();
                onVoiceNoteChange(undefined);
              }}
              title="Remove recorded voice note"
              aria-label="Remove recorded voice note"
              className="rounded-full border border-red-400/30 bg-red-500/15 p-1 text-red-200 hover:bg-red-500/25"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Voice, Language & Speed Controls */}
      {!hasVoiceNote && (
        <div className={`mt-2.5 grid gap-2 ${compact ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-3'}`}>
          <label className="flex flex-col gap-0.5 text-[10px] text-stone-400">
            <span>Speech Language</span>
            <select
              value={speechLang}
              onChange={(e) => {
                handleStop();
                setSpeechLang(e.target.value as LanguageCode);
              }}
              className="rounded-lg border border-white/15 bg-[#0e1715] px-2 py-1 text-xs text-stone-100 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-0.5 text-[10px] text-stone-400">
            <span>Device Voice</span>
            <select
              value={selectedVoiceUri}
              disabled={voicesForPicker.length === 0}
              onChange={(e) => {
                handleStop();
                setSelectedVoiceUri(e.target.value);
              }}
              className="rounded-lg border border-white/15 bg-[#0e1715] px-2 py-1 text-xs text-stone-100 focus:outline-none disabled:opacity-50"
            >
              {voicesForPicker.length === 0 ? (
                <option value="">No browser voices found</option>
              ) : (
                voicesForPicker.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="flex flex-col gap-0.5 text-[10px] text-stone-400">
            <span>Speed: {rate.toFixed(2)}x</span>
            <input
              type="range"
              min="0.7"
              max="1.35"
              step="0.05"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="mt-1.5 accent-amber-300"
            />
          </label>
        </div>
      )}

      {/* Honest voice availability + practical Ghanaian voice alternatives */}
      {!hasVoiceNote && !availability.supported && !serverTtsReady && (
        <div className="mt-2.5 rounded-xl border border-amber-400/20 bg-amber-500/10 p-2.5 text-[11px] leading-snug text-amber-100">
          <div className="flex items-start gap-1.5">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              Your browser/OS does not ship a native <strong>{langName}</strong> voice (installed device voices only cover:{' '}
              {Array.from(new Set(availability.browserVoices.map((v) => v.lang.split('-')[0]))).slice(0, 6).join(', ') || 'none'}).
              {onVoiceNoteChange
                ? ' Record your own voice below for authentic pronunciation, or play the holiday chime.'
                : ' You can still play the holiday music chime or preview with an installed device voice.'}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {onVoiceNoteChange && (
              isRecording ? (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  <Square className="h-3 w-3" />
                  Stop Recording ({recordingSec}s / 15s)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleStartRecording()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-300 px-2.5 py-1 text-[11px] font-bold text-stone-950 hover:bg-amber-200"
                >
                  <Mic className="h-3 w-3" />
                  Record {langName} Voice Note
                </button>
              )
            )}
            {card.melody !== 'none' && (
              <button
                type="button"
                onClick={() => {
                  greetingAudio.setMuted(false);
                  greetingAudio.play(card.melody);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
              >
                <Music className="h-3 w-3 text-amber-300" />
                Play Holiday Chime
              </button>
            )}
          </div>
        </div>
      )}

      {speechError && <p className="mt-2 text-[11px] text-red-300">{speechError}</p>}
    </div>
  );
};
