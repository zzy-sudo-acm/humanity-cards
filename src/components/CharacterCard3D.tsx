import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CharacterCardDefinition,
  CharacterRarity,
  CharacterTalent,
} from '../data/charactersSchema';

export interface CharacterCard3DProps {
  character: CharacterCardDefinition;
  flipped: boolean;
  onFlipChange: (flipped: boolean) => void;
  size?: 'md' | 'lg';
}

function getStatTierStyle(value: number): {
  color: string;
  isLimitBreak: boolean;
} {
  if (value >= 120) return { color: '#cf2e22', isLimitBreak: true };
  if (value > 100) return { color: '#c96f0e', isLimitBreak: true };
  if (value >= 90) return { color: '#b58214', isLimitBreak: false };
  if (value >= 75) return { color: '#6b42ad', isLimitBreak: false };
  if (value >= 55) return { color: '#2b7d69', isLimitBreak: false };
  return { color: '#70685c', isLimitBreak: false };
}

const TALENT_THEME_MAP: Record<
  NonNullable<CharacterTalent['theme']>,
  { bg: string; text: string; border: string }
> = {
  gold: {
    bg: 'linear-gradient(135deg, #a66c12 0%, #e5b74c 48%, #c78b22 100%)',
    text: '#1f1505',
    border: '#996210',
  },
  sapphire: {
    bg: 'linear-gradient(135deg, #1b3668 0%, #3a6bc4 52%, #1e4380 100%)',
    text: '#fbf6ea',
    border: '#19315e',
  },
  violet: {
    bg: 'linear-gradient(135deg, #54307c 0%, #8956bd 55%, #5b3587 100%)',
    text: '#fbf5ff',
    border: '#442666',
  },
  emerald: {
    bg: 'linear-gradient(135deg, #2b6259, #41877b)',
    text: '#f0fbf8',
    border: '#1f4a43',
  },
  crimson: {
    bg: 'linear-gradient(135deg, #7d2420, #bd423c)',
    text: '#fff5f3',
    border: '#631a17',
  },
  slate: {
    bg: 'linear-gradient(135deg, #4b4741, #6b655c)',
    text: '#f7f4ee',
    border: '#3a3631',
  },
};

const RARITY_CARD_LABEL: Record<
  CharacterRarity,
  {
    badgeTitle: string;
    stars: number;
    foilPower: number;
    footerTag: string;
    chassisBg?: string;
    shadowGlow: string;
  }
> = {
  UR: {
    badgeTitle: '群星典藏',
    stars: 5,
    foilPower: 1.05,
    footerTag: 'MYTHIC FOIL',
    shadowGlow:
      '0 24px 52px rgba(42, 32, 18, 0.28), 0 0 0 1px rgba(154, 110, 32, 0.55), 0 0 38px rgba(226, 178, 72, 0.32)',
  },
  EX: {
    badgeTitle: '异常收容',
    stars: 5,
    foilPower: 1.08,
    footerTag: 'ANOMALY 404',
    chassisBg:
      'linear-gradient(128deg, #0f685c 0%, #5df5d8 24%, #ffffff 40%, #ff4f8b 62%, #9a6bff 82%, #194d57 100%)',
    shadowGlow:
      '0 24px 52px rgba(18, 22, 36, 0.34), 0 0 0 1px rgba(93, 245, 216, 0.6), 0 0 36px rgba(93, 245, 216, 0.34)',
  },
  SSR: {
    badgeTitle: '殿堂巨匠',
    stars: 4,
    foilPower: 0.82,
    footerTag: 'GILDED FOIL',
    chassisBg:
      'linear-gradient(124deg, #87601c 0%, #e8c36c 24%, #fff6d4 44%, #bf892a 66%, #f0cf7b 85%, #7c5617 100%)',
    shadowGlow:
      '0 22px 46px rgba(44, 34, 18, 0.26), 0 0 0 1px rgba(176, 128, 42, 0.5), 0 0 26px rgba(226, 178, 72, 0.24)',
  },
  SR: {
    badgeTitle: '传奇先驱',
    stars: 3,
    foilPower: 0.56,
    footerTag: 'HOLO FOIL',
    chassisBg:
      'linear-gradient(124deg, #4b3275 0%, #a98be0 26%, #f0e6ff 46%, #7452b0 68%, #bfa5f0 86%, #3f2863 100%)',
    shadowGlow:
      '0 20px 42px rgba(38, 28, 56, 0.25), 0 0 0 1px rgba(132, 96, 196, 0.45)',
  },
  R: {
    badgeTitle: '文明灯塔',
    stars: 2,
    foilPower: 0.28,
    footerTag: 'SATIN EDITION',
    chassisBg:
      'linear-gradient(124deg, #274f6e 0%, #7cb3d9 28%, #e4f3ff 48%, #3c7299 70%, #8ec2e6 88%, #21445e 100%)',
    shadowGlow:
      '0 18px 36px rgba(28, 42, 56, 0.22), 0 0 0 1px rgba(84, 138, 178, 0.42)',
  },
  N: {
    badgeTitle: '星火先贤',
    stars: 1,
    foilPower: 0.08,
    footerTag: 'ARCHIVE PRINT',
    chassisBg:
      'linear-gradient(124deg, #73695a 0%, #cfc5b4 30%, #f5f0e6 50%, #9c917f 74%, #d6cbb8 90%, #635a4c 100%)',
    shadowGlow:
      '0 16px 32px rgba(44, 36, 24, 0.18), 0 0 0 1px rgba(138, 126, 106, 0.38)',
  },
};

function polarPoint(cx: number, cy: number, radius: number, index: number, total = 5) {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / total;
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

/**
 * Reusable Character Card 3D Renderer — Locked-in HUMANITY Character Aesthetic.
 * Renders any CharacterCardDefinition with its fixed rarity, portrait front,
 * optical foil stack, and 100bcards-inspired warm linen back with 5-axis limit-break radar.
 */
export const CharacterCard3D: React.FC<CharacterCard3DProps> = ({
  character,
  flipped,
  onFlipChange,
  size = 'lg',
}) => {
  const sceneRef = useRef<HTMLDivElement>(null);
  const rotatorRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);

  const rSpec = RARITY_CARD_LABEL[character.rarity];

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
    el.style.setProperty('--foil-power', rSpec.foilPower.toFixed(2));

    if (shadowRef.current) {
      const sx = (-s.ry * 0.9).toFixed(1);
      const sy = (22 + s.rx * 0.7).toFixed(1);
      shadowRef.current.style.transform = `translate3d(${sx}px, ${sy}px, 0) scale(${(0.95 + hyp * 0.06).toFixed(3)})`;
    }
  }, [rSpec.foilPower]);

  useEffect(() => {
    let active = true;
    const stiffness = 0.13;
    const damping = 0.75;

    const tick = (t: number) => {
      if (!active) return;
      const s = springRef.current;

      if (!s.dragging && !isHovering) {
        s.tx = Math.sin(t * 0.00135) * 11;
        s.ty = Math.cos(t * 0.00175) * 16;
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
  }, [isHovering, syncCssVars]);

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

  // 5-Dimension Pentagon Limit-Break Radar Geometry
  const rCx = 122;
  const rCy = 84;
  const rBase = 29;
  const radarDataPoints = character.stats.map((a, idx) => {
    const ratio = a.value <= 100 ? a.value / 100 : 1 + ((a.value - 100) / 100) * 1.95;
    return polarPoint(rCx, rCy, rBase * Math.min(1.78, ratio), idx, 5);
  });
  const radarPolygon = radarDataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const dimsClass =
    size === 'md'
      ? 'w-[286px] h-[420px]'
      : 'w-[318px] sm:w-[356px] h-[466px] sm:h-[518px]';
  const shadowClass =
    size === 'md'
      ? 'w-[274px] h-[406px]'
      : 'w-[312px] sm:w-[346px] h-[454px] sm:h-[500px]';

  const idSuffix = character.id.replace(/[^a-zA-Z0-9]/g, '');

  return (
    <div className="relative flex items-center justify-center">
      <div
        ref={shadowRef}
        className={`absolute ${shadowClass} rounded-[24px] pointer-events-none transition-opacity duration-300`}
        style={{
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(44, 34, 20, 0.34) 0%, rgba(44, 34, 20, 0.16) 55%, transparent 78%)',
          filter: 'blur(22px)',
        }}
      />

      <div
        ref={sceneRef}
        className={`ur-card-scene relative ${dimsClass} cursor-grab active:cursor-grabbing`}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        role="button"
        tabIndex={0}
        aria-label={`${character.name} ${character.rarity} 人物闪卡（拖动体验3D闪光，点击翻转查看背面属性）`}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            onFlipChange(!flipped);
          }
        }}
      >
        <div ref={rotatorRef} className="ur-card-rotator rounded-[18px]">
          {/* ================= FRONT FACE ================= */}
          <div
            className="ur-card-face ur-gold-chassis"
            style={{
              background: rSpec.chassisBg,
              boxShadow: rSpec.shadowGlow,
            }}
          >
            <div className="relative w-full h-full rounded-[13px] overflow-hidden bg-[#181410]">
              <img
                src={character.portraitUrl}
                alt={`${character.name} (${character.englishName})`}
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover scale-[1.03]"
                style={{
                  objectPosition: character.portraitPosition || '50% 20%',
                  filter: 'contrast(1.13) saturate(1.14) brightness(1.01)',
                }}
              />

              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `
                    radial-gradient(ellipse 88% 68% at 50% 34%, transparent 48%, rgba(12, 9, 6, 0.52) 100%),
                    linear-gradient(180deg, rgba(12, 9, 6, 0.42) 0%, transparent 20%, transparent 56%, rgba(12, 9, 6, 0.85) 82%, rgba(8, 6, 4, 0.96) 100%)
                  `,
                }}
              />

              {/* Engraved Scientific / Classical Filigree Plate */}
              <svg
                viewBox="0 0 344 506"
                className="absolute inset-0 w-full h-full pointer-events-none z-10"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`goldLine-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fff4ca" stopOpacity="0.85" />
                    <stop offset="50%" stopColor="#e3b652" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#8ce8ff" stopOpacity="0.72" />
                  </linearGradient>
                  <linearGradient id={`prismR-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ff7a7a" stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#ff7a7a" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id={`prismG-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ffe06b" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#6cf5cb" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id={`prismB-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6edcff" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#c48cff" stopOpacity="0" />
                  </linearGradient>
                </defs>

                <rect x="8" y="8" width="328" height="490" rx="9" stroke={`url(#goldLine-${idSuffix})`} strokeWidth="1.2" strokeOpacity="0.75" />
                <rect x="13" y="13" width="318" height="480" rx="6" stroke="#f5d584" strokeWidth="0.6" strokeOpacity="0.32" />

                <g stroke="#ffe8a6" strokeWidth="1.2" opacity="0.88">
                  <path d="M 10 34 L 10 10 L 34 10" />
                  <path d="M 310 10 L 334 10 L 334 34" />
                  <path d="M 10 472 L 10 496 L 34 496" />
                  <path d="M 310 496 L 334 496 L 334 472" />
                </g>

                <circle cx="176" cy="176" r="146" stroke="#f2cf7c" strokeWidth="0.75" strokeDasharray="4 6" opacity="0.45" />
                <ellipse cx="172" cy="186" rx="164" ry="62" transform="rotate(-21 172 186)" stroke={`url(#goldLine-${idSuffix})`} strokeWidth="0.9" opacity="0.48" />
                <ellipse cx="172" cy="186" rx="158" ry="54" transform="rotate(17 172 186)" stroke="#f5d484" strokeWidth="0.65" strokeDasharray="2 5" opacity="0.38" />

                {character.filigreeStyle === 'prism-orbit' && (
                  <g transform="translate(18, 294)">
                    <line x1="-14" y1="42" x2="34" y2="28" stroke="#fffef6" strokeWidth="2.1" opacity="0.92" />
                    <line x1="56" y1="22" x2="296" y2="-8" stroke={`url(#prismR-${idSuffix})`} strokeWidth="2.2" opacity="0.82" />
                    <line x1="57" y1="27" x2="306" y2="12" stroke={`url(#prismG-${idSuffix})`} strokeWidth="2.4" opacity="0.88" />
                    <line x1="56" y1="32" x2="298" y2="34" stroke={`url(#prismB-${idSuffix})`} strokeWidth="2.2" opacity="0.84" />
                    <polygon points="44,4 66,46 22,46" fill="rgba(255, 248, 224, 0.14)" stroke="#ffebb0" strokeWidth="1.4" />
                    <polygon points="44,12 58,41 30,41" stroke="#9cf0ff" strokeWidth="0.65" opacity="0.65" />
                  </g>
                )}

                <g className="animate-sparkle-slow" style={{ transformOrigin: '296px 86px' }} fill="#fff4cf">
                  <path d="M 296 74 L 298.4 83.6 L 308 86 L 298.4 88.4 L 296 98 L 293.6 88.4 L 284 86 L 293.6 83.6 Z" />
                </g>
                <g className="animate-sparkle-fast" style={{ transformOrigin: '48px 124px' }} fill="#a6f4ff">
                  <path d="M 48 115 L 49.8 122.2 L 57 124 L 49.8 125.8 L 48 133 L 46.2 125.8 L 39 124 L 46.2 122.2 Z" />
                </g>
                <g className="animate-sparkle-slow" style={{ transformOrigin: '306px 266px' }} fill="#ffe394">
                  <path d="M 306 258 L 307.6 264.4 L 314 266 L 307.6 267.6 L 306 274 L 304.4 267.6 L 298 266 L 304.4 264.4 Z" />
                </g>

                {character.formulaWatermark && (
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
                    {character.formulaWatermark}
                  </text>
                )}
              </svg>

              {/* Multi-Layer Optical Foil Shaders */}
              <div className="ur-holo-diffraction z-20" />
              <div className="ur-holo-rainbow-sweep z-20" />
              <div className="ur-diamond-sparkles z-20" />
              <div className="ur-specular-flash z-30" />
              <div className="ur-studio-glare z-30" />

              {/* Floating Top Crest & Bottom Luxury Nameplate */}
              <div className="relative z-40 flex flex-col justify-between h-full p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <div
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
                      style={{
                        background: 'linear-gradient(135deg, rgba(32, 23, 9, 0.88), rgba(74, 52, 16, 0.82))',
                        borderColor: 'rgba(255, 224, 134, 0.88)',
                      }}
                    >
                      <span className="font-display font-extrabold text-base leading-none tracking-wider text-gold-foil">
                        {character.rarity}
                      </span>
                      <span className="h-3 w-[1px] bg-[#f5d484]/45" />
                      <span className="text-[10px] font-medium tracking-[0.14em] text-[#fff0c6]">
                        {rSpec.badgeTitle}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 pl-1 text-[11px] text-[#ffe18c] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                      {Array.from({ length: rSpec.stars }).map((_, i) => (
                        <span key={i}>★</span>
                      ))}
                    </div>
                  </div>

                  <div className="text-right px-2.5 py-1 rounded-md bg-black/52 backdrop-blur-[4px] border border-[#f5d584]/40">
                    <div className="font-mono-archival text-[10px] font-semibold tracking-[0.16em] text-[#f7e2aa]">
                      NO. {String(character.number).padStart(3, '0')}
                    </div>
                    <div className="font-mono-archival text-[9px] tracking-[0.1em] text-[#d6cbb6]">
                      {character.era}
                    </div>
                  </div>
                </div>

                <div className="mt-auto">
                  <div className="rounded-xl px-3.5 py-3 bg-[#100d09]/76 backdrop-blur-[6px] border border-[#f0ca72]/50 shadow-[0_12px_28px_rgba(0,0,0,0.65)]">
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <div className="font-mono-archival text-[8.5px] tracking-[0.2em] text-[#e8c673] uppercase whitespace-nowrap">
                          {character.mottoBanner}
                        </div>
                        <h2 className="text-[26px] sm:text-[28px] font-bold leading-tight tracking-[0.06em] text-gold-foil mt-0.5">
                          {character.name}
                        </h2>
                        <div className="font-editorial italic text-xs sm:text-[13px] text-[#efe0bc]/90 tracking-[0.06em]">
                          {character.englishName}
                        </div>
                      </div>

                      <div className="text-right shrink-0 pb-0.5">
                        <div className="font-editorial italic font-semibold text-base sm:text-lg text-[#ffebb2] leading-none drop-shadow">
                          {character.signature}
                        </div>
                        <div className="text-[8px] font-mono-archival tracking-wider text-[#d4bc84]/80 mt-1">
                          {rSpec.footerTag}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 pt-2 border-t border-[#f0ca72]/25 flex items-center justify-between gap-2 text-[11px] text-[#e9dec8]">
                      <span className="truncate">{character.epithet}</span>
                      <span className="shrink-0 font-mono-archival text-[10px] text-[#f3d182]">
                        评分 {character.score}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================= BACK FACE (WARM LINEN DOSSIER) ================= */}
          <div
            className="ur-card-face ur-card-face-back ur-gold-chassis"
            style={{
              boxShadow: '0 24px 52px rgba(42, 32, 18, 0.24), 0 0 0 1px rgba(154, 110, 32, 0.5)',
            }}
          >
            <div className="relative w-full h-full rounded-[13px] overflow-hidden bg-[#f6f1e4] linen-paper-grain text-[#221d17] p-4 flex flex-col justify-between">
              <div className="absolute inset-[7px] rounded-[9px] border border-[#2d261e]/25 pointer-events-none" />
              <div className="absolute inset-[10px] rounded-[7px] border border-[#b98b34]/35 pointer-events-none" />

              {/* Top Header */}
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
                      {character.rarity}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[20px] font-bold leading-none text-[#1c1813] tracking-wide truncate">
                        {character.name}
                      </div>
                      <div className="font-editorial italic text-[11px] text-[#7a6b54] mt-0.5 truncate">
                        {character.englishName} · NO. {String(character.number).padStart(3, '0')}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-display text-[26px] font-extrabold leading-none text-[#1f1a14] border-b border-dashed border-[#8a7554] pb-0.5">
                      {character.score}
                    </div>
                    <div className="font-mono-archival text-[8.5px] tracking-wider text-[#9c7021] mt-0.5">
                      历史综合力
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-[10.5px] text-[#4b4236] leading-snug space-y-0.5">
                  <div>{character.bornSummary}</div>
                  <div className="text-[#726554] truncate">{character.roles}</div>
                </div>

                {/* 3-Column Milestones + Timeline Ruler */}
                <div className="mt-2.5 pt-2 border-t border-[#2d261e]/12">
                  <div className="grid grid-cols-3 text-center gap-1">
                    {character.milestones.map((m, idx) => (
                      <div key={m.label} className={idx === 1 ? 'border-x border-[#2d261e]/12' : ''}>
                        <div className="text-[9.5px] text-[#7d705e]">{m.label}</div>
                        <div
                          className={`font-mono-archival text-xs font-bold mt-0.5 ${
                            m.highlight ? 'text-[#a37018]' : 'text-[#1f1a14]'
                          }`}
                        >
                          {m.value}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="relative mt-2 h-[1px] bg-[#2d261e]/20 flex items-center justify-between px-4">
                    <span className="w-2 h-2 rounded-full bg-[#f6f1e4] border-[1.5px] border-[#b8872d]" />
                    <span className="w-2 h-2 rounded-full bg-[#b8872d]" />
                    <span className="w-2 h-2 rounded-full bg-[#f6f1e4] border-[1.5px] border-[#5c5143]" />
                  </div>
                </div>
              </div>

              {/* 5-Axis Limit-Break Color-Tiered Pentagon Radar */}
              <div className="relative z-10 flex items-center justify-center">
                <svg viewBox="0 0 244 164" className="w-[244px] sm:w-[264px] h-[152px] overflow-visible">
                  <defs>
                    <radialGradient id={`radarFill-${idSuffix}`} cx="50%" cy="50%" r="65%">
                      <stop offset="0%" stopColor="#f2c45a" stopOpacity="0.24" />
                      <stop offset="68%" stopColor="#d97714" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#d62d20" stopOpacity="0.48" />
                    </radialGradient>
                    <linearGradient id={`radarStroke-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#d62d20" />
                      <stop offset="50%" stopColor="#cf7910" />
                      <stop offset="100%" stopColor="#b8241c" />
                    </linearGradient>
                  </defs>

                  {[1, 0.66, 0.33].map((scale, ri) => {
                    const pts = Array.from({ length: 5 }, (_, i) => {
                      const p = polarPoint(rCx, rCy, rBase * scale, i, 5);
                      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                    }).join(' ');
                    return (
                      <polygon
                        key={ri}
                        points={pts}
                        fill={ri === 0 ? 'rgba(92, 78, 56, 0.065)' : 'none'}
                        stroke={ri === 0 ? '#3e3325' : '#857660'}
                        strokeOpacity={ri === 0 ? 0.68 : 0.25}
                        strokeWidth={ri === 0 ? '1.45' : '0.8'}
                        strokeDasharray={ri === 0 ? '3.5 2' : undefined}
                      />
                    );
                  })}

                  <text x={rCx + 21} y={rCy - 20} fontSize="7" fill="#8a7b64" fontFamily="JetBrains Mono, monospace" opacity="0.85">
                    100
                  </text>

                  {character.stats.map((axis, idx) => {
                    const baseEnd = polarPoint(rCx, rCy, rBase, idx, 5);
                    const dataPt = radarDataPoints[idx];
                    const tier = getStatTierStyle(axis.value);
                    return (
                      <g key={`spoke-${axis.label}`}>
                        <line x1={rCx} y1={rCy} x2={baseEnd.x} y2={baseEnd.y} stroke="#857660" strokeOpacity="0.28" strokeWidth="0.85" />
                        {tier.isLimitBreak && (
                          <line
                            x1={baseEnd.x}
                            y1={baseEnd.y}
                            x2={dataPt.x}
                            y2={dataPt.y}
                            stroke={tier.color}
                            strokeWidth="1.7"
                            strokeDasharray="2.5 2"
                            opacity="0.92"
                          />
                        )}
                      </g>
                    );
                  })}

                  <polygon
                    points={radarPolygon}
                    fill={`url(#radarFill-${idSuffix})`}
                    stroke={`url(#radarStroke-${idSuffix})`}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />

                  {radarDataPoints.map((p, i) => {
                    const tier = getStatTierStyle(character.stats[i].value);
                    return (
                      <g key={`v-${i}`}>
                        {tier.isLimitBreak && (
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r="6.5"
                            fill={tier.color}
                            fillOpacity="0.22"
                            className="animate-limit-pulse"
                            style={{ transformOrigin: `${p.x}px ${p.y}px` }}
                          />
                        )}
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={tier.isLimitBreak ? '3.4' : '2.6'}
                          fill={tier.color}
                          stroke="#faf5e8"
                          strokeWidth="1.1"
                        />
                      </g>
                    );
                  })}

                  {character.stats.map((axis, idx) => {
                    const tier = getStatTierStyle(axis.value);
                    const labelRadius = tier.isLimitBreak ? rBase * 2.15 : rBase * 1.68;
                    const lp = polarPoint(rCx, rCy, labelRadius, idx, 5);
                    const yAdjust = idx === 0 ? -4 : idx === 2 || idx === 3 ? 6 : 0;
                    const xAdjust = idx === 1 ? 18 : idx === 4 ? -16 : idx === 2 ? 15 : idx === 3 ? -15 : 0;
                    return (
                      <g key={`lbl-${axis.label}`}>
                        <text x={lp.x + xAdjust} y={lp.y + yAdjust - 3} textAnchor="middle" fontSize="9.5" fill="#574b3c" fontWeight="600">
                          {axis.label}
                        </text>
                        <text
                          x={lp.x + xAdjust}
                          y={lp.y + yAdjust + 9}
                          textAnchor="middle"
                          fontSize={tier.isLimitBreak ? '11.5' : '10.5'}
                          fill={tier.color}
                          fontWeight="800"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {axis.value}
                          {tier.isLimitBreak ? '↑' : ''}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Bio, Quote & Shimmering Signature Talent Pills */}
              <div className="relative z-10 px-1.5 pb-1 space-y-2">
                <p className="text-[10.5px] leading-relaxed text-[#3d352a] bg-[#ece4d3]/75 rounded-lg px-2.5 py-1.5 border border-[#c6b596]/55">
                  {character.bio}
                  <span className="block italic text-[#7a5b24] mt-0.5">“{character.quote}”</span>
                </p>

                <div>
                  <div className="text-[9.5px] font-mono-archival tracking-wider text-[#7e705c] mb-1">
                    核心天赋 · SIGNATURE TRAITS
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {character.talents.map((t) => {
                      const theme = TALENT_THEME_MAP[t.theme || 'gold'];
                      const shimmerClass =
                        t.tier === 'UR' || t.tier === 'EX'
                          ? 'talent-pill-ur'
                          : t.tier === 'SSR'
                            ? 'talent-pill-ssr'
                            : 'shadow-xs';
                      return (
                        <div
                          key={t.name}
                          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[10.5px] font-bold ${shimmerClass}`}
                          style={{
                            background: theme.bg,
                            color: theme.text,
                            border: `1px solid ${theme.border}`,
                          }}
                        >
                          <span className="font-display text-[9.5px] px-1 py-0.2 rounded bg-black/22 tracking-wide">
                            {t.tier}
                          </span>
                          <span className="truncate">{t.name}</span>
                          {(t.tier === 'UR' || t.tier === 'EX') && <span className="text-[10px] leading-none opacity-95">✦</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="ur-back-pearl-sheen z-20" />
              <div className="ur-studio-glare z-20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
