import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../engine/soundEngine';
import type { PackDefinition, Rarity, SpecialEventType } from '../types/game';
import { PackEmblem3D } from './PackEmblem3D';

export type TearDirection = 'ltr' | 'rtl';

export type PackShimmerArchetype =
  | 'singularity-mythic'
  | 'prism-holo'
  | 'bullion-gold'
  | 'anomaly-glitch'
  | 'starlight-foil'
  | 'tactile-matte';

export interface PackShimmerMeta {
  archetype: PackShimmerArchetype;
  badgeLabel: string | null;
  badgeColor: string;
}

export function getPackShimmerMeta(pack: PackDefinition): PackShimmerMeta {
  if (pack.id === 'mystery-singularity') {
    return {
      archetype: 'singularity-mythic',
      badgeLabel: '✦ 奇点幻彩全息',
      badgeColor: '#0f7e6e',
    };
  }
  if (pack.id === 'mystery-uncatalogued') {
    return {
      archetype: 'starlight-foil',
      badgeLabel: '✦ 暗银神秘流光',
      badgeColor: '#664ca8',
    };
  }
  if (
    pack.visual.material === 'prismatic-holo' ||
    pack.id === 'craft-holo-prism' ||
    pack.id === 'level-silver-astrolabe' ||
    pack.id === 'level-prism-chronicle'
  ) {
    return {
      archetype: 'prism-holo',
      badgeLabel: '✦ 棱镜全息闪',
      badgeColor: '#1a7599',
    };
  }
  if (
    pack.visual.material === 'brushed-gold' ||
    pack.id === 'tier-prestige-ssr' ||
    pack.id === 'omni-deluxe'
  ) {
    return {
      archetype: 'bullion-gold',
      badgeLabel: '✦ 鎏金流光闪',
      badgeColor: '#a86e14',
    };
  }
  if (pack.visual.material === 'static-bag-404') {
    return {
      archetype: 'anomaly-glitch',
      badgeLabel: '✦ 霓虹故障闪',
      badgeColor: '#b33460',
    };
  }
  if (
    pack.id === 'domain-math-science' ||
    pack.id === 'era-quantum-space' ||
    pack.id === 'ach-solvay-folio' ||
    pack.id === 'ach-relic-vault'
  ) {
    return {
      archetype: 'starlight-foil',
      badgeLabel: '✦ 星辉微闪',
      badgeColor: '#4c5f8a',
    };
  }
  return {
    archetype: 'tactile-matte',
    badgeLabel: null,
    badgeColor: '#7a6f5f',
  };
}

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
  canTear?: boolean;
  reducedMotion?: boolean;
  leakRarity?: Rarity;
  leakEvent?: SpecialEventType | null;
  resetKey?: number;
  demoRipCommand?: { id: number; direction: TearDirection } | null;
  /** Hide built-in mini peeking edge when parent renders a full sliding card emerging from pack */
  hidePeekingEdge?: boolean;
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

/** 4-point twinkling diamond star SVG floating in true 3D front space */
const TwinkleStar: React.FC<{
  className?: string;
  color?: string;
  size?: number;
  delay?: string;
  z?: number;
}> = ({ className = '', color = '#fffbe6', size = 14, delay = '0s', z = 0 }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={`pack-star-glint pointer-events-none ${className}`}
    style={{
      animationDelay: delay,
      transform: z ? `translateZ(${z}px)` : undefined,
      filter: `drop-shadow(0 0 6px ${color})`,
    }}
  >
    <path
      d="M12 0 L14.4 9.6 L24 12 L14.4 14.4 L12 24 L9.6 14.4 L0 12 L9.6 9.6 Z"
      fill={color}
    />
  </svg>
);

/**
 * Tactile 3D Collectible Booster Pack with TRUE preserve-3d Architecture:
 * - Unclipped multi-plane Z-depth (pack pouch Z=0 -> embossed frame Z=14 -> extruded emblem Z=12..56 -> floating stars Z=54!)
 * - Real 3D side-thickness box/pouch walls visible on tilt!
 * - Dramatic auto-orbit 3D showcase sway in Inspector Modal + ±26° live hover parallax
 * - 5-tier card-grade automatic + tilt-reactive holographic shimmers
 * - TRUE Bidirectional Progressive Foil Tearing (left-to-right OR right-to-left)
 */
export const TactilePack3D: React.FC<TactilePack3DProps> = ({
  pack,
  size = 'md',
  displayOnly = false,
  locked = false,
  canTear = true,
  reducedMotion = false,
  leakRarity = 'UR',
  leakEvent = null,
  resetKey = 0,
  demoRipCommand = null,
  hidePeekingEdge = false,
  onTearStateChange,
  onTearComplete,
  onClickDisplay,
}) => {
  const packRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  // Subtle poised gallery angle even at rest in miniature thumbnails so 3D extrusion walls pop immediately!
  const restingTilt = size === 'sm' ? { rx: 3.5, ry: -7.5 } : { rx: 0, ry: 0 };
  const [isHovered, setIsHovered] = useState(false);
  const [tilt, setTilt] = useState(restingTilt);
  const [pointerOptical, setPointerOptical] = useState({ px: 42, py: 38, hyp: 0.36 });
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

  useEffect(() => {
    onTearStateChange?.({
      progress: tearProgress,
      direction: tearDir,
      tornOff,
      isTearing,
    });
  }, [tearProgress, tearDir, tornOff, isTearing, onTearStateChange]);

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

  const animateTearTo = useCallback(
    (from: number, to: number, dir: TearDirection, durationMs: number, completeAtEnd: boolean) => {
      cancelRunningAnim();
      const startTime = performance.now();
      tearMetaRef.current.direction = dir;
      setTearDir(dir);
      setIsTearing(completeAtEnd);

      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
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

  const lastDemoIdRef = useRef<number>(0);
  useEffect(() => {
    if (!demoRipCommand || demoRipCommand.id === lastDemoIdRef.current) return;
    lastDemoIdRef.current = demoRipCommand.id;
    if (displayOnly || !canTear) return;
    tearMetaRef.current.completed = false;
    tearMetaRef.current.active = false;
    setTornOff(false);
    setTilt({ rx: 0, ry: 0 });
    if (reducedMotion) {
      finishTear(demoRipCommand.direction);
    } else {
      animateTearTo(0, 0.96, demoRipCommand.direction, 680, true);
    }
  }, [demoRipCommand, displayOnly, canTear, reducedMotion, finishTear, animateTearTo]);

  const handleStripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (displayOnly || !canTear || tearMetaRef.current.completed) return;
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
      // ignore
    }
  };

  const handleStripPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (displayOnly || !tearMetaRef.current.active || tearMetaRef.current.completed) return;
    const dx = e.clientX - tearMetaRef.current.startX;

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
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const nx = relX - 0.5;
    const ny = relY - 0.5;
    const hyp = Math.min(1, Math.hypot(nx * 2, ny * 2));
    setIsHovered(true);
    // Bold tactile tilt range so 3D extrusion thickness & box walls show off vividly!
    setTilt({ rx: -ny * 24, ry: nx * 30 });
    setPointerOptical({ px: relX * 100, py: relY * 100, hyp });
  };

  const handlePackMouseLeave = () => {
    setIsHovered(false);
    setTilt(restingTilt);
    setPointerOptical({ px: 42, py: 38, hyp: 0.36 });
  };

  const v = pack.visual;
  const isRigidBox = v.material === 'velvet-box' || v.material === 'singularity-void' || v.material === 'brushed-gold';
  const isCompactSize = size === 'sm';
  const isLightPack = !locked && isLightHex(v.foilPrimary);
  const shimmerMeta = getPackShimmerMeta(pack);
  const shimmerArchetype = locked ? 'tactile-matte' : shimmerMeta.archetype;

  const sweepDelay = `${((pack.catalogOrder * 0.65) % 4.5).toFixed(2)}s`;

  // Physical 3D wall thickness (px)
  const wallDepthPx = isCompactSize ? (isRigidBox ? 11 : 7) : isRigidBox ? 20 : 12;

  const titleInk = locked ? '#7a7265' : isLightPack ? '#1d1711' : '#fbf5e9';
  const subtitleInk = locked ? '#6e6659' : isLightPack ? '#4f3f2c' : `${v.foilHighlight}dc`;
  const taglineInk = locked ? '#7d7569' : isLightPack ? '#3d3327' : 'rgba(235, 226, 210, 0.88)';
  const badgeBg = isLightPack ? 'rgba(255, 252, 244, 0.78)' : 'rgba(8, 10, 14, 0.58)';
  const badgeBorder = isLightPack ? `${v.foilHighlight}55` : 'rgba(255, 255, 255, 0.18)';
  const badgeTextColor = isLightPack ? '#2b2217' : '#f0e7d8';
  const emblemStroke = locked ? '#70685c' : v.foilHighlight;

  const leakColor =
    leakEvent === 'god_pack'
      ? '#ffd86b'
      : leakEvent === 'spacetime_rift' || leakEvent === 'archive_leak'
        ? '#3de8c9'
        : OPENING_STYLE_GLOW[v.openingStyle] || RARITY_LEAK_COLORS[leakRarity];

  const renderMaterialOverlay = () => {
    if (locked) return null;
    switch (v.material) {
      case 'prismatic-holo':
        return <div className="absolute inset-0 pack-mat-prismatic pointer-events-none z-10" />;
      case 'brushed-gold':
        return <div className="absolute inset-0 pack-mat-brushed-gold pointer-events-none z-10" />;
      case 'singularity-void':
        return <div className="absolute inset-0 pack-mat-singularity pointer-events-none z-10" />;
      case 'kraft-vellum':
        return <div className="absolute inset-0 pack-mat-vellum pointer-events-none z-10" />;
      case 'marble-stone':
        return <div className="absolute inset-0 pack-mat-marble pointer-events-none z-10" />;
      case 'static-bag-404':
        return (
          <>
            <div className="absolute top-0 inset-x-0 h-2.5 pack-mat-hazard-404 pointer-events-none z-10 opacity-90" />
            <div className="absolute bottom-0 inset-x-0 h-2.5 pack-mat-hazard-404 pointer-events-none z-10 opacity-90" />
          </>
        );
      default:
        return null;
    }
  };

  /** Surface-clipped shimmer diffraction & sweep beams (lives inside overflow-hidden surface plane at Z=0) */
  const renderSurfaceShimmerLayers = () => {
    if (locked || shimmerArchetype === 'tactile-matte') return null;

    switch (shimmerArchetype) {
      case 'prism-holo':
        return (
          <>
            <div
              className={`absolute inset-0 pointer-events-none z-10 ${
                isLightPack ? 'pack-shimmer-prism-grating-light' : 'pack-shimmer-prism-grating'
              }`}
            />
            {!reducedMotion && (
              <div
                className={`${
                  isLightPack ? 'pack-shimmer-prism-beam-light' : 'pack-shimmer-prism-beam'
                } pointer-events-none z-10`}
                style={{ animationDelay: sweepDelay }}
              />
            )}
            <div className="absolute inset-0 pack-sparkle-dust pointer-events-none z-10" />
            {!isLightPack && <div className="absolute inset-0 pack-specular-edge-glint pointer-events-none z-10" />}
          </>
        );

      case 'bullion-gold':
        return (
          <>
            <div className="absolute inset-0 pack-shimmer-gold-glaze pointer-events-none z-10" />
            {!reducedMotion && (
              <div
                className="pack-shimmer-gold-beam pointer-events-none z-10"
                style={{ animationDelay: sweepDelay }}
              />
            )}
            <div className="absolute inset-0 pack-sparkle-dust pointer-events-none z-10 opacity-90" />
            <div className="absolute inset-0 pack-specular-edge-glint pointer-events-none z-10 opacity-70" />
          </>
        );

      case 'starlight-foil':
        return (
          <>
            {!reducedMotion && (
              <div
                className="pack-shimmer-starlight-beam pointer-events-none z-10"
                style={{ animationDelay: sweepDelay }}
              />
            )}
            <div className="absolute inset-0 pack-specular-edge-glint pointer-events-none z-10 opacity-60" />
          </>
        );

      case 'anomaly-glitch':
        return (
          <>
            <div className="absolute inset-0 pack-shimmer-anomaly-oil pointer-events-none z-10" />
            {!reducedMotion && (
              <div
                className="pack-shimmer-anomaly-scan pointer-events-none z-10"
                style={{ animationDelay: sweepDelay }}
              />
            )}
          </>
        );

      case 'singularity-mythic':
        return (
          <>
            <div className="absolute inset-0 pack-shimmer-singularity-aura pointer-events-none z-10" />
            {!reducedMotion && (
              <div
                className="pack-shimmer-prism-beam pointer-events-none z-10"
                style={{ animationDelay: sweepDelay }}
              />
            )}
            <div className="absolute inset-0 pack-sparkle-dust pointer-events-none z-10" />
            <div className="absolute inset-0 pack-specular-edge-glint pointer-events-none z-10" />
          </>
        );

      default:
        return null;
    }
  };

  /** True 3D Floating Diamond Starbursts hovering IN FRONT of the sculpted emblem (Z=30..56px)! */
  const renderFloating3DStars = () => {
    if (locked || reducedMotion || shimmerArchetype === 'tactile-matte') return null;

    const starSm = isCompactSize ? 10 : 16;
    const starMd = isCompactSize ? 14 : 22;
    const zFloat = isCompactSize ? 30 : 54;

    switch (shimmerArchetype) {
      case 'prism-holo':
        return (
          <>
            <TwinkleStar className="absolute top-[19%] left-[12%] z-30" color="#ffffff" size={starMd} delay={sweepDelay} z={zFloat} />
            <TwinkleStar className="absolute top-[28%] right-[11%] z-30" color={isLightPack ? '#0e8fb8' : '#9ef4ff'} size={starSm} delay="1.2s" z={zFloat - 6} />
            <TwinkleStar className="absolute bottom-[28%] left-[14%] z-30" color={isLightPack ? '#8450d6' : '#e8c2ff'} size={starSm} delay="2.1s" z={zFloat - 4} />
            <TwinkleStar className="absolute bottom-[23%] right-[14%] z-30" color={isLightPack ? '#d48d1c' : '#fff4c4'} size={starMd} delay="0.6s" z={zFloat} />
          </>
        );

      case 'bullion-gold':
        return (
          <>
            <TwinkleStar className="absolute top-[18%] right-[13%] z-30" color="#fffbe0" size={starMd} delay={sweepDelay} z={zFloat} />
            <TwinkleStar className="absolute top-[40%] left-[10%] z-30" color="#ffe082" size={starSm} delay="1.5s" z={zFloat - 6} />
            <TwinkleStar className="absolute bottom-[25%] right-[13%] z-30" color="#fff9d6" size={starMd} delay="2.4s" z={zFloat} />
          </>
        );

      case 'starlight-foil':
        return (
          <>
            <TwinkleStar className="absolute top-[22%] right-[14%] z-30" color="#eef8ff" size={starSm} delay={sweepDelay} z={zFloat - 6} />
            <TwinkleStar className="absolute bottom-[28%] left-[13%] z-30" color="#ffe8a8" size={starSm} delay="1.9s" z={zFloat - 6} />
          </>
        );

      case 'anomaly-glitch':
        return (
          <>
            <TwinkleStar className="absolute top-[22%] left-[13%] z-30" color="#5df5d8" size={starSm} delay={sweepDelay} z={zFloat} />
            <TwinkleStar className="absolute bottom-[25%] right-[12%] z-30" color="#ff6198" size={starMd} delay="1.1s" z={zFloat} />
          </>
        );

      case 'singularity-mythic':
        return (
          <>
            <TwinkleStar className="absolute top-[16%] left-[11%] z-30" color="#7ffce8" size={starMd} delay={sweepDelay} z={zFloat + 4} />
            <TwinkleStar className="absolute top-[23%] right-[10%] z-30" color="#ffd86b" size={starMd} delay="0.9s" z={zFloat + 4} />
            <TwinkleStar className="absolute top-[50%] left-[8%] z-30" color="#d4b3ff" size={starSm} delay="1.7s" z={zFloat} />
            <TwinkleStar className="absolute bottom-[25%] right-[12%] z-30" color="#ffffff" size={starMd} delay="2.2s" z={zFloat + 4} />
            <TwinkleStar className="absolute bottom-[21%] left-[19%] z-30" color="#ff85b3" size={starSm} delay="0.4s" z={zFloat} />
          </>
        );

      default:
        return null;
    }
  };

  // Shared top-strip artwork renderer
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

  const p = tearProgress;
  const pct = p * 100;
  const activeDir: TearDirection = tearDir ?? 'ltr';
  const isActivelySplit = !displayOnly && !tornOff && p > 0.005;

  const sealedClipPath = isActivelySplit
    ? activeDir === 'ltr'
      ? `inset(0 0 0 ${pct}%)`
      : `inset(0 ${pct}% 0 0)`
    : undefined;

  const flapClipPath =
    activeDir === 'ltr'
      ? `inset(0 ${100 - pct}% 0 0)`
      : `inset(0 0 0 ${100 - pct}%)`;

  const flapTransformOrigin =
    activeDir === 'ltr' ? `${pct}% 100%` : `${100 - pct}% 100%`;

  const peelAngleDeg = (9 + p * 20) * (activeDir === 'ltr' ? 1 : -1);
  const flapTransform = `translateY(${-p * 3}px) rotate(${peelAngleDeg}deg)`;

  const flyawayTransform =
    activeDir === 'ltr'
      ? 'translateX(76px) translateY(-76px) rotate(32deg) scale(0.88)'
      : 'translateX(-76px) translateY(-76px) rotate(-32deg) scale(0.88)';

  const bodyGradientEnd = isLightPack
    ? shadeHex(v.foilPrimary, 0.84)
    : shadeHex(v.foilPrimary, 0.54);

  const wallDark = shadeHex(v.foilPrimary, isLightPack ? 0.62 : 0.38);
  const wallDeep = shadeHex(v.foilPrimary, isLightPack ? 0.45 : 0.24);

  // Use dramatic automatic 3D orbit sway in Inspector Modal when idle & sealed so 3D extrusion shines immediately!
  const shouldAutoOrbit = !displayOnly && !isHovered && !isTearing && !tornOff && !reducedMotion;

  return (
    <div
      className={`relative flex flex-col items-center select-none ${displayOnly ? 'cursor-pointer' : ''}`}
      onClick={displayOnly ? () => onClickDisplay?.() : undefined}
    >
      {/* Realistic grounded contact shadow on sunlit gallery tabletop */}
      <div
        className={`absolute ${isCompactSize ? '-bottom-3.5 w-40 h-5 blur-md' : '-bottom-7 w-72 h-9 blur-xl'} rounded-full pointer-events-none transition-all duration-300`}
        style={{
          background:
            isTearing || tornOff
              ? `radial-gradient(ellipse, ${leakColor}66 0%, rgba(56, 44, 28, 0.24) 55%, transparent 78%)`
              : shimmerArchetype === 'singularity-mythic'
                ? 'radial-gradient(ellipse, rgba(124, 96, 232, 0.4) 0%, rgba(46, 36, 22, 0.18) 55%, transparent 78%)'
                : 'radial-gradient(ellipse, rgba(46, 36, 22, 0.38) 0%, rgba(46, 36, 22, 0.12) 55%, transparent 78%)',
          transform: `translateX(${-tilt.ry * 0.45}px) scale(${tornOff ? 1.18 : 1})`,
        }}
      />

      {/* Opening Burst Flash Ring */}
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

      {/* Tighter 920px perspective amplifies real 3D Z-extrusion pop-out dramatically! */}
      <div
        ref={packRef}
        onMouseMove={handlePackMouseMove}
        onMouseLeave={handlePackMouseLeave}
        className={`relative ${containerDims}`}
        style={{
          perspective: isCompactSize ? '780px' : '940px',
          ['--pack-ry' as string]: `${tilt.ry}deg`,
          ['--pack-px' as string]: `${pointerOptical.px.toFixed(1)}%`,
          ['--pack-py' as string]: `${pointerOptical.py.toFixed(1)}%`,
          ['--pack-px-num' as string]: pointerOptical.px.toFixed(1),
          ['--pack-py-num' as string]: pointerOptical.py.toFixed(1),
          ['--pack-hyp' as string]: pointerOptical.hyp.toFixed(2),
        }}
      >
        <div
          className={`relative w-full h-full ${shouldAutoOrbit ? 'pack-auto-orbit-3d' : ''}`}
          style={{
            transform: shouldAutoOrbit
              ? undefined
              : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tornOff ? 1.03 : 1})`,
            transformStyle: 'preserve-3d',
            transition: isTearing ? 'none' : 'transform 160ms ease-out',
          }}
        >
          {/* ================= PEEKING GOLDEN CARD EDGE (After full tear) ================= */}
          {!displayOnly && !hidePeekingEdge && (
            <div
              className="absolute left-[9%] right-[9%] top-[34px] h-[38px] rounded-t-[10px] z-10 pointer-events-none transition-all duration-500 ease-out overflow-hidden"
              style={{
                opacity: tornOff ? 1 : 0,
                transform: tornOff ? 'translate3d(0, -18px, -2px)' : 'translate3d(0, 22px, -2px)',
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

          {/* ================= TOP TEARABLE STRIP ASSEMBLY ================= */}
          <div
            ref={stripRef}
            data-testid="pack-tear-strip"
            onPointerDown={handleStripPointerDown}
            onPointerMove={handleStripPointerMove}
            onPointerUp={handleStripPointerUp}
            onPointerCancel={handleStripPointerUp}
            className={`relative z-40 w-full ${stripHeightClass} ${
              displayOnly ? 'cursor-pointer' : tornOff || !canTear ? 'pointer-events-none' : 'cursor-ew-resize'
            }`}
            style={{
              touchAction: displayOnly ? 'auto' : 'none',
              transform: 'translateZ(2px)',
            }}
            title={displayOnly ? pack.name : '按住顶部封条，向左或向右滑动撕开卡包'}
          >
            {/* A. Exposed Open Mouth & Light Slit — STRICTLY across torn span */}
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
                <div
                  className="w-full h-[9px] rounded-[2px]"
                  style={{
                    background:
                      'linear-gradient(180deg, #1b1610 0%, #3a2f22 48%, #15100b 100%)',
                    boxShadow: `0 0 18px ${leakColor}, 0 0 36px ${leakColor}aa`,
                  }}
                />
                <div
                  className="absolute inset-x-0 h-[3px] rounded-full bg-white"
                  style={{
                    boxShadow: `0 0 12px #ffffff, 0 0 22px ${leakColor}`,
                  }}
                />
              </div>
            )}

            {/* B. Live Tear-Point Spark right on moving hinge */}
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

            {/* C. SEALED STRIP LAYER */}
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

            {/* D. PEELED FLAP LAYER */}
            {isActivelySplit && (
              <div
                data-testid="pack-strip-peeled"
                className="absolute inset-0 z-35 pointer-events-none"
                style={{
                  clipPath: flapClipPath,
                  WebkitClipPath: flapClipPath,
                  transformOrigin: flapTransformOrigin,
                  transform: `${flapTransform} translateZ(26px)`,
                  filter: 'drop-shadow(0 8px 10px rgba(24, 18, 10, 0.34))',
                }}
              >
                {renderStripArtwork(true)}
              </div>
            )}

            {/* E. DETACHED FLYAWAY STRIP */}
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

          {/* ================= MAIN PACK BODY (UNCLIPPED preserve-3d SHELL!) ================= */}
          <div
            className={`relative z-20 w-full ${bodyHeight}`}
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* 3D PHYSICAL BOX / POUCH SIDE-THICKNESS WALLS (Visible whenever tilted!) */}
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 left-0 pointer-events-none"
              style={{
                width: `${wallDepthPx}px`,
                transformOrigin: 'left center',
                transform: 'rotateY(90deg)',
                background: `linear-gradient(180deg, ${v.foilHighlight}88 0%, ${wallDark} 28%, ${wallDeep} 100%)`,
                boxShadow: 'inset 0 0 6px rgba(0,0,0,0.45)',
              }}
            />
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 right-0 pointer-events-none"
              style={{
                width: `${wallDepthPx}px`,
                transformOrigin: 'right center',
                transform: 'rotateY(-90deg)',
                background: `linear-gradient(180deg, ${v.foilHighlight}70 0%, ${wallDark} 32%, ${wallDeep} 100%)`,
                boxShadow: 'inset 0 0 6px rgba(0,0,0,0.52)',
              }}
            />
            <div
              aria-hidden="true"
              className="absolute bottom-0 left-0 right-0 pointer-events-none"
              style={{
                height: `${wallDepthPx}px`,
                transformOrigin: 'center bottom',
                transform: 'rotateX(90deg)',
                background: `linear-gradient(90deg, ${wallDeep} 0%, ${wallDark} 50%, ${wallDeep} 100%)`,
              }}
            />

            {/* PLANE 1 (Z=0px): CLIPPED POUCH FOIL SURFACE, PATTERNS & SHIMMER BEAMS */}
            <div
              className="absolute inset-0 overflow-hidden linen-paper-grain"
              style={{
                background: locked
                  ? 'linear-gradient(158deg, #2a2722 0%, #1b1916 100%)'
                  : `linear-gradient(160deg, ${v.foilSecondary} 0%, ${v.foilPrimary} 58%, ${bodyGradientEnd} 100%)`,
                boxShadow: locked
                  ? '0 10px 22px rgba(42,32,20,0.28), inset 0 0 0 1px rgba(255,255,255,0.08)'
                  : isRigidBox
                    ? `0 24px 48px rgba(42, 32, 20, 0.38), inset 0 0 0 2px ${v.foilHighlight}7a, inset 0 0 26px ${v.accentColor}26`
                    : isLightPack
                      ? `0 20px 36px rgba(56, 42, 24, 0.26), inset 0 0 0 1px rgba(94, 72, 38, 0.32), inset 0 10px 24px rgba(255, 255, 255, 0.48)`
                      : `0 22px 42px rgba(34, 26, 16, 0.38), inset 0 0 0 1px ${v.foilHighlight}4a, inset 0 10px 22px rgba(255, 255, 255, 0.08)`,
              }}
            >
              {/* Open top lip shadow once torn */}
              {tornOff && !displayOnly && (
                <div
                  className="absolute top-0 inset-x-0 h-2.5 z-20 pointer-events-none"
                  style={{
                    background: `linear-gradient(180deg, rgba(0,0,0,0.5) 0%, ${leakColor}44 55%, transparent 100%)`,
                  }}
                />
              )}

              {/* Background engraved guilloché pattern */}
              {!locked && (
                <svg
                  className={`absolute inset-0 w-full h-full pointer-events-none ${isLightPack ? 'opacity-[0.17]' : 'opacity-[0.15]'}`}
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

              {/* Material overlays + Clipped Card-Grade Shimmer Sweeps + Pillow Specular */}
              {renderMaterialOverlay()}
              {renderSurfaceShimmerLayers()}
              <div
                className={`absolute inset-0 pointer-events-none z-10 ${
                  isLightPack ? 'pack-pillow-highlight-light' : 'pack-pillow-highlight'
                }`}
              />
              {!locked && (
                <div
                  className={`absolute inset-0 pointer-events-none z-10 ${
                    isLightPack ? 'pack-foil-sheen-light' : 'pack-foil-sheen'
                  }`}
                />
              )}
            </div>

            {/* PLANE 2 (UNCLIPPED preserve-3d FLOATING RELIEF LAYER!! Z = 8px -> 56px) */}
            <div
              className={`relative z-20 w-full h-full flex flex-col justify-between ${
                isCompactSize ? 'p-3' : 'p-5'
              }`}
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Raised 3D Embossed Frame & Corner Foil Rivets */}
              <div
                className={`absolute ${isCompactSize ? 'inset-2' : 'inset-2.5'} rounded-[5px] pointer-events-none pack-embossed-frame`}
                style={{
                  transform: `translateZ(${isCompactSize ? 6 : 12}px)`,
                  border: `1.4px solid ${
                    locked ? 'rgba(255,255,255,0.08)' : `${v.foilHighlight}66`
                  }`,
                }}
              >
                {!isCompactSize && !locked && (
                  <>
                    <span
                      className="absolute top-1 left-1 w-2 h-2 rounded-full shadow"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, #ffffff, ${v.foilHighlight} 55%, rgba(0,0,0,0.55))`,
                      }}
                    />
                    <span
                      className="absolute top-1 right-1 w-2 h-2 rounded-full shadow"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, #ffffff, ${v.foilHighlight} 55%, rgba(0,0,0,0.55))`,
                      }}
                    />
                    <span
                      className="absolute bottom-1 left-1 w-2 h-2 rounded-full shadow"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, #ffffff, ${v.foilHighlight} 55%, rgba(0,0,0,0.55))`,
                      }}
                    />
                    <span
                      className="absolute bottom-1 right-1 w-2 h-2 rounded-full shadow"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, #ffffff, ${v.foilHighlight} 55%, rgba(0,0,0,0.55))`,
                      }}
                    />
                  </>
                )}
              </div>

              {/* Floating 3D Diamond Starbursts */}
              {renderFloating3DStars()}

              {/* Top Edition Header floating cleanly in relief */}
              <div
                className={`relative z-10 flex items-center justify-between font-mono-archival tracking-[0.12em] ${
                  isCompactSize ? 'text-[7.5px]' : 'text-[9.5px] px-1.5'
                }`}
                style={{ transform: `translateZ(${isCompactSize ? 8 : 16}px)` }}
              >
                <span className="truncate pr-1 font-semibold" style={{ color: subtitleInk }}>
                  {locked ? 'UNDISCOVERED' : v.badgeText}
                </span>
                <span
                  className="shrink-0 px-1.5 py-0.5 rounded font-bold shadow-sm"
                  style={{
                    backgroundColor: badgeBg,
                    border: `1px solid ${badgeBorder}`,
                    color: badgeTextColor,
                  }}
                >
                  {pack.cardsPerPack}张
                </span>
              </div>

              {/* Center MONUMENTAL MULTI-SLICE 3D EXTRUDED EMBLEM + FLOATING TITLE */}
              <div
                className="relative z-10 flex flex-col items-center my-auto"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <PackEmblem3D
                  packId={pack.id}
                  emblem={v.emblem}
                  foilHighlight={v.foilHighlight}
                  accentColor={v.accentColor}
                  foilPrimary={v.foilPrimary}
                  isLightPack={isLightPack}
                  locked={locked}
                  compact={isCompactSize}
                  tiltRx={tilt.rx}
                  tiltRy={tilt.ry}
                />

                <div
                  className={`${isCompactSize ? 'mt-1' : 'mt-2'} text-center px-1`}
                  style={{ transform: `translateZ(${isCompactSize ? 12 : 24}px)` }}
                >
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
                      isCompactSize ? 'text-[12px] leading-snug' : 'text-xl sm:text-2xl leading-tight'
                    } font-bold tracking-[0.04em] mt-0.5 line-clamp-2`}
                    style={{
                      color: titleInk,
                      textShadow: isLightPack
                        ? '0 1px 0 rgba(255,255,255,0.75), 0 4px 8px rgba(48,32,12,0.28)'
                        : '0 4px 12px rgba(0,0,0,0.82)',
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
                  isCompactSize ? 'pt-1' : 'pt-2.5'
                } flex flex-col items-center gap-1.5`}
                style={{
                  transform: `translateZ(${isCompactSize ? 8 : 16}px)`,
                  borderTop: `1px solid ${isLightPack ? 'rgba(66, 48, 22, 0.2)' : 'rgba(255, 255, 255, 0.16)'}`,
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
                    isCompactSize ? 'text-[9px] line-clamp-1' : 'text-[11px] px-2'
                  } text-center leading-tight font-medium`}
                  style={{ color: taglineInk }}
                >
                  {locked ? pack.obtainHint : pack.tagline}
                </p>
              </div>
            </div>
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
