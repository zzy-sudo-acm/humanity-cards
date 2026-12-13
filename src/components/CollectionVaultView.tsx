import { preloadCharacterCardCraft } from '../cards/urCraftLoaders';
import { SSR_FINISH_LABELS } from '../cards/ssr/ssrVisualProfiles';
import React, { useDeferredValue, useMemo, useState } from 'react';
import { Check, Play, Search, Sparkles } from 'lucide-react';
import { CHARACTER_CATALOG, DOMAIN_LABELS, RARITY_DISPLAY_META } from '../data/charactersCatalog';
import type { CharacterCardDefinition, CharacterRarity } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import { resolveRevealDirector } from '../reveal/revealRegistry';
import type { CardFinish } from '../types/game';
import { CharacterCardThumbnail } from './CharacterCardThumbnail';
import { CharacterCard3D } from './deferredCards';
import { MuseumDialog } from './MuseumDialog';

interface CollectionVaultViewProps {
  ownedCounts: Record<string, number>;
  ownedFinishes?: Record<string, CardFinish[]>;
  reducedMotion?: boolean;
  onJumpToBondGraph: (characterId: string) => void;
  onJumpToDraw: () => void;
  onReplayCinematic?: (character: CharacterCardDefinition, finish: CardFinish) => void;
}

type RarityFilter = 'all' | CharacterRarity;

const RARITIES: CharacterRarity[] = ['EX', 'UR', 'SSR', 'SR', 'R', 'N'];
const SORTED_CATALOG = [...CHARACTER_CATALOG].sort(
  (a, b) => RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity) || a.number - b.number,
);
const STATUS_FILTERS = [
  ['owned', '已收藏'],
  ['all', '全部'],
  ['missing', '未收藏'],
] as const;
const FINISH_ORDER: CardFinish[] = ['gilded', 'holo', 'anomaly', 'standard'];

interface WingTheme {
  wingName: string;
  subtitle: string;
  craftSpec: string;
  accent: string;
  bg: string;
  border: string;
  ink: string;
  activeBg: string;
  activeInk: string;
  barTrack: string;
}

const WING_THEMES: Record<CharacterRarity, WingTheme> = {
  EX: {
    wingName: '异常密藏',
    subtitle: '第404区收容特展',
    craftSpec: '全息裂隙工艺 · 专属异常突破演出',
    accent: '#0e7d6e',
    bg: '#eef9f6',
    border: '#9ad8cc',
    ink: '#0d4a42',
    activeBg: '#0d2624',
    activeInk: '#a8fff0',
    barTrack: '#cdebe4',
  },
  UR: {
    wingName: '群星主厅',
    subtitle: '至高文明坐标',
    craftSpec: '24K 鎏金浮雕工艺 · 专属四幕星光出场演出',
    accent: '#a66e0c',
    bg: '#fdf7e6',
    border: '#e2c57e',
    ink: '#543807',
    activeBg: '#22190c',
    activeInk: '#ffebb3',
    barTrack: '#f0dfa9',
  },
  SSR: {
    wingName: '殿堂长廊',
    subtitle: '各域宗师杰作',
    craftSpec: '全员 24K 镀金浮雕工艺 · 鎏金扫印流光 · 领域专属演出',
    accent: '#b57414',
    bg: '#fcf4e4',
    border: '#e2ca96',
    ink: '#5c3c0d',
    activeBg: '#2b1f10',
    activeInk: '#ffe7b3',
    barTrack: '#eddab2',
  },
  SR: {
    wingName: '传奇萌星',
    subtitle: '历史先驱 Q 版手办卡',
    craftSpec: '星月银紫绘本框 · 专属 Q 版小人插画与道具',
    accent: '#663fa6',
    bg: '#f6f1fc',
    border: '#cfc0e8',
    ink: '#3a2263',
    activeBg: '#251938',
    activeInk: '#eadfff',
    barTrack: '#dfd3f2',
  },
  R: {
    wingName: '典藏萌星',
    subtitle: '星火传承 Q 版手办卡',
    craftSpec: '青瓷釉面绘本框 · 专属 Q 版小人插画与道具',
    accent: '#236487',
    bg: '#eff6fa',
    border: '#b5d2e3',
    ink: '#184057',
    activeBg: '#162936',
    activeInk: '#d9f0ff',
    barTrack: '#cfe3ef',
  },
  N: {
    wingName: '星火萌星',
    subtitle: '群星基石 Q 版手账卡',
    craftSpec: '暖奶油棉纸手账框 · 专属 Q 版小人插画与道具',
    accent: '#6b5e4c',
    bg: '#f6f1e7',
    border: '#d9ceb9',
    ink: '#3d3428',
    activeBg: '#29221a',
    activeInk: '#f7eedc',
    barTrack: '#e3d9c5',
  },
};

const CATALOG_TOTAL_BY_RARITY: Record<CharacterRarity, number> = RARITIES.reduce(
  (acc, r) => {
    acc[r] = CHARACTER_CATALOG.filter((c) => c.rarity === r).length;
    return acc;
  },
  {} as Record<CharacterRarity, number>,
);

function normalizeSearch(value: string) {
  return value.normalize('NFKD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
}

const SEARCH_INDEX = new Map(
  CHARACTER_CATALOG.map((character) => [
    character.id,
    normalizeSearch(`${character.name} ${character.englishName} ${character.id} ${character.tags.join(' ')} ${character.epithet}`),
  ]),
);

const FINISH_BADGE_META: Record<CardFinish, { label: string; color: string; bg: string }> = {
  standard: { label: '典藏', color: '#6b5b43', bg: '#f1eadb' },
  holo: { label: '全息', color: '#1b6c8c', bg: '#e5f3f9' },
  gilded: { label: '24K镀金', color: '#8f5a0a', bg: '#fdf2d4' },
  anomaly: { label: '异常', color: '#0d7365', bg: '#e0f7f2' },
};

export function CollectionVaultView({
  ownedCounts,
  ownedFinishes = {},
  reducedMotion = false,
  onJumpToBondGraph,
  onJumpToDraw,
  onReplayCinematic,
}: CollectionVaultViewProps) {
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number][0]>('owned');
  const [rarity, setRarity] = useState<RarityFilter>('all');
  const [domain, setDomain] = useState<'all' | CharacterCardDefinition['domain']>('all');
  const [search, setSearch] = useState('');
  const [inspected, setInspected] = useState<CharacterCardDefinition | null>(null);
  const [finish, setFinish] = useState<CardFinish>('standard');
  const [flipped, setFlipped] = useState(false);

  const query = normalizeSearch(useDeferredValue(search));

  const rarityStats = useMemo(() => {
    const owned: Record<CharacterRarity, number> = { EX: 0, UR: 0, SSR: 0, SR: 0, R: 0, N: 0 };
    let totalOwned = 0;
    for (const c of CHARACTER_CATALOG) {
      if ((ownedCounts[c.id] ?? 0) > 0) {
        owned[c.rarity] += 1;
        totalOwned += 1;
      }
    }
    return { owned, totalOwned };
  }, [ownedCounts]);

  const filtered = useMemo(() => {
    const terms = query ? query.split(/\s+/) : [];
    return SORTED_CATALOG.filter((character) => {
      const owned = (ownedCounts[character.id] ?? 0) > 0;
      return (
        (status === 'all' || owned === (status === 'owned')) &&
        (rarity === 'all' || character.rarity === rarity) &&
        (domain === 'all' || character.domain === domain) &&
        terms.every((term) => SEARCH_INDEX.get(character.id)?.includes(term))
      );
    });
  }, [domain, ownedCounts, query, rarity, status]);

  const groupedByWing = useMemo(() => {
    if (rarity !== 'all' || query) return null;
    const map = new Map<CharacterRarity, CharacterCardDefinition[]>();
    for (const item of filtered) {
      const list = map.get(item.rarity);
      if (list) list.push(item);
      else map.set(item.rarity, [item]);
    }
    return RARITIES.filter((r) => (map.get(r)?.length ?? 0) > 0).map((r) => ({
      rarity: r,
      items: map.get(r)!,
    }));
  }, [filtered, query, rarity]);

  const bestFinish = (character: CharacterCardDefinition): CardFinish => {
    if (character.rarity === 'SSR') return 'gilded';
    return FINISH_ORDER.find((candidate) => ownedFinishes[character.id]?.includes(candidate)) ?? 'standard';
  };

  const preloadInspectCard = (character: CharacterCardDefinition) => {
    void CharacterCard3D.preload();
    void preloadCharacterCardCraft(character);
  };

  const openCard = (character: CharacterCardDefinition) => {
    preloadInspectCard(character);
    soundEngine.playClick();
    setInspected(character);
    setFinish(bestFinish(character));
    setFlipped(false);
  };

  const canReplay = inspected && onReplayCinematic && resolveRevealDirector(inspected);
  const finishChoices = inspected ? ownedFinishes[inspected.id] ?? [] : [];
  const totalPct = Math.round((rarityStats.totalOwned / CHARACTER_CATALOG.length) * 100);
  const emptyCollection = status === 'owned' && rarityStats.totalOwned === 0 && !query && rarity === 'all' && domain === 'all';

  const renderShowcaseGrid = (tier: CharacterRarity, items: CharacterCardDefinition[]) => {
    const isMonumental = tier === 'EX' || tier === 'UR';
    const isMasterpiece = tier === 'SSR';
    const theme = WING_THEMES[tier];

    if (isMonumental) {
      return (
        <ul
          aria-label={`${tier} ${theme.wingName}卡牌`}
          className="grid grid-cols-1 gap-5 min-[460px]:grid-cols-2 lg:grid-cols-3"
        >
          {items.map((character) => {
            const owned = (ownedCounts[character.id] ?? 0) > 0;
            const cardFinish = bestFinish(character);
            const hasCinematic = owned && Boolean(onReplayCinematic && resolveRevealDirector(character));
            return (
              <li
                key={character.id}
                className={`vault-vitrine-card vault-cv-monumental ${
                  tier === 'EX' ? 'vault-vitrine-ex' : 'vault-vitrine-ur'
                }`}
              >
                <button
                  type="button"
                  data-testid={`vault-card-${character.id}`}
                  aria-label={owned ? `查看 ${character.name} ${character.rarity} 卡牌` : `${character.name}，未收藏，前往抽卡`}
                  onPointerEnter={owned ? () => preloadInspectCard(character) : undefined}
                  onFocus={owned ? () => preloadInspectCard(character) : undefined}
                  onClick={owned ? () => openCard(character) : onJumpToDraw}
                  className="block w-full cursor-pointer rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9e6e18]"
                >
                  {owned ? (
                    <CharacterCardThumbnail character={character} finish={cardFinish} />
                  ) : (
                    <div
                      className="card-thumbnail relative flex flex-col justify-between p-4"
                      style={{
                        background:
                          tier === 'EX'
                            ? 'linear-gradient(160deg, #162929 0%, #1d3635 100%)'
                            : 'linear-gradient(160deg, #272017 0%, #372c1e 100%)',
                      }}
                    >
                      <img
                        src={character.portraitUrl}
                        loading="lazy"
                        decoding="async"
                        alt=""
                        className="absolute inset-0 size-full object-cover grayscale opacity-[0.14]"
                        style={{ objectPosition: character.portraitPosition || '50% 20%' }}
                      />
                      <div className="relative z-10 flex items-center justify-between font-mono-archival text-[10px] tracking-[0.16em] text-[#e6d7b6]/75">
                        <span>{character.rarity} · NO.{String(character.number).padStart(3, '0')}</span>
                        <span>待入藏</span>
                      </div>
                      <div className="relative z-10 my-auto text-center">
                        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full border border-[#e6c884]/35 text-[#e6c884]/75">
                          <Sparkles size={18} strokeWidth={1.6} aria-hidden="true" />
                        </div>
                        <span className="block text-base font-bold tracking-[0.06em] text-[#f7ebd1]">
                          {character.name}
                        </span>
                        <span className="mt-1 block text-[11px] text-[#d4c3a1]/80">
                          {character.era}
                        </span>
                      </div>
                      <div className="relative z-10 text-center text-[11px] font-semibold text-[#e8cb82]">
                        前往桌台启封寻访
                      </div>
                    </div>
                  )}
                </button>

                {/* Museum Exhibit Plaque beneath monumental UR / EX card */}
                <div className="mt-3 flex items-center justify-between gap-2 px-1">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[#1f1912] truncate">{character.name}</span>
                      {character.urTheme && (
                        <span
                          className="shrink-0 rounded px-1.5 py-[1px] text-[10px] font-semibold"
                          style={{ color: theme.accent, backgroundColor: `${theme.accent}18` }}
                        >
                          {character.urTheme}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[#6a5a42] truncate">
                      {character.epithet}
                    </p>
                  </div>
                  {owned && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {hasCinematic && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onReplayCinematic?.(character, cardFinish);
                          }}
                          aria-label={`重播 ${character.name} 出场演出`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#d6b772] bg-[#fff9e8] px-2.5 py-1 text-[11px] font-bold text-[#7c510a] hover:bg-[#ffefc4] cursor-pointer"
                        >
                          <Play size={11} fill="currentColor" aria-hidden="true" />
                          <span>演出</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openCard(character)}
                        className="rounded-full bg-[#241c13] px-2.5 py-1 text-[11px] font-semibold text-[#faf3e3] hover:bg-[#3b2e1e] cursor-pointer"
                      >
                        检视
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      );
    }

    if (isMasterpiece) {
      return (
        <ul
          aria-label="SSR 殿堂长廊卡牌"
          className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 sm:gap-5"
        >
          {items.map((character) => {
            const owned = (ownedCounts[character.id] ?? 0) > 0;
            const cardFinish = bestFinish(character);
            const finishBadge = FINISH_BADGE_META[cardFinish];
            return (
              <li key={character.id} className="vault-vitrine-card vault-vitrine-ssr vault-cv-masterpiece">
                <button
                  type="button"
                  data-testid={`vault-card-${character.id}`}
                  aria-label={owned ? `查看 ${character.name} ${character.rarity} 卡牌` : `${character.name}，未收藏，前往抽卡`}
                  onPointerEnter={owned ? () => preloadInspectCard(character) : undefined}
                  onFocus={owned ? () => preloadInspectCard(character) : undefined}
                  onClick={owned ? () => openCard(character) : onJumpToDraw}
                  className="block w-full cursor-pointer rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9e6e18]"
                >
                  {owned ? (
                    <CharacterCardThumbnail character={character} finish={cardFinish} />
                  ) : (
                    <div className="card-thumbnail bg-[#e9dfd0]">
                      <img
                        src={character.portraitUrl}
                        loading="lazy"
                        decoding="async"
                        alt=""
                        className="absolute inset-0 size-full object-cover grayscale opacity-20"
                        style={{ objectPosition: character.portraitPosition || '50% 20%' }}
                      />
                      <div className="absolute inset-x-2 bottom-3 text-center text-[#423422]">
                        <span className="block text-xs font-bold">{character.name}</span>
                        <span className="mt-0.5 block text-[11px] text-[#7a6443]">未收藏 · SSR</span>
                      </div>
                    </div>
                  )}
                </button>
                <div className="mt-2.5 flex items-center justify-between gap-1.5 px-0.5">
                  <span className="text-xs font-bold text-[#2b2217] truncate">{character.name}</span>
                  {owned ? (
                    <span
                      className="shrink-0 rounded px-1.5 py-[1px] text-[10px] font-bold"
                      style={{ color: finishBadge.color, backgroundColor: finishBadge.bg }}
                    >
                      {finishBadge.label}
                    </span>
                  ) : (
                    <span className="shrink-0 font-mono-archival text-[10px] text-[#8a7a62]">
                      #{String(character.number).padStart(3, '0')}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      );
    }

    return (
      <ul
        aria-label={`${tier} ${theme.wingName}卡牌`}
        className="grid grid-cols-2 gap-4 min-[490px]:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5"
      >
        {items.map((character) => {
          const owned = (ownedCounts[character.id] ?? 0) > 0;
          return (
            <li key={character.id} className="aspect-[356/518] vault-cv-standard">
              <button
                type="button"
                data-testid={`vault-card-${character.id}`}
                aria-label={owned ? `查看 ${character.name} ${character.rarity} 卡牌` : `${character.name}，未收藏，前往抽卡`}
                onPointerEnter={owned ? () => preloadInspectCard(character) : undefined}
                onFocus={owned ? () => preloadInspectCard(character) : undefined}
                onClick={owned ? () => openCard(character) : onJumpToDraw}
                className="block w-full cursor-pointer rounded-lg text-left transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9e6e18]"
              >
                {owned ? (
                  <CharacterCardThumbnail character={character} finish={bestFinish(character)} />
                ) : (
                  <div className="card-thumbnail bg-[#e7decb]">
                    <img
                      src={character.portraitUrl}
                      loading="lazy"
                      decoding="async"
                      alt=""
                      className="absolute inset-0 size-full object-cover grayscale opacity-20"
                      style={{ objectPosition: character.portraitPosition || '50% 20%' }}
                    />
                    <div className="absolute inset-x-2 bottom-3 text-center text-[#423422]">
                      <span className="block text-xs font-bold">{character.name}</span>
                      <span className="mt-0.5 block text-[11px]">未收藏 · {character.rarity}</span>
                    </div>
                  </div>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <main data-testid="collection-vault-view" className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-10">
      {/* Gallery Header + Overall Progress */}
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-[0.04em] text-[#1e1913] sm:text-3xl">私人藏馆</h1>
          <p className="mt-1 text-sm text-[#65543b]">
            按稀有度展厅分类典藏 · 检视 3D 鎏金工艺与重播专属出场演出
          </p>
        </div>
        <div className="w-full max-w-xs">
          <div className="mb-1.5 flex items-baseline justify-between text-sm tabular-nums text-[#65543b]">
            <span>
              馆藏总进度 <strong className="text-[#1f1912]">{rarityStats.totalOwned}</strong> / {CHARACTER_CATALOG.length}
            </span>
            <span className="font-mono-archival text-xs font-bold text-[#8c6114]">{totalPct}%</span>
          </div>
          <progress className="museum-progress" aria-label="总收藏进度" value={rarityStats.totalOwned} max={CHARACTER_CATALOG.length} />
        </div>
      </header>

      {/* LEVEL-1 PROMINENT RARITY WING NAVIGATION */}
      <nav aria-label="稀有度展厅分类" className="mt-6">
        <div
          role="tablist"
          aria-label="按稀有度浏览藏馆"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7"
        >
          {/* All Wings Overview Tab */}
          <button
            type="button"
            role="tab"
            data-testid="vault-rarity-tab-all"
            aria-selected={rarity === 'all'}
            onClick={() => {
              soundEngine.playClick();
              setRarity('all');
            }}
            className="vault-wing-tab"
            style={
              {
                '--wing-accent': '#9c6e1b',
                '--wing-bg': '#fbf9f4',
                '--wing-border': '#dbd0bc',
                '--wing-ink': '#2b2217',
                '--wing-active-bg': '#1f1a14',
                '--wing-active-ink': '#fff6e0',
              } as React.CSSProperties
            }
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-display text-sm font-extrabold tracking-wider">ALL</span>
              <span className="font-mono-archival text-[11px] font-bold tabular-nums opacity-85">
                {rarityStats.totalOwned}/{CHARACTER_CATALOG.length}
              </span>
            </div>
            <div>
              <div className="text-xs font-bold">全部展厅</div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e4dac6]/75">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${totalPct}%`,
                    backgroundColor: rarity === 'all' ? '#e7be62' : '#a77c31',
                  }}
                />
              </div>
            </div>
          </button>

          {/* 6 Dedicated Rarity Wing Tabs: EX / UR / SSR / SR / R / N */}
          {RARITIES.map((tier) => {
            const theme = WING_THEMES[tier];
            const owned = rarityStats.owned[tier];
            const total = CATALOG_TOTAL_BY_RARITY[tier];
            const pct = total > 0 ? Math.round((owned / total) * 100) : 0;
            const isSelected = rarity === tier;
            const isComplete = owned === total && total > 0;
            return (
              <button
                key={tier}
                type="button"
                role="tab"
                data-testid={`vault-rarity-tab-${tier}`}
                aria-selected={isSelected}
                onClick={() => {
                  soundEngine.playClick();
                  setRarity(tier);
                }}
                className="vault-wing-tab"
                style={
                  {
                    '--wing-accent': theme.accent,
                    '--wing-bg': theme.bg,
                    '--wing-border': theme.border,
                    '--wing-ink': theme.ink,
                    '--wing-active-bg': theme.activeBg,
                    '--wing-active-ink': theme.activeInk,
                  } as React.CSSProperties
                }
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="font-display text-sm font-extrabold tracking-wider"
                    style={{ color: isSelected ? theme.activeInk : theme.accent }}
                  >
                    {tier}
                  </span>
                  <span className="font-mono-archival text-[11px] font-bold tabular-nums opacity-90">
                    {owned}/{total}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1 text-xs font-bold">
                    <span className="truncate">{theme.wingName}</span>
                    {isComplete && (
                      <Check size={12} strokeWidth={2.5} aria-label="已全收" className="shrink-0" />
                    )}
                  </div>
                  <div
                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                    style={{
                      backgroundColor: isSelected ? 'rgba(255,255,255,0.18)' : theme.barTrack,
                    }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isSelected ? theme.activeInk : theme.accent,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Specific Wing Exhibition Plaque */}
      {rarity !== 'all' && (
        <section
          aria-label={`${rarity} 展厅说明`}
          className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4"
          style={{
            backgroundColor: WING_THEMES[rarity].bg,
            borderColor: WING_THEMES[rarity].border,
            color: WING_THEMES[rarity].ink,
          }}
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="inline-flex items-center rounded-md px-2 py-0.5 font-display text-xs font-extrabold tracking-wider text-white"
                style={{ backgroundColor: WING_THEMES[rarity].accent }}
              >
                {rarity}
              </span>
              <h2 className="text-lg font-bold tracking-[0.03em]">
                {WING_THEMES[rarity].wingName} · {WING_THEMES[rarity].subtitle}
              </h2>
            </div>
            <p className="mt-1 text-xs opacity-85">{WING_THEMES[rarity].craftSpec}</p>
          </div>
          <div className="flex items-center gap-3 text-right">
            <div>
              <div className="font-mono-archival text-sm font-extrabold tabular-nums">
                {rarityStats.owned[rarity]} / {CATALOG_TOTAL_BY_RARITY[rarity]}
              </div>
              <div className="text-[11px] opacity-80">
                收集率 {Math.round((rarityStats.owned[rarity] / CATALOG_TOTAL_BY_RARITY[rarity]) * 100)}%
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Secondary Filters: Collection Status + Domain + Search */}
      <div className="mt-5 flex flex-col gap-3 border-b border-[#ded4c0] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div role="group" aria-label="收藏状态" className="flex shrink-0">
            {STATUS_FILTERS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                data-testid={`vault-status-${value}`}
                className="museum-tab"
                aria-pressed={status === value}
                onClick={() => setStatus(value)}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="relative min-w-0 w-full sm:w-64">
            <Search size={16} className="pointer-events-none absolute left-3 top-3 text-[#766446]" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="搜索馆藏人物"
              placeholder="搜索人物、标签或编号"
              className="h-10 w-full rounded-full border border-[#ddd2bc] bg-[#fbf8ef] pl-9 pr-3 text-sm text-[#1e1913] focus:border-[#a67628] focus:outline-none"
            />
          </label>
        </div>

        {/* Always-accessible Domain Filter Strip */}
        <div role="group" aria-label="领域筛选" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={domain === 'all'}
            onClick={() => setDomain('all')}
            className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors cursor-pointer ${
              domain === 'all'
                ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15]'
                : 'bg-[#fbf9f4] text-[#635644] border-[#ded5c3] hover:border-[#b58b35]'
            }`}
          >
            全部领域
          </button>
          {(Object.entries(DOMAIN_LABELS) as [CharacterCardDefinition['domain'], string][]).map(
            ([value, label]) => (
              <button
                key={value}
                type="button"
                data-testid={`vault-domain-${value}`}
                aria-pressed={domain === value}
                onClick={() => setDomain(value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors cursor-pointer ${
                  domain === value
                    ? 'bg-[#211c15] text-[#faf5ea] border-[#211c15]'
                    : 'bg-[#fbf9f4] text-[#635644] border-[#ded5c3] hover:border-[#b58b35]'
                }`}
              >
                {label}
              </button>
            ),
          )}
          {(domain !== 'all' || query) && (
            <button
              type="button"
              onClick={() => {
                setDomain('all');
                setSearch('');
              }}
              className="ml-auto text-xs font-semibold text-[#875c14] underline decoration-[#ccb68c] hover:text-[#4e3307] cursor-pointer"
            >
              重置筛选
            </button>
          )}
        </div>
      </div>

      {/* Exhibition Hall Content */}
      {filtered.length === 0 ? (
        <div className="grid justify-items-center gap-4 px-2 py-16 text-center text-sm text-[#65543b]">
          <p role="status">
            {emptyCollection
              ? '藏馆还没有收录人物，前往抽卡桌台拆开你的第一个卡包。'
              : status === 'owned' && rarity !== 'all' && rarityStats.owned[rarity] === 0
                ? `${WING_THEMES[rarity].wingName}（${rarity}）尚无已收藏人物。可切换「全部」预览图鉴，或前往桌台抽卡。`
                : '没有符合当前筛选条件的人物。'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {status === 'owned' && !emptyCollection && (
              <button
                type="button"
                className="museum-button"
                onClick={() => setStatus('all')}
              >
                查看全部图鉴（含未收藏）
              </button>
            )}
            <button
              type="button"
              className="museum-button museum-button-primary"
              onClick={onJumpToDraw}
            >
              前往抽卡桌台
            </button>
          </div>
        </div>
      ) : groupedByWing ? (
        <div className="mt-7 space-y-10">
          {groupedByWing.map(({ rarity: tier, items }) => {
            const theme = WING_THEMES[tier];
            return (
              <section key={tier} aria-labelledby={`vault-wing-heading-${tier}`}>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e4dac6] pb-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-flex items-center rounded px-2 py-0.5 font-display text-xs font-extrabold tracking-wider text-white"
                      style={{ backgroundColor: theme.accent }}
                    >
                      {tier}
                    </span>
                    <h2 id={`vault-wing-heading-${tier}`} className="text-base font-bold text-[#1e1913]">
                      {theme.wingName}
                    </h2>
                    <span className="font-mono-archival text-xs text-[#7a6b54] tabular-nums">
                      已收 {rarityStats.owned[tier]} / {CATALOG_TOTAL_BY_RARITY[tier]}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setRarity(tier);
                    }}
                    className="text-xs font-semibold hover:underline cursor-pointer"
                    style={{ color: theme.accent }}
                  >
                    进入 {tier} 专厅
                  </button>
                </div>
                {renderShowcaseGrid(tier, items)}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="mt-6">
          {rarity !== 'all' ? (
            renderShowcaseGrid(rarity, filtered)
          ) : (
            <ul
              aria-label="人物卡牌搜索结果"
              className="grid grid-cols-2 gap-4 min-[490px]:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5"
            >
              {filtered.map((character) => {
                const owned = (ownedCounts[character.id] ?? 0) > 0;
                const rMeta = RARITY_DISPLAY_META[character.rarity];
                return (
                  <li key={character.id} className="aspect-[356/518] vault-cv-standard">
                    <button
                      type="button"
                      data-testid={`vault-card-${character.id}`}
                      aria-label={owned ? `查看 ${character.name} ${character.rarity} 卡牌` : `${character.name}，未收藏，前往抽卡`}
                      onPointerEnter={owned ? () => preloadInspectCard(character) : undefined}
                      onFocus={owned ? () => preloadInspectCard(character) : undefined}
                      onClick={owned ? () => openCard(character) : onJumpToDraw}
                      className="block w-full cursor-pointer rounded-lg text-left"
                    >
                      {owned ? (
                        <CharacterCardThumbnail character={character} finish={bestFinish(character)} />
                      ) : (
                        <div className="card-thumbnail bg-[#e7decb]">
                          <img
                            src={character.portraitUrl}
                            loading="lazy"
                            decoding="async"
                            alt=""
                            className="absolute inset-0 size-full object-cover grayscale opacity-20"
                            style={{ objectPosition: character.portraitPosition || '50% 20%' }}
                          />
                          <div className="absolute inset-x-2 bottom-3 text-center text-[#423422]">
                            <span className="block text-xs font-bold">{character.name}</span>
                            <span className="mt-0.5 block text-[11px]" style={{ color: rMeta.color }}>
                              未收藏 · {character.rarity}
                            </span>
                          </div>
                        </div>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* 3D Card Detail Inspection Modal */}
      {inspected && (
        <MuseumDialog
          label={inspected.name}
          testId="vault-card-modal"
          closeTestId="close-vault-modal"
          onClose={() => setInspected(null)}
        >
          <div className="flex flex-col items-center px-1.5 pb-4 pt-12 min-[375px]:px-4 sm:px-10">
            <CharacterCard3D
              character={inspected}
              finish={finish}
              flipped={flipped}
              onFlipChange={setFlipped}
              reducedMotion={reducedMotion}
              entryGlint={!reducedMotion}
            />
            {finishChoices.length > 1 && inspected.rarity !== 'SSR' && (
              <div role="group" aria-label="馆藏材质" className="mt-4 flex flex-wrap justify-center gap-1.5">
                {finishChoices.map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    className="museum-button"
                    aria-pressed={choice === finish}
                    onClick={() => {
                      soundEngine.playClick();
                      setFinish(choice);
                    }}
                  >
                    {choice === 'anomaly' ? '异常材质' : SSR_FINISH_LABELS[choice].cn}
                  </button>
                ))}
              </div>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-1.5">
              <button
                type="button"
                className="museum-button museum-button-primary"
                onClick={() => {
                  soundEngine.playCardFlip();
                  setFlipped((value) => !value);
                }}
              >
                {flipped ? '翻回正面' : '翻看背面'}
              </button>
              {canReplay && (
                <button
                  type="button"
                  className="museum-button"
                  data-testid="btn-vault-replay-cinematic"
                  onClick={() => {
                    setInspected(null);
                    onReplayCinematic?.(inspected, finish);
                  }}
                >
                  重播演出
                </button>
              )}
              <button
                type="button"
                className="museum-button"
                onClick={() => {
                  setInspected(null);
                  onJumpToBondGraph(inspected.id);
                }}
              >
                查看星图羁绊
              </button>
            </div>
          </div>
        </MuseumDialog>
      )}
    </main>
  );
}
