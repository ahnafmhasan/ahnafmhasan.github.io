import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Mail,
  MapPin,
  Plus,
  X,
} from 'lucide-react';
import { getMinimalPalette } from '../data/cardThemes';
import { usePortfolio } from '../context/PortfolioContext';
import {
  AccentTone,
  CustomSegment,
  DeckId,
  DeckSectionFilter,
  HubId,
  PortfolioMenuKey,
} from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { WatermarkIndex } from './WatermarkIndex';

interface StagePortfolioMinimalProps {
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId, sectionFilter?: DeckSectionFilter) => void;
  onOpenCustomSegment?: (segmentId: string) => void;
  onOpenContact: () => void;
  onOpenMap?: () => void;
  onNotify: (msg: string) => void;
}

interface MinimalDirectorySlot {
  id: string;
  menuKey?: PortfolioMenuKey;
  fallbackMeta?: {
    title: string;
    kicker: string;
    description: string;
  };
  indexLabel: string;
  accentTone: AccentTone;
  target: { kind: 'hub'; hubId: HubId } | { kind: 'deck'; deckId: DeckId };
  countDecks: DeckId[];
}

const DIRECTORY_SLOTS: MinimalDirectorySlot[] = [
  {
    id: 'slot-credentials',
    menuKey: 'dir_credentials_skills',
    indexLabel: '01',
    accentTone: 'slate',
    target: { kind: 'hub', hubId: 'credentials-skills' },
    countDecks: ['badge-gym', 'skills'],
  },
  {
    id: 'slot-education',
    menuKey: 'dir_education',
    indexLabel: '02',
    accentTone: 'slate',
    target: { kind: 'deck', deckId: 'education' },
    countDecks: ['education'],
  },
  {
    id: 'slot-experiences',
    menuKey: 'dir_experiences',
    indexLabel: '03',
    accentTone: 'slate',
    target: { kind: 'deck', deckId: 'guild-hall' },
    countDecks: ['guild-hall'],
  },
  {
    id: 'slot-projects',
    menuKey: 'dir_projects',
    indexLabel: '04',
    accentTone: 'cyan',
    target: { kind: 'hub', hubId: 'projects' },
    countDecks: ['cad-lab', 'robotics-workshop'],
  },
  {
    id: 'slot-designs',
    menuKey: 'dir_designs',
    indexLabel: '05',
    accentTone: 'cyan',
    target: { kind: 'deck', deckId: 'art-studio' },
    countDecks: ['art-studio'],
  },
  {
    id: 'slot-photography',
    fallbackMeta: {
      title: 'Photography',
      kicker: 'Visual Frames · Street & Composition',
      description:
        'A curated 4-column visual mosaic of captured photographs, light studies, and quiet moments.',
    },
    indexLabel: '06',
    accentTone: 'cyan',
    target: { kind: 'deck', deckId: 'photography' },
    countDecks: ['photography'],
  },
  {
    id: 'slot-favorite-media',
    menuKey: 'dir_favorite_media',
    indexLabel: '07',
    accentTone: 'slate',
    target: { kind: 'hub', hubId: 'favorite-media' },
    countDecks: ['media-vault', 'favorite-artworks'],
  },
];

export function StagePortfolioMinimal({
  onGoHome,
  onOpenHub,
  onOpenDeck,
  onOpenCustomSegment,
  onOpenContact,
  onOpenMap,
  onNotify,
}: StagePortfolioMinimalProps) {
  const {
    cards,
    customSegments,
    isOwner,
    portfolioMenu,
    savePortfolioMenuHeader,
    savePortfolioMenuCard,
  } = usePortfolio();

  const customPortfolioSegments = useMemo(
    () =>
      customSegments
        .filter((s) => s.scope === 'portfolio')
        .sort((a, b) => a.order - b.order),
    [customSegments]
  );

  // Spotlight hover state for portfolio directory buttons
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Owner header editor state
  const [editingHeader, setEditingHeader] = useState(false);
  const [eyebrowDraft, setEyebrowDraft] = useState('');
  const [headingDraft, setHeadingDraft] = useState('');
  const [subheadingDraft, setSubheadingDraft] = useState('');

  // Owner directory card editor state
  const [editingCardKey, setEditingCardKey] = useState<PortfolioMenuKey | null>(null);
  const [cardTitle, setCardTitle] = useState('');
  const [cardKicker, setCardKicker] = useState('');
  const [cardDescription, setCardDescription] = useState('');

  // Owner custom portfolio segment modal state
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomSegment | null>(null);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const openEditHeader = () => {
    setEyebrowDraft(portfolioMenu.eyebrow);
    setHeadingDraft(portfolioMenu.heading);
    setSubheadingDraft(portfolioMenu.subheading);
    setErrorMsg('');
    setEditingHeader(true);
  };

  const openEditCard = (key: PortfolioMenuKey) => {
    const current = portfolioMenu[key];
    setEditingCardKey(key);
    setCardTitle(current.title);
    setCardKicker(current.kicker);
    setCardDescription(current.description);
    setErrorMsg('');
  };

  const handleSaveHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!headingDraft.trim()) {
      setErrorMsg('Main heading is required.');
      return;
    }
    setSaving(true);
    try {
      await savePortfolioMenuHeader({
        eyebrow: eyebrowDraft,
        heading: headingDraft,
        subheading: subheadingDraft,
      });
      onNotify('Portfolio menu header updated');
      setEditingHeader(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCardKey) return;
    setErrorMsg('');
    if (!cardTitle.trim()) {
      setErrorMsg('Section title is required.');
      return;
    }
    setSaving(true);
    try {
      await savePortfolioMenuCard(editingCardKey, {
        title: cardTitle,
        kicker: cardKicker,
        description: cardDescription,
        accentTone: portfolioMenu[editingCardKey]?.accentTone || 'cyan',
      });
      onNotify('Portfolio menu card updated');
      setEditingCardKey(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#F5F7FA] text-[#0F172A] flex flex-col overflow-x-clip">
      {/* Subtle architectural background "portfolio" wordmark in soft gray */}
      <div
        className="pointer-events-none fixed inset-0 z-0 flex items-start justify-center overflow-hidden select-none pt-14 sm:pt-10"
        aria-hidden="true"
      >
        <span
          className="font-sans font-bold tracking-[-0.045em] leading-[0.88] text-[#E6EAEF] whitespace-nowrap"
          style={{ fontSize: 'clamp(7rem, 23vw, 22rem)' }}
        >
          portfolio
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone="slate" density={21} />

      <div className="relative z-10 max-w-[1200px] w-full mx-auto px-5 sm:px-8 py-6 sm:py-8 flex flex-col flex-1 justify-between">
        {/* Sharp Minimal Swiss Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#DCE3EE]">
          <button
            type="button"
            onClick={onGoHome}
            className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[#0B33A6] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[#0F2C8A] inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Home</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSegment(null);
                    setSegmentModalOpen(true);
                  }}
                  className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[#0B33A6] hover:scale-[1.05] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[#0F2C8A] inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Segment</span>
                </button>
                <button
                  type="button"
                  onClick={openEditHeader}
                  className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[#0B33A6] hover:scale-[1.05] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-[#0F2C8A] inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Header</span>
                </button>
              </>
            )}

            {onOpenMap && (
              <button
                type="button"
                onClick={onOpenMap}
                title="Explore portfolio locations on an interactive map"
                className="h-[42px] px-4 rounded-none bg-[#0B33A6] hover:bg-[#082680] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Map View</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenContact}
              className="h-[42px] px-5 rounded-none bg-[#0B33A6] hover:bg-[#082680] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-4 h-4" />
              <span>Contact</span>
            </button>
          </div>
        </header>

        {/* Clean Minimal Editorial Header */}
        <section className="mt-9 sm:mt-12 grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] items-end gap-6">
          <div>
            {portfolioMenu.eyebrow && (
              <p className="text-xs sm:text-[13px] font-medium text-[#475569] tracking-wide">
                {portfolioMenu.eyebrow}
              </p>
            )}
            <h1
              className="font-sans font-semibold text-[#0B33A6] tracking-[-0.03em] leading-[1.06] mt-2"
              style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.5rem)', textWrap: 'balance' }}
            >
              {portfolioMenu.heading}
            </h1>
          </div>

          <div className="lg:pb-1">
            <EditablePageSubtext
              pageKey="portfolio-directory"
              defaultText={portfolioMenu.subheading}
              className="text-sm sm:text-[15px] font-normal text-[#475569] leading-relaxed"
              onNotify={onNotify}
              label="Portfolio Directory Subtext"
            />
          </div>
        </section>

        {/* Sharp Rectangular Directory Grid with Spotlight Motion */}
        <section className="my-auto py-8 sm:py-11">
          <div
            onMouseLeave={() => setHoveredId(null)}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 items-stretch"
          >
            {DIRECTORY_SLOTS.map((slot) => {
              const live = slot.menuKey
                ? portfolioMenu[slot.menuKey]
                : slot.fallbackMeta || { title: '', kicker: '', description: '' };
              const itemCount = cards.filter((c) => slot.countDecks.includes(c.deckId)).length;
              const palette = getMinimalPalette(slot.accentTone);
              const isFocused = hoveredId === slot.id;
              const isReceded = hoveredId !== null && !isFocused;

              return (
                <div
                  key={slot.id}
                  onMouseEnter={() => setHoveredId(slot.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === slot.id ? null : prev))}
                  style={
                    {
                      '--card-primary': palette.primary,
                      '--card-border': palette.cardBorder,
                      '--card-hover-bg': palette.cardHoverBg,
                    } as React.CSSProperties
                  }
                  className={`group relative flex h-full rounded-none bg-white/55 backdrop-blur-[2px] border transition-all duration-300 ease-out overflow-hidden ${
                    isFocused
                      ? 'z-30 scale-[1.06] -translate-y-1.5 border-[var(--card-primary)] shadow-[0_24px_48px_rgba(11,51,166,0.16)]'
                      : isReceded
                        ? 'opacity-20 scale-[0.94] border-[var(--card-border)]'
                        : 'border-[var(--card-border)] shadow-[0_6px_18px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  {/* Section-tinted minimal top accent line */}
                  <div
                    className={`pointer-events-none absolute top-0 inset-x-0 h-[3px] z-10 transition-opacity duration-200 ${
                      isFocused ? 'opacity-100' : 'opacity-80'
                    }`}
                    style={{ backgroundColor: palette.primary }}
                    aria-hidden="true"
                  />

                  {/* Owner-only inline Edit button */}
                  {isOwner && slot.menuKey && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (slot.menuKey) openEditCard(slot.menuKey);
                      }}
                      aria-label={`Edit ${live.title} text`}
                      title="Edit section text"
                      style={{
                        backgroundColor: palette.softBg,
                        borderColor: palette.softBorder,
                        color: palette.primary,
                      }}
                      className="absolute top-4 right-4 z-20 w-8 h-8 rounded-none border inline-flex items-center justify-center hover:brightness-95 transition-all cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onFocus={() => setHoveredId(slot.id)}
                    onBlur={() => setHoveredId((prev) => (prev === slot.id ? null : prev))}
                    onClick={() => {
                      if (slot.target.kind === 'hub') onOpenHub(slot.target.hubId);
                      else onOpenDeck(slot.target.deckId);
                    }}
                    style={{
                      backgroundColor: isFocused ? palette.cardHoverBg : 'transparent',
                    }}
                    className="relative overflow-hidden w-full h-full min-h-[184px] sm:min-h-[196px] rounded-none pl-16 sm:pl-28 pr-5 sm:pr-7 py-5 sm:py-7 flex flex-col justify-between text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--card-primary)]"
                  >
                    <WatermarkIndex
                      index={Number(slot.indexLabel)}
                      className="opacity-[0.20]"
                      style={{ color: palette.primary }}
                    />

                    <div className="relative z-10 flex items-center">
                      <span className="text-xs font-medium text-[#64748B] tabular-nums">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    <div className="relative z-10 mt-8">
                      <h2
                        style={{ color: palette.heading }}
                        className="font-sans text-lg sm:text-[20px] font-semibold tracking-tight leading-snug"
                      >
                        {live.title}
                      </h2>
                      {live.kicker && (
                        <p style={{ color: palette.kicker }} className="text-xs font-medium mt-1">
                          {live.kicker}
                        </p>
                      )}
                      {live.description && (
                        <p className="text-xs sm:text-[13px] font-normal text-[#475569] mt-2.5 leading-relaxed line-clamp-2">
                          {live.description}
                        </p>
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
            {customPortfolioSegments.map((seg, idx) => {
              const segFocusId = `custom-${seg.id}`;
              const itemCount = cards.filter(
                (c) => c.deckId === 'custom-segment' && c.category === seg.id
              ).length;
              const palette = getMinimalPalette(seg.accentTone || 'cyan');
              const isFocused = hoveredId === segFocusId;
              const isReceded = hoveredId !== null && !isFocused;

              return (
                <div
                  key={seg.id}
                  onMouseEnter={() => setHoveredId(segFocusId)}
                  onMouseLeave={() =>
                    setHoveredId((prev) => (prev === segFocusId ? null : prev))
                  }
                  style={
                    {
                      '--card-primary': palette.primary,
                      '--card-border': palette.cardBorder,
                      '--card-hover-bg': palette.cardHoverBg,
                    } as React.CSSProperties
                  }
                  className={`group relative flex h-full rounded-none bg-white/55 backdrop-blur-[2px] border transition-all duration-300 ease-out overflow-hidden ${
                    isFocused
                      ? 'z-30 scale-[1.06] -translate-y-1.5 border-[var(--card-primary)] shadow-[0_24px_48px_rgba(11,51,166,0.16)]'
                      : isReceded
                        ? 'opacity-20 scale-[0.94] border-[var(--card-border)]'
                        : 'border-[var(--card-border)] shadow-[0_6px_18px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  <div
                    className={`pointer-events-none absolute top-0 inset-x-0 h-[3px] z-10 transition-opacity duration-200 ${
                      isFocused ? 'opacity-100' : 'opacity-80'
                    }`}
                    style={{ backgroundColor: palette.primary }}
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
                        backgroundColor: palette.softBg,
                        borderColor: palette.softBorder,
                        color: palette.primary,
                      }}
                      className="absolute top-4 right-4 z-20 w-8 h-8 rounded-none border inline-flex items-center justify-center hover:brightness-95 transition-all cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onFocus={() => setHoveredId(segFocusId)}
                    onBlur={() => setHoveredId((prev) => (prev === segFocusId ? null : prev))}
                    onClick={() => onOpenCustomSegment?.(seg.id)}
                    style={{
                      backgroundColor: isFocused ? palette.cardHoverBg : 'transparent',
                    }}
                    className="relative overflow-hidden w-full h-full min-h-[184px] sm:min-h-[196px] rounded-none pl-16 sm:pl-28 pr-5 sm:pr-7 py-5 sm:py-7 flex flex-col justify-between text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--card-primary)]"
                  >
                    <WatermarkIndex
                      index={DIRECTORY_SLOTS.length + idx + 1}
                      className="opacity-[0.20]"
                      style={{ color: palette.primary }}
                    />

                    <div className="relative z-10 flex items-center">
                      <span className="text-xs font-medium text-[#64748B] tabular-nums">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    <div className="relative z-10 mt-8">
                      <h2
                        style={{ color: palette.heading }}
                        className="font-sans text-lg sm:text-[20px] font-semibold tracking-tight leading-snug"
                      >
                        {seg.title}
                      </h2>
                      {seg.headline && (
                        <p style={{ color: palette.kicker }} className="text-xs font-medium mt-1">
                          {seg.headline}
                        </p>
                      )}
                      {seg.description && (
                        <p className="text-xs sm:text-[13px] font-normal text-[#475569] mt-2.5 leading-relaxed line-clamp-2">
                          {seg.description}
                        </p>
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Clean Minimal Footer Strip */}
        <footer className="pt-4 border-t border-[#DCE3EE] flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
          <span>Ahnaf Mahmud Hasan · Mechanical Engineering</span>
          <span className="text-[#0B33A6] font-medium">
            {DIRECTORY_SLOTS.length + customPortfolioSegments.length} Portfolio Sections
          </span>
        </footer>
      </div>

      {/* Owner Modal: Edit Header Texts (Clean White Sharp Rectangle Modal) */}
      {editingHeader && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="minimal-edit-header-title"
          onClick={() => setEditingHeader(false)}
        >
          <div
            className="w-full max-w-[500px] rounded-none bg-white border border-[#CBD6EA] shadow-2xl p-6 sm:p-7 text-[#0F172A] my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs text-[#0B33A6] font-medium">Owner Admin</p>
                <h2 id="minimal-edit-header-title" className="text-xl font-semibold text-[#0F172A]">
                  Edit Portfolio Menu Header
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingHeader(false)}
                aria-label="Close header editor"
                className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[#0B33A6] inline-flex items-center justify-center text-[#334155] hover:text-[#0B33A6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveHeader} className="mt-5 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-none bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Small Top Label
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={eyebrowDraft}
                  onChange={(e) => setEyebrowDraft(e.target.value)}
                  className="w-full h-[42px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Main Heading *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={headingDraft}
                  onChange={(e) => setHeadingDraft(e.target.value)}
                  className="w-full h-[42px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Subtitle / Description
                </label>
                <textarea
                  rows={3}
                  maxLength={280}
                  value={subheadingDraft}
                  onChange={(e) => setSubheadingDraft(e.target.value)}
                  className="w-full p-3 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6] resize-none"
                />
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingHeader(false)}
                  className="h-[40px] px-4 rounded-none bg-white border border-[#CBD6EA] text-xs font-medium text-[#334155] hover:border-[#0B33A6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-[40px] px-5 rounded-none bg-[#0B33A6] hover:bg-[#082680] text-sm font-medium text-white transition-colors cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner Modal: Edit Section Button Texts */}
      {editingCardKey && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="minimal-edit-card-title"
          onClick={() => setEditingCardKey(null)}
        >
          <div
            className="w-full max-w-[500px] rounded-none bg-white border border-[#CBD6EA] shadow-2xl p-6 sm:p-7 text-[#0F172A] my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs text-[#0B33A6] font-medium">Owner Admin</p>
                <h2 id="minimal-edit-card-title" className="text-xl font-semibold text-[#0F172A]">
                  Edit Portfolio Button
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingCardKey(null)}
                aria-label="Close button editor"
                className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[#0B33A6] inline-flex items-center justify-center text-[#334155] hover:text-[#0B33A6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCard} className="mt-5 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-none bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Button Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                  className="w-full h-[42px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Subtitle / Highlights
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={cardKicker}
                  onChange={(e) => setCardKicker(e.target.value)}
                  className="w-full h-[42px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={260}
                  value={cardDescription}
                  onChange={(e) => setCardDescription(e.target.value)}
                  className="w-full p-3 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6] resize-none"
                />
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingCardKey(null)}
                  className="h-[40px] px-4 rounded-none bg-white border border-[#CBD6EA] text-xs font-medium text-[#334155] hover:border-[#0B33A6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-[40px] px-5 rounded-none bg-[#0B33A6] hover:bg-[#082680] text-sm font-medium text-white transition-colors cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner Modal: Add / Edit Custom Portfolio Directory Segment */}
      <CustomSegmentModal
        open={segmentModalOpen}
        scope="portfolio"
        scopeLabel="Portfolio Directory"
        editingSegment={editingSegment}
        defaultOrder={
          DIRECTORY_SLOTS.length +
          customPortfolioSegments.reduce((max, s) => Math.max(max, s.order), 0) +
          1
        }
        defaultLayout="showcase"
        defaultTone="cyan"
        onClose={() => setSegmentModalOpen(false)}
        onCreated={(created) => onOpenCustomSegment?.(created.id)}
        onNotify={onNotify}
      />
    </div>
  );
}
