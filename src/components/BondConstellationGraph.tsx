import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Compass,
  Eye,
  LocateFixed,
  Minus,
  Orbit,
  Pause,
  Play,
  Plus,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ChibiPortraitArt } from '../cards/chibi/ChibiPortraitArt';
import { PACK_MAP } from '../config/packs';
import {
  CHARACTER_BONDS,
  CHARACTER_CATALOG,
  CHARACTER_MAP,
  DOMAIN_LABELS,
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
  drawConstellationOverlay,
  getStarWorldPos,
  projectStarNode,
  type ShootingStar,
  type SonarRipple,
  type StardustMote,
} from '../engine/constellationRenderer';
import { ConstellationSkyWebGL, detectLowPowerDevice } from '../engine/constellationWebGL';
import { soundEngine } from '../engine/soundEngine';
import { DOMAIN_TOTALS, useConstellationSelection } from '../hooks/useConstellationSelection';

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

const BOND_CATEGORY_LABELS: Record<'all' | CharacterBondDefinition['category'], string> = {
  all: '全部',
  science: '科学探索',
  lineage: '文明谱系',
  philosophy: '思想哲学',
  arts: '文学艺术',
  rivalry: '宿敌交锋',
  anomaly: '异常档案',
};

type SidebarMode = 'lit' | 'clues' | 'all';
type AtlasViewMode = 'clusters' | 'timeline';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function isChibiChar(char: CharacterCardDefinition): boolean {
  return char.rarity === 'SR' || char.rarity === 'R' || char.rarity === 'N';
}

const CharacterMiniAvatar: React.FC<{
  char: CharacterCardDefinition;
  sizeClass: string;
  borderColor: string;
  idPrefix: string;
}> = ({ char, sizeClass, borderColor, idPrefix }) =>
  isChibiChar(char) ? (
    <div
      className={`${sizeClass} rounded-full overflow-hidden border-2 shrink-0 bg-[#f6f1e4]`}
      style={{ borderColor }}
    >
      <ChibiPortraitArt character={char} idSuffix={`${idPrefix}-${char.id}`} variant="avatar" className="w-full h-full" />
    </div>
  ) : (
    <img
      src={char.portraitUrl}
      alt={char.name}
      className={`${sizeClass} rounded-full object-cover object-top border-2 shrink-0`}
      style={{ borderColor }}
    />
  );

/**
 * Grand Civilization Celestial Orrery (文明星图 · 人类群星天球仪):
 * - Royal lapis-gold planetarium sky with engraved rotating Renaissance brass astrolabe rings
 * - Gilded circular portrait medallions directly on lit stars + rotating orbital rings for UR/EX
 * - Smooth spring morph between 5 Domain Star Clusters <-> Chronological Epoch Timeline Rings
 * - Interactive stardust cursor trail, click sonar ripples, ambient shooting stars,
 *   mystical uncharted starfield & `?` exploration clues, and Auto Planetarium Tour mode!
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
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const inspectorRef = useRef<HTMLDivElement>(null);
  const webglRef = useRef<ConstellationSkyWebGL | null>(null);

  const [lowPowerMode, setLowPowerMode] = useState<boolean>(() => detectLowPowerDevice());
  const [webglReady, setWebglReady] = useState(false);
  const [atlasMode, setAtlasMode] = useState<AtlasViewMode>('clusters');
  const [showUnchartedMist, setShowUnchartedMist] = useState(true);
  const [activeDomainFilter, setActiveDomainFilter] = useState<'all' | ConstellationDomain>('all');
  const [activeEpochFilter, setActiveEpochFilter] = useState<'all' | ConstellationEpoch>('all');
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('lit');
  const [bondCategoryFilter, setBondCategoryFilter] = useState<'all' | CharacterBondDefinition['category']>('all');
  const [selectedBondId, setSelectedBondId] = useState<string | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [hoveredCharId, setHoveredCharId] = useState<string | null>(null);
  const [hoverScreenPos, setHoverScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [tourActive, setTourActive] = useState(false);
  const [tourCaption, setTourCaption] = useState<{ title: string; subtitle: string } | null>(null);

  // Active lighting & star-birth animations
  const lightingAnimRef = useRef<{ bondId: string; startMs: number; durationMs: number } | null>(null);
  const [lightingBondName, setLightingBondName] = useState<string | null>(null);

  const birthAnimRef = useRef<{ starIds: Set<string>; startMs: number; durationMs: number } | null>(null);
  const [newStarsBannerCount, setNewStarsBannerCount] = useState(0);

  // Alive ambient & interactive cosmos FX buffers (zero React re-renders)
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

  const renderDirtyRef = useRef(true);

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

  // Uncollected partner IDs of partially discovered clue bonds (shown as `?` beacons in the mist!)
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
    renderDirtyRef.current = true;
  }, [atlasMode, reducedMotion]);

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
      renderDirtyRef.current = true;
    },
    [reducedMotion, viewportSize],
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
      renderDirtyRef.current = true;
    },
    [reducedMotion],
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
      renderDirtyRef.current = true;
    },
    [flyToPoint, reducedMotion, viewportSize.height, viewportSize.width],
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

  // Auto Planetarium Tour Stops: completed bonds first, then highest-rarity owned stars!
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
      renderDirtyRef.current = true;
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!viewportSize.width) return;
    const cam = camRef.current;
    if (cam.tzoom === cam.baseZoom && cam.tx === 0 && cam.ty === 5) {
      fitPanorama(true);
    } else {
      const ratio = cam.tzoom / cam.baseZoom;
      cam.baseZoom = Math.min(viewportSize.width / 1460, viewportSize.height / 980, 0.94);
      cam.tzoom = cam.baseZoom * ratio;
      renderDirtyRef.current = true;
    }
  }, [fitPanorama, viewportSize.height, viewportSize.width]);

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

  // Initialize / dispose WebGL sky
  useEffect(() => {
    if (lowPowerMode) {
      webglRef.current?.dispose();
      webglRef.current = null;
      setWebglReady(false);
      return;
    }
    const canvas = webglCanvasRef.current;
    if (!canvas) return;
    const engine = ConstellationSkyWebGL.create(canvas);
    if (!engine) {
      setWebglReady(false);
      return;
    }
    webglRef.current = engine;
    setWebglReady(true);
    renderDirtyRef.current = true;
    return () => {
      engine.dispose();
      webglRef.current = null;
      setWebglReady(false);
    };
  }, [lowPowerMode]);

  // Keep fresh scene state in ref for 60fps zero-churn render loop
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
  renderDirtyRef.current = true;

  // Master 60fps synchronized Observatory Render Loop
  useEffect(() => {
    let rafId = 0;
    let alive = true;

    const drawFrame = (nowMs: number) => {
      if (!alive) return;
      const st = sceneStateRef.current;
      const cam = camRef.current;
      const { width: w, height: h } = st.viewportSize;
      const dpr = Math.min(window.devicePixelRatio || 1, st.lowPowerMode ? 1.5 : 2);

      // Smooth spring damping for camera AND Cluster <-> Epoch Timeline morph!
      const damp = st.reducedMotion ? 1 : 0.12;
      const camDelta =
        Math.abs(cam.tx - cam.x) +
        Math.abs(cam.ty - cam.y) +
        Math.abs(cam.tzoom - cam.zoom) * 120 +
        Math.abs(cam.ttiltX - cam.tiltX) * 20 +
        Math.abs(cam.ttiltY - cam.tiltY) * 20 +
        Math.abs(cam.torreryBlend - cam.orreryBlend) * 140;

      if (camDelta > 0.08) {
        cam.x += (cam.tx - cam.x) * damp;
        cam.y += (cam.ty - cam.y) * damp;
        cam.zoom += (cam.tzoom - cam.zoom) * damp;
        cam.tiltX += (cam.ttiltX - cam.tiltX) * damp;
        cam.tiltY += (cam.ttiltY - cam.tiltY) * damp;
        cam.orreryBlend += (cam.torreryBlend - cam.orreryBlend) * (st.reducedMotion ? 1 : 0.1);
        renderDirtyRef.current = true;
      } else if (camDelta > 0) {
        cam.x = cam.tx;
        cam.y = cam.ty;
        cam.zoom = cam.tzoom;
        cam.tiltX = cam.ttiltX;
        cam.tiltY = cam.ttiltY;
        cam.orreryBlend = cam.torreryBlend;
      }

      // Expire completed transient FX
      if (lightingAnimRef.current && nowMs - lightingAnimRef.current.startMs > lightingAnimRef.current.durationMs + 450) {
        lightingAnimRef.current = null;
        setLightingBondName(null);
      }
      if (birthAnimRef.current && nowMs - birthAnimRef.current.startMs > birthAnimRef.current.durationMs + 300) {
        birthAnimRef.current = null;
        setNewStarsBannerCount(0);
      }
      stardustRef.current = stardustRef.current.filter((m) => nowMs - m.bornMs < m.lifeMs);
      ripplesRef.current = ripplesRef.current.filter((r) => nowMs - r.bornMs < r.durationMs);
      shootingStarsRef.current = shootingStarsRef.current.filter((s) => nowMs - s.bornMs < s.durationMs);

      // Spawn occasional graceful shooting star across the sky
      if (!st.reducedMotion && !st.lowPowerMode && w > 0 && nowMs - lastMeteorMsRef.current > 4600) {
        lastMeteorMsRef.current = nowMs;
        const startX = Math.random() * w * 0.72 + w * 0.05;
        const startY = Math.random() * h * 0.34 + 10;
        shootingStarsRef.current.push({
          x: startX,
          y: startY,
          vx: 220 + Math.random() * 140,
          vy: 110 + Math.random() * 90,
          bornMs: nowMs,
          durationMs: 1050 + Math.random() * 450,
          len: 54 + Math.random() * 42,
        });
      }

      const hasFx =
        Boolean(lightingAnimRef.current) ||
        Boolean(birthAnimRef.current) ||
        stardustRef.current.length > 0 ||
        ripplesRef.current.length > 0 ||
        shootingStarsRef.current.length > 0;
      const needsContinuousAnim = !st.reducedMotion && (!st.lowPowerMode || hasFx);

      if (w && h && (needsContinuousAnim || renderDirtyRef.current)) {
        renderDirtyRef.current = false;
        const timeSec = nowMs * 0.001;

        if (webglRef.current && webglCanvasRef.current && !st.lowPowerMode) {
          const glCanvas = webglCanvasRef.current;
          const bw = Math.round(w * dpr);
          const bh = Math.round(h * dpr);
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

        const overlay = overlayCanvasRef.current;
        if (overlay) {
          const bw = Math.round(w * dpr);
          const bh = Math.round(h * dpr);
          if (overlay.width !== bw || overlay.height !== bh) {
            overlay.width = bw;
            overlay.height = bh;
          }
          const ctx = overlay.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            drawConstellationOverlay(
              ctx,
              w,
              h,
              nowMs,
              cam,
              {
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
              },
              lightingAnimRef.current,
              birthAnimRef.current,
              stardustRef.current,
              ripplesRef.current,
              shootingStarsRef.current,
              () => {
                renderDirtyRef.current = true;
              },
            );
          }
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Hit-testing on collected stars & completed bond arcs (works in BOTH Cluster & Timeline modes!)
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

    // Emit delicate golden pointer stardust motes while sweeping across the sky!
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
      setHoveredCharId((prev) => (prev === nextHover ? prev : nextHover));
      setHoverScreenPos(nextHover ? { x, y } : null);
      renderDirtyRef.current = true;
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
      renderDirtyRef.current = true;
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
    renderDirtyRef.current = true;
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

      // Send a golden celestial sonar wave from click point!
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
        // Double-click on a lit star opens its full 3D card modal immediately!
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
      renderDirtyRef.current = true;
    }
  };

  const handlePointerLeave = () => {
    camRef.current.ttiltX = 0;
    camRef.current.ttiltY = 0;
    setHoveredCharId(null);
    setHoverScreenPos(null);
    renderDirtyRef.current = true;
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
      renderDirtyRef.current = true;
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [reducedMotion]);

  const stepZoom = (ratio: number) => {
    soundEngine.playClick();
    const base = camRef.current.baseZoom || 0.62;
    const next = clamp(camRef.current.tzoom * ratio, base * 0.65, base * 3.8);
    camRef.current.tzoom = next;
    if (reducedMotion) camRef.current.zoom = next;
    setZoomDisplay(Math.round((next / base) * 100));
    renderDirtyRef.current = true;
  };

  const visibleSidebarBonds = useMemo(() => {
    const baseList =
      sidebarMode === 'lit'
        ? completedBonds
        : sidebarMode === 'clues'
          ? explorationClueBonds
          : CHARACTER_BONDS;
    return baseList.filter((b) => bondCategoryFilter === 'all' || b.category === bondCategoryFilter);
  }, [bondCategoryFilter, completedBonds, explorationClueBonds, sidebarMode]);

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

          {/* Primary Interactive Controls: Cluster/Timeline Morph + Auto Tour + Mist + Low Power */}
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
        {/* Left: Grand Celestial Observatory Viewport */}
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

            {/* Floating Glassmorphic Hover Preview Card right over the hovered lit star */}
            {hoveredChar && hoverScreenPos && !tourActive && (
              <div
                className="pointer-events-none absolute z-20 hidden sm:flex items-center gap-2.5 w-60 rounded-2xl border border-[#e6c26e]/60 bg-[#101729]/92 px-3 py-2.5 text-[#f7efdc] shadow-[0_14px_34px_rgba(4,8,18,0.65)] backdrop-blur-md transition-opacity"
                style={{
                  left: clamp(hoverScreenPos.x + 18, 12, Math.max(12, viewportSize.width - 256)),
                  top: clamp(hoverScreenPos.y - 38, 12, Math.max(12, viewportSize.height - 110)),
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

        {/* Right: Museum Observatory Dossier & Bond Chain Log (Warm Ivory Editorial Contrast!) */}
        <div
          ref={inspectorRef}
          className="lg:col-span-4 scroll-mt-20 p-5 bg-[#fbf9f4] text-[#1f1912] flex flex-col justify-between min-h-[440px]"
        >
          {selectedBond ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBondId(null);
                    setSelectedCharId(null);
                  }}
                  className="text-xs font-semibold text-[#7d5816] hover:underline cursor-pointer"
                >
                  ← 返回星图总览
                </button>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    unlockedBondIds.has(selectedBond.id)
                      ? 'bg-[#fff5d4] text-[#8c5e0a] border border-[#dfba5c]'
                      : 'bg-[#f1ebdc] text-[#6d6252] border border-[#dcd2be]'
                  }`}
                >
                  {unlockedBondIds.has(selectedBond.id) ? '✦ 羁绊已点亮' : '星雾探索中'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#1f1912] mt-2">{selectedBond.name}</h3>
              <div className="font-mono-archival text-[10px] tracking-[0.16em] text-[#8a7657] mt-0.5">
                {selectedBond.englishName}
              </div>

              <p className="mt-3 text-[13px] text-[#4c4235] leading-relaxed bg-[#f5f0e5] rounded-xl p-3.5 border border-[#e5dcc9]">
                {unlockedBondIds.has(selectedBond.id)
                  ? selectedBond.lore
                  : `集齐全部 ${selectedBond.characterIds.length} 位连线星辰后，将在天球仪中点亮此组星链并解锁完整典故。`}
              </p>

              {unlockedBondIds.has(selectedBond.id) && (
                <button
                  type="button"
                  data-testid="btn-replay-bond-lighting"
                  onClick={() => triggerBondLighting(selectedBond)}
                  className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-[#d6b365] bg-[#fff8e4] hover:bg-[#ffefc4] py-2 text-xs font-bold text-[#82550a] transition-colors cursor-pointer"
                >
                  <Sparkles size={13} aria-hidden="true" />
                  <span>重播星链点亮演出</span>
                </button>
              )}

              <div className="mt-4">
                <div className="text-[11px] font-bold text-[#6e6250] mb-2">
                  羁绊星辰成员（{selectedBond.characterIds.filter((id) => ownedIdSet.has(id)).length}/
                  {selectedBond.characterIds.length}）
                </div>
                <div className="space-y-2">
                  {selectedBond.characterIds.map((cid) => {
                    const c = CHARACTER_MAP[cid];
                    if (!c) return null;
                    const owned = ownedIdSet.has(cid);
                    const rMeta = RARITY_DISPLAY_META[c.rarity];
                    return owned ? (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => onInspectCharacter(c)}
                        className="w-full text-left flex items-center justify-between gap-2.5 p-2 rounded-xl border bg-[#fffdf8] border-[#dfd4be] hover:border-[#b8892e] transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CharacterMiniAvatar
                            char={c}
                            sizeClass="w-9 h-9"
                            borderColor={rMeta.color}
                            idPrefix="bond"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#1f1912] truncate">{c.name}</div>
                            <div className="text-[10px] text-[#7a6f5e] truncate">{c.era}</div>
                          </div>
                        </div>
                        <span
                          className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold"
                          style={{ color: rMeta.color, backgroundColor: rMeta.bg }}
                        >
                          {c.rarity} · 检视
                        </span>
                      </button>
                    ) : (
                      <div
                        key={cid}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-dashed border-[#d9ceb8] bg-[#f5f0e5]/70"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#cfc2a8] bg-[#ebe3d3] font-display text-xs font-bold text-[#7c6d56]"
                          >
                            ?
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#5c5040]">未观测星辰</div>
                            <div className="text-[10.5px] text-[#7d6f5b] truncate">
                              线索：{DOMAIN_LABELS[c.domain]} · {c.region.split('/')[0].trim()} · {c.era}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#e8e0cf] px-2 py-0.5 text-[10px] font-bold text-[#786b58]">
                          {c.rarity}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 p-3.5 rounded-xl bg-[#f7f2e6] border border-[#e3d7be]">
                <div className="text-[11px] font-bold text-[#6b5529]">羁绊点亮奖励</div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#3d3326]">
                  <span className="px-2 py-0.5 rounded bg-[#fffdf8] border border-[#e0d4bc]">
                    +{selectedBond.rewardCoins} 馆藏币
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#fffdf8] border border-[#e0d4bc]">
                    +{selectedBond.rewardXp} XP
                  </span>
                  {selectedBond.rewardPackId && PACK_MAP[selectedBond.rewardPackId] && (
                    <span className="px-2 py-0.5 rounded bg-[#fff6d6] border border-[#dfb85a] text-[#85580a]">
                      赠「{PACK_MAP[selectedBond.rewardPackId].name}」
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="btn-claim-bond"
                  disabled={!unlockedBondIds.has(selectedBond.id) || claimedBondIds.includes(selectedBond.id)}
                  onClick={() => onClaimBond(selectedBond.id)}
                  className={`mt-3 w-full py-2.5 rounded-full text-xs font-bold transition-all ${
                    claimedBondIds.includes(selectedBond.id)
                      ? 'bg-[#e6efe9] text-[#286e4c] border border-[#b8dac6] cursor-default'
                      : unlockedBondIds.has(selectedBond.id)
                        ? 'bg-[#1f1a14] hover:bg-[#362b1c] text-[#ffefc2] shadow-sm cursor-pointer'
                        : 'bg-[#e7e0d2] text-[#968b7a] cursor-not-allowed'
                  }`}
                >
                  {claimedBondIds.includes(selectedBond.id)
                    ? '✓ 已领取该羁绊奖励'
                    : unlockedBondIds.has(selectedBond.id)
                      ? '✦ 立即领取羁绊奖励'
                      : '集齐全部连线星辰后可领取'}
                </button>
              </div>
            </div>
          ) : selectedChar ? (
            <div>
              <div className="mb-2">
                <button
                  type="button"
                  onClick={() => setSelectedCharId(null)}
                  className="text-xs font-semibold text-[#7d5816] hover:underline cursor-pointer"
                >
                  ← 返回星图总览
                </button>
              </div>
              <div className="flex items-center gap-3">
                <CharacterMiniAvatar
                  char={selectedChar}
                  sizeClass="w-14 h-14"
                  borderColor={RARITY_DISPLAY_META[selectedChar.rarity].color}
                  idPrefix="sel"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="inline-block px-2 py-0.5 rounded text-[10px] font-bold"
                      style={{
                        color: RARITY_DISPLAY_META[selectedChar.rarity].color,
                        backgroundColor: RARITY_DISPLAY_META[selectedChar.rarity].bg,
                      }}
                    >
                      {RARITY_DISPLAY_META[selectedChar.rarity].label}
                    </span>
                    <span className="text-[10.5px] text-[#7c6d56]">{DOMAIN_LABELS[selectedChar.domain]}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#1f1912] mt-0.5 truncate">{selectedChar.name}</h3>
                  <div className="text-[11px] text-[#7a6f5e] truncate">{selectedChar.epithet}</div>
                </div>
              </div>

              <p className="mt-3.5 text-xs text-[#4f4538] leading-relaxed bg-[#f5f0e5] rounded-xl p-3 border border-[#e5dcc9]">
                {selectedChar.bio}
              </p>

              <div className="mt-4">
                <div className="text-[11px] font-bold text-[#6e6250] mb-2">
                  关联星图羁绊（{relatedBondsForSelectedChar.length}）
                </div>
                {relatedBondsForSelectedChar.length === 0 ? (
                  <p className="rounded-xl border border-[#e8e0cf] bg-[#faf7f0] p-3 text-xs text-[#7a6d5a]">
                    此星辰为独立文明坐标，在{DOMAIN_LABELS[selectedChar.domain]}星团中独立闪耀。
                  </p>
                ) : (
                  <div className="space-y-2">
                    {relatedBondsForSelectedChar.map((b) => {
                      const unlocked = unlockedBondIds.has(b.id);
                      const have = b.characterIds.filter((id) => ownedIdSet.has(id)).length;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => focusBond(b, false)}
                          className="w-full text-left p-2.5 rounded-xl bg-[#fffdf8] hover:bg-[#faf3e2] border border-[#e0d6c2] transition-colors cursor-pointer flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#1f1912] truncate">{b.name}</div>
                            <div className="text-[10.5px] text-[#7a6f5e] truncate">
                              进度 {have}/{b.characterIds.length}
                            </div>
                          </div>
                          <span className={`shrink-0 text-[10.5px] font-bold ${unlocked ? 'text-[#9e690c]' : 'text-[#7d6f5b]'}`}>
                            {unlocked ? '✦ 已点亮' : '查看线索'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onInspectCharacter(selectedChar)}
                className="mt-5 w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs font-bold cursor-pointer shadow-sm"
              >
                <Eye size={14} aria-hidden="true" />
                <span>打开 3D 人物闪卡详情</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div>
                <h3 className="text-base font-bold text-[#1f1912]">观测台星链典籍</h3>
                <p className="text-xs text-[#6e6250] mt-1 leading-relaxed">
                  可切换「五大星团 / 时空星轨」，点击星辰或双击直看 3D 卡，也可开启「星海巡游」自动赏析。
                </p>

                <div role="tablist" aria-label="羁绊日志筛选" className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#efe9dc] p-1">
                  {[
                    { id: 'lit' as const, label: `已点亮 (${completedBonds.length})` },
                    { id: 'clues' as const, label: `探索线索 (${explorationClueBonds.length})` },
                    { id: 'all' as const, label: `全部 (${CHARACTER_BONDS.length})` },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={sidebarMode === item.id}
                      onClick={() => setSidebarMode(item.id)}
                      className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                        sidebarMode === item.id ? 'bg-[#1f1a14] text-[#fff6e2]' : 'text-[#5e5242] hover:text-[#1f1912]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1">
                  {(Object.entries(BOND_CATEGORY_LABELS) as [keyof typeof BOND_CATEGORY_LABELS, string][]).map(
                    ([cat, label]) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setBondCategoryFilter(cat)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border transition-colors cursor-pointer ${
                          bondCategoryFilter === cat
                            ? 'bg-[#8c6014] text-[#fffaf0] border-[#8c6014]'
                            : 'bg-[#fbf9f4] text-[#6d6252] border-[#dfd6c4] hover:border-[#b89756]'
                        }`}
                      >
                        {label}
                      </button>
                    ),
                  )}
                </div>

                {/* Bond Cards with Visual Mini-Avatar Constellation Chains! */}
                <div className="mt-3 space-y-2 max-h-[410px] overflow-y-auto pr-1">
                  {visibleSidebarBonds.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#dfd6c4] bg-[#faf7f0] p-4 text-center text-xs text-[#7a6d5a]">
                      {sidebarMode === 'lit'
                        ? '该分类下暂未点亮完整星链，可切至「探索线索」追踪即将成型的文明羁绊。'
                        : '当前分类暂无条目。'}
                    </p>
                  ) : (
                    visibleSidebarBonds.map((b) => {
                      const unlocked = unlockedBondIds.has(b.id);
                      const claimed = claimedBondIds.includes(b.id);
                      const ownedMembers = b.characterIds.filter((id) => ownedIdSet.has(id));
                      return (
                        <div
                          key={b.id}
                          data-testid={`bond-chip-${b.id}`}
                          onClick={() => focusBond(b, unlocked)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer ${
                            unlocked && !claimed
                              ? 'bg-[#fff7dc] border-[#ddb34e] shadow-xs'
                              : unlocked
                                ? 'bg-[#f7f2e7] border-[#dfd3bc] hover:border-[#b88b34]'
                                : 'bg-[#faf7f0]/80 border-[#e8e0cf] hover:border-[#cbbca0]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: unlocked ? b.color : '#bfb39c' }}
                              />
                              <span className="text-xs font-bold text-[#1f1912] truncate">{b.name}</span>
                              <span className="font-mono-archival text-[10px] tabular-nums text-[#7a6f5e]">
                                {ownedMembers.length}/{b.characterIds.length}
                              </span>
                            </div>

                            {unlocked && !claimed ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onClaimBond(b.id);
                                }}
                                className="shrink-0 px-2.5 py-0.5 rounded-full bg-[#1f1a14] text-[#ffefc2] text-[10.5px] font-bold cursor-pointer"
                              >
                                领取
                              </button>
                            ) : unlocked ? (
                              <span className="shrink-0 text-[10.5px] font-bold text-[#2b7350]">✓ 已领</span>
                            ) : (
                              <span className="shrink-0 text-[10.5px] text-[#8c7f6c]">线索</span>
                            )}
                          </div>

                          {/* Visual Connected Member Avatar Chain */}
                          <div className="mt-2 flex items-center gap-1 overflow-x-auto">
                            {b.characterIds.map((cid, idx) => {
                              const c = CHARACTER_MAP[cid];
                              const owned = ownedIdSet.has(cid);
                              return (
                                <React.Fragment key={cid}>
                                  {idx > 0 && (
                                    <span
                                      className="h-[1.5px] w-2.5 shrink-0 rounded-full"
                                      style={{ backgroundColor: unlocked ? b.color : '#d2c7b2' }}
                                    />
                                  )}
                                  {owned && c ? (
                                    <div className="flex items-center gap-1 rounded-full bg-white/85 border border-[#e0d6c2] pr-2 pl-0.5 py-0.5 shrink-0">
                                      <CharacterMiniAvatar
                                        char={c}
                                        sizeClass="w-5 h-5"
                                        borderColor={RARITY_DISPLAY_META[c.rarity].color}
                                        idPrefix={`chip-${b.id}`}
                                      />
                                      <span className="text-[10px] font-semibold text-[#2d2419]">{c.name}</span>
                                    </div>
                                  ) : (
                                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-[#c7bba4] bg-[#efe8da] text-[10px] font-bold text-[#857864]">
                                      ?
                                    </span>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-[#e8e0cf] text-[10.5px] text-[#8a7e6c] flex items-center justify-between gap-2">
            <span>{atlasMode === 'timeline' ? '时空年表星轨 · 按年代排列' : '五大文明星团 · 天球仪坐标'}</span>
            <span className="font-mono-archival tabular-nums">
              {ownedStarNodes.length}/{CHARACTER_CATALOG.length} 星辰
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
