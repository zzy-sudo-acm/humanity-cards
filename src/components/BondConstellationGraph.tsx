import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PACK_MAP } from '../config/packs';
import {
  CHARACTER_BONDS,
  CHARACTER_CATALOG,
  CHARACTER_MAP,
  RARITY_DISPLAY_META,
  type CharacterBondDefinition,
} from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';

interface BondConstellationGraphProps {
  ownedCounts: Record<string, number>;
  unlockedBondIds: Set<string>;
  claimedBondIds: string[];
  focusedCharacterId?: string | null;
  onClaimBond: (bondId: string) => void;
  onInspectCharacter: (character: CharacterCardDefinition) => void;
}

type NodePosMap = Record<string, { x: number; y: number }>;

const GRAPH_SHORT_NAME_OVERRIDES: Record<string, string> = {
  'CHAR-005': '伽利略',
  'CHAR-003': '达·芬奇',
  'CHAR-032': '冯·诺依曼',
  'CHAR-045': '但丁',
  'CHAR-054': '拿破仑',
};

function getGraphShortName(char: CharacterCardDefinition): string {
  if (GRAPH_SHORT_NAME_OVERRIDES[char.id]) return GRAPH_SHORT_NAME_OVERRIDES[char.id];
  if (char.name.length <= 5) return char.name;
  return char.name.includes('·') ? (char.name.split('·').pop() ?? char.name) : char.name;
}

export function buildDefaultPositions(): NodePosMap {
  const map: NodePosMap = {};
  const occupied: { x: number; y: number }[] = [];
  for (const c of CHARACTER_CATALOG) {
    if (!c.graphPos) continue;
    map[c.id] = { ...c.graphPos };
    occupied.push(c.graphPos);
  }

  const anchors = {
    math: { x: 240, y: 185 },
    science: { x: 925, y: 195 },
    arts: { x: 260, y: 585 },
    history: { x: 910, y: 590 },
    anomaly: { x: 1070, y: 700 },
  };
  const grid = Array.from({ length: 28 * 17 }, (_, i) => ({
    x: 55 + (i % 28) * 40,
    y: 48 + Math.floor(i / 28) * 40,
  })).filter(({ x, y }) => !occupied.some((p) => Math.abs(p.x - x) < 35 && Math.abs(p.y - y) < 35));
  const candidates = Object.fromEntries(Object.entries(anchors).map(([domain, anchor]) => [
    domain,
    [...grid].sort((a, b) => Math.hypot(a.x - anchor.x, a.y - anchor.y) - Math.hypot(b.x - anchor.x, b.y - anchor.y)),
  ])) as Record<CharacterCardDefinition['domain'], typeof grid>;
  const taken = new Set<(typeof grid)[number]>();
  for (const c of CHARACTER_CATALOG) {
    if (map[c.id]) continue;
    const point = candidates[c.domain].find((candidate) => !taken.has(candidate));
    if (!point) throw new Error('Bond constellation has no free positions');
    map[c.id] = point;
    taken.add(point);
  }
  return map;
}

const DEFAULT_POSITIONS = buildDefaultPositions();

function quadCurvePath(a: { x: number; y: number }, b: { x: number; y: number }, bend = 16): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const cx = mx + nx * bend;
  const cy = my + ny * bend;
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

/**
 * Interactive Museum Bond Constellation Graph (人物羁绊连线星图):
 * - Draggable circular medallions for the full collection
 * - Live curved SVG Bezier connection lines showing Unlocked (flowing gold), Partial (dashed bronze), and Undiscovered (dotted ink) bonds
 * - Click any node or bond edge/pill to spotlight its connected subgraph, read historical lore, and claim bond rewards!
 */
export const BondConstellationGraph: React.FC<BondConstellationGraphProps> = ({
  ownedCounts,
  unlockedBondIds,
  claimedBondIds,
  focusedCharacterId = null,
  onClaimBond,
  onInspectCharacter,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const mapViewportRef = useRef<HTMLDivElement>(null);
  const inspectorRef = useRef<HTMLDivElement>(null);
  const zoomTargetRef = useRef({ x: 600, y: 390 });
  const [zoomed, setZoomed] = useState(false);
  const [positions, setPositions] = useState<NodePosMap>(DEFAULT_POSITIONS);
  const [selectedBondId, setSelectedBondId] = useState<string | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [bondCategoryFilter, setBondCategoryFilter] = useState<
    'all' | CharacterBondDefinition['category']
  >('all');
  const dragRef = useRef<{
    id: string;
    moved: boolean;
    offsetX: number;
    offsetY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const didDragNode = useRef(false);

  useLayoutEffect(() => {
    const viewport = mapViewportRef.current;
    const svg = svgRef.current;
    if (!viewport || !svg) return;
    if (!zoomed) {
      viewport.scrollTo(0, 0);
      return;
    }
    const target = new DOMPoint(zoomTargetRef.current.x, zoomTargetRef.current.y);
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = target.matrixTransform(matrix);
    const bounds = viewport.getBoundingClientRect();
    viewport.scrollLeft += point.x - bounds.left - viewport.clientWidth / 2;
    viewport.scrollTop += point.y - bounds.top - viewport.clientHeight / 2;
  }, [zoomed]);

  useEffect(() => {
    if (focusedCharacterId && CHARACTER_MAP[focusedCharacterId]) {
      setSelectedCharId(focusedCharacterId);
      setSelectedBondId(null);
    }
  }, [focusedCharacterId]);

  const selectedBond: CharacterBondDefinition | null = useMemo(
    () => CHARACTER_BONDS.find((b) => b.id === selectedBondId) ?? null,
    [selectedBondId]
  );

  const selectedChar: CharacterCardDefinition | null = useMemo(
    () => (selectedCharId ? CHARACTER_MAP[selectedCharId] ?? null : null),
    [selectedCharId]
  );

  const relatedBondsForSelectedChar = useMemo(() => {
    if (!selectedCharId) return [];
    return CHARACTER_BONDS.filter((b) => b.characterIds.includes(selectedCharId));
  }, [selectedCharId]);

  // Determine which nodes & bonds are highlighted in the current focus state
  const highlightedCharSet = useMemo(() => {
    const set = new Set<string>();
    if (selectedBond) {
      selectedBond.characterIds.forEach((id) => set.add(id));
    } else if (selectedCharId) {
      set.add(selectedCharId);
      for (const b of relatedBondsForSelectedChar) {
        b.characterIds.forEach((id) => set.add(id));
      }
    }
    return set;
  }, [relatedBondsForSelectedChar, selectedBond, selectedCharId]);

  const highlightedBondSet = useMemo(() => {
    const set = new Set<string>();
    if (selectedBond) {
      set.add(selectedBond.id);
    } else if (selectedCharId) {
      relatedBondsForSelectedChar.forEach((b) => set.add(b.id));
    }
    return set;
  }, [relatedBondsForSelectedChar, selectedBond, selectedCharId]);

  const hasSelection = Boolean(selectedBond || selectedCharId);

  const clientToSvgCoords = (clientX: number, clientY: number) => {
    const matrix = svgRef.current?.getScreenCTM();
    return matrix ? new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse()) : { x: 600, y: 390 };
  };

  const handleNodePointerDown = (e: React.PointerEvent<SVGGElement>, charId: string) => {
    e.stopPropagation();
    didDragNode.current = false;
    if (e.pointerType === 'touch') return;
    const pt = clientToSvgCoords(e.clientX, e.clientY);
    const cur = positions[charId] ?? { x: 600, y: 390 };
    dragRef.current = {
      id: charId,
      moved: false,
      offsetX: cur.x - pt.x,
      offsetY: cur.y - pt.y,
      startX: cur.x,
      startY: cur.y,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const pt = clientToSvgCoords(e.clientX, e.clientY);
    const nx = Math.max(40, Math.min(1160, pt.x + dragRef.current.offsetX));
    const ny = Math.max(40, Math.min(736, pt.y + dragRef.current.offsetY));
    if (Math.hypot(nx - dragRef.current.startX, ny - dragRef.current.startY) <= 3 && !dragRef.current.moved) return;
    dragRef.current.moved = true;
    const id = dragRef.current.id;
    setPositions((old) => ({ ...old, [id]: { x: nx, y: ny } }));
  };

  const handleSvgPointerUp = () => {
    if (!dragRef.current) return;
    didDragNode.current = dragRef.current.moved;
    dragRef.current = null;
  };

  const toggleZoom = () => {
    if (!zoomed) {
      const focusedId = selectedCharId ?? selectedBond?.characterIds[0];
      zoomTargetRef.current = (focusedId && positions[focusedId]) || { x: 600, y: 390 };
    }
    setZoomed(!zoomed);
  };

  return (
    <div
      data-testid="bond-constellation-graph"
      className="rounded-[20px] bg-[#fbf9f4] border border-[#dad0bc] shadow-[0_14px_38px_rgba(48,38,22,0.09)] overflow-hidden"
    >
      {/* Top Toolbar & Quick Bond Filter Strip */}
      <div className="px-5 py-4 bg-[#f4efe4] border-b border-[#e2d8c5] flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono-archival text-[10.5px] tracking-[0.22em] uppercase text-[#946b20] font-semibold">
              CIVILIZATION CONSTELLATION · INTERACTIVE BOND GRAPH
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1e1913] mt-0.5">
              人物羁绊星图<span className="hidden md:inline"> · 可拖拽节点与连线图谱</span>
            </h2>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-[#7a6128] font-medium">
              <span className="w-5 h-0.5 bg-[#cf9624] inline-block" /> 已点亮羁绊
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#756754] font-medium">
              <span className="w-5 h-0.5 border-t-2 border-dashed border-[#a38b65] inline-block" /> 部分收集
            </span>
            <button
              type="button"
              onClick={() => setPositions(DEFAULT_POSITIONS)}
              className="ml-2 hidden px-3 py-1 rounded-full bg-[#fbf9f4] hover:bg-[#ece4d3] border border-[#d6cab2] text-[#4a4033] font-semibold cursor-pointer md:inline-flex"
            >
              重置星图布局
            </button>
          </div>
        </div>

        {/* Category filter + scrollable compact Bond Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `全部羁绊 (${CHARACTER_BONDS.length})` },
              { id: 'science', label: '科学探索' },
              { id: 'lineage', label: '文明谱系' },
              { id: 'philosophy', label: '思想哲学' },
              { id: 'arts', label: '文学艺术' },
              { id: 'rivalry', label: '宿敌交锋' },
              { id: 'anomaly', label: '异常档案' },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setBondCategoryFilter(cat.id);
                setSelectedBondId(null);
                setSelectedCharId(null);
              }}
              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border transition-colors cursor-pointer ${
                bondCategoryFilter === cat.id
                  ? 'bg-[#8c6014] text-[#fffaf0] border-[#8c6014]'
                  : 'bg-[#fbf9f4] text-[#6d6252] border-[#dfd6c4] hover:border-[#b89756]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Clickable Quick Bond Chips */}
        <div className="flex flex-wrap items-center gap-1.5 max-h-[96px] overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setSelectedBondId(null);
              setSelectedCharId(null);
            }}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
              !hasSelection
                ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15] shadow-xs'
                : 'bg-[#fbf9f4] text-[#5e5446] border-[#dcd1bc] hover:border-[#b8861e]'
            }`}
          >
            全景星图
          </button>
          {CHARACTER_BONDS.filter(
            (b) => bondCategoryFilter === 'all' || b.category === bondCategoryFilter
          ).map((bond) => {
            const ownedCount = bond.characterIds.filter((id) => (ownedCounts[id] ?? 0) > 0).length;
            const unlocked = unlockedBondIds.has(bond.id);
            const claimed = claimedBondIds.includes(bond.id);
            const active = selectedBondId === bond.id;
            return (
              <button
                key={bond.id}
                type="button"
                data-testid={`bond-chip-${bond.id}`}
                onClick={() => {
                  setSelectedBondId(bond.id);
                  setSelectedCharId(null);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15] shadow-xs'
                    : unlocked
                      ? 'bg-[#fff7dc] text-[#8a5d0c] border-[#ddb352] hover:border-[#b8861e]'
                      : 'bg-[#fbf9f4] text-[#665c4d] border-[#dfd6c4] hover:border-[#b89756]'
                }`}
              >
                <span>{bond.name}</span>
                <span className="font-mono-archival text-[10px] opacity-80">
                  {ownedCount}/{bond.characterIds.length}
                </span>
                {unlocked && !claimed && (
                  <span className="w-2 h-2 rounded-full bg-[#d4442c]" title="可领取奖励" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Interactive SVG Graph (8 cols) + Live Dossier Inspector (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-[#e2d8c5] bg-[#f4efe4] px-3 py-2 text-xs text-[#615543] md:hidden">
          <button
            type="button"
            aria-pressed={zoomed}
            aria-controls="bond-map-viewport"
            onClick={toggleZoom}
            className="min-h-11 shrink-0 rounded-full border border-[#bfa982] bg-[#fbf9f4] px-3 font-semibold text-[#4a4033]"
          >
            {zoomed ? '查看全图' : '放大点选'}
          </button>
          {selectedChar || selectedBond ? (
            <button
              type="button"
              onClick={() => inspectorRef.current?.scrollIntoView({ block: 'start' })}
              className="min-h-11 px-2 font-semibold text-[#624619] underline decoration-[#c7b699]"
            >
              查看{(selectedBond ?? selectedChar)?.name}
            </button>
          ) : (
            <span>{zoomed ? '滑动星图，轻点人物' : `已激活 ${unlockedBondIds.size} / ${CHARACTER_BONDS.length} 组羁绊`}</span>
          )}
        </div>
        {/* Left: Interactive SVG Constellation Canvas */}
        <div
          id="bond-map-viewport"
          ref={mapViewportRef}
          className={`lg:col-span-8 relative bg-[#faf6ed] border-b lg:border-b-0 lg:border-r border-[#e2d8c5] select-none md:overflow-hidden ${
            zoomed ? 'max-h-[min(62svh,28rem)] overflow-auto md:max-h-none' : 'overflow-hidden'
          }`}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 1200 780"
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerCancel={handleSvgPointerUp}
            onPointerLeave={handleSvgPointerUp}
            onClick={() => {
              setSelectedBondId(null);
              setSelectedCharId(null);
            }}
            className={`block h-auto w-full md:min-h-[540px] ${zoomed ? 'min-w-[1440px] md:min-w-0' : ''}`}
          >
            <defs>
              <clipPath id="museum-node-portrait">
                <circle cx="0" cy="0" r="18" />
              </clipPath>
              <filter id="gold-edge-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Subtle Sunlit Museum Architectural Celestial Grid */}
            <g opacity="0.45" pointerEvents="none">
              <circle cx="590" cy="390" r="345" fill="none" stroke="#d5c6a8" strokeWidth="1" strokeDasharray="5 5" />
              <circle cx="590" cy="390" r="225" fill="none" stroke="#dfd2b8" strokeWidth="0.9" />
              <line x1="40" y1="382" x2="1160" y2="382" stroke="#e5dbc6" strokeWidth="0.8" />
              <line x1="595" y1="30" x2="595" y2="750" stroke="#e5dbc6" strokeWidth="0.8" />
              {/* Subtle regional domain zone annotations */}
              <text x="58" y="38" fill="#a8987c" fontSize="11" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
                MATHEMATICS & COMPUTING · 数学与计算
              </text>
              <text x="840" y="38" fill="#a8987c" fontSize="11" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
                NATURAL SCIENCE · 自然科学
              </text>
              <text x="58" y="766" fill="#a8987c" fontSize="11" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
                LITERATURE & ARTS · 文学艺术
              </text>
              <text x="618" y="766" fill="#a8987c" fontSize="11" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
                HISTORY & THOUGHT · 历史思想
              </text>
              <text x="1038" y="766" fill="#3a8a7e" fontSize="10.5" fontFamily="JetBrains Mono, monospace" letterSpacing="1.6">
                SECTOR 404
              </text>
            </g>

            {/* ================= BOND CONNECTION EDGES (连线) ================= */}
            {CHARACTER_BONDS.map((bond, bondIdx) => {
              const unlocked = unlockedBondIds.has(bond.id);
              const ownedCount = bond.characterIds.filter((id) => (ownedCounts[id] ?? 0) > 0).length;
              const isPartial = !unlocked && ownedCount > 0;
              const isHighlighted = !hasSelection || highlightedBondSet.has(bond.id);

              // Compute visual centroid for bond pill tag
              const centroid = bond.characterIds.reduce(
                (acc, id) => {
                  const p = positions[id] ?? { x: 500, y: 320 };
                  return { x: acc.x + p.x / bond.characterIds.length, y: acc.y + p.y / bond.characterIds.length };
                },
                { x: 0, y: 0 }
              );

              return (
                <g
                  key={bond.id}
                  style={{ opacity: isHighlighted ? 1 : 0.18, transition: 'opacity 220ms ease' }}
                >
                  {bond.edges.map(([aId, bId], edgeIdx) => {
                    const pa = positions[aId];
                    const pb = positions[bId];
                    if (!pa || !pb) return null;
                    const bend = (bondIdx % 2 === 0 ? 1 : -1) * (14 + edgeIdx * 6);
                    const d = quadCurvePath(pa, pb, bend);

                    return (
                      <g
                        key={`${bond.id}-${aId}-${bId}`}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBondId(bond.id);
                          setSelectedCharId(null);
                        }}
                      >
                        {/* Wide invisible hit target for easy clicking on lines */}
                        <path d={d} fill="none" stroke="transparent" strokeWidth="18" />

                        {unlocked ? (
                          <>
                            <path
                              d={d}
                              fill="none"
                              stroke={bond.color}
                              strokeWidth={selectedBondId === bond.id ? 4 : 3}
                              strokeOpacity="0.88"
                              filter="url(#gold-edge-glow)"
                            />
                            <path
                              d={d}
                              fill="none"
                              stroke="#fff7d6"
                              strokeWidth="1.6"
                              className="bond-edge-flow"
                            />
                          </>
                        ) : isPartial ? (
                          <path
                            d={d}
                            fill="none"
                            stroke={bond.color}
                            strokeWidth={selectedBondId === bond.id ? 2.8 : 2}
                            strokeOpacity="0.65"
                            strokeDasharray="6 5"
                          />
                        ) : (
                          <path
                            d={d}
                            fill="none"
                            stroke="#bfb29a"
                            strokeWidth={selectedBondId === bond.id ? 2.2 : 1.3}
                            strokeDasharray="3 5"
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Floating Bond Name Pill (shown for unlocked/selected bonds to keep 57-node map crisp) */}
                  {(selectedBondId === bond.id || unlocked || (hasSelection && isHighlighted)) && (
                    <g
                      transform={`translate(${centroid.x.toFixed(1)}, ${centroid.y.toFixed(1)})`}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBondId(bond.id);
                        setSelectedCharId(null);
                      }}
                    >
                      <rect
                        x="-44"
                        y="-10"
                        width="88"
                        height="20"
                        rx="10"
                        fill={
                          selectedBondId === bond.id
                            ? '#211c15'
                            : unlocked
                              ? '#fff6d6'
                              : '#f6f1e6'
                        }
                        stroke={unlocked ? bond.color : '#cfc3ac'}
                        strokeWidth={unlocked ? 1.5 : 1}
                      />
                      <text
                        x="0"
                        y="3.2"
                        textAnchor="middle"
                        fontSize="8.8"
                        fontWeight="700"
                        fill={
                          selectedBondId === bond.id
                            ? '#ffefc2'
                            : unlocked
                              ? '#7d500a'
                              : '#706554'
                        }
                      >
                        {unlocked ? '✦ ' : ''}
                        {bond.name}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* ================= DRAGGABLE CHARACTER MEDALLION NODES ================= */}
            {CHARACTER_CATALOG.map((char) => {
              const pos = positions[char.id] ?? { x: 500, y: 320 };
              const count = ownedCounts[char.id] ?? 0;
              const isOwned = count > 0;
              const rMeta = RARITY_DISPLAY_META[char.rarity];
              const isHighlighted = !hasSelection || highlightedCharSet.has(char.id);
              const isSelected = selectedCharId === char.id;
              const showLabel = Boolean(char.graphPos || (hasSelection && isHighlighted));
              const showPortrait = showLabel || isOwned;

              return (
                <g
                  key={char.id}
                  data-testid={`graph-node-${char.id}`}
                  transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})${showLabel ? '' : ' scale(0.72)'}`}
                  onPointerDown={(e) => handleNodePointerDown(e, char.id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (didDragNode.current) return;
                    setSelectedCharId(char.id);
                    setSelectedBondId(null);
                  }}
                  className="cursor-grab active:cursor-grabbing"
                  style={{ opacity: isHighlighted ? 1 : 0.28, transition: 'opacity 220ms ease' }}
                >
                  <title>{char.name}</title>
                  {zoomed && <circle r="26" fill="transparent" pointerEvents="all" className="md:hidden" />}
                  {/* Selection / UR halo ring */}
                  {(isSelected || (isOwned && (char.rarity === 'UR' || char.rarity === 'EX'))) && (
                    <circle
                      cx="0"
                      cy="0"
                      r="25"
                      fill="none"
                      stroke={rMeta.color}
                      strokeWidth={isSelected ? 2.4 : 1.4}
                      strokeDasharray={isSelected ? undefined : '4 4'}
                      strokeOpacity="0.82"
                    />
                  )}

                  {/* Sculpted circular coin bezel */}
                  <circle cx="0" cy="1.5" r="20.5" fill="rgba(42, 32, 18, 0.2)" />
                  <circle
                    cx="0"
                    cy="0"
                    r="20.5"
                    fill={isOwned ? rMeta.bg : '#e8e0cf'}
                    stroke={isOwned ? rMeta.color : '#b3a792'}
                    strokeWidth={isOwned ? 2.5 : 1.5}
                  />

                  {/* Portrait inside circle clip */}
                  {showPortrait ? <image
                    href={char.portraitUrl}
                    x="-18"
                    y="-18"
                    width="36"
                    height="36"
                    preserveAspectRatio="xMidYMin slice"
                    clipPath="url(#museum-node-portrait)"
                    style={{
                      filter: isOwned
                        ? 'contrast(1.06) saturate(1.08)'
                        : 'grayscale(100%) contrast(0.75) brightness(0.72) opacity(0.42)',
                    }}
                  /> : (
                    <text textAnchor="middle" y="5" fontSize="15" fill="#746654">{char.name[0]}</text>
                  )}

                  {/* Tiny rarity badge on top-right of node */}
                  <rect
                    x="7"
                    y="-24"
                    width="21"
                    height="11.5"
                    rx="5.75"
                    fill={isOwned ? rMeta.color : '#8c8170'}
                    stroke="#fbf9f4"
                    strokeWidth="1"
                  />
                  <text
                    x="17.5"
                    y="-15.8"
                    textAnchor="middle"
                    fontSize="6.8"
                    fontWeight="800"
                    fill="#ffffff"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {char.rarity}
                  </text>

                  {/* Crisp nameplate pill beneath medallion */}
                  {showLabel && (
                    <>
                      <rect
                        x="-34"
                        y="23"
                        width="68"
                        height="15"
                        rx="7.5"
                        fill={isSelected ? '#211c15' : isOwned ? '#fbf9f4' : '#efe9dc'}
                        stroke={isSelected ? '#211c15' : isOwned ? '#d4c5a8' : '#dbd2c0'}
                        strokeWidth="0.9"
                      />
                      <text
                        x="0"
                        y="33.2"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="700"
                        fill={isSelected ? '#ffefc2' : isOwned ? '#1f1912' : '#857b6c'}
                      >
                        {getGraphShortName(char)}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="hidden px-4 py-2 bg-[#f5f0e4]/90 border-t border-[#e5dcc9] text-[11px] text-[#756a58] items-center justify-between md:flex">
            <span>提示：可拖拽任意人物圆形节点自由调整星图连线，点击连线或人物查看羁绊典故</span>
            <span className="font-mono-archival font-semibold text-[#8c661e]">
              已激活 {unlockedBondIds.size} / {CHARACTER_BONDS.length} 组羁绊
            </span>
          </div>
        </div>

        {/* Right: Live Bond / Character Dossier Inspector */}
        <div ref={inspectorRef} className="lg:col-span-4 scroll-mt-20 p-5 bg-[#fbf9f4] flex flex-col justify-between">
          {selectedBond ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-archival text-[10px] tracking-[0.2em] uppercase text-[#946b20] font-semibold">
                  {selectedBond.englishName}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    unlockedBondIds.has(selectedBond.id)
                      ? 'bg-[#fff5d4] text-[#8c5e0a] border border-[#dfba5c]'
                      : 'bg-[#f1ebdc] text-[#6d6252] border border-[#dcd2be]'
                  }`}
                >
                  {unlockedBondIds.has(selectedBond.id) ? '✦ 羁绊已点亮' : '待集齐成员'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#1f1912] mt-1">{selectedBond.name}</h3>
              <p className="mt-3 text-[13px] text-[#4c4235] leading-relaxed bg-[#f5f0e5] rounded-xl p-3.5 border border-[#e5dcc9]">
                {selectedBond.lore}
              </p>

              {/* Connected Members List */}
              <div className="mt-4">
                <div className="text-[11px] font-bold text-[#6e6250] mb-2">
                  连线人物成员（点击查看详情）
                </div>
                <div className="space-y-2">
                  {selectedBond.characterIds.map((cid) => {
                    const c = CHARACTER_MAP[cid];
                    if (!c) return null;
                    const owned = (ownedCounts[cid] ?? 0) > 0;
                    const rMeta = RARITY_DISPLAY_META[c.rarity];
                    return (
                      <div
                        key={cid}
                        onClick={() => {
                          if (owned) {
                            onInspectCharacter(c);
                          } else {
                            setSelectedCharId(cid);
                            setSelectedBondId(null);
                          }
                        }}
                        className={`flex items-center justify-between gap-2.5 p-2 rounded-xl border transition-all cursor-pointer ${
                          owned
                            ? 'bg-[#fffdf8] border-[#dfd4be] hover:border-[#b8892e]'
                            : 'bg-[#f4efe4]/65 border-[#e6decb] opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={c.portraitUrl}
                            alt={c.name}
                            className={`w-9 h-9 rounded-full object-cover object-top border-2 ${
                              owned ? '' : 'grayscale opacity-50'
                            }`}
                            style={{ borderColor: owned ? rMeta.color : '#bfb5a2' }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#1f1912] truncate">{c.name}</div>
                            <div className="text-[10px] text-[#7a6f5e]">{c.era}</div>
                          </div>
                        </div>
                        <span
                          className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold"
                          style={{
                            color: owned ? rMeta.color : '#8a7f6d',
                            backgroundColor: owned ? rMeta.bg : '#e8e0cf',
                          }}
                        >
                          {owned ? `${c.rarity} · 已收录` : `${c.rarity} · 未获得`}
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
                    🪙 +{selectedBond.rewardCoins} 币
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#fffdf8] border border-[#e0d4bc]">
                    ✦ +{selectedBond.rewardXp} XP
                  </span>
                  {selectedBond.rewardPackId && PACK_MAP[selectedBond.rewardPackId] && (
                    <span className="px-2 py-0.5 rounded bg-[#fff6d6] border border-[#dfb85a] text-[#85580a]">
                      🎁 赠「{PACK_MAP[selectedBond.rewardPackId].name}」
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="btn-claim-bond"
                  disabled={!unlockedBondIds.has(selectedBond.id) || claimedBondIds.includes(selectedBond.id)}
                  onClick={() => onClaimBond(selectedBond.id)}
                  className={`mt-3 w-full py-2 rounded-full text-xs font-bold transition-all ${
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
                      : '集齐上方全部连线人物后可领取'}
                </button>
              </div>
            </div>
          ) : selectedChar ? (
            <div>
              <div className="flex items-center gap-3">
                <img
                  src={selectedChar.portraitUrl}
                  alt={selectedChar.name}
                  className={`w-14 h-14 rounded-full object-cover object-top border-2 ${
                    (ownedCounts[selectedChar.id] ?? 0) > 0 ? '' : 'grayscale opacity-55'
                  }`}
                  style={{ borderColor: RARITY_DISPLAY_META[selectedChar.rarity].color }}
                />
                <div>
                  <span
                    className="inline-block px-2 py-0.5 rounded text-[10px] font-bold"
                    style={{
                      color: RARITY_DISPLAY_META[selectedChar.rarity].color,
                      backgroundColor: RARITY_DISPLAY_META[selectedChar.rarity].bg,
                    }}
                  >
                    {RARITY_DISPLAY_META[selectedChar.rarity].label}
                  </span>
                  <h3 className="text-lg font-bold text-[#1f1912] mt-0.5">{selectedChar.name}</h3>
                  <div className="text-[11px] text-[#7a6f5e]">{selectedChar.epithet}</div>
                </div>
              </div>

              <p className="mt-3.5 text-xs text-[#4f4538] leading-relaxed bg-[#f5f0e5] rounded-xl p-3 border border-[#e5dcc9]">
                {selectedChar.bio}
              </p>

              <div className="mt-4">
                <div className="text-[11px] font-bold text-[#6e6250] mb-2">
                  与该人物相连的羁绊 ({relatedBondsForSelectedChar.length})
                </div>
                <div className="space-y-2">
                  {relatedBondsForSelectedChar.map((b) => {
                    const unlocked = unlockedBondIds.has(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setSelectedBondId(b.id);
                          setSelectedCharId(null);
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-[#fffdf8] hover:bg-[#faf3e2] border border-[#e0d6c2] transition-colors cursor-pointer flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#1f1912]">{b.name}</div>
                          <div className="text-[10.5px] text-[#7a6f5e]">
                            {b.characterIds.map((id) => CHARACTER_MAP[id]?.name).join(' · ')}
                          </div>
                        </div>
                        <span
                          className={`text-[10.5px] font-bold ${
                            unlocked ? 'text-[#9e690c]' : 'text-[#8c806d]'
                          }`}
                        >
                          {unlocked ? '✦ 已点亮' : '查看 →'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {(ownedCounts[selectedChar.id] ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => onInspectCharacter(selectedChar)}
                  className="mt-5 w-full py-2.5 rounded-full bg-[#1f1a14] hover:bg-[#352b1f] text-[#faf5ea] text-xs font-bold cursor-pointer shadow-sm"
                >
                  打开 3D 人物闪卡详情 →
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col h-full">
              <div>
                <div className="font-mono-archival text-[10px] tracking-[0.2em] uppercase text-[#946b20] font-semibold">
                  CONSTELLATION OVERVIEW
                </div>
                <h3 className="text-lg font-bold text-[#1f1912] mt-0.5">
                  全星图羁绊总览（{unlockedBondIds.size}/{CHARACTER_BONDS.length}）
                </h3>
                <p className="text-xs text-[#6e6250] mt-1 leading-relaxed">
                  点击左侧任意人物节点或连线即可聚焦查看典故，也可以直接拖拽节点排布你的星图。
                </p>

                <div className="mt-4 space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {CHARACTER_BONDS.map((b) => {
                    const unlocked = unlockedBondIds.has(b.id);
                    const claimed = claimedBondIds.includes(b.id);
                    const have = b.characterIds.filter((id) => (ownedCounts[id] ?? 0) > 0).length;
                    return (
                      <div
                        key={b.id}
                        onClick={() => {
                          setSelectedBondId(b.id);
                          setSelectedCharId(null);
                        }}
                        className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          unlocked && !claimed
                            ? 'bg-[#fff7dc] border-[#ddb34e] shadow-xs'
                            : unlocked
                              ? 'bg-[#f7f2e7] border-[#dfd3bc]'
                              : 'bg-[#faf7f0]/75 border-[#e8e0cf] hover:border-[#cbbca0]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: unlocked ? b.color : '#bfb39c' }}
                            />
                            <span className="text-xs font-bold text-[#1f1912] truncate">{b.name}</span>
                            <span className="font-mono-archival text-[10px] text-[#7a6f5e]">
                              {have}/{b.characterIds.length}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-[#7a6d5a] truncate mt-0.5">
                            {b.characterIds.map((id) => CHARACTER_MAP[id]?.name).join(' · ')}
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
                          <span className="shrink-0 text-[10.5px] text-[#8c7f6c]">查看 →</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="mt-5 pt-3 border-t border-[#e8e0cf] text-[10.5px] text-[#8a7e6c] flex justify-between">
            <span>共 {CHARACTER_CATALOG.length} 颗星辰节点</span>
            <span>{CHARACTER_BONDS.length} 组历史连线</span>
          </div>
        </div>
      </div>
    </div>
  );
};
