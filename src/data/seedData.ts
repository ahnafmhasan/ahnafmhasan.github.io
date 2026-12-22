import {
  AccentTone,
  BuildingMeta,
  DeckId,
  DeckSectionFilter,
  HubCardOverrides,
  HubId,
  HubOptionKey,
  PortfolioCard,
  PortfolioMenuSettings,
  ScenePresetOption,
} from '../types/portfolio';

export const OWNER_EMAIL = 'ahnafhasan2006@gmail.com';
export const CREDLY_PROFILE_URL = 'https://www.credly.com/users/ahnaf-mahmud-hasan';

export const SOCIAL_LINKS = {
  linkedin: 'https://www.linkedin.com/in/ahnaf-mahmud-hasan-a8289832a/',
  credly: CREDLY_PROFILE_URL,
  behance: '',
  grabcad: '',
  email: OWNER_EMAIL,
  resumePdf: '/assets/resume.pdf',
};

export const SCENE_PRESETS: ScenePresetOption[] = [
  {
    id: 'hall-of-origin',
    name: 'Hall of Origin',
    eyebrow: 'Sinnoh · Hall of Origin',
    description: 'Arceus & Creation Trio artwork with drifting celestial dust',
    swatch: 'linear-gradient(135deg, #273245 0%, #667387 52%, #181e2c 100%)',
  },
];

export interface HomeNavItem {
  id: string;
  label: string;
  target: { kind: 'hub'; hubId: HubId } | { kind: 'deck'; deckId: DeckId };
}

export const HOME_NAV_ITEMS: HomeNavItem[] = [
  {
    id: 'nav-credentials-skills',
    label: 'Credentials',
    target: { kind: 'hub', hubId: 'credentials-skills' },
  },
  { id: 'nav-education', label: 'Education', target: { kind: 'deck', deckId: 'education' } },
  { id: 'nav-experiences', label: 'Experiences', target: { kind: 'deck', deckId: 'guild-hall' } },
  { id: 'nav-projects', label: 'Projects', target: { kind: 'hub', hubId: 'projects' } },
  { id: 'nav-designs', label: 'Designs', target: { kind: 'deck', deckId: 'art-studio' } },
  { id: 'nav-photography', label: 'Photography', target: { kind: 'deck', deckId: 'photography' } },
  {
    id: 'nav-favorite-media',
    label: 'Favorite Media',
    target: { kind: 'hub', hubId: 'favorite-media' },
  },
];

export interface HubOptionConfig {
  id: HubOptionKey;
  pillLabel: string;
  leadStatement: string;
  supportingStatement: string;
  accentTone: AccentTone;
  target:
    | { kind: 'deck'; deckId: DeckId; sectionFilter?: DeckSectionFilter }
    | { kind: 'skills' };
}

export interface HubConfig {
  id: HubId;
  title: string;
  description: string;
  accentTone: AccentTone;
  backgroundImage?: string;
  layout?: 'cards' | 'list';
  options: HubOptionConfig[];
}

export const HUB_CONFIGS: Record<HubId, HubConfig> = {
  'credentials-skills': {
    id: 'credentials-skills',
    title: 'Credentials',
    description:
      'Explore verified engineering certificates, technical software & programming skills, and earned badges.',
    accentTone: 'cyan',
    backgroundImage: '/assets/aistudio/1413185_0c105120.png',
    layout: 'cards',
    options: [
      {
        id: 'opt_credentials',
        pillLabel: 'Certificates',
        leadStatement: 'Academic, training, and competition certificates.',
        supportingStatement:
          'Browse completion certificates, workshop awards, and official course records.',
        accentTone: 'cyan',
        target: { kind: 'deck', deckId: 'badge-gym', sectionFilter: 'Certificate' },
      },
      {
        id: 'opt_skills',
        pillLabel: 'Skills',
        leadStatement: 'Software toolkit and programming languages.',
        supportingStatement:
          'Browse my structured list of engineering software, design tools, and coding languages.',
        accentTone: 'violet',
        target: { kind: 'skills' },
      },
      {
        id: 'opt_badges',
        pillLabel: 'Badges',
        leadStatement: 'Industry-verified SOLIDWORKS & PMI digital badges.',
        supportingStatement:
          'Inspect official CSWP, CSWA, Additive Manufacturing, and PMI Credly badges.',
        accentTone: 'amber',
        target: { kind: 'deck', deckId: 'badge-gym', sectionFilter: 'Badge' },
      },
    ],
  },
  projects: {
    id: 'projects',
    title: 'Projects',
    description:
      'Explore hands-on mechanical engineering builds across parametric 3D CAD and electromechanical robotics.',
    accentTone: 'emerald',
    layout: 'cards',
    options: [
      {
        id: 'opt_cad_lab',
        pillLabel: 'CAD Lab',
        leadStatement: 'Parametric assemblies, surfacing, and FEA studies.',
        supportingStatement:
          'Inspect SOLIDWORKS mechanisms, Onshape models, and Ansys structural validations.',
        accentTone: 'cyan',
        target: { kind: 'deck', deckId: 'cad-lab' },
      },
      {
        id: 'opt_robotics',
        pillLabel: 'Robotics / Electronics',
        leadStatement: 'Autonomous bots, mechanisms, and embedded electronics.',
        supportingStatement:
          'Explore custom 3D-printed hardware, sensor integration, and mechatronic control builds.',
        accentTone: 'emerald',
        target: { kind: 'deck', deckId: 'robotics-workshop' },
      },
    ],
  },
  'favorite-media': {
    id: 'favorite-media',
    title: 'Favorite Media',
    description:
      'A personal collection of the artworks, films, books, games, and videos that inspire my taste and storytelling.',
    accentTone: 'rose',
    backgroundImage: '/assets/aistudio/1267107_a8062d04.jpg',
    layout: 'list',
    options: [
      {
        id: 'opt_media_artworks',
        pillLabel: 'Artworks',
        leadStatement: 'Favorite illustrations, concept art, and visual studies.',
        supportingStatement:
          'Painterly landscapes, character art, and atmospheric visual pieces I admire.',
        accentTone: 'rose',
        target: { kind: 'deck', deckId: 'favorite-artworks', sectionFilter: 'Artwork' },
      },
      {
        id: 'opt_media_movies',
        pillLabel: 'Movies and Series',
        leadStatement: 'Films & series with unforgettable cinematography, scores, and craft.',
        supportingStatement:
          'Sci-fi epics, animated classics, series, and stories that linger long after the credits.',
        accentTone: 'rose',
        target: { kind: 'deck', deckId: 'media-vault', sectionFilter: 'Movies' },
      },
      {
        id: 'opt_media_books',
        pillLabel: 'Books',
        leadStatement: 'Literature, history, philosophy, and design thinking.',
        supportingStatement:
          'Non-fiction and classic reads that shape how I think about ideas and systems.',
        accentTone: 'rose',
        target: { kind: 'deck', deckId: 'media-vault', sectionFilter: 'Books' },
      },
      {
        id: 'opt_media_games',
        pillLabel: 'Games',
        leadStatement: 'Worlds, level design, and interactive adventures.',
        supportingStatement:
          'Sinnoh RPG nostalgia, hand-drawn metroidvanias, and open-air exploration classics.',
        accentTone: 'rose',
        target: { kind: 'deck', deckId: 'media-vault', sectionFilter: 'Video Games' },
      },
      {
        id: 'opt_media_videos',
        pillLabel: 'Favorite Videos',
        leadStatement: 'Curated video essays, documentaries, and short films.',
        supportingStatement:
          'Inspiring breakdowns, engineering deep-dives, and cinematic moments worth rewatching.',
        accentTone: 'rose',
        target: { kind: 'deck', deckId: 'favorite-artworks', sectionFilter: 'Video' },
      },
    ],
  },
};

export const DEFAULT_HUB_CARD_OVERRIDES: HubCardOverrides = {
  opt_credentials: {
    pillLabel: HUB_CONFIGS['credentials-skills'].options[0].pillLabel,
    leadStatement: HUB_CONFIGS['credentials-skills'].options[0].leadStatement,
    supportingStatement: HUB_CONFIGS['credentials-skills'].options[0].supportingStatement,
    accentTone: HUB_CONFIGS['credentials-skills'].options[0].accentTone,
  },
  opt_skills: {
    pillLabel: HUB_CONFIGS['credentials-skills'].options[1].pillLabel,
    leadStatement: HUB_CONFIGS['credentials-skills'].options[1].leadStatement,
    supportingStatement: HUB_CONFIGS['credentials-skills'].options[1].supportingStatement,
    accentTone: HUB_CONFIGS['credentials-skills'].options[1].accentTone,
  },
  opt_badges: {
    pillLabel: HUB_CONFIGS['credentials-skills'].options[2].pillLabel,
    leadStatement: HUB_CONFIGS['credentials-skills'].options[2].leadStatement,
    supportingStatement: HUB_CONFIGS['credentials-skills'].options[2].supportingStatement,
    accentTone: HUB_CONFIGS['credentials-skills'].options[2].accentTone,
  },
  opt_cad_lab: {
    pillLabel: HUB_CONFIGS.projects.options[0].pillLabel,
    leadStatement: HUB_CONFIGS.projects.options[0].leadStatement,
    supportingStatement: HUB_CONFIGS.projects.options[0].supportingStatement,
    accentTone: HUB_CONFIGS.projects.options[0].accentTone,
  },
  opt_robotics: {
    pillLabel: HUB_CONFIGS.projects.options[1].pillLabel,
    leadStatement: HUB_CONFIGS.projects.options[1].leadStatement,
    supportingStatement: HUB_CONFIGS.projects.options[1].supportingStatement,
    accentTone: HUB_CONFIGS.projects.options[1].accentTone,
  },
  opt_media_artworks: {
    pillLabel: HUB_CONFIGS['favorite-media'].options[0].pillLabel,
    leadStatement: HUB_CONFIGS['favorite-media'].options[0].leadStatement,
    supportingStatement: HUB_CONFIGS['favorite-media'].options[0].supportingStatement,
    accentTone: HUB_CONFIGS['favorite-media'].options[0].accentTone,
  },
  opt_media_movies: {
    pillLabel: HUB_CONFIGS['favorite-media'].options[1].pillLabel,
    leadStatement: HUB_CONFIGS['favorite-media'].options[1].leadStatement,
    supportingStatement: HUB_CONFIGS['favorite-media'].options[1].supportingStatement,
    accentTone: HUB_CONFIGS['favorite-media'].options[1].accentTone,
  },
  opt_media_books: {
    pillLabel: HUB_CONFIGS['favorite-media'].options[2].pillLabel,
    leadStatement: HUB_CONFIGS['favorite-media'].options[2].leadStatement,
    supportingStatement: HUB_CONFIGS['favorite-media'].options[2].supportingStatement,
    accentTone: HUB_CONFIGS['favorite-media'].options[2].accentTone,
  },
  opt_media_games: {
    pillLabel: HUB_CONFIGS['favorite-media'].options[3].pillLabel,
    leadStatement: HUB_CONFIGS['favorite-media'].options[3].leadStatement,
    supportingStatement: HUB_CONFIGS['favorite-media'].options[3].supportingStatement,
    accentTone: HUB_CONFIGS['favorite-media'].options[3].accentTone,
  },
  opt_media_videos: {
    pillLabel: HUB_CONFIGS['favorite-media'].options[4].pillLabel,
    leadStatement: HUB_CONFIGS['favorite-media'].options[4].leadStatement,
    supportingStatement: HUB_CONFIGS['favorite-media'].options[4].supportingStatement,
    accentTone: HUB_CONFIGS['favorite-media'].options[4].accentTone,
  },
};

export const DEFAULT_PORTFOLIO_MENU_SETTINGS: PortfolioMenuSettings = {
  eyebrow: 'Ahnaf Mahmud Hasan · Portfolio Directory',
  heading: 'Portfolio',
  subheading:
    'Choose any section below to explore my engineering credentials, academic background, projects, creative designs, and favorite media.',
  dir_credentials_skills: {
    title: 'Credentials',
    kicker: 'Certificates · Skills · Badges',
    description:
      'Industry-verified SOLIDWORKS & PMI certificates alongside technical software skills and earned badges.',
    accentTone: 'cyan',
  },
  dir_education: {
    title: 'Education',
    kicker: 'BUET · Academic Journey',
    description:
      'Mechanical Engineering undergraduate studies at BUET and foundational academic milestones.',
    accentTone: 'cyan',
  },
  dir_experiences: {
    title: 'Experiences',
    kicker: '3× Club Lead · Debate',
    description:
      'Executive student leadership across three college clubs paired with competitive parliamentary debate.',
    accentTone: 'cyan',
  },
  dir_projects: {
    title: 'Projects',
    kicker: 'CAD Lab · Robotics / Electronics',
    description:
      'Parametric SOLIDWORKS assemblies, Ansys simulations, autonomous robots, and embedded electronics.',
    accentTone: 'cyan',
  },
  dir_designs: {
    title: 'Designs',
    kicker: 'Illustrations · RPG Maker XP',
    description:
      'Original digital illustrations, lighting studies, tilesets, and atmospheric RPG Maker XP maps.',
    accentTone: 'cyan',
  },
  dir_favorite_media: {
    title: 'Favorite Media',
    kicker: 'Artworks · Movies & Series · Books · Games · Videos',
    description:
      'Five curated collections of the visual art, cinema, series, literature, games, and videos that inspire me.',
    accentTone: 'cyan',
  },
};

export const BUILDINGS: BuildingMeta[] = [
  {
    id: 'badge-gym',
    name: 'Credentials',
    shortName: 'Credentials',
    subtitle: 'Verified Engineering & Project Credentials',
    description:
      'Industry-verified certifications spanning parametric mechanical CAD, simulation fundamentals, and structured project execution.',
    accentTone: 'cyan',
    backgroundImage: '/assets/aistudio/1413185_0c105120.png',
    credlyUrl: CREDLY_PROFILE_URL,
  },
  {
    id: 'skills',
    name: 'Skills',
    shortName: 'Skills',
    subtitle: 'Software & Engineering Toolkit',
    description:
      'Software tools and technical capabilities spanning mechanical CAD, structural simulation, programming, and visual design.',
    accentTone: 'violet',
    backgroundImage: '/assets/aistudio/1413185_0c105120.png',
  },
  {
    id: 'education',
    name: 'Education',
    shortName: 'Education',
    subtitle: 'Academic Background & Engineering Foundations',
    description:
      'Mechanical Engineering undergraduate studies at BUET paired with foundational college and secondary academic milestones.',
    accentTone: 'emerald',
  },
  {
    id: 'guild-hall',
    name: 'Experiences',
    shortName: 'Experiences',
    subtitle: 'College Club Leadership & Parliamentary Debate',
    description:
      'Organizational leadership across three student engineering & campus societies paired with competitive parliamentary debate.',
    accentTone: 'violet',
    leadershipBanner: {
      eyebrow: 'College & Leadership Overview',
      title: '3× Club Lead · Debate',
      summary:
        'Led three student organizations spanning technical workshops, event logistics, and cross-campus collaboration alongside parliamentary debate competition.',
    },
  },
  {
    id: 'cad-lab',
    name: 'CAD Lab',
    shortName: 'CAD Lab',
    subtitle: 'SOLIDWORKS · Onshape · Ansys',
    description:
      'Parametric assemblies, tolerance-driven mechanical components, surfacing exercises, and finite element stress validations.',
    accentTone: 'cyan',
  },
  {
    id: 'robotics-workshop',
    name: 'Robotics / Electronics',
    shortName: 'Robotics / Electronics',
    subtitle: 'Autonomous Bots, Electronics & Mechatronics',
    description:
      'Integrated electromechanical builds combining custom 3D-printed mechanisms, circuits, sensor fusion, actuator sizing, and embedded control.',
    accentTone: 'emerald',
  },
  {
    id: 'art-studio',
    name: 'Designs',
    shortName: 'Designs',
    subtitle: 'Digital Illustrations & RPG Maker XP Maps',
    description:
      'Original tilesets, atmospheric RPG Maker XP environments, concept artwork, and digital illustrations.',
    accentTone: 'amber',
  },
  {
    id: 'media-vault',
    name: 'Movies & Series, Books & Games',
    shortName: 'Movies & Series, Books & Games',
    subtitle: 'Favorite Movies & Series, Books & Video Games',
    description:
      'A curated personal shelf of movies, series, books, and video games that shape how I think about stories, worlds, and craft.',
    accentTone: 'rose',
    backgroundImage: '/assets/aistudio/1267107_a8062d04.jpg',
  },
  {
    id: 'favorite-artworks',
    name: 'Favorite Artworks & Videos',
    shortName: 'Artworks & Videos',
    subtitle: 'Visual Art, Cinematography & Inspiring Videos',
    description:
      'A personal gallery of inspiring artworks, visual studies, video essays, and cinematic moments.',
    accentTone: 'amber',
    backgroundImage: '/assets/aistudio/1267107_a8062d04.jpg',
  },
  {
    id: 'photography',
    name: 'Photography',
    shortName: 'Photography',
    subtitle: 'Visual Frames · Street, Travel & Composition',
    description:
      'A curated 4-column visual mosaic of captured photographs, light studies, and quiet moments.',
    accentTone: 'slate',
  },
];

export const BUILDING_MAP: Record<DeckId, BuildingMeta> = BUILDINGS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DeckId, BuildingMeta>
);

export const STARTER_CARDS: PortfolioCard[] = [
  // 1. Badges (4 permanent official Credly badge PNGs)
  {
    id: 'seed-badge-cswp',
    deckId: 'badge-gym',
    title: 'Certified SOLIDWORKS Design Professional (CSWP)',
    subtitle: 'Dassault Systèmes · Mechanical Design',
    summary:
      'Verified mastery of parametric part modeling, design table configurations, multi-body edits, and complex mechanical assemblies.',
    details:
      'Passed all three timed CSWP examination segments covering parametric part modification, configuration management, mass property accuracy, and assembly mate diagnostics.',
    imageUrl: '/assets/aistudio/certified-solidworks-design-professional_9874967d.png',
    category: 'Badge',
    tags: ['SOLIDWORKS', 'Parametric CAD', 'Assemblies'],
    specs: [
      { label: 'Issuer', value: 'Dassault Systèmes' },
      { label: 'Level', value: 'Professional' },
      { label: 'Verification', value: 'Credly Verified' },
    ],
    externalUrl: CREDLY_PROFILE_URL,
    externalLabel: 'Verify on Credly',
    accentTone: 'rose',
    order: 1,
    isSeededFallback: true,
  },
  {
    id: 'seed-badge-cswa',
    deckId: 'badge-gym',
    title: 'Certified SOLIDWORKS Design Associate (CSWA)',
    subtitle: 'Dassault Systèmes · Mechanical Design',
    summary:
      'Foundational engineering design certification verifying sketching, feature modeling, drawing interpretation, and assembly fundamentals.',
    details:
      'Demonstrated fluency in 3D mechanical modeling workflows, reference geometry, engineering drawing views, and dimensional accuracy under timed exam conditions.',
    imageUrl: '/assets/aistudio/certified-solidworks-design-associate_a692067a.png',
    category: 'Badge',
    tags: ['SOLIDWORKS', '3D Modeling', 'Drafting'],
    specs: [
      { label: 'Issuer', value: 'Dassault Systèmes' },
      { label: 'Level', value: 'Associate' },
      { label: 'Verification', value: 'Credly Verified' },
    ],
    externalUrl: CREDLY_PROFILE_URL,
    externalLabel: 'Verify on Credly',
    accentTone: 'slate',
    order: 2,
    isSeededFallback: true,
  },
  {
    id: 'seed-badge-pmi',
    deckId: 'badge-gym',
    title: 'PMI Kickoff — Predictive Project Management',
    subtitle: 'Project Management Institute · Fundamentals of Predictive PM',
    summary:
      'Structured project scoping, milestone planning, stakeholder alignment, and disciplined schedule & risk tracking for engineering teams.',
    details:
      'Covers predictive project lifecycle planning, work breakdown structures, scope baselines, and risk management tailored to hardware and engineering initiatives.',
    imageUrl: '/assets/aistudio/fundamentals-of-predictive-project-management_59305ea5.png',
    category: 'Badge',
    tags: ['Project Management', 'Predictive PM', 'Planning'],
    specs: [
      { label: 'Issuer', value: 'Project Management Institute' },
      { label: 'Focus', value: 'Predictive Project Management' },
      { label: 'Verification', value: 'Credly Verified' },
    ],
    externalUrl: CREDLY_PROFILE_URL,
    externalLabel: 'Verify on Credly',
    accentTone: 'cyan',
    order: 3,
    isSeededFallback: true,
  },
  {
    id: 'seed-badge-am',
    deckId: 'badge-gym',
    title: 'Certified SOLIDWORKS Additive Manufacturing Associate',
    subtitle: 'Dassault Systèmes · Additive Manufacturing (CSWA-AM)',
    summary:
      'Verified expertise in 3D printing processes, design for additive manufacturing (DfAM), build orientation, supports, and material selection.',
    details:
      'Validates core additive manufacturing engineering knowledge including FFF, SLA, and SLS workflows, print tolerances, overhangs, and structural optimization for 3D-printed parts.',
    imageUrl: '/assets/aistudio/certified-solidworks-additive-manufacturing-associa_4d13e8fa.png',
    category: 'Badge',
    tags: ['SOLIDWORKS', 'Additive Manufacturing', 'DfAM'],
    specs: [
      { label: 'Issuer', value: 'Dassault Systèmes' },
      { label: 'Domain', value: 'Additive Manufacturing' },
      { label: 'Verification', value: 'Credly Verified' },
    ],
    externalUrl: CREDLY_PROFILE_URL,
    externalLabel: 'Verify on Credly',
    accentTone: 'amber',
    order: 4,
    isSeededFallback: true,
  },

  // 1a. Skills (Software Skills List)
  {
    id: 'seed-skill-solidworks',
    deckId: 'skills',
    title: 'SOLIDWORKS',
    subtitle: 'CSWP Certified · Parametric Modeling, Assemblies & Drawings',
    summary: '',
    details: '',
    imageUrl: '',
    category: 'Software Skills',
    tags: [],
    specs: [],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'rose',
    order: 1,
    isSeededFallback: true,
  },
  {
    id: 'seed-skill-ansys',
    deckId: 'skills',
    title: 'Ansys Mechanical',
    subtitle: 'Finite Element Analysis & Structural Stress Simulation',
    summary: '',
    details: '',
    imageUrl: '',
    category: 'Software Skills',
    tags: [],
    specs: [],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'amber',
    order: 2,
    isSeededFallback: true,
  },
  {
    id: 'seed-skill-onshape',
    deckId: 'skills',
    title: 'Onshape',
    subtitle: 'Cloud-Native Parametric CAD & Collaborative Assemblies',
    summary: '',
    details: '',
    imageUrl: '',
    category: 'Software Skills',
    tags: [],
    specs: [],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'cyan',
    order: 3,
    isSeededFallback: true,
  },
  {
    id: 'seed-skill-matlab',
    deckId: 'skills',
    title: 'MATLAB',
    subtitle: 'Engineering Computation, Modeling & Data Analysis',
    summary: '',
    details: '',
    imageUrl: '',
    category: 'Software Skills',
    tags: [],
    specs: [],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'emerald',
    order: 4,
    isSeededFallback: true,
  },
  {
    id: 'seed-skill-rpgmaker',
    deckId: 'skills',
    title: 'Digital Illustration & RPG Maker XP',
    subtitle: 'Concept Artwork, Pixel Tilesets & Environmental Level Design',
    summary: '',
    details: '',
    imageUrl: '',
    category: 'Software Skills',
    tags: [],
    specs: [],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'violet',
    order: 5,
    isSeededFallback: true,
  },
  {
    id: 'seed-lang-cpp',
    deckId: 'skills',
    title: 'C / C++',
    subtitle: 'Embedded Systems, Microcontrollers & Algorithmic Problem Solving',
    summary: '',
    details: '',
    imageUrl: '',
    category: 'Computer Programming Languages',
    tags: [],
    specs: [],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'cyan',
    order: 6,
    isSeededFallback: true,
  },
  {
    id: 'seed-lang-python',
    deckId: 'skills',
    title: 'Python',
    subtitle: 'Engineering Scripting, Automation & Data Analysis',
    summary: '',
    details: '',
    imageUrl: '',
    category: 'Computer Programming Languages',
    tags: [],
    specs: [],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'emerald',
    order: 7,
    isSeededFallback: true,
  },

  // 1b. Education
  {
    id: 'seed-edu-buet',
    deckId: 'education',
    title: 'Bangladesh University of Engineering and Technology (BUET)',
    subtitle: 'B.Sc. in Mechanical Engineering · Undergraduate Student',
    summary:
      'Pursuing Mechanical Engineering at BUET with focus on CAD, solid mechanics, robotics, manufacturing, and analytical design.',
    details:
      'Edit this milestone in Owner mode to add your exact dates attended, batch, key coursework, lab projects, or honors.',
    imageUrl: '',
    category: 'University',
    tags: ['Mechanical Engineering', 'BUET', 'CAD & Robotics'],
    specs: [
      { label: 'Period', value: 'Present' },
      { label: 'Institution', value: 'BUET, Dhaka' },
      { label: 'Degree', value: 'B.Sc. in Mechanical Engineering' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'emerald',
    order: 1,
    isSeededFallback: true,
  },
  {
    id: 'seed-edu-iba-du',
    deckId: 'education',
    title: 'Institute of Business Administration, University of Dhaka',
    subtitle: 'Business Administration · University of Dhaka',
    summary:
      'Academic and analytical foundations in management, finance, strategy, and communication at IBA, University of Dhaka.',
    details:
      'Edit this milestone in Owner mode to add your dates attended, program details, coursework, and academic highlights.',
    imageUrl: '',
    category: 'University',
    tags: ['Business Administration', 'University of Dhaka', 'Management'],
    specs: [
      { label: 'Period', value: 'University' },
      { label: 'Institution', value: 'IBA, University of Dhaka' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'cyan',
    order: 2,
    isSeededFallback: true,
  },
  {
    id: 'seed-edu-college',
    deckId: 'education',
    title: 'Higher Secondary Education (HSC)',
    subtitle: 'Science Division · College Foundation',
    summary:
      'Strong analytical foundation in physics, higher mathematics, and campus leadership across student clubs and parliamentary debate.',
    details:
      'Update this milestone in Owner mode with your college name, dates attended, achievements, and results.',
    imageUrl: '',
    category: 'College',
    tags: ['Physics', 'Mathematics', 'Debate & Clubs'],
    specs: [
      { label: 'Period', value: 'College · HSC' },
      { label: 'Track', value: 'Science' },
      { label: 'Focus', value: 'Engineering Preparation' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'violet',
    order: 10,
    isSeededFallback: true,
  },
  {
    id: 'seed-edu-biam',
    deckId: 'education',
    title: 'BIAM Model School and College',
    subtitle: 'Secondary School Education (SSC)',
    summary:
      'Foundational secondary education in science, mathematics, and co-curricular activities at BIAM Model School and College.',
    details:
      'Update this milestone in Owner mode with your dates attended, SSC results, and notable school achievements.',
    imageUrl: '',
    category: 'School',
    tags: ['Secondary School', 'Science', 'Foundation'],
    specs: [
      { label: 'Period', value: 'School · SSC' },
      { label: 'Institution', value: 'BIAM Model School and College' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'amber',
    order: 20,
    isSeededFallback: true,
  },

  // 2. Guild Hall (3 College Club Leadership Roles + 1 Parliamentary Debate Role)
  {
    id: 'seed-guild-club-1',
    deckId: 'guild-hall',
    title: 'Club Leadership Role I',
    subtitle: 'College Organization · Club Leader',
    summary:
      'Directed technical programming, member mentorship, and semester-long project milestones across student teams.',
    details:
      'Replace this starter entry via Owner Admin with your exact club name, dates active, executive title, key events delivered, and member impact metrics.',
    imageUrl: '',
    category: 'Club Leadership',
    tags: ['Executive Lead', 'Workshops', 'Team Operations'],
    specs: [
      { label: 'Period', value: 'College · Term I' },
      { label: 'Role', value: 'Club Leader (1 of 3)' },
      { label: 'Scope', value: 'Technical & Community' },
    ],
    externalUrl: '',
    externalLabel: 'View Highlight',
    accentTone: 'violet',
    order: 1,
    isSeededFallback: true,
  },
  {
    id: 'seed-guild-club-2',
    deckId: 'guild-hall',
    title: 'Club Leadership Role II',
    subtitle: 'College Organization · Club Leader',
    summary:
      'Coordinated inter-departmental showcases, hardware builds, and collaborative design sprints for college peers.',
    details:
      'Update this entry in Owner Admin mode to feature your second college club leadership position, dates attended, and measurable outcomes.',
    imageUrl: '',
    category: 'Club Leadership',
    tags: ['Project Coordination', 'Event Logistics', 'Mentorship'],
    specs: [
      { label: 'Period', value: 'College · Term II' },
      { label: 'Role', value: 'Club Leader (2 of 3)' },
      { label: 'Scope', value: 'Operations & Outreach' },
    ],
    externalUrl: '',
    externalLabel: 'View Highlight',
    accentTone: 'cyan',
    order: 2,
    isSeededFallback: true,
  },
  {
    id: 'seed-guild-club-3',
    deckId: 'guild-hall',
    title: 'Club Leadership Role III',
    subtitle: 'College Organization · Club Leader',
    summary:
      'Built sustainable club workflows, onboarding guides, and collaborative engineering culture for incoming cohorts.',
    details:
      'Update this entry in Owner Admin mode with your third club title and tenure dates.',
    imageUrl: '',
    category: 'Club Leadership',
    tags: ['Strategy', 'Onboarding', 'Student Leadership'],
    specs: [
      { label: 'Period', value: 'College · Term III' },
      { label: 'Role', value: 'Club Leader (3 of 3)' },
      { label: 'Scope', value: 'Strategy & Growth' },
    ],
    externalUrl: '',
    externalLabel: 'View Highlight',
    accentTone: 'emerald',
    order: 3,
    isSeededFallback: true,
  },
  {
    id: 'seed-guild-debate',
    deckId: 'guild-hall',
    title: 'Parliamentary Debate Club',
    subtitle: 'Competitive Speaker · Structured Argumentation',
    summary:
      'Competed and trained in rapid-prep parliamentary debate covering policy, ethics, technology governance, and rhetoric.',
    details:
      'Sharpened structured case-building, analytical rebuttal, and calm public speaking under strict time constraints—skills that translate directly to technical design reviews.',
    imageUrl: '',
    category: 'Club Involvements',
    tags: ['Parliamentary Debate', 'Public Speaking', 'Policy Analysis'],
    specs: [
      { label: 'Period', value: 'College · Debate' },
      { label: 'Format', value: 'Parliamentary Debate' },
      { label: 'Focus', value: 'Case Construction & Rebuttal' },
    ],
    externalUrl: '',
    externalLabel: 'View Highlight',
    accentTone: 'amber',
    order: 4,
    isSeededFallback: true,
  },

  // 3. CAD & 3D Lab
  {
    id: 'seed-cad-1',
    deckId: 'cad-lab',
    title: 'Planetary Gearbox Assembly',
    subtitle: 'SOLIDWORKS · Parametric Mechanical Assembly',
    summary:
      'Compact multi-stage planetary reduction unit engineered with involute gear geometry, bearing seats, and printable tolerances.',
    details:
      'Replace or expand this card with your own SOLIDWORKS, Onshape, or Ansys assembly renders, BOM metrics, and GrabCAD/GitHub links.',
    imageUrl: '/assets/projects/cad-gearbox.png',
    category: 'SOLIDWORKS',
    tags: ['SOLIDWORKS', 'GD&T', 'DFM'],
    specs: [
      { label: 'Software', value: 'SOLIDWORKS 2025' },
      { label: 'Method', value: 'Top-Down Parametric' },
      { label: 'Validation', value: 'Interference & Motion Study' },
    ],
    externalUrl: '',
    externalLabel: 'Inspect CAD',
    accentTone: 'cyan',
    order: 1,
    isSeededFallback: true,
  },
  {
    id: 'seed-cad-2',
    deckId: 'cad-lab',
    title: 'Topology-Optimized Bracket FEA',
    subtitle: 'Ansys · Onshape · Structural Simulation',
    summary:
      'Iterative structural load-path study reducing component mass while preserving stiffness and factor-of-safety margins.',
    details:
      'Drop your Ansys von Mises contour render into /public/assets/projects/ or upload directly via Cloudinary in Owner Admin mode.',
    imageUrl: '/assets/projects/cad-fea-bracket.png',
    category: 'Ansys',
    tags: ['Ansys', 'Onshape', 'FEA'],
    specs: [
      { label: 'Solver', value: 'Ansys Mechanical' },
      { label: 'Target FoS', value: '2.5+ Static Load' },
    ],
    externalUrl: '',
    externalLabel: 'View Study',
    accentTone: 'violet',
    order: 2,
    isSeededFallback: true,
  },

  // 4. Robotics Workshop
  {
    id: 'seed-robotics-1',
    deckId: 'robotics-workshop',
    title: 'Autonomous Line & Obstacle Rover',
    subtitle: 'Mechatronics · Embedded Control · Custom Chassis',
    summary:
      'Custom-designed modular robot chassis integrating sensor arrays, closed-loop PID steering, and quick-swap battery mounting.',
    details:
      'Replace with your real robotics build photos, actuator specs, microcontroller stack, and competition results via Owner Admin.',
    imageUrl: '/assets/projects/robotics-rover.png',
    category: 'Autonomous Bot',
    tags: ['Mechatronics', 'PID Control', '3D Printing'],
    specs: [
      { label: 'Chassis', value: 'Custom CAD + PETG' },
      { label: 'Control', value: 'Closed-Loop PID' },
    ],
    externalUrl: '',
    externalLabel: 'View Build Log',
    accentTone: 'emerald',
    order: 1,
    isSeededFallback: true,
  },
  {
    id: 'seed-robotics-2',
    deckId: 'robotics-workshop',
    title: 'Articulated Robotic Gripper',
    subtitle: 'Kinematics · Servo Linkage Mechanism',
    summary:
      'Parallel-jaw linkage mechanism sized for consistent pinch force, compact wrist clearance, and rapid prototyping.',
    details:
      'Designed around standard high-torque micro servos with compliant TPU finger pads for reliable object manipulation.',
    imageUrl: '/assets/projects/robotics-gripper.png',
    category: 'Mechanism',
    tags: ['Kinematics', 'SOLIDWORKS', 'Actuators'],
    specs: [
      { label: 'Mechanism', value: '4-Bar Parallel Linkage' },
      { label: 'Fabrication', value: 'FDM Prototype' },
    ],
    externalUrl: '',
    externalLabel: 'View Specs',
    accentTone: 'cyan',
    order: 2,
    isSeededFallback: true,
  },

  // 5. Designs
  {
    id: 'seed-art-1',
    deckId: 'art-studio',
    title: 'Serene Town — RPG Maker XP Map',
    subtitle: 'RPG Maker XP · Pixel Environment Design',
    summary:
      'Hand-layered 16-bit coastal town featuring wooden cottages, garden plots, stone fountains, lakeside campsites, and forested edges.',
    details:
      'Built in RPG Maker XP with careful tile hierarchy and depth cues, serving as the signature Serene Town backdrop on the portfolio homepage.',
    imageUrl: '/assets/aistudio/_022__website_homepage_d0849eed.png',
    category: 'RPG Maker XP',
    tags: ['RPG Maker XP', 'Tileset Design', 'Level Art'],
    specs: [
      { label: 'Engine', value: 'RPG Maker XP' },
      { label: 'Tile Grid', value: '32 × 32 px' },
    ],
    externalUrl: '',
    externalLabel: 'View Full Map',
    accentTone: 'emerald',
    order: 1,
    isSeededFallback: true,
  },
  {
    id: 'seed-art-2',
    deckId: 'art-studio',
    title: 'Digital Illustration Series',
    subtitle: 'Concept Art · Lighting & Character Studies',
    summary:
      'Stylized digital illustrations exploring nocturnal silhouettes, atmospheric lighting, and clean graphic composition.',
    details:
      'Upload your digital illustrations directly into /public/assets/projects/ or through the Owner Admin Cloudinary uploader.',
    imageUrl: '/assets/projects/art-study.png',
    category: 'Digital Art',
    tags: ['Digital Art', 'Illustration', 'Color & Light'],
    specs: [
      { label: 'Medium', value: 'Digital Painting' },
      { label: 'Theme', value: 'Atmosphere & Character' },
    ],
    externalUrl: '',
    externalLabel: 'Open Gallery',
    accentTone: 'amber',
    order: 2,
    isSeededFallback: true,
  },

  // 6. Favorite Media Vault (Movies and Series, Books, Video Games)
  {
    id: 'seed-media-movie-1',
    deckId: 'media-vault',
    title: 'Interstellar',
    subtitle: 'Christopher Nolan / 2014',
    summary:
      'Tactile spacecraft industrial design, grounded orbital mechanics, and an unforgettable score anchored by human stakes.',
    details:
      'Edit or replace this card anytime from the website in Owner mode, or add more of your favorite films with custom poster art.',
    imageUrl: '/assets/projects/media-movie-1.png',
    category: 'Movies',
    tags: ['Sci-Fi', 'Visual Craft', 'Score'],
    specs: [
      { label: 'Category', value: 'Movie' },
      { label: 'Highlight', value: 'Practical Industrial Design' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'cyan',
    order: 1,
    isSeededFallback: true,
  },
  {
    id: 'seed-media-movie-2',
    deckId: 'media-vault',
    title: 'Blade Runner 2049',
    subtitle: 'Denis Villeneuve / 2017',
    summary:
      'Monolithic brutalist cinematography, haunting sound design, and quiet philosophical questions about memory and identity.',
    details:
      'Starter slot for your Favorite Movies deck — click Edit Active or Add Movie after signing in as Owner to swap in your own top picks.',
    imageUrl: '/assets/projects/media-movie-2.png',
    category: 'Movies',
    tags: ['Cinematography', 'Philosophy', 'Sci-Fi'],
    specs: [
      { label: 'Category', value: 'Movie' },
      { label: 'Highlight', value: 'Atmosphere & Worldbuilding' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'amber',
    order: 2,
    isSeededFallback: true,
  },
  {
    id: 'seed-media-movie-3',
    deckId: 'media-vault',
    title: 'Princess Mononoke',
    subtitle: 'Hayao Miyazaki / 1997',
    summary:
      'Hand-drawn environmental storytelling balancing nature, industry, myth, and moral complexity without easy villains.',
    details:
      'Starter slot for your Favorite Movies deck — update title, notes, rating, and poster artwork right from the website.',
    imageUrl: '/assets/projects/media-movie-3.png',
    category: 'Movies',
    tags: ['Animation', 'Mythology', 'Art Direction'],
    specs: [
      { label: 'Category', value: 'Movie' },
      { label: 'Highlight', value: 'Hand-Painted Craft' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'emerald',
    order: 3,
    isSeededFallback: true,
  },
  {
    id: 'seed-media-book-1',
    deckId: 'media-vault',
    title: 'The Design of Everyday Things',
    subtitle: 'Don Norman · Design & Systems Thinking',
    summary:
      'A foundational lens on affordances, feedback loops, and why thoughtful mechanical and digital interfaces feel effortless.',
    details:
      'Swap in your favorite books via Owner mode with cover art uploaded straight from your phone or laptop.',
    imageUrl: '/assets/projects/media-book-1.png',
    category: 'Books',
    tags: ['Design Thinking', 'Human Factors'],
    specs: [
      { label: 'Category', value: 'Book' },
      { label: 'Takeaway', value: 'Affordances & Clarity' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'amber',
    order: 4,
    isSeededFallback: true,
  },
  {
    id: 'seed-media-book-2',
    deckId: 'media-vault',
    title: 'Meditations',
    subtitle: 'Marcus Aurelius · Stoic Philosophy',
    summary:
      'Timeless private reflections on discipline, perspective, clarity under pressure, and staying grounded in what you can control.',
    details:
      'Starter slot for your Favorite Books deck — customize with your favorite literature, history, and philosophy titles directly from the site.',
    imageUrl: '/assets/projects/media-book-2.png',
    category: 'Books',
    tags: ['Philosophy', 'History', 'Classics'],
    specs: [
      { label: 'Category', value: 'Book' },
      { label: 'Theme', value: 'Stoicism & Reflection' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'rose',
    order: 5,
    isSeededFallback: true,
  },
  {
    id: 'seed-media-book-3',
    deckId: 'media-vault',
    title: 'Sapiens: A Brief History of Humankind',
    subtitle: 'Yuval Noah Harari · World History',
    summary:
      'Sweeping synthesis of how shared stories, technology, and institutions shaped civilizations across millennia.',
    details:
      'Starter slot for your Favorite Books deck — replace or expand anytime in Owner mode.',
    imageUrl: '/assets/projects/media-book-3.png',
    category: 'Books',
    tags: ['History', 'Non-Fiction', 'Ideas'],
    specs: [
      { label: 'Category', value: 'Book' },
      { label: 'Theme', value: 'Civilization & Ideas' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'slate',
    order: 6,
    isSeededFallback: true,
  },
  {
    id: 'seed-media-game-1',
    deckId: 'media-vault',
    title: 'Pokémon Platinum',
    subtitle: 'Sinnoh Region · Nintendo DS Classic',
    summary:
      'Atmospheric pixel world-building, Newmoon Island lore, and unforgettable regional soundtrack design that inspired this portfolio.',
    details:
      'The direct creative spark behind this portfolio’s Sinnoh backdrops, 16-bit Poké Ball opening, and walkable RPG Maker XP town.',
    imageUrl: '/assets/projects/media-game-1.png',
    category: 'Video Games',
    tags: ['RPG', 'Pixel Art', 'Sinnoh'],
    specs: [
      { label: 'Category', value: 'Video Game' },
      { label: 'Region', value: 'Sinnoh · Newmoon Island' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'violet',
    order: 7,
    isSeededFallback: true,
  },
  {
    id: 'seed-media-game-2',
    deckId: 'media-vault',
    title: 'Hollow Knight',
    subtitle: 'Team Cherry · Hand-Drawn Metroidvania',
    summary:
      'Masterclass in interconnected map architecture, melancholic atmosphere, crisp combat feel, and wordless lore.',
    details:
      'Starter slot for your Favorite Video Games deck — swap in your own top games, box art, and thoughts directly on the site.',
    imageUrl: '/assets/projects/media-game-2.png',
    category: 'Video Games',
    tags: ['Metroidvania', 'Level Design', 'Soundtrack'],
    specs: [
      { label: 'Category', value: 'Video Game' },
      { label: 'Highlight', value: 'World Design & Atmosphere' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'cyan',
    order: 8,
    isSeededFallback: true,
  },
  {
    id: 'seed-media-game-3',
    deckId: 'media-vault',
    title: 'The Legend of Zelda: Breath of the Wild',
    subtitle: 'Nintendo · Open-Air Adventure',
    summary:
      'Systemic physics sandbox where curiosity, serene landscapes, and emergent mechanical problem-solving drive every journey.',
    details:
      'Starter slot for your Favorite Video Games deck — edit or add more games anytime via Owner mode.',
    imageUrl: '/assets/projects/media-game-3.png',
    category: 'Video Games',
    tags: ['Open World', 'Physics', 'Adventure'],
    specs: [
      { label: 'Category', value: 'Video Game' },
      { label: 'Highlight', value: 'Emergent Exploration' },
    ],
    externalUrl: '',
    externalLabel: '',
    accentTone: 'emerald',
    order: 9,
    isSeededFallback: true,
  },

  // 7. Favorite Artworks & Videos
  {
    id: 'seed-fav-artwork-1',
    deckId: 'favorite-artworks',
    title: 'Breath of the Wild — Meadow Illustration',
    subtitle: 'Digital Artwork · Painterly Landscape',
    summary:
      'Bright expressive brushwork, vivid sky clouds, and playful storybook character motion across an open Hyrule field.',
    details:
      'Replace or expand this deck in Owner mode with your favorite artworks, illustrations, and video links.',
    imageUrl: '/assets/aistudio/1267107_a8062d04.jpg',
    category: 'Artwork',
    tags: ['Digital Art', 'Color & Light', 'Landscape'],
    specs: [
      { label: 'Type', value: 'Artwork' },
      { label: 'Mood', value: 'Vibrant & Painterly' },
    ],
    externalUrl: '',
    externalLabel: 'View Source',
    accentTone: 'amber',
    order: 1,
    isSeededFallback: true,
  },
  {
    id: 'seed-fav-video-1',
    deckId: 'favorite-artworks',
    title: 'Favorite Video Essay / Short Film',
    subtitle: 'Curated Video · Engineering, Cinema & Philosophy',
    summary:
      'Add your favorite YouTube essays, documentaries, mechanical breakdowns, or short films with a direct external watch link.',
    details:
      'Click Edit Active or Add Card after signing in as Owner to paste a thumbnail image and YouTube/Vimeo URL.',
    imageUrl: '',
    category: 'Video',
    tags: ['Video', 'Storytelling', 'Inspiration'],
    specs: [
      { label: 'Type', value: 'Video' },
      { label: 'Format', value: 'External Link + Notes' },
    ],
    externalUrl: '',
    externalLabel: 'Watch Video',
    accentTone: 'cyan',
    order: 2,
    isSeededFallback: true,
  },
];
