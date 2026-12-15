import React, { useCallback, useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  FolderHeart,
  Lock,
  Mail,
  Printer,
  Redo2,
  Share2,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { CustomizerPanel } from './components/CustomizerPanel';
import { EnvelopeStage } from './components/EnvelopeStage';
import { GalleryDrawer } from './components/GalleryDrawer';
import { RecipientCloudPanel } from './components/RecipientCloudPanel';
import { ShareModal } from './components/ShareModal';
import {
  createDefaultGreeting,
  createGreetingFromPreset,
  generateCardId,
  TEMPLATE_PRESETS,
} from './data/presets';
import { SUPPORTED_LANGUAGES, UI_TRANSLATIONS } from './data/translations';
import type { GreetingCardData, GroupContribution, LanguageCode } from './types/greeting';
import { fetchCloudGreeting, type CloudGreetingResponse } from './utils/api';
import { trackEvent, trackPageView } from './utils/analytics';
import { exportCardAsPng } from './utils/export';
import {
  buildShareUrl,
  decodeGreetingToken,
  deleteCardFromGallery,
  extractTokenFromLocation,
  loadDraftFromStorage,
  loadSavedCards,
  saveCardToGallery,
  saveDraftToStorage,
  toggleCardFavoriteInGallery,
} from './utils/share';

type AppMode = 'studio' | 'recipient';
type MobilePane = 'edit' | 'preview';

const MAX_UNDO_HISTORY = 30;

export function App(): React.ReactElement {
  const [initialLocation] = useState(() => {
    if (typeof window === 'undefined') {
      return {
        card: createDefaultGreeting(),
        mode: 'studio' as AppMode,
        badLink: false,
        cloudSlug: null as string | null,
        contribute: false,
      };
    }
    const { token, slug, contribute, mode } = extractTokenFromLocation(
      window.location.hash,
      window.location.search,
      window.location.pathname
    );
    if (slug) {
      return {
        card: createDefaultGreeting(),
        mode: 'recipient' as AppMode,
        badLink: false,
        cloudSlug: slug,
        contribute,
      };
    }
    if (token) {
      const decoded = decodeGreetingToken(token);
      if (decoded) {
        return {
          card: decoded,
          mode: mode === 'edit' ? ('studio' as AppMode) : ('recipient' as AppMode),
          badLink: false,
          cloudSlug: null,
          contribute: false,
        };
      }
      return {
        card: loadDraftFromStorage() ?? createDefaultGreeting(),
        mode: 'studio' as AppMode,
        badLink: true,
        cloudSlug: null,
        contribute: false,
      };
    }
    return {
      card: loadDraftFromStorage() ?? createDefaultGreeting(),
      mode: 'studio' as AppMode,
      badLink: false,
      cloudSlug: null,
      contribute: false,
    };
  });

  const [card, setCard] = useState<GreetingCardData>(initialLocation.card);
  const [undoStack, setUndoStack] = useState<GreetingCardData[]>([]);
  const [redoStack, setRedoStack] = useState<GreetingCardData[]>([]);
  const [appMode, setAppMode] = useState<AppMode>(initialLocation.mode);
  const [mobilePane, setMobilePane] = useState<MobilePane>('edit');
  const [previewSealed, setPreviewSealed] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [savedCards, setSavedCards] = useState<GreetingCardData[]>(() => loadSavedCards());
  const [toast, setToast] = useState<string | null>(
    initialLocation.badLink ? 'That greeting link was incomplete—started the studio for you.' : null
  );

  // Cloud recipient state (/g/:slug)
  const [activeCloudSlug, setActiveCloudSlug] = useState<string | null>(initialLocation.cloudSlug);
  const [cloudMeta, setCloudMeta] = useState<CloudGreetingResponse['settings'] | null>(null);
  const [contributions, setContributions] = useState<GroupContribution[]>([]);
  const [cloudLoading, setCloudLoading] = useState(Boolean(initialLocation.cloudSlug));
  const [passcodeRequired, setPasscodeRequired] = useState(false);
  const [passcodeEntry, setPasscodeEntry] = useState('');
  const [cloudLoadError, setCloudLoadError] = useState<string | null>(null);

  const ui = UI_TRANSLATIONS[card.language] ?? UI_TRANSLATIONS.en;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const loadCloudCard = useCallback(async (slug: string, passcode?: string) => {
    setCloudLoading(true);
    setCloudLoadError(null);
    try {
      const res = await fetchCloudGreeting(slug, passcode);
      setCard(res.card);
      setCloudMeta(res.settings);
      setContributions(res.contributions);
      setPasscodeRequired(false);
    } catch (err) {
      const typed = err as Error & { requiresPasscode?: boolean };
      if (typed.requiresPasscode) {
        setPasscodeRequired(true);
      } else {
        setCloudLoadError(typed.message || 'Could not load this greeting.');
      }
    } finally {
      setCloudLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeCloudSlug) {
      void loadCloudCard(activeCloudSlug);
    }
  }, [activeCloudSlug, loadCloudCard]);

  // Autosave active studio draft locally
  useEffect(() => {
    if (appMode === 'studio') {
      saveDraftToStorage(card);
    }
  }, [card, appMode]);

  useEffect(() => {
    trackPageView(appMode);
  }, [appMode]);

  // Hashchange listener
  useEffect(() => {
    const onHashChange = () => {
      const { token, mode } = extractTokenFromLocation(
        window.location.hash,
        window.location.search,
        window.location.pathname
      );
      if (!token) return;
      const decoded = decodeGreetingToken(token);
      if (decoded) {
        setActiveCloudSlug(null);
        setCard(decoded);
        setAppMode(mode === 'edit' ? 'studio' : 'recipient');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const applyCardChange = useCallback((updater: (prev: GreetingCardData) => GreetingCardData) => {
    setCard((prev) => {
      const next = updater(prev);
      setUndoStack((hist) => [...hist.slice(-(MAX_UNDO_HISTORY - 1)), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((hist) => {
      if (hist.length === 0) return hist;
      const previous = hist[hist.length - 1];
      setRedoStack((r) => [card, ...r.slice(0, MAX_UNDO_HISTORY - 1)]);
      setCard(previous);
      return hist.slice(0, -1);
    });
  }, [card]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const [nextCard, ...rest] = r;
      setUndoStack((hist) => [...hist.slice(-(MAX_UNDO_HISTORY - 1)), card]);
      setCard(nextCard);
      return rest;
    });
  }, [card]);

  // Keyboard shortcuts Ctrl+Z / Ctrl+Shift+Z
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (appMode !== 'studio') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appMode, handleRedo, handleUndo]);

  const handleCardPatch = (patch: Partial<GreetingCardData>) => {
    applyCardChange((prev) => ({
      ...prev,
      ...patch,
      updatedAt: Date.now(),
    }));
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = TEMPLATE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    applyCardChange((prev) => ({
      ...createGreetingFromPreset(preset),
      id: prev.id,
      recipientName: prev.recipientName,
      senderName: prev.senderName,
    }));
    trackEvent('template_applied', { preset_id: presetId, occasion: preset.occasion });
    showToast(`Applied "${preset.name}" template`);
  };

  const handleSaveToGallery = () => {
    const next = saveCardToGallery(card);
    setSavedCards(next);
    showToast('Saved to Greeting Library');
  };

  const handleDeleteFromGallery = (id: string) => {
    const next = deleteCardFromGallery(id);
    setSavedCards(next);
  };

  const handleToggleFavoriteCard = (id: string) => {
    setSavedCards(toggleCardFavoriteInGallery(id));
  };

  const handleDuplicateFromGallery = (source: GreetingCardData) => {
    applyCardChange(() => ({
      ...structuredClone(source),
      id: generateCardId(),
      cloudSlug: undefined,
      updatedAt: Date.now(),
    }));
    setAppMode('studio');
    setPreviewSealed(false);
    showToast('Created editable copy from saved design');
  };

  const handleNewCard = () => {
    const fresh = createDefaultGreeting();
    setActiveCloudSlug(null);
    setCloudMeta(null);
    setContributions([]);
    setCard(fresh);
    setUndoStack([]);
    setRedoStack([]);
    setPreviewSealed(false);
    setAppMode('studio');
    const baseUrl = import.meta.env.BASE_URL || '/';
    if (window.location.hash || window.location.pathname !== baseUrl) {
      window.history.replaceState(null, '', baseUrl);
    }
    showToast('Started a fresh card');
  };

  const handleQuickCopyLink = async () => {
    const url = card.cloudSlug
      ? `${window.location.origin}/g/${card.cloudSlug}`
      : buildShareUrl(card).url;
    try {
      await navigator.clipboard.writeText(url);
      trackEvent('share_clicked', { channel: 'copy_link' });
      showToast('Share link copied to clipboard!');
    } catch {
      setIsShareOpen(true);
    }
  };

  const handleQuickPng = async () => {
    try {
      await exportCardAsPng(card);
      trackEvent('export_downloaded', { format: 'png' });
      showToast('Downloaded high-res PNG!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'PNG download failed.');
    }
  };

  const handleRemixInStudio = () => {
    setActiveCloudSlug(null);
    setCloudMeta(null);
    setContributions([]);
    setCard((prev) => ({
      ...prev,
      id: generateCardId(),
      cloudSlug: undefined,
      updatedAt: Date.now(),
    }));
    setAppMode('studio');
    setPreviewSealed(false);
    const baseUrl = import.meta.env.BASE_URL || '/';
    if (window.location.hash || window.location.pathname !== baseUrl) {
      window.history.replaceState(null, '', baseUrl);
    }
  };

  return (
    <div className="atelier-bg min-h-screen text-stone-100">
      {/* Global Toast */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-200/40 bg-amber-200 px-4 py-2 text-xs font-semibold text-stone-950 shadow-2xl sm:bottom-6"
        >
          <Check className="h-3.5 w-3.5 text-emerald-800" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-[#0b1211]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setAppMode('studio');
              setPreviewSealed(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-200 to-amber-400 text-stone-950 shadow-[0_0_20px_rgba(245,196,95,0.22)]">
              <Mail className="h-4 w-4" />
            </span>
            <div>
              <span className="font-editorial block text-xl font-bold leading-none tracking-tight text-[#fbf6ec] sm:text-2xl">
                MERRYME
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-[0.2em] text-amber-200/65 sm:block">
                {ui.studioTitle}
              </span>
            </div>
          </button>

          {appMode === 'studio' ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Quick Header Language Selector */}
              <select
                aria-label="Interface and greeting language"
                value={card.language}
                onChange={(e) => handleCardPatch({ language: e.target.value as LanguageCode })}
                className="hidden rounded-xl border border-white/12 bg-white/[0.06] px-2.5 py-2 text-xs font-semibold text-stone-100 focus:outline-none lg:block"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#121c1a]">
                    {l.name}
                  </option>
                ))}
              </select>

              {/* Undo / Redo */}
              <div className="hidden items-center gap-1 sm:flex">
                <button
                  type="button"
                  disabled={undoStack.length === 0}
                  onClick={handleUndo}
                  title="Undo (Ctrl+Z)"
                  aria-label="Undo"
                  className="rounded-xl border border-white/12 bg-white/[0.06] p-2 text-stone-100 transition hover:bg-white/[0.12] disabled:opacity-35"
                >
                  <Undo2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={redoStack.length === 0}
                  onClick={handleRedo}
                  title="Redo (Ctrl+Shift+Z)"
                  aria-label="Redo"
                  className="rounded-xl border border-white/12 bg-white/[0.06] p-2 text-stone-100 transition hover:bg-white/[0.12] disabled:opacity-35"
                >
                  <Redo2 className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveToGallery}
                className="hidden items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-stone-100 transition hover:bg-white/[0.12] md:inline-flex"
              >
                <BookmarkPlus className="h-4 w-4 text-amber-300" />
                {ui.saveCard}
              </button>

              <button
                type="button"
                onClick={() => setIsGalleryOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-stone-100 transition hover:bg-white/[0.12]"
              >
                <FolderHeart className="h-4 w-4 text-amber-300" />
                <span className="hidden sm:inline">{ui.myCards}</span>
                {savedCards.length > 0 && (
                  <span className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-stone-950">
                    {savedCards.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreviewSealed((v) => !v);
                  setMobilePane('preview');
                }}
                className={`hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:inline-flex ${
                  previewSealed
                    ? 'border-amber-300/70 bg-amber-300/20 text-amber-100'
                    : 'border-white/12 bg-white/[0.06] text-stone-100 hover:bg-white/[0.12]'
                }`}
              >
                <Eye className="h-4 w-4 text-amber-300" />
                <span>{previewSealed ? 'Editing View' : 'Test Reveal'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsShareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-2 text-xs font-bold text-stone-950 shadow-lg shadow-black/25 transition hover:bg-amber-200 sm:px-4"
              >
                <Share2 className="h-4 w-4" />
                <span>{ui.shareExport}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleQuickPng}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-stone-100 hover:bg-white/[0.12]"
              >
                <Download className="h-4 w-4 text-amber-300" />
                <span className="hidden sm:inline">Save PNG</span>
              </button>
              <button
                type="button"
                onClick={() => setIsShareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-stone-100 hover:bg-white/[0.12]"
              >
                <Share2 className="h-4 w-4 text-amber-300" />
                <span className="hidden sm:inline">Share</span>
              </button>
              <button
                type="button"
                onClick={handleRemixInStudio}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-200"
              >
                <Edit3 className="h-4 w-4" />
                <span>{ui.createYourOwn}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      {appMode === 'recipient' ? (
        <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
          {cloudLoading ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[28px] border border-white/10 bg-[#121c1a]/80 p-8 text-center">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-amber-300 border-t-transparent" />
              <p className="mt-4 text-sm text-stone-300">Unwrapping your greeting...</p>
            </div>
          ) : passcodeRequired && activeCloudSlug ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void loadCloudCard(activeCloudSlug, passcodeEntry);
              }}
              className="mx-auto max-w-md rounded-[28px] border border-white/12 bg-[#121c1a] p-7 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-300/15 text-amber-300">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="font-editorial mt-3 text-2xl font-semibold text-[#fbf6ec]">
                Private Greeting
              </h2>
              <p className="mt-1 text-xs text-stone-400">
                Enter the passcode shared by the sender to view this card.
              </p>
              <input
                type="password"
                required
                value={passcodeEntry}
                onChange={(e) => setPasscodeEntry(e.target.value)}
                placeholder="Enter passcode"
                className="mt-4 w-full rounded-xl border border-white/12 bg-[#0b1211] px-3 py-2.5 text-center text-sm text-stone-100 focus:border-amber-300/70 focus:outline-none"
              />
              <button
                type="submit"
                className="mt-3 w-full rounded-xl bg-amber-300 py-2.5 text-xs font-bold text-stone-950 hover:bg-amber-200"
              >
                Unlock Greeting
              </button>
            </form>
          ) : cloudLoadError ? (
            <div className="mx-auto max-w-md rounded-[28px] border border-red-400/25 bg-[#121c1a] p-7 text-center">
              <p className="text-sm font-semibold text-red-200">{cloudLoadError}</p>
              <button
                type="button"
                onClick={handleNewCard}
                className="mt-4 rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-stone-950"
              >
                Create a New Greeting
              </button>
            </div>
          ) : (
            <>
              <EnvelopeStage
                card={card}
                contributions={contributions}
                startSealed
                showCreateCta
                onCreateOwn={handleNewCard}
                onShare={() => setIsShareOpen(true)}
              />

              {activeCloudSlug && cloudMeta && (
                <RecipientCloudPanel
                  slug={activeCloudSlug}
                  language={card.language}
                  groupEnabled={cloudMeta.groupEnabled}
                  groupLocked={cloudMeta.groupLocked}
                  defaultOpenContrib={initialLocation.contribute}
                  onContributionAdded={() => void loadCloudCard(activeCloudSlug, passcodeEntry)}
                />
              )}

              <div className="no-print mt-6 flex flex-wrap items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={handleRemixInStudio}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 font-semibold text-stone-100 transition hover:bg-white/[0.14]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Reply or Customize This Card
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 font-semibold text-stone-100 transition hover:bg-white/[0.14]"
                >
                  <Printer className="h-3.5 w-3.5 text-amber-300" />
                  Print Card
                </button>
              </div>
            </>
          )}
        </main>
      ) : (
        <main className="mx-auto max-w-7xl px-4 pb-24 pt-4 sm:px-6 sm:pb-10 sm:pt-6">
          {/* Mobile Pane Switcher */}
          <div className="no-print mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-[#121c1a]/90 p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePane('edit')}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                mobilePane === 'edit'
                  ? 'bg-amber-300 text-stone-950 shadow-sm'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              {ui.customizeTab}
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                mobilePane === 'preview'
                  ? 'bg-amber-300 text-stone-950 shadow-sm'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              {ui.previewTab}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left Studio Editor */}
            <section
              className={`no-print lg:col-span-5 ${
                mobilePane === 'edit' ? 'block' : 'hidden lg:block'
              }`}
              aria-label="Greeting Card Customizer"
            >
              <div className="lg:max-h-[calc(100vh-110px)]">
                <CustomizerPanel
                  card={card}
                  onChange={handleCardPatch}
                  onApplyPreset={handleApplyPreset}
                />
              </div>
            </section>

            {/* Right Live Stage */}
            <section
              className={`lg:sticky lg:top-20 lg:col-span-7 ${
                mobilePane === 'preview' ? 'block' : 'hidden lg:block'
              }`}
              aria-label="Live Greeting Preview"
            >
              <div className="rounded-[30px] border border-white/10 bg-black/25 p-1.5 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
                <EnvelopeStage
                  card={card}
                  contributions={contributions}
                  startSealed={previewSealed}
                  onShare={() => setIsShareOpen(true)}
                  onVoiceNoteChange={(voiceNoteDataUrl) =>
                    handleCardPatch({ voiceNoteDataUrl })
                  }
                />
              </div>

              {/* Quick Desktop Action Strip */}
              <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#121c1a]/90 px-4 py-3 shadow-lg backdrop-blur-md">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewSealed((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-stone-200 transition hover:bg-white/[0.11]"
                  >
                    <Eye className="h-3.5 w-3.5 text-amber-300" />
                    {previewSealed ? 'Show Open Card' : 'Test Reveal Experience'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveToGallery}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-stone-200 transition hover:bg-white/[0.11] md:hidden"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-amber-300" />
                    {ui.saveCard}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleQuickCopyLink}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-stone-100 transition hover:bg-white/[0.11]"
                  >
                    <Copy className="h-3.5 w-3.5 text-amber-300" />
                    Copy Link
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickPng}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-stone-100 transition hover:bg-white/[0.11]"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-300" />
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsShareOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-1.5 text-xs font-bold text-stone-950 transition hover:bg-amber-200"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    All Export &amp; Share
                  </button>
                </div>
              </div>
            </section>
          </div>
        </main>
      )}

      {/* Mobile Bottom Quick Bar in Studio */}
      {appMode === 'studio' && (
        <div className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#0d1514]/95 px-3 py-2.5 backdrop-blur-xl lg:hidden">
          <button
            type="button"
            onClick={() => {
              setPreviewSealed((v) => !v);
              setMobilePane('preview');
            }}
            className="flex flex-col items-center gap-0.5 text-[11px] font-semibold text-stone-200"
          >
            <Eye className="h-4 w-4 text-amber-300" />
            <span>{previewSealed ? 'Open Card' : 'Reveal'}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveToGallery}
            className="flex flex-col items-center gap-0.5 text-[11px] font-semibold text-stone-200"
          >
            <BookmarkPlus className="h-4 w-4 text-amber-300" />
            <span>{ui.saveCard}</span>
          </button>
          <button
            type="button"
            onClick={handleQuickPng}
            className="flex flex-col items-center gap-0.5 text-[11px] font-semibold text-stone-200"
          >
            <Download className="h-4 w-4 text-amber-300" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-4 py-2 text-xs font-bold text-stone-950"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share</span>
          </button>
        </div>
      )}

      <ShareModal
        isOpen={isShareOpen}
        card={card}
        onCardUpdate={handleCardPatch}
        onClose={() => setIsShareOpen(false)}
      />
      <GalleryDrawer
        isOpen={isGalleryOpen}
        cards={savedCards}
        currentId={card.id}
        onClose={() => setIsGalleryOpen(false)}
        onSelect={(selected) => {
          applyCardChange(() => selected);
          setPreviewSealed(false);
          setAppMode('studio');
          showToast('Loaded saved card');
        }}
        onDuplicate={handleDuplicateFromGallery}
        onToggleFavorite={handleToggleFavoriteCard}
        onDelete={handleDeleteFromGallery}
        onNewCard={handleNewCard}
      />
    </div>
  );
}

export default App;
