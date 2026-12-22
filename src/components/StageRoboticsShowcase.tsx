import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Edit3,
  Mail,
  Plus,
  Sparkles,
} from 'lucide-react';
import { getMinimalPalette, TONE_CYCLE } from '../data/cardThemes';
import { BUILDING_MAP, HOME_NAV_ITEMS } from '../data/seedData';
import { usePortfolio } from '../context/PortfolioContext';
import { CustomSegment, DeckId, HubId, PortfolioCard } from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { OwnerCardModal } from './OwnerCardModal';
import { ShowcaseMediaFrame } from './ShowcaseMediaFrame';
import { GrabCadIcon } from './Stage1Home';
import { WatermarkIndex } from './WatermarkIndex';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';

interface StageRoboticsShowcaseProps {
  deckId?: 'cad-lab' | 'robotics-workshop';
  onBackToHub: () => void;
  onOpenPortfolio: () => void;
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId) => void;
  onOpenCustomSegment?: (segmentId: string) => void;
  onOpenContact: () => void;
  onOpenProfileLinks?: () => void;
  onOpenCloudinarySettings: () => void;
  onNotify: (msg: string) => void;
}

export function StageRoboticsShowcase({
  deckId = 'robotics-workshop',
  onBackToHub,
  onOpenPortfolio,
  onGoHome,
  onOpenHub,
  onOpenDeck,
  onOpenCustomSegment,
  onOpenContact,
  onOpenProfileLinks,
  onOpenCloudinarySettings,
  onNotify,
}: StageRoboticsShowcaseProps) {
  const {
    cards,
    customSegments,
    profileLinks,
    isOwner,
    usingFirestoreData,
    duplicateCount,
    seedStarterCardsToCloud,
    deduplicateCloudCards,
  } = usePortfolio();

  const grabcadUrl = useMemo(() => {
    const trimmed = profileLinks.grabcad.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return '';
    return `https://${trimmed}`;
  }, [profileLinks.grabcad]);

  const isCadLab = deckId === 'cad-lab';
  const showGrabCadOption = isCadLab && (Boolean(grabcadUrl) || (isOwner && Boolean(onOpenProfileLinks)));

  const building = BUILDING_MAP[deckId];
  const pageTone = building.accentTone;
  const minPalette = getMinimalPalette(pageTone);
  const minimalWatermark = deckId === 'cad-lab' ? 'cad lab' : 'robotics';

  const [activeIndex, setActiveIndex] = useState(0);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [hoveredTabIdx, setHoveredTabIdx] = useState<number | null>(null);
  const [hoveredNavControl, setHoveredNavControl] = useState<'prev' | 'next' | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<PortfolioCard | null>(null);
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomSegment | null>(null);
  const [seedingCloud, setSeedingCloud] = useState(false);
  const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  const customProjectSegments = useMemo(
    () =>
      customSegments
        .filter((s) => s.scope === 'hub-projects')
        .sort((a, b) => a.order - b.order),
    [customSegments]
  );

  const entries = useMemo(
    () => cards.filter((c) => c.deckId === deckId).sort((a, b) => a.order - b.order),
    [cards, deckId]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [deckId]);

  useEffect(() => {
    if (entries.length === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= entries.length) {
      setActiveIndex(entries.length - 1);
    }
  }, [entries.length, activeIndex]);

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

  // ArrowLeft / ArrowRight navigation between tabs
  useEffect(() => {
    if (editorOpen || entries.length <= 1) return;
    const handleKey = (e: KeyboardEvent) => {
      if (document.querySelector('[data-media-lightbox="true"]')) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % entries.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + entries.length) % entries.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [editorOpen, entries.length]);

  const activeEntry = entries[activeIndex] || null;
  const nextDefaultOrder = entries.reduce((max, c) => Math.max(max, c.order), 0) + 1;
  const nextDefaultTone = TONE_CYCLE[entries.length % TONE_CYCLE.length];

  const handlePrevTab = () => {
    if (entries.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + entries.length) % entries.length);
  };

  const handleNextTab = () => {
    if (entries.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % entries.length);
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
      onNotify(removed > 0 ? `Cleaned ${removed} duplicate entries` : 'No duplicates found');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not clean duplicates');
    } finally {
      setCleaningDuplicates(false);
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
          style={{ fontSize: 'clamp(5.2rem, 19vw, 18rem)' }}
        >
          {minimalWatermark}
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone={pageTone} density={19} />

      <div className="relative z-10 max-w-[1160px] w-full mx-auto px-5 sm:px-8 py-6 pb-16 flex flex-col flex-1">
        {/* Top Bar */}
        <header className="relative z-40 flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#DCE3EE]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToHub}
              className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.06] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Projects</span>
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
                <span>{building.name}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {switcherOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl rounded-none p-1.5 z-50">
                  {HOME_NAV_ITEMS.map((item) => {
                    const isCurrent = item.target.kind === 'hub' && item.target.hubId === 'projects';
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
                <span>Add Project</span>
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

        {/* Page Title & Owner Sync Actions */}
        <section className="mt-7 sm:mt-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="font-sans font-semibold text-[var(--min-primary)] tracking-[-0.03em] leading-tight"
              style={{ fontSize: 'clamp(1.95rem, 3.6vw, 2.85rem)', textWrap: 'balance' }}
            >
              {building.name}
            </h1>
            <EditablePageSubtext
              pageKey={`deck-${deckId}`}
              defaultText={building.description}
              onNotify={onNotify}
              label={`${building.name} Subtext`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {showGrabCadOption && (
              grabcadUrl ? (
                <a
                  href={grabcadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group h-[42px] px-4 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] hover:scale-[1.05] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-white transition-all duration-200 whitespace-nowrap"
                >
                  <GrabCadIcon className="w-4 h-4 shrink-0" />
                  <span>GrabCAD Profile</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onOpenProfileLinks}
                  className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-dashed border-[var(--min-soft-border)] hover:border-[var(--min-primary)] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-primary)] transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <GrabCadIcon className="w-4 h-4 shrink-0" />
                  <span>Add GrabCAD Profile</span>
                </button>
              )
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

        {/* Projects Segment Switcher Bar */}
        {(isOwner || customProjectSegments.length > 0) && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenDeck('cad-lab')}
              className={`h-[36px] px-3.5 rounded-none border text-xs font-medium transition-all cursor-pointer ${
                deckId === 'cad-lab'
                  ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold'
                  : 'bg-white/55 hover:bg-white border-[#CFD8E6] text-[var(--min-heading)] hover:border-[var(--min-primary)]'
              }`}
            >
              CAD Lab
            </button>
            <button
              type="button"
              onClick={() => onOpenDeck('robotics-workshop')}
              className={`h-[36px] px-3.5 rounded-none border text-xs font-medium transition-all cursor-pointer ${
                deckId === 'robotics-workshop'
                  ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold'
                  : 'bg-white/55 hover:bg-white border-[#CFD8E6] text-[var(--min-heading)] hover:border-[var(--min-primary)]'
              }`}
            >
              Robotics / Electronics
            </button>

            {customProjectSegments.map((seg) => (
              <div key={seg.id} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => onOpenCustomSegment?.(seg.id)}
                  className="h-[36px] px-3.5 rounded-none border border-[#CFD8E6] bg-white/55 hover:bg-white hover:border-[var(--min-primary)] text-xs font-medium text-[var(--min-heading)] transition-all cursor-pointer"
                >
                  {seg.title}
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
                className="h-[36px] px-3.5 rounded-none border border-dashed border-[var(--min-soft-border)] hover:border-[var(--min-primary)] bg-white/45 hover:bg-white text-xs font-medium text-[var(--min-primary)] inline-flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Segment</span>
              </button>
            )}
          </div>
        )}

        {/* Entry Tabs Selector Bar */}
        {entries.length > 0 && (
          <div
            onMouseLeave={() => setHoveredTabIdx(null)}
            className="mt-6 flex flex-wrap items-center gap-3 sm:gap-3.5"
          >
            {entries.map((entry, idx) => {
              const isSelected = idx === activeIndex;
              const isFocused = hoveredTabIdx === idx;
              const isReceded = hoveredTabIdx !== null && !isFocused;

              return (
                <button
                  key={entry.id}
                  type="button"
                  onMouseEnter={() => setHoveredTabIdx(idx)}
                  onMouseLeave={() => setHoveredTabIdx((prev) => (prev === idx ? null : prev))}
                  onClick={() => setActiveIndex(idx)}
                  className={`relative overflow-hidden h-[42px] pl-10 pr-4 rounded-none border text-xs sm:text-[13px] inline-flex items-center transition-all duration-200 cursor-pointer max-w-full ${
                    isFocused
                      ? 'z-20 scale-[1.06] -translate-y-0.5 bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold shadow-md'
                      : isReceded
                        ? 'opacity-30 scale-[0.94] bg-white/45 backdrop-blur-[2px] border-[#CFD8E6] text-[#475569]'
                        : isSelected
                          ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold'
                          : 'bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border-[#CFD8E6] text-[var(--min-heading)] font-medium hover:border-[var(--min-primary)]'
                  }`}
                >
                  <WatermarkIndex
                    index={idx + 1}
                    variant="compact"
                    className={
                      isFocused || isSelected
                        ? 'text-white opacity-[0.28]'
                        : 'text-[var(--min-primary)] opacity-[0.24]'
                    }
                  />
                  <span className="relative z-10 truncate">{entry.title}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Main Spacious Entry Tab Panel */}
        <main className="mt-6 flex-1 flex flex-col justify-center">
          {entries.length === 0 || !activeEntry ? (
            <div className="max-w-lg w-full mx-auto rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--min-card-border)] p-8 text-center space-y-3 shadow-sm">
              <p className="font-sans text-lg font-semibold text-[var(--min-heading)]">
                No {building.name} Entries Yet
              </p>
              <p className="text-xs text-[#475569]">
                {deckId === 'cad-lab'
                  ? 'Add your first CAD model, assembly render, simulation video, and technical breakdown.'
                  : 'Add your first robotics or electronics build with photos, video, and technical notes.'}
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
                  Add First Project
                </button>
              )}
            </div>
          ) : (
            <article className="relative w-full rounded-none bg-white/62 backdrop-blur-[3px] border border-[var(--min-card-border)] shadow-[0_12px_36px_rgba(15,23,42,0.05)] overflow-hidden transition-all duration-300">
              {/* Top Minimal Emerald Accent Strip */}
              <div className="h-[4px] w-full bg-[var(--min-primary)]" aria-hidden="true" />

              <div className="p-5 sm:p-8 lg:p-10 space-y-6 sm:space-y-7">
                {/* Tab Entry Meta Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center h-[32px] px-3.5 rounded-none bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] text-xs font-semibold text-[var(--min-primary)]">
                      {activeEntry.category || building.shortName}
                    </span>
                    <span className="text-xs font-medium text-[#64748B] tabular-nums">
                      Entry {String(activeIndex + 1).padStart(2, '0')} of{' '}
                      {String(entries.length).padStart(2, '0')}
                    </span>
                  </div>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCard(activeEntry);
                        setEditorOpen(true);
                      }}
                      className="h-[36px] px-3.5 rounded-none bg-[var(--min-soft-bg)] hover:bg-[var(--min-primary)] border border-[var(--min-soft-border)] hover:border-[var(--min-primary)] text-xs font-medium text-[var(--min-primary)] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Entry</span>
                    </button>
                  )}
                </div>

                {/* Large Image / Video Showcase */}
                <ShowcaseMediaFrame
                  entry={activeEntry}
                  isOwner={isOwner}
                  onEditMedia={() => {
                    setEditingCard(activeEntry);
                    setEditorOpen(true);
                  }}
                />

                {/* Text Content Underneath Media */}
                <div className="space-y-4 pt-1">
                  <div>
                    <h2
                      className="font-sans font-semibold text-[var(--min-heading)] tracking-[-0.025em] leading-tight"
                      style={{ fontSize: 'clamp(1.45rem, 2.8vw, 2.15rem)' }}
                    >
                      {activeEntry.title}
                    </h2>
                    {activeEntry.subtitle && (
                      <p className="text-sm sm:text-base font-medium text-[var(--min-kicker)] mt-1">
                        {activeEntry.subtitle}
                      </p>
                    )}
                  </div>

                  {(activeEntry.summary || activeEntry.details) && (
                    <div className="space-y-3 max-w-4xl">
                      {activeEntry.summary && (
                        <p className="text-sm sm:text-base text-[#0F172A] font-medium leading-relaxed">
                          {activeEntry.summary}
                        </p>
                      )}
                      {activeEntry.details && (
                        <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed whitespace-pre-line">
                          {activeEntry.details}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Specs Grid */}
                  {activeEntry.specs.length > 0 && (
                    <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {activeEntry.specs.map((spec, idx) => (
                        <div
                          key={`${spec.label}-${idx}`}
                          className="p-3.5 rounded-none bg-white/55 border border-[#DCE3EE]"
                        >
                          <p className="text-[11px] text-[#64748B]">{spec.label}</p>
                          <p className="text-xs sm:text-sm font-medium text-[var(--min-heading)] mt-0.5 tabular-nums">
                            {spec.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Tags + External Link Footer */}
                  {(activeEntry.tags.length > 0 || activeEntry.externalUrl || showGrabCadOption) && (
                    <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
                      {activeEntry.tags.length > 0 ? (
                        <p className="text-xs text-[#64748B]">
                          Tools &amp; Focus:{' '}
                          <span className="text-[var(--min-heading)] font-medium">
                            {activeEntry.tags.join(' · ')}
                          </span>
                        </p>
                      ) : (
                        <span />
                      )}

                      <div className="flex flex-wrap items-center gap-2.5">
                        {showGrabCadOption && (
                          grabcadUrl ? (
                            <a
                              href={grabcadUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={`group inline-flex items-center gap-2 h-[42px] px-5 rounded-none text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                                activeEntry.externalUrl
                                  ? 'bg-white/75 hover:bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] hover:border-[var(--min-primary)] text-[var(--min-primary)]'
                                  : 'bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] text-white'
                              }`}
                            >
                              <GrabCadIcon className="w-4 h-4 shrink-0" />
                              <span>Visit GrabCAD Profile</span>
                              <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={onOpenProfileLinks}
                              className="inline-flex items-center gap-2 h-[42px] px-5 rounded-none bg-white/60 hover:bg-[var(--min-soft-bg)] border border-dashed border-[var(--min-soft-border)] hover:border-[var(--min-primary)] text-[var(--min-primary)] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <GrabCadIcon className="w-4 h-4 shrink-0" />
                              <span>Add GrabCAD Profile</span>
                            </button>
                          )
                        )}

                        {activeEntry.externalUrl && (
                          <a
                            href={activeEntry.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 h-[42px] px-5 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                          >
                            <span>{activeEntry.externalLabel || 'Open Project Link'}</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </article>
          )}

          {/* Previous / Next Entry Tab Buttons */}
          {entries.length > 1 && (
            <div
              onMouseLeave={() => setHoveredNavControl(null)}
              className="mt-6 flex flex-wrap items-center justify-between gap-3"
            >
              <button
                type="button"
                onMouseEnter={() => setHoveredNavControl('prev')}
                onMouseLeave={() =>
                  setHoveredNavControl((prev) => (prev === 'prev' ? null : prev))
                }
                onClick={handlePrevTab}
                className={`h-[46px] px-6 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border inline-flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer ${
                  hoveredNavControl === 'prev'
                    ? 'z-20 scale-[1.06] -translate-y-0.5 border-[var(--min-primary)] shadow-md'
                    : hoveredNavControl !== null
                      ? 'opacity-30 scale-[0.95] border-[#CFD8E6]'
                      : 'border-[#CFD8E6]'
                }`}
              >
                <ChevronLeft className="w-4 h-4 text-[var(--min-primary)]" />
                <span>Previous</span>
              </button>

              <span className="text-xs font-medium text-[#64748B] tabular-nums">
                {String(activeIndex + 1).padStart(2, '0')} /{' '}
                {String(entries.length).padStart(2, '0')}
              </span>

              <button
                type="button"
                onMouseEnter={() => setHoveredNavControl('next')}
                onMouseLeave={() =>
                  setHoveredNavControl((prev) => (prev === 'next' ? null : prev))
                }
                onClick={handleNextTab}
                className={`h-[46px] px-6 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] text-white inline-flex items-center gap-2.5 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer ${
                  hoveredNavControl === 'next'
                    ? 'z-20 scale-[1.06] -translate-y-0.5 shadow-lg'
                    : hoveredNavControl !== null
                      ? 'opacity-30 scale-[0.95]'
                      : ''
                }`}
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Owner Admin Entry Editor Modal */}
      <OwnerCardModal
        open={editorOpen}
        defaultDeckId={deckId}
        defaultAccentTone={nextDefaultTone}
        defaultOrder={nextDefaultOrder}
        editingCard={editingCard}
        onClose={() => setEditorOpen(false)}
        onOpenCloudinarySettings={onOpenCloudinarySettings}
        onNotify={onNotify}
      />

      {/* Owner Admin Add / Edit Project Segment Modal */}
      <CustomSegmentModal
        open={segmentModalOpen}
        scope="hub-projects"
        scopeLabel="Projects"
        editingSegment={editingSegment}
        defaultOrder={customProjectSegments.reduce((max, s) => Math.max(max, s.order), 2) + 1}
        defaultLayout="showcase"
        defaultTone={pageTone}
        onClose={() => setSegmentModalOpen(false)}
        onCreated={(created) => onOpenCustomSegment?.(created.id)}
        onNotify={onNotify}
      />
    </div>
  );
}
