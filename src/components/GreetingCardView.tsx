import React from 'react';
import { Users } from 'lucide-react';
import { UI_TRANSLATIONS } from '../data/translations';
import type { GreetingCardData, GroupContribution } from '../types/greeting';
import { resolveCardStyle } from '../utils/themeResolver';
import { EmblemArtwork } from './EmblemArtwork';

interface GreetingCardViewProps {
  card: GreetingCardData;
  contributions?: GroupContribution[];
  revealKey?: number;
  animateEntrance?: boolean;
  compact?: boolean;
}

export const GreetingCardView: React.FC<GreetingCardViewProps> = ({
  card,
  contributions = [],
  revealKey = 0,
  animateEntrance = true,
  compact = false,
}) => {
  const style = resolveCardStyle(card);
  const alignClass = card.alignment === 'left' ? 'text-left items-start' : 'text-center items-center';
  const ui = UI_TRANSLATIONS[card.language] ?? UI_TRANSLATIONS.en;

  const entranceClass = !animateEntrance
    ? ''
    : card.entrance === 'card'
      ? 'animate-book-open'
      : card.entrance === 'gift' || card.entrance === 'surprise'
        ? 'animate-ribbon-pop'
        : 'animate-card-reveal';

  const textureClass =
    card.texture === 'linen'
      ? 'paper-linen'
      : card.texture === 'grain'
        ? 'paper-grain'
        : '';

  return (
    <article
      key={revealKey}
      className={`print-only-card relative w-full max-w-[540px] overflow-hidden rounded-[24px] shadow-[0_28px_70px_-15px_rgba(0,0,0,0.5)] transition-colors duration-300 ${entranceClass}`}
      style={{
        backgroundColor: style.cardBg,
        color: style.textPrimary,
        border:
          card.foil === 'none'
            ? `1px solid ${style.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'}`
            : `1.5px solid ${style.foilColor}`,
      }}
      aria-label={`Greeting card for ${card.recipientName || 'recipient'}`}
    >
      {/* Subtle surface sheen & paper texture */}
      <div
        className={`pointer-events-none absolute inset-0 ${textureClass}`}
        style={{
          backgroundImage:
            card.texture === 'smooth'
              ? `radial-gradient(circle at 50% 0%, ${style.cardSurface}, transparent 70%)`
              : undefined,
        }}
      />

      {/* Inner decorative foil frame */}
      {card.foil !== 'none' && (
        <div
          className="pointer-events-none absolute inset-3 rounded-[18px] sm:inset-4"
          style={{
            border: `1px solid ${style.foilColor}`,
            opacity: 0.42,
          }}
        />
      )}

      {/* Corner ornaments */}
      {card.foil !== 'none' && (
        <>
          <CornerFlourish color={style.foilColor} className="left-4 top-4 sm:left-5 sm:top-5" />
          <CornerFlourish
            color={style.foilColor}
            className="right-4 top-4 rotate-90 sm:right-5 sm:top-5"
          />
          <CornerFlourish
            color={style.foilColor}
            className="bottom-4 left-4 -rotate-90 sm:bottom-5 sm:left-5"
          />
          <CornerFlourish
            color={style.foilColor}
            className="bottom-4 right-4 rotate-180 sm:bottom-5 sm:right-5"
          />
        </>
      )}

      {/* Card body */}
      <div
        className={`relative z-10 flex flex-col ${alignClass} ${
          compact ? 'px-6 py-7 sm:px-9 sm:py-9' : 'px-7 py-9 sm:px-11 sm:py-11'
        }`}
      >
        {/* Top meta row */}
        <div
          className={`flex w-full flex-wrap items-center gap-2 ${
            card.alignment === 'left' ? 'justify-between' : 'justify-center'
          }`}
        >
          {card.badgeText && (
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]"
              style={{
                border: `1px solid ${style.accent}55`,
                backgroundColor: `${style.accent}18`,
                color: style.accent,
              }}
            >
              {card.badgeText}
            </span>
          )}
          {card.dateLabel && (
            <span
              className="text-[11px] font-medium uppercase tracking-[0.16em]"
              style={{ color: style.textMuted }}
            >
              {card.dateLabel}
            </span>
          )}
        </div>

        {/* Language provenance badge when non-English */}
        {card.language !== 'en' && (
          <div className="mt-2">
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-medium"
              style={{
                backgroundColor: `${style.accent}14`,
                color: style.textMuted,
              }}
            >
              {card.translationSource === 'verified'
                ? ui.verifiedBadge
                : card.translationSource === 'ai'
                  ? ui.aiBadge
                  : ui.customBadge}
            </span>
          </div>
        )}

        {/* Artwork / Uploaded Photo */}
        <div className="my-5 flex flex-col items-center gap-3">
          {card.photoDataUrl ? (
            <div
              className="overflow-hidden rounded-2xl p-1.5 shadow-lg"
              style={{
                backgroundColor: style.cardSurface,
                border: `1px solid ${style.accent}55`,
              }}
            >
              <img
                src={card.photoDataUrl}
                alt="Custom greeting photo"
                className="max-h-48 w-auto rounded-xl object-cover sm:max-h-56"
              />
            </div>
          ) : (
            <div
              className="flex h-20 w-20 items-center justify-center rounded-full"
              style={{
                backgroundColor: `${style.accent}14`,
                border: `1px solid ${style.accent}40`,
              }}
            >
              <EmblemArtwork emblem={card.emblem} color={style.accent} size={50} />
            </div>
          )}
        </div>

        {/* Recipient */}
        {card.recipientName && (
          <p
            className={`text-xs font-semibold uppercase tracking-[0.2em] ${style.bodyFontClass}`}
            style={{ color: style.accent }}
          >
            {card.recipientName}
          </p>
        )}

        {/* Headline */}
        <h2
          className={`mt-2.5 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl ${style.fontClass}`}
          style={{ color: style.textPrimary }}
        >
          {card.title || 'Warmest Wishes'}
        </h2>

        {/* Divider */}
        <div
          className="my-4 h-px w-16"
          style={{ backgroundColor: `${style.accent}66` }}
          aria-hidden="true"
        />

        {/* Personal message */}
        <p
          className={`whitespace-pre-line text-sm leading-relaxed sm:text-[15.5px] sm:leading-[1.7] ${style.bodyFontClass}`}
          style={{ color: style.textMuted }}
        >
          {card.message}
        </p>

        {/* Group Wishes section when contributors added messages */}
        {contributions.length > 0 && (
          <div
            className="mt-6 w-full rounded-2xl p-4 text-left"
            style={{
              backgroundColor: style.cardSurface,
              border: `1px solid ${style.accent}33`,
            }}
          >
            <div
              className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em]"
              style={{ color: style.accent }}
            >
              <Users className="h-3.5 w-3.5" />
              <span>
                {ui.groupGreetingHeading} ({contributions.length})
              </span>
            </div>
            <div className="space-y-2.5">
              {contributions.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl p-2.5"
                  style={{ backgroundColor: `${style.cardBg}aa` }}
                >
                  <p className="text-xs leading-relaxed" style={{ color: style.textPrimary }}>
                    &ldquo;{c.message}&rdquo;
                  </p>
                  <p className="mt-1 text-[11px] font-semibold" style={{ color: style.accent }}>
                    — {c.showName ? c.authorName : 'A friend'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sender & Postscript */}
        <div
          className={`mt-7 flex w-full flex-col gap-1.5 border-t pt-5 ${
            card.alignment === 'left' ? 'items-start' : 'items-center'
          }`}
          style={{ borderColor: `${style.accent}2e` }}
        >
          {card.senderName && (
            <p
              className={`text-lg font-medium sm:text-xl ${
                card.fontPair === 'handwritten' ? 'font-script text-2xl' : style.fontClass
              }`}
              style={{ color: style.textPrimary }}
            >
              {card.senderName}
            </p>
          )}
          {card.postscript && (
            <p className="text-xs italic" style={{ color: style.textMuted }}>
              {card.postscript}
            </p>
          )}
        </div>

        {/* Wax seal stamp */}
        {card.sealInitials && (
          <div className="mt-5 flex items-center justify-center">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full text-xs font-bold tracking-wider text-white shadow-md"
              style={{
                background: `radial-gradient(circle at 35% 30%, ${card.sealColor}ee, ${card.sealColor})`,
                border: `1.5px solid ${style.foilColor === 'transparent' ? 'rgba(255,255,255,0.4)' : style.foilColor}`,
                boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.28), 0 4px 12px rgba(0,0,0,0.28)',
              }}
              title="Wax Seal"
            >
              {card.sealInitials}
            </div>
          </div>
        )}
      </div>
    </article>
  );
};

const CornerFlourish: React.FC<{ color: string; className?: string }> = ({
  color,
  className = '',
}) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    className={`pointer-events-none absolute opacity-70 ${className}`}
    aria-hidden="true"
  >
    <path d="M2 12V2H12" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="5.5" cy="5.5" r="1.3" fill={color} />
  </svg>
);
