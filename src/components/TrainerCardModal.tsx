import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Copy,
  Linkedin,
  Mail,
  X,
} from 'lucide-react';
import { SOCIAL_LINKS } from '../data/seedData';
import { usePortfolio } from '../context/PortfolioContext';
import { BehanceIcon, GrabCadIcon, PokeballBrandIcon } from './Stage1Home';
import { drawFrostFernBranch } from './WinterSkatersPreview';

interface TrainerCardModalProps {
  open: boolean;
  onClose: () => void;
  onOpenProfileLinks: () => void;
  onNotify: (msg: string) => void;
}

function ContactIceFooterBackdrop() {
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

    const flakes: { x: number; y: number; vx: number; vy: number; size: number; alpha: number; phase: number }[] = [];

    const setup = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(240, Math.round(rect.width));
      height = Math.max(96, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      if (flakes.length === 0) {
        for (let i = 0; i < 20; i += 1) {
          flakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: -5 + Math.random() * 10,
            vy: 6 + Math.random() * 11,
            size: Math.random() < 0.7 ? 1.5 : 2.2,
            alpha: 0.35 + Math.random() * 0.45,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    };

    setup();
    window.addEventListener('resize', setup);

    const cracks = [
      {
        pts: [
          { x: 0.03, y: 0.52 },
          { x: 0.11, y: 0.62 },
          { x: 0.18, y: 0.78 },
          { x: 0.24, y: 0.96 },
        ],
        branches: [{ x1: 0.11, y1: 0.62, x2: 0.16, y2: 0.54 }],
        alpha: 0.56,
      },
      {
        pts: [
          { x: 0.72, y: 0.88 },
          { x: 0.81, y: 0.7 },
          { x: 0.89, y: 0.54 },
          { x: 0.97, y: 0.38 },
        ],
        branches: [{ x1: 0.81, y1: 0.7, x2: 0.87, y2: 0.77 }],
        alpha: 0.6,
      },
    ];

    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Soft frosted translucent ice gradient matching homepage bottom
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.28, 'rgba(220, 239, 255, 0.44)');
      grad.addColorStop(0.72, 'rgba(196, 228, 255, 0.68)');
      grad.addColorStop(1, 'rgba(176, 217, 255, 0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle diagonal glacial reflection sheens
      for (let i = 0; i < 2; i += 1) {
        const sx = width * (0.18 + i * 0.45);
        const sheen = ctx.createLinearGradient(sx, 0, sx + 110, height);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
        sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.25)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sheen;
        ctx.beginPath();
        ctx.moveTo(sx, 14);
        ctx.lineTo(sx + 65, 14);
        ctx.lineTo(sx + 130, height);
        ctx.lineTo(sx + 65, height);
        ctx.closePath();
        ctx.fill();
      }

      // Ice fractures with cyan/white refraction edges
      for (const crack of cracks) {
        ctx.strokeStyle = `rgba(110, 175, 235, ${crack.alpha * 0.55})`;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        crack.pts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x * width + 1, p.y * height + 1);
          else ctx.lineTo(p.x * width + 1, p.y * height + 1);
        });
        for (const br of crack.branches) {
          ctx.moveTo(br.x1 * width + 1, br.y1 * height + 1);
          ctx.lineTo(br.x2 * width + 1, br.y2 * height + 1);
        }
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 255, 255, ${crack.alpha})`;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        crack.pts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x * width, p.y * height);
          else ctx.lineTo(p.x * width, p.y * height);
        });
        for (const br of crack.branches) {
          ctx.moveTo(br.x1 * width, br.y1 * height);
          ctx.lineTo(br.x2 * width, br.y2 * height);
        }
        ctx.stroke();
      }

      // Corner frost ferns matching homepage
      drawFrostFernBranch(ctx, width + 3, height - 62, Math.PI * 0.86, 44, 3, 0.5);
      drawFrostFernBranch(ctx, width - 16, height + 2, -Math.PI * 0.66, 36, 2, 0.45);
      drawFrostFernBranch(ctx, -3, height - 52, 0.28, 38, 3, 0.44);
      drawFrostFernBranch(ctx, 14, height + 2, -0.58, 28, 2, 0.4);

      // Subtle snow crystal glints
      if (!prefersReduced) {
        for (const f of flakes) {
          f.x += f.vx * dt + Math.sin(now * 0.001 + f.y * 0.06) * 3 * dt;
          f.y += f.vy * dt;
          if (f.y > height + 3) {
            f.y = -3;
            f.x = Math.random() * width;
          }
          if (f.x < -3) f.x = width + 3;
          if (f.x > width + 3) f.x = -3;
        }
      }

      for (const f of flakes) {
        const twinkle = 0.7 + 0.3 * Math.sin(now * 0.003 + f.phase);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha * twinkle})`;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
      }

      // Bottom rim highlight
      const rim = ctx.createLinearGradient(0, height - 14, 0, height);
      rim.addColorStop(0, 'rgba(186, 224, 255, 0)');
      rim.addColorStop(1, 'rgba(255, 255, 255, 0.45)');
      ctx.fillStyle = rim;
      ctx.fillRect(0, height - 14, width, 14);

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', setup);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[112px] z-0 overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}

export function TrainerCardModal({
  open,
  onClose,
  onOpenProfileLinks,
  onNotify,
}: TrainerCardModalProps) {
  const { profileLinks } = usePortfolio();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SOCIAL_LINKS.email);
      setCopied(true);
      onNotify('Email copied to clipboard');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(SOCIAL_LINKS.email);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F172A]/50 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trainer-card-title"
      onClick={onClose}
    >
      <div
        className="relative overflow-hidden w-full max-w-[508px] rounded-none bg-white border border-[#CBD6EA] shadow-2xl p-6 sm:p-7 text-[#0F172A] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 inset-x-0 h-[3px] bg-[#0B33A6] z-20" />

        {/* Homepage-inspired Icy Frost Footer Layer */}
        <ContactIceFooterBackdrop />

        {/* Top Row */}
        <div className="relative z-10 flex items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-none bg-[#0B33A6] flex items-center justify-center shrink-0">
              <PokeballBrandIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-xs text-[#0B33A6] font-semibold">Contact Card</p>
              <h2
                id="trainer-card-title"
                className="font-sans text-xl font-semibold text-[#0F2C8A]"
              >
                Ahnaf Mahmud Hasan
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Contact Card"
            className="w-9 h-9 rounded-none border border-[#CBD6EA] hover:border-[#0B33A6] inline-flex items-center justify-center text-[#334155] hover:text-[#0B33A6] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Prompt */}
        <p className="relative z-10 text-xs sm:text-sm text-[#475569] mt-4 leading-relaxed">
          Contact me through any of the options below!
        </p>

        {/* Direct Contact Channels: Email & LinkedIn */}
        <div className="relative z-10 mt-5 space-y-3">
          <div className="py-1.5 flex items-center justify-between gap-3">
            <a
              href={`mailto:${SOCIAL_LINKS.email}`}
              className="flex items-center gap-3 min-w-0 flex-1 group"
            >
              <span className="w-9 h-9 rounded-none bg-[#0B33A6] flex items-center justify-center text-white shrink-0">
                <Mail className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-[#64748B] font-medium">Email</p>
                <p className="text-xs sm:text-sm font-medium text-[#0F2C8A] group-hover:text-[#0B33A6] group-hover:underline underline-offset-4 transition-colors truncate">
                  {SOCIAL_LINKS.email}
                </p>
              </div>
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="h-[34px] px-3.5 rounded-none bg-[#0B33A6] hover:bg-[#082680] inline-flex items-center gap-1.5 text-xs font-medium text-white transition-colors cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <a
            href={SOCIAL_LINKS.linkedin}
            target="_blank"
            rel="noreferrer"
            className="py-1.5 flex items-center justify-between gap-3 transition-all duration-200 group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-none bg-[#0B33A6] flex items-center justify-center text-white shrink-0">
                <Linkedin className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] text-[#64748B] font-medium">LinkedIn</p>
                <p className="text-xs sm:text-sm font-medium text-[#0F2C8A] group-hover:text-[#0B33A6] group-hover:underline underline-offset-4 transition-colors truncate">
                  linkedin.com/in/ahnaf-mahmud-hasan-a8289832a
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#0B33A6] group-hover:translate-x-0.5 transition-all shrink-0" />
          </a>
        </div>

        {/* Social Links */}
        <div className="relative z-10 mt-5 pt-4 border-t border-[#CBD6EA]/75 flex items-center justify-between gap-2">
          <span className="text-xs text-[#334155] font-medium">Connect</span>
          <div className="flex items-center gap-2">
            <a
              href={SOCIAL_LINKS.linkedin}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              title="LinkedIn"
              className="w-9 h-9 rounded-none bg-white/85 border border-[#CFD8E6] hover:border-[#0B33A6] hover:bg-[#0B33A6] text-[#0F2C8A] hover:text-white hover:scale-110 hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-200"
            >
              <Linkedin className="w-4 h-4" />
            </a>
            <a
              href={SOCIAL_LINKS.credly}
              target="_blank"
              rel="noreferrer"
              aria-label="Credly"
              title="Credly"
              className="w-9 h-9 rounded-none bg-white/85 border border-[#CFD8E6] hover:border-[#0B33A6] hover:bg-[#0B33A6] text-[#0F2C8A] hover:text-white hover:scale-110 hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-200"
            >
              <Award className="w-4 h-4" />
            </a>
            {profileLinks.behance ? (
              <a
                href={profileLinks.behance}
                target="_blank"
                rel="noreferrer"
                aria-label="Behance"
                title="Behance"
                className="w-9 h-9 rounded-none bg-white/85 border border-[#CFD8E6] hover:border-[#0B33A6] hover:bg-[#0B33A6] text-[#0F2C8A] hover:text-white hover:scale-110 hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-200"
              >
                <BehanceIcon className="w-4 h-4" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenProfileLinks();
                }}
                aria-label="Add Behance Profile"
                title="Add Behance Profile"
                className="w-9 h-9 rounded-none bg-white/85 border border-[#CFD8E6] hover:border-[#0B33A6] hover:bg-[#0B33A6] text-[#0F2C8A] hover:text-white hover:scale-110 hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-200 cursor-pointer"
              >
                <BehanceIcon className="w-4 h-4" />
              </button>
            )}
            {profileLinks.grabcad ? (
              <a
                href={profileLinks.grabcad}
                target="_blank"
                rel="noreferrer"
                aria-label="GrabCAD"
                title="GrabCAD"
                className="w-9 h-9 rounded-none bg-white/85 border border-[#CFD8E6] hover:border-[#0B33A6] hover:bg-[#0B33A6] text-[#0F2C8A] hover:text-white hover:scale-110 hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-200"
              >
                <GrabCadIcon className="w-4 h-4" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenProfileLinks();
                }}
                aria-label="Add GrabCAD Profile"
                title="Add GrabCAD Profile"
                className="w-9 h-9 rounded-none bg-white/85 border border-[#CFD8E6] hover:border-[#0B33A6] hover:bg-[#0B33A6] text-[#0F2C8A] hover:text-white hover:scale-110 hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-200 cursor-pointer"
              >
                <GrabCadIcon className="w-4 h-4" />
              </button>
            )}
            <a
              href={`mailto:${SOCIAL_LINKS.email}`}
              aria-label="Send Email"
              title="Send Email"
              className="w-9 h-9 rounded-none bg-white/85 border border-[#CFD8E6] hover:border-[#0B33A6] hover:bg-[#0B33A6] text-[#0F2C8A] hover:text-white hover:scale-110 hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-200"
            >
              <Mail className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
