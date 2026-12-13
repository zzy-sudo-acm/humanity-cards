import { CHARACTER_BONDS, CHARACTER_CATALOG } from '../data/charactersCatalog';
import type { CharacterCardDefinition, CharacterRarity } from '../data/charactersSchema';

export type ConstellationDomain = CharacterCardDefinition['domain'];

export interface DomainClusterDef {
  id: ConstellationDomain;
  label: string;
  english: string;
  /** World center in observatory space (world spans roughly -900..900 x -560..560) */
  cx: number;
  cy: number;
  radius: number;
  /** Primary nebula / starlight pigment */
  color: string;
  rgb: [number, number, number];
  /** Short poetic subtitle for observatory legend */
  subtitle: string;
}

export const DOMAIN_CLUSTERS: Record<ConstellationDomain, DomainClusterDef> = {
  math: {
    id: 'math',
    label: '数学殿堂',
    english: 'AXIOM NEBULA',
    cx: -430,
    cy: -215,
    radius: 255,
    color: '#73b8ff',
    rgb: [0.32, 0.58, 0.96],
    subtitle: '公理、素数与可计算性星团',
  },
  science: {
    id: 'science',
    label: '科学革命',
    english: 'COSMOS ORBIT',
    cx: 410,
    cy: -210,
    radius: 265,
    color: '#ffd478',
    rgb: [0.95, 0.76, 0.36],
    subtitle: '力学、电磁、量子与生命星团',
  },
  arts: {
    id: 'arts',
    label: '文学艺术',
    english: 'MUSE HARMONICS',
    cx: -415,
    cy: 225,
    radius: 250,
    color: '#f2a498',
    rgb: [0.92, 0.52, 0.48],
    subtitle: '诗画、交响与人文星团',
  },
  history: {
    id: 'history',
    label: '历史思想',
    english: 'AXIAL MERIDIAN',
    cx: 385,
    cy: 220,
    radius: 260,
    color: '#7ad6a8',
    rgb: [0.34, 0.78, 0.58],
    subtitle: '轴心哲思与文明史诗星团',
  },
  anomaly: {
    id: 'anomaly',
    label: '异常档案',
    english: 'SECTOR 404 RIFT',
    cx: 0,
    cy: 12,
    radius: 92,
    color: '#5df5d8',
    rgb: [0.22, 0.92, 0.80],
    subtitle: '第404区深空奇点裂隙',
  },
};

export const DOMAIN_CLUSTER_LIST: DomainClusterDef[] = [
  DOMAIN_CLUSTERS.math,
  DOMAIN_CLUSTERS.science,
  DOMAIN_CLUSTERS.arts,
  DOMAIN_CLUSTERS.history,
  DOMAIN_CLUSTERS.anomaly,
];

export type ConstellationEpoch = 'ancient' | 'medieval' | 'early-modern' | 'modern';

export interface EpochRingDef {
  id: ConstellationEpoch;
  label: string;
  rangeLabel: string;
  radius: number;
  color: string;
}

export const EPOCH_RINGS: EpochRingDef[] = [
  { id: 'ancient', label: '古代轴心', rangeLabel: '公元前 — 500', radius: 145, color: '#f3cf7a' },
  { id: 'medieval', label: '中古交融', rangeLabel: '501 — 1450', radius: 265, color: '#8cd9b8' },
  { id: 'early-modern', label: '近世觉醒', rangeLabel: '1451 — 1840', radius: 395, color: '#8cc4ff' },
  { id: 'modern', label: '现代星海', rangeLabel: '1841 — 当代', radius: 520, color: '#f2a4b8' },
];

export interface StarNode3D {
  id: string;
  domain: ConstellationDomain;
  rarity: CharacterRarity;
  /** Stable observatory world coordinates (-900..900, -560..560) for Cluster Atlas view */
  x: number;
  y: number;
  /** Stable chronological orbit coordinates for Epoch Orrery (时空星轨) view */
  tx: number;
  ty: number;
  /** Historical epoch bucket parsed from character.era */
  epoch: ConstellationEpoch;
  /** Approximate birth/activity year for chronological ordering */
  year: number;
  /** Subtle celestial depth plane (-1.0 far .. +1.0 near) for gentle 3D parallax */
  z: number;
  /** Visual base star magnitude radius (px at zoom=1) */
  magnitude: number;
  /** Deterministic twinkle phase offset (radians) */
  phase: number;
  /** Number of bonds this character belongs to */
  bondDegree: number;
}

export function parseEraStartYear(era: string): number {
  const head = era.split(/\s—\s|·/)[0].trim();
  const match = head.match(/^(?:约)?(?:公元)?(前)?(\d{1,4})(世纪)?/);
  if (!match) return 1990;
  const val = Number(match[2]);
  return (match[1] ? -1 : 1) * (match[3] ? val * 100 - 50 : val);
}

export function classifyEpoch(year: number): ConstellationEpoch {
  if (year <= 500) return 'ancient';
  if (year <= 1450) return 'medieval';
  if (year <= 1840) return 'early-modern';
  return 'modern';
}

const RARITY_RANK: Record<CharacterRarity, number> = {
  EX: 0,
  UR: 1,
  SSR: 2,
  SR: 3,
  R: 4,
  N: 5,
};

const RARITY_MAGNITUDE: Record<CharacterRarity, number> = {
  EX: 8.6,
  UR: 8.2,
  SSR: 6.4,
  SR: 5.1,
  R: 4.3,
  N: 3.6,
};

/** Deterministic hash in [0, 1) from a string ID */
function hashUnit(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h >>> 0) / 4294967296;
}

/**
 * Builds a permanent, mathematically deterministic 3D star-map layout over the full 200-figure catalog.
 *
 * Stability guarantee:
 * Because coordinates are derived statically from the complete catalog + bond graph structure
 * (never from the player's current owned subset), collecting a new figure NEVER causes existing
 * stars to jump or drift — each newly acquired character simply ignites at its pre-ordained coordinate.
 *
 * Aesthetic structure:
 * - Each of the 5 domains occupies its own distinct astronomical cluster with golden-angle phyllotaxis
 *   radial shells: UR/SSR luminaries anchor inner radiant orbits, SR/R/N form graceful spiral arms.
 * - A bounded deterministic relaxation pass gently pulls intra-domain bond partners into cohesive
 *   constellation neighborhoods while enforcing strict minimum angular/Euclidean star separation.
 */
export function buildConstellationLayout(): Record<string, StarNode3D> {
  const bondDegreeMap = new Map<string, number>();
  const neighbors = new Map<string, Set<string>>();

  for (const bond of CHARACTER_BONDS) {
    for (const id of bond.characterIds) {
      bondDegreeMap.set(id, (bondDegreeMap.get(id) ?? 0) + 1);
    }
    for (const [a, b] of bond.edges) {
      if (!neighbors.has(a)) neighbors.set(a, new Set());
      if (!neighbors.has(b)) neighbors.set(b, new Set());
      neighbors.get(a)!.add(b);
      neighbors.get(b)!.add(a);
    }
  }

  // Group characters by domain, sorted stably so inner orbits hold highest-rarity & bond-rich figures
  const byDomain = new Map<ConstellationDomain, CharacterCardDefinition[]>();
  for (const cluster of DOMAIN_CLUSTER_LIST) byDomain.set(cluster.id, []);
  for (const c of CHARACTER_CATALOG) byDomain.get(c.domain)!.push(c);

  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // ~2.399963 rad
  const nodes: Record<string, StarNode3D> = {};

  for (const cluster of DOMAIN_CLUSTER_LIST) {
    const members = byDomain.get(cluster.id)!;
    members.sort((a, b) => {
      const rDiff = RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];
      if (rDiff !== 0) return rDiff;
      const dDiff = (bondDegreeMap.get(b.id) ?? 0) - (bondDegreeMap.get(a.id) ?? 0);
      if (dDiff !== 0) return dDiff;
      return a.number - b.number;
    });

    const total = members.length;
    // Domain-specific base rotation so spiral arms open outward gracefully toward observatory rim
    const baseAngle =
      cluster.id === 'math'
        ? 0.45
        : cluster.id === 'science'
          ? 2.1
          : cluster.id === 'arts'
            ? -0.8
            : cluster.id === 'history'
              ? 1.25
              : 0.35;

    members.forEach((char, idx) => {
      const degree = bondDegreeMap.get(char.id) ?? 0;
      const jitter = (hashUnit(char.id) - 0.5) * 0.14;
      let x: number;
      let y: number;

      if (cluster.id === 'anomaly') {
        // Twin binary singularity stars orbiting the central Sector 404 rift
        const angle = idx * Math.PI + 0.42;
        const dist = 42;
        x = cluster.cx + Math.cos(angle) * dist;
        y = cluster.cy + Math.sin(angle) * dist * 0.72;
      } else {
        // Golden-angle Vogel spiral with gentle elliptical breath
        const norm = (idx + 0.65) / total;
        const r = Math.sqrt(norm) * (cluster.radius * 0.92) + (idx === 0 ? 12 : 24);
        const theta = baseAngle + idx * GOLDEN_ANGLE + jitter;
        x = cluster.cx + Math.cos(theta) * r * 1.12;
        y = cluster.cy + Math.sin(theta) * r * 0.86;
      }

      // Higher-rarity stars float slightly closer in Z depth for subtle parallax prominence
      const rarityDepthBias = (2.5 - RARITY_RANK[char.rarity]) * 0.18;
      const z = Math.max(-0.95, Math.min(0.95, (hashUnit(`${char.id}-z`) * 1.3 - 0.65) + rarityDepthBias));

      const year = parseEraStartYear(char.era);
      const epoch = classifyEpoch(year);

      nodes[char.id] = {
        id: char.id,
        domain: char.domain,
        rarity: char.rarity,
        x,
        y,
        tx: x,
        ty: y,
        epoch,
        year,
        z,
        magnitude: RARITY_MAGNITUDE[char.rarity],
        phase: hashUnit(`${char.id}-ph`) * Math.PI * 2,
        bondDegree: degree,
      };
    });
  }

  // Deterministic bounded relaxation:
  // 1) Gently attract intra-domain bond partners so constellations read as crisp asterisms
  // 2) Enforce generous minimum star separation (34 world units) so 200/200 never overlaps
  const allNodes = Object.values(nodes);
  const MIN_DIST = 34;

  for (let iter = 0; iter < 28; iter++) {
    // Bond attraction within the same cluster (cross-domain bonds stay crisp long galactic bridges!)
    for (const node of allNodes) {
      const nb = neighbors.get(node.id);
      if (!nb) continue;
      let fx = 0;
      let fy = 0;
      for (const otherId of nb) {
        const other = nodes[otherId];
        if (!other || other.domain !== node.domain) continue;
        const dx = other.x - node.x;
        const dy = other.y - node.y;
        const dist = Math.hypot(dx, dy);
        const ideal = 82;
        if (dist > ideal) {
          const pull = Math.min(10, (dist - ideal) * 0.045);
          fx += (dx / dist) * pull;
          fy += (dy / dist) * pull;
        }
      }
      node.x += fx;
      node.y += fy;
    }

    // Pairwise repulsion for airy spacing
    for (let i = 0; i < allNodes.length; i++) {
      const a = allNodes[i];
      for (let j = i + 1; j < allNodes.length; j++) {
        const b = allNodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < MIN_DIST) {
          const safeDist = Math.max(0.1, dist);
          const push = (MIN_DIST - safeDist) * 0.52;
          const ux = dx / safeDist;
          const uy = dy / safeDist;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }

    // Keep each star smoothly anchored inside its domain cluster boundary
    for (const node of allNodes) {
      const c = DOMAIN_CLUSTERS[node.domain];
      const dx = (node.x - c.cx) / 1.14;
      const dy = (node.y - c.cy) / 0.88;
      const dist = Math.hypot(dx, dy);
      const maxR = c.radius * 0.96;
      if (dist > maxR) {
        const scale = maxR / dist;
        node.x = c.cx + dx * scale * 1.14;
        node.y = c.cy + dy * scale * 0.88;
      }
    }
  }

  // Compute Chronological Epoch Orrery coordinates (concentric golden timeline rings by historical era & domain sector!)
  const domainSectorOffset: Record<ConstellationDomain, number> = {
    math: -Math.PI * 0.72,
    science: -Math.PI * 0.22,
    history: Math.PI * 0.28,
    arts: Math.PI * 0.78,
    anomaly: -Math.PI * 0.5,
  };
  const byEpoch = new Map<ConstellationEpoch, StarNode3D[]>();
  for (const ring of EPOCH_RINGS) byEpoch.set(ring.id, []);
  for (const node of allNodes) {
    if (node.domain === 'anomaly') {
      const a = node.id === 'CHAR-404A' ? -0.55 : Math.PI - 0.55;
      node.tx = Math.round(Math.cos(a) * 52 * 10) / 10;
      node.ty = Math.round(Math.sin(a) * 52 * 10) / 10;
    } else {
      byEpoch.get(node.epoch)!.push(node);
    }
  }
  for (const ring of EPOCH_RINGS) {
    const list = byEpoch.get(ring.id)!;
    // Group smoothly by domain quadrant then sort by year & rarity so same-era figures form crisp arcs
    const domainOrder: ConstellationDomain[] = ['math', 'science', 'history', 'arts'];
    list.sort((a, b) => {
      const dDiff = domainOrder.indexOf(a.domain) - domainOrder.indexOf(b.domain);
      if (dDiff !== 0) return dDiff;
      if (a.year !== b.year) return a.year - b.year;
      return RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];
    });
    const perDomain = new Map<ConstellationDomain, StarNode3D[]>();
    for (const d of domainOrder) perDomain.set(d, []);
    for (const n of list) perDomain.get(n.domain)?.push(n);

    for (const d of domainOrder) {
      const group = perDomain.get(d)!;
      const baseTheta = domainSectorOffset[d];
      const arcSpan = Math.PI * 0.42;
      group.forEach((n, idx) => {
        const frac = group.length <= 1 ? 0.5 : idx / (group.length - 1);
        const theta = baseTheta + (frac - 0.5) * arcSpan;
        // Stagger radial bands slightly so dense eras never crowd
        const radialBand = ((idx % 3) - 1) * 26 + (RARITY_RANK[n.rarity] <= 2 ? -8 : 6);
        const rad = ring.radius + radialBand;
        n.tx = Math.round(Math.cos(theta) * rad * 1.24 * 10) / 10;
        n.ty = Math.round(Math.sin(theta) * rad * 0.86 * 10) / 10;
      });
    }
  }

  // Round to crisp 0.1 world precision
  for (const node of allNodes) {
    node.x = Math.round(node.x * 10) / 10;
    node.y = Math.round(node.y * 10) / 10;
  }

  return nodes;
}

export const CONSTELLATION_NODES = buildConstellationLayout();

/**
 * Legacy-compatible 2D position export (0..1200 x 0..780) verified by scripts/verify-phase3.mjs.
 * Maps our deterministic 3D world layout linearly into standard viewport coordinates.
 */
export function buildDefaultPositions(): Record<string, { x: number; y: number }> {
  const result: Record<string, { x: number; y: number }> = {};
  for (const [id, node] of Object.entries(CONSTELLATION_NODES)) {
    result[id] = {
      x: Math.round((600 + node.x * 0.68) * 10) / 10,
      y: Math.round((390 + node.y * 0.68) * 10) / 10,
    };
  }
  return result;
}
