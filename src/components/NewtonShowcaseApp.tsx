import React, { useState } from 'react';
import { RotateCw, Sparkles } from 'lucide-react';
import { NewtonURCard } from './NewtonURCard';

/**
 * Bright, ultra-clean Light-Mode Aesthetic Prototype showcasing the flagship
 * Highest-Tier UR Sir Isaac Newton foil card (always-on calibrated shimmer,
 * 5-axis limit-break radar chart, and foil-gleam high-tier talent pills).
 */
export const NewtonShowcaseApp: React.FC = () => {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="min-h-screen light-museum-table flex flex-col items-center justify-between px-4 py-6 sm:py-9">
      {/* Minimal Crisp Header */}
      <header className="text-center space-y-1.5 max-w-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/75 border border-[#c9b796]/65 text-[11px] font-mono-archival tracking-[0.18em] text-[#7c6538] shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-[#b8872d]" />
          <span>美学定调样卡 · 最高等级 UR 人物闪卡</span>
        </div>
        <h1 className="font-display text-xl sm:text-3xl font-bold tracking-[0.1em] sm:tracking-[0.12em] text-[#1c1915] whitespace-nowrap">
          HUMANITY <span className="text-[#b8872d] font-normal">·</span> 人类群星闪耀时
        </h1>
        <p className="text-xs sm:text-sm text-[#6b6153]">
          明亮手稿纸桌台 · 正面真实肖像全息鎏金闪卡 · 背面破格五维属性与流光天赋
        </p>
      </header>

      {/* Hero Centerpiece: Flagship UR Sir Isaac Newton Card */}
      <main className="my-6 sm:my-8 flex flex-col items-center justify-center">
        <NewtonURCard flipped={flipped} onFlipChange={setFlipped} />
      </main>

      {/* Ultra-Clean Single Tactile Action Pill */}
      <footer className="flex flex-col items-center gap-3 w-full max-w-md">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="inline-flex items-center gap-3 pl-6 pr-2.5 py-2 rounded-full bg-[#1e1b18] text-[#f7f2e8] text-sm font-medium tracking-[0.14em] shadow-[0_12px_30px_rgba(30,25,18,0.26)] hover:bg-[#2c2722] active:scale-[0.98] transition cursor-pointer"
        >
          <span>{flipped ? '翻回闪卡正面' : '翻转查看卡背属性'}</span>
          <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#e7be62] to-[#be8a2b] text-[#1c160b] flex items-center justify-center">
            <RotateCw className="w-3.5 h-3.5" />
          </span>
        </button>

        <p className="text-[11px] text-[#807566] text-center">
          悬停或拖拽卡牌观察 3D 立体折光与全息星尘 · 点击或横向大幅滑动翻转正反面
        </p>
      </footer>
    </div>
  );
};
