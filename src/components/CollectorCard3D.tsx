import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FINISH_META, RARITY_META, SERIES_META } from '../config/probabilities';
import type { CardDefinition, CardFinish } from '../types/game';
import { CardArtwork } from './CardArtwork';

export interface CollectorCard3DProps {
  card: CardDefinition;
  finish?: CardFinish;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  interactive?: boolean;
  flippable?: boolean;
  initialFlipped?: boolean;
  faceDown?: boolean;
  locked?: boolean;
  isMisprint?: boolean;
  isSigned?: boolean;
  isNew?: boolean;
  count?: number;
  autoSweep?: boolean;
  reducedMotion?: boolean;
  onClick?: () => void;
  onFlipChange?: (flipped: boolean) => void;
  className?: string;
}

const SIZE_DIMENSIONS: Record<NonNullable<CollectorCard3DProps['size']>, { w: number; h: number }> = {
  xs: { w: 146, h: 224 },
  sm: { w: 184, h: 282 },
  md: { w: 228, h: 350 },
  lg: { w: 274, h: 422 },
  xl: { w: 316, h: 486 },
};

/**
 * Physical-grade 3D collectible card with spring-damped inertia, multi-layer optical foil
 * coatings (Standard / Holo / Gilded / Anomaly), drag rotation, 180° flip to museum card back,
 * and special variant inlays (Virtual Facsimile Signed & CMYK Printing Misprint).
 */
export const CollectorCard3D: React.FC<CollectorCard3DProps> = ({
  card,
  finish = 'standard',
  size = 'md',
  interactive = true,
  flippable = false,
  initialFlipped = false,
  faceDown = false,
  locked = false,
  isMisprint = false,
  isSigned = false,
  isNew = false,
  count,
  autoSweep = false,
  reducedMotion = false,
  onClick,
  onFlipChange,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(initialFlipped || faceDown);

  useEffect(() => {
    setFlipped(initialFlipped || faceDown);
  }, [initialFlipped, faceDown]);

  // Spring physics state kept in refs for silky 60fps updates without React re-renders
  const springRef = useRef({
    rx: 0,
    ry: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    px: 50,
    py: 50,
    scale: 1,
    tScale: 1,
    flipAngle: initialFlipped || faceDown ? 180 : 0,
    tFlipAngle: initialFlipped || faceDown ? 180 : 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    rafId: 0,
  });

  useEffect(() => {
    springRef.current.tFlipAngle = flipped ? 180 : 0;
  }, [flipped]);

  const applyVars = useCallback(() => {
    const el = bodyRef.current;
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
  }, []);

  // Spring simulation loop
  useEffect(() => {
    let running = true;
    const stiffness = reducedMotion ? 0.45 : 0.14;
    const damping = reducedMotion ? 0.55 : 0.74;

    const tick = (t: number) => {
      if (!running) return;
      const s = springRef.current;

      if (autoSweep && !s.dragging && !reducedMotion) {
        s.tx = Math.sin(t * 0.0012) * 11;
        s.ty = Math.cos(t * 0.0016) * 16;
        s.px = 50 + Math.cos(t * 0.0016) * 34;
        s.py = 50 + Math.sin(t * 0.0012) * 30;
      }

      const ax = (s.tx - s.rx) * stiffness;
      const ay = (s.ty - s.ry) * stiffness;
      s.vx = (s.vx + ax) * damping;
      s.vy = (s.vy + ay) * damping;
      s.rx += s.vx;
      s.ry += s.vy;

      s.scale += (s.tScale - s.scale) * 0.18;
      s.flipAngle += (s.tFlipAngle - s.flipAngle) * (reducedMotion ? 0.65 : 0.15);

      applyVars();
      s.rafId = requestAnimationFrame(tick);
    };

    springRef.current.rafId = requestAnimationFrame(tick);
    return () => {
      running = false;
      cancelAnimationFrame(springRef.current.rafId);
    };
  }, [applyVars, autoSweep, reducedMotion]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || reducedMotion) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const s = springRef.current;

      if (s.dragging) {
        const dx = e.clientX - s.dragStartX;
        const dy = e.clientY - s.dragStartY;
        if (Math.hypot(dx, dy) > 8) s.dragMoved = true;
        s.ty = Math.max(-42, Math.min(42, dx * 0.38));
        s.tx = Math.max(-32, Math.min(32, -dy * 0.34));
        s.px = Math.max(5, Math.min(95, 50 + dx * 0.35));
        s.py = Math.max(5, Math.min(95, 50 + dy * 0.35));
        return;
      }

      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      const maxTilt = size === 'xl' || size === 'lg' ? 19 : 15;
      s.ty = (nx - 0.5) * maxTilt * 2;
      s.tx = (0.5 - ny) * maxTilt * 2;
      s.px = nx * 100;
      s.py = ny * 100;
      s.tScale = 1.028;
    },
    [interactive, reducedMotion, size]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return;
      const s = springRef.current;
      s.dragging = true;
      s.dragStartX = e.clientX;
      s.dragStartY = e.clientY;
      s.dragMoved = false;
      s.tScale = 1.045;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
    },
    [interactive]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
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

      // Swipe past 95px horizontally flips when flippable!
      if (wasDragging && flippable && Math.abs(dx) > 95) {
        const next = !flipped;
        setFlipped(next);
        onFlipChange?.(next);
        return;
      }

      if (!moved) {
        if (onClick) {
          onClick();
        } else if (flippable) {
          const next = !flipped;
          setFlipped(next);
          onFlipChange?.(next);
        }
      }
    },
    [flippable, flipped, onClick, onFlipChange]
  );

  const handlePointerLeave = useCallback(() => {
    const s = springRef.current;
    if (s.dragging) return;
    s.tx = 0;
    s.ty = 0;
    s.px = 50;
    s.py = 50;
    s.tScale = 1;
  }, []);

  const dims = SIZE_DIMENSIONS[size];
  const rMeta = RARITY_META[card.rarity];
  const fMeta = FINISH_META[finish];
  const sMeta = SERIES_META[card.series];
  const compact = size === 'xs' || size === 'sm';

  const outerShadow =
    locked
      ? '0 10px 26px rgba(0,0,0,0.55)'
      : finish === 'gilded'
        ? `0 18px 42px rgba(0,0,0,0.72), 0 0 28px rgba(235, 190, 92, 0.34)`
        : finish === 'anomaly' || card.rarity === 'EX'
          ? `0 18px 44px rgba(0,0,0,0.76), 0 0 28px rgba(93, 245, 216, 0.28)`
          : card.rarity === 'UR' || card.rarity === 'SSR'
            ? `0 18px 42px rgba(0,0,0,0.72), 0 0 26px ${rMeta.glow}`
            : '0 14px 32px rgba(0,0,0,0.65)';

  return (
    <div
      ref={containerRef}
      className={`card-scene relative inline-block select-none ${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      style={{ width: dims.w, height: dims.h }}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      role={onClick || flippable ? 'button' : undefined}
      tabIndex={onClick || flippable ? 0 : undefined}
      aria-label={locked ? `未解锁档案 ${card.id}` : `${card.name} (${card.rarity} · ${fMeta.name})`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (onClick) onClick();
          else if (flippable) {
            const next = !flipped;
            setFlipped(next);
            onFlipChange?.(next);
          }
        }
      }}
    >
      <div
        ref={bodyRef}
        className="card-body-3d rounded-[13px]"
        style={{ boxShadow: outerShadow }}
      >
        {/* ================= FRONT FACE ================= */}
        <div
          className="card-face flex flex-col paper-grain"
          style={{
            background: locked
              ? 'linear-gradient(160deg, #14151b 0%, #0c0d11 100%)'
              : `linear-gradient(162deg, ${card.art.primary} 0%, #111319 52%, #0b0c10 100%)`,
            border: locked
              ? '1.5px solid rgba(255,255,255,0.09)'
              : finish === 'gilded'
                ? '2px solid #e9c269'
                : finish === 'anomaly'
                  ? '2px solid #5df5d8'
                  : `1.5px solid ${rMeta.border}`,
          }}
        >
          {/* Inner engraved museum mat frame */}
          <div
            className="absolute inset-[5px] rounded-[9px] pointer-events-none"
            style={{
              border: locked
                ? '1px solid rgba(255,255,255,0.05)'
                : `1px solid ${finish === 'gilded' ? 'rgba(245,204,114,0.45)' : `${card.art.accent}38`}`,
            }}
          />

          {locked ? (
            /* Unowned Codex Silhouette / Redacted Dossier */
            <div className="relative z-10 flex flex-col items-center justify-between h-full p-4 text-center">
              <div className="w-full flex items-center justify-between text-[10px] font-mono-archival text-[#6d675d]">
                <span>{card.id}</span>
                <span>{card.rarity}</span>
              </div>
              <div className="flex flex-col items-center gap-2.5 my-auto opacity-65">
                <div className="w-16 h-16 rounded-full border border-dashed border-[#c9a45c]/30 flex items-center justify-center">
                  <span className="font-display text-2xl text-[#8d8475]">?</span>
                </div>
                <div className="text-[11px] tracking-[0.2em] font-mono-archival text-[#7a7368] uppercase">
                  UNCATALOGUED
                </div>
                <div className="text-xs text-[#6f695e] px-2 line-clamp-2">
                  {sMeta.name} · 档案封存中
                </div>
              </div>
              <div className="w-full pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono-archival text-[#5d5850]">
                <span>#{String(card.catalogNumber).padStart(3, '0')}</span>
                <span>{card.era}</span>
              </div>
            </div>
          ) : (
            /* Owned / Revealed Collector Card Content */
            <div className="relative z-10 flex flex-col h-full p-[10px]">
              {/* Top Header Row: Rarity + Series + Finish */}
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className="font-display font-bold leading-none px-1.5 py-0.5 rounded-[4px] border"
                    style={{
                      fontSize: compact ? '11px' : '13px',
                      color: rMeta.color,
                      backgroundColor: rMeta.bgBadge,
                      borderColor: `${rMeta.border}aa`,
                    }}
                  >
                    {card.rarity}
                  </span>
                  {!compact && (
                    <span
                      className="text-[10px] font-mono-archival tracking-wider uppercase opacity-80"
                      style={{ color: sMeta.color }}
                    >
                      {sMeta.shortName}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {finish !== 'standard' && (
                    <span
                      className="font-mono-archival text-[9px] font-semibold px-1.5 py-0.5 rounded-[3px] border tracking-wider"
                      style={{
                        color: fMeta.color,
                        borderColor: `${fMeta.color}66`,
                        backgroundColor: 'rgba(10, 11, 16, 0.72)',
                      }}
                    >
                      {fMeta.name}
                    </span>
                  )}
                  {isNew && (
                    <span className="font-mono-archival text-[9px] font-bold px-1.5 py-0.5 rounded-[3px] bg-[#c9a45c] text-[#0c0d10]">
                      NEW
                    </span>
                  )}
                  {typeof count === 'number' && count > 1 && !isNew && (
                    <span className="font-mono-archival text-[9px] px-1 py-0.5 rounded bg-black/55 text-[#c8beae] border border-white/10">
                      ×{count}
                    </span>
                  )}
                </div>
              </div>

              {/* Artwork Illustration Plate */}
              <div
                className="relative w-full rounded-[7px] overflow-hidden shrink-0"
                style={{
                  height: compact ? '46%' : '47%',
                  border: `1px solid ${card.art.accent}44`,
                  boxShadow: 'inset 0 0 18px rgba(0,0,0,0.65)',
                }}
              >
                <CardArtwork card={card} compact={compact} />

                {/* Special Event Variant Stamps */}
                {isMisprint && (
                  <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 bg-black/80 px-1.5 py-0.5 rounded border border-[#e05b4d]/70">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                    <span className="w-1.5 h-1.5 rounded-full bg-pink-500" />
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-300" />
                    <span className="text-[8px] font-mono-archival text-[#f59c90] ml-1">错版</span>
                  </div>
                )}
                {isSigned && size === 'xs' && (
                  <div className="absolute bottom-1 right-1 bg-black/75 px-1.5 py-0.5 rounded border border-[#e8c474]/60 text-[8px] font-mono-archival text-[#f7da92]">
                    ✎ 仿制签名
                  </div>
                )}
              </div>

              {/* Title & Archival Plaque */}
              <div className="flex-1 flex flex-col justify-between pt-2 px-0.5 min-h-0">
                <div>
                  <div
                    className="font-bold text-[#f7f0e2] leading-tight truncate"
                    style={{ fontSize: size === 'xs' ? '13px' : size === 'sm' ? '15px' : size === 'md' ? '17px' : '20px' }}
                  >
                    {card.name}
                  </div>
                  <div
                    className="font-editorial italic truncate mt-0.5"
                    style={{
                      fontSize: compact ? '10px' : '11.5px',
                      color: `${card.art.accent}dd`,
                    }}
                  >
                    {card.englishName}
                  </div>
                  <p
                    className="text-[#c8bfae] leading-snug mt-1 line-clamp-2"
                    style={{ fontSize: compact ? '10px' : '11.5px' }}
                  >
                    {card.title}
                  </p>
                </div>

                {/* Virtual Facsimile Signed Calligraphic Overlay */}
                {isSigned && size !== 'xs' && (
                  <div className="my-0.5 px-2 py-0.5 rounded bg-gradient-to-r from-[#c9a45c]/15 via-[#f5d484]/22 to-[#c9a45c]/15 border border-[#e8c474]/45 flex items-center justify-between">
                    <span
                      className="font-editorial italic font-semibold text-[#fce29a] truncate"
                      style={{ fontSize: compact ? '11px' : '14px' }}
                    >
                      {card.signature}
                    </span>
                    <span className="text-[7.5px] font-mono-archival tracking-wider text-[#e8c474]/90 shrink-0 ml-1">
                      虚拟仿制签名
                    </span>
                  </div>
                )}

                {/* Bottom Archival Catalog Bar */}
                <div className="pt-1.5 mt-auto border-t border-white/10 flex items-center justify-between gap-1 text-[9.5px] font-mono-archival text-[#9a9181]">
                  <span className="truncate">{card.era}</span>
                  <span className="shrink-0 opacity-80">{card.id}</span>
                </div>
              </div>
            </div>
          )}

          {/* ================= MULTI-LAYER OPTICAL FOIL OVERLAYS ================= */}
          {!locked && (
            <>
              {finish === 'holo' && (
                <>
                  <div className="foil-holo-grating z-20" />
                  <div className="foil-holo-prism-band z-20" />
                  <div className="foil-holo-sparkle z-20" />
                </>
              )}
              {finish === 'gilded' && (
                <>
                  <div className="foil-gilded-brush z-20" />
                  <div className="foil-gilded-rim z-20" />
                  <div className="foil-holo-sparkle z-20" />
                </>
              )}
              {finish === 'anomaly' && (
                <>
                  <div className="foil-anomaly-oil z-20" />
                  <div className="foil-anomaly-grid z-20" />
                  <div className="foil-holo-prism-band z-20" />
                </>
              )}
              {isMisprint && <div className="misprint-offset-layer z-20" />}
              <div className="foil-glare-base z-30" />
            </>
          )}
        </div>

        {/* ================= BACK FACE (ARCHIVAL MUSEUM BACK) ================= */}
        <div
          className="card-face card-face-back paper-grain flex flex-col justify-between p-3.5"
          style={{
            background:
              faceDown
                ? 'radial-gradient(circle at 50% 42%, #1d212e 0%, #0d0f15 76%, #08090c 100%)'
                : `radial-gradient(circle at 50% 25%, ${card.art.primary} 0%, #0f1117 68%, #090a0d 100%)`,
            border: `1.5px solid ${faceDown ? 'rgba(201,164,92,0.52)' : rMeta.border}`,
          }}
        >
          <div
            className="absolute inset-[6px] rounded-[8px] pointer-events-none"
            style={{ border: '1px solid rgba(201, 164, 92, 0.25)' }}
          />

          {faceDown ? (
            /* Unrevealed Stack Card Back — Engraved Celestial Emblem */
            <div className="relative z-10 flex flex-col items-center justify-between h-full py-3">
              <div className="text-[9px] font-mono-archival tracking-[0.28em] text-[#c9a45c]/80">
                HUMANITY ARCHIVE
              </div>

              <svg viewBox="0 0 140 140" className="w-[68%] max-w-[146px] text-[#c9a45c]" fill="none">
                <circle cx="70" cy="70" r="60" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
                <circle cx="70" cy="70" r="50" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.2" strokeDasharray="3 4" />
                <circle cx="70" cy="70" r="32" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
                <polygon
                  points="70,12 78,58 124,70 78,82 70,128 62,82 16,70 62,58"
                  fill="currentColor"
                  fillOpacity="0.16"
                  stroke="currentColor"
                  strokeWidth="1.3"
                />
                <circle cx="70" cy="70" r="6" fill="currentColor" />
              </svg>

              <div className="text-center">
                <div className="font-display text-xs tracking-[0.26em] text-[#e7cf93]">
                  人类群星闪耀时
                </div>
                <div className="text-[8.5px] font-mono-archival text-[#8c8475] tracking-[0.2em] mt-0.5">
                  CLICK TO REVEAL
                </div>
              </div>
            </div>
          ) : (
            /* Detailed Archival Reverse Side (when inspecting & flipping owned card!) */
            <div className="relative z-10 flex flex-col justify-between h-full text-left">
              <div className="flex items-center justify-between border-b border-[#c9a45c]/20 pb-1.5">
                <span className="font-mono-archival text-[9.5px] tracking-widest text-[#c9a45c]">
                  ARCHIVE DOSSIER · {card.id}
                </span>
                <span className="font-mono-archival text-[9.5px]" style={{ color: rMeta.color }}>
                  {card.rarity} · {fMeta.shortTag}
                </span>
              </div>

              <div className="my-1.5 space-y-1.5 overflow-hidden">
                <div className="font-bold text-sm text-[#f5ede0]">{card.name}</div>
                <div className="text-[10px] font-mono-archival text-[#a69d8d]">
                  {card.region} · {card.era}
                </div>
                <p
                  className="text-[#d6cebe] leading-relaxed"
                  style={{ fontSize: compact ? '9.5px' : '11px' }}
                >
                  {card.lore}
                </p>
                {!compact && (
                  <blockquote className="pl-2 border-l-2 border-[#c9a45c]/60 italic text-[10.5px] text-[#e5d2a6] leading-snug">
                    “{card.quote}”
                  </blockquote>
                )}
              </div>

              {/* Archival Metrics */}
              <div className="space-y-1 pt-1.5 border-t border-white/10">
                {[
                  { label: '文明影响', val: card.stats.impact },
                  { label: '智识光辉', val: card.stats.intellect },
                  { label: '传世印记', val: card.stats.legacy },
                  { label: '谜团指数', val: card.stats.enigma },
                ].map((m) => (
                  <div key={m.label} className="flex items-center gap-2 text-[9px]">
                    <span className="w-11 text-[#9a9080] shrink-0">{m.label}</span>
                    <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${m.val}%`, backgroundColor: card.art.accent }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono-archival text-[#d6cebe]">{m.val}</span>
                  </div>
                ))}
              </div>

              <div className="pt-1 text-[8.5px] font-mono-archival text-[#8b8274] truncate">
                {card.inscription}
              </div>
            </div>
          )}

          <div className="foil-glare-base z-30" />
        </div>
      </div>
    </div>
  );
};
