import React, { useRef, useState } from 'react';
import { PACK_MAP } from '../config/packs';
import {
  CURATOR_LEVELS,
  MUSEUM_ACHIEVEMENTS,
  type AchievementMetrics,
  type CuratorLevelDef,
} from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { BondConstellationGraph } from './BondConstellationGraph';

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
  onExportSave: () => Promise<string>;
  onImportSave: (raw: string) => Promise<boolean>;
  onResetSave: () => Promise<void>;
}

export const HonorsAndBondsView: React.FC<HonorsAndBondsViewProps> = ({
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
  onExportSave,
  onImportSave,
  onResetSave,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const handleDownloadSave = async () => {
    const json = await onExportSave();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `humanity-museum-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSaveNotice('已导出本地存档 JSON 文件');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const ok = await onImportSave(String(reader.result || ''));
      setSaveNotice(ok ? '存档导入成功！' : '存档格式无效，请检查 JSON 文件');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 space-y-8">
      {/* ================= SECTION 1: CURATOR LEVEL & MILESTONE TRACK ================= */}
      <section className="rounded-[20px] bg-[#fbf9f4] border border-[#dad0bc] shadow-[0_10px_30px_rgba(48,38,22,0.08)] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#f2cf78] via-[#d39c32] to-[#8a5d11] text-[#fffaf0] flex flex-col items-center justify-center shadow-[0_10px_22px_rgba(168,118,22,0.28)] shrink-0">
              <span className="font-mono-archival text-[10px] tracking-[0.16em] opacity-90">LV</span>
              <span className="font-display text-2xl font-extrabold leading-none">
                {levelInfo.current.level}
              </span>
            </div>

            <div>
              <div className="font-mono-archival text-[10.5px] tracking-[0.2em] uppercase text-[#946b20] font-semibold">
                CURATOR RANK & PROGRESSION
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1e1913] mt-0.5">
                {levelInfo.current.title}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#6b604f]">
                <span>
                  累计馆藏经验 <strong className="text-[#1f1912]">{xp} XP</strong>
                </span>
                <span>·</span>
                <span>
                  已开包 <strong className="text-[#1f1912]">{metrics.packsOpened}</strong> 次
                </span>
                <span>·</span>
                <span>
                  已点亮羁绊 <strong className="text-[#946b20]">{metrics.unlockedBondsCount}</strong> 组
                </span>
              </div>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="w-full md:w-80">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-[#5e5445]">
                {levelInfo.next ? `距离 Lv.${levelInfo.next.level} ${levelInfo.next.title}` : '已达最高馆长荣誉'}
              </span>
              <span className="font-mono-archival text-[#8c6419]">
                {levelInfo.next ? `${xp} / ${levelInfo.next.xpRequired} XP` : 'MAX'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#ebe3d3] overflow-hidden border border-[#dcd1bc]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#d49b2f] via-[#f2cb68] to-[#b57b18] transition-all duration-500"
                style={{ width: `${Math.round(levelInfo.progressRatio * 100)}%` }}
              />
            </div>
            {levelInfo.next && (
              <div className="mt-1.5 text-[11px] text-[#7a6d5a]">
                下一级晋升礼遇：<span className="text-[#8f5e11] font-semibold">{levelInfo.next.rewardNote}</span>
              </div>
            )}
          </div>
        </div>

        {/* Horizontal Scrollable Lv.1 -> Lv.10 Milestone Rewards Track */}
        <div className="mt-5 pt-4 border-t border-[#e8e0cf] overflow-x-auto pb-1">
          <div className="flex items-stretch gap-2.5 min-w-max">
            {CURATOR_LEVELS.map((lvl) => {
              const reached = levelInfo.current.level >= lvl.level;
              const claimed = claimedLevelRewards.includes(lvl.level);
              const canClaim = reached && !claimed && lvl.level > 1;
              return (
                <div
                  key={lvl.level}
                  className={`w-[144px] rounded-xl p-3 border flex flex-col justify-between transition-all ${
                    canClaim
                      ? 'bg-[#fff7dc] border-[#d9a83c] shadow-sm'
                      : reached
                        ? 'bg-[#f6f1e6] border-[#dfd4be]'
                        : 'bg-[#faf7f0]/60 border-[#ebe3d3] opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[10.5px] font-mono-archival">
                      <span className={`font-bold ${reached ? 'text-[#8c6014]' : 'text-[#8c8272]'}`}>
                        Lv.{lvl.level}
                      </span>
                      <span className="text-[#8d816f]">{lvl.xpRequired} XP</span>
                    </div>
                    <div className="text-xs font-bold text-[#1f1912] mt-1 line-clamp-1">
                      {lvl.title}
                    </div>
                    <div className="text-[10.5px] text-[#6d6252] mt-1 leading-snug">
                      {lvl.rewardNote}
                    </div>
                  </div>

                  <div className="mt-2.5">
                    {lvl.level === 1 ? (
                      <span className="block text-center text-[10px] font-semibold text-[#7d7261] py-1">
                        初始身份
                      </span>
                    ) : claimed ? (
                      <span className="block text-center text-[10px] font-bold text-[#2b7350] bg-[#e7f2ec] rounded-full py-1">
                        ✓ 已领取
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        data-testid={`btn-claim-level-${lvl.level}`}
                        onClick={() => onClaimLevel(lvl.level)}
                        className="w-full py-1 rounded-full bg-[#1f1a14] hover:bg-[#362b1c] text-[#ffefc2] text-[10.5px] font-bold cursor-pointer"
                      >
                        领取晋升礼
                      </button>
                    ) : (
                      <span className="block text-center text-[10px] font-medium text-[#9c917f] bg-[#efe9dc] rounded-full py-1">
                        未达成
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= SECTION 2: HERO INTERACTIVE BOND CONSTELLATION GRAPH ================= */}
      <BondConstellationGraph
        ownedCounts={ownedCounts}
        unlockedBondIds={unlockedBondIds}
        claimedBondIds={claimedBondIds}
        focusedCharacterId={focusedCharacterId}
        onClaimBond={onClaimBond}
        onInspectCharacter={onInspectCharacter}
      />

      {/* ================= SECTION 3: MUSEUM ACHIEVEMENTS LEDGER ================= */}
      <section className="rounded-[20px] bg-[#fbf9f4] border border-[#dad0bc] shadow-[0_10px_30px_rgba(48,38,22,0.07)] p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-[#e8e0cf]">
          <div>
            <div className="font-mono-archival text-[10.5px] tracking-[0.22em] uppercase text-[#946b20] font-semibold">
              HALL OF HONORS · ACHIEVEMENTS
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1e1913] mt-0.5">
              档案馆成就勋章录
            </h2>
          </div>
          <div className="text-xs font-semibold text-[#6e6250]">
            已完成{' '}
            <strong className="text-[#8f6014]">
              {MUSEUM_ACHIEVEMENTS.filter((a) => a.getValue(metrics) >= a.target).length}
            </strong>{' '}
            / {MUSEUM_ACHIEVEMENTS.length} 项成就
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {MUSEUM_ACHIEVEMENTS.map((ach) => {
            const val = Math.min(ach.target, ach.getValue(metrics));
            const done = val >= ach.target;
            const claimed = claimedAchievementIds.includes(ach.id);
            const pct = Math.round((val / ach.target) * 100);

            return (
              <div
                key={ach.id}
                className={`rounded-2xl p-4 border flex items-start justify-between gap-3 transition-all ${
                  done && !claimed
                    ? 'bg-[#fff8e0] border-[#ddb34e] shadow-xs'
                    : claimed
                      ? 'bg-[#f6f2e8] border-[#e2d8c4]'
                      : 'bg-[#faf7f0]/80 border-[#e7dfd0]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0 font-bold border ${
                      done
                        ? 'bg-gradient-to-br from-[#f4d47c] to-[#b57c1c] text-[#fffaf0] border-[#a87114]'
                        : 'bg-[#efe8d8] text-[#8c7f6c] border-[#dcd1bc]'
                    }`}
                  >
                    {ach.badgeIcon}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#1f1912] truncate">{ach.title}</h3>
                      <span className="font-mono-archival text-[10.5px] font-semibold text-[#8c6b2d]">
                        {val}/{ach.target}
                      </span>
                    </div>
                    <p className="text-xs text-[#695e4f] mt-0.5">{ach.description}</p>

                    {/* Mini progress bar */}
                    <div className="mt-2 h-1.5 w-full rounded-full bg-[#e8e0cf] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: done ? '#c48b22' : '#9c8e78',
                        }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold text-[#5c5040]">
                      <span>🪙 +{ach.rewardCoins}</span>
                      <span>·</span>
                      <span>✦ +{ach.rewardXp} XP</span>
                      {ach.rewardPackId && PACK_MAP[ach.rewardPackId] && (
                        <span className="px-2 py-0.5 rounded-full bg-[#fff5d4] border border-[#e0b95a] text-[#85580a]">
                          🎁 {PACK_MAP[ach.rewardPackId].name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 self-center">
                  {claimed ? (
                    <span className="px-3 py-1 rounded-full bg-[#e6f2ec] text-[#266e4c] text-[11px] font-bold">
                      ✓ 已领取
                    </span>
                  ) : done ? (
                    <button
                      type="button"
                      data-testid={`btn-claim-ach-${ach.id}`}
                      onClick={() => onClaimAchievement(ach.id)}
                      className="px-3.5 py-1.5 rounded-full bg-[#1f1a14] hover:bg-[#352a1b] text-[#ffefc2] text-xs font-bold shadow-xs cursor-pointer"
                    >
                      领取
                    </button>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-[#efe8da] text-[#8f8371] text-[11px] font-semibold">
                      进行中
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Discreet Local Archive Save Backup Strip */}
        <div className="mt-6 pt-4 border-t border-[#e8e0cf] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-[#786d5b]">
            本地浏览器自动保存收藏与进度 · 支持 JSON 备份迁移
            {saveNotice && (
              <span className="ml-2 font-semibold text-[#1e7356]">（{saveNotice}）</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSave}
              className="px-3 py-1.5 rounded-full bg-[#f4efe4] hover:bg-[#eae2d0] border border-[#d8ceb8] text-[#453b2e] font-semibold cursor-pointer"
            >
              导出存档 JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-full bg-[#f4efe4] hover:bg-[#eae2d0] border border-[#d8ceb8] text-[#453b2e] font-semibold cursor-pointer"
            >
              导入存档
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={async () => {
                if (window.confirm('确认重置当前本地藏馆进度吗？（重置前建议先导出 JSON 备份）')) {
                  await onResetSave();
                  setSaveNotice('已重置为初始馆藏状态');
                }
              }}
              className="px-3 py-1.5 rounded-full bg-transparent hover:bg-[#f7e7e4] border border-[#e5d2ce] text-[#9c4438] font-semibold cursor-pointer"
            >
              重置进度
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
