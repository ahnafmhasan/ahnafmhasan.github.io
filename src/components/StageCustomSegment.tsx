import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Film,
  Image as ImageIcon,
  Images,
  Mail,
  Plus,
  X,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { getMinimalPalette, TONE_CYCLE } from '../data/cardThemes';
import { HOME_NAV_ITEMS } from '../data/seedData';
import { CustomSegment, DeckId, HubId, PortfolioCard } from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { OwnerCardModal } from './OwnerCardModal';
import { buildShowcasePlaylist, ShowcaseMediaFrame } from './ShowcaseMediaFrame';
import { WatermarkIndex } from './WatermarkIndex';

interface StageCustomSegmentProps {
  segment: CustomSegment;
  returnLabel: string;
  onBack: () => void;
  onOpenPortfolio: () => void;
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId) => void;
  onOpenCustomSegment: (segmentId: string) => void;
  onOpenContact: () => void;
  onOpenCloudinarySettings: () => void;
  onNotify: (msg: string) => void;
}

const DATE_SPEC_KEYS = new Set([
  'period',
  'years',
  'year',
  'duration',
  'timeline',
  'session',
  'batch',
  'dates',
  'date',
  'issued',
]);

function extractEntryDate(card: PortfolioCard): { period: string; otherSpecs: PortfolioCard['specs'] } {
  const periodSpec = card.specs.find((s) => DATE_SPEC_KEYS.has(s.label.trim().toLowerCase()));
  const otherSpecs = card.specs.filter((s) => !DATE_SPEC_KEYS.has(s.label.trim().toLowerCase()));
  return {
    period: periodSpec?.value?.trim() || '',
    otherSpecs,
  };
}

export function StageCustomSegment({
  segment,
  returnLabel,
  onBack,
  onOpenPortfolio,
  onGoHome,
  onOpenHub,
  onOpenDeck,
  onOpenCustomSegment,
  onOpenContact,
  onOpenCloudinarySettings,
  onNotify,
}: StageCustomSegmentProps) {
  const { cards, customSegments, isOwner, updateCard } = usePortfolio();

  const palette = getMinimalPalette(segment.accentTone || 'cyan');
  const minimalWatermark = segment.title.trim().toLowerCase() || 'segment';

  const siblingSegments = useMemo(
    () =>
      customSegments
        .filter((s) => s.scope === segment.scope)
        .sort((a, b) => a.order - b.order),
    [customSegments, segment.scope]
  );

  const entries = useMemo(
    () =>
      cards
        .filter((c) => c.deckId === 'custom-segment' && c.category === segment.id)
        .sort((a, b) => a.order - b.order),
    [cards, segment.id]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<PortfolioCard | null>(null);
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [creatingSegment, setCreatingSegment] = useState(false);
  const [lightboxCard, setLightboxCard] = useState<PortfolioCard | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveIndex(0);
    setHoveredIdx(null);
    setLightboxCard(null);
  }, [segment.id]);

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

  useEffect(() => {
    if (!lightboxCard) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[data-media-lightbox="true"]')) {
        setLightboxCard(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxCard]);

  const activeEntry = entries[activeIndex] || null;
  const nextDefaultOrder = entries.reduce((max, c) => Math.max(max, c.order), 0) + 1;
  const nextDefaultTone = TONE_CYCLE[entries.length % TONE_CYCLE.length];

  const handleMoveEntry = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= entries.length || reorderingId) return;

    const current = entries[index];
    const neighbor = entries[targetIndex];
    const currentOrder = current.order === neighbor.order ? index + 1 : current.order;
    const neighborOrder = current.order === neighbor.order ? targetIndex + 1 : neighbor.order;

    setReorderingId(current.id);
    try {
      await Promise.all([
        updateCard(current.id, {
          deckId: current.deckId,
          title: current.title,
          subtitle: current.subtitle,
          summary: current.summary,
          details: current.details,
          imageUrl: current.imageUrl,
          galleryImages: current.galleryImages || [],
          category: current.category,
          tags: current.tags,
          specs: current.specs,
          externalUrl: current.externalUrl,
          externalLabel: current.externalLabel,
          accentTone: current.accentTone,
          order: neighborOrder,
        }),
        updateCard(neighbor.id, {
          deckId: neighbor.deckId,
          title: neighbor.title,
          subtitle: neighbor.subtitle,
          summary: neighbor.summary,
          details: neighbor.details,
          imageUrl: neighbor.imageUrl,
          galleryImages: neighbor.galleryImages || [],
          category: neighbor.category,
          tags: neighbor.tags,
          specs: neighbor.specs,
          externalUrl: neighbor.externalUrl,
          externalLabel: neighbor.externalLabel,
          accentTone: neighbor.accentTone,
          order: currentOrder,
        }),
      ]);
      onNotify('Entry order updated');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not reorder entry');
    } finally {
      setReorderingId(null);
    }
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full bg-[#F5F7FA] text-[#0F172A] flex flex-col overflow-x-clip"
      style={
        {
          '--min-primary': palette.primary,
          '--min-primary-hover': palette.primaryHover,
          '--min-heading': palette.heading,
          '--min-kicker': palette.kicker,
          '--min-soft-bg': palette.softBg,
          '--min-soft-border': palette.softBorder,
          '--min-card-border': palette.cardBorder,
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
          style={{ fontSize: 'clamp(4.5rem, 18vw, 17rem)' }}
        >
          {minimalWatermark}
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone={segment.accentTone || 'cyan'} density={19} />

      <div className="relative z-10 max-w-[1160px] w-full mx-auto px-5 sm:px-8 py-6 pb-16 flex flex-col flex-1">
        {/* Top Bar */}
        <header className="relative z-40 flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#DCE3EE]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.06] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{returnLabel}</span>
            </button>
            {returnLabel.trim().toLowerCase() !== 'portfolio' && (
              <button
                type="button"
                onClick={onOpenPortfolio}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[var(--min-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                Portfolio
              </button>
            )}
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
                <span className="truncate max-w-[160px]">{segment.title}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {switcherOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl rounded-none p-1.5 z-50">
                  {HOME_NAV_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSwitcherOpen(false);
                        if (item.target.kind === 'hub') onOpenHub(item.target.hubId);
                        else onOpenDeck(item.target.deckId);
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-none text-xs text-[#334155] hover:bg-[var(--min-soft-bg)] hover:text-[var(--min-primary)] font-medium transition-colors cursor-pointer"
                    >
                      <span className="truncate block">{item.label}</span>
                    </button>
                  ))}
                  {siblingSegments.length > 0 && (
                    <div className="mt-1 pt-1 border-t border-[#E2E8F0]">
                      {siblingSegments.map((sib) => (
                        <button
                          key={sib.id}
                          type="button"
                          onClick={() => {
                            setSwitcherOpen(false);
                            onOpenCustomSegment(sib.id);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-none text-xs transition-colors cursor-pointer ${
                            sib.id === segment.id
                              ? 'bg-[var(--min-primary)] text-white font-semibold'
                              : 'text-[#334155] hover:bg-[var(--min-soft-bg)] hover:text-[var(--min-primary)] font-medium'
                          }`}
                        >
                          <span className="truncate block">{sib.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setCreatingSegment(false);
                    setSegmentModalOpen(true);
                  }}
                  className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] hover:scale-[1.05] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[var(--min-heading)] inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Segment</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCard(null);
                    setEditorOpen(true);
                  }}
                  className="h-[42px] px-4 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] hover:scale-[1.05] hover:-translate-y-0.5 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Entry</span>
                </button>
              </>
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

        {/* Page Title & Editable Subtext */}
        <section className="mt-7 sm:mt-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="font-sans font-semibold text-[var(--min-primary)] tracking-[-0.03em] leading-tight"
              style={{ fontSize: 'clamp(1.95rem, 3.6vw, 2.85rem)', textWrap: 'balance' }}
            >
              {segment.title}
            </h1>
            <EditablePageSubtext
              pageKey={`custom-${segment.id}`}
              defaultText={
                segment.description ||
                segment.headline ||
                'Curated entries and media for this custom portfolio segment.'
              }
              onNotify={onNotify}
              label={`${segment.title} Subtext`}
            />
          </div>

          {isOwner && (
            <button
              type="button"
              onClick={() => {
                setCreatingSegment(true);
                setSegmentModalOpen(true);
              }}
              className="h-[40px] px-4 rounded-none bg-white/55 hover:bg-white border border-[#CFD8E6] hover:border-[var(--min-primary)] text-xs font-medium text-[var(--min-heading)] inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 self-start md:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Segment</span>
            </button>
          )}
        </section>

        {/* Sibling Segment Switcher Bar when multiple custom segments share the same scope */}
        {siblingSegments.length > 1 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {siblingSegments.map((sib) => {
              const isSelected = sib.id === segment.id;
              return (
                <button
                  key={sib.id}
                  type="button"
                  onClick={() => onOpenCustomSegment(sib.id)}
                  className={`h-[36px] px-3.5 rounded-none border text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold'
                      : 'bg-white/55 hover:bg-white border-[#CFD8E6] text-[var(--min-heading)] hover:border-[var(--min-primary)]'
                  }`}
                >
                  {sib.title}
                </button>
              );
            })}
          </div>
        )}

        {/* Main Content Area Rendered According to Segment Layout */}
        <main className="mt-7 flex-1 flex flex-col">
          {entries.length === 0 ? (
            <div className="my-auto max-w-lg w-full mx-auto rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--min-card-border)] p-8 text-center space-y-3 shadow-sm">
              <p className="font-sans text-lg font-semibold text-[var(--min-heading)]">
                No {segment.title} Entries Yet
              </p>
              <p className="text-xs text-[#475569]">
                Add your first entry with text, specifications, and photos or videos.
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
                  Add First Entry
                </button>
              )}
            </div>
          ) : segment.layout === 'showcase' ? (
            <>
              {/* Showcase Tabs */}
              <div
                onMouseLeave={() => setHoveredIdx(null)}
                className="flex flex-wrap items-center gap-3 sm:gap-3.5"
              >
                {entries.map((entry, idx) => {
                  const isSelected = idx === activeIndex;
                  const isFocused = hoveredIdx === idx;
                  const isReceded = hoveredIdx !== null && !isFocused;

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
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

              {activeEntry && (
                <article className="mt-6 relative w-full rounded-none bg-white/62 backdrop-blur-[3px] border border-[var(--min-card-border)] shadow-[0_12px_36px_rgba(15,23,42,0.05)] overflow-hidden">
                  <div className="h-[4px] w-full bg-[var(--min-primary)]" aria-hidden="true" />
                  <div className="p-5 sm:p-8 lg:p-10 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-medium text-[#64748B] tabular-nums">
                        Entry {String(activeIndex + 1).padStart(2, '0')} of{' '}
                        {String(entries.length).padStart(2, '0')}
                      </span>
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

                    <ShowcaseMediaFrame
                      entry={activeEntry}
                      isOwner={isOwner}
                      onEditMedia={() => {
                        setEditingCard(activeEntry);
                        setEditorOpen(true);
                      }}
                    />

                    <div className="space-y-4">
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

                      {activeEntry.specs.length > 0 && (
                        <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {activeEntry.specs.map((spec, idx) => (
                            <div
                              key={`${spec.label}-${idx}`}
                              className="p-3.5 rounded-none bg-white/55 border border-[#DCE3EE]"
                            >
                              <p className="text-[11px] text-[#64748B]">{spec.label}</p>
                              <p className="text-xs sm:text-sm font-medium text-[var(--min-heading)] mt-0.5">
                                {spec.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {(activeEntry.tags.length > 0 || activeEntry.externalUrl) && (
                        <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
                          {activeEntry.tags.length > 0 ? (
                            <p className="text-xs text-[#64748B]">
                              Tags:{' '}
                              <span className="text-[var(--min-heading)] font-medium">
                                {activeEntry.tags.join(' · ')}
                              </span>
                            </p>
                          ) : (
                            <span />
                          )}
                          {activeEntry.externalUrl && (
                            <a
                              href={activeEntry.externalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 h-[42px] px-5 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] text-white text-xs sm:text-sm font-medium transition-colors"
                            >
                              <span>{activeEntry.externalLabel || 'Open Link'}</span>
                              <ArrowUpRight className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              )}

              {entries.length > 1 && (
                <div className="mt-6 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + entries.length) % entries.length)
                    }
                    className="h-[44px] px-5 rounded-none bg-white/55 hover:bg-white border border-[#CFD8E6] hover:border-[var(--min-primary)] text-xs sm:text-sm font-medium text-[var(--min-heading)] inline-flex items-center gap-2 cursor-pointer"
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
                    onClick={() => setActiveIndex((prev) => (prev + 1) % entries.length)}
                    className="h-[44px] px-5 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : segment.layout === 'gallery' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {entries.map((entry, idx) => {
                const playlist = buildShowcasePlaylist(entry);
                const firstMedia = playlist[0] || null;
                const thumbSrc =
                  firstMedia?.kind === 'image'
                    ? firstMedia.url
                    : firstMedia?.thumbnailUrl || '';

                return (
                <article
                  key={entry.id}
                  className="group relative flex flex-col rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--min-card-border)] hover:border-[var(--min-primary)] shadow-sm overflow-hidden transition-all"
                >
                  <div className="h-[3px] w-full bg-[var(--min-primary)]" />
                  <div className="relative aspect-[4/3] bg-[#F1F5F9] overflow-hidden">
                    {thumbSrc ? (
                      <div className="relative w-full h-full" onClick={() => setLightboxCard(entry)}>
                        <img
                          src={thumbSrc.startsWith('/') ? encodeURI(thumbSrc) : thumbSrc}
                          alt={entry.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover cursor-pointer group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        {firstMedia && firstMedia.kind !== 'image' && (
                          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                            <span className="w-11 h-11 rounded-full bg-black/65 border border-white/30 flex items-center justify-center text-white">
                              <Film className="w-5 h-5" />
                            </span>
                          </span>
                        )}
                      </div>
                    ) : firstMedia ? (
                      <button
                        type="button"
                        onClick={() => setLightboxCard(entry)}
                        className="w-full h-full bg-[#0F172A] text-white flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Film className="w-7 h-7 text-sky-300" />
                        <span className="text-xs font-medium">Play Project Video</span>
                      </button>
                    ) : (
                      <div
                        onClick={() => setLightboxCard(entry)}
                        className="w-full h-full flex items-center justify-center text-[#94A3B8] cursor-pointer"
                      >
                        <ImageIcon className="w-8 h-8" />
                      </div>
                    )}
                    {playlist.length > 1 && (
                      <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-black/65 border border-white/20 backdrop-blur-md text-[11px] font-medium text-white tabular-nums">
                        <Images className="w-3.5 h-3.5" />
                        <span>{playlist.length}</span>
                      </span>
                    )}
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCard(entry);
                          setEditorOpen(true);
                        }}
                        aria-label={`Edit ${entry.title}`}
                        className="absolute top-3 right-3 w-8 h-8 rounded-none bg-white/90 hover:bg-white border border-[#CBD6EA] text-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="relative overflow-hidden p-5 pl-20 flex-1 flex flex-col justify-between">
                    <WatermarkIndex
                      index={idx + 1}
                      className="text-[var(--min-primary)] opacity-[0.18]"
                    />
                    <div className="relative z-10">
                      <h2 className="font-sans text-base font-semibold text-[var(--min-heading)]">
                        {entry.title}
                      </h2>
                      {entry.subtitle && (
                        <p className="text-xs font-medium text-[var(--min-kicker)] mt-0.5">
                          {entry.subtitle}
                        </p>
                      )}
                      {entry.summary && (
                        <p className="text-xs text-[#475569] mt-2 leading-relaxed">
                          {entry.summary}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          ) : segment.layout === 'timeline' ? (
            <div className="relative pl-6 sm:pl-10 space-y-6 before:content-[''] before:absolute before:left-2.5 sm:before:left-4 before:top-2 before:bottom-2 before:w-[2px] before:bg-[var(--min-soft-border)]">
              {entries.map((entry, idx) => {
                const { period, otherSpecs } = extractEntryDate(entry);
                const playlist = buildShowcasePlaylist(entry);
                return (
                  <article
                    key={entry.id}
                    className="relative rounded-none bg-white/62 backdrop-blur-[2px] border border-[var(--min-card-border)] hover:border-[var(--min-primary)] p-4 sm:p-6 pl-16 sm:pl-28 overflow-hidden transition-all"
                  >
                    <WatermarkIndex
                      index={idx + 1}
                      className="text-[var(--min-primary)] opacity-[0.18]"
                    />
                    <div className="relative z-10 flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-3">
                      <div className="min-w-0 flex-1">
                        {period && (
                          <span className="inline-block text-xs font-semibold text-[var(--min-kicker)] mb-1">
                            {period}
                          </span>
                        )}
                        <h2 className="font-sans text-lg font-semibold text-[var(--min-heading)]">
                          {entry.title}
                        </h2>
                        {entry.subtitle && (
                          <p className="text-xs sm:text-sm font-medium text-[#334155] mt-0.5">
                            {entry.subtitle}
                          </p>
                        )}
                        {entry.summary && (
                          <p className="text-xs sm:text-sm text-[#475569] mt-2 leading-relaxed">
                            {entry.summary}
                          </p>
                        )}
                        {entry.details && (
                          <p className="text-xs text-[#64748B] mt-2 leading-relaxed whitespace-pre-line">
                            {entry.details}
                          </p>
                        )}
                        {otherSpecs.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {otherSpecs.map((spec, sIdx) => (
                              <span
                                key={`${spec.label}-${sIdx}`}
                                className="px-2.5 py-1 bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] text-[11px] text-[var(--min-heading)]"
                              >
                                {spec.label}: {spec.value}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 shrink-0 w-full sm:w-auto">
                        {playlist.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setLightboxCard(entry)}
                            className="h-8 px-2.5 rounded-none bg-white/80 border border-[#CBD6EA] hover:border-[var(--min-primary)] text-xs font-medium text-[var(--min-heading)] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Images className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                            <span>Media ({playlist.length})</span>
                          </button>
                        )}
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCard(entry);
                              setEditorOpen(true);
                            }}
                            className="w-8 h-8 rounded-none bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] text-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer shrink-0"
                            aria-label={`Edit ${entry.title}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Curated List layout */
            <div onMouseLeave={() => setHoveredIdx(null)} className="space-y-4">
              {entries.map((entry, idx) => {
                const isFocused = hoveredIdx === idx;
                const isReceded = hoveredIdx !== null && !isFocused;
                const playlist = buildShowcasePlaylist(entry);
                return (
                  <div
                    key={entry.id}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                    className={`relative overflow-hidden rounded-none bg-white/55 hover:bg-white/80 backdrop-blur-[2px] border border-[var(--min-card-border)] hover:border-[var(--min-primary)] pl-16 sm:pl-28 pr-4 sm:pr-6 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 transition-all duration-200 ${
                      isFocused
                        ? 'z-20 scale-[1.02] shadow-[0_14px_30px_rgba(15,23,42,0.09)]'
                        : isReceded
                          ? 'opacity-35 scale-[0.98]'
                          : ''
                    }`}
                  >
                    <WatermarkIndex
                      index={idx + 1}
                      className="text-[var(--min-primary)] opacity-[0.22]"
                    />
                    <div className="relative z-10 min-w-0 flex-1">
                      <h2 className="font-sans text-base sm:text-lg font-semibold text-[var(--min-heading)]">
                        {entry.title}
                      </h2>
                      {entry.subtitle && (
                        <p className="text-xs font-medium text-[var(--min-kicker)] mt-0.5">
                          {entry.subtitle}
                        </p>
                      )}
                      {entry.summary && (
                        <p className="text-xs sm:text-sm text-[#475569] mt-1 leading-relaxed">
                          {entry.summary}
                        </p>
                      )}
                    </div>

                    <div className="relative z-10 flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {playlist.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setLightboxCard(entry)}
                          className="h-[34px] px-3 rounded-none bg-white/80 border border-[#CBD6EA] hover:border-[var(--min-primary)] text-xs font-medium text-[var(--min-heading)] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Images className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                          <span>Media ({playlist.length})</span>
                        </button>
                      )}
                      {entry.externalUrl && (
                        <a
                          href={entry.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="h-[34px] px-3 rounded-none bg-[var(--min-primary)] text-white text-xs font-medium inline-flex items-center gap-1"
                        >
                          <span>{entry.externalLabel || 'Open'}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {isOwner && (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0 || reorderingId === entry.id}
                            onClick={() => void handleMoveEntry(idx, -1)}
                            aria-label={`Move ${entry.title} up`}
                            className="w-8 h-8 rounded-none bg-white/80 border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center text-[#334155] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === entries.length - 1 || reorderingId === entry.id}
                            onClick={() => void handleMoveEntry(idx, 1)}
                            aria-label={`Move ${entry.title} down`}
                            className="w-8 h-8 rounded-none bg-white/80 border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center text-[#334155] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCard(entry);
                              setEditorOpen(true);
                            }}
                            aria-label={`Edit ${entry.title}`}
                            className="w-8 h-8 rounded-none bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] text-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Multi-Media Lightbox for Gallery & Project Entries */}
      {lightboxCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/80 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxCard(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white border border-[#CBD6EA] rounded-none shadow-2xl overflow-hidden p-5 sm:p-6 my-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-lg sm:text-xl font-semibold text-[#0F172A]">{lightboxCard.title}</h3>
                {lightboxCard.subtitle && (
                  <p className="text-xs font-medium text-[var(--min-kicker)] mt-0.5">
                    {lightboxCard.subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLightboxCard(null)}
                aria-label="Close media preview"
                className="w-9 h-9 rounded-none bg-white hover:bg-[#F8FAFC] border border-[#CBD6EA] inline-flex items-center justify-center text-[#0F172A] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ShowcaseMediaFrame
              entry={lightboxCard}
              isOwner={isOwner}
              onEditMedia={() => {
                const target = lightboxCard;
                setLightboxCard(null);
                setEditingCard(target);
                setEditorOpen(true);
              }}
            />

            {(lightboxCard.summary || lightboxCard.details) && (
              <div className="space-y-2 pt-1">
                {lightboxCard.summary && (
                  <p className="text-sm font-medium text-[#0F172A] leading-relaxed">{lightboxCard.summary}</p>
                )}
                {lightboxCard.details && (
                  <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                    {lightboxCard.details}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Owner Entry Editor Modal */}
      <OwnerCardModal
        open={editorOpen}
        defaultDeckId="custom-segment"
        defaultCategory={segment.id}
        defaultAccentTone={nextDefaultTone}
        defaultOrder={nextDefaultOrder}
        forcedCustomSegment={segment}
        editingCard={editingCard}
        onClose={() => setEditorOpen(false)}
        onOpenCloudinarySettings={onOpenCloudinarySettings}
        onNotify={onNotify}
      />

      {/* Owner Custom Segment Create / Edit Modal */}
      <CustomSegmentModal
        open={segmentModalOpen}
        scope={segment.scope}
        scopeLabel={returnLabel}
        editingSegment={creatingSegment ? null : segment}
        defaultOrder={siblingSegments.reduce((max, s) => Math.max(max, s.order), 0) + 1}
        defaultTone={segment.accentTone}
        onClose={() => setSegmentModalOpen(false)}
        onCreated={(created) => onOpenCustomSegment(created.id)}
        onDeleted={() => onBack()}
        onNotify={onNotify}
      />
    </div>
  );
}
