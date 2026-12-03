import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Download,
  Upload,
  RotateCcw,
  FlaskConical,
  Sparkles,
  Copy,
  Check,
  ShieldAlert,
  Coins,
  Eye,
} from 'lucide-react';
import {
  ECONOMY_CONFIG,
  FINISH_META,
  FINISH_ORDER,
  FINISH_RATES,
  RARITY_META,
  RARITY_ORDER,
  RARITY_RATES,
  SPECIAL_EVENT_META,
  SPECIAL_EVENT_RATES,
} from '../config/probabilities';
import { exportSaveJson, parseImportedSaveJson } from '../engine/storage';
import { soundEngine } from '../engine/soundEngine';
import type {
  CardDefinition,
  CardFinish,
  DevOverrideConfig,
  Rarity,
  SaveDataV1,
  SpecialEventType,
} from '../types/game';

interface SettingsDevLabViewProps {
  save: SaveDataV1;
  cardMap: Record<string, CardDefinition>;
  devOverride: DevOverrideConfig;
  onUpdatePreferences: (patch: Partial<SaveDataV1['preferences']>) => void;
  onImportSave: (next: SaveDataV1) => void;
  onResetSave: () => void;
  onClaimGrant: () => void;
  onToggleDevMode: (enabled: boolean) => void;
  onUpdateDevOverride: (patch: Partial<DevOverrideConfig>) => void;
  onDevPreviewCutscene: (rarity: 'SSR' | 'UR' | 'EX') => void;
  onDevUnlockAllSandbox: () => void;
  onDevSpawnMythicShelf: () => void;
  onDevGrantAllPacksSandbox: () => void;
  onDevAddExpSandbox: () => void;
}

const SPECIAL_EVENTS: SpecialEventType[] = [
  'god_pack',
  'spacetime_rift',
  'printing_error',
  'historical_echo',
  'archive_leak',
  'signed_edition',
  'mystery_pack',
];

export const SettingsDevLabView: React.FC<SettingsDevLabViewProps> = ({
  save,
  cardMap,
  devOverride,
  onUpdatePreferences,
  onImportSave,
  onResetSave,
  onClaimGrant,
  onToggleDevMode,
  onUpdateDevOverride,
  onDevPreviewCutscene,
  onDevUnlockAllSandbox,
  onDevSpawnMythicShelf,
  onDevGrantAllPacksSandbox,
  onDevAddExpSandbox,
}) => {
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleDownloadJson = () => {
    const json = exportSaveJson(save);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `humanity-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ ok: true, text: '已导出本地存档 JSON 文件。' });
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportSaveJson(save));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMsg({ ok: false, text: '剪贴板复制被浏览器拦截，请使用「下载 JSON 文件」。' });
    }
  };

  const handleImportSubmit = () => {
    if (!importText.trim()) return;
    const res = parseImportedSaveJson(importText);
    if (!res.ok) {
      setStatusMsg({ ok: false, text: `导入失败：${res.error}` });
      return;
    }
    onImportSave(res.data);
    setImportText('');
    setStatusMsg({ ok: true, text: '存档导入成功！所有藏品与进度已恢复。' });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = parseImportedSaveJson(reader.result);
        if (!res.ok) {
          setStatusMsg({ ok: false, text: `导入失败：${res.error}` });
        } else {
          onImportSave(res.data);
          setStatusMsg({ ok: true, text: `已成功导入存档文件：${file.name}` });
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="pb-4 border-b border-[#c9a45c]/20">
        <div className="font-mono-archival text-[10.5px] tracking-[0.3em] text-[#c9a45c] uppercase">
          ARCHIVE SETTINGS, PROBABILITY LEDGER & QA LAB
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f7efe0] mt-1">
          档案管理 · 概率公示 · 开发测试沙盒
        </h2>
      </div>

      {/* ================= DEV QA SANDBOX LAB (ISOLATED FROM REAL SAVE!) ================= */}
      <div
        className={`p-5 rounded-xl border transition ${
          devOverride.enabled
            ? 'bg-gradient-to-br from-[#131d22] via-[#11131c] to-[#1d1221] border-[#5df5d8]/65 shadow-[0_0_32px_rgba(93,245,216,0.14)]'
            : 'bg-[#11131b] border-[#5df5d8]/25'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-[#5df5d8]/15 border border-[#5df5d8]/45 text-[#5df5d8] shrink-0">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#f4fbf9]">独立开发测试模式 (DEV QA SANDBOX)</h3>
                {devOverride.enabled && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono-archival bg-[#5df5d8] text-[#081210] font-bold">
                    SANDBOX ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-[#9cb3ae] mt-1 leading-relaxed">
                开启后进入完全隔离的内存沙盒：可强制触发任意稀有度、工艺、7种随机特殊事件与高稀有度演出预览，<strong>不会修改你的真实本地存档，也不会污染正常概率配置</strong>。关闭后立即无损回到真实存档。
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleDevMode(!devOverride.enabled);
            }}
            className={`shrink-0 px-5 py-2.5 rounded-full text-xs font-semibold tracking-wider transition cursor-pointer ${
              devOverride.enabled
                ? 'bg-[#f2577b] text-white hover:brightness-110'
                : 'bg-[#5df5d8] text-[#071412] hover:brightness-110'
            }`}
          >
            {devOverride.enabled ? '退出测试沙盒（恢复真实存档）' : '开启独立开发测试模式'}
          </button>
        </div>

        {devOverride.enabled && (
          <div className="mt-5 pt-5 border-t border-white/10 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-mono-archival text-[#88d8cc]">
                  强制下一包保底稀有度
                </span>
                <select
                  aria-label="强制下一包稀有度"
                  value={devOverride.forceRarity}
                  onChange={(e) =>
                    onUpdateDevOverride({ forceRarity: e.target.value as Rarity | 'auto' })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/55 border border-[#5df5d8]/35 text-xs text-white"
                >
                  <option value="auto">按默认概率自动随机</option>
                  {RARITY_ORDER.map((r) => (
                    <option key={r} value={r}>
                      强制触发 {r} ({RARITY_META[r].cnLabel})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-mono-archival text-[#88d8cc]">
                  强制下一包卡面工艺
                </span>
                <select
                  aria-label="强制下一包工艺"
                  value={devOverride.forceFinish}
                  onChange={(e) =>
                    onUpdateDevOverride({ forceFinish: e.target.value as CardFinish | 'auto' })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/55 border border-[#5df5d8]/35 text-xs text-white"
                >
                  <option value="auto">按默认工艺概率自动随机</option>
                  {FINISH_ORDER.map((f) => (
                    <option key={f} value={f}>
                      强制触发 {FINISH_META[f].name} ({FINISH_META[f].englishName})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-mono-archival text-[#88d8cc]">
                  强制下一包特殊开包事件
                </span>
                <select
                  aria-label="强制下一包特殊事件"
                  value={devOverride.forceEvent}
                  onChange={(e) =>
                    onUpdateDevOverride({
                      forceEvent: e.target.value as SpecialEventType | 'none' | 'auto',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-black/55 border border-[#5df5d8]/35 text-xs text-white"
                >
                  <option value="auto">按默认概率随机事件</option>
                  <option value="none">关闭特殊事件</option>
                  {SPECIAL_EVENTS.map((ev) => (
                    <option key={ev} value={ev}>
                      强制触发：{SPECIAL_EVENT_META[ev].name} ({SPECIAL_EVENT_META[ev].englishName})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-3 pt-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-[#9cb3ae] mr-1">一键验收专属动画：</span>
                {(['SSR', 'UR', 'EX'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onDevPreviewCutscene(r)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer hover:brightness-110"
                    style={{
                      borderColor: RARITY_META[r].border,
                      color: RARITY_META[r].color,
                      backgroundColor: RARITY_META[r].bgBadge,
                    }}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>预览 {r} 演出</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <label className="inline-flex items-center gap-2 text-xs text-[#d6e8e4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={devOverride.freePacks}
                    onChange={(e) => onUpdateDevOverride({ freePacks: e.target.checked })}
                    className="accent-[#5df5d8]"
                  />
                  <span>沙盒内无限免费开包</span>
                </label>

                <button
                  type="button"
                  onClick={onDevUnlockAllSandbox}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs border border-[#c9a45c]/60 bg-[#c9a45c]/15 text-[#f5d78c] hover:bg-[#c9a45c]/25 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>沙盒一键解锁全180图鉴与羁绊</span>
                </button>
              </div>
            </div>

            {/* Pack System & Market Shelf QA Shortcuts */}
            <div className="flex items-center gap-2.5 flex-wrap pt-3 border-t border-white/10">
              <span className="text-xs text-[#9cb3ae] mr-1">卡包与货架测试：</span>
              <button
                type="button"
                onClick={onDevSpawnMythicShelf}
                className="px-3.5 py-1.5 rounded-lg text-xs border border-[#5df5d8]/55 bg-[#5df5d8]/15 text-[#8ffae6] hover:bg-[#5df5d8]/25 cursor-pointer"
              >
                货架刷出神秘+奇点卡包
              </button>
              <button
                type="button"
                onClick={onDevGrantAllPacksSandbox}
                className="px-3.5 py-1.5 rounded-lg text-xs border border-[#6ec4d9]/55 bg-[#6ec4d9]/15 text-[#a1ecfc] hover:bg-[#6ec4d9]/25 cursor-pointer"
              >
                沙盒赠予全部25种卡包 ×2
              </button>
              <button
                type="button"
                onClick={onDevAddExpSandbox}
                className="px-3.5 py-1.5 rounded-lg text-xs border border-[#f0c467]/55 bg-[#f0c467]/15 text-[#fae09e] hover:bg-[#f0c467]/25 cursor-pointer"
              >
                +600 馆藏经验（测升级礼匣）
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ================= AUDIO, MOTION & FREE GRANT ================= */}
        <div className="p-5 rounded-xl bg-[#11131b] border border-white/10 space-y-5">
          <h3 className="text-base font-bold text-[#f7efe0]">体验、音效与辅助设置</h3>

          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-[#ede5d6]">游戏音效（Web Audio 合成）</div>
                <div className="text-[#8d8476] mt-0.5">包含撕包锡箔、翻牌纸张与各稀有度专属和弦</div>
              </div>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ muted: !save.preferences.muted })}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/15 bg-black/40 text-[#efe6d5] hover:border-[#c9a45c] cursor-pointer"
              >
                {save.preferences.muted ? <VolumeX className="w-4 h-4 text-[#e05b4d]" /> : <Volume2 className="w-4 h-4 text-[#c9a45c]" />}
                <span>{save.preferences.muted ? '已静音' : '开启中'}</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[#9b9283] w-16">音量</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={save.preferences.volume}
                onChange={(e) => onUpdatePreferences({ volume: Number(e.target.value) })}
                className="flex-1 accent-[#c9a45c]"
              />
              <span className="font-mono-archival text-[#cfc6b5] w-10 text-right">
                {Math.round(save.preferences.volume * 100)}%
              </span>
            </div>

            <label className="flex items-center justify-between gap-3 pt-2 border-t border-white/8 cursor-pointer">
              <div>
                <div className="font-medium text-[#ede5d6]">减少动态效果模式 (Reduced Motion)</div>
                <div className="text-[#8d8476] mt-0.5">关闭剧烈闪烁、震动与持续粒子动画，更省电舒适</div>
              </div>
              <input
                type="checkbox"
                checked={save.preferences.reducedMotion}
                onChange={(e) => onUpdatePreferences({ reducedMotion: e.target.checked })}
                className="w-4 h-4 accent-[#c9a45c]"
              />
            </label>

            <label className="flex items-center justify-between gap-3 pt-2 border-t border-white/8 cursor-pointer">
              <div>
                <div className="font-medium text-[#ede5d6]">连续抽卡提速：跳过 SSR 过场（保留 UR / EX）</div>
                <div className="text-[#8d8476] mt-0.5">适合快速批量开包时保持节奏流畅</div>
              </div>
              <input
                type="checkbox"
                checked={save.preferences.autoSkipBelowUR}
                onChange={(e) => onUpdatePreferences({ autoSkipBelowUR: e.target.checked })}
                className="w-4 h-4 accent-[#c9a45c]"
              />
            </label>

            {/* Free Museum Stipend */}
            <div className="pt-3 border-t border-white/8 flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-[#f2cf80]">馆藏免费研究津贴</div>
                <div className="text-[#8d8476] mt-0.5">无付费、无体力、无冷却限制，随时补充星尘币畅快拆包</div>
              </div>
              <button
                type="button"
                onClick={onClaimGrant}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#c9a45c]/55 bg-[#c9a45c]/15 text-[#f6dc96] hover:bg-[#c9a45c]/25 cursor-pointer shrink-0"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>领取 +{ECONOMY_CONFIG.grantAmount} 币</span>
              </button>
            </div>
          </div>
        </div>

        {/* ================= LOCAL SAVE JSON IMPORT / EXPORT ================= */}
        <div className="p-5 rounded-xl bg-[#11131b] border border-white/10 space-y-4">
          <h3 className="text-base font-bold text-[#f7efe0]">本地存档导入与导出</h3>
          <p className="text-xs text-[#9c9383] leading-relaxed">
            所有收藏记录与自定义好友档案均保存在本机浏览器的 localStorage 中。开包结果在撕包瞬间即原子化落盘，刷新页面不会丢失或重复领取。
          </p>

          {statusMsg && (
            <div
              className={`px-3 py-2 rounded-lg text-xs border ${
                statusMsg.ok
                  ? 'bg-[#4ea394]/15 border-[#4ea394]/50 text-[#8ee6d5]'
                  : 'bg-[#e05b4d]/15 border-[#e05b4d]/50 text-[#f59c90]'
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs border border-[#c9a45c]/50 bg-[#c9a45c]/15 text-[#f2d792] hover:bg-[#c9a45c]/25 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>导出 JSON 文件</span>
            </button>

            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs border border-white/15 bg-black/40 text-[#e6dcc9] hover:border-white/35 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#5df5d8]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '已复制存档 JSON' : '复制存档文本'}</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs border border-white/15 bg-black/40 text-[#e6dcc9] hover:border-white/35 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>选择 JSON 文件导入</span>
              <input type="file" accept=".json,application/json" onChange={handleFileImport} className="hidden" />
            </label>
          </div>

          <div className="space-y-2">
            <textarea
              rows={3}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="或者在此粘贴导出的 JSON 存档文本…"
              className="w-full p-2.5 rounded-lg bg-black/50 border border-white/12 text-[11px] font-mono-archival text-[#dcd3c2] focus:outline-none focus:border-[#c9a45c]"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!importText.trim()}
                onClick={handleImportSubmit}
                className="px-4 py-1.5 rounded-lg text-xs border border-[#4ea394]/60 bg-[#4ea394]/15 text-[#8ee6d5] disabled:opacity-35 cursor-pointer"
              >
                粘贴导入存档
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 text-xs text-[#9c9383] hover:text-[#f2577b] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>清空重开存档</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#f2577b]">确定彻底清空？</span>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSave();
                      setConfirmReset(false);
                      setStatusMsg({ ok: true, text: '存档已重置为全新馆藏。' });
                    }}
                    className="px-2.5 py-1 rounded bg-[#f2577b] text-white cursor-pointer"
                  >
                    确认清空
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2 py-1 rounded border border-white/15 text-[#b8ae9c] cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================= TRANSPARENT PROBABILITY & HISTORY LEDGER ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl bg-[#11131b] border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#f7efe0]">概率公示账簿</h3>
            <span className="text-[10.5px] font-mono-archival text-[#8f8678]">
              src/config/probabilities.ts
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="font-mono-archival text-[10px] text-[#c9a45c] uppercase">
                基础稀有度概率
              </div>
              {RARITY_ORDER.map((r) => (
                <div key={r} className="flex items-center justify-between py-1 border-b border-white/5">
                  <span style={{ color: RARITY_META[r].color }}>
                    <strong>{r}</strong> · {RARITY_META[r].cnLabel}
                  </span>
                  <span className="font-mono-archival text-[#ded5c4]">
                    {(RARITY_RATES[r] * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="font-mono-archival text-[10px] text-[#c9a45c] uppercase">
                独立卡面工艺概率
              </div>
              {FINISH_ORDER.map((f) => (
                <div key={f} className="flex items-center justify-between py-1 border-b border-white/5">
                  <span style={{ color: FINISH_META[f].color }}>{FINISH_META[f].name}</span>
                  <span className="font-mono-archival text-[#ded5c4]">
                    {(FINISH_RATES[f] * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
              <div className="pt-2 text-[10.5px] text-[#8d8476] leading-relaxed">
                每包第5张最低为 R；连续 8 包未出 SSR+ 触发辉光保底；连续 30 包未出 UR+ 触发群星保底。
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-white/8">
            <div className="font-mono-archival text-[10px] text-[#c9a45c] uppercase mb-2">
              随机特殊开包事件（单包触发率）
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
              {SPECIAL_EVENTS.map((ev) => (
                <div key={ev} className="flex items-center justify-between">
                  <span style={{ color: SPECIAL_EVENT_META[ev].accent }}>
                    {SPECIAL_EVENT_META[ev].name}
                  </span>
                  <span className="font-mono-archival text-[#b9ae9c]">
                    {(SPECIAL_EVENT_RATES[ev] * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Pull History & Stats */}
        <div className="p-5 rounded-xl bg-[#11131b] border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#f7efe0]">馆藏统计与近期开包记录</h3>
            <span className="font-mono-archival text-xs text-[#c9a45c]">
              累计开包 {save.stats.packsOpened} 次
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/8">
              <div className="text-[10px] text-[#8d8476]">累计抽卡</div>
              <div className="font-display text-lg font-bold text-[#f3eadb]">
                {save.stats.cardsPulled}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/8">
              <div className="text-[10px] text-[#8d8476]">SSR保底计数</div>
              <div className="font-display text-lg font-bold text-[#e5bc69]">
                {save.stats.pityCounterSSR} / 8
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/8">
              <div className="text-[10px] text-[#8d8476]">UR保底计数</div>
              <div className="font-display text-lg font-bold text-[#ffdf9e]">
                {save.stats.pityCounterUR} / 30
              </div>
            </div>
          </div>

          <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
            {save.historyLog.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#8d8476]">
                尚无开包记录。
              </div>
            ) : (
              save.historyLog.map((h) => (
                <div
                  key={h.sessionId}
                  className="p-2.5 rounded-lg bg-black/40 border border-white/8 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    {h.event && (
                      <span
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono-archival"
                        style={{
                          color: SPECIAL_EVENT_META[h.event].accent,
                          backgroundColor: `${SPECIAL_EVENT_META[h.event].accent}1a`,
                        }}
                      >
                        <ShieldAlert className="w-3 h-3" />
                        {SPECIAL_EVENT_META[h.event].name}
                      </span>
                    )}
                    {h.highlights.map((hl, i) => {
                      const c = cardMap[hl.cardId];
                      return (
                        <span key={`${hl.cardId}-${i}`} className="text-[11px] text-[#ded5c4]">
                          <strong style={{ color: RARITY_META[hl.rarity].color }}>
                            {hl.rarity}
                          </strong>{' '}
                          {c?.name ?? hl.cardId}
                          {hl.finish !== 'standard' ? `(${FINISH_META[hl.finish].name})` : ''}
                        </span>
                      );
                    })}
                  </div>
                  <span className="font-mono-archival text-[10px] text-[#7a7265] shrink-0">
                    {new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
