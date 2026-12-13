import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CharacterCardBack } from './CharacterCardBack';
import { CharacterCardFront, RARITY_CARD_LABEL } from './CharacterCardFront';
import { CharacterCardThumbnail } from './CharacterCardThumbnail';
import { useCharacterCardCraft } from '../cards/cardCraftRegistry';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import type { CardFinish } from '../types/game';
import type { LowTierFlipOverlayKind } from '../reveal/lowTierFlipMeta';

export { CharacterCardThumbnail };

export interface CharacterCard3DProps {
  character: CharacterCardDefinition;
  /** Physical material finish (standard / holo / gilded / anomaly). UR cards always preserve flagship craft. */
  finish?: CardFinish;
  flipped: boolean;
  onFlipChange: (flipped: boolean) => void;
  size?: 'md' | 'lg';
  reducedMotion?: boolean;
  /** Initial subtle museum tilt settle when freshly revealed (e.g. after UR cinematic) */
  entryGlint?: boolean;
  /** Optional debug/inspection tilt angle lock (e.g. to inspect angle-gated latent foil) */
  forcedTilt?: { rx: number; ry: number } | null;
  thumbnail?: boolean;
  revealOverlay?: LowTierFlipOverlayKind;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Reusable Physical 3D Character Card Renderer.
 * - True deltaTime 2nd-order weighted spring physics (refresh-rate independent, heavy luxury feel)
 * - Stacked 3D gilded cardstock edge thickness visible on tilt & 180° flip
 * - Tilt-angle-driven zonal optics (portrait oil varnish, masked diffraction, specular glaze,
 *   parallax diamond glints, and angle-gated latent hot-foil via CharacterCardCraftSpec)
 * - Smart rAF lifecycle: automatically sleeps when card settles, scrolls offscreen, or tab hides
 */
export const CharacterCard3D: React.FC<CharacterCard3DProps> = ({
  character,
  finish = 'standard',
  flipped,
  onFlipChange,
  size = 'lg',
  reducedMotion = false,
  entryGlint = false,
  forcedTilt = null,
  thumbnail = false,
  revealOverlay = 'none',
}) => {
  const sceneRef = useRef<HTMLDivElement>(null);
  const rotatorRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const [rafRunning, setRafRunning] = useState(false);

  const craft = useCharacterCardCraft(character, finish);
  const rSpec = RARITY_CARD_LABEL[character.rarity];
  const thicknessPx = craft?.optical.thicknessPx ?? rSpec.thicknessPx;
  const edgePalette = craft?.optical.edgePalette ?? rSpec.edgePalette;
  const halfDepth = thicknessPx / 2;

  const opticalConfig = useMemo(
    () => ({
      foilPower: rSpec.foilPower,
      diffraction: craft ? craft.optical.diffractionStrength : rSpec.foilPower,
      specular: craft ? craft.optical.specularStrength : rSpec.foilPower,
      diamond: craft ? craft.optical.diamondSparkleStrength : rSpec.foilPower,
      varnish: craft ? craft.optical.portraitVarnishStrength : 0.25,
      hasLatent: craft?.optical.hasLatentFoil ?? false,
    }),
    [craft, rSpec.foilPower]
  );

  const springRef = useRef({
    rx: entryGlint && !reducedMotion ? 5.5 : 0,
    ry: entryGlint && !reducedMotion ? -13.5 : 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    scale: 1,
    vScale: 0,
    tScale: 1,
    flipAngle: flipped ? 180 : 0,
    vFlip: 0,
    tFlipAngle: flipped ? 180 : 0,
    hovering: false,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartTime: 0,
    dragMoved: false,
    inViewport: true,
    tabVisible: true,
    rafId: 0,
    lastTs: 0,
    settleTimer: 0,
  });

  const syncCssVars = useCallback(() => {
    const el = rotatorRef.current;
    if (!el) return;
    const s = springRef.current;

    // Derive physical reflected light position directly from actual spring tilt angles (NOT raw cursor!)
    // so optical shimmer carries authentic weight & inertial momentum.
    const lightX = clamp(50 - s.ry * 2.15, 2, 98);
    const lightY = clamp(44 + s.rx * 2.05, 4, 96);
    const tiltMag = Math.hypot(s.rx, s.ry);
    const tiltNorm = clamp(tiltMag / 26, 0, 1);

    // Subtle lift during mid-flip (peaks around 90 deg so the slab clears the table physically)
    const flipRad = (s.flipAngle * Math.PI) / 180;
    const flipLift = Math.sin(flipRad); // 0 at 0/180, 1 at 90
    const effectiveScale = s.scale + Math.abs(flipLift) * 0.045;
    const liftZ = Math.abs(flipLift) * 26;

    // Angle-gated latent hot-foil visibility:
    // Virtually invisible flat (<6 deg), catches grazing gallery light smoothly between 8 and 24 deg!
    const latentReveal = opticalConfig.hasLatent
      ? smoothstep(6.5, 19.5, tiltMag) * 0.92
      : 0;
    // Narrow grazing spotlight position that sweeps across the latent engraving with tilt angle
    const latentBandX = clamp(50 + s.ry * 2.4, 5, 95);
    const latentBandY = clamp(48 - s.rx * 2.1, 5, 95);

    // Dynamic metallic edge catch-light angle
    const edgeSheenAngle = 115 + s.ry * 2.8 - s.rx * 1.4;

    el.style.setProperty('--rx', `${s.rx.toFixed(2)}deg`);
    el.style.setProperty('--ry', `${s.ry.toFixed(2)}deg`);
    el.style.setProperty('--flip', `${s.flipAngle.toFixed(2)}deg`);
    el.style.setProperty('--scale', `${effectiveScale.toFixed(4)}`);
    el.style.setProperty('--lift-z', `${liftZ.toFixed(1)}px`);
    el.style.setProperty('--px', `${lightX.toFixed(1)}%`);
    el.style.setProperty('--py', `${lightY.toFixed(1)}%`);
    el.style.setProperty('--px-num', `${lightX.toFixed(1)}`);
    el.style.setProperty('--py-num', `${lightY.toFixed(1)}`);
    el.style.setProperty('--hyp', `${tiltNorm.toFixed(3)}`);
    el.style.setProperty('--foil-power', opticalConfig.foilPower.toFixed(2));
    el.style.setProperty('--diffraction-power', opticalConfig.diffraction.toFixed(2));
    el.style.setProperty('--specular-power', opticalConfig.specular.toFixed(2));
    el.style.setProperty('--diamond-power', opticalConfig.diamond.toFixed(2));
    el.style.setProperty('--varnish-power', opticalConfig.varnish.toFixed(2));
    el.style.setProperty('--latent-reveal', latentReveal.toFixed(3));
    el.style.setProperty('--latent-x', `${latentBandX.toFixed(1)}%`);
    el.style.setProperty('--latent-y', `${latentBandY.toFixed(1)}%`);
    el.style.setProperty('--edge-angle', `${edgeSheenAngle.toFixed(1)}deg`);

    if (shadowRef.current) {
      const sx = (-s.ry * 1.05).toFixed(1);
      const sy = (24 + s.rx * 0.8 + Math.abs(flipLift) * 14).toFixed(1);
      const sScale = (0.94 + tiltNorm * 0.05 + Math.abs(flipLift) * 0.04).toFixed(3);
      const sOpacity = (0.88 - Math.abs(flipLift) * 0.24).toFixed(2);
      shadowRef.current.style.transform = `translate3d(${sx}px, ${sy}px, 0) scale(${sScale})`;
      shadowRef.current.style.opacity = sOpacity;
    }
  }, [opticalConfig]);

  const stopLoop = useCallback(() => {
    const s = springRef.current;
    if (s.rafId) {
      cancelAnimationFrame(s.rafId);
      s.rafId = 0;
      s.lastTs = 0;
      setRafRunning(false);
    }
  }, []);

  const wakeLoop = useCallback(() => {
    if (thumbnail) return;
    const s = springRef.current;
    if (!s.inViewport || !s.tabVisible) return;
    if (reducedMotion) {
      s.rx = s.tx;
      s.ry = s.ty;
      s.vx = 0;
      s.vy = 0;
      s.scale = s.tScale;
      s.vScale = 0;
      s.flipAngle = s.tFlipAngle;
      s.vFlip = 0;
      syncCssVars();
      return;
    }
    if (s.rafId) return;

    setRafRunning(true);
    s.lastTs = performance.now();

    const step = (now: number) => {
      const cur = springRef.current;
      if (!cur.inViewport || !cur.tabVisible) {
        cur.rafId = 0;
        cur.lastTs = 0;
        setRafRunning(false);
        return;
      }

      // Frame-rate independent deltaTime (capped at 50ms for tab-resume stability)
      const dt = Math.min(0.05, Math.max(0.001, (now - cur.lastTs) / 1000));
      cur.lastTs = now;

      // Weighted 130pt luxury card spring parameters (critically-damped mass, authoritative settle)
      const tiltStiffness = cur.dragging ? 185 : 148;
      const tiltDamping = cur.dragging ? 23 : 21.8;
      const ax = (cur.tx - cur.rx) * tiltStiffness - cur.vx * tiltDamping;
      const ay = (cur.ty - cur.ry) * tiltStiffness - cur.vy * tiltDamping;
      cur.vx += ax * dt;
      cur.vy += ay * dt;
      cur.rx += cur.vx * dt;
      cur.ry += cur.vy * dt;

      // Weighted flip spring (authoritative, heavy turn with clean deceleration)
      const flipStiffness = 104;
      const flipDamping = 17.8;
      const aFlip = (cur.tFlipAngle - cur.flipAngle) * flipStiffness - cur.vFlip * flipDamping;
      cur.vFlip += aFlip * dt;
      cur.flipAngle += cur.vFlip * dt;

      // Smooth damped scale response
      const scaleStiffness = 155;
      const scaleDamping = 22;
      const aScale = (cur.tScale - cur.scale) * scaleStiffness - cur.vScale * scaleDamping;
      cur.vScale += aScale * dt;
      cur.scale += cur.vScale * dt;

      syncCssVars();

      const settled =
        !cur.dragging &&
        Math.abs(cur.tx - cur.rx) < 0.045 &&
        Math.abs(cur.ty - cur.ry) < 0.045 &&
        Math.abs(cur.vx) < 0.16 &&
        Math.abs(cur.vy) < 0.16 &&
        Math.abs(cur.tFlipAngle - cur.flipAngle) < 0.08 &&
        Math.abs(cur.vFlip) < 0.2 &&
        Math.abs(cur.tScale - cur.scale) < 0.0015 &&
        Math.abs(cur.vScale) < 0.008;

      if (settled) {
        cur.rx = cur.tx;
        cur.ry = cur.ty;
        cur.vx = 0;
        cur.vy = 0;
        cur.flipAngle = cur.tFlipAngle;
        cur.vFlip = 0;
        cur.scale = cur.tScale;
        cur.vScale = 0;
        syncCssVars();
        cur.rafId = 0;
        cur.lastTs = 0;
        setRafRunning(false);
        return;
      }

      cur.rafId = requestAnimationFrame(step);
    };

    s.rafId = requestAnimationFrame(step);
  }, [reducedMotion, syncCssVars, thumbnail]);

  // Sync flip target and wake spring loop
  useEffect(() => {
    springRef.current.tFlipAngle = flipped ? 180 : 0;
    wakeLoop();
  }, [flipped, wakeLoop]);

  // Optional debug/inspector forced tilt angle (drives spring smoothly to inspect latent foil)
  useEffect(() => {
    const s = springRef.current;
    if (forcedTilt) {
      s.tx = forcedTilt.rx;
      s.ty = forcedTilt.ry;
      s.tScale = 1.02;
      wakeLoop();
    } else if (!s.dragging && !s.hovering) {
      s.tx = 0;
      s.ty = 0;
      s.tScale = 1;
      wakeLoop();
    }
  }, [forcedTilt, wakeLoop]);

  // Initial sync & unhurried entrance grazing glint (catches gold bezel + hidden Principia foil as card settles!)
  useEffect(() => {
    if (thumbnail) return;
    syncCssVars();
    if (!entryGlint || reducedMotion) return;
    springRef.current.rx = 7.5;
    springRef.current.ry = -20;
    springRef.current.tx = 4.5;
    springRef.current.ty = -14;
    wakeLoop();
    const timer = window.setTimeout(() => {
      if (springRef.current.dragging || springRef.current.hovering) return;
      springRef.current.tx = 0;
      springRef.current.ty = 0;
      wakeLoop();
    }, 620);
    return () => window.clearTimeout(timer);
  }, [entryGlint, reducedMotion, syncCssVars, thumbnail, wakeLoop]);

  // Pause rAF when card leaves viewport or tab is hidden (zero background CPU waste!)
  useEffect(() => {
    if (thumbnail) return;
    const el = sceneRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          springRef.current.inViewport = visible;
          if (!visible) stopLoop();
          else wakeLoop();
        },
        { threshold: 0.02 }
      );
      observer.observe(el);
    }

    const onVisChange = () => {
      const visible = document.visibilityState === 'visible';
      springRef.current.tabVisible = visible;
      if (!visible) stopLoop();
      else wakeLoop();
    };
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      stopLoop();
    };
  }, [stopLoop, thumbnail, wakeLoop]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = sceneRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = springRef.current;

    if (s.dragging) {
      const dx = e.clientX - s.dragStartX;
      const dy = e.clientY - s.dragStartY;
      if (Math.hypot(dx, dy) > 8) s.dragMoved = true;
      // Softened weighted drag response (tactile resistance near outer limits)
      s.ty = Math.tanh(dx / 125) * 34;
      s.tx = Math.tanh(-dy / 125) * 26;
      wakeLoop();
      return;
    }

    if (e.pointerType === 'touch') return;

    const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    s.ty = (nx - 0.5) * 38;
    s.tx = (0.5 - ny) * 30;
    s.tScale = 1.022;
    wakeLoop();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = springRef.current;
    s.dragging = true;
    s.dragStartX = e.clientX;
    s.dragStartY = e.clientY;
    s.dragStartTime = performance.now();
    s.dragMoved = false;
    s.tScale = 1.036;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    wakeLoop();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = springRef.current;
    const dx = e.clientX - s.dragStartX;
    const dy = e.clientY - s.dragStartY;
    const elapsed = performance.now() - s.dragStartTime;
    const wasDragging = s.dragging;
    const moved = s.dragMoved;

    s.dragging = false;
    s.tx = forcedTilt ? forcedTilt.rx : 0;
    s.ty = forcedTilt ? forcedTilt.ry : 0;
    s.tScale = forcedTilt ? 1.02 : s.hovering ? 1.015 : 1;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    // Crisp horizontal swipe (fast flick or deliberate wide horizontal drag) flips card;
    // Slow multi-angle tilt inspection returns gently to center without unintended flip.
    const isHorizontalSwipe =
      wasDragging &&
      Math.abs(dx) > 76 &&
      Math.abs(dx) > Math.abs(dy) * 1.45 &&
      (elapsed < 420 || Math.abs(dx) > 125);

    if (isHorizontalSwipe) {
      onFlipChange(!flipped);
    } else if (!moved) {
      onFlipChange(!flipped);
    }

    wakeLoop();
  };

  const handlePointerCancel = () => {
    const s = springRef.current;
    s.dragging = false;
    s.hovering = false;
    s.tx = 0;
    s.ty = 0;
    s.tScale = 1;
    wakeLoop();
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    springRef.current.hovering = true;
    wakeLoop();
  };

  const handlePointerLeave = () => {
    const s = springRef.current;
    s.hovering = false;
    if (s.dragging) return;
    s.tx = forcedTilt ? forcedTilt.rx : 0;
    s.ty = forcedTilt ? forcedTilt.ry : 0;
    s.tScale = forcedTilt ? 1.02 : 1;
    wakeLoop();
  };

  const dimsClass =
    size === 'md'
      ? 'w-[286px] h-[420px]'
      : 'w-[min(306px,calc(100vw-1.75rem))] aspect-[306/448] sm:w-[356px] sm:h-[518px]';
  const shadowClass =
    size === 'md'
      ? 'w-[274px] h-[406px]'
      : 'w-[min(298px,calc(100vw-2rem))] aspect-[298/438] sm:w-[346px] sm:h-[500px]';

  const idSuffix = useId().replace(/[^a-zA-Z0-9]/g, '');

  // Rounded physical 3D gilded edge core slices between front (+halfDepth) and back (-halfDepth)
  const edgeSliceOffsets = useMemo(() => {
    const count = 3;
    const offsets: number[] = [];
    for (let i = 0; i < count; i++) {
      const ratio = (i + 1) / (count + 1);
      offsets.push(-halfDepth + ratio * thicknessPx);
    }
    return offsets;
  }, [halfDepth, thicknessPx]);

  const frontChassisClass = craft ? craft.chassisClassName : 'ur-gold-chassis';
  const isChibiTier = character.rarity === 'SR' || character.rarity === 'R' || character.rarity === 'N';
  return (
    <div className="relative flex items-center justify-center">
      {/* Grounded museum table cast shadow */}
      {!thumbnail && <div
        ref={shadowRef}
        className={`absolute ${shadowClass} rounded-[24px] pointer-events-none transition-opacity duration-200`}
        style={{
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(36, 26, 12, 0.36) 0%, rgba(36, 26, 12, 0.16) 56%, transparent 78%)',
          filter: 'blur(22px)',
        }}
      />}

      <div
        ref={sceneRef}
        data-testid={thumbnail ? undefined : `character-card-${character.id}`}
        data-card-craft={craft?.id ?? 'standard'}
        data-card-finish={finish}
        data-portrait-archive={isChibiTier ? character.portraitUrl : undefined}
        data-raf-active={rafRunning ? 'true' : 'false'}
        data-flipped={flipped ? 'true' : 'false'}
        className={thumbnail ? 'relative w-[356px] h-[518px]' : `ur-card-scene relative ${dimsClass} cursor-grab active:cursor-grabbing`}
        onPointerEnter={thumbnail ? undefined : handlePointerEnter}
        onPointerMove={thumbnail ? undefined : handlePointerMove}
        onPointerDown={thumbnail ? undefined : handlePointerDown}
        onPointerUp={thumbnail ? undefined : handlePointerUp}
        onPointerCancel={thumbnail ? undefined : handlePointerCancel}
        onPointerLeave={thumbnail ? undefined : handlePointerLeave}
        role={thumbnail ? undefined : 'button'}
        tabIndex={thumbnail ? undefined : 0}
        aria-label={thumbnail ? undefined : `${character.name} ${character.rarity} 人物闪卡（拖动体验3D闪光与隐藏烫金，点击或横滑翻转查看背面属性）`}
        onKeyDown={thumbnail ? undefined : (e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            onFlipChange(!flipped);
          }
        }}
      >
        <div ref={rotatorRef} className={thumbnail ? 'relative size-full' : 'ur-card-rotator rounded-[18px]'}>
          {/* ================= PHYSICAL 3D GILDED CARDSTOCK THICKNESS LAYERS ================= */}
          {!thumbnail && edgeSliceOffsets.map((z, idx) => (
            <div
              key={idx}
              aria-hidden="true"
              className="ur-card-edge-slice pointer-events-none"
              style={{
                transform: `translateZ(${z.toFixed(2)}px)`,
                background: `linear-gradient(var(--edge-angle, 118deg), ${edgePalette.shadow} 0%, ${edgePalette.base} 28%, ${edgePalette.highlight} 50%, ${edgePalette.base} 74%, ${edgePalette.shadow} 100%)`,
              }}
            />
          ))}

          {/* ================= FRONT FACE ================= */}
          <CharacterCardFront
            character={character}
            craft={craft}
            idSuffix={idSuffix}
            halfDepth={halfDepth}
            reducedMotion={reducedMotion}
            thumbnail={thumbnail}
            revealOverlay={revealOverlay}
          />

          {/* ================= BACK FACE (WARM LINEN DOSSIER — LAYOUT PRESERVED) ================= */}

          {!thumbnail && (
            <CharacterCardBack
              character={character}
              craft={craft}
              halfDepth={halfDepth}
              frontChassisClass={frontChassisClass}
              chassisBg={rSpec.chassisBg}
              idSuffix={idSuffix}
              reducedMotion={reducedMotion}
            />
          )}
        </div>
      </div>
    </div>
  );
};
