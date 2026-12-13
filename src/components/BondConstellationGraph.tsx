import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Eye, LocateFixed, Minus, Plus, Sparkles, Zap } from 'lucide-react';
import { PACK_MAP } from '../config/packs';
import {
  CHARACTER_BONDS,
  CHARACTER_CATALOG,
  CHARACTER_MAP,
  DOMAIN_LABELS,
  RARITY_DISPLAY_META,
  type CharacterBondDefinition,
} from '../data/charactersCatalog';
import type { CharacterCardDefinition, CharacterRarity } from '../data/charactersSchema';
import {
  CONSTELLATION_NODES,
  DOMAIN_CLUSTERS,
  DOMAIN_CLUSTER_LIST,
  buildDefaultPositions,
  type ConstellationDomain,
  type StarNode3D,
} from '../engine/constellationLayout';
import { ConstellationSkyWebGL, detectLowPowerDevice } from '../engine/constellationWebGL';
import { soundEngine } from '../engine/soundEngine';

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

const GRAPH_SHORT_NAME_OVERRIDES: Record<string, string> = {
  'CHAR-005': '伽利略',
  'CHAR-003': '达·芬奇',
  'CHAR-032': '冯·诺依曼',
  'CHAR-045': '但丁',
  'CHAR-054': '拿破仑',
  'CHAR-001': '牛顿',
  'CHAR-002': '爱因斯坦',
  'CHAR-007': '图灵',
  'CHAR-015': '达尔文',
  'CHAR-025': '巴赫',
  'CHAR-026': '莎士比亚',
  'CHAR-027': '古登堡',
};

function getStarShortName(char: CharacterCardDefinition): string {
  if (GRAPH_SHORT_NAME_OVERRIDES[char.id]) return GRAPH_SHORT_NAME_OVERRIDES[char.id];
  if (char.name.length <= 4) return char.name;
  return char.name.includes('·') ? (char.name.split('·').pop() ?? char.name) : char.name;
}

const STAR_RARITY_COLOR: Record<CharacterRarity, { core: string; halo: string; label: string }> = {
  EX: { core: '#eafffc', halo: '#5df5d8', label: '#9cfef0' },
  UR: { core: '#fff9e6', halo: '#f7c95c', label: '#ffebb0' },
  SSR: { core: '#fff5dc', halo: '#e8b34a', label: '#f7df9d' },
  SR: { core: '#f4eeff', halo: '#b692f5', label: '#ded0ff' },
  R: { core: '#eaf6ff', halo: '#6fbbe8', label: '#c6e5fa' },
  N: { core: '#f7f1e6', halo: '#c7b89c', label: '#e2d7c2' },
};

const DOMAIN_TOTALS: Record<ConstellationDomain, number> = DOMAIN_CLUSTER_LIST.reduce(
  (acc, c) => {
    acc[c.id] = CHARACTER_CATALOG.filter((ch) => ch.domain === c.id).length;
    return acc;
  },
  {} as Record<ConstellationDomain, number>,
);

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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function quadPoint(
  ax: number,
  ay: number,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * ax + 2 * u * t * cx + t * t * bx,
    y: u * u * ay + 2 * u * t * cy + t * t * by,
  };
}

function getArcControlPoint(ax: number, ay: number, bx: number, by: number, bend: number) {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.max(1, Math.hypot(dx, dy));
  return {
    cx: mx + (-dy / len) * bend,
    cy: my + (dx / len) * bend,
  };
}

function distToQuadCurve(
  px: number,
  py: number,
  ax: number,
  ay: number,
  cx: number,
  cy: number,
  bx: number,
  by: number,
): number {
  let minD = Infinity;
  for (let i = 0; i <= 16; i++) {
    const pt = quadPoint(ax, ay, cx, cy, bx, by, i / 16);
    const d = Math.hypot(px - pt.x, py - pt.y);
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Progressive Civilization Constellation Observatory (文明羁绊星图):
 * - Uncollected characters NEVER appear on the sky; incomplete bonds NEVER draw lines.
 * - Each newly collected character ignites a permanent, mathematically stable star in its domain cluster.
 * - Completed bonds illuminate via an authored geodesic arc-tracing animation (playable on unlock & replayable).
 * - Hybrid WebGL GLSL sky dome + HiDPI 2D projected overlay, with automatic low-power 2D fallback & reducedMotion support.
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
  const [activeDomainFilter, setActiveDomainFilter] = useState<'all' | ConstellationDomain>('all');
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('lit');
  const [bondCategoryFilter, setBondCategoryFilter] = useState<'all' | CharacterBondDefinition['category']>('all');
  const [selectedBondId, setSelectedBondId] = useState<string | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [hoveredCharId, setHoveredCharId] = useState<string | null>(null);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

  // Active lighting animation state (replayable or auto-triggered on newly completed bond)
  const lightingAnimRef = useRef<{
    bondId: string;
    startMs: number;
    durationMs: number;
  } | null>(null);
  const [lightingBondName, setLightingBondName] = useState<string | null>(null);

  // Star-birth animation state for newly acquired characters not yet witnessed on the sky
  const birthAnimRef = useRef<{
    starIds: Set<string>;
    startMs: number;
    durationMs: number;
  } | null>(null);
  const [newStarsBannerCount, setNewStarsBannerCount] = useState(0);

  // Camera state stored in ref for 60fps zero-re-render smooth damping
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
  });

  // Pointer & multi-touch gesture tracker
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

  // Compute owned stars & completed bonds (strictly progressive!)
  const ownedStarNodes = useMemo<StarNode3D[]>(() => {
    const list: StarNode3D[] = [];
    for (const c of CHARACTER_CATALOG) {
      if ((ownedCounts[c.id] ?? 0) > 0) {
        const node = CONSTELLATION_NODES[c.id];
        if (node) list.push(node);
      }
    }
    return list;
  }, [ownedCounts]);

  const ownedIdSet = useMemo(() => new Set(ownedStarNodes.map((n) => n.id)), [ownedStarNodes]);

  const domainOwnedCounts = useMemo(() => {
    const counts: Record<ConstellationDomain, number> = {
      math: 0,
      science: 0,
      arts: 0,
      history: 0,
      anomaly: 0,
    };
    for (const n of ownedStarNodes) counts[n.domain] += 1;
    return counts;
  }, [ownedStarNodes]);

  const domainActivityVec = useMemo(() => {
    const arr = new Float32Array(5);
    DOMAIN_CLUSTER_LIST.forEach((c, i) => {
      const total = Math.max(1, DOMAIN_TOTALS[c.id]);
      arr[i] = domainOwnedCounts[c.id] / total;
    });
    return arr;
  }, [domainOwnedCounts]);

  const completedBonds = useMemo(
    () => CHARACTER_BONDS.filter((b) => unlockedBondIds.has(b.id)),
    [unlockedBondIds],
  );

  // Exploration hints: incomplete bonds where player already owns at least 1 member!
  const explorationClueBonds = useMemo(() => {
    return CHARACTER_BONDS.filter((b) => {
      if (unlockedBondIds.has(b.id)) return false;
      return b.characterIds.some((id) => ownedIdSet.has(id));
    }).sort((a, b) => {
      const aHave = a.characterIds.filter((id) => ownedIdSet.has(id)).length;
      const bHave = b.characterIds.filter((id) => ownedIdSet.has(id)).length;
      const aRem = a.characterIds.length - aHave;
      const bRem = b.characterIds.length - bHave;
      return aRem - bRem || bHave - aHave;
    });
  }, [ownedIdSet, unlockedBondIds]);

  const selectedBond = useMemo(
    () => (selectedBondId ? CHARACTER_BONDS.find((b) => b.id === selectedBondId) ?? null : null),
    [selectedBondId],
  );

  const selectedChar = useMemo(
    () => (selectedCharId && ownedIdSet.has(selectedCharId) ? CHARACTER_MAP[selectedCharId] ?? null : null),
    [ownedIdSet, selectedCharId],
  );

  const relatedBondsForSelectedChar = useMemo(() => {
    if (!selectedCharId) return [];
    return CHARACTER_BONDS.filter((b) => b.characterIds.includes(selectedCharId));
  }, [selectedCharId]);

  const highlightedCharSet = useMemo(() => {
    const set = new Set<string>();
    if (selectedBond) {
      selectedBond.characterIds.forEach((id) => {
        if (ownedIdSet.has(id)) set.add(id);
      });
    } else if (selectedCharId && ownedIdSet.has(selectedCharId)) {
      set.add(selectedCharId);
      for (const b of relatedBondsForSelectedChar) {
        if (unlockedBondIds.has(b.id)) {
          b.characterIds.forEach((id) => set.add(id));
        }
      }
    }
    return set;
  }, [ownedIdSet, relatedBondsForSelectedChar, selectedBond, selectedCharId, unlockedBondIds]);

  const highlightedBondSet = useMemo(() => {
    const set = new Set<string>();
    if (selectedBond && unlockedBondIds.has(selectedBond.id)) {
      set.add(selectedBond.id);
    } else if (selectedCharId) {
      for (const b of relatedBondsForSelectedChar) {
        if (unlockedBondIds.has(b.id)) set.add(b.id);
      }
    }
    return set;
  }, [relatedBondsForSelectedChar, selectedBond, selectedCharId, unlockedBondIds]);

  const hasSelection = Boolean(selectedBond || selectedChar);

  // Camera helper functions
  const fitPanorama = useCallback(
    (immediate = false) => {
      const { width, height } = viewportSize;
      const z = Math.min(width / 1460, height / 980, 0.92);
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
      const z = clamp(targetZoom ?? Math.max(camRef.current.tzoom, base * 1.75), base * 0.72, base * 3.4);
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
      setActiveDomainFilter(domain);
      setSelectedBondId(null);
      setSelectedCharId(null);
      if (domain === 'all') {
        fitPanorama(false);
        return;
      }
      const c = DOMAIN_CLUSTERS[domain];
      const base = camRef.current.baseZoom || 0.62;
      flyToPoint(c.cx, c.cy, domain === 'anomaly' ? base * 2.5 : base * 1.65);
    },
    [fitPanorama, flyToPoint],
  );

  const triggerBondLighting = useCallback(
    (bond: CharacterBondDefinition) => {
      const pts = bond.characterIds.map((id) => CONSTELLATION_NODES[id]).filter(Boolean);
      if (pts.length > 0) {
        const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
        const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
        const maxSpan = pts.reduce(
          (m, p) => Math.max(m, Math.hypot(p.x - cx, p.y - cy)),
          90,
        );
        const idealZoom = clamp(
          Math.min(viewportSize.width, viewportSize.height) / (maxSpan * 3.4),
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
      const ownedPts = bond.characterIds
        .filter((id) => ownedIdSet.has(id))
        .map((id) => CONSTELLATION_NODES[id])
        .filter(Boolean);

      if (unlockedBondIds.has(bond.id) && playLighting) {
        triggerBondLighting(bond);
        return;
      }

      if (ownedPts.length > 0) {
        const cx = ownedPts.reduce((s, p) => s + p.x, 0) / ownedPts.length;
        const cy = ownedPts.reduce((s, p) => s + p.y, 0) / ownedPts.length;
        const maxSpan = ownedPts.reduce(
          (m, p) => Math.max(m, Math.hypot(p.x - cx, p.y - cy)),
          110,
        );
        const z = clamp(
          Math.min(viewportSize.width, viewportSize.height) / (maxSpan * 3.6),
          camRef.current.baseZoom * 0.9,
          camRef.current.baseZoom * 2.25,
        );
        flyToPoint(cx, cy, z);
      }
    },
    [flyToPoint, ownedIdSet, triggerBondLighting, unlockedBondIds, viewportSize.height, viewportSize.width],
  );

  // Measure observatory viewport cleanly via ResizeObserver
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(360, Math.round(rect.height));
      setViewportSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      renderDirtyRef.current = true;
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-fit initial panorama when viewport size initializes
  useEffect(() => {
    if (!viewportSize.width) return;
    const cam = camRef.current;
    if (cam.tzoom === cam.baseZoom && cam.tx === 0 && cam.ty === 5) {
      fitPanorama(true);
    } else {
      const ratio = cam.tzoom / cam.baseZoom;
      cam.baseZoom = Math.min(viewportSize.width / 1460, viewportSize.height / 980, 0.92);
      cam.tzoom = cam.baseZoom * ratio;
      renderDirtyRef.current = true;
    }
  }, [fitPanorama, viewportSize.height, viewportSize.width]);

  // Handle jump-to-character from Collection Vault
  useEffect(() => {
    if (focusedCharacterId && ownedIdSet.has(focusedCharacterId)) {
      const node = CONSTELLATION_NODES[focusedCharacterId];
      setSelectedCharId(focusedCharacterId);
      setSelectedBondId(null);
      if (node) flyToPoint(node.x, node.y, camRef.current.baseZoom * 2.1);
    }
  }, [flyToPoint, focusedCharacterId, ownedIdSet]);

  // Detect newly collected stars & newly completed bonds upon opening the Star Map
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
        flyToPoint(latestNode.x, latestNode.y, camRef.current.baseZoom * 1.45);
      }
    }
  }, [completedBonds, flyToPoint, focusedCharacterId, ownedStarNodes, reducedMotion,
    seenLitBondIds, seenStarIds, triggerBondLighting, viewportSize.width]);

  // Resizing or re-rendering the graph must not cancel the only acknowledgement.
  useEffect(() => {
    if (!ownedStarNodes.some(n => !seenStarIds?.includes(n.id)) &&
        !completedBonds.some(b => !seenLitBondIds?.includes(b.id))) return;
    const ackTimer = window.setTimeout(() => {
      onMarkConstellationSeen?.(
        ownedStarNodes.map((n) => n.id),
        completedBonds.map((b) => b.id),
      );
    }, 1600);
    return () => window.clearTimeout(ackTimer);
  }, [completedBonds, onMarkConstellationSeen, ownedStarNodes, seenLitBondIds, seenStarIds]);

  // Initialize / dispose WebGL sky shader layer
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

  // Keep latest state accessible to our 60fps render loop without re-subscribing rAF
  const sceneStateRef = useRef({
    ownedStarNodes,
    completedBonds,
    selectedBondId,
    selectedCharId,
    hoveredCharId,
    highlightedCharSet,
    highlightedBondSet,
    hasSelection,
    activeDomainFilter,
    domainOwnedCounts,
    domainActivityVec,
    reducedMotion,
    lowPowerMode,
    webglReady,
    viewportSize,
  });
  sceneStateRef.current = {
    ownedStarNodes,
    completedBonds,
    selectedBondId,
    selectedCharId,
    hoveredCharId,
    highlightedCharSet,
    highlightedBondSet,
    hasSelection,
    activeDomainFilter,
    domainOwnedCounts,
    domainActivityVec,
    reducedMotion,
    lowPowerMode,
    webglReady,
    viewportSize,
  };
  renderDirtyRef.current = true;

  // World -> Screen coordinate helper
  const projectStar = (node: StarNode3D, w: number, h: number, cam: typeof camRef.current) => {
    const parallax = sceneStateRef.current.reducedMotion || sceneStateRef.current.lowPowerMode ? 0 : 1;
    return {
      x: w / 2 + (node.x - cam.x) * cam.zoom + cam.tiltX * node.z * 18 * parallax,
      y: h / 2 + (node.y - cam.y) * cam.zoom + cam.tiltY * node.z * 14 * parallax,
    };
  };

  // Master synchronized Observatory render loop (WebGL sky + HiDPI 2D celestial overlay)
  useEffect(() => {
    let rafId = 0;
    let alive = true;

    const drawFrame = (nowMs: number) => {
      if (!alive) return;
      const st = sceneStateRef.current;
      const cam = camRef.current;
      const { width: w, height: h } = st.viewportSize;
      const dpr = Math.min(window.devicePixelRatio || 1, st.lowPowerMode ? 1.5 : 2);

      // Smoothly damp camera & subtle parallax tilt
      const damp = st.reducedMotion ? 1 : 0.14;
      const camDelta =
        Math.abs(cam.tx - cam.x) +
        Math.abs(cam.ty - cam.y) +
        Math.abs(cam.tzoom - cam.zoom) * 120 +
        Math.abs(cam.ttiltX - cam.tiltX) * 20 +
        Math.abs(cam.ttiltY - cam.tiltY) * 20;

      if (camDelta > 0.08) {
        cam.x += (cam.tx - cam.x) * damp;
        cam.y += (cam.ty - cam.y) * damp;
        cam.zoom += (cam.tzoom - cam.zoom) * damp;
        cam.tiltX += (cam.ttiltX - cam.tiltX) * damp;
        cam.tiltY += (cam.ttiltY - cam.tiltY) * damp;
        renderDirtyRef.current = true;
      } else if (camDelta > 0) {
        cam.x = cam.tx;
        cam.y = cam.ty;
        cam.zoom = cam.tzoom;
        cam.tiltX = cam.ttiltX;
        cam.tiltY = cam.ttiltY;
      }

      // Check active animations
      const lightAnim = lightingAnimRef.current;
      if (lightAnim && nowMs - lightAnim.startMs > lightAnim.durationMs + 450) {
        lightingAnimRef.current = null;
        setLightingBondName(null);
      }
      const birthAnim = birthAnimRef.current;
      if (birthAnim && nowMs - birthAnim.startMs > birthAnim.durationMs + 300) {
        birthAnimRef.current = null;
        setNewStarsBannerCount(0);
      }

      const needsContinuousAnim =
        !st.reducedMotion &&
        (!st.lowPowerMode || Boolean(lightingAnimRef.current) || Boolean(birthAnimRef.current));

      if (w && h && (needsContinuousAnim || renderDirtyRef.current)) {
        renderDirtyRef.current = false;
        const timeSec = nowMs * 0.001;

        // 1. Render WebGL sky shader (when active)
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
            },
            st.domainActivityVec,
          );
        }

        // 2. Render HiDPI 2D Celestial Overlay (astrolabe geometry, completed bond arcs, collected stars, labels)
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

            // Lightweight 2D sky fallback when WebGL is disabled or unavailable
            if (st.lowPowerMode || !st.webglReady) {
              const skyGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
              skyGrad.addColorStop(0, '#121b2d');
              skyGrad.addColorStop(0.62, '#0c1220');
              skyGrad.addColorStop(1, '#070a12');
              ctx.fillStyle = skyGrad;
              ctx.fillRect(0, 0, w, h);

              // Soft domain nebula glows in 2D fallback
              for (const cluster of DOMAIN_CLUSTER_LIST) {
                const cx = w / 2 + (cluster.cx - cam.x) * cam.zoom;
                const cy = h / 2 + (cluster.cy - cam.y) * cam.zoom;
                const rx = cluster.radius * 1.25 * cam.zoom;
                const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(24, rx));
                const [r, gr, b] = cluster.rgb.map((v) => Math.round(v * 255));
                g.addColorStop(0, `rgba(${r}, ${gr}, ${b}, 0.22)`);
                g.addColorStop(0.6, `rgba(${r}, ${gr}, ${b}, 0.06)`);
                g.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(cx, cy, Math.max(24, rx), 0, Math.PI * 2);
                ctx.fill();
              }
            }

            // A. Antique Observatory Astrolabe Rings & Domain Cluster Halos
            const ox = w / 2 + (0 - cam.x) * cam.zoom;
            const oy = h / 2 + (0 - cam.y) * cam.zoom;

            ctx.save();
            // Outer celestial equator circles
            ctx.strokeStyle = 'rgba(218, 188, 126, 0.11)';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 8]);
            ctx.beginPath();
            ctx.arc(ox, oy, 640 * cam.zoom, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = 'rgba(218, 188, 126, 0.075)';
            ctx.beginPath();
            ctx.arc(ox, oy, 385 * cam.zoom, 0, Math.PI * 2);
            ctx.stroke();

            // Subtle celestial meridian crosshairs
            ctx.beginPath();
            ctx.moveTo(ox - 760 * cam.zoom, oy);
            ctx.lineTo(ox + 760 * cam.zoom, oy);
            ctx.moveTo(ox, oy - 500 * cam.zoom);
            ctx.lineTo(ox, oy + 500 * cam.zoom);
            ctx.stroke();

            // Track rendered label rectangles to prevent overlapping text even at 200/200!
            const placedLabels: { x: number; y: number; w: number; h: number }[] = [];
            const canPlaceLabel = (x: number, y: number, lw: number, lh: number) => {
              if (x < 2 || y < 2 || x + lw > w - 2 || y + lh > h - 2) return false;
              for (const box of placedLabels) {
                if (
                  x < box.x + box.w + 4 &&
                  x + lw + 4 > box.x &&
                  y < box.y + box.h + 2 &&
                  y + lh + 2 > box.y
                ) {
                  return false;
                }
              }
              placedLabels.push({ x, y, w: lw, h: lh });
              return true;
            };

            // Five Domain Star Cluster architectural rings & constellation sector labels
            for (const cluster of DOMAIN_CLUSTER_LIST) {
              const cx = w / 2 + (cluster.cx - cam.x) * cam.zoom;
              const cy = h / 2 + (cluster.cy - cam.y) * cam.zoom;
              const rx = cluster.radius * 1.12 * cam.zoom;
              const ry = cluster.radius * 0.86 * cam.zoom;
              const isClusterActive =
                st.activeDomainFilter === 'all' || st.activeDomainFilter === cluster.id;
              const ownedInDomain = st.domainOwnedCounts[cluster.id];
              const totalInDomain = DOMAIN_TOTALS[cluster.id];

              ctx.save();
              ctx.globalAlpha = isClusterActive ? 1 : 0.28;
              ctx.strokeStyle = `${cluster.color}38`;
              ctx.lineWidth = st.activeDomainFilter === cluster.id ? 1.4 : 0.95;
              ctx.setLineDash(cluster.id === 'anomaly' ? [3, 5] : [6, 7]);
              ctx.beginPath();
              ctx.ellipse(cx, cy, Math.max(12, rx), Math.max(10, ry), 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);

              // Keep lower captions out of the neighbouring clusters on narrow screens.
              const labelY = w < 500 && cluster.cy > 100 ? cy + ry + 18 : cy - ry - 10;
              ctx.font = '600 11px "Noto Serif SC", Georgia, serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = `${cluster.color}dd`;
              const caption = `${cluster.label} · ${ownedInDomain}/${totalInDomain}`;
              const halfWidth = ctx.measureText(caption).width / 2;
              const rightInset = labelY > h - 160 ? 58 : 4;
              if (cx >= 0 && cx <= w) {
                ctx.fillText(caption, clamp(cx, halfWidth + 4, w - halfWidth - rightInset), labelY);
              }
              ctx.restore();
            }
            ctx.restore();

            // Pre-project all collected stars once per frame
            const screenPos = new Map<string, { x: number; y: number }>();
            for (const node of st.ownedStarNodes) {
              screenPos.set(node.id, projectStar(node, w, h, cam));
            }

            // B. Completed Bonds ONLY (never draw incomplete bond lines!)
            for (let bIdx = 0; bIdx < st.completedBonds.length; bIdx++) {
              const bond = st.completedBonds[bIdx];
              const isHighlighted = !st.hasSelection || st.highlightedBondSet.has(bond.id);
              const isSelected = st.selectedBondId === bond.id;
              const isLighting = lightingAnimRef.current?.bondId === bond.id;
              const animElapsed = isLighting ? nowMs - lightingAnimRef.current!.startMs : 0;

              let centroidX = 0;
              let centroidY = 0;
              let topY = h;
              let validPts = 0;
              for (const cid of bond.characterIds) {
                const pt = screenPos.get(cid);
                if (pt) {
                  centroidX += pt.x;
                  centroidY += pt.y;
                  topY = Math.min(topY, pt.y);
                  validPts += 1;
                }
              }
              if (validPts > 0) {
                centroidX /= validPts;
                centroidY /= validPts;
              }

              bond.edges.forEach(([aId, bId], eIdx) => {
                const pa = screenPos.get(aId);
                const pb = screenPos.get(bId);
                if (!pa || !pb) return;

                const bend = (bIdx % 2 === 0 ? 1 : -1) * (16 + eIdx * 7) * Math.min(1.4, cam.zoom + 0.4);
                const { cx, cy } = getArcControlPoint(pa.x, pa.y, pb.x, pb.y, bend);

                // Compute progressive lighting fraction [0..1] per edge
                let drawProgress = 1;
                if (isLighting) {
                  const edgeStart = eIdx * 360;
                  const edgeDur = 680;
                  const rawT = clamp((animElapsed - edgeStart) / edgeDur, 0, 1);
                  // Smooth cubic ease-out
                  drawProgress = 1 - Math.pow(1 - rawT, 3);
                  if (drawProgress <= 0.001) return;
                }

                ctx.save();
                ctx.globalAlpha = isHighlighted ? (isSelected || isLighting ? 1 : 0.82) : 0.16;

                // Soft celestial aura stroke
                ctx.strokeStyle = bond.color;
                ctx.lineWidth = isSelected || isLighting ? 6.5 : 4.2;
                ctx.globalAlpha *= 0.28;
                ctx.lineCap = 'round';
                ctx.beginPath();
                if (drawProgress >= 0.999) {
                  ctx.moveTo(pa.x, pa.y);
                  ctx.quadraticCurveTo(cx, cy, pb.x, pb.y);
                } else {
                  const steps = 20;
                  ctx.moveTo(pa.x, pa.y);
                  for (let s = 1; s <= steps; s++) {
                    const pt = quadPoint(pa.x, pa.y, cx, cy, pb.x, pb.y, (s / steps) * drawProgress);
                    ctx.lineTo(pt.x, pt.y);
                  }
                }
                ctx.stroke();

                // Crisp luminous starlight core thread
                ctx.globalAlpha = isHighlighted ? (isSelected || isLighting ? 0.96 : 0.78) : 0.18;
                ctx.strokeStyle = isSelected || isLighting ? '#fff2c4' : bond.color;
                ctx.lineWidth = isSelected || isLighting ? 2.1 : 1.35;
                ctx.stroke();

                // Traveling golden comet head during lighting animation OR gentle starlight pulse
                if (isLighting && drawProgress < 0.995) {
                  const tip = quadPoint(pa.x, pa.y, cx, cy, pb.x, pb.y, drawProgress);
                  const cg = ctx.createRadialGradient(tip.x, tip.y, 0.5, tip.x, tip.y, 14);
                  cg.addColorStop(0, 'rgba(255, 255, 245, 1)');
                  cg.addColorStop(0.35, 'rgba(255, 224, 134, 0.85)');
                  cg.addColorStop(1, 'rgba(255, 200, 90, 0)');
                  ctx.fillStyle = cg;
                  ctx.beginPath();
                  ctx.arc(tip.x, tip.y, 14, 0, Math.PI * 2);
                  ctx.fill();
                } else if (isLighting && drawProgress >= 0.995) {
                  // Arrival star resonance ripple on destination star!
                  const arrivalAge = (animElapsed - (eIdx * 360 + 680)) / 700;
                  if (arrivalAge >= 0 && arrivalAge <= 1) {
                    ctx.strokeStyle = `rgba(255, 232, 158, ${(1 - arrivalAge) * 0.9})`;
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.arc(pb.x, pb.y, 8 + arrivalAge * 28, 0, Math.PI * 2);
                    ctx.stroke();
                  }
                } else if (!st.reducedMotion && !st.lowPowerMode && isHighlighted) {
                  const pulseT = (timeSec * 0.28 + bIdx * 0.17 + eIdx * 0.31) % 1;
                  const pt = quadPoint(pa.x, pa.y, cx, cy, pb.x, pb.y, pulseT);
                  const pg = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, 6);
                  pg.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
                  pg.addColorStop(1, 'rgba(255, 224, 134, 0)');
                  ctx.fillStyle = pg;
                  ctx.beginPath();
                  ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.restore();
              });

              // Keep the active title above the stars while their links light up.
              if (validPts > 0 && (isSelected || isLighting || (!st.hasSelection && cam.zoom >= cam.baseZoom * 1.15))) {
                ctx.save();
                ctx.globalAlpha = isSelected || isLighting ? 0.98 : 0.82;
                ctx.font = '600 10.5px "Noto Serif SC", Georgia, serif';
                const labelText = `✦ ${bond.name}`;
                const tw = ctx.measureText(labelText).width;
                const pw = tw + 14;
                const ph = 20;
                const px = centroidX - pw / 2;
                const py = isSelected || isLighting ? Math.max(8, topY - 56) : centroidY - ph / 2;

                if (!canPlaceLabel(px, py, pw, ph) && !isSelected && !isLighting) {
                  ctx.restore();
                  continue;
                }

                ctx.fillStyle = isSelected || isLighting ? 'rgba(24, 20, 14, 0.92)' : 'rgba(13, 18, 30, 0.82)';
                ctx.strokeStyle = isSelected || isLighting ? '#f2c866' : `${bond.color}aa`;
                ctx.lineWidth = isSelected || isLighting ? 1.25 : 0.9;
                ctx.beginPath();
                ctx.roundRect(px, py, pw, ph, 10);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = isSelected || isLighting ? '#ffefc2' : '#e8dec6';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(labelText, centroidX, py + ph / 2 + 0.5);
                ctx.restore();
              }
            }

            // C. Collected Stars ONLY (Uncollected characters never appear!)
            // Draw lower-priority stars first so UR/EX & selected stars shine cleanly on top
            const drawOrder = [...st.ownedStarNodes].sort((a, b) => {
              const aSel = a.id === st.selectedCharId || a.id === st.hoveredCharId ? 1 : 0;
              const bSel = b.id === st.selectedCharId || b.id === st.hoveredCharId ? 1 : 0;
              if (aSel !== bSel) return aSel - bSel;
              return a.magnitude - b.magnitude;
            });

            for (const node of drawOrder) {
              const pt = screenPos.get(node.id);
              if (!pt) continue;
              // Cull far off-screen stars for fast rendering
              if (pt.x < -60 || pt.x > w + 60 || pt.y < -60 || pt.y > h + 60) continue;

              const char = CHARACTER_MAP[node.id];
              if (!char) continue;

              const isSelected = st.selectedCharId === node.id;
              const isHovered = st.hoveredCharId === node.id;
              const isHighlighted = !st.hasSelection || st.highlightedCharSet.has(node.id);
              const domainMatch = st.activeDomainFilter === 'all' || st.activeDomainFilter === node.domain;
              const palette = STAR_RARITY_COLOR[node.rarity];

              const twinkle =
                st.reducedMotion || st.lowPowerMode
                  ? 1
                  : 0.9 + 0.14 * Math.sin(timeSec * 1.9 + node.phase);
              const r = node.magnitude * clamp(Math.pow(cam.zoom / 0.5, 0.65), 0.5, 1.55) * (isSelected || isHovered ? 1.28 : 1);

              // Check star-birth bloom animation
              let birthScale = 1;
              let birthWave = -1;
              if (birthAnimRef.current?.starIds.has(node.id)) {
                const age = clamp((nowMs - birthAnimRef.current.startMs) / birthAnimRef.current.durationMs, 0, 1);
                birthScale = age < 0.3 ? 0.25 + (age / 0.3) * 1.35 : 1.6 - ((age - 0.3) / 0.7) * 0.6;
                birthWave = age;
              }

              ctx.save();
              ctx.globalAlpha = (isHighlighted && domainMatch) || isSelected || isHovered ? 1 : 0.24;

              // Outer celestial corona
              const coronaR = r * 3.8 * twinkle * birthScale;
              const cg = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, coronaR);
              cg.addColorStop(0, palette.core);
              cg.addColorStop(0.28, `${palette.halo}b8`);
              cg.addColorStop(0.62, `${palette.halo}28`);
              cg.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = cg;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, coronaR, 0, Math.PI * 2);
              ctx.fill();

              // Optical 4-point diffraction spikes for UR / EX / SSR / selected stars
              if (node.rarity === 'UR' || node.rarity === 'EX' || node.rarity === 'SSR' || isSelected || isHovered) {
                const spikeLen = r * (node.rarity === 'UR' || node.rarity === 'EX' ? 3.5 : 2.3) * twinkle * birthScale;
                ctx.strokeStyle = `${palette.core}cc`;
                ctx.lineWidth = node.rarity === 'UR' || node.rarity === 'EX' ? 1.15 : 0.85;
                ctx.beginPath();
                ctx.moveTo(pt.x - spikeLen, pt.y);
                ctx.lineTo(pt.x + spikeLen, pt.y);
                ctx.moveTo(pt.x, pt.y - spikeLen);
                ctx.lineTo(pt.x, pt.y + spikeLen);
                ctx.stroke();
              }

              // Crisp bright star core
              ctx.fillStyle = palette.core;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, Math.max(2.2, r * 0.56 * birthScale), 0, Math.PI * 2);
              ctx.fill();

              // Selection or partial-bond-clue compass ring
              if (isSelected || isHovered || (st.selectedBondId && st.highlightedCharSet.has(node.id))) {
                ctx.strokeStyle = isSelected ? '#ffdf85' : `${palette.halo}dd`;
                ctx.lineWidth = isSelected ? 1.8 : 1.2;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, r * 2.15 + 3, 0, Math.PI * 2);
                ctx.stroke();
              }

              // Star-birth expanding celestial shockwave ring
              if (birthWave >= 0 && birthWave < 1) {
                ctx.strokeStyle = `rgba(255, 232, 164, ${(1 - birthWave) * 0.92})`;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, r + birthWave * 38, 0, Math.PI * 2);
                ctx.stroke();
              }

              // Intelligent non-overlapping star nameplate
              const forceLabel =
                isSelected ||
                isHovered ||
                (st.hasSelection && st.highlightedCharSet.has(node.id)) ||
                st.ownedStarNodes.length <= 28;
              const eligibleLabel =
                forceLabel ||
                node.rarity === 'UR' ||
                node.rarity === 'EX' ||
                (node.rarity === 'SSR' && cam.zoom >= cam.baseZoom * 1.1) ||
                cam.zoom >= cam.baseZoom * 1.65;

              const compactOverview = w < 500 && cam.zoom <= cam.baseZoom * 1.1 && !forceLabel;
              if (!compactOverview && eligibleLabel && ((isHighlighted && domainMatch) || isSelected || isHovered)) {
                const name = getStarShortName(char);
                ctx.font =
                  isSelected || isHovered || node.rarity === 'UR' || node.rarity === 'EX'
                    ? '700 11.5px "Noto Serif SC", Georgia, serif'
                    : '500 10.5px "Noto Serif SC", Georgia, serif';
                const tw = ctx.measureText(name).width;
                const lx = pt.x - tw / 2;
                const ly = pt.y + r * 1.65 + 4;
                if (canPlaceLabel(lx, ly, tw, 13) || isSelected || isHovered) {
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'top';
                  ctx.fillStyle = 'rgba(7, 10, 18, 0.78)';
                  ctx.fillText(name, pt.x + 1, ly + 1);
                  ctx.fillStyle = isSelected || isHovered ? '#ffffff' : palette.label;
                  ctx.fillText(name, pt.x, ly);
                }
              }

              ctx.restore();
            }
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

  // Hit-testing helper on collected stars & completed bond arcs
  const hitTest = useCallback(
    (localX: number, localY: number, isTouch: boolean) => {
      const { width: w, height: h } = viewportSize;
      const cam = camRef.current;
      const starRadius = isTouch ? 24 : 16;

      let bestStar: StarNode3D | null = null;
      let bestStarDist = starRadius;
      for (const node of ownedStarNodes) {
        const pt = projectStar(node, w, h, cam);
        const d = Math.hypot(localX - pt.x, localY - pt.y);
        if (d < bestStarDist) {
          bestStarDist = d;
          bestStar = node;
        }
      }
      if (bestStar) return { kind: 'star' as const, id: bestStar.id };

      let bestBond: CharacterBondDefinition | null = null;
      let bestBondDist = isTouch ? 18 : 11;
      for (let bIdx = 0; bIdx < completedBonds.length; bIdx++) {
        const bond = completedBonds[bIdx];
        for (let eIdx = 0; eIdx < bond.edges.length; eIdx++) {
          const [aId, bId] = bond.edges[eIdx];
          const na = CONSTELLATION_NODES[aId];
          const nb = CONSTELLATION_NODES[bId];
          if (!na || !nb) continue;
          const pa = projectStar(na, w, h, cam);
          const pb = projectStar(nb, w, h, cam);
          const bend = (bIdx % 2 === 0 ? 1 : -1) * (16 + eIdx * 7) * Math.min(1.4, cam.zoom + 0.4);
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
    [completedBonds, ownedStarNodes, viewportSize],
  );

  // Pointer & pinch-zoom gesture handlers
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

    if (!g.dragging) {
      // Gentle 3D mouse parallax + hover star detection on desktop
      if (!reducedMotion && !lowPowerMode && e.pointerType !== 'touch') {
        camRef.current.ttiltX = clamp((x / Math.max(1, rect.width) - 0.5) * 2, -1, 1);
        camRef.current.ttiltY = clamp((y / Math.max(1, rect.height) - 0.5) * 2, -1, 1);
      }
      const hit = hitTest(x, y, false);
      const nextHover = hit?.kind === 'star' ? hit.id : null;
      setHoveredCharId((prev) => (prev === nextHover ? prev : nextHover));
      renderDirtyRef.current = true;
      return;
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
      const hit = hitTest(x, y, e.pointerType === 'touch');
      if (!hit) {
        setSelectedBondId(null);
        setSelectedCharId(null);
      } else if (hit.kind === 'star') {
        soundEngine.playClick();
        setSelectedCharId(hit.id);
        setSelectedBondId(null);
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
    renderDirtyRef.current = true;
  };

  // Non-passive wheel zoom listener directly attached to overlay canvas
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
      // Zoom smoothly around cursor world coordinate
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

  // Filtered sidebar bonds based on sidebarMode & category
  const visibleSidebarBonds = useMemo(() => {
    const baseList =
      sidebarMode === 'lit'
        ? completedBonds
        : sidebarMode === 'clues'
          ? explorationClueBonds
          : CHARACTER_BONDS;
    return baseList.filter(
      (b) => bondCategoryFilter === 'all' || b.category === bondCategoryFilter,
    );
  }, [bondCategoryFilter, completedBonds, explorationClueBonds, sidebarMode]);

  return (
    <div
      data-testid="bond-constellation-graph"
      className="rounded-[22px] bg-[#fbf9f4] border border-[#dad0bc] shadow-[0_16px_42px_rgba(44,34,18,0.1)] overflow-hidden"
    >
      {/* Observatory Header & Domain Star-Cluster Quick Navigator */}
      <div className="px-4 sm:px-5 py-4 bg-[#f4efe4] border-b border-[#e2d8c5] flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1e1913] tracking-[0.02em]">
              文明羁绊星图
            </h2>
            <p className="text-xs text-[#6a5d4a] mt-0.5">
              已点亮 <strong className="tabular-nums text-[#2c2216]">{ownedStarNodes.length}</strong> / {CHARACTER_CATALOG.length} 颗文明星辰 · 完成{' '}
              <strong className="tabular-nums text-[#8f6012]">{completedBonds.length}</strong> / {CHARACTER_BONDS.length} 组星穹连线
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="btn-constellation-low-power"
              aria-pressed={lowPowerMode}
              onClick={() => {
                soundEngine.playClick();
                setLowPowerMode((v) => !v);
              }}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-colors cursor-pointer ${
                lowPowerMode
                  ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15]'
                  : 'bg-[#fbf9f4] text-[#5c5040] border-[#d8ccb5] hover:border-[#b58b35]'
              }`}
              title="切换星空着色器或低功耗静态星图模式"
            >
              <Zap size={12} aria-hidden="true" />
              <span>{lowPowerMode ? '轻量星空：开' : '星云着色：标准'}</span>
            </button>

            <button
              type="button"
              onClick={() => focusCluster('all')}
              className="inline-flex items-center gap-1 rounded-full bg-[#fbf9f4] hover:bg-[#ece4d3] border border-[#d6cab2] px-3 py-1.5 text-[11px] font-semibold text-[#4a4033] cursor-pointer"
            >
              <LocateFixed size={12} aria-hidden="true" />
              <span>重置视角</span>
            </button>
          </div>
        </div>

        {/* Five Domain Star Cluster Quick-Jump Strip */}
        <div role="group" aria-label="领域星团定位" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="cluster-jump-all"
            aria-pressed={activeDomainFilter === 'all'}
            onClick={() => focusCluster('all')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold border transition-all cursor-pointer ${
              activeDomainFilter === 'all'
                ? 'bg-[#1f1a14] text-[#fff6e2] border-[#1f1a14]'
                : 'bg-[#fbf9f4] text-[#5e5446] border-[#dcd1bc] hover:border-[#b8861e]'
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
                    ? 'bg-[#161e2e] text-[#fff8e6] border-[#42557a]'
                    : 'bg-[#fbf9f4] text-[#4f4437] border-[#dcd1bc] hover:border-[#b58b35]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: cluster.color }}
                />
                <span>{cluster.label}</span>
                <span className="font-mono-archival text-[10px] tabular-nums opacity-75">
                  {ownedCount}/{totalCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Observatory Sky Canvas (8 cols) + Dossier & Exploration Hints Sidebar (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Progressive WebGL + 2D Observatory Sky */}
        <div className="lg:col-span-8 relative border-b lg:border-b-0 lg:border-r border-[#dfd5c1] bg-[#090d16]">
          <div
            ref={viewportRef}
            data-testid="constellation-viewport"
            className="relative w-full h-[420px] sm:h-[520px] lg:h-[600px] overflow-hidden select-none touch-none"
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
              aria-label={`文明羁绊星图：当前已点亮 ${ownedStarNodes.length} 颗人物星辰，完成 ${completedBonds.length} 组羁绊连线。拖拽平移，滚轮或双指缩放，点击星辰或连线查看详情。`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={handlePointerLeave}
              className={`absolute inset-0 w-full h-full block ${
                hoveredCharId ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
              }`}
            />

            {/* Floating Observatory Status & Active Animation Banner */}
            <div className="pointer-events-none absolute left-3 top-3 right-14 z-10 flex flex-wrap items-center gap-2">
              {lightingBondName && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1a150e]/88 border border-[#e6be62]/70 px-3 py-1 text-xs font-bold text-[#ffebb3] backdrop-blur-sm"
                >
                  <Sparkles size={13} aria-hidden="true" />
                  <span>正在点亮羁绊 · {lightingBondName}</span>
                </span>
              )}
              {newStarsBannerCount > 0 && !lightingBondName && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#101829]/88 border border-[#84b8f2]/60 px-3 py-1 text-xs font-bold text-[#d8ecff] backdrop-blur-sm"
                >
                  <Sparkles size={13} aria-hidden="true" />
                  <span>新星初生 · {newStarsBannerCount} 颗星辰入轨</span>
                </span>
              )}
              {hoveredCharId && CHARACTER_MAP[hoveredCharId] && (
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#0d1322]/85 border border-white/18 px-3 py-1 text-[11px] font-semibold text-[#f5ecd9] backdrop-blur-sm">
                  <span>{CHARACTER_MAP[hoveredCharId].name}</span>
                  <span className="font-mono-archival text-[10px] text-[#f2ca6b]">
                    {CHARACTER_MAP[hoveredCharId].rarity}
                  </span>
                </span>
              )}
            </div>

            {/* Empty Sky Poetic Invitation (only if 0 stars owned) */}
            {ownedStarNodes.length === 0 && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6 text-center">
                <div className="max-w-xs rounded-2xl border border-white/15 bg-[#0c1220]/82 px-5 py-4 text-[#e8dec8] backdrop-blur-sm">
                  <p className="text-sm font-bold">星穹尚待观测</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#b9c4d8]">
                    前往抽卡桌台收录你的第一位历史人物，对应领域星团将为你点亮第一颗星辰。
                  </p>
                </div>
              </div>
            )}

            {/* Touch-friendly Zoom & Recenter HUD (Bottom-Right) */}
            <div className="absolute right-3 bottom-3 z-20 flex flex-col gap-1.5">
              <button
                type="button"
                aria-label="放大星图"
                onClick={() => stepZoom(1.25)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#101726]/86 text-[#f5edd8] hover:bg-[#1e2940] cursor-pointer backdrop-blur-sm"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="缩小星图"
                onClick={() => stepZoom(0.8)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#101726]/86 text-[#f5edd8] hover:bg-[#1e2940] cursor-pointer backdrop-blur-sm"
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="恢复全景"
                onClick={() => fitPanorama(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#101726]/86 font-mono-archival text-[10px] font-bold text-[#ffebb3] hover:bg-[#1e2940] cursor-pointer backdrop-blur-sm"
                title="恢复全景视野"
              >
                {zoomDisplay}%
              </button>
            </div>

            {/* Quiet Bottom-Left Observatory Guide */}
            <div className="pointer-events-none absolute left-3 bottom-3 z-10 hidden sm:flex items-center gap-3 rounded-full border border-white/14 bg-[#0b101d]/78 px-3 py-1 text-[10.5px] text-[#c2cde0] backdrop-blur-sm">
              <span>仅呈现已收藏星辰与已完成连线</span>
              <span className="opacity-45">|</span>
              <span>拖拽平移 · 滚轮缩放 · 点击星辰检视</span>
            </div>
          </div>

          {/* Mobile Quick Action Strip below canvas */}
          {(selectedChar || selectedBond) && (
            <div className="flex items-center justify-between gap-2 bg-[#131a2a] px-4 py-2 text-xs text-[#ece2cc] lg:hidden">
              <span className="truncate">
                当前聚焦：<strong>{(selectedBond ?? selectedChar)?.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => inspectorRef.current?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' })}
                className="shrink-0 rounded-full border border-[#e3be66]/60 px-3 py-1 text-[11px] font-bold text-[#ffebb3] cursor-pointer"
              >
                查看档案
              </button>
            </div>
          )}
        </div>

        {/* Right: Observatory Dossier, Bond Details & Exploration Clues */}
        <div
          ref={inspectorRef}
          className="lg:col-span-4 scroll-mt-20 p-5 bg-[#fbf9f4] flex flex-col justify-between min-h-[420px]"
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
                  {unlockedBondIds.has(selectedBond.id) ? '✦ 羁绊已点亮' : '探索中'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#1f1912] mt-2">{selectedBond.name}</h3>
              <div className="font-mono-archival text-[10px] tracking-[0.16em] text-[#8a7657] mt-0.5">
                {selectedBond.englishName}
              </div>

              <p className="mt-3 text-[13px] text-[#4c4235] leading-relaxed bg-[#f5f0e5] rounded-xl p-3.5 border border-[#e5dcc9]">
                {unlockedBondIds.has(selectedBond.id)
                  ? selectedBond.lore
                  : `集齐全部 ${selectedBond.characterIds.length} 位连线星辰后，将在文明星穹中点亮此组星链并解锁完整典故。`}
              </p>

              {/* Replay Constellation Lighting Button for Completed Bonds */}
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

              {/* Connected Members (Collected with portrait + Uncollected as subtle exploration clue!) */}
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
                          <img
                            src={c.portraitUrl}
                            alt={c.name}
                            className="w-9 h-9 rounded-full object-cover object-top border-2 shrink-0"
                            style={{ borderColor: rMeta.color }}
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

              {/* Bond Reward Box */}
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
                <img
                  src={selectedChar.portraitUrl}
                  alt={selectedChar.name}
                  className="w-14 h-14 rounded-full object-cover object-top border-2 shrink-0"
                  style={{ borderColor: RARITY_DISPLAY_META[selectedChar.rarity].color }}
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
                    <span className="text-[10.5px] text-[#7c6d56]">
                      {DOMAIN_LABELS[selectedChar.domain]}
                    </span>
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
                          <span
                            className={`shrink-0 text-[10.5px] font-bold ${
                              unlocked ? 'text-[#9e690c]' : 'text-[#7d6f5b]'
                            }`}
                          >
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
                <h3 className="text-base font-bold text-[#1f1912]">观测台羁绊日志</h3>
                <p className="text-xs text-[#6e6250] mt-1 leading-relaxed">
                  点亮已收星辰之间的历史星链，或循「探索线索」寻找尚未入轨的同行者。
                </p>

                {/* Sidebar Mode Switcher: Lit / Exploration Clues / All */}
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
                        sidebarMode === item.id
                          ? 'bg-[#1f1a14] text-[#fff6e2]'
                          : 'text-[#5e5242] hover:text-[#1f1912]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Category Filter Pills */}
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

                {/* Bond List */}
                <div className="mt-3 space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {visibleSidebarBonds.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#dfd6c4] bg-[#faf7f0] p-4 text-center text-xs text-[#7a6d5a]">
                      {sidebarMode === 'lit'
                        ? '该分类下暂未点亮完整羁绊，可切换「探索线索」查看即将成型的星链。'
                        : '当前分类暂无条目。'}
                    </p>
                  ) : (
                    visibleSidebarBonds.map((b) => {
                      const unlocked = unlockedBondIds.has(b.id);
                      const claimed = claimedBondIds.includes(b.id);
                      const ownedMembers = b.characterIds.filter((id) => ownedIdSet.has(id));
                      const missingCount = b.characterIds.length - ownedMembers.length;
                      return (
                        <div
                          key={b.id}
                          data-testid={`bond-chip-${b.id}`}
                          onClick={() => focusBond(b, false)}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            unlocked && !claimed
                              ? 'bg-[#fff7dc] border-[#ddb34e] shadow-xs'
                              : unlocked
                                ? 'bg-[#f7f2e7] border-[#dfd3bc] hover:border-[#b88b34]'
                                : 'bg-[#faf7f0]/80 border-[#e8e0cf] hover:border-[#cbbca0]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: unlocked ? b.color : '#bfb39c' }}
                              />
                              <span className="text-xs font-bold text-[#1f1912] truncate">{b.name}</span>
                              <span className="font-mono-archival text-[10px] tabular-nums text-[#7a6f5e]">
                                {ownedMembers.length}/{b.characterIds.length}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-[#7a6d5a] truncate mt-0.5">
                              {unlocked
                                ? b.characterIds.map((id) => CHARACTER_MAP[id]?.name).join(' · ')
                                : ownedMembers.length > 0
                                  ? `已观测 ${ownedMembers.map((id) => CHARACTER_MAP[id]?.name).join('、')} · 尚缺 ${missingCount} 位`
                                  : `需收录 ${b.characterIds.length} 位关联星辰`}
                            </div>
                          </div>

                          {unlocked && !claimed ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onClaimBond(b.id);
                              }}
                              className="shrink-0 px-2.5 py-1 rounded-full bg-[#1f1a14] text-[#ffefc2] text-[10.5px] font-bold cursor-pointer"
                            >
                              领取
                            </button>
                          ) : unlocked ? (
                            <span className="shrink-0 text-[10.5px] font-bold text-[#2b7350]">✓ 已领</span>
                          ) : (
                            <span className="shrink-0 text-[10.5px] text-[#8c7f6c]">线索</span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Accessible Quick Jump for Keyboard Users */}
          <div className="mt-4 pt-3 border-t border-[#e8e0cf] text-[10.5px] text-[#8a7e6c] flex items-center justify-between gap-2">
            <span>稳定星团坐标 · 渐进点亮</span>
            <span className="font-mono-archival tabular-nums">
              {ownedStarNodes.length}/{CHARACTER_CATALOG.length} 星辰
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
