import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentData,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  Query,
  query,
  QueryDocumentSnapshot,
  QuerySnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_HUB_CARD_OVERRIDES,
  DEFAULT_PORTFOLIO_MENU_SETTINGS,
  STARTER_CARDS,
} from '../data/seedData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isVerifiedOwner,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  AccentTone,
  CardSpec,
  CloudinarySettings,
  CustomSegment,
  CustomSegmentLayout,
  CustomSegmentScope,
  DeckId,
  HubCardOverride,
  HubCardOverrides,
  HubOptionKey,
  PageSubtexts,
  PortfolioCard,
  PortfolioMenuCardOverride,
  PortfolioMenuKey,
  PortfolioMenuSettings,
  ProfileLinks,
} from '../types/portfolio';

export interface CardDraftInput {
  deckId: DeckId;
  title: string;
  subtitle: string;
  summary: string;
  details: string;
  imageUrl: string;
  galleryImages?: string[];
  category: string;
  tags: string[];
  specs: CardSpec[];
  externalUrl: string;
  externalLabel: string;
  accentTone: AccentTone;
  order: number;
}

export interface CustomSegmentDraftInput {
  scope: CustomSegmentScope;
  title: string;
  headline: string;
  description: string;
  layout: CustomSegmentLayout;
  accentTone: AccentTone;
  order: number;
}

interface PortfolioContextValue {
  user: User | null;
  authReady: boolean;
  isOwner: boolean;
  cards: PortfolioCard[];
  cardsLoading: boolean;
  usingFirestoreData: boolean;
  cloudinarySettings: CloudinarySettings;
  profileLinks: ProfileLinks;
  hubCardOverrides: HubCardOverrides;
  portfolioMenu: PortfolioMenuSettings;
  customSegments: CustomSegment[];
  pageSubtexts: PageSubtexts;
  duplicateCount: number;
  signInAsOwner: () => Promise<{ ok: boolean; message: string }>;
  signOutOwner: () => Promise<void>;
  refreshCards: () => Promise<void>;
  createCard: (draft: CardDraftInput) => Promise<void>;
  updateCard: (cardId: string, draft: CardDraftInput) => Promise<void>;
  batchUpdateCardSubtitles: (updates: { id: string; subtitle: string }[]) => Promise<number>;
  deleteCard: (cardId: string) => Promise<void>;
  deduplicateCloudCards: () => Promise<number>;
  seedStarterCardsToCloud: () => Promise<void>;
  saveCloudinarySettings: (settings: CloudinarySettings) => Promise<void>;
  saveProfileLinks: (links: ProfileLinks) => Promise<boolean>;
  saveHubCardOverride: (optionKey: HubOptionKey, next: HubCardOverride) => Promise<void>;
  savePortfolioMenuHeader: (header: {
    eyebrow: string;
    heading: string;
    subheading: string;
  }) => Promise<void>;
  savePortfolioMenuCard: (
    key: PortfolioMenuKey,
    next: PortfolioMenuCardOverride
  ) => Promise<void>;
  createCustomSegment: (draft: CustomSegmentDraftInput) => Promise<CustomSegment>;
  updateCustomSegment: (
    segmentId: string,
    draft: CustomSegmentDraftInput,
    previousTitle?: string
  ) => Promise<void>;
  deleteCustomSegment: (segmentId: string) => Promise<void>;
  savePageSubtext: (pageKey: string, text: string) => Promise<void>;
  resetPageSubtext: (pageKey: string) => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

const HUB_OPTION_KEYS: HubOptionKey[] = [
  'opt_credentials',
  'opt_skills',
  'opt_badges',
  'opt_cad_lab',
  'opt_robotics',
  'opt_media_artworks',
  'opt_media_movies',
  'opt_media_books',
  'opt_media_games',
  'opt_media_videos',
];

const PORTFOLIO_MENU_KEYS: PortfolioMenuKey[] = [
  'dir_credentials_skills',
  'dir_education',
  'dir_experiences',
  'dir_projects',
  'dir_designs',
  'dir_favorite_media',
];

const VALID_DECKS: DeckId[] = [
  'badge-gym',
  'skills',
  'education',
  'guild-hall',
  'cad-lab',
  'robotics-workshop',
  'art-studio',
  'media-vault',
  'favorite-artworks',
  'photography',
  'custom-segment',
];

const VALID_TONES: AccentTone[] = ['slate', 'cyan', 'violet', 'emerald', 'amber', 'rose'];

const VALID_SEGMENT_SCOPES: CustomSegmentScope[] = [
  'portfolio',
  'hub-credentials',
  'hub-projects',
  'hub-favorite-media',
  'skills',
  'education',
  'guild-hall',
  'art-studio',
  'photography',
];

const VALID_SEGMENT_LAYOUTS: CustomSegmentLayout[] = ['showcase', 'gallery', 'list', 'timeline'];

const DISMISSED_STARTERS_KEY = 'ahnaf_portfolio_dismissed_starters_v1';
const CUSTOM_SEGMENTS_STORAGE_KEY = 'ahnaf_portfolio_custom_segments_v1';
const PAGE_SUBTEXTS_STORAGE_KEY = 'ahnaf_portfolio_page_subtexts_v1';

function sanitizeSegmentPayload(draft: CustomSegmentDraftInput) {
  const scope: CustomSegmentScope = VALID_SEGMENT_SCOPES.includes(draft.scope)
    ? draft.scope
    : 'portfolio';
  const layout: CustomSegmentLayout = VALID_SEGMENT_LAYOUTS.includes(draft.layout)
    ? draft.layout
    : 'list';
  const accentTone: AccentTone = VALID_TONES.includes(draft.accentTone) ? draft.accentTone : 'cyan';
  const title = draft.title.trim().slice(0, 60);
  if (!title) {
    throw new Error('Segment title is required.');
  }
  const headline = draft.headline.trim().slice(0, 180);
  const description = draft.description.trim().slice(0, 260);
  const order = Number.isFinite(draft.order)
    ? Math.max(0, Math.min(999, Math.round(draft.order)))
    : 1;

  return {
    scope,
    title,
    headline,
    description,
    layout,
    accentTone,
    order,
  };
}

function readDismissedStarterIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISSED_STARTERS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function addDismissedStarterId(id: string) {
  try {
    const next = readDismissedStarterIds();
    next.add(id);
    localStorage.setItem(DISMISSED_STARTERS_KEY, JSON.stringify([...next]));
  } catch {
    // Ignore storage write errors
  }
}

function sanitizeCardPayload(draft: CardDraftInput) {
  const deckId: DeckId = VALID_DECKS.includes(draft.deckId) ? draft.deckId : 'cad-lab';
  const accentTone: AccentTone = VALID_TONES.includes(draft.accentTone) ? draft.accentTone : 'cyan';

  const title = draft.title.trim().slice(0, 120);
  if (!title) {
    throw new Error('Card title is required.');
  }

  const tags = draft.tags
    .map((t) => t.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 8);

  const specs = draft.specs
    .map((s) => ({
      label: s.label.trim().slice(0, 60),
      value: s.value.trim().slice(0, 120),
    }))
    .filter((s) => s.label && s.value)
    .slice(0, 8);

  const order = Number.isFinite(draft.order)
    ? Math.max(0, Math.min(999, Math.round(draft.order)))
    : 1;

  const galleryImages = Array.isArray(draft.galleryImages)
    ? draft.galleryImages
        .map((url) => url.trim().slice(0, 600))
        .filter(Boolean)
        .slice(0, 24)
    : [];

  return {
    deckId,
    title,
    subtitle: draft.subtitle.trim().slice(0, 140),
    summary: draft.summary.trim().slice(0, 400),
    details: draft.details.trim().slice(0, 2400),
    imageUrl: draft.imageUrl.trim().slice(0, 600),
    galleryImages,
    category: draft.category.trim().slice(0, 40),
    tags,
    specs,
    externalUrl: draft.externalUrl.trim().slice(0, 500),
    externalLabel: draft.externalLabel.trim().slice(0, 60),
    accentTone,
    order,
  };
}

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cards, setCards] = useState<PortfolioCard[]>(STARTER_CARDS);
  const [cardsLoading, setCardsLoading] = useState(true);
  const [usingFirestoreData, setUsingFirestoreData] = useState(false);
  const [cloudinarySettings, setCloudinarySettings] = useState<CloudinarySettings>({
    cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() || '',
    uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() || '',
  });
  const [profileLinks, setProfileLinks] = useState<ProfileLinks>(() => {
    try {
      const raw = localStorage.getItem('ahnaf_portfolio_profile_links_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ProfileLinks>;
        return {
          behance: typeof parsed.behance === 'string' ? parsed.behance : '',
          grabcad: typeof parsed.grabcad === 'string' ? parsed.grabcad : '',
        };
      }
    } catch {
      // Ignore storage read errors
    }
    return { behance: '', grabcad: '' };
  });
  const [hubCardOverrides, setHubCardOverrides] = useState<HubCardOverrides>(() => {
    try {
      const raw = localStorage.getItem('ahnaf_portfolio_hub_cards_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<HubCardOverrides>;
        const merged: HubCardOverrides = { ...DEFAULT_HUB_CARD_OVERRIDES };
        for (const key of HUB_OPTION_KEYS) {
          const item = parsed[key];
          if (item && typeof item.pillLabel === 'string' && item.pillLabel.trim()) {
            const rawLabel = item.pillLabel.trim().slice(0, 60);
            const normalizedLabel =
              key === 'opt_credentials' && rawLabel === 'Credentials'
                ? 'Certificates'
                : key === 'opt_media_movies' && rawLabel === 'Movies'
                  ? 'Movies and Series'
                  : rawLabel;
            merged[key] = {
              pillLabel: normalizedLabel,
              leadStatement:
                typeof item.leadStatement === 'string' && item.leadStatement.trim()
                  ? item.leadStatement.trim().slice(0, 180)
                  : DEFAULT_HUB_CARD_OVERRIDES[key].leadStatement,
              supportingStatement:
                typeof item.supportingStatement === 'string'
                  ? item.supportingStatement.trim().slice(0, 240)
                  : DEFAULT_HUB_CARD_OVERRIDES[key].supportingStatement,
              accentTone: VALID_TONES.includes(item.accentTone as AccentTone)
                ? (item.accentTone as AccentTone)
                : DEFAULT_HUB_CARD_OVERRIDES[key].accentTone,
            };
          }
        }
        return merged;
      }
    } catch {
      // Ignore storage read errors
    }
    return DEFAULT_HUB_CARD_OVERRIDES;
  });

  const [portfolioMenu, setPortfolioMenu] = useState<PortfolioMenuSettings>(() => {
    try {
      const raw = localStorage.getItem('ahnaf_portfolio_menu_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PortfolioMenuSettings>;
        const merged: PortfolioMenuSettings = {
          ...DEFAULT_PORTFOLIO_MENU_SETTINGS,
          eyebrow:
            typeof parsed.eyebrow === 'string'
              ? parsed.eyebrow.trim().slice(0, 100)
              : DEFAULT_PORTFOLIO_MENU_SETTINGS.eyebrow,
          heading:
            typeof parsed.heading === 'string' && parsed.heading.trim()
              ? parsed.heading.trim().slice(0, 80)
              : DEFAULT_PORTFOLIO_MENU_SETTINGS.heading,
          subheading:
            typeof parsed.subheading === 'string'
              ? parsed.subheading.trim().slice(0, 280)
              : DEFAULT_PORTFOLIO_MENU_SETTINGS.subheading,
        };
        for (const key of PORTFOLIO_MENU_KEYS) {
          const item = parsed[key];
          if (item && typeof item.title === 'string' && item.title.trim()) {
            const rawTitle = item.title.trim().slice(0, 60);
            const normalizedTitle =
              key === 'dir_credentials_skills' && rawTitle === 'Credentials & Skills'
                ? 'Credentials'
                : rawTitle;
            const rawKicker =
              typeof item.kicker === 'string'
                ? item.kicker.trim().slice(0, 100)
                : DEFAULT_PORTFOLIO_MENU_SETTINGS[key].kicker;
            const normalizedKicker =
              key === 'dir_credentials_skills' && rawKicker === 'Badges · Software · Languages'
                ? 'Certificates · Skills · Badges'
                : rawKicker;
            merged[key] = {
              title: normalizedTitle,
              kicker: normalizedKicker,
              description:
                typeof item.description === 'string'
                  ? item.description.trim().slice(0, 260)
                  : DEFAULT_PORTFOLIO_MENU_SETTINGS[key].description,
              accentTone: VALID_TONES.includes(item.accentTone as AccentTone)
                ? (item.accentTone as AccentTone)
                : DEFAULT_PORTFOLIO_MENU_SETTINGS[key].accentTone,
            };
          }
        }
        return merged;
      }
    } catch {
      // Ignore storage read errors
    }
    return DEFAULT_PORTFOLIO_MENU_SETTINGS;
  });

  const [customSegments, setCustomSegments] = useState<CustomSegment[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_SEGMENTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (s): s is CustomSegment =>
              Boolean(s && typeof s.id === 'string' && typeof s.title === 'string')
          );
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return [];
  });

  const [pageSubtexts, setPageSubtexts] = useState<PageSubtexts>(() => {
    try {
      const raw = localStorage.getItem(PAGE_SUBTEXTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const clean: PageSubtexts = {};
          for (const [k, v] of Object.entries(parsed)) {
            if (typeof v === 'string') clean[k] = v.slice(0, 500);
          }
          return clean;
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return {};
  });

  const isOwner = useMemo(() => isVerifiedOwner(user), [user]);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshCards = useCallback(async () => {
    setCardsLoading(true);
    try {
      const PAGE_SIZE = 120;
      const MAX_PAGES = 25;
      const seenDocIds = new Set<string>();
      const allDocs: QueryDocumentSnapshot<DocumentData>[] = [];
      let cursor: QueryDocumentSnapshot<DocumentData> | null = null;

      const cardsRef = collection(db, 'cards');
      for (let pageIdx = 0; pageIdx < MAX_PAGES; pageIdx += 1) {
        const pageQuery: Query<DocumentData> = cursor
          ? query(
              cardsRef,
              orderBy('order', 'asc'),
              orderBy(documentId(), 'asc'),
              startAfter(cursor),
              limit(PAGE_SIZE)
            )
          : query(
              cardsRef,
              orderBy('order', 'asc'),
              orderBy(documentId(), 'asc'),
              limit(PAGE_SIZE)
            );
        const snap: QuerySnapshot<DocumentData> = await getDocs(pageQuery);
        if (snap.empty) break;
        for (const docSnap of snap.docs) {
          if (!seenDocIds.has(docSnap.id)) {
            seenDocIds.add(docSnap.id);
            allDocs.push(docSnap);
          }
        }
        if (snap.docs.length < PAGE_SIZE) break;
        cursor = snap.docs[snap.docs.length - 1];
      }

      if (allDocs.length === 0) {
        setCards(STARTER_CARDS);
        setUsingFirestoreData(false);
      } else {
        const LEGACY_CREDLY_BADGE_IDS = new Set([
          'seed-badge-cswp',
          'seed-badge-cswa',
          'seed-badge-pmi',
          'seed-badge-am',
        ]);
        const LEGACY_CREDLY_IMAGE_PATHS = new Set([
          '/assets/aistudio/certified-solidworks-design-professional_9874967d.png',
          '/assets/aistudio/certified-solidworks-design-associate_a692067a.png',
          '/assets/aistudio/fundamentals-of-predictive-project-management_59305ea5.png',
          '/assets/aistudio/certified-solidworks-additive-manufacturing-associa_4d13e8fa.png',
        ]);
        const isLegacyCredlyBadge = (id: string, imageUrl: string) => {
          if (LEGACY_CREDLY_BADGE_IDS.has(id)) return true;
          const lowerImg = imageUrl.trim().toLowerCase();
          return (
            lowerImg.startsWith('/assets/badges/') ||
            LEGACY_CREDLY_IMAGE_PATHS.has(lowerImg)
          );
        };
        const fetched: PortfolioCard[] = allDocs.map((d) => {
          const data = d.data();
          const deck = VALID_DECKS.includes(data.deckId) ? (data.deckId as DeckId) : 'cad-lab';
          const title = String(data.title || 'Untitled Card');
          const imageUrl = String(data.imageUrl || '');
          const rawCategory = String(data.category || '');
          const lowerCat = rawCategory.trim().toLowerCase();
          const isExplicitCertificate =
            lowerCat === 'certificate' || lowerCat === 'certificates';
          const resolvedCategory =
            deck === 'badge-gym' &&
            (isLegacyCredlyBadge(d.id, imageUrl) || !isExplicitCertificate)
              ? 'Badge'
              : isExplicitCertificate
                ? 'Certificate'
                : deck === 'guild-hall' && lowerCat === 'debate club'
                  ? 'Club Involvements'
                  : rawCategory;
          return {
            id: d.id,
            deckId: deck,
            title,
            subtitle: String(data.subtitle || ''),
            summary: String(data.summary || ''),
            details: String(data.details || ''),
            imageUrl,
            galleryImages: Array.isArray(data.galleryImages)
              ? data.galleryImages.map(String).filter(Boolean).slice(0, 24)
              : [],
            category: resolvedCategory,
            tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
            specs: Array.isArray(data.specs)
              ? data.specs.map((s: { label?: string; value?: string }) => ({
                  label: String(s?.label || ''),
                  value: String(s?.value || ''),
                }))
              : [],
            externalUrl: String(data.externalUrl || ''),
            externalLabel: String(data.externalLabel || ''),
            accentTone: (VALID_TONES.includes(data.accentTone) ? data.accentTone : 'cyan') as AccentTone,
            order: typeof data.order === 'number' ? data.order : 1,
            ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
            isSeededFallback: false,
          };
        });
        // If newly introduced sections or milestones have no Firestore docs yet, show their starter items until edited/dismissed
        const existingDecks = new Set(fetched.map((c) => c.deckId));
        const existingIds = new Set(fetched.map((c) => c.id));
        const existingEduTitles = new Set(
          fetched.filter((c) => c.deckId === 'education').map((c) => c.title.trim().toLowerCase())
        );
        const dismissedIds = readDismissedStarterIds();

        const missingStarters = STARTER_CARDS.filter((c) => {
          if (dismissedIds.has(c.id)) return false;
          if (c.deckId === 'education') {
            return !existingIds.has(c.id) && !existingEduTitles.has(c.title.trim().toLowerCase());
          }
          return (
            (c.deckId === 'skills' || c.deckId === 'favorite-artworks') &&
            !existingDecks.has(c.deckId)
          );
        });
        setCards([...fetched, ...missingStarters]);
        setUsingFirestoreData(true);
      }
    } catch (error) {
      // Keep starter cards visible if rules aren't deployed yet or network drops, while logging structured error
      console.warn('Could not read live Firestore cards, using local starter decks.', error);
      setCards(STARTER_CARDS);
      setUsingFirestoreData(false);
    } finally {
      setCardsLoading(false);
    }
  }, []);

  const loadCloudinarySettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'cloudinary'));
      if (snap.exists()) {
        const data = snap.data();
        setCloudinarySettings({
          cloudName: String(data.cloudName || import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || ''),
          uploadPreset: String(
            data.uploadPreset || import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || ''
          ),
        });
      }
    } catch {
      // Settings doc may not exist yet; keep env defaults silently
    }
  }, []);

  const loadProfileLinks = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'profiles'));
      if (snap.exists()) {
        const data = snap.data();
        const next: ProfileLinks = {
          behance: String(data.behance || ''),
          grabcad: String(data.grabcad || ''),
        };
        setProfileLinks(next);
        try {
          localStorage.setItem('ahnaf_portfolio_profile_links_v1', JSON.stringify(next));
        } catch {
          // Ignore storage write errors
        }
      }
    } catch {
      // Profiles doc may not exist yet; keep local values silently
    }
  }, []);

  const loadHubCards = useCallback(async () => {
    const merged: HubCardOverrides = { ...DEFAULT_HUB_CARD_OVERRIDES };
    let foundAny = false;

    const applyOverrideEntry = (key: HubOptionKey, item: Partial<HubCardOverride> | undefined) => {
      if (!item || typeof item.pillLabel !== 'string' || !item.pillLabel.trim()) return;
      const rawLabel = item.pillLabel.trim().slice(0, 60);
      const normalizedLabel =
        key === 'opt_credentials' && rawLabel === 'Credentials'
          ? 'Certificates'
          : key === 'opt_media_movies' && rawLabel === 'Movies'
            ? 'Movies and Series'
            : rawLabel;
      merged[key] = {
        pillLabel: normalizedLabel,
        leadStatement:
          typeof item.leadStatement === 'string' && item.leadStatement.trim()
            ? item.leadStatement.trim().slice(0, 180)
            : DEFAULT_HUB_CARD_OVERRIDES[key].leadStatement,
        supportingStatement:
          typeof item.supportingStatement === 'string'
            ? item.supportingStatement.trim().slice(0, 240)
            : DEFAULT_HUB_CARD_OVERRIDES[key].supportingStatement,
        accentTone: VALID_TONES.includes(item.accentTone as AccentTone)
          ? (item.accentTone as AccentTone)
          : DEFAULT_HUB_CARD_OVERRIDES[key].accentTone,
      };
      foundAny = true;
    };

    try {
      const legacySnap = await getDoc(doc(db, 'settings', 'hubCards'));
      if (legacySnap.exists()) {
        const data = legacySnap.data();
        for (const key of HUB_OPTION_KEYS) {
          applyOverrideEntry(key, data[key] as Partial<HubCardOverride> | undefined);
        }
      }
    } catch {
      // Legacy settings/hubCards doc may not exist yet
    }

    try {
      const overridesSnap = await getDocs(query(collection(db, 'hubCardOverrides'), limit(30)));
      overridesSnap.docs.forEach((d) => {
        if (HUB_OPTION_KEYS.includes(d.id as HubOptionKey)) {
          applyOverrideEntry(d.id as HubOptionKey, d.data() as Partial<HubCardOverride>);
        }
      });
    } catch {
      // hubCardOverrides collection may be empty
    }

    if (foundAny) {
      setHubCardOverrides(merged);
      try {
        localStorage.setItem('ahnaf_portfolio_hub_cards_v1', JSON.stringify(merged));
      } catch {
        // Ignore storage write errors
      }
    }
  }, []);

  const loadPortfolioMenu = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'settings', 'portfolioMenu'));
      if (snap.exists()) {
        const data = snap.data();
        const merged: PortfolioMenuSettings = {
          ...DEFAULT_PORTFOLIO_MENU_SETTINGS,
          eyebrow:
            typeof data.eyebrow === 'string'
              ? data.eyebrow.trim().slice(0, 100)
              : DEFAULT_PORTFOLIO_MENU_SETTINGS.eyebrow,
          heading:
            typeof data.heading === 'string' && data.heading.trim()
              ? data.heading.trim().slice(0, 80)
              : DEFAULT_PORTFOLIO_MENU_SETTINGS.heading,
          subheading:
            typeof data.subheading === 'string'
              ? data.subheading.trim().slice(0, 280)
              : DEFAULT_PORTFOLIO_MENU_SETTINGS.subheading,
        };
        for (const key of PORTFOLIO_MENU_KEYS) {
          const item = data[key] as Partial<PortfolioMenuCardOverride> | undefined;
          if (item && typeof item.title === 'string' && item.title.trim()) {
            const rawTitle = item.title.trim().slice(0, 60);
            const normalizedTitle =
              key === 'dir_credentials_skills' && rawTitle === 'Credentials & Skills'
                ? 'Credentials'
                : rawTitle;
            const rawKicker =
              typeof item.kicker === 'string'
                ? item.kicker.trim().slice(0, 100)
                : DEFAULT_PORTFOLIO_MENU_SETTINGS[key].kicker;
            const normalizedKicker =
              key === 'dir_credentials_skills' && rawKicker === 'Badges · Software · Languages'
                ? 'Certificates · Skills · Badges'
                : rawKicker;
            merged[key] = {
              title: normalizedTitle,
              kicker: normalizedKicker,
              description:
                typeof item.description === 'string'
                  ? item.description.trim().slice(0, 260)
                  : DEFAULT_PORTFOLIO_MENU_SETTINGS[key].description,
              accentTone: VALID_TONES.includes(item.accentTone as AccentTone)
                ? (item.accentTone as AccentTone)
                : DEFAULT_PORTFOLIO_MENU_SETTINGS[key].accentTone,
            };
          }
        }
        setPortfolioMenu(merged);
        try {
          localStorage.setItem('ahnaf_portfolio_menu_v1', JSON.stringify(merged));
        } catch {
          // Ignore storage write errors
        }
      }
    } catch {
      // portfolioMenu doc may not exist yet; keep defaults silently
    }
  }, []);

  const loadCustomSegments = useCallback(async () => {
    try {
      const q = query(collection(db, 'customSegments'), orderBy('order', 'asc'), limit(100));
      const snap = await getDocs(q);
      const list: CustomSegment[] = snap.docs
        .map((d) => {
          const data = d.data();
          const scope = VALID_SEGMENT_SCOPES.includes(data.scope)
            ? (data.scope as CustomSegmentScope)
            : 'portfolio';
          const layout = VALID_SEGMENT_LAYOUTS.includes(data.layout)
            ? (data.layout as CustomSegmentLayout)
            : 'list';
          const accentTone = VALID_TONES.includes(data.accentTone)
            ? (data.accentTone as AccentTone)
            : 'cyan';
          const title = String(data.title || '').trim();
          if (!title) return null;
          return {
            id: d.id,
            scope,
            title,
            headline: String(data.headline || ''),
            description: String(data.description || ''),
            layout,
            accentTone,
            order: typeof data.order === 'number' ? data.order : 1,
            ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
          } as CustomSegment;
        })
        .filter((s): s is CustomSegment => s !== null);
      setCustomSegments(list);
      try {
        localStorage.setItem(CUSTOM_SEGMENTS_STORAGE_KEY, JSON.stringify(list));
      } catch {
        // Ignore storage write errors
      }
    } catch {
      // customSegments collection may be empty or rules pending deploy; keep local cache
    }
  }, []);

  const loadPageSubtexts = useCallback(async () => {
    try {
      const q = query(collection(db, 'pageSubtexts'), limit(60));
      const snap = await getDocs(q);
      const next: PageSubtexts = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        if (typeof data.text === 'string') {
          next[d.id] = data.text.slice(0, 500);
        }
      });
      setPageSubtexts(next);
      try {
        localStorage.setItem(PAGE_SUBTEXTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
    } catch {
      // pageSubtexts collection may be empty or rules pending deploy; keep local cache
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void refreshCards();
    void loadProfileLinks();
    void loadHubCards();
    void loadPortfolioMenu();
    void loadCustomSegments();
    void loadPageSubtexts();
  }, [
    authReady,
    refreshCards,
    loadProfileLinks,
    loadHubCards,
    loadPortfolioMenu,
    loadCustomSegments,
    loadPageSubtexts,
  ]);

  useEffect(() => {
    if (!authReady) return;
    if (isOwner) {
      void loadCloudinarySettings();
    } else {
      setCloudinarySettings({
        cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() || '',
        uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() || '',
      });
    }
  }, [authReady, isOwner, loadCloudinarySettings]);

  const signInAsOwner = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (isVerifiedOwner(result.user)) {
        return { ok: true, message: 'Owner Admin unlocked' };
      }
      await signOut(auth);
      return {
        ok: false,
        message: 'Signed-in Google account is not authorized as portfolio owner.',
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign-in cancelled';
      return { ok: false, message };
    }
  }, []);

  const signOutOwner = useCallback(async () => {
    await signOut(auth);
  }, []);

  const createCard = useCallback(
    async (draft: CardDraftInput) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can add cards.');
      }
      const clean = sanitizeCardPayload(draft);
      try {
        if (!usingFirestoreData) {
          const batch = writeBatch(db);
          for (const item of STARTER_CARDS) {
            const seedClean = sanitizeCardPayload(item);
            const seedRef = doc(db, 'cards', item.id);
            batch.set(seedRef, {
              ...seedClean,
              ownerId: auth.currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          const newRef = doc(collection(db, 'cards'));
          batch.set(newRef, {
            ...clean,
            ownerId: auth.currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } else {
          await addDoc(collection(db, 'cards'), {
            ...clean,
            ownerId: auth.currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refreshCards();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'cards');
      }
    },
    [isOwner, refreshCards, usingFirestoreData]
  );

  const updateCard = useCallback(
    async (cardId: string, draft: CardDraftInput) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can edit cards.');
      }
      const clean = sanitizeCardPayload(draft);
      const targetCard = cards.find((c) => c.id === cardId);

      // If Firestore cards collection is still empty, seed all starter cards deterministically with this edit applied
      if (!usingFirestoreData) {
        try {
          const batch = writeBatch(db);
          for (const item of STARTER_CARDS) {
            const payload = item.id === cardId ? clean : sanitizeCardPayload(item);
            const ref = doc(db, 'cards', item.id);
            batch.set(ref, {
              ...payload,
              ownerId: auth.currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
          await refreshCards();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'cards');
        }
        return;
      }

      // If editing a seeded fallback card, persist it (and any unsaved sibling starters) without overwriting existing Firestore docs
      if (targetCard?.isSeededFallback) {
        try {
          const batch = writeBatch(db);
          const alreadyPersistedIds = new Set(
            cards.filter((c) => !c.isSeededFallback).map((c) => c.id)
          );
          const dismissedIds = readDismissedStarterIds();
          const deckStarters = STARTER_CARDS.filter(
            (item) =>
              item.deckId === targetCard.deckId &&
              (item.id === cardId || (!alreadyPersistedIds.has(item.id) && !dismissedIds.has(item.id)))
          );
          for (const item of deckStarters) {
            const payload = item.id === cardId ? clean : sanitizeCardPayload(item);
            const ref = doc(db, 'cards', item.id);
            batch.set(ref, {
              ...payload,
              ownerId: auth.currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
          await refreshCards();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'cards');
        }
        return;
      }

      const targetPath = `cards/${cardId}`;
      try {
        await updateDoc(doc(db, 'cards', cardId), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
        await refreshCards();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, targetPath);
      }
    },
    [cards, isOwner, refreshCards, usingFirestoreData]
  );

  const batchUpdateCardSubtitles = useCallback(
    async (updates: { id: string; subtitle: string }[]): Promise<number> => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can update cards.');
      }
      const persistedUpdates = updates.filter((u) => {
        const card = cards.find((c) => c.id === u.id);
        return card && !card.isSeededFallback && u.subtitle.trim().length > 0;
      });
      if (persistedUpdates.length === 0) return 0;

      try {
        const batch = writeBatch(db);
        for (const item of persistedUpdates) {
          batch.update(doc(db, 'cards', item.id), {
            subtitle: item.subtitle.trim().slice(0, 140),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        await refreshCards();
        return persistedUpdates.length;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'cards');
      }
    },
    [cards, isOwner, refreshCards]
  );

  const deleteCard = useCallback(
    async (cardId: string) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can delete cards.');
      }
      const targetCard = cards.find((c) => c.id === cardId);

      if (!usingFirestoreData) {
        try {
          const batch = writeBatch(db);
          for (const item of STARTER_CARDS) {
            if (item.id === cardId) continue;
            const seedClean = sanitizeCardPayload(item);
            const ref = doc(db, 'cards', item.id);
            batch.set(ref, {
              ...seedClean,
              ownerId: auth.currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
          await refreshCards();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'cards');
        }
        return;
      }

      if (targetCard?.isSeededFallback) {
        addDismissedStarterId(cardId);
        setCards((prev) => prev.filter((c) => c.id !== cardId));
        return;
      }

      const targetPath = `cards/${cardId}`;
      try {
        await deleteDoc(doc(db, 'cards', cardId));
        await refreshCards();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, targetPath);
      }
    },
    [cards, isOwner, refreshCards, usingFirestoreData]
  );

  const duplicateIds = useMemo(() => {
    if (!usingFirestoreData) return [] as string[];
    const seen = new Map<string, PortfolioCard>();
    const dupes: string[] = [];
    for (const card of cards) {
      const key =
        card.deckId === 'badge-gym' ||
        card.deckId === 'media-vault' ||
        card.deckId === 'favorite-artworks' ||
        card.deckId === 'custom-segment'
          ? `${card.deckId}::${card.category.trim().toLowerCase()}::${card.title.trim().toLowerCase()}`
          : `${card.deckId}::${card.title.trim().toLowerCase()}`;
      const existingCard = seen.get(key);
      if (!existingCard) {
        seen.set(key, card);
      } else {
        // Prefer keeping cards that have real permanent / cloud artwork over broken legacy /assets/badges/ paths
        const existingBroken = existingCard.imageUrl.startsWith('/assets/badges/');
        const nextBroken = card.imageUrl.startsWith('/assets/badges/');
        if (existingBroken && !nextBroken) {
          dupes.push(existingCard.id);
          seen.set(key, card);
        } else {
          dupes.push(card.id);
        }
      }
    }
    return dupes;
  }, [cards, usingFirestoreData]);

  const deduplicateCloudCards = useCallback(async (): Promise<number> => {
    if (!auth.currentUser || !isOwner) {
      throw new Error('Only the verified portfolio owner can clean duplicate cards.');
    }
    if (duplicateIds.length === 0) return 0;
    try {
      const batch = writeBatch(db);
      for (const id of duplicateIds) {
        batch.delete(doc(db, 'cards', id));
      }
      await batch.commit();
      await refreshCards();
      return duplicateIds.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'cards');
    }
  }, [duplicateIds, isOwner, refreshCards]);

  const seedStarterCardsToCloud = useCallback(async () => {
    if (!auth.currentUser || !isOwner) {
      throw new Error('Only the verified portfolio owner can sync starter cards.');
    }
    try {
      const batch = writeBatch(db);
      for (const item of STARTER_CARDS) {
        const clean = sanitizeCardPayload(item);
        const ref = doc(db, 'cards', item.id);
        batch.set(ref, {
          ...clean,
          ownerId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await refreshCards();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'cards');
    }
  }, [isOwner, refreshCards]);

  const saveCloudinarySettings = useCallback(
    async (settings: CloudinarySettings) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can update upload settings.');
      }
      const cloudName = settings.cloudName.trim().slice(0, 120);
      const uploadPreset = settings.uploadPreset.trim().slice(0, 120);
      try {
        await setDoc(doc(db, 'settings', 'cloudinary'), {
          cloudName,
          uploadPreset,
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
        setCloudinarySettings({ cloudName, uploadPreset });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'settings/cloudinary');
      }
    },
    [isOwner]
  );

  const saveProfileLinks = useCallback(
    async (links: ProfileLinks): Promise<boolean> => {
      const behance = links.behance.trim().slice(0, 400);
      const grabcad = links.grabcad.trim().slice(0, 400);
      const clean = { behance, grabcad };
      setProfileLinks(clean);
      try {
        localStorage.setItem('ahnaf_portfolio_profile_links_v1', JSON.stringify(clean));
      } catch {
        // Ignore storage write errors
      }

      if (!auth.currentUser || !isOwner) {
        return false;
      }

      try {
        await setDoc(doc(db, 'settings', 'profiles'), {
          behance,
          grabcad,
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'settings/profiles');
      }
    },
    [isOwner]
  );

  const saveHubCardOverride = useCallback(
    async (optionKey: HubOptionKey, next: HubCardOverride) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can edit hub cards.');
      }
      const cleanEntry: HubCardOverride = {
        pillLabel: next.pillLabel.trim().slice(0, 60),
        leadStatement: next.leadStatement.trim().slice(0, 180),
        supportingStatement: next.supportingStatement.trim().slice(0, 240),
        accentTone: VALID_TONES.includes(next.accentTone) ? next.accentTone : 'cyan',
      };
      if (!cleanEntry.pillLabel || !cleanEntry.leadStatement) {
        throw new Error('Card title and headline are required.');
      }

      const nextAll = { ...DEFAULT_HUB_CARD_OVERRIDES } as HubCardOverrides;
      for (const key of HUB_OPTION_KEYS) {
        const source = key === optionKey ? cleanEntry : hubCardOverrides[key];
        const fallback = DEFAULT_HUB_CARD_OVERRIDES[key];
        const pill = source?.pillLabel?.trim().slice(0, 60) || fallback.pillLabel;
        const lead = source?.leadStatement?.trim().slice(0, 180) || fallback.leadStatement;
        const support =
          typeof source?.supportingStatement === 'string'
            ? source.supportingStatement.trim().slice(0, 240)
            : fallback.supportingStatement;
        const tone = VALID_TONES.includes(source?.accentTone as AccentTone)
          ? (source.accentTone as AccentTone)
          : fallback.accentTone;

        nextAll[key] = {
          pillLabel: pill,
          leadStatement: lead,
          supportingStatement: support,
          accentTone: tone,
        };
      }

      try {
        await setDoc(doc(db, 'hubCardOverrides', optionKey), {
          pillLabel: cleanEntry.pillLabel,
          leadStatement: cleanEntry.leadStatement,
          supportingStatement: cleanEntry.supportingStatement,
          accentTone: cleanEntry.accentTone,
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
        setHubCardOverrides(nextAll);
        try {
          localStorage.setItem('ahnaf_portfolio_hub_cards_v1', JSON.stringify(nextAll));
        } catch {
          // Ignore storage errors
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `hubCardOverrides/${optionKey}`);
      }
    },
    [hubCardOverrides, isOwner]
  );

  const savePortfolioMenuHeader = useCallback(
    async (header: { eyebrow: string; heading: string; subheading: string }) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can edit the Explore Portfolio menu.');
      }
      const cleanHeading = header.heading.trim().slice(0, 80);
      if (!cleanHeading) {
        throw new Error('Menu heading is required.');
      }
      const nextMenu: PortfolioMenuSettings = {
        ...portfolioMenu,
        eyebrow: header.eyebrow.trim().slice(0, 100),
        heading: cleanHeading,
        subheading: header.subheading.trim().slice(0, 280),
      };
      try {
        await setDoc(doc(db, 'settings', 'portfolioMenu'), {
          ...nextMenu,
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
        setPortfolioMenu(nextMenu);
        try {
          localStorage.setItem('ahnaf_portfolio_menu_v1', JSON.stringify(nextMenu));
        } catch {
          // Ignore storage errors
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'settings/portfolioMenu');
      }
    },
    [isOwner, portfolioMenu]
  );

  const savePortfolioMenuCard = useCallback(
    async (key: PortfolioMenuKey, next: PortfolioMenuCardOverride) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can edit the Explore Portfolio menu.');
      }
      const cleanCard: PortfolioMenuCardOverride = {
        title: next.title.trim().slice(0, 60),
        kicker: next.kicker.trim().slice(0, 100),
        description: next.description.trim().slice(0, 260),
        accentTone: VALID_TONES.includes(next.accentTone) ? next.accentTone : 'cyan',
      };
      if (!cleanCard.title) {
        throw new Error('Section title is required.');
      }
      const nextMenu: PortfolioMenuSettings = {
        ...portfolioMenu,
        [key]: cleanCard,
      };
      try {
        await setDoc(doc(db, 'settings', 'portfolioMenu'), {
          ...nextMenu,
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
        setPortfolioMenu(nextMenu);
        try {
          localStorage.setItem('ahnaf_portfolio_menu_v1', JSON.stringify(nextMenu));
        } catch {
          // Ignore storage errors
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'settings/portfolioMenu');
      }
    },
    [isOwner, portfolioMenu]
  );

  const createCustomSegment = useCallback(
    async (draft: CustomSegmentDraftInput): Promise<CustomSegment> => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can add segments.');
      }
      const clean = sanitizeSegmentPayload(draft);
      try {
        const docRef = await addDoc(collection(db, 'customSegments'), {
          ...clean,
          ownerId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const created: CustomSegment = {
          id: docRef.id,
          ...clean,
          ownerId: auth.currentUser.uid,
        };
        await loadCustomSegments();
        return created;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'customSegments');
      }
    },
    [isOwner, loadCustomSegments]
  );

  const updateCustomSegment = useCallback(
    async (segmentId: string, draft: CustomSegmentDraftInput, previousTitle?: string) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can edit segments.');
      }
      const clean = sanitizeSegmentPayload(draft);
      try {
        await updateDoc(doc(db, 'customSegments', segmentId), {
          ...clean,
          updatedAt: serverTimestamp(),
        });

        // Keep cards assigned to an inline category segment synced when its heading is renamed
        const oldTitle = previousTitle?.trim();
        const inlineScopeToDeck: Partial<Record<CustomSegmentScope, DeckId>> = {
          skills: 'skills',
          education: 'education',
          'guild-hall': 'guild-hall',
          'art-studio': 'art-studio',
          photography: 'photography',
        };
        const inlineDeck = inlineScopeToDeck[clean.scope];
        if (inlineDeck && oldTitle && oldTitle !== clean.title) {
          const matching = cards.filter(
            (c) =>
              c.deckId === inlineDeck &&
              !c.isSeededFallback &&
              c.category.trim().toLowerCase() === oldTitle.toLowerCase()
          );
          if (matching.length > 0) {
            const batch = writeBatch(db);
            for (const c of matching) {
              batch.update(doc(db, 'cards', c.id), {
                category: clean.title.slice(0, 40),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
            await refreshCards();
          }
        }
        await loadCustomSegments();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `customSegments/${segmentId}`);
      }
    },
    [cards, isOwner, loadCustomSegments, refreshCards]
  );

  const deleteCustomSegment = useCallback(
    async (segmentId: string) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can delete segments.');
      }
      try {
        await deleteDoc(doc(db, 'customSegments', segmentId));
        await loadCustomSegments();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `customSegments/${segmentId}`);
      }
    },
    [isOwner, loadCustomSegments]
  );

  const savePageSubtext = useCallback(
    async (pageKey: string, text: string) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can edit page subtext.');
      }
      const safeKey = pageKey.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
      if (!safeKey) {
        throw new Error('Invalid page key.');
      }
      const cleanText = text.trim().slice(0, 500);
      try {
        await setDoc(doc(db, 'pageSubtexts', safeKey), {
          text: cleanText,
          updatedBy: auth.currentUser.uid,
          updatedAt: serverTimestamp(),
        });
        setPageSubtexts((prev) => {
          const next = { ...prev, [safeKey]: cleanText };
          try {
            localStorage.setItem(PAGE_SUBTEXTS_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `pageSubtexts/${safeKey}`);
      }
    },
    [isOwner]
  );

  const resetPageSubtext = useCallback(
    async (pageKey: string) => {
      if (!auth.currentUser || !isOwner) {
        throw new Error('Only the verified portfolio owner can reset page subtext.');
      }
      const safeKey = pageKey.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
      if (!safeKey) return;
      try {
        await deleteDoc(doc(db, 'pageSubtexts', safeKey));
        setPageSubtexts((prev) => {
          const next = { ...prev };
          delete next[safeKey];
          try {
            localStorage.setItem(PAGE_SUBTEXTS_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `pageSubtexts/${safeKey}`);
      }
    },
    [isOwner]
  );

  const value = useMemo<PortfolioContextValue>(
    () => ({
      user,
      authReady,
      isOwner,
      cards,
      cardsLoading,
      usingFirestoreData,
      cloudinarySettings,
      profileLinks,
      hubCardOverrides,
      portfolioMenu,
      customSegments,
      pageSubtexts,
      duplicateCount: duplicateIds.length,
      signInAsOwner,
      signOutOwner,
      refreshCards,
      createCard,
      updateCard,
      batchUpdateCardSubtitles,
      deleteCard,
      deduplicateCloudCards,
      seedStarterCardsToCloud,
      saveCloudinarySettings,
      saveProfileLinks,
      saveHubCardOverride,
      savePortfolioMenuHeader,
      savePortfolioMenuCard,
      createCustomSegment,
      updateCustomSegment,
      deleteCustomSegment,
      savePageSubtext,
      resetPageSubtext,
    }),
    [
      user,
      authReady,
      isOwner,
      cards,
      cardsLoading,
      usingFirestoreData,
      cloudinarySettings,
      profileLinks,
      hubCardOverrides,
      portfolioMenu,
      customSegments,
      pageSubtexts,
      duplicateIds.length,
      signInAsOwner,
      signOutOwner,
      refreshCards,
      createCard,
      updateCard,
      batchUpdateCardSubtitles,
      deleteCard,
      deduplicateCloudCards,
      seedStarterCardsToCloud,
      saveCloudinarySettings,
      saveProfileLinks,
      saveHubCardOverride,
      savePortfolioMenuHeader,
      savePortfolioMenuCard,
      createCustomSegment,
      updateCustomSegment,
      deleteCustomSegment,
      savePageSubtext,
      resetPageSubtext,
    ]
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside PortfolioProvider');
  }
  return ctx;
}
