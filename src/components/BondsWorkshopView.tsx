import React, { useMemo, useState } from 'react';
import {
  Award,
  Hammer,
  UserPlus,
  Lock,
  CheckCircle2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ECONOMY_CONFIG,
  FINISH_META,
  RARITY_META,
  RARITY_ORDER,
} from '../config/probabilities';
import { HIDDEN_BONDS } from '../data/bonds';
import { CUSTOM_ANOMALY_TEMPLATE } from '../data/customAnomalies';
import { soundEngine } from '../engine/soundEngine';
import type {
  CardCollectionEntry,
  CardDefinition,
  CustomAnomalyInput,
  Rarity,
} from '../types/game';

interface BondsWorkshopViewProps {
  allCards: CardDefinition[];
  cardMap: Record<string, CardDefinition>;
  collection: Record<string, CardCollectionEntry>;
  shards: number;
  unlockedBonds: Record<string, number>;
  unlockedTitles: string[];
  activeTitle: string;
  customAnomalies: CardDefinition[];
  onSelectTitle: (title: string) => void;
  onInspectCard: (card: CardDefinition) => void;
  onRedeemCard: (card: CardDefinition) => void;
  onUpgradeFinish: (card: CardDefinition, targetFinish: 'holo' | 'gilded') => void;
  onAddCustomAnomaly: (input: CustomAnomalyInput) => void;
  onDeleteCustomAnomaly: (cardId: string) => void;
}

export const BondsWorkshopView: React.FC<BondsWorkshopViewProps> = ({
  allCards,
  cardMap,
  collection,
  shards,
  unlockedBonds,
  unlockedTitles,
  activeTitle,
  customAnomalies,
  onSelectTitle,
  onInspectCard,
  onRedeemCard,
  onUpgradeFinish,
  onAddCustomAnomaly,
  onDeleteCustomAnomaly,
}) => {
  const [subTab, setSubTab] = useState<'bonds' | 'workshop' | 'custom'>('bonds');
  const [redeemRarity, setRedeemRarity] = useState<Rarity>('SSR');

  // Custom Anomaly Studio form state
  const [form, setForm] = useState<CustomAnomalyInput>({
    name: '',
    englishName: '',
    title: '',
    era: '当代 · 群聊实录',
    region: '神秘QQ好友群',
    rarity: 'SSR',
    lore: '',
    quote: '',
    customImageUrl: '',
  });
  const [customNotice, setCustomNotice] = useState<string | null>(null);

  const unlockedCount = Object.keys(unlockedBonds).length;

  const missingCardsForRedeem = useMemo(
    () =>
      allCards.filter(
        (c) => c.rarity === redeemRarity && !collection[c.id]
      ),
    [allCards, collection, redeemRarity]
  );

  const upgradeableCards = useMemo(
    () =>
      allCards.filter((c) => {
        const e = collection[c.id];
        if (!e) return false;
        return e.finishes.holo === 0 || e.finishes.gilded === 0;
      }),
    [allCards, collection]
  );

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setCustomNotice('头像图片建议小于 1.5MB，请压缩后再试。');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, customImageUrl: reader.result as string }));
        setCustomNotice('已加载本地头像预览！');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.title.trim() || !form.lore.trim()) {
      setCustomNotice('请完整填写人物名称、称号与简介。');
      return;
    }
    onAddCustomAnomaly(form);
    soundEngine.playBondUnlocked();
    setCustomNotice(`已将「${form.name.trim()}」录入异常档案室！现在可在卡包与图鉴中观测。`);
    setForm({
      name: '',
      englishName: '',
      title: '',
      era: '当代 · 群聊实录',
      region: '神秘QQ好友群',
      rarity: 'SSR',
      lore: '',
      quote: '',
      customImageUrl: '',
    });
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Top Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#c9a45c]/20">
        <div>
          <div className="font-mono-archival text-[10.5px] tracking-[0.3em] text-[#c9a45c] uppercase">
            BONDS, WORKSHOP & CUSTOM ARCHIVE
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f7efe0] mt-1">
            隐藏羁绊 · 碎片工坊 · 异常录入台
          </h2>
        </div>

        <div className="inline-flex rounded-xl bg-[#11131b] border border-white/10 p-1 gap-1">
          <button
            type="button"
            onClick={() => setSubTab('bonds')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              subTab === 'bonds'
                ? 'bg-[#c9a45c]/22 text-[#f6d98e] border border-[#c9a45c]/50'
                : 'text-[#a59b8a] hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>隐藏羁绊 ({unlockedCount}/{HIDDEN_BONDS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('workshop')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              subTab === 'workshop'
                ? 'bg-[#c9a45c]/22 text-[#f6d98e] border border-[#c9a45c]/50'
                : 'text-[#a59b8a] hover:text-white'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>文明碎片工坊 ({shards})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('custom')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
              subTab === 'custom'
                ? 'bg-[#5df5d8]/18 text-[#7ffae2] border border-[#5df5d8]/45'
                : 'text-[#a59b8a] hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>自定义好友录入 ({customAnomalies.length})</span>
          </button>
        </div>
      </div>

      {/* ================= TAB 1: 28 HIDDEN BONDS & TITLES ================= */}
      {subTab === 'bonds' && (
        <div className="space-y-6">
          {/* Curator Title Bar */}
          <div className="p-4 rounded-xl bg-[#12151e] border border-[#c9a45c]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[10.5px] font-mono-archival tracking-wider text-[#c9a45c] uppercase">
                ACTIVE CURATOR TITLE · 当前佩戴馆长称号
              </div>
              <div className="text-sm font-semibold text-[#f7eedc] mt-0.5">
                「{activeTitle}」
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {unlockedTitles.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectTitle(t);
                  }}
                  className={`px-3 py-1 rounded-full text-xs border transition cursor-pointer ${
                    t === activeTitle
                      ? 'border-[#e8bf68] bg-[#e8bf68]/20 text-[#fae09e]'
                      : 'border-white/12 bg-black/30 text-[#aba292] hover:border-white/30'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* 28 Bonds Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {HIDDEN_BONDS.map((bond) => {
              const isCompleted = Boolean(unlockedBonds[bond.id]);
              const ownedParts = bond.requiredCardIds.filter((id) => Boolean(collection[id])).length;
              const hideFormula = bond.isSecret && !isCompleted;

              return (
                <div
                  key={bond.id}
                  className={`p-4 rounded-xl border transition ${
                    isCompleted
                      ? 'bg-gradient-to-br from-[#1d1911] to-[#12141c] border-[#d9b25f]/65 shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
                      : 'bg-[#101218] border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-[#e8c168] shrink-0" />
                        ) : bond.isSecret ? (
                          <Lock className="w-4 h-4 text-[#8f7be0] shrink-0" />
                        ) : (
                          <Sparkles className="w-4 h-4 text-[#9c9383] shrink-0" />
                        )}
                        <h3 className="font-bold text-base text-[#f6eee0]">{bond.name}</h3>
                        {bond.isSecret && (
                          <span className="text-[9.5px] font-mono-archival px-1.5 py-0.5 rounded bg-[#8f7be0]/20 text-[#c5b6ff] border border-[#8f7be0]/35">
                            加密秘档
                          </span>
                        )}
                      </div>
                      <div className="font-editorial italic text-xs text-[#9c9383] mt-0.5">
                        {bond.englishName}
                      </div>
                    </div>

                    <div className="text-right font-mono-archival text-xs shrink-0">
                      <span className={isCompleted ? 'text-[#f2cf7e]' : 'text-[#9c9383]'}>
                        {ownedParts} / {bond.requiredCardIds.length}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs text-[#cfc6b5] leading-relaxed">
                    {hideFormula ? `线索：${bond.clue}` : bond.description}
                  </p>

                  {/* Required Cards Pills */}
                  <div className="mt-3 flex items-center gap-1.5 flex-wrap">
                    {bond.requiredCardIds.map((cid, idx) => {
                      const card = cardMap[cid];
                      const has = Boolean(collection[cid]);
                      if (hideFormula && !has) {
                        return (
                          <span
                            key={`${cid}-${idx}`}
                            className="px-2.5 py-1 rounded text-[11px] font-mono-archival bg-black/50 border border-dashed border-white/15 text-[#756d61]"
                          >
                            ??? · 未知档案
                          </span>
                        );
                      }
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => card && onInspectCard(card)}
                          className={`px-2.5 py-1 rounded text-[11px] border transition cursor-pointer ${
                            has
                              ? 'bg-[#c9a45c]/18 border-[#c9a45c]/55 text-[#f6e0aa]'
                              : 'bg-black/40 border-white/12 text-[#8d8476] hover:border-white/30'
                          }`}
                        >
                          {has ? '✓ ' : '○ '}
                          {card?.name ?? cid}
                        </button>
                      );
                    })}
                  </div>

                  {/* Reward Footer */}
                  <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center justify-between gap-2 text-[11px] text-[#a69c8b] flex-wrap">
                    <span>
                      称号：<strong className="text-[#e8cf96]">{bond.reward.title}</strong>
                    </span>
                    <span className="font-mono-archival">
                      +{bond.reward.credits}币 / +{bond.reward.shards}碎片
                      {bond.reward.unlockBackground ? ' · 解锁专属展厅' : ''}
                      {bond.reward.bonusFinish ? ' · 赠异象工艺' : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 2: CIVILIZATION SHARD WORKSHOP ================= */}
      {subTab === 'workshop' && (
        <div className="space-y-8">
          {/* Section A: Redeem Missing Cards */}
          <div className="p-5 rounded-xl bg-[#11131b] border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#f7efe0]">缺失档案兑换</h3>
                <p className="text-xs text-[#9c9383] mt-0.5">
                  重复抽到的卡牌会自动转化为文明碎片，用于精准补齐任意缺失的基础卡牌。
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {RARITY_ORDER.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRedeemRarity(r)}
                    className={`px-3 py-1 rounded-full text-xs font-display font-bold border transition cursor-pointer ${
                      redeemRarity === r
                        ? 'bg-[#c9a45c]/20 border-[#c9a45c] text-[#f5d588]'
                        : 'bg-black/35 border-white/10 text-[#9c9383]'
                    }`}
                  >
                    {r} ({ECONOMY_CONFIG.redeemCostByRarity[r]}片)
                  </button>
                ))}
              </div>
            </div>

            {missingCardsForRedeem.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8fd9c8] border border-dashed border-[#4ea394]/35 rounded-lg bg-[#4ea394]/5">
                ✦ 该稀有度下的所有档案均已收录完成！
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {missingCardsForRedeem.map((card) => {
                  const cost = ECONOMY_CONFIG.redeemCostByRarity[card.rarity];
                  const affordable = shards >= cost;
                  return (
                    <div
                      key={card.id}
                      className="p-3 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="font-display text-xs font-bold"
                            style={{ color: RARITY_META[card.rarity].color }}
                          >
                            {card.rarity}
                          </span>
                          <span className="text-sm font-semibold text-[#f3eadb] truncate">
                            {card.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#8d8576] truncate mt-0.5">
                          {card.id} · {card.title}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => {
                          soundEngine.playBondUnlocked();
                          onRedeemCard(card);
                        }}
                        className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#c9a45c]/20 border border-[#c9a45c]/60 text-[#f5d790] hover:bg-[#c9a45c]/30 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        兑换 {cost}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section B: Finish Craft Upgrade Bench */}
          <div className="p-5 rounded-xl bg-[#11131b] border border-white/10 space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#f7efe0]">卡面工艺精修台</h3>
              <p className="text-xs text-[#9c9383] mt-0.5">
                可将已拥有卡牌依次锻造升级至「全息版」与「鎏金版」。最高级「异象版」保留独立获取途径（开包、时空裂缝事件或加密羁绊馈赠）。
              </p>
            </div>

            {upgradeableCards.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#9c9383] border border-dashed border-white/12 rounded-lg">
                先去开包收集几张卡牌，即可在此为其镀上全息与赤金工艺。
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
                {upgradeableCards.slice(0, 36).map((card) => {
                  const entry = collection[card.id];
                  const nextTarget: 'holo' | 'gilded' =
                    entry.finishes.holo === 0 ? 'holo' : 'gilded';
                  const cost = ECONOMY_CONFIG.upgradeFinishCost[nextTarget][card.rarity];
                  const affordable = shards >= cost;
                  return (
                    <div
                      key={card.id}
                      className="p-3 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => onInspectCard(card)}
                        className="text-left min-w-0 cursor-pointer hover:opacity-90"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="font-display text-xs font-bold"
                            style={{ color: RARITY_META[card.rarity].color }}
                          >
                            {card.rarity}
                          </span>
                          <span className="text-sm font-semibold text-[#f3eadb] truncate">
                            {card.name}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-[#8d8576] mt-0.5">
                          当前最高：
                          {entry.finishes.holo > 0 ? FINISH_META.holo.name : FINISH_META.standard.name}
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => {
                          soundEngine.playBondUnlocked();
                          onUpgradeFinish(card, nextTarget);
                        }}
                        className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium border transition disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        style={{
                          borderColor: `${FINISH_META[nextTarget].color}88`,
                          color: FINISH_META[nextTarget].color,
                          backgroundColor: `${FINISH_META[nextTarget].color}16`,
                        }}
                      >
                        升{FINISH_META[nextTarget].name} ({cost})
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: CUSTOM ANOMALY PROFILE STUDIO ================= */}
      {subTab === 'custom' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCustom}
            className="lg:col-span-7 p-5 rounded-xl bg-[#11131b] border border-[#5df5d8]/30 space-y-4"
          >
            <div>
              <div className="font-mono-archival text-[10px] tracking-[0.26em] text-[#5df5d8] uppercase">
                CUSTOM ANOMALY INTERFACE · 异常档案自定义录入接口
              </div>
              <h3 className="text-lg font-bold text-[#f7efe0] mt-1">
                录入好友 / 原创恶搞人物卡
              </h3>
              <p className="text-xs text-[#9c9383] mt-0.5">
                录入后立即加入「异常档案」系列与「异常观测包」卡池，并保存在你的本地浏览器存档中（支持随 JSON 存档一起导出分享）。
              </p>
            </div>

            {customNotice && (
              <div className="px-3.5 py-2 rounded-lg bg-[#5df5d8]/12 border border-[#5df5d8]/45 text-xs text-[#92fae6]">
                {customNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-[#cfc6b6]">人物代号 / 昵称 *</span>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={CUSTOM_ANOMALY_TEMPLATE.name}
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#5df5d8]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[#cfc6b6]">英文副标题（选填）</span>
                <input
                  type="text"
                  value={form.englishName}
                  onChange={(e) => setForm({ ...form, englishName: e.target.value })}
                  placeholder="Subject Alpha"
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#5df5d8]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[#cfc6b6]">称号 / 一句话头衔 *</span>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={CUSTOM_ANOMALY_TEMPLATE.title}
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#5df5d8]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-[#cfc6b6]">稀有度设定</span>
                <select
                  value={form.rarity}
                  onChange={(e) => setForm({ ...form, rarity: e.target.value as Rarity })}
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#5df5d8]"
                >
                  {RARITY_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {r} · {RARITY_META[r].cnLabel}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-[#cfc6b6]">档案生平与梗介绍 *</span>
              <textarea
                required
                rows={3}
                value={form.lore}
                onChange={(e) => setForm({ ...form, lore: e.target.value })}
                placeholder={CUSTOM_ANOMALY_TEMPLATE.lore}
                className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#5df5d8]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs text-[#cfc6b6]">经典名言 / 群聊原话</span>
                <input
                  type="text"
                  value={form.quote}
                  onChange={(e) => setForm({ ...form, quote: e.target.value })}
                  placeholder={CUSTOM_ANOMALY_TEMPLATE.quote}
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#5df5d8]"
                />
              </label>

              <div className="space-y-1">
                <span className="text-xs text-[#cfc6b6]">头像（链接或本地上传）</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={form.customImageUrl}
                    onChange={(e) => setForm({ ...form, customImageUrl: e.target.value })}
                    placeholder="https://... 或点击右侧上传"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-[#5df5d8]"
                  />
                  <label className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#5df5d8]/45 bg-[#5df5d8]/12 text-[#82f5de] text-xs cursor-pointer hover:bg-[#5df5d8]/20">
                    <Upload className="w-3.5 h-3.5" />
                    <span>上传</span>
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg text-xs font-semibold tracking-wider bg-gradient-to-r from-[#5df5d8] to-[#3ca699] text-[#091211] hover:brightness-110 transition cursor-pointer"
            >
              写入异常档案室并注入卡池
            </button>
          </form>

          {/* Existing Custom Anomaly Profiles */}
          <div className="lg:col-span-5 p-5 rounded-xl bg-[#11131b] border border-white/10 space-y-3">
            <h3 className="text-sm font-bold text-[#f7efe0]">
              已录入自定义档案 ({customAnomalies.length})
            </h3>
            {customAnomalies.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8d8476] border border-dashed border-white/12 rounded-lg">
                暂未录入自定义人物。<br />
                可在左侧添加你的 QQ 好友、原创角色或校园彩蛋，他们会出现在「异常观测包」与全图鉴中。
              </div>
            ) : (
              <div className="space-y-2.5">
                {customAnomalies.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-lg bg-black/45 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectCard(c)}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="font-display text-xs font-bold"
                          style={{ color: RARITY_META[c.rarity].color }}
                        >
                          {c.rarity}
                        </span>
                        <span className="text-sm font-semibold text-[#f5ecdc] truncate">
                          {c.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#9b9283] truncate mt-0.5">{c.title}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomAnomaly(c.id)}
                      className="p-1.5 rounded border border-white/10 text-[#9c9383] hover:text-[#f2577b] hover:border-[#f2577b]/50 cursor-pointer"
                      title="删除自定义档案"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
