import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Film,
  Link2,
  Loader2,
  Plus,
  Settings2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { CardDraftInput, usePortfolio } from '../context/PortfolioContext';
import { resolveMovieSeriesSubtitle } from '../data/movieMetadata';
import { uploadImageToCloudinary } from '../lib/firebase';
import {
  AccentTone,
  CardSpec,
  CustomSegment,
  DeckId,
  HubOptionKey,
  PortfolioCard,
} from '../types/portfolio';
import { classifyMediaUrl } from './ShowcaseMediaFrame';

interface OwnerCardModalProps {
  open: boolean;
  defaultDeckId: DeckId;
  defaultCategory?: string;
  defaultAccentTone?: AccentTone;
  defaultOrder?: number;
  forcedCustomSegment?: CustomSegment | null;
  editingCard: PortfolioCard | null;
  onClose: () => void;
  onOpenCloudinarySettings: () => void;
  onNotify: (msg: string) => void;
}

const ACCENT_SWATCHES: { tone: AccentTone; label: string; gradient: string }[] = [
  { tone: 'emerald', label: 'Emerald', gradient: 'linear-gradient(135deg, #32a87c, #175c47)' },
  { tone: 'cyan', label: 'Ocean', gradient: 'linear-gradient(135deg, #2fb5e6, #14669c)' },
  { tone: 'amber', label: 'Tangerine', gradient: 'linear-gradient(135deg, #f29d38, #c45822)' },
  { tone: 'rose', label: 'Crimson', gradient: 'linear-gradient(135deg, #eb5475, #a8284b)' },
  { tone: 'violet', label: 'Amethyst', gradient: 'linear-gradient(135deg, #8b6ee6, #4c369e)' },
  { tone: 'slate', label: 'Steel', gradient: 'linear-gradient(135deg, #5a8bc0, #2d4d73)' },
];

type PortfolioSectionGroup =
  | 'credentials'
  | 'education'
  | 'experiences'
  | 'projects'
  | 'designs'
  | 'photography'
  | 'favorite-media'
  | 'custom';

type FavoriteMediaSlotId = 'artworks' | 'movies' | 'books' | 'games' | 'videos';

interface FavoriteMediaSlot {
  id: FavoriteMediaSlotId;
  hubKey: HubOptionKey;
  fallbackLabel: string;
  deckId: 'favorite-artworks' | 'media-vault';
  category: string;
}

const FAVORITE_MEDIA_SLOTS: FavoriteMediaSlot[] = [
  {
    id: 'artworks',
    hubKey: 'opt_media_artworks',
    fallbackLabel: 'Artworks',
    deckId: 'favorite-artworks',
    category: 'Artwork',
  },
  {
    id: 'movies',
    hubKey: 'opt_media_movies',
    fallbackLabel: 'Movies and Series',
    deckId: 'media-vault',
    category: 'Movies',
  },
  {
    id: 'books',
    hubKey: 'opt_media_books',
    fallbackLabel: 'Books',
    deckId: 'media-vault',
    category: 'Books',
  },
  {
    id: 'games',
    hubKey: 'opt_media_games',
    fallbackLabel: 'Games',
    deckId: 'media-vault',
    category: 'Video Games',
  },
  {
    id: 'videos',
    hubKey: 'opt_media_videos',
    fallbackLabel: 'Favorite Videos',
    deckId: 'favorite-artworks',
    category: 'Video',
  },
];

const PROJECT_SLOTS: { deckId: 'cad-lab' | 'robotics-workshop'; hubKey: HubOptionKey; fallbackLabel: string }[] = [
  { deckId: 'cad-lab', hubKey: 'opt_cad_lab', fallbackLabel: 'CAD Lab' },
  { deckId: 'robotics-workshop', hubKey: 'opt_robotics', fallbackLabel: 'Robotics / Electronics' },
];

function deckIdToSectionGroup(deckId: DeckId): PortfolioSectionGroup {
  if (deckId === 'badge-gym' || deckId === 'skills') return 'credentials';
  if (deckId === 'education') return 'education';
  if (deckId === 'guild-hall') return 'experiences';
  if (deckId === 'cad-lab' || deckId === 'robotics-workshop') return 'projects';
  if (deckId === 'art-studio') return 'designs';
  if (deckId === 'photography') return 'photography';
  if (deckId === 'custom-segment') return 'custom';
  return 'favorite-media';
}

function resolveFavoriteMediaSlot(deckId: DeckId, category: string): FavoriteMediaSlotId {
  const lower = category.trim().toLowerCase();
  if (deckId === 'favorite-artworks') {
    if (lower === 'video' || lower === 'videos') return 'videos';
    return 'artworks';
  }
  if (lower === 'books' || lower === 'book') return 'books';
  if (lower === 'video games' || lower === 'games' || lower === 'game') return 'games';
  if (lower === 'artwork' || lower === 'artworks') return 'artworks';
  if (lower === 'video' || lower === 'videos') return 'videos';
  return 'movies';
}

const TIMELINE_DATE_SPEC_KEYS = ['period', 'years', 'year', 'duration', 'timeline', 'session', 'batch', 'dates', 'date', 'issued'];
const EDUCATION_SECTION_PRESETS = ['University', 'College', 'School'];
const EXPERIENCE_SECTION_PRESETS = ['Club Leadership', 'Club Involvements', 'Work Experience', 'Research'];
const CREDENTIALS_SEGMENT_PRESETS = ['Certificate', 'Badge'] as const;

function getSlotConfig(slotId: FavoriteMediaSlotId): FavoriteMediaSlot {
  return FAVORITE_MEDIA_SLOTS.find((s) => s.id === slotId) || FAVORITE_MEDIA_SLOTS[0];
}

export function OwnerCardModal({
  open,
  defaultDeckId,
  defaultCategory,
  defaultAccentTone = 'cyan',
  defaultOrder = 1,
  forcedCustomSegment = null,
  editingCard,
  onClose,
  onOpenCloudinarySettings,
  onNotify,
}: OwnerCardModalProps) {
  const {
    createCard,
    updateCard,
    deleteCard,
    cloudinarySettings,
    hubCardOverrides,
    portfolioMenu,
    customSegments,
  } = usePortfolio();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const multiMediaInputRef = useRef<HTMLInputElement | null>(null);

  const [sectionGroup, setSectionGroup] = useState<PortfolioSectionGroup>(() =>
    deckIdToSectionGroup(defaultDeckId)
  );
  const [deckId, setDeckId] = useState<DeckId>(defaultDeckId);
  const [selectedCustomSegmentId, setSelectedCustomSegmentId] = useState<string>('');
  const [mediaSlot, setMediaSlot] = useState<FavoriteMediaSlotId>('movies');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [timelineDates, setTimelineDates] = useState('');
  const [category, setCategory] = useState('');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [specs, setSpecs] = useState<CardSpec[]>([{ label: '', value: '' }]);
  const [externalUrl, setExternalUrl] = useState('');
  const [externalLabel, setExternalLabel] = useState('');
  const [accentTone, setAccentTone] = useState<AccentTone>('cyan');
  const [order, setOrder] = useState(1);

  const [uploading, setUploading] = useState(false);
  const [uploadingMultiProgress, setUploadingMultiProgress] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const standaloneCustomSegments = useMemo(
    () =>
      customSegments
        .filter(
          (s) =>
            s.scope === 'portfolio' ||
            s.scope === 'hub-credentials' ||
            s.scope === 'hub-projects' ||
            s.scope === 'hub-favorite-media'
        )
        .sort((a, b) => a.order - b.order),
    [customSegments]
  );

  const wasOpenRef = useRef(false);
  const prevEditingIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      prevEditingIdRef.current = null;
      return;
    }
    const currentEditingId = editingCard?.id ?? null;
    if (wasOpenRef.current && prevEditingIdRef.current === currentEditingId) {
      return;
    }
    wasOpenRef.current = true;
    prevEditingIdRef.current = currentEditingId;

    setErrorMsg('');
    setConfirmDelete(false);
    setNewMediaUrl('');
    setUploadingMultiProgress(null);

    if (editingCard) {
      const group = deckIdToSectionGroup(editingCard.deckId);
      setSectionGroup(group);
      if (group === 'favorite-media') {
        const slotId = resolveFavoriteMediaSlot(editingCard.deckId, editingCard.category);
        const slot = getSlotConfig(slotId);
        setMediaSlot(slotId);
        setDeckId(slot.deckId);
        setCategory(slot.category);
        setSelectedCustomSegmentId('');
      } else if (group === 'custom') {
        setDeckId('custom-segment');
        const customId = forcedCustomSegment?.id || editingCard.category;
        setSelectedCustomSegmentId(customId);
        setCategory(customId);
      } else {
        setSelectedCustomSegmentId('');
        setDeckId(group === 'credentials' ? 'badge-gym' : editingCard.deckId);
        if (group === 'credentials') {
          const lowerCat = editingCard.category.trim().toLowerCase();
          setCategory(lowerCat === 'badge' || lowerCat === 'badges' ? 'Badge' : 'Certificate');
        } else if (group === 'experiences' && editingCard.category.trim().toLowerCase() === 'debate club') {
          setCategory('Club Involvements');
        } else {
          setCategory(editingCard.category);
        }
      }
      setTitle(editingCard.title);
      if (group === 'favorite-media' && resolveFavoriteMediaSlot(editingCard.deckId, editingCard.category) === 'movies') {
        setSubtitle(resolveMovieSeriesSubtitle(editingCard.title, editingCard.subtitle));
      } else {
        setSubtitle(editingCard.subtitle);
      }
      const dateSpec = editingCard.specs.find((s) =>
        TIMELINE_DATE_SPEC_KEYS.includes(s.label.trim().toLowerCase())
      );
      setTimelineDates(dateSpec?.value || '');
      const remainingSpecs =
        group === 'education' ||
        group === 'experiences' ||
        group === 'credentials' ||
        group === 'photography' ||
        group === 'custom'
          ? editingCard.specs.filter(
              (s) => !TIMELINE_DATE_SPEC_KEYS.includes(s.label.trim().toLowerCase())
            )
          : editingCard.specs;
      setSummary(editingCard.summary);
      setDetails(editingCard.details);
      setImageUrl(group === 'education' ? '' : editingCard.imageUrl);
      setGalleryImages(Array.isArray(editingCard.galleryImages) ? editingCard.galleryImages : []);
      setTagsInput(editingCard.tags.join(', '));
      setSpecs(remainingSpecs.length > 0 ? remainingSpecs : [{ label: '', value: '' }]);
      setExternalUrl(editingCard.externalUrl);
      setExternalLabel(editingCard.externalLabel);
      setAccentTone(editingCard.accentTone);
      setOrder(editingCard.order);
    } else {
      const effectiveDeckId: DeckId = forcedCustomSegment ? 'custom-segment' : defaultDeckId;
      const group = deckIdToSectionGroup(effectiveDeckId);
      setSectionGroup(group);
      if (group === 'favorite-media') {
        const slotId = resolveFavoriteMediaSlot(defaultDeckId, defaultCategory || '');
        const slot = getSlotConfig(slotId);
        setMediaSlot(slotId);
        setDeckId(slot.deckId);
        setCategory(slot.category);
        setSelectedCustomSegmentId('');
      } else if (group === 'custom') {
        const customId = forcedCustomSegment?.id || defaultCategory || standaloneCustomSegments[0]?.id || '';
        setDeckId('custom-segment');
        setSelectedCustomSegmentId(customId);
        setCategory(customId);
      } else {
        setSelectedCustomSegmentId('');
        setDeckId(effectiveDeckId === 'skills' ? 'badge-gym' : effectiveDeckId);
        if (group === 'credentials') {
          const lowerDefault = (defaultCategory || '').trim().toLowerCase();
          setCategory(
            lowerDefault === 'badge' || lowerDefault === 'badges' ? 'Badge' : 'Certificate'
          );
        } else {
          setCategory(
            defaultCategory ||
              (group === 'education'
                ? 'University'
                : group === 'experiences'
                  ? 'Club Leadership'
                  : '')
          );
        }
      }
      setTitle('');
      setSubtitle('');
      setTimelineDates('');
      setSummary('');
      setDetails('');
      setImageUrl('');
      setGalleryImages([]);
      setTagsInput('');
      setSpecs([{ label: '', value: '' }]);
      setExternalUrl('');
      setExternalLabel('');
      setAccentTone(defaultAccentTone);
      setOrder(defaultOrder);
    }
  }, [open, editingCard, defaultDeckId, defaultCategory, defaultAccentTone, defaultOrder, forcedCustomSegment, standaloneCustomSegments]);

  if (!open) return null;

  const activeCustomSegment =
    forcedCustomSegment ||
    standaloneCustomSegments.find((s) => s.id === selectedCustomSegmentId) ||
    null;

  const isFavoriteMedia = sectionGroup === 'favorite-media';
  const isProjects = sectionGroup === 'projects';
  const isEducation = sectionGroup === 'education';
  const isExperience = sectionGroup === 'experiences';
  const isCredentials = sectionGroup === 'credentials';
  const isPhotography = sectionGroup === 'photography';
  const isCustomSegment = sectionGroup === 'custom';
  const isCertificate = isCredentials && category.trim().toLowerCase() !== 'badge';
  const isTimelineSection =
    isEducation || isExperience || (isCustomSegment && activeCustomSegment?.layout === 'timeline');
  const isTimelineTextOnly = isEducation;
  const isVideoMedia = isFavoriteMedia && mediaSlot === 'videos';
  const isShelfMedia =
    isFavoriteMedia && (mediaSlot === 'movies' || mediaSlot === 'books' || mediaSlot === 'games');
  const isArtworkMedia = isFavoriteMedia && mediaSlot === 'artworks';
  const supportsShowcaseMedia =
    deckId === 'robotics-workshop' ||
    deckId === 'cad-lab' ||
    (isCustomSegment &&
      (activeCustomSegment?.layout === 'showcase' ||
        activeCustomSegment?.layout === 'gallery' ||
        activeCustomSegment?.scope === 'hub-projects'));

  const educationPresets = [
    ...EDUCATION_SECTION_PRESETS,
    ...customSegments
      .filter(
        (s) =>
          s.scope === 'education' &&
          !EDUCATION_SECTION_PRESETS.some((p) => p.toLowerCase() === s.title.toLowerCase())
      )
      .map((s) => s.title),
  ];

  const experiencePresets = [
    ...EXPERIENCE_SECTION_PRESETS,
    ...customSegments
      .filter(
        (s) =>
          s.scope === 'guild-hall' &&
          !EXPERIENCE_SECTION_PRESETS.some((p) => p.toLowerCase() === s.title.toLowerCase())
      )
      .map((s) => s.title),
  ];

  const designsCustomPresets = customSegments
    .filter((s) => s.scope === 'art-studio')
    .map((s) => s.title);

  const photographyCustomPresets = customSegments
    .filter((s) => s.scope === 'photography')
    .map((s) => s.title);

  const handleSectionSelectValue = (rawVal: string) => {
    if (rawVal.startsWith('custom:')) {
      const segId = rawVal.slice('custom:'.length);
      setSectionGroup('custom');
      setSelectedCustomSegmentId(segId);
      setDeckId('custom-segment');
      setCategory(segId);
      return;
    }

    const nextGroup = rawVal as PortfolioSectionGroup;
    setSectionGroup(nextGroup);
    setSelectedCustomSegmentId('');
    if (nextGroup === 'credentials') {
      setDeckId('badge-gym');
      if (
        category.trim().toLowerCase() !== 'badge' &&
        category.trim().toLowerCase() !== 'certificate'
      ) {
        setCategory('Certificate');
      }
    } else if (nextGroup === 'education') {
      setDeckId('education');
      if (!category.trim()) setCategory('University');
    } else if (nextGroup === 'experiences') {
      setDeckId('guild-hall');
      if (!category.trim()) setCategory('Club Leadership');
    } else if (nextGroup === 'projects') {
      setDeckId(deckId === 'robotics-workshop' ? 'robotics-workshop' : 'cad-lab');
    } else if (nextGroup === 'designs') {
      setDeckId('art-studio');
    } else if (nextGroup === 'photography') {
      setDeckId('photography');
    } else if (nextGroup === 'favorite-media') {
      const slot = getSlotConfig(mediaSlot);
      setDeckId(slot.deckId);
      setCategory(slot.category);
    }
  };

  const handleSelectFavoriteMediaSlot = (slotId: FavoriteMediaSlotId) => {
    const slot = getSlotConfig(slotId);
    setMediaSlot(slotId);
    setDeckId(slot.deckId);
    setCategory(slot.category);
  };

  const titlePlaceholder = isFavoriteMedia
    ? mediaSlot === 'artworks'
      ? 'e.g. Breath of the Wild — Meadow Illustration'
      : mediaSlot === 'movies'
        ? 'e.g. Interstellar'
        : mediaSlot === 'books'
          ? 'e.g. Meditations'
          : mediaSlot === 'games'
            ? 'e.g. Pokémon Platinum'
            : 'e.g. Favorite Video Essay / Short Film'
    : sectionGroup === 'education'
      ? 'e.g. Bangladesh University of Engineering and Technology (BUET)'
      : sectionGroup === 'experiences'
        ? 'e.g. Parliamentary Debate Club'
        : isProjects
          ? deckId === 'robotics-workshop'
            ? 'e.g. Autonomous Line & Obstacle Rover'
            : 'e.g. Planetary Gearbox Assembly'
          : sectionGroup === 'designs'
            ? 'e.g. Digital Illustration Series'
            : isPhotography
              ? 'e.g. Dusk Over Old Dhaka'
              : isCertificate
                ? 'e.g. Coursera CAD & Digital Manufacturing'
                : 'e.g. Certified SOLIDWORKS Professional';

  const subtitlePlaceholder = isFavoriteMedia
    ? mediaSlot === 'artworks'
      ? 'e.g. Artist · Medium / Style'
      : mediaSlot === 'movies'
        ? 'e.g. Ridley Scott / 2005 (or 2011–2019 for series)'
        : mediaSlot === 'books'
          ? 'e.g. Author · Genre'
          : mediaSlot === 'games'
            ? 'e.g. Studio · Platform'
            : 'e.g. Channel / Creator · Topic'
    : sectionGroup === 'education'
      ? 'e.g. B.Sc. in Mechanical Engineering'
      : sectionGroup === 'experiences'
        ? 'e.g. Organization · Executive Role'
        : isProjects
          ? deckId === 'robotics-workshop'
            ? 'e.g. Mechatronics · Embedded Control'
            : 'e.g. SOLIDWORKS · Parametric Assembly'
          : sectionGroup === 'designs'
            ? 'e.g. Concept Art · Lighting Study'
            : isPhotography
              ? 'e.g. Location · Camera / Lens'
              : 'e.g. Dassault Systèmes · Mechanical Design';

  const categoryPlaceholder =
    sectionGroup === 'education'
      ? 'e.g. University, College'
      : sectionGroup === 'experiences'
        ? 'e.g. Club Leadership, Club Involvements'
        : isProjects
          ? deckId === 'robotics-workshop'
            ? 'e.g. Autonomous Bot, Electronics, Mechanism'
            : 'e.g. SOLIDWORKS, Ansys, Onshape'
          : sectionGroup === 'designs'
            ? 'e.g. Digital Art, RPG Maker XP'
            : isPhotography
              ? 'e.g. Street, Landscape, Architecture (optional)'
              : 'e.g. Credential';

  const handleCloudinaryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploading(true);
    try {
      const allowVideo = supportsShowcaseMedia;
      const url = await uploadImageToCloudinary(file, cloudinarySettings, { allowVideo });
      setImageUrl(url);
      onNotify(file.type.startsWith('video/') ? 'Video uploaded to Cloudinary' : 'Image uploaded to Cloudinary');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Media upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleMultiMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const remainingSlots = Math.max(0, 24 - galleryImages.length);
    if (remainingSlots === 0) {
      setErrorMsg('Maximum of 24 additional project media items reached.');
      e.target.value = '';
      return;
    }

    const batch = files.slice(0, remainingSlots);
    setErrorMsg('');
    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < batch.length; i += 1) {
        const file = batch[i];
        setUploadingMultiProgress(`Uploading ${i + 1} of ${batch.length}...`);
        const url = await uploadImageToCloudinary(file, cloudinarySettings, { allowVideo: true });
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        const hadCover = Boolean(imageUrl.trim());
        const remaining = hadCover ? uploadedUrls : uploadedUrls.slice(1);
        if (!hadCover) {
          setImageUrl(uploadedUrls[0]);
        }
        if (remaining.length > 0) {
          setGalleryImages((prev) => {
            const merged = [...prev];
            for (const url of remaining) {
              if (!merged.includes(url) && url !== uploadedUrls[0] && merged.length < 24) {
                merged.push(url);
              }
            }
            return merged;
          });
        }
        onNotify(
          uploadedUrls.length === 1
            ? 'Added 1 media item to project'
            : `Added ${uploadedUrls.length} media items to project`
        );
      }
    } catch (err) {
      if (uploadedUrls.length > 0) {
        setGalleryImages((prev) => [...prev, ...uploadedUrls].slice(0, 24));
      }
      setErrorMsg(err instanceof Error ? err.message : 'Batch media upload failed');
    } finally {
      setUploadingMultiProgress(null);
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddMediaUrl = () => {
    const candidates = newMediaUrl
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter(Boolean);
    if (candidates.length === 0) return;

    let currentCover = imageUrl.trim();
    const added: string[] = [];
    let skippedDup = false;

    for (const raw of candidates) {
      const clean = raw.slice(0, 600);
      if (!currentCover) {
        currentCover = clean;
        setImageUrl(clean);
        continue;
      }
      if (clean === currentCover || galleryImages.includes(clean) || added.includes(clean)) {
        skippedDup = true;
        continue;
      }
      if (galleryImages.length + added.length >= 24) {
        setErrorMsg('Maximum of 24 additional project media items reached.');
        break;
      }
      added.push(clean);
    }

    if (added.length > 0) {
      setGalleryImages((prev) => [...prev, ...added].slice(0, 24));
      setErrorMsg('');
      setNewMediaUrl('');
    } else if (currentCover && !imageUrl.trim()) {
      setErrorMsg('');
      setNewMediaUrl('');
    } else if (skippedDup) {
      setErrorMsg('That media URL is already attached to this project.');
    }
  };

  const handleRemoveGalleryItem = (index: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveGalleryItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= galleryImages.length) return;
    setGalleryImages((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleSetGalleryItemAsCover = (index: number) => {
    const chosen = galleryImages[index];
    if (!chosen) return;
    const oldCover = imageUrl.trim();
    setImageUrl(chosen);
    setGalleryImages((prev) => {
      const withoutChosen = prev.filter((_, i) => i !== index);
      if (oldCover && !withoutChosen.includes(oldCover)) {
        return [oldCover, ...withoutChosen].slice(0, 24);
      }
      return withoutChosen;
    });
    onNotify('Updated primary cover media');
  };

  const handleAddSpecRow = () => {
    if (specs.length >= 8) return;
    setSpecs((prev) => [...prev, { label: '', value: '' }]);
  };

  const handleSpecChange = (idx: number, field: 'label' | 'value', val: string) => {
    setSpecs((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const handleRemoveSpecRow = (idx: number) => {
    setSpecs((prev) => (prev.length <= 1 ? [{ label: '', value: '' }] : prev.filter((_, i) => i !== idx)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg('Please enter a title.');
      return;
    }

    const finalSlot = isFavoriteMedia ? getSlotConfig(mediaSlot) : null;
    const cleanedSpecs = specs.filter((s) => s.label.trim() && s.value.trim());
    const finalSpecs =
      isCertificate || isPhotography
        ? timelineDates.trim()
          ? [{ label: 'Date', value: timelineDates.trim().slice(0, 80) }]
          : []
        : isTimelineSection && timelineDates.trim()
          ? [
              { label: 'Period', value: timelineDates.trim().slice(0, 80) },
              ...cleanedSpecs.filter(
                (s) => !TIMELINE_DATE_SPEC_KEYS.includes(s.label.trim().toLowerCase())
              ),
            ].slice(0, 8)
          : cleanedSpecs.slice(0, 8);

    const normalizedCredentialCategory =
      category.trim().toLowerCase() === 'badge' || category.trim().toLowerCase() === 'badges'
        ? 'Badge'
        : 'Certificate';

    const resolvedCategory = finalSlot
      ? finalSlot.category
      : isCredentials
        ? normalizedCredentialCategory
        : isCustomSegment
          ? selectedCustomSegmentId || activeCustomSegment?.id || category
          : category;

    const cleanedGalleryImages =
      supportsShowcaseMedia || sectionGroup === 'designs' || isCustomSegment
        ? galleryImages
            .map((u) => u.trim().slice(0, 600))
            .filter((u) => Boolean(u) && u !== imageUrl.trim())
            .slice(0, 24)
        : editingCard?.galleryImages || [];

    const draft: CardDraftInput = {
      deckId: finalSlot
        ? finalSlot.deckId
        : isCredentials
          ? 'badge-gym'
          : isCustomSegment
            ? 'custom-segment'
            : deckId,
      title,
      subtitle: isCertificate ? '' : subtitle,
      category: resolvedCategory,
      summary: isCertificate ? '' : summary,
      details: isCertificate || isPhotography ? '' : details,
      imageUrl: isTimelineTextOnly || isVideoMedia ? '' : imageUrl,
      galleryImages: cleanedGalleryImages,
      tags:
        isCertificate || isPhotography
          ? []
          : tagsInput
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
              .slice(0, 8),
      specs: finalSpecs,
      externalUrl: isCertificate || isPhotography ? '' : externalUrl,
      externalLabel: isCertificate || isPhotography ? '' : externalLabel,
      accentTone,
      order,
    };

    setSaving(true);
    try {
      if (editingCard) {
        await updateCard(editingCard.id, draft);
        onNotify('Card updated in Firestore');
      } else {
        await createCard(draft);
        onNotify('Card added to deck');
      }
      onClose();
    } catch (err) {
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          setErrorMsg(parsed.error || err.message);
        } catch {
          setErrorMsg(err.message);
        }
      } else {
        setErrorMsg('Failed to save card.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingCard) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await deleteCard(editingCard.id);
      onNotify('Card deleted');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete card.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-card-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-modal w-full max-w-[640px] max-h-[90dvh] overflow-y-auto p-6 sm:p-7 text-white my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/12">
          <div>
            <p className="text-xs text-sky-300 font-medium">Owner Admin</p>
            <h2 id="owner-card-modal-title" className="font-display text-xl font-bold text-white">
              {editingCard ? 'Edit Collectible Card' : 'Add Collectible Card'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Editor"
            className="glass-icon-btn text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200 leading-relaxed">
              {errorMsg}
            </div>
          )}

          {/* Portfolio Section + Contextual Sub-Section / Category */}
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Portfolio Section
                </label>
                <select
                  value={
                    isCustomSegment && selectedCustomSegmentId
                      ? `custom:${selectedCustomSegmentId}`
                      : sectionGroup
                  }
                  onChange={(e) => handleSectionSelectValue(e.target.value)}
                  className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                >
                  <option value="credentials" className="bg-[#0b101d] text-white">
                    {portfolioMenu.dir_credentials_skills?.title || 'Credentials'}
                  </option>
                  <option value="education" className="bg-[#0b101d] text-white">
                    {portfolioMenu.dir_education?.title || 'Education'}
                  </option>
                  <option value="experiences" className="bg-[#0b101d] text-white">
                    {portfolioMenu.dir_experiences?.title || 'Experiences'}
                  </option>
                  <option value="projects" className="bg-[#0b101d] text-white">
                    {portfolioMenu.dir_projects?.title || 'Projects'}
                  </option>
                  <option value="designs" className="bg-[#0b101d] text-white">
                    {portfolioMenu.dir_designs?.title || 'Designs'}
                  </option>
                  <option value="photography" className="bg-[#0b101d] text-white">
                    Photography
                  </option>
                  <option value="favorite-media" className="bg-[#0b101d] text-white">
                    {portfolioMenu.dir_favorite_media?.title || 'Favorite Media'}
                  </option>
                  {standaloneCustomSegments.length > 0 && (
                    <optgroup label="Custom Segments" className="bg-[#0b101d] text-sky-300">
                      {standaloneCustomSegments.map((seg) => (
                        <option
                          key={seg.id}
                          value={`custom:${seg.id}`}
                          className="bg-[#0b101d] text-white"
                        >
                          {seg.title}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              {isCustomSegment ? (
                <div className="flex flex-col justify-end">
                  <div className="h-[42px] px-3.5 rounded-xl bg-sky-500/12 border border-sky-400/30 flex items-center text-xs text-sky-100 truncate">
                    Custom Segment: {activeCustomSegment?.title || 'Selected Segment'}
                  </div>
                </div>
              ) : isProjects ? (
                <div>
                  <label className="block text-xs font-medium text-white/75 mb-1.5">
                    Project Subsection
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 h-[42px]">
                    {PROJECT_SLOTS.map((proj) => {
                      const selected = deckId === proj.deckId;
                      const label = hubCardOverrides[proj.hubKey]?.pillLabel || proj.fallbackLabel;
                      return (
                        <button
                          key={proj.deckId}
                          type="button"
                          onClick={() => setDeckId(proj.deckId)}
                          className={`rounded-xl px-2 text-xs font-medium transition-all cursor-pointer border truncate ${
                            selected
                              ? 'bg-[#f4f6fb] text-[#0f172a] border-white font-semibold'
                              : 'bg-white/[0.06] text-white/75 border-white/12 hover:bg-white/12 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : isCredentials ? (
                <div>
                  <label className="block text-xs font-medium text-white/75 mb-1.5">
                    Credentials Segment
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 h-[42px]">
                    {CREDENTIALS_SEGMENT_PRESETS.map((seg) => {
                      const selected = category.trim().toLowerCase() === seg.toLowerCase();
                      return (
                        <button
                          key={seg}
                          type="button"
                          onClick={() => setCategory(seg)}
                          className={`rounded-xl px-2 text-xs font-medium transition-all cursor-pointer border truncate ${
                            selected
                              ? 'bg-[#f4f6fb] text-[#0f172a] border-white font-semibold'
                              : 'bg-white/[0.06] text-white/75 border-white/12 hover:bg-white/12 hover:text-white'
                          }`}
                        >
                          {seg}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : isEducation ? (
                <div>
                  <label className="block text-xs font-medium text-white/75 mb-1.5">
                    Education Section
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {educationPresets.map((preset) => {
                      const selected =
                        category.trim().toLowerCase() === preset.toLowerCase();
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCategory(preset)}
                          className={`h-[34px] rounded-xl px-2.5 text-xs font-medium transition-all cursor-pointer border truncate ${
                            selected
                              ? 'bg-[#f4f6fb] text-[#0f172a] border-white font-semibold'
                              : 'bg-white/[0.06] text-white/75 border-white/12 hover:bg-white/12 hover:text-white'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : isExperience ? (
                <div>
                  <label className="block text-xs font-medium text-white/75 mb-1.5">
                    Experience Category
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder={categoryPlaceholder}
                    className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                  />
                </div>
              ) : !isFavoriteMedia ? (
                <div>
                  <label className="block text-xs font-medium text-white/75 mb-1.5">
                    Category Label
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder={categoryPlaceholder}
                    className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                  />
                </div>
              ) : (
                <div className="flex flex-col justify-end">
                  <div className="h-[42px] px-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center text-xs text-white/70">
                    Choose one of the 5 Favorite Media sections below
                  </div>
                </div>
              )}
            </div>

            {isExperience && (
              <div className="flex flex-wrap items-center gap-1.5">
                {experiencePresets.map((preset) => {
                  const selected = category.trim().toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCategory(preset)}
                      className={`h-[30px] px-3 rounded-lg text-[11px] font-medium transition-all cursor-pointer border ${
                        selected
                          ? 'bg-[#f4f6fb] text-[#0f172a] border-white font-semibold'
                          : 'bg-white/[0.06] text-white/75 border-white/12 hover:bg-white/12 hover:text-white'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            )}

            {sectionGroup === 'designs' && designsCustomPresets.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {designsCustomPresets.map((preset) => {
                  const selected = category.trim().toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCategory(preset)}
                      className={`h-[30px] px-3 rounded-lg text-[11px] font-medium transition-all cursor-pointer border ${
                        selected
                          ? 'bg-[#f4f6fb] text-[#0f172a] border-white font-semibold'
                          : 'bg-white/[0.06] text-white/75 border-white/12 hover:bg-white/12 hover:text-white'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            )}

            {isPhotography && photographyCustomPresets.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {photographyCustomPresets.map((preset) => {
                  const selected = category.trim().toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCategory(preset)}
                      className={`h-[30px] px-3 rounded-lg text-[11px] font-medium transition-all cursor-pointer border ${
                        selected
                          ? 'bg-[#f4f6fb] text-[#0f172a] border-white font-semibold'
                          : 'bg-white/[0.06] text-white/75 border-white/12 hover:bg-white/12 hover:text-white'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            )}

            {isProjects && (
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Category Label
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder={categoryPlaceholder}
                  className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>
            )}

            {isFavoriteMedia && (
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Favorite Media Section
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {FAVORITE_MEDIA_SLOTS.map((slot) => {
                    const selected = mediaSlot === slot.id;
                    const label = hubCardOverrides[slot.hubKey]?.pillLabel || slot.fallbackLabel;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => handleSelectFavoriteMediaSlot(slot.id)}
                        className={`h-[40px] px-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer border truncate ${
                          selected
                            ? 'bg-[#f4f6fb] text-[#0f172a] border-white font-semibold'
                            : 'bg-white/[0.06] text-white/75 border-white/12 hover:bg-white/12 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Title + Subtitle (or simplified Certificate Title + Optional Date) */}
          {isCertificate ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Certificate Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={titlePlaceholder}
                  className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Date (optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={timelineDates}
                  onChange={(e) => setTimelineDates(e.target.value)}
                  placeholder="e.g. March 2025  or  2024"
                  className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  {isVideoMedia
                    ? 'Video Title *'
                    : isArtworkMedia
                      ? 'Artwork Title *'
                      : isPhotography
                        ? 'Photo Title *'
                        : isShelfMedia
                          ? mediaSlot === 'movies'
                            ? 'Movie Title *'
                            : mediaSlot === 'books'
                              ? 'Book Title *'
                              : 'Game Title *'
                          : 'Card Title *'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={titlePlaceholder}
                  className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  {isVideoMedia
                    ? 'Channel / Creator (optional)'
                    : isArtworkMedia
                      ? 'Artist / Medium (optional)'
                      : isPhotography
                        ? 'Location / Camera (optional)'
                        : isShelfMedia
                          ? mediaSlot === 'movies'
                            ? 'Director / Year (optional)'
                            : mediaSlot === 'books'
                              ? 'Author / Genre (optional)'
                              : 'Studio / Platform (optional)'
                          : 'Subtitle'}
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder={subtitlePlaceholder}
                  className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>
          )}

          {/* Dedicated YouTube Link field at top for Favorite Videos */}
          {isVideoMedia && (
            <div className="p-3.5 rounded-2xl bg-white/[0.05] border border-white/15 space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-white/85 mb-1.5">
                  YouTube Video Link (URL)
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.08] border border-white/20 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-white/70 mb-1.5">
                  Button Label (optional, defaults to "Watch on YouTube")
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={externalLabel}
                  onChange={(e) => setExternalLabel(e.target.value)}
                  placeholder="Watch on YouTube"
                  className="w-full h-[38px] px-3.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>
          )}

          {/* Dedicated Dates Input for Education & Experience Timeline Milestones */}
          {isTimelineSection && (
            <div>
              <label className="block text-xs font-medium text-white/75 mb-1.5">
                Dates / Time There (shown on timeline spine)
              </label>
              <input
                type="text"
                maxLength={80}
                value={timelineDates}
                onChange={(e) => setTimelineDates(e.target.value)}
                placeholder="e.g. 2024 – Present  or  Jan 2021 – Dec 2023"
                className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
              />
            </div>
          )}

          {/* Dedicated Dates Input for Photography */}
          {isPhotography && (
            <div>
              <label className="block text-xs font-medium text-white/75 mb-1.5">
                Date Captured (optional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={timelineDates}
                onChange={(e) => setTimelineDates(e.target.value)}
                placeholder="e.g. Oct 2025"
                className="w-full h-[42px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
              />
            </div>
          )}

          {/* Cloudinary Upload + Direct Image/Video URL (hidden on text-only timelines, videos, and optionalized for Books/Movies/Games) */}
          {!isTimelineTextOnly && !isVideoMedia && !isShelfMedia && (
            <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/12 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-white/80">
                  {supportsShowcaseMedia
                    ? 'Project Image or Video (Upload or Image / YouTube / MP4 URL)'
                    : isCertificate
                      ? 'Certificate Image (Upload or Direct URL)'
                      : isPhotography
                        ? 'Photograph (Upload or Direct Image URL)'
                        : isExperience
                          ? 'Role / Club Image (1:1 Square — Upload or Direct URL)'
                          : isArtworkMedia
                            ? 'Artwork Image (Upload or Direct URL)'
                            : 'Card Artwork / Badge PNG (Cloudinary Upload or Direct URL)'}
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
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 h-[34px] rounded-full bg-[#f4f6fb] text-[#0f172a] text-xs font-semibold hover:bg-white cursor-pointer disabled:opacity-60"
                  >
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {uploading
                        ? 'Uploading...'
                        : supportsShowcaseMedia
                          ? 'Upload Media'
                          : isCertificate
                            ? 'Upload Certificate'
                            : isPhotography
                              ? 'Upload Photo'
                              : isArtworkMedia
                                ? 'Upload Artwork'
                                : 'Upload Image'}
                    </span>
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={supportsShowcaseMedia ? 'image/*,video/*' : 'image/*'}
                  className="hidden"
                  onChange={handleCloudinaryUpload}
                />
              </div>

              {(supportsShowcaseMedia ||
                isArtworkMedia ||
                isCertificate ||
                isPhotography ||
                isExperience) &&
                imageUrl.trim() && (() => {
                  const primaryMedia = classifyMediaUrl(imageUrl.trim());
                  return (
                    <div
                      className={`relative overflow-hidden bg-black/45 border border-white/15 flex items-center justify-center ${
                        isExperience
                          ? 'w-[190px] sm:w-[210px] aspect-square mx-auto rounded-xl'
                          : 'w-full aspect-[16/9] max-h-[210px] rounded-xl'
                      }`}
                    >
                      {primaryMedia.kind === 'video-direct' ? (
                        <video
                          src={primaryMedia.url}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-contain"
                        />
                      ) : primaryMedia.kind === 'video-embed' ? (
                        primaryMedia.thumbnailUrl ? (
                          <div className="relative w-full h-full flex items-center justify-center">
                            <img
                              src={primaryMedia.thumbnailUrl}
                              alt={title || 'Video cover'}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover opacity-85"
                            />
                            <span className="absolute px-3 py-1.5 rounded-full bg-black/70 border border-white/25 text-xs text-white inline-flex items-center gap-1.5">
                              <Film className="w-3.5 h-3.5 text-sky-300" />
                              <span>Primary Video Embed</span>
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 text-sky-200 text-xs">
                            <Film className="w-6 h-6" />
                            <span>Primary Video Embed</span>
                          </div>
                        )
                      ) : (
                        <img
                          src={
                            primaryMedia.url.startsWith('/')
                              ? encodeURI(primaryMedia.url)
                              : primaryMedia.url
                          }
                          alt={title || 'Preview'}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full ${isExperience ? 'object-cover' : 'object-contain'}`}
                        />
                      )}
                      {supportsShowcaseMedia && (
                        <span className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 border border-white/20 text-[10px] font-medium text-white">
                          Primary Cover
                        </span>
                      )}
                    </div>
                  );
                })()}

              <input
                type="text"
                maxLength={600}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={
                  supportsShowcaseMedia
                    ? 'https://res.cloudinary.com/... or https://youtube.com/watch?v=... or /assets/...'
                    : isCertificate
                      ? 'Paste certificate image URL or click Upload Certificate above'
                      : isPhotography
                        ? 'Paste photo URL or click Upload Photo above'
                        : isExperience
                          ? 'Paste role / club photo URL or click Upload Image above (optional)'
                          : isArtworkMedia
                            ? 'Paste artwork image URL or click Upload Artwork above'
                            : 'https://res.cloudinary.com/... or /assets/badges/cswp.png'
                }
                className="w-full h-[40px] px-3.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
              />

              {/* Multi-Media Gallery Manager for Projects (CAD Lab / Robotics / Showcase Segments) */}
              {supportsShowcaseMedia && (
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-white/80">
                      Additional Project Media ({galleryImages.length}/24 · Photos &amp; Videos)
                    </span>
                    <button
                      type="button"
                      disabled={uploading || galleryImages.length >= 24}
                      onClick={() => multiMediaInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 h-[30px] rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                    >
                      {uploadingMultiProgress ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>{uploadingMultiProgress}</span>
                        </>
                      ) : (
                        <>
                          <CloudUpload className="w-3.5 h-3.5" />
                          <span>Upload Multiple Photos / Videos</span>
                        </>
                      )}
                    </button>
                    <input
                      ref={multiMediaInputRef}
                      type="file"
                      multiple
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={handleMultiMediaUpload}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={600}
                      value={newMediaUrl}
                      onChange={(e) => setNewMediaUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddMediaUrl();
                        }
                      }}
                      placeholder="Paste additional photo, YouTube, Vimeo, or MP4 URL..."
                      className="flex-1 h-[36px] px-3 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="button"
                      onClick={handleAddMediaUrl}
                      disabled={galleryImages.length >= 24}
                      className="h-[36px] px-3.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-xs font-medium text-white inline-flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Add Media</span>
                    </button>
                  </div>

                  {galleryImages.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                      {galleryImages.map((mediaUrl, idx) => {
                        const classified = classifyMediaUrl(mediaUrl);
                        return (
                          <div
                            key={`${mediaUrl}-${idx}`}
                            className="group relative rounded-xl overflow-hidden bg-black/45 border border-white/15"
                          >
                            <div className="aspect-[16/10] w-full flex items-center justify-center overflow-hidden bg-black/60">
                              {classified.kind === 'image' ? (
                                <img
                                  src={
                                    mediaUrl.startsWith('/') ? encodeURI(mediaUrl) : mediaUrl
                                  }
                                  alt={`Project media ${idx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : classified.kind === 'video-embed' && classified.thumbnailUrl ? (
                                <div className="relative w-full h-full">
                                  <img
                                    src={classified.thumbnailUrl}
                                    alt={`Project video ${idx + 1}`}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover opacity-80"
                                  />
                                  <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] text-sky-200 inline-flex items-center gap-1">
                                    <Film className="w-3 h-3" />
                                    <span>Video #{idx + 1}</span>
                                  </span>
                                </div>
                              ) : (
                                <div className="flex flex-col items-center justify-center text-sky-200 gap-1 px-2 text-center">
                                  <Film className="w-5 h-5" />
                                  <span className="text-[10px] font-medium truncate max-w-full">
                                    Video #{idx + 1}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="p-1.5 flex items-center justify-between gap-1 bg-black/75 border-t border-white/10">
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveGalleryItem(idx, -1)}
                                  title="Move left"
                                  className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 disabled:opacity-30 cursor-pointer"
                                >
                                  <ChevronLeft className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === galleryImages.length - 1}
                                  onClick={() => handleMoveGalleryItem(idx, 1)}
                                  title="Move right"
                                  className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 disabled:opacity-30 cursor-pointer"
                                >
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleSetGalleryItemAsCover(idx)}
                                title="Make primary cover"
                                className="h-6 px-1.5 rounded bg-sky-500/20 hover:bg-sky-500/35 text-[10px] text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Star className="w-2.5 h-2.5" />
                                <span>Cover</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRemoveGalleryItem(idx)}
                                title="Remove media"
                                className="w-6 h-6 rounded bg-rose-500/20 hover:bg-rose-500/40 flex items-center justify-center text-rose-200 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Summary & Details (omitted on streamlined Certificate form) */}
          {!isCertificate && (
            <div>
              <label className="block text-xs font-medium text-white/75 mb-1.5">
                {isVideoMedia
                  ? `Short Note (optional, ${summary.length}/400)`
                  : isPhotography
                    ? `Caption / Notes (optional, ${summary.length}/400)`
                    : isArtworkMedia
                      ? `Artwork Description (${summary.length}/400)`
                      : isShelfMedia
                        ? `Description (${summary.length}/400)`
                        : `Card Front Summary (${summary.length}/400)`}
              </label>
              <textarea
                rows={isShelfMedia || isArtworkMedia ? 3 : 2}
                maxLength={400}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder={
                  isVideoMedia
                    ? 'Optional note about why this video stands out...'
                    : isPhotography
                      ? 'Optional caption, setting, or story behind this photograph...'
                      : isArtworkMedia
                        ? 'Describe the artwork, mood, composition, or why you love it...'
                        : isShelfMedia
                          ? 'Write your description or thoughts on this title...'
                          : 'Concise 2-line overview shown on the collectible card face...'
                }
                className="w-full p-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400 resize-y"
              />
            </div>
          )}

          {!isVideoMedia && !isCertificate && !isPhotography && (
            <div>
              <label className="block text-xs font-medium text-white/75 mb-1.5">
                {isArtworkMedia || isShelfMedia
                  ? `Additional Notes (optional, ${details.length}/2400)`
                  : `Full Details (${details.length}/2400)`}
              </label>
              <textarea
                rows={isShelfMedia ? 2 : 3}
                maxLength={2400}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={
                  isArtworkMedia || isShelfMedia
                    ? 'Any extra commentary or context (optional)...'
                    : 'Extended engineering notes, impact metrics, or story shown in the full inspection modal...'
                }
                className="w-full p-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
              />
            </div>
          )}

          {/* Tags + Order */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
            {!isVideoMedia && !isCertificate && !isPhotography && (
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  {isFavoriteMedia
                    ? 'Genres / Themes (comma separated, max 8)'
                    : 'Software / Skill Tags (comma separated, max 8)'}
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder={
                    isFavoriteMedia
                      ? mediaSlot === 'artworks'
                        ? 'Digital Art, Color & Light, Landscape'
                        : 'Sci-Fi, Philosophy, Soundtrack'
                      : 'SOLIDWORKS, Ansys, GD&T'
                  }
                  className="w-full h-[40px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>
            )}

            <div className={isVideoMedia || isCertificate || isPhotography ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-medium text-white/75 mb-1.5">
                Display Order <span className="text-white/45 font-normal">(1 = first)</span>
              </label>
              <input
                type="number"
                min={0}
                max={999}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value) || 0)}
                className="w-full h-[40px] px-3 rounded-xl bg-white/[0.07] border border-white/15 text-xs text-white tabular-nums focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          {/* Card Color Swatch Picker */}
          {!isCertificate && !isPhotography && (
            <div>
              <label className="block text-xs font-medium text-white/75 mb-2">Card Color Theme</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {ACCENT_SWATCHES.map((swatch) => {
                  const selected = accentTone === swatch.tone;
                  return (
                    <button
                      key={swatch.tone}
                      type="button"
                      onClick={() => setAccentTone(swatch.tone)}
                      className={`flex items-center gap-2 px-2.5 h-[36px] rounded-xl text-xs font-medium transition-all cursor-pointer border ${
                        selected
                          ? 'bg-white/16 border-white/60 text-white shadow-sm'
                          : 'bg-white/[0.05] border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/35"
                        style={{ background: swatch.gradient }}
                      />
                      <span className="truncate">{swatch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Key Technical Specs (hidden on Favorite Media, Certificate & Photography subsections) */}
          {!isFavoriteMedia && !isCertificate && !isPhotography && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-white/75">
                  {isTimelineSection
                    ? 'Milestone Specs (additional metadata — Dates above fills Period)'
                    : 'Key Specs (max 8)'}
                </label>
                {specs.length < 8 && (
                  <button
                    type="button"
                    onClick={handleAddSpecRow}
                    className="inline-flex items-center gap-1 text-xs text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Spec</span>
                  </button>
                )}
              </div>
              {specs.map((row, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={60}
                    value={row.label}
                    onChange={(e) => handleSpecChange(idx, 'label', e.target.value)}
                    placeholder="Label (e.g. Software)"
                    className="w-2/5 h-[38px] px-3 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    maxLength={120}
                    value={row.value}
                    onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                    placeholder="Value (e.g. SOLIDWORKS 2025)"
                    className="flex-1 h-[38px] px-3 rounded-xl bg-white/[0.06] border border-white/12 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveSpecRow(idx)}
                    aria-label="Remove spec row"
                    className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/15 flex items-center justify-center text-white/65 hover:text-white cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* External Link (hidden here for Favorite Videos, streamlined Certificates & Photography) */}
          {!isVideoMedia && !isCertificate && !isPhotography && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  {isArtworkMedia ? 'Artist / Source URL (optional)' : 'External URL'}
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-[40px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">Link Label</label>
                <input
                  type="text"
                  maxLength={60}
                  value={externalLabel}
                  onChange={(e) => setExternalLabel(e.target.value)}
                  placeholder="e.g. Verify on Credly"
                  className="w-full h-[40px] px-3.5 rounded-xl bg-white/[0.07] border border-white/15 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-3">
            <div>
              {editingCard && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 h-[40px] rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-medium text-rose-200 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Card</span>
                </button>
              )}
              {editingCard && confirmDelete && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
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
                onClick={onClose}
                className="glass-pill h-[42px] px-5 text-xs font-medium text-white/85 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="h-[42px] px-6 rounded-full bg-[#f4f6fb] text-[#0f172a] font-display text-sm font-semibold hover:bg-white transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingCard ? 'Save Changes' : 'Add Card'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
