export type StageType =
  | 'home'
  | 'portfolio'
  | 'hub'
  | 'deck'
  | 'skills'
  | 'designs'
  | 'robotics'
  | 'education'
  | 'experiences'
  | 'favorite-media'
  | 'certificates'
  | 'photography'
  | 'custom-segment';

export type HubId = 'credentials-skills' | 'projects' | 'favorite-media';

export type CustomSegmentScope =
  | 'portfolio'
  | 'hub-credentials'
  | 'hub-projects'
  | 'hub-favorite-media'
  | 'skills'
  | 'education'
  | 'guild-hall'
  | 'art-studio'
  | 'photography';

export type CustomSegmentLayout = 'showcase' | 'gallery' | 'list' | 'timeline';

export interface CustomSegment {
  id: string;
  scope: CustomSegmentScope;
  title: string;
  headline: string;
  description: string;
  layout: CustomSegmentLayout;
  accentTone: AccentTone;
  order: number;
  ownerId?: string;
}

export type PageSubtexts = Record<string, string>;

export type HubOptionKey =
  | 'opt_credentials'
  | 'opt_skills'
  | 'opt_badges'
  | 'opt_cad_lab'
  | 'opt_robotics'
  | 'opt_media_artworks'
  | 'opt_media_movies'
  | 'opt_media_books'
  | 'opt_media_games'
  | 'opt_media_videos';

export interface HubCardOverride {
  pillLabel: string;
  leadStatement: string;
  supportingStatement: string;
  accentTone: AccentTone;
}

export type HubCardOverrides = Record<HubOptionKey, HubCardOverride>;

export type PortfolioMenuKey =
  | 'dir_credentials_skills'
  | 'dir_education'
  | 'dir_experiences'
  | 'dir_projects'
  | 'dir_designs'
  | 'dir_favorite_media';

export interface PortfolioMenuCardOverride {
  title: string;
  kicker: string;
  description: string;
  accentTone: AccentTone;
}

export interface PortfolioMenuSettings {
  eyebrow: string;
  heading: string;
  subheading: string;
  dir_credentials_skills: PortfolioMenuCardOverride;
  dir_education: PortfolioMenuCardOverride;
  dir_experiences: PortfolioMenuCardOverride;
  dir_projects: PortfolioMenuCardOverride;
  dir_designs: PortfolioMenuCardOverride;
  dir_favorite_media: PortfolioMenuCardOverride;
}

export type DeckId =
  | 'badge-gym'
  | 'skills'
  | 'education'
  | 'guild-hall'
  | 'cad-lab'
  | 'robotics-workshop'
  | 'art-studio'
  | 'media-vault'
  | 'favorite-artworks'
  | 'photography'
  | 'custom-segment';

export type AccentTone = 'slate' | 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose';

export type MediaCategory = 'All' | 'Movies' | 'Books' | 'Video Games';

export type DeckSectionFilter =
  | 'Movies'
  | 'Books'
  | 'Video Games'
  | 'Artwork'
  | 'Video'
  | 'Certificate'
  | 'Badge';

export type ScenePresetId = 'hall-of-origin';

export type DarkraiSpriteMode = 'official' | 'pixel';

export type MapLightingMode = 'day' | 'dusk' | 'night';

export type CharacterMode = 'darkrai' | 'trainer-darkrai';

export interface CardSpec {
  label: string;
  value: string;
}

export interface PortfolioCard {
  id: string;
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
  ownerId?: string;
  isSeededFallback?: boolean;
}

export interface BuildingMeta {
  id: DeckId;
  name: string;
  shortName: string;
  subtitle: string;
  description: string;
  accentTone: AccentTone;
  backgroundImage?: string;
  credlyUrl?: string;
  leadershipBanner?: {
    eyebrow: string;
    title: string;
    summary: string;
  };
}

export interface MapCollisionBox {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export interface MapDoorway {
  deckId: DeckId;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  radius: number;
}

export interface TownMapConfig {
  mapImage: string;
  fallbackMapImage?: string;
  overheadImage?: string;
  width: number;
  height: number;
  tileSize: number;
  spawn: { x: number; y: number };
  collisions: MapCollisionBox[];
  doorways: MapDoorway[];
}

export interface CloudinarySettings {
  cloudName: string;
  uploadPreset: string;
}

export interface ProfileLinks {
  behance: string;
  grabcad: string;
}

export interface ScenePresetOption {
  id: ScenePresetId;
  name: string;
  eyebrow: string;
  description: string;
  swatch: string;
}
