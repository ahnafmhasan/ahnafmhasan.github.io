import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownUp,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  CloudUpload,
  Edit3,
  Loader2,
  Mail,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { CARD_PALETTES, getMinimalPalette, TONE_CYCLE } from '../data/cardThemes';
import { BUILDING_MAP, HOME_NAV_ITEMS } from '../data/seedData';
import { CardDraftInput, usePortfolio } from '../context/PortfolioContext';
import { uploadImageToCloudinary } from '../lib/firebase';
import { AccentTone, CustomSegment, DeckId, HubId, PortfolioCard } from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { WatermarkIndex } from './WatermarkIndex';

interface StageSkillsProps {
  onBackToHub: () => void;
  onOpenPortfolio: () => void;
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId) => void;
  onOpenContact: () => void;
  onOpenCloudinarySettings: () => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_HEADINGS = ['Software Skills', 'Computer Programming Languages'] as const;

const SKILL_SWATCHES: { tone: AccentTone; label: string; gradient: string }[] = [
  { tone: 'emerald', label: 'Emerald', gradient: CARD_PALETTES.emerald.swatch },
  { tone: 'cyan', label: 'Ocean', gradient: CARD_PALETTES.cyan.swatch },
  { tone: 'amber', label: 'Tangerine', gradient: CARD_PALETTES.amber.swatch },
  { tone: 'rose', label: 'Crimson', gradient: CARD_PALETTES.rose.swatch },
  { tone: 'violet', label: 'Amethyst', gradient: CARD_PALETTES.violet.swatch },
  { tone: 'slate', label: 'Steel', gradient: CARD_PALETTES.slate.swatch },
];

export function StageSkills({
  onBackToHub,
  onOpenPortfolio,
  onGoHome,
  onOpenHub,
  onOpenDeck,
  onOpenContact,
  onOpenCloudinarySettings,
  onNotify,
}: StageSkillsProps) {
  const { cards, customSegments, isOwner, cloudinarySettings, createCard, updateCard, deleteCard } =
    usePortfolio();
  const skillsMeta = BUILDING_MAP.skills;
  const pageTone = skillsMeta.accentTone;
  const minPagePalette = getMinimalPalette(pageTone);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [hoveredSkillId, setHoveredSkillId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<'custom' | 'az' | 'za'>('custom');
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomSegment | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  // Skill Add / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<PortfolioCard | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<string>('Software Skills');
  const [imageUrl, setImageUrl] = useState('');
  const [accentTone, setAccentTone] = useState<AccentTone>('cyan');
  const [order, setOrder] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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

  const skillItems = useMemo(
    () => cards.filter((c) => c.deckId === 'skills').sort((a, b) => a.order - b.order),
    [cards]
  );

  const customSkillSegments = useMemo(
    () =>
      customSegments
        .filter((seg) => seg.scope === 'skills')
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title)),
    [customSegments]
  );

  // Always show "Software Skills" first, then "Computer Programming Languages", followed by custom segments and any extra headings
  const groupedSkills = useMemo(() => {
    const groups = new Map<string, PortfolioCard[]>();
    groups.set('Software Skills', []);
    groups.set('Computer Programming Languages', []);
    const customHeadingSet = new Set<string>();
    for (const seg of customSkillSegments) {
      const segHeading = seg.title.trim();
      if (segHeading) {
        customHeadingSet.add(segHeading.toLowerCase());
        if (!groups.has(segHeading)) {
          groups.set(segHeading, []);
        }
      }
    }
    for (const item of skillItems) {
      const heading = item.category.trim() || 'Software Skills';
      const list = groups.get(heading) || [];
      list.push(item);
      groups.set(heading, list);
    }
    return Array.from(groups.entries())
      .filter(
        ([heading, list]) =>
          DEFAULT_HEADINGS.includes(heading as (typeof DEFAULT_HEADINGS)[number]) ||
          customHeadingSet.has(heading.trim().toLowerCase()) ||
          list.length > 0
      )
      .map(([heading, list]) => {
        const sortedList = [...list];
        if (sortMode === 'az') {
          sortedList.sort((a, b) => a.title.localeCompare(b.title));
        } else if (sortMode === 'za') {
          sortedList.sort((a, b) => b.title.localeCompare(a.title));
        } else {
          sortedList.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
        }
        return [heading, sortedList] as [string, PortfolioCard[]];
      });
  }, [skillItems, sortMode, customSkillSegments]);

  const modalSectionOptions = useMemo(() => {
    const list: string[] = [...DEFAULT_HEADINGS];
    const seen = new Set(list.map((item) => item.toLowerCase()));
    for (const seg of customSkillSegments) {
      const t = seg.title.trim();
      if (t && !seen.has(t.toLowerCase())) {
        seen.add(t.toLowerCase());
        list.push(t);
      }
    }
    return list;
  }, [customSkillSegments]);

  const handleMoveSkillInGroup = async (
    groupItems: PortfolioCard[],
    idx: number,
    direction: -1 | 1
  ) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= groupItems.length) return;
    const current = groupItems[idx];
    const neighbor = groupItems[targetIdx];
    if (!current || !neighbor) return;

    setReorderingId(current.id);
    try {
      let nextCurrentOrder = neighbor.order;
      let nextNeighborOrder = current.order;
      if (nextCurrentOrder === nextNeighborOrder) {
        nextCurrentOrder = (targetIdx + 1) * 10;
        nextNeighborOrder = (idx + 1) * 10;
      }

      const toDraft = (card: PortfolioCard, orderVal: number): CardDraftInput => ({
        deckId: 'skills',
        title: card.title,
        subtitle: card.subtitle,
        summary: card.summary,
        details: card.details,
        imageUrl: card.imageUrl,
        category: card.category.trim() || 'Software Skills',
        tags: card.tags,
        specs: card.specs,
        externalUrl: card.externalUrl,
        externalLabel: card.externalLabel,
        accentTone: card.accentTone,
        order: orderVal,
      });

      await updateCard(current.id, toDraft(current, nextCurrentOrder));
      await updateCard(neighbor.id, toDraft(neighbor, nextNeighborOrder));
      onNotify('Skill order updated');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not reorder skills');
    } finally {
      setReorderingId(null);
    }
  };

  const openAddSkillModal = (defaultHeading = 'Software Skills') => {
    setEditingSkill(null);
    setTitle('');
    setSubtitle('');
    setCategory(defaultHeading);
    setImageUrl('');
    setAccentTone(TONE_CYCLE[skillItems.length % TONE_CYCLE.length]);
    setOrder(skillItems.reduce((max, item) => Math.max(max, item.order), 0) + 1);
    setConfirmDelete(false);
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEditSkillModal = (skill: PortfolioCard) => {
    setEditingSkill(skill);
    setTitle(skill.title);
    setSubtitle(skill.subtitle);
    setCategory(skill.category.trim() || 'Software Skills');
    setImageUrl(skill.imageUrl);
    setAccentTone(skill.accentTone);
    setOrder(skill.order);
    setConfirmDelete(false);
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploading(true);
    try {
      const url = await uploadImageToCloudinary(file, cloudinarySettings);
      setImageUrl(url);
      onNotify('Logo uploaded to Cloudinary');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Logo upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg('Please enter a skill name.');
      return;
    }

    const draft: CardDraftInput = {
      deckId: 'skills',
      title: title.trim(),
      subtitle: subtitle.trim(),
      summary: '',
      details: '',
      imageUrl: imageUrl.trim(),
      category: category.trim() || 'Software Skills',
      tags: [],
      specs: [],
      externalUrl: '',
      externalLabel: '',
      accentTone,
      order,
    };

    setSaving(true);
    try {
      if (editingSkill) {
        await updateCard(editingSkill.id, draft);
        onNotify('Skill updated');
      } else {
        await createCard(draft);
        onNotify('Skill added');
      }
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save skill.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSkill = async (skill: PortfolioCard) => {
    setSaving(true);
    setErrorMsg('');
    try {
      await deleteCard(skill.id);
      onNotify('Skill removed');
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete skill.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full flex flex-col overflow-x-clip bg-[#F5F7FA] text-[#0F172A]"
      style={
        {
          '--min-primary': minPagePalette.primary,
          '--min-primary-hover': minPagePalette.primaryHover,
          '--min-heading': minPagePalette.heading,
          '--min-kicker': minPagePalette.kicker,
          '--min-soft-bg': minPagePalette.softBg,
          '--min-soft-border': minPagePalette.softBorder,
          '--min-card-border': minPagePalette.cardBorder,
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
          style={{ fontSize: 'clamp(7rem, 22vw, 21rem)' }}
        >
          skills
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
              <span>Credentials</span>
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
                <span>Skills</span>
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
                      className="w-full text-left px-3 py-2.5 rounded-none text-xs font-medium text-[#334155] hover:bg-[var(--min-soft-bg)] hover:text-[var(--min-primary)] transition-colors cursor-pointer"
                    >
                      <span className="truncate block">{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {isOwner && (
              <button
                type="button"
                onClick={() => openAddSkillModal('Software Skills')}
                className="h-[42px] px-4 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] hover:scale-[1.05] hover:-translate-y-0.5 text-white font-sans text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Skill</span>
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

        {/* Page Title & Ordering Bar */}
        <section className="mt-7 sm:mt-9 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="font-sans font-semibold text-[var(--min-primary)] tracking-[-0.03em] leading-tight"
              style={{ fontSize: 'clamp(1.95rem, 3.6vw, 2.85rem)', textWrap: 'balance' }}
            >
              Skills
            </h1>
            <EditablePageSubtext
              pageKey="deck-skills"
              defaultText={skillsMeta.description}
              onNotify={onNotify}
              label="Skills Subtext"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start md:self-auto">
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  setEditingSegment(null);
                  setSegmentModalOpen(true);
                }}
                className="h-[44px] px-3.5 rounded-none border border-dashed border-[var(--min-soft-border)] hover:border-[var(--min-primary)] bg-white/55 hover:bg-white text-xs font-medium text-[var(--min-primary)] inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Segment</span>
              </button>
            )}

            <div
              role="group"
              aria-label="Order skills"
              className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-none bg-white/55 backdrop-blur-[2px] border border-[#CFD8E6]"
            >
              <span className="inline-flex items-center gap-1.5 px-2.5 text-[11px] font-medium text-[#64748B]">
                <ArrowDownUp className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                <span>Order:</span>
              </span>
              {(
                [
                  { id: 'custom', label: 'Custom Order' },
                  { id: 'az', label: 'A → Z' },
                  { id: 'za', label: 'Z → A' },
                ] as const
              ).map((opt) => {
                const active = sortMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortMode(opt.id)}
                    className={`h-[32px] px-3 rounded-none text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[var(--min-primary)] text-white font-semibold'
                        : 'text-[#334155] hover:bg-white/80 hover:text-[var(--min-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Structured Skills List Sections with Spotlight Motion */}
        <div className="mt-8 space-y-12 sm:space-y-14 max-w-[880px] w-full">
          {groupedSkills.map(([heading, items], groupIdx) => {
            const lowerHeading = heading.trim().toLowerCase();
            const matchedCustomSeg = customSkillSegments.find(
              (seg) => seg.title.trim().toLowerCase() === lowerHeading
            );
            const segmentTone = matchedCustomSeg
              ? matchedCustomSeg.accentTone
              : lowerHeading === 'software skills'
                ? 'violet'
                : lowerHeading === 'computer programming languages'
                  ? 'cyan'
                  : TONE_CYCLE[(groupIdx + 2) % TONE_CYCLE.length];
            const segmentMinPalette = getMinimalPalette(segmentTone);
            const hasHoveredInGroup = items.some((s) => s.id === hoveredSkillId);

            return (
              <section
                key={heading}
                style={
                  {
                    '--seg-primary': segmentMinPalette.primary,
                    '--seg-heading': segmentMinPalette.heading,
                    '--seg-soft-bg': segmentMinPalette.softBg,
                    '--seg-soft-border': segmentMinPalette.softBorder,
                    '--seg-card-border': segmentMinPalette.cardBorder,
                  } as React.CSSProperties
                }
              >
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#CBD6EA]">
                  <div className="flex items-baseline gap-3">
                    <h2 className="font-sans text-xl sm:text-2xl font-semibold text-[var(--seg-heading)] tracking-tight">
                      {heading}
                    </h2>
                    <span className="text-xs tabular-nums font-normal text-[#64748B]">
                      {items.length} {items.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-2 shrink-0">
                      {matchedCustomSeg && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSegment(matchedCustomSeg);
                            setSegmentModalOpen(true);
                          }}
                          aria-label={`Edit ${heading} segment`}
                          className="h-[34px] px-3 rounded-none bg-white/55 hover:bg-white border border-[#CFD8E6] hover:border-[var(--seg-primary)] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--seg-heading)] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[var(--seg-primary)]" />
                          <span className="hidden sm:inline">Edit Segment</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openAddSkillModal(heading)}
                        className="h-[34px] px-3.5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[var(--seg-card-border)] hover:border-[var(--seg-primary)] hover:scale-[1.06] hover:-translate-y-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--seg-primary)] transition-all duration-200 cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  )}
                </div>

                {items.length === 0 ? (
                  <div className="mt-4 p-6 rounded-none bg-white/55 backdrop-blur-[2px] border border-[var(--seg-card-border)] text-sm text-[#64748B]">
                    No entries added under {heading} yet.
                  </div>
                ) : (
                  <ul
                    onMouseLeave={() => setHoveredSkillId(null)}
                    className="mt-5 space-y-5 sm:space-y-6"
                  >
                    {items.map((skill, idx) => {
                      const isFocused = hoveredSkillId === skill.id;
                      const isReceded = hasHoveredInGroup && !isFocused;
                      const customLogoUrl = skill.imageUrl.trim();
                      const showCustomLogo = Boolean(customLogoUrl && !brokenLogos[skill.id]);

                      return (
                        <li
                          key={skill.id}
                          onMouseEnter={() => setHoveredSkillId(skill.id)}
                          onMouseLeave={() =>
                            setHoveredSkillId((prev) => (prev === skill.id ? null : prev))
                          }
                          className={`group relative overflow-hidden rounded-none bg-white/55 hover:bg-white/78 backdrop-blur-[2px] border transition-all duration-300 pl-16 sm:pl-28 pr-4 sm:pr-7 py-4 sm:py-6 min-h-[84px] sm:min-h-[96px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 ${
                            isFocused
                              ? 'relative z-20 scale-[1.03] translate-x-1.5 border-[var(--seg-primary)] shadow-[0_18px_36px_rgba(15,23,42,0.12)]'
                              : isReceded
                                ? 'opacity-20 scale-[0.96] border-[var(--seg-card-border)]'
                                : 'border-[var(--seg-card-border)] shadow-[0_3px_12px_rgba(15,23,42,0.025)]'
                          }`}
                        >
                          <WatermarkIndex
                            index={idx + 1}
                            className="text-[var(--seg-primary)] opacity-[0.22]"
                          />

                          <div className="relative z-10 min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              {showCustomLogo && (
                                <div className="w-11 h-11 rounded-none bg-[#F8FAFC] border border-[var(--seg-soft-border)] p-1.5 flex items-center justify-center shrink-0">
                                  <img
                                    src={encodeURI(customLogoUrl)}
                                    alt={`${skill.title} logo`}
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setBrokenLogos((prev) => ({ ...prev, [skill.id]: true }))
                                    }
                                    className="w-full h-full object-contain"
                                  />
                                </div>
                              )}

                              <h3
                                className={`font-sans text-base sm:text-[18px] font-medium tracking-normal leading-snug ${
                                  isFocused ? 'text-[var(--seg-primary)]' : 'text-[var(--seg-heading)]'
                                }`}
                              >
                                {skill.title}
                              </h3>
                            </div>

                            {skill.subtitle && (
                              <p className="text-xs sm:text-[13px] text-[#475569] font-normal sm:text-right leading-snug">
                                {skill.subtitle}
                              </p>
                            )}
                          </div>

                          {isOwner && (
                            <div className="relative z-10 flex items-center justify-end gap-1.5 shrink-0 self-end sm:self-center">
                              {sortMode === 'custom' && items.length > 1 && (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={idx === 0 || reorderingId !== null}
                                    onClick={() => handleMoveSkillInGroup(items, idx, -1)}
                                    aria-label={`Move ${skill.title} up`}
                                    title="Move up"
                                    className="w-8 h-8 rounded-none bg-white/55 hover:bg-[var(--seg-soft-bg)] border border-[#CFD8E6] hover:border-[var(--seg-primary)] text-[var(--seg-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === items.length - 1 || reorderingId !== null}
                                    onClick={() => handleMoveSkillInGroup(items, idx, 1)}
                                    aria-label={`Move ${skill.title} down`}
                                    title="Move down"
                                    className="w-8 h-8 rounded-none bg-white/55 hover:bg-[var(--seg-soft-bg)] border border-[#CFD8E6] hover:border-[var(--seg-primary)] text-[var(--seg-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditSkillModal(skill)}
                                aria-label={`Edit ${skill.title}`}
                                className="w-8 h-8 rounded-none bg-[var(--seg-soft-bg)] hover:bg-[var(--seg-primary)] border border-[var(--seg-soft-border)] hover:border-[var(--seg-primary)] inline-flex items-center justify-center text-[var(--seg-primary)] hover:text-white transition-colors cursor-pointer shrink-0"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {/* Owner Add / Edit Skill Modal (Clean White Minimal Modal) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="skill-modal-title"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-[540px] max-h-[90dvh] overflow-y-auto rounded-none bg-white border border-[#CBD6EA] shadow-2xl p-6 sm:p-7 text-[#0F172A] my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs text-[#0B33A6] font-medium">Owner Admin</p>
                <h2 id="skill-modal-title" className="font-sans text-xl font-semibold text-[#0F2C8A]">
                  {editingSkill ? 'Edit Skill' : 'Add Skill'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close skill editor"
                className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[#0B33A6] inline-flex items-center justify-center text-[#334155] hover:text-[#0B33A6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSkill} className="mt-5 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-none bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              {/* Quick Section Picker: Software Skills, Computer Programming Languages & Custom Segments */}
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">Section</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {modalSectionOptions.map((sectionName) => {
                    const selected = category.trim().toLowerCase() === sectionName.toLowerCase();
                    return (
                      <button
                        key={sectionName}
                        type="button"
                        onClick={() => setCategory(sectionName)}
                        className={`h-[38px] px-3 rounded-none text-xs font-medium transition-all cursor-pointer border text-left truncate ${
                          selected
                            ? 'bg-[#0B33A6] text-white border-[#0B33A6] font-semibold'
                            : 'bg-[#F8FAFC] text-[#475569] border-[#CBD6EA] hover:border-[#0B33A6]'
                        }`}
                      >
                        {sectionName}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Skill / Language Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    category === 'Computer Programming Languages'
                      ? 'e.g. C++, Python, MATLAB, TypeScript'
                      : 'e.g. SOLIDWORKS, Ansys, AutoCAD'
                  }
                  className="w-full h-[42px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Short Note / Focus (optional)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. CSWP Certified · Parametric Modeling & Drafting"
                  className="w-full h-[42px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                />
              </div>

              {/* Software / Language Logo Upload or URL */}
              <div className="p-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#334155]">
                    Software / Language Logo (optional)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenCloudinarySettings}
                      className="inline-flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#0B33A6] cursor-pointer"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>Cloudinary</span>
                    </button>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 h-[30px] rounded-none bg-[#0B33A6] text-white text-xs font-medium hover:bg-[#082680] cursor-pointer disabled:opacity-60"
                    >
                      {uploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudUpload className="w-3.5 h-3.5" />
                      )}
                      <span>{uploading ? 'Uploading...' : 'Upload Logo'}</span>
                    </button>
                  </div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                  />
                </div>

                <div className="flex items-center gap-2.5">
                  {imageUrl && (
                    <div className="w-10 h-10 rounded-none bg-white border border-[#CBD6EA] p-1.5 flex items-center justify-center shrink-0">
                      <img
                        src={encodeURI(imageUrl)}
                        alt="Logo preview"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                  <input
                    type="text"
                    maxLength={600}
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... or upload a PNG/SVG logo"
                    className="flex-1 h-[40px] px-3.5 rounded-none bg-white border border-[#CBD6EA] text-xs text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                  />
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      aria-label="Clear logo"
                      className="w-8 h-8 rounded-none bg-white border border-[#CBD6EA] hover:border-[#0B33A6] flex items-center justify-center text-[#334155] cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    Custom Heading Name
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Software Skills"
                    className="w-full h-[40px] px-3.5 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-sm text-[#0F172A] focus:outline-none focus:border-[#0B33A6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    Display Order <span className="text-[#64748B] font-normal">(1 = first)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={order}
                    onChange={(e) => setOrder(Number(e.target.value) || 0)}
                    className="w-full h-[40px] px-3 rounded-none bg-[#F8FAFC] border border-[#CBD6EA] text-xs text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0B33A6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-2">
                  Accent Theme
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {SKILL_SWATCHES.map((swatch) => {
                    const selected = accentTone === swatch.tone;
                    return (
                      <button
                        key={swatch.tone}
                        type="button"
                        onClick={() => setAccentTone(swatch.tone)}
                        className={`flex items-center gap-2 px-2.5 h-[36px] rounded-none text-xs font-medium transition-all cursor-pointer border ${
                          selected
                            ? 'bg-[#EEF3FC] border-[#0B33A6] text-[#0B33A6]'
                            : 'bg-[#F8FAFC] border-[#CBD6EA] text-[#475569] hover:border-[#0B33A6]'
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

              <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                <div>
                  {editingSkill && !confirmDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 h-[38px] rounded-none bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-medium text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                  {editingSkill && confirmDelete && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDeleteSkill(editingSkill)}
                        className="px-3.5 h-[36px] rounded-none bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-3 h-[36px] rounded-none bg-[#F1F5F9] text-xs text-[#334155] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="h-[40px] px-4 rounded-none bg-white border border-[#CBD6EA] text-xs font-medium text-[#334155] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="h-[40px] px-5 rounded-none bg-[#0B33A6] text-white font-sans text-sm font-medium hover:bg-[#082680] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editingSkill ? 'Save Skill' : 'Add Skill'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner Add / Edit Custom Skills Segment Modal */}
      <CustomSegmentModal
        open={segmentModalOpen}
        scope="skills"
        scopeLabel="Skills"
        editingSegment={editingSegment}
        defaultOrder={customSkillSegments.length + 1}
        allowLayoutChoice={false}
        defaultLayout="list"
        defaultTone="cyan"
        onClose={() => {
          setSegmentModalOpen(false);
          setEditingSegment(null);
        }}
        onNotify={onNotify}
      />
    </div>
  );
}
