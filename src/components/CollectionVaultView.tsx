import { useDeferredValue, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { SSR_FINISH_LABELS } from '../cards/ssr/ssrCraftFactory';
import { CHARACTER_CATALOG, DOMAIN_LABELS } from '../data/charactersCatalog';
import type { CharacterCardDefinition, CharacterRarity } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import { resolveRevealDirector } from '../reveal/revealRegistry';
import type { CardFinish } from '../types/game';
import { CharacterCard3D, CharacterCardThumbnail } from './CharacterCard3D';
import { MuseumDialog } from './MuseumDialog';

interface CollectionVaultViewProps {
  ownedCounts: Record<string, number>;
  ownedFinishes?: Record<string, CardFinish[]>;
  reducedMotion?: boolean;
  onJumpToBondGraph: (characterId: string) => void;
  onJumpToDraw: () => void;
  onReplayCinematic?: (character: CharacterCardDefinition, finish: CardFinish) => void;
}

const RARITIES: CharacterRarity[] = ['EX', 'UR', 'SSR', 'SR', 'R', 'N'];
const SORTED_CATALOG = [...CHARACTER_CATALOG].sort(
  (a, b) => RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity) || a.number - b.number,
);
const STATUS_FILTERS = [['owned', '已收藏'], ['all', '全部'], ['missing', '未收藏']] as const;
const FINISH_ORDER: CardFinish[] = ['gilded', 'holo', 'anomaly', 'standard'];

function normalizeSearch(value: string) {
  return value.normalize('NFKD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
}

const SEARCH_INDEX = new Map(CHARACTER_CATALOG.map((character) => [
  character.id,
  normalizeSearch(`${character.name} ${character.englishName} ${character.id} ${character.tags.join(' ')}`),
]));

export function CollectionVaultView({
  ownedCounts,
  ownedFinishes = {},
  reducedMotion = false,
  onJumpToBondGraph,
  onJumpToDraw,
  onReplayCinematic,
}: CollectionVaultViewProps) {
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number][0]>('owned');
  const [rarity, setRarity] = useState<'all' | CharacterRarity>('all');
  const [domain, setDomain] = useState<'all' | CharacterCardDefinition['domain']>('all');
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [inspected, setInspected] = useState<CharacterCardDefinition | null>(null);
  const [finish, setFinish] = useState<CardFinish>('standard');
  const [flipped, setFlipped] = useState(false);

  const query = normalizeSearch(useDeferredValue(search));
  const ownedCount = CHARACTER_CATALOG.filter(({ id }) => (ownedCounts[id] ?? 0) > 0).length;
  const activeFilters = Number(rarity !== 'all') + Number(domain !== 'all');
  const filtered = useMemo(() => {
    const terms = query ? query.split(/\s+/) : [];
    return SORTED_CATALOG.filter((character) => {
      const owned = (ownedCounts[character.id] ?? 0) > 0;
      return (status === 'all' || owned === (status === 'owned')) &&
        (rarity === 'all' || character.rarity === rarity) &&
        (domain === 'all' || character.domain === domain) &&
        terms.every((term) => SEARCH_INDEX.get(character.id)?.includes(term));
    });
  }, [domain, ownedCounts, query, rarity, status]);

  const bestFinish = (id: string) =>
    FINISH_ORDER.find((candidate) => ownedFinishes[id]?.includes(candidate)) ?? 'standard';

  const openCard = (character: CharacterCardDefinition) => {
    soundEngine.playClick();
    setInspected(character);
    setFinish(bestFinish(character.id));
    setFlipped(false);
  };

  const canReplay = inspected && onReplayCinematic && resolveRevealDirector(inspected);
  const finishChoices = inspected ? ownedFinishes[inspected.id] ?? [] : [];
  const emptyCollection = status === 'owned' && ownedCount === 0 && !query && !activeFilters;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h1 className="text-2xl font-bold sm:text-3xl">人物藏馆</h1>
        <div className="w-full max-w-56">
          <div className="mb-2 text-sm tabular-nums text-[#65543b]">
            已收藏 <strong className="text-[#302519]">{ownedCount}</strong> / {CHARACTER_CATALOG.length}
          </div>
          <progress className="museum-progress" aria-label="收藏进度" value={ownedCount} max={CHARACTER_CATALOG.length} />
        </div>
      </header>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b border-[#ded4c0]">
        <div role="group" aria-label="收藏状态" className="flex shrink-0">
          {STATUS_FILTERS.map(([value, label]) => (
            <button key={value} type="button" className="museum-tab" aria-pressed={status === value} onClick={() => setStatus(value)}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex w-full items-center gap-1.5 pb-1 sm:w-auto">
          <label className="relative min-w-0 flex-1">
            <Search size={16} className="pointer-events-none absolute left-2.5 top-3.5 text-[#766446]" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="搜索馆藏人物"
              placeholder="搜索人物或编号"
              className="h-11 w-full rounded-md bg-[#fbf8ef] pl-8 pr-2 text-base sm:w-52 sm:text-sm"
            />
          </label>
          <button
            type="button"
            className="museum-button"
            aria-expanded={filtersOpen}
            aria-controls="vault-filters"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            筛选{activeFilters ? ` (${activeFilters})` : ''}
          </button>
        </div>
      </div>

      <div id="vault-filters" hidden={!filtersOpen} className="border-b border-[#ded4c0] px-1 py-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <label className="flex items-center gap-2">
            稀有度
            <select className="min-h-11 rounded-md bg-[#fbf8ef] px-2 text-base sm:text-sm" value={rarity} onChange={(event) => setRarity(event.target.value as typeof rarity)}>
              <option value="all">全部</option>
              {RARITIES.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2">
            领域
            <select className="min-h-11 rounded-md bg-[#fbf8ef] px-2 text-base sm:text-sm" value={domain} onChange={(event) => setDomain(event.target.value as typeof domain)}>
              <option value="all">全部</option>
              {Object.entries(DOMAIN_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {activeFilters > 0 && (
            <button type="button" className="museum-button" onClick={() => {
              setRarity('all');
              setDomain('all');
            }}>
              清除筛选
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="grid justify-items-center gap-4 px-2 py-16 text-center text-sm text-[#65543b]">
          <p role="status">{emptyCollection ? '藏馆还没有卡牌。' : '没有符合条件的人物。'}</p>
          {emptyCollection && <button type="button" className="museum-button museum-button-primary" onClick={onJumpToDraw}>前往抽卡</button>}
        </div>
      ) : (
        <ul aria-label="人物卡牌" className="mt-6 grid grid-cols-2 gap-4 min-[490px]:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((character) => {
            const owned = (ownedCounts[character.id] ?? 0) > 0;
            return (
              <li key={character.id} className="aspect-[356/518] [content-visibility:auto]">
                <button
                  type="button"
                  data-testid={`vault-card-${character.id}`}
                  aria-label={owned ? `查看 ${character.name} ${character.rarity} 卡牌` : `${character.name}，未收藏，前往抽卡`}
                  onClick={owned ? () => openCard(character) : onJumpToDraw}
                  className="block w-full cursor-pointer rounded-lg text-left"
                >
                  {owned ? <CharacterCardThumbnail character={character} finish={bestFinish(character.id)} /> : (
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
      )}

      {inspected && (
        <MuseumDialog label={inspected.name} testId="vault-card-modal" closeTestId="close-vault-modal" onClose={() => setInspected(null)}>
          <div className="flex flex-col items-center px-1.5 pb-4 pt-12 min-[375px]:px-4 sm:px-10">
            <CharacterCard3D character={inspected} finish={finish} flipped={flipped} onFlipChange={setFlipped} reducedMotion={reducedMotion} entryGlint={!reducedMotion} />
            {finishChoices.length > 1 && (
              <div role="group" aria-label="馆藏材质" className="mt-4 flex flex-wrap justify-center gap-1.5">
                {finishChoices.map((choice) => (
                  <button key={choice} type="button" className="museum-button" aria-pressed={choice === finish} onClick={() => {
                    soundEngine.playClick();
                    setFinish(choice);
                  }}>
                    {choice === 'anomaly' ? '异常材质' : SSR_FINISH_LABELS[choice].cn}
                  </button>
                ))}
              </div>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-1.5">
              <button type="button" className="museum-button museum-button-primary" onClick={() => {
                soundEngine.playCardFlip();
                setFlipped((value) => !value);
              }}>{flipped ? '翻回正面' : '翻看背面'}</button>
              {canReplay && (
                <button type="button" className="museum-button" data-testid="btn-vault-replay-cinematic" onClick={() => {
                  setInspected(null);
                  onReplayCinematic?.(inspected, finish);
                }}>重播演出</button>
              )}
              <button type="button" className="museum-button" onClick={() => {
                setInspected(null);
                onJumpToBondGraph(inspected.id);
              }}>查看羁绊</button>
            </div>
          </div>
        </MuseumDialog>
      )}
    </main>
  );
}
