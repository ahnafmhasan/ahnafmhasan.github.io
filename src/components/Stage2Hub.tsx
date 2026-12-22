import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Edit3,
  Mail,
  Plus,
  X,
} from 'lucide-react';
import { CARD_PALETTES, getMinimalPalette } from '../data/cardThemes';
import { HOME_NAV_ITEMS, HUB_CONFIGS, HubOptionConfig } from '../data/seedData';
import { usePortfolio } from '../context/PortfolioContext';
import {
  AccentTone,
  CustomSegment,
  CustomSegmentScope,
  DeckId,
  DeckSectionFilter,
  HubId,
  HubOptionKey,
  PortfolioCard,
} from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { WatermarkIndex } from './WatermarkIndex';

interface Stage2HubProps {
  hubId: HubId;
  onOpenPortfolio: () => void;
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId, sectionFilter?: DeckSectionFilter) => void;
  onOpenSkills: () => void;
  onOpenCustomSegment?: (segmentId: string) => void;
  onOpenContact: () => void;
  onNotify: (msg: string) => void;
}

function matchesSectionFilter(category: string, filter: DeckSectionFilter): boolean {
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
  if (filter === 'Artwork') return lower === 'artwork' || lower === 'artworks';
  if (filter === 'Video') return lower === 'video' || lower === 'videos';
  if (filter === 'Certificate') {
    return lower === 'certificate' || lower === 'certificates';
  }
  if (filter === 'Badge') {
    return lower !== 'certificate' && lower !== 'certificates';
  }
  return true;
}

function countOptionCards(cards: PortfolioCard[], opt: HubOptionConfig): number {
  const target = opt.target;
  if (target.kind === 'skills') {
    return cards.filter((c) => c.deckId === 'skills').length;
  }
  const { deckId, sectionFilter } = target;
  const deckCards = cards.filter((c) => c.deckId === deckId);
  if (sectionFilter) {
    return deckCards.filter((c) => matchesSectionFilter(c.category, sectionFilter)).length;
  }
  return deckCards.length;
}

const HUB_SWATCHES: { tone: AccentTone; label: string; gradient: string }[] = [
  { tone: 'cyan', label: 'Ocean', gradient: CARD_PALETTES.cyan.swatch },
  { tone: 'emerald', label: 'Emerald', gradient: CARD_PALETTES.emerald.swatch },
  { tone: 'violet', label: 'Amethyst', gradient: CARD_PALETTES.violet.swatch },
  { tone: 'rose', label: 'Crimson', gradient: CARD_PALETTES.rose.swatch },
  { tone: 'amber', label: 'Tangerine', gradient: CARD_PALETTES.amber.swatch },
  { tone: 'slate', label: 'Steel', gradient: CARD_PALETTES.slate.swatch },
];

export function Stage2Hub({
  hubId,
  onOpenPortfolio,
  onGoHome,
  onOpenHub,
  onOpenDeck,
  onOpenSkills,
  onOpenCustomSegment,
  onOpenContact,
  onNotify,
}: Stage2HubProps) {
  const { cards, customSegments, isOwner, hubCardOverrides, saveHubCardOverride } = usePortfolio();
  const hub = HUB_CONFIGS[hubId];
  const isListLayout = hub.layout === 'list';
  const hubScope: CustomSegmentScope =
    hubId === 'credentials-skills'
      ? 'hub-credentials'
      : hubId === 'projects'
        ? 'hub-projects'
        : 'hub-favorite-media';
  const customHubSegments = useMemo(
    () =>
      customSegments
        .filter((s) => s.scope === hubScope)
        .sort((a, b) => a.order - b.order),
    [customSegments, hubScope]
  );

  const minimalHubTone: AccentTone =
    hubId === 'credentials-skills'
      ? 'slate'
      : hubId === 'projects'
        ? 'cyan'
        : 'rose';
  const minimalHubPalette = getMinimalPalette(minimalHubTone);
  const minimalWatermark =
    hubId === 'credentials-skills'
      ? 'credentials'
      : hubId === 'projects'
        ? 'projects'
        : 'media';

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [hoveredOptId, setHoveredOptId] = useState<string | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  // Admin modal state to edit hub option card title/copy/theme
  const [editingKey, setEditingKey] = useState<HubOptionKey | null>(null);
  const [pillLabel, setPillLabel] = useState('');
  const [leadStatement, setLeadStatement] = useState('');
  const [supportingStatement, setSupportingStatement] = useState('');
  const [accentTone, setAccentTone] = useState<AccentTone>('cyan');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Admin modal state for adding/editing custom segments in this hub
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomSegment | null>(null);

  useEffect(() => {
    setHoveredOptId(null);
  }, [hubId]);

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

  const openEditHubCard = (optionKey: HubOptionKey) => {
    const current = hubCardOverrides[optionKey];
    setEditingKey(optionKey);
    setPillLabel(current.pillLabel);
    setLeadStatement(current.leadStatement);
    setSupportingStatement(current.supportingStatement);
    setAccentTone(current.accentTone);
    setErrorMsg('');
  };

  const handleSaveHubCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKey) return;
    setErrorMsg('');
    if (!pillLabel.trim() || !leadStatement.trim()) {
      setErrorMsg('Card title and main headline are required.');
      return;
    }
    setSaving(true);
    try {
      await saveHubCardOverride(editingKey, {
        pillLabel,
        leadStatement,
        supportingStatement,
        accentTone,
      });
      onNotify('Card title updated');
      setEditingKey(null);
    } catch (err) {
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          setErrorMsg(parsed.error || err.message);
        } catch {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg('Could not save changes.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-x-clip bg-[#F5F7FA] text-[#0F172A]"
      style={
        {
          '--hub-primary': minimalHubPalette.primary,
          '--hub-heading': minimalHubPalette.heading,
          '--hub-soft-bg': minimalHubPalette.softBg,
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
          style={{ fontSize: 'clamp(5.5rem, 19vw, 18rem)' }}
        >
          {minimalWatermark}
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone={minimalHubTone} density={19} />

      <div className="relative z-10 max-w-[1160px] w-full mx-auto px-5 sm:px-8 py-6 flex flex-col flex-1">
        {/* Top Bar */}
        <header className="relative z-40 flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#DCE3EE]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenPortfolio}
              className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--hub-primary)] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[var(--hub-heading)] inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Portfolio</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--hub-primary)] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[var(--hub-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              Home
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative" ref={switcherRef}>
              <button
                type="button"
                onClick={() => setSwitcherOpen((v) => !v)}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--hub-primary)] hover:scale-[1.05] hover:-translate-y-0.5 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--hub-heading)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>{hub.title}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {switcherOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl rounded-none p-1.5 z-50">
                  {HOME_NAV_ITEMS.map((item) => {
                    const isCurrent = item.target.kind === 'hub' && item.target.hubId === hubId;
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
                            ? 'bg-[var(--hub-primary)] text-white font-semibold'
                            : 'text-[#334155] hover:bg-[var(--hub-soft-bg)] hover:text-[var(--hub-primary)] font-medium'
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
                  setEditingSegment(null);
                  setSegmentModalOpen(true);
                }}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--hub-primary)] hover:scale-[1.05] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[var(--hub-heading)] inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Segment</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenContact}
              aria-label="Open Contact Card"
              style={{ backgroundColor: minimalHubPalette.primary }}
              className="h-[42px] px-4 rounded-none hover:brightness-90 hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-[17px] h-[17px]" />
              <span>Contact</span>
            </button>
          </div>
        </header>

        {/* Hub Heading */}
        <section className="mt-7 sm:mt-10 max-w-2xl">
          <h1
            className="font-sans font-semibold tracking-[-0.03em] leading-tight"
            style={{
              fontSize: 'clamp(1.95rem, 3.8vw, 2.95rem)',
              textWrap: 'balance',
              color: minimalHubPalette.primary,
            }}
          >
            {hub.title}
          </h1>
          <EditablePageSubtext
            pageKey={`hub-${hubId}`}
            defaultText={hub.description}
            className="text-sm font-normal text-[#475569] mt-2 leading-relaxed"
            onNotify={onNotify}
            label={`${hub.title} Subtext`}
          />
        </section>

        {/* Hub Options with Spotlight Motion (Enlarge Hovered & Recede Others) */}
        <section className="my-auto py-8 sm:py-10">
          {isListLayout ? (
            <div
              onMouseLeave={() => setHoveredOptId(null)}
              className="space-y-5 sm:space-y-6 max-w-[900px]"
            >
              {hub.options.map((opt, idx) => {
                const live = hubCardOverrides[opt.id] || opt;
                const itemCount = countOptionCards(cards, opt);
                const optTone: AccentTone = minimalHubTone;
                const optPalette = getMinimalPalette(optTone);
                const isFocused = hoveredOptId === opt.id;
                const isReceded = hoveredOptId !== null && !isFocused;

                return (
                  <div
                    key={opt.id}
                    onMouseEnter={() => setHoveredOptId(opt.id)}
                    onMouseLeave={() => setHoveredOptId((prev) => (prev === opt.id ? null : prev))}
                    style={{
                      borderColor: isFocused ? optPalette.primary : optPalette.cardBorder,
                    }}
                    className={`group relative overflow-hidden rounded-none bg-white/55 hover:bg-white/75 backdrop-blur-[2px] border transition-all duration-300 flex items-center justify-between gap-3 sm:gap-5 pl-16 sm:pl-28 pr-4 sm:pr-6 py-4 sm:py-5 ${
                      isFocused
                        ? 'z-20 scale-[1.04] translate-x-1.5 shadow-[0_18px_38px_rgba(15,23,42,0.12)]'
                        : isReceded
                          ? 'opacity-20 scale-[0.96]'
                          : 'shadow-[0_4px_14px_rgba(15,23,42,0.03)]'
                    }`}
                  >
                    <WatermarkIndex
                      index={idx + 1}
                      className="opacity-[0.22]"
                      style={{ color: optPalette.primary }}
                    />

                    <button
                      type="button"
                      onFocus={() => setHoveredOptId(opt.id)}
                      onBlur={() => setHoveredOptId((prev) => (prev === opt.id ? null : prev))}
                      onClick={() => {
                        if (opt.target.kind === 'skills') {
                          onOpenSkills();
                        } else {
                          onOpenDeck(opt.target.deckId, opt.target.sectionFilter);
                        }
                      }}
                      className="relative z-10 flex-1 min-w-0 flex items-center text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--hub-primary)]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h2
                            style={{ color: optPalette.heading }}
                            className="font-sans text-base sm:text-[18px] font-medium tracking-normal leading-snug"
                          >
                            {live.pillLabel}
                          </h2>
                          <span className="text-xs font-normal tabular-nums text-[#64748B]">
                            {itemCount} {itemCount === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                        <p className="text-xs sm:text-[13px] font-normal text-[#475569] mt-0.5 leading-relaxed line-clamp-2">
                          {live.leadStatement}
                        </p>
                      </div>
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditHubCard(opt.id);
                        }}
                        aria-label={`Edit ${live.pillLabel} section`}
                        title="Edit section title & text"
                        style={{
                          backgroundColor: optPalette.softBg,
                          borderColor: optPalette.softBorder,
                          color: optPalette.primary,
                        }}
                        className="w-9 h-9 rounded-none border inline-flex items-center justify-center hover:brightness-95 transition-all cursor-pointer shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
              {customHubSegments.map((seg, idx) => {
                const segFocusKey = `custom-${seg.id}`;
                const itemCount = cards.filter(
                  (c) => c.deckId === 'custom-segment' && c.category === seg.id
                ).length;
                const optPalette = getMinimalPalette(seg.accentTone || minimalHubTone);
                const isFocused = hoveredOptId === segFocusKey;
                const isReceded = hoveredOptId !== null && !isFocused;

                return (
                  <div
                    key={seg.id}
                    onMouseEnter={() => setHoveredOptId(segFocusKey)}
                    onMouseLeave={() =>
                      setHoveredOptId((prev) => (prev === segFocusKey ? null : prev))
                    }
                    style={{
                      borderColor: isFocused ? optPalette.primary : optPalette.cardBorder,
                    }}
                    className={`group relative overflow-hidden rounded-none bg-white/55 hover:bg-white/75 backdrop-blur-[2px] border transition-all duration-300 flex items-center justify-between gap-3 sm:gap-5 pl-16 sm:pl-28 pr-4 sm:pr-6 py-4 sm:py-5 ${
                      isFocused
                        ? 'z-20 scale-[1.04] translate-x-1.5 shadow-[0_18px_38px_rgba(15,23,42,0.12)]'
                        : isReceded
                          ? 'opacity-20 scale-[0.96]'
                          : 'shadow-[0_4px_14px_rgba(15,23,42,0.03)]'
                    }`}
                  >
                    <WatermarkIndex
                      index={hub.options.length + idx + 1}
                      className="opacity-[0.22]"
                      style={{ color: optPalette.primary }}
                    />

                    <button
                      type="button"
                      onFocus={() => setHoveredOptId(segFocusKey)}
                      onBlur={() =>
                        setHoveredOptId((prev) => (prev === segFocusKey ? null : prev))
                      }
                      onClick={() => onOpenCustomSegment?.(seg.id)}
                      className="relative z-10 flex-1 min-w-0 flex items-center text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--hub-primary)]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h2
                            style={{ color: optPalette.heading }}
                            className="font-sans text-base sm:text-[18px] font-medium tracking-normal leading-snug"
                          >
                            {seg.title}
                          </h2>
                          <span className="text-xs font-normal tabular-nums text-[#64748B]">
                            {itemCount} {itemCount === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                        {(seg.headline || seg.description) && (
                          <p className="text-xs sm:text-[13px] font-normal text-[#475569] mt-0.5 leading-relaxed line-clamp-2">
                            {seg.headline || seg.description}
                          </p>
                        )}
                      </div>
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSegment(seg);
                          setSegmentModalOpen(true);
                        }}
                        aria-label={`Edit ${seg.title} segment`}
                        title="Edit segment"
                        style={{
                          backgroundColor: optPalette.softBg,
                          borderColor: optPalette.softBorder,
                          color: optPalette.primary,
                        }}
                        className="w-9 h-9 rounded-none border inline-flex items-center justify-center hover:brightness-95 transition-all cursor-pointer shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              onMouseLeave={() => setHoveredOptId(null)}
              className={`grid grid-cols-1 gap-6 sm:gap-8 items-stretch ${
                hub.options.length + customHubSegments.length >= 3
                  ? 'md:grid-cols-3'
                  : 'md:grid-cols-2'
              }`}
            >
              {hub.options.map((opt, idx) => {
                const live = hubCardOverrides[opt.id] || opt;
                const optTone: AccentTone =
                  opt.id === 'opt_credentials'
                    ? 'cyan'
                    : opt.id === 'opt_skills'
                      ? 'violet'
                      : opt.id === 'opt_badges'
                        ? 'amber'
                        : opt.id === 'opt_cad_lab'
                          ? 'cyan'
                          : opt.id === 'opt_robotics'
                            ? 'emerald'
                            : live.accentTone || opt.accentTone;
                const optPalette = getMinimalPalette(optTone);
                const isFocused = hoveredOptId === opt.id;
                const isReceded = hoveredOptId !== null && !isFocused;

                return (
                  <div
                    key={opt.id}
                    onMouseEnter={() => setHoveredOptId(opt.id)}
                    onMouseLeave={() => setHoveredOptId((prev) => (prev === opt.id ? null : prev))}
                    style={{
                      borderColor: isFocused ? optPalette.primary : optPalette.cardBorder,
                    }}
                    className={`group relative overflow-hidden flex h-full rounded-none bg-white/55 backdrop-blur-[2px] border transition-all duration-300 ${
                      isFocused
                        ? 'z-20 scale-[1.05] -translate-y-1.5 shadow-[0_24px_48px_rgba(15,23,42,0.14)]'
                        : isReceded
                          ? 'opacity-20 scale-[0.94]'
                          : 'shadow-[0_6px_18px_rgba(15,23,42,0.03)]'
                    }`}
                  >
                    <WatermarkIndex
                      index={idx + 1}
                      className="opacity-[0.17]"
                      style={{ color: optPalette.primary }}
                    />

                    <div
                      className={`pointer-events-none absolute top-0 inset-x-0 h-[3px] z-10 transition-opacity duration-200 ${
                        isFocused ? 'opacity-100' : 'opacity-80'
                      }`}
                      style={{ backgroundColor: optPalette.primary }}
                      aria-hidden="true"
                    />

                    {isOwner && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditHubCard(opt.id);
                        }}
                        aria-label={`Edit ${live.pillLabel} card`}
                        title="Edit card title & text"
                        style={{
                          backgroundColor: optPalette.softBg,
                          borderColor: optPalette.softBorder,
                          color: optPalette.primary,
                        }}
                        className="absolute top-6 right-6 sm:top-7 sm:right-7 z-20 w-9 h-9 rounded-none border inline-flex items-center justify-center hover:brightness-95 transition-all cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onFocus={() => setHoveredOptId(opt.id)}
                      onBlur={() => setHoveredOptId((prev) => (prev === opt.id ? null : prev))}
                      onClick={() => {
                        if (opt.target.kind === 'skills') {
                          onOpenSkills();
                        } else {
                          onOpenDeck(opt.target.deckId, opt.target.sectionFilter);
                        }
                      }}
                      style={{
                        backgroundColor: isFocused ? optPalette.cardHoverBg : 'transparent',
                      }}
                      className="relative z-10 w-full h-full min-h-[240px] sm:min-h-[310px] rounded-none pl-16 sm:pl-28 pr-5 sm:pr-8 py-6 sm:py-8 flex flex-col justify-between text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0B33A6]"
                    >
                      <div>
                        <span
                          style={{
                            backgroundColor: isFocused ? optPalette.primary : optPalette.softBg,
                            borderColor: isFocused ? optPalette.primary : optPalette.softBorder,
                            color: isFocused ? '#FFFFFF' : optPalette.primary,
                          }}
                          className="inline-flex items-center h-[34px] px-4 rounded-none border text-xs sm:text-[13px] font-medium transition-all duration-200"
                        >
                          {live.pillLabel}
                        </span>
                      </div>

                      <div className="mt-14 sm:mt-16">
                        <p
                          className="font-sans tracking-[-0.02em] leading-[1.22]"
                          style={{
                            fontSize: 'clamp(1.35rem, 2.3vw, 1.85rem)',
                            textWrap: 'balance',
                          }}
                        >
                          <span style={{ color: optPalette.heading }} className="font-semibold">
                            {live.leadStatement}
                          </span>{' '}
                          {live.supportingStatement && (
                            <span className="font-normal text-[#475569]">
                              {live.supportingStatement}
                            </span>
                          )}
                        </p>
                      </div>
                    </button>
                  </div>
                );
              })}
              {customHubSegments.map((seg, idx) => {
                const segFocusKey = `custom-${seg.id}`;
                const optPalette = getMinimalPalette(seg.accentTone || minimalHubTone);
                const isFocused = hoveredOptId === segFocusKey;
                const isReceded = hoveredOptId !== null && !isFocused;

                return (
                  <div
                    key={seg.id}
                    onMouseEnter={() => setHoveredOptId(segFocusKey)}
                    onMouseLeave={() =>
                      setHoveredOptId((prev) => (prev === segFocusKey ? null : prev))
                    }
                    style={{
                      borderColor: isFocused ? optPalette.primary : optPalette.cardBorder,
                    }}
                    className={`group relative overflow-hidden flex h-full rounded-none bg-white/55 backdrop-blur-[2px] border transition-all duration-300 ${
                      isFocused
                        ? 'z-20 scale-[1.05] -translate-y-1.5 shadow-[0_24px_48px_rgba(15,23,42,0.14)]'
                        : isReceded
                          ? 'opacity-20 scale-[0.94]'
                          : 'shadow-[0_6px_18px_rgba(15,23,42,0.03)]'
                    }`}
                  >
                    <WatermarkIndex
                      index={hub.options.length + idx + 1}
                      className="opacity-[0.17]"
                      style={{ color: optPalette.primary }}
                    />

                    <div
                      className={`pointer-events-none absolute top-0 inset-x-0 h-[3px] z-10 transition-opacity duration-200 ${
                        isFocused ? 'opacity-100' : 'opacity-80'
                      }`}
                      style={{ backgroundColor: optPalette.primary }}
                      aria-hidden="true"
                    />

                    {isOwner && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSegment(seg);
                          setSegmentModalOpen(true);
                        }}
                        aria-label={`Edit ${seg.title} segment`}
                        title="Edit segment"
                        style={{
                          backgroundColor: optPalette.softBg,
                          borderColor: optPalette.softBorder,
                          color: optPalette.primary,
                        }}
                        className="absolute top-6 right-6 sm:top-7 sm:right-7 z-20 w-9 h-9 rounded-none border inline-flex items-center justify-center hover:brightness-95 transition-all cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onFocus={() => setHoveredOptId(segFocusKey)}
                      onBlur={() =>
                        setHoveredOptId((prev) => (prev === segFocusKey ? null : prev))
                      }
                      onClick={() => onOpenCustomSegment?.(seg.id)}
                      style={{
                        backgroundColor: isFocused ? optPalette.cardHoverBg : 'transparent',
                      }}
                      className="relative z-10 w-full h-full min-h-[240px] sm:min-h-[310px] rounded-none pl-16 sm:pl-28 pr-5 sm:pr-8 py-6 sm:py-8 flex flex-col justify-between text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0B33A6]"
                    >
                      <div>
                        <span
                          style={{
                            backgroundColor: isFocused ? optPalette.primary : optPalette.softBg,
                            borderColor: isFocused ? optPalette.primary : optPalette.softBorder,
                            color: isFocused ? '#FFFFFF' : optPalette.primary,
                          }}
                          className="inline-flex items-center h-[34px] px-4 rounded-none border text-xs sm:text-[13px] font-medium transition-all duration-200"
                        >
                          {seg.title}
                        </span>
                      </div>

                      <div className="mt-14 sm:mt-16">
                        <p
                          className="font-sans tracking-[-0.02em] leading-[1.22]"
                          style={{
                            fontSize: 'clamp(1.35rem, 2.3vw, 1.85rem)',
                            textWrap: 'balance',
                          }}
                        >
                          <span style={{ color: optPalette.heading }} className="font-semibold">
                            {seg.headline || seg.title}
                          </span>{' '}
                          {seg.description && (
                            <span className="font-normal text-[#475569]">{seg.description}</span>
                          )}
                        </p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Owner Modal to Edit Hub Card Title, Statement & Color (Clean Minimal Modal) */}
      {editingKey && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-hub-card-title"
          onClick={() => setEditingKey(null)}
        >
          <div
            className="w-full max-w-[520px] rounded-none bg-white border border-[#CBD6EA] shadow-2xl p-6 sm:p-7 text-[#0F172A] my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs text-[#0B33A6] font-medium">Owner Admin</p>
                <h2 id="edit-hub-card-title" className="font-sans text-xl font-semibold text-[#0F2C8A]">
                  Edit Hub Card
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingKey(null)}
                aria-label="Close editor"
                className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[#0B33A6] inline-flex items-center justify-center text-[#334155] hover:text-[#0B33A6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHubCard} className="mt-5 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-none bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Card Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={pillLabel}
                  onChange={(e) => setPillLabel(e.target.value)}
                  placeholder="e.g. CAD Lab"
                  className="w-full h-[42px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Bold Lead Headline *
                </label>
                <textarea
                  rows={2}
                  required
                  maxLength={180}
                  value={leadStatement}
                  onChange={(e) => setLeadStatement(e.target.value)}
                  className="w-full p-3 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Supporting Description
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={supportingStatement}
                  onChange={(e) => setSupportingStatement(e.target.value)}
                  className="w-full p-3 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-2">Card Color</label>
                <div className="grid grid-cols-3 gap-2">
                  {HUB_SWATCHES.map((swatch) => {
                    const selected = accentTone === swatch.tone;
                    return (
                      <button
                        key={swatch.tone}
                        type="button"
                        onClick={() => setAccentTone(swatch.tone)}
                        className={`flex items-center gap-2 px-2.5 h-[36px] rounded-none text-xs font-medium transition-all cursor-pointer border ${
                          selected
                            ? 'bg-[#EEF3FC] border-[#0B33A6] text-[#0B33A6]'
                            : 'bg-[#F8FAFC] border-[#CFD8E6] text-[#475569] hover:border-[#0B33A6]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-none shrink-0 border border-black/15"
                          style={{ background: swatch.gradient }}
                        />
                        <span className="truncate">{swatch.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingKey(null)}
                  className="h-[40px] px-4 rounded-none bg-white border border-[#CBD6EA] text-xs font-medium text-[#334155] hover:border-[#0B33A6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-[40px] px-5 rounded-none bg-[#0B33A6] text-white font-sans text-sm font-medium hover:bg-[#082680] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner Modal: Add / Edit Custom Hub Segment */}
      <CustomSegmentModal
        open={segmentModalOpen}
        scope={hubScope}
        scopeLabel={hub.title}
        editingSegment={editingSegment}
        defaultOrder={
          hub.options.length +
          customHubSegments.reduce((max, s) => Math.max(max, s.order), 0) +
          1
        }
        defaultLayout={hubId === 'projects' ? 'showcase' : 'list'}
        defaultTone={minimalHubTone}
        onClose={() => setSegmentModalOpen(false)}
        onCreated={(created) => onOpenCustomSegment?.(created.id)}
        onNotify={onNotify}
      />
    </div>
  );
}
