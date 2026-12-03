import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Gift, Lock, Sparkles, X } from 'lucide-react';
import {
  LEVEL_MILESTONES,
  PACK_ACHIEVEMENTS,
  computeCollectorLevel,
} from '../config/packProgression';
import { getPackOrFallback } from '../config/packs';
import { getPackAchievementProgress } from '../engine/packSystem';
import { soundEngine } from '../engine/soundEngine';
import type { CardDefinition, SaveDataV1 } from '../types/game';

interface CollectorProgressModalProps {
  save: SaveDataV1;
  allCards: CardDefinition[];
  initialTab?: 'levels' | 'achievements';
  onClose: () => void;
  onClaimLevelReward: (level: number) => void;
  onJumpToPackInventory: (packId: string) => void;
}

export const CollectorProgressModal: React.FC<CollectorProgressModalProps> = ({
  save,
  allCards,
  initialTab = 'levels',
  onClose,
  onClaimLevelReward,
  onJumpToPackInventory,
}) => {
  const [tab, setTab] = useState<'levels' | 'achievements'>(initialTab);
  const lvlInfo = computeCollectorLevel(save.collectorExp);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const unlockedAchCount = Object.keys(save.claimedPackAchievements).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/82 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="收藏等级与限定卡包成就"
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#101218] border border-[#c9a45c]/40 rounded-xl shadow-[0_30px_90px_rgba(0,0,0,0.88)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#141720] flex items-center justify-between gap-3">
          <div>
            <div className="font-mono-archival text-[10px] tracking-[0.28em] text-[#c9a45c] uppercase">
              CURATOR RANK & EXCLUSIVE PACK ACHIEVEMENTS
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f7efe0] mt-0.5">
              馆藏等级 Lv.{lvlInfo.level} · 晋升礼匣与隐藏成就
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭等级与成就弹窗"
            className="p-1.5 rounded-lg border border-white/12 text-[#9c9383] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* EXP Bar & Sub-tabs */}
        <div className="px-5 py-3.5 border-b border-white/8 bg-[#12151d] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 max-w-md space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono-archival">
              <span className="text-[#f2d282]">馆藏经验 EXP · Lv.{lvlInfo.level}</span>
              <span className="text-[#a59b8a]">
                {lvlInfo.currentLevelExp} / {lvlInfo.nextLevelExp} (累计 {save.collectorExp})
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#c9a45c] via-[#f2d07e] to-[#5df5d8] transition-all duration-300"
                style={{ width: `${Math.round(lvlInfo.progress * 100)}%` }}
              />
            </div>
            <div className="text-[10.5px] text-[#8d8476]">
              开包、收录新卡、解锁新工艺、点亮新卡包与达成羁绊均可获得经验，升级免费领专属晋升礼匣！
            </div>
          </div>

          <div className="inline-flex rounded-lg bg-black/45 border border-white/10 p-1 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTab('levels')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition ${
                tab === 'levels'
                  ? 'bg-[#c9a45c]/22 text-[#f6da90] border border-[#c9a45c]/50'
                  : 'text-[#a59b8a] hover:text-white'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>等级奖励 ({save.claimedLevelRewards.length}/{LEVEL_MILESTONES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('achievements')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition ${
                tab === 'achievements'
                  ? 'bg-[#c796f0]/20 text-[#dec0fa] border border-[#c796f0]/50'
                  : 'text-[#a59b8a] hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>成就限定包 ({unlockedAchCount}/{PACK_ACHIEVEMENTS.length})</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'levels' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LEVEL_MILESTONES.map((m) => {
                const pack = getPackOrFallback(m.packId);
                const reached = lvlInfo.level >= m.level;
                const claimed = save.claimedLevelRewards.includes(m.level);
                const claimable = reached && !claimed;

                return (
                  <div
                    key={m.level}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition ${
                      claimable
                        ? 'bg-gradient-to-br from-[#231d10] to-[#131620] border-[#f0c467] shadow-[0_0_24px_rgba(240,196,103,0.16)]'
                        : claimed
                          ? 'bg-[#12151e]/75 border-[#4ea394]/35'
                          : 'bg-[#0e1016] border-white/8 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold px-2 py-0.5 rounded bg-[#c9a45c]/20 border border-[#c9a45c]/50 text-[#f5d588]">
                            Lv.{m.level}
                          </span>
                          <span className="text-sm font-semibold text-[#f5ede0]">{pack.name}</span>
                          <span className="text-[10.5px] font-mono-archival text-[#c9a45c]">
                            ×{m.packQty}
                          </span>
                        </div>
                        <p className="text-xs text-[#b5ac9b] mt-1.5">{m.note}</p>
                      </div>
                      <span
                        className="shrink-0 w-2.5 h-2.5 rounded-full mt-1"
                        style={{ backgroundColor: pack.visual.accentColor }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8 text-[11px]">
                      <div className="font-mono-archival text-[#9c9383]">
                        +{m.credits}币 / +{m.shards}碎片
                        {m.title ? ` · 称号「${m.title}」` : ''}
                      </div>

                      {claimable ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playBondUnlocked();
                            onClaimLevelReward(m.level);
                          }}
                          className="px-3.5 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-[#ebc268] to-[#ba8d32] text-[#0c0d10] hover:brightness-110 cursor-pointer"
                        >
                          立即领取
                        </button>
                      ) : claimed ? (
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToPackInventory(m.packId);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 text-[#7be0cd] hover:underline cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>已领取 · 去拆包</span>
                        </button>
                      ) : (
                        <span className="text-[#6e675c] font-mono-archival">未达成</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {PACK_ACHIEVEMENTS.map((ach) => {
                const pack = getPackOrFallback(ach.rewardPackId);
                const unlocked = Boolean(save.claimedPackAchievements[ach.id]);
                const prog = getPackAchievementProgress(ach, save, allCards);
                const hideDetails = ach.isSecret && !unlocked;

                return (
                  <div
                    key={ach.id}
                    className={`p-4 rounded-xl border space-y-2.5 ${
                      unlocked
                        ? 'bg-gradient-to-br from-[#1f162a] to-[#12151e] border-[#c796f0]/60'
                        : 'bg-[#0e1016] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          {unlocked ? (
                            <CheckCircle2 className="w-4 h-4 text-[#d6aef8]" />
                          ) : ach.isSecret ? (
                            <Lock className="w-4 h-4 text-[#937be0]" />
                          ) : (
                            <Sparkles className="w-4 h-4 text-[#c9a45c]" />
                          )}
                          <h3 className="font-bold text-sm text-[#f7efe0]">{ach.name}</h3>
                          {ach.isSecret && (
                            <span className="text-[9.5px] font-mono-archival px-1.5 py-0.5 rounded bg-[#937be0]/20 text-[#cbb9ff]">
                              隐藏成就
                            </span>
                          )}
                        </div>
                        <div className="font-editorial italic text-[11px] text-[#9b9283]">
                          {ach.englishName}
                        </div>
                      </div>
                      <span className="text-xs font-mono-archival text-[#c9a45c]">
                        {Math.min(prog.current, prog.target)} / {prog.target}
                      </span>
                    </div>

                    <p className="text-xs text-[#cfc6b5] leading-relaxed">
                      {hideDetails ? ach.clue : ach.description}
                    </p>

                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100))}%`,
                          backgroundColor: unlocked ? '#d6aef8' : '#c9a45c',
                        }}
                      />
                    </div>

                    <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#e6cf98]">
                        奖励：<strong>{pack.name}</strong> ×{ach.rewardPackQty}
                      </span>
                      <span className="font-mono-archival text-[#9c9383]">
                        +{ach.rewardCredits}币 / +{ach.rewardShards}片
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
