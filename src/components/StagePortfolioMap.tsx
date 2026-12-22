import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  LayoutGrid,
  Mail,
} from 'lucide-react';
import { getMinimalPalette } from '../data/cardThemes';
import { usePortfolio } from '../context/PortfolioContext';
import {
  AccentTone,
  DeckId,
  DeckSectionFilter,
  HubId,
  PortfolioMenuKey,
} from '../types/portfolio';
import { MinimalMotionBackdrop } from './MinimalMotionBackdrop';

interface StagePortfolioMapProps {
  onGoHome: () => void;
  onOpenHub: (hubId: HubId) => void;
  onOpenDeck: (deckId: DeckId, sectionFilter?: DeckSectionFilter) => void;
  onOpenContact: () => void;
  onSwitchToGrid: () => void;
}

interface MapLocationSlot {
  id: string;
  menuKey?: PortfolioMenuKey;
  fallbackMeta?: {
    title: string;
    kicker: string;
  };
  district: string;
  coordinates: string;
  accentTone: AccentTone;
  xPercent: number;
  yPercent: number;
  target: { kind: 'hub'; hubId: HubId } | { kind: 'deck'; deckId: DeckId };
  countDecks: DeckId[];
}

const MAP_LOCATIONS: MapLocationSlot[] = [
  {
    id: 'loc-credentials',
    menuKey: 'dir_credentials_skills',
    district: 'Temple of Time · Hyrule',
    coordinates: 'HYR-01 · NORTHWEST',
    accentTone: 'slate',
    xPercent: 20,
    yPercent: 27,
    target: { kind: 'hub', hubId: 'credentials-skills' },
    countDecks: ['badge-gym', 'skills'],
  },
  {
    id: 'loc-education',
    menuKey: 'dir_education',
    district: 'White Tower Archives · Gondor',
    coordinates: 'MID-02 · CITADEL',
    accentTone: 'emerald',
    xPercent: 47,
    yPercent: 36,
    target: { kind: 'deck', deckId: 'education' },
    countDecks: ['education'],
  },
  {
    id: 'loc-experiences',
    menuKey: 'dir_experiences',
    district: 'Kakariko Village · East Hyrule',
    coordinates: 'HYR-03 · HIGHLANDS',
    accentTone: 'rose',
    xPercent: 75,
    yPercent: 27,
    target: { kind: 'deck', deckId: 'guild-hall' },
    countDecks: ['guild-hall'],
  },
  {
    id: 'loc-projects',
    menuKey: 'dir_projects',
    district: 'Mines of Moria · Khazad-dûm',
    coordinates: 'MID-04 · WEST GATE',
    accentTone: 'cyan',
    xPercent: 22,
    yPercent: 67,
    target: { kind: 'hub', hubId: 'projects' },
    countDecks: ['cad-lab', 'robotics-workshop'],
  },
  {
    id: 'loc-designs',
    menuKey: 'dir_designs',
    district: 'Gerudo Valley · South Reach',
    coordinates: 'HYR-05 · CANYON',
    accentTone: 'amber',
    xPercent: 44,
    yPercent: 68,
    target: { kind: 'deck', deckId: 'art-studio' },
    countDecks: ['art-studio'],
  },
  {
    id: 'loc-photography',
    fallbackMeta: {
      title: 'Photography',
      kicker: 'Visual Frames · Street, Travel & Composition',
    },
    district: 'Amon Sûl Watchtower · Eriador',
    coordinates: 'MID-06 · OVERLOOK',
    accentTone: 'cyan',
    xPercent: 65,
    yPercent: 69,
    target: { kind: 'deck', deckId: 'photography' },
    countDecks: ['photography'],
  },
  {
    id: 'loc-favorite-media',
    menuKey: 'dir_favorite_media',
    district: 'Isengard · Orthanc Ring',
    coordinates: 'MID-07 · SOUTHEAST',
    accentTone: 'violet',
    xPercent: 83,
    yPercent: 56,
    target: { kind: 'hub', hubId: 'favorite-media' },
    countDecks: ['media-vault', 'favorite-artworks'],
  },
];

interface QuietLandmark {
  label: string;
  x: number;
  y: number;
}

const QUIET_MAP_LANDMARKS: QuietLandmark[] = [
  { label: 'Grey Havens', x: 11, y: 18 },
  { label: 'Lost Woods', x: 34, y: 17 },
  { label: 'Hyrule Castle', x: 55, y: 21 },
  { label: 'Death Mountain', x: 89, y: 19 },
  { label: 'The Shire', x: 11, y: 49 },
  { label: "Zora's Domain", x: 35, y: 50 },
  { label: 'Rivendell', x: 64, y: 46 },
  { label: 'Minas Tirith', x: 90, y: 41 },
  { label: "Helm's Deep", x: 11, y: 80 },
  { label: 'Lake Hylia', x: 35, y: 83 },
  { label: 'Lothlórien', x: 77, y: 81 },
  { label: 'Mount Doom', x: 91, y: 76 },
];

export function StagePortfolioMap({
  onGoHome,
  onOpenHub,
  onOpenDeck,
  onOpenContact,
  onSwitchToGrid,
}: StagePortfolioMapProps) {
  const { cards, portfolioMenu } = usePortfolio();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const handleOpenSlot = (slot: MapLocationSlot) => {
    if (slot.target.kind === 'hub') onOpenHub(slot.target.hubId);
    else onOpenDeck(slot.target.deckId);
  };

  const getSlotMeta = (slot: MapLocationSlot) =>
    slot.menuKey
      ? portfolioMenu[slot.menuKey]
      : slot.fallbackMeta || { title: 'Section', kicker: '' };

  const activeSlot = hoveredId
    ? MAP_LOCATIONS.find((s) => s.id === hoveredId) || null
    : null;
  const activeMenu = activeSlot ? getSlotMeta(activeSlot) : null;
  const activePalette = activeSlot ? getMinimalPalette(activeSlot.accentTone) : null;
  const activeCount = activeSlot
    ? cards.filter((c) => activeSlot.countDecks.includes(c.deckId)).length
    : 0;

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#060F2E] text-white flex flex-col justify-between overflow-hidden select-none">
      {/* Subtle Drifting Motion Motes Over Map */}
      <MinimalMotionBackdrop variant="map" density={19} />

      {/* Detailed Vector Cartography Map Canvas */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 44%, #132866 0%, #09153D 52%, #040A20 100%)',
          }}
        />

        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full opacity-95"
          aria-hidden="true"
        >
          <defs>
            {/* Subtle cartographic coordinate grid pattern */}
            <pattern id="map-grid-fine" width="80" height="80" patternUnits="userSpaceOnUse">
              <path
                d="M 80 0 L 0 0 0 80"
                fill="none"
                stroke="#182F6B"
                strokeWidth="0.6"
                opacity="0.32"
              />
            </pattern>
            {/* Angled Manhattan-style urban block pattern */}
            <pattern
              id="urban-blocks-west"
              width="36"
              height="24"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-11)"
            >
              <path
                d="M 36 0 L 0 0 0 24"
                fill="none"
                stroke="#1A3578"
                strokeWidth="0.7"
                opacity="0.55"
              />
            </pattern>
            <pattern
              id="urban-blocks-east"
              width="42"
              height="28"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(8)"
            >
              <path
                d="M 42 0 L 0 0 0 28"
                fill="none"
                stroke="#1A3578"
                strokeWidth="0.65"
                opacity="0.5"
              />
            </pattern>
            {/* Water bathymetric wave/ripple pattern */}
            <pattern id="water-texture" width="48" height="48" patternUnits="userSpaceOnUse">
              <path
                d="M 0 16 Q 12 12 24 16 T 48 16 M 0 38 Q 12 34 24 38 T 48 38"
                fill="none"
                stroke="#0F2357"
                strokeWidth="0.8"
                opacity="0.45"
              />
            </pattern>
            {/* Clip paths for dense city street grids on land regions */}
            <clipPath id="land-central-island">
              <path d="M 665,-20 L 845,-20 L 785,220 L 725,360 L 685,545 L 650,740 L 675,920 L 505,920 L 535,710 L 575,515 L 615,315 L 645,145 Z" />
            </clipPath>
          </defs>

          {/* Subtle Cartographic Graticule Backdrop */}
          <rect width="1600" height="900" fill="url(#map-grid-fine)" />

          {/* Urban City Block Micro-Grids (Land Areas) */}
          <g opacity="0.72">
            <rect x="60" y="70" width="460" height="420" fill="url(#urban-blocks-west)" />
            <rect x="90" y="610" width="380" height="250" fill="url(#urban-blocks-west)" />
            <rect x="625" y="40" width="230" height="780" fill="url(#urban-blocks-east)" />
            <rect x="930" y="180" width="540" height="470" fill="url(#urban-blocks-east)" />
          </g>

          {/* Topographic Elevation Contours & Park Footprints */}
          <g fill="#0A1A47" stroke="#223F8B" strokeWidth="1" opacity="0.85">
            {/* Midtown Park Footprint */}
            <polygon points="820,175 885,165 896,245 831,255" />
            {/* Western Ridge Park */}
            <path d="M 110,165 Q 165,130 225,160 Q 260,205 205,245 Q 130,255 110,165 Z" />
            {/* East Borough Green */}
            <path d="M 1165,435 Q 1235,410 1295,445 Q 1315,500 1245,525 Q 1165,510 1165,435 Z" />
            {/* Topographic contour rings */}
            <ellipse cx="185" cy="195" rx="95" ry="62" fill="none" strokeDasharray="4 4" opacity="0.55" />
            <ellipse cx="1235" cy="470" rx="115" ry="70" fill="none" strokeDasharray="4 4" opacity="0.5" />
            <ellipse cx="1410" cy="135" rx="85" ry="50" fill="none" strokeDasharray="3 4" opacity="0.45" />
          </g>

          {/* Main Harbor, Rivers, Coves & Coastline Waters (with serrated pier slips) */}
          <g>
            {/* Primary Western & Central River Channel (Hudson-like channel with piers) */}
            <path
              d="M 628,-20
                 L 605,95 L 622,125 L 598,165 L 615,205 L 588,265 L 605,282 L 582,295 L 602,312 L 575,328
                 L 592,355 L 566,372 L 585,392 L 558,412 L 578,432 L 548,456 L 568,476 L 538,504
                 L 556,522 L 528,552 L 548,572 L 516,608 L 535,634 L 502,672 L 522,698 L 490,745
                 L 512,775 L 480,835 L 492,925
                 L 668,925
                 L 652,855 L 672,825 L 642,785 L 664,752 L 635,712 L 655,682 L 626,645 L 648,615
                 L 632,572 L 658,542 L 644,498 L 672,462 L 660,418 L 688,382 L 678,342 L 708,308
                 L 732,262 L 766,225 L 758,175 L 792,135 L 784,82 L 822,35 L 832,-20 Z"
              fill="#030818"
              stroke="#24428C"
              strokeWidth="1.9"
            />

            {/* Eastern Strait / Sound & Harbor Inlets */}
            <path
              d="M 755,278
                 C 855,245 960,210 1060,230
                 L 1095,195 L 1135,222 L 1185,188 L 1225,215 L 1280,178 L 1330,208
                 C 1425,185 1515,215 1630,192
                 L 1630,82
                 C 1500,68 1390,122 1280,115
                 L 1235,148 L 1182,118 L 1135,152 L 1072,132
                 C 965,130 855,172 758,210 Z"
              fill="#030818"
              stroke="#24428C"
              strokeWidth="1.8"
            />

            {/* East River Branch Dividing Midtown & East Borough */}
            <path
              d="M 862,240
                 C 888,325 872,405 848,485
                 L 872,510 L 842,545 L 864,578
                 C 842,650 822,720 848,805
                 L 888,925 L 778,925
                 L 754,812 C 742,725 765,645 786,568
                 L 764,536 L 792,504 L 772,472
                 C 796,395 814,322 795,248 Z"
              fill="#030818"
              stroke="#213D82"
              strokeWidth="1.6"
            />

            {/* Western Tidewater Basin & Shipping Slips */}
            <path
              d="M -30,542
                 C 95,525 195,480 302,502
                 L 325,478 L 352,508 L 378,482 L 408,518
                 C 462,542 505,572 562,555
                 L 542,642
                 C 468,655 415,612 348,605
                 L 324,632 L 296,598 L 258,625 L 232,592
                 C 145,588 55,624 -30,618 Z"
              fill="#030818"
              stroke="#213D82"
              strokeWidth="1.7"
            />

            {/* Southeast Harbor & Runway Peninsula */}
            <path
              d="M 1015,925
                 C 1068,795 1135,718 1235,672
                 L 1265,642 L 1308,668 L 1365,628 L 1408,654
                 C 1485,625 1555,648 1630,618
                 L 1630,925 Z"
              fill="#030818"
              stroke="#1F3A7D"
              strokeWidth="1.7"
            />

            {/* Northwestern Inland Reservoir & Marshland */}
            <path
              d="M 192,268 C 235,242 308,248 338,288 L 362,272 L 374,302 C 362,355 305,392 248,378 L 228,402 L 198,372 C 168,342 162,292 192,268 Z"
              fill="#030818"
              stroke="#213D82"
              strokeWidth="1.5"
            />

            {/* Harbor Islands inside the Southern Bay */}
            <path
              d="M 556,742 L 598,735 L 615,768 L 582,792 L 548,775 Z"
              fill="#0B1947"
              stroke="#2A4CA0"
              strokeWidth="1.4"
            />
            <path
              d="M 442,768 L 468,762 L 478,784 L 452,795 Z"
              fill="#0B1947"
              stroke="#2A4CA0"
              strokeWidth="1.3"
            />
            <path
              d="M 948,148 L 1012,135 L 1028,162 L 968,175 Z"
              fill="#0B1947"
              stroke="#2A4CA0"
              strokeWidth="1.3"
            />
          </g>

          {/* Subtle Water Bathymetry / Current Contours inside Waterways */}
          <g fill="url(#water-texture)" opacity="0.55">
            <rect x="520" y="0" width="170" height="900" opacity="0.22" />
            <rect x="760" y="250" width="120" height="650" opacity="0.2" />
          </g>

          {/* Coastal Shoreline Bathymetric Ring Lines */}
          <g fill="none" stroke="#162D68" strokeWidth="1" strokeDasharray="3 5" opacity="0.75">
            <path d="M 642,40 C 625,180 605,310 572,460 C 542,600 520,740 502,880" />
            <path d="M 792,265 C 835,380 818,495 798,620 C 782,720 792,810 818,895" />
            <path d="M 1055,890 C 1105,785 1185,725 1295,685 C 1410,645 1515,665 1610,640" />
          </g>

          {/* Secondary District Boulevards & Avenues */}
          <g stroke="#183170" strokeWidth="1.35" fill="none" opacity="0.88">
            <path d="M 20,75 L 615,205" />
            <path d="M 15,185 L 592,318" />
            <path d="M 35,328 L 575,388" />
            <path d="M 55,432 L 560,478" />
            <path d="M 75,665 L 520,618" />
            <path d="M 90,795 L 502,732" />

            {/* East Borough Collectors */}
            <path d="M 852,98 L 1540,35" />
            <path d="M 858,348 L 1565,305" />
            <path d="M 835,488 L 1580,455" />
            <path d="M 825,612 L 1565,575" />
            <path d="M 845,742 L 1280,705" />

            {/* North-South Avenues */}
            <path d="M 145,-10 L 92,900" />
            <path d="M 255,-10 L 210,900" />
            <path d="M 412,-10 L 368,900" />
            <path d="M 945,-10 L 892,900" />
            <path d="M 1068,-10 L 1018,900" />
            <path d="M 1225,-10 L 1175,865" />
            <path d="M 1395,-10 L 1352,720" />
            <path d="M 1505,-10 L 1465,675" />
          </g>

          {/* Dashed Commuter Rail & Transit Corridors */}
          <g stroke="#3458AC" strokeWidth="1.6" strokeDasharray="6 6" fill="none" opacity="0.82">
            <path d="M 185,55 Q 345,285 450,450 T 805,430 T 1385,385" />
            <path d="M 335,245 Q 430,360 612,350 T 1015,270 T 1205,255" />
            <path d="M 190,450 Q 415,525 630,615 T 1030,545 T 1295,535" />
          </g>

          {/* Primary Expressways / Ring Highways (Double Casing) */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Outer Casing */}
            <g stroke="#081336" strokeWidth="5.4" opacity="0.9">
              <path d="M -25,245 Q 290,225 605,318 Q 825,310 1020,295 T 1625,275" />
              <path d="M -25,450 Q 320,415 568,450 Q 755,458 955,435 T 1625,468" />
              <path d="M -25,738 Q 275,698 538,678 Q 765,648 985,638 T 1625,568" />
              <path d="M 315,-20 Q 380,290 455,535 T 618,925" />
              <path d="M 735,-20 Q 695,305 645,580 T 595,925" />
              <path d="M 915,-20 Q 885,295 925,540 T 978,925" />
              <path d="M 1118,145 Q 1168,445 1042,765" />
            </g>
            {/* Inner Expressway Core */}
            <g stroke="#2B4B9E" strokeWidth="2.4" opacity="0.95">
              <path d="M -25,245 Q 290,225 605,318 Q 825,310 1020,295 T 1625,275" />
              <path d="M -25,450 Q 320,415 568,450 Q 755,458 955,435 T 1625,468" />
              <path d="M -25,738 Q 275,698 538,678 Q 765,648 985,638 T 1625,568" />
              <path d="M 315,-20 Q 380,290 455,535 T 618,925" />
              <path d="M 735,-20 Q 695,305 645,580 T 595,925" />
              <path d="M 915,-20 Q 885,295 925,540 T 978,925" />
              <path d="M 1118,145 Q 1168,445 1042,765" />
            </g>
          </g>

          {/* Highway Cloverleaf / Junction Interchange Rings & Ramps */}
          <g fill="none" stroke="#365CB8" strokeWidth="1.5" opacity="0.9">
            {/* West Junction Loop */}
            <circle cx="385" cy="256" r="14" fill="#09153D" />
            <circle cx="385" cy="256" r="7" />
            {/* Midtown Central Interchange */}
            <circle cx="712" cy="316" r="13" fill="#09153D" />
            <circle cx="712" cy="316" r="6" />
            {/* East Borough Hub */}
            <circle cx="916" cy="437" r="15" fill="#09153D" />
            <circle cx="916" cy="437" r="7.5" />
            {/* South Bay Expressway Loop */}
            <circle cx="465" cy="686" r="13" fill="#09153D" />
            <circle cx="465" cy="686" r="6" />
          </g>

          {/* Detailed Suspension & Truss Bridge Spans Across Channels */}
          <g strokeLinecap="round">
            {/* North Bridge */}
            <line x1="588" y1="318" x2="720" y2="309" stroke="#537AE0" strokeWidth="3.6" />
            <circle cx="626" cy="315" r="3" fill="#8FB1FF" />
            <circle cx="680" cy="311" r="3" fill="#8FB1FF" />
            {/* Midtown Bridge */}
            <line x1="548" y1="450" x2="682" y2="453" stroke="#537AE0" strokeWidth="3.6" />
            <circle cx="585" cy="451" r="3" fill="#8FB1FF" />
            <circle cx="645" cy="452" r="3" fill="#8FB1FF" />
            {/* Lower Harbor Bridge */}
            <line x1="518" y1="678" x2="650" y2="665" stroke="#537AE0" strokeWidth="3.8" />
            <circle cx="556" cy="674" r="3" fill="#8FB1FF" />
            <circle cx="612" cy="669" r="3" fill="#8FB1FF" />
            {/* East River Spans */}
            <line x1="775" y1="306" x2="880" y2="299" stroke="#537AE0" strokeWidth="3.4" />
            <line x1="772" y1="446" x2="862" y2="440" stroke="#537AE0" strokeWidth="3.4" />
            <line x1="752" y1="654" x2="854" y2="644" stroke="#537AE0" strokeWidth="3.4" />
          </g>

          {/* Airport Runway Geometry (East & Southeast Terminals) */}
          <g stroke="#2F51A6" strokeWidth="2.2" opacity="0.75">
            <line x1="1362" y1="378" x2="1425" y2="398" />
            <line x1="1384" y1="364" x2="1408" y2="414" />
            <line x1="1410" y1="686" x2="1478" y2="710" />
            <line x1="1424" y1="718" x2="1474" y2="682" />
          </g>

          {/* Subtle Network Connection Lines From Hovered Marker */}
          {activeSlot &&
            MAP_LOCATIONS.filter((other) => other.id !== activeSlot.id).map((other) => (
              <line
                key={`route-${activeSlot.id}-${other.id}`}
                x1={`${activeSlot.xPercent}%`}
                y1={`${activeSlot.yPercent}%`}
                x2={`${other.xPercent}%`}
                y2={`${other.yPercent}%`}
                stroke="#7CA3FF"
                strokeWidth="1.25"
                strokeDasharray="4 6"
                opacity="0.32"
              />
            ))}
        </svg>

        {/* Cartographic Margin Scale & Coordinate Ticks */}
        <div className="hidden lg:flex absolute bottom-24 left-8 items-center gap-3 text-[10px] tracking-[0.14em] uppercase text-[#6D89C7]/75">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-12 h-[2px] bg-[#5574BA]/75 inline-block relative">
              <span className="absolute left-0 -top-[3px] w-[1px] h-2 bg-[#5574BA]" />
              <span className="absolute left-1/2 -top-[2px] w-[1px] h-1.5 bg-[#5574BA]" />
              <span className="absolute right-0 -top-[3px] w-[1px] h-2 bg-[#5574BA]" />
            </span>
            <span>5 LEAGUES</span>
          </span>
          <span>·</span>
          <span>HYRULE &amp; MIDDLE-EARTH SECTOR</span>
        </div>
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-40 max-w-[1320px] w-full mx-auto px-5 sm:px-8 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className="h-[40px] px-4 rounded-none bg-[#0D1A47]/85 hover:bg-[#132666] border border-white/25 hover:border-white/55 hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-2 backdrop-blur-md transition-all duration-200 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Home</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSwitchToGrid}
            className="h-[40px] px-4 rounded-none bg-[#0B33A6] hover:bg-[#082680] border border-[#4E74E6]/60 hover:border-white/70 hover:scale-[1.05] hover:-translate-y-0.5 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid View</span>
          </button>

          <button
            type="button"
            onClick={onOpenContact}
            className="h-[40px] px-4 rounded-none bg-white hover:bg-[#E2EAFF] hover:scale-[1.06] hover:-translate-y-0.5 text-xs sm:text-sm font-semibold text-[#081232] inline-flex items-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
          >
            <Mail className="w-4 h-4" />
            <span>Contact</span>
          </button>
        </div>
      </header>

      {/* Bold Centered Map Title (Matching EVENT MAP layout) */}
      <div className="relative z-20 text-center px-4 pt-1 pb-2 pointer-events-none">
        <h1
          className="font-display font-extrabold uppercase tracking-[-0.02em] leading-[0.95] text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.45)]"
          style={{ fontSize: 'clamp(2.2rem, 5.2vw, 3.85rem)' }}
        >
          PORTFOLIO MAP
        </h1>
        <p className="text-xs sm:text-[13px] text-[#9EB3E0] mt-1.5 font-normal">
          Click any location marker to open that section
        </p>
      </div>

      {/* Interactive Map Markers Stage */}
      <main className="relative z-20 flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 min-h-[380px] sm:min-h-[450px]">
        {/* Quiet Geographic & Realm Landmarks */}
        {QUIET_MAP_LANDMARKS.map((lm) => (
          <div
            key={lm.label}
            style={{ left: `${lm.x}%`, top: `${lm.y}%` }}
            className="hidden md:flex pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-[#7D97CF]/80"
          >
            <span className="w-2 h-2 rounded-full border border-[#7D97CF]/75 bg-[#060F2E]" />
            <span className="text-[10.5px] font-medium tracking-tight text-center max-w-[17ch] leading-tight">
              {lm.label}
            </span>
          </div>
        ))}

        {/* 7 Interactive Teardrop Map Pins */}
        {MAP_LOCATIONS.map((slot) => {
          const live = getSlotMeta(slot);
          const palette = getMinimalPalette(slot.accentTone);
          const itemCount = cards.filter((c) => slot.countDecks.includes(c.deckId)).length;
          const isHighlighted = hoveredId === slot.id;
          const isReceded = hoveredId !== null && !isHighlighted;

          return (
            <div
              key={slot.id}
              style={{ left: `${slot.xPercent}%`, top: `${slot.yPercent}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ${
                isHighlighted ? 'z-40' : isReceded ? 'z-10 opacity-25 scale-90' : 'z-20'
              }`}
            >
              <button
                type="button"
                onClick={() => handleOpenSlot(slot)}
                onMouseEnter={() => setHoveredId(slot.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === slot.id ? null : prev))}
                onFocus={() => setHoveredId(slot.id)}
                onBlur={() => setHoveredId((prev) => (prev === slot.id ? null : prev))}
                aria-label={`Open ${live.title} (${itemCount} items)`}
                className="group relative flex flex-col items-center cursor-pointer focus-visible:outline-none"
              >
                {/* Live Beacon Pulse Ring */}
                <span
                  className="pointer-events-none absolute top-[18px] w-12 h-12 rounded-full animate-ping opacity-20"
                  style={{ backgroundColor: palette.primary }}
                />

                {/* Soft Marker Halo Ring */}
                <span
                  className={`pointer-events-none absolute top-[14px] w-16 h-16 rounded-full transition-all duration-200 ${
                    isHighlighted ? 'opacity-100 scale-125' : 'opacity-0 scale-90'
                  }`}
                  style={{
                    background: `radial-gradient(circle, ${palette.primary}85 0%, transparent 72%)`,
                  }}
                />

                {/* White Teardrop Marker Pin with Empty Inner Circle */}
                <div
                  className={`relative w-[46px] h-[56px] sm:w-[52px] sm:h-[64px] transition-transform duration-200 ${
                    isHighlighted ? '-translate-y-2.5 scale-125' : ''
                  }`}
                >
                  <svg
                    viewBox="0 0 64 78"
                    className="w-full h-full drop-shadow-[0_10px_20px_rgba(0,0,0,0.55)]"
                    aria-hidden="true"
                  >
                    <path
                      d="M32 2C15.43 2 2 15.43 2 32C2 50.8 25.4 71.8 30.65 76.25C31.43 76.92 32.57 76.92 33.35 76.25C38.6 71.8 62 50.8 62 32C62 15.43 48.57 2 32 2Z"
                      fill="#FFFFFF"
                    />
                    <circle
                      cx="32"
                      cy="31"
                      r="12"
                      fill="#081338"
                      stroke={palette.primary}
                      strokeWidth="2.5"
                    />
                  </svg>
                </div>

                {/* Pin Location Label */}
                <span
                  className={`mt-1 px-2 py-0.5 text-[11px] sm:text-xs font-semibold tracking-tight whitespace-nowrap transition-all duration-150 ${
                    isHighlighted
                      ? 'bg-white text-[#081232] scale-105'
                      : 'bg-[#071133]/80 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]'
                  }`}
                >
                  {live.title}
                </span>
              </button>
            </div>
          );
        })}

        {/* Floating Live Location Inspector Card when hovering/focusing any marker */}
        {activeSlot && activeMenu && activePalette && (
          <div
            className="hidden sm:flex pointer-events-none absolute left-1/2 bottom-4 -translate-x-1/2 z-30 items-center gap-4 px-5 py-3.5 rounded-none bg-[#0A1742]/92 border border-white/25 backdrop-blur-md shadow-2xl max-w-[560px] w-max"
          >
            <span
              className="w-9 h-9 rounded-none flex items-center justify-center shrink-0"
              style={{ backgroundColor: activePalette.primary }}
            >
              <span className="w-3.5 h-3.5 rounded-full border-2 border-white bg-[#081338]" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-[#9EB3E0]">
                <span>{activeSlot.district}</span>
                <span>·</span>
                <span className="tabular-nums">{activeSlot.coordinates}</span>
                <span>·</span>
                <span className="tabular-nums">
                  {activeCount} {activeCount === 1 ? 'item' : 'items'}
                </span>
              </div>
              <p className="text-sm font-semibold text-white truncate">{activeMenu.title}</p>
              {activeMenu.kicker && (
                <p className="text-xs text-white/75 truncate">{activeMenu.kicker}</p>
              )}
            </div>
            <ArrowUpRight className="w-4 h-4 text-white/80 shrink-0" />
          </div>
        )}
      </main>

      {/* Bottom Rectangular Destination Strip with Spotlight Motion */}
      <footer className="relative z-30 max-w-[1320px] w-full mx-auto px-4 sm:px-8 pb-6 pt-3">
        <div
          onMouseLeave={() => setHoveredId(null)}
          className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3"
        >
          {MAP_LOCATIONS.map((slot) => {
            const live = getSlotMeta(slot);
            const palette = getMinimalPalette(slot.accentTone);
            const itemCount = cards.filter((c) => slot.countDecks.includes(c.deckId)).length;
            const isHighlighted = hoveredId === slot.id;
            const isReceded = hoveredId !== null && !isHighlighted;

            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => handleOpenSlot(slot)}
                onMouseEnter={() => setHoveredId(slot.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === slot.id ? null : prev))}
                onFocus={() => setHoveredId(slot.id)}
                onBlur={() => setHoveredId((prev) => (prev === slot.id ? null : prev))}
                style={
                  isHighlighted
                    ? {
                        borderColor: '#FFFFFF',
                        backgroundColor: palette.primary,
                      }
                    : undefined
                }
                className={`group px-3.5 py-3 rounded-none border text-left transition-all duration-200 cursor-pointer ${
                  isHighlighted
                    ? 'relative z-20 scale-[1.08] -translate-y-1.5 text-white shadow-2xl'
                    : isReceded
                      ? 'opacity-25 scale-[0.94] bg-[#081338]/82 border-white/20 text-white/80'
                      : 'bg-[#081338]/82 border-white/25 text-white/95'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-none shrink-0"
                    style={{ backgroundColor: isHighlighted ? '#FFFFFF' : palette.primary }}
                  />
                  <span className="text-[11px] text-white/65 tabular-nums">
                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs sm:text-[13px] font-medium truncate">{live.title}</p>
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
}
