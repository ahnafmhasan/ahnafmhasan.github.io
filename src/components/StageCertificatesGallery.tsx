import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Edit3,
  Expand,
  Mail,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { getMinimalPalette } from '../data/cardThemes';
import { CREDLY_PROFILE_URL, HOME_NAV_ITEMS } from '../data/seedData';
import { usePortfolio } from '../context/PortfolioContext';
import { CustomSegment, DeckId, DeckSectionFilter, HubId, PortfolioCard } from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';
import { OwnerCardModal } from './OwnerCardModal';

interface StageCertificatesGalleryProps {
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

const DATE_SPEC_KEYS = ['date', 'dates', 'period', 'year', 'years', 'issued', 'timeline'];

function isCertificateCard(card: PortfolioCard): boolean {
  const lower = card.category.trim().toLowerCase();
  return lower === 'certificate' || lower === 'certificates';
}

function extractCertificateDate(card: PortfolioCard): string {
  const matched = card.specs.find((s) =>
    DATE_SPEC_KEYS.includes(s.label.trim().toLowerCase())
  );
  if (matched?.value.trim()) {
    return matched.value.trim();
  }
  return card.subtitle.trim();
}

export function StageCertificatesGallery({
  onBackToHub,
  onOpenPortfolio,
  onSelectDeck,
  onOpenCustomSegment,
  onGoHome,
  onOpenHub,
  onOpenContact,
  onOpenCloudinarySettings,
  onNotify,
}: StageCertificatesGalleryProps) {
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

  const pageTone = 'cyan';
  const minPalette = getMinimalPalette(pageTone);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<PortfolioCard | null>(null);
  const [seedingCloud, setSeedingCloud] = useState(false);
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

  const allCredentialDeckCards = useMemo(
    () => cards.filter((c) => c.deckId === 'badge-gym').sort((a, b) => a.order - b.order),
    [cards]
  );

  const certificates = useMemo(
    () => allCredentialDeckCards.filter(isCertificateCard),
    [allCredentialDeckCards]
  );

  const badgesCount = useMemo(
    () => allCredentialDeckCards.filter((c) => !isCertificateCard(c)).length,
    [allCredentialDeckCards]
  );

  const customCredentialSegments = useMemo(
    () =>
      customSegments
        .filter((seg) => seg.scope === 'hub-credentials')
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title)),
    [customSegments]
  );

  const nextDefaultOrder =
    allCredentialDeckCards.reduce((max, c) => Math.max(max, c.order), 0) + 1;

  const lightboxIdx = useMemo(() => {
    if (!lightboxId) return -1;
    return certificates.findIndex((c) => c.id === lightboxId);
  }, [certificates, lightboxId]);

  const activeLightbox = lightboxIdx >= 0 ? certificates[lightboxIdx] : null;

  useEffect(() => {
    if (!activeLightbox) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxId(null);
      } else if (e.key === 'ArrowRight' && certificates.length > 1) {
        setLightboxId(certificates[(lightboxIdx + 1) % certificates.length].id);
      } else if (e.key === 'ArrowLeft' && certificates.length > 1) {
        setLightboxId(
          certificates[(lightboxIdx - 1 + certificates.length) % certificates.length].id
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLightbox, certificates, lightboxIdx]);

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

  const handleMoveCertificate = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= certificates.length) return;
    const current = certificates[idx];
    const neighbor = certificates[targetIdx];
    if (!current || !neighbor) return;

    setReorderingId(current.id);
    try {
      let nextCurrentOrder = neighbor.order;
      let nextNeighborOrder = current.order;
      if (nextCurrentOrder === nextNeighborOrder) {
        nextCurrentOrder = (targetIdx + 1) * 10;
        nextNeighborOrder = (idx + 1) * 10;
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
      onNotify('Certificate order updated');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not reorder certificates');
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
          style={{ fontSize: 'clamp(4.4rem, 17vw, 16.5rem)' }}
        >
          certificates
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
                <span>Certificates</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {switcherOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl rounded-none p-1.5 z-50">
                  {HOME_NAV_ITEMS.map((item) => {
                    const isCurrent =
                      item.target.kind === 'hub' && item.target.hubId === 'credentials-skills';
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
                <span>Add Certificate</span>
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

        {/* Page Heading + Segment Switcher */}
        <section className="mt-7 sm:mt-9 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="font-sans font-semibold text-[var(--min-primary)] tracking-[-0.03em] leading-tight"
              style={{ fontSize: 'clamp(1.95rem, 3.6vw, 2.85rem)', textWrap: 'balance' }}
            >
              Certificates
            </h1>
            <EditablePageSubtext
              pageKey="certificates"
              defaultText="Verified academic, technical training, and competition certificates."
              onNotify={onNotify}
              label="Certificates Subtext"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-none bg-white/55 backdrop-blur-[2px] border border-[#CFD8E6]">
              <button
                type="button"
                onClick={() => onSelectDeck('badge-gym', 'Certificate')}
                className="h-[34px] px-3.5 rounded-none bg-[var(--min-primary)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Certificates</span>
                <span className="text-[11px] tabular-nums text-white/85">
                  {certificates.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSelectDeck('badge-gym', 'Badge')}
                className="h-[34px] px-3.5 rounded-none text-xs font-medium text-[#334155] hover:bg-white/80 hover:text-[var(--min-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Badges</span>
                <span className="text-[11px] tabular-nums text-[#64748B]">
                  {badgesCount}
                </span>
              </button>

              {customCredentialSegments.map((seg) => (
                <div key={seg.id} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => onOpenCustomSegment?.(seg.id)}
                    className="h-[34px] px-3 rounded-none text-xs font-medium text-[#334155] hover:bg-white/80 hover:text-[var(--min-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
                      className="h-[34px] w-[28px] rounded-none hover:bg-white/80 inline-flex items-center justify-center text-[var(--min-primary)] cursor-pointer"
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
                  className="h-[34px] px-3 rounded-none border border-dashed border-[var(--min-soft-border)] hover:border-[var(--min-primary)] text-xs font-medium text-[var(--min-primary)] inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Segment</span>
                </button>
              )}
            </div>

            <a
              href={CREDLY_PROFILE_URL}
              target="_blank"
              rel="noreferrer"
              className="h-[40px] px-3.5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--min-heading)] transition-colors whitespace-nowrap"
            >
              <span>Credly</span>
            </a>

            {isOwner && !usingFirestoreData && (
              <button
                type="button"
                disabled={seedingCloud}
                onClick={handleSyncSeedToCloud}
                className="h-[40px] px-3.5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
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
                className="h-[40px] px-3.5 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {cleaningDuplicates ? 'Cleaning...' : `Clean Duplicates (${duplicateCount})`}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Certificates Gallery: 3 per row on PC, vertical stack on phone */}
        <main className="mt-8 flex-1">
          {certificates.length === 0 ? (
            <div className="max-w-lg w-full mx-auto rounded-none bg-white/60 backdrop-blur-[2px] border border-[var(--min-card-border)] p-8 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 mx-auto bg-[var(--min-soft-bg)] border border-[var(--min-soft-border)] flex items-center justify-center text-[var(--min-primary)]">
                <Award className="w-5 h-5" />
              </div>
              <p className="font-sans text-lg font-semibold text-[var(--min-heading)]">
                No Certificates Added Yet
              </p>
              <p className="text-xs text-[#475569]">
                Upload a certificate image with a short title below it and an optional date.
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
                  Add Certificate
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {certificates.map((cert, idx) => {
                const certDate = extractCertificateDate(cert);
                const imgUrl = cert.imageUrl.trim();
                const hasImage = Boolean(imgUrl && !brokenImages[cert.id]);

                return (
                  <article
                    key={cert.id}
                    className="group relative flex flex-col rounded-none bg-white/62 hover:bg-white/88 backdrop-blur-[2px] border border-[var(--min-card-border)] hover:border-[var(--min-primary)] shadow-[0_6px_18px_rgba(15,23,42,0.03)] hover:shadow-[0_18px_36px_rgba(15,23,42,0.1)] hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                  >
                    <div className="h-[3px] w-full bg-[var(--min-primary)]" aria-hidden="true" />

                    {isOwner && (
                      <div className="absolute top-3 right-3 z-20 flex items-center gap-1">
                        {certificates.length > 1 && (
                          <>
                            <button
                              type="button"
                              disabled={idx === 0 || reorderingId !== null}
                              onClick={() => handleMoveCertificate(idx, -1)}
                              aria-label={`Move ${cert.title} earlier`}
                              title="Move earlier"
                              className="w-7 h-7 rounded-none bg-white/90 hover:bg-[var(--min-soft-bg)] border border-[#CFD8E6] hover:border-[var(--min-primary)] text-[var(--min-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shadow-sm"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === certificates.length - 1 || reorderingId !== null}
                              onClick={() => handleMoveCertificate(idx, 1)}
                              aria-label={`Move ${cert.title} later`}
                              title="Move later"
                              className="w-7 h-7 rounded-none bg-white/90 hover:bg-[var(--min-soft-bg)] border border-[#CFD8E6] hover:border-[var(--min-primary)] text-[var(--min-heading)] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shadow-sm"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCard(cert);
                            setEditorOpen(true);
                          }}
                          aria-label={`Edit ${cert.title}`}
                          title="Edit certificate"
                          className="w-7 h-7 rounded-none bg-white/90 hover:bg-[var(--min-primary)] border border-[#CFD8E6] hover:border-[var(--min-primary)] text-[var(--min-primary)] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer shadow-sm"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Certificate Image Preview */}
                    <button
                      type="button"
                      onClick={() => setLightboxId(cert.id)}
                      className="relative w-full aspect-[4/3] bg-white border-b border-[#DCE3EE] overflow-hidden cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[var(--min-primary)]"
                    >
                      {hasImage ? (
                        <img
                          src={imgUrl.startsWith('/') ? encodeURI(imgUrl) : imgUrl}
                          alt={cert.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [cert.id]: true }))
                          }
                          className="w-full h-full object-contain p-2.5 transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center bg-[var(--min-soft-bg)]">
                          <Award className="w-7 h-7 text-[var(--min-primary)] opacity-65" />
                          <span className="text-xs font-medium text-[#64748B]">
                            {isOwner ? 'Click Edit to add certificate image' : cert.title}
                          </span>
                        </div>
                      )}

                      {hasImage && (
                        <span className="absolute bottom-2.5 right-2.5 h-7 px-2.5 rounded-none bg-white/90 border border-[#CBD6EA] text-[11px] font-medium text-[var(--min-heading)] inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Expand className="w-3 h-3 text-[var(--min-primary)]" />
                          <span>View</span>
                        </span>
                      )}
                    </button>

                    {/* Little Title & Optional Date Underneath */}
                    <div className="px-4 py-3.5 sm:px-5 sm:py-4 flex-1 flex flex-col justify-center">
                      <h2 className="font-sans text-sm sm:text-[15px] font-semibold text-[var(--min-heading)] leading-snug line-clamp-2">
                        {cert.title}
                      </h2>

                      {certDate && (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                          <Calendar className="w-3.5 h-3.5 text-[var(--min-primary)] shrink-0 opacity-80" />
                          <span>{certDate}</span>
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Fullscreen Certificate Lightbox */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F172A]/82 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="certificate-lightbox-title"
          onClick={() => setLightboxId(null)}
        >
          <div
            className="relative w-full max-w-[980px] max-h-[92dvh] overflow-y-auto rounded-none bg-white border border-[#CBD6EA] shadow-2xl text-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E2E8F0]">
              <div className="min-w-0">
                <h2
                  id="certificate-lightbox-title"
                  className="font-sans text-base sm:text-lg font-semibold text-[#0F172A] truncate"
                >
                  {activeLightbox.title}
                </h2>
                {extractCertificateDate(activeLightbox) && (
                  <p className="text-xs text-[#64748B] mt-0.5 inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[var(--min-primary)]" />
                    <span>{extractCertificateDate(activeLightbox)}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {certificates.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxId(
                          certificates[
                            (lightboxIdx - 1 + certificates.length) % certificates.length
                          ].id
                        )
                      }
                      aria-label="Previous certificate"
                      className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxId(certificates[(lightboxIdx + 1) % certificates.length].id)
                      }
                      aria-label="Next certificate"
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
                  aria-label="Close certificate preview"
                  className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[var(--min-primary)] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {activeLightbox.imageUrl.trim() && !brokenImages[activeLightbox.id] && (
              <div className="bg-[#F1F5F9] flex items-center justify-center p-4 max-h-[76dvh] overflow-hidden">
                <img
                  src={
                    activeLightbox.imageUrl.trim().startsWith('/')
                      ? encodeURI(activeLightbox.imageUrl.trim())
                      : activeLightbox.imageUrl.trim()
                  }
                  alt={activeLightbox.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[72dvh] object-contain"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Owner Add / Edit Modal */}
      <OwnerCardModal
        open={editorOpen}
        defaultDeckId="badge-gym"
        defaultCategory="Certificate"
        defaultAccentTone="cyan"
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
      <CustomSegmentModal
        open={segmentModalOpen}
        scope="hub-credentials"
        scopeLabel="Credentials"
        editingSegment={editingSegment}
        defaultOrder={customCredentialSegments.length + 1}
        allowLayoutChoice={true}
        defaultLayout="gallery"
        defaultTone="cyan"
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
