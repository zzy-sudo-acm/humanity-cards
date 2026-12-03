import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../engine/soundEngine';
import type { PackDefinition, Rarity, SpecialEventType } from '../types/game';

export type TearDirection = 'ltr' | 'rtl';

export interface TearStatusSnapshot {
  progress: number;
  direction: TearDirection | null;
  tornOff: boolean;
  isTearing: boolean;
}

interface TactilePack3DProps {
  pack: PackDefinition;
  size?: 'sm' | 'md';
  displayOnly?: boolean;
  locked?: boolean;
  reducedMotion?: boolean;
  leakRarity?: Rarity;
  leakEvent?: SpecialEventType | null;
  /** Increment to cleanly reseal an opened pack (great for tear testing) */
  resetKey?: number;
  /** Optional programmatic demo rip trigger (left-to-right or right-to-left) */
  demoRipCommand?: { id: number; direction: TearDirection } | null;
  onTearStateChange?: (state: TearStatusSnapshot) => void;
  onTearComplete?: (direction: TearDirection) => void;
  onClickDisplay?: () => void;
}

const OPENING_STYLE_GLOW: Record<PackDefinition['visual']['openingStyle'], string> = {
  'standard-gold': '#f5c95c',
  'prismatic-wave': '#56dcf5',
  'gilded-flare': '#ffda6b',
  'ancient-seal': '#e69852',
  'anomaly-breach': '#3de8c9',
  'singularity-collapse': '#b685ff',
};

const RARITY_LEAK_COLORS: Record<Rarity, string> = {
  N: '#d9ceb8',
  R: '#58b4d6',
  SR: '#a878f5',
  SSR: '#f5be4f',
  UR: '#ffda6b',
  EX: '#3de8c9',
};

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [30, 30, 40];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function isLightHex(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.57;
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp(r * factor);
  const ng = clamp(g * factor);
  const nb = clamp(b * factor);
  return `rgb(${nr}, ${ng}, ${nb})`;
}

/**
 * Tactile 3D Collectible Booster Pack with TRUE Bidirectional Progressive Foil Tearing:
 * - Pull Left -> Right: ONLY the left side splits & curls upward around the live hinge while the right side stays 100% flat & sealed!
 * - Pull Right -> Left: ONLY the right side splits & curls upward around the live hinge while the left side stays 100% flat & sealed!
 * - Supports 8 physical packaging materials & auto-contrast ink for bright light-mode gallery display.
 */
export const TactilePack3D: React.FC<TactilePack3DProps> = ({
  pack,
  size = 'md',
  displayOnly = false,
  locked = false,
  reducedMotion = false,
  leakRarity = 'UR',
  leakEvent = null,
  resetKey = 0,
  demoRipCommand = null,
  onTearStateChange,
  onTearComplete,
  onClickDisplay,
}) => {
  const packRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [tearProgress, setTearProgress] = useState(0);
  const [tearDir, setTearDir] = useState<TearDirection | null>(null);
  const [isTearing, setIsTearing] = useState(false);
  const [tornOff, setTornOff] = useState(false);

  const tearMetaRef = useRef({
    active: false,
    startX: 0,
    travelWidth: 210,
    direction: null as TearDirection | null,
    progress: 0,
    lastCrinkleAt: 0,
    completed: false,
  });

  const cancelRunningAnim = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  // Notify parent whenever tear state changes
  useEffect(() => {
    onTearStateChange?.({
      progress: tearProgress,
      direction: tearDir,
      tornOff,
      isTearing,
    });
  }, [tearProgress, tearDir, tornOff, isTearing, onTearStateChange]);

  // Reset seal cleanly on pack switch or resetKey increment
  useEffect(() => {
    cancelRunningAnim();
    tearMetaRef.current.active = false;
    tearMetaRef.current.direction = null;
    tearMetaRef.current.progress = 0;
    tearMetaRef.current.completed = false;
    setTearProgress(0);
    setTearDir(null);
    setIsTearing(false);
    setTornOff(false);
  }, [pack.id, resetKey, cancelRunningAnim]);

  useEffect(() => cancelRunningAnim, [cancelRunningAnim]);

  const finishTear = useCallback(
    (dir: TearDirection) => {
      if (tearMetaRef.current.completed) return;
      cancelRunningAnim();
      tearMetaRef.current.completed = true;
      tearMetaRef.current.active = false;
      tearMetaRef.current.direction = dir;
      tearMetaRef.current.progress = 1;
      setTearDir(dir);
      setTearProgress(1);
      setTornOff(true);
      setIsTearing(false);
      soundEngine.playPackBurst(
        pack.visual.openingStyle === 'anomaly-breach' ||
          pack.visual.openingStyle === 'singularity-collapse'
          ? 'EX'
          : leakRarity
      );
      onTearComplete?.(dir);
    },
    [cancelRunningAnim, leakRarity, onTearComplete, pack.visual.openingStyle]
  );

  // Animate tear from current progress to target (either snap-finish or snap-reseal or demo rip)
  const animateTearTo = useCallback(
    (from: number, to: number, dir: TearDirection, durationMs: number, completeAtEnd: boolean) => {
      cancelRunningAnim();
      const startTime = performance.now();
      tearMetaRef.current.direction = dir;
      setTearDir(dir);
      setIsTearing(completeAtEnd);

      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        // Smooth ease-out-cubic
        const eased = 1 - Math.pow(1 - t, 3);
        const val = from + (to - from) * eased;
        tearMetaRef.current.progress = val;
        setTearProgress(val);

        if (completeAtEnd && val > 0.08 && now - tearMetaRef.current.lastCrinkleAt > 85) {
          tearMetaRef.current.lastCrinkleAt = now;
          soundEngine.playTearCrinkle(val);
        }

        if (t < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          if (completeAtEnd) {
            finishTear(dir);
          } else {
            tearMetaRef.current.direction = null;
            tearMetaRef.current.progress = 0;
            setTearDir(null);
            setTearProgress(0);
            setIsTearing(false);
          }
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [cancelRunningAnim, finishTear]
  );

  // Handle programmatic demo rip button from parent inspector
  const lastDemoIdRef = useRef<number>(0);
  useEffect(() => {
    if (!demoRipCommand || demoRipCommand.id === lastDemoIdRef.current) return;
    lastDemoIdRef.current = demoRipCommand.id;
    if (displayOnly) return;
    // Reset first then smoothly tear in requested direction
    tearMetaRef.current.completed = false;
    tearMetaRef.current.active = false;
    setTornOff(false);
    setTilt({ rx: 0, ry: 0 });
    if (reducedMotion) {
      finishTear(demoRipCommand.direction);
    } else {
      animateTearTo(0, 0.96, demoRipCommand.direction, 680, true);
    }
  }, [demoRipCommand, displayOnly, reducedMotion, finishTear, animateTearTo]);

  const handleStripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (displayOnly || tearMetaRef.current.completed) return;
    e.stopPropagation();
    cancelRunningAnim();

    const rect = stripRef.current?.getBoundingClientRect();
    const width = rect ? rect.width : 280;

    tearMetaRef.current.active = true;
    tearMetaRef.current.startX = e.clientX;
    tearMetaRef.current.travelWidth = Math.max(150, width * 0.76);
    tearMetaRef.current.direction = null;
    tearMetaRef.current.progress = 0;

    setTilt({ rx: 0, ry: 0 });
    setIsTearing(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
  };

  const handleStripPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (displayOnly || !tearMetaRef.current.active || tearMetaRef.current.completed) return;
    const dx = e.clientX - tearMetaRef.current.startX;

    // Lock direction on first deliberate horizontal motion; allow flipping if back near 0
    if (!tearMetaRef.current.direction || tearMetaRef.current.progress < 0.03) {
      if (Math.abs(dx) >= 4) {
        const detected: TearDirection = dx > 0 ? 'ltr' : 'rtl';
        tearMetaRef.current.direction = detected;
        setTearDir(detected);
      }
    }

    const dir = tearMetaRef.current.direction;
    if (!dir) return;

    const directionalDist = dir === 'ltr' ? Math.max(0, dx) : Math.max(0, -dx);
    const prog = Math.min(1, directionalDist / tearMetaRef.current.travelWidth);
    tearMetaRef.current.progress = prog;
    setTearProgress(prog);

    const now = performance.now();
    if (prog > 0.04 && now - tearMetaRef.current.lastCrinkleAt > 72) {
      tearMetaRef.current.lastCrinkleAt = now;
      soundEngine.playTearCrinkle(prog);
    }

    if (prog >= 0.88) {
      finishTear(dir);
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
      const p = tearMetaRef.current.progress;
      const dir = tearMetaRef.current.direction ?? 'ltr';
      if (p >= 0.56) {
        animateTearTo(p, 0.98, dir, 220, true);
      } else if (p > 0.01) {
        animateTearTo(p, 0, dir, 210, false);
      } else {
        setTearProgress(0);
        setTearDir(null);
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
    setTilt({ rx: -ny * 14, ry: nx * 18 });
  };

  const handlePackMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const v = pack.visual;
  const isRigidBox = v.material === 'velvet-box' || v.material === 'singularity-void';
  const isCompactSize = size === 'sm';
  const isLightPack = !locked && isLightHex(v.foilPrimary);

  // Adaptive museum typography colors for light vs dark pack foil
  const titleInk = locked ? '#7a7265' : isLightPack ? '#1d1711' : '#fbf5e9';
  const subtitleInk = locked ? '#6e6659' : isLightPack ? '#4f3f2c' : `${v.foilHighlight}dc`;
  const taglineInk = locked ? '#7d7569' : isLightPack ? '#3d3327' : 'rgba(235, 226, 210, 0.88)';
  const badgeBg = isLightPack ? 'rgba(255, 252, 244, 0.72)' : 'rgba(8, 10, 14, 0.52)';
  const badgeBorder = isLightPack ? `${v.foilHighlight}55` : 'rgba(255, 255, 255, 0.16)';
  const badgeTextColor = isLightPack ? '#2b2217' : '#f0e7d8';
  const emblemStroke = locked ? '#70685c' : isLightPack ? v.foilHighlight : v.foilHighlight;

  const leakColor =
    leakEvent === 'god_pack'
      ? '#ffd86b'
      : leakEvent === 'spacetime_rift' || leakEvent === 'archive_leak'
        ? '#3de8c9'
        : OPENING_STYLE_GLOW[v.openingStyle] || RARITY_LEAK_COLORS[leakRarity];

  const renderEmblem = () => {
    const color = emblemStroke;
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
          <g stroke={color} fill="none" strokeWidth="1.6">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.38" strokeDasharray="3 4" />
            <polygon points="64,18 104,42 104,86 64,110 24,86 24,42" fill={`${color}1a`} />
            <polygon points="64,18 96,76 32,76" strokeOpacity="0.85" />
            <polygon points="64,110 96,52 32,52" strokeOpacity="0.52" />
            <circle cx="64" cy="64" r="5" fill={color} />
          </g>
        );
      case 'prism':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.34" />
            <ellipse cx="64" cy="64" rx="44" ry="18" strokeOpacity="0.62" />
            <ellipse cx="64" cy="64" rx="44" ry="18" transform="rotate(60 64 64)" strokeOpacity="0.62" />
            <polygon points="64,26 94,86 34,86" fill={`${color}20`} strokeWidth="1.9" />
            <circle cx="64" cy="64" r="5" fill={color} />
          </g>
        );
      case 'quill':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.38" />
            <circle cx="64" cy="64" r="36" strokeOpacity="0.6" strokeDasharray="2 3" />
            <path d="M 38 92 C 50 64, 70 42, 96 26 C 86 52, 72 72, 46 88 Z" fill={`${color}26`} />
            <line x1="34" y1="98" x2="92" y2="30" strokeWidth="1.8" />
          </g>
        );
      case 'stele':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.35" />
            <path d="M 40 98 L 38 42 C 38 28, 52 24, 64 24 C 76 24, 90 28, 90 42 L 88 98 Z" fill={`${color}1c`} />
            <line x1="46" y1="48" x2="82" y2="48" strokeOpacity="0.72" />
            <line x1="46" y1="66" x2="82" y2="66" strokeOpacity="0.72" />
            <line x1="46" y1="84" x2="82" y2="84" strokeOpacity="0.72" />
          </g>
        );
      case 'glitch':
        return (
          <g stroke={color} fill="none" strokeWidth="1.7">
            <rect x="26" y="28" width="76" height="72" strokeOpacity="0.65" />
            <path d="M 34 64 L 50 64 L 56 44 L 66 84 L 74 56 L 82 68 L 94 68" />
            <text x="64" y="92" fill={v.accentColor} fontSize="11" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
              404 // EX
            </text>
          </g>
        );
      case 'mystery':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <circle cx="64" cy="64" r="44" strokeDasharray="4 4" strokeOpacity="0.72" />
            <circle cx="64" cy="64" r="30" fill={`${color}18`} />
            <text x="64" y="76" fill={color} fontSize="34" fontFamily="Cinzel, serif" textAnchor="middle" fontWeight="700">
              ?
            </text>
          </g>
        );
      case 'crown':
        return (
          <g stroke={color} fill="none" strokeWidth="1.7">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.38" />
            <path d="M 30 82 L 38 44 L 54 62 L 64 36 L 74 62 L 90 44 L 98 82 Z" fill={`${color}26`} />
            <line x1="30" y1="88" x2="98" y2="88" strokeWidth="2.1" />
            <circle cx="64" cy="30" r="3.5" fill={color} />
          </g>
        );
      case 'scroll-seal':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <circle cx="64" cy="64" r="42" strokeOpacity="0.44" />
            <circle cx="64" cy="64" r="28" fill={`${v.accentColor}d8`} stroke={v.accentColor} strokeWidth="2" />
            <polygon points="64,44 69,59 84,64 69,69 64,84 59,69 44,64 59,59" fill="#fdf6e4" stroke="none" />
          </g>
        );
      case 'globe-east':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <rect x="30" y="30" width="68" height="68" rx="4" fill={`${v.accentColor}24`} strokeWidth="1.8" />
            <rect x="38" y="38" width="52" height="52" strokeOpacity="0.65" strokeDasharray="3 3" />
            <circle cx="64" cy="64" r="18" strokeWidth="1.7" />
            <line x1="64" y1="30" x2="64" y2="98" strokeOpacity="0.55" />
            <line x1="30" y1="64" x2="98" y2="64" strokeOpacity="0.55" />
          </g>
        );
      case 'laurel':
        return (
          <g stroke={color} fill="none" strokeWidth="1.65">
            <circle cx="64" cy="64" r="44" strokeOpacity="0.35" />
            <path d="M 46 94 C 28 74, 30 42, 54 28" strokeWidth="1.9" />
            <path d="M 82 94 C 100 74, 98 42, 74 28" strokeWidth="1.9" />
            <polygon points="64,36 74,56 94,58 78,72 82,92 64,82 46,92 50,72 34,58 54,56" fill={`${color}22`} />
          </g>
        );
      case 'rocket':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.34" strokeDasharray="4 4" />
            <circle cx="44" cy="84" r="16" fill={`${color}1c`} />
            <circle cx="88" cy="40" r="10" fill={`${color}28`} />
            <path d="M 52 72 C 62 50, 74 42, 82 40" strokeWidth="1.8" strokeDasharray="4 3" />
            <polygon points="74,40 84,38 78,48" fill={color} />
          </g>
        );
      case 'gold-bar':
        return (
          <g stroke={color} fill="none" strokeWidth="1.75">
            <polygon points="34,42 94,42 104,86 24,86" fill={`${color}1e`} />
            <polygon points="42,50 86,50 93,78 35,78" strokeOpacity="0.72" />
            <text x="64" y="70" fill={color} fontSize="16" fontFamily="Cinzel, serif" textAnchor="middle" fontWeight="700">
              24K
            </text>
          </g>
        );
      case 'singularity':
        return (
          <g stroke={color} fill="none" strokeWidth="1.6">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.45" strokeDasharray="3 5" />
            <ellipse cx="64" cy="64" rx="50" ry="16" stroke={v.accentColor} strokeWidth="1.8" transform="rotate(-18 64 64)" />
            <ellipse cx="64" cy="64" rx="44" ry="12" stroke={color} strokeOpacity="0.72" transform="rotate(24 64 64)" />
            <circle cx="64" cy="64" r="18" fill="#06050c" stroke={color} strokeWidth="2.2" />
            <circle cx="64" cy="64" r="5" fill={v.accentColor} stroke="none" />
          </g>
        );
      case 'compass':
      default:
        return (
          <g stroke={color} fill="none" strokeWidth="1.5">
            <circle cx="64" cy="64" r="46" strokeOpacity="0.42" />
            <circle cx="64" cy="64" r="36" strokeOpacity="0.72" strokeDasharray="3 3" />
            <polygon points="64,16 71,56 112,64 71,72 64,112 57,72 16,64 57,56" fill={`${color}22`} />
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
            <div className="absolute top-0 inset-x-0 h-2.5 pack-mat-hazard-404 pointer-events-none z-20 opacity-90" />
            <div className="absolute bottom-0 inset-x-0 h-2.5 pack-mat-hazard-404 pointer-events-none z-20 opacity-90" />
          </>
        );
      default:
        return null;
    }
  };

  // Shared top-strip artwork renderer (used by BOTH the sealed layer and the curling peeled-flap layer!)
  const renderStripArtwork = (isFlapLayer: boolean) => {
    const crimpHeight = isCompactSize ? 'h-[12px]' : 'h-[22px]';
    const trackHeight = isCompactSize ? 'h-[16px] px-2' : 'h-[32px] px-3';
    const stripTextColor = locked ? '#6e675c' : isLightPack ? '#2d2214' : v.foilHighlight;

    return (
      <div className="w-full h-full flex flex-col">
        {isRigidBox ? (
          <div
            className={`${crimpHeight} w-full rounded-t-[6px]`}
            style={{
              background: locked
                ? '#2d2a26'
                : `linear-gradient(180deg, ${v.foilHighlight}55 0%, ${v.foilSecondary} 100%)`,
              borderTop: `1.5px solid ${locked ? 'rgba(255,255,255,0.16)' : v.foilHighlight}`,
              borderLeft: `1px solid ${locked ? 'rgba(255,255,255,0.1)' : `${v.foilHighlight}66`}`,
              borderRight: `1px solid ${locked ? 'rgba(255,255,255,0.1)' : `${v.foilHighlight}66`}`,
            }}
          />
        ) : (
          <div
            className={`${crimpHeight} w-full foil-crimp-top`}
            style={{
              backgroundColor: locked ? '#2d2a26' : v.foilSecondary,
              borderBottom: `1px solid ${isLightPack ? 'rgba(68, 52, 30, 0.2)' : `${v.foilHighlight}35`}`,
            }}
          />
        )}

        <div
          className={`relative ${trackHeight} w-full flex items-center justify-between overflow-hidden`}
          style={{
            background: locked
              ? '#24211e'
              : `linear-gradient(180deg, ${v.foilSecondary} 0%, ${v.foilPrimary} 100%)`,
            borderBottom: `1.5px dashed ${
              isFlapLayer
                ? '#ffffffcc'
                : isLightPack
                  ? 'rgba(72, 54, 28, 0.48)'
                  : `${v.foilHighlight}8c`
            }`,
            boxShadow: isFlapLayer
              ? 'inset 0 -3px 8px rgba(0,0,0,0.32), inset 0 1px 0 rgba(255,255,255,0.45)'
              : 'inset 0 1px 0 rgba(255,255,255,0.28)',
          }}
        >
          {/* Left & Right subtle physical tear notches on full-size interactive packs */}
          {!isCompactSize && !isRigidBox && (
            <>
              <span
                className="absolute left-0 bottom-0 w-0 h-0 pointer-events-none"
                style={{
                  borderTop: '5px solid transparent',
                  borderBottom: '5px solid transparent',
                  borderLeft: '6px solid rgba(0,0,0,0.45)',
                }}
              />
              <span
                className="absolute right-0 bottom-0 w-0 h-0 pointer-events-none"
                style={{
                  borderTop: '5px solid transparent',
                  borderBottom: '5px solid transparent',
                  borderRight: '6px solid rgba(0,0,0,0.45)',
                }}
              />
            </>
          )}

          {/* Extra specular bend glint when flap lifts toward overhead light */}
          {isFlapLayer && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  tearDir === 'ltr'
                    ? 'linear-gradient(108deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 55%, rgba(0,0,0,0.22) 100%)'
                    : 'linear-gradient(252deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 55%, rgba(0,0,0,0.22) 100%)',
              }}
            />
          )}

          {/* Center / side tear prompt */}
          {isCompactSize ? (
            <>
              <span
                className="relative z-10 font-mono-archival text-[7.5px] tracking-[0.12em] uppercase font-semibold truncate"
                style={{ color: stripTextColor }}
              >
                {v.tierLabel}
              </span>
              <span
                className="relative z-10 font-mono-archival text-[7px] opacity-70"
                style={{ color: stripTextColor }}
              >
                {v.serialCode}
              </span>
            </>
          ) : (
            <div className="relative z-10 w-full flex items-center justify-between gap-1 font-mono-archival text-[9px] tracking-[0.1em] uppercase">
              <span
                className="inline-flex items-center gap-0.5 font-semibold"
                style={{ color: stripTextColor }}
              >
                <span className="opacity-80">{isRigidBox ? '✦' : '✂'}</span>
                <span>{isRigidBox ? '右滑' : '右撕'}</span>
                <span className="opacity-80">→</span>
              </span>

              <span
                className="px-2 py-0.5 rounded-full text-[9px] font-bold"
                style={{
                  color: stripTextColor,
                  backgroundColor: isLightPack ? 'rgba(255,255,255,0.48)' : 'rgba(0,0,0,0.36)',
                  border: `1px solid ${isLightPack ? 'rgba(60,44,20,0.22)' : 'rgba(255,255,255,0.18)'}`,
                }}
              >
                {isTearing && tearProgress > 0.02
                  ? `${tearDir === 'rtl' ? '← ' : ''}${Math.round(tearProgress * 100)}%${tearDir === 'ltr' ? ' →' : ''}`
                  : v.serialCode}
              </span>

              <span
                className="inline-flex items-center gap-0.5 font-semibold"
                style={{ color: stripTextColor }}
              >
                <span className="opacity-80">←</span>
                <span>{isRigidBox ? '左滑' : '左撕'}</span>
                <span className="opacity-80">{isRigidBox ? '✦' : '✂'}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Size classes tuned for sm (gallery) and md (inspector & tear studio)
  const containerDims = isCompactSize
    ? 'w-[174px] h-[256px]'
    : pack.cardsPerPack >= 7
      ? 'w-[288px] sm:w-[306px] h-[440px] sm:h-[464px]'
      : pack.cardsPerPack <= 3
        ? 'w-[258px] sm:w-[272px] h-[406px] sm:h-[426px]'
        : 'w-[274px] sm:w-[292px] h-[428px] sm:h-[452px]';

  const stripHeightClass = isCompactSize ? 'h-[28px]' : 'h-[54px]';
  const bodyHeight = isCompactSize
    ? 'h-[214px]'
    : pack.cardsPerPack >= 7
      ? 'h-[364px] sm:h-[388px]'
      : pack.cardsPerPack <= 3
        ? 'h-[330px] sm:h-[350px]'
        : 'h-[352px] sm:h-[376px]';

  // Compute exact progressive split geometry!
  const p = tearProgress;
  const pct = p * 100;
  const activeDir: TearDirection = tearDir ?? 'ltr';
  const isActivelySplit = !displayOnly && !tornOff && p > 0.005;

  // Sealed segment clip: hides ONLY the torn portion, keeping the untouched side 100% FLAT & CLOSED
  const sealedClipPath = isActivelySplit
    ? activeDir === 'ltr'
      ? `inset(0 0 0 ${pct}%)`
      : `inset(0 ${pct}% 0 0)`
    : undefined;

  // Peeled flap clip: shows ONLY the torn portion, hinged at the exact live tear seam!
  const flapClipPath =
    activeDir === 'ltr'
      ? `inset(0 ${100 - pct}% 0 0)`
      : `inset(0 0 0 ${100 - pct}%)`;

  const flapTransformOrigin =
    activeDir === 'ltr' ? `${pct}% 100%` : `${100 - pct}% 100%`;

  // Sign check:
  // - LTR (left side torn, pivot at right-bottom of torn flap): POSITIVE clockwise deg lifts LEFT side UP!
  // - RTL (right side torn, pivot at left-bottom of torn flap): NEGATIVE counter-clockwise deg lifts RIGHT side UP!
  const peelAngleDeg = (9 + p * 20) * (activeDir === 'ltr' ? 1 : -1);
  const flapTransform = `translateY(${-p * 3}px) rotate(${peelAngleDeg}deg)`;

  // Detached flyaway animation when fully torn
  const flyawayTransform =
    activeDir === 'ltr'
      ? 'translateX(76px) translateY(-76px) rotate(32deg) scale(0.88)'
      : 'translateX(-76px) translateY(-76px) rotate(-32deg) scale(0.88)';

  const bodyGradientEnd = isLightPack
    ? shadeHex(v.foilPrimary, 0.84)
    : shadeHex(v.foilPrimary, 0.56);

  return (
    <div
      className={`relative flex flex-col items-center select-none ${displayOnly ? 'cursor-pointer' : ''}`}
      onClick={displayOnly ? () => onClickDisplay?.() : undefined}
    >
      {/* Warm realistic contact shadow on sunlit gallery tabletop */}
      <div
        className={`absolute ${isCompactSize ? '-bottom-3 w-36 h-5 blur-md' : '-bottom-6 w-64 h-8 blur-xl'} rounded-full pointer-events-none transition-all duration-300`}
        style={{
          background:
            isTearing || tornOff
              ? `radial-gradient(ellipse, ${leakColor}66 0%, rgba(56, 44, 28, 0.24) 55%, transparent 78%)`
              : 'radial-gradient(ellipse, rgba(46, 36, 22, 0.32) 0%, rgba(46, 36, 22, 0.1) 55%, transparent 78%)',
          transform: `scale(${tornOff ? 1.18 : 1})`,
        }}
      />

      {/* Pack-specific Opening Burst Ring on complete tear */}
      {tornOff && !reducedMotion && !displayOnly && (
        <div className="absolute -top-6 inset-x-0 flex items-center justify-center pointer-events-none z-50">
          <div
            className="w-36 h-36 rounded-full animate-burst-expand"
            style={{
              background: `radial-gradient(circle, #ffffff 0%, ${leakColor} 45%, transparent 72%)`,
            }}
          />
        </div>
      )}

      {/* NOTE: No overflow-hidden here so torn foil flap curls freely above the top edge! */}
      <div
        ref={packRef}
        onMouseMove={handlePackMouseMove}
        onMouseLeave={handlePackMouseLeave}
        className={`relative ${containerDims} ${!isTearing && !tornOff && !displayOnly ? 'animate-float-idle' : ''}`}
        style={{
          perspective: '1150px',
          ['--pack-ry' as string]: `${tilt.ry}deg`,
        }}
      >
        <div
          className="relative w-full h-full transition-transform duration-150 ease-out"
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tornOff ? 1.03 : 1})`,
            transformStyle: 'preserve-3d',
          }}
        >
          {/* ================= PEEKING GOLDEN CARD EDGE (Revealed after complete tear!) ================= */}
          {!displayOnly && (
            <div
              className="absolute left-[9%] right-[9%] top-[34px] h-[38px] rounded-t-[10px] z-10 pointer-events-none transition-all duration-500 ease-out overflow-hidden"
              style={{
                opacity: tornOff ? 1 : 0,
                transform: tornOff ? 'translateY(-18px)' : 'translateY(22px)',
                background:
                  'linear-gradient(118deg, #8b5f18 0%, #f0ca69 24%, #fff6d2 46%, #c68e28 66%, #f8db84 88%, #8b5f18 100%)',
                boxShadow: tornOff
                  ? `0 -6px 24px ${leakColor}99, 0 2px 8px rgba(0,0,0,0.35)`
                  : 'none',
                border: '1.5px solid rgba(255, 246, 206, 0.9)',
              }}
            >
              <div className="absolute inset-x-3 top-2 flex items-center justify-between text-[8px] font-mono-archival tracking-[0.18em] text-[#4e3207] font-bold">
                <span>HUMANITY · CARD READY</span>
                <span>✦ UR FOIL</span>
              </div>
            </div>
          )}

          {/* ================= TOP TEARABLE STRIP ASSEMBLY (2-LAYER PROGRESSIVE SPLIT!) ================= */}
          <div
            ref={stripRef}
            data-testid="pack-tear-strip"
            onPointerDown={handleStripPointerDown}
            onPointerMove={handleStripPointerMove}
            onPointerUp={handleStripPointerUp}
            onPointerCancel={handleStripPointerUp}
            className={`relative z-30 w-full ${stripHeightClass} ${
              displayOnly ? 'cursor-pointer' : tornOff ? 'pointer-events-none' : 'cursor-ew-resize'
            }`}
            style={{
              touchAction: displayOnly ? 'auto' : 'none',
            }}
            title={displayOnly ? pack.name : '按住顶部封条，向左或向右滑动撕开卡包'}
          >
            {/* A. Exposed Open Mouth & Light Slit — STRICTLY inside the torn span! */}
            {!displayOnly && (isActivelySplit || tornOff) && (
              <div
                data-testid="pack-tear-slit"
                className="absolute bottom-[-5px] h-[14px] z-20 pointer-events-none flex items-center"
                style={{
                  left: tornOff || activeDir === 'ltr' ? '0%' : undefined,
                  right: !tornOff && activeDir === 'rtl' ? '0%' : undefined,
                  width: tornOff ? '100%' : `${Math.max(4, pct)}%`,
                }}
              >
                {/* Dark recessed interior foil lip */}
                <div
                  className="w-full h-[9px] rounded-[2px]"
                  style={{
                    background:
                      'linear-gradient(180deg, #1b1610 0%, #3a2f22 48%, #15100b 100%)',
                    boxShadow: `0 0 18px ${leakColor}, 0 0 36px ${leakColor}aa`,
                  }}
                />
                {/* Intense white-hot energy slit strictly along torn region */}
                <div
                  className="absolute inset-x-0 h-[3px] rounded-full bg-white"
                  style={{
                    boxShadow: `0 0 12px #ffffff, 0 0 22px ${leakColor}`,
                  }}
                />
              </div>
            )}

            {/* B. Live Tear-Point Spark right on the moving hinge! */}
            {isActivelySplit && (
              <div
                data-testid="pack-tear-hinge-spark"
                className="absolute bottom-[-6px] w-4 h-4 -translate-x-1/2 pointer-events-none z-40 rounded-full"
                style={{
                  left: activeDir === 'ltr' ? `${pct}%` : `${100 - pct}%`,
                  background: `radial-gradient(circle, #ffffff 0%, ${leakColor} 52%, transparent 78%)`,
                  boxShadow: `0 0 16px #ffffff, 0 0 28px ${leakColor}`,
                }}
              />
            )}

            {/* C. SEALED STRIP LAYER — Untouched side stays 100% FLAT & SEALED SHUT! */}
            {!tornOff && (
              <div
                data-testid="pack-strip-sealed"
                className="absolute inset-0 z-30 pointer-events-none"
                style={{
                  clipPath: sealedClipPath,
                  WebkitClipPath: sealedClipPath,
                  transform: 'none',
                }}
              >
                {renderStripArtwork(false)}
              </div>
            )}

            {/* D. PEELED FLAP LAYER — ONLY the pulled side lifts & curls upward around live hinge! */}
            {isActivelySplit && (
              <div
                data-testid="pack-strip-peeled"
                className="absolute inset-0 z-35 pointer-events-none"
                style={{
                  clipPath: flapClipPath,
                  WebkitClipPath: flapClipPath,
                  transformOrigin: flapTransformOrigin,
                  transform: flapTransform,
                  filter: 'drop-shadow(0 8px 10px rgba(24, 18, 10, 0.34))',
                }}
              >
                {renderStripArtwork(true)}
              </div>
            )}

            {/* E. DETACHED FLYAWAY STRIP — Smoothly flies off in pull direction once fully torn */}
            {tornOff && (
              <div
                data-testid="pack-strip-flyaway"
                className="absolute inset-0 z-40 pointer-events-none transition-all duration-400 ease-out"
                style={{
                  transform: flyawayTransform,
                  opacity: 0,
                }}
              >
                {renderStripArtwork(true)}
              </div>
            )}
          </div>

          {/* ================= MAIN PACK BODY ================= */}
          <div
            className={`relative z-20 w-full ${bodyHeight} overflow-hidden flex flex-col justify-between ${
              isCompactSize ? 'p-3' : 'p-5'
            } linen-paper-grain`}
            style={{
              background: locked
                ? 'linear-gradient(158deg, #2a2722 0%, #1b1916 100%)'
                : `linear-gradient(160deg, ${v.foilSecondary} 0%, ${v.foilPrimary} 58%, ${bodyGradientEnd} 100%)`,
              boxShadow: locked
                ? '0 10px 22px rgba(42,32,20,0.28), inset 0 0 0 1px rgba(255,255,255,0.08)'
                : isRigidBox
                  ? `0 22px 44px rgba(42, 32, 20, 0.34), inset 0 0 0 2px ${v.foilHighlight}66, inset 0 0 24px ${v.accentColor}22`
                  : isLightPack
                    ? `0 18px 34px rgba(56, 42, 24, 0.22), inset 0 0 0 1px rgba(94, 72, 38, 0.28), inset 0 10px 24px rgba(255, 255, 255, 0.45)`
                    : `0 20px 38px rgba(34, 26, 16, 0.34), inset 0 0 0 1px ${v.foilHighlight}40, inset 0 10px 22px rgba(255, 255, 255, 0.08)`,
            }}
          >
            {/* Open top lip metallic shadow once torn */}
            {tornOff && !displayOnly && (
              <div
                className="absolute top-0 inset-x-0 h-2.5 z-30 pointer-events-none"
                style={{
                  background: `linear-gradient(180deg, rgba(0,0,0,0.5) 0%, ${leakColor}44 55%, transparent 100%)`,
                }}
              />
            )}

            {/* Background geometric pattern */}
            {!locked && (
              <svg
                className={`absolute inset-0 w-full h-full pointer-events-none ${isLightPack ? 'opacity-[0.18]' : 'opacity-[0.14]'}`}
                viewBox="0 0 280 380"
                fill="none"
                preserveAspectRatio="xMidYMid slice"
              >
                {v.pattern === 'blueprint' && (
                  <g stroke={emblemStroke} strokeWidth="0.75">
                    {Array.from({ length: 14 }).map((_, i) => (
                      <line key={`h-${i}`} x1="0" y1={i * 28} x2="280" y2={i * 28} />
                    ))}
                    {Array.from({ length: 10 }).map((_, i) => (
                      <line key={`v-${i}`} x1={i * 28} y1="0" x2={i * 28} y2="380" />
                    ))}
                  </g>
                )}
                {(v.pattern === 'meridian' || v.pattern === 'singularity-rings') && (
                  <g stroke={emblemStroke} strokeWidth="0.85">
                    <circle cx="140" cy="185" r="125" />
                    <circle cx="140" cy="185" r="95" strokeDasharray="4 4" />
                    <ellipse cx="140" cy="185" rx="125" ry="44" />
                    <ellipse cx="140" cy="185" rx="44" ry="125" />
                  </g>
                )}
                {v.pattern === 'orbital' && (
                  <g stroke={emblemStroke} strokeWidth="0.9">
                    <ellipse cx="140" cy="185" rx="128" ry="48" transform="rotate(-24 140 185)" />
                    <ellipse cx="140" cy="185" rx="128" ry="48" transform="rotate(24 140 185)" />
                    <circle cx="140" cy="185" r="82" strokeDasharray="3 6" />
                  </g>
                )}
                {v.pattern === 'prism-rays' && (
                  <g stroke={emblemStroke} strokeWidth="0.9">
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
                  <g stroke={emblemStroke} strokeWidth="0.85">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <line key={`f-${i}`} x1={22 * i + 10} y1="16" x2={22 * i + 10} y2="364" />
                    ))}
                    <rect x="20" y="20" width="240" height="340" />
                  </g>
                )}
                {(v.pattern === 'damask' || v.pattern === 'meander' || v.pattern === 'vault') && (
                  <g stroke={emblemStroke} strokeWidth="0.9">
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

            {/* Inner archival frame */}
            <div
              className={`absolute ${isCompactSize ? 'inset-2' : 'inset-3'} rounded-[4px] pointer-events-none`}
              style={{
                border: `1px solid ${
                  locked
                    ? 'rgba(255,255,255,0.08)'
                    : isLightPack
                      ? `${v.foilHighlight}45`
                      : `${v.foilHighlight}42`
                }`,
              }}
            />

            {/* Top Edition Header */}
            <div
              className={`relative z-10 flex items-center justify-between font-mono-archival tracking-[0.12em] ${
                isCompactSize ? 'text-[7.5px]' : 'text-[9.5px]'
              }`}
            >
              <span className="truncate pr-1 font-semibold" style={{ color: subtitleInk }}>
                {locked ? 'UNDISCOVERED' : v.badgeText}
              </span>
              <span
                className="shrink-0 px-1.5 py-0.5 rounded font-bold"
                style={{
                  backgroundColor: badgeBg,
                  border: `1px solid ${badgeBorder}`,
                  color: badgeTextColor,
                }}
              >
                {pack.cardsPerPack}张
              </span>
            </div>

            {/* Center Emblem & Pack Title */}
            <div className="relative z-10 flex flex-col items-center my-auto">
              <div className={`relative ${isCompactSize ? 'w-16 h-16' : 'w-32 h-32'} flex items-center justify-center`}>
                {!locked && (
                  <div
                    className={`absolute inset-0 rounded-full blur-2xl ${isLightPack ? 'opacity-22' : 'opacity-34'}`}
                    style={{ backgroundColor: v.accentColor }}
                  />
                )}
                <svg
                  viewBox="0 0 128 128"
                  className={`${isCompactSize ? 'w-16 h-16' : 'w-32 h-32'}`}
                  style={{
                    filter: isLightPack
                      ? 'drop-shadow(0 3px 6px rgba(42, 30, 14, 0.18))'
                      : 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.7))',
                  }}
                >
                  {renderEmblem()}
                </svg>
              </div>

              <div className={`${isCompactSize ? 'mt-1.5' : 'mt-3'} text-center px-1`}>
                {!isCompactSize && (
                  <div
                    className="font-display text-[10px] tracking-[0.28em] uppercase font-semibold"
                    style={{ color: subtitleInk }}
                  >
                    {locked ? 'SEALED ARCHIVE' : 'HUMANITY · CHARACTERS'}
                  </div>
                )}
                <h2
                  className={`${
                    isCompactSize ? 'text-[12.5px] leading-snug' : 'text-xl sm:text-2xl leading-tight'
                  } font-bold tracking-[0.04em] mt-0.5 line-clamp-2`}
                  style={{
                    color: titleInk,
                    textShadow: isLightPack
                      ? '0 1px 0 rgba(255,255,255,0.5)'
                      : '0 2px 8px rgba(0,0,0,0.55)',
                  }}
                >
                  {locked ? '未知神秘卡包' : pack.name}
                </h2>
                {!isCompactSize && (
                  <div
                    className="font-editorial italic text-xs tracking-[0.12em] mt-0.5"
                    style={{ color: subtitleInk }}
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
              } flex flex-col items-center gap-1.5`}
              style={{
                borderTop: `1px solid ${isLightPack ? 'rgba(66, 48, 22, 0.18)' : 'rgba(255, 255, 255, 0.14)'}`,
              }}
            >
              {!isCompactSize && !locked && (
                <div className="flex items-center gap-1.5 text-[9px] font-mono-archival">
                  <span
                    className="px-2 py-0.5 rounded-[3px] font-semibold"
                    style={{
                      color: isLightPack ? '#2c2012' : v.foilHighlight,
                      border: `1px solid ${isLightPack ? `${v.foilHighlight}66` : `${v.foilHighlight}55`}`,
                      backgroundColor: badgeBg,
                    }}
                  >
                    {v.tierLabel}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-[3px] font-semibold"
                    style={{
                      backgroundColor: badgeBg,
                      border: `1px solid ${badgeBorder}`,
                      color: badgeTextColor,
                    }}
                  >
                    每包 {pack.cardsPerPack} 位人物
                  </span>
                </div>
              )}
              <p
                className={`${
                  isCompactSize ? 'text-[9px] line-clamp-1' : 'text-[11px]'
                } text-center leading-tight font-medium`}
                style={{ color: taglineInk }}
              >
                {locked ? pack.obtainHint : pack.tagline}
              </p>
            </div>

            {/* Material-specific physical shader layers */}
            {renderMaterialOverlay()}
            <div
              className={`absolute inset-0 pointer-events-none z-20 ${
                isLightPack ? 'pack-pillow-highlight-light' : 'pack-pillow-highlight'
              }`}
            />
            {!locked && (
              <div
                className={`absolute inset-0 pointer-events-none z-20 ${
                  isLightPack ? 'pack-foil-sheen-light' : 'pack-foil-sheen'
                }`}
              />
            )}
          </div>

          {/* ================= BOTTOM SEAL ================= */}
          {isRigidBox ? (
            <div
              className={`relative z-20 ${isCompactSize ? 'h-[14px]' : 'h-[22px]'} w-full rounded-b-[6px]`}
              style={{
                background: locked ? '#1f1c18' : bodyGradientEnd,
                borderBottom: `2px solid ${locked ? 'rgba(255,255,255,0.1)' : `${v.foilHighlight}80`}`,
              }}
            />
          ) : (
            <div
              className={`relative z-20 ${isCompactSize ? 'h-[14px]' : 'h-[22px]'} w-full foil-crimp-bottom`}
              style={{
                backgroundColor: locked ? '#1f1c18' : v.foilPrimary,
                borderTop: `1px solid ${isLightPack ? 'rgba(66,48,22,0.18)' : `${v.foilHighlight}2b`}`,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
