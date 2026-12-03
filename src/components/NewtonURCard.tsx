import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface NewtonURCardProps {
  flipped: boolean;
  onFlipChange: (flipped: boolean) => void;
  autoSweep: boolean;
  foilPower?: number;
}

const RADAR_AXES = [
  { label: '智识', value: 100 },
  { label: '创造', value: 99 },
  { label: '影响', value: 100 },
  { label: '名望', value: 100 },
  { label: '遗产', value: 98 },
  { label: '怪癖', value: 92 },
];

const TALENTS = [
  { tier: 'UR', name: '奇迹之年', bg: 'linear-gradient(135deg, #c68d28, #e6be60)', text: '#1d1609', border: '#a3711a' },
  { tier: 'UR', name: '万有引力', bg: 'linear-gradient(135deg, #274472, #416ba8)', text: '#f6f2e8', border: '#1d3457' },
  { tier: 'SSR', name: '流数术先驱', bg: 'linear-gradient(135deg, #5a3c7c, #8159ad)', text: '#f7f2fb', border: '#442c60' },
  { tier: 'SR', name: '铸币厂铁腕', bg: 'linear-gradient(135deg, #2c645b, #448c80)', text: '#f0fbf8', border: '#1f4a43' },
];

function polarPoint(cx: number, cy: number, radius: number, index: number, total = 6) {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / total;
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

/**
 * Highest-Tier UR Collectible Card Prototype — Sir Isaac Newton (艾萨克·牛顿)
 * - Front: Full-bleed 1689 Kneller portrait + sculpted 24K liquid-gold bevel + engraved prism/orbital foil
 *          + Superfractor diffraction grating + sweeping rainbow beam + diamond starlight sparkles + 3D tilt spring
 * - Back:  Tactile warm cream linen archival dossier inspired by 100bcards.com (score, bio, 3-column milestones,
 *          golden timeline bar, 6-axis hexagonal radar chart, colorful talent badges, and historical quote).
 */
export const NewtonURCard: React.FC<NewtonURCardProps> = ({
  flipped,
  onFlipChange,
  autoSweep,
  foilPower = 1,
}) => {
  const sceneRef = useRef<HTMLDivElement>(null);
  const rotatorRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);

  const springRef = useRef({
    rx: 0,
    ry: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    px: 50,
    py: 46,
    scale: 1,
    tScale: 1,
    flipAngle: flipped ? 180 : 0,
    tFlipAngle: flipped ? 180 : 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    rafId: 0,
  });

  useEffect(() => {
    springRef.current.tFlipAngle = flipped ? 180 : 0;
  }, [flipped]);

  const syncCssVars = useCallback(() => {
    const el = rotatorRef.current;
    if (!el) return;
    const s = springRef.current;
    const hyp = Math.min(1, Math.hypot((s.px - 50) / 50, (s.py - 50) / 50));

    el.style.setProperty('--rx', `${s.rx.toFixed(2)}deg`);
    el.style.setProperty('--ry', `${s.ry.toFixed(2)}deg`);
    el.style.setProperty('--flip', `${s.flipAngle.toFixed(2)}deg`);
    el.style.setProperty('--scale', `${s.scale.toFixed(3)}`);
    el.style.setProperty('--px', `${s.px.toFixed(1)}%`);
    el.style.setProperty('--py', `${s.py.toFixed(1)}%`);
    el.style.setProperty('--px-num', `${s.px.toFixed(1)}`);
    el.style.setProperty('--py-num', `${s.py.toFixed(1)}`);
    el.style.setProperty('--hyp', `${hyp.toFixed(3)}`);
    el.style.setProperty('--foil-power', `${foilPower.toFixed(2)}`);

    if (shadowRef.current) {
      const sx = (-s.ry * 0.9).toFixed(1);
      const sy = (22 + s.rx * 0.7).toFixed(1);
      shadowRef.current.style.transform = `translate3d(${sx}px, ${sy}px, 0) scale(${(0.95 + hyp * 0.06).toFixed(3)})`;
    }
  }, [foilPower]);

  // Silky 60fps damped spring physics + optional graceful auto-sweep demo
  useEffect(() => {
    let active = true;
    const stiffness = 0.13;
    const damping = 0.75;

    const tick = (t: number) => {
      if (!active) return;
      const s = springRef.current;

      if (autoSweep && !s.dragging && !isHovering) {
        s.tx = Math.sin(t * 0.00135) * 11.5;
        s.ty = Math.cos(t * 0.00175) * 16.5;
        s.px = 50 + Math.cos(t * 0.00175) * 38;
        s.py = 50 + Math.sin(t * 0.00135) * 32;
      }

      const ax = (s.tx - s.rx) * stiffness;
      const ay = (s.ty - s.ry) * stiffness;
      s.vx = (s.vx + ax) * damping;
      s.vy = (s.vy + ay) * damping;
      s.rx += s.vx;
      s.ry += s.vy;

      s.scale += (s.tScale - s.scale) * 0.16;
      s.flipAngle += (s.tFlipAngle - s.flipAngle) * 0.14;

      syncCssVars();
      s.rafId = requestAnimationFrame(tick);
    };

    springRef.current.rafId = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(springRef.current.rafId);
    };
  }, [autoSweep, isHovering, syncCssVars]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = sceneRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = springRef.current;

    if (s.dragging) {
      const dx = e.clientX - s.dragStartX;
      const dy = e.clientY - s.dragStartY;
      if (Math.hypot(dx, dy) > 8) s.dragMoved = true;
      s.ty = Math.max(-40, Math.min(40, dx * 0.36));
      s.tx = Math.max(-30, Math.min(30, -dy * 0.32));
      s.px = Math.max(4, Math.min(96, 50 + dx * 0.34));
      s.py = Math.max(4, Math.min(96, 50 + dy * 0.34));
      return;
    }

    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    s.ty = (nx - 0.5) * 36;
    s.tx = (0.5 - ny) * 32;
    s.px = nx * 100;
    s.py = ny * 100;
    s.tScale = 1.028;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = springRef.current;
    s.dragging = true;
    s.dragStartX = e.clientX;
    s.dragStartY = e.clientY;
    s.dragMoved = false;
    s.tScale = 1.045;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = springRef.current;
    const dx = e.clientX - s.dragStartX;
    const wasDragging = s.dragging;
    const moved = s.dragMoved;
    s.dragging = false;
    s.tx = 0;
    s.ty = 0;
    s.tScale = 1;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (wasDragging && Math.abs(dx) > 95) {
      onFlipChange(!flipped);
      return;
    }
    if (!moved) {
      onFlipChange(!flipped);
    }
  };

  const handlePointerEnter = () => setIsHovering(true);
  const handlePointerLeave = () => {
    setIsHovering(false);
    const s = springRef.current;
    if (s.dragging) return;
    s.tx = 0;
    s.ty = 0;
    s.px = 50;
    s.py = 46;
    s.tScale = 1;
  };

  // Precompute SVG Radar Chart geometry (centered with generous vertical breathing room)
  const rCx = 104;
  const rCy = 76;
  const rMax = 38;
  const radarDataPoints = RADAR_AXES.map((a, idx) =>
    polarPoint(rCx, rCy, (rMax * a.value) / 100, idx)
  );
  const radarPolygon = radarDataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="relative flex items-center justify-center">
      {/* Ground Realistic Tabletop Cast Shadow */}
      <div
        ref={shadowRef}
        className="absolute w-[312px] sm:w-[346px] h-[454px] sm:h-[500px] rounded-[24px] pointer-events-none transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(44, 34, 20, 0.34) 0%, rgba(44, 34, 20, 0.16) 55%, transparent 78%)',
          filter: 'blur(22px)',
        }}
      />

      {/* Interactive 3D Card Container */}
      <div
        ref={sceneRef}
        className="ur-card-scene relative w-[318px] sm:w-[356px] h-[466px] sm:h-[518px] cursor-grab active:cursor-grabbing"
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        role="button"
        tabIndex={0}
        aria-label="艾萨克·牛顿 UR 典藏闪卡（拖动体验3D闪光，点击翻转查看背面属性）"
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            onFlipChange(!flipped);
          }
        }}
      >
        <div ref={rotatorRef} className="ur-card-rotator rounded-[18px]">
          {/* ====================================================================
              FRONT FACE: FULL-ART 24K GOLD & PRISMATIC UR MASTERPIECE
              ==================================================================== */}
          <div
            className="ur-card-face ur-gold-chassis"
            style={{
              boxShadow:
                '0 24px 52px rgba(42, 32, 18, 0.28), 0 0 0 1px rgba(154, 110, 32, 0.55), 0 0 38px rgba(226, 178, 72, 0.32)',
            }}
          >
            {/* Inner recessed full-bleed card body */}
            <div className="relative w-full h-full rounded-[13px] overflow-hidden bg-[#181410]">
              {/* Layer 1: Authentic 1689 Godfrey Kneller Oil Portrait of Sir Isaac Newton */}
              <img
                src="./portraits/newton.jpg"
                alt="Sir Isaac Newton (1689 portrait by Godfrey Kneller)"
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover object-[50%_18%] scale-[1.03]"
                style={{
                  filter: 'contrast(1.13) saturate(1.14) brightness(1.01)',
                }}
              />

              {/* Subtle warm bronze/cosmos edge depth & bottom plaque readability fade */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `
                    radial-gradient(ellipse 88% 68% at 50% 34%, transparent 48%, rgba(12, 9, 6, 0.52) 100%),
                    linear-gradient(180deg, rgba(12, 9, 6, 0.42) 0%, transparent 20%, transparent 56%, rgba(12, 9, 6, 0.85) 82%, rgba(8, 6, 4, 0.96) 100%)
                  `,
                }}
              />

              {/* Layer 2: Engraved Foil Scientific Filigree (Astrolabe Arcs + Optical Prism + Principia Hairlines) */}
              <svg
                viewBox="0 0 344 506"
                className="absolute inset-0 w-full h-full pointer-events-none z-10"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="newtonGoldLine" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fff4ca" stopOpacity="0.85" />
                    <stop offset="50%" stopColor="#e3b652" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#8ce8ff" stopOpacity="0.72" />
                  </linearGradient>
                  <linearGradient id="prismBeamR" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ff7a7a" stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#ff7a7a" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="prismBeamG" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ffe06b" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#6cf5cb" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="prismBeamB" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6edcff" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#c48cff" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Crisp double museum hairline border inside gold bezel */}
                <rect x="8" y="8" width="328" height="490" rx="9" stroke="url(#newtonGoldLine)" strokeWidth="1.2" strokeOpacity="0.75" />
                <rect x="13" y="13" width="318" height="480" rx="6" stroke="#f5d584" strokeWidth="0.6" strokeOpacity="0.32" />

                {/* Corner embossed diamond flourishes */}
                <g stroke="#ffe8a6" strokeWidth="1.2" opacity="0.88">
                  <path d="M 10 34 L 10 10 L 34 10" />
                  <path d="M 310 10 L 334 10 L 334 34" />
                  <path d="M 10 472 L 10 496 L 34 496" />
                  <path d="M 310 496 L 334 496 L 334 472" />
                </g>

                {/* Celestial orbital halo framing behind Newton's head (does not obscure face) */}
                <circle cx="176" cy="176" r="146" stroke="#f2cf7c" strokeWidth="0.75" strokeDasharray="4 6" opacity="0.45" />
                <ellipse cx="172" cy="186" rx="164" ry="62" transform="rotate(-21 172 186)" stroke="url(#newtonGoldLine)" strokeWidth="0.9" opacity="0.48" />
                <ellipse cx="172" cy="186" rx="158" ry="54" transform="rotate(17 172 186)" stroke="#f5d484" strokeWidth="0.65" strokeDasharray="2 5" opacity="0.38" />

                {/* Signature Optical Prism + Refracted Rainbow Spectrum on lower-left shoulder margin */}
                <g transform="translate(18, 294)">
                  {/* Incident white light ray */}
                  <line x1="-14" y1="42" x2="34" y2="28" stroke="#fffef6" strokeWidth="2.1" opacity="0.92" />
                  {/* Dispersed spectral rays sweeping right */}
                  <line x1="56" y1="22" x2="296" y2="-8" stroke="url(#prismBeamR)" strokeWidth="2.2" opacity="0.82" />
                  <line x1="57" y1="27" x2="306" y2="12" stroke="url(#prismBeamG)" strokeWidth="2.4" opacity="0.88" />
                  <line x1="56" y1="32" x2="298" y2="34" stroke="url(#prismBeamB)" strokeWidth="2.2" opacity="0.84" />
                  {/* Engraved crystal prism triangle */}
                  <polygon points="44,4 66,46 22,46" fill="rgba(255, 248, 224, 0.14)" stroke="#ffebb0" strokeWidth="1.4" />
                  <polygon points="44,12 58,41 30,41" stroke="#9cf0ff" strokeWidth="0.65" opacity="0.65" />
                </g>

                {/* Subtle floating 4-point starlight flares in upper corners */}
                <g className="animate-sparkle-slow" style={{ transformOrigin: '296px 86px' }} fill="#fff4cf">
                  <path d="M 296 74 L 298.4 83.6 L 308 86 L 298.4 88.4 L 296 98 L 293.6 88.4 L 284 86 L 293.6 83.6 Z" />
                </g>
                <g className="animate-sparkle-fast" style={{ transformOrigin: '48px 124px' }} fill="#a6f4ff">
                  <path d="M 48 115 L 49.8 122.2 L 57 124 L 49.8 125.8 L 48 133 L 46.2 125.8 L 39 124 L 46.2 122.2 Z" />
                </g>
                <g className="animate-sparkle-slow" style={{ transformOrigin: '306px 266px' }} fill="#ffe394">
                  <path d="M 306 258 L 307.6 264.4 L 314 266 L 307.6 267.6 L 306 274 L 304.4 267.6 L 298 266 L 304.4 264.4 Z" />
                </g>

                {/* Delicate etched formula micro-watermark along right margin */}
                <text
                  x="320"
                  y="328"
                  fill="#f7df9d"
                  fillOpacity="0.62"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="end"
                  letterSpacing="1.2"
                >
                  F = G·m₁m₂ / r²
                </text>
              </svg>

              {/* Layer 3 & 4 & 5: Multi-Layer Optical Foil Shaders (Diffraction + Prism Sweep + Mirror Flash + Diamond Sparkles) */}
              <div className="ur-holo-diffraction z-20" />
              <div className="ur-holo-rainbow-sweep z-20" />
              <div className="ur-diamond-sparkles z-20" />
              <div className="ur-specular-flash z-30" />
              <div className="ur-studio-glare z-30" />

              {/* Layer 6: Floating Top UR Crest & Bottom Museum Nameplate */}
              <div className="relative z-40 flex flex-col justify-between h-full p-4">
                {/* Top Header Row */}
                <div className="flex items-start justify-between gap-2">
                  {/* Highest-Tier UR Sculpted Badge */}
                  <div className="flex flex-col gap-1">
                    <div
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(32, 23, 9, 0.88), rgba(74, 52, 16, 0.82))',
                        borderColor: 'rgba(255, 224, 134, 0.88)',
                      }}
                    >
                      <span className="font-display font-extrabold text-base leading-none tracking-wider text-gold-foil">
                        UR
                      </span>
                      <span className="h-3 w-[1px] bg-[#f5d484]/45" />
                      <span className="text-[10px] font-medium tracking-[0.14em] text-[#fff0c6]">
                        群星典藏
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 pl-1 text-[11px] text-[#ffe18c] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                      <span>★</span>
                      <span>★</span>
                      <span>★</span>
                      <span>★</span>
                      <span>★</span>
                    </div>
                  </div>

                  {/* Top-Right Archival Catalog Stamp */}
                  <div className="text-right px-2.5 py-1 rounded-md bg-black/52 backdrop-blur-[4px] border border-[#f5d584]/40">
                    <div className="font-mono-archival text-[10px] font-semibold tracking-[0.16em] text-[#f7e2aa]">
                      NO. 001
                    </div>
                    <div className="font-mono-archival text-[9px] tracking-[0.1em] text-[#d6cbb6]">
                      1643 — 1727
                    </div>
                  </div>
                </div>

                {/* Bottom Luxury Nameplate */}
                <div className="mt-auto">
                  <div className="rounded-xl px-3.5 py-3 bg-[#100d09]/76 backdrop-blur-[6px] border border-[#f0ca72]/50 shadow-[0_12px_28px_rgba(0,0,0,0.65)]">
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <div className="font-mono-archival text-[8.5px] tracking-[0.2em] text-[#e8c673] uppercase whitespace-nowrap">
                          PRINCIPIA · 1687
                        </div>
                        <h2 className="text-[26px] sm:text-[28px] font-bold leading-tight tracking-[0.06em] text-gold-foil mt-0.5">
                          艾萨克·牛顿
                        </h2>
                        <div className="font-editorial italic text-xs sm:text-[13px] text-[#efe0bc]/90 tracking-[0.06em]">
                          Sir Isaac Newton
                        </div>
                      </div>

                      {/* Embossed Gold Facsimile Signature */}
                      <div className="text-right shrink-0 pb-0.5">
                        <div className="font-editorial italic font-semibold text-base sm:text-lg text-[#ffebb2] leading-none drop-shadow">
                          Is. Newton
                        </div>
                        <div className="text-[8px] font-mono-archival tracking-wider text-[#d4bc84]/80 mt-1">
                          MYTHIC FOIL
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 pt-2 border-t border-[#f0ca72]/25 flex items-center justify-between gap-2 text-[11px] text-[#e9dec8]">
                      <span className="truncate">万有引力与微积分之父 · 近代物理学奠基人</span>
                      <span className="shrink-0 font-mono-archival text-[10px] text-[#f3d182]">
                        评分 99
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ====================================================================
              BACK FACE: WARM TACTILE LINEN ARCHIVAL DOSSIER (100bcards.com INSPIRED)
              ==================================================================== */}
          <div
            className="ur-card-face ur-card-face-back ur-gold-chassis"
            style={{
              boxShadow:
                '0 24px 52px rgba(42, 32, 18, 0.24), 0 0 0 1px rgba(154, 110, 32, 0.5)',
            }}
          >
            <div className="relative w-full h-full rounded-[13px] overflow-hidden bg-[#f6f1e4] linen-paper-grain text-[#221d17] p-4 flex flex-col justify-between">
              {/* Crisp double ink hairline border just like physical archival trading cards */}
              <div className="absolute inset-[7px] rounded-[9px] border border-[#2d261e]/25 pointer-events-none" />
              <div className="absolute inset-[10px] rounded-[7px] border border-[#b98b34]/35 pointer-events-none" />

              {/* Top Identity & Overall Rating Header (100bcards clarity) */}
              <div className="relative z-10 px-1.5 pt-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="font-display font-extrabold text-xs px-2 py-0.5 rounded-[5px] text-[#fff6da] shadow-sm shrink-0"
                      style={{
                        background: 'linear-gradient(135deg, #b88424, #d9aa48)',
                        border: '1px solid #966814',
                      }}
                    >
                      UR
                    </span>
                    <div className="min-w-0">
                      <div className="text-[20px] font-bold leading-none text-[#1c1813] tracking-wide truncate">
                        艾萨克·牛顿
                      </div>
                      <div className="font-editorial italic text-[11px] text-[#7a6b54] mt-0.5 truncate">
                        Sir Isaac Newton · NO. 001
                      </div>
                    </div>
                  </div>

                  {/* Iconic Top-Right Overall Rating */}
                  <div className="text-right shrink-0">
                    <div className="font-display text-[26px] font-extrabold leading-none text-[#1f1a14] border-b border-dashed border-[#8a7554] pb-0.5">
                      99
                    </div>
                    <div className="font-mono-archival text-[8.5px] tracking-wider text-[#9c7021] mt-0.5">
                      历史综合力
                    </div>
                  </div>
                </div>

                {/* Birth / Era / Occupation Bio Lines */}
                <div className="mt-2 text-[10.5px] text-[#4b4236] leading-snug space-y-0.5">
                  <div>1643年1月4日生于英格兰 · 1727年逝世 · 享年 84 岁</div>
                  <div className="text-[#726554] truncate">
                    物理学家 · 数学家 · 天文学家 · 英国皇家学会会长
                  </div>
                </div>

                {/* 3-Column Historical Milestones + Golden Timeline Ruler */}
                <div className="mt-2.5 pt-2 border-t border-[#2d261e]/12">
                  <div className="grid grid-cols-3 text-center gap-1">
                    <div>
                      <div className="text-[9.5px] text-[#7d705e]">奇迹之年</div>
                      <div className="font-mono-archival text-xs font-bold text-[#1f1a14] mt-0.5">
                        1666年
                      </div>
                    </div>
                    <div className="border-x border-[#2d261e]/12">
                      <div className="text-[9.5px] text-[#7d705e]">《原理》问世</div>
                      <div className="font-mono-archival text-xs font-bold text-[#1f1a14] mt-0.5">
                        1687年
                      </div>
                    </div>
                    <div>
                      <div className="text-[9.5px] text-[#7d705e]">文明排名</div>
                      <div className="font-mono-archival text-xs font-bold text-[#a37018] mt-0.5">
                        TOP 0.001%
                      </div>
                    </div>
                  </div>

                  {/* Minimalist Lifespan Ruler */}
                  <div className="relative mt-2 h-[1px] bg-[#2d261e]/20 flex items-center justify-between px-4">
                    <span className="w-2 h-2 rounded-full bg-[#f6f1e4] border-[1.5px] border-[#b8872d]" />
                    <span className="w-2 h-2 rounded-full bg-[#b8872d]" />
                    <span className="w-2 h-2 rounded-full bg-[#f6f1e4] border-[1.5px] border-[#5c5143]" />
                  </div>
                </div>
              </div>

              {/* Centerpiece 6-Dimension Hexagonal Radar Chart (100bcards signature!) */}
              <div className="relative z-10 flex items-center justify-center">
                <svg viewBox="0 0 208 152" className="w-[216px] sm:w-[228px] h-[142px]">
                  {/* Concentric hexagonal grid rings */}
                  {[1, 0.72, 0.44].map((scale, ri) => {
                    const pts = Array.from({ length: 6 }, (_, i) => {
                      const p = polarPoint(rCx, rCy, rMax * scale, i);
                      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                    }).join(' ');
                    return (
                      <polygon
                        key={ri}
                        points={pts}
                        fill={ri === 0 ? 'rgba(184, 135, 45, 0.06)' : 'none'}
                        stroke="#7a6c57"
                        strokeOpacity={ri === 0 ? 0.38 : 0.2}
                        strokeWidth="0.9"
                      />
                    );
                  })}

                  {/* Spokes */}
                  {RADAR_AXES.map((_, idx) => {
                    const p = polarPoint(rCx, rCy, rMax, idx);
                    return (
                      <line
                        key={idx}
                        x1={rCx}
                        y1={rCy}
                        x2={p.x}
                        y2={p.y}
                        stroke="#7a6c57"
                        strokeOpacity="0.22"
                        strokeWidth="0.8"
                      />
                    );
                  })}

                  {/* Filled Radar Data Polygon */}
                  <polygon
                    points={radarPolygon}
                    fill="rgba(189, 138, 38, 0.28)"
                    stroke="#a67218"
                    strokeWidth="1.6"
                  />

                  {/* Data Vertices */}
                  {radarDataPoints.map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r="2.4" fill="#9a6812" stroke="#f6f1e4" strokeWidth="0.8" />
                  ))}

                  {/* Axis Labels + Numbers */}
                  {RADAR_AXES.map((axis, idx) => {
                    const lp = polarPoint(rCx, rCy, rMax + 17, idx);
                    const yOffset = idx === 0 ? -4 : idx === 3 ? 6 : 0;
                    const xOffset = idx === 1 || idx === 2 ? 12 : idx === 4 || idx === 5 ? -12 : 0;
                    return (
                      <g key={axis.label}>
                        <text
                          x={lp.x + xOffset}
                          y={lp.y + yOffset - 2}
                          textAnchor="middle"
                          fontSize="9.5"
                          fill="#665a49"
                          fontWeight="500"
                        >
                          {axis.label}
                        </text>
                        <text
                          x={lp.x + xOffset}
                          y={lp.y + yOffset + 9}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#1e1913"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {axis.value}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Bottom Section: Brief Lore + Quote + Signature Talent Badges */}
              <div className="relative z-10 px-1.5 pb-1 space-y-2">
                <p className="text-[10.5px] leading-relaxed text-[#3d352a] bg-[#ece4d3]/75 rounded-lg px-2.5 py-1.5 border border-[#c6b596]/55">
                  在剑桥避疫的十八个月里，他顺手发明微积分、以三棱镜分解白光并提出万有引力定律；晚年执掌皇家铸币厂，以铁腕整顿币制。
                  <span className="block italic text-[#7a5b24] mt-0.5">
                    “如果我看得比别人更远，是因为我站在巨人的肩膀上。”
                  </span>
                </p>

                {/* Talent / Trait Badges (100bcards style!) */}
                <div>
                  <div className="text-[9.5px] font-mono-archival tracking-wider text-[#7e705c] mb-1">
                    核心天赋 · SIGNATURE TRAITS
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TALENTS.map((t) => (
                      <div
                        key={t.name}
                        className="flex items-center justify-center gap-1.5 py-1 px-2 rounded-md text-[10.5px] font-semibold shadow-sm"
                        style={{
                          background: t.bg,
                          color: t.text,
                          border: `1px solid ${t.border}`,
                        }}
                      >
                        <span className="font-display text-[9.5px] px-1 py-0.2 rounded bg-black/20">
                          {t.tier}
                        </span>
                        <span className="truncate">{t.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Subtle Paper Pearl Sheen & Studio Glare on Back */}
              <div className="ur-back-pearl-sheen z-20" />
              <div className="ur-studio-glare z-20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
