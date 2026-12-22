import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Edit3,
  Eye,
  Image as ImageIcon,
  Mail,
  Plus,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { getMinimalPalette, TONE_CYCLE } from '../data/cardThemes';
import { BUILDING_MAP, HOME_NAV_ITEMS } from '../data/seedData';
import { usePortfolio } from '../context/PortfolioContext';
import {
  AccentTone,
  CustomSegment,
  DeckId,
  DeckSectionFilter,
  HubId,
  MediaCategory,
  PortfolioCard,
} from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { OwnerCardModal } from './OwnerCardModal';

interface Stage3CardDeckProps {
  deckId: DeckId;
  sectionFilter?: DeckSectionFilter | null;
  onOpenPortfolio: () => void;
  onOpenHub: (hubId: HubId) => void;
  onSelectDeck: (deckId: DeckId, sectionFilter?: DeckSectionFilter) => void;
  onOpenCustomSegment?: (segmentId: string) => void;
  onGoHome: () => void;
  onOpenContact: () => void;
  onOpenCloudinarySettings: () => void;
  onNotify: (msg: string) => void;
}

const MEDIA_FILTERS: MediaCategory[] = ['All', 'Movies', 'Books', 'Video Games'];

const SECTION_META: Record<
  DeckSectionFilter,
  { name: string; description: string; addLabel: string; accentTone: AccentTone }
> = {
  Artwork: {
    name: 'Favorite Artworks',
    description:
      'Favorite digital illustrations, concept art, painterly landscapes, and visual studies I admire.',
    addLabel: 'Add Artwork',
    accentTone: 'amber',
  },
  Movies: {
    name: 'Movies and Series',
    description:
      'Films and series with unforgettable cinematography, scores, worldbuilding, and storytelling craft.',
    addLabel: 'Add Movie / Series',
    accentTone: 'cyan',
  },
  Books: {
    name: 'Favorite Books',
    description:
      'Literature, history, philosophy, and design books that shape how I think about ideas and systems.',
    addLabel: 'Add Book',
    accentTone: 'emerald',
  },
  'Video Games': {
    name: 'Favorite Games',
    description:
      'Worlds, level architecture, soundtracks, and interactive adventures that inspire my work.',
    addLabel: 'Add Game',
    accentTone: 'violet',
  },
  Video: {
    name: 'Favorite Videos',
    description:
      'Curated video essays, engineering deep-dives, documentaries, and short films worth rewatching.',
    addLabel: 'Add Video',
    accentTone: 'rose',
  },
  Certificate: {
    name: 'Certificates',
    description:
      'Industry-verified engineering certifications spanning SOLIDWORKS CAD, additive manufacturing, and predictive project management.',
    addLabel: 'Add Certificate',
    accentTone: 'cyan',
  },
  Badge: {
    name: 'Badges',
    description:
      'Verified digital badges, technical achievements, honors, and specialized skill credentials.',
    addLabel: 'Add Badge',
    accentTone: 'amber',
  },
};

function matchesMediaFilter(category: string, filter: MediaCategory | DeckSectionFilter): boolean {
  if (filter === 'All') return true;
  const lower = category.trim().toLowerCase();
  if (filter === 'Video Games') {
    return lower === 'video games' || lower === 'games' || lower === 'game';
  }
  if (filter === 'Movies') {
    return (
      lower === 'movies' ||
      lower === 'movie' ||
      lower === 'movies and series' ||
      lower === 'movies & series' ||
      lower === 'series'
    );
  }
  if (filter === 'Books') {
    return lower === 'books' || lower === 'book';
  }
  if (filter === 'Artwork') {
    return lower === 'artwork' || lower === 'artworks';
  }
  if (filter === 'Video') {
    return lower === 'video' || lower === 'videos';
  }
  if (filter === 'Certificate') {
    return lower === 'certificate' || lower === 'certificates';
  }
  if (filter === 'Badge') {
    return lower !== 'certificate' && lower !== 'certificates';
  }
  return false;
}

const LEGACY_BADGE_FALLBACKS: Record<string, string> = {
  '/assets/badges/cswp.png':
    '/assets/aistudio/certified-solidworks-design-professional_9874967d.png',
  '/assets/badges/cswa.png':
    '/assets/aistudio/certified-solidworks-design-associate_a692067a.png',
  '/assets/badges/pmi-kickoff.png':
    '/assets/aistudio/fundamentals-of-predictive-project-management_59305ea5.png',
  '/assets/badges/ansys.png':
    '/assets/aistudio/certified-solidworks-additive-manufacturing-associa_4d13e8fa.png',
};

function CardArtwork({
  imageUrl,
  title,
  isBadge,
}: {
  imageUrl: string;
  title: string;
  isBadge: boolean;
}) {
  const resolvedUrl = LEGACY_BADGE_FALLBACKS[imageUrl.trim()] || imageUrl;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedUrl]);

  if (!resolvedUrl || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 bg-[var(--min-soft-bg)]">
        <div className="w-11 h-11 rounded-none bg-white/60 border border-[var(--min-soft-border)] flex items-center justify-center text-[var(--min-primary)] mb-2.5">
          <ImageIcon className="w-5 h-5" />
        </div>
        <p className="text-xs font-medium text-[var(--min-heading)] line-clamp-1">{title}</p>
        <p className="text-[10.5px] text-[#64748B] mt-1">Image slot ready</p>
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full ${isBadge ? 'bg-white flex items-center justify-center' : ''}`}
    >
      <img
        src={resolvedUrl.startsWith('/') ? encodeURI(resolvedUrl) : resolvedUrl}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full ${isBadge ? 'object-contain p-4' : 'object-cover'}`}
      />
    </div>
  );
}

export function Stage3CardDeck({
  deckId,
  sectionFilter = null,
  onOpenPortfolio,
  onOpenHub,
  onSelectDeck,
  onOpenCustomSegment,
  onGoHome,
  onOpenContact,
  onOpenCloudinarySettings,
  onNotify,
}: Stage3CardDeckProps) {
  const {
    cards,
    customSegments,
    isOwner,
    usingFirestoreData,
    duplicateCount,
    seedStarterCardsToCloud,
    deduplicateCloudCards,
  } = usePortfolio();
  const building = BUILDING_MAP[deckId];
  const sectionMeta = sectionFilter ? SECTION_META[sectionFilter] : null;
  const displayName = sectionMeta?.name || building.name;
  const displayDescription = sectionMeta?.description || building.description;
  const parentHub: { id: HubId; label: string } | null =
    deckId === 'badge-gym'
      ? { id: 'credentials-skills', label: 'Credentials' }
      : deckId === 'cad-lab' || deckId === 'robotics-workshop'
        ? { id: 'projects', label: 'Projects' }
        : deckId === 'media-vault' || deckId === 'favorite-artworks'
          ? { id: 'favorite-media', label: 'Favorite Media' }
          : null;
  const minimalWatermark = sectionFilter
    ? sectionFilter === 'Video Games'
      ? 'games'
      : sectionFilter === 'Artwork'
        ? 'artworks'
        : sectionFilter === 'Video'
          ? 'videos'
          : sectionFilter === 'Certificate'
            ? 'certificates'
            : sectionFilter === 'Badge'
              ? 'badges'
              : sectionFilter.toLowerCase()
    : deckId === 'badge-gym'
      ? 'credentials'
      : deckId === 'education'
        ? 'education'
        : deckId === 'guild-hall'
          ? 'experiences'
          : deckId === 'cad-lab'
            ? 'cad lab'
            : deckId === 'robotics-workshop'
              ? 'robotics'
              : 'media';

  const pageTone = sectionMeta?.accentTone || building.accentTone;
  const minPalette = getMinimalPalette(pageTone);

  const [mediaFilter, setMediaFilter] = useState<MediaCategory>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [deckSwitcherOpen, setDeckSwitcherOpen] = useState(false);
  const [hoveredFilter, setHoveredFilter] = useState<MediaCategory | null>(null);
  const [hoveredControl, setHoveredControl] = useState<string | null>(null);
  const [detailCard, setDetailCard] = useState<PortfolioCard | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<PortfolioCard | null>(null);
  const [seedingCloud, setSeedingCloud] = useState(false);
  const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(false);
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomSegment | null>(null);

  // Shuffle state machine: idle -> stacking -> riffling -> fanning
  const [shufflePhase, setShufflePhase] = useState<'idle' | 'stacking' | 'riffling' | 'fanning'>('idle');
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);

  // Interactive holographic mouse tilt on active card
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const touchStartXRef = useRef<number | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateViewport = () => setIsCompactViewport(window.innerWidth < 640);
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    if (!deckSwitcherOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setDeckSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [deckSwitcherOpen]);

  // Reset per-deck state when switching buildings or section filters
  useEffect(() => {
    setMediaFilter('All');
    setActiveIndex(0);
    setShuffledOrder(null);
    setDetailCard(null);
    setDeckSwitcherOpen(false);
  }, [deckId, sectionFilter]);

  const allDeckCards = useMemo(
    () => cards.filter((c) => c.deckId === deckId).sort((a, b) => a.order - b.order),
    [cards, deckId]
  );

  const customCredentialSegments = useMemo(
    () =>
      customSegments
        .filter((seg) => seg.scope === 'hub-credentials')
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title)),
    [customSegments]
  );

  const deckSubtextKey =
    deckId === 'badge-gym' && sectionFilter === 'Badge'
      ? 'badges'
      : sectionFilter
        ? `deck-${deckId}-${sectionFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        : `deck-${deckId}`;

  const mediaCounts = useMemo(() => {
    if (deckId !== 'media-vault') return null;
    return {
      All: allDeckCards.length,
      Movies: allDeckCards.filter((c) => matchesMediaFilter(c.category, 'Movies')).length,
      Books: allDeckCards.filter((c) => matchesMediaFilter(c.category, 'Books')).length,
      'Video Games': allDeckCards.filter((c) => matchesMediaFilter(c.category, 'Video Games')).length,
    };
  }, [allDeckCards, deckId]);

  const deckCards = useMemo(() => {
    let list = allDeckCards;

    if (sectionFilter) {
      list = list.filter((c) => matchesMediaFilter(c.category, sectionFilter));
    } else if (deckId === 'media-vault' && mediaFilter !== 'All') {
      list = list.filter((c) => matchesMediaFilter(c.category, mediaFilter));
    }

    if (shuffledOrder) {
      const idxMap = new Map(shuffledOrder.map((id, i) => [id, i]));
      list = [...list].sort((a, b) => (idxMap.get(a.id) ?? 999) - (idxMap.get(b.id) ?? 999));
    }

    return list;
  }, [allDeckCards, deckId, mediaFilter, sectionFilter, shuffledOrder]);

  useEffect(() => {
    if (activeIndex >= deckCards.length && deckCards.length > 0) {
      setActiveIndex(deckCards.length - 1);
    }
  }, [deckCards.length, activeIndex]);

  const nextDefaultTone = TONE_CYCLE[allDeckCards.length % TONE_CYCLE.length];
  const nextDefaultOrder =
    allDeckCards.reduce((max, c) => Math.max(max, c.order), 0) + 1;
  const addButtonLabel = sectionMeta
    ? sectionMeta.addLabel
    : deckId === 'media-vault'
      ? mediaFilter === 'Movies'
        ? 'Add Movie'
        : mediaFilter === 'Books'
          ? 'Add Book'
          : mediaFilter === 'Video Games'
            ? 'Add Video Game'
            : 'Add Media'
      : deckId === 'favorite-artworks'
        ? 'Add Artwork / Video'
        : 'Add Card';

  // Keyboard navigation (ArrowLeft / ArrowRight / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (editorOpen) return;
      if (e.key === 'Escape') {
        if (detailCard) setDetailCard(null);
        else setDeckSwitcherOpen(false);
        return;
      }
      if (detailCard || deckCards.length <= 1) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % deckCards.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + deckCards.length) % deckCards.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deckCards.length, detailCard, editorOpen]);

  const activeCard = deckCards[activeIndex] || null;

  const handleShuffleDeck = () => {
    if (deckCards.length < 2 || shufflePhase !== 'idle') return;
    setShufflePhase('stacking');

    window.setTimeout(() => {
      setShufflePhase('riffling');
    }, 240);

    window.setTimeout(() => {
      const ids = deckCards.map((c) => c.id);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      setShuffledOrder(ids);
      setActiveIndex(Math.floor(ids.length / 2));
      setShufflePhase('fanning');
    }, 560);

    window.setTimeout(() => {
      setShufflePhase('idle');
    }, 840);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || deckCards.length <= 1) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) < 38) return;
    if (dx < 0) {
      setActiveIndex((prev) => (prev + 1) % deckCards.length);
    } else {
      setActiveIndex((prev) => (prev - 1 + deckCards.length) % deckCards.length);
    }
  };

  const handleActiveCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 11,
      ry: (px - 0.5) * 13,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const handleSyncSeedToCloud = async () => {
    setSeedingCloud(true);
    try {
      await seedStarterCardsToCloud();
      onNotify('All starter decks synced to Cloud Firestore');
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
      onNotify(removed > 0 ? `Cleaned ${removed} duplicate cards` : 'No duplicates found');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not clean duplicates');
    } finally {
      setCleaningDuplicates(false);
    }
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full bg-[#F5F7FA] text-[#0F172A] flex flex-col justify-between overflow-x-clip"
      style={
        {
          '--min-primary': minPalette.primary,
          '--min-primary-hover': minPalette.primaryHover,
          '--min-heading': minPalette.heading,
          '--min-kicker': minPalette.kicker,
          '--min-soft-bg': minPalette.softBg,
          '--min-soft-border': minPalette.softBorder,
          '--min-card-border': minPalette.cardBorder,
          '--min-strip-muted': minPalette.accentStripMuted,
          '--min-hover-shadow': minPalette.hoverShadow,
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
          style={{ fontSize: 'clamp(4.6rem, 17vw, 17rem)' }}
        >
          {minimalWatermark}
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone={pageTone} density={19} />

      <div className="relative z-10 max-w-[1160px] w-full mx-auto px-5 sm:px-8 py-6 flex flex-col flex-1 justify-between">
        {/* Stage 3 Top Navigation Bar */}
        <header className="relative z-40 flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#DCE3EE]">
          <div className="flex flex-wrap items-center gap-2">
            {parentHub ? (
              <button
                type="button"
                onClick={() => onOpenHub(parentHub.id)}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.06] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{parentHub.label}</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={onOpenPortfolio}
              className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.06] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              {!parentHub && <ArrowLeft className="w-4 h-4" />}
              <span>Portfolio</span>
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
            {/* Quick Section Switcher */}
            <div className="relative" ref={switcherRef}>
              <button
                type="button"
                onClick={() => setDeckSwitcherOpen((v) => !v)}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.05] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>{displayName}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${deckSwitcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {deckSwitcherOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl rounded-none p-1.5 z-50">
                  {HOME_NAV_ITEMS.map((item) => {
                    const isActive =
                      (item.target.kind === 'deck' && item.target.deckId === deckId) ||
                      (item.target.kind === 'hub' && parentHub?.id === item.target.hubId);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setDeckSwitcherOpen(false);
                          if (item.target.kind === 'hub') onOpenHub(item.target.hubId);
                          else onSelectDeck(item.target.deckId);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-none text-xs transition-colors cursor-pointer ${
                          isActive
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

        {/* Building Header */}
        <section className="relative z-30 mt-6 sm:mt-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="font-sans font-semibold text-[var(--min-primary)] tracking-[-0.03em] leading-tight"
              style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.85rem)', textWrap: 'balance' }}
            >
              {displayName}
            </h1>
            <EditablePageSubtext
              pageKey={deckSubtextKey}
              defaultText={displayDescription}
              onNotify={onNotify}
              label={`${displayName} Subtext`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {building.credlyUrl && (
              <a
                href={building.credlyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-[42px] px-5 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] hover:scale-[1.05] hover:-translate-y-0.5 text-white text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap"
              >
                <span>Verify on Credly</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}

            {isOwner && !usingFirestoreData && (
              <button
                type="button"
                disabled={seedingCloud}
                onClick={handleSyncSeedToCloud}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <CloudUpload className="w-4 h-4" />
                <span>{seedingCloud ? 'Syncing...' : 'Sync Starters to Cloud'}</span>
              </button>
            )}

            {isOwner && duplicateCount > 0 && (
              <button
                type="button"
                disabled={cleaningDuplicates}
                onClick={handleCleanDuplicates}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {cleaningDuplicates ? 'Cleaning...' : `Clean Duplicates (${duplicateCount})`}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Guild Hall College & Leadership Overview Banner */}
        {building.leadershipBanner && (
          <div className="mt-5 p-4 sm:p-5 rounded-none bg-white/58 backdrop-blur-[2px] border border-[var(--min-card-border)] border-l-4 border-l-[var(--min-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--min-primary)]">
                {building.leadershipBanner.eyebrow}
              </p>
              <h2 className="font-sans text-lg font-semibold text-[var(--min-heading)] mt-0.5">
                {building.leadershipBanner.title}
              </h2>
            </div>
            <p className="text-xs sm:text-[13px] text-[#475569] max-w-xl leading-relaxed">
              {building.leadershipBanner.summary}
            </p>
          </div>
        )}

        {/* Certificates / Badges Segment Switcher */}
        {deckId === 'badge-gym' && (
          <div className="relative z-30 mt-5 flex flex-wrap items-center gap-2">
            {(
              [
                { label: 'Certificates', filter: 'Certificate' as DeckSectionFilter },
                { label: 'Badges', filter: 'Badge' as DeckSectionFilter },
              ] as const
            ).map((seg) => {
              const active = sectionFilter === seg.filter || (!sectionFilter && seg.filter === 'Certificate');
              const segCount = allDeckCards.filter((c) => matchesMediaFilter(c.category, seg.filter)).length;
              return (
                <button
                  key={seg.filter}
                  type="button"
                  onClick={() => onSelectDeck('badge-gym', seg.filter)}
                  className={`h-[38px] px-4 rounded-none border text-xs sm:text-[13px] inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold shadow-sm'
                      : 'bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border-[#CFD8E6] text-[#334155] font-medium'
                  }`}
                >
                  <span>{seg.label}</span>
                  <span className={`text-[11px] tabular-nums ${active ? 'text-white/85' : 'text-[#64748B]'}`}>
                    {segCount}
                  </span>
                </button>
              );
            })}

            {customCredentialSegments.map((seg) => (
              <div key={seg.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => onOpenCustomSegment?.(seg.id)}
                  className="h-[38px] px-4 rounded-none border border-[#CFD8E6] bg-white/45 hover:bg-white/75 backdrop-blur-[2px] hover:border-[var(--min-primary)] text-xs sm:text-[13px] font-medium text-[#334155] inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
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
                    className="h-[38px] w-[34px] -ml-[1px] rounded-none border border-[#CFD8E6] bg-white/70 hover:bg-white hover:border-[var(--min-primary)] inline-flex items-center justify-center text-[var(--min-primary)] cursor-pointer"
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
                className="h-[38px] px-3.5 rounded-none border border-dashed border-[var(--min-soft-border)] hover:border-[var(--min-primary)] bg-white/45 hover:bg-white text-xs font-medium text-[var(--min-primary)] inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Segment</span>
              </button>
            )}
          </div>
        )}

        {/* Media Vault Interactive Filter Controls with Spotlight Motion */}
        {deckId === 'media-vault' && !sectionFilter && (
          <div className="relative z-30 mt-5 flex flex-wrap items-center justify-between gap-3">
            <div
              onMouseLeave={() => setHoveredFilter(null)}
              className="flex flex-wrap items-center gap-2"
            >
              {MEDIA_FILTERS.map((cat) => {
                const active = mediaFilter === cat;
                const isFocused = hoveredFilter === cat;
                const isReceded = hoveredFilter !== null && !isFocused;
                const count = mediaCounts ? mediaCounts[cat] : 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onMouseEnter={() => setHoveredFilter(cat)}
                    onMouseLeave={() => setHoveredFilter((prev) => (prev === cat ? null : prev))}
                    onClick={() => {
                      setMediaFilter(cat);
                      setShuffledOrder(null);
                      setActiveIndex(0);
                    }}
                    className={`h-[40px] px-4 rounded-none border text-xs sm:text-[13px] inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap ${
                      isFocused
                        ? 'relative z-20 scale-[1.09] -translate-y-0.5 bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold shadow-md'
                        : isReceded
                          ? 'opacity-30 scale-[0.94] bg-white/45 backdrop-blur-[2px] border-[#CFD8E6] text-[#475569]'
                          : active
                            ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold'
                            : 'bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border-[#CFD8E6] text-[#334155] font-medium'
                    }`}
                  >
                    <span>{cat === 'Movies' ? 'Movies and Series' : cat}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        isFocused || active ? 'text-white/85' : 'text-[#64748B]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Deck Controls Bar with Spotlight Motion */}
        {deckCards.length > 0 && (
          <div
            onMouseLeave={() => setHoveredControl(null)}
            className="relative z-30 mt-6 flex flex-wrap items-center justify-center sm:justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onMouseEnter={() => setHoveredControl('prev')}
                onMouseLeave={() => setHoveredControl((prev) => (prev === 'prev' ? null : prev))}
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + deckCards.length) % deckCards.length)
                }
                aria-label="Previous card"
                className={`w-[42px] h-[42px] rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border inline-flex items-center justify-center text-[var(--min-heading)] transition-all duration-200 cursor-pointer ${
                  hoveredControl === 'prev'
                    ? 'z-20 scale-[1.12] -translate-y-0.5 border-[var(--min-primary)] shadow-md'
                    : hoveredControl !== null
                      ? 'opacity-35 scale-[0.94] border-[#CFD8E6]'
                      : 'border-[#CFD8E6]'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onMouseEnter={() => setHoveredControl('details')}
                onMouseLeave={() =>
                  setHoveredControl((prev) => (prev === 'details' ? null : prev))
                }
                onClick={() => activeCard && setDetailCard(activeCard)}
                className={`h-[42px] px-5 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-white transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  hoveredControl === 'details'
                    ? 'z-20 scale-[1.09] -translate-y-0.5 shadow-lg'
                    : hoveredControl !== null
                      ? 'opacity-35 scale-[0.94]'
                      : ''
                }`}
              >
                <Eye className="w-4 h-4 text-white" />
                <span>View Details</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => setHoveredControl('next')}
                onMouseLeave={() => setHoveredControl((prev) => (prev === 'next' ? null : prev))}
                onClick={() => setActiveIndex((prev) => (prev + 1) % deckCards.length)}
                aria-label="Next card"
                className={`w-[42px] h-[42px] rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border inline-flex items-center justify-center text-[var(--min-heading)] transition-all duration-200 cursor-pointer ${
                  hoveredControl === 'next'
                    ? 'z-20 scale-[1.12] -translate-y-0.5 border-[var(--min-primary)] shadow-md'
                    : hoveredControl !== null
                      ? 'opacity-35 scale-[0.94] border-[#CFD8E6]'
                      : 'border-[#CFD8E6]'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={deckCards.length < 2 || shufflePhase !== 'idle'}
                onMouseEnter={() => setHoveredControl('shuffle')}
                onMouseLeave={() =>
                  setHoveredControl((prev) => (prev === 'shuffle' ? null : prev))
                }
                onClick={handleShuffleDeck}
                className={`h-[42px] px-5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap disabled:opacity-45 ${
                  hoveredControl === 'shuffle'
                    ? 'z-20 scale-[1.08] -translate-y-0.5 border-[var(--min-primary)] shadow-md'
                    : hoveredControl !== null
                      ? 'opacity-35 scale-[0.94] border-[#CFD8E6]'
                      : 'border-[#CFD8E6]'
                }`}
              >
                <Shuffle className="w-4 h-4 text-[var(--min-primary)]" />
                <span>Shuffle Deck</span>
              </button>

              {isOwner && activeCard && (
                <button
                  type="button"
                  onMouseEnter={() => setHoveredControl('edit')}
                  onMouseLeave={() => setHoveredControl((prev) => (prev === 'edit' ? null : prev))}
                  onClick={() => {
                    setEditingCard(activeCard);
                    setEditorOpen(true);
                  }}
                  className={`h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border inline-flex items-center gap-1.5 text-xs font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    hoveredControl === 'edit'
                      ? 'z-20 scale-[1.08] -translate-y-0.5 border-[var(--min-primary)] shadow-md'
                      : hoveredControl !== null
                        ? 'opacity-35 scale-[0.94] border-[#CFD8E6]'
                        : 'border-[#CFD8E6]'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                  <span>Edit Active</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Center Fanned Minimal Card Arch */}
        <section
          className="relative z-10 flex-1 flex flex-col items-center justify-center pt-6 pb-20 sm:pt-8 sm:pb-24 min-h-[450px]"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {deckCards.length === 0 ? (
            <div className="max-w-md w-full rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--min-card-border)] p-8 text-center space-y-3 shadow-sm">
              <p className="font-sans text-lg font-semibold text-[var(--min-heading)]">
                No Cards in This View
              </p>
              <p className="text-xs text-[#475569]">
                {deckId === 'media-vault'
                  ? `No ${mediaFilter} entries yet.`
                  : 'This section is currently empty.'}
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
                  Add First Card
                </button>
              )}
            </div>
          ) : (
            <div className="relative w-full h-[390px] sm:h-[430px] flex items-center justify-center">
              {deckCards.map((card, index) => {
                const offset = index - activeIndex;
                const absOffset = Math.abs(offset);
                const isActive = offset === 0;

                if (absOffset > 4 && shufflePhase === 'idle') return null;

                const fanSpread = isCompactViewport ? 78 : 126;
                let translateX = offset * fanSpread;
                let translateY = absOffset * absOffset * (isCompactViewport ? 10 : 14);
                let rotateDeg = offset * (isCompactViewport ? 7 : 8.5);
                let scale = isActive ? 1.03 : Math.max(0.76, 1 - absOffset * 0.075);

                if (shufflePhase === 'stacking') {
                  translateX = 0;
                  translateY = index * -1.5;
                  rotateDeg = 0;
                  scale = 0.94;
                } else if (shufflePhase === 'riffling') {
                  const side = index % 2 === 0 ? -1 : 1;
                  translateX = side * 95;
                  translateY = -8;
                  rotateDeg = side * 8;
                  scale = 0.94;
                }

                const zIndex = 30 - absOffset;
                const activeTransform =
                  isActive && shufflePhase === 'idle'
                    ? `translate3d(${translateX}px, ${translateY - 12}px, 0) rotate(${rotateDeg}deg) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${scale})`
                    : `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotateDeg}deg) scale(${scale})`;

                return (
                  <div
                    key={card.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (isActive) setDetailCard(card);
                      else setActiveIndex(index);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (isActive) setDetailCard(card);
                        else setActiveIndex(index);
                      }
                    }}
                    onPointerMove={isActive ? handleActiveCardPointerMove : undefined}
                    onPointerLeave={isActive ? () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 }) : undefined}
                    style={{
                      transform: activeTransform,
                      opacity: isActive ? 1 : Math.max(0.72, 1 - absOffset * 0.1),
                      zIndex,
                      transition:
                        shufflePhase !== 'idle'
                          ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease'
                          : 'transform 340ms cubic-bezier(0.16, 1, 0.3, 1), opacity 280ms ease, border-color 180ms ease, box-shadow 180ms ease',
                      transformStyle: 'preserve-3d',
                      boxShadow: isActive
                        ? minPalette.hoverShadow
                        : '0 12px 28px rgba(15, 23, 42, 0.08)',
                    }}
                    className={`group absolute w-[264px] sm:w-[294px] h-[378px] sm:h-[412px] rounded-none bg-white/85 backdrop-blur-[2px] border ${
                      isActive
                        ? 'border-[var(--min-primary)]'
                        : 'border-[var(--min-card-border)] hover:border-[var(--min-primary)]'
                    } cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[var(--min-primary)] flex flex-col overflow-hidden`}
                  >
                    {/* Top minimal section accent strip */}
                    <div
                      className={`h-[3px] w-full shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[var(--min-primary)]'
                          : 'bg-[var(--min-strip-muted)] group-hover:bg-[var(--min-primary)]'
                      }`}
                    />

                    {/* Card Header Metadata */}
                    <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-semibold text-[var(--min-primary)]">
                        {card.category || building.shortName}
                      </span>
                      <span className="tabular-nums shrink-0 text-[#64748B] font-medium">
                        {String(index + 1).padStart(2, '0')} / {String(deckCards.length).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Artwork Frame */}
                    <div className="mx-3.5 h-[168px] sm:h-[186px] rounded-none overflow-hidden border border-[#DCE3EE] bg-[#F8FAFC]/70 shrink-0">
                      <CardArtwork
                        imageUrl={card.imageUrl}
                        title={card.title}
                        isBadge={deckId === 'badge-gym'}
                      />
                    </div>

                    {/* Card Text Body */}
                    <div className="p-4 flex flex-col flex-1 justify-between min-h-0 bg-transparent">
                      <div>
                        <h3 className="font-sans text-[17px] font-semibold text-[var(--min-heading)] leading-snug line-clamp-2">
                          {card.title}
                        </h3>
                        {card.subtitle && (
                          <p className="text-[11.5px] text-[var(--min-kicker)] mt-1 truncate font-medium">
                            {card.subtitle}
                          </p>
                        )}
                        {card.summary && (
                          <p className="text-xs text-[#475569] mt-2 leading-relaxed line-clamp-2">
                            {card.summary}
                          </p>
                        )}
                      </div>

                      {card.tags.length > 0 && (
                        <p className="text-[11px] text-[#64748B] truncate pt-2 border-t border-[#E2E8F0]">
                          {card.tags.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Full Card Inspection Modal */}
      {detailCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F172A]/50 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="card-detail-title"
          onClick={() => setDetailCard(null)}
        >
          <div
            className="relative w-full max-w-[640px] max-h-[90dvh] overflow-y-auto rounded-none bg-white/94 backdrop-blur-md border border-[#CBD6EA] shadow-2xl p-6 sm:p-7 text-[#0F172A] my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 inset-x-0 h-[3px] bg-[var(--min-primary)]" />

            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div className="min-w-0">
                <p className="text-xs text-[var(--min-primary)] font-semibold">
                  {building.name}
                  {detailCard.category ? ` · ${detailCard.category}` : ''}
                </p>
                <h2
                  id="card-detail-title"
                  className="font-sans text-2xl font-semibold text-[var(--min-heading)] mt-1 leading-tight"
                >
                  {detailCard.title}
                </h2>
                {detailCard.subtitle && (
                  <p className="text-sm text-[var(--min-kicker)] mt-1">{detailCard.subtitle}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDetailCard(null)}
                aria-label="Close card details"
                className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center text-[#334155] hover:text-[var(--min-primary)] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* High-Res Preview Frame */}
            <div className="mt-5 h-[220px] sm:h-[260px] rounded-none overflow-hidden border border-[#DCE3EE] bg-[#F8FAFC]">
              <CardArtwork
                imageUrl={detailCard.imageUrl}
                title={detailCard.title}
                isBadge={detailCard.deckId === 'badge-gym'}
              />
            </div>

            {/* Description */}
            <div className="mt-5 space-y-2.5">
              {detailCard.summary && (
                <p className="text-sm text-[#0F172A] font-medium leading-relaxed">
                  {detailCard.summary}
                </p>
              )}
              {detailCard.details && (
                <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                  {detailCard.details}
                </p>
              )}
            </div>

            {/* Technical Specs */}
            {detailCard.specs.length > 0 && (
              <div className="mt-5 pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-3">
                {detailCard.specs.map((spec, idx) => (
                  <div
                    key={`${spec.label}-${idx}`}
                    className="p-3 rounded-none bg-[#F8FAFC] border border-[#DCE3EE]"
                  >
                    <p className="text-[11px] text-[#64748B]">{spec.label}</p>
                    <p className="text-xs sm:text-sm font-medium text-[var(--min-heading)] mt-0.5 tabular-nums">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {detailCard.tags.length > 0 && (
              <p className="mt-5 text-xs text-[#64748B]">
                Tools &amp; Focus:{' '}
                <span className="text-[var(--min-heading)] font-medium">{detailCard.tags.join(' · ')}</span>
              </p>
            )}

            {/* Footer Actions */}
            <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {detailCard.externalUrl && (
                  <a
                    href={detailCard.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 h-[42px] px-5 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] text-white text-xs sm:text-sm font-medium transition-colors"
                  >
                    <span>{detailCard.externalLabel || 'Open Link'}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                )}
              </div>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    const target = detailCard;
                    setDetailCard(null);
                    setEditingCard(target);
                    setEditorOpen(true);
                  }}
                  className="h-[40px] px-4 rounded-none bg-white border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--min-heading)] transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Card</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Owner Admin Card Editor Modal */}
      <OwnerCardModal
        open={editorOpen}
        defaultDeckId={deckId}
        defaultCategory={
          sectionFilter
            ? sectionFilter
            : deckId === 'media-vault' && mediaFilter !== 'All'
              ? mediaFilter
              : undefined
        }
        defaultAccentTone={nextDefaultTone}
        defaultOrder={nextDefaultOrder}
        editingCard={editingCard}
        onClose={() => {
          setEditorOpen(false);
          setEditingCard(null);
        }}
        onOpenCloudinarySettings={onOpenCloudinarySettings}
        onNotify={onNotify}
      />

      {/* Owner Add / Edit Credentials Segment Modal */}
      {deckId === 'badge-gym' && (
        <CustomSegmentModal
          open={segmentModalOpen}
          scope="hub-credentials"
          scopeLabel="Credentials"
          editingSegment={editingSegment}
          defaultOrder={customCredentialSegments.length + 1}
          allowLayoutChoice={true}
          defaultLayout="gallery"
          defaultTone="amber"
          onClose={() => {
            setSegmentModalOpen(false);
            setEditingSegment(null);
          }}
          onCreated={(seg) => onOpenCustomSegment?.(seg.id)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
