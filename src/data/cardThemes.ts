import { AccentTone } from '../types/portfolio';

export interface CardPalette {
  rim: string;
  surface: string;
  translucentSurface: string;
  outerExtensionBg: string;
  outerExtensionBorder: string;
  lightPageBg: string;
  subtitleText: string;
  glow: string;
  swatch: string;
  pillBg: string;
  pillBorder: string;
  pillShadow: string;
}

export const TONE_CYCLE: AccentTone[] = ['emerald', 'cyan', 'amber', 'rose', 'violet', 'slate'];

export const CARD_PALETTES: Record<AccentTone, CardPalette> = {
  emerald: {
    rim: 'from-[#9ff7d4]/65 via-[#3bbf8e]/38 to-[#165944]/60',
    surface: 'linear-gradient(155deg, #2fa478 0%, #1c6e53 52%, #0e382b 100%)',
    translucentSurface:
      'linear-gradient(145deg, rgba(47, 164, 120, 0.28) 0%, rgba(28, 110, 83, 0.22) 55%, rgba(16, 62, 48, 0.30) 100%)',
    outerExtensionBg:
      'linear-gradient(145deg, rgba(140, 245, 204, 0.16) 0%, rgba(56, 196, 146, 0.10) 52%, rgba(28, 118, 88, 0.14) 100%)',
    outerExtensionBorder: 'rgba(176, 250, 222, 0.30)',
    lightPageBg: 'linear-gradient(145deg, #1b3838 0%, #244a4d 48%, #1d2f4a 100%)',
    subtitleText: 'text-emerald-100/90',
    glow: 'rgba(52, 211, 153, 0.24)',
    swatch: 'linear-gradient(135deg, #32a87c, #175c47)',
    pillBg: 'linear-gradient(135deg, rgba(47, 164, 120, 0.42), rgba(20, 88, 66, 0.56))',
    pillBorder: 'rgba(134, 242, 199, 0.42)',
    pillShadow: '0 6px 18px rgba(16, 122, 85, 0.24)',
  },
  cyan: {
    rim: 'from-[#a6ecff]/65 via-[#38b4e6]/38 to-[#124872]/60',
    surface: 'linear-gradient(155deg, #2cb0e3 0%, #1974ab 52%, #0d3a60 100%)',
    translucentSurface:
      'linear-gradient(145deg, rgba(44, 176, 227, 0.28) 0%, rgba(25, 116, 171, 0.22) 55%, rgba(14, 62, 102, 0.30) 100%)',
    outerExtensionBg:
      'linear-gradient(145deg, rgba(150, 232, 255, 0.16) 0%, rgba(56, 186, 238, 0.10) 52%, rgba(26, 114, 172, 0.14) 100%)',
    outerExtensionBorder: 'rgba(182, 240, 255, 0.32)',
    lightPageBg: 'linear-gradient(145deg, #1b3354 0%, #25476e 48%, #283663 100%)',
    subtitleText: 'text-sky-100/90',
    glow: 'rgba(56, 189, 248, 0.26)',
    swatch: 'linear-gradient(135deg, #2fb5e6, #14669c)',
    pillBg: 'linear-gradient(135deg, rgba(44, 176, 227, 0.44), rgba(20, 96, 146, 0.58))',
    pillBorder: 'rgba(147, 230, 255, 0.46)',
    pillShadow: '0 6px 18px rgba(14, 116, 168, 0.24)',
  },
  amber: {
    rim: 'from-[#ffe6ad]/65 via-[#f29f46]/38 to-[#8a3a18]/60',
    surface: 'linear-gradient(155deg, #ef9a3b 0%, #c95f22 54%, #752e12 100%)',
    translucentSurface:
      'linear-gradient(145deg, rgba(239, 154, 59, 0.28) 0%, rgba(201, 95, 34, 0.22) 55%, rgba(117, 46, 18, 0.30) 100%)',
    outerExtensionBg:
      'linear-gradient(145deg, rgba(255, 224, 154, 0.16) 0%, rgba(242, 158, 66, 0.10) 52%, rgba(176, 86, 30, 0.14) 100%)',
    outerExtensionBorder: 'rgba(255, 232, 178, 0.32)',
    lightPageBg: 'linear-gradient(145deg, #3b2d45 0%, #523b4e 48%, #2c3556 100%)',
    subtitleText: 'text-amber-100/90',
    glow: 'rgba(251, 191, 36, 0.24)',
    swatch: 'linear-gradient(135deg, #f29d38, #c45822)',
    pillBg: 'linear-gradient(135deg, rgba(239, 154, 59, 0.44), rgba(178, 82, 28, 0.58))',
    pillBorder: 'rgba(255, 224, 154, 0.46)',
    pillShadow: '0 6px 18px rgba(186, 86, 26, 0.24)',
  },
  rose: {
    rim: 'from-[#ffc2d1]/65 via-[#ea5c7f]/38 to-[#731c36]/60',
    surface: 'linear-gradient(155deg, #e35274 0%, #ad294d 54%, #5e152c 100%)',
    translucentSurface:
      'linear-gradient(145deg, rgba(227, 82, 116, 0.28) 0%, rgba(173, 41, 77, 0.22) 55%, rgba(94, 21, 44, 0.30) 100%)',
    outerExtensionBg:
      'linear-gradient(145deg, rgba(255, 186, 206, 0.16) 0%, rgba(236, 94, 132, 0.10) 52%, rgba(154, 38, 74, 0.14) 100%)',
    outerExtensionBorder: 'rgba(255, 200, 216, 0.32)',
    lightPageBg: 'linear-gradient(145deg, #35274a 0%, #4d335c 48%, #28385e 100%)',
    subtitleText: 'text-rose-100/90',
    glow: 'rgba(251, 113, 133, 0.24)',
    swatch: 'linear-gradient(135deg, #eb5475, #a8284b)',
    pillBg: 'linear-gradient(135deg, rgba(227, 82, 116, 0.44), rgba(154, 34, 68, 0.58))',
    pillBorder: 'rgba(255, 179, 198, 0.46)',
    pillShadow: '0 6px 18px rgba(168, 34, 72, 0.24)',
  },
  violet: {
    rim: 'from-[#dcd0ff]/65 via-[#9174eb]/38 to-[#38237a]/60',
    surface: 'linear-gradient(155deg, #8669e0 0%, #5338a8 54%, #2a1a61 100%)',
    translucentSurface:
      'linear-gradient(145deg, rgba(134, 105, 224, 0.28) 0%, rgba(83, 56, 168, 0.22) 55%, rgba(42, 26, 97, 0.30) 100%)',
    outerExtensionBg:
      'linear-gradient(145deg, rgba(212, 196, 255, 0.16) 0%, rgba(142, 112, 232, 0.10) 52%, rgba(78, 52, 164, 0.14) 100%)',
    outerExtensionBorder: 'rgba(222, 208, 255, 0.32)',
    lightPageBg: 'linear-gradient(145deg, #272752 0%, #37346d 48%, #23385e 100%)',
    subtitleText: 'text-violet-100/90',
    glow: 'rgba(167, 139, 250, 0.26)',
    swatch: 'linear-gradient(135deg, #8b6ee6, #4c369e)',
    pillBg: 'linear-gradient(135deg, rgba(134, 105, 224, 0.44), rgba(74, 48, 156, 0.58))',
    pillBorder: 'rgba(210, 194, 255, 0.46)',
    pillShadow: '0 6px 18px rgba(84, 54, 176, 0.24)',
  },
  slate: {
    rim: 'from-[#c7e0ff]/65 via-[#6292c7]/38 to-[#223e61]/60',
    surface: 'linear-gradient(155deg, #5687bd 0%, #325580 54%, #182d47 100%)',
    translucentSurface:
      'linear-gradient(145deg, rgba(86, 135, 189, 0.28) 0%, rgba(50, 85, 128, 0.22) 55%, rgba(24, 45, 71, 0.30) 100%)',
    outerExtensionBg:
      'linear-gradient(145deg, rgba(190, 220, 255, 0.16) 0%, rgba(92, 142, 198, 0.10) 52%, rgba(46, 80, 122, 0.14) 100%)',
    outerExtensionBorder: 'rgba(204, 228, 255, 0.30)',
    lightPageBg: 'linear-gradient(145deg, #223552 0%, #2d4669 48%, #273357 100%)',
    subtitleText: 'text-blue-100/90',
    glow: 'rgba(96, 165, 250, 0.24)',
    swatch: 'linear-gradient(135deg, #5a8bc0, #2d4d73)',
    pillBg: 'linear-gradient(135deg, rgba(86, 135, 189, 0.44), rgba(44, 76, 118, 0.58))',
    pillBorder: 'rgba(184, 216, 255, 0.44)',
    pillShadow: '0 6px 18px rgba(42, 78, 124, 0.24)',
  },
};

export function getPillToneStyle(tone: AccentTone) {
  const palette = CARD_PALETTES[tone] || CARD_PALETTES.cyan;
  return {
    background: palette.pillBg,
    borderColor: palette.pillBorder,
    boxShadow: palette.pillShadow,
  };
}

export const HOMEPAGE_BUTTON_STYLES = {
  blue: {
    background: 'linear-gradient(135deg, rgba(42, 134, 232, 0.44), rgba(22, 74, 158, 0.6))',
    borderColor: 'rgba(147, 206, 255, 0.36)',
    boxShadow: '0 3px 10px rgba(0, 0, 0, 0.24)',
  },
  purple: {
    background: 'linear-gradient(135deg, rgba(138, 96, 232, 0.44), rgba(76, 44, 162, 0.6))',
    borderColor: 'rgba(210, 188, 255, 0.36)',
    boxShadow: '0 3px 10px rgba(0, 0, 0, 0.24)',
  },
  pink: {
    background: 'linear-gradient(135deg, rgba(236, 76, 154, 0.46), rgba(164, 34, 102, 0.62))',
    borderColor: 'rgba(255, 184, 220, 0.38)',
    boxShadow: '0 3px 10px rgba(0, 0, 0, 0.24)',
  },
} as const;

export interface MinimalPalette {
  primary: string;
  primaryHover: string;
  heading: string;
  kicker: string;
  softBg: string;
  softBorder: string;
  cardBorder: string;
  cardHoverBg: string;
  accentStripMuted: string;
  hoverShadow: string;
}

export const MINIMAL_PALETTES: Record<AccentTone, MinimalPalette> = {
  slate: {
    primary: '#0B33A6',
    primaryHover: '#082680',
    heading: '#0F2C8A',
    kicker: '#3B5BA9',
    softBg: '#EEF3FC',
    softBorder: '#D0DCF2',
    cardBorder: '#D4DFEE',
    cardHoverBg: '#F7FAFF',
    accentStripMuted: 'rgba(11, 51, 166, 0.2)',
    hoverShadow: '0 14px 30px rgba(11, 51, 166, 0.1)',
  },
  cyan: {
    primary: '#0E7490',
    primaryHover: '#155E75',
    heading: '#164E63',
    kicker: '#0891B2',
    softBg: '#ECFEFF',
    softBorder: '#A5F3FC',
    cardBorder: '#CBEBF2',
    cardHoverBg: '#F4FDFF',
    accentStripMuted: 'rgba(14, 116, 144, 0.22)',
    hoverShadow: '0 14px 30px rgba(14, 116, 144, 0.11)',
  },
  emerald: {
    primary: '#047857',
    primaryHover: '#065F46',
    heading: '#064E3B',
    kicker: '#059669',
    softBg: '#ECFDF5',
    softBorder: '#A7F3D0',
    cardBorder: '#C6ECD9',
    cardHoverBg: '#F4FCF8',
    accentStripMuted: 'rgba(4, 120, 87, 0.22)',
    hoverShadow: '0 14px 30px rgba(4, 120, 87, 0.11)',
  },
  violet: {
    primary: '#5B21B6',
    primaryHover: '#4C1D95',
    heading: '#3B0764',
    kicker: '#6D28D9',
    softBg: '#F5F3FF',
    softBorder: '#DDD6FE',
    cardBorder: '#DCD6F3',
    cardHoverBg: '#FAF8FF',
    accentStripMuted: 'rgba(91, 33, 182, 0.22)',
    hoverShadow: '0 14px 30px rgba(91, 33, 182, 0.11)',
  },
  amber: {
    primary: '#B45309',
    primaryHover: '#92400E',
    heading: '#78350F',
    kicker: '#D97706',
    softBg: '#FFFBEB',
    softBorder: '#FDE68A',
    cardBorder: '#F0DEC0',
    cardHoverBg: '#FFFDF4',
    accentStripMuted: 'rgba(180, 83, 9, 0.22)',
    hoverShadow: '0 14px 30px rgba(180, 83, 9, 0.11)',
  },
  rose: {
    primary: '#BE123C',
    primaryHover: '#9F1239',
    heading: '#881337',
    kicker: '#E11D48',
    softBg: '#FFF1F2',
    softBorder: '#FECDD3',
    cardBorder: '#F2CED6',
    cardHoverBg: '#FFF7F8',
    accentStripMuted: 'rgba(190, 18, 60, 0.22)',
    hoverShadow: '0 14px 30px rgba(190, 18, 60, 0.11)',
  },
};

export function getMinimalPalette(tone: AccentTone = 'slate'): MinimalPalette {
  return MINIMAL_PALETTES[tone] || MINIMAL_PALETTES.slate;
}

