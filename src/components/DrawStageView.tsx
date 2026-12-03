import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PACKS, PACK_MAP, PACK_TIER_META } from '../config/packs';
import { NEWTON_CHARACTER } from '../data/charactersSchema';
import { RARITY_DISPLAY_META } from '../data/charactersCatalog';
import { soundEngine } from '../engine/soundEngine';
import type { DrawnCharacterResult } from '../hooks/useMuseumGameState';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import type { PackDefinition, PackId } from '../types/game';
import { CharacterCard3D } from './CharacterCard3D';
import {
  getPackShimmerMeta,
  TactilePack3D,
  type TearDirection,
  type TearStatusSnapshot,
} from './TactilePack3D';

type ShelfTab = 'permanent' | 'rotating' | 'inventory' | 'all';
type DrawFlowPhase =
  | 'sealed'
  | 'extracting'
  | 'gravity'
  | 'prism'
  | 'climax'
  | 'hero-triumph'
  | 'pack-results';

interface DrawStageViewProps {
  coins: number;
  rotatingShelfIds: PackId[];
  packInventory: Partial<Record<PackId, number>>;
  canOpenPack: (packId: PackId) => { ok: boolean; usesInventory: boolean; cost: number };
  onOpenPack: (
    packId: PackId,
    options?: { forceNewtonShowcase?: boolean }
  ) => DrawnCharacterResult[] | null;
  onRefreshRotating: () => void;
  onClaimStipend: () => void;
  onJumpToVault: () => void;
}

interface WarpStar {
  x: number;
  y: number;
  z: number;
  pz: number;
  color: string;
  size: number;
}

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  angularVel: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'orbit' | 'prism-ray' | 'burst-star' | 'foil-ribbon' | 'ambient';
  rot: number;
  rotVel: number;
}

const PRISM_COLORS = ['#ff5578', '#ffa63d', '#ffe85c', '#3ee8b2', '#42d0ff', '#7e8aff', '#c078ff'];
const GOLD_COLORS = ['#fff9de', '#ffd86b', '#f0b63e', '#ffecb3', '#ffffff'];

const FLOATING_FORMULAS = [
  { text: 'F = G · m₁m₂ / r²', top: '16%', left: '10%', delay: '0.1s' },
  { text: 'd/dx (xⁿ) = n·xⁿ⁻¹', top: '24%', right: '10%', delay: '0.35s' },
  { text: 'F = dp / dt', bottom: '24%', left: '12%', delay: '0.55s' },
  { text: 'OPTICKS · 1704', bottom: '20%', right: '11%', delay: '0.25s' },
];

export const DrawStageView: React.FC<DrawStageViewProps> = ({
  coins,
  rotatingShelfIds,
  packInventory,
  canOpenPack,
  onOpenPack,
  onRefreshRotating,
  onClaimStipend,
  onJumpToVault,
}) => {
  const [shelfTab, setShelfTab] = useState<ShelfTab>('permanent');
  const [packDrawerOpen, setPackDrawerOpen] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<PackId>('domain-math-science');

  const [phase, setPhase] = useState<DrawFlowPhase>('sealed');
  const [breached, setBreached] = useState(false);
  const [runId, setRunId] = useState(0);
  const [packResetKey, setPackResetKey] = useState(0);
  const [demoRip, setDemoRip] = useState<{ id: number; direction: TearDirection } | null>(null);
  const [tearStatus, setTearStatus] = useState<TearStatusSnapshot>({
    progress: 0,
    direction: null,
    tornOff: false,
    isTearing: false,
  });

  // Current pack pull results & interactive flip states
  const [results, setResults] = useState<DrawnCharacterResult[]>([]);
  const [revealedMask, setRevealedMask] = useState<boolean[]>([]);
  const [heroChar, setHeroChar] = useState<CharacterCardDefinition>(NEWTON_CHARACTER);
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [inspectResultCard, setInspectResultCard] = useState<CharacterCardDefinition | null>(null);
  const [inspectResultFlipped, setInspectResultFlipped] = useState(false);
  const forceNewtonNextRef = useRef(false);

  // Canvas & timers
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef<DrawFlowPhase>('sealed');
  const breachedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const particlesRef = useRef<FxParticle[]>([]);
  const warpStarsRef = useRef<WarpStar[]>([]);
  const burstRunRef = useRef(-1);

  phaseRef.current = phase;
  breachedRef.current = breached;

  const selectedPack: PackDefinition = PACK_MAP[selectedPackId] ?? PACKS[0];
  const affordInfo = canOpenPack(selectedPack.id);

  const inventoryPackIds = useMemo(
    () =>
      (Object.keys(packInventory) as PackId[]).filter((id) => (packInventory[id] ?? 0) > 0),
    [packInventory]
  );

  const totalInventoryPacks = useMemo(
    () => inventoryPackIds.reduce((sum, id) => sum + (packInventory[id] ?? 0), 0),
    [inventoryPackIds, packInventory]
  );

  const shelfPacks = useMemo(() => {
    if (shelfTab === 'permanent') {
      return PACKS.filter((p) => p.shelfCategory === 'permanent');
    }
    if (shelfTab === 'rotating') {
      return rotatingShelfIds.map((id) => PACK_MAP[id]).filter(Boolean);
    }
    if (shelfTab === 'inventory') {
      return inventoryPackIds.map((id) => PACK_MAP[id]).filter(Boolean);
    }
    return [...PACKS].sort((a, b) => a.catalogOrder - b.catalogOrder);
  }, [inventoryPackIds, rotatingShelfIds, shelfTab]);

  // Quick carousel stepping across unlocked/affordable packs right on the minimalist tabletop
  const carouselPool = useMemo(() => {
    const ownedIds = inventoryPackIds;
    const baseIds = [
      ...ownedIds,
      ...PACKS.filter((p) => p.shelfCategory === 'permanent').map((p) => p.id),
      ...rotatingShelfIds,
    ];
    return Array.from(new Set(baseIds));
  }, [inventoryPackIds, rotatingShelfIds]);

  const stepCarouselPack = (delta: number) => {
    soundEngine.playClick();
    const list = carouselPool.length > 0 ? carouselPool : PACKS.map((p) => p.id);
    const idx = list.indexOf(selectedPackId);
    const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
    setSelectedPackId(list[nextIdx]);
    setPackResetKey((k) => k + 1);
  };

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const spawnSupernovaBurst = useCallback((w: number, h: number) => {
    const cx = w * 0.5;
    const cy = h * 0.48;
    const burst: FxParticle[] = [];
    for (let i = 0; i < 180; i++) {
      const ang = (Math.PI * 2 * i) / 180 + (Math.random() - 0.5) * 0.14;
      const speed = 3.5 + Math.random() * 19.5;
      const isPrism = i % 3 === 0;
      burst.push({
        x: cx + (Math.random() - 0.5) * 20,
        y: cy + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        angle: ang,
        radius: 0,
        angularVel: 0,
        size: isPrism ? 3.5 + Math.random() * 6 : 4.5 + Math.random() * 8.5,
        color: isPrism ? PRISM_COLORS[i % PRISM_COLORS.length] : GOLD_COLORS[i % GOLD_COLORS.length],
        alpha: 1,
        life: 0,
        maxLife: 95 + Math.random() * 85,
        kind: 'burst-star',
        rot: Math.random() * Math.PI * 2,
        rotVel: (Math.random() - 0.5) * 0.18,
      });
    }
    for (let i = 0; i < 100; i++) {
      const ang = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 14.5;
      burst.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - 2.2,
        angle: ang,
        radius: 0,
        angularVel: 0,
        size: 6 + Math.random() * 8,
        color: i % 5 === 0 ? PRISM_COLORS[i % PRISM_COLORS.length] : GOLD_COLORS[i % GOLD_COLORS.length],
        alpha: 0.98,
        life: 0,
        maxLife: 135 + Math.random() * 95,
        kind: 'foil-ribbon',
        rot: Math.random() * Math.PI * 2,
        rotVel: (Math.random() - 0.5) * 0.25,
      });
    }
    particlesRef.current.push(...burst);
  }, []);

  const seedGravityOrbits = useCallback((w: number, h: number) => {
    const maxR = Math.hypot(w, h) * 0.52;
    const orbits: FxParticle[] = [];
    for (let i = 0; i < 140; i++) {
      const radius = 110 + Math.random() * maxR;
      const angle = Math.random() * Math.PI * 2;
      orbits.push({
        x: w * 0.5 + Math.cos(angle) * radius,
        y: h * 0.48 + Math.sin(angle) * radius,
        vx: 0,
        vy: 0,
        angle,
        radius,
        angularVel: 0.012 + Math.random() * 0.022,
        size: 2.2 + Math.random() * 4.5,
        color: i % 4 === 0 ? '#7ef0ff' : GOLD_COLORS[i % GOLD_COLORS.length],
        alpha: 0.4 + Math.random() * 0.6,
        life: 0,
        maxLife: 340,
        kind: 'orbit',
        rot: 0,
        rotVel: 0.05,
      });
    }
    particlesRef.current.push(...orbits);
  }, []);

  const handleTearComplete = useCallback(() => {
    const forceNewton = forceNewtonNextRef.current;
    forceNewtonNextRef.current = false;

    const drawn = onOpenPack(selectedPackId, { forceNewtonShowcase: forceNewton });
    if (!drawn || drawn.length === 0) {
      // Insufficient coins — gently reseal!
      setPackResetKey((k) => k + 1);
      return;
    }

    clearTimers();
    const nextRun = Date.now();
    setRunId(nextRun);
    setResults(drawn);
    setRevealedMask(drawn.map(() => false));
    setHeroFlipped(false);
    setBreached(false);
    particlesRef.current = [];
    burstRunRef.current = -1;

    const topCard = drawn[drawn.length - 1].character;
    const isEpicUrOrEx = topCard.rarity === 'UR' || topCard.rarity === 'EX';
    setHeroChar(topCard);

    setPhase('extracting');
    soundEngine.playCardExtractSlide();

    if (isEpicUrOrEx) {
      // FULL 6.5-SECOND EPIC SEAMLESS EXTRACTION -> SURPRISE UR BREACH -> COSMOS -> PRISM -> SUPERNOVA!
      const tBreach = window.setTimeout(() => {
        setBreached(true);
        soundEngine.playUrSurpriseBreach();
        const cw = canvasRef.current?.clientWidth || window.innerWidth;
        const ch = canvasRef.current?.clientHeight || window.innerHeight;
        seedGravityOrbits(cw, ch);
      }, 850);

      const tGravity = window.setTimeout(() => {
        setPhase('gravity');
        soundEngine.playUrGravityBuild();
      }, 1750);

      const tPrism = window.setTimeout(() => {
        setPhase('prism');
        soundEngine.playUrPrismRefract();
      }, 3450);

      const tClimax = window.setTimeout(() => {
        setPhase('climax');
        soundEngine.playUrGrandReveal();
        const cw = canvasRef.current?.clientWidth || window.innerWidth;
        const ch = canvasRef.current?.clientHeight || window.innerHeight;
        if (burstRunRef.current !== nextRun) {
          burstRunRef.current = nextRun;
          spawnSupernovaBurst(cw, ch);
        }
      }, 5300);

      const tTriumph = window.setTimeout(() => {
        setPhase('hero-triumph');
        // Mark the top hero card as already revealed when entering results!
        setRevealedMask(drawn.map((_, idx) => idx === drawn.length - 1));
      }, 6550);

      timersRef.current = [tBreach, tGravity, tPrism, tClimax, tTriumph];
    } else {
      // CRISP 1.25s PHYSICAL SLIDE-OUT -> MULTI-CARD REVEAL TRAY!
      const tResults = window.setTimeout(() => {
        setPhase('pack-results');
      }, 1250);
      timersRef.current = [tResults];
    }
  }, [clearTimers, onOpenPack, seedGravityOrbits, selectedPackId, spawnSupernovaBurst]);

  const handleResetToSealed = useCallback(() => {
    clearTimers();
    setPhase('sealed');
    setBreached(false);
    setDemoRip(null);
    setPackResetKey((k) => k + 1);
    setTearStatus({ progress: 0, direction: null, tornOff: false, isTearing: false });
    particlesRef.current = [];
  }, [clearTimers]);

  const triggerAutoRip = (forceNewton: boolean) => {
    if (!forceNewton && !affordInfo.ok) return;
    forceNewtonNextRef.current = forceNewton;
    setDemoRip((prev) => ({
      id: (prev?.id ?? 0) + 1,
      direction: (prev?.id ?? 0) % 2 === 0 ? 'ltr' : 'rtl',
    }));
  };

  const handleSkipCinematic = () => {
    clearTimers();
    setBreached(true);
    if (heroChar.rarity === 'UR' || heroChar.rarity === 'EX') {
      setPhase('hero-triumph');
      setRevealedMask(results.map((_, idx) => idx === results.length - 1));
    } else {
      setPhase('pack-results');
    }
  };

  const revealSingleCard = (index: number) => {
    if (revealedMask[index]) {
      setInspectResultCard(results[index].character);
      setInspectResultFlipped(false);
      soundEngine.playClick();
      return;
    }
    const char = results[index].character;
    soundEngine.playCardFlip();
    if (char.rarity === 'SSR' || char.rarity === 'UR' || char.rarity === 'EX') {
      soundEngine.playRarityReveal(char.rarity, 'holo');
    }
    setRevealedMask((prev) => prev.map((v, i) => (i === index ? true : v)));
  };

  const revealAllCards = () => {
    soundEngine.playCardFlip();
    setRevealedMask(results.map(() => true));
  };

  // ================= FULL-SCREEN 60FPS COSMIC VOLUMETRIC CANVAS ENGINE =================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (warpStarsRef.current.length === 0) {
      const stars: WarpStar[] = [];
      for (let i = 0; i < 200; i++) {
        const z = 0.08 + Math.random() * 1.1;
        stars.push({
          x: (Math.random() - 0.5) * 2.1,
          y: (Math.random() - 0.5) * 2.1,
          z,
          pz: z,
          color: i % 5 === 0 ? '#8ef2ff' : i % 7 === 0 ? '#d8b4ff' : '#fff4cf',
          size: 0.9 + Math.random() * 2.1,
        });
      }
      warpStarsRef.current = stars;
    }

    let rafId = 0;
    let time = 0;

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(320, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    const drawStar4 = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number,
      rot: number,
      color: string,
      alpha: number
    ) => {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.fillStyle = color;
      c.beginPath();
      const inner = r * 0.22;
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : inner;
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      c.restore();
    };

    const tick = () => {
      time += 0.016;
      const { w, h } = syncSize();
      const cx = w * 0.5;
      const cy = h * 0.48;
      const curPhase = phaseRef.current;
      const curBreached = breachedRef.current;

      ctx.clearRect(0, 0, w, h);

      const isCosmic =
        (curPhase === 'extracting' && curBreached) ||
        curPhase === 'gravity' ||
        curPhase === 'prism';

      if (isCosmic || curPhase === 'climax' || curPhase === 'hero-triumph') {
        const rayCount = 18;
        const rayRadius = Math.hypot(w, h) * 0.72;
        const baseAlpha =
          curPhase === 'climax'
            ? 0.24
            : curPhase === 'prism'
              ? 0.19
              : curPhase === 'gravity'
                ? 0.14
                : curPhase === 'hero-triumph'
                  ? 0.09
                  : 0.11;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalCompositeOperation = curPhase === 'hero-triumph' ? 'source-over' : 'lighter';
        for (let i = 0; i < rayCount; i++) {
          const rotSpeed = curPhase === 'prism' || curPhase === 'climax' ? 0.24 : 0.11;
          const baseAng = (i / rayCount) * Math.PI * 2 + time * rotSpeed * (i % 2 === 0 ? 1 : -0.6);
          const halfSpread = (0.045 + (i % 3) * 0.022) * (curPhase === 'climax' ? 1.45 : 1);
          const pulse = 0.65 + 0.35 * Math.sin(time * 2.4 + i * 1.1);
          const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, rayRadius);
          const rayHue =
            curPhase === 'prism' || curPhase === 'climax'
              ? i % 3 === 0
                ? 'rgba(92, 234, 255,'
                : i % 3 === 1
                  ? 'rgba(255, 224, 120,'
                  : 'rgba(216, 140, 255,'
              : 'rgba(248, 210, 108,';
          grad.addColorStop(0, `${rayHue} ${(baseAlpha * pulse * 1.6).toFixed(3)})`);
          grad.addColorStop(0.45, `${rayHue} ${(baseAlpha * pulse * 0.6).toFixed(3)})`);
          grad.addColorStop(1, `${rayHue} 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, rayRadius, baseAng - halfSpread, baseAng + halfSpread);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      if (isCosmic || curPhase === 'climax') {
        const warpSpeed =
          curPhase === 'climax' ? 0.046 : curPhase === 'prism' ? 0.028 : curPhase === 'gravity' ? 0.017 : 0.01;
        const scale = Math.min(w, h) * 0.62;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const s of warpStarsRef.current) {
          s.pz = s.z;
          s.z -= warpSpeed;
          if (s.z <= 0.04) {
            s.x = (Math.random() - 0.5) * 2.1;
            s.y = (Math.random() - 0.5) * 2.1;
            s.z = 1.05 + Math.random() * 0.25;
            s.pz = s.z;
          }
          const sx = cx + (s.x / s.z) * scale;
          const sy = cy + (s.y / s.z) * scale;
          const px = cx + (s.x / s.pz) * scale;
          const py = cy + (s.y / s.pz) * scale;
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = Math.min(1, (1.15 - s.z) * 1.15) * 0.85;
          ctx.lineWidth = Math.max(0.8, (1.15 - s.z) * s.size * 1.5);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (curPhase === 'extracting' && !curBreached && Math.random() < 0.7) {
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 150,
          y: cy + 120 + Math.random() * 40,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -2.2 - Math.random() * 3.8,
          angle: 0,
          radius: 0,
          angularVel: 0,
          size: 2.5 + Math.random() * 4.5,
          color: GOLD_COLORS[Math.floor(Math.random() * GOLD_COLORS.length)],
          alpha: 0.9,
          life: 0,
          maxLife: 55 + Math.random() * 30,
          kind: 'ambient',
          rot: Math.random() * Math.PI,
          rotVel: 0.06,
        });
      }

      if (curPhase === 'prism' && particlesRef.current.length < 250) {
        for (let k = 0; k < 5; k++) {
          const bandIdx = Math.floor(Math.random() * PRISM_COLORS.length);
          const spreadAngle = -0.38 + (bandIdx / (PRISM_COLORS.length - 1)) * 0.76;
          const speed = 6.5 + Math.random() * 11;
          particlesRef.current.push({
            x: cx + 28,
            y: cy + (Math.random() - 0.5) * 26,
            vx: Math.cos(spreadAngle) * speed,
            vy: Math.sin(spreadAngle) * speed,
            angle: spreadAngle,
            radius: 0,
            angularVel: 0,
            size: 2.4 + Math.random() * 4,
            color: PRISM_COLORS[bandIdx],
            alpha: 0.98,
            life: 0,
            maxLife: 50 + Math.random() * 28,
            kind: 'prism-ray',
            rot: Math.random() * Math.PI,
            rotVel: 0.09,
          });
        }
      }

      if (curPhase === 'hero-triumph') {
        const amb = particlesRef.current.filter((pt) => pt.kind === 'ambient').length;
        if (amb < 42 && Math.random() < 0.45) {
          particlesRef.current.push({
            x: cx + (Math.random() - 0.5) * Math.min(w * 0.85, 860),
            y: cy + (Math.random() - 0.5) * Math.min(h * 0.8, 620),
            vx: (Math.random() - 0.5) * 0.45,
            vy: -0.35 - Math.random() * 0.6,
            angle: 0,
            radius: 0,
            angularVel: 0,
            size: 3 + Math.random() * 5.2,
            color:
              Math.random() < 0.28
                ? PRISM_COLORS[Math.floor(Math.random() * PRISM_COLORS.length)]
                : '#d8a33a',
            alpha: 0,
            life: 0,
            maxLife: 130 + Math.random() * 85,
            kind: 'ambient',
            rot: Math.random() * Math.PI,
            rotVel: 0.02,
          });
        }
      }

      const next: FxParticle[] = [];
      for (const pt of particlesRef.current) {
        pt.life += 1;
        if (pt.life >= pt.maxLife) continue;
        if (pt.kind === 'orbit') {
          if (curPhase === 'climax' || curPhase === 'hero-triumph') {
            pt.alpha *= 0.84;
            if (pt.alpha < 0.04) continue;
          } else {
            const pull = curPhase === 'prism' ? 0.962 : 0.978;
            pt.radius = Math.max(18, pt.radius * pull);
            pt.angle += pt.angularVel * (curPhase === 'prism' ? 1.9 : 1.15);
            const ox = cx + Math.cos(pt.angle) * pt.radius;
            const oy = cy + Math.sin(pt.angle) * pt.radius * 0.68;
            ctx.save();
            ctx.globalAlpha = pt.alpha * 0.45;
            ctx.strokeStyle = pt.color;
            ctx.lineWidth = pt.size * 0.65;
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
            ctx.lineTo(ox, oy);
            ctx.stroke();
            ctx.restore();
            pt.x = ox;
            pt.y = oy;
          }
          drawStar4(ctx, pt.x, pt.y, pt.size * 1.45, pt.angle, pt.color, pt.alpha);
          next.push(pt);
        } else if (pt.kind === 'prism-ray') {
          pt.x += pt.vx;
          pt.y += pt.vy;
          const fade = 1 - pt.life / pt.maxLife;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = fade * pt.alpha;
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = pt.size * 0.85;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x - pt.vx * 3.8, pt.y - pt.vy * 3.8);
          ctx.stroke();
          ctx.restore();
          next.push(pt);
        } else if (pt.kind === 'burst-star') {
          pt.vx *= 0.958;
          pt.vy = pt.vy * 0.958 + 0.032;
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          drawStar4(ctx, pt.x, pt.y, pt.size, pt.rot, pt.color, Math.max(0, 1 - pt.life / pt.maxLife));
          next.push(pt);
        } else if (pt.kind === 'foil-ribbon') {
          pt.vx *= 0.968;
          pt.vy = pt.vy * 0.968 + 0.068;
          pt.x += pt.vx + Math.sin(pt.life * 0.14) * 0.65;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.scale(1, Math.cos(pt.life * 0.2));
          ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife) * 0.94;
          ctx.fillStyle = pt.color;
          ctx.fillRect(-pt.size * 0.6, -pt.size * 0.3, pt.size * 1.2, pt.size * 0.6);
          ctx.restore();
          next.push(pt);
        } else if (pt.kind === 'ambient') {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.rot += pt.rotVel;
          const prog = pt.life / pt.maxLife;
          const fade = prog < 0.2 ? prog / 0.2 : prog > 0.72 ? (1 - prog) / 0.28 : 1;
          drawStar4(ctx, pt.x, pt.y, pt.size, pt.rot, pt.color, fade * 0.62);
          next.push(pt);
        }
      }
      particlesRef.current = next;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const isCosmicActive =
    (phase === 'extracting' && breached) || phase === 'gravity' || phase === 'prism';
  const isHeroShown = phase === 'climax' || phase === 'hero-triumph';
  const isAnimating =
    phase === 'extracting' || phase === 'gravity' || phase === 'prism' || phase === 'climax';
  const shakeClass =
    phase === 'climax' ? 'ur-camera-shake' : phase === 'extracting' && breached ? 'ur-micro-shake' : '';

  const allRevealed = revealedMask.length > 0 && revealedMask.every(Boolean);

  return (
    <section
      data-testid="draw-stage-view"
      data-draw-phase={phase}
      className={`relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden flex flex-col justify-center ${shakeClass}`}
    >
      {/* ================= COSMIC PLANETARIUM BACKDROP (DURING UR/EX REVEAL) ================= */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-900 ease-out"
        style={{
          opacity: isCosmicActive ? 1 : 0,
          background:
            'radial-gradient(ellipse 60% 54% at 50% 48%, rgba(255, 206, 98, 0.32) 0%, rgba(28, 54, 118, 0.92) 34%, rgba(11, 20, 52, 0.98) 68%, rgba(5, 8, 24, 1) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-1000"
        style={{
          opacity: isCosmicActive ? 0.95 : 0,
          background:
            'radial-gradient(ellipse 46% 36% at 24% 32%, rgba(54, 212, 232, 0.34), transparent 72%), radial-gradient(ellipse 44% 38% at 78% 66%, rgba(168, 92, 246, 0.36), transparent 72%), radial-gradient(ellipse 42% 30% at 68% 24%, rgba(255, 198, 76, 0.28), transparent 70%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-900"
        style={{
          opacity: isHeroShown ? 1 : 0,
          background:
            phase === 'climax'
              ? 'radial-gradient(circle 580px at 50% 48%, rgba(255, 248, 212, 0.96) 0%, rgba(248, 204, 96, 0.48) 38%, rgba(124, 224, 255, 0.18) 62%, transparent 82%)'
              : 'radial-gradient(circle 520px at 50% 48%, rgba(255, 242, 194, 0.78) 0%, rgba(235, 188, 86, 0.26) 44%, rgba(132, 218, 246, 0.12) 64%, transparent 82%)',
        }}
      />

      {/* Rotating Celestial Astrolabe Rings */}
      {(isCosmicActive || isHeroShown) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
          <svg
            viewBox="0 0 760 760"
            className={`w-[620px] sm:w-[780px] h-[620px] sm:h-[780px] transition-all duration-1000 ${
              isCosmicActive ? 'opacity-95' : phase === 'climax' ? 'opacity-95 scale-110' : 'opacity-46'
            }`}
          >
            <g className="ur-astrolabe-cw" style={{ transformOrigin: '380px 380px' }}>
              <circle cx="380" cy="380" r="348" fill="none" stroke={isCosmicActive ? '#ffe08a' : '#b8882c'} strokeWidth="1.5" strokeOpacity="0.62" strokeDasharray="8 6" />
              <circle cx="380" cy="380" r="324" fill="none" stroke={isCosmicActive ? '#8ef0ff' : '#4a8eb3'} strokeWidth="1" strokeOpacity="0.45" />
              <circle cx="380" cy="32" r="7" fill="#fff6cf" />
              <circle cx="728" cy="380" r="5" fill="#7eefff" />
              <circle cx="380" cy="728" r="6" fill="#ffd466" />
            </g>
            <g className="ur-astrolabe-ccw" style={{ transformOrigin: '380px 380px' }}>
              <ellipse cx="380" cy="380" rx="304" ry="118" fill="none" stroke={isCosmicActive ? '#7cf0ff' : '#3d86b0'} strokeWidth="1.5" strokeOpacity="0.58" transform="rotate(-24 380 380)" />
              <ellipse cx="380" cy="380" rx="304" ry="118" fill="none" stroke={isCosmicActive ? '#ffd978' : '#b8882c'} strokeWidth="1.5" strokeOpacity="0.62" transform="rotate(28 380 380)" />
            </g>
          </svg>
        </div>
      )}

      {/* 60FPS Volumetric Canvas Overlay */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-20" />

      {/* Skip Button during Cinematic */}
      {isAnimating && (
        <button
          type="button"
          data-testid="btn-skip-reveal"
          onClick={handleSkipCinematic}
          className={`absolute top-4 right-4 sm:top-6 sm:right-6 z-50 px-4 py-1.5 rounded-full backdrop-blur-md text-xs font-semibold tracking-[0.12em] transition-colors cursor-pointer ${
            isCosmicActive
              ? 'bg-white/15 hover:bg-white/25 border border-white/35 text-[#fff7e2]'
              : 'bg-[#1f1a14]/82 hover:bg-[#1f1a14] border border-[#c99b3c]/45 text-[#fff7e2]'
          }`}
        >
          跳过演出 →
        </button>
      )}

      {/* ================= MAIN DRAW SCREEN: PURE 100BCARDS-INSPIRED ZEN TABLETOP ================= */}
      {phase === 'sealed' && (
        <div className="relative z-30 flex-1 w-full flex flex-col items-center justify-between px-4 pt-4 pb-7 sm:pt-6 sm:pb-9">
          {/* Minimal Editorial Masthead — Pure Air & Typography */}
          <div className="text-center select-none">
            <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-[0.06em] text-[#1e1913] leading-tight">
              <span className="text-[#9e6e18]">人类群星</span>闪耀时
            </h1>
            <p className="text-xs sm:text-[13px] text-[#7a6f5e] mt-1.5 tracking-[0.08em]">
              从人类三千年文明群星中，亲手拆开一位传奇人物
            </p>
          </div>

          {/* CENTER HERO 3D PACK FLOATING ALONE ON PURE SUNLIT PAPER */}
          <div className="relative flex flex-col items-center justify-center my-auto py-4">
            {/* Subtle dynamic tear percentage feedback ONLY while actively dragging */}
            <div
              data-testid="draw-tear-banner"
              className={`mb-8 h-7 flex items-center justify-center transition-all duration-200 ${
                tearStatus.progress > 0.01 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1 pointer-events-none'
              }`}
            >
              <span className="px-3.5 py-1 rounded-full bg-[#fff8e4] border border-[#dfc074] text-xs font-bold text-[#8c5d0c] shadow-xs">
                {tearStatus.direction === 'rtl'
                  ? `← 右向左撕开 ${Math.round(tearStatus.progress * 100)}%`
                  : `左向右撕开 ${Math.round(tearStatus.progress * 100)}% →`}
              </span>
            </div>

            <div className="relative flex items-center justify-center gap-6 sm:gap-12">
              {/* Whisper-quiet Left Pack Switch Chevron */}
              <button
                type="button"
                data-testid="btn-prev-pack"
                onClick={() => stepCarouselPack(-1)}
                className="w-10 h-10 rounded-full bg-[#fbf9f4]/75 hover:bg-[#fbf9f4] border border-[#ded5c3] hover:border-[#b8892e] text-[#6d614f] hover:text-[#1f1912] flex items-center justify-center text-lg transition-all shadow-xs cursor-pointer"
                title="切换上一款卡包"
                aria-label="上一款卡包"
              >
                ‹
              </button>

              {/* HERO 3D SCULPTED PACK + Minimal Corner Price/Stock Pill (just like 100bcards's ×10 pill!) */}
              <div className="relative">
                <TactilePack3D
                  pack={selectedPack}
                  size="md"
                  leakRarity="UR"
                  hidePeekingEdge
                  resetKey={packResetKey}
                  demoRipCommand={demoRip}
                  onTearStateChange={setTearStatus}
                  onTearComplete={handleTearComplete}
                />

                {/* Crisp minimalist corner pill on pack bottom-right */}
                <div className="absolute -bottom-2 -right-4 z-40 pointer-events-none">
                  {affordInfo.usesInventory ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#1f1a14] text-[#ffebb0] border border-[#c99b3c] font-mono-archival text-xs font-extrabold shadow-md">
                      ×{packInventory[selectedPack.id] ?? 0}
                    </span>
                  ) : selectedPack.cost > 0 ? (
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full font-mono-archival text-xs font-extrabold shadow-md border ${
                        coins >= selectedPack.cost
                          ? 'bg-[#1f1a14] text-[#ffebb0] border-[#3d311f]'
                          : 'bg-[#9c3224] text-white border-[#782216]'
                      }`}
                    >
                      🪙 {selectedPack.cost}
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#5b338a] text-white text-[11px] font-bold shadow-md">
                      限定
                    </span>
                  )}
                </div>
              </div>

              {/* Whisper-quiet Right Pack Switch Chevron */}
              <button
                type="button"
                data-testid="btn-next-pack"
                onClick={() => stepCarouselPack(1)}
                className="w-10 h-10 rounded-full bg-[#fbf9f4]/75 hover:bg-[#fbf9f4] border border-[#ded5c3] hover:border-[#b8892e] text-[#6d614f] hover:text-[#1f1912] flex items-center justify-center text-lg transition-all shadow-xs cursor-pointer"
                title="切换下一款卡包"
                aria-label="下一款卡包"
              >
                ›
              </button>
            </div>

            {/* Quiet tactile interaction whisper below pack */}
            <div className="mt-7 text-center">
              <div className="text-[12px] text-[#857967] tracking-[0.06em]">
                {affordInfo.ok ? (
                  <>滑动顶部封口撕开 · <button type="button" data-testid="btn-open-selected-pack" onClick={() => triggerAutoRip(false)} className="underline decoration-[#c7b699] hover:text-[#1f1912] font-semibold cursor-pointer">点击直接拆包</button></>
                ) : selectedPack.cost > 0 ? (
                  <button
                    type="button"
                    onClick={onClaimStipend}
                    className="px-4 py-1.5 rounded-full bg-[#9c6916] hover:bg-[#b57b1b] text-[#fffaf0] text-xs font-bold shadow-xs cursor-pointer"
                  >
                    馆藏币不足 · 点击免费领取 +600 币津贴
                  </button>
                ) : (
                  <span className="text-[#7a44ad] font-medium">{selectedPack.obtainHint}</span>
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM WHISPER-QUIET FLOATING DOCK (Like 100bcards's delicate bottom pills!) */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              data-testid="btn-open-pack-drawer"
              onClick={() => {
                soundEngine.playClick();
                setPackDrawerOpen(true);
              }}
              className="px-4 py-2 rounded-full bg-[#fbf9f4]/88 hover:bg-[#fbf9f4] border border-[#dad0bc] hover:border-[#b8892e] text-xs font-semibold text-[#473e31] shadow-[0_4px_14px_rgba(48,38,22,0.06)] transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>货架换包</span>
              <span className="font-mono-archival text-[10.5px] text-[#8c661e]">
                {selectedPack.name}
              </span>
              {totalInventoryPacks > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#cf3e26] text-white font-mono-archival text-[9.5px] font-bold">
                  {totalInventoryPacks}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="btn-showcase-newton-ur"
              onClick={() => triggerAutoRip(true)}
              className="px-4 py-2 rounded-full bg-[#fff8e4]/90 hover:bg-[#fff2cc] border border-[#dfc074] text-xs font-bold text-[#7d520a] shadow-[0_4px_14px_rgba(168,122,28,0.1)] transition-all cursor-pointer"
            >
              ✦ 试看牛顿 UR 演出
            </button>
          </div>
        </div>
      )}

      {/* ================= FLOATING PACK BOUTIQUE DRAWER (Opens ONLY when clicking 货架换包!) ================= */}
      {phase === 'sealed' && packDrawerOpen && (
        <div
          data-testid="pack-boutique-drawer"
          onClick={() => setPackDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-[#e6dfd0]/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[82vh] rounded-[24px] bg-[#fbf9f4] border border-[#d6cab2] shadow-[0_28px_72px_rgba(44,34,20,0.22)] overflow-hidden flex flex-col"
          >
            <div className="px-5 sm:px-6 py-4 bg-[#f4efe4] border-b border-[#e2d8c5] flex items-center justify-between gap-3">
              <div>
                <div className="font-mono-archival text-[10px] tracking-[0.2em] uppercase text-[#946b20] font-semibold">
                  BOOSTER BOUTIQUE · 25 COLLECTIBLE PACKS
                </div>
                <h2 className="text-lg font-bold text-[#1f1912]">档案馆卡包货架</h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClaimStipend}
                  className="px-3 py-1.5 rounded-full bg-[#fbf9f4] hover:bg-[#efe7d5] border border-[#d6c9ae] text-xs font-semibold text-[#8a6118] cursor-pointer"
                >
                  🪙 免费领 +600 币
                </button>
                <button
                  type="button"
                  data-testid="close-pack-drawer"
                  onClick={() => setPackDrawerOpen(false)}
                  className="w-8 h-8 rounded-full bg-[#fbf9f4] hover:bg-[#ebe3d2] border border-[#d9ceb8] text-[#4a4135] font-bold flex items-center justify-center cursor-pointer"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-3 border-b border-[#ebe3d3] flex flex-wrap items-center gap-1.5 bg-[#faf7f0]">
              {[
                { id: 'permanent' as const, label: '常驻货架 (6)' },
                { id: 'rotating' as const, label: '随机货架 (4)' },
                { id: 'inventory' as const, label: `礼匣库存 (${totalInventoryPacks})` },
                { id: 'all' as const, label: '全部 25 款' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setShelfTab(t.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    shelfTab === t.id
                      ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15]'
                      : 'bg-[#fbf9f4] text-[#5e5446] border-[#dcd1bc] hover:border-[#b58b35]'
                  }`}
                >
                  {t.label}
                </button>
              ))}

              {shelfTab === 'rotating' && (
                <button
                  type="button"
                  onClick={onRefreshRotating}
                  className="ml-auto px-3 py-1 rounded-full bg-[#eef6f8] hover:bg-[#dff0f4] border border-[#a9d4de] text-xs font-bold text-[#1a6e82] cursor-pointer"
                >
                  ↻ 免费刷新货架
                </button>
              )}
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {shelfPacks.length === 0 ? (
                <div className="sm:col-span-2 py-12 text-center text-xs text-[#7a6f5e]">
                  当前暂无待拆礼匣，前往「荣誉与星图」升级或点亮羁绊即可免费获赠限定卡包！
                </div>
              ) : (
                shelfPacks.map((p) => {
                  const isSel = p.id === selectedPackId;
                  const invQty = packInventory[p.id] ?? 0;
                  const shimmer = getPackShimmerMeta(p);
                  const tierMeta = PACK_TIER_META[p.tier];
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`shelf-pack-${p.id}`}
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedPackId(p.id);
                        setPackResetKey((k) => k + 1);
                        setPackDrawerOpen(false);
                      }}
                      className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                        isSel
                          ? 'bg-[#fff9e8] border-[#c9962e] shadow-xs ring-1 ring-[#c9962e]/30'
                          : 'bg-[#fbf9f4] hover:bg-[#f5f0e5] border-[#e5dcc9]'
                      }`}
                    >
                      <div
                        className="w-11 h-14 rounded-lg shrink-0 flex flex-col items-center justify-center relative overflow-hidden border shadow-xs"
                        style={{
                          background: `linear-gradient(155deg, ${p.visual.foilSecondary}, ${p.visual.foilPrimary})`,
                          borderColor: `${p.visual.foilHighlight}88`,
                        }}
                      >
                        <span className="font-mono-archival text-[8px] font-extrabold px-1 rounded bg-black/35 text-white">
                          {p.cardsPerPack}张
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13px] font-bold text-[#1f1912] truncate">
                            {p.name}
                          </span>
                          {shimmer.badgeLabel && (
                            <span
                              className="shrink-0 text-[9.5px] px-1.5 py-0.2 rounded font-bold"
                              style={{
                                color: shimmer.badgeColor,
                                backgroundColor: `${shimmer.badgeColor}15`,
                              }}
                            >
                              ✦闪
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6d6253] truncate mt-0.5">{p.tagline}</p>
                        <div className="mt-1 flex items-center gap-2 text-[10px] font-mono-archival text-[#8a7d6a]">
                          <span>{tierMeta.label}</span>
                          <span>·</span>
                          <span>{p.visual.serialCode}</span>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {invQty > 0 ? (
                          <span className="inline-block px-2.5 py-1 rounded-full bg-[#fff3cc] border border-[#ddb34e] text-[#85570a] text-[11px] font-bold">
                            库存 ×{invQty}
                          </span>
                        ) : p.cost > 0 ? (
                          <span
                            className={`text-xs font-mono-archival font-bold ${
                              coins >= p.cost ? 'text-[#8c6114]' : 'text-[#b5483a]'
                            }`}
                          >
                            🪙 {p.cost}
                          </span>
                        ) : (
                          <span className="text-[10.5px] font-semibold text-[#7a44ad]">限定</span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= PHASE 1: SEAMLESS PHYSICAL CARD SLIDE-OUT FROM TORN PACK! ================= */}
      {phase === 'extracting' && (
        <div className="relative z-30 flex flex-col items-center justify-center w-full max-w-2xl mx-auto px-4">
          <div
            className={`mb-8 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-400 ${
              breached
                ? 'bg-[#2b1f09]/85 text-[#ffe699] border-[#f5cc66] shadow-[0_0_24px_rgba(255,212,102,0.65)] scale-105'
                : 'bg-[#fff7df] text-[#966111] border-[#e2be68]'
            }`}
          >
            {breached
              ? `✦ 异象跃升！检测到 ${heroChar.rarity} 至高群星波动！！`
              : `正在从「${selectedPack.name}」中抽出 ${results.length} 位人物……`}
          </div>

          <div className="relative flex items-center justify-center min-h-[452px] w-full">
            <div
              className="absolute bottom-[60px] left-1/2 -translate-x-1/2 w-[260px] h-[440px] pointer-events-none z-0 transition-all duration-500"
              style={{
                background: breached
                  ? 'linear-gradient(0deg, rgba(255,224,116,0.95) 0%, rgba(108,236,255,0.58) 48%, rgba(206,136,255,0.28) 78%, transparent 100%)'
                  : 'linear-gradient(0deg, rgba(255,232,158,0.82) 0%, rgba(255,244,204,0.34) 55%, transparent 100%)',
                filter: 'blur(26px)',
              }}
            />

            {breached && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40">
                <div
                  className="ur-surprise-ring w-[210px] h-[210px] rounded-full border-4 border-[#ffe58c]"
                  style={{ boxShadow: '0 0 42px #ffd866, inset 0 0 28px #ffffff' }}
                />
                <div
                  className="ur-surprise-ring absolute w-[170px] h-[170px] rounded-full border-4 border-[#6ef0ff]"
                  style={{ animationDelay: '0.1s', boxShadow: '0 0 36px #5ce8ff' }}
                />
              </div>
            )}

            {/* Rising Card physically emerging out of open pack mouth! */}
            <div
              key={`slide-${runId}`}
              className="ur-card-slide-out absolute z-20 w-[236px] h-[338px] sm:w-[264px] sm:h-[378px] rounded-[18px] p-[5px] transition-all duration-500"
              style={{
                background: breached
                  ? 'linear-gradient(135deg, #fff8d6 0%, #f5c349 32%, #74ecff 52%, #e6a834 74%, #fff2bd 100%)'
                  : 'linear-gradient(135deg, #f7f1e3 0%, #d4c4a2 48%, #a69473 100%)',
                boxShadow: breached
                  ? '0 0 65px rgba(255,212,96,0.95), 0 0 130px rgba(92,234,255,0.65), 0 24px 50px rgba(0,0,0,0.65)'
                  : '0 18px 42px rgba(42,32,18,0.34), 0 0 28px rgba(255,232,164,0.55)',
              }}
            >
              <div
                className="relative w-full h-full rounded-[14px] overflow-hidden flex flex-col items-center justify-center p-5 transition-all duration-500"
                style={{
                  background: breached
                    ? 'radial-gradient(circle at 50% 42%, #3a2a10 0%, #1c1624 58%, #0d1226 100%)'
                    : 'linear-gradient(160deg, #faf5ea 0%, #ebe1cd 100%)',
                }}
              >
                {breached && <div className="absolute inset-0 ur-holo-rainbow-sweep opacity-90" />}
                <div
                  className="absolute inset-3 rounded-[10px] border transition-colors duration-500"
                  style={{ borderColor: breached ? 'rgba(255,226,134,0.72)' : 'rgba(156,130,86,0.4)' }}
                />
                <svg viewBox="0 0 128 128" className="w-24 h-24 relative z-10">
                  <circle cx="64" cy="64" r="44" fill="none" stroke={breached ? '#ffe38c' : '#a88c58'} strokeWidth="1.6" strokeDasharray="4 4" />
                  <polygon
                    points="64,14 73,54 114,64 73,74 64,114 55,74 14,64 55,54"
                    fill={breached ? 'rgba(255,228,136,0.34)' : 'rgba(168,140,88,0.18)'}
                    stroke={breached ? '#ffffff' : '#8c6e38'}
                    strokeWidth="1.8"
                  />
                  <circle cx="64" cy="64" r="8" fill={breached ? '#ffffff' : '#9c7d44'} />
                </svg>
                <div
                  className="relative z-10 mt-4 font-display text-base sm:text-lg tracking-[0.28em] font-bold"
                  style={{ color: breached ? '#fff2be' : '#5e4b2c' }}
                >
                  {breached ? `✦ ${heroChar.rarity} · 群星觉醒` : 'HUMANITY'}
                </div>
              </div>
            </div>

            {/* Torn Pack smoothly receding downward as card slides completely clear */}
            <div className="relative z-30 ur-pack-recede pointer-events-none">
              <TactilePack3D pack={selectedPack} size="md" displayOnly hidePeekingEdge />
            </div>
          </div>
        </div>
      )}

      {/* ================= PHASE 2: GRAVITY COSMOS ================= */}
      {phase === 'gravity' && (
        <div
          key={`grav-${runId}`}
          className="relative z-30 w-full h-[540px] flex flex-col items-center justify-center pointer-events-none"
        >
          {FLOATING_FORMULAS.map((f) => (
            <div
              key={f.text}
              className="hidden sm:block absolute font-mono-archival text-xs md:text-sm tracking-[0.2em] text-[#ffe8a3]/75 drop-shadow-[0_0_12px_rgba(255,212,102,0.65)] ur-formula-inscribe"
              style={{ top: f.top, bottom: f.bottom, left: f.left, right: f.right, animationDelay: f.delay }}
            >
              {f.text}
            </div>
          ))}
          <div className="mb-10 font-mono-archival text-xs tracking-[0.36em] uppercase text-[#8ef2ff] drop-shadow-[0_0_14px_rgba(126,240,255,0.85)]">
            ✦ {heroChar.rarity} · 星河引力蓄力中 ✦
          </div>
          <div className="ur-monolith-charge relative w-[256px] h-[366px] sm:w-[286px] sm:h-[408px] rounded-[18px] p-[6px] bg-gradient-to-br from-[#ffffff] via-[#ffd35c] via-45% to-[#6cecff] shadow-[0_0_90px_rgba(255,214,96,0.92),0_0_180px_rgba(92,232,255,0.58)]">
            <div className="relative w-full h-full rounded-[13px] overflow-hidden bg-gradient-to-b from-[#2b1e0c] via-[#17162e] to-[#0a1026] flex flex-col items-center justify-center p-6">
              <div className="absolute inset-0 ur-holo-diffraction opacity-95" />
              <div className="absolute inset-0 ur-holo-rainbow-sweep opacity-95" />
              <div className="absolute inset-3 rounded-[10px] border-2 border-[#ffe38f]/75" />
              <svg viewBox="0 0 128 128" className="w-32 h-32 relative z-10">
                <circle cx="64" cy="64" r="48" fill="none" stroke="#ffe594" strokeWidth="1.8" strokeDasharray="5 4" />
                <polygon points="64,10 74,53 118,64 74,75 64,118 54,75 10,64 54,53" fill="rgba(255,232,148,0.34)" stroke="#ffffff" strokeWidth="2.2" />
                <circle cx="64" cy="64" r="11" fill="#ffffff" />
              </svg>
              <div className="relative z-10 mt-5 font-display text-xl tracking-[0.32em] text-[#fff6d2] font-bold">
                {heroChar.rarity} · 群星降临
              </div>
            </div>
          </div>
          <div className="mt-10 font-editorial italic text-base sm:text-lg tracking-[0.2em] text-[#fff0c2]">
            “自然与自然律隐没在黑暗之中……”
          </div>
        </div>
      )}

      {/* ================= PHASE 3: GIANT CRYSTAL PRISM STORM ================= */}
      {phase === 'prism' && (
        <div
          key={`prism-${runId}`}
          className="relative z-30 w-full max-w-6xl mx-auto flex flex-col items-center justify-center pointer-events-none"
        >
          <div className="ur-formula-inscribe text-center mb-3 px-4">
            <div className="font-mono-archival text-[11px] sm:text-xs tracking-[0.34em] uppercase text-[#ffe9a6]">
              {heroChar.mottoBanner} · HUMANITY ARCHIVE
            </div>
          </div>

          <div className="relative w-full h-[300px] sm:h-[370px] flex items-center justify-center">
            <svg viewBox="0 0 960 340" className="w-full max-w-[960px] h-full overflow-visible">
              <defs>
                <linearGradient id="d-white-beam" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="28%" stopColor="#fff9e6" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                </linearGradient>
                <linearGradient id="d-prism-body" x1="16%" y1="10%" x2="88%" y2="92%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="35%" stopColor="#ccf4ff" stopOpacity="0.68" />
                  <stop offset="68%" stopColor="#9ecbff" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#ffe89c" stopOpacity="0.72" />
                </linearGradient>
                <linearGradient id="d-fan-fade" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="64%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <mask id="d-fan-mask">
                  <rect x="490" y="10" width="470" height="320" fill="url(#d-fan-fade)" />
                </mask>
                <filter id="d-epic-glow" x="-25%" y="-45%" width="150%" height="190%">
                  <feGaussianBlur stdDeviation="6.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <g className="ur-beam-slice" filter="url(#d-epic-glow)">
                <polygon points="0,224 446,144 454,162 0,240" fill="url(#d-white-beam)" opacity="0.56" />
                <line x1="0" y1="232" x2="450" y2="153" stroke="#ffffff" strokeWidth="7.5" strokeLinecap="round" />
              </g>
              <g mask="url(#d-fan-mask)">
                <g className="ur-spectrum-fan" style={{ transformOrigin: '506px 168px' }} filter="url(#d-epic-glow)">
                  <polygon points="498,150 960,26 960,64 503,157" fill="#ff476e" fillOpacity="0.95" />
                  <polygon points="503,157 960,64 960,102 508,164" fill="#ff9e36" fillOpacity="0.95" />
                  <polygon points="508,164 960,102 960,140 513,171" fill="#ffe847" fillOpacity="0.96" />
                  <polygon points="513,171 960,140 960,180 518,178" fill="#32f0a8" fillOpacity="0.95" />
                  <polygon points="518,178 960,180 960,220 523,185" fill="#38ccff" fillOpacity="0.96" />
                  <polygon points="523,185 960,220 960,262 528,192" fill="#6b7dff" fillOpacity="0.92" />
                  <polygon points="528,192 960,262 960,304 533,199" fill="#c06bff" fillOpacity="0.92" />
                </g>
              </g>
              <g className="ur-prism-enter" style={{ transformOrigin: '480px 170px' }}>
                <polygon points="480,44 594,264 562,276 462,64" fill="rgba(168, 228, 255, 0.42)" stroke="#ffffff" strokeWidth="2" />
                <polygon points="480,44 370,268 562,276" fill="url(#d-prism-body)" stroke="#ffffff" strokeWidth="3.2" />
                <line x1="446" y1="154" x2="518" y2="174" stroke="#ffffff" strokeWidth="9" />
              </g>
              <g className="ur-apple-slow-plunge" style={{ transformOrigin: '480px 168px' }} filter="url(#d-epic-glow)">
                <line x1="480" y1="12" x2="480" y2="164" stroke="#ffe68a" strokeWidth="3.5" strokeOpacity="0.82" />
                <circle cx="480" cy="168" r="22" fill="#ffd859" fillOpacity="0.48" />
                <circle cx="480" cy="168" r="11" fill="#fff7d4" />
                <circle cx="480" cy="168" r="6" fill="#ffffff" />
              </g>
            </svg>
          </div>

          <div className="ur-formula-inscribe text-center mt-2 px-4">
            <div className="font-mono-archival text-lg sm:text-2xl font-extrabold tracking-[0.24em] text-[#fff8dc]">
              {heroChar.formulaWatermark || 'F = G · m₁m₂ / r²'}
            </div>
            <div className="mt-2 font-editorial italic text-base sm:text-lg tracking-[0.18em] text-[#ffebb3]">
              “{heroChar.quote}”
            </div>
          </div>
        </div>
      )}

      {/* ================= PHASE 4 CLIMAX SUPERNOVA ================= */}
      {phase === 'climax' && (
        <div key={`climax-${runId}`} className="absolute inset-0 pointer-events-none z-40 flex items-center justify-center">
          <div
            className="ur-climax-flash absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, #ffffff 0%, #fff9e0 44%, rgba(255, 224, 126, 0.85) 78%, transparent 100%)',
            }}
          />
          <div className="ur-shockwave-ring w-[260px] h-[260px] rounded-full border-[#ffe078]" style={{ boxShadow: '0 0 60px rgba(255, 214, 92, 1)' }} />
          <div className="ur-shockwave-ring absolute w-[220px] h-[220px] rounded-full border-[#68eeff]" style={{ animationDelay: '0.09s', boxShadow: '0 0 48px rgba(84, 234, 255, 0.95)' }} />
          <div className="ur-shockwave-ring absolute w-[180px] h-[180px] rounded-full border-[#c98aff]" style={{ animationDelay: '0.18s', boxShadow: '0 0 44px rgba(196, 126, 255, 0.9)' }} />
        </div>
      )}

      {/* ================= HERO UR / EX TRIUMPH SPOTLIGHT ================= */}
      {isHeroShown && (
        <div className="relative z-30 flex flex-col items-center justify-center w-full max-w-3xl mx-auto px-4 py-6">
          <div
            className="ur-god-ray-spin absolute top-1/2 left-1/2 w-[560px] sm:w-[700px] h-[560px] sm:h-[700px] pointer-events-none rounded-full"
            style={{
              opacity: phase === 'climax' ? 0.62 : 0.34,
              background:
                'conic-gradient(from 0deg, transparent 0deg, rgba(255,214,102,0.38) 18deg, transparent 36deg, rgba(92,232,255,0.28) 60deg, transparent 84deg, rgba(255,222,126,0.36) 114deg, transparent 142deg, rgba(198,136,255,0.28) 176deg, transparent 206deg, rgba(255,214,102,0.38) 244deg, transparent 276deg, rgba(96,238,214,0.26) 310deg, transparent 340deg)',
              filter: 'blur(18px)',
            }}
          />

          <div className="ur-banner-reveal relative z-10 text-center mb-4">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-to-r from-[#fff8de] via-[#f6df9d] to-[#fff8de] border border-[#c9962e] shadow-sm">
              <span className="font-mono-archival text-[11px] font-extrabold tracking-[0.22em] text-[#855708]">
                ✦ {heroChar.rarity} · 至高群星降临
              </span>
              {results[results.length - 1]?.isNew && (
                <>
                  <span className="text-[#c9a354]">|</span>
                  <span className="text-[11px] font-bold text-[#a34614]">NEW 首次收录</span>
                </>
              )}
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-[0.06em] text-[#1e1913]">
              {heroChar.name}{' '}
              <span className="font-editorial italic text-lg sm:text-xl font-normal text-[#876220] ml-1">
                {heroChar.englishName}
              </span>
            </h2>
          </div>

          <div key={`hero-${runId}`} className="ur-hero-card-epic relative z-10">
            <CharacterCard3D
              character={heroChar}
              flipped={heroFlipped}
              onFlipChange={setHeroFlipped}
              size="lg"
            />
          </div>

          <div
            className={`relative z-10 mt-6 flex flex-wrap items-center justify-center gap-2.5 transition-all duration-500 ${
              phase === 'hero-triumph' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                soundEngine.playCardFlip();
                setHeroFlipped((f) => !f);
              }}
              className="px-5 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs sm:text-[13px] font-semibold cursor-pointer shadow-sm"
            >
              {heroFlipped ? '翻回正面 · 闪卡卡面' : '翻到背面 · 五维与天赋'}
            </button>
            <button
              type="button"
              data-testid="btn-view-all-pack-results"
              onClick={() => setPhase('pack-results')}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#ecd084] border border-[#c99b3c] text-[#3d2906] text-xs sm:text-[13px] font-bold cursor-pointer shadow-xs"
            >
              查看本包全部 {results.length} 张卡牌 →
            </button>
            <button
              type="button"
              onClick={handleResetToSealed}
              className="px-5 py-2.5 rounded-full bg-[#fbf9f4] hover:bg-[#f0e9da] border border-[#d6cab2] text-[#42382b] text-xs sm:text-[13px] font-semibold cursor-pointer"
            >
              再拆一包
            </button>
          </div>
        </div>
      )}

      {/* ================= MULTI-CARD PACK RESULTS TRAY ================= */}
      {phase === 'pack-results' && (
        <div
          data-testid="pack-results-tray"
          className="relative z-30 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 flex flex-col items-center"
        >
          <div className="text-center mb-6">
            <div className="font-mono-archival text-[10.5px] tracking-[0.22em] uppercase text-[#946b20] font-semibold">
              PACK OPENED · {selectedPack.name}
            </div>
            <h2 className="text-2xl font-bold text-[#1f1912] mt-1">
              本包收获 {results.length} 位历史人物
            </h2>
            <p className="text-xs text-[#6d6253] mt-1">
              点击未翻开的卡牌逐张揭晓，点击已揭晓的卡牌可 3D 放大欣赏。
            </p>
          </div>

          <div className="w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {results.map((item, idx) => {
              const revealed = revealedMask[idx];
              const c = item.character;
              const rMeta = RARITY_DISPLAY_META[c.rarity];

              if (!revealed) {
                return (
                  <button
                    key={`${c.id}-${idx}`}
                    type="button"
                    data-testid={`result-card-${idx}`}
                    onClick={() => revealSingleCard(idx)}
                    className="group aspect-[3/4.2] rounded-[16px] p-[4px] bg-gradient-to-br from-[#e6c470] via-[#b88628] to-[#785312] shadow-[0_14px_30px_rgba(48,36,16,0.18)] hover:-translate-y-1.5 transition-all cursor-pointer"
                  >
                    <div className="w-full h-full rounded-[12px] bg-gradient-to-b from-[#2b2216] via-[#1c160f] to-[#120e09] flex flex-col items-center justify-center p-4 relative overflow-hidden">
                      <div className="absolute inset-2.5 rounded-[8px] border border-[#e6c26c]/40" />
                      {(c.rarity === 'SSR' || c.rarity === 'UR' || c.rarity === 'EX') && (
                        <div className="absolute inset-0 ur-holo-rainbow-sweep opacity-65" />
                      )}
                      <div className="relative z-10 text-2xl text-[#f5d47a] group-hover:scale-110 transition-transform">
                        ✦
                      </div>
                      <div className="relative z-10 mt-2 font-display text-xs tracking-[0.22em] text-[#ffebb0] font-bold">
                        点击揭晓
                      </div>
                      <div className="relative z-10 mt-1 font-mono-archival text-[9.5px] text-[#d6be85]/75">
                        CARD #{idx + 1}
                      </div>
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={`${c.id}-${idx}`}
                  type="button"
                  data-testid={`result-card-${idx}`}
                  onClick={() => revealSingleCard(idx)}
                  className="group relative rounded-[16px] bg-[#fbf9f4] border border-[#ddd2bc] hover:border-[#b8892e] p-2 text-left transition-all hover:-translate-y-1 hover:shadow-lg cursor-pointer flex flex-col"
                >
                  <div
                    className="relative aspect-[3/4.1] rounded-[11px] p-[3px] overflow-hidden w-full"
                    style={{
                      background:
                        c.rarity === 'UR'
                          ? 'linear-gradient(130deg, #8a5c14, #f5d27a, #fff6cf, #c28824)'
                          : `linear-gradient(135deg, ${rMeta.color}, ${rMeta.border}, ${rMeta.color})`,
                    }}
                  >
                    <div className="relative w-full h-full rounded-[8.5px] overflow-hidden bg-[#181410]">
                      <img
                        src={c.portraitUrl}
                        alt={c.name}
                        className="absolute inset-0 w-full h-full object-cover"
                        style={{ objectPosition: c.portraitPosition || '50% 18%' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/35" />
                      <div className="relative z-10 p-2 flex items-center justify-between">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold text-white" style={{ backgroundColor: rMeta.color }}>
                          {c.rarity}
                        </span>
                        {item.isNew ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#d94626] text-white text-[9.5px] font-extrabold">
                            NEW
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-black/60 text-[#f2d079] text-[9.5px] font-bold">
                            +{item.coinsRefunded}币
                          </span>
                        )}
                      </div>
                      <div className="absolute inset-x-0 bottom-0 p-2.5 z-10">
                        <div className="text-sm font-bold text-[#fbf5e8] truncate">{c.name}</div>
                        <div className="text-[10px] text-[#e0d4be] truncate">+{item.xpGained} XP</div>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {!allRevealed && (
              <button
                type="button"
                data-testid="btn-reveal-all"
                onClick={revealAllCards}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#f8e6b4] to-[#ecd084] border border-[#c99b3c] text-[#3d2906] text-sm font-bold shadow-xs cursor-pointer"
              >
                ✦ 一键全部揭晓
              </button>
            )}
            <button
              type="button"
              data-testid="btn-draw-again"
              onClick={handleResetToSealed}
              className="px-6 py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-sm font-bold shadow-sm cursor-pointer"
            >
              再拆一包
            </button>
            <button
              type="button"
              onClick={onJumpToVault}
              className="px-5 py-2.5 rounded-full bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d6cab2] text-[#42382b] text-sm font-semibold cursor-pointer"
            >
              前往人物藏馆 →
            </button>
          </div>
        </div>
      )}

      {/* Quick 3D Inspect Modal from Pack Results */}
      {inspectResultCard && (
        <div
          onClick={() => setInspectResultCard(null)}
          className="fixed inset-0 z-50 bg-[#e6dfd0]/86 backdrop-blur-md flex flex-col items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="flex flex-col items-center">
            <CharacterCard3D
              character={inspectResultCard}
              flipped={inspectResultFlipped}
              onFlipChange={setInspectResultFlipped}
              size="lg"
            />
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCardFlip();
                  setInspectResultFlipped((f) => !f);
                }}
                className="px-5 py-2 rounded-full bg-[#1f1a14] text-[#faf5ea] text-xs font-bold cursor-pointer"
              >
                {inspectResultFlipped ? '翻回正面' : '翻看五维与档案'}
              </button>
              <button
                type="button"
                onClick={() => setInspectResultCard(null)}
                className="px-5 py-2 rounded-full bg-[#fbf9f4] border border-[#d6cab2] text-[#42382b] text-xs font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
