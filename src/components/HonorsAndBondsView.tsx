import { useState } from 'react';
import { Check, Circle, Crown, Diamond, Lock, Network, PackageOpen, Scissors, Sparkles, Star, Zap } from 'lucide-react';
import { PACK_MAP } from '../config/packs';
import {
  CURATOR_LEVELS,
  MUSEUM_ACHIEVEMENTS,
  type AchievementMetrics,
  type CuratorLevelDef,
} from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { BondConstellationGraph } from './BondConstellationGraph';
import { MuseumDialog } from './MuseumDialog';

interface HonorsAndBondsViewProps {
  xp: number;
  levelInfo: {
    current: CuratorLevelDef;
    next: CuratorLevelDef | null;
    progressRatio: number;
  };
  metrics: AchievementMetrics;
  ownedCounts: Record<string, number>;
  unlockedBondIds: Set<string>;
  claimedLevelRewards: number[];
  claimedBondIds: string[];
  claimedAchievementIds: string[];
  focusedCharacterId?: string | null;
  onClaimLevel: (levelNum: number) => void;
  onClaimBond: (bondId: string) => void;
  onClaimAchievement: (achId: string) => void;
  onInspectCharacter: (char: CharacterCardDefinition) => void;
}

const TABS = [['achievements', '成就'], ['bonds', '羁绊'], ['levels', '等级奖励']] as const;
const BADGE_ICONS = {
  '✂': Scissors, '✦': Sparkles, '★': Star, '◈': Diamond, '♛': Crown,
  '☍': Network, '✧': Sparkles, '❖': PackageOpen, '⚡': Zap,
};
type Achievement = (typeof MUSEUM_ACHIEVEMENTS)[number];

function AchievementBadge({ achievement, unlocked }: { achievement: Achievement; unlocked: boolean }) {
  const Icon = BADGE_ICONS[achievement.badgeIcon as keyof typeof BADGE_ICONS] ?? Star;
  return (
    <span aria-hidden="true" className={`honors-medal ${unlocked ? 'honors-medal-unlocked' : ''}`}>
      <Icon size={28} strokeWidth={1.55} />
    </span>
  );
}

export function HonorsAndBondsView({
  xp,
  levelInfo,
  metrics,
  ownedCounts,
  unlockedBondIds,
  claimedLevelRewards,
  claimedBondIds,
  claimedAchievementIds,
  focusedCharacterId,
  onClaimLevel,
  onClaimBond,
  onClaimAchievement,
  onInspectCharacter,
}: HonorsAndBondsViewProps) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>(focusedCharacterId ? 'bonds' : 'achievements');
  const [achievement, setAchievement] = useState<Achievement | null>(null);
  const completed = MUSEUM_ACHIEVEMENTS.filter((item) => item.getValue(metrics) >= item.target).length;
  const progress = achievement ? Math.min(achievement.target, achievement.getValue(metrics)) : 0;
  const unlocked = !!achievement && progress >= achievement.target;
  const claimed = !!achievement && claimedAchievementIds.includes(achievement.id);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">荣誉殿堂</h1>
          <p className="mt-1 text-sm text-[#65543b]">
            <strong className="mr-2 tabular-nums text-[#79551e]">馆长 {levelInfo.current.level} 级</strong>
            {levelInfo.current.title}
          </p>
        </div>
        <div className="w-full max-w-xs">
          <p className="mb-2 flex flex-wrap justify-between gap-x-3 text-xs text-[#65543b]">
            <span>{levelInfo.next ? `下一级 · ${levelInfo.next.title}` : '已达最高等级'}</span>
            <span className="tabular-nums">{xp}{levelInfo.next ? ` / ${levelInfo.next.xpRequired}` : ''} XP</span>
          </p>
          <progress className="museum-progress" aria-label="馆长经验进度" value={levelInfo.progressRatio} max={1} />
        </div>
      </header>

      <div role="tablist" aria-label="荣誉殿堂分类" className="mt-4 flex gap-3 border-b border-[#ded4c0] sm:mt-6">
        {TABS.map(([value, label], index) => (
          <button
            key={value}
            id={`honors-tab-${value}`}
            type="button"
            role="tab"
            aria-selected={tab === value}
            aria-controls={`honors-panel-${value}`}
            tabIndex={tab === value ? 0 : -1}
            className="museum-tab"
            onClick={() => setTab(value)}
            onKeyDown={(event) => {
              const last = TABS.length - 1;
              const target = {
                ArrowLeft: (index + last) % TABS.length,
                ArrowRight: (index + 1) % TABS.length,
                Home: 0,
                End: last,
              }[event.key];
              if (target === undefined) return;
              event.preventDefault();
              const next = TABS[target][0];
              setTab(next);
              document.getElementById(`honors-tab-${next}`)?.focus();
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <section id="honors-panel-achievements" role="tabpanel" aria-labelledby="honors-tab-achievements" hidden={tab !== 'achievements'} className="pt-5">
        {tab === 'achievements' && (
          <>
            <p className="mb-4 text-sm text-[#65543b]">已解锁 {completed} / {MUSEUM_ACHIEVEMENTS.length}</p>
            <ul className="grid grid-cols-3 gap-x-3 gap-y-3 min-[500px]:grid-cols-4 sm:gap-y-6 lg:grid-cols-6">
              {MUSEUM_ACHIEVEMENTS.map((item) => {
                const done = item.getValue(metrics) >= item.target;
                const ready = done && !claimedAchievementIds.includes(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="honors-badge relative flex h-full w-full cursor-pointer flex-col items-center gap-2 rounded-lg px-1 py-2 text-center"
                      onClick={() => setAchievement(item)}
                    >
                      <AchievementBadge achievement={item} unlocked={done} />
                      <span className={`text-xs font-bold sm:text-sm ${done ? 'text-[#302519]' : 'text-[#655c50]'}`}>{item.title}</span>
                      {ready && <span className="text-[11px] font-semibold text-[#785116]">可领取</span>}
                      {!done && <span className="sr-only">未解锁</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <section id="honors-panel-bonds" role="tabpanel" aria-labelledby="honors-tab-bonds" hidden={tab !== 'bonds'} className="pt-5">
        {tab === 'bonds' && (
          <BondConstellationGraph
            ownedCounts={ownedCounts}
            unlockedBondIds={unlockedBondIds}
            claimedBondIds={claimedBondIds}
            focusedCharacterId={focusedCharacterId}
            onClaimBond={onClaimBond}
            onInspectCharacter={onInspectCharacter}
          />
        )}
      </section>

      <section id="honors-panel-levels" role="tabpanel" aria-labelledby="honors-tab-levels" hidden={tab !== 'levels'} className="pt-4">
        {tab === 'levels' && (
          <ol className="mx-auto w-full max-w-2xl">
            {CURATOR_LEVELS.map((level) => {
              const reached = levelInfo.current.level >= level.level;
              const received = claimedLevelRewards.includes(level.level);
              const ready = reached && !received && level.level > 1;
              const Icon = level.level === 1 ? Circle : received ? Check : ready ? Sparkles : Lock;
              return (
                <li key={level.level} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 border-b border-[#e2d9c7] py-3 sm:gap-4">
                  <Icon size={18} className={ready ? 'text-[#8d601a]' : 'text-[#746654]'} aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-bold">{level.level} 级 · {level.title}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#65543b]">
                      {level.xpRequired} XP{level.rewardCoins > 0 && ` · ${level.rewardCoins} 馆藏币`}
                      {level.rewardPackId && ` · ${PACK_MAP[level.rewardPackId].name} ×1`}
                    </p>
                  </div>
                  {ready ? (
                    <button type="button" className="museum-button museum-button-primary" data-testid={`btn-claim-level-${level.level}`} onClick={() => onClaimLevel(level.level)}>
                      领取
                    </button>
                  ) : (
                    <span className="text-xs text-[#695d4b]">{level.level === 1 ? '初始身份' : received ? '已领取' : '未解锁'}</span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {achievement && (
        <MuseumDialog label={achievement.title} onClose={() => setAchievement(null)} className="w-[23rem]">
          <div className="px-6 pb-6 pt-8 text-center">
            <AchievementBadge achievement={achievement} unlocked={unlocked} />
            <h2 className="mt-3 text-xl font-bold">{achievement.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#65543b]">{achievement.description}</p>
            <div className="mb-6 mt-5">
              <p className="mb-2 flex justify-between text-xs text-[#65543b]">
                <span>{claimed ? '已领取' : unlocked ? '已解锁' : '未解锁'}</span>
                <span className="tabular-nums">{progress} / {achievement.target}</span>
              </p>
              <progress className="museum-progress" aria-label="成就进度" value={progress} max={achievement.target} />
            </div>
            <p className="text-sm text-[#65543b]">
              {achievement.rewardCoins} 馆藏币 · {achievement.rewardXp} XP
              {achievement.rewardPackId && <span className="block">{PACK_MAP[achievement.rewardPackId].name} ×1</span>}
            </p>
            {unlocked && !claimed && (
              <button type="button" className="museum-button museum-button-primary mt-4" data-testid={`btn-claim-ach-${achievement.id}`} onClick={() => onClaimAchievement(achievement.id)}>
                领取成就奖励
              </button>
            )}
          </div>
        </MuseumDialog>
      )}
    </main>
  );
}
