import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CharacterCardBack } from './CharacterCardBack';
import { ChibiPortraitArt } from '../cards/chibi/ChibiPortraitArt';
import { GildedFoilStampOverlay } from '../cards/GildedFoilStampOverlay';
import { resolveCharacterCardCraft } from '../cards/cardCraftRegistry';
import type {
  CharacterCardDefinition,
  CharacterRarity,
} from '../data/charactersSchema';
import type { CardFinish } from '../types/game';
import type { LowTierFlipOverlayKind } from '../reveal/lowTierFlipMeta';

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

const RARITY_CARD_LABEL: Record<
  CharacterRarity,
  {
    badgeTitle: string;
    stars: number;
    foilPower: number;
    footerTag: string;
    chassisBg?: string;
    shadowGlow: string;
    thicknessPx: number;
    edgePalette: { base: string; highlight: string; shadow: string };
  }
> = {
  UR: {
    badgeTitle: '群星典藏',
    stars: 5,
    foilPower: 1.0,
    footerTag: 'MYTHIC FOIL',
    shadowGlow:
      '0 24px 52px rgba(42, 32, 18, 0.28), 0 0 0 1px rgba(154, 110, 32, 0.58), 0 0 34px rgba(226, 178, 72, 0.26)',
    thicknessPx: 5,
    edgePalette: { base: '#a57622', highlight: '#f5dc92', shadow: '#5c3f0e' },
  },
  EX: {
    badgeTitle: '异常收容',
    stars: 5,
    foilPower: 1.04,
    footerTag: 'ANOMALY 404',
    chassisBg:
      'linear-gradient(128deg, #0f685c 0%, #5df5d8 24%, #ffffff 40%, #ff4f8b 62%, #9a6bff 82%, #194d57 100%)',
    shadowGlow:
      '0 24px 52px rgba(18, 22, 36, 0.34), 0 0 0 1px rgba(93, 245, 216, 0.6), 0 0 34px rgba(93, 245, 216, 0.3)',
    thicknessPx: 5,
    edgePalette: { base: '#1a8b7d', highlight: '#7ffce8', shadow: '#112a36' },
  },
  SSR: {
    badgeTitle: '殿堂巨匠',
    stars: 4,
    foilPower: 0.78,
    footerTag: 'GILDED FOIL',
    chassisBg:
      'linear-gradient(124deg, #87601c 0%, #e8c36c 24%, #fff6d4 44%, #bf892a 66%, #f0cf7b 85%, #7c5617 100%)',
    shadowGlow:
      '0 22px 46px rgba(44, 34, 18, 0.26), 0 0 0 1px rgba(176, 128, 42, 0.5), 0 0 24px rgba(226, 178, 72, 0.22)',
    thicknessPx: 4,
    edgePalette: { base: '#9e7224', highlight: '#f2d07e', shadow: '#5c4110' },
  },
  SR: {
    badgeTitle: '传奇先驱',
    stars: 3,
    foilPower: 0.42,
    footerTag: 'SILVER FOIL',
    chassisBg:
      'linear-gradient(124deg, #4b3275 0%, #a98be0 26%, #f0e6ff 46%, #7452b0 68%, #bfa5f0 86%, #3f2863 100%)',
    shadowGlow:
      '0 20px 42px rgba(38, 28, 56, 0.25), 0 0 0 1px rgba(132, 96, 196, 0.45)',
    thicknessPx: 3.5,
    edgePalette: { base: '#6b4ba3', highlight: '#cdb8f5', shadow: '#352254' },
  },
  R: {
    badgeTitle: '文明典藏',
    stars: 2,
    foilPower: 0.24,
    footerTag: 'CURATED EDITION',
    chassisBg:
      'linear-gradient(124deg, #274f6e 0%, #7cb3d9 28%, #e4f3ff 48%, #3c7299 70%, #8ec2e6 88%, #21445e 100%)',
    shadowGlow:
      '0 18px 36px rgba(28, 42, 56, 0.22), 0 0 0 1px rgba(84, 138, 178, 0.42)',
    thicknessPx: 3,
    edgePalette: { base: '#3d6f94', highlight: '#b8dcf5', shadow: '#1d394f' },
  },
  N: {
    badgeTitle: '星火档案',
    stars: 1,
    foilPower: 0.06,
    footerTag: 'ARCHIVE CATALOG',
    chassisBg:
      'linear-gradient(124deg, #73695a 0%, #cfc5b4 30%, #f5f0e6 50%, #9c917f 74%, #d6cbb8 90%, #635a4c 100%)',
    shadowGlow:
      '0 16px 32px rgba(44, 36, 24, 0.18), 0 0 0 1px rgba(138, 126, 106, 0.38)',
    thicknessPx: 2.4,
    edgePalette: { base: '#bfb39e', highlight: '#ebe4d4', shadow: '#857966' },
  },
};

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

  const craft = useMemo(() => resolveCharacterCardCraft(character, finish), [character, finish]);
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

  const frontPlate = useMemo(
    () => craft?.renderFrontPlate({ character, idSuffix }),
    [craft, character, idSuffix]
  );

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
  const frontChassisShadow = craft ? craft.chassisShadow : rSpec.shadowGlow;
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
          <div
            className={`ur-card-face ur-card-face-front ${frontChassisClass}`}
            style={{
              ...craft?.chassisStyle,
              transform: thumbnail ? undefined : `translateZ(${halfDepth.toFixed(2)}px)`,
              background: craft ? undefined : rSpec.chassisBg,
              boxShadow: frontChassisShadow,
            }}
          >
            {/* Sculpted brushed-gold outer bezel bevel & chamfer reflection (metal zone) */}
            <div className="ur-metal-bevel-overlay" aria-hidden="true" />
            {(character.rarity === 'UR' || character.rarity === 'SSR') && !thumbnail && !reducedMotion && (
              <div className="chassis-diagonal-glint" aria-hidden="true" />
            )}

            <div
              className={`relative w-full h-full rounded-[12.5px] overflow-hidden bg-[#16120e] ur-recessed-plate ${craft?.plateClassName ?? ''}`}
              style={craft?.frontTheme?.holoStyle}
            >
              {/* Portrait Zone: Q-version Chibi Illustration for SR/R/N, Museum Oil Painting for UR/SSR/EX */}
              {isChibiTier ? (
                <ChibiPortraitArt character={character} idSuffix={idSuffix} variant="card" lazy={thumbnail} />
              ) : (
                <>
                  <img
                    src={character.portraitUrl}
                    alt={`${character.name} (${character.englishName})`}
                    draggable={false}
                    loading={thumbnail ? 'lazy' : undefined}
                    decoding={thumbnail ? 'async' : undefined}
                    className="absolute inset-0 w-full h-full object-cover scale-[1.03]"
                    style={{
                      objectPosition: character.portraitPosition || '50% 20%',
                      height: character.portraitHeight,
                      filter:
                        craft?.frontTheme?.portraitFilter ??
                        'contrast(1.11) saturate(1.1) brightness(1.0)',
                    }}
                  />

                  {character.portraitCaption && (
                    <span
                      data-testid="portrait-caption"
                      className="absolute z-20 bottom-[38%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-[#292117]/80 px-1.5 py-0.5 text-[9px] text-[#fbf1dc] pointer-events-none"
                    >
                      {character.portraitCaption}
                    </span>
                  )}
                </>
              )}

              {/* Gallery vignette framing portrait & legibility backing for nameplate */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    craft?.frontTheme?.vignetteBackground ??
                    `
                    radial-gradient(ellipse 86% 66% at 50% 34%, transparent 48%, rgba(11, 8, 5, 0.56) 100%),
                    linear-gradient(180deg, rgba(11, 8, 5, 0.42) 0%, transparent 19%, transparent 56%, rgba(11, 8, 5, 0.84) 82%, rgba(7, 5, 3, 0.96) 100%)
                  `,
                }}
              />

              {/* Zonal Portrait Oil-Varnish Sheen (warm, color-true, zero rainbow distortion) */}
              <div className="ur-portrait-varnish z-10" aria-hidden="true" />

              {/* Bespoke Master Craft Plate (Newton's etched gold + prism + angle-gated latent Principia foil)
                  OR Standard Character Filigree for non-bespoke cards */}
              {craft ? (
                frontPlate
              ) : (
                <svg
                  viewBox="0 0 344 506"
                  className="absolute inset-0 w-full h-full pointer-events-none z-10"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id={`goldLine-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fff4ca" stopOpacity="0.85" />
                      <stop offset="50%" stopColor="#e3b652" stopOpacity="0.55" />
                      <stop offset="100%" stopColor="#8ce8ff" stopOpacity="0.72" />
                    </linearGradient>
                  </defs>
                  <rect x="8" y="8" width="328" height="490" rx="9" stroke={`url(#goldLine-${idSuffix})`} strokeWidth="1.2" strokeOpacity="0.75" />
                  <rect x="13" y="13" width="318" height="480" rx="6" stroke="#f5d584" strokeWidth="0.6" strokeOpacity="0.32" />
                  <g stroke="#ffe8a6" strokeWidth="1.2" opacity="0.88">
                    <path d="M 10 34 L 10 10 L 34 10" />
                    <path d="M 310 10 L 334 10 L 334 34" />
                    <path d="M 10 472 L 10 496 L 34 496" />
                    <path d="M 310 496 L 334 496 L 334 472" />
                  </g>
                  <circle cx="176" cy="176" r="146" stroke="#f2cf7c" strokeWidth="0.75" strokeDasharray="4 6" opacity="0.42" />
                  <ellipse cx="172" cy="186" rx="164" ry="62" transform="rotate(-21 172 186)" stroke={`url(#goldLine-${idSuffix})`} strokeWidth="0.9" opacity="0.46" />
                  {character.formulaWatermark && (
                    <text
                      x="320"
                      y="328"
                      fill="#f7df9d"
                      fillOpacity="0.62"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="end"
                      letterSpacing="1.2"
                    >
                      {character.formulaWatermark}
                    </text>
                  )}
                </svg>
              )}

              {/* Embossed 24K Gold Foil Brocade Stamps + Synchronized Top-Left -> Bottom-Right Sweep (UR & SSR) */}
              {(character.rarity === 'UR' || character.rarity === 'SSR') && (
                <GildedFoilStampOverlay
                  character={character}
                  idSuffix={idSuffix}
                  reducedMotion={reducedMotion}
                  thumbnail={thumbnail}
                />
              )}

              {/* Layered Angle-Driven Optical Foil Stack (face strictly protected!) */}
              <div className="ur-holo-diffraction z-20" aria-hidden="true" />
              <div className="ur-holo-rainbow-sweep z-20" aria-hidden="true" />
              <div className="ur-diamond-sparkles z-20" aria-hidden="true" />
              <div className="ur-diamond-sparkles-deep z-20" aria-hidden="true" />
              <div className="ur-specular-flash z-30" aria-hidden="true" />
              <div className="ur-studio-glare z-30" aria-hidden="true" />
              {revealOverlay === 'sr-sheen' && <div className="std-flip-sheen-sr" aria-hidden="true" />}
              {revealOverlay === 'r-flash' && <div className="std-flip-flash-r" aria-hidden="true" />}

              {/* Floating Top Crest & Bottom Luxury Nameplate (z-40 — crisp readability at all angles) */}
              <div className="relative z-40 flex flex-col justify-between h-full p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <div
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border"
                      style={{
                        background:
                          craft?.frontTheme?.badgeBg ??
                          'linear-gradient(135deg, rgba(28, 19, 7, 0.9), rgba(66, 46, 14, 0.85))',
                        borderColor: craft?.frontTheme?.badgeBorder ?? 'rgba(248, 214, 122, 0.86)',
                        boxShadow:
                          craft?.frontTheme?.badgeBoxShadow ??
                          '0 6px 18px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255, 246, 210, 0.42)',
                      }}
                    >
                      <span
                        className={`font-display font-extrabold text-base leading-none tracking-wider ${
                          craft?.frontTheme?.badgeTextClass ?? 'text-gold-foil'
                        }`}
                        style={
                          craft?.frontTheme?.badgeTextColor
                            ? { color: craft.frontTheme.badgeTextColor }
                            : undefined
                        }
                      >
                        {character.rarity}
                      </span>
                      <span
                        className="h-3 w-[1px]"
                        style={{
                          backgroundColor:
                            craft?.frontTheme?.badgeDividerColor ?? 'rgba(245, 212, 132, 0.45)',
                        }}
                      />
                      <span
                        className="text-[10px] font-medium tracking-[0.14em]"
                        style={{ color: craft?.frontTheme?.badgeSubtitleColor ?? '#fff0c6' }}
                      >
                        {rSpec.badgeTitle}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 pl-1">
                      <div
                        className="flex items-center gap-0.5 text-[11px] text-[#ffe18c] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                        style={
                          craft?.frontTheme?.starColor
                            ? { color: craft.frontTheme.starColor }
                            : undefined
                        }
                      >
                        {Array.from({ length: rSpec.stars }).map((_, i) => (
                          <span key={i}>★</span>
                        ))}
                      </div>
                      {craft?.frontTheme?.domainChip && (
                        <span
                          className="px-1.5 py-0.2 rounded text-[8.5px] font-semibold tracking-wider border shadow-xs backdrop-blur-[3px]"
                          style={{
                            background: craft.frontTheme.domainChip.bg,
                            color: craft.frontTheme.domainChip.color,
                            borderColor: craft.frontTheme.domainChip.border,
                          }}
                        >
                          {craft.frontTheme.domainChip.label}
                        </span>
                      )}
                      {craft?.frontTheme?.finishPill && (
                        <span
                          className="px-1.5 py-0.2 rounded text-[8.5px] font-mono-archival font-bold tracking-wider border shadow-xs"
                          style={{
                            background: craft.frontTheme.finishPill.bg,
                            color: craft.frontTheme.finishPill.color,
                            borderColor: craft.frontTheme.finishPill.border,
                          }}
                        >
                          {craft.frontTheme.finishPill.label}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="text-right px-2.5 py-1 rounded-md backdrop-blur-[4px] border shadow-[inset_0_1px_0_rgba(255,244,204,0.18)]"
                    style={{
                      backgroundColor: craft?.frontTheme?.serialBoxBg ?? 'rgba(0, 0, 0, 0.58)',
                      borderColor: craft?.frontTheme?.serialBoxBorder ?? 'rgba(245, 213, 132, 0.42)',
                    }}
                  >
                    <div
                      className="font-mono-archival text-[10px] font-semibold tracking-[0.16em]"
                      style={{ color: craft?.frontTheme?.serialTitleColor ?? '#f7e2aa' }}
                    >
                      NO. {String(character.number).padStart(3, '0')}
                    </div>
                    <div
                      className="font-mono-archival text-[9px] tracking-[0.1em]"
                      style={{ color: craft?.frontTheme?.serialEraColor ?? '#dfd5c2' }}
                    >
                      {character.era}
                    </div>
                  </div>
                </div>

                <div className="mt-auto">
                  <div
                    className="rounded-xl px-3.5 py-3 backdrop-blur-[7px] border"
                    style={{
                      backgroundColor: craft?.frontTheme?.nameplateBg ?? 'rgba(15, 12, 8, 0.8)',
                      borderColor: craft?.frontTheme?.nameplateBorder ?? 'rgba(240, 202, 114, 0.52)',
                      boxShadow:
                        craft?.frontTheme?.nameplateShadow ??
                        '0 14px 30px rgba(0,0,0,0.68), inset 0 1px 0 rgba(255,244,204,0.22)',
                    }}
                  >
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <div
                          className="font-mono-archival text-[8.5px] tracking-[0.2em] uppercase whitespace-nowrap"
                          style={{ color: craft?.frontTheme?.mottoColor ?? '#e8c673' }}
                        >
                          {character.mottoBanner}
                        </div>
                        <h2
                          className={`${
                            character.name.length >= 9
                              ? 'text-[17px] sm:text-[19px]'
                              : character.name.length >= 7
                                ? 'text-[19.5px] sm:text-[22px]'
                                : 'text-[25px] sm:text-[28px]'
                          } font-bold leading-tight tracking-[0.05em] ${
                            craft?.frontTheme?.nameTextClass ?? 'text-gold-foil'
                          } mt-0.5 whitespace-nowrap`}
                          style={
                            craft?.frontTheme?.nameTextColor
                              ? { color: craft.frontTheme.nameTextColor }
                              : undefined
                          }
                        >
                          {character.name}
                        </h2>
                        <div
                          className="font-editorial italic text-xs sm:text-[13px] tracking-[0.06em]"
                          style={{
                            color: craft?.frontTheme?.englishColor ?? 'rgba(239, 224, 188, 0.92)',
                          }}
                        >
                          {character.englishName}
                        </div>
                      </div>

                      <div className="text-right shrink-0 pb-0.5">
                        <div
                          className={`font-editorial italic font-semibold ${
                            character.rarity !== 'UR' && character.signature.length >= 12
                              ? 'text-[13px] sm:text-[15px]'
                              : 'text-base sm:text-lg'
                          } leading-none drop-shadow`}
                          style={{ color: craft?.frontTheme?.signatureColor ?? '#ffebb2' }}
                        >
                          {character.signature}
                        </div>
                        <div
                          className="text-[8px] font-mono-archival tracking-wider mt-1"
                          style={{
                            color: craft?.frontTheme?.footerTagColor ?? 'rgba(212, 188, 132, 0.82)',
                          }}
                        >
                          {craft?.frontTheme?.footerTag ?? rSpec.footerTag}
                        </div>
                      </div>
                    </div>

                    <div
                      className="mt-2 pt-2 border-t flex items-center justify-between gap-2 text-[11px]"
                      style={{
                        borderColor:
                          craft?.frontTheme?.epithetDividerColor ?? 'rgba(240, 202, 114, 0.25)',
                        color: craft?.frontTheme?.epithetColor ?? '#ede3cf',
                      }}
                    >
                      <span className="truncate">{character.epithet}</span>
                      <span
                        className="shrink-0 font-mono-archival text-[10px]"
                        style={{ color: craft?.frontTheme?.scoreColor ?? '#f3d182' }}
                      >
                        评分 {character.score}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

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

export const CharacterCardThumbnail = React.memo(function CharacterCardThumbnail({
  character,
  finish,
}: {
  character: CharacterCardDefinition;
  finish: CardFinish;
}) {
  return (
    <div className="card-thumbnail" aria-hidden="true" inert>
      <div className="card-thumbnail-face">
        <CharacterCard3D character={character} finish={finish} flipped={false} onFlipChange={() => {}} thumbnail />
      </div>
    </div>
  );
});
