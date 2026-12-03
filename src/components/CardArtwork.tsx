import React, { useMemo } from 'react';
import type { CardDefinition } from '../types/game';

interface CardArtworkProps {
  card: CardDefinition;
  compact?: boolean;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Bespoke museum copperplate / mezzotint vector engraving illustration engine.
 * Every card gets a deterministic geometric constellation, motif artwork, archival glyph,
 * and engraved corner framing. Custom Anomaly cards with uploaded/linked portraits render
 * inside an archival specimen mount.
 */
export const CardArtwork: React.FC<CardArtworkProps> = React.memo(({ card, compact = false }) => {
  const seed = useMemo(() => hashSeed(card.id + card.englishName), [card.id, card.englishName]);
  const { motif, primary, secondary, accent, glyph, customImageUrl } = card.art;

  // Deterministic background starfield coordinates (using unsigned shifts so radius is always > 0)
  const stars = useMemo(() => {
    const arr: { cx: number; cy: number; r: number; o: number }[] = [];
    let s = seed >>> 0;
    for (let i = 0; i < 18; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const cx = 14 + (s % 192);
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const cy = 12 + (s % 136);
      const r = 0.65 + ((s >>> 8) % 14) / 10;
      const o = 0.24 + ((s >>> 12) % 55) / 100;
      arr.push({ cx, cy, r, o });
    }
    return arr;
  }, [seed]);

  const gradId = `art-g-${card.id.replace(/[^a-zA-Z0-9]/g, '')}`;

  const renderMotif = () => {
    switch (motif) {
      case 'prism-optics':
        return (
          <g stroke={accent} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <line x1="16" y1="88" x2="94" y2="74" stroke="#f7efe0" strokeWidth="2.2" opacity="0.9" />
            <line x1="126" y1="68" x2="206" y2="44" stroke="#ff7a7a" strokeWidth="1.5" opacity="0.85" />
            <line x1="128" y1="73" x2="208" y2="62" stroke="#f5cb69" strokeWidth="1.5" opacity="0.85" />
            <line x1="129" y1="78" x2="208" y2="80" stroke="#75f0c8" strokeWidth="1.5" opacity="0.85" />
            <line x1="127" y1="83" x2="206" y2="98" stroke="#78b8ff" strokeWidth="1.5" opacity="0.85" />
            <polygon points="110,28 148,108 72,108" fill={`${accent}14`} stroke={accent} strokeWidth="1.8" />
            <polygon points="110,42 136,99 84,99" stroke={accent} strokeWidth="0.7" opacity="0.45" />
            <circle cx="110" cy="78" r="46" stroke={accent} strokeWidth="0.6" strokeDasharray="3 4" opacity="0.4" />
          </g>
        );

      case 'calculus-curve':
        return (
          <g stroke={accent} fill="none">
            <line x1="28" y1="112" x2="192" y2="112" strokeWidth="0.9" opacity="0.45" />
            <line x1="56" y1="24" x2="56" y2="124" strokeWidth="0.9" opacity="0.45" />
            {/* Riemann integration rectangles */}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const rx = 64 + i * 16;
              const rh = 18 + Math.round(Math.sin((i + 1) * 0.55) * 42 + i * 5);
              return (
                <rect
                  key={i}
                  x={rx}
                  y={112 - rh}
                  width="14"
                  height={rh}
                  fill={`${accent}1c`}
                  stroke={accent}
                  strokeWidth="0.7"
                  opacity="0.7"
                />
              );
            })}
            <path d="M 32 106 C 68 104, 88 38, 128 54 C 154 64, 170 30, 194 26" strokeWidth="2.1" />
            <line x1="76" y1="90" x2="152" y2="28" stroke="#f7ecd8" strokeWidth="1" strokeDasharray="4 3" opacity="0.8" />
            <circle cx="114" cy="59" r="3.5" fill={accent} />
          </g>
        );

      case 'infinity-spiral':
        return (
          <g stroke={accent} fill="none">
            <circle cx="110" cy="76" r="52" strokeWidth="0.7" strokeDasharray="2 4" opacity="0.4" />
            <path
              d="M 110 76 C 110 56, 138 56, 138 76 C 138 96, 110 96, 94 76 C 78 56, 56 62, 56 76 C 56 94, 78 100, 94 76 C 110 52, 164 46, 164 76 C 164 106, 120 112, 92 94"
              strokeWidth="1.8"
            />
            <rect x="66" y="42" width="88" height="68" strokeWidth="0.65" opacity="0.32" />
            <line x1="120" y1="42" x2="120" y2="110" strokeWidth="0.6" opacity="0.3" />
            <line x1="120" y1="84" x2="154" y2="84" strokeWidth="0.6" opacity="0.3" />
            <circle cx="110" cy="76" r="4" fill={accent} />
          </g>
        );

      case 'polyhedron':
        return (
          <g stroke={accent} fill="none" strokeLinejoin="round">
            <circle cx="110" cy="76" r="52" strokeWidth="0.6" opacity="0.3" />
            <polygon points="110,24 156,50 156,102 110,128 64,102 64,50" fill={`${accent}12`} strokeWidth="1.7" />
            <polygon points="110,24 146,84 74,84" strokeWidth="1.2" opacity="0.85" />
            <polygon points="110,128 146,68 74,68" strokeWidth="0.9" opacity="0.55" />
            <line x1="110" y1="24" x2="110" y2="128" strokeWidth="0.7" opacity="0.45" />
            <line x1="64" y1="50" x2="156" y2="102" strokeWidth="0.7" opacity="0.45" />
            <line x1="156" y1="50" x2="64" y2="102" strokeWidth="0.7" opacity="0.45" />
            <circle cx="110" cy="76" r="3.5" fill={accent} />
          </g>
        );

      case 'turing-tape':
        return (
          <g stroke={accent} fill="none">
            <rect x="20" y="56" width="180" height="34" fill={`${accent}10`} strokeWidth="1.4" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <g key={i}>
                <line x1={42 + i * 22} y1="56" x2={42 + i * 22} y2="90" strokeWidth="0.8" opacity="0.5" />
                <text
                  x={31 + i * 22}
                  y="78"
                  fill={i === 3 ? '#fff' : accent}
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                  opacity={i === 3 ? 1 : 0.72}
                >
                  {(seed + i) % 2}
                </text>
              </g>
            ))}
            {/* Read/Write head */}
            <polygon points="97,36 109,53 85,53" fill={accent} opacity="0.9" />
            <rect x="82" y="24" width="30" height="12" strokeWidth="1.1" />
            <path d="M 97 94 L 97 114 L 154 114" strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
            <circle cx="158" cy="114" r="4" strokeWidth="1.2" />
          </g>
        );

      case 'prime-lattice':
        return (
          <g stroke={accent} fill="none">
            <line x1="110" y1="18" x2="110" y2="132" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.9" />
            <line x1="28" y1="76" x2="192" y2="76" strokeWidth="0.7" opacity="0.4" />
            {[32, 50, 64, 88, 104, 120].map((y, idx) => (
              <g key={y}>
                <circle cx="110" cy={y} r={idx % 2 === 0 ? 4.2 : 3} fill={accent} />
                <circle cx="110" cy={y} r={10 + idx * 4} strokeWidth="0.6" opacity="0.28" />
              </g>
            ))}
            <path d="M 38 76 Q 74 28, 110 76 T 182 76" strokeWidth="1.3" opacity="0.8" />
            <path d="M 38 76 Q 74 124, 110 76 T 182 76" strokeWidth="0.9" opacity="0.45" />
          </g>
        );

      case 'atom-orbital':
        return (
          <g stroke={accent} fill="none">
            <ellipse cx="110" cy="76" rx="58" ry="22" strokeWidth="1.3" opacity="0.85" />
            <ellipse cx="110" cy="76" rx="58" ry="22" transform="rotate(60 110 76)" strokeWidth="1.3" opacity="0.85" />
            <ellipse cx="110" cy="76" rx="58" ry="22" transform="rotate(120 110 76)" strokeWidth="1.3" opacity="0.85" />
            <circle cx="110" cy="76" r="10" fill={`${accent}33`} strokeWidth="1.5" />
            <circle cx="110" cy="76" r="4" fill={accent} />
            <circle cx="164" cy="76" r="3" fill="#fff" />
            <circle cx="82" cy="36" r="2.6" fill={accent} />
            <circle cx="84" cy="116" r="2.6" fill={accent} />
          </g>
        );

      case 'double-helix':
        return (
          <g stroke={accent} fill="none">
            <path d="M 74 20 C 148 42, 72 68, 146 92 C 110 108, 86 118, 76 132" strokeWidth="2" />
            <path d="M 146 20 C 72 42, 148 68, 74 92 C 110 108, 134 118, 144 132" strokeWidth="2" opacity="0.72" />
            {[32, 46, 60, 74, 88, 102, 116].map((y, idx) => {
              const span = Math.abs(Math.sin((idx + 0.5) * 0.72)) * 34;
              return (
                <g key={y}>
                  <line x1={110 - span} y1={y} x2={110 + span} y2={y} strokeWidth="1.2" opacity="0.65" />
                  <circle cx={110 - span} cy={y} r="2.2" fill={accent} />
                  <circle cx={110 + span} cy={y} r="2.2" fill="#f7edd9" />
                </g>
              );
            })}
          </g>
        );

      case 'spacetime-grid':
        return (
          <g stroke={accent} fill="none">
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const y = 30 + i * 18;
              const dip = i === 2 || i === 3 ? 28 : 14;
              return (
                <path
                  key={i}
                  d={`M 24 ${y} Q 110 ${y + dip}, 196 ${y}`}
                  strokeWidth={i === 2 ? 1.4 : 0.8}
                  opacity={i === 2 ? 0.88 : 0.45}
                />
              );
            })}
            {[46, 78, 110, 142, 174].map((x) => (
              <path
                key={x}
                d={`M ${x} 24 Q 110 78, ${x} 130`}
                strokeWidth="0.75"
                opacity="0.4"
              />
            ))}
            <circle cx="110" cy="64" r="16" fill={`${accent}28`} strokeWidth="1.8" />
            <circle cx="110" cy="64" r="6" fill={accent} />
          </g>
        );

      case 'telescope-dome':
        return (
          <g stroke={accent} fill="none" strokeLinecap="round">
            <path d="M 46 122 L 174 122" strokeWidth="1.3" opacity="0.6" />
            <path d="M 62 122 A 48 48 0 0 1 158 122" fill={`${accent}12`} strokeWidth="1.6" />
            <line x1="112" y1="90" x2="168" y2="34" strokeWidth="4" />
            <line x1="112" y1="90" x2="168" y2="34" stroke="#111" strokeWidth="1.4" />
            <circle cx="174" cy="28" r="5" fill={accent} opacity="0.9" />
            <circle cx="174" cy="28" r="12" strokeWidth="0.7" opacity="0.45" />
            <circle cx="52" cy="40" r="14" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.5" />
          </g>
        );

      case 'voltaic-coil':
        return (
          <g stroke={accent} fill="none" strokeLinejoin="round">
            <rect x="86" y="48" width="48" height="68" rx="4" fill={`${accent}12`} strokeWidth="1.4" />
            {[58, 68, 78, 88, 98, 108].map((y) => (
              <line key={y} x1="86" y1={y} x2="134" y2={y} strokeWidth="1.2" opacity="0.7" />
            ))}
            <ellipse cx="110" cy="40" rx="34" ry="9" fill={`${accent}22`} strokeWidth="1.8" />
            <polyline points="110,20 124,30 114,34 134,44" stroke="#fff" strokeWidth="1.6" />
            <polyline points="72,38 56,28 64,22 46,16" stroke={accent} strokeWidth="1.3" />
            <polyline points="148,38 164,26 156,20 176,16" stroke={accent} strokeWidth="1.3" />
          </g>
        );

      case 'flask-alembic':
        return (
          <g stroke={accent} fill="none">
            <path d="M 96 28 L 124 28 M 101 28 L 101 58 L 68 114 C 65 119, 69 124, 75 124 L 145 124 C 151 124, 155 119, 152 114 L 119 58 L 119 28" strokeWidth="1.8" />
            <path d="M 79 98 Q 110 90, 141 98 L 148 116 C 149 119, 147 121, 143 121 L 77 121 C 73 121, 71 119, 72 116 Z" fill={`${accent}2b`} strokeWidth="1" />
            <circle cx="102" cy="108" r="3" fill={accent} />
            <circle cx="122" cy="104" r="2.2" fill="#fff" opacity="0.8" />
            <circle cx="110" cy="78" r="2.6" strokeWidth="1" opacity="0.7" />
            <circle cx="115" cy="42" r="2" strokeWidth="0.9" opacity="0.5" />
          </g>
        );

      case 'quill-manuscript':
      case 'chronicle-scroll':
        return (
          <g stroke={accent} fill="none" strokeLinecap="round">
            <rect x="52" y="28" width="116" height="96" rx="4" fill={`${accent}10`} strokeWidth="1.5" />
            <line x1="68" y1="48" x2="144" y2="48" strokeWidth="1.1" opacity="0.65" />
            <line x1="68" y1="62" x2="152" y2="62" strokeWidth="1" opacity="0.5" />
            <line x1="68" y1="76" x2="136" y2="76" strokeWidth="1" opacity="0.5" />
            <line x1="68" y1="90" x2="148" y2="90" strokeWidth="1" opacity="0.45" />
            <line x1="68" y1="104" x2="118" y2="104" strokeWidth="1" opacity="0.45" />
            {/* Feather Quill */}
            <path d="M 122 104 C 138 72, 162 42, 184 22 C 174 52, 156 76, 128 100 Z" fill={`${accent}30`} strokeWidth="1.6" />
            <line x1="118" y1="112" x2="180" y2="26" stroke="#f7edd9" strokeWidth="1.3" />
          </g>
        );

      case 'lyre-harmony':
        return (
          <g stroke={accent} fill="none">
            <path d="M 74 34 C 58 58, 66 96, 86 112 L 134 112 C 154 96, 162 58, 146 34" strokeWidth="2.1" />
            <line x1="72" y1="38" x2="148" y2="38" strokeWidth="2.2" />
            <rect x="84" y="106" width="52" height="16" rx="4" fill={`${accent}24`} strokeWidth="1.5" />
            {[94, 102, 110, 118, 126].map((x) => (
              <line key={x} x1={x} y1="38" x2={x} y2="106" strokeWidth="0.9" opacity="0.75" />
            ))}
            <path d="M 30 78 Q 52 54, 74 78 T 146 78 T 192 78" strokeWidth="0.8" opacity="0.35" />
          </g>
        );

      case 'theatre-mask':
        return (
          <g stroke={accent} fill="none">
            <path d="M 60 36 C 60 28, 106 28, 106 36 L 106 78 C 106 102, 83 116, 83 116 C 83 116, 60 102, 60 78 Z" fill={`${accent}14`} strokeWidth="1.6" />
            <path d="M 72 62 Q 77 56, 82 62 M 86 62 Q 91 56, 96 62" strokeWidth="1.4" />
            <path d="M 73 84 Q 83 96, 93 84" strokeWidth="1.5" />
            <path d="M 114 44 C 114 36, 160 36, 160 44 L 160 86 C 160 110, 137 124, 137 124 C 137 124, 114 110, 114 86 Z" fill={`${accent}1f`} strokeWidth="1.6" />
            <path d="M 126 70 Q 131 75, 136 70 M 140 70 Q 145 75, 150 70" strokeWidth="1.4" />
            <path d="M 127 98 Q 137 88, 147 98" strokeWidth="1.5" />
          </g>
        );

      case 'vitruvian-frame':
        return (
          <g stroke={accent} fill="none">
            <circle cx="110" cy="76" r="50" strokeWidth="1.5" />
            <rect x="68" y="34" width="84" height="84" strokeWidth="1.3" opacity="0.82" />
            <line x1="68" y1="34" x2="152" y2="118" strokeWidth="0.7" opacity="0.4" />
            <line x1="152" y1="34" x2="68" y2="118" strokeWidth="0.7" opacity="0.4" />
            <circle cx="110" cy="50" r="9" strokeWidth="1.4" />
            <line x1="110" y1="59" x2="110" y2="92" strokeWidth="1.6" />
            <line x1="72" y1="68" x2="148" y2="68" strokeWidth="1.4" />
            <line x1="78" y1="54" x2="142" y2="54" strokeWidth="0.9" opacity="0.6" />
            <line x1="110" y1="92" x2="90" y2="118" strokeWidth="1.4" />
            <line x1="110" y1="92" x2="130" y2="118" strokeWidth="1.4" />
          </g>
        );

      case 'paint-palette':
        return (
          <g stroke={accent} fill="none">
            <path d="M 110 26 C 68 26, 46 54, 48 82 C 50 112, 82 126, 114 124 C 132 123, 140 112, 134 102 C 128 94, 144 88, 156 84 C 174 78, 164 26, 110 26 Z" fill={`${accent}14`} strokeWidth="1.7" />
            <circle cx="80" cy="56" r="6" fill="#e67e68" stroke="none" opacity="0.85" />
            <circle cx="106" cy="44" r="6" fill="#f0c462" stroke="none" opacity="0.85" />
            <circle cx="134" cy="52" r="6" fill="#6cc8d9" stroke="none" opacity="0.85" />
            <circle cx="72" cy="84" r="5.5" fill="#9a82e0" stroke="none" opacity="0.85" />
            <circle cx="100" cy="102" r="8" fill={primary} strokeWidth="1.4" />
          </g>
        );

      case 'print-woodcut':
        return (
          <g stroke={accent} fill="none">
            <rect x="44" y="24" width="132" height="104" strokeWidth="1.4" />
            <path d="M 44 102 C 66 78, 92 66, 118 82 C 138 94, 154 76, 176 86" strokeWidth="1.8" />
            <path d="M 44 114 C 72 94, 104 88, 132 104 C 148 112, 162 102, 176 108" strokeWidth="1.3" opacity="0.7" />
            <path d="M 74 80 C 80 54, 102 42, 124 54 C 110 56, 102 64, 98 78" fill={`${accent}26`} strokeWidth="1.6" />
            <polygon points="122,94 144,62 166,94" fill={`${accent}18`} strokeWidth="1.3" />
            <circle cx="74" cy="44" r="8" fill={`${accent}30`} strokeWidth="1.2" />
          </g>
        );

      case 'greek-column':
      case 'laurel-bust':
        return (
          <g stroke={accent} fill="none">
            <rect x="64" y="28" width="92" height="10" fill={`${accent}18`} strokeWidth="1.4" />
            <circle cx="72" cy="44" r="7" strokeWidth="1.4" />
            <circle cx="148" cy="44" r="7" strokeWidth="1.4" />
            <rect x="78" y="42" width="64" height="74" fill={`${accent}10`} strokeWidth="1.5" />
            {[90, 102, 114, 126].map((x) => (
              <line key={x} x1={x} y1="44" x2={x} y2="114" strokeWidth="0.9" opacity="0.6" />
            ))}
            <rect x="62" y="116" width="96" height="10" fill={`${accent}20`} strokeWidth="1.5" />
          </g>
        );

      case 'imperial-seal':
        return (
          <g stroke={accent} fill="none">
            <polygon points="110,20 124,46 154,40 144,68 168,86 140,98 144,126 110,114 76,126 80,98 52,86 76,68 66,40 96,46" fill={`${accent}16`} strokeWidth="1.4" />
            <circle cx="110" cy="76" r="34" fill={`${primary}aa`} strokeWidth="1.6" />
            <circle cx="110" cy="76" r="26" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.7" />
            <path d="M 94 84 L 98 62 L 110 72 L 122 62 L 126 84 Z" fill={`${accent}36`} strokeWidth="1.4" />
          </g>
        );

      case 'scales-justice':
        return (
          <g stroke={accent} fill="none">
            <line x1="110" y1="24" x2="110" y2="122" strokeWidth="1.8" />
            <line x1="84" y1="122" x2="136" y2="122" strokeWidth="2.2" />
            <line x1="56" y1="44" x2="164" y2="44" strokeWidth="1.8" />
            <line x1="60" y1="44" x2="46" y2="86" strokeWidth="1" />
            <line x1="60" y1="44" x2="74" y2="86" strokeWidth="1" />
            <path d="M 42 86 Q 60 100, 78 86 Z" fill={`${accent}24`} strokeWidth="1.4" />
            <line x1="160" y1="44" x2="146" y2="86" strokeWidth="1" />
            <line x1="160" y1="44" x2="174" y2="86" strokeWidth="1" />
            <path d="M 142 86 Q 160 100, 178 86 Z" fill={`${accent}24`} strokeWidth="1.4" />
            <circle cx="110" cy="30" r="4.5" fill={accent} />
          </g>
        );

      case 'compass-voyage':
      case 'compass-rose':
        return (
          <g stroke={accent} fill="none">
            <circle cx="110" cy="76" r="52" strokeWidth="1.4" />
            <circle cx="110" cy="76" r="44" strokeWidth="0.7" strokeDasharray="2 4" opacity="0.6" />
            <polygon points="110,22 119,67 164,76 119,85 110,130 101,85 56,76 101,67" fill={`${accent}1c`} strokeWidth="1.4" />
            <polygon points="110,36 114,72 150,76 114,80 110,116 106,80 70,76 106,72" fill={`${accent}35`} stroke="none" />
            <circle cx="110" cy="76" r="5" fill="#f7eedb" />
          </g>
        );

      case 'rosetta-stele':
      case 'clay-tablet':
        return (
          <g stroke={accent} fill="none">
            <path d="M 70 124 L 66 44 C 66 28, 92 24, 114 24 C 138 24, 152 34, 154 52 L 150 124 Z" fill={`${accent}15`} strokeWidth="1.8" />
            <line x1="76" y1="54" x2="144" y2="54" strokeWidth="0.9" opacity="0.6" />
            <line x1="76" y1="84" x2="144" y2="84" strokeWidth="0.9" opacity="0.6" />
            {[38, 46, 64, 72, 94, 102, 112].map((y) => (
              <line key={y} x1="80" y1={y} x2="140" y2={y} strokeWidth="1.1" strokeDasharray="6 3 2 3" opacity="0.65" />
            ))}
          </g>
        );

      case 'bronze-gear':
        return (
          <g stroke={accent} fill="none">
            <circle cx="96" cy="76" r="34" fill={`${accent}14`} strokeWidth="2" strokeDasharray="6 4" />
            <circle cx="96" cy="76" r="24" strokeWidth="1.2" />
            <circle cx="96" cy="76" r="8" strokeWidth="1.4" />
            <line x1="96" y1="52" x2="96" y2="100" strokeWidth="1.1" />
            <line x1="72" y1="76" x2="120" y2="76" strokeWidth="1.1" />
            <circle cx="146" cy="60" r="20" fill={`${accent}1a`} strokeWidth="1.8" strokeDasharray="5 3" />
            <circle cx="146" cy="60" r="7" strokeWidth="1.2" />
            <circle cx="144" cy="102" r="14" strokeWidth="1.4" strokeDasharray="4 3" />
          </g>
        );

      case 'porcelain-vessel':
      case 'jade-bi':
        return (
          <g stroke={accent} fill="none">
            <path d="M 92 26 L 128 26 L 122 44 C 148 56, 154 92, 136 122 L 84 122 C 66 92, 72 56, 98 44 Z" fill={`${accent}16`} strokeWidth="1.8" />
            <path d="M 76 74 Q 110 88, 144 74" strokeWidth="1.1" opacity="0.7" />
            <path d="M 78 92 Q 110 104, 142 92" strokeWidth="1.1" opacity="0.7" />
            <circle cx="110" cy="68" r="10" strokeWidth="1.1" opacity="0.75" />
          </g>
        );

      case 'ancient-sword':
        return (
          <g stroke={accent} fill="none">
            <circle cx="110" cy="76" r="46" strokeWidth="0.7" strokeDasharray="3 4" opacity="0.4" />
            <polygon points="110,18 119,86 110,94 101,86" fill={`${accent}24`} strokeWidth="1.6" />
            <line x1="110" y1="22" x2="110" y2="92" stroke="#f7eedd" strokeWidth="1" />
            <rect x="86" y="88" width="48" height="7" rx="2" fill={`${accent}35`} strokeWidth="1.4" />
            <rect x="106" y="95" width="8" height="24" strokeWidth="1.4" />
            <circle cx="110" cy="123" r="6" fill={`${accent}30`} strokeWidth="1.4" />
          </g>
        );

      case 'rocket-trajectory':
        return (
          <g stroke={accent} fill="none">
            <circle cx="54" cy="108" r="22" fill={`${accent}1c`} strokeWidth="1.4" />
            <circle cx="166" cy="40" r="14" fill={`${accent}28`} strokeWidth="1.5" />
            <path d="M 68 92 C 88 52, 126 38, 152 40" strokeWidth="1.6" strokeDasharray="4 3" />
            <polygon points="122,42 136,44 126,54" fill={accent} />
            <circle cx="166" cy="40" r="24" strokeWidth="0.6" opacity="0.4" />
          </g>
        );

      case 'eclipse-corona':
        return (
          <g stroke={accent} fill="none">
            <circle cx="110" cy="76" r="46" strokeWidth="0.7" opacity="0.35" />
            <circle cx="110" cy="76" r="34" strokeWidth="2.4" opacity="0.9" />
            <circle cx="110" cy="76" r="29" fill="#07080b" stroke={accent} strokeWidth="1.1" />
            <line x1="42" y1="76" x2="178" y2="76" strokeWidth="0.8" opacity="0.55" />
            <circle cx="144" cy="76" r="4.5" fill="#fff7dc" stroke="none" />
          </g>
        );

      case 'cathedral-arch':
        return (
          <g stroke={accent} fill="none">
            <path d="M 64 124 L 64 72 C 64 42, 110 22, 110 22 C 110 22, 156 42, 156 72 L 156 124 Z" fill={`${accent}12`} strokeWidth="1.7" />
            <path d="M 78 124 L 78 76 C 78 54, 110 38, 110 38 C 110 38, 142 54, 142 76 L 142 124" strokeWidth="1" opacity="0.65" />
            <circle cx="110" cy="68" r="18" strokeWidth="1.2" />
            <circle cx="110" cy="68" r="8" strokeWidth="0.9" />
            <line x1="92" y1="68" x2="128" y2="68" strokeWidth="0.8" />
            <line x1="110" y1="50" x2="110" y2="86" strokeWidth="0.8" />
          </g>
        );

      case 'glitch-terminal':
      case 'signal-404':
        return (
          <g stroke={accent} fill="none">
            <rect x="42" y="28" width="136" height="94" rx="4" fill={`${accent}10`} strokeWidth="1.5" />
            <line x1="42" y1="44" x2="178" y2="44" strokeWidth="1" opacity="0.7" />
            <circle cx="52" cy="36" r="2.2" fill="#f2577b" stroke="none" />
            <circle cx="60" cy="36" r="2.2" fill="#f0c467" stroke="none" />
            <circle cx="68" cy="36" r="2.2" fill="#5df5d8" stroke="none" />
            <path d="M 56 72 L 82 72 L 90 58 L 102 92 L 112 68 L 122 80 L 162 80" strokeWidth="1.8" />
            <rect x="56" y="98" width="54" height="10" fill={`${accent}35`} stroke="none" />
            <rect x="118" y="98" width="42" height="10" fill="#f2577b44" stroke="none" />
          </g>
        );

      case 'coffee-perpetual':
        return (
          <g stroke={accent} fill="none" strokeLinecap="round">
            <path d="M 74 62 L 142 62 L 136 114 C 135 120, 130 124, 124 124 L 92 124 C 86 124, 81 120, 80 114 Z" fill={`${accent}18`} strokeWidth="1.8" />
            <path d="M 142 72 C 162 72, 162 104, 138 104" strokeWidth="1.8" />
            <path d="M 94 50 C 90 38, 102 36, 98 24" strokeWidth="1.4" opacity="0.8" />
            <path d="M 110 50 C 106 36, 118 34, 114 20" strokeWidth="1.6" />
            <path d="M 126 50 C 122 38, 134 36, 130 24" strokeWidth="1.4" opacity="0.8" />
            <circle cx="108" cy="92" r="13" strokeWidth="1" strokeDasharray="3 3" />
          </g>
        );

      case 'folder-void':
        return (
          <g stroke={accent} fill="none">
            <path d="M 48 44 L 88 44 L 98 56 L 172 56 L 172 118 L 48 118 Z" fill={`${accent}16`} strokeWidth="1.7" />
            <path d="M 58 34 L 94 34 L 104 46 L 164 46" strokeWidth="1" opacity="0.55" />
            <path d="M 66 24 L 100 24 L 110 36 L 156 36" strokeWidth="0.8" opacity="0.35" />
            <text x="110" y="94" fill={accent} fontSize="15" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
              (17)
            </text>
          </g>
        );

      case 'pigeon-quantum':
        return (
          <g stroke={accent} fill="none">
            <circle cx="110" cy="74" r="44" strokeWidth="0.9" strokeDasharray="4 4" opacity="0.55" />
            <rect x="64" y="42" width="92" height="68" strokeWidth="1.3" opacity="0.6" />
            <path d="M 86 92 C 84 72, 102 64, 112 64 C 124 64, 130 56, 134 54 C 134 62, 140 66, 136 74 C 132 88, 112 96, 86 92 Z" fill={`${accent}28`} strokeWidth="1.6" />
            <circle cx="128" cy="62" r="1.8" fill="#fff" />
            <path d="M 96 78 L 76 66 M 102 84 L 78 86" strokeWidth="1.1" opacity="0.7" />
          </g>
        );

      case 'astrolabe':
      default:
        return (
          <g stroke={accent} fill="none">
            <circle cx="110" cy="76" r="52" strokeWidth="1.5" />
            <circle cx="110" cy="76" r="40" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.7" />
            <circle cx="110" cy="76" r="24" strokeWidth="1.2" />
            <ellipse cx="110" cy="76" rx="52" ry="18" strokeWidth="0.9" opacity="0.6" />
            <ellipse cx="110" cy="76" rx="18" ry="52" strokeWidth="0.9" opacity="0.6" />
            <line x1="68" y1="34" x2="152" y2="118" strokeWidth="1.4" />
            <circle cx="110" cy="76" r="5" fill={accent} />
          </g>
        );
    }
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden rounded-[7px]"
      style={{
        background: `radial-gradient(circle at 50% 38%, ${secondary} 0%, ${primary} 72%, #08090c 100%)`,
      }}
    >
      {customImageUrl ? (
        <>
          <img
            src={customImageUrl}
            alt={card.name}
            className="w-full h-full object-cover opacity-90"
            draggable={false}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(180deg, transparent 52%, ${primary}ee 100%)`,
              boxShadow: `inset 0 0 0 1px ${accent}55`,
            }}
          />
        </>
      ) : (
        <svg
          viewBox="0 0 220 156"
          className="w-full h-full block"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={gradId} cx="50%" cy="46%" r="60%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
              <stop offset="65%" stopColor={secondary} stopOpacity="0.1" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.48" />
            </radialGradient>
          </defs>

          <rect width="220" height="156" fill={`url(#${gradId})`} />

          {/* Fine copperplate horizontal engraving lines */}
          {!compact && (
            <g stroke={accent} strokeOpacity="0.065" strokeWidth="0.6">
              {[18, 30, 42, 54, 66, 78, 90, 102, 114, 126, 138].map((y) => (
                <line key={y} x1="8" y1={y} x2="212" y2={y} />
              ))}
            </g>
          )}

          {/* Deterministic constellation stars */}
          <g fill={accent}>
            {stars.map((st, idx) => (
              <circle key={idx} cx={st.cx} cy={st.cy} r={st.r} opacity={st.o} />
            ))}
          </g>

          {/* Engraved corner brackets */}
          <g stroke={accent} strokeOpacity="0.45" strokeWidth="1" fill="none">
            <path d="M 8 20 L 8 8 L 20 8" />
            <path d="M 200 8 L 212 8 L 212 20" />
            <path d="M 8 136 L 8 148 L 20 148" />
            <path d="M 200 148 L 212 148 L 212 136" />
          </g>

          {/* Primary bespoke motif illustration */}
          {renderMotif()}
        </svg>
      )}

      {/* Etched archival formula / glyph watermark along bottom chamber */}
      {glyph && !compact && (
        <div
          className="absolute bottom-1.5 inset-x-2 flex items-center justify-between text-[9px] tracking-[0.14em] font-mono-archival uppercase pointer-events-none"
          style={{ color: `${accent}d8` }}
        >
          <span className="px-1.5 py-0.5 rounded bg-black/55 border border-white/10 truncate max-w-[82%]">
            {glyph}
          </span>
          <span className="opacity-70">#{String(card.catalogNumber).padStart(3, '0')}</span>
        </div>
      )}
    </div>
  );
});

CardArtwork.displayName = 'CardArtwork';
