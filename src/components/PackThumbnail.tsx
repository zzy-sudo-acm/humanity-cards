import React from 'react';
import type { PackDefinition } from '../types/game';
import { getPackShimmerMeta } from './TactilePack3D';

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [30, 30, 40];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function isLightHex(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.57;
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * factor)));
  return `rgb(${c(r)}, ${c(g)}, ${c(b)})`;
}

function mixHex(hexA: string, hexB: string, ratio: number): string {
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const c = (a: number, b: number) => Math.max(0, Math.min(255, Math.round(a + (b - a) * ratio)));
  return `rgb(${c(r1, r2)}, ${c(g1, g2)}, ${c(b1, b2)})`;
}

const PackEmblemMiniSvg = React.memo(function PackEmblemMiniSvg({
  uid,
  emblem,
  foilHighlight,
  accentColor,
  foilPrimary,
  isLightPack,
}: {
  uid: string;
  emblem: PackDefinition['visual']['emblem'];
  foilHighlight: string;
  accentColor: string;
  foilPrimary: string;
  isLightPack: boolean;
}) {
  const bright = mixHex(foilHighlight, '#ffffff', isLightPack ? 0.52 : 0.45);
  const mid = foilHighlight;
  const shadow = shadeHex(foilHighlight, 0.44);
  const deep = shadeHex(foilHighlight, 0.22);
  const plate = isLightPack
    ? mixHex(foilPrimary, '#ffffff', 0.45)
    : shadeHex(foilPrimary, 0.56);
  const accBright = mixHex(accentColor, '#ffffff', 0.45);
  const accDeep = shadeHex(accentColor, 0.28);

  const renderShape = () => {
    switch (emblem) {
      case 'compass':
        return (
          <g>
            <circle cx="64" cy="64" r="46" fill={plate} stroke={`url(#${uid}-m)`} strokeWidth="5" />
            <polygon points="64,12 75,53 116,64 75,75 64,116 53,75 12,64 53,53" fill={`url(#${uid}-m)`} stroke={deep} strokeWidth="1.8" />
            <circle cx="64" cy="64" r="11" fill={`url(#${uid}-a)`} stroke="#ffffff" strokeWidth="1.5" />
          </g>
        );
      case 'scroll-seal':
        return (
          <g>
            <path
              d="M 64 18 C 85 16, 102 29, 106 48 C 110 67, 103 87, 88 99 C 72 111, 48 111, 32 98 C 17 85, 14 63, 21 44 C 27 26, 45 19, 64 18 Z"
              fill={`url(#${uid}-a)`}
              stroke={accDeep}
              strokeWidth="2.5"
            />
            <circle cx="64" cy="64" r="30" fill="none" stroke={accBright} strokeWidth="2.2" strokeOpacity="0.72" />
            <polygon points="64,39 70,58 89,64 70,70 64,89 58,70 39,64 58,58" fill="#fff7df" />
          </g>
        );
      case 'crown':
        return (
          <g>
            <circle cx="64" cy="64" r="46" fill={plate} stroke={`url(#${uid}-m)`} strokeWidth="4.5" />
            <path d="M 27 84 L 33 40 L 49 62 L 64 28 L 79 62 L 95 40 L 101 84 Q 64 95 27 84 Z" fill={`url(#${uid}-m)`} stroke={deep} strokeWidth="2" />
            <polygon points="64,77 70,84 64,91 58,84" fill={`url(#${uid}-a)`} stroke="#ffffff" strokeWidth="1.2" />
          </g>
        );
      case 'polyhedron':
        return (
          <g>
            <polygon points="64,14 106,39 106,87 64,112 22,87 22,39" fill={`url(#${uid}-m)`} stroke="#ffffff" strokeWidth="1.8" />
            <polygon points="64,14 45,56 83,56" fill="#ffffff" fillOpacity="0.48" />
            <polygon points="45,56 83,56 64,92" fill={`url(#${uid}-a)`} stroke="#ffffff" strokeWidth="1.8" />
            <polygon points="83,56 106,87 64,112" fill={deep} fillOpacity="0.55" />
          </g>
        );
      case 'quill':
        return (
          <g>
            <circle cx="64" cy="64" r="45" fill={plate} stroke={`url(#${uid}-m)`} strokeWidth="4.5" />
            <path d="M 33 93 C 42 64, 63 35, 102 18 C 94 50, 72 78, 39 94 Z" fill={`url(#${uid}-m)`} stroke={deep} strokeWidth="1.8" />
            <path d="M 24 104 Q 56 68 100 20" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );
      case 'stele':
        return (
          <g>
            <path d="M 35 100 L 34 40 C 34 25, 49 18, 64 18 C 79 18, 92 25, 92 40 L 90 100 Z" fill={`url(#${uid}-m)`} stroke={deep} strokeWidth="2.2" />
            <rect x="24" y="96" width="80" height="10" rx="2" fill={shadow} stroke={deep} strokeWidth="1.6" />
            <circle cx="63" cy="40" r="9" fill={`url(#${uid}-a)`} stroke="#ffffff" strokeWidth="1.4" />
            <line x1="44" y1="60" x2="82" y2="60" stroke={deep} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="44" y1="73" x2="82" y2="73" stroke={deep} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="44" y1="86" x2="72" y2="86" stroke={deep} strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );
      case 'globe-east':
        return (
          <g>
            <rect x="22" y="22" width="84" height="84" rx="5" fill={`url(#${uid}-m)`} stroke={deep} strokeWidth="2.5" />
            <rect x="33" y="33" width="62" height="62" fill={plate} stroke={deep} strokeWidth="2" />
            <circle cx="64" cy="64" r="21" fill="none" stroke={`url(#${uid}-m)`} strokeWidth="5.5" />
            <circle cx="64" cy="64" r="13" fill={`url(#${uid}-a)`} stroke="#ffffff" strokeWidth="1.4" />
          </g>
        );
      case 'laurel':
        return (
          <g>
            <circle cx="64" cy="64" r="47" fill={plate} stroke={`url(#${uid}-m)`} strokeWidth="4.8" />
            <path d="M 52 98 C 25 83, 22 44, 51 24" fill="none" stroke={`url(#${uid}-m)`} strokeWidth="7" strokeLinecap="round" />
            <path d="M 76 98 C 103 83, 106 44, 77 24" fill="none" stroke={`url(#${uid}-m)`} strokeWidth="7" strokeLinecap="round" />
            <polygon points="64,34 71,54 92,54 75,66 81,86 64,74 47,86 53,66 36,54 57,54" fill={`url(#${uid}-m)`} stroke={deep} strokeWidth="1.5" />
          </g>
        );
      case 'prism':
        return (
          <g>
            <line x1="8" y1="74" x2="48" y2="57" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
            <polygon points="75,55 120,42 120,56 79,62" fill="#ff6188" fillOpacity="0.9" />
            <polygon points="79,62 120,56 120,72 83,68" fill="#3be8b0" fillOpacity="0.92" />
            <polygon points="83,68 120,72 120,88 86,76" fill="#6b8eff" fillOpacity="0.9" />
            <polygon points="62,20 98,92 28,92" fill={`url(#${uid}-m)`} stroke="#ffffff" strokeWidth="2.5" />
          </g>
        );
      case 'rocket':
        return (
          <g>
            <circle cx="56" cy="68" r="27" fill={`url(#${uid}-a)`} stroke="#ffffff" strokeWidth="1.8" />
            <ellipse cx="64" cy="62" rx="50" ry="16" transform="rotate(-22 64 62)" fill="none" stroke={`url(#${uid}-m)`} strokeWidth="6" />
            <circle cx="96" cy="34" r="10" fill={`url(#${uid}-m)`} stroke={deep} strokeWidth="1.6" />
          </g>
        );
      case 'gold-bar':
        return (
          <g>
            <polygon points="26,38 102,38 112,92 16,92" fill={`url(#${uid}-m)`} stroke={deep} strokeWidth="2.4" />
            <polygon points="36,48 92,48 100,82 28,82" fill={bright} stroke="#ffffff" strokeWidth="1.8" />
            <text x="64" y="71" fill={deep} fontSize="20" fontFamily="Cinzel, serif" textAnchor="middle" fontWeight="900">
              24K
            </text>
          </g>
        );
      case 'glitch':
        return (
          <g>
            <polygon points="64,18 102,40 102,84 64,106 26,84 26,40" fill="none" stroke="#ff4f8b" strokeWidth="3.5" transform="translate(-4 -3)" />
            <polygon points="64,18 102,40 102,84 64,106 26,84 26,40" fill="#1b1434" stroke="#5df5d8" strokeWidth="3" />
            <path d="M 24 64 L 46 64 L 54 42 L 65 86 L 76 52 L 85 68 L 104 68" fill="none" stroke="#7ffce8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'mystery':
        return (
          <g>
            <circle cx="64" cy="64" r="44" fill={plate} stroke={`url(#${uid}-m)`} strokeWidth="5" />
            <circle cx="64" cy="64" r="29" fill="#0b0c14" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.65" />
            <text x="64" y="80" fill={`url(#${uid}-m)`} fontSize="46" fontFamily="Cinzel, serif" textAnchor="middle" fontWeight="900">
              ?
            </text>
          </g>
        );
      case 'singularity':
      default:
        return (
          <g>
            <ellipse cx="64" cy="64" rx="52" ry="17" transform="rotate(-16 64 64)" fill="none" stroke={`url(#${uid}-a)`} strokeWidth="8" />
            <circle cx="64" cy="64" r="22" fill="#04030a" stroke="#7ffce8" strokeWidth="3.2" />
            <path d="M 114 55 A 52 17 -16 0 1 14 73" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 128 128"
      aria-hidden="true"
      className="w-full h-full overflow-visible"
      style={{
        filter: isLightPack
          ? 'drop-shadow(0 2px 3px rgba(42, 28, 10, 0.34))'
          : 'drop-shadow(0 3px 6px rgba(0, 0, 0, 0.65))',
      }}
    >
      <defs>
        <linearGradient id={`${uid}-m`} x1="10%" y1="6%" x2="90%" y2="94%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="30%" stopColor={bright} />
          <stop offset="65%" stopColor={mid} />
          <stop offset="100%" stopColor={shadow} />
        </linearGradient>
        <linearGradient id={`${uid}-a`} x1="12%" y1="10%" x2="88%" y2="90%">
          <stop offset="0%" stopColor={accBright} />
          <stop offset="55%" stopColor={accentColor} />
          <stop offset="100%" stopColor={accDeep} />
        </linearGradient>
      </defs>
      {renderShape()}
    </svg>
  );
});

const PackPatternMiniSvg = React.memo(function PackPatternMiniSvg({
  pattern,
  stroke,
  accentColor,
  isLightPack,
}: {
  pattern: PackDefinition['visual']['pattern'];
  stroke: string;
  accentColor: string;
  isLightPack: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 140"
      aria-hidden="true"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className={`absolute inset-0 w-full h-full pointer-events-none ${isLightPack ? 'opacity-[0.22]' : 'opacity-[0.2]'}`}
    >
      {pattern === 'blueprint' && (
        <g stroke={stroke} strokeWidth="0.7">
          {[20, 40, 60, 80, 100, 120].map((y) => (
            <line key={`h-${y}`} x1="0" y1={y} x2="100" y2={y} />
          ))}
          {[20, 40, 60, 80].map((x) => (
            <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="140" />
          ))}
        </g>
      )}
      {(pattern === 'meridian' || pattern === 'singularity-rings') && (
        <g stroke={stroke} strokeWidth="0.9">
          <circle cx="50" cy="70" r="44" />
          <circle cx="50" cy="70" r="32" strokeDasharray="3 3" />
          <ellipse cx="50" cy="70" rx="44" ry="16" />
        </g>
      )}
      {pattern === 'orbital' && (
        <g stroke={stroke} strokeWidth="0.9">
          <ellipse cx="50" cy="70" rx="46" ry="18" transform="rotate(-24 50 70)" />
          <ellipse cx="50" cy="70" rx="46" ry="18" transform="rotate(24 50 70)" />
        </g>
      )}
      {pattern === 'prism-rays' && (
        <g stroke={stroke} strokeWidth="0.85">
          <polygon points="50,18 86,94 14,94" />
          <line x1="50" y1="68" x2="96" y2="48" />
          <line x1="50" y1="68" x2="96" y2="68" />
          <line x1="50" y1="68" x2="96" y2="88" />
        </g>
      )}
      {(pattern === 'lattice-east' || pattern === 'marble-flute') && (
        <g stroke={stroke} strokeWidth="0.85">
          {[14, 28, 42, 56, 70, 84].map((x) => (
            <line key={x} x1={x} y1="8" x2={x} y2="132" />
          ))}
          <rect x="8" y="8" width="84" height="124" />
        </g>
      )}
      {(pattern === 'damask' || pattern === 'meander' || pattern === 'vault') && (
        <g stroke={stroke} strokeWidth="0.9">
          <rect x="8" y="8" width="84" height="124" />
          <polygon points="50,16 86,70 50,124 14,70" />
        </g>
      )}
      {pattern === 'redacted' && (
        <g fill={accentColor}>
          <rect x="10" y="18" width="44" height="5" opacity="0.5" />
          <rect x="50" y="38" width="38" height="5" opacity="0.4" />
          <rect x="12" y="106" width="58" height="5" opacity="0.5" />
        </g>
      )}
    </svg>
  );
});

export interface PackThumbnailProps {
  pack: PackDefinition;
  quantity?: number;
  size?: 'sm' | 'md';
  selected?: boolean;
  isNew?: boolean;
  reducedMotion?: boolean;
}

/**
 * Lightweight, zero-WebGL tactile miniature renderer for all 25 collectible packs.
 * Reuses each pack's exact material texture, foil crimp/rigid-box silhouette, engraved
 * guilloché pattern, metallic rim, and sculpted emblem — plus physical stacking for qty >= 2.
 */
export const PackThumbnail = React.memo(function PackThumbnail({
  pack,
  quantity = 1,
  size = 'md',
  selected = false,
  isNew = false,
  reducedMotion = false,
}: PackThumbnailProps) {
  const v = pack.visual;
  const isRigidBox =
    v.material === 'velvet-box' ||
    v.material === 'singularity-void' ||
    v.material === 'brushed-gold';
  const isLightPack = isLightHex(v.foilPrimary);
  const bodyEnd = isLightPack ? shadeHex(v.foilPrimary, 0.84) : shadeHex(v.foilPrimary, 0.56);
  const shimmer = getPackShimmerMeta(pack);
  const uid = `pkth-${pack.id.replace(/[^a-zA-Z0-9_-]/g, '')}-${size}`;

  const dims = size === 'sm' ? 'w-[46px] h-[68px]' : 'w-[58px] h-[86px]';
  const emblemDims = size === 'sm' ? 'w-[28px] h-[28px]' : 'w-[36px] h-[36px]';
  const stackLayers = Math.min(2, Math.max(0, quantity - 1));

  const materialOverlayClass =
    v.material === 'prismatic-holo'
      ? 'pack-mat-prismatic'
      : v.material === 'brushed-gold'
        ? 'pack-mat-brushed-gold'
        : v.material === 'singularity-void'
          ? 'pack-mat-singularity'
          : v.material === 'kraft-vellum'
            ? 'pack-mat-vellum'
            : v.material === 'marble-stone'
              ? 'pack-mat-marble'
              : null;

  return (
    <div
      className={`pack-thumb-stage relative shrink-0 select-none ${dims} ${selected ? 'pack-thumb-selected' : ''}`}
      data-pack-material={v.material}
      data-pack-stack={stackLayers}
    >
      {/* Physical 3D stacked backing copies when player owns 2+ packs */}
      {stackLayers >= 2 && (
        <span
          aria-hidden="true"
          className="pack-thumb-stack-back absolute inset-0 rounded-[4px] pointer-events-none"
          style={{
            transform: 'translate3d(5px, -3px, 0) rotate(5.5deg) scale(0.95)',
            background: `linear-gradient(160deg, ${v.foilSecondary}, ${bodyEnd})`,
            border: `1px solid ${v.foilHighlight}66`,
            boxShadow: '0 3px 8px rgba(30, 22, 12, 0.24)',
          }}
        />
      )}
      {stackLayers >= 1 && (
        <span
          aria-hidden="true"
          className="pack-thumb-stack-mid absolute inset-0 rounded-[4px] pointer-events-none"
          style={{
            transform: 'translate3d(-3.5px, -2px, 0) rotate(-4deg) scale(0.97)',
            background: `linear-gradient(160deg, ${v.foilSecondary}, ${bodyEnd})`,
            border: `1px solid ${v.foilHighlight}75`,
            boxShadow: '0 4px 10px rgba(30, 22, 12, 0.28)',
          }}
        />
      )}

      {/* Grounded shadow beneath front pack */}
      <span
        aria-hidden="true"
        className="absolute -bottom-1 inset-x-1 h-2 rounded-full blur-[3px] pointer-events-none transition-opacity duration-200"
        style={{
          background: selected
            ? `radial-gradient(ellipse, ${v.accentColor}66 0%, rgba(36,26,14,0.32) 70%, transparent 100%)`
            : 'radial-gradient(ellipse, rgba(36, 26, 14, 0.34) 0%, transparent 78%)',
        }}
      />

      {/* Front Hero Miniature Pack */}
      <div
        className={`pack-thumb-body relative z-10 w-full h-full flex flex-col ${
          reducedMotion ? '' : 'transition-transform duration-200 ease-out'
        }`}
      >
        {/* Top metallic foil crimp OR rigid collector box lid */}
        {isRigidBox ? (
          <div
            className="h-[7px] w-full shrink-0 rounded-t-[4px]"
            style={{
              background: `linear-gradient(180deg, ${v.foilHighlight}75 0%, ${v.foilSecondary} 100%)`,
              borderTop: `1.2px solid ${v.foilHighlight}`,
              borderLeft: `1px solid ${v.foilHighlight}80`,
              borderRight: `1px solid ${v.foilHighlight}80`,
            }}
          />
        ) : (
          <div
            className="h-[7px] w-full shrink-0 foil-crimp-top"
            style={{
              backgroundColor: v.foilSecondary,
              borderBottom: `1px solid ${isLightPack ? 'rgba(68, 52, 30, 0.24)' : `${v.foilHighlight}55`}`,
            }}
          />
        )}

        {/* Main textured pack body */}
        <div
          className="relative flex-1 w-full overflow-hidden flex flex-col items-center justify-between py-1 px-1"
          style={{
            background: `linear-gradient(160deg, ${v.foilSecondary} 0%, ${v.foilPrimary} 56%, ${bodyEnd} 100%)`,
            boxShadow: isRigidBox
              ? `inset 0 0 0 1.4px ${v.foilHighlight}99, inset -2px 0 3px rgba(0,0,0,0.35), 0 4px 10px rgba(34, 24, 12, 0.28)`
              : isLightPack
                ? `inset 0 0 0 1px rgba(84, 64, 34, 0.34), inset 0 4px 10px rgba(255, 255, 255, 0.42), 0 4px 10px rgba(42, 32, 16, 0.22)`
                : `inset 0 0 0 1px ${v.foilHighlight}60, inset 0 4px 10px rgba(255, 255, 255, 0.1), 0 4px 10px rgba(28, 20, 12, 0.3)`,
          }}
        >
          {/* Engraved guilloché pattern */}
          <PackPatternMiniSvg
            pattern={v.pattern}
            stroke={v.foilHighlight}
            accentColor={v.accentColor}
            isLightPack={isLightPack}
          />

          {/* Material texture overlay */}
          {materialOverlayClass && (
            <div className={`absolute inset-0 pointer-events-none ${materialOverlayClass} opacity-85`} />
          )}
          {v.material === 'static-bag-404' && (
            <>
              <div className="absolute top-0 inset-x-0 h-[3px] pack-mat-hazard-404 pointer-events-none" />
              <div className="absolute bottom-0 inset-x-0 h-[3px] pack-mat-hazard-404 pointer-events-none" />
            </>
          )}

          {/* Pillow highlight & hover specular sweep */}
          <div
            className={`absolute inset-0 pointer-events-none ${
              isLightPack ? 'pack-pillow-highlight-light' : 'pack-pillow-highlight'
            }`}
          />
          {!reducedMotion && <div className="pack-thumb-sheen absolute inset-0 pointer-events-none" />}

          {/* Embossed inner museum hairline border */}
          <div
            className="absolute inset-[2.5px] rounded-[2px] pointer-events-none"
            style={{ border: `0.75px solid ${v.foilHighlight}66` }}
          />

          {/* Tiny serial code strip */}
          <div
            className="relative z-10 w-full flex items-center justify-between px-0.5 font-mono-archival text-[6px] font-bold leading-none tracking-tight"
            style={{ color: isLightPack ? '#3d2f1d' : `${v.foilHighlight}e0` }}
          >
            <span className="truncate">{v.serialCode}</span>
            {shimmer.badgeLabel && <span aria-hidden="true">✦</span>}
          </div>

          {/* Sculpted miniature emblem */}
          <div className={`relative z-10 ${emblemDims} flex items-center justify-center my-auto`}>
            <PackEmblemMiniSvg
              uid={uid}
              emblem={v.emblem}
              foilHighlight={v.foilHighlight}
              accentColor={v.accentColor}
              foilPrimary={v.foilPrimary}
              isLightPack={isLightPack}
            />
          </div>

          {/* Bottom cards-per-pack stamp */}
          <div
            className="relative z-10 px-1 py-[1px] rounded-[2px] font-mono-archival text-[6.5px] font-extrabold leading-none"
            style={{
              backgroundColor: isLightPack ? 'rgba(255,250,240,0.82)' : 'rgba(8,10,16,0.62)',
              color: isLightPack ? '#2b2013' : '#f7edd8',
              border: `0.6px solid ${isLightPack ? `${v.foilHighlight}66` : 'rgba(255,255,255,0.22)'}`,
            }}
          >
            {pack.cardsPerPack}张
          </div>
        </div>

        {/* Bottom foil crimp OR rigid box base */}
        {isRigidBox ? (
          <div
            className="h-[6px] w-full shrink-0 rounded-b-[4px]"
            style={{
              background: bodyEnd,
              borderBottom: `1.5px solid ${v.foilHighlight}99`,
              borderLeft: `1px solid ${v.foilHighlight}66`,
              borderRight: `1px solid ${v.foilHighlight}66`,
            }}
          />
        ) : (
          <div
            className="h-[6px] w-full shrink-0 foil-crimp-bottom"
            style={{
              backgroundColor: v.foilPrimary,
              borderTop: `1px solid ${isLightPack ? 'rgba(66,48,22,0.22)' : `${v.foilHighlight}45`}`,
            }}
          />
        )}
      </div>

      {/* Subtle Newly Acquired Ribbon */}
      {isNew && (
        <span
          className="absolute -top-1.5 -right-2 z-20 px-1.5 py-[1px] rounded-full bg-[#b53723] text-[#fff8ec] font-mono-archival text-[8px] font-extrabold tracking-wider shadow-xs border border-[#f5d59c]"
          aria-label="新获得"
        >
          NEW
        </span>
      )}
    </div>
  );
});
