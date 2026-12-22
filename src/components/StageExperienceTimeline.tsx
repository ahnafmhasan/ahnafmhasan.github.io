import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownUp,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Award,
  Calendar,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Edit3,
  Expand,
  Mail,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { getMinimalPalette, TONE_CYCLE } from '../data/cardThemes';
import { BUILDING_MAP, HOME_NAV_ITEMS } from '../data/seedData';
import { usePortfolio } from '../context/PortfolioContext';
import { CustomSegment, DeckId, DeckSectionFilter, HubId, PortfolioCard } from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { OwnerCardModal } from './OwnerCardModal';
import { WatermarkIndex } from './WatermarkIndex';

interface StageExperienceTimelineProps {
  onBackToPortfolio: () => void;
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId, sectionFilter?: DeckSectionFilter) => void;
  onOpenContact: () => void;
  onOpenCloudinarySettings: () => void;
  onNotify: (msg: string) => void;
}

const PERIOD_SPEC_KEYS = [
  'period',
  'years',
  'year',
  'duration',
  'timeline',
  'session',
  'batch',
  'dates',
  'date',
];

function extractExperiencePeriod(card: PortfolioCard, displayNum: number): string {
  const matchedSpec = card.specs.find((spec) =>
    PERIOD_SPEC_KEYS.includes(spec.label.trim().toLowerCase())
  );
  if (matchedSpec?.value.trim()) {
    const val = matchedSpec.value.trim();
    return val.toLowerCase() === 'debate club' ? 'Club Involvements' : val;
  }
  if (card.category.trim()) {
    const cat = card.category.trim();
    return cat.toLowerCase() === 'debate club' ? 'Club Involvements' : cat;
  }
  return `Role ${String(displayNum).padStart(2, '0')}`;
}

export function StageExperienceTimeline({
  onBackToPortfolio,
  onGoHome,
  onOpenHub,
  onOpenDeck,
  onOpenContact,
  onOpenCloudinarySettings,
  onNotify,
}: StageExperienceTimelineProps) {
  const {
    cards,
    customSegments,
    isOwner,
    usingFirestoreData,
    duplicateCount,
    updateCard,
    seedStarterCardsToCloud,
    deduplicateCloudCards,
  } = usePortfolio();

  const building = BUILDING_MAP['guild-hall'];
  const pageTone = building.accentTone;
  const minPalette = getMinimalPalette(pageTone);

  const [sectionFilter, setSectionFilter] = useState<string>('All');
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'newest' | 'chronological'>('newest');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<PortfolioCard | null>(null);
  const [seedingCloud, setSeedingCloud] = useState(false);
  const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [lightboxEntry, setLightboxEntry] = useState<PortfolioCard | null>(null);
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomSegment | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  const baseEntries = useMemo(
    () =>
      cards
        .filter((c) => c.deckId === 'guild-hall')
        .sort((a, b) => {
          if (a.order !== b.order) return a.order - b.order;
          return a.title.localeCompare(b.title);
        }),
    [cards]
  );

  const customExperienceSegments = useMemo(
    () =>
      customSegments
        .filter((seg) => seg.scope === 'guild-hall')
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title)),
    [customSegments]
  );

  const availableSections = useMemo(() => {
    const found = new Set<string>();
    for (const seg of customExperienceSegments) {
      if (seg.title.trim()) {
        found.add(seg.title.trim());
      }
    }
    for (const entry of baseEntries) {
      if (entry.category.trim()) {
        found.add(entry.category.trim());
      }
    }
    return ['All', ...Array.from(found)];
  }, [baseEntries, customExperienceSegments]);

  const sectionCounts = useMemo(() => {
    const map: Record<string, number> = { All: baseEntries.length };
    for (const sec of availableSections) {
      if (sec === 'All') continue;
      map[sec] = baseEntries.filter(
        (e) => e.category.trim().toLowerCase() === sec.toLowerCase()
      ).length;
    }
    return map;
  }, [availableSections, baseEntries]);

  const timelineEntries = useMemo(() => {
    const filtered =
      sectionFilter === 'All'
        ? baseEntries
        : baseEntries.filter(
            (e) => e.category.trim().toLowerCase() === sectionFilter.toLowerCase()
          );
    if (sortOrder === 'chronological') {
      return [...filtered].reverse();
    }
    return filtered;
  }, [baseEntries, sectionFilter, sortOrder]);

  // All experience roles remain collapsed by default until clicked.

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

  useEffect(() => {
    if (!lightboxEntry) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxEntry(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [lightboxEntry]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const expandableEntryIds = useMemo(
    () =>
      timelineEntries
        .filter((entry) => {
          const nonPeriodSpecs = entry.specs.filter(
            (s) => !PERIOD_SPEC_KEYS.includes(s.label.trim().toLowerCase())
          );
          const hasImg = Boolean(entry.imageUrl.trim() && !brokenImages[entry.id]);
          return Boolean(
            entry.summary ||
              entry.tags.length > 0 ||
              hasImg ||
              entry.details ||
              nonPeriodSpecs.length > 0 ||
              entry.externalUrl
          );
        })
        .map((e) => e.id),
    [timelineEntries, brokenImages]
  );

  const allExpanded =
    expandableEntryIds.length > 0 &&
    expandableEntryIds.every((id) => Boolean(expandedIds[id]));

  const handleToggleAll = () => {
    if (allExpanded) {
      setExpandedIds({});
    } else {
      const next: Record<string, boolean> = {};
      expandableEntryIds.forEach((id) => {
        next[id] = true;
      });
      setExpandedIds(next);
    }
  };

  const nextDefaultOrder = baseEntries.reduce((max, c) => Math.max(max, c.order), 0) + 1;
  const nextDefaultTone = TONE_CYCLE[baseEntries.length % TONE_CYCLE.length];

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
    if (targetIdx < 0 || targetIdx >= timelineEntries.length) return;
    const current = timelineEntries[idx];
    const neighbor = timelineEntries[targetIdx];
    if (!current || !neighbor) return;

    setReorderingId(current.id);
    try {
      let nextCurrentOrder = neighbor.order;
      let nextNeighborOrder = current.order;
      if (nextCurrentOrder === nextNeighborOrder) {
        const baseCurrentIdx = baseEntries.findIndex((e) => e.id === current.id);
        const baseNeighborIdx = baseEntries.findIndex((e) => e.id === neighbor.id);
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
      onNotify('Timeline order updated');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not reorder experiences');
    } finally {
      setReorderingId(null);
    }
  };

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
          style={{ fontSize: 'clamp(4.8rem, 18vw, 17rem)' }}
        >
          experiences
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone={pageTone} density={19} />

      <div className="relative z-10 max-w-[1100px] w-full mx-auto px-5 sm:px-8 py-6 pb-20 flex flex-col flex-1">
        {/* Top Bar */}
        <header className="relative z-40 flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#DCE3EE]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToPortfolio}
              className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.06] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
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
            <div className="relative" ref={switcherRef}>
              <button
                type="button"
                onClick={() => setSwitcherOpen((v) => !v)}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.05] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>{building.name}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {switcherOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl rounded-none p-1.5 z-50">
                  {HOME_NAV_ITEMS.map((item) => {
                    const isCurrent = item.target.kind === 'deck' && item.target.deckId === 'guild-hall';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSwitcherOpen(false);
                          if (item.target.kind === 'hub') onOpenHub(item.target.hubId);
                          else onOpenDeck(item.target.deckId);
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
                <span>Add Experience</span>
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

        {/* Page Title & Timeline Controls */}
        <section className="mt-7 sm:mt-9 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="font-sans font-semibold text-[var(--min-primary)] tracking-[-0.03em] leading-tight"
              style={{ fontSize: 'clamp(1.95rem, 3.6vw, 2.85rem)', textWrap: 'balance' }}
            >
              {building.name}
            </h1>
            <EditablePageSubtext
              pageKey="deck-guild-hall"
              defaultText={building.description}
              onNotify={onNotify}
              label="Experiences Subtext"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {timelineEntries.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) => (prev === 'newest' ? 'chronological' : 'newest'))
                }
                className="h-[38px] px-3.5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <ArrowDownUp className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                <span>{sortOrder === 'newest' ? 'Default Order' : 'Reverse Order'}</span>
              </button>
            )}

            {expandableEntryIds.length > 0 && (
              <button
                type="button"
                onClick={handleToggleAll}
                className="h-[38px] px-3.5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                {allExpanded ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                    <span>Collapse All</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                    <span>Expand All</span>
                  </>
                )}
              </button>
            )}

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

        {/* Section Filter Bar */}
        {(isOwner || availableSections.length > 2) && (
          <div
            onMouseLeave={() => setHoveredSection(null)}
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            {availableSections.map((sec) => {
              const active = sectionFilter === sec;
              const isFocused = hoveredSection === sec;
              const isReceded = hoveredSection !== null && !isFocused;
              const count = sectionCounts[sec] ?? 0;
              const matchedCustomSeg = customExperienceSegments.find(
                (seg) => seg.title.trim().toLowerCase() === sec.trim().toLowerCase()
              );
              return (
                <div key={sec} className="inline-flex items-center">
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredSection(sec)}
                    onMouseLeave={() => setHoveredSection((prev) => (prev === sec ? null : prev))}
                    onClick={() => setSectionFilter(sec)}
                    className={`h-[36px] px-4 rounded-none border text-xs inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap ${
                      isFocused
                        ? 'relative z-20 scale-[1.08] -translate-y-0.5 bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold shadow-md'
                        : isReceded
                          ? 'opacity-30 scale-[0.94] bg-white/45 backdrop-blur-[2px] border-[#CFD8E6] text-[#475569]'
                          : active
                            ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold'
                            : 'bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border-[#CFD8E6] text-[var(--min-heading)] font-medium'
                    }`}
                  >
                    <span>{sec}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        isFocused || active ? 'text-white/85' : 'text-[#64748B]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                  {isOwner && matchedCustomSeg && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSegment(matchedCustomSeg);
                        setSegmentModalOpen(true);
                      }}
                      aria-label={`Edit ${sec} segment`}
                      className="h-[36px] w-[34px] -ml-[1px] rounded-none border border-[#CFD8E6] bg-white/70 hover:bg-white hover:border-[var(--min-primary)] inline-flex items-center justify-center text-[var(--min-primary)] cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}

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
          </div>
        )}

        {/* Text-Only Vertical Experience Timeline */}
        <main className="mt-8 sm:mt-10 flex-1">
          {timelineEntries.length === 0 ? (
            <div className="max-w-lg w-full mx-auto rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--min-card-border)] p-8 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 mx-auto bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] flex items-center justify-center text-[var(--min-primary)]">
                <Award className="w-5 h-5" />
              </div>
              <p className="font-sans text-lg font-semibold text-[var(--min-heading)]">
                {sectionFilter === 'All'
                  ? 'No Experience Milestones Yet'
                  : `No ${sectionFilter} Entries Yet`}
              </p>
              <p className="text-xs text-[#475569]">
                Add club leadership, society roles, internships, or debate milestones to build your timeline.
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
                  Add Experience
                </button>
              )}
            </div>
          ) : (
            <div onMouseLeave={() => setHoveredId(null)} className="relative max-w-[960px]">
              {/* Continuous Vertical Spine Track */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-4 bottom-4 left-[9px] sm:left-[15px] md:left-[183px] w-[2px] bg-gradient-to-b from-[var(--min-primary)] via-[#CBD6EA] to-transparent"
              />

              <ol className="space-y-8 sm:space-y-10">
                {timelineEntries.map((entry, idx) => {
                  const tonePalette = getMinimalPalette(
                    entry.accentTone || TONE_CYCLE[idx % TONE_CYCLE.length]
                  );
                  const periodLabel = extractExperiencePeriod(entry, idx + 1);
                  const hasCustomDates = entry.specs.some((spec) =>
                    PERIOD_SPEC_KEYS.includes(spec.label.trim().toLowerCase())
                  );
                  const isExpanded = Boolean(expandedIds[entry.id]);
                  const isFocused = hoveredId === entry.id;
                  const isReceded = hoveredId !== null && !isFocused;
                  const nonPeriodSpecs = entry.specs.filter(
                    (s) => !PERIOD_SPEC_KEYS.includes(s.label.trim().toLowerCase())
                  );
                  const imgUrl = entry.imageUrl.trim();
                  const hasImage = Boolean(imgUrl && !brokenImages[entry.id]);
                  const hasExpandableContent = Boolean(
                    entry.summary ||
                      entry.tags.length > 0 ||
                      hasImage ||
                      entry.details ||
                      nonPeriodSpecs.length > 0 ||
                      entry.externalUrl
                  );

                  return (
                    <li
                      key={entry.id}
                      onMouseEnter={() => setHoveredId(entry.id)}
                      onMouseLeave={() => setHoveredId((prev) => (prev === entry.id ? null : prev))}
                      style={
                        {
                          '--seg-primary': tonePalette.primary,
                          '--seg-heading': tonePalette.heading,
                          '--seg-kicker': tonePalette.kicker,
                          '--seg-soft-bg': tonePalette.softBg,
                          '--seg-soft-border': tonePalette.softBorder,
                          '--seg-card-border': tonePalette.cardBorder,
                        } as React.CSSProperties
                      }
                      className={`relative grid grid-cols-1 md:grid-cols-[164px_38px_1fr] items-start transition-all duration-300 ${
                        isFocused ? 'z-20' : isReceded ? 'opacity-35 scale-[0.985]' : ''
                      }`}
                    >
                      {/* Desktop Left Period Column */}
                      <div className="hidden md:flex flex-col items-end pr-4 pt-3 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none border text-xs font-semibold tracking-tight transition-all duration-200 ${
                            isFocused
                              ? 'bg-[var(--seg-primary)] border-[var(--seg-primary)] text-white shadow-sm'
                              : 'bg-white/55 backdrop-blur-[2px] border-[var(--seg-soft-border)] text-[var(--seg-primary)]'
                          }`}
                        >
                          <Calendar className="w-3 h-3 shrink-0 opacity-80" />
                          <span>{periodLabel}</span>
                        </span>
                        {entry.category &&
                          entry.category.trim().toLowerCase() !== periodLabel.toLowerCase() && (
                            <span className="text-[11px] font-medium text-[#64748B] mt-1.5">
                              {entry.category}
                            </span>
                          )}
                      </div>

                      {/* Spine Node Marker */}
                      <div className="hidden md:flex justify-center pt-4 relative z-10">
                        <span
                          className={`w-4 h-4 rounded-none border-2 transition-all duration-200 flex items-center justify-center ${
                            isFocused || idx === 0
                              ? 'bg-[var(--seg-primary)] border-[var(--seg-primary)] scale-110 shadow-[0_0_0_5px_rgba(109,40,217,0.14)]'
                              : 'bg-white border-[var(--seg-primary)]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 ${
                              isFocused || idx === 0 ? 'bg-white' : 'bg-[var(--seg-primary)]'
                            }`}
                          />
                        </span>
                      </div>

                      {/* Mobile Spine Node + Period Header */}
                      <div className="md:hidden pl-6 sm:pl-10 mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          aria-hidden="true"
                          className={`absolute left-[2px] sm:left-[8px] top-1.5 w-4 h-4 rounded-none border-2 flex items-center justify-center ${
                            isFocused || idx === 0
                              ? 'bg-[var(--seg-primary)] border-[var(--seg-primary)]'
                              : 'bg-white border-[var(--seg-primary)]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 ${
                              isFocused || idx === 0 ? 'bg-white' : 'bg-[var(--seg-primary)]'
                            }`}
                          />
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--seg-soft-border)] text-[11px] font-semibold text-[var(--seg-primary)] whitespace-nowrap">
                          <Calendar className="w-3 h-3 shrink-0 opacity-80" />
                          <span>{periodLabel}</span>
                        </span>
                        {entry.category &&
                          entry.category.trim().toLowerCase() !== periodLabel.toLowerCase() && (
                            <span className="text-[11px] text-[#64748B] font-medium whitespace-nowrap">
                              {entry.category}
                            </span>
                          )}
                      </div>

                      {/* Milestone Text-Only Frosted Card */}
                      <div className="pl-6 sm:pl-10 md:pl-0">
                        <article
                          className={`relative rounded-none bg-white/58 hover:bg-white/78 backdrop-blur-[3px] border transition-all duration-300 overflow-hidden ${
                            isFocused
                              ? 'scale-[1.015] -translate-y-0.5 border-[var(--seg-primary)] shadow-[0_18px_38px_rgba(15,23,42,0.1)]'
                              : 'border-[var(--seg-card-border)] shadow-[0_6px_18px_rgba(15,23,42,0.03)]'
                          }`}
                        >
                          <div className="relative z-10 h-[3px] w-full bg-[var(--seg-primary)]" aria-hidden="true" />

                          <WatermarkIndex
                            index={idx + 1}
                            className="text-[var(--seg-primary)] opacity-[0.18]"
                          />

                          <div className="relative z-10 pl-16 sm:pl-28 pr-4 sm:pr-6 py-4 sm:py-6">
                            <div className="flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-3">
                              <div
                                role={hasExpandableContent ? 'button' : undefined}
                                tabIndex={hasExpandableContent ? 0 : undefined}
                                onClick={
                                  hasExpandableContent ? () => toggleExpand(entry.id) : undefined
                                }
                                onKeyDown={
                                  hasExpandableContent
                                    ? (e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          toggleExpand(entry.id);
                                        }
                                      }
                                    : undefined
                                }
                                aria-expanded={hasExpandableContent ? isExpanded : undefined}
                                className={`flex-1 min-w-0 ${
                                  hasExpandableContent
                                    ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--seg-primary)]'
                                    : ''
                                }`}
                              >
                                {(entry.category || hasCustomDates) && (
                                  <div className="hidden md:flex flex-wrap items-center gap-2 mb-1.5">
                                    {entry.category && (
                                      <span className="text-[11px] font-medium text-[#64748B]">
                                        {entry.category}
                                      </span>
                                    )}
                                    {hasCustomDates && (
                                      <span className="text-[11px] font-medium text-[var(--seg-primary)]">
                                        {entry.category ? `· ${periodLabel}` : periodLabel}
                                      </span>
                                    )}
                                  </div>
                                )}

                                <h2
                                  className="font-sans font-semibold text-[var(--seg-heading)] tracking-[-0.02em] leading-snug"
                                  style={{ fontSize: 'clamp(1.06rem, 2.2vw, 1.5rem)' }}
                                >
                                  {entry.title}
                                </h2>

                                {entry.subtitle && (
                                  <p className="text-xs sm:text-sm font-medium text-[var(--seg-kicker)] mt-1">
                                    {entry.subtitle}
                                  </p>
                                )}
                              </div>

                              {(isOwner || hasExpandableContent) && (
                                <div className="flex items-center justify-end gap-1.5 shrink-0 w-full sm:w-auto">
                                  {isOwner && timelineEntries.length > 1 && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={idx === 0 || reorderingId !== null}
                                        onClick={() => handleMoveWithinList(idx, -1)}
                                        aria-label={`Move ${entry.title} up`}
                                        title="Move up"
                                        className="w-8 h-8 rounded-none bg-white/55 hover:bg-[var(--seg-soft-bg)] border border-[#CFD8E6] hover:border-[var(--seg-primary)] text-[var(--seg-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                      >
                                        <ArrowUp className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={
                                          idx === timelineEntries.length - 1 || reorderingId !== null
                                        }
                                        onClick={() => handleMoveWithinList(idx, 1)}
                                        aria-label={`Move ${entry.title} down`}
                                        title="Move down"
                                        className="w-8 h-8 rounded-none bg-white/55 hover:bg-[var(--seg-soft-bg)] border border-[#CFD8E6] hover:border-[var(--seg-primary)] text-[var(--seg-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                      >
                                        <ArrowDown className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}

                                  {isOwner && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingCard(entry);
                                        setEditorOpen(true);
                                      }}
                                      aria-label={`Edit ${entry.title}`}
                                      title="Edit role & dates"
                                      className="h-8 px-2.5 rounded-none bg-white/55 hover:bg-[var(--seg-primary)] border border-[var(--seg-soft-border)] hover:border-[var(--seg-primary)] text-[var(--seg-primary)] hover:text-white inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Edit / Dates</span>
                                    </button>
                                  )}

                                  {hasExpandableContent && (
                                    <button
                                      type="button"
                                      onClick={() => toggleExpand(entry.id)}
                                      aria-label={
                                        isExpanded ? 'Collapse details' : 'Expand details'
                                      }
                                      aria-expanded={isExpanded}
                                      className="h-8 px-2.5 rounded-none bg-white/55 hover:bg-[var(--seg-soft-bg)] border border-[#CFD8E6] hover:border-[var(--seg-primary)] text-[11px] font-medium text-[var(--seg-heading)] inline-flex items-center gap-1 transition-colors cursor-pointer"
                                    >
                                      <span>{isExpanded ? 'Hide' : 'Details'}</span>
                                      {isExpanded ? (
                                        <ChevronUp className="w-3.5 h-3.5" />
                                      ) : (
                                        <ChevronDown className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {isExpanded && hasExpandableContent && (
                              <div className="mt-5 pt-4 border-t border-[#DCE3EE] space-y-4">
                                {entry.summary && (
                                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                                    {entry.summary}
                                  </p>
                                )}

                                {entry.tags.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {entry.tags.map((tag) => (
                                      <span
                                        key={tag}
                                        className="px-2.5 py-1 rounded-none bg-[var(--seg-soft-bg)] border border-[var(--seg-soft-border)] text-[11px] font-medium text-[var(--seg-primary)]"
                                      >
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {hasImage && (
                                  <div>
                                    <button
                                      type="button"
                                      onClick={() => setLightboxEntry(entry)}
                                      className="group/photo relative block w-full max-w-[260px] sm:max-w-[300px] aspect-square rounded-none overflow-hidden bg-[#F1F5F9] border border-[#DCE3EE] hover:border-[var(--seg-primary)] transition-colors cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[var(--seg-primary)]"
                                    >
                                      <img
                                        src={imgUrl.startsWith('/') ? encodeURI(imgUrl) : imgUrl}
                                        alt={entry.title}
                                        referrerPolicy="no-referrer"
                                        onError={() =>
                                          setBrokenImages((prev) => ({ ...prev, [entry.id]: true }))
                                        }
                                        className="w-full h-full object-cover transition-transform duration-300 group-hover/photo:scale-[1.02]"
                                      />
                                      <span className="absolute bottom-2.5 right-2.5 h-7 px-2.5 rounded-none bg-white/92 border border-[#CBD6EA] text-[11px] font-medium text-[var(--seg-heading)] inline-flex items-center gap-1 opacity-0 group-hover/photo:opacity-100 transition-opacity shadow-sm">
                                        <Expand className="w-3 h-3 text-[var(--seg-primary)]" />
                                        <span>View Photo</span>
                                      </span>
                                    </button>
                                  </div>
                                )}

                                {entry.details && (
                                  <p className="text-xs sm:text-sm text-[#334155] leading-relaxed whitespace-pre-line">
                                    {entry.details}
                                  </p>
                                )}

                                {nonPeriodSpecs.length > 0 && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                    {nonPeriodSpecs.map((spec, sIdx) => (
                                      <div
                                        key={`${spec.label}-${sIdx}`}
                                        className="p-3 rounded-none bg-white/55 border border-[#DCE3EE]"
                                      >
                                        <p className="text-[11px] text-[#64748B]">{spec.label}</p>
                                        <p className="text-xs sm:text-sm font-medium text-[var(--seg-heading)] mt-0.5 tabular-nums">
                                          {spec.value}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {entry.externalUrl && (
                                  <div className="pt-1">
                                    <a
                                      href={entry.externalUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-2 h-[38px] px-4 rounded-none bg-[var(--seg-primary)] hover:opacity-90 text-white text-xs font-medium transition-opacity"
                                    >
                                      <span>{entry.externalLabel || 'Open Highlight'}</span>
                                      <ArrowUpRight className="w-3.5 h-3.5" />
                                    </a>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </article>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </main>
      </div>

      {/* Fullscreen Role / Club Photo Lightbox */}
      {lightboxEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F172A]/82 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="experience-lightbox-title"
          onClick={() => setLightboxEntry(null)}
        >
          <div
            className="relative w-full max-w-[920px] max-h-[90dvh] overflow-y-auto rounded-none bg-white border border-[#CBD6EA] shadow-2xl text-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E2E8F0]">
              <div className="min-w-0">
                <h2
                  id="experience-lightbox-title"
                  className="font-sans text-base sm:text-lg font-semibold text-[#0F172A] truncate"
                >
                  {lightboxEntry.title}
                </h2>
                {lightboxEntry.subtitle && (
                  <p className="text-xs text-[#64748B] mt-0.5 truncate">{lightboxEntry.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxEntry(null)}
                aria-label="Close photo preview"
                className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {lightboxEntry.imageUrl.trim() && (
              <div className="bg-[#F1F5F9] flex items-center justify-center p-4 max-h-[75dvh] overflow-hidden">
                <img
                  src={
                    lightboxEntry.imageUrl.trim().startsWith('/')
                      ? encodeURI(lightboxEntry.imageUrl.trim())
                      : lightboxEntry.imageUrl.trim()
                  }
                  alt={lightboxEntry.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[70dvh] object-contain"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Owner Admin Modal */}
      <OwnerCardModal
        open={editorOpen}
        defaultDeckId="guild-hall"
        defaultCategory={sectionFilter !== 'All' ? sectionFilter : 'Club Leadership'}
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

      {/* Owner Add / Edit Experience Segment Modal */}
      <CustomSegmentModal
        open={segmentModalOpen}
        scope="guild-hall"
        scopeLabel="Experiences"
        editingSegment={editingSegment}
        defaultOrder={customExperienceSegments.length + 1}
        allowLayoutChoice={false}
        defaultLayout="timeline"
        defaultTone="violet"
        onClose={() => {
          setSegmentModalOpen(false);
          setEditingSegment(null);
        }}
        onDeleted={() => setSectionFilter('All')}
        onNotify={onNotify}
      />
    </div>
  );
}
