import React, { useEffect, useRef } from 'react';

interface SkaterPalette {
  outline: string;
  hat: string;
  hatTrim: string;
  skin: string;
  coatLight: string;
  coat: string;
  coatShade: string;
  scarf: string;
  scarfAlt: string;
  mitten: string;
  pants: string;
  skate: string;
}

const SKATER_PALETTES: SkaterPalette[] = [
  // 1. Dusty slate-blue winter parka + earflap hat + striped mustard/navy scarf
  {
    outline: '#1E293B',
    hat: '#475569',
    hatTrim: '#CBD5E1',
    skin: '#F3CBB0',
    coatLight: '#94B0C7',
    coat: '#64839E',
    coatShade: '#435E78',
    scarf: '#D99B26',
    scarfAlt: '#334155',
    mitten: '#E2E8F0',
    pants: '#283645',
    skate: '#F8FAFC',
  },
  // 2. Cream puffy quilted jacket + dark knit beanie + billowing spotted scarf
  {
    outline: '#1E293B',
    hat: '#334155',
    hatTrim: '#F1F5F9',
    skin: '#F1C6A6',
    coatLight: '#FFFFFF',
    coat: '#E8EEF5',
    coatShade: '#B6C4D4',
    scarf: '#475569',
    scarfAlt: '#FBBF24',
    mitten: '#64748B',
    pants: '#334155',
    skate: '#FFFFFF',
  },
  // 3. Sage-olive hooded cloak + knit pom cap + warm mittens
  {
    outline: '#222922',
    hat: '#787E6E',
    hatTrim: '#BCC2B2',
    skin: '#ECC19E',
    coatLight: '#A2A794',
    coat: '#7C826E',
    coatShade: '#565C4A',
    scarf: '#CBD5C0',
    scarfAlt: '#8B7355',
    mitten: '#C27848',
    pants: '#373B30',
    skate: '#F1F5F9',
  },
  // 4. Vibrant orange-crown beanie + sage-teal coat + fluttering spotted tan scarf
  {
    outline: '#1E293B',
    hat: '#EA580C',
    hatTrim: '#1E293B',
    skin: '#F2C9A8',
    coatLight: '#709C97',
    coat: '#49736F',
    coatShade: '#2F4F4C',
    scarf: '#B47B44',
    scarfAlt: '#FDE68A',
    mitten: '#EA580C',
    pants: '#1E293B',
    skate: '#FFFFFF',
  },
];

// 16x21 high-detail miniature 3/4 isometric pixel-art skater grids
// Legend: O=outline, H=hat, T=hatTrim, S=skin, E=eye, L=coatLight, C=coat, D=coatShade, F=scarf, M=mitten, P=pants, K=skate
const SPRITE_GLIDE_A = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHHHHHHHO...',
  '...OTTTTTTTTO...',
  '...OSSSSSSSSO...',
  '...OSSEOOESSO...',
  '....OSSSSSSO....',
  '...OOFFFFFFOO...',
  '..OLLCCCCCCCDO..',
  '.OMLCCCCCCCCDMO.',
  '.OOLCCCCCCCCDOO.',
  '..OCCCCCCCCDDO..',
  '..OCCCCCCDDDDO..',
  '...OOOOOOOOOO...',
  '....OPP..PPO....',
  '....OPP...PPO...',
  '...OPP....PPO...',
  '...OKKO...OKKO..',
  '..OKKKO..OKKKO..',
];

const SPRITE_GLIDE_B = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHHHHHHHO...',
  '...OTTTTTTTTO...',
  '...OSSSSSSSSO...',
  '...OSSEOOESSO...',
  '....OSSSSSSO....',
  '...OOFFFFFFOO...',
  '..OLLCCCCCCCDO..',
  '.OMLCCCCCCCCDMO.',
  '..OLCCCCCCCCDO..',
  '..OCCCCCCCCDDO..',
  '...OCCCCCDDDDO..',
  '...OOOOOOOOOO...',
  '....OPP..PPO....',
  '...OPP..PPO.....',
  '...OPP..PPO.....',
  '..OKKO..OKKO....',
  '.OKKKO.OKKKO....',
];

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

interface SkaterState {
  x: number;
  yRatio: number;
  baseYRatio: number;
  vx: number;
  targetVx: number;
  palette: SkaterPalette;
  phase: number;
  waveAmp: number;
  waveFreq: number;
  turnTimer: number;
  trail: TrailPoint[];
  scarfWave: number;
}

interface IceChip {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface Snowflake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  glintPhase: number;
}

interface JaggedCrack {
  points: { x: number; y: number }[];
  branches: { x1: number; y1: number; x2: number; y2: number }[];
  alpha: number;
}

function drawDetailedSkater(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facingRight: boolean,
  strideFrame: number,
  palette: SkaterPalette,
  scarfWave: number,
  tilt: number
) {
  const grid = strideFrame === 0 ? SPRITE_GLIDE_A : SPRITE_GLIDE_B;
  const px = 1.5; // 24 x 28.5 CSS px crisp high-detail miniature sprite
  const cols = grid[0].length;
  const rows = grid.length;
  const originX = Math.round((x - (cols * px) / 2) * 2) / 2;
  const originY = Math.round((y - rows * px) * 2) / 2;

  ctx.save();

  // Long angled 3/4 winter cast shadow stretching down-right across the ice
  ctx.fillStyle = 'rgba(72, 130, 188, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 9, y + 1.5, 13, 3.2, 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Tight skate contact shadow
  ctx.fillStyle = 'rgba(30, 78, 130, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 0.5, 8.5, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle lean into carves
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.translate(-x, -y);

  // Flowing multi-segment dotted/striped trailing scarf ribbon
  const tailDir = facingRight ? -1 : 1;
  const scarfStartX = x + tailDir * 6.5;
  const scarfStartY = originY + 7.5 * px;
  for (let s = 0; s < 8; s += 1) {
    const t = s / 7;
    const sx = scarfStartX + tailDir * s * 2.3;
    const sy =
      scarfStartY -
      t * 3.2 +
      Math.sin(scarfWave + s * 0.85) * (1.2 + t * 2.2);
    ctx.fillStyle = palette.outline;
    ctx.fillRect(Math.round(sx) - 0.5, Math.round(sy) - 0.5, 2.6, 2.6);
    ctx.fillStyle = s % 2 === 0 ? palette.scarf : palette.scarfAlt;
    ctx.fillRect(Math.round(sx), Math.round(sy), 1.8, 1.8);
  }

  // Draw crisp 16x19 pixel-art figure
  for (let r = 0; r < rows; r += 1) {
    const row = grid[r];
    for (let c = 0; c < cols; c += 1) {
      const ch = row[facingRight ? cols - 1 - c : c];
      if (ch === '.') continue;
      let color = palette.coat;
      if (ch === 'O') color = palette.outline;
      else if (ch === 'H') color = palette.hat;
      else if (ch === 'T') color = palette.hatTrim;
      else if (ch === 'S') color = palette.skin;
      else if (ch === 'E') color = palette.outline;
      else if (ch === 'L') color = palette.coatLight;
      else if (ch === 'C') color = palette.coat;
      else if (ch === 'D') color = palette.coatShade;
      else if (ch === 'F') color = palette.scarf;
      else if (ch === 'M') color = palette.mitten;
      else if (ch === 'P') color = palette.pants;
      else if (ch === 'K') color = palette.skate;
      ctx.fillStyle = color;
      ctx.fillRect(originX + c * px, originY + r * px, px + 0.15, px + 0.15);
    }
  }

  ctx.restore();
}

export function drawFrostFernBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  depth: number,
  alpha: number
) {
  if (depth <= 0 || length < 4) return;
  const ex = x + Math.cos(angle) * length;
  const ey = y + Math.sin(angle) * length;

  // Ice shadow stroke
  ctx.strokeStyle = `rgba(125, 185, 240, ${alpha * 0.55})`;
  ctx.lineWidth = depth > 1 ? 1.3 : 0.85;
  ctx.beginPath();
  ctx.moveTo(x + 0.8, y + 0.8);
  ctx.lineTo(ex + 0.8, ey + 0.8);
  ctx.stroke();

  // Crisp bright frost needle
  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.lineWidth = depth > 1 ? 1.15 : 0.75;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  // Cascading crystalline side fronds
  const steps = depth === 3 ? 4 : 3;
  for (let i = 1; i <= steps; i += 1) {
    const t = i / (steps + 0.6);
    const bx = x + Math.cos(angle) * length * t;
    const by = y + Math.sin(angle) * length * t;
    const childLen = length * (0.48 - t * 0.18);
    drawFrostFernBranch(ctx, bx, by, angle + 0.64, childLen, depth - 1, alpha * 0.88);
    drawFrostFernBranch(ctx, bx, by, angle - 0.64, childLen, depth - 1, alpha * 0.88);
  }
}

function drawIceBackdropAndFrost(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cracks: JaggedCrack[]
) {
  ctx.save();

  // Soft frosted translucent ice surface gradient
  const iceBackdrop = ctx.createLinearGradient(0, 0, 0, height);
  iceBackdrop.addColorStop(0, 'rgba(245, 247, 250, 0)');
  iceBackdrop.addColorStop(0.24, 'rgba(220, 239, 255, 0.54)');
  iceBackdrop.addColorStop(0.68, 'rgba(196, 228, 255, 0.78)');
  iceBackdrop.addColorStop(1, 'rgba(176, 217, 255, 0.88)');
  ctx.fillStyle = iceBackdrop;
  ctx.fillRect(0, 0, width, height);

  // Subtle diagonal glacial reflection sheens across the rink
  for (let i = 0; i < 3; i += 1) {
    const sx = width * (0.14 + i * 0.34);
    const sheen = ctx.createLinearGradient(sx, 0, sx + 140, height);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.24)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.moveTo(sx, 18);
    ctx.lineTo(sx + 85, 18);
    ctx.lineTo(sx + 165, height);
    ctx.lineTo(sx + 80, height);
    ctx.closePath();
    ctx.fill();
  }

  // Jagged polygonal ice fractures with dual cyan/white refraction edges
  for (const crack of cracks) {
    ctx.strokeStyle = `rgba(110, 175, 235, ${crack.alpha * 0.62})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    crack.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x + 1, pt.y + 1);
      else ctx.lineTo(pt.x + 1, pt.y + 1);
    });
    for (const br of crack.branches) {
      ctx.moveTo(br.x1 + 1, br.y1 + 1);
      ctx.lineTo(br.x2 + 1, br.y2 + 1);
    }
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 255, 255, ${crack.alpha})`;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    crack.points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    for (const br of crack.branches) {
      ctx.moveTo(br.x1, br.y1);
      ctx.lineTo(br.x2, br.y2);
    }
    ctx.stroke();
  }

  // Dense feathered frost ferns along right, left, and bottom corners
  drawFrostFernBranch(ctx, width + 4, height - 92, Math.PI * 0.86, 56, 3, 0.52);
  drawFrostFernBranch(ctx, width - 22, height + 2, -Math.PI * 0.66, 48, 3, 0.48);
  drawFrostFernBranch(ctx, width + 2, height - 28, Math.PI * 0.96, 40, 2, 0.42);
  drawFrostFernBranch(ctx, -4, height - 68, 0.28, 46, 3, 0.45);
  drawFrostFernBranch(ctx, 18, height + 2, -0.58, 36, 2, 0.42);

  // Subtle rim highlight along bottom border
  const bottomGlow = ctx.createLinearGradient(0, height - 18, 0, height);
  bottomGlow.addColorStop(0, 'rgba(186, 224, 255, 0)');
  bottomGlow.addColorStop(1, 'rgba(255, 255, 255, 0.42)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, height - 18, width, 18);

  ctx.restore();
}

function drawLilyLeaf(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  angle: number,
  length: number,
  bend: number,
  halfWidth: number,
  alpha: number
) {
  const tipX = baseX + Math.cos(angle) * length;
  const tipY = baseY + Math.sin(angle) * length;
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  const midX = (baseX + tipX) * 0.5 + nx * bend;
  const midY = (baseY + tipY) * 0.5 + ny * bend;

  const grad = ctx.createLinearGradient(baseX, baseY, tipX, tipY);
  grad.addColorStop(0, `rgba(74, 122, 118, ${alpha * 0.92})`);
  grad.addColorStop(0.55, `rgba(116, 162, 156, ${alpha * 0.85})`);
  grad.addColorStop(1, `rgba(176, 212, 214, ${alpha * 0.72})`);

  ctx.save();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo(midX + nx * halfWidth, midY + ny * halfWidth, tipX, tipY);
  ctx.quadraticCurveTo(midX - nx * halfWidth, midY - ny * halfWidth, baseX, baseY);
  ctx.closePath();
  ctx.fill();

  // Subtle pale center rib vein
  ctx.strokeStyle = `rgba(232, 246, 244, ${alpha * 0.58})`;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.restore();
}

function drawLilyBud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Soft shadow
  ctx.fillStyle = `rgba(88, 138, 192, ${alpha * 0.22})`;
  ctx.beginPath();
  ctx.ellipse(0.8, 1.5, 4.2 * scale, 9.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ivory-ice tapered bud
  const grad = ctx.createLinearGradient(0, 8 * scale, 0, -10 * scale);
  grad.addColorStop(0, `rgba(190, 218, 224, ${alpha})`);
  grad.addColorStop(0.35, `rgba(236, 244, 255, ${alpha})`);
  grad.addColorStop(1, `rgba(255, 255, 255, ${alpha})`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 8 * scale);
  ctx.bezierCurveTo(6 * scale, 2 * scale, 4.5 * scale, -6 * scale, 0, -11.5 * scale);
  ctx.bezierCurveTo(-4.5 * scale, -6 * scale, -6 * scale, 2 * scale, 0, 8 * scale);
  ctx.closePath();
  ctx.fill();

  // Sage calyx base
  ctx.fillStyle = `rgba(98, 146, 138, ${alpha * 0.9})`;
  ctx.beginPath();
  ctx.moveTo(-3.2 * scale, 5.2 * scale);
  ctx.quadraticCurveTo(0, 10.5 * scale, 3.2 * scale, 5.2 * scale);
  ctx.quadraticCurveTo(0, 6.8 * scale, -3.2 * scale, 5.2 * scale);
  ctx.fill();

  ctx.restore();
}

function drawLilyBloom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  // Soft icy lift shadow underneath bloom
  ctx.fillStyle = `rgba(80, 132, 188, ${alpha * 0.2})`;
  ctx.beginPath();
  ctx.ellipse(1.5, 2.5, radius * 0.98, radius * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawPetal = (angle: number, isInner: boolean) => {
    ctx.save();
    ctx.rotate(angle);
    const len = isInner ? radius * 0.98 : radius * 1.06;
    const w = isInner ? radius * 0.34 : radius * 0.29;

    const grad = ctx.createLinearGradient(0, 0, 0, -len);
    if (isInner) {
      grad.addColorStop(0, `rgba(218, 232, 236, ${alpha})`);
      grad.addColorStop(0.28, `rgba(244, 248, 255, ${alpha})`);
      grad.addColorStop(1, `rgba(255, 255, 255, ${alpha})`);
    } else {
      grad.addColorStop(0, `rgba(202, 222, 242, ${alpha * 0.98})`);
      grad.addColorStop(0.32, `rgba(232, 242, 252, ${alpha})`);
      grad.addColorStop(1, `rgba(252, 254, 255, ${alpha})`);
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(w, -len * 0.28, w * 0.92, -len * 0.72, 0, -len);
    ctx.bezierCurveTo(-w * 0.92, -len * 0.72, -w, -len * 0.28, 0, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle crisp icy edge
    ctx.strokeStyle = `rgba(148, 184, 220, ${alpha * 0.42})`;
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // Delicate center petal vein
    ctx.strokeStyle = `rgba(156, 192, 212, ${alpha * 0.38})`;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.08);
    ctx.lineTo(0, -len * 0.78);
    ctx.stroke();

    ctx.restore();
  };

  // Outer 3 petals then inner 3 overlapping petals
  for (let i = 0; i < 3; i += 1) {
    drawPetal((i * Math.PI * 2) / 3, false);
  }
  for (let i = 0; i < 3; i += 1) {
    drawPetal((i * Math.PI * 2) / 3 + Math.PI / 3, true);
  }

  // Soft pale-sage star throat
  const throat = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.32);
  throat.addColorStop(0, `rgba(154, 194, 168, ${alpha * 0.68})`);
  throat.addColorStop(0.55, `rgba(214, 236, 222, ${alpha * 0.35})`);
  throat.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = throat;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
  ctx.fill();

  // Delicate curved stamens with warm golden-amber anthers
  const stamenCount = 5;
  for (let i = 0; i < stamenCount; i += 1) {
    const a = (i * Math.PI * 2) / stamenCount + 0.35;
    const len = radius * 0.44;
    const ex = Math.cos(a) * len;
    const ey = Math.sin(a) * len;
    const cx = Math.cos(a + 0.25) * len * 0.52;
    const cy = Math.sin(a + 0.25) * len * 0.52;

    ctx.strokeStyle = `rgba(220, 232, 210, ${alpha * 0.92})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();

    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(a + 0.6);
    ctx.fillStyle = `rgba(208, 146, 52, ${alpha * 0.92})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.9, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pearl center pistil dot
  ctx.fillStyle = `rgba(148, 184, 152, ${alpha * 0.9})`;
  ctx.beginPath();
  ctx.arc(0, 0, 1.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLilyStemAndBloom(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  topX: number,
  topY: number,
  bend: number,
  radius: number,
  rotation: number,
  sway: number,
  alpha: number,
  kind: 'bloom' | 'bud'
) {
  const sx = topX + sway;
  const sy = topY;
  const ctrlX = (baseX + sx) * 0.5 + bend;
  const ctrlY = (baseY + sy) * 0.52;

  ctx.save();
  ctx.strokeStyle = `rgba(82, 130, 122, ${alpha * 0.84})`;
  ctx.lineWidth = kind === 'bloom' ? 1.85 : 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, sx, sy);
  ctx.stroke();
  ctx.restore();

  if (kind === 'bloom') {
    drawLilyBloom(ctx, sx, sy, radius, rotation + sway * 0.02, alpha);
  } else {
    drawLilyBud(ctx, sx, sy, rotation + sway * 0.03, radius / 14, alpha);
  }
}

function drawBottomLilies(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  now: number,
  prefersReduced: boolean
) {
  const t = prefersReduced ? 0 : now * 0.00095;
  ctx.save();

  // Left corner lily cluster
  const lb = height + 4;
  drawLilyLeaf(ctx, 26, lb, -1.08, 66, -12, 8.5, 0.82);
  drawLilyLeaf(ctx, 42, lb, -0.58, 72, 14, 7.8, 0.78);
  drawLilyLeaf(ctx, 18, lb, -1.42, 54, -6, 7.2, 0.76);
  drawLilyStemAndBloom(
    ctx,
    38,
    lb,
    62,
    height - 54,
    -12,
    18.5,
    0.25,
    Math.sin(t) * 2.2,
    0.95,
    'bloom'
  );
  drawLilyStemAndBloom(
    ctx,
    56,
    lb,
    98,
    height - 32,
    6,
    13.5,
    -0.38,
    Math.sin(t + 1.4) * 1.7,
    0.92,
    'bloom'
  );
  drawLilyStemAndBloom(
    ctx,
    24,
    lb,
    28,
    height - 72,
    -6,
    13.5,
    -0.28,
    Math.sin(t + 2.3) * 2.4,
    0.9,
    'bud'
  );

  // Right corner lily cluster (mirrored composition)
  drawLilyLeaf(ctx, width - 28, lb, -2.06, 68, 12, 8.5, 0.82);
  drawLilyLeaf(ctx, width - 46, lb, -2.56, 74, -14, 7.8, 0.78);
  drawLilyLeaf(ctx, width - 18, lb, -1.72, 52, 6, 7.2, 0.76);
  drawLilyStemAndBloom(
    ctx,
    width - 42,
    lb,
    width - 66,
    height - 56,
    12,
    19,
    -0.22,
    Math.sin(t + 0.9) * 2.2,
    0.95,
    'bloom'
  );
  drawLilyStemAndBloom(
    ctx,
    width - 62,
    lb,
    width - 104,
    height - 31,
    -8,
    13.5,
    0.4,
    Math.sin(t + 2.1) * 1.7,
    0.92,
    'bloom'
  );
  drawLilyStemAndBloom(
    ctx,
    width - 26,
    lb,
    width - 30,
    height - 74,
    7,
    13.5,
    0.26,
    Math.sin(t + 3.1) * 2.4,
    0.9,
    'bud'
  );

  // Subtle low accent blooms along the inner edges on wider screens
  if (width >= 640) {
    const lx = width * 0.24;
    drawLilyLeaf(ctx, lx - 6, lb, -0.78, 38, 6, 5.2, 0.7);
    drawLilyLeaf(ctx, lx + 4, lb, -2.28, 34, -5, 4.8, 0.68);
    drawLilyStemAndBloom(
      ctx,
      lx,
      lb,
      lx + 8,
      height - 22,
      -4,
      12.5,
      0.55,
      Math.sin(t + 1.8) * 1.2,
      0.88,
      'bloom'
    );
    drawLilyStemAndBloom(
      ctx,
      lx - 10,
      lb,
      lx - 20,
      height - 26,
      -4,
      10,
      -0.42,
      Math.sin(t + 2.6) * 1.4,
      0.84,
      'bud'
    );

    const rx = width * 0.76;
    drawLilyLeaf(ctx, rx + 6, lb, -2.36, 38, -6, 5.2, 0.7);
    drawLilyLeaf(ctx, rx - 4, lb, -0.86, 34, 5, 4.8, 0.68);
    drawLilyStemAndBloom(
      ctx,
      rx,
      lb,
      rx - 8,
      height - 22,
      4,
      12.5,
      -0.5,
      Math.sin(t + 0.5) * 1.2,
      0.88,
      'bloom'
    );
    drawLilyStemAndBloom(
      ctx,
      rx + 10,
      lb,
      rx + 20,
      height - 26,
      4,
      10,
      0.42,
      Math.sin(t + 1.3) * 1.4,
      0.84,
      'bud'
    );
  }

  ctx.restore();
}

export function WinterSkatersPreview() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    const skaters: SkaterState[] = [];
    const chips: IceChip[] = [];
    const flakes: Snowflake[] = [];
    const cracks: JaggedCrack[] = [];

    const setupScene = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(110, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      if (skaters.length === 0) {
        const startOffsets = [0.14, 0.34, 0.58, 0.78];
        const baseSpeeds = [32, -28, 29, -35];
        const yBases = [0.78, 0.68, 0.8, 0.71];
        SKATER_PALETTES.forEach((palette, idx) => {
          skaters.push({
            x: width * startOffsets[idx],
            yRatio: yBases[idx],
            baseYRatio: yBases[idx],
            vx: baseSpeeds[idx],
            targetVx: baseSpeeds[idx],
            palette,
            phase: idx * 1.65,
            waveAmp: 0.07 + (idx % 2) * 0.025,
            waveFreq: 1.0 + idx * 0.14,
            turnTimer: 4.5 + idx * 2.1,
            trail: [],
            scarfWave: idx * 2.1,
          });
        });
      }

      if (flakes.length === 0) {
        const flakeCount = Math.min(52, Math.max(24, Math.floor(width / 26)));
        for (let i = 0; i < flakeCount; i += 1) {
          flakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: -7 + Math.random() * 14,
            vy: 8 + Math.random() * 15,
            size: Math.random() < 0.7 ? 1.5 : 2.5,
            alpha: 0.4 + Math.random() * 0.5,
            glintPhase: Math.random() * Math.PI * 2,
          });
        }
      }

      cracks.length = 0;
      cracks.push(
        {
          points: [
            { x: width * 0.02, y: height * 0.48 },
            { x: width * 0.09, y: height * 0.55 },
            { x: width * 0.15, y: height * 0.65 },
            { x: width * 0.21, y: height * 0.79 },
          ],
          branches: [
            { x1: width * 0.09, y1: height * 0.55, x2: width * 0.13, y2: height * 0.49 },
            { x1: width * 0.15, y1: height * 0.65, x2: width * 0.12, y2: height * 0.73 },
          ],
          alpha: 0.62,
        },
        {
          points: [
            { x: width * 0.34, y: height * 0.34 },
            { x: width * 0.36, y: height * 0.54 },
            { x: width * 0.385, y: height * 0.74 },
            { x: width * 0.4, y: height * 0.96 },
          ],
          branches: [
            { x1: width * 0.36, y1: height * 0.54, x2: width * 0.33, y2: height * 0.62 },
            { x1: width * 0.385, y1: height * 0.74, x2: width * 0.415, y2: height * 0.8 },
          ],
          alpha: 0.58,
        },
        {
          points: [
            { x: width * 0.56, y: height * 0.22 },
            { x: width * 0.59, y: height * 0.42 },
            { x: width * 0.625, y: height * 0.6 },
          ],
          branches: [
            { x1: width * 0.59, y1: height * 0.42, x2: width * 0.62, y2: height * 0.38 },
          ],
          alpha: 0.52,
        },
        {
          points: [
            { x: width * 0.8, y: height * 0.46 },
            { x: width * 0.87, y: height * 0.36 },
            { x: width * 0.93, y: height * 0.25 },
            { x: width * 0.985, y: height * 0.14 },
          ],
          branches: [
            { x1: width * 0.87, y1: height * 0.36, x2: width * 0.91, y2: height * 0.42 },
            { x1: width * 0.93, y1: height * 0.25, x2: width * 0.9, y2: height * 0.18 },
          ],
          alpha: 0.66,
        }
      );
    };

    setupScene();
    window.addEventListener('resize', setupScene);

    let pointerX = -9999;
    let pointerY = -9999;
    const handlePointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (e.clientY >= rect.top - 12 && e.clientY <= rect.bottom + 12) {
        pointerX = e.clientX - rect.left;
        pointerY = e.clientY - rect.top;
      } else {
        pointerX = -9999;
        pointerY = -9999;
      }
    };
    window.addEventListener('mousemove', handlePointerMove, { passive: true });

    let lastTime = performance.now();

    const emitIceSpray = (x: number, y: number, dir: number, count: number) => {
      for (let i = 0; i < count; i += 1) {
        chips.push({
          x: x + (-4 + Math.random() * 8),
          y: y - 1,
          vx: dir * (12 + Math.random() * 24) + (-6 + Math.random() * 12),
          vy: -(11 + Math.random() * 20),
          life: 0,
          maxLife: 0.45 + Math.random() * 0.32,
          size: Math.random() < 0.65 ? 1.8 : 1.3,
        });
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;

      drawIceBackdropAndFrost(ctx, width, height, cracks);

      ctx.imageSmoothingEnabled = true;
      drawBottomLilies(ctx, width, height, now, prefersReduced);
      ctx.imageSmoothingEnabled = false;

      if (!prefersReduced) {
        for (const s of skaters) {
          s.phase += dt * s.waveFreq;
          s.scarfWave += dt * 8.2;
          s.turnTimer -= dt;

          const pad = 36;
          if (s.x < pad && s.targetVx < 0) {
            s.targetVx = Math.abs(s.targetVx);
            emitIceSpray(s.x, s.yRatio * height, -1, 6);
          } else if (s.x > width - pad && s.targetVx > 0) {
            s.targetVx = -Math.abs(s.targetVx);
            emitIceSpray(s.x, s.yRatio * height, 1, 6);
          } else if (s.turnTimer <= 0) {
            s.turnTimer = 5.5 + Math.random() * 6;
            if (Math.random() < 0.45) {
              s.targetVx = -s.targetVx;
              emitIceSpray(s.x, s.yRatio * height, Math.sign(s.vx) || 1, 5);
            }
          }

          const sy = s.yRatio * height;
          const dx = s.x - pointerX;
          const dy = sy - pointerY;
          if (pointerX > -500 && dx * dx + dy * dy < 3400) {
            const awayDir = dx >= 0 ? 1 : -1;
            if (Math.sign(s.targetVx) !== awayDir) {
              s.targetVx = awayDir * (33 + Math.random() * 10);
              emitIceSpray(s.x, sy, -awayDir, 4);
            }
          }

          s.vx += (s.targetVx - s.vx) * Math.min(1, dt * 3.0);
          s.x += s.vx * dt;
          s.yRatio = s.baseYRatio + Math.sin(s.phase) * s.waveAmp;

          const currentY = s.yRatio * height;
          const lastTrail = s.trail[s.trail.length - 1];
          if (!lastTrail || Math.hypot(s.x - lastTrail.x, currentY - lastTrail.y) >= 2.5) {
            s.trail.push({ x: s.x, y: currentY, age: 0 });
            if (s.trail.length > 86) s.trail.shift();
          }
          for (const pt of s.trail) pt.age += dt;
          while (s.trail.length > 0 && s.trail[0].age > 4.8) {
            s.trail.shift();
          }
        }

        for (const f of flakes) {
          f.x += f.vx * dt + Math.sin(now * 0.001 + f.y * 0.05) * 4 * dt;
          f.y += f.vy * dt;
          if (f.y > height + 4) {
            f.y = -4;
            f.x = Math.random() * width;
          }
          if (f.x < -4) f.x = width + 4;
          if (f.x > width + 4) f.x = -4;
        }

        for (let i = chips.length - 1; i >= 0; i -= 1) {
          const c = chips[i];
          c.life += dt;
          if (c.life >= c.maxLife) {
            chips.splice(i, 1);
            continue;
          }
          c.vy += 40 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
        }
      }

      // Draw long sweeping dual skate carve tracks
      for (const s of skaters) {
        if (s.trail.length < 2) continue;
        for (let i = 1; i < s.trail.length; i += 1) {
          const p0 = s.trail[i - 1];
          const p1 = s.trail[i];
          const alpha = Math.max(0, 1 - p1.age / 4.8);
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.88})`;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y - 1.2);
          ctx.lineTo(p1.x, p1.y - 1.2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(116, 178, 240, ${alpha * 0.52})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y + 1.4);
          ctx.lineTo(p1.x, p1.y + 1.4);
          ctx.stroke();
        }
      }

      // Render skaters back-to-front by Y
      const sorted = [...skaters].sort((a, b) => a.yRatio - b.yRatio);
      for (const s of sorted) {
        const currentY = s.yRatio * height;
        const stride = Math.floor(s.phase * 2.2) % 2;
        const tilt = Math.max(
          -0.11,
          Math.min(0.11, (s.targetVx - s.vx) * 0.0028 + Math.cos(s.phase) * 0.045)
        );
        drawDetailedSkater(
          ctx,
          s.x,
          currentY,
          s.vx >= 0,
          stride,
          s.palette,
          s.scarfWave,
          tilt
        );
      }

      // Ice spray chips
      for (const c of chips) {
        const alpha = 1 - c.life / c.maxLife;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
        ctx.fillRect(Math.round(c.x), Math.round(c.y), c.size, c.size);
      }

      // Falling snow & tiny crystal glints
      for (const f of flakes) {
        const twinkle = 0.72 + 0.28 * Math.sin(now * 0.003 + f.glintPhase);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha * twinkle})`;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', setupScene);
      window.removeEventListener('mousemove', handlePointerMove);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[5] h-[126px] sm:h-[138px] overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
