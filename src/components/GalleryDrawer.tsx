import React, { useMemo, useState } from 'react';
import { CopyPlus, FolderHeart, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { THEMES } from '../data/presets';
import type { GreetingCardData } from '../types/greeting';

interface GalleryDrawerProps {
  isOpen: boolean;
  cards: GreetingCardData[];
  currentId: string;
  onClose: () => void;
  onSelect: (card: GreetingCardData) => void;
  onDuplicate: (card: GreetingCardData) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onNewCard: () => void;
}

export const GalleryDrawer: React.FC<GalleryDrawerProps> = ({
  isOpen,
  cards,
  currentId,
  onClose,
  onSelect,
  onDuplicate,
  onToggleFavorite,
  onDelete,
  onNewCard,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCollection, setSelectedCollection] = useState<string>('ALL');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const collections = useMemo(() => {
    const set = new Set<string>();
    for (const c of cards) {
      if (c.collection) set.add(c.collection);
    }
    return ['ALL', ...Array.from(set)];
  }, [cards]);

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((item) => {
      if (favoritesOnly && !item.isFavorite) return false;
      if (selectedCollection !== 'ALL' && item.collection !== selectedCollection) return false;
      if (!q) return true;
      return (
        item.recipientName.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.collection.toLowerCase().includes(q)
      );
    });
  }, [cards, favoritesOnly, selectedCollection, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Greeting Library"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#121c1a] text-stone-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderHeart className="h-5 w-5 text-amber-300" />
            <h2 className="font-editorial text-xl font-semibold text-[#fbf6ec]">
              Greeting Library ({cards.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
            aria-label="Close library"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 border-b border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              onNewCard();
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 py-2.5 text-xs font-bold text-stone-950 transition hover:bg-amber-200"
          >
            <Plus className="h-4 w-4" />
            Start a New Greeting Card
          </button>

          {/* Search + Favorites filter */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by recipient or title..."
                className="w-full rounded-xl border border-white/12 bg-[#0b1211] py-2 pl-8 pr-3 text-xs text-stone-100 placeholder:text-stone-500 focus:border-amber-300/60 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                favoritesOnly
                  ? 'border-amber-300 bg-amber-300 text-stone-950'
                  : 'border-white/12 bg-[#0b1211] text-stone-300 hover:text-white'
              }`}
              title="Filter favorites"
            >
              <Star className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-stone-950' : ''}`} />
            </button>
          </div>

          {/* Collection Pills */}
          {collections.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {collections.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setSelectedCollection(col)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    selectedCollection === col
                      ? 'bg-amber-300 text-stone-950'
                      : 'bg-white/[0.06] text-stone-300 hover:bg-white/[0.12]'
                  }`}
                >
                  {col === 'ALL' ? 'All Collections' : col}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="custom-scrollbar flex-1 space-y-2.5 overflow-y-auto p-5">
          {filteredCards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#0d1514]/70 p-8 text-center">
              <p className="text-sm font-medium text-stone-200">No matching cards found</p>
              <p className="mt-1 text-xs text-stone-400">
                Save greetings from the studio header to organize collections and reuse designs.
              </p>
            </div>
          ) : (
            filteredCards.map((item) => {
              const t = THEMES[item.theme];
              const isCurrent = item.id === currentId;
              const confirmingDelete = confirmDeleteId === item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3 transition ${
                    isCurrent
                      ? 'border-amber-300/75 bg-amber-300/10'
                      : 'border-white/10 bg-[#0d1514] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(item);
                        onClose();
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className="h-12 w-9 shrink-0 rounded-lg border border-white/15 shadow-xs"
                        style={{
                          background: `linear-gradient(145deg, ${t.cardBg}, ${t.accent})`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-stone-100">
                          {item.recipientName || item.title || 'Untitled Greeting'}
                        </div>
                        <div className="truncate text-xs text-stone-400">{item.title}</div>
                        <div className="mt-1 flex items-center gap-2 text-[10px] text-stone-500">
                          <span className="rounded bg-white/5 px-1.5 py-0.5 text-stone-300">
                            {item.collection || 'General'}
                          </span>
                          <span>{new Date(item.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(item.id)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-amber-300"
                        aria-label="Toggle favorite"
                        title="Favorite"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            item.isFavorite ? 'fill-amber-300 text-amber-300' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDuplicate(item);
                          onClose();
                        }}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-stone-100"
                        aria-label="Reuse as new card"
                        title="Reuse design as copy"
                      >
                        <CopyPlus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(confirmingDelete ? null : item.id)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-red-500/15 hover:text-red-300"
                        aria-label="Delete saved card"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Safe Delete Confirmation */}
                  {confirmingDelete && (
                    <div className="mt-2.5 flex items-center justify-between rounded-xl border border-red-400/30 bg-red-500/15 px-3 py-2 text-xs">
                      <span className="text-red-100">Delete this saved card?</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg px-2 py-1 text-stone-300 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(item.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-lg bg-red-500 px-2.5 py-1 font-semibold text-white hover:bg-red-400"
                        >
                          Confirm
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
