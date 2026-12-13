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

// Lightweight lazy portrait cache for drawing circular celestial medallions on lit stars
const portraitCache = new Map<string, HTMLImageElement | 'loading' | 'error'>();

function getCachedPortrait(url: string, onLoaded: () => void): HTMLImageElement | null {
  const cached = portraitCache.get(url);
  if (cached === 'loading' || cached === 'error') return null;
  if (cached) return cached;
  if (typeof Image === 'undefined') return null;
  portraitCache.set(url, 'loading');
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    portraitCache.set(url, img);
    onLoaded();
  };
  img.onerror = () => {
    portraitCache.set(url, 'error');
  };
  img.src = url;
  return null;
}

export function drawConstellationOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  cam: ConstellationCameraState,
  st: ConstellationRenderState,
  lightingAnim: { bondId: string; startMs: number; durationMs: number } | null,
  birthAnim: { starIds: Set<string>; startMs: number; durationMs: number } | null,
  stardust: StardustMote[],
  ripples: SonarRipple[],
  shootingStars: ShootingStar[],
  onAssetLoaded: () => void,
): void {
  const timeSec = nowMs * 0.001;
  const parallaxEnabled = !st.reducedMotion && !st.lowPowerMode;
  const blend = cam.orreryBlend;

  // 0. 2D Fallback Deep Lapis Sky when WebGL is off
  if (st.lowPowerMode || !st.webglReady) {
    const skyGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 24, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    skyGrad.addColorStop(0, '#13203b');
    skyGrad.addColorStop(0.58, '#0b1224');
    skyGrad.addColorStop(1, '#060914');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    if (blend < 0.95) {
      for (const cluster of DOMAIN_CLUSTER_LIST) {
        const cx = w / 2 + (cluster.cx - cam.x) * cam.zoom;
        const cy = h / 2 + (cluster.cy - cam.y) * cam.zoom;
        const rx = cluster.radius * 1.25 * cam.zoom;
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(24, rx));
        const [r, gr, b] = cluster.rgb.map((v) => Math.round(v * 255));
        g.addColorStop(0, `rgba(${r}, ${gr}, ${b}, ${(0.24 * (1 - blend)).toFixed(3)})`);
        g.addColorStop(0.6, `rgba(${r}, ${gr}, ${b}, ${(0.06 * (1 - blend)).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(24, rx), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 1. Shooting Stars (delicate ambient meteors)
  if (parallaxEnabled && shootingStars.length > 0) {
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
      ctx.save();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 2. Renaissance Engraved Brass Armillary & Celestial Astrolabe Rings
  const ox = w / 2 + (0 - cam.x) * cam.zoom;
  const oy = h / 2 + (0 - cam.y) * cam.zoom;

  ctx.save();
  const outerR = 640 * cam.zoom;
  const rotAngle = st.reducedMotion || st.lowPowerMode ? 0 : timeSec * 0.016;

  // Outer engraved double brass armillary rim with 72 precision ticks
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

  if (outerR > 120) {
    ctx.strokeStyle = 'rgba(242, 208, 134, 0.2)';
    for (let i = 0; i < 72; i++) {
      const a = rotAngle + (i * Math.PI * 2) / 72;
      const major = i % 6 === 0;
      const r0 = outerR - (major ? 12 : 5.5) * cam.zoom;
      const r1 = outerR;
      ctx.lineWidth = major ? 1.15 : 0.65;
      ctx.beginPath();
      ctx.moveTo(ox + Math.cos(a) * r0, oy + Math.sin(a) * r0);
      ctx.lineTo(ox + Math.cos(a) * r1, oy + Math.sin(a) * r1);
      ctx.stroke();
    }
  }

  // Delicate golden celestial compass rose at observatory center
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

  // Central golden astrolabe 8-point rose
  const roseR = Math.max(10, 26 * cam.zoom);
  ctx.strokeStyle = 'rgba(244, 210, 132, 0.24)';
  ctx.beginPath();
  ctx.arc(0, 0, roseR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? roseR * 1.35 : roseR * 0.8;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
  }
  ctx.stroke();
  ctx.restore();

  // 2A. Cluster Atlas Domain Astrolabe Dials (visible when orreryBlend < 0.98)
  if (blend < 0.98) {
    const clusterAlpha = 1 - blend;
    for (const cluster of DOMAIN_CLUSTER_LIST) {
      const cx = w / 2 + (cluster.cx - cam.x) * cam.zoom;
      const cy = h / 2 + (cluster.cy - cam.y) * cam.zoom;
      const rx = Math.max(14, cluster.radius * 1.12 * cam.zoom);
      const ry = Math.max(12, cluster.radius * 0.86 * cam.zoom);
      const isClusterActive = st.activeDomainFilter === 'all' || st.activeDomainFilter === cluster.id;
      const ownedInDomain = st.domainOwnedCounts[cluster.id];
      const totalInDomain = st.domainTotals[cluster.id];

      ctx.save();
      ctx.globalAlpha = clusterAlpha * (isClusterActive ? 1 : 0.22);

      // Refined double hairline astrolabe sector ring (no clumsy thick dashes!)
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

      // Cardinal astrolabe node diamonds on ellipse perimeter
      ctx.fillStyle = `${cluster.color}88`;
      for (const [dx, dy] of [[rx, 0], [-rx, 0], [0, ry], [0, -ry]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faint monumental domain emblem watermark at cluster center
      if (rx > 46) {
        ctx.font = `600 ${Math.round(clamp(rx * 0.34, 22, 54))}px "Cinzel", Georgia, serif`;
        ctx.fillStyle = `${cluster.color}14`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(DOMAIN_GLYPHS[cluster.id], cx, cy);
      }

      // Elegant museum sector plaque pill above cluster
      const labelY = w < 500 && cluster.cy > 100 ? cy + ry + 18 : cy - ry - 14;
      const caption = `${DOMAIN_GLYPHS[cluster.id]} ${cluster.label}  ${ownedInDomain}/${totalInDomain}`;
      ctx.font = '600 11px "Noto Serif SC", Georgia, serif';
      const tw = ctx.measureText(caption).width;
      const pw = tw + 18;
      const ph = 20;
      const lx = clamp(cx, pw / 2 + 8, w - pw / 2 - (labelY > h - 160 ? 58 : 8));
      if (labelY > 14 && labelY < h - 14) {
        ctx.fillStyle = 'rgba(10, 15, 28, 0.72)';
        ctx.strokeStyle = `${cluster.color}66`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(lx - pw / 2, labelY - ph / 2, pw, ph, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cluster.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(caption, lx, labelY + 0.5);
      }
      ctx.restore();
    }
  }

  // 2B. Chronological Epoch Orrery Rings (visible when orreryBlend > 0.02)
  if (blend > 0.02) {
    ctx.save();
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

      // Engraved epoch plaque at left-horizon of each concentric timeline ring (keeps top-center clear!)
      const lx = ox - rx;
      if (lx > 28 && lx < w - 28 && rx > 58) {
        const txt = ring.label;
        ctx.font = '600 10px "Noto Serif SC", Georgia, serif';
        const tw = ctx.measureText(txt).width;
        ctx.fillStyle = 'rgba(11, 16, 30, 0.84)';
        ctx.strokeStyle = `${ring.color}77`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.roundRect(lx - tw / 2 - 7, oy - 9, tw + 14, 18, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = ring.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, lx, oy + 0.5);
      }
    }
    ctx.restore();
  }
  ctx.restore();

  // 3. Interactive Click Sonar Ripples
  for (const rip of ripples) {
    const age = (nowMs - rip.bornMs) / rip.durationMs;
    if (age < 0 || age > 1) continue;
    const rx = w / 2 + (rip.wx - cam.x) * cam.zoom;
    const ry = h / 2 + (rip.wy - cam.y) * cam.zoom;
    const radius = (18 + age * 210) * Math.max(0.55, cam.zoom);
    ctx.save();
    ctx.strokeStyle = `rgba(247, 212, 126, ${((1 - age) * 0.58).toFixed(3)})`;
    ctx.lineWidth = 1.6 * (1 - age * 0.5);
    ctx.beginPath();
    ctx.arc(rx, ry, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Track placed labels to prevent overlaps
  const placedLabels: { x: number; y: number; w: number; h: number }[] = [];
  const canPlaceLabel = (x: number, y: number, lw: number, lh: number) => {
    if (x < 4 || y < 4 || x + lw > w - 4 || y + lh > h - 4) return false;
    for (const box of placedLabels) {
      if (x < box.x + box.w + 4 && x + lw + 4 > box.x && y < box.y + box.h + 2 && y + lh + 2 > box.y) {
        return false;
      }
    }
    placedLabels.push({ x, y, w: lw, h: lh });
    return true;
  };

  // Pre-project all stars once
  const screenPos = new Map<string, { x: number; y: number }>();
  for (const node of st.allStarNodes) {
    screenPos.set(node.id, projectStarNode(node, w, h, cam, parallaxEnabled));
  }

  // 4. Uncharted Mystery Starfield & Exploration Clue Dotted Trajectories (NEVER reveals unowned names!)
  if (st.showUnchartedMist) {
    // 4A. Faint shimmering uncollected stars across the 200-star universe
    for (const node of st.allStarNodes) {
      if (st.ownedIdSet.has(node.id)) continue;
      const pt = screenPos.get(node.id);
      if (!pt || pt.x < -20 || pt.x > w + 20 || pt.y < -20 || pt.y > h + 20) continue;
      const isClue = st.clueMysteryIds.has(node.id);
      const epochMatch = st.activeEpochFilter === 'all' || st.activeEpochFilter === node.epoch;
      const domainMatch = st.activeDomainFilter === 'all' || st.activeDomainFilter === node.domain;
      const baseAlpha = isClue ? 0.58 : 0.22;
      const pulse = parallaxEnabled ? 0.76 + 0.24 * Math.sin(timeSec * 2.1 + node.phase) : 1;

      ctx.save();
      ctx.globalAlpha = baseAlpha * pulse * (epochMatch && domainMatch ? 1 : 0.22);
      const clusterCol = DOMAIN_CLUSTERS[node.domain].color;
      const mr = isClue ? 4.4 : 2.1;

      const mg = ctx.createRadialGradient(pt.x, pt.y, 0.4, pt.x, pt.y, mr * 3.2);
      mg.addColorStop(0, isClue ? '#ffefc4' : clusterCol);
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, mr * 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isClue ? '#ffe6a8' : '#b8c8e8';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isClue ? 2.4 : 1.25, 0, Math.PI * 2);
      ctx.fill();

      // Soft pulsing `?` mystery beacon for uncollected members of partially-discovered clue bonds
      if (isClue && (st.selectedBondId || cam.zoom >= cam.baseZoom * 0.95)) {
        ctx.strokeStyle = 'rgba(255, 226, 152, 0.55)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2.5, 3]);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 9.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 9px "Cinzel", serif';
        ctx.fillStyle = '#ffebb5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', pt.x, pt.y - 13);
      }
      ctx.restore();
    }

    // 4B. Delicate misty dotted clue links reaching from owned stars to `?` mystery partners
    for (let cIdx = 0; cIdx < st.clueBonds.length; cIdx++) {
      const bond = st.clueBonds[cIdx];
      const isSelected = st.selectedBondId === bond.id;
      if (!isSelected && st.hasSelection) continue;
      bond.edges.forEach(([aId, bId], eIdx) => {
        const aOwned = st.ownedIdSet.has(aId);
        const bOwned = st.ownedIdSet.has(bId);
        if (!aOwned && !bOwned) return;
        const pa = screenPos.get(aId);
        const pb = screenPos.get(bId);
        if (!pa || !pb) return;
        const bend = (cIdx % 2 === 0 ? 1 : -1) * (15 + eIdx * 6) * Math.min(1.4, cam.zoom + 0.4);
        const { cx, cy } = getArcControlPoint(pa.x, pa.y, pb.x, pb.y, bend);
        ctx.save();
        ctx.strokeStyle = isSelected ? 'rgba(255, 224, 146, 0.52)' : 'rgba(182, 204, 240, 0.2)';
        ctx.lineWidth = isSelected ? 1.5 : 0.95;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(cx, cy, pb.x, pb.y);
        ctx.stroke();
        ctx.restore();
      });
    }
  }

  // 5. Completed Bond Starlight Bridges (luminous braided geodesic arcs!)
  for (let bIdx = 0; bIdx < st.completedBonds.length; bIdx++) {
    const bond = st.completedBonds[bIdx];
    const isHighlighted = !st.hasSelection || st.highlightedBondSet.has(bond.id);
    const isSelected = st.selectedBondId === bond.id;
    const isLighting = lightingAnim?.bondId === bond.id;
    const animElapsed = isLighting ? nowMs - lightingAnim!.startMs : 0;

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

      const bend = (bIdx % 2 === 0 ? 1 : -1) * (18 + eIdx * 7) * Math.min(1.4, cam.zoom + 0.4);
      const { cx, cy } = getArcControlPoint(pa.x, pa.y, pb.x, pb.y, bend);

      let drawProgress = 1;
      if (isLighting) {
        const edgeStart = eIdx * 340;
        const edgeDur = 660;
        const rawT = clamp((animElapsed - edgeStart) / edgeDur, 0, 1);
        drawProgress = 1 - Math.pow(1 - rawT, 3);
        if (drawProgress <= 0.001) return;
      }

      const traceCurve = () => {
        ctx.beginPath();
        if (drawProgress >= 0.999) {
          ctx.moveTo(pa.x, pa.y);
          ctx.quadraticCurveTo(cx, cy, pb.x, pb.y);
        } else {
          const steps = 22;
          ctx.moveTo(pa.x, pa.y);
          for (let s = 1; s <= steps; s++) {
            const pt = quadPoint(pa.x, pa.y, cx, cy, pb.x, pb.y, (s / steps) * drawProgress);
            ctx.lineTo(pt.x, pt.y);
          }
        }
      };

      ctx.save();
      ctx.lineCap = 'round';
      // Wide nebula glow halo
      ctx.globalAlpha = (isHighlighted ? (isSelected || isLighting ? 0.42 : 0.28) : 0.08);
      ctx.strokeStyle = bond.color;
      ctx.lineWidth = isSelected || isLighting ? 9 : 5.5;
      traceCurve();
      ctx.stroke();

      // Golden luminous core filament
      ctx.globalAlpha = isHighlighted ? (isSelected || isLighting ? 0.98 : 0.85) : 0.2;
      ctx.strokeStyle = isSelected || isLighting ? '#fff5cc' : bond.color;
      ctx.lineWidth = isSelected || isLighting ? 2.4 : 1.5;
      traceCurve();
      ctx.stroke();

      // Traveling comet head during lighting animation OR dual ambient stardust pulses
      if (isLighting && drawProgress < 0.995) {
        const tip = quadPoint(pa.x, pa.y, cx, cy, pb.x, pb.y, drawProgress);
        const cg = ctx.createRadialGradient(tip.x, tip.y, 0.5, tip.x, tip.y, 17);
        cg.addColorStop(0, 'rgba(255, 255, 248, 1)');
        cg.addColorStop(0.35, 'rgba(255, 224, 134, 0.9)');
        cg.addColorStop(1, 'rgba(255, 200, 90, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 17, 0, Math.PI * 2);
        ctx.fill();
      } else if (isLighting && drawProgress >= 0.995) {
        const arrivalAge = (animElapsed - (eIdx * 340 + 660)) / 720;
        if (arrivalAge >= 0 && arrivalAge <= 1) {
          ctx.strokeStyle = `rgba(255, 232, 158, ${(1 - arrivalAge) * 0.95})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pb.x, pb.y, 12 + arrivalAge * 34, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (parallaxEnabled && isHighlighted) {
        for (const offset of [0, 0.5]) {
          const pulseT = (timeSec * 0.26 + bIdx * 0.17 + eIdx * 0.31 + offset) % 1;
          const pt = quadPoint(pa.x, pa.y, cx, cy, pb.x, pb.y, pulseT);
          const pg = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, 7);
          pg.addColorStop(0, 'rgba(255, 252, 232, 0.96)');
          pg.addColorStop(1, 'rgba(255, 224, 134, 0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    });

    // Floating jewel bond nameplate (cleanly avoids clutter when many bonds are lit at panorama zoom)
    const showBondPill =
      isSelected ||
      isLighting ||
      (!st.hasSelection &&
        (st.completedBonds.length <= 5 ? cam.zoom >= cam.baseZoom * 0.92 : cam.zoom >= cam.baseZoom * 1.28));
    if (validPts > 0 && showBondPill) {
      ctx.save();
      ctx.globalAlpha = isSelected || isLighting ? 0.98 : 0.88;
      ctx.font = '700 11px "Noto Serif SC", Georgia, serif';
      const labelText = `✦ ${bond.name}`;
      const tw = ctx.measureText(labelText).width;
      const pw = tw + 18;
      const ph = 22;
      const px = clamp(centroidX - pw / 2, 10, w - pw - 10);
      const py = isSelected || isLighting ? Math.max(12, topY - 56) : centroidY - ph / 2;

      if (canPlaceLabel(px, py, pw, ph) || isSelected || isLighting) {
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
      ctx.restore();
    }
  }

  // 6. Collected Stars — Gilded Celestial Portrait Medallions & Radiant Stars!
  const drawOrder = [...st.ownedStarNodes].sort((a, b) => {
    const aSel = a.id === st.selectedCharId || a.id === st.hoveredCharId ? 1 : 0;
    const bSel = b.id === st.selectedCharId || b.id === st.hoveredCharId ? 1 : 0;
    if (aSel !== bSel) return aSel - bSel;
    return a.magnitude - b.magnitude;
  });

  for (const node of drawOrder) {
    const pt = screenPos.get(node.id);
    if (!pt || pt.x < -70 || pt.x > w + 70 || pt.y < -70 || pt.y > h + 70) continue;

    const char = CHARACTER_MAP[node.id];
    if (!char) continue;

    const isSelected = st.selectedCharId === node.id;
    const isHovered = st.hoveredCharId === node.id;
    const isHighlighted = !st.hasSelection || st.highlightedCharSet.has(node.id);
    const domainMatch = st.activeDomainFilter === 'all' || st.activeDomainFilter === node.domain;
    const epochMatch = st.activeEpochFilter === 'all' || st.activeEpochFilter === node.epoch;
    const isLitUp = (isHighlighted && domainMatch && epochMatch) || isSelected || isHovered;
    const palette = STAR_RARITY_COLOR[node.rarity];

    const twinkle = parallaxEnabled ? 0.92 + 0.12 * Math.sin(timeSec * 2.1 + node.phase) : 1;
    const zoomFactor = clamp(Math.pow(cam.zoom / 0.55, 0.58), 0.58, 1.55);
    const isMajor = node.rarity === 'UR' || node.rarity === 'EX' || node.rarity === 'SSR';
    const showMedallion =
      isMajor || isSelected || isHovered || cam.zoom >= cam.baseZoom * 1.45 || st.ownedStarNodes.length <= 16;

    let birthScale = 1;
    let birthWave = -1;
    if (birthAnim?.starIds.has(node.id)) {
      const age = clamp((nowMs - birthAnim.startMs) / birthAnim.durationMs, 0, 1);
      birthScale = age < 0.3 ? 0.25 + (age / 0.3) * 1.35 : 1.6 - ((age - 0.3) / 0.7) * 0.6;
      birthWave = age;
    }

    // Check if an active click sonar ripple is washing over this star right now!
    let sonarBoost = 0;
    const { wx, wy } = getStarWorldPos(node, blend);
    for (const rip of ripples) {
      const age = (nowMs - rip.bornMs) / rip.durationMs;
      if (age < 0 || age > 1) continue;
      const distW = Math.hypot(wx - rip.wx, wy - rip.wy);
      const waveR = (18 + age * 210) / Math.max(0.4, cam.zoom) * Math.max(0.55, cam.zoom);
      if (Math.abs(distW - waveR) < 42) {
        sonarBoost = Math.max(sonarBoost, (1 - age) * 0.55);
      }
    }

    const medalR = showMedallion
      ? (node.rarity === 'UR' || node.rarity === 'EX'
          ? 14.5
          : node.rarity === 'SSR'
            ? 11.8
            : 9.8) *
        zoomFactor *
        (isSelected || isHovered ? 1.24 : 1) *
        birthScale *
        (1 + sonarBoost * 0.16)
      : node.magnitude * zoomFactor * (isSelected || isHovered ? 1.3 : 1) * birthScale;

    ctx.save();
    ctx.globalAlpha = isLitUp ? 1 : 0.2;

    // Outer celestial corona glow
    const coronaR = medalR * (showMedallion ? 2.45 : 3.9) * twinkle;
    const cg = ctx.createRadialGradient(pt.x, pt.y, medalR * 0.3, pt.x, pt.y, coronaR);
    cg.addColorStop(0, `${palette.halo}cc`);
    cg.addColorStop(0.45, `${palette.halo}36`);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, coronaR, 0, Math.PI * 2);
    ctx.fill();

    // 4-point optical starlight flare spikes behind UR / EX / SSR / selected stars
    if (isMajor || isSelected || isHovered) {
      const spikeLen = medalR * (node.rarity === 'UR' || node.rarity === 'EX' ? 2.45 : 1.9) * twinkle;
      ctx.strokeStyle = `${palette.core}bb`;
      ctx.lineWidth = node.rarity === 'UR' || node.rarity === 'EX' ? 1.25 : 0.9;
      ctx.beginPath();
      ctx.moveTo(pt.x - spikeLen, pt.y);
      ctx.lineTo(pt.x + spikeLen, pt.y);
      ctx.moveTo(pt.x, pt.y - spikeLen);
      ctx.lineTo(pt.x, pt.y + spikeLen);
      ctx.stroke();
    }

    // Rotating orbital satellite ring for UR & EX stars!
    if ((node.rarity === 'UR' || node.rarity === 'EX') && showMedallion) {
      const orbitR = medalR + 5.5;
      ctx.strokeStyle = `${palette.ring}7a`;
      ctx.lineWidth = 0.9;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (parallaxEnabled) {
        const satA = timeSec * 1.15 + node.phase;
        ctx.fillStyle = '#fff9de';
        ctx.beginPath();
        ctx.arc(pt.x + Math.cos(satA) * orbitR, pt.y + Math.sin(satA) * orbitR, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (showMedallion) {
      // Framed Celestial Portrait Medallion!
      const img = getCachedPortrait(char.portraitUrl, onAssetLoaded);
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, medalR, 0, Math.PI * 2);
      ctx.fillStyle = '#181410';
      ctx.fill();
      if (img && img.naturalWidth > 0) {
        ctx.clip();
        // Cover-crop toward upper portrait face
        const scale = Math.max((medalR * 2) / img.naturalWidth, (medalR * 2) / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, pt.x - dw / 2, pt.y - dh * 0.38, dw, dh);
      } else {
        // Fallback luminous monogram while portrait loads
        ctx.fillStyle = palette.halo;
        ctx.font = `700 ${Math.round(medalR * 0.9)}px "Noto Serif SC", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(char.name.slice(0, 1), pt.x, pt.y + 1);
      }
      ctx.restore();

      // Double gilded metallic medallion bezel
      ctx.strokeStyle = isSelected ? '#ffffff' : palette.ring;
      ctx.lineWidth = isSelected || isHovered ? 2.5 : node.rarity === 'UR' || node.rarity === 'EX' ? 2.1 : 1.65;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, medalR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 250, 232, 0.65)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(2, medalR - 2.2), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Compact radiant jewel star for distant low-tier stars
      ctx.fillStyle = palette.core;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(2.6, medalR * 0.64), 0, Math.PI * 2);
      ctx.fill();
    }

    // Active selection / bond highlight compass halo
    if (isSelected || isHovered || (st.selectedBondId && st.highlightedCharSet.has(node.id))) {
      ctx.strokeStyle = isSelected ? '#ffe594' : `${palette.halo}e6`;
      ctx.lineWidth = isSelected ? 2 : 1.3;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, medalR + 7.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Star-birth shockwave ring
    if (birthWave >= 0 && birthWave < 1) {
      ctx.strokeStyle = `rgba(255, 232, 164, ${(1 - birthWave) * 0.94})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, medalR + birthWave * 42, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Non-overlapping star nameplate
    const forceLabel =
      isSelected ||
      isHovered ||
      (st.hasSelection && st.highlightedCharSet.has(node.id)) ||
      st.ownedStarNodes.length <= 28;
    const eligibleLabel =
      forceLabel ||
      node.rarity === 'UR' ||
      node.rarity === 'EX' ||
      (node.rarity === 'SSR' && cam.zoom >= cam.baseZoom * 1.02) ||
      cam.zoom >= cam.baseZoom * 1.55;

    const compactOverview = w < 500 && cam.zoom <= cam.baseZoom * 1.1 && !forceLabel;
    if (!compactOverview && eligibleLabel && isLitUp) {
      const name = getStarShortName(char);
      ctx.font =
        isSelected || isHovered || node.rarity === 'UR' || node.rarity === 'EX'
          ? '700 11.5px "Noto Serif SC", Georgia, serif'
          : '600 10.5px "Noto Serif SC", Georgia, serif';
      const tw = ctx.measureText(name).width;
      const lx = pt.x - tw / 2;
      const ly = pt.y + medalR + 7;
      if (canPlaceLabel(lx - 4, ly - 1, tw + 8, 15) || isSelected || isHovered) {
        ctx.fillStyle = 'rgba(7, 11, 22, 0.72)';
        ctx.beginPath();
        ctx.roundRect(lx - 5, ly - 1.5, tw + 10, 15.5, 7);
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = isSelected || isHovered ? '#ffffff' : palette.label;
        ctx.fillText(name, pt.x, ly + 0.5);
      }
    }

    ctx.restore();
  }

  // 7. Interactive Pointer Stardust Trail Particles (topmost subtle gold sparkles)
  if (parallaxEnabled && stardust.length > 0) {
    for (const m of stardust) {
      const age = (nowMs - m.bornMs) / m.lifeMs;
      if (age < 0 || age > 1) continue;
      const mx = m.x + m.vx * age;
      const my = m.y + m.vy * age;
      const alpha = (1 - age) * 0.85;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.hue;
      ctx.beginPath();
      ctx.arc(mx, my, m.size * (1 - age * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
