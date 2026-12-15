import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FastForward,
  RotateCcw,
  Share2,
  Snowflake,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { GreetingCardData, GroupContribution } from '../types/greeting';
import { trackEvent } from '../utils/analytics';
import { greetingAudio } from '../utils/audio';
import { exportCardAsPng } from '../utils/export';
import { resolveCardStyle } from '../utils/themeResolver';
import { GreetingCardView } from './GreetingCardView';
import { ReadAloudBar } from './ReadAloudBar';

export type EnvelopePhase =
  | 'idle'
  | 'seal-spark'
  | 'flap-open'
  | 'letter-rise'
  | 'letter-unfold'
  | 'revealed';

interface CinematicEnvelopeProps {
  card: GreetingCardData;
  contributions?: GroupContribution[];
  startSealed?: boolean;
  showReadAloud?: boolean;
  onShare?: () => void;
  onVoiceNoteChange?: (dataUrl: string | undefined) => void;
  onAudioStateChange?: (playing: boolean) => void;
}

const SEAL_SPARKS = [
  { tx: '-38px', ty: '-42px', delay: '0ms', size: 6 },
  { tx: '36px', ty: '-46px', delay: '40ms', size: 5 },
  { tx: '-52px', ty: '-12px', delay: '80ms', size: 4 },
  { tx: '50px', ty: '-14px', delay: '60ms', size: 5 },
  { tx: '-20px', ty: '-60px', delay: '110ms', size: 6 },
  { tx: '22px', ty: '-58px', delay: '90ms', size: 4 },
  { tx: '-34px', ty: '28px', delay: '50ms', size: 4 },
  { tx: '36px', ty: '26px', delay: '100ms', size: 5 },
  { tx: '0px', ty: '-66px', delay: '30ms', size: 7 },
  { tx: '-14px', ty: '36px', delay: '130ms', size: 4 },
  { tx: '16px', ty: '38px', delay: '120ms', size: 4 },
];

const ENVELOPE_VARIATIONS = [
  { id: 'theme', label: 'Match Card', color: null },
  { id: 'crimson', label: 'Crimson', color: '#6f141e' },
  { id: 'emerald', label: 'Emerald', color: '#11382b' },
  { id: 'ivory', label: 'Ivory', color: '#ece3d2' },
  { id: 'gold', label: 'Antique Gold', color: '#7a5c22' },
] as const;

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

export const CinematicEnvelope: React.FC<CinematicEnvelopeProps> = ({
  card,
  contributions = [],
  startSealed = true,
  showReadAloud = true,
  onShare,
  onVoiceNoteChange,
  onAudioStateChange,
}) => {
  const style = resolveCardStyle(card);
  const [phase, setPhase] = useState<EnvelopePhase>(startSealed ? 'idle' : 'revealed');
  const [paperVariant, setPaperVariant] = useState<string>('theme');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [revealKey, setRevealKey] = useState(1);
  const [showReader, setShowReader] = useState(true);
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);
  const readAloudRef = useRef<HTMLDivElement | null>(null);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    setPhase(startSealed ? 'idle' : 'revealed');
    setTilt({ rx: 0, ry: 0 });
    return () => clearTimers();
  }, [card.id, startSealed]);

  const activeEnvelopeColor =
    ENVELOPE_VARIATIONS.find((v) => v.id === paperVariant)?.color ?? card.envelopeColor;
  const isLightEnvelope = isLightHex(activeEnvelopeColor);
  const envelopeTextColor = isLightEnvelope ? '#2b2019' : '#fbf6ec';
  const envelopeSubColor = isLightEnvelope ? 'rgba(43,32,25,0.68)' : 'rgba(251,246,236,0.74)';
  const foilTrim = style.foilColor === 'transparent' ? '#e5c16c' : style.foilColor;

  const schedulePhase = (next: EnvelopePhase, delayMs: number) => {
    const id = window.setTimeout(() => setPhase(next), delayMs);
    timersRef.current.push(id);
  };

  const startOpeningSequence = () => {
    if (phase !== 'idle') return;
    clearTimers();
    setTilt({ rx: 0, ry: 0 });

    if (card.melody !== 'none' && !greetingAudio.isMuted()) {
      const started = greetingAudio.play(
        card.melody,
        () => onAudioStateChange?.(false),
        true
      );
      onAudioStateChange?.(started);
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setPhase('revealed');
      setRevealKey((k) => k + 1);
      trackEvent('card_reveal', {
        reveal_style: 'envelope',
        occasion: card.occasion,
        language: card.language,
      });
      return;
    }

    // Sequenced cinematic choreography:
    // 1. Wax seal glows & cracks into golden sparkles
    setPhase('seal-spark');
    // 2. Flap unlocks and lifts around top fold; warm golden inner glow radiates
    schedulePhase('flap-open', 620);
    // 3. Christmas letter slides smoothly up out of the open envelope pocket
    schedulePhase('letter-rise', 1320);
    // 4. Letter unfolds smoothly in 3D
    schedulePhase('letter-unfold', 2180);
    // 5. Full greeting card & controls settle
    const doneId = window.setTimeout(() => {
      setPhase('revealed');
      setRevealKey((k) => k + 1);
      trackEvent('card_reveal', {
        reveal_style: 'envelope',
        occasion: card.occasion,
        language: card.language,
      });
    }, 2880);
    timersRef.current.push(doneId);
  };

  const handleSkipAnimation = () => {
    clearTimers();
    setTilt({ rx: 0, ry: 0 });
    setPhase('revealed');
    setRevealKey((k) => k + 1);
    trackEvent('card_reveal', {
      reveal_style: 'envelope_skipped',
      occasion: card.occasion,
      language: card.language,
    });
    if (card.melody !== 'none' && !greetingAudio.isMuted()) {
      const started = greetingAudio.play(
        card.melody,
        () => onAudioStateChange?.(false),
        true
      );
      onAudioStateChange?.(started);
    }
  };

  const handleReplay = () => {
    clearTimers();
    greetingAudio.stop();
    onAudioStateChange?.(false);
    setTilt({ rx: 0, ry: 0 });
    setPhase('idle');
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== 'idle') return;
    if (typeof window !== 'undefined' && !window.matchMedia?.('(pointer: fine)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-7, Math.min(7, -py * 12)),
      ry: Math.max(-8, Math.min(8, px * 14)),
    });
  };

  const handleDownloadGreeting = async () => {
    try {
      setDownloadFeedback('Rendering PNG...');
      await exportCardAsPng(card);
      trackEvent('export_downloaded', { format: 'png' });
      setDownloadFeedback('Greeting PNG downloaded!');
      window.setTimeout(() => setDownloadFeedback(null), 2600);
    } catch {
      setDownloadFeedback('Could not export PNG.');
    }
  };

  const isFlapOpen =
    phase === 'flap-open' || phase === 'letter-rise' || phase === 'letter-unfold';
  const isLetterRising = phase === 'letter-rise' || phase === 'letter-unfold';
  const isEnvelopeReceding = phase === 'letter-unfold';
  const isZoomed = phase === 'seal-spark' || phase === 'flap-open';

  if (phase === 'revealed') {
    return (
      <div className="flex w-full max-w-[560px] flex-col items-center gap-4">
        {/* Post-open celebration header */}
        <div className="no-print inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-black/45 px-4 py-1.5 text-xs font-semibold text-amber-200 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>Your Christmas Surprise Is Here!</span>
        </div>

        {/* Letter container with subtle animated golden border shimmer */}
        <div
          className="animate-letter-unfold w-full rounded-[26px] p-[2px] shadow-[0_24px_80px_rgba(245,196,95,0.22)] animate-gold-shimmer"
          style={{
            backgroundImage:
              'linear-gradient(120deg, rgba(229,193,108,0.78), rgba(255,244,214,0.3), rgba(212,155,75,0.82), rgba(255,244,214,0.28))',
          }}
        >
          <GreetingCardView
            card={card}
            contributions={contributions}
            revealKey={revealKey}
            animateEntrance={false}
          />
        </div>

        {/* Post-open interactive action bar */}
        <div className="no-print flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/60"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
            <span>Replay Animation</span>
          </button>

          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/60"
            >
              <Share2 className="h-3.5 w-3.5 text-amber-300" />
              <span>Share Greeting</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleDownloadGreeting()}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/60"
          >
            <Download className="h-3.5 w-3.5 text-amber-300" />
            <span>Download Greeting</span>
          </button>

          {showReadAloud && (
            <button
              type="button"
              onClick={() => {
                setShowReader(true);
                readAloudRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3.5 py-2 text-xs font-bold text-stone-950 shadow-md transition hover:bg-amber-200"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Listen to Greeting</span>
            </button>
          )}
        </div>

        {downloadFeedback && (
          <p className="text-xs font-medium text-amber-200">{downloadFeedback}</p>
        )}

        {showReadAloud && showReader && (
          <div ref={readAloudRef} className="w-full max-w-[540px]">
            <ReadAloudBar
              card={card}
              compact
              onVoiceNoteChange={onVoiceNoteChange}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-[460px] flex-col items-center">
      {/* Pre-opening invitation copy */}
      <p className="mb-3 text-center font-editorial text-lg italic tracking-wide text-amber-100/95 drop-shadow sm:text-xl">
        A little Christmas magic awaits...
      </p>

      {/* Envelope Paper Variation Chips */}
      {phase === 'idle' && (
        <div className="no-print mb-4 flex flex-wrap items-center justify-center gap-1.5">
          {ENVELOPE_VARIATIONS.map((variant) => {
            const active = paperVariant === variant.id;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => setPaperVariant(variant.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-amber-300 bg-amber-300/20 text-amber-100'
                    : 'border-white/15 bg-black/30 text-stone-300 hover:bg-black/45'
                }`}
              >
                {variant.color && (
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/30"
                    style={{ backgroundColor: variant.color }}
                  />
                )}
                <span>{variant.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* 3D Camera & Cursor Parallax Stage */}
      <div
        className="perspective-1400 relative w-full max-w-[420px] py-4"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      >
        {/* Warm ambient radial glow behind envelope */}
        <div
          className={`pointer-events-none absolute left-1/2 top-1/2 -z-10 h-64 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-all duration-700 ${
            isFlapOpen ? 'scale-125 opacity-95' : 'scale-100 opacity-65'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(245,196,95,0.45) 0%, rgba(180,50,50,0.22) 50%, transparent 75%)',
          }}
          aria-hidden="true"
        />

        <div
          className={`preserve-3d animate-envelope-enter relative mx-auto w-full transition-transform duration-700 ease-out ${
            isEnvelopeReceding
              ? 'translate-y-10 scale-90 opacity-0'
              : isZoomed
                ? 'scale-[1.06]'
                : 'scale-100'
          }`}
          style={{
            transform:
              phase === 'idle'
                ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                : undefined,
          }}
        >
          <div
            role="button"
            tabIndex={0}
            onClick={startOpeningSequence}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                startOpeningSequence();
              }
            }}
            aria-label="Unseal Your Christmas Surprise"
            className={`group relative aspect-[1.48/1] w-full cursor-pointer select-none focus:outline-none ${
              phase === 'idle' ? 'animate-float-slow' : ''
            }`}
          >
            {/* LAYER 1: Envelope Back Plate & Warm Golden Interior */}
            <div
              className="paper-grain absolute inset-0 overflow-hidden rounded-2xl shadow-[0_32px_70px_rgba(0,0,0,0.55)]"
              style={{
                backgroundColor: activeEnvelopeColor,
                border: `1.5px solid ${foilTrim}`,
              }}
            >
              {/* Interior gold lining */}
              <div
                className="absolute inset-2 rounded-xl opacity-35"
                style={{
                  background:
                    'radial-gradient(circle at 50% 25%, rgba(251,226,154,0.85), rgba(168,123,44,0.25) 70%)',
                }}
              />

              {/* Warm golden inner light radiating out when flap opens */}
              <div
                className={`pointer-events-none absolute inset-x-4 top-2 h-32 rounded-full blur-2xl transition-opacity duration-700 ${
                  isFlapOpen ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,232,163,0.92) 0%, rgba(245,180,70,0.4) 55%, transparent 80%)',
                }}
              />
            </div>

            {/* LAYER 2: Rising Christmas Letter Inside Pocket */}
            <div
              className={`absolute inset-x-4 bottom-3 z-20 overflow-hidden rounded-xl border p-4 shadow-2xl transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isLetterRising
                  ? '-translate-y-[58%] scale-[1.03] opacity-100'
                  : 'translate-y-2 scale-95 opacity-0'
              }`}
              style={{
                height: '86%',
                backgroundColor: style.cardBg,
                color: style.textPrimary,
                borderColor: foilTrim,
              }}
            >
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span
                  className="text-[9px] font-semibold uppercase tracking-[0.22em]"
                  style={{ color: style.accent }}
                >
                  {card.badgeText || 'Merry Christmas'}
                </span>
                <p
                  className={`mt-1.5 text-base font-semibold leading-tight sm:text-lg ${style.fontClass}`}
                >
                  {card.recipientName || 'For You'}
                </p>
                <div
                  className="my-2 h-px w-10"
                  style={{ backgroundColor: `${style.accent}77` }}
                />
                <p className="line-clamp-3 text-[11px] leading-relaxed" style={{ color: style.textMuted }}>
                  {card.title || card.message}
                </p>
              </div>
            </div>

            {/* LAYER 3: Front Pocket Diagonal Flaps & Embossed Decorations */}
            <div
              className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-2xl"
              style={{ border: `1.5px solid ${foilTrim}` }}
            >
              {/* Left & right pocket triangles */}
              <svg
                viewBox="0 0 400 270"
                className="paper-grain h-full w-full"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="pocketShade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={activeEnvelopeColor} stopOpacity="0.96" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
                  </linearGradient>
                </defs>
                {/* Left triangle */}
                <polygon
                  points="0,0 185,145 0,270"
                  fill={activeEnvelopeColor}
                  stroke={foilTrim}
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                />
                {/* Right triangle */}
                <polygon
                  points="400,0 215,145 400,270"
                  fill={activeEnvelopeColor}
                  stroke={foilTrim}
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                />
                {/* Bottom pocket fold */}
                <polygon
                  points="0,270 200,126 400,270"
                  fill={activeEnvelopeColor}
                  stroke={foilTrim}
                  strokeOpacity="0.7"
                  strokeWidth="1.4"
                />
                <polygon points="0,270 200,126 400,270" fill="url(#pocketShade)" opacity="0.25" />
              </svg>

              {/* Subtle embossed corner filigree on front pocket */}
              <div
                className="absolute bottom-3 left-4 opacity-45"
                style={{ color: foilTrim }}
                aria-hidden="true"
              >
                <Snowflake className="h-5 w-5" />
              </div>
              <div
                className="absolute bottom-3 right-4 opacity-45"
                style={{ color: foilTrim }}
                aria-hidden="true"
              >
                <Snowflake className="h-5 w-5" />
              </div>

              {/* Addressed Recipient Label */}
              <div className="absolute inset-x-6 bottom-5 z-10 text-center">
                <span
                  className="block text-[10px] font-semibold uppercase tracking-[0.24em]"
                  style={{ color: envelopeSubColor }}
                >
                  {card.badgeText || 'Season’s Greetings'}
                </span>
                <p
                  className="font-editorial mt-0.5 truncate text-2xl font-semibold sm:text-[26px]"
                  style={{ color: envelopeTextColor }}
                >
                  {card.recipientName || 'Someone Special'}
                </p>
                {card.senderName && (
                  <p className="mt-0.5 truncate text-[11px]" style={{ color: envelopeSubColor }}>
                    From {card.senderName}
                  </p>
                )}
              </div>
            </div>

            {/* LAYER 4: Realistic Hinged Triangular Top Flap */}
            <div
              className={`preserve-3d pointer-events-none absolute inset-x-0 top-0 h-[57%] origin-top transition-transform duration-[780ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isFlapOpen ? 'z-10' : 'z-40'
              }`}
              style={{
                transform: isFlapOpen ? 'rotateX(174deg)' : 'rotateX(0deg)',
              }}
            >
              {/* Front of top flap */}
              <div
                className="backface-hidden absolute inset-0"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  backgroundColor: activeEnvelopeColor,
                  backgroundImage:
                    'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0.18) 100%)',
                }}
              >
                <svg viewBox="0 0 400 155" className="h-full w-full" preserveAspectRatio="none">
                  <path
                    d="M2,2 L200,152 L398,2"
                    fill="none"
                    stroke={foilTrim}
                    strokeWidth="2"
                    strokeOpacity="0.8"
                  />
                </svg>
              </div>

              {/* Back (inside) of top flap visible once lifted */}
              <div
                className="backface-hidden absolute inset-0"
                style={{
                  transform: 'rotateX(180deg)',
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  background:
                    'linear-gradient(180deg, #b88a35 0%, #f1d48a 60%, #a57727 100%)',
                }}
              />
            </div>

            {/* LAYER 5: Interactive Wax Seal with Christmas Star / Snowflake + Crack Sparkles */}
            <div
              className={`pointer-events-none absolute left-1/2 top-[53%] z-50 -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ${
                phase === 'seal-spark'
                  ? 'scale-125 opacity-0'
                  : isFlapOpen
                    ? 'scale-75 opacity-0'
                    : 'scale-100 opacity-100 group-hover:scale-110'
              }`}
            >
              {/* Sparkle burst particles around wax seal */}
              {phase === 'seal-spark' && (
                <div className="pointer-events-none absolute inset-0">
                  {SEAL_SPARKS.map((sp, i) => (
                    <span
                      key={i}
                      className="absolute left-1/2 top-1/2 rounded-full bg-amber-200 shadow-[0_0_10px_#fde68a]"
                      style={
                        {
                          width: sp.size,
                          height: sp.size,
                          '--tx': sp.tx,
                          '--ty': sp.ty,
                          animation: `sealParticleRise 620ms cubic-bezier(0.16, 1, 0.3, 1) ${sp.delay} forwards`,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </div>
              )}

              {/* Wax seal body */}
              <div
                className="animate-seal-glow relative flex h-16 w-16 items-center justify-center rounded-full text-white"
                style={{
                  background: `radial-gradient(circle at 32% 28%, ${card.sealColor}ff, ${card.sealColor}cc 70%, #240709 100%)`,
                  border: `2px solid ${foilTrim}`,
                }}
              >
                {/* Embossed Christmas star ring */}
                <svg
                  viewBox="0 0 64 64"
                  className="absolute inset-1 h-14 w-14 opacity-85"
                  aria-hidden="true"
                >
                  <circle
                    cx="32"
                    cy="32"
                    r="25"
                    fill="none"
                    stroke={foilTrim}
                    strokeWidth="1.2"
                    strokeDasharray="2.5 2.5"
                  />
                  {card.emblem === 'snowflake' ? (
                    <g stroke="#fff8dc" strokeWidth="1.6" strokeLinecap="round" opacity="0.9">
                      <line x1="32" y1="14" x2="32" y2="50" />
                      <line x1="16" y1="23" x2="48" y2="41" />
                      <line x1="48" y1="23" x2="16" y2="41" />
                    </g>
                  ) : (
                    <path
                      d="M32 13L35.5 26.5L49 30L35.5 33.5L32 47L28.5 33.5L15 30L28.5 26.5L32 13Z"
                      fill="rgba(255,248,220,0.22)"
                      stroke="#fff8dc"
                      strokeWidth="1.2"
                    />
                  )}
                </svg>

                <span className="relative z-10 text-xs font-bold tracking-widest text-amber-50 drop-shadow">
                  {card.sealInitials || 'M'}
                </span>

                {/* Crack lines illuminated during seal-spark */}
                {phase === 'seal-spark' && (
                  <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full">
                    <path
                      d="M32 6 L29 24 L15 32 M32 6 L37 26 L54 34 M29 24 L33 44 L22 58"
                      stroke="#fef08a"
                      strokeWidth="2.2"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pre-opening CTA & Skip controls */}
      <div className="no-print mt-5 flex flex-col items-center gap-2.5">
        <button
          type="button"
          disabled={phase !== 'idle'}
          onClick={startOpeningSequence}
          className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-6 py-3 text-sm font-bold text-stone-950 shadow-[0_10px_30px_rgba(245,196,95,0.35)] transition hover:scale-[1.02] hover:bg-amber-200 active:scale-[0.98] disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          <span>
            {phase === 'idle' ? 'Unseal Your Christmas Surprise' : 'Unsealing Magic...'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleSkipAnimation}
          className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-stone-300/85 transition hover:bg-white/10 hover:text-white"
        >
          <FastForward className="h-3 w-3" />
          <span>Skip Animation</span>
        </button>
      </div>
    </div>
  );
};
