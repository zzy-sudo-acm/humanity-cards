import React from 'react';
import type { PackDefinition } from '../types/game';

interface PackEmblem3DProps {
  packId: string;
  emblem: PackDefinition['visual']['emblem'];
  foilHighlight: string;
  accentColor: string;
  foilPrimary: string;
  isLightPack: boolean;
  locked?: boolean;
  compact?: boolean;
  tiltRx?: number;
  tiltRy?: number;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [210, 175, 105];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixHex(hexA: string, hexB: string, ratio: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const c = (a: number, b: number) => Math.max(0, Math.min(255, Math.round(a + (b - a) * ratio)));
  return `rgb(${c(r1, r2)}, ${c(g1, g2)}, ${c(b1, b2)})`;
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = parseHex(hex);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * factor)));
  return `rgb(${c(r)}, ${c(g)}, ${c(b)})`;
}

/**
 * Exaggerated Multi-Slice 3D Sculpted Relief Emblem Engine.
 * Uses TRUE CSS preserve-3d stacked Z-extrusion slices (Z = 0 -> 48px) + displaced cast shadow
 * projected onto the pack surface + directional high-contrast metallic bevels + floating apex glint.
 * Note: Parent MUST have `transform-style: preserve-3d` and NO `overflow: hidden`!
 */
export const PackEmblem3D: React.FC<PackEmblem3DProps> = ({
  packId,
  emblem,
  foilHighlight,
  accentColor,
  foilPrimary,
  isLightPack,
  locked = false,
  compact = false,
  tiltRx = 0,
  tiltRy = 0,
}) => {
  const uid = `emb3d-${packId.replace(/[^a-zA-Z0-9_-]/g, '')}-${compact ? 's' : 'm'}`;

  // High-contrast 5-stop sculptural lighting ramp
  const baseMetal = locked ? '#6e6659' : foilHighlight;
  const spec = '#ffffff';
  const bright = mixHex(baseMetal, '#ffffff', isLightPack ? 0.56 : 0.48);
  const mid = baseMetal;
  const shadow = shadeHex(baseMetal, isLightPack ? 0.48 : 0.42);
  const deep = shadeHex(baseMetal, isLightPack ? 0.24 : 0.18);

  const accBright = mixHex(accentColor, '#ffffff', 0.52);
  const accShadow = shadeHex(accentColor, 0.42);
  const accDeep = shadeHex(accentColor, 0.2);

  const plateLight = isLightPack
    ? mixHex(foilPrimary, '#ffffff', 0.58)
    : mixHex(foilPrimary, '#ffffff', 0.2);
  const plateDark = shadeHex(foilPrimary, isLightPack ? 0.64 : 0.36);

  // Monumental hero emblem sizing
  const sizeClass = compact ? 'w-[92px] h-[92px]' : 'w-[168px] h-[168px]';

  // Cast shadow shifts dramatically OPPOSITE to tilt on Z=1px pack surface
  const shadowX = (compact ? 4.5 : 8) - tiltRy * (compact ? 0.28 : 0.55);
  const shadowY = (compact ? 8 : 15) + tiltRx * (compact ? 0.28 : 0.55);

  /** Shared silhouette shape used for both the projected cast shadow & 3D thickness extrusion walls! */
  const renderExtrusionSilhouette = (fillColor: string, strokeColor?: string) => {
    const strokeProps = strokeColor ? { stroke: strokeColor, strokeWidth: 1.5 } : {};
    if (locked) {
      return <circle cx="64" cy="64" r="46" fill={fillColor} {...strokeProps} />;
    }
    switch (emblem) {
      case 'compass':
        return (
          <g fill={fillColor} {...strokeProps}>
            <circle cx="64" cy="64" r="49" />
            <polygon points="64,10 76,52 118,64 76,76 64,118 52,76 10,64 52,52" />
          </g>
        );
      case 'scroll-seal':
        return (
          <path
            d="M 64 17 C 85 15, 102 28, 106 47 C 110 66, 104 86, 88 99 C 72 111, 48 111, 32 98 C 17 85, 14 63, 21 44 C 27 26, 45 18, 64 17 Z"
            fill={fillColor}
            {...strokeProps}
          />
        );
      case 'crown':
        return (
          <g fill={fillColor} {...strokeProps}>
            <circle cx="64" cy="64" r="48" />
            <path d="M 26 88 L 32 38 L 49 60 L 64 26 L 79 60 L 96 38 L 102 88 Q 64 98 26 88 Z" />
          </g>
        );
      case 'polyhedron':
        return <polygon points="64,13 106,39 106,87 64,113 22,87 22,39" fill={fillColor} {...strokeProps} />;
      case 'quill':
        return (
          <g fill={fillColor} {...strokeProps}>
            <circle cx="64" cy="64" r="47" />
            <path d="M 24 104 C 38 68, 62 36, 102 18 C 94 52, 74 78, 42 94 Z" />
          </g>
        );
      case 'stele':
        return (
          <g fill={fillColor} {...strokeProps}>
            <path d="M 35 101 L 34 40 C 34 24, 49 18, 64 18 C 79 18, 92 24, 92 40 L 90 101 Z" />
            <rect x="25" y="96" width="76" height="10" rx="2" />
          </g>
        );
      case 'globe-east':
        return <rect x="22" y="22" width="84" height="84" rx="6" fill={fillColor} {...strokeProps} />;
      case 'laurel':
        return <circle cx="64" cy="64" r="49" fill={fillColor} {...strokeProps} />;
      case 'prism':
        return <polygon points="62,19 100,91 27,91" fill={fillColor} {...strokeProps} />;
      case 'rocket':
        return (
          <g fill={fillColor} {...strokeProps}>
            <circle cx="56" cy="68" r="28" />
            <ellipse cx="64" cy="62" rx="50" ry="17" transform="rotate(-22 64 62)" />
            <circle cx="96" cy="34" r="10" />
          </g>
        );
      case 'gold-bar':
        return <polygon points="27,37 101,37 112,92 16,92" fill={fillColor} {...strokeProps} />;
      case 'glitch':
        return <polygon points="64,18 102,40 102,84 64,106 26,84 26,40" fill={fillColor} {...strokeProps} />;
      case 'mystery':
        return <circle cx="64" cy="64" r="44" fill={fillColor} {...strokeProps} />;
      case 'singularity':
      default:
        return (
          <g fill={fillColor} {...strokeProps}>
            <circle cx="64" cy="64" r="24" />
            <ellipse cx="64" cy="64" rx="54" ry="17" transform="rotate(-16 64 64)" />
          </g>
        );
    }
  };

  /** Full high-contrast sculpted hero top face */
  const renderHeroSculptedFace = () => {
    if (locked) {
      return (
        <g>
          <circle cx="64" cy="64" r="46" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="3.5" />
          <text
            x="64"
            y="78"
            fill={bright}
            fontSize="42"
            fontFamily="Cinzel, serif"
            textAnchor="middle"
            fontWeight="800"
          >
            ?
          </text>
        </g>
      );
    }

    switch (emblem) {
      /* 1. MONUMENTAL 3D FACETED COMPASS ROSE */
      case 'compass':
        return (
          <g>
            {/* Heavy embossed double coin bezel */}
            <circle cx="64" cy="64" r="49" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="4" />
            <circle cx="64" cy="64" r="43" fill="none" stroke={deep} strokeWidth="2" />
            <circle cx="64" cy="64" r="41" fill="none" stroke={spec} strokeWidth="1" strokeOpacity="0.65" strokeDasharray="3 3" />

            {/* Diagonal faceted blades */}
            {[45, 135, 225, 315].map((rot) => (
              <g key={rot} transform={`rotate(${rot} 64 64)`}>
                <polygon points="64,22 64,64 55,55" fill={bright} stroke={spec} strokeWidth="0.4" />
                <polygon points="64,22 73,55 64,64" fill={deep} />
              </g>
            ))}

            {/* Oversized cardinal spikes protruding past the coin rim! */}
            {[0, 90, 180, 270].map((rot) => (
              <g key={rot} transform={`rotate(${rot} 64 64)`}>
                <polygon points="64,10 64,64 52,52" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="0.8" />
                <polygon points="64,10 76,52 64,64" fill={`url(#${uid}-facet-dark)`} stroke={deep} strokeWidth="0.8" />
              </g>
            ))}

            {/* Thick raised central dome jewel */}
            <circle cx="66" cy="67" r="12.5" fill="rgba(0,0,0,0.52)" />
            <circle cx="64" cy="64" r="12" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1.2" />
            <circle cx="64" cy="64" r="8" fill={`url(#${uid}-gem)`} />
            <ellipse cx="61" cy="60.5" rx="3.4" ry="2.1" transform="rotate(-32 61 60.5)" fill="#ffffff" fillOpacity="0.92" />
          </g>
        );

      /* 2. CHUNKY GLOSSY 3D WAX SEAL STAMP */
      case 'scroll-seal':
        return (
          <g>
            <circle cx="64" cy="64" r="52" fill="none" stroke={`url(#${uid}-bevel)`} strokeWidth="2" strokeDasharray="5 3" strokeOpacity="0.72" />
            {/* Organic melted 3D wax puddle with thick domed lip */}
            <path
              d="M 64 17 C 85 15, 102 28, 106 47 C 110 66, 104 86, 88 99 C 72 111, 48 111, 32 98 C 17 85, 14 63, 21 44 C 27 26, 45 18, 64 17 Z"
              fill={`url(#${uid}-wax)`}
              stroke={accDeep}
              strokeWidth="1.8"
            />
            {/* Thick glossy wet-wax top-left specular crescent */}
            <path
              d="M 27 47 C 34 25, 57 18, 82 24"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.72"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M 96 76 C 91 90, 76 101, 56 103"
              fill="none"
              stroke={accDeep}
              strokeOpacity="0.75"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Deep stamped circular wax cavity */}
            <circle cx="64" cy="64" r="30.5" fill={`url(#${uid}-wax-inner)`} stroke={accDeep} strokeWidth="2.2" />
            <circle cx="64" cy="64" r="28.5" fill="none" stroke={accBright} strokeWidth="1.3" strokeOpacity="0.6" />
            {/* High-relief 3D faceted 8-point wax emblem */}
            <polygon
              points="64,39 70,58 89,64 70,70 64,89 58,70 39,64 58,58"
              fill={accDeep}
              transform="translate(2.5 3.5)"
              fillOpacity="0.72"
            />
            {[0, 90, 180, 270].map((rot) => (
              <g key={rot} transform={`rotate(${rot} 64 64)`}>
                <polygon points="64,39 64,64 57,57" fill="#fff9e8" />
                <polygon points="64,39 71,57 64,64" fill={bright} />
              </g>
            ))}
            <circle cx="64" cy="64" r="5.5" fill="#ffffff" stroke={accShadow} strokeWidth="0.9" />
          </g>
        );

      /* 3. MONUMENTAL 3D IMPERIAL SOVEREIGN CROWN */
      case 'crown':
        return (
          <g>
            <circle cx="64" cy="64" r="48" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="3.5" />
            <circle cx="64" cy="64" r="42" fill="none" stroke={spec} strokeOpacity="0.4" strokeWidth="1.1" />

            {/* Deep hollow interior cavity */}
            <path d="M 31 82 L 42 46 L 64 58 L 86 46 L 97 82 Z" fill={deep} />
            <ellipse cx="64" cy="82" rx="33" ry="7" fill="#090604" fillOpacity="0.7" />

            {/* Front 3D sharp-faceted spires */}
            <polygon points="27,82 33,39 46,64" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="0.7" />
            <polygon points="33,39 52,64 46,64 27,82" fill={`url(#${uid}-facet-dark)`} />

            <polygon points="101,82 95,39 82,64" fill={`url(#${uid}-facet-dark)`} />
            <polygon points="95,39 76,64 82,64 101,82" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="0.7" />

            {/* Center grand spire */}
            <polygon points="44,82 64,27 64,82" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="1" />
            <polygon points="64,27 84,82 64,82" fill={`url(#${uid}-facet-dark)`} stroke={deep} strokeWidth="0.9" />

            {/* Thick sculptural curved diadem band */}
            <path
              d="M 26 77 Q 64 88 102 77 L 99 93 Q 64 103 29 93 Z"
              fill={`url(#${uid}-bevel)`}
              stroke={deep}
              strokeWidth="1.5"
            />
            <path d="M 28 79 Q 64 89 100 79" fill="none" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.88" />

            {/* Raised 3D Pearls & Crown Jewels */}
            <circle cx="33" cy="37" r="4.5" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1" />
            <circle cx="95" cy="37" r="4.5" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1" />
            <circle cx="64" cy="24" r="6" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1.1" />
            <circle cx="62" cy="22" r="2.2" fill="#ffffff" />

            {/* Faceted ruby/sapphire band gems */}
            <polygon points="64,81 70,88 64,95 58,88" fill={`url(#${uid}-gem)`} stroke="#ffffff" strokeWidth="0.9" />
            <circle cx="44" cy="86" r="3.8" fill={`url(#${uid}-gem)`} stroke="#ffffff" strokeWidth="0.7" />
            <circle cx="84" cy="86" r="3.8" fill={`url(#${uid}-gem)`} stroke="#ffffff" strokeWidth="0.7" />
          </g>
        );

      /* 4. DRAMATIC 3D FACETED CRYSTAL ICOSAHEDRON */
      case 'polyhedron':
        return (
          <g>
            {/* High-contrast multi-angle crystal polygons */}
            <polygon points="64,13 22,39 45,56" fill="#ffffff" fillOpacity="0.95" stroke={spec} strokeWidth="0.8" />
            <polygon points="64,13 45,56 83,56" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="1" />
            <polygon points="64,13 83,56 106,39" fill={mid} stroke={bright} strokeWidth="0.8" />
            <polygon points="22,39 22,87 45,56" fill={bright} stroke={spec} strokeWidth="0.7" />
            <polygon points="22,87 64,113 45,56" fill={`url(#${uid}-facet-mid)`} stroke={bright} strokeWidth="0.7" />
            {/* Front hero faceted jewel triangle */}
            <polygon points="45,56 83,56 64,92" fill={`url(#${uid}-gem)`} stroke="#ffffff" strokeWidth="1.5" />
            <polygon points="45,56 64,92 54,56" fill="#ffffff" fillOpacity="0.32" />
            <polygon points="106,39 83,56 106,87" fill={shadow} stroke={mid} strokeWidth="0.7" />
            <polygon points="106,87 64,113 83,56" fill={deep} stroke={shadow} strokeWidth="0.7" />
            <polygon points="45,56 64,92 64,113" fill={shadow} />
            <polygon points="83,56 64,113 64,92" fill={deep} />

            {/* Bright protruding vertex spheres */}
            {[
              [64, 13],
              [22, 39],
              [106, 39],
              [45, 56],
              [83, 56],
              [64, 92],
              [64, 113],
            ].map(([x, y], idx) => (
              <circle key={idx} cx={x} cy={y} r={idx === 0 || idx === 3 || idx === 4 ? 3.8 : 2.8} fill="#ffffff" stroke={deep} strokeWidth="0.9" />
            ))}
          </g>
        );

      /* 5. SCULPTED 3D GILDED QUILL OVER EMBOSSED MEDALLION */
      case 'quill':
        return (
          <g>
            <circle cx="64" cy="64" r="47" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="3.5" />
            <circle cx="64" cy="64" r="40" fill="none" stroke={spec} strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="2 3" />

            {/* Cast drop shadow of raised quill onto medallion */}
            <path
              d="M 28 101 C 42 68, 66 38, 102 18 C 94 50, 74 76, 42 94 Z"
              fill="rgba(0,0,0,0.52)"
              transform="translate(4 6)"
            />

            {/* Lit upper-left feather bevel */}
            <path
              d="M 35 91 C 41 64, 62 36, 102 18 C 82 40, 60 66, 35 91 Z"
              fill={`url(#${uid}-facet-lit)`}
              stroke="#ffffff"
              strokeWidth="1.1"
            />
            {/* Shaded lower-right feather bevel */}
            <path
              d="M 102 18 C 95 49, 73 76, 41 92 L 35 91 C 60 66, 82 40, 102 18 Z"
              fill={`url(#${uid}-facet-dark)`}
              stroke={deep}
              strokeWidth="1"
            />

            {/* Sculpted barbs */}
            <g stroke={deep} strokeWidth="1.4" strokeOpacity="0.65">
              <line x1="76" y1="35" x2="91" y2="31" />
              <line x1="64" y1="49" x2="83" y2="48" />
              <line x1="53" y1="64" x2="73" y2="65" />
              <line x1="45" y1="75" x2="62" y2="77" />
            </g>

            {/* Dimensional golden spine */}
            <path d="M 24 104 Q 56 68 101 19" fill="none" stroke={deep} strokeWidth="4.2" strokeLinecap="round" />
            <path d="M 24 104 Q 56 68 101 19" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />

            {/* Sculpted nib + ink drop */}
            <polygon points="21,107 34,97 29,91" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1" />
            <path d="M 39 103 C 39 98, 44 95, 44 95 C 44 95, 49 98, 49 103 A 5 5 0 1 1 39 103 Z" fill={`url(#${uid}-gem)`} stroke="#ffffff" strokeWidth="0.6" />
          </g>
        );

      /* 6. MASSIVE 3D CARVED STONE/BRONZE MONOLITH STELE */
      case 'stele':
        return (
          <g>
            {/* Chunky 3D right side wall of monolith! */}
            <path
              d="M 85 37 C 85 24, 75 18, 63 18 L 74 22 C 86 25, 96 31, 96 42 L 94 101 L 84 101 Z"
              fill={deep}
              stroke={deep}
              strokeWidth="1"
            />
            {/* Stepped 3D plinth */}
            <polygon points="24,104 98,104 104,96 30,96" fill={shadow} />
            <rect x="24" y="99" width="74" height="8" rx="1.5" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1.2" />
            <line x1="25" y1="100" x2="97" y2="100" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.8" />

            {/* Main carved stone tablet front */}
            <path
              d="M 36 99 L 34 40 C 34 25, 49 18, 63 18 C 77 18, 88 25, 88 40 L 86 99 Z"
              fill={`url(#${uid}-slab)`}
              stroke="#ffffff"
              strokeWidth="1.4"
            />
            <path d="M 35 40 C 35 27, 48 20, 63 20" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeOpacity="0.9" />

            {/* Recessed carved sun medallion */}
            <circle cx="61" cy="39" r="10" fill={deep} />
            <circle cx="61" cy="39" r="8" fill={`url(#${uid}-gem)`} stroke="#ffffff" strokeWidth="0.9" />

            {/* Deep high-contrast intaglio carved grooves */}
            {[56, 66, 76, 86].map((y, i) => (
              <g key={y}>
                <line x1="43" y1={y} x2={i === 3 ? 72 : 79} y2={y} stroke={deep} strokeWidth="3.2" strokeLinecap="round" />
                <line x1="43" y1={y + 2.1} x2={i === 3 ? 72 : 79} y2={y + 2.1} stroke="#ffffff" strokeWidth="1.3" strokeOpacity="0.88" strokeLinecap="round" />
              </g>
            ))}
          </g>
        );

      /* 7. CHUNKY 3D IMPERIAL JADE/GOLD SQUARE SEAL (玉玺) */
      case 'globe-east':
        return (
          <g>
            {/* Wide 4-sided 3D chamfered bevel walls */}
            <polygon points="22,22 106,22 95,33 33,33" fill="#ffffff" fillOpacity="0.92" />
            <polygon points="22,22 33,33 33,95 22,106" fill={bright} />
            <polygon points="106,22 106,106 95,95 95,33" fill={shadow} />
            <polygon points="22,106 33,95 95,95 106,106" fill={deep} />

            {/* Recessed deep cinnabar/imperial dish */}
            <rect x="33" y="33" width="62" height="62" fill={`url(#${uid}-plate)`} stroke={deep} strokeWidth="1.8" />
            <path d="M 38 49 L 38 38 L 49 38 M 79 38 L 90 38 L 90 49 M 90 79 L 90 90 L 79 90 M 49 90 L 38 90 L 38 79" fill="none" stroke="#fff4cc" strokeWidth="2.4" />

            <line x1="64" y1="35" x2="64" y2="93" stroke={mid} strokeWidth="1.8" strokeOpacity="0.7" />
            <line x1="35" y1="64" x2="93" y2="64" stroke={mid} strokeWidth="1.8" strokeOpacity="0.7" />

            {/* High-relief domed heavenly ring & jewel */}
            <circle cx="66" cy="67" r="21" fill="rgba(0,0,0,0.48)" />
            <circle cx="64" cy="64" r="21" fill="none" stroke={`url(#${uid}-bevel)`} strokeWidth="5.2" />
            <circle cx="64" cy="64" r="14.5" fill={`url(#${uid}-gem)`} stroke="#ffffff" strokeWidth="1.2" />
            <ellipse cx="60" cy="60" rx="4.2" ry="2.6" transform="rotate(-30 60 60)" fill="#ffffff" fillOpacity="0.88" />
          </g>
        );

      /* 8. SCULPTED 3D MARBLE & GOLD LAUREL WREATH MEDALLION */
      case 'laurel':
        return (
          <g>
            <circle cx="64" cy="64" r="49" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="4" />
            <circle cx="64" cy="64" r="42" fill="none" stroke={deep} strokeOpacity="0.35" strokeWidth="1.6" />

            {/* Dimensional paired golden laurel leaves */}
            {[-1, 1].map((side) => (
              <g key={side} transform={side === 1 ? 'translate(128 0) scale(-1 1)' : undefined}>
                <path d="M 54 99 C 26 84, 22 44, 52 22" fill="none" stroke={deep} strokeWidth="3.2" strokeLinecap="round" />
                {[
                  { x: 46, y: 89, r: -48 },
                  { x: 34, y: 74, r: -25 },
                  { x: 31, y: 58, r: -4 },
                  { x: 35, y: 41, r: 20 },
                  { x: 47, y: 27, r: 44 },
                ].map((leaf, i) => (
                  <g key={i} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r})`}>
                    <path d="M 0,0 C -9,-6 -10,-16 0,-22 C 3,-13 3,-6 0,0 Z" fill={`url(#${uid}-facet-lit)`} stroke="#ffffff" strokeWidth="0.6" />
                    <path d="M 0,0 C 9,-6 10,-16 0,-22 C -2,-13 -2,-6 0,0 Z" fill={`url(#${uid}-facet-dark)`} stroke={deep} strokeWidth="0.4" />
                  </g>
                ))}
              </g>
            ))}

            {/* 3D Ribbon Bow */}
            <polygon points="50,96 64,91 78,96 73,106 64,100 55,106" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1.2" />

            {/* Raised 3D faceted central 5-point star */}
            {[0, 72, 144, 216, 288].map((ang) => (
              <g key={ang} transform={`rotate(${ang} 64 62)`}>
                <polygon points="64,34 64,62 55,52" fill={`url(#${uid}-facet-lit)`} stroke="#ffffff" strokeWidth="0.6" />
                <polygon points="64,34 73,52 64,62" fill={`url(#${uid}-facet-dark)`} stroke={deep} strokeWidth="0.6" />
              </g>
            ))}
            <circle cx="64" cy="62" r="5" fill="#ffffff" stroke={shadow} strokeWidth="0.9" />
          </g>
        );

      /* 9. SOLID 3D GLASS CRYSTAL OPTICAL PRISM */
      case 'prism':
        return (
          <g>
            <ellipse cx="64" cy="64" rx="51" ry="19" fill="none" stroke={mid} strokeWidth="1.2" strokeOpacity="0.52" transform="rotate(-18 64 64)" />
            <ellipse cx="64" cy="64" rx="51" ry="19" fill="none" stroke={mid} strokeWidth="1.2" strokeOpacity="0.52" transform="rotate(24 64 64)" />

            {/* Razor incoming light beam */}
            <line x1="8" y1="75" x2="48" y2="57" stroke="#ffffff" strokeWidth="5.2" strokeOpacity="0.42" strokeLinecap="round" />
            <line x1="8" y1="75" x2="48" y2="57" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />

            {/* Vivid 3D dispersed rainbow fan */}
            <polygon points="75,55 121,42 121,50 77,58" fill="#ff4d79" fillOpacity="0.88" />
            <polygon points="77,58 121,50 121,58 79,61" fill="#ffae38" fillOpacity="0.88" />
            <polygon points="79,61 121,58 121,66 81,64" fill="#ffe64d" fillOpacity="0.88" />
            <polygon points="81,64 121,66 121,75 83,68" fill="#32e6a8" fillOpacity="0.9" />
            <polygon points="83,68 121,75 121,84 85,72" fill="#38beff" fillOpacity="0.9" />
            <polygon points="85,72 121,84 121,94 86,76" fill="#9c5eff" fillOpacity="0.88" />

            {/* Thick 3D Crystal Right Side Facet + Front Refractive Glass Face */}
            <polygon points="62,19 102,90 89,94 55,26" fill={`url(#${uid}-facet-dark)`} stroke={isLightPack ? deep : '#ffffff'} strokeWidth="1.1" />
            <polygon points="62,19 27,91 89,94" fill={`url(#${uid}-glass)`} stroke={isLightPack ? deep : '#ffffff'} strokeWidth="2" />
            <polygon points="62,19 52,92 27,91" fill="#ffffff" fillOpacity={isLightPack ? '0.52' : '0.3'} />
            <line x1="62" y1="22" x2="32" y2="87" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="48" y1="57" x2="80" y2="62" stroke="#ffffff" strokeWidth="3.2" />
          </g>
        );

      /* 10. 3D CELESTIAL PLANET + OVER/UNDER RING + ROCKET */
      case 'rocket':
        return (
          <g>
            <circle cx="64" cy="64" r="50" fill="none" stroke={mid} strokeWidth="1.2" strokeDasharray="3 5" strokeOpacity="0.5" />

            {/* Back half of 3D ring */}
            <path d="M 14 78 A 52 17 -22 0 1 114 46" fill="none" stroke={deep} strokeWidth="6" strokeOpacity="0.88" />

            {/* Shaded 3D Planet Sphere */}
            <circle cx="56" cy="68" r="28" fill={`url(#${uid}-sphere)`} stroke="#ffffff" strokeWidth="1.2" />
            <path d="M 34 54 A 25 25 0 0 1 67 43" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeOpacity="0.78" strokeLinecap="round" />

            {/* Front half of thick metallic 3D ring */}
            <path d="M 114 46 A 52 17 -22 0 1 14 78" fill="none" stroke={`url(#${uid}-bevel)`} strokeWidth="6.5" strokeLinecap="round" />
            <path d="M 112 47 A 52 17 -22 0 1 16 77" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeOpacity="0.88" />

            {/* 3D Moon */}
            <circle cx="96" cy="33" r="10.5" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1.1" />
            <circle cx="93" cy="29.5" r="3.2" fill="#ffffff" fillOpacity="0.82" />

            {/* 3D Rocket + glowing trajectory */}
            <path d="M 61 55 Q 74 37 88 33" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeDasharray="3 3" />
            <g transform="translate(83 36) rotate(36)">
              <polygon points="0,-12 6,5 0,1.5 -6,5" fill="#ffffff" stroke={deep} strokeWidth="0.9" />
              <polygon points="0,-12 6,5 0,1.5" fill={shadow} />
              <circle cx="0" cy="-2" r="1.8" fill={accentColor} />
            </g>
          </g>
        );

      /* 11. HEAVY 3D SWISS-MINTED 24K GOLD BULLION INGOT */
      case 'gold-bar':
        return (
          <g>
            {/* Chunky 4-sided sloped trapezoidal bullion walls */}
            <polygon points="27,37 101,37 92,48 36,48" fill="#ffffff" stroke={mid} strokeWidth="0.8" />
            <polygon points="27,37 36,48 28,83 16,92" fill={`url(#${uid}-facet-lit)`} stroke="#fffbe0" strokeWidth="0.9" />
            <polygon points="101,37 112,92 100,83 92,48" fill={shadow} stroke={deep} strokeWidth="0.9" />
            <polygon points="16,92 28,83 100,83 112,92" fill={deep} />

            {/* Brushed mirror top gold plateau */}
            <polygon points="36,48 92,48 100,83 28,83" fill={`url(#${uid}-bevel)`} stroke="#fff9d6" strokeWidth="1.3" />
            <polygon points="41,53 87,53 93,78 35,78" fill="none" stroke={deep} strokeWidth="1.6" strokeOpacity="0.72" />
            <polygon points="42,54 88,54 94,79 36,79" fill="none" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.85" />

            <text
              x="64"
              y="69"
              fill={deep}
              fontSize="17"
              fontFamily="Cinzel, serif"
              textAnchor="middle"
              fontWeight="900"
              transform="translate(0.9 1.3)"
            >
              24K
            </text>
            <text
              x="64"
              y="69"
              fill="#fffbe6"
              fontSize="17"
              fontFamily="Cinzel, serif"
              textAnchor="middle"
              fontWeight="900"
            >
              24K
            </text>
            <text
              x="64"
              y="76.5"
              fill={deep}
              fontSize="6"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              fontWeight="800"
              letterSpacing="1.4"
            >
              999.9 FINE
            </text>
          </g>
        );

      /* 12. 3D FRACTURED ISOMETRIC 404 CONTAINMENT CUBE */
      case 'glitch':
        return (
          <g>
            {/* Separated chromatic RGB holographic shells */}
            <polygon points="64,17 103,39 103,85 64,107 25,85 25,39" fill="none" stroke="#ff387d" strokeWidth="2.4" strokeOpacity="0.85" transform="translate(-5 -3)" />
            <polygon points="64,17 103,39 103,85 64,107 25,85 25,39" fill="none" stroke="#5df5d8" strokeWidth="2.4" strokeOpacity="0.85" transform="translate(5 3)" />

            {/* High-contrast 3D isometric cube */}
            <polygon points="64,19 101,40 64,61 27,40" fill="#3a2c6b" stroke="#5df5d8" strokeWidth="1.6" />
            <polygon points="27,40 64,61 64,104 27,83" fill="#1d1438" stroke="#ff4f8b" strokeWidth="1.4" />
            <polygon points="101,40 64,61 64,104 101,83" fill="#0d081d" stroke="#5df5d8" strokeWidth="1.4" />

            {/* Electric fracture pulse */}
            <path
              d="M 22 62 L 45 62 L 53 39 L 64 86 L 75 51 L 84 68 L 106 68"
              fill="none"
              stroke="#ff4f8b"
              strokeWidth="4.8"
              strokeOpacity="0.55"
              transform="translate(-1.5 1.2)"
            />
            <path
              d="M 22 62 L 45 62 L 53 39 L 64 86 L 75 51 L 84 68 L 106 68"
              fill="none"
              stroke="#7ffce8"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="38" y="84" width="52" height="15" rx="2.5" fill="#080612" stroke="#ff4f8b" strokeWidth="1.3" />
            <text
              x="64"
              y="95"
              fill="#7ffce8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              fontWeight="800"
            >
              404 // EX
            </text>
          </g>
        );

      /* 13. 3D OBSIDIAN VAULT LOCK MYSTERY CUBE */
      case 'mystery':
        return (
          <g>
            <circle cx="64" cy="64" r="50" fill="none" stroke={mid} strokeWidth="2" strokeDasharray="6 4" strokeOpacity="0.72" />
            <circle cx="64" cy="64" r="43" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="3.8" />

            {[0, 90, 180, 270].map((rot) => (
              <g key={rot} transform={`rotate(${rot} 64 64)`}>
                <polygon points="57,13 71,13 68,25 60,25" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1" />
              </g>
            ))}

            <circle cx="64" cy="64" r="30" fill="#090a12" stroke="#ffffff" strokeWidth="1.4" strokeOpacity="0.75" />
            <circle cx="64" cy="64" r="24" fill={`url(#${uid}-gem)`} fillOpacity="0.34" />

            <text
              x="64"
              y="79"
              fill="rgba(0,0,0,0.9)"
              fontSize="44"
              fontFamily="Cinzel, serif"
              textAnchor="middle"
              fontWeight="900"
              transform="translate(2.5 3.5)"
            >
              ?
            </text>
            <text
              x="64"
              y="79"
              fill={`url(#${uid}-bevel)`}
              fontSize="44"
              fontFamily="Cinzel, serif"
              textAnchor="middle"
              fontWeight="900"
              stroke="#ffffff"
              strokeWidth="0.9"
            >
              ?
            </text>
          </g>
        );

      /* 14. 3D RELATIVISTIC GARGANTUA BLACK HOLE */
      case 'singularity':
      default:
        return (
          <g>
            <circle cx="64" cy="64" r="50" fill="none" stroke={mid} strokeWidth="1.4" strokeDasharray="3 5" strokeOpacity="0.62" />

            {/* Upper gravitationally-lensed accretion halo */}
            <path d="M 33 62 A 31 31 0 0 1 95 62" fill="none" stroke={`url(#${uid}-singularity-arc)`} strokeWidth="7.5" strokeLinecap="round" />
            {/* Back tilted accretion disk */}
            <path d="M 10 73 A 56 17 -16 0 1 118 55" fill="none" stroke={accentColor} strokeWidth="6" strokeOpacity="0.68" />

            {/* Pitch-black spherical Event Horizon with blinding photon ring */}
            <circle cx="64" cy="64" r="22.5" fill="#030208" stroke="#ffffff" strokeWidth="2.8" />
            <circle cx="64" cy="64" r="25.5" fill="none" stroke="#7ffce8" strokeWidth="1.8" strokeOpacity="0.92" />
            <circle cx="64" cy="64" r="20.5" fill="#020106" />

            {/* Blazing foreground relativistic accretion disk */}
            <path d="M 118 55 A 56 17 -16 0 1 10 73" fill="none" stroke={`url(#${uid}-singularity-arc)`} strokeWidth="9" strokeLinecap="round" />
            <path d="M 115 56 A 56 17 -16 0 1 13 72" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />

            <circle cx="22" cy="38" r="2.8" fill="#7ffce8" />
            <circle cx="106" cy="86" r="3" fill="#ffd970" />
            <circle cx="99" cy="32" r="2.2" fill="#ffffff" />
          </g>
        );
    }
  };

  // True 3D Z-extrusion layers: thicker, bolder, and physically spaced in Z!
  const extrusionSlices = compact
    ? [
        { z: 6, dx: 2.8, dy: 4.5, color: deep },
        { z: 11, dx: 1.9, dy: 3.0, color: shadow },
        { z: 16, dx: 0.9, dy: 1.5, color: mid },
      ]
    : [
        { z: 12, dx: 4.5, dy: 7.2, color: deep },
        { z: 20, dx: 3.1, dy: 5.0, color: shadow },
        { z: 28, dx: 1.8, dy: 2.9, color: mid },
        { z: 36, dx: 0.7, dy: 1.2, color: bright },
      ];

  const heroZ = compact ? 22 : 44;
  const glintZ = compact ? 28 : 56;

  return (
    <div
      className={`relative ${sizeClass} flex items-center justify-center`}
      style={{ transformStyle: 'preserve-3d' }}
    >
      {/* LAYER 0 (Z=2px): Deep Displaced Cast Shadow Projected Directly onto the Pack Foil! */}
      <svg
        viewBox="0 0 128 128"
        aria-hidden="true"
        className={`absolute inset-0 ${sizeClass} overflow-visible pointer-events-none`}
        style={{
          transform: `translate3d(${shadowX}px, ${shadowY}px, 2px) scale(1.03)`,
          filter: compact ? 'blur(4.5px)' : 'blur(8px)',
          opacity: isLightPack ? 0.44 : 0.72,
          transition: 'transform 110ms ease-out',
        }}
      >
        {renderExtrusionSilhouette('#0c0804')}
      </svg>

      {/* Ambient colored rim-light aura right behind the floating 3D sculpture */}
      {!locked && (
        <div
          className={`absolute inset-1 rounded-full blur-2xl pointer-events-none ${
            isLightPack ? 'opacity-35' : 'opacity-52'
          }`}
          style={{
            transform: `translate3d(${-tiltRy * 0.25}px, ${tiltRx * 0.25}px, 4px)`,
            background: `radial-gradient(circle, ${accentColor} 0%, ${foilHighlight}55 52%, transparent 75%)`,
          }}
        />
      )}

      {/* LAYERS 1..N: Physical Stacked 3D Z-Extrusion Side Walls! */}
      {extrusionSlices.map((slice, idx) => (
        <svg
          key={idx}
          viewBox="0 0 128 128"
          aria-hidden="true"
          className={`absolute inset-0 ${sizeClass} overflow-visible pointer-events-none`}
          style={{
            transform: `translate3d(${slice.dx}px, ${slice.dy}px, ${slice.z}px)`,
          }}
        >
          {renderExtrusionSilhouette(slice.color, idx === 0 ? deep : undefined)}
        </svg>
      ))}

      {/* HERO LAYER (Z=22px sm / 44px md): Razor-Sharp Sculpted 3D Front Relief! */}
      <svg
        viewBox="0 0 128 128"
        className={`relative z-10 ${sizeClass} overflow-visible`}
        style={{
          transform: `translate3d(0px, 0px, ${heroZ}px)`,
          filter: isLightPack
            ? 'drop-shadow(0 3px 4px rgba(36, 22, 8, 0.25))'
            : 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.5))',
        }}
      >
        <defs>
          <linearGradient id={`${uid}-bevel`} x1="10%" y1="6%" x2="90%" y2="94%">
            <stop offset="0%" stopColor={spec} />
            <stop offset="28%" stopColor={bright} />
            <stop offset="60%" stopColor={mid} />
            <stop offset="100%" stopColor={shadow} />
          </linearGradient>

          <linearGradient id={`${uid}-facet-lit`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={spec} />
            <stop offset="48%" stopColor={bright} />
            <stop offset="100%" stopColor={mid} />
          </linearGradient>

          <linearGradient id={`${uid}-facet-mid`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={bright} />
            <stop offset="100%" stopColor={shadow} />
          </linearGradient>

          <linearGradient id={`${uid}-facet-dark`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={mid} />
            <stop offset="52%" stopColor={shadow} />
            <stop offset="100%" stopColor={deep} />
          </linearGradient>

          <radialGradient id={`${uid}-plate`} cx="30%" cy="26%" r="74%">
            <stop offset="0%" stopColor={plateLight} />
            <stop offset="64%" stopColor={foilPrimary} />
            <stop offset="100%" stopColor={plateDark} />
          </radialGradient>

          <radialGradient id={`${uid}-gem`} cx="30%" cy="26%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="26%" stopColor={accBright} />
            <stop offset="66%" stopColor={accentColor} />
            <stop offset="100%" stopColor={accDeep} />
          </radialGradient>

          <radialGradient id={`${uid}-wax`} cx="30%" cy="24%" r="78%">
            <stop offset="0%" stopColor={accBright} />
            <stop offset="42%" stopColor={accentColor} />
            <stop offset="80%" stopColor={accShadow} />
            <stop offset="100%" stopColor={accDeep} />
          </radialGradient>

          <radialGradient id={`${uid}-wax-inner`} cx="70%" cy="74%" r="72%">
            <stop offset="0%" stopColor={accentColor} />
            <stop offset="60%" stopColor={accShadow} />
            <stop offset="100%" stopColor={accDeep} />
          </radialGradient>

          <linearGradient id={`${uid}-slab`} x1="12%" y1="6%" x2="88%" y2="96%">
            <stop offset="0%" stopColor={bright} />
            <stop offset="44%" stopColor={mid} />
            <stop offset="100%" stopColor={shadow} />
          </linearGradient>

          <linearGradient id={`${uid}-glass`} x1="16%" y1="10%" x2="86%" y2="92%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="35%" stopColor={bright} stopOpacity="0.68" />
            <stop offset="72%" stopColor={accBright} stopOpacity="0.48" />
            <stop offset="100%" stopColor={mid} stopOpacity="0.78" />
          </linearGradient>

          <radialGradient id={`${uid}-sphere`} cx="28%" cy="24%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="30%" stopColor={accBright} />
            <stop offset="65%" stopColor={shadow} />
            <stop offset="100%" stopColor="#070d1f" />
          </radialGradient>

          <linearGradient id={`${uid}-singularity-arc`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#7ffce8" />
            <stop offset="28%" stopColor="#a78bfa" />
            <stop offset="52%" stopColor="#fff6bd" />
            <stop offset="78%" stopColor="#ff6b9d" />
            <stop offset="100%" stopColor="#7ffce8" />
          </linearGradient>
        </defs>

        {renderHeroSculptedFace()}
      </svg>

      {/* FLOATING APEX SPECULAR GLINT (Z=28px sm / 56px md — hovers visibly in front of emblem!) */}
      {!locked && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: `translate3d(${tiltRy * 0.4}px, ${-tiltRx * 0.4}px, ${glintZ}px)`,
          }}
        >
          <div
            className="absolute top-[18%] left-[20%] w-[26%] h-[14%] rounded-full blur-[5px]"
            style={{
              background: 'radial-gradient(ellipse, rgba(255,255,255,0.68), transparent 72%)',
              transform: 'rotate(-28deg)',
            }}
          />
        </div>
      )}
    </div>
  );
};
