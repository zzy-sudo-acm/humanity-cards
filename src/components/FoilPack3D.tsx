import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../engine/soundEngine';
import type { PackDefinition, Rarity, SpecialEventType } from '../types/game';

interface FoilPack3DProps {
  pack: PackDefinition;
  canAfford?: boolean;
  isOpening?: boolean;
  /** Override displayed price label (e.g. discounted shelf price or owned vault free open) */
  priceLabel?: string;
  ownedQty?: number;
  /** Preview glow color when tearing (optional hint from committed pull) */
  leakRarity?: Rarity;
  leakEvent?: SpecialEventType | null;
  reducedMotion?: boolean;
  /** Static inspection mode (for Pack Codex cards & Inspector modal) */
  displayOnly?: boolean;
  size?: 'sm' | 'md';
  locked?: boolean;
  onRequestStartTear?: () => boolean;
  onTearComplete?: () => void;
  onClickDisplay?: () => void;
}

const RARITY_LEAK_COLORS: Record<Rarity, string> = {
  N: '#d9ceb8',
  R: '#74c2e0',
  SR: '#c196ff',
  SSR: '#f5c767',
  UR: '#ffdf8c',
  EX: '#5df5d8',
};

const OPENING_STYLE_GLOW: Record<PackDefinition['visual']['openingStyle'], string> = {
  'standard-gold': '#f2cb72',
  'prismatic-wave': '#84ecff',
  'gilded-flare': '#ffe082',
  'ancient-seal': '#e6a567',
  'anomaly-breach': '#5df5d8',
  'singularity-collapse': '#c99cff',
};

/**
 * Tactile 3D Collectible Booster Pack supporting 8 physical packaging material archetypes
 * (Obsidian Foil, Wax-Sealed Vellum, Rigid Velvet Box, 24K Brushed Gold, Prismatic Holo,
 * 404 ESD Anti-Static Bag, Classical Marble Sleeve, and Mythic Singularity Coffer),
 * variable specs (3–10 cards), pack-specific tear light bursts, and Pack Codex miniature mode.
 */
export const FoilPack3D: React.FC<FoilPack3DProps> = ({
  pack,
  canAfford = true,
  isOpening = false,
  priceLabel,
  ownedQty = 0,
  leakRarity = 'SR',
  leakEvent = null,
  reducedMotion = false,
  displayOnly = false,
  size = 'md',
  locked = false,
  onRequestStartTear,
  onTearComplete,
  onClickDisplay,
}) => {
  const packRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [tearProgress, setTearProgress] = useState(0);
  const [isTearing, setIsTearing] = useState(false);
  const [tornOff, setTornOff] = useState(false);

  const tearMetaRef = useRef({
    active: false,
    startedCommit: false,
    startX: 0,
    width: 240,
    lastCrinkleAt: 0,
    completed: false,
  });

  useEffect(() => {
    if (!isOpening) {
      setTearProgress(0);
      setIsTearing(false);
      setTornOff(false);
      tearMetaRef.current.active = false;
      tearMetaRef.current.startedCommit = false;
      tearMetaRef.current.completed = false;
    }
  }, [isOpening, pack.id]);

  const finishTear = useCallback(() => {
    if (tearMetaRef.current.completed) return;
    tearMetaRef.current.completed = true;
    tearMetaRef.current.active = false;
    setTearProgress(1);
    setTornOff(true);
    setIsTearing(false);
    soundEngine.playPackBurst(
      pack.visual.openingStyle === 'anomaly-breach' ||
        pack.visual.openingStyle === 'singularity-collapse'
        ? 'EX'
        : leakRarity
    );
    window.setTimeout(() => {
      onTearComplete?.();
    }, reducedMotion ? 160 : 460);
  }, [leakRarity, onTearComplete, pack.visual.openingStyle, reducedMotion]);

  const triggerQuickRip = useCallback(() => {
    if (displayOnly) {
      onClickDisplay?.();
      return;
    }
    if (!canAfford || tearMetaRef.current.completed || isTearing) return;
    if (!tearMetaRef.current.startedCommit) {
      const ok = onRequestStartTear?.() ?? false;
      if (!ok) return;
      tearMetaRef.current.startedCommit = true;
    }
    setIsTearing(true);
    if (reducedMotion) {
      finishTear();
      return;
    }
    let p = 0;
    const step = () => {
      p += 0.11;
      if (p < 0.96) {
        setTearProgress(p);
        if (Math.random() < 0.55) soundEngine.playTearCrinkle(p);
        requestAnimationFrame(step);
      } else {
        finishTear();
      }
    };
    requestAnimationFrame(step);
  }, [canAfford, displayOnly, finishTear, isTearing, onClickDisplay, onRequestStartTear, reducedMotion]);

  const handleStripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (displayOnly) return;
    e.stopPropagation();
    if (!canAfford || tearMetaRef.current.completed) return;
    if (!tearMetaRef.current.startedCommit) {
      const ok = onRequestStartTear?.() ?? false;
      if (!ok) return;
      tearMetaRef.current.startedCommit = true;
    }
    const rect = stripRef.current?.getBoundingClientRect();
    tearMetaRef.current.active = true;
    tearMetaRef.current.startX = e.clientX;
    tearMetaRef.current.width = rect ? rect.width * 0.78 : 210;
    setIsTearing(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleStripPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (displayOnly || !tearMetaRef.current.active || tearMetaRef.current.completed) return;
    const dx = Math.abs(e.clientX - tearMetaRef.current.startX);
    const prog = Math.min(1, dx / tearMetaRef.current.width);
    setTearProgress(prog);

    const now = performance.now();
    if (prog > 0.05 && now - tearMetaRef.current.lastCrinkleAt > 75) {
      tearMetaRef.current.lastCrinkleAt = now;
      soundEngine.playTearCrinkle(prog);
    }

    if (prog >= 0.86) {
      finishTear();
    }
  };

  const handleStripPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (displayOnly || !tearMetaRef.current.active) return;
    tearMetaRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (!tearMetaRef.current.completed) {
      if (tearProgress > 0.45) {
        finishTear();
      } else {
        setTearProgress(0.08);
        setIsTearing(false);
      }
    }
  };

  const handlePackMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || tearMetaRef.current.active) return;
    const rect = packRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 16, ry: nx * 20 });
  };

  const handlePackMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const v = pack.visual;
  const isRigidBox = v.material === 'velvet-box' || v.material === 'singularity-void';
  const isCompactSize = size === 'sm';
  const leakColor =
    leakEvent === 'god_pack'
      ? '#ffd86b'
      : leakEvent === 'spacetime_rift' || leakEvent === 'archive_leak'
        ? '#5df5d8'
        : OPENING_STYLE_GLOW[v.openingStyle] || RARITY_LEAK_COLORS[leakRarity];

  const renderEmblem = () => {
    const color = locked ? '#665f54' : v.foilHighlight;
    if (locked) {
      return (
        <g stroke={color} fill="none" strokeWidth="1.5">
          <circle cx="64" cy="64" r="42" strokeDasharray="4 4" strokeOpacity="0.6" />
          <text x="64" y="76" fill={color} fontSize="34" fontFamily="Cinzel, serif" textAnchor="middle" fontWeight="700">
            ?
          </text>
        </g>
      );
    }

    switch (v.emblem) {
      case 'polyhedron':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.35" strokeDasharray="3 4" />
            <polygon points="64,18 104,42 104,86 64,110 24,86 24,42" fill={`${color}18`} />
            <polygon points="64,18 96,76 32,76" strokeOpacity="0.85" />
            <polygon points="64,110 96,52 32,52" strokeOpacity="0.5" />
            <circle cx="64" cy="64" r="5" fill={color} />
          </g>
        );
      case 'prism':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.3" />
            <ellipse cx="64" cy="64" rx="44" ry="18" strokeOpacity="0.6" />
            <ellipse cx="64" cy="64" rx="44" ry="18" transform="rotate(60 64 64)" strokeOpacity="0.6" />
            <polygon points="64,26 94,86 34,86" fill={`${color}1e`} strokeWidth="1.8" />
            <circle cx="64" cy="64" r="5" fill={color} />
          </g>
        );
      case 'quill':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.35" />
            <circle cx="64" cy="64" r="36" strokeOpacity="0.6" strokeDasharray="2 3" />
            <path d="M 38 92 C 50 64, 70 42, 96 26 C 86 52, 72 72, 46 88 Z" fill={`${color}24`} />
            <line x1="34" y1="98" x2="92" y2="30" strokeWidth="1.7" />
          </g>
        );
      case 'stele':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.3" />
            <path d="M 40 98 L 38 42 C 38 28, 52 24, 64 24 C 76 24, 90 28, 90 42 L 88 98 Z" fill={`${color}1a`} />
            <line x1="46" y1="48" x2="82" y2="48" strokeOpacity="0.7" />
            <line x1="46" y1="66" x2="82" y2="66" strokeOpacity="0.7" />
            <line x1="46" y1="84" x2="82" y2="84" strokeOpacity="0.7" />
          </g>
        );
      case 'glitch':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <rect x="26" y="28" width="76" height="72" strokeOpacity="0.6" />
            <path d="M 34 64 L 50 64 L 56 44 L 66 84 L 74 56 L 82 68 L 94 68" />
            <text x="64" y="92" fill={v.accentColor} fontSize="11" fontFamily="JetBrains Mono" textAnchor="middle">
              404 // EX
            </text>
          </g>
        );
      case 'mystery':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="44" strokeDasharray="4 4" strokeOpacity="0.7" />
            <circle cx="64" cy="64" r="30" fill={`${color}16`} />
            <text x="64" y="76" fill={color} fontSize="34" fontFamily="Cinzel, serif" textAnchor="middle" fontWeight="700">
              ?
            </text>
          </g>
        );
      case 'crown':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.35" />
            <path d="M 30 82 L 38 44 L 54 62 L 64 36 L 74 62 L 90 44 L 98 82 Z" fill={`${color}26`} />
            <line x1="30" y1="88" x2="98" y2="88" strokeWidth="2" />
            <circle cx="64" cy="30" r="3.5" fill={color} />
          </g>
        );
      case 'scroll-seal':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="42" strokeOpacity="0.4" />
            <circle cx="64" cy="64" r="28" fill={`${v.accentColor}44`} stroke={v.accentColor} strokeWidth="2" />
            <polygon points="64,44 69,59 84,64 69,69 64,84 59,69 44,64 59,59" fill={color} stroke="none" />
          </g>
        );
      case 'globe-east':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <rect x="30" y="30" width="68" height="68" rx="4" fill={`${v.accentColor}22`} strokeWidth="1.8" />
            <rect x="38" y="38" width="52" height="52" strokeOpacity="0.6" strokeDasharray="3 3" />
            <circle cx="64" cy="64" r="18" strokeWidth="1.6" />
            <line x1="64" y1="30" x2="64" y2="98" strokeOpacity="0.5" />
            <line x1="30" y1="64" x2="98" y2="64" strokeOpacity="0.5" />
          </g>
        );
      case 'laurel':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="44" strokeOpacity="0.3" />
            <path d="M 46 94 C 28 74, 30 42, 54 28" strokeWidth="1.8" />
            <path d="M 82 94 C 100 74, 98 42, 74 28" strokeWidth="1.8" />
            <polygon points="64,36 74,56 94,58 78,72 82,92 64,82 46,92 50,72 34,58 54,56" fill={`${color}1e`} />
          </g>
        );
      case 'rocket':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.3" strokeDasharray="4 4" />
            <circle cx="44" cy="84" r="16" fill={`${color}1c`} />
            <circle cx="88" cy="40" r="10" fill={`${color}28`} />
            <path d="M 52 72 C 62 50, 74 42, 82 40" strokeWidth="1.8" strokeDasharray="4 3" />
            <polygon points="74,40 84,38 78,48" fill={color} />
          </g>
        );
      case 'gold-bar':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <polygon points="34,42 94,42 104,86 24,86" fill={`${color}24`} />
            <polygon points="42,50 86,50 93,78 35,78" strokeOpacity="0.7" />
            <text x="64" y="70" fill={color} fontSize="16" fontFamily="Cinzel, serif" textAnchor="middle" fontWeight="700">
              24K
            </text>
          </g>
        );
      case 'singularity':
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.45" strokeDasharray="3 5" />
            <ellipse cx="64" cy="64" rx="50" ry="16" stroke={v.accentColor} strokeWidth="1.8" transform="rotate(-18 64 64)" />
            <ellipse cx="64" cy="64" rx="44" ry="12" stroke={color} strokeOpacity="0.7" transform="rotate(24 64 64)" />
            <circle cx="64" cy="64" r="18" fill="#06050c" stroke={color} strokeWidth="2.2" />
            <circle cx="64" cy="64" r="5" fill={v.accentColor} stroke="none" />
          </g>
        );
      case 'compass':
      default:
        return (
          <g stroke={color} fill="none" strokeWidth="1.4">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.4" />
            <circle cx="64" cy="64" r="36" strokeOpacity="0.7" strokeDasharray="3 3" />
            <polygon points="64,16 71,56 112,64 71,72 64,112 57,72 16,64 57,56" fill={`${color}20`} />
            <circle cx="64" cy="64" r="6" fill={color} />
          </g>
        );
    }
  };

  const renderMaterialOverlay = () => {
    if (locked) return null;
    switch (v.material) {
      case 'prismatic-holo':
        return <div className="absolute inset-0 pack-mat-prismatic pointer-events-none z-20" />;
      case 'brushed-gold':
        return <div className="absolute inset-0 pack-mat-brushed-gold pointer-events-none z-20" />;
      case 'singularity-void':
        return <div className="absolute inset-0 pack-mat-singularity pointer-events-none z-20" />;
      case 'kraft-vellum':
        return <div className="absolute inset-0 pack-mat-vellum pointer-events-none z-20" />;
      case 'marble-stone':
        return <div className="absolute inset-0 pack-mat-marble pointer-events-none z-20" />;
      case 'static-bag-404':
        return (
          <>
            <div className="absolute top-0 inset-x-0 h-2.5 pack-mat-hazard-404 pointer-events-none z-20 opacity-85" />
            <div className="absolute bottom-0 inset-x-0 h-2.5 pack-mat-hazard-404 pointer-events-none z-20 opacity-85" />
          </>
        );
      default:
        return null;
    }
  };

  // Size tuning: supports compact (3-card), standard (5-card), deluxe/box (6-10 cards), and sm (Pack Codex)
  const containerDims = isCompactSize
    ? 'w-[172px] h-[256px]'
    : pack.cardsPerPack >= 7
      ? 'w-[288px] sm:w-[308px] h-[438px] sm:h-[464px]'
      : pack.cardsPerPack <= 3
        ? 'w-[258px] sm:w-[272px] h-[406px] sm:h-[426px]'
        : 'w-[274px] sm:w-[292px] h-[428px] sm:h-[452px]';

  const bodyHeight = isCompactSize
    ? 'h-[214px]'
    : pack.cardsPerPack >= 7
      ? 'h-[364px] sm:h-[390px]'
      : pack.cardsPerPack <= 3
        ? 'h-[332px] sm:h-[352px]'
        : 'h-[354px] sm:h-[378px]';

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Ground floating shadow beneath pack */}
      {!isCompactSize && (
        <div
          className="absolute -bottom-7 w-60 h-9 rounded-full blur-xl pointer-events-none transition-all duration-300"
          style={{
            background:
              isTearing || v.material === 'singularity-void'
                ? `radial-gradient(ellipse, ${leakColor}55, transparent 70%)`
                : 'radial-gradient(ellipse, rgba(0,0,0,0.74), transparent 72%)',
            transform: `scale(${tornOff ? 1.25 : 1})`,
          }}
        />
      )}

      {/* Pack-specific Opening Burst Flash Ring */}
      {tornOff && !reducedMotion && !displayOnly && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40">
          <div
            className="w-40 h-40 rounded-full animate-burst-expand"
            style={{
              background: `radial-gradient(circle, #ffffff 0%, ${leakColor} 45%, transparent 72%)`,
            }}
          />
        </div>
      )}

      <div
        ref={packRef}
        onMouseMove={handlePackMouseMove}
        onMouseLeave={handlePackMouseLeave}
        className={`relative ${containerDims} ${!isTearing && !tornOff && !displayOnly ? 'animate-float-idle' : ''}`}
        style={{
          perspective: '1100px',
          ['--pack-ry' as string]: `${tilt.ry}deg`,
        }}
      >
        <div
          className="relative w-full h-full transition-transform duration-150 ease-out"
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tornOff ? 1.05 : 1})`,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* ================= LIGHT LEAK SEAM (Revealed as top foil tears!) ================= */}
          {!displayOnly && (
            <div
              className="absolute top-[42px] inset-x-2 h-8 z-20 pointer-events-none transition-opacity duration-150 flex items-center justify-center"
              style={{
                opacity: tearProgress > 0.04 ? Math.min(1, tearProgress * 1.45) : 0,
              }}
            >
              <div
                className="h-3.5 rounded-full blur-md transition-all duration-75"
                style={{
                  width: `${Math.max(12, tearProgress * 100)}%`,
                  backgroundColor: leakColor,
                  boxShadow: `0 0 28px ${leakColor}, 0 0 60px ${leakColor}`,
                }}
              />
              <div
                className="absolute h-[2px] bg-white rounded-full"
                style={{ width: `${Math.max(10, tearProgress * 96)}%` }}
              />
            </div>
          )}

          {/* ================= TOP TEARABLE HEADER STRIP ================= */}
          <div
            ref={stripRef}
            onClick={displayOnly ? () => onClickDisplay?.() : undefined}
            onPointerDown={handleStripPointerDown}
            onPointerMove={handleStripPointerMove}
            onPointerUp={handleStripPointerUp}
            onPointerCancel={handleStripPointerUp}
            className={`relative z-30 w-full ${isCompactSize ? 'h-[28px]' : 'h-[52px]'} ${
              displayOnly
                ? 'cursor-pointer'
                : canAfford
                  ? 'cursor-ew-resize'
                  : 'cursor-not-allowed opacity-70'
            }`}
            style={{
              touchAction: displayOnly ? 'auto' : 'none',
              transformOrigin: 'right center',
              transform: tornOff
                ? 'translateY(-64px) translateX(52px) rotate(17deg) scale(0.9)'
                : `translateY(${-tearProgress * 14}px) rotate(${-tearProgress * 11}deg)`,
              opacity: tornOff ? 0 : 1,
              transition: tornOff ? 'all 0.38s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
            }}
            title={displayOnly ? pack.name : '向右拖拽撕开卡包封口'}
          >
            {/* Top crimp or rigid box lid */}
            {isRigidBox ? (
              <div
                className={`${isCompactSize ? 'h-[12px]' : 'h-[22px]'} w-full rounded-t-[6px]`}
                style={{
                  background: locked
                    ? '#17181f'
                    : `linear-gradient(180deg, ${v.foilHighlight}45 0%, ${v.foilSecondary} 100%)`,
                  borderTop: `1.5px solid ${locked ? 'rgba(255,255,255,0.12)' : v.foilHighlight}`,
                  borderLeft: `1px solid ${locked ? 'rgba(255,255,255,0.08)' : `${v.foilHighlight}66`}`,
                  borderRight: `1px solid ${locked ? 'rgba(255,255,255,0.08)' : `${v.foilHighlight}66`}`,
                }}
              />
            ) : (
              <div
                className={`${isCompactSize ? 'h-[12px]' : 'h-[22px]'} w-full foil-crimp-top`}
                style={{
                  backgroundColor: locked ? '#17181f' : v.foilSecondary,
                  borderBottom: `1px solid ${locked ? 'rgba(255,255,255,0.08)' : `${v.foilHighlight}33`}`,
                }}
              />
            )}

            {/* Tear track */}
            <div
              className={`relative ${isCompactSize ? 'h-[16px] px-2' : 'h-[30px] px-3'} w-full flex items-center justify-between overflow-hidden`}
              style={{
                background: locked
                  ? '#121319'
                  : `linear-gradient(180deg, ${v.foilSecondary} 0%, ${v.foilPrimary} 100%)`,
                borderBottom: `1.5px dashed ${locked ? 'rgba(255,255,255,0.12)' : `${v.foilHighlight}88`}`,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)',
              }}
            >
              {!displayOnly && (
                <div
                  className="absolute inset-y-0 left-0 pointer-events-none"
                  style={{
                    width: `${tearProgress * 100}%`,
                    background: `linear-gradient(90deg, ${leakColor}44, ${leakColor}99)`,
                  }}
                />
              )}

              <div
                className={`relative z-10 flex items-center gap-1.5 font-mono-archival tracking-[0.14em] ${
                  isCompactSize ? 'text-[7px]' : 'text-[10px]'
                }`}
                style={{
                  color: locked ? '#6e675c' : v.foilHighlight,
                  transform: `translateX(${tearProgress * 170}px)`,
                }}
              >
                {!isCompactSize && (
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-current bg-black/50 text-[9px] font-bold">
                    {isRigidBox ? '✦' : '✂'}
                  </span>
                )}
                <span className="uppercase">
                  {displayOnly
                    ? v.tierLabel
                    : isTearing
                      ? `${Math.round(tearProgress * 100)}%`
                      : isRigidBox
                        ? '滑动启封 · UNSEAL'
                        : '滑动撕开 · TEAR'}
                </span>
              </div>

              <span className={`relative z-10 font-mono-archival text-white/45 ${isCompactSize ? 'text-[7px]' : 'text-[9px]'}`}>
                {v.serialCode}
              </span>
            </div>
          </div>

          {/* ================= MAIN PACK BODY ================= */}
          <div
            onClick={triggerQuickRip}
            className={`relative z-20 w-full ${bodyHeight} overflow-hidden flex flex-col justify-between ${
              isCompactSize ? 'p-3' : 'p-5'
            } paper-grain ${
              displayOnly || canAfford ? 'cursor-pointer' : 'cursor-not-allowed'
            }`}
            style={{
              background: locked
                ? 'linear-gradient(158deg, #15161d 0%, #0c0d12 100%)'
                : `linear-gradient(158deg, ${v.foilSecondary} 0%, ${v.foilPrimary} 56%, #08090d 100%)`,
              boxShadow: locked
                ? '0 14px 28px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(255,255,255,0.08)'
                : isRigidBox
                  ? `0 26px 56px rgba(0, 0, 0, 0.78), inset 0 0 0 2px ${v.foilHighlight}55, inset 0 0 28px ${v.accentColor}22`
                  : `0 24px 50px rgba(0, 0, 0, 0.72), inset 0 0 0 1px ${v.foilHighlight}38, inset 0 12px 24px rgba(255, 255, 255, 0.06)`,
            }}
          >
            {/* Background geometric pattern */}
            {!locked && (
              <svg
                className="absolute inset-0 w-full h-full opacity-[0.12] pointer-events-none"
                viewBox="0 0 280 380"
                fill="none"
                preserveAspectRatio="xMidYMid slice"
              >
                {v.pattern === 'blueprint' && (
                  <g stroke={v.foilHighlight} strokeWidth="0.7">
                    {Array.from({ length: 14 }).map((_, i) => (
                      <line key={`h-${i}`} x1="0" y1={i * 28} x2="280" y2={i * 28} />
                    ))}
                    {Array.from({ length: 10 }).map((_, i) => (
                      <line key={`v-${i}`} x1={i * 28} y1="0" x2={i * 28} y2="380" />
                    ))}
                  </g>
                )}
                {(v.pattern === 'meridian' || v.pattern === 'singularity-rings') && (
                  <g stroke={v.foilHighlight} strokeWidth="0.8">
                    <circle cx="140" cy="185" r="125" />
                    <circle cx="140" cy="185" r="95" strokeDasharray="4 4" />
                    <ellipse cx="140" cy="185" rx="125" ry="44" />
                    <ellipse cx="140" cy="185" rx="44" ry="125" />
                  </g>
                )}
                {v.pattern === 'orbital' && (
                  <g stroke={v.foilHighlight} strokeWidth="0.9">
                    <ellipse cx="140" cy="185" rx="128" ry="48" transform="rotate(-24 140 185)" />
                    <ellipse cx="140" cy="185" rx="128" ry="48" transform="rotate(24 140 185)" />
                    <circle cx="140" cy="185" r="82" strokeDasharray="3 6" />
                  </g>
                )}
                {v.pattern === 'prism-rays' && (
                  <g stroke={v.foilHighlight} strokeWidth="0.9">
                    {[-45, -30, -15, 0, 15, 30, 45].map((ang) => (
                      <line
                        key={ang}
                        x1="140"
                        y1="185"
                        x2={140 + Math.cos((ang * Math.PI) / 180) * 180}
                        y2={185 + Math.sin((ang * Math.PI) / 180) * 180}
                      />
                    ))}
                    <polygon points="140,42 238,240 42,240" />
                  </g>
                )}
                {(v.pattern === 'lattice-east' || v.pattern === 'marble-flute') && (
                  <g stroke={v.foilHighlight} strokeWidth="0.8">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <line key={`f-${i}`} x1={22 * i + 10} y1="16" x2={22 * i + 10} y2="364" />
                    ))}
                    <rect x="20" y="20" width="240" height="340" />
                  </g>
                )}
                {(v.pattern === 'damask' || v.pattern === 'meander' || v.pattern === 'vault') && (
                  <g stroke={v.foilHighlight} strokeWidth="0.9">
                    <rect x="16" y="16" width="248" height="348" />
                    <rect x="24" y="24" width="232" height="332" strokeDasharray="6 4" />
                    <polygon points="140,40 240,190 140,340 40,190" />
                  </g>
                )}
                {v.pattern === 'redacted' && (
                  <g fill={v.accentColor}>
                    <rect x="18" y="42" width="120" height="8" opacity="0.45" />
                    <rect x="148" y="88" width="110" height="8" opacity="0.35" />
                    <rect x="24" y="294" width="160" height="8" opacity="0.45" />
                    <rect x="110" y="324" width="144" height="6" opacity="0.35" />
                  </g>
                )}
              </svg>
            )}

            {/* Inner museum frame */}
            <div
              className={`absolute ${isCompactSize ? 'inset-2' : 'inset-3'} rounded-[4px] pointer-events-none`}
              style={{ border: `1px solid ${locked ? 'rgba(255,255,255,0.06)' : `${v.foilHighlight}38`}` }}
            />

            {/* Top Edition Header */}
            <div
              className={`relative z-10 flex items-center justify-between font-mono-archival tracking-[0.14em] ${
                isCompactSize ? 'text-[7.5px]' : 'text-[9.5px]'
              }`}
            >
              <span className="truncate pr-1" style={{ color: locked ? '#787064' : v.foilHighlight }}>
                {locked ? 'UNDISCOVERED' : v.badgeText}
              </span>
              <span className="shrink-0 px-1.5 py-0.5 rounded bg-black/55 border border-white/15 text-[#ede5d6]">
                {pack.cardsPerPack}张
              </span>
            </div>

            {/* Center Medallion & Name */}
            <div className="relative z-10 flex flex-col items-center my-auto">
              <div className={`relative ${isCompactSize ? 'w-16 h-16' : 'w-32 h-32'} flex items-center justify-center`}>
                {!locked && (
                  <div
                    className="absolute inset-0 rounded-full blur-2xl opacity-32"
                    style={{ backgroundColor: v.accentColor }}
                  />
                )}
                <svg
                  viewBox="0 0 128 128"
                  className={`${isCompactSize ? 'w-16 h-16' : 'w-32 h-32'} drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]`}
                >
                  {renderEmblem()}
                </svg>
              </div>

              <div className={`${isCompactSize ? 'mt-1.5' : 'mt-3'} text-center px-1`}>
                {!isCompactSize && (
                  <div
                    className="font-display text-[10.5px] tracking-[0.3em] uppercase opacity-75"
                    style={{ color: locked ? '#6e675c' : v.foilHighlight }}
                  >
                    {locked ? 'SEALED ARCHIVE' : 'HUMANITY'}
                  </div>
                )}
                <h2
                  className={`${
                    isCompactSize ? 'text-xs' : 'text-xl sm:text-2xl'
                  } font-bold tracking-[0.06em] text-[#f8f1e4] mt-0.5 drop-shadow line-clamp-2`}
                >
                  {locked ? '未知神秘卡包' : pack.name}
                </h2>
                {!isCompactSize && (
                  <div
                    className="font-editorial italic text-xs tracking-[0.12em] mt-0.5"
                    style={{ color: locked ? '#7a7266' : `${v.foilHighlight}cc` }}
                  >
                    {locked ? '???' : pack.englishName}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Pack Specs */}
            <div
              className={`relative z-10 ${
                isCompactSize ? 'pt-1.5' : 'pt-3'
              } border-t border-white/12 flex flex-col items-center gap-1.5`}
            >
              {!isCompactSize && !locked && (
                <div className="flex items-center gap-1.5 text-[9px] font-mono-archival">
                  <span
                    className="px-2 py-0.5 rounded-[3px] border"
                    style={{
                      color: v.foilHighlight,
                      borderColor: `${v.foilHighlight}55`,
                      backgroundColor: 'rgba(0,0,0,0.52)',
                    }}
                  >
                    {v.tierLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded-[3px] bg-black/50 border border-white/12 text-[#d6cebf]">
                    每包 {pack.cardsPerPack} 张
                  </span>
                </div>
              )}
              <p
                className={`${
                  isCompactSize ? 'text-[9px] line-clamp-1' : 'text-[11px]'
                } text-[#c7beae]/85 text-center leading-tight`}
              >
                {locked ? pack.obtainHint : pack.tagline}
              </p>
            </div>

            {/* Material-specific physical shader layers */}
            {renderMaterialOverlay()}
            <div className="absolute inset-0 pack-pillow-highlight pointer-events-none z-20" />
            {!locked && <div className="absolute inset-0 pack-foil-sheen pointer-events-none z-20" />}
          </div>

          {/* ================= BOTTOM SEAL ================= */}
          {isRigidBox ? (
            <div
              className={`relative z-20 ${isCompactSize ? 'h-[14px]' : 'h-[22px]'} w-full rounded-b-[6px]`}
              style={{
                background: locked ? '#121319' : v.foilPrimary,
                borderBottom: `2px solid ${locked ? 'rgba(255,255,255,0.08)' : `${v.foilHighlight}70`}`,
              }}
            />
          ) : (
            <div
              className={`relative z-20 ${isCompactSize ? 'h-[14px]' : 'h-[22px]'} w-full foil-crimp-bottom`}
              style={{
                backgroundColor: locked ? '#121319' : v.foilPrimary,
                borderTop: `1px solid ${locked ? 'rgba(255,255,255,0.06)' : `${v.foilHighlight}2b`}`,
              }}
            />
          )}
        </div>
      </div>

      {/* Primary Action CTA below interactive pack */}
      {!displayOnly && (
        <div className="mt-7 flex items-center gap-3 flex-wrap justify-center">
          <button
            type="button"
            onClick={triggerQuickRip}
            disabled={!canAfford || isTearing || tornOff}
            className="px-6 py-2.5 rounded-full text-sm font-medium tracking-[0.14em] transition-all border disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            style={{
              background: canAfford
                ? ownedQty > 0
                  ? 'linear-gradient(135deg, rgba(93,245,216,0.22), rgba(78,163,148,0.12))'
                  : 'linear-gradient(135deg, rgba(201,164,92,0.24), rgba(201,164,92,0.08))'
                : 'rgba(255,255,255,0.04)',
              borderColor: canAfford
                ? ownedQty > 0
                  ? 'rgba(93,245,216,0.68)'
                  : 'rgba(201,164,92,0.68)'
                : 'rgba(255,255,255,0.12)',
              color: canAfford ? '#f7ecd6' : '#7d7569',
              boxShadow: canAfford ? '0 8px 24px rgba(0,0,0,0.5)' : 'none',
            }}
          >
            {isTearing
              ? '正在拆封…'
              : priceLabel
                ? priceLabel
                : canAfford
                  ? `拆封此包 · ${pack.cost === 0 ? '库存开启' : `${pack.cost} 星尘币`}`
                  : '星尘币不足 · 可免费领取津贴'}
          </button>
        </div>
      )}
    </div>
  );
};
