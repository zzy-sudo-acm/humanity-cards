import { useCallback, useEffect, useRef, useState } from 'react';
import { useRevealPresentation } from '../../revealPresentationContext';
import { useUrTimeline } from './useUrTimeline';

export type UrRevealBeat = 'extract' | 'breach' | 'act1' | 'act2' | 'act3' | 'act4' | 'triumph';
export type UrEpigraphPhase = 'none' | 'dark' | 'dawn';

export interface UrBackdropConfig {
  darkBg: string;
  buildDawnBg: (dawnRadius: number) => string;
}

/**
 * Shared discrete-state + DOM-ref controller for all 18 bespoke UR reveal cinematics.
 *
 * Continuous per-frame fades (backdrop darkness, radial dawn mask, secondary wash,
 * climax bloom, Act-2 marginalia opacity) mutate DOM element styles directly via refs
 * rather than React state — eliminating ~150-250 full React re-renders per reveal while
 * keeping every character's bespoke art, gradients, timings, audio, and marginalia intact.
 */
export function useUrStageController(onReachedTriumph: () => void) {
  const timeline = useUrTimeline(onReachedTriumph);
  const presentation = useRevealPresentation();
  const presentationRef = useRef(presentation);
  presentationRef.current = presentation;

  const [beat, setBeat] = useState<UrRevealBeat>('extract');
  const [cardVisible, setCardVisible] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(false);
  const [controlsReady, setControlsReady] = useState(false);
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [epigraphPhase, setEpigraphPhase] = useState<UrEpigraphPhase>('none');
  const [cinematicRafActive, setCinematicRafActive] = useState(false);
  const [darkStage, setDarkStage] = useState(false);
  const [skipDark, setSkipDark] = useState(false);

  // Direct DOM refs for zero-React-re-render continuous transitions
  const darknessRef = useRef<HTMLDivElement>(null);
  const extraBackdropRef = useRef<HTMLDivElement>(null);
  const climaxBloomRef = useRef<HTMLDivElement>(null);
  const marginaliaRef = useRef<HTMLDivElement>(null);

  // Cached last-written visual thresholds so rAF avoids redundant DOM style writes or React updates
  const cacheRef = useRef({
    darkness: -1,
    dawn: -1,
    extra: -1,
    bloom: -1,
    marginalia: -1,
    darkStage: false,
    skipDark: false,
    hudDark: false,
  });

  const applyOverlays = useCallback(
    (
      darkness: number,
      dawnRadius: number,
      climaxBloom: number,
      marginaliaAlpha: number,
      backdrop: UrBackdropConfig,
      extraBackdropAlpha = 0
    ) => {
      const c = cacheRef.current;

      const qDark = Math.round(darkness * 100) / 100;
      const qDawn = Math.round(dawnRadius * 100) / 100;
      const darkEl = darknessRef.current;
      if (darkEl) {
        if (Math.abs(qDark - c.darkness) >= 0.01) {
          c.darkness = qDark;
          darkEl.style.opacity = qDark <= 0.005 ? '0' : String(qDark);
        }
        if (Math.abs(qDawn - c.dawn) >= 0.01) {
          c.dawn = qDawn;
          darkEl.style.background = qDawn > 0.01 ? backdrop.buildDawnBg(qDawn) : backdrop.darkBg;
        }
      }

      const nextDarkStage = qDark > 0.06;
      if (nextDarkStage !== c.darkStage) {
        c.darkStage = nextDarkStage;
        setDarkStage(nextDarkStage);
      }

      const nextSkipDark = qDark > 0.65;
      if (nextSkipDark !== c.skipDark) {
        c.skipDark = nextSkipDark;
        setSkipDark(nextSkipDark);
      }

      const nextHudDark = qDark > 0.25;
      if (nextHudDark !== c.hudDark) {
        c.hudDark = nextHudDark;
        if (presentationRef.current?.inSequence) {
          presentationRef.current.setCinemaDarkness(nextHudDark ? 1 : 0);
        }
      }

      const extraEl = extraBackdropRef.current;
      if (extraEl) {
        const effExtra = Math.round(qDark * extraBackdropAlpha * (1 - qDawn * 0.85) * 100) / 100;
        if (Math.abs(effExtra - c.extra) >= 0.01) {
          c.extra = effExtra;
          extraEl.style.opacity = effExtra <= 0.005 ? '0' : String(effExtra);
          extraEl.style.visibility = effExtra > 0.005 ? 'visible' : 'hidden';
        }
      }

      const qBloom = Math.round(climaxBloom * 100) / 100;
      const bloomEl = climaxBloomRef.current;
      if (bloomEl && Math.abs(qBloom - c.bloom) >= 0.01) {
        c.bloom = qBloom;
        bloomEl.style.opacity = qBloom <= 0.005 ? '0' : String(qBloom);
        bloomEl.style.visibility = qBloom > 0.005 ? 'visible' : 'hidden';
      }

      const qMarg = Math.round(marginaliaAlpha * 100) / 100;
      const margEl = marginaliaRef.current;
      if (margEl && Math.abs(qMarg - c.marginalia) >= 0.01) {
        c.marginalia = qMarg;
        margEl.style.opacity = qMarg <= 0.005 ? '0' : String(qMarg);
        margEl.style.visibility = qMarg > 0.005 ? 'visible' : 'hidden';
      }
    },
    []
  );

  const clearOverlays = useCallback((darkBg: string) => {
    const c = cacheRef.current;
    c.darkness = 0;
    c.dawn = 0;
    c.extra = 0;
    c.bloom = 0;
    c.marginalia = 0;
    c.darkStage = false;
    c.skipDark = false;
    c.hudDark = false;
    if (darknessRef.current) {
      darknessRef.current.style.opacity = '0';
      darknessRef.current.style.background = darkBg;
    }
    if (extraBackdropRef.current) {
      extraBackdropRef.current.style.opacity = '0';
      extraBackdropRef.current.style.visibility = 'hidden';
    }
    if (climaxBloomRef.current) {
      climaxBloomRef.current.style.opacity = '0';
      climaxBloomRef.current.style.visibility = 'hidden';
    }
    if (marginaliaRef.current) {
      marginaliaRef.current.style.opacity = '0';
      marginaliaRef.current.style.visibility = 'hidden';
    }
    setDarkStage(false);
    setSkipDark(false);
    if (presentationRef.current?.inSequence) {
      presentationRef.current.setCinemaDarkness(0);
    }
  }, []);

  const jumpToQuietTriumph = useCallback(() => {
    timeline.skip();
    const c = cacheRef.current;
    c.darkness = 0;
    c.dawn = 1;
    c.extra = 0;
    c.bloom = 0;
    c.marginalia = 0;
    c.darkStage = false;
    c.skipDark = false;
    c.hudDark = false;
    if (darknessRef.current) darknessRef.current.style.opacity = '0';
    if (extraBackdropRef.current) {
      extraBackdropRef.current.style.opacity = '0';
      extraBackdropRef.current.style.visibility = 'hidden';
    }
    if (climaxBloomRef.current) {
      climaxBloomRef.current.style.opacity = '0';
      climaxBloomRef.current.style.visibility = 'hidden';
    }
    if (marginaliaRef.current) {
      marginaliaRef.current.style.opacity = '0';
      marginaliaRef.current.style.visibility = 'hidden';
    }
    setDarkStage(false);
    setSkipDark(false);
    if (presentationRef.current?.inSequence) {
      presentationRef.current.setCinemaDarkness(0);
    }
    setCinematicRafActive(false);
    setEpigraphPhase('none');
    setBeat('triumph');
    setCardVisible(true);
    setHeaderVisible(true);
    setControlsReady(true);
    timeline.notify();
  }, [timeline]);

  const resetForPlayback = useCallback(
    (darkBg: string) => {
      setHeroFlipped(false);
      setBeat('extract');
      setCardVisible(false);
      setHeaderVisible(false);
      setControlsReady(false);
      setEpigraphPhase('none');
      clearOverlays(darkBg);
      setCinematicRafActive(true);
      timeline.camera.reset();
    },
    [clearOverlays, timeline]
  );

  const startReducedMotion = useCallback(
    (opts: {
      backdrop: UrBackdropConfig;
      act2Ms?: number;
      act4Ms?: number;
      act2MarginaliaAlpha?: number;
      extraBackdropInAct2?: number;
      onAct1Sound: () => void;
      onAct2Sound: () => void;
      onAct4Sound: () => void;
    }) => {
      setHeroFlipped(false);
      setBeat('act1');
      setCardVisible(false);
      setHeaderVisible(false);
      setControlsReady(false);
      setEpigraphPhase('dark');
      setCinematicRafActive(false);
      applyOverlays(0.92, 0, 0, 0, opts.backdrop, 0);
      opts.onAct1Sound();

      return timeline.reduced(
        [
          opts.act2Ms ?? 750,
          () => {
            setBeat('act2');
            applyOverlays(
              0.92,
              0,
              0,
              opts.act2MarginaliaAlpha ?? 0.86,
              opts.backdrop,
              opts.extraBackdropInAct2 ?? 0
            );
            opts.onAct2Sound();
          },
        ],
        [
          opts.act4Ms ?? 1550,
          () => {
            setBeat('act4');
            applyOverlays(0, 1, 0, 0, opts.backdrop, 0);
            setEpigraphPhase('dawn');
            setCardVisible(true);
            setHeaderVisible(true);
            opts.onAct4Sound();
          },
        ],
        () => {
          setBeat('triumph');
          setControlsReady(true);
        }
      );
    },
    [applyOverlays, timeline]
  );

  // Reset shared sequence darkness on unmount
  useEffect(() => {
    return () => {
      if (presentationRef.current?.inSequence) {
        presentationRef.current.setCinemaDarkness(0);
      }
    };
  }, []);

  return {
    timeline,
    beat,
    setBeat,
    cardVisible,
    setCardVisible,
    headerVisible,
    setHeaderVisible,
    controlsReady,
    setControlsReady,
    heroFlipped,
    setHeroFlipped,
    epigraphPhase,
    setEpigraphPhase,
    cinematicRafActive,
    setCinematicRafActive,
    darkStage,
    skipDark,
    darknessRef,
    extraBackdropRef,
    climaxBloomRef,
    marginaliaRef,
    applyOverlays,
    resetForPlayback,
    startReducedMotion,
    jumpToQuietTriumph,
  };
}
