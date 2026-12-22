import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Expand,
  Mail,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { getMinimalPalette } from '../data/cardThemes';
import { BUILDING_MAP, HOME_NAV_ITEMS } from '../data/seedData';
import { usePortfolio } from '../context/PortfolioContext';
import { CustomSegment, DeckId, DeckSectionFilter, HubId, PortfolioCard } from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { OwnerCardModal } from './OwnerCardModal';

interface StagePhotographyGalleryProps {
  onBackToPortfolio: () => void;
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId, sectionFilter?: DeckSectionFilter) => void;
  onOpenContact: () => void;
  onOpenCloudinarySettings: () => void;
  onNotify: (msg: string) => void;
}

const DATE_SPEC_KEYS = ['date', 'dates', 'taken', 'year', 'period', 'captured'];

function extractPhotoDate(card: PortfolioCard): string {
  const matched = card.specs.find((s) =>
    DATE_SPEC_KEYS.includes(s.label.trim().toLowerCase())
  );
  return matched?.value.trim() || '';
}

function resolvePhotoUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('/') ? encodeURI(trimmed) : trimmed;
}

export function StagePhotographyGallery({
  onBackToPortfolio,
  onGoHome,
  onOpenHub,
  onOpenDeck,
  onOpenContact,
  onOpenCloudinarySettings,
  onNotify,
}: StagePhotographyGalleryProps) {
  const {
    cards,
    customSegments,
    isOwner,
    duplicateCount,
    updateCard,
    deduplicateCloudCards,
  } = usePortfolio();

  const building = BUILDING_MAP.photography;
  const pageTone = building.accentTone;
  const minPalette = getMinimalPalette(pageTone);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<PortfolioCard | null>(null);
  const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomSegment | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);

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

  const allPhotos = useMemo(
    () =>
      cards
        .filter((c) => c.deckId === 'photography')
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title)),
    [cards]
  );

  const customPhotoSegments = useMemo(
    () =>
      customSegments
        .filter((seg) => seg.scope === 'photography')
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title)),
    [customSegments]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const seg of customPhotoSegments) {
      const t = seg.title.trim();
      if (t) set.add(t);
    }
    for (const photo of allPhotos) {
      const cat = photo.category.trim();
      if (cat) set.add(cat);
    }
    return Array.from(set);
  }, [allPhotos, customPhotoSegments]);

  const visiblePhotos = useMemo(() => {
    if (categoryFilter === 'All') return allPhotos;
    return allPhotos.filter(
      (p) => p.category.trim().toLowerCase() === categoryFilter.trim().toLowerCase()
    );
  }, [allPhotos, categoryFilter]);

  useEffect(() => {
    if (categoryFilter !== 'All' && !categories.includes(categoryFilter)) {
      setCategoryFilter('All');
    }
  }, [categories, categoryFilter]);

  const nextDefaultOrder = allPhotos.reduce((max, c) => Math.max(max, c.order), 0) + 1;

  const lightboxIdx = useMemo(() => {
    if (!lightboxId) return -1;
    return visiblePhotos.findIndex((p) => p.id === lightboxId);
  }, [lightboxId, visiblePhotos]);

  const activeLightbox = lightboxIdx >= 0 ? visiblePhotos[lightboxIdx] : null;

  useEffect(() => {
    if (!activeLightbox) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxId(null);
      } else if (e.key === 'ArrowRight' && visiblePhotos.length > 1) {
        setLightboxId(visiblePhotos[(lightboxIdx + 1) % visiblePhotos.length].id);
      } else if (e.key === 'ArrowLeft' && visiblePhotos.length > 1) {
        setLightboxId(
          visiblePhotos[(lightboxIdx - 1 + visiblePhotos.length) % visiblePhotos.length].id
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLightbox, lightboxIdx, visiblePhotos]);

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

  const handleMovePhoto = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= visiblePhotos.length) return;
    const current = visiblePhotos[idx];
    const neighbor = visiblePhotos[targetIdx];
    if (!current || !neighbor) return;

    setReorderingId(current.id);
    try {
      let nextCurrentOrder = neighbor.order;
      let nextNeighborOrder = current.order;
      if (nextCurrentOrder === nextNeighborOrder) {
        const baseCurrentIdx = allPhotos.findIndex((c) => c.id === current.id);
        const baseNeighborIdx = allPhotos.findIndex((c) => c.id === neighbor.id);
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
      onNotify('Photo order updated');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not reorder photos');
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
          style={{ fontSize: 'clamp(4.2rem, 16.5vw, 16rem)' }}
        >
          photography
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone={pageTone} density={19} />

      <div className="relative z-10 max-w-[1240px] w-full mx-auto px-5 sm:px-8 py-6 pb-20 flex flex-col flex-1">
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
                <span>Photography</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {switcherOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl rounded-none p-1.5 z-50">
                  {HOME_NAV_ITEMS.map((item) => {
                    const isCurrent =
                      item.target.kind === 'deck' && item.target.deckId === 'photography';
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
                <span>Add Photo</span>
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

        {/* Page Heading */}
        <section className="mt-7 sm:mt-9 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="font-sans font-semibold text-[var(--min-primary)] tracking-[-0.03em] leading-tight"
              style={{ fontSize: 'clamp(1.95rem, 3.8vw, 2.95rem)', textWrap: 'balance' }}
            >
              Photography
            </h1>
            <EditablePageSubtext
              pageKey="deck-photography"
              defaultText={building.description}
              onNotify={onNotify}
              label="Photography Subtext"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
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

        {/* Category Filter Bar & Owner Segment Controls */}
        {(isOwner || categories.length > 1) && (
          <nav
            aria-label="Photography categories"
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            {['All', ...categories].map((cat) => {
              const active = categoryFilter === cat;
              const count =
                cat === 'All'
                  ? allPhotos.length
                  : allPhotos.filter(
                      (p) => p.category.trim().toLowerCase() === cat.toLowerCase()
                    ).length;
              const matchedCustomSeg = customPhotoSegments.find(
                (seg) => seg.title.trim().toLowerCase() === cat.trim().toLowerCase()
              );
              return (
                <div key={cat} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`h-[34px] px-3.5 rounded-none border text-xs inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold'
                        : 'bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border-[#CFD8E6] hover:border-[var(--min-primary)] text-[var(--min-heading)] font-medium'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        active ? 'text-white/85' : 'text-[#64748B]'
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
                      aria-label={`Edit ${cat} segment`}
                      className="h-[34px] w-[32px] -ml-[1px] rounded-none border border-[#CFD8E6] bg-white/70 hover:bg-white hover:border-[var(--min-primary)] inline-flex items-center justify-center text-[var(--min-primary)] cursor-pointer"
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
                className="h-[34px] px-3.5 rounded-none border border-dashed border-[var(--min-soft-border)] hover:border-[var(--min-primary)] bg-white/45 hover:bg-white text-xs font-medium text-[var(--min-primary)] inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Segment</span>
              </button>
            )}
          </nav>
        )}

        {/* 4-Column Tight Editorial Photo Mosaic (2 columns on mobile, 3 on tablet, 4 per row on PC) */}
        <main className="mt-7 sm:mt-8 flex-1">
          {visiblePhotos.length === 0 ? (
            <div className="max-w-lg w-full mx-auto rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--min-card-border)] p-8 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 mx-auto bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] flex items-center justify-center text-[var(--min-primary)]">
                <Camera className="w-5 h-5" />
              </div>
              <p className="font-sans text-lg font-semibold text-[var(--min-heading)]">
                No Photographs Added Yet
              </p>
              <p className="text-xs text-[#475569]">
                Upload photographs via Cloudinary or paste image links to build your 4-column visual grid.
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
                  Add Photo
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1 sm:gap-1.5">
              {visiblePhotos.map((photo, idx) => {
                const resolvedUrl = resolvePhotoUrl(photo.imageUrl);
                const hasImage = Boolean(resolvedUrl && !brokenImages[photo.id]);
                const photoDate = extractPhotoDate(photo);

                return (
                  <article
                    key={photo.id}
                    className="group relative aspect-[4/5] bg-[#E2E8F0] overflow-hidden rounded-none border border-[#DCE3EE]/60"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxId(photo.id)}
                      aria-label={`View ${photo.title}`}
                      className="relative w-full h-full block cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--min-primary)]"
                    >
                      {hasImage ? (
                        <img
                          src={resolvedUrl}
                          alt={photo.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [photo.id]: true }))
                          }
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035] select-none"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center bg-white/75 text-[#64748B]">
                          <Camera className="w-6 h-6 text-[var(--min-primary)] opacity-60" />
                          <span className="text-xs font-medium line-clamp-2">{photo.title}</span>
                        </div>
                      )}

                      {/* Subtle bottom gradient caption overlay on hover */}
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 pt-14 pb-3 px-3 text-left opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200"
                        style={{
                          background:
                            'linear-gradient(180deg, transparent 0%, rgba(10, 15, 28, 0.56) 46%, rgba(10, 15, 28, 0.9) 100%)',
                        }}
                      >
                        <div className="flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-sans text-xs sm:text-[13px] font-medium text-white leading-snug line-clamp-1">
                              {photo.title}
                            </p>
                            {(photo.subtitle || photoDate) && (
                              <p className="text-[11px] text-white/75 truncate mt-0.5">
                                {[photo.subtitle, photoDate].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </div>
                          <Expand className="w-3.5 h-3.5 text-white/85 shrink-0 mb-0.5" />
                        </div>
                      </div>
                    </button>

                    {/* Owner-only inline Reorder + Edit controls */}
                    {isOwner && (
                      <div className="absolute top-2 right-2 z-20 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150">
                        {visiblePhotos.length > 1 && (
                          <>
                            <button
                              type="button"
                              disabled={idx === 0 || reorderingId !== null}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleMovePhoto(idx, -1);
                              }}
                              aria-label={`Move ${photo.title} earlier`}
                              title="Move earlier"
                              className="w-7 h-7 rounded-none bg-black/60 hover:bg-black/85 border border-white/25 backdrop-blur-sm text-white inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === visiblePhotos.length - 1 || reorderingId !== null}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleMovePhoto(idx, 1);
                              }}
                              aria-label={`Move ${photo.title} later`}
                              title="Move later"
                              className="w-7 h-7 rounded-none bg-black/60 hover:bg-black/85 border border-white/25 backdrop-blur-sm text-white inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingCard(photo);
                            setEditorOpen(true);
                          }}
                          aria-label={`Edit ${photo.title}`}
                          title="Edit photo"
                          className="w-7 h-7 rounded-none bg-black/60 hover:bg-[var(--min-primary)] border border-white/25 backdrop-blur-sm text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}

              {/* Owner quick "+ Add Photo" grid tile */}
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCard(null);
                    setEditorOpen(true);
                  }}
                  className="aspect-[4/5] rounded-none bg-white/45 hover:bg-white/80 backdrop-blur-[2px] border border-dashed border-[#CBD6EA] hover:border-[var(--min-primary)] flex flex-col items-center justify-center gap-2 p-4 text-center transition-all duration-200 cursor-pointer group"
                >
                  <span className="w-10 h-10 rounded-none bg-[var(--min-soft-bg)] group-hover:bg-[var(--min-primary)] border border-[var(--min-soft-border)] group-hover:border-[var(--min-primary)] flex items-center justify-center text-[var(--min-primary)] group-hover:text-white transition-colors">
                    <Plus className="w-5 h-5" />
                  </span>
                  <span className="font-sans text-xs sm:text-sm font-medium text-[var(--min-heading)]">
                    Add Photo
                  </span>
                </button>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Fullscreen Photograph Lightbox */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F172A]/88 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="photo-lightbox-title"
          onClick={() => setLightboxId(null)}
        >
          <div
            className="relative w-full max-w-[1060px] max-h-[92dvh] overflow-y-auto rounded-none bg-white border border-[#CBD6EA] shadow-2xl text-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E2E8F0]">
              <div className="min-w-0">
                <h2
                  id="photo-lightbox-title"
                  className="font-sans text-base sm:text-lg font-semibold text-[#0F172A] truncate"
                >
                  {activeLightbox.title}
                </h2>
                {(activeLightbox.subtitle || extractPhotoDate(activeLightbox)) && (
                  <p className="text-xs text-[#64748B] mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {activeLightbox.subtitle && <span>{activeLightbox.subtitle}</span>}
                    {extractPhotoDate(activeLightbox) && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                        <span>{extractPhotoDate(activeLightbox)}</span>
                      </span>
                    )}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {visiblePhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxId(
                          visiblePhotos[
                            (lightboxIdx - 1 + visiblePhotos.length) % visiblePhotos.length
                          ].id
                        )
                      }
                      aria-label="Previous photo"
                      className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxId(visiblePhotos[(lightboxIdx + 1) % visiblePhotos.length].id)
                      }
                      aria-label="Next photo"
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
                      const target = activeLightbox;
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
                  aria-label="Close photograph preview"
                  className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {resolvePhotoUrl(activeLightbox.imageUrl) && !brokenImages[activeLightbox.id] && (
              <div className="bg-[#0B1120] flex items-center justify-center p-2 sm:p-4 max-h-[74dvh] overflow-hidden">
                <img
                  src={resolvePhotoUrl(activeLightbox.imageUrl)}
                  alt={activeLightbox.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[70dvh] object-contain select-none"
                />
              </div>
            )}

            {(activeLightbox.summary || activeLightbox.details || activeLightbox.category) && (
              <div className="p-5 sm:p-6 space-y-2 border-t border-[#E2E8F0]">
                {activeLightbox.category && (
                  <p className="text-[11px] font-medium text-[var(--min-primary)] uppercase tracking-wider">
                    {activeLightbox.category}
                  </p>
                )}
                {activeLightbox.summary && (
                  <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line">
                    {activeLightbox.summary}
                  </p>
                )}
                {activeLightbox.details && (
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                    {activeLightbox.details}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Owner Add / Edit Photo Modal */}
      <OwnerCardModal
        open={editorOpen}
        defaultDeckId="photography"
        defaultCategory={categoryFilter !== 'All' ? categoryFilter : ''}
        defaultAccentTone="slate"
        defaultOrder={nextDefaultOrder}
        editingCard={editingCard}
        onClose={() => {
          setEditorOpen(false);
          setEditingCard(null);
        }}
        onOpenCloudinarySettings={onOpenCloudinarySettings}
        onNotify={onNotify}
      />

      {/* Owner Add / Edit Photography Segment Modal */}
      <CustomSegmentModal
        open={segmentModalOpen}
        scope="photography"
        scopeLabel="Photography"
        editingSegment={editingSegment}
        defaultOrder={customPhotoSegments.length + 1}
        allowLayoutChoice={false}
        defaultLayout="gallery"
        defaultTone="slate"
        onClose={() => {
          setSegmentModalOpen(false);
          setEditingSegment(null);
        }}
        onDeleted={() => setCategoryFilter('All')}
        onNotify={onNotify}
      />
    </div>
  );
}
