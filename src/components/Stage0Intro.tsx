import React, { useEffect, useMemo, useRef, useState } from 'react';

interface Stage0IntroProps {
  onComplete: () => void;
  darkraiPreviewUrl?: string | null;
}

const PLAYBACK_SPEED = 1.5;
const TOTAL_DURATION_MS = 4500 / PLAYBACK_SPEED; // 3000ms (1.5x faster)

interface SparkParticle {
  id: number;
  angle: number;
  distance: number;
  size: number;
  color: string;
}

/**
 * 16x16 Classic Poké Ball split into Top and Bottom crisp pixel SVG hemispheres.
 * Uses shape-rendering="crispEdges" for authentic 16-bit clarity.
 */
function PixelPokeballTop() {
  return (
    <svg
      viewBox="0 0 16 9"
      className="w-24 h-[54px] sm:w-28 sm:h-[63px] block pixelated"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Outer dark outline */}
      <rect x="5" y="0" width="6" height="1" fill="#0b0f1c" />
      <rect x="3" y="1" width="2" height="1" fill="#0b0f1c" />
      <rect x="11" y="1" width="2" height="1" fill="#0b0f1c" />
      <rect x="2" y="2" width="1" height="1" fill="#0b0f1c" />
      <rect x="13" y="2" width="1" height="1" fill="#0b0f1c" />
      <rect x="1" y="3" width="1" height="2" fill="#0b0f1c" />
      <rect x="14" y="3" width="1" height="2" fill="#0b0f1c" />
      <rect x="0" y="5" width="1" height="3" fill="#0b0f1c" />
      <rect x="15" y="5" width="1" height="3" fill="#0b0f1c" />

      {/* Crimson upper dome */}
      <rect x="5" y="1" width="6" height="1" fill="#dc2626" />
      <rect x="3" y="2" width="10" height="1" fill="#dc2626" />
      <rect x="2" y="3" width="12" height="2" fill="#dc2626" />
      <rect x="1" y="5" width="14" height="2" fill="#b91c1c" />

      {/* Pixel specular highlights */}
      <rect x="5" y="2" width="3" height="1" fill="#f87171" />
      <rect x="4" y="3" width="2" height="1" fill="#fca5a5" />
      <rect x="3" y="4" width="1" height="1" fill="#f87171" />

      {/* Deeper shade right edge */}
      <rect x="12" y="3" width="2" height="2" fill="#991b1b" />
      <rect x="13" y="5" width="2" height="2" fill="#7f1d1d" />

      {/* Center seam band (upper half) */}
      <rect x="0" y="7" width="16" height="2" fill="#0b0f1c" />
      <rect x="6" y="6" width="4" height="3" fill="#0b0f1c" />
    </svg>
  );
}

function PixelPokeballBottom() {
  return (
    <svg
      viewBox="0 0 16 8"
      className="w-24 h-12 sm:w-28 sm:h-14 block pixelated"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Seam rim (lower half) */}
      <rect x="0" y="0" width="16" height="1" fill="#0b0f1c" />
      <rect x="6" y="0" width="4" height="2" fill="#0b0f1c" />

      {/* Off-white lower dome */}
      <rect x="1" y="1" width="14" height="2" fill="#f4f6fb" />
      <rect x="2" y="3" width="12" height="2" fill="#e2e8f0" />
      <rect x="3" y="5" width="10" height="1" fill="#cbd5e1" />
      <rect x="5" y="6" width="6" height="1" fill="#94a3b8" />

      {/* Lower highlight */}
      <rect x="2" y="1" width="3" height="1" fill="#ffffff" />

      {/* Outer dark outline */}
      <rect x="0" y="1" width="1" height="2" fill="#0b0f1c" />
      <rect x="15" y="1" width="1" height="2" fill="#0b0f1c" />
      <rect x="1" y="3" width="1" height="2" fill="#0b0f1c" />
      <rect x="14" y="3" width="1" height="2" fill="#0b0f1c" />
      <rect x="2" y="5" width="1" height="1" fill="#0b0f1c" />
      <rect x="13" y="5" width="1" height="1" fill="#0b0f1c" />
      <rect x="3" y="6" width="2" height="1" fill="#0b0f1c" />
      <rect x="11" y="6" width="2" height="1" fill="#0b0f1c" />
      <rect x="5" y="7" width="6" height="1" fill="#0b0f1c" />
    </svg>
  );
}

export function Stage0Intro({ onComplete, darkraiPreviewUrl }: Stage0IntroProps) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [darkraiLoaded, setDarkraiLoaded] = useState(true);
  const completedRef = useRef(false);

  const inwardSparks = useMemo<SparkParticle[]>(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        angle: (i / 14) * Math.PI * 2 + (i % 2) * 0.14,
        distance: 84 + (i % 3) * 26,
        size: i % 2 === 0 ? 6 : 4,
        color: i % 2 === 0 ? '#a78bfa' : '#f43f5e',
      })),
    []
  );

  const burstParticles = useMemo<SparkParticle[]>(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        angle: (i / 24) * Math.PI * 2,
        distance: 130 + (i % 4) * 48,
        size: i % 3 === 0 ? 8 : 5,
        color: i % 3 === 0 ? '#f4f6fb' : i % 3 === 1 ? '#a78bfa' : '#38bdf8',
      })),
    []
  );

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const quickTimer = window.setTimeout(finishIntro, Math.round(650 / PLAYBACK_SPEED));
      return () => window.clearTimeout(quickTimer);
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const delta = now - start;
      if (delta >= TOTAL_DURATION_MS) {
        setElapsedMs(TOTAL_DURATION_MS);
        finishIntro();
        return;
      }
      setElapsedMs(delta);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.key === 'Escape') {
        event.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const t = (elapsedMs * PLAYBACK_SPEED) / 1000; // 0.0 -> 4.5s timeline played at 1.5x speed

  // Phase 1 (0.0s - 1.0s): Gravity drop + two crisp bounces onto pixel shadow
  let ballDropY = 0;
  let squashX = 1;
  let squashY = 1;
  if (t < 0.48) {
    const p = t / 0.48;
    ballDropY = -280 * (1 - p * p);
  } else if (t < 0.74) {
    const p = (t - 0.48) / 0.26;
    const arc = Math.sin(p * Math.PI);
    ballDropY = -74 * arc;
    if (p < 0.16) {
      squashX = 1.12;
      squashY = 0.88;
    }
  } else if (t < 0.94) {
    const p = (t - 0.74) / 0.2;
    const arc = Math.sin(p * Math.PI);
    ballDropY = -22 * arc;
    if (p < 0.18) {
      squashX = 1.06;
      squashY = 0.94;
    }
  } else {
    ballDropY = 0;
  }

  // Phase 2 (1.0s - 2.2s): Two capture tilts (left, then right) + center pulse + inward sparks
  let ballRotate = 0;
  let centerPulse = 0;
  let inwardProgress = 0;
  if (t >= 1.0 && t < 2.2) {
    const p = (t - 1.0) / 1.2;
    inwardProgress = p;
    if (p < 0.45) {
      ballRotate = -20 * Math.sin((p / 0.45) * Math.PI);
    } else if (p < 0.9) {
      ballRotate = 20 * Math.sin(((p - 0.45) / 0.45) * Math.PI);
    }
    centerPulse = 0.5 + 0.5 * Math.sin(p * Math.PI * 6);
  }

  // Phase 3 (2.2s - 3.2s): Split apart + white-violet flash + pixel-stepped shockwaves + outward burst
  const splitProgress = t < 2.2 ? 0 : Math.min(1, (t - 2.2) / 0.85);
  const splitEase = 1 - Math.pow(1 - splitProgress, 3);
  const topSplitY = -splitEase * 94;
  const bottomSplitY = splitEase * 94;
  const ballOpacity = t < 2.65 ? 1 : Math.max(0, 1 - (t - 2.65) / 0.55);

  const flashOpacity =
    t >= 2.2 && t < 3.05
      ? Math.sin(((t - 2.2) / 0.85) * Math.PI) * 0.85
      : 0;

  const shockwaveProgress = t < 2.2 ? 0 : Math.min(1, (t - 2.2) / 1.0);
  const burstProgress = t < 2.2 ? 0 : Math.min(1, (t - 2.2) / 1.05);

  // Phase 4 (3.2s - 4.5s): Darkrai emerges and glides toward Stage 1 right column as overlay fades
  const emergeProgress = t < 2.55 ? 0 : Math.min(1, (t - 2.55) / 0.75);
  const glideProgress = t < 3.2 ? 0 : Math.min(1, (t - 3.2) / 1.15);
  const glideEase = 1 - Math.pow(1 - glideProgress, 3);
  const overlayFade = t < 3.45 ? 1 : Math.max(0, 1 - (t - 3.45) / 1.05);

  const shadowScale = Math.max(0.35, 1 - Math.abs(ballDropY) / 340);
  const darkraiSrc = darkraiPreviewUrl || '/assets/sprites/darkrai-official.png';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none"
      style={{
        backgroundColor: `rgba(5, 7, 14, ${overlayFade})`,
        pointerEvents: overlayFade < 0.08 ? 'none' : 'auto',
      }}
      role="dialog"
      aria-label="Opening animation"
    >
      {/* Subtle radial violet glow behind the ball */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: overlayFade * (0.28 + centerPulse * 0.25 + flashOpacity * 0.45),
          background:
            'radial-gradient(circle at 50% 50%, rgba(167, 139, 250, 0.28) 0%, rgba(56, 189, 248, 0.08) 28%, rgba(5, 7, 14, 0) 64%)',
        }}
      />

      {/* White-violet split flash */}
      {flashOpacity > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: flashOpacity,
            background:
              'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.96) 0%, rgba(196, 181, 253, 0.55) 36%, rgba(5, 7, 14, 0) 75%)',
          }}
        />
      )}

      {/* Pixel-stepped shockwave rings (2.2s - 3.2s) */}
      {shockwaveProgress > 0 && shockwaveProgress < 1 && (
        <>
          <div
            className="pointer-events-none absolute border-4 border-white/85"
            style={{
              width: `${Math.round(72 + shockwaveProgress * 340)}px`,
              height: `${Math.round(72 + shockwaveProgress * 340)}px`,
              borderRadius: '18%',
              opacity: (1 - shockwaveProgress) * 0.8,
              boxShadow: '0 0 28px rgba(167, 139, 250, 0.65)',
            }}
          />
          <div
            className="pointer-events-none absolute border-2 border-violet-300/80"
            style={{
              width: `${Math.round(48 + shockwaveProgress * 460)}px`,
              height: `${Math.round(48 + shockwaveProgress * 460)}px`,
              borderRadius: '22%',
              opacity: Math.max(0, (1 - shockwaveProgress) * 0.6),
            }}
          />
        </>
      )}

      {/* Inward pulling pixel sparks during capture tilt (1.0s - 2.2s) */}
      {t >= 1.0 && t < 2.25 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {inwardSparks.map((spark) => {
            const cycle = (inwardProgress * 2.1 + spark.id * 0.09) % 1;
            const currentDist = spark.distance * (1 - cycle);
            const x = Math.round(Math.cos(spark.angle) * currentDist);
            const y = Math.round(Math.sin(spark.angle) * currentDist);
            return (
              <span
                key={spark.id}
                className="absolute block"
                style={{
                  width: `${spark.size}px`,
                  height: `${spark.size}px`,
                  backgroundColor: spark.color,
                  opacity: Math.sin(cycle * Math.PI),
                  transform: `translate(${x}px, ${y}px)`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* Outward pixel particles on burst (2.2s - 3.25s) */}
      {burstProgress > 0 && burstProgress < 1 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {burstParticles.map((p) => {
            const ease = 1 - Math.pow(1 - burstProgress, 2.4);
            const x = Math.round(Math.cos(p.angle) * p.distance * ease);
            const y = Math.round(Math.sin(p.angle) * p.distance * ease);
            return (
              <span
                key={p.id}
                className="absolute block"
                style={{
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  backgroundColor: p.color,
                  opacity: Math.max(0, 1 - burstProgress),
                  transform: `translate(${x}px, ${y}px)`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* Pixel Poké Ball Assembly */}
      <div
        className="relative flex flex-col items-center justify-center"
        style={{ opacity: ballOpacity }}
      >
        <div
          className="relative flex flex-col items-center"
          style={{
            transform: `translateY(${ballDropY}px) rotate(${ballRotate}deg) scale(${squashX}, ${squashY})`,
            transformOrigin: '50% 85%',
          }}
        >
          {/* Top Hemisphere */}
          <div style={{ transform: `translateY(${topSplitY}px)` }}>
            <PixelPokeballTop />
          </div>

          {/* Center Pixel Button (pulses crimson/violet during capture tilt) */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 sm:w-6 sm:h-6 border-[3px] border-[#0b0f1c]"
            style={{
              backgroundColor:
                t >= 1.0 && t < 2.2
                  ? centerPulse > 0.5
                    ? '#f43f5e'
                    : '#a78bfa'
                  : '#f4f6fb',
              boxShadow:
                t >= 1.0 && t < 2.2
                  ? `0 0 ${14 + centerPulse * 14}px ${
                      centerPulse > 0.5 ? 'rgba(244,63,94,0.95)' : 'rgba(167,139,250,0.95)'
                    }`
                  : 'none',
              opacity: splitProgress > 0.15 ? 0 : 1,
            }}
          />

          {/* Bottom Hemisphere */}
          <div className="-mt-[6px]" style={{ transform: `translateY(${bottomSplitY}px)` }}>
            <PixelPokeballBottom />
          </div>
        </div>

        {/* Pixel Ground Shadow */}
        <div
          className="mt-4 h-3 w-24 sm:w-28 bg-black/75"
          style={{
            transform: `scaleX(${shadowScale})`,
            opacity: t < 2.3 ? 0.65 * shadowScale : 0,
            clipPath: 'polygon(12% 0, 88% 0, 100% 50%, 88% 100%, 12% 100%, 0 50%)',
          }}
        />
      </div>

      {/* Emerging Darkrai (2.55s - 4.5s) gliding toward Stage 1 right column */}
      {emergeProgress > 0 && (
        <div
          className="pointer-events-none absolute flex items-center justify-center"
          style={{
            opacity: Math.min(1, emergeProgress * 1.4) * (1 - Math.max(0, (t - 4.05) / 0.45)),
            transform: `translate(${glideEase * 22}vw, ${-glideEase * 12}px) scale(${
              0.42 + emergeProgress * 0.58
            })`,
          }}
        >
          {darkraiLoaded ? (
            <img
              src={darkraiSrc}
              alt="Darkrai emerging"
              referrerPolicy="no-referrer"
              onError={() => setDarkraiLoaded(false)}
              className="w-56 h-56 sm:w-72 sm:h-72 object-contain drop-shadow-[0_18px_40px_rgba(167,139,250,0.45)]"
            />
          ) : (
            <div className="w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-gradient-to-b from-violet-400/20 via-slate-900/70 to-transparent border border-white/15 backdrop-blur-md flex flex-col items-center justify-center shadow-[0_0_60px_rgba(167,139,250,0.3)]">
              <svg viewBox="0 0 64 64" className="w-20 h-20 text-white/85" fill="none">
                <path
                  d="M32 8C24 14 22 24 26 30C18 30 12 36 10 44C18 42 23 44 26 52C29 48 35 48 38 52C41 44 46 42 54 44C52 36 46 30 38 30C42 24 40 14 32 8Z"
                  fill="currentColor"
                  fillOpacity="0.16"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <circle cx="32" cy="27" r="3.5" fill="#38bdf8" />
                <path d="M23 33L32 38L41 33" stroke="#f43f5e" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              <span className="mt-2 text-xs text-white/70 font-medium">Darkrai</span>
            </div>
          )}
        </div>
      )}

      {/* Bottom-right Frosted-Glass Skip Intro Pill */}
      <button
        type="button"
        onClick={finishIntro}
        className="glass-pill fixed bottom-6 right-6 z-50 px-5 h-[42px] text-sm font-medium text-white/90 hover:text-white cursor-pointer flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        <span>Skip Intro</span>
      </button>
    </div>
  );
}
