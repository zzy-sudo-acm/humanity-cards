import React, { useState } from 'react';
import { RotateCw, Sparkles, Sun } from 'lucide-react';
import { NewtonURCard } from './NewtonURCard';

/**
 * Bright, airy Light-Mode Aesthetic Prototype Studio showcasing the flagship
 * Highest-Tier UR Sir Isaac Newton foil card for design sign-off.
 */
export const NewtonShowcaseApp: React.FC = () => {
  const [flipped, setFlipped] = useState(false);
  const [autoSweep, setAutoSweep] = useState(true);
  const [foilPower, setFoilPower] = useState(1);

  return (
    <div className="min-h-screen light-museum-table flex flex-col items-center justify-between px-4 py-6 sm:py-8">
      {/* Minimal Crisp Header (100bcards-level restraint & daylight clarity) */}
      <header className="text-center space-y-1.5 max-w-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/75 border border-[#c9b796]/65 text-[11px] font-mono-archival tracking-[0.18em] text-[#7c6538] shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-[#b8872d]" />
          <span>美学定调样卡 · 最高等级 UR 人物闪卡</span>
        </div>
        <h1 className="font-display text-xl sm:text-3xl font-bold tracking-[0.1em] sm:tracking-[0.12em] text-[#1c1915] whitespace-nowrap">
          HUMANITY <span className="text-[#b8872d] font-normal">·</span> 人类群星闪耀时
        </h1>
        <p className="text-xs sm:text-sm text-[#6b6153]">
          明亮博物馆手稿纸桌台 · 正面真实肖像全息鎏金闪卡 · 背面六维雷达与历史档案
        </p>
      </header>

      {/* Hero Centerpiece: Flagship UR Sir Isaac Newton Card */}
      <main className="my-6 sm:my-8 flex flex-col items-center justify-center">
        <NewtonURCard
          flipped={flipped}
          onFlipChange={setFlipped}
          autoSweep={autoSweep}
          foilPower={foilPower}
        />
      </main>

      {/* Clean Tactile Control Pill (Echoing 100bcards crisp bottom action bar) */}
      <footer className="flex flex-col items-center gap-3 w-full max-w-md">
        <div className="flex items-center justify-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="inline-flex items-center gap-2.5 pl-5 pr-2 py-1.5 rounded-full bg-[#1e1b18] text-[#f7f2e8] text-sm font-medium tracking-[0.12em] shadow-[0_10px_28px_rgba(30,25,18,0.26)] hover:bg-[#2c2722] active:scale-[0.98] transition cursor-pointer"
          >
            <span>{flipped ? '翻回闪卡正面' : '翻转查看卡背属性'}</span>
            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#e7be62] to-[#be8a2b] text-[#1c160b] flex items-center justify-center">
              <RotateCw className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAutoSweep((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border transition cursor-pointer ${
              autoSweep
                ? 'bg-white/90 border-[#b8872d] text-[#875e15] shadow-sm'
                : 'bg-white/55 border-[#c8baa2] text-[#6d6355] hover:bg-white/80'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>{autoSweep ? '自动流光：开' : '自动流光：关'}</span>
          </button>
        </div>

        {/* Foil intensity slider for direct aesthetic tuning */}
        <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-white/65 border border-[#d6cab4] text-[11px] text-[#6c6254]">
          <span className="font-mono-archival">闪卡光效强度</span>
          <input
            type="range"
            min={0.5}
            max={1.35}
            step={0.05}
            value={foilPower}
            onChange={(e) => setFoilPower(Number(e.target.value))}
            aria-label="闪卡光效强度"
            className="w-24 accent-[#b8872d] cursor-pointer"
          />
          <span className="font-mono-archival text-[#1f1a14] w-9 text-right">
            {Math.round(foilPower * 100)}%
          </span>
        </div>

        <p className="text-[11px] text-[#807566] text-center">
          悬停或拖拽卡牌观察 3D 立体折光与全息星尘 · 点击或横向大幅滑动翻转正反面
        </p>
      </footer>
    </div>
  );
};
