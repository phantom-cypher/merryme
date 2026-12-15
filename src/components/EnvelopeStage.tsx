import React, { useEffect, useState } from 'react';
import {
  Gift,
  MailOpen,
  RotateCcw,
  Snowflake,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UI_TRANSLATIONS } from '../data/translations';
import type { GreetingCardData, GroupContribution } from '../types/greeting';
import { trackEvent } from '../utils/analytics';
import { greetingAudio } from '../utils/audio';
import { resolveCardStyle } from '../utils/themeResolver';
import { CinematicEnvelope } from './CinematicEnvelope';
import { GreetingCardView } from './GreetingCardView';
import { ParticleCanvas } from './ParticleCanvas';
import { ReadAloudBar } from './ReadAloudBar';

interface EnvelopeStageProps {
  card: GreetingCardData;
  contributions?: GroupContribution[];
  startSealed?: boolean;
  onCreateOwn?: () => void;
  onShare?: () => void;
  onVoiceNoteChange?: (dataUrl: string | undefined) => void;
  showCreateCta?: boolean;
  showReadAloud?: boolean;
}

const LIGHT_COLORS = ['#ef4444', '#f5c451', '#22c55e', '#fef3c7', '#ef4444', '#f5c451', '#22c55e', '#fef3c7', '#ef4444', '#f5c451'];

const BOKEH_ORBS = [
  { left: '10%', top: '18%', size: 90, color: 'rgba(245, 196, 95, 0.22)', delay: '0s' },
  { left: '78%', top: '14%', size: 110, color: 'rgba(239, 68, 68, 0.16)', delay: '1.4s' },
  { left: '16%', top: '72%', size: 120, color: 'rgba(34, 197, 94, 0.16)', delay: '2.2s' },
  { left: '82%', top: '74%', size: 95, color: 'rgba(254, 243, 199, 0.18)', delay: '0.8s' },
];

export const EnvelopeStage: React.FC<EnvelopeStageProps> = ({
  card,
  contributions = [],
  startSealed = false,
  onCreateOwn,
  onShare,
  onVoiceNoteChange,
  showCreateCta = false,
  showReadAloud = true,
}) => {
  const style = resolveCardStyle(card);
  const ui = UI_TRANSLATIONS[card.language] ?? UI_TRANSLATIONS.en;
  const [isOpened, setIsOpened] = useState(!startSealed);
  const [isOpeningAnim, setIsOpeningAnim] = useState(false);
  const [revealKey, setRevealKey] = useState(1);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isMuted, setIsMuted] = useState(() => greetingAudio.isMuted());

  useEffect(() => {
    setIsOpened(!startSealed);
    setIsOpeningAnim(false);
    setRevealKey((k) => k + 1);
    return () => {
      greetingAudio.stop();
    };
  }, [card.id, startSealed]);

  const handleOpen = () => {
    if (isOpeningAnim || isOpened) return;
    setIsOpeningAnim(true);
    if (card.melody !== 'none' && !isMuted) {
      const started = greetingAudio.play(card.melody, () => setIsPlayingAudio(false));
      setIsPlayingAudio(started);
    }
    window.setTimeout(() => {
      setIsOpened(true);
      setIsOpeningAnim(false);
      setRevealKey((k) => k + 1);
      trackEvent('card_reveal', {
        reveal_style: card.entrance,
        occasion: card.occasion,
        language: card.language,
      });
    }, 520);
  };

  const handleReplay = () => {
    greetingAudio.stop();
    setIsPlayingAudio(false);
    setIsOpened(false);
    setIsOpeningAnim(false);
  };

  const toggleMuteOrPlay = () => {
    if (isPlayingAudio) {
      greetingAudio.setMuted(true);
      setIsMuted(true);
      setIsPlayingAudio(false);
      return;
    }
    greetingAudio.setMuted(false);
    setIsMuted(false);
    if (card.melody !== 'none') {
      const started = greetingAudio.play(
        card.melody,
        () => setIsPlayingAudio(false),
        card.entrance === 'envelope'
      );
      setIsPlayingAudio(started);
    }
  };

  return (
    <div
      className="relative flex min-h-[580px] w-full flex-col items-center justify-center overflow-hidden rounded-[28px] px-4 py-8 sm:px-8 sm:py-11"
      style={{ background: style.bgGradient }}
    >
      {/* Soft Christmas Light Bokeh Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {BOKEH_ORBS.map((orb, i) => (
          <div
            key={i}
            className="animate-bokeh absolute rounded-full blur-2xl"
            style={{
              left: orb.left,
              top: orb.top,
              width: orb.size,
              height: orb.size,
              backgroundColor: orb.color,
              animationDelay: orb.delay,
            }}
          />
        ))}
      </div>

      {/* Festive Christmas Lights Garland */}
      {card.showLights && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-around px-4"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 600 28"
            className="absolute inset-x-0 top-0 h-7 w-full opacity-45"
            preserveAspectRatio="none"
          >
            <path
              d="M0,4 Q75,20 150,6 T300,6 T450,6 T600,6"
              fill="none"
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="1.5"
            />
          </svg>
          {LIGHT_COLORS.map((bulb, idx) => (
            <span
              key={idx}
              className="mt-2.5 h-3 w-2.5 rounded-full transition-opacity"
              style={{
                backgroundColor: bulb,
                boxShadow: `0 0 12px 3px ${bulb}aa`,
                animation: `pulse ${1.8 + (idx % 3) * 0.45}s ease-in-out infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Ambient falling snow & sparkles */}
      <ParticleCanvas
        effect={card.particleEffect}
        intensity={card.intensity}
        colors={style.theme.particleColors}
      />
      {/* Subtle floating golden dust for Christmas envelope atmosphere */}
      {card.particleEffect !== 'none' && card.entrance === 'envelope' && (
        <ParticleCanvas
          effect="sparkles"
          intensity="gentle"
          colors={['#f5d076', '#fff5d6', '#e5c16c']}
          className="opacity-70"
        />
      )}

      {/* Top stage controls */}
      <div className="no-print relative z-20 mb-5 mt-2 flex w-full max-w-[560px] flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {card.melody !== 'none' && (
            <button
              type="button"
              onClick={toggleMuteOrPlay}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/55"
            >
              {isPlayingAudio && !isMuted ? (
                <Volume2 className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-stone-300" />
              )}
              <span>
                {isPlayingAudio && !isMuted
                  ? 'Mute Music'
                  : isMuted
                    ? 'Music Muted'
                    : 'Play Holiday Music'}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {card.entrance !== 'envelope' && isOpened && (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay Reveal</span>
            </button>
          )}
          {showCreateCta && onCreateOwn && (
            <button
              type="button"
              onClick={onCreateOwn}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3.5 py-1.5 text-xs font-semibold text-stone-950 shadow-sm transition hover:bg-amber-200"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{ui.createYourOwn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Reveal Stage */}
      <div className="relative z-10 flex w-full flex-col items-center justify-center gap-4">
        {card.entrance === 'envelope' ? (
          <CinematicEnvelope
            card={card}
            contributions={contributions}
            startSealed={startSealed}
            showReadAloud={showReadAloud}
            onShare={onShare}
            onVoiceNoteChange={onVoiceNoteChange}
            onAudioStateChange={setIsPlayingAudio}
          />
        ) : !isOpened ? (
          <RevealClosedCover
            card={card}
            accent={style.accent}
            foilColor={style.foilColor}
            isOpening={isOpeningAnim}
            openLabel={ui.openGreetingButton}
            onOpen={handleOpen}
          />
        ) : (
          <>
            <GreetingCardView
              card={card}
              contributions={contributions}
              revealKey={revealKey}
              animateEntrance
            />
            {showReadAloud && (
              <div className="w-full max-w-[540px]">
                <ReadAloudBar
                  card={card}
                  compact
                  onVoiceNoteChange={onVoiceNoteChange}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

interface RevealClosedCoverProps {
  card: GreetingCardData;
  accent: string;
  foilColor: string;
  isOpening: boolean;
  openLabel: string;
  onOpen: () => void;
}

const RevealClosedCover: React.FC<RevealClosedCoverProps> = ({
  card,
  accent,
  foilColor,
  isOpening,
  openLabel,
  onOpen,
}) => {
  const borderCol = foilColor === 'transparent' ? 'rgba(255,255,255,0.28)' : foilColor;

  if (card.entrance === 'gift') {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={`group flex w-full max-w-[360px] cursor-pointer flex-col items-center text-center focus:outline-none ${
          isOpening ? 'scale-105 opacity-0' : 'animate-float-slow hover:scale-[1.02]'
        } transition-all duration-500`}
        aria-label="Unwrap Christmas gift greeting"
      >
        {/* Gift Box Lid & Ribbon Bow */}
        <div className="relative mb-[-6px] z-20 flex flex-col items-center">
          <div className="flex items-end gap-1">
            <span
              className="h-7 w-10 -rotate-12 rounded-full border-4"
              style={{ borderColor: accent }}
            />
            <span
              className="h-7 w-10 rotate-12 rounded-full border-4"
              style={{ borderColor: accent }}
            />
          </div>
          <div
            className={`h-11 w-[278px] rounded-xl shadow-lg transition-transform duration-500 ${
              isOpening ? '-translate-y-8 -rotate-6' : ''
            }`}
            style={{
              backgroundColor: card.sealColor,
              border: `1.5px solid ${borderCol}`,
            }}
          >
            <div
              className="mx-auto h-full w-9"
              style={{ backgroundColor: accent }}
            />
          </div>
        </div>

        {/* Gift Box Body */}
        <div
          className="relative flex h-56 w-[258px] flex-col items-center justify-center overflow-hidden rounded-b-2xl px-6 shadow-[0_28px_60px_rgba(0,0,0,0.5)]"
          style={{
            backgroundColor: card.envelopeColor,
            border: `1.5px solid ${borderCol}`,
          }}
        >
          <div
            className="pointer-events-none absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 opacity-90"
            style={{ backgroundColor: accent }}
          />
          <div className="relative z-10 rounded-xl bg-black/55 px-4 py-3 backdrop-blur-sm">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-200">
              {card.badgeText || 'A Gift For You'}
            </span>
            <p className="font-editorial mt-1 text-xl font-semibold text-white">
              {card.recipientName || 'Someone Special'}
            </p>
          </div>
        </div>

        <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-amber-300 px-5 py-2.5 text-sm font-bold text-stone-950 shadow-lg transition group-hover:bg-amber-200">
          <Gift className="h-4 w-4" />
          Unwrap Gift &amp; {openLabel}
        </span>
      </button>
    );
  }

  if (card.entrance === 'tree') {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={`group flex w-full max-w-[380px] cursor-pointer flex-col items-center rounded-3xl border bg-black/30 px-6 py-8 text-center backdrop-blur-md focus:outline-none ${
          isOpening ? 'scale-105 opacity-0' : 'animate-float-slow hover:scale-[1.02]'
        } transition-all duration-500`}
        style={{ borderColor: borderCol }}
        aria-label="Light Christmas tree to reveal greeting"
      >
        <div className="relative flex h-44 w-44 items-center justify-center rounded-full bg-emerald-950/70 shadow-[0_0_50px_rgba(229,193,108,0.22)]">
          <svg viewBox="0 0 120 120" className="h-36 w-36" aria-hidden="true">
            <path d="M60 10L64 21H75L66 27L69 38L60 31L51 38L54 27L45 21H56L60 10Z" fill="#f5c451" />
            <path d="M60 28L34 56H48L26 78H44L20 98H100L76 78H94L72 56H86L60 28Z" fill="#166534" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
            <rect x="54" y="98" width="12" height="12" rx="2" fill="#78350f" />
            <circle cx="52" cy="60" r="3.5" fill="#ef4444" />
            <circle cx="69" cy="68" r="3.5" fill="#f5c451" />
            <circle cx="44" cy="84" r="3.5" fill="#fef3c7" />
            <circle cx="72" cy="87" r="3.5" fill="#ef4444" />
            <circle cx="58" cy="76" r="3.5" fill="#f5c451" />
          </svg>
        </div>
        <span className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-200/80">
          {card.badgeText}
        </span>
        <p className="font-editorial mt-1 text-2xl font-semibold text-white">
          For {card.recipientName || 'You'}
        </p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-300 px-5 py-2.5 text-sm font-bold text-stone-950 shadow-lg transition group-hover:bg-amber-200">
          <Trees className="h-4 w-4" />
          Light the Tree &amp; Reveal
        </span>
      </button>
    );
  }

  if (card.entrance === 'snowflake') {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={`group flex w-full max-w-[380px] cursor-pointer flex-col items-center rounded-3xl border bg-black/30 px-6 py-8 text-center backdrop-blur-md focus:outline-none ${
          isOpening ? 'scale-110 opacity-0' : 'animate-float-slow hover:scale-[1.02]'
        } transition-all duration-500`}
        style={{ borderColor: borderCol }}
        aria-label="Tap snowflake seal to reveal greeting"
      >
        <div
          className="flex h-36 w-36 items-center justify-center rounded-full border-2 bg-white/10 shadow-[0_0_45px_rgba(255,255,255,0.2)] transition-transform duration-700 group-hover:rotate-45"
          style={{ borderColor: borderCol }}
        >
          <Snowflake className="h-20 w-20 text-white" strokeWidth={1.5} />
        </div>
        <span className="mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-200">
          {card.badgeText}
        </span>
        <p className="font-editorial mt-1 text-2xl font-semibold text-white">
          {card.recipientName || 'A Winter Wish'}
        </p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-stone-950 shadow-lg transition group-hover:bg-amber-200">
          <Snowflake className="h-4 w-4" />
          {openLabel}
        </span>
      </button>
    );
  }

  if (card.entrance === 'card') {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={`group perspective-1200 flex w-full max-w-[340px] cursor-pointer flex-col items-center text-center focus:outline-none ${
          isOpening ? 'scale-105 opacity-0' : 'hover:scale-[1.02]'
        } transition-all duration-500`}
        aria-label="Open folded greeting card"
      >
        <div
          className="flex aspect-[3/4] w-full flex-col items-center justify-between rounded-[22px] p-7 shadow-[0_30px_65px_rgba(0,0,0,0.55)]"
          style={{
            backgroundColor: card.envelopeColor,
            border: `2px solid ${borderCol}`,
          }}
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-200/80">
            {card.dateLabel || 'Season’s Greetings'}
          </span>
          <div className="flex flex-col items-center">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 text-lg font-bold text-white"
              style={{ backgroundColor: card.sealColor, borderColor: borderCol }}
            >
              {card.sealInitials || 'M'}
            </div>
            <p className="font-editorial mt-5 text-2xl font-semibold text-white">
              {card.recipientName || 'For You'}
            </p>
            {card.senderName && (
              <p className="mt-1 text-xs text-white/70">From {card.senderName}</p>
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-stone-950 transition group-hover:bg-amber-200">
            <MailOpen className="h-3.5 w-3.5" />
            Open Card
          </span>
        </div>
      </button>
    );
  }

  if (card.entrance === 'surprise') {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={`group flex w-full max-w-[380px] cursor-pointer flex-col items-center rounded-3xl border bg-black/35 px-6 py-9 text-center backdrop-blur-md focus:outline-none ${
          isOpening ? 'scale-110 opacity-0' : 'animate-float-slow hover:scale-[1.03]'
        } transition-all duration-500`}
        style={{ borderColor: borderCol }}
        aria-label="Tap to reveal surprise greeting"
      >
        <div
          className="flex h-28 w-28 items-center justify-center rounded-full shadow-[0_0_55px_rgba(245,196,95,0.45)]"
          style={{
            background: `radial-gradient(circle, ${accent}, ${card.sealColor})`,
            border: `2px solid ${borderCol}`,
          }}
        >
          <Sparkles className="h-12 w-12 text-white" />
        </div>
        <span className="mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-200">
          Special Surprise Message
        </span>
        <p className="font-editorial mt-1.5 text-2xl font-semibold text-white">
          Tap to Reveal, {card.recipientName || 'Friend'}
        </p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-300 px-5 py-2.5 text-sm font-bold text-stone-950 shadow-lg transition group-hover:bg-amber-200">
          <Sparkles className="h-4 w-4" />
          Reveal Surprise
        </span>
      </button>
    );
  }

  // Default: 'envelope' — 3D Wax-Sealed Envelope
  return (
    <div className="perspective-1200 flex w-full max-w-[420px] flex-col items-center">
      <button
        type="button"
        onClick={onOpen}
        className={`group relative w-full cursor-pointer text-left focus:outline-none ${
          isOpening ? 'scale-[1.03] opacity-90' : 'animate-float-slow hover:scale-[1.02]'
        } transition-all duration-500`}
        aria-label="Open sealed greeting envelope"
      >
        <div
          className="relative aspect-[1.48/1] w-full overflow-hidden rounded-2xl shadow-[0_30px_70px_rgba(0,0,0,0.5)]"
          style={{
            backgroundColor: card.envelopeColor,
            border: `1.5px solid ${borderCol}`,
          }}
        >
          <div
            className={`preserve-3d absolute inset-x-0 top-0 h-[56%] origin-top transition-transform duration-500 ${
              isOpening ? '-rotate-x-180 opacity-30' : 'rotate-x-0'
            }`}
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0.18) 100%)',
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              borderBottom: `1px solid ${foilColor}`,
            }}
          />

          <svg
            viewBox="0 0 400 270"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 0 L200 148 L400 0" stroke={accent} strokeWidth="1.5" fill="none" />
            <path
              d="M0 270 L165 130 M400 270 L235 130"
              stroke={accent}
              strokeWidth="1.2"
              fill="none"
            />
          </svg>

          <div className="relative z-10 flex h-full flex-col items-center justify-end px-6 pb-6 text-center">
            <span className="mb-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/75">
              {card.badgeText || 'A Greeting For'}
            </span>
            <p className="font-editorial text-2xl font-semibold text-white drop-shadow sm:text-3xl">
              {card.recipientName || 'You'}
            </p>
            {card.senderName && (
              <p className="mt-1 text-xs text-white/70">From {card.senderName}</p>
            )}
          </div>

          <div
            className={`absolute left-1/2 top-[51%] z-20 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-sm font-bold tracking-wider text-white transition-transform duration-300 group-hover:scale-110 ${
              isOpening ? 'scale-125 opacity-0' : ''
            }`}
            style={{
              background: `radial-gradient(circle at 35% 30%, ${card.sealColor}ee, ${card.sealColor})`,
              border: `2px solid ${borderCol}`,
              boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.35), 0 8px 20px rgba(0,0,0,0.45)',
            }}
          >
            {card.sealInitials || 'M'}
          </div>
        </div>

        <div className="mt-6 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/95 px-5 py-2.5 text-sm font-semibold text-stone-900 shadow-lg transition group-hover:bg-amber-200">
            <MailOpen className="h-4 w-4" />
            Tap to Unseal &amp; {openLabel}
          </span>
        </div>
      </button>
    </div>
  );
};
