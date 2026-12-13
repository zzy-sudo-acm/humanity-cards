import {
  CHARACTER_MAP,
  type CharacterBondDefinition,
} from '../data/charactersCatalog';
import type { CharacterCardDefinition, CharacterRarity } from '../data/charactersSchema';
import { getArcControlPoint, quadPoint } from './constellationCurves';
import {
  DOMAIN_CLUSTERS,
  DOMAIN_CLUSTER_LIST,
  EPOCH_RINGS,
  type ConstellationDomain,
  type ConstellationEpoch,
  type StarNode3D,
} from './constellationLayout';

export interface StardustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bornMs: number;
  lifeMs: number;
  size: number;
  hue: string;
}

export interface SonarRipple {
  wx: number;
  wy: number;
  bornMs: number;
  durationMs: number;
}

export interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bornMs: number;
  durationMs: number;
  len: number;
}

export interface ConstellationRenderState {
  allStarNodes: StarNode3D[];
  ownedStarNodes: StarNode3D[];
  ownedIdSet: Set<string>;
  completedBonds: CharacterBondDefinition[];
  clueBonds: CharacterBondDefinition[];
  clueMysteryIds: Set<string>;
  selectedBondId: string | null;
  selectedCharId: string | null;
  hoveredCharId: string | null;
  highlightedCharSet: Set<string>;
  highlightedBondSet: Set<string>;
  hasSelection: boolean;
  activeDomainFilter: 'all' | ConstellationDomain;
  activeEpochFilter: 'all' | ConstellationEpoch;
  showUnchartedMist: boolean;
  domainOwnedCounts: Record<ConstellationDomain, number>;
  domainTotals: Record<ConstellationDomain, number>;
  reducedMotion: boolean;
  lowPowerMode: boolean;
  webglReady: boolean;
}

export interface ConstellationCameraState {
  x: number;
  y: number;
  zoom: number;
  baseZoom: number;
  tiltX: number;
  tiltY: number;
  orreryBlend: number;
}

const STAR_RARITY_COLOR: Record<CharacterRarity, { core: string; halo: string; label: string; ring: string }> = {
  EX: { core: '#eafffc', halo: '#5df5d8', label: '#a8fff2', ring: '#5df5d8' },
  UR: { core: '#fffaf0', halo: '#f7ca59', label: '#ffefc2', ring: '#f7d270' },
  SSR: { core: '#fff6de', halo: '#eab54a', label: '#fae2a2', ring: '#eab84e' },
  SR: { core: '#f6f0ff', halo: '#b894f6', label: '#e2d4ff', ring: '#c6a8fc' },
  R: { core: '#edf7ff', halo: '#72c0ed', label: '#cce9fc', ring: '#88cdf2' },
  N: { core: '#faf4ea', halo: '#d4c3a3', label: '#eae0cc', ring: '#d8c9ac' },
};

const DOMAIN_GLYPHS: Record<ConstellationDomain, string> = {
  math: 'π',
  science: '◎',
  arts: '❦',
  history: '◈',
  anomaly: '⚡',
};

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

export function getStarShortName(char: CharacterCardDefinition): string {
  if (GRAPH_SHORT_NAME_OVERRIDES[char.id]) return GRAPH_SHORT_NAME_OVERRIDES[char.id];
  if (char.name.length <= 4) return char.name;
  return char.name.includes('·') ? (char.name.split('·').pop() ?? char.name) : char.name;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Smoothly interpolated world position between Cluster Atlas (0) and Chronological Epoch Orrery (1) */
export function getStarWorldPos(node: StarNode3D, orreryBlend: number): { wx: number; wy: number } {
  if (orreryBlend <= 0.001) return { wx: node.x, wy: node.y };
  if (orreryBlend >= 0.999) return { wx: node.tx, wy: node.ty };
  const t = orreryBlend * orreryBlend * (3 - 2 * orreryBlend);
  return {
    wx: node.x + (node.tx - node.x) * t,
    wy: node.y + (node.ty - node.y) * t,
  };
}

export function projectStarNode(
  node: StarNode3D,
  w: number,
  h: number,
  cam: ConstellationCameraState,
  parallaxEnabled: boolean,
): { x: number; y: number } {
  const { wx, wy } = getStarWorldPos(node, cam.orreryBlend);
  const p = parallaxEnabled ? 1 : 0;
  return {
    x: w / 2 + (wx - cam.x) * cam.zoom + cam.tiltX * node.z * 18 * p,
    y: h / 2 + (wy - cam.y) * cam.zoom + cam.tiltY * node.z * 14 * p,
  };
}

// ============================================================================
// GPU-Friendly ImageBitmap Glow Sprites & Circular Medallions (Zero Canvas Sync)
// ============================================================================

type BitmapEntry = ImageBitmap | 'pending' | 'unsupported';
const glowBitmaps = new Map<string, BitmapEntry>();
let scratchSpriteCanvas: HTMLCanvasElement | null = null;
let scratchSpriteCtx: CanvasRenderingContext2D | null = null;

function getGlowBitmap(
  key: string,
  size: number,
  innerRatio: number,
  stops: [number, string][],
  onReady?: () => void,
): ImageBitmap | null {
  const cached = glowBitmaps.get(key);
  if (cached === 'pending' || cached === 'unsupported') return null;
  if (cached) return cached;
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') {
    glowBitmaps.set(key, 'unsupported');
    return null;
  }
  if (!scratchSpriteCanvas) {
    scratchSpriteCanvas = document.createElement('canvas');
  }
  if (scratchSpriteCanvas.width !== size || scratchSpriteCanvas.height !== size) {
    scratchSpriteCanvas.width = size;
    scratchSpriteCanvas.height = size;
    scratchSpriteCtx = scratchSpriteCanvas.getContext('2d');
  }
  const gctx = scratchSpriteCtx;
  if (!gctx) {
    glowBitmaps.set(key, 'unsupported');
    return null;
  }
  gctx.clearRect(0, 0, size, size);
  const half = size * 0.5;
  const grad = gctx.createRadialGradient(half, half, half * innerRatio, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);
  glowBitmaps.set(key, 'pending');
  createImageBitmap(scratchSpriteCanvas)
    .then((bmp) => {
      glowBitmaps.set(key, bmp);
      onReady?.();
    })
    .catch(() => {
      glowBitmaps.set(key, 'unsupported');
    });
  return null;
}

function drawCoronaGlow(
  ctx: CanvasRenderingContext2D,
  rarity: CharacterRarity,
  x: number,
  y: number,
  medalR: number,
  coronaR: number,
  showMedallion: boolean,
  onReady: () => void,
): void {
  const key = showMedallion ? `corona-m-${rarity}` : `corona-s-${rarity}`;
  const innerRatio = showMedallion ? 0.122 : 0.077;
  const halo = STAR_RARITY_COLOR[rarity].halo;
  const bmp = getGlowBitmap(
    key,
    64,
    innerRatio,
    [
      [0, `${halo}cc`],
      [0.45, `${halo}36`],
      [1, 'rgba(0,0,0,0)'],
    ],
    onReady,
  );
  if (bmp) {
    ctx.drawImage(bmp, x - coronaR, y - coronaR, coronaR * 2, coronaR * 2);
  } else {
    const cg = ctx.createRadialGradient(x, y, medalR * 0.3, x, y, coronaR);
    cg.addColorStop(0, `${halo}cc`);
    cg.addColorStop(0.45, `${halo}36`);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, coronaR, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMistGlow(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  glowR: number,
  onReady: () => void,
): void {
  const bmp = getGlowBitmap(
    `mist-${color}`,
    32,
    0.08,
    [
      [0, color],
      [1, 'rgba(0,0,0,0)'],
    ],
    onReady,
  );
  if (bmp) {
    ctx.drawImage(bmp, x - glowR, y - glowR, glowR * 2, glowR * 2);
  } else {
    const mg = ctx.createRadialGradient(x, y, 0.4, x, y, glowR);
    mg.addColorStop(0, color);
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(x, y, glowR, 0, Math.PI * 2);
    ctx.fill();
  }
}

function getCometBitmap(onReady: () => void): ImageBitmap | null {
  return getGlowBitmap(
    'bond-comet',
    64,
    0.03,
    [
      [0, 'rgba(255, 255, 248, 1)'],
      [0.35, 'rgba(255, 224, 134, 0.9)'],
      [1, 'rgba(255, 200, 90, 0)'],
    ],
    onReady,
  );
}

function getPulseBitmap(onReady: () => void): ImageBitmap | null {
  return getGlowBitmap(
    'bond-pulse',
    32,
    0.07,
    [
      [0, 'rgba(255, 252, 232, 0.96)'],
      [1, 'rgba(255, 224, 134, 0)'],
    ],
    onReady,
  );
}

// Single-scratch-canvas pre-baked circular medallion ImageBitmap cache
const MEDALLION_SIZE = 112;
const MAX_BAKES_PER_FRAME = 10;
let medallionScratchCanvas: HTMLCanvasElement | null = null;
let medallionScratchCtx: CanvasRenderingContext2D | null = null;

type PortraitEntry =
  | { state: 'loading' }
  | { state: 'error' }
  | { state: 'decoded'; img: HTMLImageElement }
  | { state: 'baking'; img: HTMLImageElement }
  | { state: 'ready'; bmp: ImageBitmap };

const portraitCache = new Map<string, PortraitEntry>();

function queueCircularMedallionBake(
  url: string,
  img: HTMLImageElement,
  onReady: () => void,
): void {
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') return;
  if (!medallionScratchCanvas) {
    medallionScratchCanvas = document.createElement('canvas');
    medallionScratchCanvas.width = MEDALLION_SIZE;
    medallionScratchCanvas.height = MEDALLION_SIZE;
    medallionScratchCtx = medallionScratchCanvas.getContext('2d');
  }
  const mctx = medallionScratchCtx;
  if (!mctx || img.naturalWidth <= 0 || img.naturalHeight <= 0) return;

  const half = MEDALLION_SIZE * 0.5;
  mctx.clearRect(0, 0, MEDALLION_SIZE, MEDALLION_SIZE);
  mctx.save();
  mctx.beginPath();
  mctx.arc(half, half, half, 0, Math.PI * 2);
  mctx.fillStyle = '#181410';
  mctx.fill();
  mctx.clip();
  const scale = Math.max(MEDALLION_SIZE / img.naturalWidth, MEDALLION_SIZE / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  mctx.drawImage(img, half - dw / 2, half - dh * 0.38, dw, dh);
  mctx.restore();

  portraitCache.set(url, { state: 'baking', img });
  createImageBitmap(medallionScratchCanvas)
    .then((bmp) => {
      portraitCache.set(url, { state: 'ready', bmp });
      onReady();
    })
    .catch(() => {
      portraitCache.set(url, { state: 'decoded', img });
    });
}

function getCachedPortraitBitmap(
  url: string,
  onReady: () => void,
  bakeBudget: { remaining: number; needsMore: boolean },
): ImageBitmap | null {
  const entry = portraitCache.get(url);
  if (entry) {
    if (entry.state === 'ready') return entry.bmp;
    if (entry.state === 'decoded') {
      if (bakeBudget.remaining > 0) {
        bakeBudget.remaining -= 1;
        queueCircularMedallionBake(url, entry.img, onReady);
      } else {
        bakeBudget.needsMore = true;
      }
      return null;
    }
    return null;
  }
  if (typeof Image === 'undefined') return null;
  portraitCache.set(url, { state: 'loading' });
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    portraitCache.set(url, { state: 'decoded', img });
    onReady();
  };
  img.onerror = () => {
    portraitCache.set(url, { state: 'error' });
  };
  img.src = url;
  return null;
}

// Cached text width lookup
const textWidthCache = new Map<string, number>();

function measureCachedText(ctx: CanvasRenderingContext2D, font: string, text: string): number {
  ctx.font = font;
  const key = `${font}\0${text}`;
  const cached = textWidthCache.get(key);
  if (cached !== undefined) return cached;
  const width = ctx.measureText(text).width;
  if (textWidthCache.size < 1024) {
    textWidthCache.set(key, width);
  }
  return width;
}

// Persistent zero-allocation frame geometry buffers shared across Static Backdrop / Dynamic / Static Stars passes
export interface ConstellationFrameBuffers {
  nodeIndexMap: Map<string, number>;
  allNodesRef: StarNode3D[] | null;
  screenX: Float32Array;
  screenY: Float32Array;
  worldX: Float32Array;
  worldY: Float32Array;
  placedBoxes: Float32Array;
  backdropPlacedCount: number;
  totalPlacedCount: number;
}

const MAX_PLACED_LABELS = 256;

export function createConstellationFrameBuffers(): ConstellationFrameBuffers {
  return {
    nodeIndexMap: new Map<string, number>(),
    allNodesRef: null,
    screenX: new Float32Array(0),
    screenY: new Float32Array(0),
    worldX: new Float32Array(0),
    worldY: new Float32Array(0),
    placedBoxes: new Float32Array(MAX_PLACED_LABELS * 4),
    backdropPlacedCount: 0,
    totalPlacedCount: 0,
  };
}

function canPlaceLabel(
  buf: ConstellationFrameBuffers,
  x: number,
  y: number,
  lw: number,
  lh: number,
  w: number,
  h: number,
): boolean {
  if (x < 4 || y < 4 || x + lw > w - 4 || y + lh > h - 4) return false;
  const boxes = buf.placedBoxes;
  const count = buf.totalPlacedCount;
  for (let i = 0; i < count; i++) {
    const base = i * 4;
    const bx = boxes[base];
    const by = boxes[base + 1];
    const bw = boxes[base + 2];
    const bh = boxes[base + 3];
    if (x < bx + bw + 4 && x + lw + 4 > bx && y < by + bh + 2 && y + lh + 2 > by) {
      return false;
    }
  }
  if (count < MAX_PLACED_LABELS) {
    const base = count * 4;
    boxes[base] = x;
    boxes[base + 1] = y;
    boxes[base + 2] = lw;
    boxes[base + 3] = lh;
    buf.totalPlacedCount = count + 1;
  }
  return true;
}

/** Pre-project all stars once per camera/viewport update into reusable typed arrays */
export function updateProjectedStars(
  buf: ConstellationFrameBuffers,
  allNodes: StarNode3D[],
  w: number,
  h: number,
  cam: ConstellationCameraState,
  parallaxEnabled: boolean,
): void {
  const count = allNodes.length;
  if (buf.allNodesRef !== allNodes || buf.screenX.length < count) {
    buf.allNodesRef = allNodes;
    buf.nodeIndexMap.clear();
    buf.screenX = new Float32Array(count);
    buf.screenY = new Float32Array(count);
    buf.worldX = new Float32Array(count);
    buf.worldY = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      buf.nodeIndexMap.set(allNodes[i].id, i);
    }
  }
  const blend = cam.orreryBlend;
  const smoothBlend =
    blend <= 0.001 ? 0 : blend >= 0.999 ? 1 : blend * blend * (3 - 2 * blend);
  const halfW = w * 0.5;
  const halfH = h * 0.5;
  const pTiltX = parallaxEnabled ? cam.tiltX * 18 : 0;
  const pTiltY = parallaxEnabled ? cam.tiltY * 14 : 0;

  for (let i = 0; i < count; i++) {
    const node = allNodes[i];
    const wx = smoothBlend === 0 ? node.x : smoothBlend === 1 ? node.tx : node.x + (node.tx - node.x) * smoothBlend;
    const wy = smoothBlend === 0 ? node.y : smoothBlend === 1 ? node.ty : node.y + (node.ty - node.y) * smoothBlend;
    buf.worldX[i] = wx;
    buf.worldY[i] = wy;
    buf.screenX[i] = halfW + (wx - cam.x) * cam.zoom + pTiltX * node.z;
    buf.screenY[i] = halfH + (wy - cam.y) * cam.zoom + pTiltY * node.z;
  }
}

// Cache magnitude-sorted owned stars per ownedStarNodes array identity
const sortedOwnedCache = new WeakMap<StarNode3D[], StarNode3D[]>();

function getSortedOwnedStars(ownedStarNodes: StarNode3D[]): StarNode3D[] {
  let sorted = sortedOwnedCache.get(ownedStarNodes);
  if (!sorted) {
    sorted = [...ownedStarNodes].sort((a, b) => a.magnitude - b.magnitude);
    sortedOwnedCache.set(ownedStarNodes, sorted);
  }
  return sorted;
}

// Cached 2D fallback sky gradient per viewport dimensions
let cachedSkyCtx: CanvasRenderingContext2D | null = null;
let cachedSkyW = 0;
let cachedSkyH = 0;
let cachedSkyGrad: CanvasGradient | null = null;

function getFallbackSkyGradient(ctx: CanvasRenderingContext2D, w: number, h: number): CanvasGradient {
  if (cachedSkyCtx === ctx && cachedSkyW === w && cachedSkyH === h && cachedSkyGrad) {
    return cachedSkyGrad;
  }
  const skyGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 24, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
  skyGrad.addColorStop(0, '#13203b');
  skyGrad.addColorStop(0.58, '#0b1224');
  skyGrad.addColorStop(1, '#060914');
  cachedSkyCtx = ctx;
  cachedSkyW = w;
  cachedSkyH = h;
  cachedSkyGrad = skyGrad;
  return skyGrad;
}

const FONT_CLUSTER_PILL = '600 11px "Noto Serif SC", Georgia, serif';
const FONT_EPOCH_PILL = '600 10px "Noto Serif SC", Georgia, serif';
const FONT_BOND_PILL = '700 11px "Noto Serif SC", Georgia, serif';
const FONT_STAR_MAJOR = '700 11.5px "Noto Serif SC", Georgia, serif';
const FONT_STAR_MINOR = '600 10.5px "Noto Serif SC", Georgia, serif';
const FONT_CLUE_Q = '700 9px "Cinzel", serif';
const EMPTY_DASH: number[] = [];
const CLUE_RING_DASH = [2.5, 3];
const CLUE_EDGE_DASH = [4, 6];
const UR_ORBIT_DASH = [3, 4];

/**
 * LAYER 1 (STATIC BACKDROP — repainted ONLY when camera or scene state changes!):
 * 2D fallback sky, astrolabe rings & rose, domain cluster dials & plaques,
 * epoch orrery rings & plaques, clue arcs, and static completed bond bridges + bond pills.
 */
export function drawConstellationStaticBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cam: ConstellationCameraState,
  st: ConstellationRenderState,
  buf: ConstellationFrameBuffers,
  lightingBondId: string | null,
): void {
  buf.totalPlacedCount = 0;
  const blend = cam.orreryBlend;
  const halfW = w * 0.5;
  const halfH = h * 0.5;

  // 0. 2D Fallback Deep Lapis Sky when WebGL is off
  if (st.lowPowerMode || !st.webglReady) {
    ctx.fillStyle = getFallbackSkyGradient(ctx, w, h);
    ctx.fillRect(0, 0, w, h);

    if (blend < 0.95) {
      for (const cluster of DOMAIN_CLUSTER_LIST) {
        const cx = halfW + (cluster.cx - cam.x) * cam.zoom;
        const cy = halfH + (cluster.cy - cam.y) * cam.zoom;
        const rx = Math.max(24, cluster.radius * 1.25 * cam.zoom);
        if (cx + rx < 0 || cx - rx > w || cy + rx < 0 || cy - rx > h) continue;
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
        const [r, gr, b] = cluster.rgb.map((v) => Math.round(v * 255));
        g.addColorStop(0, `rgba(${r}, ${gr}, ${b}, ${(0.24 * (1 - blend)).toFixed(3)})`);
        g.addColorStop(0.6, `rgba(${r}, ${gr}, ${b}, ${(0.06 * (1 - blend)).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rx, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 2. Renaissance Engraved Brass Armillary Circles & Central Compass Rose
  const ox = halfW + (0 - cam.x) * cam.zoom;
  const oy = halfH + (0 - cam.y) * cam.zoom;
  const outerR = 640 * cam.zoom;

  ctx.save();
  ctx.strokeStyle = 'rgba(232, 198, 126, 0.16)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(ox, oy, outerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(232, 198, 126, 0.09)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(ox, oy, outerR - 10 * cam.zoom, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(ox, oy);
  ctx.strokeStyle = 'rgba(236, 202, 128, 0.12)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-720 * cam.zoom, 0);
  ctx.lineTo(720 * cam.zoom, 0);
  ctx.moveTo(0, -490 * cam.zoom);
  ctx.lineTo(0, 490 * cam.zoom);
  ctx.stroke();

  const roseR = Math.max(10, 26 * cam.zoom);
  ctx.strokeStyle = 'rgba(244, 210, 132, 0.24)';
  ctx.beginPath();
  ctx.arc(0, 0, roseR, 0, Math.PI * 2);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? roseR * 1.35 : roseR * 0.8;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
  }
  ctx.stroke();
  ctx.restore();

  // 2A. Cluster Atlas Domain Astrolabe Dials
  if (blend < 0.98) {
    const clusterAlpha = 1 - blend;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const cluster of DOMAIN_CLUSTER_LIST) {
      const cx = halfW + (cluster.cx - cam.x) * cam.zoom;
      const cy = halfH + (cluster.cy - cam.y) * cam.zoom;
      const rx = Math.max(14, cluster.radius * 1.12 * cam.zoom);
      const ry = Math.max(12, cluster.radius * 0.86 * cam.zoom);
      if (cx + rx + 80 < 0 || cx - rx - 80 > w || cy + ry + 50 < 0 || cy - ry - 50 > h) continue;

      const isClusterActive = st.activeDomainFilter === 'all' || st.activeDomainFilter === cluster.id;
      const ownedInDomain = st.domainOwnedCounts[cluster.id];
      const totalInDomain = st.domainTotals[cluster.id];

      ctx.globalAlpha = clusterAlpha * (isClusterActive ? 1 : 0.22);

      ctx.strokeStyle = `${cluster.color}42`;
      ctx.lineWidth = st.activeDomainFilter === cluster.id ? 1.5 : 0.95;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `${cluster.color}1e`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `${cluster.color}88`;
      ctx.beginPath();
      ctx.moveTo(cx + rx + 2, cy);
      ctx.arc(cx + rx, cy, 2, 0, Math.PI * 2);
      ctx.moveTo(cx - rx + 2, cy);
      ctx.arc(cx - rx, cy, 2, 0, Math.PI * 2);
      ctx.moveTo(cx + 2, cy + ry);
      ctx.arc(cx, cy + ry, 2, 0, Math.PI * 2);
      ctx.moveTo(cx + 2, cy - ry);
      ctx.arc(cx, cy - ry, 2, 0, Math.PI * 2);
      ctx.fill();

      if (rx > 46) {
        ctx.font = `600 ${Math.round(clamp(rx * 0.34, 22, 54))}px "Cinzel", Georgia, serif`;
        ctx.fillStyle = `${cluster.color}14`;
        ctx.fillText(DOMAIN_GLYPHS[cluster.id], cx, cy);
      }

      const labelY = w < 500 && cluster.cy > 100 ? cy + ry + 18 : cy - ry - 14;
      if (labelY > 14 && labelY < h - 14) {
        const caption = `${DOMAIN_GLYPHS[cluster.id]} ${cluster.label}  ${ownedInDomain}/${totalInDomain}`;
        const tw = measureCachedText(ctx, FONT_CLUSTER_PILL, caption);
        const pw = tw + 18;
        const ph = 20;
        const lx = clamp(cx, pw / 2 + 8, w - pw / 2 - (labelY > h - 160 ? 58 : 8));
        ctx.fillStyle = 'rgba(10, 15, 28, 0.72)';
        ctx.strokeStyle = `${cluster.color}66`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(lx - pw / 2, labelY - ph / 2, pw, ph, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cluster.color;
        ctx.fillText(caption, lx, labelY + 0.5);
      }
    }
  }

  // 2B. Chronological Epoch Orrery Rings
  if (blend > 0.02) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ring of EPOCH_RINGS) {
      const rx = ring.radius * 1.24 * cam.zoom;
      const ry = ring.radius * 0.86 * cam.zoom;
      const epochActive = st.activeEpochFilter === 'all' || st.activeEpochFilter === ring.id;
      ctx.globalAlpha = blend * (epochActive ? 0.92 : 0.25);

      ctx.strokeStyle = `${ring.color}55`;
      ctx.lineWidth = st.activeEpochFilter === ring.id ? 2 : 1.05;
      ctx.beginPath();
      ctx.ellipse(ox, oy, Math.max(12, rx), Math.max(10, ry), 0, 0, Math.PI * 2);
      ctx.stroke();

      const lx = ox - rx;
      if (lx > 28 && lx < w - 28 && rx > 58) {
        const tw = measureCachedText(ctx, FONT_EPOCH_PILL, ring.label);
        ctx.fillStyle = 'rgba(11, 16, 30, 0.84)';
        ctx.strokeStyle = `${ring.color}77`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.roundRect(lx - tw / 2 - 7, oy - 9, tw + 14, 18, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ring.color;
        ctx.fillText(ring.label, lx, oy + 0.5);
      }
    }
  }
  ctx.restore();

  // 4B. Delicate misty dotted clue links reaching from owned stars to `?` mystery partners
  const bendScale = Math.min(1.4, cam.zoom + 0.4);
  if (st.showUnchartedMist && st.clueBonds.length > 0) {
    ctx.save();
    ctx.setLineDash(CLUE_EDGE_DASH);
    for (let cIdx = 0; cIdx < st.clueBonds.length; cIdx++) {
      const bond = st.clueBonds[cIdx];
      const isSelected = st.selectedBondId === bond.id;
      if (!isSelected && st.hasSelection) continue;
      ctx.strokeStyle = isSelected ? 'rgba(255, 224, 146, 0.52)' : 'rgba(182, 204, 240, 0.2)';
      ctx.lineWidth = isSelected ? 1.5 : 0.95;
      const edges = bond.edges;
      for (let eIdx = 0; eIdx < edges.length; eIdx++) {
        const [aId, bId] = edges[eIdx];
        if (!st.ownedIdSet.has(aId) && !st.ownedIdSet.has(bId)) continue;
        const idxA = buf.nodeIndexMap.get(aId);
        const idxB = buf.nodeIndexMap.get(bId);
        if (idxA === undefined || idxB === undefined) continue;
        const ax = buf.screenX[idxA];
        const ay = buf.screenY[idxA];
        const bx = buf.screenX[idxB];
        const by = buf.screenY[idxB];
        const bend = (cIdx % 2 === 0 ? 1 : -1) * (15 + eIdx * 6) * bendScale;
        const { cx, cy } = getArcControlPoint(ax, ay, bx, by, bend);
        if (
          Math.max(ax, bx, cx) < -24 || Math.min(ax, bx, cx) > w + 24 ||
          Math.max(ay, by, cy) < -24 || Math.min(ay, by, cy) > h + 24
        ) {
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(cx, cy, bx, by);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 5A. Static Completed Bond Starlight Bridges + Bond Nameplates
  const showAllBondPills =
    !st.hasSelection &&
    (st.completedBonds.length <= 5 ? cam.zoom >= cam.baseZoom * 0.92 : cam.zoom >= cam.baseZoom * 1.28);

  if (st.completedBonds.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let bIdx = 0; bIdx < st.completedBonds.length; bIdx++) {
      const bond = st.completedBonds[bIdx];
      const isLighting = lightingBondId === bond.id;
      const isHighlighted = !st.hasSelection || st.highlightedBondSet.has(bond.id);
      const isSelected = st.selectedBondId === bond.id;

      let centroidX = 0;
      let centroidY = 0;
      let topY = h;
      let validPts = 0;
      for (const cid of bond.characterIds) {
        const idx = buf.nodeIndexMap.get(cid);
        if (idx !== undefined) {
          centroidX += buf.screenX[idx];
          centroidY += buf.screenY[idx];
          if (buf.screenY[idx] < topY) topY = buf.screenY[idx];
          validPts += 1;
        }
      }
      if (validPts > 0) {
        centroidX /= validPts;
        centroidY /= validPts;
      }

      // Static edges (active lighting bond is drawn progressively on Layer 2)
      if (!isLighting) {
        const edges = bond.edges;
        const sign = bIdx % 2 === 0 ? 1 : -1;
        for (let eIdx = 0; eIdx < edges.length; eIdx++) {
          const [aId, bId] = edges[eIdx];
          const idxA = buf.nodeIndexMap.get(aId);
          const idxB = buf.nodeIndexMap.get(bId);
          if (idxA === undefined || idxB === undefined) continue;
          const ax = buf.screenX[idxA];
          const ay = buf.screenY[idxA];
          const bx = buf.screenX[idxB];
          const by = buf.screenY[idxB];
          const bend = sign * (18 + eIdx * 7) * bendScale;
          const { cx, cy } = getArcControlPoint(ax, ay, bx, by, bend);
          if (
            Math.max(ax, bx, cx) < -32 || Math.min(ax, bx, cx) > w + 32 ||
            Math.max(ay, by, cy) < -32 || Math.min(ay, by, cy) > h + 32
          ) {
            continue;
          }

          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(cx, cy, bx, by);

          ctx.globalAlpha = isHighlighted ? (isSelected ? 0.42 : 0.28) : 0.08;
          ctx.strokeStyle = bond.color;
          ctx.lineWidth = isSelected ? 9 : 5.5;
          ctx.stroke();

          ctx.globalAlpha = isHighlighted ? (isSelected ? 0.98 : 0.85) : 0.2;
          ctx.strokeStyle = isSelected ? '#fff5cc' : bond.color;
          ctx.lineWidth = isSelected ? 2.4 : 1.5;
          ctx.stroke();
        }
      }

      const showBondPill = isSelected || isLighting || showAllBondPills;
      if (validPts > 0 && showBondPill) {
        const labelText = `✦ ${bond.name}`;
        const tw = measureCachedText(ctx, FONT_BOND_PILL, labelText);
        const pw = tw + 18;
        const ph = 22;
        const px = clamp(centroidX - pw / 2, 10, w - pw - 10);
        const py = isSelected || isLighting ? Math.max(12, topY - 56) : centroidY - ph / 2;

        if (canPlaceLabel(buf, px, py, pw, ph, w, h) || isSelected || isLighting) {
          ctx.globalAlpha = isSelected || isLighting ? 0.98 : 0.88;
          ctx.fillStyle = isSelected || isLighting ? 'rgba(28, 21, 12, 0.94)' : 'rgba(13, 19, 34, 0.86)';
          ctx.strokeStyle = isSelected || isLighting ? '#f6cf6b' : `${bond.color}bb`;
          ctx.lineWidth = isSelected || isLighting ? 1.4 : 0.95;
          ctx.beginPath();
          ctx.roundRect(px, py, pw, ph, 11);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isSelected || isLighting ? '#ffefc4' : '#ede2c8';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(labelText, px + pw / 2, py + ph / 2 + 0.5);
        }
      }
    }
    ctx.restore();
  }

  buf.backdropPlacedCount = buf.totalPlacedCount;
}

/**
 * LAYER 2 (DYNAMIC ANIMATION LAYER — lightweight per-frame animations ONLY):
 * Shooting stars, 72 rotating brass ticks, sonar ripples, uncharted mist twinkle,
 * bond traveling pulses + lightingAnim comet, twinkling star coronas, 4-point flare spikes,
 * and UR/EX orbiting satellite dots. Zero text rendering, zero portrait medallions!
 */
export function drawConstellationDynamicLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  cam: ConstellationCameraState,
  st: ConstellationRenderState,
  buf: ConstellationFrameBuffers,
  lightingAnim: { bondId: string; startMs: number; durationMs: number } | null,
  birthAnim: { starIds: Set<string>; startMs: number; durationMs: number } | null,
  ripples: SonarRipple[],
  shootingStars: ShootingStar[],
  onSpriteReady: () => void,
): void {
  const timeSec = nowMs * 0.001;
  const parallaxEnabled = !st.reducedMotion && !st.lowPowerMode;
  const halfW = w * 0.5;
  const halfH = h * 0.5;

  // 1. Ambient Shooting Stars
  if (parallaxEnabled && shootingStars.length > 0) {
    ctx.save();
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const s of shootingStars) {
      const age = (nowMs - s.bornMs) / s.durationMs;
      if (age < 0 || age > 1) continue;
      const alpha = Math.sin(age * Math.PI) * 0.72;
      const sx = s.x + s.vx * age;
      const sy = s.y + s.vy * age;
      const mag = Math.hypot(s.vx, s.vy) || 1;
      const tx = sx - (s.vx / mag) * s.len;
      const ty = sy - (s.vy / mag) * s.len;
      const grad = ctx.createLinearGradient(sx, sy, tx, ty);
      grad.addColorStop(0, `rgba(255, 248, 224, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.35, `rgba(246, 206, 114, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(246, 206, 114, 0)');
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2D. 72 Rotating Precision Brass Armillary Ticks (batched into 2 strokes)
  const ox = halfW + (0 - cam.x) * cam.zoom;
  const oy = halfH + (0 - cam.y) * cam.zoom;
  const outerR = 640 * cam.zoom;
  if (outerR > 120) {
    const rotAngle = st.reducedMotion || st.lowPowerMode ? 0 : timeSec * 0.016;
    const majorR0 = outerR - 12 * cam.zoom;
    const minorR0 = outerR - 5.5 * cam.zoom;
    const step = (Math.PI * 2) / 72;
    ctx.save();
    ctx.strokeStyle = 'rgba(242, 208, 134, 0.2)';

    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let i = 0; i < 72; i += 6) {
      const a = rotAngle + i * step;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      ctx.moveTo(ox + cos * majorR0, oy + sin * majorR0);
      ctx.lineTo(ox + cos * outerR, oy + sin * outerR);
    }
    ctx.stroke();

    ctx.lineWidth = 0.65;
    ctx.beginPath();
    for (let i = 0; i < 72; i++) {
      if (i % 6 === 0) continue;
      const a = rotAngle + i * step;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      ctx.moveTo(ox + cos * minorR0, oy + sin * minorR0);
      ctx.lineTo(ox + cos * outerR, oy + sin * outerR);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 3. Interactive Click Sonar Ripples
  if (ripples.length > 0) {
    ctx.save();
    const zoomScale = Math.max(0.55, cam.zoom);
    for (const rip of ripples) {
      const age = (nowMs - rip.bornMs) / rip.durationMs;
      if (age < 0 || age > 1) continue;
      const rx = halfW + (rip.wx - cam.x) * cam.zoom;
      const ry = halfH + (rip.wy - cam.y) * cam.zoom;
      const radius = (18 + age * 210) * zoomScale;
      ctx.strokeStyle = `rgba(247, 212, 126, ${((1 - age) * 0.58).toFixed(3)})`;
      ctx.lineWidth = 1.6 * (1 - age * 0.5);
      ctx.beginPath();
      ctx.arc(rx, ry, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4A. Faint Shimmering Uncharted Stars & `?` Beacons
  if (st.showUnchartedMist && st.ownedStarNodes.length < st.allStarNodes.length) {
    const showClueBeacon = Boolean(st.selectedBondId) || cam.zoom >= cam.baseZoom * 0.95;
    const allNodes = st.allStarNodes;
    ctx.save();
    for (let i = 0; i < allNodes.length; i++) {
      const node = allNodes[i];
      if (st.ownedIdSet.has(node.id)) continue;
      const px = buf.screenX[i];
      const py = buf.screenY[i];
      if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;

      const isClue = st.clueMysteryIds.has(node.id);
      const epochMatch = st.activeEpochFilter === 'all' || st.activeEpochFilter === node.epoch;
      const domainMatch = st.activeDomainFilter === 'all' || st.activeDomainFilter === node.domain;
      const baseAlpha = isClue ? 0.58 : 0.22;
      const pulse = parallaxEnabled ? 0.76 + 0.24 * Math.sin(timeSec * 2.1 + node.phase) : 1;

      ctx.globalAlpha = baseAlpha * pulse * (epochMatch && domainMatch ? 1 : 0.22);
      const mr = isClue ? 4.4 : 2.1;
      drawMistGlow(ctx, isClue ? '#ffefc4' : DOMAIN_CLUSTERS[node.domain].color, px, py, mr * 3.2, onSpriteReady);

      ctx.fillStyle = isClue ? '#ffe6a8' : '#b8c8e8';
      ctx.beginPath();
      ctx.arc(px, py, isClue ? 2.4 : 1.25, 0, Math.PI * 2);
      ctx.fill();

      if (isClue && showClueBeacon) {
        ctx.strokeStyle = 'rgba(255, 226, 152, 0.55)';
        ctx.lineWidth = 1;
        ctx.setLineDash(CLUE_RING_DASH);
        ctx.beginPath();
        ctx.arc(px, py, 9.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash(EMPTY_DASH);
        ctx.font = FONT_CLUE_Q;
        ctx.fillStyle = '#ffebb5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', px, py - 13);
      }
    }
    ctx.restore();
  }

  // 5B. Bond Traveling Stardust Pulses & Active Lighting Animation
  const edgeBendScale = Math.min(1.4, cam.zoom + 0.4);
  if (st.completedBonds.length > 0 && (parallaxEnabled || lightingAnim)) {
    const pulseBmp = parallaxEnabled ? getPulseBitmap(onSpriteReady) : null;
    const cometBmp = lightingAnim ? getCometBitmap(onSpriteReady) : null;
    ctx.save();
    ctx.lineCap = 'round';
    for (let bIdx = 0; bIdx < st.completedBonds.length; bIdx++) {
      const bond = st.completedBonds[bIdx];
      const isHighlighted = !st.hasSelection || st.highlightedBondSet.has(bond.id);
      const isLighting = lightingAnim?.bondId === bond.id;
      if (!isLighting && (!parallaxEnabled || !isHighlighted)) continue;

      const animElapsed = isLighting ? nowMs - lightingAnim!.startMs : 0;
      const sign = bIdx % 2 === 0 ? 1 : -1;
      const edges = bond.edges;

      for (let eIdx = 0; eIdx < edges.length; eIdx++) {
        const [aId, bId] = edges[eIdx];
        const idxA = buf.nodeIndexMap.get(aId);
        const idxB = buf.nodeIndexMap.get(bId);
        if (idxA === undefined || idxB === undefined) continue;
        const ax = buf.screenX[idxA];
        const ay = buf.screenY[idxA];
        const bx = buf.screenX[idxB];
        const by = buf.screenY[idxB];
        const bend = sign * (18 + eIdx * 7) * edgeBendScale;
        const { cx, cy } = getArcControlPoint(ax, ay, bx, by, bend);
        if (
          Math.max(ax, bx, cx) < -32 || Math.min(ax, bx, cx) > w + 32 ||
          Math.max(ay, by, cy) < -32 || Math.min(ay, by, cy) > h + 32
        ) {
          continue;
        }

        if (isLighting) {
          const edgeStart = eIdx * 340;
          const rawT = clamp((animElapsed - edgeStart) / 660, 0, 1);
          const drawProgress = 1 - Math.pow(1 - rawT, 3);
          if (drawProgress <= 0.001) continue;

          ctx.beginPath();
          if (drawProgress >= 0.999) {
            ctx.moveTo(ax, ay);
            ctx.quadraticCurveTo(cx, cy, bx, by);
          } else {
            const steps = 22;
            ctx.moveTo(ax, ay);
            for (let s = 1; s <= steps; s++) {
              const pt = quadPoint(ax, ay, cx, cy, bx, by, (s / steps) * drawProgress);
              ctx.lineTo(pt.x, pt.y);
            }
          }

          ctx.globalAlpha = 0.42;
          ctx.strokeStyle = bond.color;
          ctx.lineWidth = 9;
          ctx.stroke();

          ctx.globalAlpha = 0.98;
          ctx.strokeStyle = '#fff5cc';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          if (drawProgress < 0.995) {
            const tip = quadPoint(ax, ay, cx, cy, bx, by, drawProgress);
            ctx.globalAlpha = 1;
            if (cometBmp) {
              ctx.drawImage(cometBmp, tip.x - 17, tip.y - 17, 34, 34);
            } else {
              const cg = ctx.createRadialGradient(tip.x, tip.y, 0.5, tip.x, tip.y, 17);
              cg.addColorStop(0, 'rgba(255, 255, 248, 1)');
              cg.addColorStop(0.35, 'rgba(255, 224, 134, 0.9)');
              cg.addColorStop(1, 'rgba(255, 200, 90, 0)');
              ctx.fillStyle = cg;
              ctx.beginPath();
              ctx.arc(tip.x, tip.y, 17, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            const arrivalAge = (animElapsed - (eIdx * 340 + 660)) / 720;
            if (arrivalAge >= 0 && arrivalAge <= 1) {
              ctx.globalAlpha = 1;
              ctx.strokeStyle = `rgba(255, 232, 158, ${(1 - arrivalAge) * 0.95})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(bx, by, 12 + arrivalAge * 34, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        } else {
          ctx.globalAlpha = 1;
          const baseT = timeSec * 0.26 + bIdx * 0.17 + eIdx * 0.31;
          const p1 = quadPoint(ax, ay, cx, cy, bx, by, baseT % 1);
          const p2 = quadPoint(ax, ay, cx, cy, bx, by, (baseT + 0.5) % 1);
          if (pulseBmp) {
            ctx.drawImage(pulseBmp, p1.x - 7, p1.y - 7, 14, 14);
            ctx.drawImage(pulseBmp, p2.x - 7, p2.y - 7, 14, 14);
          } else {
            for (const pt of [p1, p2]) {
              const pg = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, 7);
              pg.addColorStop(0, 'rgba(255, 252, 232, 0.96)');
              pg.addColorStop(1, 'rgba(255, 224, 134, 0)');
              ctx.fillStyle = pg;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }
    ctx.restore();
  }

  // 6A. Dynamic Star Twinkling Coronas, 4-Point Optical Flare Spikes & UR/EX Orbiting Satellite Dots
  const sortedOwned = getSortedOwnedStars(st.ownedStarNodes);
  const zoomFactor = clamp(Math.pow(cam.zoom / 0.55, 0.58), 0.58, 1.55);
  const forceAllMedallions = cam.zoom >= cam.baseZoom * 1.45 || st.ownedStarNodes.length <= 16;
  const hasRipples = ripples.length > 0;
  const rippleScaleFactor = Math.max(0.55, cam.zoom) / Math.max(0.4, cam.zoom);

  ctx.save();
  // Batched satellite dot path coordinates for UR/EX stars
  let satLitCount = 0;
  let satDimCount = 0;
  const satLitX: number[] = [];
  const satLitY: number[] = [];
  const satDimX: number[] = [];
  const satDimY: number[] = [];

  for (let i = 0; i < sortedOwned.length; i++) {
    const node = sortedOwned[i];
    const idx = buf.nodeIndexMap.get(node.id);
    if (idx === undefined) continue;
    const ptx = buf.screenX[idx];
    const pty = buf.screenY[idx];
    if (ptx < -70 || ptx > w + 70 || pty < -70 || pty > h + 70) continue;

    const isSelected = st.selectedCharId === node.id;
    const isHovered = st.hoveredCharId === node.id;
    const isHighlighted = !st.hasSelection || st.highlightedCharSet.has(node.id);
    const domainMatch = st.activeDomainFilter === 'all' || st.activeDomainFilter === node.domain;
    const epochMatch = st.activeEpochFilter === 'all' || st.activeEpochFilter === node.epoch;
    const isLitUp = (isHighlighted && domainMatch && epochMatch) || isSelected || isHovered;
    const palette = STAR_RARITY_COLOR[node.rarity];

    const twinkle = parallaxEnabled ? 0.92 + 0.12 * Math.sin(timeSec * 2.1 + node.phase) : 1;
    const isUrOrEx = node.rarity === 'UR' || node.rarity === 'EX';
    const isMajor = isUrOrEx || node.rarity === 'SSR';
    const showMedallion = isMajor || isSelected || isHovered || forceAllMedallions;

    let birthScale = 1;
    if (birthAnim?.starIds.has(node.id)) {
      const age = clamp((nowMs - birthAnim.startMs) / birthAnim.durationMs, 0, 1);
      birthScale = age < 0.3 ? 0.25 + (age / 0.3) * 1.35 : 1.6 - ((age - 0.3) / 0.7) * 0.6;
    }

    let sonarBoost = 0;
    if (hasRipples) {
      const wx = buf.worldX[idx];
      const wy = buf.worldY[idx];
      for (const rip of ripples) {
        const age = (nowMs - rip.bornMs) / rip.durationMs;
        if (age < 0 || age > 1) continue;
        const distW = Math.hypot(wx - rip.wx, wy - rip.wy);
        const waveR = (18 + age * 210) * rippleScaleFactor;
        if (Math.abs(distW - waveR) < 42) {
          sonarBoost = Math.max(sonarBoost, (1 - age) * 0.55);
        }
      }
    }

    const medalR = showMedallion
      ? (isUrOrEx ? 14.5 : node.rarity === 'SSR' ? 11.8 : 9.8) *
        zoomFactor *
        (isSelected || isHovered ? 1.24 : 1) *
        birthScale *
        (1 + sonarBoost * 0.16)
      : node.magnitude * zoomFactor * (isSelected || isHovered ? 1.3 : 1) * birthScale;

    ctx.globalAlpha = isLitUp ? 1 : 0.2;

    const coronaR = medalR * (showMedallion ? 2.45 : 3.9) * twinkle;
    drawCoronaGlow(ctx, node.rarity, ptx, pty, medalR, coronaR, showMedallion, onSpriteReady);

    if (isMajor || isSelected || isHovered) {
      const spikeLen = medalR * (isUrOrEx ? 2.45 : 1.9) * twinkle;
      ctx.strokeStyle = `${palette.core}bb`;
      ctx.lineWidth = isUrOrEx ? 1.25 : 0.9;
      ctx.beginPath();
      ctx.moveTo(ptx - spikeLen, pty);
      ctx.lineTo(ptx + spikeLen, pty);
      ctx.moveTo(ptx, pty - spikeLen);
      ctx.lineTo(ptx, pty + spikeLen);
      ctx.stroke();
    }

    if (isUrOrEx && showMedallion && parallaxEnabled) {
      const orbitR = medalR + 5.5;
      const satA = timeSec * 1.15 + node.phase;
      const sx = ptx + Math.cos(satA) * orbitR;
      const sy = pty + Math.sin(satA) * orbitR;
      if (isLitUp) {
        satLitX[satLitCount] = sx;
        satLitY[satLitCount] = sy;
        satLitCount += 1;
      } else {
        satDimX[satDimCount] = sx;
        satDimY[satDimCount] = sy;
        satDimCount += 1;
      }
    }
  }

  // Batch all UR/EX orbiting satellite dots into 1–2 fill() calls
  if (satLitCount > 0) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff9de';
    ctx.beginPath();
    for (let i = 0; i < satLitCount; i++) {
      ctx.moveTo(satLitX[i] + 2.2, satLitY[i]);
      ctx.arc(satLitX[i], satLitY[i], 2.2, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  if (satDimCount > 0) {
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#fff9de';
    ctx.beginPath();
    for (let i = 0; i < satDimCount; i++) {
      ctx.moveTo(satDimX[i] + 2.2, satDimY[i]);
      ctx.arc(satDimX[i], satDimY[i], 2.2, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();
}

/**
 * LAYER 3 (STATIC FOREGROUND STARS + TRANSIENT POINTER STARDUST — 0ms/frame when idle!):
 * Repainted ONLY when camera/state changes, a portrait medallion finishes baking,
 * birthAnim/ripples are active, or pointer stardust particles exist!
 */
export function drawConstellationForegroundStars(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  cam: ConstellationCameraState,
  st: ConstellationRenderState,
  buf: ConstellationFrameBuffers,
  birthAnim: { starIds: Set<string>; startMs: number; durationMs: number } | null,
  stardust: StardustMote[],
  ripples: SonarRipple[],
  onAssetLoaded: () => void,
): void {
  buf.totalPlacedCount = buf.backdropPlacedCount;
  const parallaxEnabled = !st.reducedMotion && !st.lowPowerMode;
  const sortedOwned = getSortedOwnedStars(st.ownedStarNodes);
  const zoomFactor = clamp(Math.pow(cam.zoom / 0.55, 0.58), 0.58, 1.55);
  const forceAllMedallions = cam.zoom >= cam.baseZoom * 1.45 || st.ownedStarNodes.length <= 16;
  const forceAllLabels = st.ownedStarNodes.length <= 28;
  const ssrLabelZoomOk = cam.zoom >= cam.baseZoom * 1.02;
  const minorLabelZoomOk = cam.zoom >= cam.baseZoom * 1.55;
  const compactOverviewBase = w < 500 && cam.zoom <= cam.baseZoom * 1.1;
  const hasRipples = ripples.length > 0;
  const rippleScaleFactor = Math.max(0.55, cam.zoom) / Math.max(0.4, cam.zoom);
  const bakeBudget = { remaining: MAX_BAKES_PER_FRAME, needsMore: false };

  let deferredSelected: StarNode3D | null = null;
  let deferredHovered: StarNode3D | null = null;

  const drawStarForeground = (node: StarNode3D) => {
    const idx = buf.nodeIndexMap.get(node.id);
    if (idx === undefined) return;
    const ptx = buf.screenX[idx];
    const pty = buf.screenY[idx];
    if (ptx < -70 || ptx > w + 70 || pty < -70 || pty > h + 70) return;

    const char = CHARACTER_MAP[node.id];
    if (!char) return;

    const isSelected = st.selectedCharId === node.id;
    const isHovered = st.hoveredCharId === node.id;
    const isHighlighted = !st.hasSelection || st.highlightedCharSet.has(node.id);
    const domainMatch = st.activeDomainFilter === 'all' || st.activeDomainFilter === node.domain;
    const epochMatch = st.activeEpochFilter === 'all' || st.activeEpochFilter === node.epoch;
    const isLitUp = (isHighlighted && domainMatch && epochMatch) || isSelected || isHovered;
    const palette = STAR_RARITY_COLOR[node.rarity];

    const isUrOrEx = node.rarity === 'UR' || node.rarity === 'EX';
    const isMajor = isUrOrEx || node.rarity === 'SSR';
    const showMedallion = isMajor || isSelected || isHovered || forceAllMedallions;

    let birthScale = 1;
    let birthWave = -1;
    if (birthAnim?.starIds.has(node.id)) {
      const age = clamp((nowMs - birthAnim.startMs) / birthAnim.durationMs, 0, 1);
      birthScale = age < 0.3 ? 0.25 + (age / 0.3) * 1.35 : 1.6 - ((age - 0.3) / 0.7) * 0.6;
      birthWave = age;
    }

    let sonarBoost = 0;
    if (hasRipples) {
      const wx = buf.worldX[idx];
      const wy = buf.worldY[idx];
      for (const rip of ripples) {
        const age = (nowMs - rip.bornMs) / rip.durationMs;
        if (age < 0 || age > 1) continue;
        const distW = Math.hypot(wx - rip.wx, wy - rip.wy);
        const waveR = (18 + age * 210) * rippleScaleFactor;
        if (Math.abs(distW - waveR) < 42) {
          sonarBoost = Math.max(sonarBoost, (1 - age) * 0.55);
        }
      }
    }

    const medalR = showMedallion
      ? (isUrOrEx ? 14.5 : node.rarity === 'SSR' ? 11.8 : 9.8) *
        zoomFactor *
        (isSelected || isHovered ? 1.24 : 1) *
        birthScale *
        (1 + sonarBoost * 0.16)
      : node.magnitude * zoomFactor * (isSelected || isHovered ? 1.3 : 1) * birthScale;

    ctx.globalAlpha = isLitUp ? 1 : 0.2;

    // Dashed orbital ring for UR & EX stars
    if (isUrOrEx && showMedallion) {
      const orbitR = medalR + 5.5;
      ctx.strokeStyle = `${palette.ring}7a`;
      ctx.lineWidth = 0.9;
      ctx.setLineDash(UR_ORBIT_DASH);
      ctx.beginPath();
      ctx.arc(ptx, pty, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash(EMPTY_DASH);
    }

    if (showMedallion) {
      const bmp = getCachedPortraitBitmap(char.portraitUrl, onAssetLoaded, bakeBudget);
      if (bmp) {
        ctx.drawImage(bmp, ptx - medalR, pty - medalR, medalR * 2, medalR * 2);
      } else {
        ctx.beginPath();
        ctx.arc(ptx, pty, medalR, 0, Math.PI * 2);
        ctx.fillStyle = '#181410';
        ctx.fill();
        ctx.fillStyle = palette.halo;
        ctx.font = `700 ${Math.round(medalR * 0.9)}px "Noto Serif SC", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(char.name.slice(0, 1), ptx, pty + 1);
      }

      // Double gilded metallic medallion bezel
      ctx.strokeStyle = isSelected ? '#ffffff' : palette.ring;
      ctx.lineWidth = isSelected || isHovered ? 2.5 : isUrOrEx ? 2.1 : 1.65;
      ctx.beginPath();
      ctx.arc(ptx, pty, medalR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 250, 232, 0.65)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(ptx, pty, Math.max(2, medalR - 2.2), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = palette.core;
      ctx.beginPath();
      ctx.arc(ptx, pty, Math.max(2.6, medalR * 0.64), 0, Math.PI * 2);
      ctx.fill();
    }

    if (isSelected || isHovered || (st.selectedBondId && st.highlightedCharSet.has(node.id))) {
      ctx.strokeStyle = isSelected ? '#ffe594' : `${palette.halo}e6`;
      ctx.lineWidth = isSelected ? 2 : 1.3;
      ctx.beginPath();
      ctx.arc(ptx, pty, medalR + 7.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (birthWave >= 0 && birthWave < 1) {
      ctx.strokeStyle = `rgba(255, 232, 164, ${(1 - birthWave) * 0.94})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ptx, pty, medalR + birthWave * 42, 0, Math.PI * 2);
      ctx.stroke();
    }

    const forceLabel =
      isSelected ||
      isHovered ||
      (st.hasSelection && st.highlightedCharSet.has(node.id)) ||
      forceAllLabels;
    const eligibleLabel =
      forceLabel ||
      isUrOrEx ||
      (node.rarity === 'SSR' && ssrLabelZoomOk) ||
      minorLabelZoomOk;

    if (!(compactOverviewBase && !forceLabel) && eligibleLabel && isLitUp) {
      const name = getStarShortName(char);
      const font = isSelected || isHovered || isUrOrEx ? FONT_STAR_MAJOR : FONT_STAR_MINOR;
      const tw = measureCachedText(ctx, font, name);
      const lx = ptx - tw / 2;
      const ly = pty + medalR + 7;
      if (canPlaceLabel(buf, lx - 4, ly - 1, tw + 8, 15, w, h) || isSelected || isHovered) {
        ctx.fillStyle = 'rgba(7, 11, 22, 0.72)';
        ctx.beginPath();
        ctx.roundRect(lx - 5, ly - 1.5, tw + 10, 15.5, 7);
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = isSelected || isHovered ? '#ffffff' : palette.label;
        ctx.fillText(name, ptx, ly + 0.5);
      }
    }
  };

  ctx.save();
  for (let i = 0; i < sortedOwned.length; i++) {
    const node = sortedOwned[i];
    if (node.id === st.selectedCharId) {
      deferredSelected = node;
      continue;
    }
    if (node.id === st.hoveredCharId) {
      deferredHovered = node;
      continue;
    }
    drawStarForeground(node);
  }
  if (deferredHovered) drawStarForeground(deferredHovered);
  if (deferredSelected) drawStarForeground(deferredSelected);
  ctx.restore();

  // 7. Interactive Pointer Stardust Trail Particles
  if (parallaxEnabled && stardust.length > 0) {
    ctx.save();
    for (const m of stardust) {
      const age = (nowMs - m.bornMs) / m.lifeMs;
      if (age < 0 || age > 1) continue;
      const mx = m.x + m.vx * age;
      const my = m.y + m.vy * age;
      ctx.globalAlpha = (1 - age) * 0.85;
      ctx.fillStyle = m.hue;
      ctx.beginPath();
      ctx.arc(mx, my, m.size * (1 - age * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (bakeBudget.needsMore) {
    onAssetLoaded();
  }
}
