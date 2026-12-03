import React, { useEffect, useState } from 'react';
import { CHARACTER_CATALOG } from '../data/charactersCatalog';
import type { CharacterCardDefinition } from '../data/charactersSchema';
import { soundEngine } from '../engine/soundEngine';
import { useMuseumGameState } from '../hooks/useMuseumGameState';
import { CharacterCard3D } from './CharacterCard3D';
import { CollectionVaultView } from './CollectionVaultView';
import { DrawStageView } from './DrawStageView';
import { HonorsAndBondsView } from './HonorsAndBondsView';

type PrimaryTab = 'draw' | 'vault' | 'honors';

/**
 * HUMANITY — 人类群星闪耀时
 * Clean, Sunlit 3-Tab Museum Collectible Game UI:
 * 1. 抽卡展台 (Main Draw Screen — 25 Sculpted 3D Packs, Bidirectional Tear, Seamless Extraction & 6.5s UR Supernova)
 * 2. 人物藏馆 (Collection Vault — 20 Iconic Characters, 3D Inspection & Limit-Break Pentagon Radar)
 * 3. 荣誉与星图 (Curator Level, Achievements Ledger & Interactive Connected-Graph Bond Constellation Map)
 */
export const HumanityApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PrimaryTab>('draw');
  const [muted, setMuted] = useState(false);
  const [focusedBondCharId, setFocusedBondCharId] = useState<string | null>(null);
  const [globalInspectChar, setGlobalInspectChar] = useState<CharacterCardDefinition | null>(null);
  const [globalInspectFlipped, setGlobalInspectFlipped] = useState(false);

  const game = useMuseumGameState();

  useEffect(() => {
    soundEngine.configure(muted, 0.72);
  }, [muted]);

  const handleJumpToBondGraph = (characterId: string) => {
    setFocusedBondCharId(characterId);
    setActiveTab('honors');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGlobalCard = (char: CharacterCardDefinition) => {
    setGlobalInspectChar(char);
    setGlobalInspectFlipped(false);
    soundEngine.playClick();
  };

  return (
    <div className="light-museum-table min-h-screen w-full text-[#1e1b17] flex flex-col">
      {/* ================= CLEAN SUNLIT MUSEUM TOP NAVIGATION (3 CORE TABS) ================= */}
      <header className="sticky top-0 z-40 bg-[#f6f2e9]/94 backdrop-blur-md border-b border-[#dfd6c4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div
            onClick={() => setActiveTab('draw')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#e7c368] to-[#9c6e1b] flex items-center justify-center text-[#fff9e8] font-display text-sm font-bold shadow-sm shrink-0">
              H
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm sm:text-base font-bold tracking-[0.16em] text-[#1e1913]">
                  HUMANITY
                </span>
                <span className="hidden lg:inline text-xs text-[#8a7d68]">·</span>
                <span className="hidden lg:inline text-xs font-semibold text-[#544a3c] truncate">
                  人类群星闪耀时
                </span>
              </div>
              <p className="hidden sm:block text-[10px] text-[#7a6f5e] tracking-[0.04em] truncate">
                人类文明人物典藏馆
              </p>
            </div>
          </div>

          {/* EXACTLY 3 FOCUSED NAVIGATION TABS */}
          <nav className="flex items-center gap-1 bg-[#ebe4d4] p-1 rounded-full border border-[#d9ceb8]">
            <button
              type="button"
              data-testid="nav-draw"
              onClick={() => setActiveTab('draw')}
              className={`px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-[13px] font-bold transition-all cursor-pointer ${
                activeTab === 'draw'
                  ? 'bg-[#1f1a14] text-[#faf5ea] shadow-sm'
                  : 'text-[#5e5446] hover:text-[#1f1912]'
              }`}
            >
              抽卡展台
            </button>
            <button
              type="button"
              data-testid="nav-vault"
              onClick={() => setActiveTab('vault')}
              className={`px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-[13px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'vault'
                  ? 'bg-[#1f1a14] text-[#faf5ea] shadow-sm'
                  : 'text-[#5e5446] hover:text-[#1f1912]'
              }`}
            >
              <span>人物藏馆</span>
              <span
                className={`font-mono-archival text-[10px] px-1.5 py-0.2 rounded-full ${
                  activeTab === 'vault'
                    ? 'bg-white/15 text-[#ffebb3]'
                    : 'bg-[#dfd6c3] text-[#5e5446]'
                }`}
              >
                {game.metrics.uniqueOwned}/{CHARACTER_CATALOG.length}
              </span>
            </button>
            <button
              type="button"
              data-testid="nav-honors"
              onClick={() => setActiveTab('honors')}
              className={`relative px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-[13px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'honors'
                  ? 'bg-[#1f1a14] text-[#faf5ea] shadow-sm'
                  : 'text-[#5e5446] hover:text-[#1f1912]'
              }`}
            >
              <span>荣誉与星图</span>
              {game.totalHonorsBadgeCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[17px] h-[17px] px-1 rounded-full bg-[#cf3e26] text-white font-mono-archival text-[10px] font-extrabold">
                  {game.totalHonorsBadgeCount}
                </span>
              )}
            </button>
          </nav>

          {/* Compact Museum HUD (Level + Coins + Sound) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('honors')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fbf9f4] hover:bg-[#f1eadb] border border-[#dcd1bc] text-xs font-bold text-[#3f3528] cursor-pointer"
              title="查看馆长等级与晋升奖励"
            >
              <span className="text-[#9e6a12] font-mono-archival">
                Lv.{game.levelInfo.current.level}
              </span>
              <span className="w-10 h-1.5 rounded-full bg-[#e6decb] overflow-hidden">
                <span
                  className="block h-full bg-[#c99124]"
                  style={{ width: `${Math.round(game.levelInfo.progressRatio * 100)}%` }}
                />
              </span>
            </button>

            <div className="px-3 py-1 rounded-full bg-[#fff8e4] border border-[#dfc074] font-mono-archival text-xs font-extrabold text-[#8a5d0c]">
              🪙 {game.save.coins}
            </div>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="w-8 h-8 rounded-full bg-[#fbf9f4] hover:bg-[#efe8d8] border border-[#d9ceb8] text-xs flex items-center justify-center cursor-pointer"
              title={muted ? '开启音效' : '静音'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>
      </header>

      {/* ================= VIEW 1: MAIN DRAW STAGE ================= */}
      {activeTab === 'draw' && (
        <DrawStageView
          coins={game.save.coins}
          rotatingShelfIds={game.save.rotatingShelfIds}
          packInventory={game.save.packInventory}
          canOpenPack={game.canOpenPack}
          onOpenPack={game.openPack}
          onRefreshRotating={game.refreshRotatingShelf}
          onClaimStipend={game.claimFreeStipend}
          onJumpToVault={() => setActiveTab('vault')}
        />
      )}

      {/* ================= VIEW 2: CHARACTER COLLECTION VAULT ================= */}
      {activeTab === 'vault' && (
        <CollectionVaultView
          ownedCounts={game.save.ownedCounts}
          unlockedBondIds={game.unlockedBondIds}
          onJumpToBondGraph={handleJumpToBondGraph}
          onJumpToDraw={() => setActiveTab('draw')}
        />
      )}

      {/* ================= VIEW 3: HONORS, LEVEL & CONNECTED BOND CONSTELLATION ================= */}
      {activeTab === 'honors' && (
        <HonorsAndBondsView
          xp={game.save.xp}
          levelInfo={game.levelInfo}
          metrics={game.metrics}
          ownedCounts={game.save.ownedCounts}
          unlockedBondIds={game.unlockedBondIds}
          claimedLevelRewards={game.save.claimedLevelRewards}
          claimedBondIds={game.save.claimedBondIds}
          claimedAchievementIds={game.save.claimedAchievementIds}
          focusedCharacterId={focusedBondCharId}
          onClaimLevel={game.claimLevelReward}
          onClaimBond={game.claimBondReward}
          onClaimAchievement={game.claimAchievementReward}
          onInspectCharacter={handleOpenGlobalCard}
          onExportSave={game.exportSaveJson}
          onImportSave={game.importSaveJson}
          onResetSave={game.resetAllSave}
        />
      )}

      {/* Shared 3D Character Inspection Modal (triggered from Bond Constellation Graph) */}
      {globalInspectChar && (
        <div
          onClick={() => setGlobalInspectChar(null)}
          className="fixed inset-0 z-50 bg-[#e6dfd0]/86 backdrop-blur-md flex flex-col items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="flex flex-col items-center">
            <CharacterCard3D
              character={globalInspectChar}
              flipped={globalInspectFlipped}
              onFlipChange={setGlobalInspectFlipped}
              size="lg"
            />
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCardFlip();
                  setGlobalInspectFlipped((f) => !f);
                }}
                className="px-5 py-2 rounded-full bg-[#1f1a14] text-[#faf5ea] text-xs font-bold cursor-pointer"
              >
                {globalInspectFlipped ? '翻回正面 · 闪卡' : '翻看背面 · 五维突破'}
              </button>
              <button
                type="button"
                onClick={() => setGlobalInspectChar(null)}
                className="px-5 py-2 rounded-full bg-[#fbf9f4] border border-[#d6cab2] text-[#42382b] text-xs font-bold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
