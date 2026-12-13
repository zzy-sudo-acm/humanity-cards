import { memo } from 'react';
import type { CharacterCardCraftSpec } from '../cards/cardCraftRegistry';
import type { CharacterCardDefinition, CharacterTalent } from '../data/charactersSchema';

function getStatTierStyle(value: number): {
  color: string;
  isLimitBreak: boolean;
} {
  if (value >= 120) return { color: '#cf2e22', isLimitBreak: true };
  if (value > 100) return { color: '#c96f0e', isLimitBreak: true };
  if (value >= 90) return { color: '#b58214', isLimitBreak: false };
  if (value >= 75) return { color: '#6b42ad', isLimitBreak: false };
  if (value >= 55) return { color: '#2b7d69', isLimitBreak: false };
  return { color: '#70685c', isLimitBreak: false };
}

const TALENT_THEME_MAP: Record<
  NonNullable<CharacterTalent['theme']>,
  { bg: string; text: string; border: string }
> = {
  gold: {
    bg: 'linear-gradient(135deg, #a66c12 0%, #e5b74c 48%, #c78b22 100%)',
    text: '#1f1505',
    border: '#996210',
  },
  sapphire: {
    bg: 'linear-gradient(135deg, #1b3668 0%, #3a6bc4 52%, #1e4380 100%)',
    text: '#fbf6ea',
    border: '#19315e',
  },
  violet: {
    bg: 'linear-gradient(135deg, #54307c 0%, #8956bd 55%, #5b3587 100%)',
    text: '#fbf5ff',
    border: '#442666',
  },
  emerald: {
    bg: 'linear-gradient(135deg, #2b6259, #41877b)',
    text: '#f0fbf8',
    border: '#1f4a43',
  },
  crimson: {
    bg: 'linear-gradient(135deg, #7d2420, #bd423c)',
    text: '#fff5f3',
    border: '#631a17',
  },
  slate: {
    bg: 'linear-gradient(135deg, #4b4741, #6b655c)',
    text: '#f7f4ee',
    border: '#3a3631',
  },
};

function polarPoint(cx: number, cy: number, radius: number, index: number, total = 5) {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / total;
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

interface CardBackProps {
  character: CharacterCardDefinition;
  craft: CharacterCardCraftSpec | null;
  halfDepth: number;
  frontChassisClass: string;
  chassisBg?: string;
  idSuffix: string;
  reducedMotion: boolean;
}

export const CharacterCardBack = memo(function CharacterCardBack({
  character, craft, halfDepth, frontChassisClass, chassisBg, idSuffix, reducedMotion,
}: CardBackProps) {
  // 5-Dimension Pentagon Limit-Break Radar Geometry (preserved identically)
  const rCx = 122;
  const rCy = 84;
  const rBase = 29;
  const radarDataPoints = character.stats.map((a, idx) => {
    const ratio = a.value <= 100 ? a.value / 100 : 1 + ((a.value - 100) / 100) * 1.95;
    return polarPoint(rCx, rCy, rBase * Math.min(1.78, ratio), idx, 5);
  });
  const radarPolygon = radarDataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const backChassisShadow =
    craft?.backChassisShadow ??
    '0 24px 52px rgba(42, 32, 18, 0.24), 0 0 0 1px rgba(154, 110, 32, 0.5)';

  return (
    <div
      className={`ur-card-face ur-card-face-back ${frontChassisClass}`}
      style={{
        ...craft?.chassisStyle,
        transform: `rotateY(180deg) translateZ(${halfDepth.toFixed(2)}px)`,
        background: craft ? undefined : chassisBg,
        boxShadow: backChassisShadow,
      }}
    >
      <div className="ur-metal-bevel-overlay" aria-hidden="true" />
      <div
        className="relative w-full h-full rounded-[12.5px] overflow-hidden bg-[#f6f1e4] linen-paper-grain text-[#221d17] p-3.5 sm:p-4 flex flex-col justify-between ur-recessed-plate-light"
        style={
          craft?.backTheme?.paperBackground
            ? { backgroundColor: craft.backTheme.paperBackground }
            : undefined
        }
      >
        <div
          className="absolute inset-[7px] rounded-[9px] border pointer-events-none"
          style={{
            borderColor: craft?.backTheme?.outerBorderColor ?? 'rgba(45, 38, 30, 0.25)',
          }}
        />
        <div
          className="absolute inset-[10px] rounded-[7px] border pointer-events-none"
          style={{
            borderColor: craft?.backTheme?.innerBorderColor ?? 'rgba(185, 139, 52, 0.38)',
          }}
        />

        {craft?.renderBackWatermark?.({ character, idSuffix })}

        {/* Top Header */}
        <div className="relative z-10 px-1.5 pt-0.5">
          {craft?.backTheme?.archiveStamp && (
            <div
              className="-mt-0.5 mb-0.5 flex items-center justify-between text-[7px] font-mono-archival tracking-[0.18em] uppercase opacity-75"
              style={{ color: craft.backTheme.accentTextColor ?? '#8c6419' }}
            >
              <span className="truncate">{craft.backTheme.archiveStamp}</span>
              <span className="shrink-0 ml-2">{character.rarity} ARCHIVE</span>
            </div>
          )}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {(character.rarity === 'SR' || character.rarity === 'R' || character.rarity === 'N') && (
                <img
                  src={character.portraitUrl}
                  alt={`${character.name} 史料原像`}
                  loading="lazy"
                  decoding="async"
                  className="w-8 h-8 rounded-full object-cover object-top border border-[#b59c72] shadow-xs shrink-0"
                />
              )}
              <span
                className="font-display font-extrabold text-xs px-2 py-0.5 rounded-[5px] text-[#fff6da] shadow-sm shrink-0"
                style={{
                  background:
                    craft?.backTheme?.badgeGradient ??
                    'linear-gradient(135deg, #b88424, #d9aa48)',
                  border: `1px solid ${craft?.backTheme?.badgeBorderColor ?? '#966814'}`,
                }}
              >
                {character.rarity}
              </span>
              <div className="min-w-0">
                <div className="text-[19px] sm:text-[20px] font-bold leading-none text-[#1c1813] tracking-wide truncate">
                  {character.name}
                </div>
                <div className="font-editorial italic text-[11px] text-[#7a6b54] mt-0.5 truncate">
                  {character.englishName} · NO. {String(character.number).padStart(3, '0')}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="font-display text-[25px] sm:text-[26px] font-extrabold leading-none text-[#1f1a14] border-b border-dashed border-[#8a7554] pb-0.5">
                {character.score}
              </div>
              <div className="font-mono-archival text-[8.5px] tracking-wider text-[#9c7021] mt-0.5">
                历史综合力
              </div>
            </div>
          </div>

          <div className="mt-2 text-[10.5px] text-[#4b4236] leading-snug space-y-0.5">
            <div>{character.bornSummary}</div>
            <div className="text-[#726554] truncate">{character.roles}</div>
          </div>

          {/* 3-Column Milestones + Timeline Ruler */}
          <div className="mt-2.5 pt-2 border-t border-[#2d261e]/12">
            <div className="grid grid-cols-3 text-center gap-1">
              {character.milestones.map((m, idx) => (
                <div key={m.label} className={idx === 1 ? 'border-x border-[#2d261e]/12' : ''}>
                  <div className="text-[9.5px] text-[#7d705e]">{m.label}</div>
                  <div
                    className={`font-mono-archival text-xs font-bold mt-0.5 ${
                      m.highlight ? 'text-[#a37018]' : 'text-[#1f1a14]'
                    }`}
                  >
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
            <div className="relative mt-2 h-[1px] bg-[#2d261e]/20 flex items-center justify-between px-4">
              <span className="w-2 h-2 rounded-full bg-[#f6f1e4] border-[1.5px] border-[#b8872d]" />
              <span className="w-2 h-2 rounded-full bg-[#b8872d]" />
              <span className="w-2 h-2 rounded-full bg-[#f6f1e4] border-[1.5px] border-[#5c5143]" />
            </div>
          </div>
        </div>

        {/* 5-Axis Limit-Break Color-Tiered Pentagon Radar */}
        <div className={
          craft?.backTheme?.archiveStamp
            ? 'relative z-10 flex min-h-0 basis-[134px] items-center justify-center sm:basis-[142px]'
            : 'relative z-10 flex min-h-0 basis-[146px] items-center justify-center sm:basis-[152px]'
        }>
          <svg
            viewBox="0 0 244 164"
            className={
              craft?.backTheme?.archiveStamp
                ? 'h-full w-[232px] overflow-visible sm:w-[252px]'
                : 'h-full w-[238px] overflow-visible sm:w-[264px]'
            }
          >
            <defs>
              <radialGradient id={`radarFill-${idSuffix}`} cx="50%" cy="50%" r="65%">
                <stop offset="0%" stopColor="#f2c45a" stopOpacity="0.24" />
                <stop offset="68%" stopColor="#d97714" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#d62d20" stopOpacity="0.48" />
              </radialGradient>
              <linearGradient id={`radarStroke-${idSuffix}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#d62d20" />
                <stop offset="50%" stopColor="#cf7910" />
                <stop offset="100%" stopColor="#b8241c" />
              </linearGradient>
            </defs>

            {[1, 0.66, 0.33].map((scale, ri) => {
              const pts = Array.from({ length: 5 }, (_, i) => {
                const p = polarPoint(rCx, rCy, rBase * scale, i, 5);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              }).join(' ');
              return (
                <polygon
                  key={ri}
                  points={pts}
                  fill={ri === 0 ? 'rgba(92, 78, 56, 0.065)' : 'none'}
                  stroke={ri === 0 ? '#3e3325' : '#857660'}
                  strokeOpacity={ri === 0 ? 0.68 : 0.25}
                  strokeWidth={ri === 0 ? '1.45' : '0.8'}
                  strokeDasharray={ri === 0 ? '3.5 2' : undefined}
                />
              );
            })}

            <text x={rCx + 21} y={rCy - 20} fontSize="7" fill="#8a7b64" fontFamily="JetBrains Mono, monospace" opacity="0.85">
              100
            </text>

            {character.stats.map((axis, idx) => {
              const baseEnd = polarPoint(rCx, rCy, rBase, idx, 5);
              const dataPt = radarDataPoints[idx];
              const tier = getStatTierStyle(axis.value);
              return (
                <g key={`spoke-${axis.label}`}>
                  <line x1={rCx} y1={rCy} x2={baseEnd.x} y2={baseEnd.y} stroke="#857660" strokeOpacity="0.28" strokeWidth="0.85" />
                  {tier.isLimitBreak && (
                    <line
                      x1={baseEnd.x}
                      y1={baseEnd.y}
                      x2={dataPt.x}
                      y2={dataPt.y}
                      stroke={tier.color}
                      strokeWidth="1.7"
                      strokeDasharray="2.5 2"
                      opacity="0.92"
                    />
                  )}
                </g>
              );
            })}

            <polygon
              points={radarPolygon}
              fill={`url(#radarFill-${idSuffix})`}
              stroke={`url(#radarStroke-${idSuffix})`}
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {radarDataPoints.map((p, i) => {
              const tier = getStatTierStyle(character.stats[i].value);
              return (
                <g key={`v-${i}`}>
                  {tier.isLimitBreak && (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="6.5"
                      fill={tier.color}
                      fillOpacity="0.22"
                      className={reducedMotion ? undefined : 'animate-limit-pulse'}
                      style={{ transformOrigin: `${p.x}px ${p.y}px` }}
                    />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={tier.isLimitBreak ? '3.4' : '2.6'}
                    fill={tier.color}
                    stroke="#faf5e8"
                    strokeWidth="1.1"
                  />
                </g>
              );
            })}

            {character.stats.map((axis, idx) => {
              const tier = getStatTierStyle(axis.value);
              const labelRadius = tier.isLimitBreak ? rBase * 2.15 : rBase * 1.68;
              const lp = polarPoint(rCx, rCy, labelRadius, idx, 5);
              const yAdjust = idx === 0 ? -4 : idx === 2 || idx === 3 ? 6 : 0;
              const xAdjust = idx === 1 ? 18 : idx === 4 ? -16 : idx === 2 ? 15 : idx === 3 ? -15 : 0;
              return (
                <g key={`lbl-${axis.label}`}>
                  <text x={lp.x + xAdjust} y={lp.y + yAdjust - 3} textAnchor="middle" fontSize="9.5" fill="#574b3c" fontWeight="600">
                    {axis.label}
                  </text>
                  <text
                    x={lp.x + xAdjust}
                    y={lp.y + yAdjust + 9}
                    textAnchor="middle"
                    fontSize={tier.isLimitBreak ? '11.5' : '10.5'}
                    fill={tier.color}
                    fontWeight="800"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {axis.value}
                    {tier.isLimitBreak ? '↑' : ''}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Bio, Quote & Shimmering Signature Talent Pills */}
        <div className="relative z-10 px-1.5 pb-0.5 space-y-1.5">
          <p className="text-[10px] leading-snug text-[#3d352a] bg-[#ece4d3]/78 rounded-lg px-2.5 py-1.5 border border-[#c6b596]/55">
            {character.bio}
            <span className="block italic text-[#7a5b24] mt-0.5">
              {character.quoteIsSourceNote || character.quote.startsWith('《') ? character.quote : `“${character.quote}”`}
            </span>
          </p>

          <div>
            <div className="text-[9.5px] font-mono-archival tracking-wider text-[#7e705c] mb-1">
              核心天赋 · SIGNATURE TRAITS
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {character.talents.map((t) => {
                const theme = TALENT_THEME_MAP[t.theme || 'gold'];
                const shimmerClass = reducedMotion
                  ? 'shadow-xs'
                  : t.tier === 'UR' || t.tier === 'EX'
                    ? 'talent-pill-ur'
                    : t.tier === 'SSR'
                      ? 'talent-pill-ssr'
                      : 'shadow-xs';
                return (
                  <div
                    key={t.name}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[10.5px] font-bold ${shimmerClass}`}
                    style={{
                      background: theme.bg,
                      color: theme.text,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    <span className="font-display text-[9.5px] px-1 py-0.2 rounded bg-black/22 tracking-wide">
                      {t.tier}
                    </span>
                    <span className="truncate">{t.name}</span>
                    {(t.tier === 'UR' || t.tier === 'EX') && (
                      <span className="text-[10px] leading-none opacity-95">✦</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="ur-back-pearl-sheen z-20" aria-hidden="true" />
      </div>
    </div>
  );
});
