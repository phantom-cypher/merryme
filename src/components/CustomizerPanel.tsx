import React, { useRef, useState } from 'react';
import {
  Globe,
  ImagePlus,
  Languages,
  LayoutTemplate,
  Lightbulb,
  Palette,
  Sparkles,
  Stamp,
  Star,
  Trash2,
  Type,
  Volume2,
} from 'lucide-react';
import { AUDIENCES } from '../data/occasions';
import {
  EMBLEMS,
  FOIL_STYLES,
  FONT_PAIRS,
  MELODIES,
  OCCASIONS,
  PARTICLE_EFFECTS,
  REVEAL_STYLES,
  TEMPLATE_PRESETS,
  THEMES,
} from '../data/presets';
import {
  SUPPORTED_LANGUAGES,
  UI_TRANSLATIONS,
  VERIFIED_CHRISTMAS_GREETINGS,
} from '../data/translations';
import type {
  AudienceId,
  EffectIntensity,
  GreetingCardData,
  LanguageCode,
  OccasionId,
  TextureId,
  ThemeId,
} from '../types/greeting';
import { requestAiTranslation } from '../utils/api';
import { greetingAudio } from '../utils/audio';
import { processUploadedPhoto } from '../utils/image';
import { loadFavoriteTemplateIds, toggleFavoriteTemplateId } from '../utils/share';

interface CustomizerPanelProps {
  card: GreetingCardData;
  onChange: (patch: Partial<GreetingCardData>) => void;
  onApplyPreset: (presetId: string) => void;
}

type TabId = 'message' | 'style' | 'motion' | 'artwork';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'message', label: 'Message', icon: <Type className="h-4 w-4" /> },
  { id: 'style', label: 'Theme', icon: <Palette className="h-4 w-4" /> },
  { id: 'motion', label: 'Reveals', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'artwork', label: 'Art & Seal', icon: <Stamp className="h-4 w-4" /> },
];

const inputClass =
  'w-full rounded-xl border border-white/12 bg-[#0b1211]/90 px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-300/75 focus:outline-none';

export const CustomizerPanel: React.FC<CustomizerPanelProps> = ({
  card,
  onChange,
  onApplyPreset,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('message');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [favoriteTemplates, setFavoriteTemplates] = useState<string[]>(() =>
    loadFavoriteTemplateIds()
  );
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [translateStatus, setTranslateStatus] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const ui = UI_TRANSLATIONS[card.language] ?? UI_TRANSLATIONS.en;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setIsProcessingPhoto(true);
    try {
      const processed = await processUploadedPhoto(file);
      onChange({ photoDataUrl: processed.dataUrl });
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      setIsProcessingPhoto(false);
      e.target.value = '';
    }
  };

  const handleThemeSelect = (themeId: ThemeId) => {
    const t = THEMES[themeId];
    onChange({
      theme: themeId,
      useCustomColors: false,
      envelopeColor: t.defaultEnvelope,
      sealColor: t.defaultSeal,
    });
  };

  const applyVerifiedLanguageGreeting = (lang: LanguageCode, audience: AudienceId) => {
    const verified = VERIFIED_CHRISTMAS_GREETINGS[lang]?.[audience];
    if (!verified) return;
    onChange({
      language: lang,
      audience,
      translationSource: 'verified',
      badgeText: verified.badgeText,
      title: verified.title,
      message: verified.message,
      postscript: verified.postscript,
      dateLabel: verified.dateLabel,
    });
    const langName = SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.name ?? lang;
    setTranslateStatus(`Applied verified ${langName} greeting for ${audience}.`);
  };

  const handleLanguageChange = (nextLang: LanguageCode) => {
    applyVerifiedLanguageGreeting(nextLang, card.audience);
  };

  const handleAudienceChange = (nextAudience: AudienceId) => {
    applyVerifiedLanguageGreeting(card.language, nextAudience);
  };

  const handleAiTranslate = async () => {
    if (card.language === 'en') {
      setTranslateStatus('Select Twi, Ga, Ewe, or Dagbani to translate your message.');
      return;
    }
    setIsTranslating(true);
    setTranslateStatus(null);
    try {
      const res = await requestAiTranslation(card.message, 'en', card.language);
      onChange({
        message: res.translatedText,
        translationSource: 'ai',
      });
      setTranslateStatus('AI translation generated — please review spelling & accents before sharing.');
    } catch (err) {
      setTranslateStatus(
        err instanceof Error
          ? err.message
          : 'Live translation service unavailable. Verified built-in templates remain ready above.'
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const handleToggleFavoriteTemplate = (presetId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteTemplates(toggleFavoriteTemplateId(presetId));
  };

  const visiblePresets = showFavoritesOnly
    ? TEMPLATE_PRESETS.filter((p) => favoriteTemplates.includes(p.id))
    : TEMPLATE_PRESETS;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[26px] border border-white/10 bg-[#121c1a]/95 text-stone-100 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-md">
      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1 border-b border-white/10 bg-[#0d1514]/80 p-2">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-xs font-semibold transition sm:flex-row sm:gap-1.5 ${
                active
                  ? 'bg-amber-300 text-stone-950 shadow-sm'
                  : 'text-stone-400 hover:bg-white/[0.06] hover:text-stone-100'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Panel Content */}
      <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
        {activeTab === 'message' && (
          <>
            {/* Language & Audience Selector */}
            <div className="rounded-2xl border border-amber-300/20 bg-[#0d1514]/90 p-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-200/85">
                  <Languages className="h-3.5 w-3.5" />
                  {ui.languageLabel} &amp; {ui.audienceLabel}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    card.translationSource === 'verified'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : card.translationSource === 'ai'
                        ? 'bg-amber-500/20 text-amber-200'
                        : 'bg-white/10 text-stone-300'
                  }`}
                >
                  {card.translationSource === 'verified'
                    ? ui.verifiedBadge
                    : card.translationSource === 'ai'
                      ? ui.aiBadge
                      : ui.customBadge}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  aria-label="Greeting language"
                  value={card.language}
                  onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
                  className={inputClass}
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="bg-[#121c1a]">
                      {l.name} — {l.nativeName}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Greeting audience"
                  value={card.audience}
                  onChange={(e) => handleAudienceChange(e.target.value as AudienceId)}
                  className={inputClass}
                >
                  {AUDIENCES.map((aud) => (
                    <option key={aud.id} value={aud.id} className="bg-[#121c1a]">
                      For {aud.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => applyVerifiedLanguageGreeting(card.language, card.audience)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-stone-100 hover:bg-white/[0.12]"
                >
                  <Globe className="h-3 w-3 text-emerald-300" />
                  Load Verified Wish
                </button>
                {card.language !== 'en' && (
                  <button
                    type="button"
                    disabled={isTranslating}
                    onClick={handleAiTranslate}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-300/20 disabled:opacity-50"
                  >
                    <Sparkles className="h-3 w-3" />
                    {isTranslating ? 'Translating...' : 'AI Translate Custom Text'}
                  </button>
                )}
              </div>
              {translateStatus && (
                <p className="mt-2 text-[11px] leading-snug text-stone-300">{translateStatus}</p>
              )}
            </div>

            {/* Quick Occasion Preset Strip */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                  <LayoutTemplate className="h-3.5 w-3.5" />
                  Curated Templates
                </label>
                <button
                  type="button"
                  onClick={() => setShowFavoritesOnly((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
                    showFavoritesOnly
                      ? 'bg-amber-300 text-stone-950'
                      : 'bg-white/5 text-stone-400 hover:text-stone-100'
                  }`}
                >
                  <Star className="h-3 w-3" />
                  Favorites ({favoriteTemplates.length})
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {visiblePresets.length === 0 ? (
                  <p className="col-span-2 rounded-xl border border-dashed border-white/15 p-3 text-center text-xs text-stone-400">
                    Click the star icon on any template to save it to Favorites.
                  </p>
                ) : (
                  visiblePresets.map((preset) => {
                    const selected =
                      card.occasion === preset.occasion && card.theme === preset.data.theme;
                    const occ = OCCASIONS.find((o) => o.id === preset.occasion);
                    const isFav = favoriteTemplates.includes(preset.id);
                    return (
                      <div
                        key={preset.id}
                        className={`relative flex items-start gap-2 rounded-xl border p-2.5 text-left transition ${
                          selected
                            ? 'border-amber-300/80 bg-amber-300/15 text-amber-50 ring-1 ring-amber-300/50'
                            : 'border-white/10 bg-white/[0.03] text-stone-200 hover:border-white/25 hover:bg-white/[0.07]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onApplyPreset(preset.id)}
                          className="flex min-w-0 flex-1 items-start gap-2 text-left"
                        >
                          <span className="text-base leading-none">{occ?.emoji ?? '✨'}</span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold">{preset.name}</div>
                            <div className="truncate text-[11px] text-stone-400">{occ?.label}</div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleToggleFavoriteTemplate(preset.id, e)}
                          aria-label={isFav ? 'Remove template from favorites' : 'Save template to favorites'}
                          className="shrink-0 rounded p-0.5 text-stone-400 hover:text-amber-300"
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              isFav ? 'fill-amber-300 text-amber-300' : ''
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Occasion selector */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="occ-select" className="mb-1 block text-xs font-semibold text-stone-300">
                  Occasion
                </label>
                <select
                  id="occ-select"
                  value={card.occasion}
                  onChange={(e) => onChange({ occasion: e.target.value as OccasionId })}
                  className={inputClass}
                >
                  {OCCASIONS.map((o) => (
                    <option key={o.id} value={o.id} className="bg-[#121c1a] text-stone-100">
                      {o.emoji} {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="badge-input" className="mb-1 block text-xs font-semibold text-stone-300">
                  Top Badge
                </label>
                <input
                  id="badge-input"
                  type="text"
                  maxLength={40}
                  value={card.badgeText}
                  onChange={(e) => onChange({ badgeText: e.target.value })}
                  placeholder="Merry Christmas"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="recipient-input" className="mb-1 block text-xs font-semibold text-stone-300">
                  {ui.recipientLabel}
                </label>
                <input
                  id="recipient-input"
                  type="text"
                  maxLength={80}
                  value={card.recipientName}
                  onChange={(e) => onChange({ recipientName: e.target.value })}
                  placeholder="Dearest Friend"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="date-input" className="mb-1 block text-xs font-semibold text-stone-300">
                  Date / Label
                </label>
                <input
                  id="date-input"
                  type="text"
                  maxLength={40}
                  value={card.dateLabel}
                  onChange={(e) => onChange({ dateLabel: e.target.value })}
                  placeholder="Christmas 2026"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="title-input" className="mb-1 block text-xs font-semibold text-stone-300">
                {ui.headlineLabel}
              </label>
              <input
                id="title-input"
                type="text"
                maxLength={140}
                value={card.title}
                onChange={(e) =>
                  onChange({
                    title: e.target.value,
                    translationSource: card.language === 'en' ? card.translationSource : 'custom',
                  })
                }
                placeholder="Wishing You Warmth & Wonder"
                className={inputClass}
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="message-input" className="text-xs font-semibold text-stone-300">
                  {ui.messageLabel}
                </label>
                <span className="text-[11px] text-stone-500">{card.message.length}/1200</span>
              </div>
              <textarea
                id="message-input"
                rows={4}
                maxLength={1200}
                value={card.message}
                onChange={(e) =>
                  onChange({
                    message: e.target.value,
                    translationSource: card.language === 'en' ? card.translationSource : 'custom',
                  })
                }
                placeholder="Write something heartfelt..."
                className={`${inputClass} resize-y leading-relaxed`}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sender-input" className="mb-1 block text-xs font-semibold text-stone-300">
                  {ui.senderLabel}
                </label>
                <input
                  id="sender-input"
                  type="text"
                  maxLength={80}
                  value={card.senderName}
                  onChange={(e) => onChange({ senderName: e.target.value })}
                  placeholder="With love, Elena"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ps-input" className="mb-1 block text-xs font-semibold text-stone-300">
                  Postscript (Optional)
                </label>
                <input
                  id="ps-input"
                  type="text"
                  maxLength={140}
                  value={card.postscript}
                  onChange={(e) => onChange({ postscript: e.target.value })}
                  placeholder="P.S. Can't wait to catch up!"
                  className={inputClass}
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'style' && (
          <>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                Color Themes
              </label>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(THEMES).map((t) => {
                  const active = !card.useCustomColors && card.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleThemeSelect(t.id)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-amber-300/80 bg-amber-300/15 text-amber-50 ring-1 ring-amber-300/50'
                          : 'border-white/10 bg-white/[0.03] text-stone-200 hover:border-white/25 hover:bg-white/[0.07]'
                      }`}
                    >
                      <span
                        className="h-8 w-8 shrink-0 rounded-lg border border-white/20 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${t.cardBg} 55%, ${t.accent} 55%)`,
                        }}
                      />
                      <span className="truncate text-xs font-semibold">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Color Overrides */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1514]/80 p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-stone-100">Custom Palette</div>
                  <div className="text-[11px] text-stone-400">Fine-tune card ink &amp; paper</div>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-200">
                  <input
                    type="checkbox"
                    checked={card.useCustomColors}
                    onChange={(e) => onChange({ useCustomColors: e.target.checked })}
                    className="h-4 w-4 rounded border-white/20 bg-[#0b1211] text-amber-300 focus:ring-amber-300"
                  />
                  Enable
                </label>
              </div>
              {card.useCustomColors && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {(
                    [
                      ['bg', 'Card'],
                      ['surface', 'Mat'],
                      ['accent', 'Accent'],
                      ['text', 'Ink'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex flex-col items-center gap-1 text-[11px] text-stone-400"
                    >
                      <input
                        type="color"
                        value={card.customColors[key]}
                        onChange={(e) =>
                          onChange({
                            customColors: { ...card.customColors, [key]: e.target.value },
                          })
                        }
                        className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-[#0b1211] p-0.5"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Typography */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                Typography Pairing
              </label>
              <div className="grid grid-cols-2 gap-2">
                {FONT_PAIRS.map((fp) => (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => onChange({ fontPair: fp.id })}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      card.fontPair === fp.id
                        ? 'border-amber-300/80 bg-amber-300 text-stone-950'
                        : 'border-white/10 bg-white/[0.03] text-stone-200 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className={`text-base ${fp.previewClass}`}>Warm Wishes</div>
                    <div className="text-[11px] opacity-75">{fp.name}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Foil & Texture & Alignment */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                  Foil Trim
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FOIL_STYLES.map((foil) => (
                    <button
                      key={foil.id}
                      type="button"
                      onClick={() => onChange({ foil: foil.id })}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        card.foil === foil.id
                          ? 'border-amber-300/80 bg-amber-300 text-stone-950'
                          : 'border-white/12 bg-white/[0.04] text-stone-200 hover:bg-white/[0.09]'
                      }`}
                    >
                      {foil.id !== 'none' && (
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-black/30"
                          style={{ backgroundColor: foil.color }}
                        />
                      )}
                      {foil.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                  Paper &amp; Align
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(['grain', 'linen', 'smooth'] as TextureId[]).map((tex) => (
                    <button
                      key={tex}
                      type="button"
                      onClick={() => onChange({ texture: tex })}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium capitalize transition ${
                        card.texture === tex
                          ? 'border-amber-300/80 bg-amber-300 text-stone-950'
                          : 'border-white/12 bg-white/[0.04] text-stone-200 hover:bg-white/[0.09]'
                      }`}
                    >
                      {tex}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex gap-1.5">
                  {(['center', 'left'] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => onChange({ alignment: al })}
                      className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium capitalize transition ${
                        card.alignment === al
                          ? 'border-amber-300/80 bg-amber-300 text-stone-950'
                          : 'border-white/12 bg-white/[0.04] text-stone-200 hover:bg-white/[0.09]'
                      }`}
                    >
                      {al} Align
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'motion' && (
          <>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                Interactive Reveal Experience (6 Styles)
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {REVEAL_STYLES.map((ent) => (
                  <button
                    key={ent.id}
                    type="button"
                    onClick={() => onChange({ entrance: ent.id })}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      card.entrance === ent.id
                        ? 'border-amber-300/80 bg-amber-300 text-stone-950'
                        : 'border-white/10 bg-white/[0.03] text-stone-200 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{ent.label}</div>
                    <div className="mt-0.5 text-[10px] opacity-75">{ent.shortDesc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0d1514]/80 px-3.5 py-3">
              <div className="flex items-center gap-2.5">
                <Lightbulb className="h-4 w-4 text-amber-300" />
                <div>
                  <div className="text-xs font-semibold text-stone-100">Christmas Lights Garland</div>
                  <div className="text-[11px] text-stone-400">Warm glowing bulbs across top of stage</div>
                </div>
              </div>
              <input
                type="checkbox"
                aria-label="Toggle Christmas lights garland"
                checked={card.showLights}
                onChange={(e) => onChange({ showLights: e.target.checked })}
                className="h-4 w-4 rounded border-white/20 bg-[#0b1211] text-amber-300"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                Ambient Particle Animation
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PARTICLE_EFFECTS.map((fx) => (
                  <button
                    key={fx.id}
                    type="button"
                    onClick={() => onChange({ particleEffect: fx.id })}
                    className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      card.particleEffect === fx.id
                        ? 'border-amber-300/80 bg-amber-300 text-stone-950'
                        : 'border-white/10 bg-white/[0.03] text-stone-200 hover:bg-white/[0.07]'
                    }`}
                  >
                    {fx.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                Animation Intensity
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['gentle', 'balanced', 'festive'] as EffectIntensity[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onChange({ intensity: lvl })}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition ${
                      card.intensity === lvl
                        ? 'border-amber-300/80 bg-amber-300 text-stone-950'
                        : 'border-white/10 bg-white/[0.03] text-stone-200 hover:bg-white/[0.07]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                <Volume2 className="h-3.5 w-3.5" />
                Opening Chime Melody
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {MELODIES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onChange({ melody: m.id });
                      if (m.id !== 'none') {
                        greetingAudio.play(m.id);
                      } else {
                        greetingAudio.stop();
                      }
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                      card.melody === m.id
                        ? 'border-amber-300/80 bg-amber-300 text-stone-950'
                        : 'border-white/10 bg-white/[0.03] text-stone-200 hover:bg-white/[0.07]'
                    }`}
                  >
                    <span>{m.label}</span>
                    {m.id !== 'none' && <Volume2 className="h-3.5 w-3.5 opacity-75" />}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'artwork' && (
          <>
            {/* Custom Photo Upload */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1514]/80 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-stone-100">Custom Photo Frame</div>
                  <div className="text-[11px] text-stone-400">
                    Processed locally in your browser
                  </div>
                </div>
                {card.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => onChange({ photoDataUrl: undefined })}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 bg-red-500/15 px-2.5 py-1 text-xs font-medium text-red-200 hover:bg-red-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />

              <button
                type="button"
                disabled={isProcessingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/[0.04] px-4 py-3 text-xs font-semibold text-stone-100 transition hover:border-amber-300/60 hover:bg-white/[0.08] disabled:opacity-50"
              >
                <ImagePlus className="h-4 w-4 text-amber-300" />
                {isProcessingPhoto
                  ? 'Optimizing photo...'
                  : card.photoDataUrl
                    ? 'Replace Photo'
                    : 'Upload Photo (PNG, JPG, WebP)'}
              </button>
              {photoError && <p className="mt-2 text-xs text-red-300">{photoError}</p>}
            </div>

            {/* Emblem picker */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                Illustration Emblem {card.photoDataUrl ? '(Shown when photo removed)' : ''}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {EMBLEMS.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => onChange({ emblem: em.id })}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      card.emblem === em.id
                        ? 'border-amber-300/80 bg-amber-300 text-stone-950'
                        : 'border-white/10 bg-white/[0.03] text-stone-200 hover:bg-white/[0.07]'
                    }`}
                  >
                    {em.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Wax Seal & Envelope */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1514]/80 p-3.5">
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                Gift / Envelope &amp; Wax Seal
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="seal-initials" className="mb-1 block text-xs font-medium text-stone-300">
                    Monogram
                  </label>
                  <input
                    id="seal-initials"
                    type="text"
                    maxLength={3}
                    value={card.sealInitials}
                    onChange={(e) => onChange({ sealInitials: e.target.value.toUpperCase() })}
                    placeholder="M"
                    className="w-full rounded-xl border border-white/12 bg-[#0b1211] px-3 py-2 text-center text-sm font-bold uppercase text-stone-100 focus:border-amber-300/75 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="seal-color" className="mb-1 block text-xs font-medium text-stone-300">
                    Wax / Lid
                  </label>
                  <input
                    id="seal-color"
                    type="color"
                    value={card.sealColor}
                    onChange={(e) => onChange({ sealColor: e.target.value })}
                    className="h-9 w-full cursor-pointer rounded-xl border border-white/15 bg-[#0b1211] p-0.5"
                  />
                </div>
                <div>
                  <label htmlFor="env-color" className="mb-1 block text-xs font-medium text-stone-300">
                    Wrap / Cover
                  </label>
                  <input
                    id="env-color"
                    type="color"
                    value={card.envelopeColor}
                    onChange={(e) => onChange({ envelopeColor: e.target.value })}
                    className="h-9 w-full cursor-pointer rounded-xl border border-white/15 bg-[#0b1211] p-0.5"
                  />
                </div>
              </div>
            </div>

            {/* Collection & Library Tag */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1514]/80 p-3.5">
              <label htmlFor="collection-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-amber-200/75">
                Library Collection / Category
              </label>
              <input
                id="collection-input"
                type="text"
                maxLength={40}
                value={card.collection}
                onChange={(e) => onChange({ collection: e.target.value })}
                placeholder="Christmas 2026"
                className={inputClass}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
