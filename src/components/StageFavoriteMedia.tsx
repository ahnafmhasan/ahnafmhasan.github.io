import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  CloudUpload,
  Edit3,
  Expand,
  Mail,
  Palette,
  PlayCircle,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { getMinimalPalette } from '../data/cardThemes';
import { resolveMovieSeriesSubtitle } from '../data/movieMetadata';
import { HOME_NAV_ITEMS } from '../data/seedData';
import { usePortfolio } from '../context/PortfolioContext';
import { CustomSegment, DeckId, DeckSectionFilter, HubId, PortfolioCard } from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { OwnerCardModal } from './OwnerCardModal';
import { WatermarkIndex } from './WatermarkIndex';

interface StageFavoriteMediaProps {
  deckId: 'media-vault' | 'favorite-artworks';
  sectionFilter: DeckSectionFilter | null;
  onBackToHub: () => void;
  onOpenPortfolio: () => void;
  onSelectDeck: (deckId: DeckId, sectionFilter?: DeckSectionFilter) => void;
  onOpenCustomSegment?: (segmentId: string) => void;
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenContact: () => void;
  onOpenCloudinarySettings: () => void;
  onNotify: (msg: string) => void;
}

type ShelfFilter = 'Movies' | 'Books' | 'Video Games';

function isSafeExternalUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return /^https?:\/\//i.test(trimmed);
}

function getSafeExternalUrl(card: PortfolioCard): string {
  if (isSafeExternalUrl(card.externalUrl)) return card.externalUrl.trim();
  if (isSafeExternalUrl(card.imageUrl) && /youtu\.be|youtube\.com/i.test(card.imageUrl)) {
    return card.imageUrl.trim();
  }
  return '';
}

function extractUrlHostLabel(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return rawUrl;
  }
}

function matchesShelfCategory(category: string, filter: ShelfFilter): boolean {
  const lower = category.trim().toLowerCase();
  if (filter === 'Movies') {
    return (
      lower === 'movies' ||
      lower === 'movie' ||
      lower === 'movies and series' ||
      lower === 'movies & series' ||
      lower === 'series'
    );
  }
  if (filter === 'Books') return lower === 'books' || lower === 'book';
  if (filter === 'Video Games') {
    return lower === 'video games' || lower === 'games' || lower === 'game';
  }
  return true;
}

export function StageFavoriteMedia({
  deckId,
  sectionFilter,
  onBackToHub,
  onOpenPortfolio,
  onSelectDeck,
  onOpenCustomSegment,
  onGoHome,
  onOpenHub,
  onOpenContact,
  onOpenCloudinarySettings,
  onNotify,
}: StageFavoriteMediaProps) {
  const {
    cards,
    customSegments,
    isOwner,
    usingFirestoreData,
    duplicateCount,
    updateCard,
    batchUpdateCardSubtitles,
    seedStarterCardsToCloud,
    deduplicateCloudCards,
  } = usePortfolio();

  const viewKind: 'videos' | 'artworks' | 'shelf' =
    deckId === 'favorite-artworks'
      ? sectionFilter === 'Video'
        ? 'videos'
        : 'artworks'
      : 'shelf';

  const [shelfFilter, setShelfFilter] = useState<ShelfFilter>(() => {
    if (sectionFilter === 'Movies' || sectionFilter === 'Books' || sectionFilter === 'Video Games') {
      return sectionFilter;
    }
    return 'Movies';
  });

  useEffect(() => {
    if (deckId === 'media-vault') {
      if (sectionFilter === 'Movies' || sectionFilter === 'Books' || sectionFilter === 'Video Games') {
        setShelfFilter(sectionFilter);
      } else {
        setShelfFilter('Movies');
      }
    }
  }, [deckId, sectionFilter]);

  const pageTone = 'rose';
  const minPalette = getMinimalPalette(pageTone);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<PortfolioCard | null>(null);
  const [seedingCloud, setSeedingCloud] = useState(false);
  const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
  const [savingMovieMeta, setSavingMovieMeta] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomSegment | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHoveredId(null);
    setLightboxId(null);
  }, [deckId, sectionFilter, shelfFilter]);

  useEffect(() => {
    if (!switcherOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSwitcherOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [switcherOpen]);

  const deckCards = useMemo(() => {
    return cards
      .filter((c) => c.deckId === deckId)
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  }, [cards, deckId]);

  const visibleEntries = useMemo(() => {
    if (viewKind === 'videos') {
      return deckCards.filter((c) => {
        const lower = c.category.trim().toLowerCase();
        return lower === 'video' || lower === 'videos';
      });
    }
    if (viewKind === 'artworks') {
      return deckCards.filter((c) => {
        const lower = c.category.trim().toLowerCase();
        return lower !== 'video' && lower !== 'videos';
      });
    }
    return deckCards.filter((c) => matchesShelfCategory(c.category, shelfFilter));
  }, [deckCards, shelfFilter, viewKind]);

  // Lightbox navigation for Artworks
  const lightboxIdx = useMemo(() => {
    if (!lightboxId || viewKind !== 'artworks') return -1;
    return visibleEntries.findIndex((item) => item.id === lightboxId);
  }, [lightboxId, viewKind, visibleEntries]);

  const activeLightboxItem = lightboxIdx >= 0 ? visibleEntries[lightboxIdx] : null;

  useEffect(() => {
    if (!activeLightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxId(null);
      } else if (e.key === 'ArrowRight' && visibleEntries.length > 1) {
        const nextIdx = (lightboxIdx + 1) % visibleEntries.length;
        setLightboxId(visibleEntries[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && visibleEntries.length > 1) {
        const prevIdx = (lightboxIdx - 1 + visibleEntries.length) % visibleEntries.length;
        setLightboxId(visibleEntries[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLightboxItem, lightboxIdx, visibleEntries]);

  const moviesNeedingMeta = useMemo(() => {
    if (viewKind !== 'shelf' || shelfFilter !== 'Movies') return [];
    return visibleEntries
      .map((item) => {
        const resolved = resolveMovieSeriesSubtitle(item.title, item.subtitle);
        if (!resolved || resolved === item.subtitle.trim() || item.isSeededFallback) return null;
        return { id: item.id, subtitle: resolved };
      })
      .filter((entry): entry is { id: string; subtitle: string } => entry !== null);
  }, [shelfFilter, viewKind, visibleEntries]);

  const nextDefaultOrder = deckCards.reduce((max, c) => Math.max(max, c.order), 0) + 1;

  const pageHeading =
    viewKind === 'videos'
      ? 'Favorite Videos'
      : viewKind === 'artworks'
        ? 'Artworks'
        : shelfFilter === 'Movies'
          ? 'Movies and Series'
          : shelfFilter === 'Video Games'
            ? 'Games'
            : shelfFilter;

  const customMediaSegments = useMemo(
    () =>
      customSegments
        .filter((seg) => seg.scope === 'hub-favorite-media')
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title)),
    [customSegments]
  );

  const subtextPageKey =
    viewKind === 'videos'
      ? 'media-videos'
      : viewKind === 'artworks'
        ? 'media-artworks'
        : shelfFilter === 'Movies'
          ? 'media-movies'
          : shelfFilter === 'Books'
            ? 'media-books'
            : 'media-games';

  const pageDescription =
    viewKind === 'videos'
      ? 'Curated video essays, documentaries, and YouTube links with brief notes.'
      : viewKind === 'artworks'
        ? 'A spacious gallery of favorite illustrations, concept pieces, and visual studies with descriptions.'
        : shelfFilter === 'Movies'
          ? 'Favorite films and series with unforgettable cinematography, scores, and brief notes.'
          : shelfFilter === 'Books'
            ? 'Favorite literature, history, philosophy, and design books with brief notes.'
            : 'Favorite video games, worlds, and interactive adventures with brief notes.';

  const minimalWatermark =
    viewKind === 'videos'
      ? 'videos'
      : viewKind === 'artworks'
        ? 'artworks'
        : shelfFilter === 'Movies'
          ? 'movies & series'
          : shelfFilter === 'Books'
            ? 'books'
            : 'games';

  const isTabListView = viewKind === 'videos' || viewKind === 'shelf';

  const addButtonLabel =
    viewKind === 'videos'
      ? 'Add Video'
      : viewKind === 'artworks'
        ? 'Add Artwork'
        : shelfFilter === 'Movies'
          ? 'Add Movie / Series'
          : shelfFilter === 'Books'
            ? 'Add Book'
            : 'Add Game';

  const defaultModalCategory =
    viewKind === 'videos'
      ? 'Video'
      : viewKind === 'artworks'
        ? 'Artwork'
        : shelfFilter;

  const handleSaveMovieMetadata = async () => {
    if (moviesNeedingMeta.length === 0) return;
    setSavingMovieMeta(true);
    try {
      const updated = await batchUpdateCardSubtitles(moviesNeedingMeta);
      onNotify(`Saved directors & years for ${updated} entries`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save directors and years');
    } finally {
      setSavingMovieMeta(false);
    }
  };

  const handleSyncSeedToCloud = async () => {
    setSeedingCloud(true);
    try {
      await seedStarterCardsToCloud();
      onNotify('All starter entries synced to Cloud Firestore');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Cloud sync failed');
    } finally {
      setSeedingCloud(false);
    }
  };

  const handleCleanDuplicates = async () => {
    setCleaningDuplicates(true);
    try {
      const removed = await deduplicateCloudCards();
      onNotify(removed > 0 ? `Cleaned ${removed} duplicate entries` : 'No duplicates found');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not clean duplicates');
    } finally {
      setCleaningDuplicates(false);
    }
  };

  const handleMoveWithinList = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= visibleEntries.length) return;
    const current = visibleEntries[idx];
    const neighbor = visibleEntries[targetIdx];
    if (!current || !neighbor) return;

    setReorderingId(current.id);
    try {
      let nextCurrentOrder = neighbor.order;
      let nextNeighborOrder = current.order;
      if (nextCurrentOrder === nextNeighborOrder) {
        const baseCurrentIdx = deckCards.findIndex((c) => c.id === current.id);
        const baseNeighborIdx = deckCards.findIndex((c) => c.id === neighbor.id);
        nextCurrentOrder = (baseNeighborIdx + 1) * 10;
        nextNeighborOrder = (baseCurrentIdx + 1) * 10;
      }

      const toDraft = (card: PortfolioCard, orderVal: number) => ({
        deckId: card.deckId,
        title: card.title,
        subtitle: card.subtitle,
        category: card.category,
        summary: card.summary,
        details: card.details,
        imageUrl: card.imageUrl,
        galleryImages: card.galleryImages || [],
        tags: card.tags,
        specs: card.specs,
        externalUrl: card.externalUrl,
        externalLabel: card.externalLabel,
        accentTone: card.accentTone,
        order: orderVal,
      });

      await updateCard(current.id, toDraft(current, nextCurrentOrder));
      await updateCard(neighbor.id, toDraft(neighbor, nextNeighborOrder));
      onNotify('Order updated');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not reorder items');
    } finally {
      setReorderingId(null);
    }
  };

  const mediaSubTabs: {
    id: string;
    label: string;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'tab-artworks',
      label: 'Artworks',
      active: viewKind === 'artworks',
      onClick: () => onSelectDeck('favorite-artworks', 'Artwork'),
    },
    {
      id: 'tab-movies',
      label: 'Movies and Series',
      active: viewKind === 'shelf' && shelfFilter === 'Movies',
      onClick: () => onSelectDeck('media-vault', 'Movies'),
    },
    {
      id: 'tab-books',
      label: 'Books',
      active: viewKind === 'shelf' && shelfFilter === 'Books',
      onClick: () => onSelectDeck('media-vault', 'Books'),
    },
    {
      id: 'tab-games',
      label: 'Games',
      active: viewKind === 'shelf' && shelfFilter === 'Video Games',
      onClick: () => onSelectDeck('media-vault', 'Video Games'),
    },
    {
      id: 'tab-videos',
      label: 'Favorite Videos',
      active: viewKind === 'videos',
      onClick: () => onSelectDeck('favorite-artworks', 'Video'),
    },
  ];

  return (
    <div
      className="relative min-h-[100dvh] w-full bg-[#F5F7FA] text-[#0F172A] flex flex-col overflow-x-clip"
      style={
        {
          '--min-primary': minPalette.primary,
          '--min-primary-hover': minPalette.primaryHover,
          '--min-heading': minPalette.heading,
          '--min-kicker': minPalette.kicker,
          '--min-soft-bg': minPalette.softBg,
          '--min-soft-border': minPalette.softBorder,
          '--min-card-border': minPalette.cardBorder,
        } as React.CSSProperties
      }
    >
      {/* Architectural Gray Watermark */}
      <div
        className="pointer-events-none fixed inset-0 z-0 flex items-start justify-center overflow-hidden select-none pt-14 sm:pt-10"
        aria-hidden="true"
      >
        <span
          className="font-sans font-bold tracking-[-0.045em] leading-[0.88] text-[#E6EAEF] whitespace-nowrap"
          style={{
            fontSize: minimalWatermark.includes('&')
              ? 'clamp(3.4rem, 13vw, 13rem)'
              : 'clamp(5.2rem, 19vw, 18rem)',
          }}
        >
          {minimalWatermark}
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone={pageTone} density={19} />

      <div className="relative z-10 max-w-[1180px] w-full mx-auto px-5 sm:px-8 py-6 pb-20 flex flex-col flex-1">
        {/* Top Bar */}
        <header className="relative z-40 flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#DCE3EE]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToHub}
              className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.06] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Favorite Media</span>
            </button>
            <button
              type="button"
              onClick={onOpenPortfolio}
              className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              Home
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative" ref={switcherRef}>
              <button
                type="button"
                onClick={() => setSwitcherOpen((v) => !v)}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.05] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>{pageHeading}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {switcherOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl rounded-none p-1.5 z-50">
                  {HOME_NAV_ITEMS.map((item) => {
                    const isCurrent =
                      item.target.kind === 'hub' && item.target.hubId === 'favorite-media';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSwitcherOpen(false);
                          if (item.target.kind === 'hub') onOpenHub(item.target.hubId);
                          else onSelectDeck(item.target.deckId);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-none text-xs transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[var(--min-primary)] text-white font-semibold'
                            : 'text-[#334155] hover:bg-[var(--min-soft-bg)] hover:text-[var(--min-primary)] font-medium'
                        }`}
                      >
                        <span className="truncate block">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  setEditingCard(null);
                  setEditorOpen(true);
                }}
                className="h-[42px] px-4 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] hover:scale-[1.05] hover:-translate-y-0.5 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{addButtonLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenContact}
              aria-label="Open Contact Card"
              className="h-[42px] px-4 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-[17px] h-[17px]" />
              <span>Contact</span>
            </button>
          </div>
        </header>

        {/* Page Heading + Owner Maintenance Actions */}
        <section className="mt-7 sm:mt-9 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="font-sans font-semibold text-[var(--min-primary)] tracking-[-0.03em] leading-tight"
              style={{ fontSize: 'clamp(1.95rem, 3.6vw, 2.85rem)', textWrap: 'balance' }}
            >
              {pageHeading}
            </h1>
            <EditablePageSubtext
              pageKey={subtextPageKey}
              defaultText={pageDescription}
              onNotify={onNotify}
              label={`${pageHeading} Subtext`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isOwner && !usingFirestoreData && (
              <button
                type="button"
                disabled={seedingCloud}
                onClick={handleSyncSeedToCloud}
                className="h-[38px] px-3.5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>{seedingCloud ? 'Syncing...' : 'Sync Starters'}</span>
              </button>
            )}

            {isOwner && usingFirestoreData && moviesNeedingMeta.length > 0 && (
              <button
                type="button"
                disabled={savingMovieMeta}
                onClick={handleSaveMovieMetadata}
                className="h-[38px] px-3.5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                <span>
                  {savingMovieMeta
                    ? 'Saving...'
                    : `Save Directors & Years (${moviesNeedingMeta.length})`}
                </span>
              </button>
            )}

            {isOwner && duplicateCount > 0 && (
              <button
                type="button"
                disabled={cleaningDuplicates}
                onClick={handleCleanDuplicates}
                className="h-[38px] px-3.5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {cleaningDuplicates ? 'Cleaning...' : `Clean Duplicates (${duplicateCount})`}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Sub-Section Switcher Bar */}
        <nav
          aria-label="Favorite media sections"
          className="mt-6 flex flex-wrap items-center gap-2"
        >
          {mediaSubTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              className={`h-[36px] px-3.5 rounded-none border text-xs inline-flex items-center transition-all duration-200 cursor-pointer whitespace-nowrap ${
                tab.active
                  ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold'
                  : 'bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border-[#CFD8E6] hover:border-[var(--min-primary)] text-[var(--min-heading)] font-medium'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}

          {customMediaSegments.map((seg) => (
            <div key={seg.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => onOpenCustomSegment?.(seg.id)}
                className="h-[36px] px-3.5 rounded-none border border-[#CFD8E6] bg-white/45 hover:bg-white/75 backdrop-blur-[2px] hover:border-[var(--min-primary)] text-xs font-medium text-[var(--min-heading)] inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>{seg.title}</span>
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSegment(seg);
                    setSegmentModalOpen(true);
                  }}
                  aria-label={`Edit ${seg.title}`}
                  className="h-[36px] w-[34px] -ml-[1px] rounded-none border border-[#CFD8E6] bg-white/70 hover:bg-white hover:border-[var(--min-primary)] inline-flex items-center justify-center text-[var(--min-primary)] cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}

          {isOwner && (
            <button
              type="button"
              onClick={() => {
                setEditingSegment(null);
                setSegmentModalOpen(true);
              }}
              className="h-[36px] px-3.5 rounded-none border border-dashed border-[var(--min-soft-border)] hover:border-[var(--min-primary)] bg-white/45 hover:bg-white text-xs font-medium text-[var(--min-primary)] inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Segment</span>
            </button>
          )}
        </nav>

        {/* Main Content View */}
        <main className="mt-7 sm:mt-8 flex-1">
          {visibleEntries.length === 0 ? (
            <div className="max-w-lg w-full mx-auto rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--min-card-border)] p-8 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 mx-auto bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] flex items-center justify-center text-[var(--min-primary)]">
                {viewKind === 'videos' ? (
                  <PlayCircle className="w-5 h-5" />
                ) : viewKind === 'artworks' ? (
                  <Palette className="w-5 h-5" />
                ) : (
                  <BookOpen className="w-5 h-5" />
                )}
              </div>
              <p className="font-sans text-lg font-semibold text-[var(--min-heading)]">
                No {pageHeading} Added Yet
              </p>
              <p className="text-xs text-[#475569]">
                {viewKind === 'videos'
                  ? 'Add a video title along with a YouTube link to build your watch list.'
                  : viewKind === 'artworks'
                    ? 'Upload or link your favorite artworks alongside descriptions.'
                    : 'Add your favorite titles along with a short description.'}
              </p>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCard(null);
                    setEditorOpen(true);
                  }}
                  className="mt-2 px-5 h-[40px] rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  {addButtonLabel}
                </button>
              )}
            </div>
          ) : isTabListView ? (
            /* LAYOUT A: Favorite Videos, Movies, Books, Games — Clean Horizontal Frosted Tabs */
            <ul
              onMouseLeave={() => setHoveredId(null)}
              className="space-y-5 sm:space-y-6 max-w-[920px] w-full"
            >
              {visibleEntries.map((item, idx) => {
                const isFocused = hoveredId === item.id;
                const isReceded = hoveredId !== null && !isFocused;
                const itemUrl = getSafeExternalUrl(item);
                const hostLabel = itemUrl ? extractUrlHostLabel(itemUrl) : '';
                const hasCustomDetails =
                  viewKind === 'shelf' &&
                  item.details &&
                  !item.details.startsWith('Starter slot for your Favorite');
                const displaySubtitle =
                  viewKind === 'shelf' && shelfFilter === 'Movies'
                    ? resolveMovieSeriesSubtitle(item.title, item.subtitle)
                    : item.subtitle;

                return (
                  <li
                    key={item.id}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === item.id ? null : prev))}
                    className={`group relative overflow-hidden rounded-none bg-white/55 hover:bg-white/82 backdrop-blur-[2px] border transition-all duration-300 pl-16 sm:pl-28 pr-4 sm:pr-6 py-4 sm:py-6 min-h-[88px] sm:min-h-[100px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 ${
                      isFocused
                        ? 'z-20 scale-[1.03] translate-x-1 border-[var(--min-primary)] shadow-[0_18px_36px_rgba(15,23,42,0.12)]'
                        : isReceded
                          ? 'opacity-25 scale-[0.97] border-[var(--min-card-border)]'
                          : 'border-[var(--min-card-border)] shadow-[0_3px_12px_rgba(15,23,42,0.025)]'
                    }`}
                  >
                    <WatermarkIndex
                      index={idx + 1}
                      className="text-[var(--min-primary)] opacity-[0.22]"
                    />

                    <div className="relative z-10 flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          {itemUrl ? (
                            <a
                              href={itemUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={`font-sans text-base sm:text-[18px] font-medium tracking-normal hover:underline decoration-2 underline-offset-4 ${
                                isFocused
                                  ? 'text-[var(--min-primary)]'
                                  : 'text-[var(--min-heading)]'
                              }`}
                            >
                              {item.title}
                            </a>
                          ) : (
                            <h2
                              className={`font-sans text-base sm:text-[18px] font-medium tracking-normal ${
                                isFocused
                                  ? 'text-[var(--min-primary)]'
                                  : 'text-[var(--min-heading)]'
                              }`}
                            >
                              {item.title}
                            </h2>
                          )}
                          {viewKind === 'videos' && hostLabel && (
                            <span className="text-[11px] font-medium text-[#64748B]">
                              · {hostLabel}
                            </span>
                          )}
                        </div>

                        {viewKind === 'videos' ? (
                          (item.subtitle || item.summary) && (
                            <p className="text-xs sm:text-[13px] text-[#475569] mt-1 leading-relaxed">
                              {item.subtitle}
                              {item.subtitle && item.summary ? ' — ' : ''}
                              {item.summary}
                            </p>
                          )
                        ) : (
                          <>
                            {displaySubtitle && (
                              <p className="text-xs font-medium text-[var(--min-kicker)] mt-0.5">
                                {displaySubtitle}
                              </p>
                            )}
                            {item.summary && (
                              <p className="text-xs sm:text-[13px] text-[#475569] mt-1.5 leading-relaxed whitespace-pre-line">
                                {item.summary}
                              </p>
                            )}
                            {hasCustomDetails && (
                              <p className="text-xs text-[#64748B] mt-1 leading-relaxed whitespace-pre-line">
                                {item.details}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {itemUrl ? (
                        <a
                          href={itemUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="h-[36px] px-3.5 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          {viewKind === 'videos' && <PlayCircle className="w-3.5 h-3.5" />}
                          <span>
                            {item.externalLabel.trim() ||
                              (viewKind === 'videos' ? 'Watch on YouTube' : 'Open Link')}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        viewKind === 'videos' &&
                        isOwner && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCard(item);
                              setEditorOpen(true);
                            }}
                            className="h-[36px] px-3.5 rounded-none bg-[var(--min-soft-bg)] hover:bg-[var(--min-primary)] border border-[var(--min-soft-border)] text-xs font-medium text-[var(--min-primary)] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add YouTube Link</span>
                          </button>
                        )
                      )}

                      {isOwner && visibleEntries.length > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0 || reorderingId !== null}
                            onClick={() => handleMoveWithinList(idx, -1)}
                            aria-label={`Move ${item.title} up`}
                            title="Move up"
                            className="w-8 h-8 rounded-none bg-white/55 hover:bg-[var(--min-soft-bg)] border border-[#CFD8E6] hover:border-[var(--min-primary)] text-[var(--min-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === visibleEntries.length - 1 || reorderingId !== null}
                            onClick={() => handleMoveWithinList(idx, 1)}
                            aria-label={`Move ${item.title} down`}
                            title="Move down"
                            className="w-8 h-8 rounded-none bg-white/55 hover:bg-[var(--min-soft-bg)] border border-[#CFD8E6] hover:border-[var(--min-primary)] text-[var(--min-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCard(item);
                            setEditorOpen(true);
                          }}
                          aria-label={`Edit ${item.title}`}
                          className="w-8 h-8 rounded-none bg-[var(--min-soft-bg)] hover:bg-[var(--min-primary)] border border-[var(--min-soft-border)] hover:border-[var(--min-primary)] inline-flex items-center justify-center text-[var(--min-primary)] hover:text-white transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            /* LAYOUT C: Artworks — Bigger Gallery Tiles with Spacious Artwork Preview + Description */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7 sm:gap-9 items-stretch">
              {visibleEntries.map((art, idx) => {
                const isFocused = hoveredId === art.id;
                const safeUrl = getSafeExternalUrl(art);
                const hasImage = Boolean(art.imageUrl.trim() && !brokenImages[art.id]);

                return (
                  <article
                    key={art.id}
                    onMouseEnter={() => setHoveredId(art.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === art.id ? null : prev))}
                    className={`relative flex flex-col rounded-none bg-white/60 hover:bg-white/85 backdrop-blur-[3px] border transition-all duration-300 overflow-hidden ${
                      isFocused
                        ? 'z-20 -translate-y-1 border-[var(--min-primary)] shadow-[0_24px_48px_rgba(15,23,42,0.14)]'
                        : 'border-[var(--min-card-border)] shadow-[0_8px_24px_rgba(15,23,42,0.04)]'
                    }`}
                  >
                    <div className="h-[3px] w-full bg-[var(--min-primary)]" aria-hidden="true" />

                    {/* Large Artwork Display Frame */}
                    <button
                      type="button"
                      onClick={() => setLightboxId(art.id)}
                      className="relative w-full aspect-[16/10] bg-[#EEF2F7] border-b border-[#DCE3EE] overflow-hidden group cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[var(--min-primary)]"
                    >
                      {hasImage ? (
                        <img
                          src={encodeURI(art.imageUrl.trim())}
                          alt={art.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [art.id]: true }))
                          }
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#64748B] bg-gradient-to-br from-rose-50/70 via-slate-50 to-slate-100">
                          <Palette className="w-8 h-8 text-[var(--min-primary)] opacity-60" />
                          <span className="text-xs font-medium">
                            {isOwner ? 'Click Edit to upload artwork' : art.title}
                          </span>
                        </div>
                      )}

                      <span className="absolute bottom-3 right-3 h-8 px-3 rounded-none bg-white/85 backdrop-blur-sm border border-[#CBD6EA] text-[11px] font-medium text-[var(--min-heading)] inline-flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Expand className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                        <span>View Full</span>
                      </span>
                    </button>

                    {/* Spacious Artwork Details & Description */}
                    <div className="relative overflow-hidden pl-16 sm:pl-28 pr-4 sm:pr-7 py-5 sm:py-7 flex-1 flex flex-col justify-between gap-4">
                      <WatermarkIndex
                        index={idx + 1}
                        className="text-[var(--min-primary)] opacity-[0.18]"
                      />
                      <div className="relative z-10">
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <span className="text-xs font-semibold text-[var(--min-primary)]">
                            Artwork
                          </span>

                          {isOwner && (
                            <div className="flex items-center gap-1 shrink-0">
                              {visibleEntries.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={idx === 0 || reorderingId !== null}
                                    onClick={() => handleMoveWithinList(idx, -1)}
                                    aria-label={`Move ${art.title} earlier`}
                                    title="Move earlier"
                                    className="w-8 h-8 rounded-none bg-white/60 hover:bg-[var(--min-soft-bg)] border border-[#CFD8E6] hover:border-[var(--min-primary)] text-[var(--min-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      idx === visibleEntries.length - 1 || reorderingId !== null
                                    }
                                    onClick={() => handleMoveWithinList(idx, 1)}
                                    aria-label={`Move ${art.title} later`}
                                    title="Move later"
                                    className="w-8 h-8 rounded-none bg-white/60 hover:bg-[var(--min-soft-bg)] border border-[#CFD8E6] hover:border-[var(--min-primary)] text-[var(--min-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCard(art);
                                  setEditorOpen(true);
                                }}
                                aria-label={`Edit ${art.title}`}
                                className="h-8 px-2.5 rounded-none bg-[var(--min-soft-bg)] hover:bg-[var(--min-primary)] border border-[var(--min-soft-border)] hover:border-[var(--min-primary)] text-[var(--min-primary)] hover:text-white inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <h2
                          className="font-sans font-semibold text-[var(--min-heading)] tracking-[-0.02em] leading-snug"
                          style={{ fontSize: 'clamp(1.25rem, 2.2vw, 1.6rem)' }}
                        >
                          {art.title}
                        </h2>

                        {art.subtitle && (
                          <p className="text-xs sm:text-sm font-medium text-[var(--min-kicker)] mt-1">
                            {art.subtitle}
                          </p>
                        )}

                        {art.summary && (
                          <p className="text-sm text-[#334155] leading-relaxed mt-3.5 whitespace-pre-line">
                            {art.summary}
                          </p>
                        )}

                        {art.details && (
                          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed mt-2.5 whitespace-pre-line">
                            {art.details}
                          </p>
                        )}
                      </div>

                      {(art.tags.length > 0 || safeUrl) && (
                        <div className="pt-3.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                          {art.tags.length > 0 ? (
                            <p className="text-xs text-[#64748B]">{art.tags.join(' · ')}</p>
                          ) : (
                            <span />
                          )}
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--min-primary)] hover:underline"
                            >
                              <span>{art.externalLabel.trim() || 'View Source'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}

              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCard(null);
                    setEditorOpen(true);
                  }}
                  className="min-h-[340px] rounded-none bg-white/40 hover:bg-white/75 backdrop-blur-[2px] border-2 border-dashed border-[#CBD6EA] hover:border-[var(--min-primary)] p-8 flex flex-col items-center justify-center gap-3 text-center transition-all duration-200 cursor-pointer group"
                >
                  <div className="w-14 h-14 rounded-none bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] flex items-center justify-center text-[var(--min-primary)] group-hover:bg-[var(--min-primary)] group-hover:text-white transition-colors">
                    <Plus className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-sans text-base font-semibold text-[var(--min-heading)]">
                      Add New Artwork
                    </p>
                    <p className="text-xs text-[#64748B] mt-1 max-w-xs">
                      Upload an illustration or paste an artwork URL along with a title and description.
                    </p>
                  </div>
                </button>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Fullscreen Artwork Lightbox */}
      {activeLightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F172A]/82 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="artwork-lightbox-title"
          onClick={() => setLightboxId(null)}
        >
          <div
            className="relative w-full max-w-[1040px] max-h-[92dvh] overflow-y-auto rounded-none bg-white border border-[#CBD6EA] shadow-2xl text-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E2E8F0]">
              <div className="min-w-0">
                <h2
                  id="artwork-lightbox-title"
                  className="font-sans text-lg sm:text-xl font-semibold text-[#0F172A] truncate"
                >
                  {activeLightboxItem.title}
                </h2>
                {activeLightboxItem.subtitle && (
                  <p className="text-xs text-[#64748B] truncate">{activeLightboxItem.subtitle}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {visibleEntries.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxId(
                          visibleEntries[
                            (lightboxIdx - 1 + visibleEntries.length) % visibleEntries.length
                          ].id
                        )
                      }
                      aria-label="Previous artwork"
                      className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxId(
                          visibleEntries[(lightboxIdx + 1) % visibleEntries.length].id
                        )
                      }
                      aria-label="Next artwork"
                      className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                )}

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeLightboxItem;
                      setLightboxId(null);
                      setEditingCard(target);
                      setEditorOpen(true);
                    }}
                    className="h-9 px-3 rounded-none bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] text-xs font-medium text-[var(--min-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setLightboxId(null)}
                  aria-label="Close artwork preview"
                  className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {activeLightboxItem.imageUrl.trim() && !brokenImages[activeLightboxItem.id] && (
              <div className="bg-[#0F172A] flex items-center justify-center max-h-[65dvh] overflow-hidden">
                <img
                  src={encodeURI(activeLightboxItem.imageUrl.trim())}
                  alt={activeLightboxItem.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[65dvh] object-contain"
                />
              </div>
            )}

            {(activeLightboxItem.summary || activeLightboxItem.details) && (
              <div className="p-5 sm:p-6 space-y-2.5">
                {activeLightboxItem.summary && (
                  <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line">
                    {activeLightboxItem.summary}
                  </p>
                )}
                {activeLightboxItem.details && (
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                    {activeLightboxItem.details}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Owner Add / Edit Modal */}
      <OwnerCardModal
        open={editorOpen}
        defaultDeckId={deckId}
        defaultCategory={defaultModalCategory}
        defaultAccentTone="rose"
        defaultOrder={nextDefaultOrder}
        editingCard={editingCard}
        onClose={() => {
          setEditorOpen(false);
          setEditingCard(null);
        }}
        onOpenCloudinarySettings={onOpenCloudinarySettings}
        onNotify={onNotify}
      />

      {/* Owner Add / Edit Favorite Media Segment Modal */}
      <CustomSegmentModal
        open={segmentModalOpen}
        scope="hub-favorite-media"
        scopeLabel="Favorite Media"
        editingSegment={editingSegment}
        defaultOrder={customMediaSegments.length + 1}
        allowLayoutChoice={true}
        defaultLayout="list"
        defaultTone="rose"
        onClose={() => {
          setSegmentModalOpen(false);
          setEditingSegment(null);
        }}
        onCreated={(seg) => onOpenCustomSegment?.(seg.id)}
        onNotify={onNotify}
      />
    </div>
  );
}
