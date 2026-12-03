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
 * High-relief sculpted 3D pack emblem engine.
 * Renders all 14 pack emblem archetypes using multi-faceted directional metallic shading,
 * extruded bevel thickness, over/under 3D occlusion, embossed medallion pedestals,
 * and live tilt-reactive cast-shadow parallax.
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
  const uid = `emb-${packId.replace(/[^a-zA-Z0-9_-]/g, '')}-${compact ? 's' : 'm'}`;

  // Build 5-stop sculptural lighting ramp tailored to light vs dark packs
  const baseMetal = locked ? '#6e6659' : foilHighlight;
  const spec = mixHex(baseMetal, '#ffffff', isLightPack ? 0.82 : 0.76);
  const light = mixHex(baseMetal, '#ffffff', isLightPack ? 0.38 : 0.32);
  const mid = baseMetal;
  const shadow = shadeHex(baseMetal, isLightPack ? 0.56 : 0.48);
  const deep = shadeHex(baseMetal, isLightPack ? 0.32 : 0.24);

  const accLight = mixHex(accentColor, '#ffffff', 0.42);
  const accShadow = shadeHex(accentColor, 0.46);
  const accDeep = shadeHex(accentColor, 0.26);

  const plateLight = isLightPack
    ? mixHex(foilPrimary, '#ffffff', 0.48)
    : mixHex(foilPrimary, '#ffffff', 0.16);
  const plateDark = shadeHex(foilPrimary, isLightPack ? 0.72 : 0.48);

  // Subtle 3D tilt parallax: raised emblem floats toward viewer while shadow shifts opposite
  const fgShiftX = tiltRy * (compact ? 0.18 : 0.34);
  const fgShiftY = -tiltRx * (compact ? 0.18 : 0.34);
  const shShiftX = -tiltRy * (compact ? 0.16 : 0.3);
  const shShiftY = tiltRx * (compact ? 0.16 : 0.3);

  const sizeClass = compact ? 'w-[76px] h-[76px]' : 'w-[144px] h-[144px]';

  const renderSculptedBody = () => {
    if (locked) {
      return (
        <g>
          <circle cx="64" cy="64" r="44" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="2.5" />
          <text
            x="64"
            y="77"
            fill={light}
            fontSize="38"
            fontFamily="Cinzel, serif"
            textAnchor="middle"
            fontWeight="700"
          >
            ?
          </text>
        </g>
      );
    }

    switch (emblem) {
      /* 1. 3D FACETED MARINER COMPASS / ASTROLABE ROSE */
      case 'compass':
        return (
          <g>
            {/* Recessed calibrated astrolabe ring */}
            <circle cx="64" cy="64" r="49" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="2.6" />
            <circle cx="64" cy="64" r="43" fill="none" stroke={deep} strokeWidth="1.4" strokeOpacity="0.6" />
            <circle cx="64" cy="64" r="41.5" fill="none" stroke={spec} strokeWidth="0.9" strokeOpacity="0.55" strokeDasharray="3 3" />

            {/* Diagonal minor 4 faceted spikes (light half + shadow half) */}
            {[45, 135, 225, 315].map((rot) => (
              <g key={rot} transform={`rotate(${rot} 64 64)`}>
                <polygon points="64,25 64,64 56,56" fill={light} />
                <polygon points="64,25 72,56 64,64" fill={shadow} />
              </g>
            ))}

            {/* Major cardinal 4 high-relief compass spikes (classic 3D beveled rose!) */}
            {[0, 90, 180, 270].map((rot) => (
              <g key={rot} transform={`rotate(${rot} 64 64)`}>
                <polygon points="64,13 64,64 54,54" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="0.5" />
                <polygon points="64,13 74,54 64,64" fill={`url(#${uid}-facet-dark)`} stroke={deep} strokeWidth="0.5" />
              </g>
            ))}

            {/* Central raised 3D domed medallion boss */}
            <circle cx="64" cy="66" r="11" fill="rgba(0,0,0,0.42)" />
            <circle cx="64" cy="64" r="10.5" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="1" />
            <circle cx="64" cy="64" r="6.8" fill={`url(#${uid}-gem)`} />
            <ellipse cx="61.5" cy="61.5" rx="2.8" ry="1.8" transform="rotate(-30 61.5 61.5)" fill="#ffffff" fillOpacity="0.82" />
          </g>
        );

      /* 2. 3D MOLDED GLOSSY WAX SEAL STAMP */
      case 'scroll-seal':
        return (
          <g>
            {/* Outer embossed parchment ring */}
            <circle cx="64" cy="64" r="49" fill="none" stroke={`url(#${uid}-bevel)`} strokeWidth="1.8" strokeDasharray="5 3" strokeOpacity="0.72" />
            {/* Cast shadow under thick wax blob */}
            <path
              d="M 66 21 C 85 19, 102 31, 106 49 C 110 66, 104 86, 89 98 C 74 109, 51 110, 36 98 C 21 86, 18 65, 24 47 C 30 30, 47 22, 66 21 Z"
              fill="rgba(26, 14, 6, 0.38)"
              transform="translate(2.5 4.5)"
            />
            {/* Organic melted 3D wax puddle body */}
            <path
              d="M 64 19 C 83 17, 100 29, 104 47 C 108 64, 102 84, 87 96 C 72 107, 49 108, 34 96 C 19 84, 16 63, 22 45 C 28 28, 45 20, 64 19 Z"
              fill={`url(#${uid}-wax)`}
              stroke={accDeep}
              strokeWidth="1.2"
            />
            {/* Raised thick outer wax lip highlight */}
            <path
              d="M 30 46 C 36 28, 56 21, 78 26"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.52"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Stamped recessed inner wax dish */}
            <circle cx="64" cy="64" r="29" fill={`url(#${uid}-wax-inner)`} stroke={accDeep} strokeWidth="1.6" />
            <circle cx="64" cy="64" r="27.5" fill="none" stroke={accLight} strokeWidth="1" strokeOpacity="0.5" />
            {/* Embossed 3D 8-point star stamped inside wax */}
            <polygon
              points="64,41 69.5,58.5 87,64 69.5,69.5 64,87 58.5,69.5 41,64 58.5,58.5"
              fill={accDeep}
              transform="translate(1.5 2)"
              fillOpacity="0.6"
            />
            <polygon
              points="64,41 69.5,58.5 87,64 69.5,69.5 64,87 58.5,69.5 41,64 58.5,58.5"
              fill={`url(#${uid}-facet-lit)`}
              stroke="#fff7e2"
              strokeWidth="0.7"
            />
            <circle cx="64" cy="64" r="5" fill={spec} />
          </g>
        );

      /* 3. 3D SCULPTED IMPERIAL SOVEREIGN CROWN */
      case 'crown':
        return (
          <g>
            {/* Embossed royal crest halo */}
            <circle cx="64" cy="64" r="49" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="2.4" />
            <circle cx="64" cy="64" r="43" fill="none" stroke={spec} strokeOpacity="0.32" strokeWidth="1" />

            {/* Recessed back interior arches (gives genuine hollow 3D crown volume!) */}
            <path d="M 33 79 L 44 48 L 64 58 L 84 48 L 95 79 Z" fill={deep} fillOpacity="0.88" />
            <ellipse cx="64" cy="79" rx="31" ry="6" fill={deep} />

            {/* Front 3D faceted crown spires (left lit bevel + right shaded bevel!) */}
            {/* Left spire */}
            <polygon points="30,80 35,42 46,64" fill={`url(#${uid}-facet-lit)`} />
            <polygon points="35,42 52,64 46,64 30,80" fill={`url(#${uid}-facet-dark)`} />
            {/* Right spire */}
            <polygon points="98,80 93,42 82,64" fill={`url(#${uid}-facet-dark)`} />
            <polygon points="93,42 76,64 82,64 98,80" fill={`url(#${uid}-facet-lit)`} />
            {/* Center tallest imperial spire */}
            <polygon points="46,79 64,31 64,79" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="0.6" />
            <polygon points="64,31 82,79 64,79" fill={`url(#${uid}-facet-dark)`} stroke={deep} strokeWidth="0.6" />

            {/* Thick sculpted 3D crown band with metallic curve */}
            <path
              d="M 28 76 Q 64 85 100 76 L 98 90 Q 64 98 30 90 Z"
              fill={`url(#${uid}-bevel)`}
              stroke={deep}
              strokeWidth="1.2"
            />
            <path d="M 30 78 Q 64 86 98 78" fill="none" stroke={spec} strokeWidth="1.4" strokeOpacity="0.85" />

            {/* 3D Jewels & Apex Orb */}
            <circle cx="35" cy="40" r="3.8" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="0.8" />
            <circle cx="93" cy="40" r="3.8" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="0.8" />
            <circle cx="64" cy="28" r="5" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="0.9" />
            <circle cx="62.5" cy="26.5" r="1.6" fill="#ffffff" />

            {/* Band faceted cabochon gems */}
            <polygon points="64,79 69,85 64,91 59,85" fill={`url(#${uid}-gem)`} stroke={spec} strokeWidth="0.7" />
            <circle cx="46" cy="84" r="3.2" fill={`url(#${uid}-gem)`} stroke={spec} strokeWidth="0.5" />
            <circle cx="82" cy="84" r="3.2" fill={`url(#${uid}-gem)`} stroke={spec} strokeWidth="0.5" />
          </g>
        );

      /* 4. 3D FACETED CRYSTAL ICOSAHEDRON POLYHEDRON */
      case 'polyhedron':
        return (
          <g>
            <circle cx="64" cy="64" r="49" fill="none" stroke={`url(#${uid}-bevel)`} strokeWidth="1.4" strokeDasharray="3 4" strokeOpacity="0.55" />
            {/* Extruded shadow */}
            <polygon points="64,17 104,41 104,87 64,111 24,87 24,41" fill="rgba(0,0,0,0.34)" transform="translate(3 5)" />

            {/* 9 individual shaded 3D triangular crystal facets! */}
            {/* Top-left bright facet */}
            <polygon points="64,15 24,40 46,56" fill={spec} fillOpacity="0.92" stroke={spec} strokeWidth="0.6" />
            {/* Top-center lit facet */}
            <polygon points="64,15 46,56 82,56" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="0.7" />
            {/* Top-right mid facet */}
            <polygon points="64,15 82,56 104,40" fill={mid} stroke={light} strokeWidth="0.6" />
            {/* Left flank facet */}
            <polygon points="24,40 24,86 46,56" fill={light} stroke={spec} strokeWidth="0.5" />
            {/* Lower-left facet */}
            <polygon points="24,86 64,111 46,56" fill={`url(#${uid}-facet-mid)`} stroke={light} strokeWidth="0.5" />
            {/* Center front hero triangular face */}
            <polygon points="46,56 82,56 64,90" fill={`url(#${uid}-gem)`} fillOpacity="0.88" stroke={spec} strokeWidth="1.1" />
            {/* Right flank shaded facet */}
            <polygon points="104,40 82,56 104,86" fill={shadow} stroke={mid} strokeWidth="0.5" />
            {/* Lower-right deep shadow facet */}
            <polygon points="104,86 64,111 82,56" fill={deep} stroke={shadow} strokeWidth="0.5" />
            {/* Bottom front facet */}
            <polygon points="46,56 64,90 64,111" fill={shadow} fillOpacity="0.72" />
            <polygon points="82,56 64,111 64,90" fill={deep} fillOpacity="0.86" />

            {/* Glowing floating vertex beads */}
            {[
              [64, 15],
              [24, 40],
              [104, 40],
              [46, 56],
              [82, 56],
              [64, 90],
              [64, 111],
            ].map(([x, y], idx) => (
              <circle key={idx} cx={x} cy={y} r={idx === 0 || idx === 3 || idx === 4 ? 3 : 2.2} fill="#ffffff" stroke={mid} strokeWidth="0.8" />
            ))}
          </g>
        );

      /* 5. 3D EMBOSSED GILDED FEATHER QUILL & MEDALLION */
      case 'quill':
        return (
          <g>
            {/* Embossed circular medallion behind quill */}
            <circle cx="64" cy="64" r="47" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="2.5" />
            <circle cx="64" cy="64" r="40" fill="none" stroke={spec} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="2 3" />

            {/* Cast drop shadow of floating quill */}
            <path
              d="M 32 98 C 44 68, 66 40, 100 22 C 92 52, 74 76, 44 92 Z"
              fill="rgba(0,0,0,0.42)"
              transform="translate(3 5)"
            />

            {/* Upper-left sunlit feather vane */}
            <path
              d="M 38 89 C 43 66, 62 39, 99 21 C 80 42, 60 66, 38 89 Z"
              fill={`url(#${uid}-facet-lit)`}
              stroke={spec}
              strokeWidth="0.8"
            />
            {/* Lower-right shaded feather vane (gives crisp 3D central crease!) */}
            <path
              d="M 99 21 C 92 50, 72 75, 43 90 L 38 89 C 60 66, 80 42, 99 21 Z"
              fill={`url(#${uid}-facet-dark)`}
              stroke={deep}
              strokeWidth="0.7"
            />

            {/* Engraved feather barb notches */}
            <g stroke={deep} strokeWidth="1" strokeOpacity="0.55">
              <line x1="76" y1="36" x2="88" y2="33" />
              <line x1="65" y1="49" x2="81" y2="48" />
              <line x1="54" y1="63" x2="72" y2="64" />
              <line x1="47" y1="74" x2="62" y2="76" />
            </g>

            {/* Dimensional curved golden quill spine & sculpted calligraphy nib */}
            <path d="M 28 101 Q 56 68 98 22" fill="none" stroke={deep} strokeWidth="3.4" strokeLinecap="round" />
            <path d="M 28 101 Q 56 68 98 22" fill="none" stroke={spec} strokeWidth="1.6" strokeLinecap="round" />

            {/* Golden pen nib tip */}
            <polygon points="24,104 35,96 31,91" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="0.8" />
            {/* Embossed ink drop accent */}
            <path d="M 39 102 C 39 98, 43 96, 43 96 C 43 96, 47 98, 47 102 A 4 4 0 1 1 39 102 Z" fill={`url(#${uid}-gem)`} />
          </g>
        );

      /* 6. 3D CARVED MONOLITHIC STONE/BRONZE STELE */
      case 'stele':
        return (
          <g>
            <circle cx="64" cy="64" r="49" fill="none" stroke={`url(#${uid}-bevel)`} strokeWidth="1.5" strokeOpacity="0.45" />
            {/* Ground shadow */}
            <ellipse cx="66" cy="106" rx="34" ry="6" fill="rgba(0,0,0,0.42)" />

            {/* 3D Side Thickness Extrusion (Right bevel wall of the slab!) */}
            <path
              d="M 86 38 C 86 26, 76 21, 64 21 L 72 24 C 84 26, 94 31, 94 42 L 92 100 L 84 100 Z"
              fill={deep}
              stroke={deep}
              strokeWidth="0.8"
            />
            {/* Stepped stone plinth base */}
            <polygon points="28,103 96,103 101,97 33,97" fill={shadow} />
            <rect x="28" y="99" width="68" height="6" rx="1" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="0.9" />

            {/* Main carved front slab face */}
            <path
              d="M 38 99 L 36 42 C 36 27, 50 21, 64 21 C 78 21, 88 27, 88 42 L 86 99 Z"
              fill={`url(#${uid}-slab)`}
              stroke={spec}
              strokeWidth="1.1"
            />
            {/* Sunlit top-left chamfer rim */}
            <path d="M 37 42 C 37 29, 49 23, 64 23" fill="none" stroke={spec} strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.8" />

            {/* Recessed carved celestial disc on upper stele */}
            <circle cx="62" cy="40" r="8.5" fill={deep} fillOpacity="0.55" />
            <circle cx="62" cy="40" r="7" fill={`url(#${uid}-gem)`} stroke={spec} strokeWidth="0.7" />

            {/* Deep intaglio carved inscription lines (dark top groove + bright lower edge = true chiseled depth!) */}
            {[56, 66, 76, 86].map((y, i) => (
              <g key={y}>
                <line x1="45" y1={y} x2={i === 3 ? 72 : 79} y2={y} stroke={deep} strokeWidth="2.4" strokeLinecap="round" />
                <line x1="45" y1={y + 1.6} x2={i === 3 ? 72 : 79} y2={y + 1.6} stroke={spec} strokeWidth="1" strokeOpacity="0.75" strokeLinecap="round" />
              </g>
            ))}
          </g>
        );

      /* 7. 3D IMPERIAL SQUARE SEAL (玉玺 / 金印) */
      case 'globe-east':
        return (
          <g>
            {/* Deep shadow behind square seal */}
            <rect x="26" y="28" width="76" height="76" rx="7" fill="rgba(0,0,0,0.42)" transform="translate(3 4)" />

            {/* 4-sided 3D beveled outer rim (top bright, left lit, right shaded, bottom deep!) */}
            <polygon points="24,24 104,24 96,32 32,32" fill={spec} />
            <polygon points="24,24 32,32 32,96 24,104" fill={light} />
            <polygon points="104,24 104,104 96,96 96,32" fill={shadow} />
            <polygon points="24,104 32,96 96,96 104,104" fill={deep} />

            {/* Recessed inner imperial lacquer dish */}
            <rect x="32" y="32" width="64" height="64" fill={`url(#${uid}-plate)`} stroke={deep} strokeWidth="1.2" />

            {/* Corner fretwork embossed brackets */}
            <path d="M 38 48 L 38 38 L 48 38 M 80 38 L 90 38 L 90 48 M 90 80 L 90 90 L 80 90 M 48 90 L 38 90 L 38 80" fill="none" stroke={light} strokeWidth="2" />

            {/* Sculpted 天圆地方 central raised ring & cross-meridians */}
            <line x1="64" y1="35" x2="64" y2="93" stroke={mid} strokeWidth="1.4" strokeOpacity="0.65" />
            <line x1="35" y1="64" x2="93" y2="64" stroke={mid} strokeWidth="1.4" strokeOpacity="0.65" />

            <circle cx="65" cy="66" r="20" fill="rgba(0,0,0,0.38)" />
            <circle cx="64" cy="64" r="20" fill="none" stroke={`url(#${uid}-bevel)`} strokeWidth="4.2" />
            <circle cx="64" cy="64" r="14" fill={`url(#${uid}-gem)`} stroke={spec} strokeWidth="1" />
            <circle cx="64" cy="64" r="5" fill={spec} />
          </g>
        );

      /* 8. 3D GRECO-ROMAN LAUREL WREATH & MARBLE STAR MEDALLION */
      case 'laurel':
        return (
          <g>
            {/* Fluted marble coin disc */}
            <circle cx="64" cy="64" r="48" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="2.6" />
            <circle cx="64" cy="64" r="42" fill="none" stroke={deep} strokeOpacity="0.25" strokeWidth="1" />

            {/* Left & right sculpted 3D laurel branches with dimensional overlapping leaves */}
            {[-1, 1].map((side) => (
              <g key={side} transform={side === 1 ? 'translate(128 0) scale(-1 1)' : undefined}>
                {/* Curved golden stem */}
                <path d="M 54 98 C 28 84, 24 46, 52 24" fill="none" stroke={shadow} strokeWidth="2.4" strokeLinecap="round" />
                {/* 5 layered 3D sculpted leaves */}
                {[
                  { x: 46, y: 88, r: -48 },
                  { x: 35, y: 74, r: -25 },
                  { x: 32, y: 58, r: -4 },
                  { x: 36, y: 42, r: 20 },
                  { x: 47, y: 29, r: 44 },
                ].map((leaf, i) => (
                  <g key={i} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.r})`}>
                    <path d="M 0,0 C -8,-5 -9,-15 0,-20 C 3,-12 3,-6 0,0 Z" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="0.4" />
                    <path d="M 0,0 C 8,-5 9,-15 0,-20 C -2,-12 -2,-6 0,0 Z" fill={`url(#${uid}-facet-dark)`} />
                  </g>
                ))}
              </g>
            ))}

            {/* 3D Draped Ribbon Tie at Bottom */}
            <polygon points="52,96 64,92 76,96 72,104 64,99 56,104" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="0.9" />

            {/* Faceted 3D Classical 5-Point Star inside wreath */}
            {[0, 72, 144, 216, 288].map((ang) => (
              <g key={ang} transform={`rotate(${ang} 64 62)`}>
                <polygon points="64,37 64,62 56,53" fill={`url(#${uid}-facet-lit)`} />
                <polygon points="64,37 72,53 64,62" fill={`url(#${uid}-facet-dark)`} />
              </g>
            ))}
            <circle cx="64" cy="62" r="4" fill={spec} />
          </g>
        );

      /* 9. 3D SOLID GLASS OPTICAL PRISM WITH DISPERSED SPECTRUM */
      case 'prism':
        return (
          <g>
            {/* Subtle orbital rings */}
            <ellipse cx="64" cy="64" rx="49" ry="18" fill="none" stroke={mid} strokeWidth="1" strokeOpacity="0.45" transform="rotate(-18 64 64)" />
            <ellipse cx="64" cy="64" rx="49" ry="18" fill="none" stroke={mid} strokeWidth="1" strokeOpacity="0.45" transform="rotate(24 64 64)" />

            {/* Incoming razor-bright white light beam */}
            <line x1="10" y1="74" x2="49" y2="57" stroke="#ffffff" strokeWidth="4.2" strokeOpacity="0.35" strokeLinecap="round" />
            <line x1="10" y1="74" x2="49" y2="57" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />

            {/* Outgoing 3D dispersed rainbow spectrum fan */}
            <polygon points="75,55 119,44 119,51 77,58" fill="#ff5e7e" fillOpacity="0.75" />
            <polygon points="77,58 119,51 119,58 79,61" fill="#ffb84d" fillOpacity="0.75" />
            <polygon points="79,61 119,58 119,65 81,64" fill="#ffe866" fillOpacity="0.75" />
            <polygon points="81,64 119,65 119,73 83,68" fill="#4ce8b2" fillOpacity="0.78" />
            <polygon points="83,68 119,73 119,82 85,72" fill="#4cc4ff" fillOpacity="0.78" />
            <polygon points="85,72 119,82 119,91 86,76" fill="#a870ff" fillOpacity="0.75" />

            {/* Ground caustic shadow beneath glass prism */}
            <ellipse cx="64" cy="96" rx="34" ry="5.5" fill="rgba(0,0,0,0.34)" />

            {/* 3D Solid Glass Prism: Left lit bevel face + Front crystal face + Right angled 3D side facet! */}
            <polygon points="62,21 98,90 88,93 56,28" fill={`url(#${uid}-facet-dark)`} fillOpacity="0.92" stroke={isLightPack ? deep : spec} strokeWidth="0.9" />
            <polygon points="62,21 29,90 88,93" fill={`url(#${uid}-glass)`} stroke={isLightPack ? mid : spec} strokeWidth="1.6" />
            {/* Internal crystal refraction facet & specular gleam */}
            <polygon points="62,21 52,91 29,90" fill={isLightPack ? '#ffffff' : '#ffffff'} fillOpacity={isLightPack ? '0.45' : '0.24'} />
            <line x1="62" y1="24" x2="34" y2="85" stroke="#ffffff" strokeWidth="2.1" strokeOpacity="0.82" strokeLinecap="round" />
            {/* Internal light refraction bar */}
            <line x1="49" y1="57" x2="79" y2="62" stroke="#ffffff" strokeWidth="2.8" strokeOpacity="0.92" />
          </g>
        );

      /* 10. 3D CELESTIAL PLANET, TRUE OVER/UNDER ORBIT RING & SPACECRAFT */
      case 'rocket':
        return (
          <g>
            {/* Outer deep-space calibration circle */}
            <circle cx="64" cy="64" r="49" fill="none" stroke={mid} strokeWidth="1" strokeDasharray="3 5" strokeOpacity="0.45" />

            {/* BACK HALF of tilted 3D planetary ring (drawn BEFORE sphere for true 3D occlusion!) */}
            <path
              d="M 18 76 A 48 16 -22 0 1 110 48"
              fill="none"
              stroke={shadow}
              strokeWidth="4.5"
              strokeOpacity="0.78"
            />

            {/* 3D Shaded Planet Sphere with specular dome & dark crescent terminator */}
            <circle cx="56" cy="68" r="27" fill="rgba(0,0,0,0.4)" transform="translate(3 4)" />
            <circle cx="56" cy="68" r="27" fill={`url(#${uid}-sphere)`} stroke={spec} strokeWidth="0.9" />
            {/* Specular atmosphere crescent */}
            <path d="M 35 55 A 24 24 0 0 1 65 44" fill="none" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.62" strokeLinecap="round" />

            {/* FRONT HALF of tilted 3D planetary ring (drawn AFTER sphere!) */}
            <path
              d="M 110 48 A 48 16 -22 0 1 18 76"
              fill="none"
              stroke={`url(#${uid}-bevel)`}
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <path
              d="M 108 49 A 48 16 -22 0 1 20 75"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeOpacity="0.72"
            />

            {/* 3D Distant Moon */}
            <circle cx="96" cy="34" r="9.5" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="0.8" />
            <circle cx="93" cy="31" r="2.6" fill="#ffffff" fillOpacity="0.65" />

            {/* 3D Metallic Rocket / Probe & Glowing Trajectory */}
            <path d="M 62 56 Q 74 39 87 35" fill="none" stroke={spec} strokeWidth="1.8" strokeDasharray="3 3" />
            <g transform="translate(83 37) rotate(36)">
              <polygon points="0,-10 5,4 0,1 -5,4" fill={spec} stroke={deep} strokeWidth="0.7" />
              <polygon points="0,-10 5,4 0,1" fill={shadow} />
              <circle cx="0" cy="-2" r="1.4" fill={accentColor} />
            </g>
          </g>
        );

      /* 11. 3D SWISS-MINTED 24K GOLD BULLION INGOT */
      case 'gold-bar':
        return (
          <g>
            {/* Subtle meridian medallion behind ingot */}
            <circle cx="64" cy="64" r="49" fill="none" stroke={`url(#${uid}-bevel)`} strokeWidth="1.5" strokeOpacity="0.55" />
            {/* Cast shadow under heavy bullion bar */}
            <polygon points="22,88 108,88 100,44 30,44" fill="rgba(40, 24, 4, 0.36)" transform="translate(3 6)" />

            {/* 4 Sloped 3D Trapezoidal Chamfer Sides of the Gold Ingot */}
            {/* Top bright sunlit bevel */}
            <polygon points="28,39 100,39 92,48 36,48" fill="#fff8d6" stroke={mid} strokeWidth="0.6" />
            {/* Left sunlit sloped wall */}
            <polygon points="28,39 36,48 29,82 18,90" fill={`url(#${uid}-facet-lit)`} stroke={spec} strokeWidth="0.6" />
            {/* Right shaded sloped wall */}
            <polygon points="100,39 110,90 99,82 92,48" fill={shadow} stroke={deep} strokeWidth="0.6" />
            {/* Bottom deep shaded bevel */}
            <polygon points="18,90 29,82 99,82 110,90" fill={deep} />

            {/* Flat brushed-gold top plateau of the ingot */}
            <polygon points="36,48 92,48 99,82 29,82" fill={`url(#${uid}-bevel)`} stroke="#fff3be" strokeWidth="0.9" />
            {/* Recessed inner hallmark stamp frame */}
            <polygon points="41,53 87,53 92,77 36,77" fill="none" stroke={deep} strokeWidth="1.2" strokeOpacity="0.65" />
            <polygon points="42,54 88,54 93,78 37,78" fill="none" stroke="#fff9de" strokeWidth="0.8" strokeOpacity="0.7" />

            {/* Embossed 24K Hallmark */}
            <text
              x="64"
              y="69"
              fill={deep}
              fontSize="16"
              fontFamily="Cinzel, serif"
              textAnchor="middle"
              fontWeight="800"
              transform="translate(0.6 0.9)"
            >
              24K
            </text>
            <text
              x="64"
              y="69"
              fill="#fff7d6"
              fontSize="16"
              fontFamily="Cinzel, serif"
              textAnchor="middle"
              fontWeight="800"
            >
              24K
            </text>
            <text
              x="64"
              y="76"
              fill={deep}
              fontSize="5.8"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              fontWeight="700"
              letterSpacing="1.4"
            >
              999.9 FINE
            </text>
          </g>
        );

      /* 12. 3D FRACTURED ISOMETRIC 404 GLITCH CONTAINMENT CUBE */
      case 'glitch':
        return (
          <g>
            {/* Chromatic RGB offset floating hologram ghost layers */}
            <polygon points="64,18 102,40 102,84 64,106 26,84 26,40" fill="none" stroke="#ff3d7f" strokeWidth="1.8" strokeOpacity="0.75" transform="translate(-4 -2)" />
            <polygon points="64,18 102,40 102,84 64,106 26,84 26,40" fill="none" stroke="#5df5d8" strokeWidth="1.8" strokeOpacity="0.75" transform="translate(4 2)" />

            {/* 3D Isometric Containment Cube Faces */}
            <polygon points="64,20 100,40 64,60 28,40" fill="#2c234d" stroke="#5df5d8" strokeWidth="1.2" />
            <polygon points="28,40 64,60 64,102 28,82" fill="#18122e" stroke="#ff4f8b" strokeWidth="1" />
            <polygon points="100,40 64,60 64,102 100,82" fill="#0e0a1c" stroke="#5df5d8" strokeWidth="1" />

            {/* Glowing holographic fracture pulse bursting across cube */}
            <path
              d="M 24 62 L 45 62 L 53 41 L 64 84 L 74 52 L 83 68 L 104 68"
              fill="none"
              stroke="#ff4f8b"
              strokeWidth="4"
              strokeOpacity="0.45"
              transform="translate(-1.5 1)"
            />
            <path
              d="M 24 62 L 45 62 L 53 41 L 64 84 L 74 52 L 83 68 L 104 68"
              fill="none"
              stroke="#5df5d8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="40" y="84" width="48" height="14" rx="2" fill="#0a0814" stroke="#ff4f8b" strokeWidth="1" />
            <text
              x="64"
              y="94"
              fill="#5df5d8"
              fontSize="9.5"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="middle"
              fontWeight="700"
            >
              404 // EX
            </text>
          </g>
        );

      /* 13. 3D ENIGMATIC VAULT MONOLITH MYSTERY LOCK */
      case 'mystery':
        return (
          <g>
            {/* Outer orbiting vault cipher rings */}
            <circle cx="64" cy="64" r="49" fill="none" stroke={mid} strokeWidth="1.8" strokeDasharray="6 4" strokeOpacity="0.65" />
            <circle cx="64" cy="64" r="42" fill={`url(#${uid}-plate)`} stroke={`url(#${uid}-bevel)`} strokeWidth="2.8" />

            {/* 4 Sculpted Metallic Vault Clamps */}
            {[0, 90, 180, 270].map((rot) => (
              <g key={rot} transform={`rotate(${rot} 64 64)`}>
                <polygon points="58,15 70,15 67,25 61,25" fill={`url(#${uid}-bevel)`} stroke={deep} strokeWidth="0.8" />
              </g>
            ))}

            {/* Deep recessed mystery keyhole disc */}
            <circle cx="64" cy="64" r="30" fill="#0b0c15" stroke={spec} strokeWidth="1.2" strokeOpacity="0.7" />
            <circle cx="64" cy="64" r="24" fill={`url(#${uid}-gem)`} fillOpacity="0.28" />

            {/* Floating 3D Embossed "?" */}
            <text
              x="64"
              y="78"
              fill="rgba(0,0,0,0.8)"
              fontSize="40"
              fontFamily="Cinzel, serif"
              textAnchor="middle"
              fontWeight="800"
              transform="translate(2 3)"
            >
              ?
            </text>
            <text
              x="64"
              y="78"
              fill={`url(#${uid}-bevel)`}
              fontSize="40"
              fontFamily="Cinzel, serif"
              textAnchor="middle"
              fontWeight="800"
              stroke="#ffffff"
              strokeWidth="0.5"
            >
              ?
            </text>
          </g>
        );

      /* 14. 3D RELATIVISTIC GARGANTUA BLACK HOLE SINGULARITY */
      case 'singularity':
      default:
        return (
          <g>
            {/* Gravitational lensing outer halo */}
            <circle cx="64" cy="64" r="48" fill="none" stroke={mid} strokeWidth="1.2" strokeDasharray="3 5" strokeOpacity="0.55" />

            {/* Upper gravitationally-lensed accretion arch curving OVER the event horizon */}
            <path
              d="M 35 62 A 29 29 0 0 1 93 62"
              fill="none"
              stroke={`url(#${uid}-singularity-arc)`}
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            {/* Back tilted accretion ring (behind horizon) */}
            <path
              d="M 12 72 A 54 16 -16 0 1 116 56"
              fill="none"
              stroke={accentColor}
              strokeWidth="5"
              strokeOpacity="0.58"
            />

            {/* Pitch-black spherical Event Horizon with blinding white-cyan photon ring */}
            <circle cx="64" cy="64" r="21" fill="#040308" stroke="#ffffff" strokeWidth="2.2" />
            <circle cx="64" cy="64" r="23.5" fill="none" stroke="#7ffce8" strokeWidth="1.4" strokeOpacity="0.85" />
            <circle cx="64" cy="64" r="19.5" fill="#020106" />

            {/* Blazing foreground relativistic accretion disk crossing IN FRONT of event horizon! */}
            <path
              d="M 116 56 A 54 16 -16 0 1 12 72"
              fill="none"
              stroke={`url(#${uid}-singularity-arc)`}
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <path
              d="M 113 57 A 54 16 -16 0 1 15 71"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2"
              strokeOpacity="0.92"
              strokeLinecap="round"
            />

            {/* Orbiting Hawking starlight sparks */}
            <circle cx="24" cy="40" r="2.2" fill="#7ffce8" />
            <circle cx="104" cy="84" r="2.5" fill="#ffd970" />
            <circle cx="98" cy="34" r="1.8" fill="#ffffff" />
          </g>
        );
    }
  };

  return (
    <div
      className={`relative ${sizeClass} flex items-center justify-center`}
      style={{ transformStyle: 'preserve-3d' }}
    >
      {/* Dynamic soft ambient halo behind sculpted emblem */}
      {!locked && (
        <div
          className={`absolute inset-2 rounded-full blur-2xl pointer-events-none ${
            isLightPack ? 'opacity-28' : 'opacity-42'
          }`}
          style={{
            background: `radial-gradient(circle, ${accentColor} 0%, ${foilHighlight}44 55%, transparent 75%)`,
            transform: `translate3d(${shShiftX}px, ${shShiftY}px, 0px)`,
          }}
        />
      )}

      {/* Raised 3D Sculpted SVG Emblem with live tilt parallax */}
      <svg
        viewBox="0 0 128 128"
        className={`relative z-10 ${sizeClass} overflow-visible`}
        style={{
          transform: `translate3d(${fgShiftX}px, ${fgShiftY}px, 16px)`,
          filter: isLightPack
            ? `drop-shadow(${2 + shShiftX * 0.4}px ${5 + shShiftY * 0.4}px 6px rgba(42, 28, 12, 0.28))`
            : `drop-shadow(${2 + shShiftX * 0.4}px ${7 + shShiftY * 0.4}px 10px rgba(0, 0, 0, 0.72))`,
          transition: 'transform 120ms ease-out, filter 120ms ease-out',
        }}
      >
        <defs>
          {/* Main directional metallic bevel gradient (top-left bright -> mid -> bottom-right deep) */}
          <linearGradient id={`${uid}-bevel`} x1="12%" y1="8%" x2="88%" y2="92%">
            <stop offset="0%" stopColor={spec} />
            <stop offset="32%" stopColor={light} />
            <stop offset="62%" stopColor={mid} />
            <stop offset="100%" stopColor={shadow} />
          </linearGradient>

          <linearGradient id={`${uid}-facet-lit`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={spec} />
            <stop offset="55%" stopColor={light} />
            <stop offset="100%" stopColor={mid} />
          </linearGradient>

          <linearGradient id={`${uid}-facet-mid`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={light} />
            <stop offset="100%" stopColor={shadow} />
          </linearGradient>

          <linearGradient id={`${uid}-facet-dark`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={mid} />
            <stop offset="55%" stopColor={shadow} />
            <stop offset="100%" stopColor={deep} />
          </linearGradient>

          {/* Recessed medallion base plate */}
          <radialGradient id={`${uid}-plate`} cx="32%" cy="28%" r="74%">
            <stop offset="0%" stopColor={plateLight} />
            <stop offset="68%" stopColor={foilPrimary} />
            <stop offset="100%" stopColor={plateDark} />
          </radialGradient>

          {/* Domed cabochon gemstone gradient */}
          <radialGradient id={`${uid}-gem`} cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="28%" stopColor={accLight} />
            <stop offset="68%" stopColor={accentColor} />
            <stop offset="100%" stopColor={accDeep} />
          </radialGradient>

          {/* Glossy molded wax seal gradient */}
          <radialGradient id={`${uid}-wax`} cx="32%" cy="26%" r="76%">
            <stop offset="0%" stopColor={accLight} />
            <stop offset="45%" stopColor={accentColor} />
            <stop offset="82%" stopColor={accShadow} />
            <stop offset="100%" stopColor={accDeep} />
          </radialGradient>

          <radialGradient id={`${uid}-wax-inner`} cx="68%" cy="72%" r="72%">
            <stop offset="0%" stopColor={accentColor} />
            <stop offset="65%" stopColor={accShadow} />
            <stop offset="100%" stopColor={accDeep} />
          </radialGradient>

          {/* Carved monolithic slab gradient */}
          <linearGradient id={`${uid}-slab`} x1="15%" y1="8%" x2="85%" y2="95%">
            <stop offset="0%" stopColor={light} />
            <stop offset="44%" stopColor={mid} />
            <stop offset="100%" stopColor={shadow} />
          </linearGradient>

          {/* Translucent optical glass prism gradient */}
          <linearGradient id={`${uid}-glass`} x1="18%" y1="12%" x2="86%" y2="92%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
            <stop offset="35%" stopColor={spec} stopOpacity="0.62" />
            <stop offset="72%" stopColor={accLight} stopOpacity="0.45" />
            <stop offset="100%" stopColor={mid} stopOpacity="0.72" />
          </linearGradient>

          {/* Shaded celestial sphere gradient */}
          <radialGradient id={`${uid}-sphere`} cx="30%" cy="26%" r="72%">
            <stop offset="0%" stopColor={spec} />
            <stop offset="32%" stopColor={accLight} />
            <stop offset="66%" stopColor={shadow} />
            <stop offset="100%" stopColor="#091024" />
          </radialGradient>

          {/* Relativistic rainbow accretion arc gradient */}
          <linearGradient id={`${uid}-singularity-arc`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#7ffce8" />
            <stop offset="28%" stopColor="#a78bfa" />
            <stop offset="52%" stopColor="#fff3b0" />
            <stop offset="78%" stopColor="#ff6b9d" />
            <stop offset="100%" stopColor="#7ffce8" />
          </linearGradient>
        </defs>

        {renderSculptedBody()}
      </svg>
    </div>
  );
};
