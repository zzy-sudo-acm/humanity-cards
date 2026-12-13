import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Compass,
  LocateFixed,
  Minus,
  Orbit,
  Pause,
  Play,
  Plus,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  CHARACTER_BONDS,
  CHARACTER_CATALOG,
  CHARACTER_MAP,
  RARITY_DISPLAY_META,
  type CharacterBondDefinition,
} from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { distToQuadCurve, getArcControlPoint } from '../engine/constellationCurves';
import {
  CONSTELLATION_NODES,
  DOMAIN_CLUSTERS,
  DOMAIN_CLUSTER_LIST,
  EPOCH_RINGS,
  buildDefaultPositions,
  type ConstellationDomain,
  type ConstellationEpoch,
  type StarNode3D,
} from '../engine/constellationLayout';
import {
  createConstellationFrameBuffers,
  drawConstellationDynamicLayer,
  drawConstellationForegroundStars,
  drawConstellationStaticBackdrop,
  getStarWorldPos,
  projectStarNode,
  updateProjectedStars,
  type ShootingStar,
  type SonarRipple,
  type StardustMote,
} from '../engine/constellationRenderer';
import { ConstellationSkyWebGL, detectLowPowerDevice } from '../engine/constellationWebGL';
import { soundEngine } from '../engine/soundEngine';
import { DOMAIN_TOTALS, useConstellationSelection } from '../hooks/useConstellationSelection';
import { CharacterMiniAvatar } from './constellation/CharacterMiniAvatar';
import { ConstellationDossierSidebar } from './constellation/ConstellationDossierSidebar';

export { buildDefaultPositions };

interface BondConstellationGraphProps {
  ownedCounts: Record<string, number>;
  unlockedBondIds: Set<string>;
  claimedBondIds: string[];
  focusedCharacterId?: string | null;
  reducedMotion?: boolean;
  seenStarIds?: string[];
  seenLitBondIds?: string[];
  onMarkConstellationSeen?: (starIds: string[], bondIds: string[]) => void;
  onClaimBond: (bondId: string) => void;
  onInspectCharacter: (character: CharacterCardDefinition) => void;
}

const ALL_STAR_NODES: StarNode3D[] = Object.values(CONSTELLATION_NODES);

type AtlasViewMode = 'clusters' | 'timeline';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** In-place zero-allocation array compaction for transient FX buffers */
function compactInPlace<T>(arr: T[], keep: (item: T) => boolean): void {
  let write = 0;
  for (let read = 0; read < arr.length; read++) {
    const item = arr[read];
    if (keep(item)) {
      if (write !== read) arr[write] = item;
      write += 1;
    }
  }
  arr.length = write;
}

/**
 * Grand Civilization Celestial Orrery (文明星图 · 人类群星天球仪):
 * - Royal lapis-gold planetarium sky with engraved rotating Renaissance brass astrolabe rings
 * - Gilded circular portrait medallions directly on lit stars + rotating orbital rings for UR/EX
 * - Smooth spring morph between 5 Domain Star Clusters <-> Chronological Epoch Timeline Rings
 * - On-demand rAF loop: sleeps at 0% CPU when idle in reduced-motion/low-power, offscreen, or tab hidden
 */
export const BondConstellationGraph: React.FC<BondConstellationGraphProps> = ({
  ownedCounts,
  unlockedBondIds,
  claimedBondIds,
  focusedCharacterId = null,
  reducedMotion = false,
  seenStarIds,
  seenLitBondIds,
  onMarkConstellationSeen,
  onClaimBond,
  onInspectCharacter,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement>(null);
  const backdropCanvasRef = useRef<HTMLCanvasElement>(null);
  const backdropCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const dynamicCanvasRef = useRef<HTMLCanvasElement>(null);
  const dynamicCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const frameBuffersRef = useRef(createConstellationFrameBuffers());
  const inspectorRef = useRef<HTMLDivElement>(null);
  const hoverCardRef = useRef<HTMLDivElement>(null);
  const hoverPosRef = useRef<{ x: number; y: number } | null>(null);
  const webglRef = useRef<ConstellationSkyWebGL | null>(null);

  const [lowPowerMode, setLowPowerMode] = useState<boolean>(() => detectLowPowerDevice());
  const [webglReady, setWebglReady] = useState(false);
  const [atlasMode, setAtlasMode] = useState<AtlasViewMode>('clusters');
  const [showUnchartedMist, setShowUnchartedMist] = useState(true);
  const [activeDomainFilter, setActiveDomainFilter] = useState<'all' | ConstellationDomain>('all');
  const [activeEpochFilter, setActiveEpochFilter] = useState<'all' | ConstellationEpoch>('all');
  const [selectedBondId, setSelectedBondId] = useState<string | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [hoveredCharId, setHoveredCharId] = useState<string | null>(null);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [tourActive, setTourActive] = useState(false);
  const [tourCaption, setTourCaption] = useState<{ title: string; subtitle: string } | null>(null);

  // Active lighting & star-birth animations
  const lightingAnimRef = useRef<{ bondId: string; startMs: number; durationMs: number } | null>(null);
  const [lightingBondName, setLightingBondName] = useState<string | null>(null);

  const birthAnimRef = useRef<{ starIds: Set<string>; startMs: number; durationMs: number } | null>(null);
  const [newStarsBannerCount, setNewStarsBannerCount] = useState(0);

  // Alive ambient & interactive cosmos FX buffers (zero React re-renders, in-place compacted)
  const stardustRef = useRef<StardustMote[]>([]);
  const ripplesRef = useRef<SonarRipple[]>([]);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const lastDustMsRef = useRef(0);
  const lastMeteorMsRef = useRef(0);
  const lastClickStarRef = useRef<{ id: string; timeMs: number } | null>(null);

  // Camera & Atlas/Orrery morph spring state
  const camRef = useRef({
    x: 0,
    y: 5,
    zoom: 0.62,
    tx: 0,
    ty: 5,
    tzoom: 0.62,
    tiltX: 0,
    tiltY: 0,
    ttiltX: 0,
    ttiltY: 0,
    baseZoom: 0.62,
    orreryBlend: 0,
    torreryBlend: 0,
  });

  const gestureRef = useRef<{
    pointers: Map<number, { x: number; y: number }>;
    dragging: boolean;
    moved: boolean;
    lastX: number;
    lastY: number;
    pinchDist: number;
    pinchZoom: number;
  }>({
    pointers: new Map(),
    dragging: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    pinchDist: 0,
    pinchZoom: 1,
  });

  const backdropDirtyRef = useRef(true);
  const starsDirtyRef = useRef(true);
  const dynamicDirtyRef = useRef(true);
  const wakeRenderRef = useRef<() => void>(() => {});
  const requestRender = useCallback((layers: 'all' | 'stars' | 'dynamic' = 'all') => {
    if (layers === 'all') {
      backdropDirtyRef.current = true;
      starsDirtyRef.current = true;
      dynamicDirtyRef.current = true;
    } else if (layers === 'stars') {
      starsDirtyRef.current = true;
    } else {
      dynamicDirtyRef.current = true;
    }
    wakeRenderRef.current();
  }, []);

  const {
    ownedStarNodes,
    ownedIdSet,
    domainOwnedCounts,
    domainActivityVec,
    completedBonds,
    explorationClueBonds,
    selectedBond,
    selectedChar,
    relatedBondsForSelectedChar,
    highlightedCharSet,
    highlightedBondSet,
    hasSelection,
  } = useConstellationSelection(ownedCounts, unlockedBondIds, selectedBondId, selectedCharId);

  const clueMysteryIds = useMemo(() => {
    const ids = new Set<string>();
    for (const bond of explorationClueBonds) {
      for (const cid of bond.characterIds) {
        if (!ownedIdSet.has(cid)) ids.add(cid);
      }
    }
    return ids;
  }, [explorationClueBonds, ownedIdSet]);

  // Sync atlasMode -> target orrery blend
  useEffect(() => {
    const target = atlasMode === 'timeline' ? 1 : 0;
    camRef.current.torreryBlend = target;
    if (reducedMotion) camRef.current.orreryBlend = target;
    requestRender();
  }, [atlasMode, reducedMotion, requestRender]);

  // Camera helpers
  const fitPanorama = useCallback(
    (immediate = false) => {
      const { width, height } = viewportSize;
      const z = Math.min(width / 1460, height / 980, 0.94);
      camRef.current.baseZoom = z;
      camRef.current.tx = 0;
      camRef.current.ty = 5;
      camRef.current.tzoom = z;
      if (immediate || reducedMotion) {
        camRef.current.x = 0;
        camRef.current.y = 5;
        camRef.current.zoom = z;
      }
      setZoomDisplay(100);
      requestRender();
    },
    [reducedMotion, requestRender, viewportSize],
  );

  const flyToPoint = useCallback(
    (wx: number, wy: number, targetZoom?: number) => {
      const base = camRef.current.baseZoom || 0.62;
      const z = clamp(targetZoom ?? Math.max(camRef.current.tzoom, base * 1.75), base * 0.72, base * 3.6);
      camRef.current.tx = wx;
      camRef.current.ty = wy;
      camRef.current.tzoom = z;
      if (reducedMotion) {
        camRef.current.x = wx;
        camRef.current.y = wy;
        camRef.current.zoom = z;
      }
      setZoomDisplay(Math.round((z / base) * 100));
      requestRender();
    },
    [reducedMotion, requestRender],
  );

  const focusCluster = useCallback(
    (domain: 'all' | ConstellationDomain) => {
      soundEngine.playClick();
      setTourActive(false);
      setTourCaption(null);
      setActiveDomainFilter(domain);
      setSelectedBondId(null);
      setSelectedCharId(null);
      if (domain === 'all') {
        fitPanorama(false);
        return;
      }
      if (atlasMode === 'timeline') {
        setAtlasMode('clusters');
      }
      const c = DOMAIN_CLUSTERS[domain];
      const base = camRef.current.baseZoom || 0.62;
      flyToPoint(c.cx, c.cy, domain === 'anomaly' ? base * 2.5 : base * 1.68);
    },
    [atlasMode, fitPanorama, flyToPoint],
  );

  const triggerBondLighting = useCallback(
    (bond: CharacterBondDefinition) => {
      const blend = camRef.current.torreryBlend;
      const pts = bond.characterIds
        .map((id) => CONSTELLATION_NODES[id])
        .filter(Boolean)
        .map((n) => getStarWorldPos(n, blend));
      if (pts.length > 0) {
        const cx = pts.reduce((s, p) => s + p.wx, 0) / pts.length;
        const cy = pts.reduce((s, p) => s + p.wy, 0) / pts.length;
        const maxSpan = pts.reduce((m, p) => Math.max(m, Math.hypot(p.wx - cx, p.wy - cy)), 90);
        const idealZoom = clamp(
          Math.min(viewportSize.width, viewportSize.height) / (maxSpan * 3.3),
          camRef.current.baseZoom * 0.95,
          camRef.current.baseZoom * 2.4,
        );
        flyToPoint(cx, cy, idealZoom);
      }

      if (!reducedMotion) {
        lightingAnimRef.current = {
          bondId: bond.id,
          startMs: performance.now(),
          durationMs: 1450 + bond.edges.length * 420,
        };
        setLightingBondName(bond.name);
        soundEngine.playBondLitChord();
      } else {
        soundEngine.playClick();
      }
      requestRender();
    },
    [flyToPoint, reducedMotion, requestRender, viewportSize.height, viewportSize.width],
  );

  const focusBond = useCallback(
    (bond: CharacterBondDefinition, playLighting = false) => {
      setSelectedBondId(bond.id);
      setSelectedCharId(null);
      const blend = camRef.current.torreryBlend;
      const ownedPts = bond.characterIds
        .filter((id) => ownedIdSet.has(id))
        .map((id) => CONSTELLATION_NODES[id])
        .filter(Boolean)
        .map((n) => getStarWorldPos(n, blend));

      if (unlockedBondIds.has(bond.id) && playLighting) {
        triggerBondLighting(bond);
        return;
      }

      if (ownedPts.length > 0) {
        const cx = ownedPts.reduce((s, p) => s + p.wx, 0) / ownedPts.length;
        const cy = ownedPts.reduce((s, p) => s + p.wy, 0) / ownedPts.length;
        const maxSpan = ownedPts.reduce((m, p) => Math.max(m, Math.hypot(p.wx - cx, p.wy - cy)), 110);
        const z = clamp(
          Math.min(viewportSize.width, viewportSize.height) / (maxSpan * 3.5),
          camRef.current.baseZoom * 0.9,
          camRef.current.baseZoom * 2.25,
        );
        flyToPoint(cx, cy, z);
      }
    },
    [flyToPoint, ownedIdSet, triggerBondLighting, unlockedBondIds, viewportSize.height, viewportSize.width],
  );

  const clearSelection = useCallback(() => {
    setSelectedBondId(null);
    setSelectedCharId(null);
  }, []);

  const clearSelectedChar = useCallback(() => {
    setSelectedCharId(null);
  }, []);

  // Auto Planetarium Tour Stops: completed bonds first, then highest-rarity owned stars
  const tourStops = useMemo(() => {
    const stops: ({ kind: 'bond'; bond: CharacterBondDefinition } | { kind: 'star'; node: StarNode3D })[] = [];
    for (const bond of completedBonds) {
      stops.push({ kind: 'bond', bond });
    }
    const topStars = [...ownedStarNodes]
      .sort((a, b) => b.magnitude - a.magnitude)
      .slice(0, Math.min(10, ownedStarNodes.length));
    for (const node of topStars) {
      stops.push({ kind: 'star', node });
    }
    return stops;
  }, [completedBonds, ownedStarNodes]);

  const tourIndexRef = useRef(0);

  const visitTourStop = useCallback(
    (idx: number) => {
      if (tourStops.length === 0) return;
      const wrapped = ((idx % tourStops.length) + tourStops.length) % tourStops.length;
      tourIndexRef.current = wrapped;
      const stop = tourStops[wrapped];
      if (stop.kind === 'bond') {
        setSelectedBondId(stop.bond.id);
        setSelectedCharId(null);
        triggerBondLighting(stop.bond);
        setTourCaption({
          title: `✦ 星链巡礼 · ${stop.bond.name}`,
          subtitle: stop.bond.lore,
        });
      } else {
        const char = CHARACTER_MAP[stop.node.id];
        if (!char) return;
        setSelectedCharId(char.id);
        setSelectedBondId(null);
        const { wx, wy } = getStarWorldPos(stop.node, camRef.current.torreryBlend);
        flyToPoint(wx, wy, camRef.current.baseZoom * 2.15);
        setTourCaption({
          title: `★ ${char.name} · ${char.era}`,
          subtitle: `${char.epithet} — ${char.quote}`,
        });
      }
    },
    [flyToPoint, tourStops, triggerBondLighting],
  );

  useEffect(() => {
    if (!tourActive || tourStops.length === 0) return;
    visitTourStop(tourIndexRef.current);
    const timer = window.setInterval(() => {
      visitTourStop(tourIndexRef.current + 1);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [tourActive, tourStops.length, visitTourStop]);

  // Measure viewport via ResizeObserver
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(400, Math.round(rect.height));
      setViewportSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      requestRender();
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [requestRender]);

  useEffect(() => {
    if (!viewportSize.width) return;
    const cam = camRef.current;
    if (cam.tzoom === cam.baseZoom && cam.tx === 0 && cam.ty === 5) {
      fitPanorama(true);
    } else {
      const ratio = cam.tzoom / cam.baseZoom;
      cam.baseZoom = Math.min(viewportSize.width / 1460, viewportSize.height / 980, 0.94);
      cam.tzoom = cam.baseZoom * ratio;
      requestRender();
    }
  }, [fitPanorama, requestRender, viewportSize.height, viewportSize.width]);

  // Handle jump-to-character from Vault
  useEffect(() => {
    if (focusedCharacterId && ownedIdSet.has(focusedCharacterId)) {
      const node = CONSTELLATION_NODES[focusedCharacterId];
      setSelectedCharId(focusedCharacterId);
      setSelectedBondId(null);
      if (node) {
        const { wx, wy } = getStarWorldPos(node, camRef.current.torreryBlend);
        flyToPoint(wx, wy, camRef.current.baseZoom * 2.15);
      }
    }
  }, [flyToPoint, focusedCharacterId, ownedIdSet]);

  // Detect newly lit stars & bonds on entry
  const handledEntryRef = useRef(false);
  useEffect(() => {
    if (!viewportSize.width || handledEntryRef.current) return;
    const seenStarSet = new Set(seenStarIds ?? []);
    const seenBondSet = new Set(seenLitBondIds ?? []);
    const freshStars = ownedStarNodes.map((n) => n.id).filter((id) => !seenStarSet.has(id));
    const freshBonds = completedBonds.filter((b) => !seenBondSet.has(b.id));
    if (freshStars.length === 0 && freshBonds.length === 0) return;
    handledEntryRef.current = true;

    if (!reducedMotion && freshStars.length > 0) {
      birthAnimRef.current = {
        starIds: new Set(freshStars),
        startMs: performance.now(),
        durationMs: 2400,
      };
      setNewStarsBannerCount(freshStars.length);
      requestRender();
    }
    if (freshBonds.length > 0 && !focusedCharacterId) {
      const heroBond = freshBonds[0];
      setSelectedBondId(heroBond.id);
      setSelectedCharId(null);
      triggerBondLighting(heroBond);
    } else if (freshStars.length > 0 && !focusedCharacterId) {
      const latestNode = CONSTELLATION_NODES[freshStars[freshStars.length - 1]];
      if (latestNode) {
        const { wx, wy } = getStarWorldPos(latestNode, camRef.current.torreryBlend);
        flyToPoint(wx, wy, camRef.current.baseZoom * 1.5);
      }
    }
  }, [
    completedBonds,
    flyToPoint,
    focusedCharacterId,
    ownedStarNodes,
    reducedMotion,
    requestRender,
    seenLitBondIds,
    seenStarIds,
    triggerBondLighting,
    viewportSize.width,
  ]);

  useEffect(() => {
    if (
      !ownedStarNodes.some((n) => !seenStarIds?.includes(n.id)) &&
      !completedBonds.some((b) => !seenLitBondIds?.includes(b.id))
    ) {
      return;
    }
    const ackTimer = window.setTimeout(() => {
      onMarkConstellationSeen?.(
        ownedStarNodes.map((n) => n.id),
        completedBonds.map((b) => b.id),
      );
    }, 1600);
    return () => window.clearTimeout(ackTimer);
  }, [completedBonds, onMarkConstellationSeen, ownedStarNodes, seenLitBondIds, seenStarIds]);

  // Initialize / dispose WebGL sky with graceful context-loss fallback
  useEffect(() => {
    if (lowPowerMode) {
      webglRef.current?.dispose();
      webglRef.current = null;
      setWebglReady(false);
      requestRender();
      return;
    }
    const canvas = webglCanvasRef.current;
    if (!canvas) return;

    const initEngine = () => {
      webglRef.current?.dispose();
      const engine = ConstellationSkyWebGL.create(canvas);
      webglRef.current = engine;
      setWebglReady(Boolean(engine));
      requestRender();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      webglRef.current = null;
      setWebglReady(false);
      requestRender();
    };
    const onContextRestored = () => {
      initEngine();
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    initEngine();

    return () => {
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      webglRef.current?.dispose();
      webglRef.current = null;
      setWebglReady(false);
    };
  }, [lowPowerMode, requestRender]);

  // Keep fresh scene state in ref for zero-churn render loop
  const sceneStateRef = useRef({
    ownedStarNodes,
    ownedIdSet,
    completedBonds,
    clueBonds: explorationClueBonds,
    clueMysteryIds,
    selectedBondId,
    selectedCharId,
    hoveredCharId,
    highlightedCharSet,
    highlightedBondSet,
    hasSelection,
    activeDomainFilter,
    activeEpochFilter,
    showUnchartedMist,
    domainOwnedCounts,
    domainActivityVec,
    reducedMotion,
    lowPowerMode,
    webglReady,
    viewportSize,
  });
  sceneStateRef.current = {
    ownedStarNodes,
    ownedIdSet,
    completedBonds,
    clueBonds: explorationClueBonds,
    clueMysteryIds,
    selectedBondId,
    selectedCharId,
    hoveredCharId,
    highlightedCharSet,
    highlightedBondSet,
    hasSelection,
    activeDomainFilter,
    activeEpochFilter,
    showUnchartedMist,
    domainOwnedCounts,
    domainActivityVec,
    reducedMotion,
    lowPowerMode,
    webglReady,
    viewportSize,
  };

  // Wake on-demand render loop whenever React scene props/state change
  useEffect(() => {
    requestRender();
  }, [
    ownedStarNodes,
    completedBonds,
    explorationClueBonds,
    clueMysteryIds,
    selectedBondId,
    selectedCharId,
    hoveredCharId,
    highlightedCharSet,
    highlightedBondSet,
    activeDomainFilter,
    activeEpochFilter,
    showUnchartedMist,
    reducedMotion,
    lowPowerMode,
    webglReady,
    viewportSize,
    requestRender,
  ]);

  // On-demand Observatory Render Loop (pauses automatically when idle, offscreen, or tab hidden)
  useEffect(() => {
    let rafId = 0;
    let inFrame = false;
    let alive = true;
    let tabVisible = typeof document === 'undefined' || document.visibilityState === 'visible';
    let inViewport = true;
    let prevLightingBondId: string | null = null;
    let hadForegroundFx = false;
    let lastProjectedKey = '';

    const syncCanvasLayer = (
      canvas: HTMLCanvasElement | null,
      ctxRef: React.MutableRefObject<CanvasRenderingContext2D | null>,
      bw: number,
      bh: number,
    ): CanvasRenderingContext2D | null => {
      if (!canvas) return null;
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      let ctx = ctxRef.current;
      if (!ctx || ctx.canvas !== canvas) {
        ctx = canvas.getContext('2d');
        ctxRef.current = ctx;
      }
      return ctx;
    };

    const drawFrame = (nowMs: number) => {
      rafId = 0;
      if (!alive || !tabVisible || !inViewport) return;
      inFrame = true;

      const st = sceneStateRef.current;
      const cam = camRef.current;
      const { width: w, height: h } = st.viewportSize;
      const dpr = Math.min(window.devicePixelRatio || 1, st.lowPowerMode ? 1.5 : 2);

      // Smooth spring damping for camera AND Cluster <-> Epoch Timeline morph
      const damp = st.reducedMotion ? 1 : 0.12;
      const camDelta =
        Math.abs(cam.tx - cam.x) +
        Math.abs(cam.ty - cam.y) +
        Math.abs(cam.tzoom - cam.zoom) * 120 +
        Math.abs(cam.ttiltX - cam.tiltX) * 20 +
        Math.abs(cam.ttiltY - cam.tiltY) * 20 +
        Math.abs(cam.torreryBlend - cam.orreryBlend) * 140;

      let cameraMoving = false;
      if (camDelta > 0.08) {
        cam.x += (cam.tx - cam.x) * damp;
        cam.y += (cam.ty - cam.y) * damp;
        cam.zoom += (cam.tzoom - cam.zoom) * damp;
        cam.tiltX += (cam.ttiltX - cam.tiltX) * damp;
        cam.tiltY += (cam.ttiltY - cam.tiltY) * damp;
        cam.orreryBlend += (cam.torreryBlend - cam.orreryBlend) * (st.reducedMotion ? 1 : 0.1);
        cameraMoving = !st.reducedMotion;
        backdropDirtyRef.current = true;
        starsDirtyRef.current = true;
        dynamicDirtyRef.current = true;
      } else if (camDelta > 0) {
        cam.x = cam.tx;
        cam.y = cam.ty;
        cam.zoom = cam.tzoom;
        cam.tiltX = cam.ttiltX;
        cam.tiltY = cam.ttiltY;
        cam.orreryBlend = cam.torreryBlend;
        backdropDirtyRef.current = true;
        starsDirtyRef.current = true;
        dynamicDirtyRef.current = true;
      }

      // Expire completed transient FX (zero-allocation in-place compaction)
      if (lightingAnimRef.current && nowMs - lightingAnimRef.current.startMs > lightingAnimRef.current.durationMs + 450) {
        lightingAnimRef.current = null;
        setLightingBondName(null);
        backdropDirtyRef.current = true;
        dynamicDirtyRef.current = true;
      }
      if (birthAnimRef.current && nowMs - birthAnimRef.current.startMs > birthAnimRef.current.durationMs + 300) {
        birthAnimRef.current = null;
        setNewStarsBannerCount(0);
        starsDirtyRef.current = true;
        dynamicDirtyRef.current = true;
      }
      if (stardustRef.current.length > 0) {
        compactInPlace(stardustRef.current, (m) => nowMs - m.bornMs < m.lifeMs);
      }
      if (ripplesRef.current.length > 0) {
        compactInPlace(ripplesRef.current, (r) => nowMs - r.bornMs < r.durationMs);
      }
      if (shootingStarsRef.current.length > 0) {
        compactInPlace(shootingStarsRef.current, (s) => nowMs - s.bornMs < s.durationMs);
      }

      // Spawn occasional graceful shooting star across the sky
      if (!st.reducedMotion && !st.lowPowerMode && w > 0 && nowMs - lastMeteorMsRef.current > 4600) {
        lastMeteorMsRef.current = nowMs;
        shootingStarsRef.current.push({
          x: Math.random() * w * 0.72 + w * 0.05,
          y: Math.random() * h * 0.34 + 10,
          vx: 220 + Math.random() * 140,
          vy: 110 + Math.random() * 90,
          bornMs: nowMs,
          durationMs: 1050 + Math.random() * 450,
          len: 54 + Math.random() * 42,
        });
      }

      const curLightingBondId = lightingAnimRef.current?.bondId ?? null;
      if (curLightingBondId !== prevLightingBondId) {
        prevLightingBondId = curLightingBondId;
        backdropDirtyRef.current = true;
        starsDirtyRef.current = true;
        dynamicDirtyRef.current = true;
      }

      const hasForegroundFx =
        Boolean(birthAnimRef.current) ||
        stardustRef.current.length > 0 ||
        ripplesRef.current.length > 0;
      if (hasForegroundFx || hadForegroundFx) {
        starsDirtyRef.current = true;
        hadForegroundFx = hasForegroundFx;
      }

      const hasFx =
        Boolean(lightingAnimRef.current) ||
        hasForegroundFx ||
        shootingStarsRef.current.length > 0;
      const needsContinuousAnim = !st.reducedMotion && (!st.lowPowerMode || hasFx);

      const needWebgl = needsContinuousAnim || backdropDirtyRef.current;
      const needBackdrop = backdropDirtyRef.current;
      const needDynamic = needsContinuousAnim || dynamicDirtyRef.current || needBackdrop;
      const needStars = starsDirtyRef.current || needBackdrop;

      if (w && h && (needWebgl || needBackdrop || needDynamic || needStars)) {
        const bw = Math.round(w * dpr);
        const bh = Math.round(h * dpr);
        const timeSec = nowMs * 0.001;
        const parallaxEnabled = !st.reducedMotion && !st.lowPowerMode;

        // Re-project 200 star coordinates ONLY when camera/viewport/parallax changes!
        const projKey = `${w}|${h}|${cam.x}|${cam.y}|${cam.zoom}|${cam.tiltX}|${cam.tiltY}|${cam.orreryBlend}|${parallaxEnabled}`;
        const buf = frameBuffersRef.current;
        if (projKey !== lastProjectedKey) {
          lastProjectedKey = projKey;
          updateProjectedStars(buf, ALL_STAR_NODES, w, h, cam, parallaxEnabled);
        }

        const renderState = {
          allStarNodes: ALL_STAR_NODES,
          ownedStarNodes: st.ownedStarNodes,
          ownedIdSet: st.ownedIdSet,
          completedBonds: st.completedBonds,
          clueBonds: st.clueBonds,
          clueMysteryIds: st.clueMysteryIds,
          selectedBondId: st.selectedBondId,
          selectedCharId: st.selectedCharId,
          hoveredCharId: st.hoveredCharId,
          highlightedCharSet: st.highlightedCharSet,
          highlightedBondSet: st.highlightedBondSet,
          hasSelection: st.hasSelection,
          activeDomainFilter: st.activeDomainFilter,
          activeEpochFilter: st.activeEpochFilter,
          showUnchartedMist: st.showUnchartedMist,
          domainOwnedCounts: st.domainOwnedCounts,
          domainTotals: DOMAIN_TOTALS,
          reducedMotion: st.reducedMotion,
          lowPowerMode: st.lowPowerMode,
          webglReady: st.webglReady,
        };

        // Layer 0: WebGL Planetarium Sky
        if (needWebgl && webglRef.current && webglCanvasRef.current && !st.lowPowerMode) {
          const glCanvas = webglCanvasRef.current;
          if (glCanvas.width !== bw || glCanvas.height !== bh) {
            glCanvas.width = bw;
            glCanvas.height = bh;
          }
          webglRef.current.render(
            bw,
            bh,
            {
              camX: cam.x,
              camY: cam.y,
              zoom: cam.zoom * dpr,
              tiltX: cam.tiltX,
              tiltY: cam.tiltY,
              timeSec,
              reducedMotion: st.reducedMotion,
              orreryBlend: cam.orreryBlend,
            },
            st.domainActivityVec,
          );
        }

        // Layer 1: Static Backdrop (0ms/frame when camera & scene state are unchanged!)
        if (needBackdrop) {
          backdropDirtyRef.current = false;
          const bctx = syncCanvasLayer(backdropCanvasRef.current, backdropCtxRef, bw, bh);
          if (bctx) {
            bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            bctx.clearRect(0, 0, w, h);
            drawConstellationStaticBackdrop(bctx, w, h, cam, renderState, buf, curLightingBondId);
          }
        }

        // Layer 2: Lightweight Dynamic Animated FX (ticks, pulses, twinkling coronas, flares, meteors)
        if (needDynamic) {
          dynamicDirtyRef.current = false;
          const dctx = syncCanvasLayer(dynamicCanvasRef.current, dynamicCtxRef, bw, bh);
          if (dctx) {
            dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            dctx.clearRect(0, 0, w, h);
            drawConstellationDynamicLayer(
              dctx,
              w,
              h,
              nowMs,
              cam,
              renderState,
              buf,
              lightingAnimRef.current,
              birthAnimRef.current,
              ripplesRef.current,
              shootingStarsRef.current,
              scheduleDynamic,
            );
          }
        }

        // Layer 3: Static Foreground Medallions, Bezels, Nameplates & Pointer Stardust (0ms/frame when idle!)
        if (needStars) {
          starsDirtyRef.current = false;
          const sctx = syncCanvasLayer(overlayCanvasRef.current, overlayCtxRef, bw, bh);
          if (sctx) {
            sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            sctx.clearRect(0, 0, w, h);
            drawConstellationForegroundStars(
              sctx,
              w,
              h,
              nowMs,
              cam,
              renderState,
              buf,
              birthAnimRef.current,
              stardustRef.current,
              ripplesRef.current,
              scheduleStars,
            );
          }
        }
      }

      inFrame = false;
      if (
        needsContinuousAnim ||
        cameraMoving ||
        hasFx ||
        backdropDirtyRef.current ||
        starsDirtyRef.current ||
        dynamicDirtyRef.current
      ) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const wakeLoop = () => {
      if (!alive || !tabVisible || !inViewport || inFrame || rafId !== 0) return;
      rafId = requestAnimationFrame(drawFrame);
    };

    const scheduleStars = () => {
      starsDirtyRef.current = true;
      wakeLoop();
    };

    const scheduleDynamic = () => {
      dynamicDirtyRef.current = true;
      wakeLoop();
    };

    wakeRenderRef.current = wakeLoop;

    const onVisChange = () => {
      tabVisible = document.visibilityState === 'visible';
      if (!tabVisible && rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (tabVisible) {
        wakeLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);

    let io: IntersectionObserver | null = null;
    const vpEl = viewportRef.current;
    if (vpEl && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          inViewport = visible;
          if (!visible && rafId !== 0) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          } else if (visible) {
            wakeLoop();
          }
        },
        { threshold: 0.01 },
      );
      io.observe(vpEl);
    }

    wakeLoop();

    return () => {
      alive = false;
      wakeRenderRef.current = () => {};
      document.removeEventListener('visibilitychange', onVisChange);
      io?.disconnect();
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, []);

  // Sync hover tooltip DOM position without triggering React re-renders on pointer move
  const positionHoverCard = useCallback((x: number, y: number) => {
    const el = hoverCardRef.current;
    if (!el) return;
    const { width, height } = sceneStateRef.current.viewportSize;
    el.style.left = `${clamp(x + 18, 12, Math.max(12, width - 256))}px`;
    el.style.top = `${clamp(y - 38, 12, Math.max(12, height - 110))}px`;
  }, []);

  useEffect(() => {
    if (hoveredCharId && hoverPosRef.current) {
      positionHoverCard(hoverPosRef.current.x, hoverPosRef.current.y);
    }
  }, [hoveredCharId, positionHoverCard]);

  // Hit-testing on collected stars & completed bond arcs (works in BOTH Cluster & Timeline modes)
  const hitTest = useCallback(
    (localX: number, localY: number, isTouch: boolean) => {
      const { width: w, height: h } = viewportSize;
      const cam = camRef.current;
      const parallax = !reducedMotion && !lowPowerMode;
      const starRadius = isTouch ? 28 : 22;

      let bestStar: StarNode3D | null = null;
      let bestStarDist = starRadius;
      for (const node of ownedStarNodes) {
        const pt = projectStarNode(node, w, h, cam, parallax);
        const d = Math.hypot(localX - pt.x, localY - pt.y);
        if (d < bestStarDist) {
          bestStarDist = d;
          bestStar = node;
        }
      }
      if (bestStar) return { kind: 'star' as const, id: bestStar.id };

      let bestBond: CharacterBondDefinition | null = null;
      let bestBondDist = isTouch ? 18 : 12;
      for (let bIdx = 0; bIdx < completedBonds.length; bIdx++) {
        const bond = completedBonds[bIdx];
        for (let eIdx = 0; eIdx < bond.edges.length; eIdx++) {
          const [aId, bId] = bond.edges[eIdx];
          const na = CONSTELLATION_NODES[aId];
          const nb = CONSTELLATION_NODES[bId];
          if (!na || !nb) continue;
          const pa = projectStarNode(na, w, h, cam, parallax);
          const pb = projectStarNode(nb, w, h, cam, parallax);
          const bend = (bIdx % 2 === 0 ? 1 : -1) * (18 + eIdx * 7) * Math.min(1.4, cam.zoom + 0.4);
          const { cx, cy } = getArcControlPoint(pa.x, pa.y, pb.x, pb.y, bend);
          const d = distToQuadCurve(localX, localY, pa.x, pa.y, cx, cy, pb.x, pb.y);
          if (d < bestBondDist) {
            bestBondDist = d;
            bestBond = bond;
          }
        }
      }
      if (bestBond) return { kind: 'bond' as const, id: bestBond.id };
      return null;
    },
    [completedBonds, lowPowerMode, ownedStarNodes, reducedMotion, viewportSize],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const g = gestureRef.current;
    g.pointers.set(e.pointerId, { x, y });
    g.moved = g.pointers.size > 1;
    g.dragging = true;
    g.lastX = x;
    g.lastY = y;

    if (g.pointers.size === 2) {
      const pts = Array.from(g.pointers.values());
      g.pinchDist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      g.pinchZoom = camRef.current.tzoom;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const g = gestureRef.current;

    if (!reducedMotion && !lowPowerMode && e.pointerType !== 'touch') {
      const now = performance.now();
      if (now - lastDustMsRef.current > 36) {
        lastDustMsRef.current = now;
        stardustRef.current.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 18 - 6,
          bornMs: now,
          lifeMs: 560 + Math.random() * 280,
          size: 1.5 + Math.random() * 1.4,
          hue: Math.random() > 0.35 ? '#ffebb3' : '#9ed4ff',
        });
        if (stardustRef.current.length > 36) stardustRef.current.shift();
      }
    }

    if (!g.dragging) {
      if (!reducedMotion && !lowPowerMode && e.pointerType !== 'touch') {
        camRef.current.ttiltX = clamp((x / Math.max(1, rect.width) - 0.5) * 2, -1, 1);
        camRef.current.ttiltY = clamp((y / Math.max(1, rect.height) - 0.5) * 2, -1, 1);
      }
      const hit = hitTest(x, y, false);
      const nextHover = hit?.kind === 'star' ? hit.id : null;
      hoverPosRef.current = nextHover ? { x, y } : null;
      if (nextHover) {
        positionHoverCard(x, y);
      }
      setHoveredCharId((prev) => (prev === nextHover ? prev : nextHover));
      if (!reducedMotion && !lowPowerMode) {
        requestRender();
      } else if (nextHover !== sceneStateRef.current.hoveredCharId) {
        requestRender();
      }
      return;
    }

    if (tourActive) {
      setTourActive(false);
      setTourCaption(null);
    }

    if (g.pointers.has(e.pointerId)) {
      g.pointers.set(e.pointerId, { x, y });
    }

    if (g.pointers.size === 2) {
      const pts = Array.from(g.pointers.values());
      const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const base = camRef.current.baseZoom || 0.62;
      const nextZoom = clamp(g.pinchZoom * (dist / Math.max(10, g.pinchDist)), base * 0.65, base * 3.8);
      camRef.current.tzoom = nextZoom;
      camRef.current.zoom = nextZoom;
      g.moved = true;
      setZoomDisplay(Math.round((nextZoom / base) * 100));
      requestRender();
      return;
    }

    const dx = x - g.lastX;
    const dy = y - g.lastY;
    if (Math.hypot(dx, dy) > 2.5) g.moved = true;
    g.lastX = x;
    g.lastY = y;

    const z = camRef.current.zoom;
    camRef.current.tx = clamp(camRef.current.tx - dx / z, -960, 960);
    camRef.current.ty = clamp(camRef.current.ty - dy / z, -640, 640);
    camRef.current.x = camRef.current.tx;
    camRef.current.y = camRef.current.ty;
    requestRender();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const g = gestureRef.current;
    const wasClick = e.type === 'pointerup' && g.dragging && !g.moved && g.pointers.size === 1;

    g.pointers.delete(e.pointerId);
    if (g.pointers.size === 0) g.dragging = false;
    else if (g.pointers.size === 1) {
      const [remaining] = g.pointers.values();
      g.lastX = remaining.x;
      g.lastY = remaining.y;
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (wasClick) {
      setTourActive(false);
      setTourCaption(null);
      const hit = hitTest(x, y, e.pointerType === 'touch');

      if (!reducedMotion) {
        const cam = camRef.current;
        const wx = cam.x + (x - rect.width / 2) / cam.zoom;
        const wy = cam.y + (y - rect.height / 2) / cam.zoom;
        ripplesRef.current.push({ wx, wy, bornMs: performance.now(), durationMs: 1100 });
      }

      if (!hit) {
        setSelectedBondId(null);
        setSelectedCharId(null);
      } else if (hit.kind === 'star') {
        soundEngine.playClick();
        const now = performance.now();
        const prev = lastClickStarRef.current;
        if (prev && prev.id === hit.id && now - prev.timeMs < 420 && CHARACTER_MAP[hit.id]) {
          lastClickStarRef.current = null;
          onInspectCharacter(CHARACTER_MAP[hit.id]);
        } else {
          lastClickStarRef.current = { id: hit.id, timeMs: now };
          setSelectedCharId(hit.id);
          setSelectedBondId(null);
        }
      } else if (hit.kind === 'bond') {
        const bond = CHARACTER_BONDS.find((b) => b.id === hit.id);
        if (bond) {
          soundEngine.playClick();
          focusBond(bond, false);
        }
      }
      requestRender();
    }
  };

  const handlePointerLeave = () => {
    camRef.current.ttiltX = 0;
    camRef.current.ttiltY = 0;
    hoverPosRef.current = null;
    setHoveredCharId(null);
    requestRender();
  };

  // Smooth wheel zoom toward cursor
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const base = camRef.current.baseZoom || 0.62;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const oldZ = camRef.current.tzoom;
      const newZ = clamp(oldZ * factor, base * 0.65, base * 3.8);
      const wx = camRef.current.tx + (mx - rect.width / 2) / oldZ;
      const wy = camRef.current.ty + (my - rect.height / 2) / oldZ;
      camRef.current.tzoom = newZ;
      camRef.current.tx = clamp(wx - (mx - rect.width / 2) / newZ, -960, 960);
      camRef.current.ty = clamp(wy - (my - rect.height / 2) / newZ, -640, 640);
      if (reducedMotion) {
        camRef.current.zoom = newZ;
        camRef.current.x = camRef.current.tx;
        camRef.current.y = camRef.current.ty;
      }
      setZoomDisplay(Math.round((newZ / base) * 100));
      requestRender();
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [reducedMotion, requestRender]);

  const stepZoom = (ratio: number) => {
    soundEngine.playClick();
    const base = camRef.current.baseZoom || 0.62;
    const next = clamp(camRef.current.tzoom * ratio, base * 0.65, base * 3.8);
    camRef.current.tzoom = next;
    if (reducedMotion) camRef.current.zoom = next;
    setZoomDisplay(Math.round((next / base) * 100));
    requestRender();
  };

  const hoveredChar = hoveredCharId ? CHARACTER_MAP[hoveredCharId] : null;
  const hoveredBondCount = useMemo(
    () => (hoveredCharId ? CHARACTER_BONDS.filter((b) => b.characterIds.includes(hoveredCharId)).length : 0),
    [hoveredCharId],
  );

  return (
    <div
      data-testid="bond-constellation-graph"
      className="rounded-[24px] bg-[#131926] border border-[#c9ab68]/45 shadow-[0_22px_58px_rgba(14,18,32,0.28)] overflow-hidden"
    >
      {/* ================= ROYAL OBSERVATORY COMMAND HEADER ================= */}
      <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[#111728] via-[#172036] to-[#121829] border-b border-[#d6b368]/25 text-[#f7efdc] flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#f2ce72] to-[#9c6a14] text-[#1a1204] shadow-xs">
                <Orbit size={14} aria-hidden="true" />
              </span>
              <h2 className="text-lg sm:text-xl font-bold tracking-[0.04em] text-[#fff6e0]">
                文明星图 · 人类群星天球仪
              </h2>
              <span className="hidden md:inline font-mono-archival text-[10px] tracking-[0.2em] text-[#d6b772]/80 uppercase">
                CELESTIAL ORRERY
              </span>
            </div>
            <p className="text-xs text-[#b8c4db] mt-1">
              已点亮 <strong className="tabular-nums text-[#ffe6a3]">{ownedStarNodes.length}</strong> / {CHARACTER_CATALOG.length} 颗文明星辰 · 点亮{' '}
              <strong className="tabular-nums text-[#f6cc68]">{completedBonds.length}</strong> / {CHARACTER_BONDS.length} 组历史星链
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 rounded-full bg-white/8 p-0.5 border border-[#d6b368]/30">
              <button
                type="button"
                data-testid="btn-constellation-mode-clusters"
                aria-pressed={atlasMode === 'clusters'}
                onClick={() => {
                  soundEngine.playClick();
                  setAtlasMode('clusters');
                  fitPanorama(false);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                  atlasMode === 'clusters'
                    ? 'bg-[#e8c062] text-[#1d1404] shadow-xs'
                    : 'text-[#d4deef] hover:text-white'
                }`}
              >
                <Compass size={12} aria-hidden="true" />
                <span>五大星团</span>
              </button>
              <button
                type="button"
                data-testid="btn-constellation-mode-timeline"
                aria-pressed={atlasMode === 'timeline'}
                onClick={() => {
                  soundEngine.playClick();
                  setAtlasMode('timeline');
                  setActiveDomainFilter('all');
                  fitPanorama(false);
                }}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                  atlasMode === 'timeline'
                    ? 'bg-[#e8c062] text-[#1d1404] shadow-xs'
                    : 'text-[#d4deef] hover:text-white'
                }`}
              >
                <Clock size={12} aria-hidden="true" />
                <span>时空星轨</span>
              </button>
            </div>

            <button
              type="button"
              data-testid="btn-constellation-tour"
              aria-pressed={tourActive}
              disabled={tourStops.length === 0}
              onClick={() => {
                soundEngine.playClick();
                if (tourActive) {
                  setTourActive(false);
                  setTourCaption(null);
                } else {
                  setTourActive(true);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold border transition-all cursor-pointer disabled:opacity-40 ${
                tourActive
                  ? 'bg-[#b3382b] text-white border-[#f08b7e]'
                  : 'bg-gradient-to-r from-[#f2cf78] to-[#dba63e] text-[#241704] border-[#f6de9c] hover:brightness-105'
              }`}
            >
              {tourActive ? <Pause size={12} aria-hidden="true" /> : <Play size={12} fill="currentColor" aria-hidden="true" />}
              <span>{tourActive ? '停止巡游' : '星海巡游'}</span>
            </button>

            <button
              type="button"
              aria-pressed={showUnchartedMist}
              onClick={() => {
                soundEngine.playClick();
                setShowUnchartedMist((v) => !v);
              }}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold border transition-colors cursor-pointer ${
                showUnchartedMist
                  ? 'bg-[#1d2b47] text-[#ffe9b0] border-[#d6b368]/50'
                  : 'bg-white/6 text-[#a8b6cf] border-white/15 hover:border-white/30'
              }`}
              title="显示未观测星辰的远景微光与探索线索轨迹"
            >
              <Sparkles size={11} aria-hidden="true" />
              <span>秘境星雾</span>
            </button>

            <button
              type="button"
              data-testid="btn-constellation-low-power"
              aria-pressed={lowPowerMode}
              onClick={() => {
                soundEngine.playClick();
                setLowPowerMode((v) => !v);
              }}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold border transition-colors cursor-pointer ${
                lowPowerMode
                  ? 'bg-[#2b3448] text-[#ffefc2] border-[#d6b368]/60'
                  : 'bg-white/6 text-[#c5d1e6] border-white/15 hover:border-white/30'
              }`}
              title="切换星云着色器或轻量模式"
            >
              <Zap size={11} aria-hidden="true" />
              <span>{lowPowerMode ? '轻量：开' : '星云：标准'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveEpochFilter('all');
                focusCluster('all');
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6dec8] cursor-pointer"
            >
              <LocateFixed size={11} aria-hidden="true" />
              <span>全景</span>
            </button>
          </div>
        </div>

        {/* Five Domain Star-Cluster Quick Navigator */}
        <div role="group" aria-label="领域星团定位" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="cluster-jump-all"
            aria-pressed={activeDomainFilter === 'all'}
            onClick={() => focusCluster('all')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold border transition-all cursor-pointer ${
              activeDomainFilter === 'all'
                ? 'bg-[#ffefc2] text-[#1c1406] border-[#f2cf78]'
                : 'bg-white/6 text-[#d2dced] border-white/15 hover:border-[#d6b368]/60'
            }`}
          >
            <Compass size={12} aria-hidden="true" />
            <span>全景星穹</span>
          </button>
          {DOMAIN_CLUSTER_LIST.map((cluster) => {
            const active = activeDomainFilter === cluster.id;
            const ownedCount = domainOwnedCounts[cluster.id];
            const totalCount = DOMAIN_TOTALS[cluster.id];
            return (
              <button
                key={cluster.id}
                type="button"
                data-testid={`cluster-jump-${cluster.id}`}
                aria-pressed={active}
                onClick={() => focusCluster(cluster.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#223152] text-[#fff8e6] border-[#e8c36b]'
                    : 'bg-white/6 text-[#cad6eb] border-white/14 hover:border-[#d6b368]/55'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full shrink-0 shadow-[0_0_6px_currentColor]"
                  style={{ backgroundColor: cluster.color, color: cluster.color }}
                />
                <span>{cluster.label}</span>
                <span className="font-mono-archival text-[10px] tabular-nums opacity-80">
                  {ownedCount}/{totalCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= MAIN STAGE: CELESTIAL SKY (8 cols) + MUSEUM DOSSIER (4 cols) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 relative border-b lg:border-b-0 lg:border-r border-[#d6b368]/20 bg-[#080d1a]">
          <div
            ref={viewportRef}
            data-testid="constellation-viewport"
            className="relative w-full h-[460px] sm:h-[560px] lg:h-[650px] overflow-hidden select-none touch-none"
          >
            {!lowPowerMode && (
              <canvas
                ref={webglCanvasRef}
                aria-hidden="true"
                className="absolute inset-0 w-full h-full block pointer-events-none"
              />
            )}
            <canvas
              ref={backdropCanvasRef}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full block pointer-events-none"
            />
            <canvas
              ref={dynamicCanvasRef}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full block pointer-events-none"
            />
            <canvas
              ref={overlayCanvasRef}
              data-testid="constellation-canvas"
              role="img"
              aria-label={`文明星图：已点亮 ${ownedStarNodes.length} 颗人物星辰，完成 ${completedBonds.length} 组羁绊连线。拖拽平移，滚轮缩放，单击聚焦，双击检视 3D 卡。`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={handlePointerLeave}
              className={`absolute inset-0 w-full h-full block ${
                hoveredCharId ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
              }`}
            />

            {/* Top-Left Live Status Badges */}
            <div className="pointer-events-none absolute left-3.5 top-3.5 right-16 z-10 flex flex-wrap items-center gap-2">
              {lightingBondName && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1f170c]/90 border border-[#f0c766]/80 px-3.5 py-1 text-xs font-bold text-[#ffefc2] shadow-lg backdrop-blur-md"
                >
                  <Sparkles size={13} aria-hidden="true" />
                  <span>星链点亮 · {lightingBondName}</span>
                </span>
              )}
              {newStarsBannerCount > 0 && !lightingBondName && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#101c34]/90 border border-[#88c2ff]/65 px-3.5 py-1 text-xs font-bold text-[#e0f0ff] shadow-lg backdrop-blur-md"
                >
                  <Sparkles size={13} aria-hidden="true" />
                  <span>新星入轨 · {newStarsBannerCount} 颗文明星辰点亮</span>
                </span>
              )}
            </div>

            {/* Floating Glassmorphic Hover Preview Card positioned via ref */}
            {hoveredChar && !tourActive && (
              <div
                ref={hoverCardRef}
                className="pointer-events-none absolute z-20 hidden sm:flex items-center gap-2.5 w-60 rounded-2xl border border-[#e6c26e]/60 bg-[#101729]/92 px-3 py-2.5 text-[#f7efdc] shadow-[0_14px_34px_rgba(4,8,18,0.65)] backdrop-blur-md transition-opacity"
                style={{
                  left: clamp((hoverPosRef.current?.x ?? 0) + 18, 12, Math.max(12, viewportSize.width - 256)),
                  top: clamp((hoverPosRef.current?.y ?? 0) - 38, 12, Math.max(12, viewportSize.height - 110)),
                }}
              >
                <CharacterMiniAvatar
                  char={hoveredChar}
                  sizeClass="w-11 h-11"
                  borderColor={RARITY_DISPLAY_META[hoveredChar.rarity].color}
                  idPrefix="hover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#fff8e4] truncate">{hoveredChar.name}</span>
                    <span className="rounded px-1.5 py-[1px] font-mono-archival text-[9.5px] font-extrabold bg-[#e8c062]/20 text-[#ffd97a] border border-[#e8c062]/40">
                      {hoveredChar.rarity}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#aebcd6] truncate mt-0.5">{hoveredChar.era}</div>
                  <div className="text-[10px] text-[#e5d5b0] truncate mt-0.5">{hoveredChar.epithet}</div>
                  <div className="text-[9.5px] text-[#8cb4e6] mt-0.5">
                    {hoveredBondCount > 0 ? `关联 ${hoveredBondCount} 组星链 · ` : ''}双击看 3D 卡
                  </div>
                </div>
              </div>
            )}

            {/* Planetarium Auto-Tour Cinematic Subtitle Bar */}
            {tourActive && tourCaption && (
              <div className="absolute left-3 right-16 bottom-14 z-20 rounded-2xl border border-[#e6be62]/65 bg-[#0f1526]/90 px-4 py-3 text-[#faf1da] shadow-[0_14px_38px_rgba(0,0,0,0.6)] backdrop-blur-md flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#ffd97a]">{tourCaption.title}</div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#dce3f2] line-clamp-2">
                    {tourCaption.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => visitTourStop(tourIndexRef.current + 1)}
                  className="shrink-0 rounded-full bg-[#e8c062] hover:bg-[#f5d47e] px-3 py-1.5 text-[11px] font-extrabold text-[#1f1505] cursor-pointer"
                >
                  下一站 ›
                </button>
              </div>
            )}

            {/* Bottom-Left Epoch Timeline Scrubber Pills */}
            <div
              role="group"
              aria-label="历史纪元筛选"
              className="absolute left-3 bottom-3 right-16 z-20 flex flex-wrap items-center gap-1"
            >
              <button
                type="button"
                aria-pressed={activeEpochFilter === 'all'}
                onClick={() => {
                  soundEngine.playClick();
                  setActiveEpochFilter('all');
                }}
                className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold border backdrop-blur-md transition-colors cursor-pointer ${
                  activeEpochFilter === 'all'
                    ? 'bg-[#e8c062] text-[#1e1404] border-[#fae098]'
                    : 'bg-[#0d1426]/82 text-[#c8d4eb] border-white/15 hover:border-[#e6be62]/55'
                }`}
              >
                全纪元
              </button>
              {EPOCH_RINGS.map((ring) => {
                const active = activeEpochFilter === ring.id;
                return (
                  <button
                    key={ring.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      soundEngine.playClick();
                      setActiveEpochFilter((cur) => (cur === ring.id ? 'all' : ring.id));
                    }}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold border backdrop-blur-md transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1f2e4f] text-[#fff6df] border-[#f2cf78]'
                        : 'bg-[#0d1426]/78 text-[#b7c5de] border-white/12 hover:border-white/30'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle"
                      style={{ backgroundColor: ring.color }}
                    />
                    {ring.label}
                  </button>
                );
              })}
            </div>

            {/* Bottom-Right Touch-Friendly Zoom Controls */}
            <div className="absolute right-3 bottom-3 z-20 flex flex-col gap-1.5">
              <button
                type="button"
                aria-label="放大星图"
                onClick={() => stepZoom(1.25)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6be62]/35 bg-[#10182b]/88 text-[#f7efdc] hover:bg-[#1e2c4a] cursor-pointer backdrop-blur-md"
              >
                <Plus size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="缩小星图"
                onClick={() => stepZoom(0.8)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6be62]/35 bg-[#10182b]/88 text-[#f7efdc] hover:bg-[#1e2c4a] cursor-pointer backdrop-blur-md"
              >
                <Minus size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="恢复全景"
                onClick={() => fitPanorama(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6be62]/35 bg-[#10182b]/88 font-mono-archival text-[9.5px] font-bold text-[#ffebb3] hover:bg-[#1e2c4a] cursor-pointer backdrop-blur-md"
                title="恢复全景视野"
              >
                {zoomDisplay}%
              </button>
            </div>
          </div>

          {/* Mobile Quick Jump Strip */}
          {(selectedChar || selectedBond) && (
            <div className="flex items-center justify-between gap-2 bg-[#141c2e] px-4 py-2 text-xs text-[#ece2cc] lg:hidden">
              <span className="truncate">
                当前聚焦：<strong>{(selectedBond ?? selectedChar)?.name}</strong>
              </span>
              <button
                type="button"
                onClick={() =>
                  inspectorRef.current?.scrollIntoView({
                    behavior: reducedMotion ? 'instant' : 'smooth',
                    block: 'start',
                  })
                }
                className="shrink-0 rounded-full border border-[#e3be66]/60 px-3 py-1 text-[11px] font-bold text-[#ffebb3] cursor-pointer"
              >
                查看档案
              </button>
            </div>
          )}
        </div>

        <ConstellationDossierSidebar
          inspectorRef={inspectorRef}
          atlasMode={atlasMode}
          ownedStarCount={ownedStarNodes.length}
          ownedIdSet={ownedIdSet}
          unlockedBondIds={unlockedBondIds}
          claimedBondIds={claimedBondIds}
          completedBonds={completedBonds}
          explorationClueBonds={explorationClueBonds}
          selectedBond={selectedBond}
          selectedChar={selectedChar}
          relatedBondsForSelectedChar={relatedBondsForSelectedChar}
          onClearSelection={clearSelection}
          onClearSelectedChar={clearSelectedChar}
          onTriggerBondLighting={triggerBondLighting}
          onFocusBond={focusBond}
          onClaimBond={onClaimBond}
          onInspectCharacter={onInspectCharacter}
        />
      </div>
    </div>
  );
};
