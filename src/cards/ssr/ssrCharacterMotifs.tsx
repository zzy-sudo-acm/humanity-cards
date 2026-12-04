import React from 'react';
import type { CardFinish } from '../../types/game';
import type {
  SsrBgPattern,
  SsrDomainTemplate,
  SsrMotifId,
  SsrVisualPalette,
} from './ssrVisualProfiles';

/**
 * 1. Subtle deep atmospheric pattern layer (parallax deep plane)
 */
export function renderSsrBackgroundPattern(
  pattern: SsrBgPattern,
  idSuffix: string,
  palette: SsrVisualPalette
): React.ReactNode {
  const strokeColor = palette.accent;
  return (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-[5] ssr-parallax-bg"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`ssr-bg-mask-${idSuffix}`} cx="50%" cy="38%" r="54%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0" />
          <stop offset="56%" stopColor="#000000" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.82" />
        </radialGradient>
        <mask id={`ssr-bg-vignette-${idSuffix}`}>
          <rect width="344" height="506" fill={`url(#ssr-bg-mask-${idSuffix})`} />
        </mask>
      </defs>

      <g mask={`url(#ssr-bg-vignette-${idSuffix})`} stroke={strokeColor} strokeOpacity="0.22">
        {pattern === 'grid-geo' && (
          <>
            {[36, 72, 108, 144, 180, 216, 252, 288, 324].map((x) => (
              <line key={`gx-${x}`} x1={x} y1="12" x2={x} y2="494" strokeWidth="0.45" />
            ))}
            {[42, 84, 126, 168, 210, 252, 294, 336, 378].map((y) => (
              <line key={`gy-${y}`} x1="12" y1={y} x2="332" y2={y} strokeWidth="0.45" />
            ))}
            <circle cx="172" cy="182" r="154" strokeWidth="0.6" strokeDasharray="3 5" />
          </>
        )}

        {pattern === 'polar-orbit' && (
          <>
            {[92, 128, 164, 202].map((r) => (
              <circle key={`pr-${r}`} cx="172" cy="186" r={r} strokeWidth="0.5" strokeDasharray={r % 2 === 0 ? '2 6' : undefined} />
            ))}
            {[0, 30, 60, 90, 120, 150].map((deg) => (
              <line
                key={`pa-${deg}`}
                x1="172"
                y1="186"
                x2={172 + Math.cos((deg * Math.PI) / 180) * 210}
                y2={186 + Math.sin((deg * Math.PI) / 180) * 210}
                strokeWidth="0.42"
                strokeOpacity="0.45"
              />
            ))}
          </>
        )}

        {pattern === 'canvas-weave' && (
          <>
            {[16, 26, 36, 46, 298, 308, 318, 328].map((x) => (
              <line key={`cw-v-${x}`} x1={x} y1="16" x2={x} y2="352" strokeWidth="0.4" strokeDasharray="1.5 3.5" />
            ))}
            {[24, 34, 278, 288, 298, 308, 318, 328].map((y) => (
              <line key={`cw-h-${y}`} x1="16" y1={y} x2="328" y2={y} strokeWidth="0.4" strokeDasharray="2 4" />
            ))}
            <path d="M 18 76 Q 172 18 326 76" strokeWidth="0.65" />
          </>
        )}

        {pattern === 'manuscript-lines' && (
          <>
            {[30, 46, 62, 270, 284, 298, 312, 326].map((y) => (
              <line key={`ml-${y}`} x1="18" y1={y} x2="326" y2={y} strokeWidth="0.45" />
            ))}
            <line x1="34" y1="18" x2="34" y2="344" strokeWidth="0.55" strokeDasharray="3 3" />
            <line x1="310" y1="18" x2="310" y2="344" strokeWidth="0.55" strokeDasharray="3 3" />
          </>
        )}

        {pattern === 'archival-map' && (
          <>
            <ellipse cx="172" cy="186" rx="164" ry="118" strokeWidth="0.55" strokeDasharray="4 4" />
            <ellipse cx="172" cy="186" rx="116" ry="168" strokeWidth="0.5" strokeDasharray="2 5" />
            <path d="M 18 118 Q 172 86 326 118" strokeWidth="0.5" />
            <path d="M 18 262 Q 172 292 326 262" strokeWidth="0.5" />
          </>
        )}

        {pattern === 'ink-wash' && (
          <>
            <path d="M 14 294 Q 72 262 128 282 T 242 272 T 330 290" strokeWidth="0.85" />
            <path d="M 14 312 Q 90 286 172 302 T 330 306" strokeWidth="0.65" strokeDasharray="4 4" />
            <path d="M 18 68 Q 78 52 132 64" strokeWidth="0.55" />
            <path d="M 212 64 Q 268 52 326 68" strokeWidth="0.55" />
          </>
        )}
      </g>
    </svg>
  );
}

/**
 * 2. Four Reusable Domain Architectural Frames (mid-plane parallax)
 */
export function renderSsrDomainFrame(
  domain: SsrDomainTemplate,
  idSuffix: string,
  palette: SsrVisualPalette,
  finish: CardFinish
): React.ReactNode {
  const isGilded = finish === 'gilded';
  const strokeMain = isGilded ? '#f6d884' : palette.accent;
  const strokeSoft = isGilded ? '#ffeab0' : palette.inkLight;
  const frameOpacity = finish === 'standard' ? 0.72 : 0.88;

  return (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-10 ssr-parallax-frame"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`ssr-frame-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={strokeSoft} stopOpacity="0.9" />
          <stop offset="48%" stopColor={strokeMain} stopOpacity="0.72" />
          <stop offset="100%" stopColor={isGilded ? '#c99128' : palette.secondary} stopOpacity="0.78" />
        </linearGradient>
      </defs>

      {/* Outer recessed shadow + primary metallic border */}
      <rect x="7.5" y="7.5" width="329" height="491" rx="9.5" stroke="rgba(10, 8, 6, 0.52)" strokeWidth="2.1" />
      <rect
        x="8.5"
        y="8.5"
        width="327"
        height="489"
        rx="9"
        stroke={`url(#ssr-frame-${idSuffix})`}
        strokeWidth={isGilded ? '1.45' : '1.15'}
        opacity={frameOpacity}
      />
      <rect
        x="13.5"
        y="13.5"
        width="317"
        height="479"
        rx="6"
        stroke={strokeSoft}
        strokeWidth="0.55"
        strokeOpacity={isGilded ? '0.45' : '0.28'}
      />

      {/* DOMAIN-SPECIFIC ARCHITECTURAL CORNERS & RAILS */}
      {domain === 'math' && (
        <g stroke={`url(#ssr-frame-${idSuffix})`} opacity={frameOpacity}>
          {/* Precision drafting caliper corner brackets + coordinate right-angle marks */}
          <path d="M 10 38 L 10 10 L 38 10 M 15 28 L 15 15 L 28 15" strokeWidth="1.15" />
          <path d="M 306 10 L 334 10 L 334 38 M 316 15 L 329 15 L 329 28" strokeWidth="1.15" />
          <path d="M 10 468 L 10 496 L 38 496 M 15 478 L 15 491 L 28 491" strokeWidth="1.15" />
          <path d="M 306 496 L 334 496 L 334 468 M 316 491 L 329 491 L 329 478" strokeWidth="1.15" />
          {/* Precision micrometer scale ticks along vertical rails */}
          {[112, 128, 144, 160, 176, 192, 208, 224, 240, 256].map((y, idx) => (
            <React.Fragment key={y}>
              <line x1="13.5" y1={y} x2={idx % 2 === 0 ? 21 : 17.5} y2={y} strokeWidth="0.7" strokeOpacity="0.62" />
              <line x1="330.5" y1={y} x2={idx % 2 === 0 ? 323 : 326.5} y2={y} strokeWidth="0.7" strokeOpacity="0.62" />
            </React.Fragment>
          ))}
          {/* Subtle top drafting crosshair */}
          <line x1="154" y1="18" x2="190" y2="18" strokeWidth="0.65" strokeOpacity="0.55" />
          <circle cx="172" cy="18" r="2.2" fill={strokeSoft} stroke="none" opacity="0.72" />
        </g>
      )}

      {domain === 'science' && (
        <g stroke={`url(#ssr-frame-${idSuffix})`} opacity={frameOpacity}>
          {/* Brass scientific instrument quadrant corners with precision rivets */}
          <path d="M 10 40 L 10 10 L 40 10" strokeWidth="1.2" />
          <path d="M 14 30 A 16 16 0 0 1 30 14" strokeWidth="0.8" />
          <circle cx="17" cy="17" r="1.4" fill={strokeSoft} stroke="none" />

          <path d="M 304 10 L 334 10 L 334 40" strokeWidth="1.2" />
          <path d="M 314 14 A 16 16 0 0 1 330 30" strokeWidth="0.8" />
          <circle cx="327" cy="17" r="1.4" fill={strokeSoft} stroke="none" />

          <path d="M 10 466 L 10 496 L 40 496" strokeWidth="1.2" />
          <path d="M 14 476 A 16 16 0 0 0 30 492" strokeWidth="0.8" />
          <circle cx="17" cy="489" r="1.4" fill={strokeSoft} stroke="none" />

          <path d="M 304 496 L 334 496 L 334 466" strokeWidth="1.2" />
          <path d="M 314 492 A 16 16 0 0 0 330 476" strokeWidth="0.8" />
          <circle cx="327" cy="489" r="1.4" fill={strokeSoft} stroke="none" />

          {/* Equatorial vernier markings */}
          {[126, 150, 174, 198, 222, 246].map((y) => (
            <React.Fragment key={y}>
              <line x1="13.5" y1={y} x2="20" y2={y} strokeWidth="0.75" strokeOpacity="0.56" />
              <line x1="330.5" y1={y} x2="324" y2={y} strokeWidth="0.75" strokeOpacity="0.56" />
            </React.Fragment>
          ))}
          <path d="M 126 22 Q 172 10 218 22" strokeWidth="0.65" strokeOpacity="0.48" />
        </g>
      )}

      {domain === 'arts' && (
        <g stroke={`url(#ssr-frame-${idSuffix})`} opacity={frameOpacity}>
          {/* Museum gallery oil-frame mitered fillet & calligraphic corner flourishes */}
          <path d="M 10 44 L 10 10 L 44 10" strokeWidth="1.25" />
          <path d="M 15 36 C 15 22 22 15 36 15" strokeWidth="0.85" />
          <path d="M 19 25 C 23 25 25 22 25 19" strokeWidth="0.7" />
          <circle cx="19" cy="19" r="1.35" fill={strokeSoft} stroke="none" />

          <path d="M 300 10 L 334 10 L 334 44" strokeWidth="1.25" />
          <path d="M 329 36 C 329 22 322 15 308 15" strokeWidth="0.85" />
          <path d="M 325 25 C 321 25 319 22 319 19" strokeWidth="0.7" />
          <circle cx="325" cy="19" r="1.35" fill={strokeSoft} stroke="none" />

          <path d="M 10 462 L 10 496 L 44 496" strokeWidth="1.25" />
          <path d="M 15 470 C 15 484 22 491 36 491" strokeWidth="0.85" />
          <circle cx="19" cy="487" r="1.35" fill={strokeSoft} stroke="none" />

          <path d="M 300 496 L 334 496 L 334 462" strokeWidth="1.25" />
          <path d="M 329 470 C 329 484 322 491 308 491" strokeWidth="0.85" />
          <circle cx="325" cy="487" r="1.35" fill={strokeSoft} stroke="none" />

          {/* Gallery center rail finials */}
          <path d="M 13 184 L 18 190 L 13 196 M 331 184 L 326 190 L 331 196" strokeWidth="0.8" strokeOpacity="0.65" />
          <path d="M 142 18 Q 172 11 202 18" strokeWidth="0.75" strokeOpacity="0.55" />
        </g>
      )}

      {domain === 'history' && (
        <g stroke={`url(#ssr-frame-${idSuffix})`} opacity={frameOpacity}>
          {/* Classical stele & stepped fretwork corners */}
          <path d="M 10 42 L 10 10 L 42 10" strokeWidth="1.25" />
          <path d="M 15 32 L 15 21 L 21 21 L 21 15 L 32 15" strokeWidth="0.85" />
          <rect x="14.5" y="14.5" width="3.5" height="3.5" fill={strokeSoft} stroke="none" opacity="0.8" />

          <path d="M 302 10 L 334 10 L 334 42" strokeWidth="1.25" />
          <path d="M 329 32 L 329 21 L 323 21 L 323 15 L 312 15" strokeWidth="0.85" />
          <rect x="326" y="14.5" width="3.5" height="3.5" fill={strokeSoft} stroke="none" opacity="0.8" />

          <path d="M 10 464 L 10 496 L 42 496" strokeWidth="1.25" />
          <path d="M 15 474 L 15 485 L 21 485 L 21 491 L 32 491" strokeWidth="0.85" />
          <rect x="14.5" y="488" width="3.5" height="3.5" fill={strokeSoft} stroke="none" opacity="0.8" />

          <path d="M 302 496 L 334 496 L 334 464" strokeWidth="1.25" />
          <path d="M 329 474 L 329 485 L 323 485 L 323 491 L 312 491" strokeWidth="0.85" />
          <rect x="326" y="488" width="3.5" height="3.5" fill={strokeSoft} stroke="none" opacity="0.8" />

          {/* Meridian chronicle side notches */}
          <line x1="17" y1="114" x2="17" y2="254" strokeWidth="0.5" strokeDasharray="2 6" strokeOpacity="0.52" />
          <line x1="327" y1="114" x2="327" y2="254" strokeWidth="0.5" strokeDasharray="2 6" strokeOpacity="0.52" />
          <polygon points="172,14 176,18 172,22 168,18" fill={strokeSoft} stroke="none" opacity="0.72" />
        </g>
      )}
    </svg>
  );
}

/**
 * 3. All 35 Individual Character Engraved Motifs (mid-front parallax plane).
 * Strictly preserves the upper-center portrait face zone (x=96..248, y=72..258)
 * and renders authentic character iconography along the lower exhibition band & perimeter rails.
 */
export function renderSsrCharacterMotif(
  motifId: SsrMotifId,
  idSuffix: string,
  palette: SsrVisualPalette,
  engravedCaption: string,
  finish: CardFinish
): React.ReactNode {
  const isGilded = finish === 'gilded';
  const strokeA = isGilded ? '#fff1c2' : palette.inkLight;
  const strokeB = isGilded ? '#e6b84c' : palette.accent;

  return (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-[12] ssr-parallax-motif"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`ssr-motif-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={strokeB} stopOpacity="0.45" />
          <stop offset="28%" stopColor={strokeA} stopOpacity="0.9" />
          <stop offset="72%" stopColor={strokeB} stopOpacity="0.86" />
          <stop offset="100%" stopColor={strokeA} stopOpacity="0.42" />
        </linearGradient>
      </defs>

      {/* =================== MATH & COMPUTING (8) =================== */}

      {motifId === 'gauss-bell' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Gaussian Normal Distribution Curve & Sigma Ticks (lower band) */}
          <line x1="24" y1="316" x2="320" y2="316" strokeWidth="0.7" opacity="0.65" />
          <path
            d="M 28 315 C 64 315 84 311 104 298 C 122 285 138 268 154 268 C 170 268 186 285 204 298 C 224 311 244 315 280 315"
            strokeWidth="1.35"
          />
          <line x1="154" y1="266" x2="154" y2="318" strokeWidth="0.7" strokeDasharray="2 2.5" opacity="0.7" />
          <line x1="116" y1="290" x2="116" y2="316" strokeWidth="0.55" opacity="0.5" />
          <line x1="192" y1="290" x2="192" y2="316" strokeWidth="0.55" opacity="0.5" />
          {/* Regular 17-gon geometric rosette in lower-right */}
          <g transform="translate(296, 292)" opacity="0.82">
            <circle cx="0" cy="0" r="18" strokeWidth="0.85" />
            <circle cx="0" cy="0" r="12" strokeWidth="0.55" strokeDasharray="2 2" />
            {Array.from({ length: 17 }).map((_, i) => {
              const a = (i * Math.PI * 2) / 17 - Math.PI / 2;
              return <circle key={i} cx={Math.cos(a) * 18} cy={Math.sin(a) * 18} r="0.9" fill={strokeA} stroke="none" />;
            })}
          </g>
        </g>
      )}

      {motifId === 'leibniz-integral' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Integral area curve with Riemann/Leibniz differential strips dx */}
          <line x1="24" y1="314" x2="246" y2="314" strokeWidth="0.75" opacity="0.65" />
          <path d="M 32 308 Q 92 270 152 286 T 238 272" strokeWidth="1.3" />
          {[58, 76, 94, 112, 130, 148, 166, 184, 202].map((x, idx) => {
            const topY = 296 - Math.sin(idx * 0.55) * 14 - idx * 0.8;
            return (
              <rect
                key={x}
                x={x}
                y={topY}
                width="10"
                height={314 - topY}
                strokeWidth="0.55"
                fill={strokeB}
                fillOpacity="0.08"
              />
            );
          })}
          {/* Binary hexagram & 0/1 columns (left & right rails) */}
          <g fill={strokeA} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="6.8" opacity="0.68">
            <text x="274" y="284">1 0 1 1 0</text>
            <text x="274" y="295">0 1 1 0 1</text>
            <text x="274" y="306">1 1 0 1 0</text>
          </g>
        </g>
      )}

      {motifId === 'euler-identity' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Complex unit circle e^(iθ) on left + Königsberg 7-bridge planar graph on right */}
          <g transform="translate(56, 294)">
            <circle cx="0" cy="0" r="22" strokeWidth="1.05" />
            <line x1="-28" y1="0" x2="28" y2="0" strokeWidth="0.6" opacity="0.65" />
            <line x1="0" y1="-26" x2="0" y2="26" strokeWidth="0.6" opacity="0.65" />
            <path d="M 22 0 A 22 22 0 0 0 -22 0" stroke={strokeA} strokeWidth="1.6" />
            <circle cx="-22" cy="0" r="2.4" fill={strokeA} stroke="none" />
            <circle cx="22" cy="0" r="1.8" fill={strokeB} stroke="none" />
          </g>
          {/* Königsberg 4-vertex 7-edge topology schematic */}
          <g transform="translate(152, 294)" opacity="0.86">
            <path d="M -38 0 Q 0 -24 38 0 M -38 0 Q 0 24 38 0" strokeWidth="0.85" />
            <path d="M -38 0 Q -18 -10 0 -20 M -38 0 Q -18 10 0 20" strokeWidth="0.8" />
            <path d="M 0 -20 Q 18 -10 38 0 M 0 20 Q 18 10 38 0" strokeWidth="0.8" />
            <line x1="-38" y1="0" x2="38" y2="0" strokeWidth="0.85" />
            {[[-38, 0], [38, 0], [0, -20], [0, 20]].map(([nx, ny], i) => (
              <circle key={i} cx={nx} cy={ny} r="3" fill={strokeA} stroke={palette.deep} strokeWidth="0.8" />
            ))}
          </g>
        </g>
      )}

      {motifId === 'archimedes-lever' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Fulcrum & balanced world-moving lever */}
          <polygon points="88,314 100,295 112,314" strokeWidth="1.15" fill={strokeB} fillOpacity="0.16" />
          <line x1="28" y1="304" x2="210" y2="281" strokeWidth="1.5" />
          <circle cx="44" cy="291" r="10.5" strokeWidth="1.05" />
          <circle cx="44" cy="291" r="10.5" strokeDasharray="2 3" strokeWidth="0.55" />
          <circle cx="202" cy="276" r="4" fill={strokeA} stroke="none" />
          {/* Sphere inscribed in Cylinder (Archimedes' tombstone theorem V=2/3) */}
          <g transform="translate(284, 294)">
            <rect x="-18" y="-18" width="36" height="36" strokeWidth="0.95" />
            <circle cx="0" cy="0" r="18" strokeWidth="1.1" />
            <ellipse cx="0" cy="0" rx="18" ry="6" strokeWidth="0.6" strokeDasharray="2 2.5" />
          </g>
        </g>
      )}

      {motifId === 'riemann-zeta' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Critical Strip Re(s)=1/2 with non-trivial zeros aligned along vertical line */}
          <rect x="26" y="274" width="114" height="44" strokeWidth="0.65" strokeOpacity="0.45" />
          <line x1="26" y1="296" x2="140" y2="296" strokeWidth="0.6" opacity="0.55" />
          <line x1="83" y1="270" x2="83" y2="322" stroke={strokeA} strokeWidth="1.25" strokeDasharray="3 2" />
          {[278, 286, 296, 306, 314].map((zy, i) => (
            <g key={i}>
              <circle cx="83" cy={zy} r="2.2" fill={strokeA} stroke="none" />
              <circle cx="83" cy={zy} r="5" strokeWidth="0.5" opacity="0.48" />
            </g>
          ))}
          {/* Curved Riemannian Manifold Geodesic Saddle Net */}
          <g transform="translate(174, 274)">
            <path d="M 0 38 Q 48 14 96 34" strokeWidth="0.95" />
            <path d="M 8 24 Q 56 2 104 20" strokeWidth="0.85" />
            <path d="M 16 10 Q 64 -8 112 8" strokeWidth="0.75" opacity="0.75" />
            <path d="M 12 34 Q 20 18 28 8 M 44 24 Q 52 10 60 2 M 78 24 Q 86 12 96 6" strokeWidth="0.7" opacity="0.72" />
          </g>
        </g>
      )}

      {motifId === 'vonneumann-bus' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Authentic Von Neumann Stored-Program Architecture Schematic */}
          <rect x="26" y="282" width="44" height="28" rx="3" strokeWidth="1" fill={strokeB} fillOpacity="0.1" />
          <rect x="92" y="276" width="66" height="40" rx="3" strokeWidth="1.15" fill={strokeB} fillOpacity="0.12" />
          <line x1="92" y1="296" x2="158" y2="296" strokeWidth="0.7" strokeDasharray="2 2" />
          <rect x="180" y="282" width="54" height="28" rx="3" strokeWidth="1" fill={strokeB} fillOpacity="0.1" />
          <rect x="254" y="282" width="50" height="28" rx="3" strokeWidth="0.95" />
          {/* Bidirectional Address / Data Bus Lines */}
          <line x1="70" y1="292" x2="92" y2="292" strokeWidth="1" />
          <line x1="70" y1="300" x2="92" y2="300" strokeWidth="1" />
          <line x1="158" y1="292" x2="180" y2="292" strokeWidth="1.15" />
          <line x1="158" y1="300" x2="180" y2="300" strokeWidth="1.15" />
          <line x1="234" y1="296" x2="254" y2="296" strokeWidth="1" />
          <g fill={strokeA} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="6" textAnchor="middle">
            <text x="48" y="298">INPUT</text>
            <text x="125" y="289">CTRL</text>
            <text x="125" y="308">ALU</text>
            <text x="207" y="298">MEMORY</text>
            <text x="279" y="298">OUTPUT</text>
          </g>
        </g>
      )}

      {motifId === 'shannon-entropy' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Binary Huffman/Entropy Decision Tree on left + Modulated Channel Wave on right */}
          <g transform="translate(30, 276)">
            <circle cx="48" cy="6" r="2.6" fill={strokeA} stroke="none" />
            <line x1="48" y1="6" x2="24" y2="22" strokeWidth="0.95" />
            <line x1="48" y1="6" x2="72" y2="22" strokeWidth="0.95" />
            <line x1="24" y1="22" x2="12" y2="38" strokeWidth="0.8" />
            <line x1="24" y1="22" x2="36" y2="38" strokeWidth="0.8" />
            <line x1="72" y1="22" x2="60" y2="38" strokeWidth="0.8" />
            <line x1="72" y1="22" x2="84" y2="38" strokeWidth="0.8" />
            {[12, 36, 60, 84].map((x, idx) => (
              <circle key={x} cx={x} cy="38" r="2.1" fill={idx % 2 === 0 ? strokeA : strokeB} stroke="none" />
            ))}
          </g>
          {/* Digital Pulse Train & Channel Capacity Wave */}
          <path d="M 142 306 L 154 306 L 154 286 L 172 286 L 172 306 L 186 306 L 186 286 L 200 286 L 200 306 L 218 306" strokeWidth="1.2" />
          <path d="M 226 296 Q 238 278 250 296 T 274 296 T 298 296 T 318 296" strokeWidth="0.95" strokeDasharray="3 2" />
        </g>
      )}

      {motifId === 'alkhwarizmi-algebra' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Completing the square proof (x² + 10x = 39) on left + 8-fold Baghdad geometric star on right */}
          <g transform="translate(36, 276)">
            <rect x="0" y="0" width="24" height="24" strokeWidth="1.15" fill={strokeB} fillOpacity="0.14" />
            <rect x="24" y="0" width="14" height="24" strokeWidth="0.8" />
            <rect x="0" y="24" width="24" height="14" strokeWidth="0.8" />
            <rect x="24" y="24" width="14" height="14" strokeWidth="0.7" strokeDasharray="2 2" />
          </g>
          {/* 8-fold Islamic House of Wisdom star (Rub el Hizb) */}
          <g transform="translate(154, 294)">
            <rect x="-15" y="-15" width="30" height="30" strokeWidth="0.95" />
            <rect x="-15" y="-15" width="30" height="30" transform="rotate(45)" strokeWidth="0.95" />
            <circle cx="0" cy="0" r="6" strokeWidth="0.7" />
            <circle cx="0" cy="0" r="24" strokeWidth="0.55" strokeDasharray="2 3" />
          </g>
        </g>
      )}

      {/* =================== NATURAL SCIENCE (11) =================== */}

      {motifId === 'galileo-telescope' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Brass refracting telescope angled upward-right + Jupiter & 4 Galilean Moons */}
          <path d="M 28 312 L 106 284 L 110 293 L 32 320 Z" strokeWidth="1.05" fill={strokeB} fillOpacity="0.14" />
          <line x1="76" y1="294" x2="80" y2="303" strokeWidth="0.85" />
          <line x1="112" y1="286" x2="178" y2="276" strokeWidth="0.55" strokeDasharray="2 3" opacity="0.65" />
          <g transform="translate(232, 292)">
            <line x1="-68" y1="4" x2="72" y2="-4" strokeWidth="0.6" strokeDasharray="2 3" opacity="0.62" />
            <circle cx="0" cy="0" r="11" strokeWidth="1.15" fill={strokeB} fillOpacity="0.18" />
            <ellipse cx="0" cy="0" rx="11" ry="3.5" strokeWidth="0.55" opacity="0.7" />
            <circle cx="-48" cy="2.8" r="2.2" fill={strokeA} stroke="none" />
            <circle cx="-24" cy="1.4" r="1.8" fill={strokeA} stroke="none" />
            <circle cx="28" cy="-1.6" r="2.6" fill={strokeA} stroke="none" />
            <circle cx="56" cy="-3.2" r="2" fill={strokeB} stroke="none" />
          </g>
        </g>
      )}

      {motifId === 'curie-radium' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Concentric ionizing radiation rings & atomic tiles 88Ra / 84Po */}
          <g transform="translate(64, 294)">
            <circle cx="0" cy="0" r="4" fill={strokeA} stroke="none" />
            <circle cx="0" cy="0" r="11" strokeWidth="0.85" />
            <circle cx="0" cy="0" r="19" strokeWidth="0.75" strokeDasharray="3 3" />
            <circle cx="0" cy="0" r="27" strokeWidth="0.55" strokeDasharray="2 5" />
          </g>
          <g transform="translate(124, 276)">
            <rect x="0" y="0" width="38" height="36" rx="3" strokeWidth="1" fill={strokeB} fillOpacity="0.14" />
            <rect x="46" y="0" width="38" height="36" rx="3" strokeWidth="0.85" fill={strokeB} fillOpacity="0.08" />
            <g fill={strokeA} stroke="none" fontFamily="JetBrains Mono, monospace">
              <text x="5" y="10" fontSize="6">88</text>
              <text x="19" y="25" fontSize="12" fontWeight="700" textAnchor="middle">Ra</text>
              <text x="51" y="10" fontSize="6">84</text>
              <text x="65" y="25" fontSize="12" fontWeight="700" textAnchor="middle">Po</text>
            </g>
          </g>
        </g>
      )}

      {motifId === 'bohr-quantum' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Bohr Hydrogen Energy Levels (n=1,2,3) & Photon Emission Wave hν */}
          <g transform="translate(70, 294)">
            <circle cx="0" cy="0" r="3" fill={strokeA} stroke="none" />
            <circle cx="0" cy="0" r="11" strokeWidth="0.85" />
            <circle cx="0" cy="0" r="19" strokeWidth="0.85" strokeDasharray="3 2" />
            <circle cx="0" cy="0" r="27" strokeWidth="0.7" />
            <circle cx="19" cy="-19" r="2.2" fill={strokeA} stroke="none" />
            {/* Quantum jump photon wave */}
            <path d="M 19 -14 Q 25 -8 19 -2 T 19 10" stroke={strokeA} strokeWidth="1.05" />
          </g>
          {/* Complementarity Taiji emblem on right */}
          <g transform="translate(154, 294)" opacity="0.82">
            <circle cx="0" cy="0" r="15" strokeWidth="0.95" />
            <path d="M 0 -15 A 7.5 7.5 0 0 1 0 0 A 7.5 7.5 0 0 0 0 15" strokeWidth="0.9" />
            <circle cx="0" cy="-7.5" r="2" fill={strokeA} stroke="none" />
            <circle cx="0" cy="7.5" r="2" strokeWidth="0.8" />
          </g>
        </g>
      )}

      {motifId === 'maxwell-emwave' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Orthogonal Coupled Electric (E) & Magnetic (B) Transverse Electromagnetic Waves */}
          <line x1="24" y1="296" x2="296" y2="296" strokeWidth="0.7" opacity="0.6" />
          {/* E-field vertical wave */}
          <path d="M 28 296 Q 52 266 76 296 T 124 296 T 172 296 T 220 296 T 268 296" stroke={strokeA} strokeWidth="1.35" />
          {/* B-field slanted perspective wave */}
          <path d="M 28 296 Q 60 282 76 296 T 124 296 T 172 296 T 220 296 T 268 296" stroke={strokeB} strokeWidth="0.95" strokeDasharray="3 2" />
          {[52, 100, 148, 196, 244].map((x, idx) => (
            <line key={x} x1={x} y1="296" x2={x} y2={idx % 2 === 0 ? 281 : 311} strokeWidth="0.6" opacity="0.68" />
          ))}
        </g>
      )}

      {motifId === 'faraday-field' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Dipole Magnetic Field Lines & Copper Induction Ring */}
          <g transform="translate(110, 294)">
            <rect x="-24" y="-6" width="48" height="12" rx="2" strokeWidth="1.05" fill={strokeB} fillOpacity="0.16" />
            <line x1="0" y1="-6" x2="0" y2="6" strokeWidth="0.75" />
            <path d="M -24 -4 C -58 -26 58 -26 24 -4" strokeWidth="0.85" />
            <path d="M -24 4 C -58 26 58 26 24 4" strokeWidth="0.85" />
            <path d="M -24 -2 C -82 -34 82 -34 24 -2" strokeWidth="0.65" strokeDasharray="3 2.5" />
            <path d="M -24 2 C -82 34 82 34 24 2" strokeWidth="0.65" strokeDasharray="3 2.5" />
          </g>
          {/* Induction toroid ring */}
          <g transform="translate(248, 294)">
            <circle cx="0" cy="0" r="17" strokeWidth="1.15" />
            <circle cx="0" cy="0" r="10" strokeWidth="0.85" />
            {[-12, -6, 0, 6, 12].map((dy) => (
              <line key={dy} x1="-18" y1={dy} x2="-9" y2={dy - 2} strokeWidth="0.9" />
            ))}
          </g>
        </g>
      )}

      {motifId === 'copernicus-heliocentric' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Heliocentric Concentric Planetary Orbits around Sol */}
          <g transform="translate(88, 294)">
            <circle cx="0" cy="0" r="4.5" fill={strokeA} stroke="none" />
            <circle cx="0" cy="0" r="9" strokeWidth="0.65" />
            <circle cx="0" cy="0" r="15" strokeWidth="0.75" />
            <circle cx="0" cy="0" r="22" strokeWidth="0.9" />
            <circle cx="0" cy="0" r="29" strokeWidth="0.65" strokeDasharray="3 3" />
            <circle cx="15" cy="0" r="1.8" fill={strokeA} stroke="none" />
            <circle cx="-16" cy="-15" r="2.2" fill={strokeB} stroke="none" />
            <circle cx="24" cy="16" r="2.4" fill={strokeA} stroke="none" />
          </g>
          <path d="M 134 294 L 314 294" strokeWidth="0.55" strokeDasharray="2 4" opacity="0.5" />
        </g>
      )}

      {motifId === 'lavoisier-balance' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Precision Chemical Analytical Balance Beam */}
          <g transform="translate(88, 296)">
            <line x1="0" y1="-22" x2="0" y2="20" strokeWidth="1.1" />
            <line x1="-18" y1="20" x2="18" y2="20" strokeWidth="1.2" />
            <line x1="-46" y1="-16" x2="46" y2="-16" strokeWidth="1.3" />
            <circle cx="0" cy="-16" r="2.5" fill={strokeA} stroke="none" />
            {/* Left & Right suspended pans */}
            <path d="M -46 -16 L -54 4 L -38 4 Z" strokeWidth="0.75" />
            <path d="M -56 4 Q -46 11 -36 4" strokeWidth="1.1" />
            <path d="M 46 -16 L 38 4 L 54 4 Z" strokeWidth="0.75" />
            <path d="M 36 4 Q 46 11 56 4" strokeWidth="1.1" />
          </g>
          {/* Glass retort flask */}
          <g transform="translate(190, 298)">
            <circle cx="0" cy="2" r="12" strokeWidth="0.95" />
            <path d="M 8 -7 Q 22 -14 36 8" strokeWidth="1" />
          </g>
        </g>
      )}

      {motifId === 'pasteur-flask' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Iconic Swan-Neck Sterile Flask */}
          <g transform="translate(66, 298)">
            <circle cx="0" cy="4" r="15" strokeWidth="1.15" fill={strokeB} fillOpacity="0.12" />
            <path d="M -5 -10 L -5 -18 C -5 -26 14 -26 18 -14 C 22 -2 36 -2 40 -14" strokeWidth="1.15" />
            <line x1="-12" y1="9" x2="12" y2="9" strokeWidth="0.7" strokeDasharray="2 2" />
          </g>
          {/* Chiral Mirror Crystals (L / D Enantiomers) */}
          <g transform="translate(178, 294)">
            <polygon points="-24,14 -16,-14 -6,-6 -10,14" strokeWidth="0.9" />
            <line x1="0" y1="-18" x2="0" y2="18" strokeWidth="0.6" strokeDasharray="2 2.5" opacity="0.65" />
            <polygon points="24,14 16,-14 6,-6 10,14" strokeWidth="0.9" />
          </g>
        </g>
      )}

      {motifId === 'planck-blackbody' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Planck Black-body Spectrum Curve + Rayleigh-Jeans UV Catastrophe dashed curve + Quantum steps */}
          <g transform="translate(32, 272)">
            <line x1="0" y1="42" x2="132" y2="42" strokeWidth="0.8" />
            <line x1="0" y1="42" x2="0" y2="2" strokeWidth="0.8" />
            {/* Actual Planck curve */}
            <path d="M 4 41 C 18 40 28 8 46 8 C 66 8 88 32 128 40" stroke={strokeA} strokeWidth="1.45" />
            {/* Classical divergence dashed curve */}
            <path d="M 32 2 C 44 16 74 34 128 40" strokeWidth="0.75" strokeDasharray="2.5 2.5" opacity="0.65" />
          </g>
          {/* Quantized energy ladder nhν */}
          <g transform="translate(194, 278)">
            <path d="M 0 36 L 18 36 L 18 26 L 36 26 L 36 16 L 54 16 L 54 6 L 72 6" strokeWidth="1.15" />
          </g>
        </g>
      )}

      {motifId === 'mendel-punnett' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* 2×2 Punnett Inheritance Grid (AA / Aa / aA / aa) */}
          <g transform="translate(34, 274)">
            <rect x="0" y="0" width="44" height="44" strokeWidth="1.05" fill={strokeB} fillOpacity="0.1" />
            <line x1="22" y1="0" x2="22" y2="44" strokeWidth="0.8" />
            <line x1="0" y1="22" x2="44" y2="22" strokeWidth="0.8" />
            <g fill={strokeA} stroke="none" fontFamily="JetBrains Mono, monospace" fontSize="7" textAnchor="middle">
              <text x="11" y="14">AA</text>
              <text x="33" y="14">Aa</text>
              <text x="11" y="36">Aa</text>
              <text x="33" y="36" opacity="0.7">aa</text>
            </g>
          </g>
          {/* Botanical Pea-pod line engraving */}
          <g transform="translate(106, 294)">
            <path d="M 0 6 Q 38 -14 82 2 Q 44 20 0 6 Z" strokeWidth="1.05" fill={strokeB} fillOpacity="0.1" />
            {[22, 39, 56].map((px, i) => (
              <circle key={px} cx={px} cy={3 - (i === 1 ? 2 : 0)} r="4.5" strokeWidth="0.85" fill={i === 2 ? 'none' : strokeA} fillOpacity="0.35" />
            ))}
          </g>
        </g>
      )}

      {motifId === 'mendeleev-periodic' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Miniature 1869 Periodic Table Grid with predicted dotted empty slots [?] */}
          <g transform="translate(26, 272)">
            {[
              { x: 0, y: 0, sym: 'H', pred: false },
              { x: 24, y: 0, sym: 'Li', pred: false },
              { x: 48, y: 0, sym: 'Be', pred: false },
              { x: 72, y: 0, sym: 'B', pred: false },
              { x: 96, y: 0, sym: 'C', pred: false },
              { x: 120, y: 0, sym: 'N', pred: false },
              { x: 144, y: 0, sym: 'O', pred: false },
              { x: 24, y: 22, sym: 'Na', pred: false },
              { x: 48, y: 22, sym: 'Mg', pred: false },
              { x: 72, y: 22, sym: '?', pred: true },
              { x: 96, y: 22, sym: '?', pred: true },
              { x: 120, y: 22, sym: 'P', pred: false },
              { x: 144, y: 22, sym: 'S', pred: false },
            ].map((cell, i) => (
              <g key={i} transform={`translate(${cell.x}, ${cell.y})`}>
                <rect
                  x="0"
                  y="0"
                  width="21"
                  height="19"
                  rx="2"
                  strokeWidth={cell.pred ? '1.1' : '0.75'}
                  strokeDasharray={cell.pred ? '2 2' : undefined}
                  fill={cell.pred ? strokeA : strokeB}
                  fillOpacity={cell.pred ? '0.18' : '0.08'}
                />
                <text
                  x="10.5"
                  y="12.5"
                  fill={strokeA}
                  stroke="none"
                  fontSize="7"
                  fontWeight={cell.pred ? '800' : '600'}
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  {cell.sym}
                </text>
              </g>
            ))}
          </g>
        </g>
      )}

      {/* =================== LITERATURE & ARTS (8) =================== */}

      {motifId === 'vangogh-starry' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Swirling Impasto Starry Night Vortex Ribbons */}
          <path d="M 22 296 C 64 268 104 316 146 288 C 184 264 218 312 262 284 C 284 270 304 282 320 278" strokeWidth="1.25" />
          <path d="M 28 304 C 70 278 108 322 150 296 C 188 274 222 318 266 292" strokeWidth="0.7" strokeDasharray="4 3" opacity="0.75" />
          {/* Luminous ringed stars & crescent */}
          <g transform="translate(52, 286)">
            <circle cx="0" cy="0" r="3" fill={strokeA} stroke="none" />
            <circle cx="0" cy="0" r="8" strokeWidth="0.7" strokeDasharray="2 2.5" />
          </g>
          <g transform="translate(292, 284)">
            <path d="M 2 -10 A 10 10 0 1 0 2 10 A 7 7 0 1 1 2 -10 Z" fill={strokeA} fillOpacity="0.65" strokeWidth="0.75" />
          </g>
        </g>
      )}

      {motifId === 'mozart-allegro' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Clean Viennese 5-line classical staff with graceful eighth-note phrase */}
          {[280, 286, 292, 298, 304].map((y) => (
            <line key={y} x1="24" y1={y} x2="246" y2={y} strokeWidth="0.65" opacity="0.72" />
          ))}
          <g fill={strokeA}>
            <ellipse cx="64" cy="298" rx="3.4" ry="2.4" transform="rotate(-18 64 298)" />
            <line x1="67" y1="297" x2="67" y2="278" strokeWidth="1" />
            <ellipse cx="90" cy="292" rx="3.4" ry="2.4" transform="rotate(-18 90 292)" />
            <line x1="93" y1="291" x2="93" y2="274" strokeWidth="1" />
            <ellipse cx="116" cy="286" rx="3.4" ry="2.4" transform="rotate(-18 116 286)" />
            <line x1="119" y1="285" x2="119" y2="271" strokeWidth="1" />
            <line x1="67" y1="278" x2="119" y2="271" strokeWidth="1.8" />
            <ellipse cx="154" cy="280" rx="3.8" ry="2.6" transform="rotate(-18 154 280)" />
            <line x1="150.5" y1="281" x2="150.5" y2="300" strokeWidth="1" />
          </g>
          <path d="M 60 274 Q 108 260 158 273" strokeWidth="0.8" opacity="0.72" />
        </g>
      )}

      {motifId === 'beethoven-fate' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Iconic Symphony No. 5 Fate Motif: G-G-G-E♭ with Fermata */}
          <rect x="22" y="272" width="298" height="44" rx="4" fill="rgba(16, 8, 8, 0.34)" stroke="none" />
          {[280, 286, 292, 298, 304].map((y) => (
            <line key={y} x1="26" y1={y} x2="316" y2={y} strokeWidth="0.7" opacity="0.78" />
          ))}
          <line x1="154" y1="280" x2="154" y2="304" strokeWidth="0.9" />
          {/* Three short eighth-note knocks (G4) */}
          <g fill={strokeA}>
            {[62, 88, 114].map((x) => (
              <React.Fragment key={x}>
                <ellipse cx={x} cy="298" rx="3.6" ry="2.5" transform={`rotate(-18 ${x} 298)`} />
                <line x1={x + 3.2} y1="297" x2={x + 3.2} y2="278" strokeWidth="1.1" />
              </React.Fragment>
            ))}
            <line x1="65.2" y1="278" x2="117.2" y2="278" strokeWidth="2.1" />
            {/* Dramatic held E♭4 half note with Fermata */}
            <ellipse cx="186" cy="304" rx="4.4" ry="2.9" transform="rotate(-18 186 304)" fill="none" strokeWidth="1.4" />
            <line x1="190" y1="303" x2="190" y2="281" strokeWidth="1.15" />
            <path d="M 176 276 Q 186 266 196 276" fill="none" strokeWidth="1.15" />
            <circle cx="186" cy="274" r="1.4" />
          </g>
        </g>
      )}

      {motifId === 'michelangelo-sistine' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Sistine Vaulted Coffer Arch & Sculptor Chisel Cross */}
          <path d="M 26 312 Q 112 264 198 312" strokeWidth="1.15" />
          <path d="M 42 312 Q 112 274 182 312" strokeWidth="0.7" strokeDasharray="3 3" />
          <line x1="112" y1="278" x2="112" y2="312" strokeWidth="0.7" opacity="0.6" />
          {/* Sculptor mallet & chisel crest */}
          <g transform="translate(262, 294)">
            <line x1="-16" y1="14" x2="16" y2="-14" strokeWidth="1.25" />
            <polygon points="12,-16 19,-18 17,-11" fill={strokeA} stroke="none" />
            <line x1="-14" y1="-12" x2="14" y2="12" strokeWidth="1.15" />
            <rect x="-18" y="-17" width="10" height="6" rx="1" transform="rotate(40 -13 -14)" fill={strokeB} fillOpacity="0.45" strokeWidth="0.8" />
          </g>
        </g>
      )}

      {motifId === 'dante-spheres' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Concentric 9 Celestial Spheres of Paradiso + Florentine Laurel */}
          <g transform="translate(76, 294)">
            {[6, 11, 16, 21, 26].map((r, i) => (
              <circle key={r} cx="0" cy="0" r={r} strokeWidth={i === 4 ? '1.1' : '0.65'} strokeDasharray={i % 2 === 1 ? '2 3' : undefined} />
            ))}
            <polygon points="0,-5 1.5,-1.5 5,0 1.5,1.5 0,5 -1.5,1.5 -5,0 -1.5,-1.5" fill={strokeA} stroke="none" />
          </g>
          {/* Laurel branch sweeping right */}
          <path d="M 118 308 Q 178 286 246 296" strokeWidth="1" />
          {[138, 162, 186, 210].map((lx, idx) => (
            <ellipse key={lx} cx={lx} cy={296 - (idx % 2 === 0 ? 7 : -6)} rx="7" ry="2.8" transform={`rotate(${idx % 2 === 0 ? -24 : 20} ${lx} 296)`} strokeWidth="0.8" />
          ))}
        </g>
      )}

      {motifId === 'homer-lyre' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Archaic Greek Key Meander & 7-string Bronze Lyre */}
          <g transform="translate(56, 294)">
            <path d="M -14 -16 C -22 -4 -18 14 -6 18 L 6 18 C 18 14 22 -4 14 -16" strokeWidth="1.25" />
            <line x1="-16" y1="-12" x2="16" y2="-12" strokeWidth="1.2" />
            {[-7, -3.5, 0, 3.5, 7].map((sx) => (
              <line key={sx} x1={sx} y1="-12" x2={sx} y2="16" strokeWidth="0.55" opacity="0.8" />
            ))}
          </g>
          {/* Archaic Aegean wave + Greek key motif */}
          <path d="M 96 302 L 110 302 L 110 290 L 122 290 L 122 298 L 116 298 L 116 294 M 132 302 L 146 302 L 146 290 L 158 290 L 158 298 L 152 298 L 152 294 M 168 302 L 182 302 L 182 290 L 194 290 L 194 298 L 188 298 L 188 294" strokeWidth="0.9" />
        </g>
      )}

      {motifId === 'tolstoy-comet' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Great Comet of 1812 arcing above an open manuscript chronicle */}
          <path d="M 30 306 Q 104 274 202 280" strokeWidth="1.15" />
          <path d="M 36 310 Q 108 282 198 284" strokeWidth="0.65" strokeDasharray="3 3" />
          <polygon points="204,280 207,274 210,280 216,283 210,286 207,292 204,286 198,283" fill={strokeA} stroke="none" />
          {/* Open chronicle book silhouette */}
          <g transform="translate(264, 296)">
            <path d="M -24 8 Q -12 2 0 8 Q 12 2 24 8 L 24 -10 Q 12 -16 0 -10 Q -12 -16 -24 -10 Z" strokeWidth="0.95" fill={strokeB} fillOpacity="0.1" />
            <line x1="0" y1="-10" x2="0" y2="8" strokeWidth="0.8" />
          </g>
        </g>
      )}

      {motifId === 'picasso-cubism' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Refined Gallery Cubist Faceted Shard Planes (restrained architectural modernism) */}
          <polygon points="28,314 58,274 102,286 84,316" strokeWidth="1" fill={strokeB} fillOpacity="0.12" />
          <polygon points="78,280 132,270 156,310 104,312" strokeWidth="0.95" fill={strokeA} fillOpacity="0.06" />
          <line x1="58" y1="274" x2="156" y2="310" strokeWidth="0.65" opacity="0.68" />
          {/* Minimalist continuous-line dove motif on right */}
          <path d="M 192 302 C 206 286 226 280 242 292 C 254 278 272 280 280 290 C 266 296 254 306 236 306 C 222 306 208 308 192 302 Z" strokeWidth="1.05" />
        </g>
      )}

      {/* =================== HISTORY & THOUGHT (8) =================== */}

      {motifId === 'socrates-athens' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Ionic fluted column capitals on rails + Athenian olive sprig */}
          <g transform="translate(46, 294)">
            <circle cx="-12" cy="-12" r="5" strokeWidth="1" />
            <circle cx="12" cy="-12" r="5" strokeWidth="1" />
            <line x1="-12" y1="-17" x2="12" y2="-17" strokeWidth="1" />
            <rect x="-10" y="-7" width="20" height="26" strokeWidth="0.9" />
            <line x1="-4" y1="-7" x2="-4" y2="19" strokeWidth="0.65" />
            <line x1="4" y1="-7" x2="4" y2="19" strokeWidth="0.65" />
          </g>
          <path d="M 88 302 Q 146 282 214 298" strokeWidth="0.95" />
          <circle cx="122" cy="292" r="2.2" fill={strokeA} stroke="none" />
          <circle cx="164" cy="288" r="2.2" fill={strokeA} stroke="none" />
        </g>
      )}

      {motifId === 'laozi-dao' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Classical Ink-Wash Mountain Ridges & Cloud Scroll + Taiji Seal */}
          <path d="M 24 314 Q 68 274 114 298 T 208 282 T 318 308" strokeWidth="1.25" />
          <path d="M 46 316 Q 102 288 158 304 T 288 296" strokeWidth="0.75" opacity="0.7" />
          {/* Refined Daoist Taiji emblem on left */}
          <g transform="translate(56, 286)">
            <circle cx="0" cy="0" r="14" strokeWidth="1" />
            <path d="M 0 -14 A 7 7 0 0 1 0 0 A 7 7 0 0 0 0 14" strokeWidth="0.9" />
            <circle cx="0" cy="-7" r="1.8" fill={strokeA} stroke="none" />
            <circle cx="0" cy="7" r="1.8" strokeWidth="0.8" />
          </g>
        </g>
      )}

      {motifId === 'kant-starry-sky' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Northern Star Dome Arc above + Moral Plumb-line Balance below */}
          <path d="M 32 308 A 140 82 0 0 1 226 308" strokeWidth="0.85" strokeDasharray="3 3" />
          {[[62, 286], [96, 276], [128, 284], [158, 274], [192, 286]].map(([sx, sy], i) => (
            <circle key={i} cx={sx} cy={sy} r={i % 2 === 0 ? 2.2 : 1.5} fill={strokeA} stroke="none" />
          ))}
          <path d="M 62 286 L 96 276 L 128 284 L 158 274 L 192 286" strokeWidth="0.55" opacity="0.65" />
          {/* Moral law plumb bob */}
          <g transform="translate(268, 274)">
            <line x1="0" y1="0" x2="0" y2="30" strokeWidth="1" />
            <polygon points="0,30 -6,38 0,44 6,38" strokeWidth="0.95" fill={strokeB} fillOpacity="0.24" />
          </g>
        </g>
      )}

      {motifId === 'adamsmith-compass' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Maritime Trade Compass Rose & Interlocking Exchange Rings */}
          <g transform="translate(64, 294)">
            <circle cx="0" cy="0" r="20" strokeWidth="0.9" />
            <polygon points="0,-18 4,-4 18,0 4,4 0,18 -4,4 -18,0 -4,-4" strokeWidth="0.85" fill={strokeB} fillOpacity="0.16" />
          </g>
          <g transform="translate(168, 294)">
            <circle cx="-18" cy="0" r="16" strokeWidth="0.95" />
            <circle cx="0" cy="0" r="16" strokeWidth="0.95" />
            <circle cx="18" cy="0" r="16" strokeWidth="0.95" />
          </g>
        </g>
      )}

      {motifId === 'luther-rose' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Engraved Geometric 5-Petal Luther Rose Seal + Wittenberg Gothic Arch */}
          <g transform="translate(64, 294)">
            <circle cx="0" cy="0" r="20" strokeWidth="1.05" />
            {[0, 72, 144, 216, 288].map((deg) => (
              <circle
                key={deg}
                cx={Math.cos((deg * Math.PI) / 180) * 8.5}
                cy={Math.sin((deg * Math.PI) / 180) * 8.5}
                r="6.2"
                strokeWidth="0.75"
              />
            ))}
            <line x1="0" y1="-6" x2="0" y2="6" stroke={strokeA} strokeWidth="1.15" />
            <line x1="-4.5" y1="-1" x2="4.5" y2="-1" stroke={strokeA} strokeWidth="1.15" />
          </g>
          {/* Gothic Wittenberg arch */}
          <path d="M 118 314 L 118 292 Q 146 270 174 292 L 174 314" strokeWidth="0.95" />
          <line x1="146" y1="280" x2="146" y2="314" strokeWidth="0.7" />
        </g>
      )}

      {motifId === 'alexander-vergina' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* 16-Ray Macedonian Vergina Sun Star + Eurasian Expedition Arc */}
          <g transform="translate(66, 294)">
            <circle cx="0" cy="0" r="4.5" fill={strokeA} stroke="none" />
            {Array.from({ length: 16 }).map((_, i) => {
              const a = (i * Math.PI * 2) / 16;
              const len = i % 2 === 0 ? 22 : 15;
              return (
                <line
                  key={i}
                  x1={Math.cos(a) * 5.5}
                  y1={Math.sin(a) * 5.5}
                  x2={Math.cos(a) * len}
                  y2={Math.sin(a) * len}
                  strokeWidth={i % 2 === 0 ? '1.1' : '0.7'}
                />
              );
            })}
          </g>
          {/* Pella -> Babylon -> Indus expedition route arc */}
          <path d="M 108 302 Q 178 278 252 300" strokeWidth="1" strokeDasharray="4 3" />
          <circle cx="108" cy="302" r="2.2" fill={strokeA} stroke="none" />
          <circle cx="180" cy="289" r="2.4" fill={strokeA} stroke="none" />
          <circle cx="252" cy="300" r="2.2" fill={strokeB} stroke="none" />
        </g>
      )}

      {motifId === 'napoleon-laurel' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Imperial Laurel Wreath Framing 'N' Crest + Code Civil Scroll */}
          <g transform="translate(66, 294)">
            <path d="M -8 18 C -22 10 -24 -10 -10 -18" strokeWidth="1.2" />
            <path d="M 8 18 C 22 10 24 -10 10 -18" strokeWidth="1.2" />
            <text x="0" y="6" fill={strokeA} stroke="none" fontFamily="Cinzel, Georgia, serif" fontSize="15" fontWeight="700" textAnchor="middle">
              N
            </text>
          </g>
          {/* Code Civil Legal Tablet */}
          <g transform="translate(120, 278)">
            <rect x="0" y="0" width="62" height="32" rx="3" strokeWidth="0.95" fill={strokeB} fillOpacity="0.1" />
            <line x1="8" y1="10" x2="54" y2="10" strokeWidth="0.65" />
            <line x1="8" y1="18" x2="54" y2="18" strokeWidth="0.65" />
            <line x1="8" y1="25" x2="38" y2="25" strokeWidth="0.65" />
          </g>
        </g>
      )}

      {motifId === 'cailun-paper' && (
        <g stroke={`url(#ssr-motif-${idSuffix})`}>
          {/* Eastern Han Papermaking Bamboo Screen Mesh + Vermilion Seal Stamp */}
          <g transform="translate(28, 276)">
            <rect x="0" y="0" width="94" height="36" rx="2" strokeWidth="1" fill={strokeB} fillOpacity="0.1" />
            {[12, 24].map((y) => (
              <line key={y} x1="0" y1={y} x2="94" y2={y} strokeWidth="0.5" opacity="0.68" />
            ))}
            {[18, 36, 54, 72].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="36" strokeWidth="0.5" opacity="0.68" />
            ))}
          </g>
          {/* Classical Chinese Seal Stamp Cartouche */}
          <g transform="translate(142, 278)">
            <rect x="0" y="0" width="32" height="32" rx="3" stroke="#e06552" strokeWidth="1.25" fill="rgba(178, 46, 36, 0.24)" />
            <text x="16" y="14" fill="#ffe9d6" stroke="none" fontSize="8.5" fontWeight="700" textAnchor="middle">
              蔡侯
            </text>
            <text x="16" y="26" fill="#ffe9d6" stroke="none" fontSize="8.5" fontWeight="700" textAnchor="middle">
              造纸
            </text>
          </g>
        </g>
      )}

      {/* Engraved Character Caption cleanly positioned above bottom nameplate */}
      <text
        x="320"
        y="330"
        fill={strokeA}
        fillOpacity={finish === 'standard' ? '0.68' : '0.84'}
        fontSize="8.2"
        fontFamily="JetBrains Mono, monospace"
        textAnchor="end"
        letterSpacing="1.05"
      >
        {engravedCaption}
      </text>
    </svg>
  );
}

/**
 * 4. Angle-Gated Latent Hot-Foil Layer (active on `holo` and `gilded` SSR finishes)
 */
export function renderSsrLatentLayer(
  latentLines: [string, string, string],
  idSuffix: string,
  palette: SsrVisualPalette,
  finish: CardFinish
): React.ReactNode {
  if (finish === 'standard') return null;
  const isGilded = finish === 'gilded';

  return (
    <div className="ur-latent-foil-layer z-20" aria-hidden="true">
      <svg viewBox="0 0 344 506" className="w-full h-full" fill="none">
        <defs>
          <linearGradient id={`ssr-latent-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isGilded ? '#fff9de' : '#ffffff'} stopOpacity="0.95" />
            <stop offset="45%" stopColor={isGilded ? '#f0c45c' : palette.accent} stopOpacity="0.92" />
            <stop offset="100%" stopColor={isGilded ? '#ffeaab' : palette.inkLight} stopOpacity="0.94" />
          </linearGradient>
        </defs>

        {/* Left-margin archival inscription */}
        <g fill={`url(#ssr-latent-${idSuffix})`} fontFamily="JetBrains Mono, monospace" opacity="0.86">
          <text x="22" y="138" fontSize="6.5" letterSpacing="0.7">
            {latentLines[0]}
          </text>
          <text x="22" y="151" fontSize="6.2" letterSpacing="0.55" opacity="0.8">
            {latentLines[1]}
          </text>
        </g>

        {/* Right-margin archival inscription */}
        <g
          fill={`url(#ssr-latent-${idSuffix})`}
          fontFamily="Cormorant Garamond, Georgia, serif"
          fontStyle="italic"
          textAnchor="end"
          opacity="0.88"
        >
          <text x="322" y="232" fontSize="8" letterSpacing="0.6">
            {latentLines[2]}
          </text>
          <text x="322" y="245" fontSize="6.2" fontFamily="JetBrains Mono, monospace" fontStyle="normal" opacity="0.8">
            {isGilded ? '24K GILDED HALL OF FAME' : 'PRISMATIC HOLO EDITION'}
          </text>
        </g>

        {/* Subtle perimeter catch-light halo */}
        <rect
          x="14"
          y="14"
          width="316"
          height="478"
          rx="6.5"
          stroke={`url(#ssr-latent-${idSuffix})`}
          strokeWidth={isGilded ? '1.6' : '1.1'}
          opacity="0.72"
        />
      </svg>
    </div>
  );
}

/**
 * 5. Debossed Domain Back Seal Watermark (Linen Dossier Back Face)
 */
export function renderSsrBackWatermark(
  domain: SsrDomainTemplate,
  idSuffix: string,
  palette: SsrVisualPalette
): React.ReactNode {
  return (
    <svg
      viewBox="0 0 344 506"
      className="absolute inset-0 w-full h-full pointer-events-none z-0 ur-back-latent-crest"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`ssr-back-seal-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.primary} stopOpacity="0.14" />
          <stop offset="50%" stopColor={palette.secondary} stopOpacity="0.2" />
          <stop offset="100%" stopColor={palette.primary} stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <g transform="translate(172, 244)" stroke={`url(#ssr-back-seal-${idSuffix})`} strokeWidth="0.9">
        <circle cx="0" cy="0" r="102" strokeDasharray="4 6" />
        <circle cx="0" cy="0" r="88" strokeWidth="0.7" />
        {domain === 'math' && (
          <>
            <polygon points="0,-78 68,39 -68,39" />
            <polygon points="0,78 68,-39 -68,-39" opacity="0.65" />
            <line x1="-96" y1="0" x2="96" y2="0" strokeDasharray="2 4" />
          </>
        )}
        {domain === 'science' && (
          <>
            <ellipse cx="0" cy="0" rx="112" ry="38" transform="rotate(-24)" />
            <ellipse cx="0" cy="0" rx="112" ry="38" transform="rotate(24)" />
            <circle cx="0" cy="0" r="24" />
          </>
        )}
        {domain === 'arts' && (
          <>
            <path d="M -78 -32 Q 0 -86 78 -32" />
            <path d="M -78 32 Q 0 86 78 32" />
            <polygon points="0,-54 14,-14 54,0 14,14 0,54 -14,14 -54,0 -14,-14" />
          </>
        )}
        {domain === 'history' && (
          <>
            <rect x="-58" y="-58" width="116" height="116" transform="rotate(45)" />
            <circle cx="0" cy="0" r="46" />
            <line x1="0" y1="-94" x2="0" y2="94" strokeDasharray="3 4" />
            <line x1="-94" y1="0" x2="94" y2="0" strokeDasharray="3 4" />
          </>
        )}
      </g>
    </svg>
  );
}
