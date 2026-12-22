import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  Loader2,
  Mail,
  Maximize2,
  Plus,
  Rows3,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { getMinimalPalette } from '../data/cardThemes';
import { BUILDING_MAP, HOME_NAV_ITEMS } from '../data/seedData';
import { CardDraftInput, usePortfolio } from '../context/PortfolioContext';
import { uploadImageToCloudinary } from '../lib/firebase';
import { CustomSegment, DeckId, DeckSectionFilter, HubId, PortfolioCard } from '../types/portfolio';
import { CustomSegmentModal } from './CustomSegmentModal';
import { EditablePageSubtext } from './EditablePageSubtext';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';

interface StageDesignsGalleryProps {
  onOpenPortfolio: () => void;
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId, sectionFilter?: DeckSectionFilter) => void;
  onOpenContact: () => void;
  onOpenCloudinarySettings: () => void;
  onNotify: (msg: string) => void;
}

const DESIGN_CATEGORY_SUGGESTIONS = [
  'Graphic Design',
  'Poster Series',
  'Digital Art',
  'Illustration',
  'RPG Maker XP',
  'Branding',
];

function resolveAssetUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('/') ? encodeURI(trimmed) : trimmed;
}

function getProjectImages(project: PortfolioCard): string[] {
  const list: string[] = [];
  const seen = new Set<string>();
  const pushUnique = (u: string) => {
    const clean = u.trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    list.push(clean);
  };
  if (project.imageUrl) pushUnique(project.imageUrl);
  if (Array.isArray(project.galleryImages)) {
    for (const img of project.galleryImages) {
      pushUnique(img);
    }
  }
  return list;
}

function DesignTileImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveAssetUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center text-center p-5"
        style={{
          background:
            'linear-gradient(145deg, rgba(64, 46, 26, 0.72) 0%, rgba(24, 30, 52, 0.86) 100%)',
        }}
      >
        <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/18 flex items-center justify-center text-amber-200/85 mb-2.5">
          <ImageIcon className="w-5 h-5" />
        </div>
        <p className="font-display text-sm font-medium text-white/90 line-clamp-2 max-w-[24ch]">
          {alt}
        </p>
        <p className="text-[11px] text-white/55 mt-1">Upload cover artwork in Owner mode</p>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035] select-none"
    />
  );
}

function FullShowcaseImage({
  src,
  alt,
  compactGrid,
  onZoom,
}: {
  src: string;
  alt: string;
  compactGrid: boolean;
  onZoom: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveAssetUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <div className="w-full min-h-[220px] rounded-xl bg-white/[0.04] border border-white/12 flex flex-col items-center justify-center p-6 text-center">
        <ImageIcon className="w-6 h-6 text-white/45 mb-2" />
        <p className="text-xs text-white/65">{alt}</p>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onZoom}
      className={`group/img relative w-full overflow-hidden bg-black/35 border border-white/10 text-left cursor-zoom-in focus-visible:outline-2 focus-visible:outline-amber-300 ${
        compactGrid ? 'rounded-xl' : 'rounded-xl sm:rounded-2xl'
      }`}
    >
      <img
        src={resolved}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full block select-none transition-transform duration-300 ${
          compactGrid
            ? 'aspect-[4/4.4] object-cover group-hover/img:scale-[1.02]'
            : 'h-auto object-contain max-h-[82vh] mx-auto'
        }`}
      />
      <span className="pointer-events-none absolute bottom-3 right-3 w-8 h-8 rounded-full bg-black/60 border border-white/25 backdrop-blur-md flex items-center justify-center text-white opacity-0 group-hover/img:opacity-100 transition-opacity">
        <Maximize2 className="w-3.5 h-3.5" />
      </span>
    </button>
  );
}

export function StageDesignsGallery({
  onOpenPortfolio,
  onGoHome,
  onOpenHub,
  onOpenDeck,
  onOpenContact,
  onOpenCloudinarySettings,
  onNotify,
}: StageDesignsGalleryProps) {
  const {
    cards,
    customSegments,
    isOwner,
    usingFirestoreData,
    duplicateCount,
    cloudinarySettings,
    profileLinks,
    createCard,
    updateCard,
    deleteCard,
    seedStarterCardsToCloud,
    deduplicateCloudCards,
  } = usePortfolio();

  const building = BUILDING_MAP['art-studio'];
  const pageTone = building.accentTone;
  const minPalette = getMinimalPalette(pageTone);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [activeProject, setActiveProject] = useState<PortfolioCard | null>(null);
  const [lightboxLayout, setLightboxLayout] = useState<'stack' | 'grid'>('stack');
  const [zoomImageIndex, setZoomImageIndex] = useState<number | null>(null);

  const [seedingCloud, setSeedingCloud] = useState(false);
  const [cleaningDuplicates, setCleaningDuplicates] = useState(false);
  const [segmentModalOpen, setSegmentModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<CustomSegment | null>(null);

  // Owner Project Add / Edit Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PortfolioCard | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState('Graphic Design');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [externalLabel, setExternalLabel] = useState('');
  const [order, setOrder] = useState(1);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGalleryProgress, setUploadingGalleryProgress] = useState<string | null>(null);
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

  const designProjects = useMemo(
    () => cards.filter((c) => c.deckId === 'art-studio').sort((a, b) => a.order - b.order),
    [cards]
  );

  // Sync activeProject if it gets edited in Firestore
  useEffect(() => {
    if (!activeProject) return;
    const updated = designProjects.find((p) => p.id === activeProject.id);
    if (updated) {
      setActiveProject(updated);
    } else {
      setActiveProject(null);
      setZoomImageIndex(null);
    }
  }, [designProjects, activeProject]);

  const customDesignSegments = useMemo(
    () =>
      customSegments
        .filter((seg) => seg.scope === 'art-studio')
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title)),
    [customSegments]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const seg of customDesignSegments) {
      const t = seg.title.trim();
      if (t) set.add(t);
    }
    for (const proj of designProjects) {
      const cat = proj.category.trim();
      if (cat) set.add(cat);
    }
    return Array.from(set);
  }, [designProjects, customDesignSegments]);

  const categorySuggestions = useMemo(() => {
    const list = [...DESIGN_CATEGORY_SUGGESTIONS];
    const seen = new Set(list.map((s) => s.toLowerCase()));
    for (const seg of customDesignSegments) {
      const t = seg.title.trim();
      if (t && !seen.has(t.toLowerCase())) {
        seen.add(t.toLowerCase());
        list.push(t);
      }
    }
    return list;
  }, [customDesignSegments]);

  const filteredProjects = useMemo(() => {
    if (categoryFilter === 'All') return designProjects;
    return designProjects.filter(
      (p) => p.category.trim().toLowerCase() === categoryFilter.trim().toLowerCase()
    );
  }, [designProjects, categoryFilter]);

  useEffect(() => {
    if (categoryFilter !== 'All' && !categories.includes(categoryFilter)) {
      setCategoryFilter('All');
    }
  }, [categories, categoryFilter]);

  const activeImages = useMemo(
    () => (activeProject ? getProjectImages(activeProject) : []),
    [activeProject]
  );

  const openProjectLightbox = (project: PortfolioCard) => {
    const imgs = getProjectImages(project);
    setActiveProject(project);
    setLightboxLayout(imgs.length >= 4 ? 'grid' : 'stack');
    setZoomImageIndex(null);
  };

  // Keyboard navigation for Lightbox & Fullscreen Image Zoom
  useEffect(() => {
    if (!activeProject || editorOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomImageIndex !== null) {
          setZoomImageIndex(null);
        } else {
          setActiveProject(null);
        }
        return;
      }

      if (zoomImageIndex !== null && activeImages.length > 1) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setZoomImageIndex((prev) =>
            prev === null ? 0 : (prev + 1) % activeImages.length
          );
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setZoomImageIndex((prev) =>
            prev === null ? 0 : (prev - 1 + activeImages.length) % activeImages.length
          );
        }
        return;
      }

      if (zoomImageIndex === null && filteredProjects.length > 1) {
        const currentIdx = filteredProjects.findIndex((p) => p.id === activeProject.id);
        if (currentIdx === -1) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          openProjectLightbox(filteredProjects[(currentIdx + 1) % filteredProjects.length]);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          openProjectLightbox(
            filteredProjects[(currentIdx - 1 + filteredProjects.length) % filteredProjects.length]
          );
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeProject, activeImages.length, editorOpen, filteredProjects, zoomImageIndex]);

  const openAddProjectModal = () => {
    setEditingProject(null);
    setTitle('');
    setSubtitle('');
    setCategory(categoryFilter !== 'All' ? categoryFilter : 'Graphic Design');
    setSummary('');
    setDetails('');
    setCoverUrl('');
    setGalleryImages([]);
    setNewGalleryUrl('');
    setTagsInput('');
    setExternalUrl('');
    setExternalLabel('View on Behance');
    setOrder(designProjects.reduce((max, p) => Math.max(max, p.order), 0) + 1);
    setConfirmDelete(false);
    setErrorMsg('');
    setEditorOpen(true);
  };

  const openEditProjectModal = (project: PortfolioCard) => {
    setEditingProject(project);
    setTitle(project.title);
    setSubtitle(project.subtitle);
    setCategory(project.category || 'Graphic Design');
    setSummary(project.summary);
    setDetails(project.details);
    setCoverUrl(project.imageUrl);
    setGalleryImages(Array.isArray(project.galleryImages) ? project.galleryImages : []);
    setNewGalleryUrl('');
    setTagsInput(project.tags.join(', '));
    setExternalUrl(project.externalUrl);
    setExternalLabel(project.externalLabel || 'View on Behance');
    setOrder(project.order);
    setConfirmDelete(false);
    setErrorMsg('');
    setEditorOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploadingCover(true);
    try {
      const url = await uploadImageToCloudinary(file, cloudinarySettings);
      setCoverUrl(url);
      onNotify('Cover artwork uploaded');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cover upload failed');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleGalleryBatchUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 24 - galleryImages.length);
    if (remainingSlots === 0) {
      setErrorMsg('You can attach up to 24 gallery images per project.');
      e.target.value = '';
      return;
    }

    const batch = files.slice(0, remainingSlots);
    setErrorMsg('');
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < batch.length; i++) {
        setUploadingGalleryProgress(`Uploading ${i + 1} / ${batch.length}...`);
        const url = await uploadImageToCloudinary(batch[i], cloudinarySettings);
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setGalleryImages((prev) => [...prev, ...uploadedUrls].slice(0, 24));
        if (!coverUrl.trim()) {
          setCoverUrl(uploadedUrls[0]);
        }
        onNotify(
          uploadedUrls.length === 1
            ? '1 gallery image uploaded'
            : `${uploadedUrls.length} gallery images uploaded`
        );
      }
    } catch (err) {
      if (uploadedUrls.length > 0) {
        setGalleryImages((prev) => [...prev, ...uploadedUrls].slice(0, 24));
      }
      setErrorMsg(err instanceof Error ? err.message : 'Gallery upload failed');
    } finally {
      setUploadingGalleryProgress(null);
      e.target.value = '';
    }
  };

  const handleAddGalleryUrl = () => {
    const trimmed = newGalleryUrl.trim();
    if (!trimmed) return;
    if (galleryImages.length >= 24) {
      setErrorMsg('Maximum 24 gallery images per project.');
      return;
    }
    setGalleryImages((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    if (!coverUrl.trim()) {
      setCoverUrl(trimmed);
    }
    setNewGalleryUrl('');
  };

  const moveGalleryImage = (index: number, delta: -1 | 1) => {
    setGalleryImages((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removeGalleryImage = (index: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg('Please enter a project title.');
      return;
    }

    const cleanCover = coverUrl.trim() || galleryImages[0] || '';
    const draft: CardDraftInput = {
      deckId: 'art-studio',
      title: title.trim(),
      subtitle: subtitle.trim(),
      summary: summary.trim(),
      details: details.trim(),
      imageUrl: cleanCover,
      galleryImages: galleryImages.filter((u) => u.trim()).slice(0, 24),
      category: category.trim() || 'Graphic Design',
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8),
      specs: editingProject?.specs || [],
      externalUrl: externalUrl.trim(),
      externalLabel: externalLabel.trim() || (externalUrl.trim() ? 'View on Behance' : ''),
      accentTone: 'amber',
      order,
    };

    setSaving(true);
    try {
      if (editingProject) {
        await updateCard(editingProject.id, draft);
        onNotify('Design project updated');
      } else {
        await createCard(draft);
        onNotify('Design project published');
      }
      setEditorOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save design project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!editingProject) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await deleteCard(editingProject.id);
      onNotify('Design project deleted');
      setEditorOpen(false);
      if (activeProject?.id === editingProject.id) {
        setActiveProject(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete project.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncSeedToCloud = async () => {
    setSeedingCloud(true);
    try {
      await seedStarterCardsToCloud();
      onNotify('Starter items synced to Cloud Firestore');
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

  const activeProjectIndex = activeProject
    ? filteredProjects.findIndex((p) => p.id === activeProject.id)
    : -1;

  return (
    <div
      className="relative min-h-[100dvh] w-full flex flex-col overflow-x-clip bg-[#F5F7FA] text-[#0F172A]"
      style={
        {
          '--min-primary': minPalette.primary,
          '--min-primary-hover': minPalette.primaryHover,
          '--min-heading': minPalette.heading,
          '--min-soft-bg': minPalette.softBg,
          '--min-soft-border': minPalette.softBorder,
          '--min-card-border': minPalette.cardBorder,
          '--min-hover-bg': minPalette.cardHoverBg,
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
          designs
        </span>
      </div>

      {/* Floating Minimal Bubbles & Rings Motion Layer */}
      <MinimalMotionBackdrop tone={pageTone} density={19} />

      <div className="relative z-10 max-w-[1240px] w-full mx-auto px-5 sm:px-8 py-6 pb-16 flex flex-col flex-1">
        {/* Top Bar */}
        <header className="relative z-40 flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#DCE3EE]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenPortfolio}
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
                <span>Designs</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {switcherOpen && (
                <div className="absolute left-0 md:left-auto md:right-0 mt-2 w-[236px] max-w-[calc(100vw-2.5rem)] bg-white/92 backdrop-blur-md border border-[#CBD6EA] shadow-xl rounded-none p-1.5 z-50">
                  {HOME_NAV_ITEMS.map((item) => {
                    const isCurrent =
                      item.target.kind === 'deck' && item.target.deckId === 'art-studio';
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
                onClick={openAddProjectModal}
                className="h-[42px] px-4 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] hover:scale-[1.05] hover:-translate-y-0.5 text-white font-sans text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap"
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

        {/* Page Heading + Owner Maintenance Actions */}
        <section className="mt-7 sm:mt-9 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1
              className="font-sans font-semibold text-[var(--min-primary)] tracking-[-0.03em] leading-tight"
              style={{ fontSize: 'clamp(1.95rem, 3.8vw, 2.95rem)', textWrap: 'balance' }}
            >
              Designs
            </h1>
            <EditablePageSubtext
              pageKey="deck-art-studio"
              defaultText={building.description}
              onNotify={onNotify}
              label="Designs Subtext"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isOwner && !usingFirestoreData && (
              <button
                type="button"
                disabled={seedingCloud}
                onClick={handleSyncSeedToCloud}
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] cursor-pointer whitespace-nowrap disabled:opacity-60"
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
                className="h-[42px] px-4 rounded-none bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border border-[#CFD8E6] hover:border-[var(--min-primary)] inline-flex items-center gap-2 text-xs font-medium text-[var(--min-heading)] cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {cleaningDuplicates ? 'Cleaning...' : `Clean Duplicates (${duplicateCount})`}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Prominent Centered Behance Showcase CTA */}
        {profileLinks.behance && (
          <div className="mt-7 sm:mt-8 flex justify-center">
            <a
              href={profileLinks.behance}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center justify-center gap-3 sm:gap-3.5 max-w-full min-w-[260px] sm:min-w-[330px] min-h-[56px] sm:h-[64px] px-5 sm:px-10 py-3 sm:py-0 rounded-none bg-[var(--min-primary)] hover:bg-[var(--min-primary-hover)] hover:scale-[1.03] hover:-translate-y-0.5 text-white font-sans text-sm sm:text-lg font-semibold tracking-[-0.01em] shadow-[0_14px_32px_rgba(180,83,9,0.22)] hover:shadow-[0_18px_40px_rgba(180,83,9,0.3)] transition-all duration-200 text-center"
            >
              <span className="inline-flex items-center justify-center w-8 h-8 border border-white/30 bg-white/15 text-sm font-bold tracking-tight shrink-0">
                Bē
              </span>
              <span>View All My Designs on Behance!</span>
              <ArrowUpRight className="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        )}

        {/* Interactive Category Filter Bar with Spotlight Motion */}
        {(isOwner || categories.length > 1) && (
          <div
            onMouseLeave={() => setHoveredCat(null)}
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            {['All', ...categories].map((cat) => {
              const active = categoryFilter === cat;
              const isFocused = hoveredCat === cat;
              const isReceded = hoveredCat !== null && !isFocused;
              const count =
                cat === 'All'
                  ? designProjects.length
                  : designProjects.filter(
                      (p) => p.category.trim().toLowerCase() === cat.toLowerCase()
                    ).length;
              const matchedCustomSeg = customDesignSegments.find(
                (seg) => seg.title.trim().toLowerCase() === cat.trim().toLowerCase()
              );
              return (
                <div key={cat} className="inline-flex items-center">
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredCat(cat)}
                    onMouseLeave={() => setHoveredCat((prev) => (prev === cat ? null : prev))}
                    onClick={() => setCategoryFilter(cat)}
                    className={`h-[36px] px-4 rounded-none text-xs inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap border ${
                      isFocused
                        ? 'relative z-20 scale-[1.09] -translate-y-0.5 bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-semibold shadow-md'
                        : isReceded
                          ? 'opacity-30 scale-[0.94] bg-white/45 backdrop-blur-[2px] border-[#CFD8E6] text-[#475569]'
                          : active
                            ? 'bg-[var(--min-primary)] border-[var(--min-primary)] text-white font-medium'
                            : 'bg-white/45 hover:bg-white/75 backdrop-blur-[2px] border-[#CFD8E6] text-[#334155] font-normal'
                    }`}
                  >
                    <span>{cat}</span>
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
                      aria-label={`Edit ${cat} segment`}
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

        {/* Behance-Style 3-Column Full-Artwork Gallery Grid with Spotlight Motion */}
        <section className="mt-7 sm:mt-8 flex-1">
          {filteredProjects.length === 0 && !isOwner ? (
            <div className="max-w-md mx-auto mt-10 p-8 rounded-none bg-white/55 backdrop-blur-[2px] border border-[var(--min-card-border)] text-center space-y-2.5">
              <p className="font-sans text-lg font-medium text-[var(--min-heading)]">
                No Design Projects Yet
              </p>
              <p className="text-xs text-[#64748B]">
                Design projects and poster series will appear here once published.
              </p>
            </div>
          ) : (
            <div
              onMouseLeave={() => setHoveredProjectId(null)}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
            >
              {filteredProjects.map((project) => {
                const imgs = getProjectImages(project);
                const extraCount = imgs.length;
                const isFocused = hoveredProjectId === project.id;
                const isReceded = hoveredProjectId !== null && !isFocused;

                return (
                  <article
                    key={project.id}
                    onMouseEnter={() => setHoveredProjectId(project.id)}
                    onMouseLeave={() =>
                      setHoveredProjectId((prev) => (prev === project.id ? null : prev))
                    }
                    className={`group relative rounded-none overflow-hidden border bg-white/60 backdrop-blur-[2px] transition-all duration-300 ${
                      isFocused
                        ? 'z-20 scale-[1.05] -translate-y-1.5 border-[var(--min-primary)] shadow-[0_22px_44px_rgba(180,83,9,0.18)]'
                        : isReceded
                          ? 'opacity-25 scale-[0.94] border-[var(--min-card-border)]'
                          : 'border-[var(--min-card-border)] shadow-[0_6px_18px_rgba(15,23,42,0.05)]'
                    }`}
                  >
                    {/* Main full-bleed clickable artwork tile (4:3 Behance proportion) */}
                    <button
                      type="button"
                      onFocus={() => setHoveredProjectId(project.id)}
                      onBlur={() =>
                        setHoveredProjectId((prev) => (prev === project.id ? null : prev))
                      }
                      onClick={() => openProjectLightbox(project)}
                      className="relative block w-full aspect-[4/3] overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--min-primary)]"
                    >
                      <DesignTileImage src={imgs[0] || ''} alt={project.title} />

                      {/* Multi-image subtle corner count when project has 2+ slides */}
                      {extraCount > 1 && (
                        <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-black/62 border border-white/20 backdrop-blur-md text-[11px] font-normal text-white tabular-nums rounded-none">
                          <Images className="w-3.5 h-3.5" />
                          <span>{extraCount}</span>
                        </span>
                      )}

                      {/* Behance-style hover scrim revealing project title & category */}
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 pt-14 pb-3.5 px-4 transition-opacity duration-200 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                        style={{
                          background:
                            'linear-gradient(180deg, transparent 0%, rgba(7, 10, 20, 0.56) 44%, rgba(7, 10, 20, 0.9) 100%)',
                        }}
                      >
                        <h2 className="font-sans text-[15px] sm:text-base font-medium text-white leading-snug line-clamp-1 drop-shadow-sm">
                          {project.title}
                        </h2>
                        <p className="text-xs font-normal text-white/78 mt-0.5 truncate">
                          {[project.category, project.subtitle].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </button>

                    {/* Owner-only inline quick edit button */}
                    {isOwner && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditProjectModal(project);
                        }}
                        aria-label={`Edit ${project.title}`}
                        title="Edit project & gallery images"
                        className="absolute top-3 right-3 z-20 w-8 h-8 bg-black/62 hover:bg-black/85 border border-white/25 backdrop-blur-md inline-flex items-center justify-center text-white transition-all sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer rounded-none"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </article>
                );
              })}

              {/* Owner-only Behance-style "Create a Project" tile */}
              {isOwner && (
                <button
                  type="button"
                  onClick={openAddProjectModal}
                  className={`group relative w-full aspect-[4/3] rounded-none border border-dashed border-[var(--min-card-border)] hover:border-[var(--min-primary)] bg-white/45 hover:bg-[var(--min-hover-bg)] backdrop-blur-[2px] flex flex-col items-center justify-center gap-2.5 text-center p-6 transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--min-primary)] ${
                    hoveredProjectId !== null ? 'opacity-25 scale-[0.94]' : 'hover:scale-[1.03]'
                  }`}
                >
                  <span className="w-11 h-11 rounded-none bg-[var(--min-soft-bg)] group-hover:bg-[var(--min-primary)] border border-[var(--min-soft-border)] group-hover:border-[var(--min-primary)] flex items-center justify-center text-[var(--min-primary)] group-hover:text-white transition-all duration-200">
                    <Plus className="w-5 h-5" />
                  </span>
                  <span className="font-sans text-sm font-medium text-[var(--min-heading)]">
                    Create a Project
                  </span>
                  <span className="text-xs max-w-[24ch] text-[#64748B]">
                    Upload full-resolution designs or multi-poster series
                  </span>
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Behance-Style Full-Size Project Showcase Lightbox */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 bg-[#060913]/92 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="design-lightbox-title"
          onClick={() => setActiveProject(null)}
        >
          {/* Sticky Showcase Top Bar */}
          <div
            className="sticky top-0 z-30 border-b border-white/12 bg-[#0a0f1f]/90 backdrop-blur-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="max-w-[1160px] mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2
                  id="design-lightbox-title"
                  className="font-display text-lg sm:text-xl font-semibold text-white leading-snug truncate"
                >
                  {activeProject.title}
                </h2>
                <p className="text-xs font-normal text-white/70 truncate mt-0.5">
                  {[
                    activeProject.category,
                    activeProject.subtitle,
                    activeImages.length > 1 ? `${activeImages.length} images` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Stack vs Poster Grid toggle when project has 2+ images */}
                {activeImages.length >= 2 && (
                  <div className="inline-flex items-center p-0.5 rounded-full bg-white/[0.07] border border-white/16">
                    <button
                      type="button"
                      onClick={() => setLightboxLayout('stack')}
                      title="Full-width vertical stack"
                      className={`h-[32px] px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs transition-colors cursor-pointer ${
                        lightboxLayout === 'stack'
                          ? 'bg-white text-[#0f172a] font-semibold'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      <Rows3 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Full</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxLayout('grid')}
                      title="Multi-column poster grid"
                      className={`h-[32px] px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs transition-colors cursor-pointer ${
                        lightboxLayout === 'grid'
                          ? 'bg-white text-[#0f172a] font-semibold'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Grid</span>
                    </button>
                  </div>
                )}

                {activeProject.externalUrl && (
                  <a
                    href={activeProject.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="h-[36px] px-3.5 rounded-full bg-[#f4f6fb] text-[#0f172a] font-display text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white transition-colors whitespace-nowrap"
                  >
                    <span>{activeProject.externalLabel || 'Behance'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => openEditProjectModal(activeProject)}
                    className="h-[36px] px-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Edit</span>
                  </button>
                )}

                {filteredProjects.length > 1 && activeProjectIndex !== -1 && (
                  <div className="hidden md:flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        openProjectLightbox(
                          filteredProjects[
                            (activeProjectIndex - 1 + filteredProjects.length) %
                              filteredProjects.length
                          ]
                        )
                      }
                      aria-label="Previous project"
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 inline-flex items-center justify-center text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openProjectLightbox(
                          filteredProjects[(activeProjectIndex + 1) % filteredProjects.length]
                        )
                      }
                      aria-label="Next project"
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 inline-flex items-center justify-center text-white cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setActiveProject(null)}
                  aria-label="Close project showcase"
                  className="w-9 h-9 rounded-full bg-white/12 hover:bg-white/24 border border-white/22 inline-flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Full-Resolution Artwork Canvas */}
          <div
            className="max-w-[1160px] mx-auto px-4 sm:px-8 py-6 sm:py-9 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            {activeImages.length === 0 ? (
              <div className="rounded-2xl bg-white/[0.04] border border-white/12 p-12 text-center">
                <ImageIcon className="w-8 h-8 text-white/40 mx-auto mb-2.5" />
                <p className="text-sm text-white/75">No artwork uploaded for this project yet.</p>
              </div>
            ) : lightboxLayout === 'grid' && activeImages.length >= 2 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                {activeImages.map((imgUrl, idx) => (
                  <FullShowcaseImage
                    key={`${imgUrl}-${idx}`}
                    src={imgUrl}
                    alt={`${activeProject.title} — Image ${idx + 1}`}
                    compactGrid
                    onZoom={() => setZoomImageIndex(idx)}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-5">
                {activeImages.map((imgUrl, idx) => (
                  <FullShowcaseImage
                    key={`${imgUrl}-${idx}`}
                    src={imgUrl}
                    alt={`${activeProject.title} — Image ${idx + 1}`}
                    compactGrid={false}
                    onZoom={() => setZoomImageIndex(idx)}
                  />
                ))}
              </div>
            )}

            {/* Project Description & Metadata Footer */}
            {(activeProject.summary ||
              activeProject.details ||
              activeProject.tags.length > 0 ||
              activeProject.specs.length > 0) && (
              <div className="rounded-2xl bg-white/[0.04] border border-white/12 p-5 sm:p-7 space-y-4">
                {activeProject.summary && (
                  <p className="text-sm sm:text-[15px] font-medium text-white leading-relaxed">
                    {activeProject.summary}
                  </p>
                )}
                {activeProject.details && (
                  <p className="text-sm font-normal text-white/78 leading-relaxed whitespace-pre-line">
                    {activeProject.details}
                  </p>
                )}

                {activeProject.specs.length > 0 && (
                  <div className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {activeProject.specs.map((spec, idx) => (
                      <div key={`${spec.label}-${idx}`}>
                        <p className="text-[11px] text-white/55">{spec.label}</p>
                        <p className="text-xs sm:text-sm font-medium text-white mt-0.5">
                          {spec.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {activeProject.tags.length > 0 && (
                  <p className="pt-3 border-t border-white/10 text-xs text-white/65">
                    Tools &amp; Focus:{' '}
                    <span className="text-white/90 font-normal">
                      {activeProject.tags.join(' · ')}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Single-Image Zoom Overlay */}
      {activeProject && zoomImageIndex !== null && activeImages[zoomImageIndex] && (
        <div
          className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Full resolution image preview"
          onClick={() => setZoomImageIndex(null)}
        >
          <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2.5">
            {activeImages.length > 1 && (
              <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/18 text-xs text-white/85 tabular-nums">
                {String(zoomImageIndex + 1).padStart(2, '0')} /{' '}
                {String(activeImages.length).padStart(2, '0')}
              </span>
            )}
            <button
              type="button"
              onClick={() => setZoomImageIndex(null)}
              aria-label="Close zoom preview"
              className="w-10 h-10 rounded-full bg-white/14 hover:bg-white/25 border border-white/24 inline-flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activeImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomImageIndex(
                    (zoomImageIndex - 1 + activeImages.length) % activeImages.length
                  );
                }}
                aria-label="Previous image"
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/12 hover:bg-white/24 border border-white/22 inline-flex items-center justify-center text-white cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomImageIndex((zoomImageIndex + 1) % activeImages.length);
                }}
                aria-label="Next image"
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/12 hover:bg-white/24 border border-white/22 inline-flex items-center justify-center text-white cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <img
            src={resolveAssetUrl(activeImages[zoomImageIndex])}
            alt={`${activeProject.title} — Image ${zoomImageIndex + 1}`}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-[92vw] max-h-[86dvh] object-contain rounded-lg shadow-2xl select-none"
          />
        </div>
      )}

      {/* Owner Add / Edit Design Project Modal (Multi-Image Gallery Uploader) */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/78 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="design-editor-title"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="glass-modal w-full max-w-[680px] max-h-[90dvh] overflow-y-auto p-6 sm:p-7 text-white my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/14">
              <div>
                <p className="text-xs text-amber-300 font-medium">Owner Admin · Designs</p>
                <h2 id="design-editor-title" className="font-display text-xl font-semibold text-white">
                  {editingProject ? 'Edit Design Project' : 'Add Design Project'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close project editor"
                className="glass-icon-btn text-white/85 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="mt-5 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200 leading-relaxed">
                  {errorMsg}
                </div>
              )}

              {/* Title + Subtitle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-white/80 mb-1.5">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. NESS 7 Events X NDESC"
                    className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.08] border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/80 mb-1.5">
                    Subtitle / Client / Event
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="e.g. Event Posters · Visual Identity"
                    className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.08] border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              {/* Category + Display Order */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-white/80 mb-1.5">
                    Category
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. Graphic Design, Poster Series, Digital Art"
                    className="w-full h-[40px] px-3.5 rounded-xl bg-white/[0.08] border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-300"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {categorySuggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => setCategory(sug)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors cursor-pointer border ${
                          category.trim().toLowerCase() === sug.toLowerCase()
                            ? 'bg-white/18 border-white/45 text-white font-medium'
                            : 'bg-white/[0.04] border-white/12 text-white/65 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-white/80 mb-1.5">
                    Display Order <span className="text-white/45 font-normal">(1 = first)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={order}
                    onChange={(e) => setOrder(Number(e.target.value) || 0)}
                    className="w-full h-[40px] px-3 rounded-xl bg-white/[0.08] border border-white/18 text-xs text-white tabular-nums focus:outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              {/* Cover Artwork Upload */}
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/12 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-white/85">
                    Cover Thumbnail (shown on gallery grid)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenCloudinarySettings}
                      className="inline-flex items-center gap-1 text-[11px] text-white/65 hover:text-white cursor-pointer"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>Cloudinary Config</span>
                    </button>
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 h-[30px] rounded-full bg-[#f4f6fb] text-[#0f172a] text-xs font-semibold hover:bg-white cursor-pointer disabled:opacity-60"
                    >
                      {uploadingCover ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudUpload className="w-3.5 h-3.5" />
                      )}
                      <span>{uploadingCover ? 'Uploading...' : 'Upload Cover'}</span>
                    </button>
                  </div>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleCoverUpload}
                  />
                </div>

                <div className="flex items-center gap-3">
                  {coverUrl && (
                    <div className="w-16 h-12 rounded-lg overflow-hidden border border-white/20 bg-black/35 shrink-0">
                      <img
                        src={resolveAssetUrl(coverUrl)}
                        alt="Cover preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <input
                    type="text"
                    maxLength={600}
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="https://res.cloudinary.com/... or /assets/..."
                    className="flex-1 h-[38px] px-3 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              {/* Multi-Image Project Gallery Uploader (up to 24 full-res images) */}
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/12 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="text-xs font-medium text-white/85 block">
                      Project Gallery Images ({galleryImages.length}/24)
                    </label>
                    <p className="text-[11px] text-white/55 mt-0.5">
                      Upload multiple posters or slides at once to display inside this project.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(uploadingGalleryProgress) || galleryImages.length >= 24}
                    onClick={() => galleryInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 h-[32px] rounded-full bg-[#f4f6fb] text-[#0f172a] text-xs font-semibold hover:bg-white cursor-pointer disabled:opacity-60"
                  >
                    {uploadingGalleryProgress ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Images className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingGalleryProgress || 'Upload Images'}</span>
                  </button>
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleGalleryBatchUpload}
                  />
                </div>

                {/* Add image URL manually */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={600}
                    value={newGalleryUrl}
                    onChange={(e) => setNewGalleryUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddGalleryUrl();
                      }
                    }}
                    placeholder="Or paste an image URL and click Add..."
                    className="flex-1 h-[36px] px-3 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    onClick={handleAddGalleryUrl}
                    className="h-[36px] px-3.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/18 text-xs font-medium text-white cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {galleryImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                    {galleryImages.map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className="group/thumb relative rounded-xl overflow-hidden border border-white/16 bg-black/40 aspect-[4/3]"
                      >
                        <img
                          src={resolveAssetUrl(imgUrl)}
                          alt={`Gallery item ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-1 bg-black/72 flex items-center justify-between gap-1">
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveGalleryImage(idx, -1)}
                              aria-label="Move left"
                              className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/24 inline-flex items-center justify-center text-white disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === galleryImages.length - 1}
                              onClick={() => moveGalleryImage(idx, 1)}
                              aria-label="Move right"
                              className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/24 inline-flex items-center justify-center text-white disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(idx)}
                            aria-label="Remove image"
                            className="w-6 h-6 rounded-md bg-rose-500/25 hover:bg-rose-500/45 inline-flex items-center justify-center text-rose-100 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Summary + Full Notes */}
              <div>
                <label className="block text-xs font-medium text-white/80 mb-1.5">
                  Short Summary ({summary.length}/400)
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Brief intro shown beneath the artwork..."
                  className="w-full p-3 rounded-xl bg-white/[0.08] border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-300 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/80 mb-1.5">
                  Project Notes / Story ({details.length}/2400)
                </label>
                <textarea
                  rows={3}
                  maxLength={2400}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Design process, tools, color direction, or event context..."
                  className="w-full p-3 rounded-xl bg-white/[0.08] border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-300"
                />
              </div>

              {/* Tags + Behance URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-white/80 mb-1.5">
                    Tools / Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Photoshop, Illustrator, Poster Design"
                    className="w-full h-[40px] px-3.5 rounded-xl bg-white/[0.08] border border-white/18 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/80 mb-1.5">
                    Behance / External URL (optional)
                  </label>
                  <input
                    type="url"
                    maxLength={500}
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://www.behance.net/gallery/..."
                    className="w-full h-[40px] px-3.5 rounded-xl bg-white/[0.08] border border-white/18 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-white/14 flex flex-wrap items-center justify-between gap-3">
                <div>
                  {editingProject && !confirmDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 h-[40px] rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-medium text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Project</span>
                    </button>
                  )}
                  {editingProject && confirmDelete && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDeleteProject()}
                        className="px-3.5 h-[38px] rounded-full bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-3 h-[38px] rounded-full bg-white/10 text-xs text-white/80 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="glass-pill h-[42px] px-5 text-xs font-medium text-white/85 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploadingCover || Boolean(uploadingGalleryProgress)}
                    className="h-[42px] px-6 rounded-full bg-[#f4f6fb] text-[#0f172a] font-display text-sm font-semibold hover:bg-white transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editingProject ? 'Save Project' : 'Publish Project'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner Add / Edit Design Segment Modal */}
      <CustomSegmentModal
        open={segmentModalOpen}
        scope="art-studio"
        scopeLabel="Designs"
        editingSegment={editingSegment}
        defaultOrder={customDesignSegments.length + 1}
        allowLayoutChoice={false}
        defaultLayout="gallery"
        defaultTone="amber"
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
