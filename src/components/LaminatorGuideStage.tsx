import React, { useEffect, useState } from 'react';
import { AlertTriangle, Pause, Play, Snowflake } from 'lucide-react';

interface LaminatorGuideStageProps {
  variant?: 'foil' | 'nacre';
  compact?: boolean;
}

interface LaminatorFrame {
  step: number;
  shortTitle: string;
  title: string;
  instruction: string;
  warning: string;
}

const FRAMES: LaminatorFrame[] = [
  {
    step: 1,
    shortTitle: '1. 冷裱 29℃ · 分正反',
    title: '第 1 步：冷裱模式（29℃），分清膜正反面',
    instruction: '覆膜机设为冷裱模式（参考温度 29℃），分清转印膜正反面后平整覆盖在已印好的基材上。',
    warning: '切勿开启高温热裱；操作时手指远离胶辊入口。',
  },
  {
    step: 2,
    shortTitle: '2. 正转匀速压合',
    title: '第 2 步：放胶辊前按正转压合',
    instruction: '将基材平放在胶辊前方，按「正转」匀速送入胶辊完成冷裱贴合，避免气泡。',
    warning: '切勿将手伸入胶辊入口，卡料须先停机处理。',
  },
  {
    step: 3,
    shortTitle: '3. 缓慢撕除废膜',
    title: '第 3 步：缓慢撕除废膜，不要撕太快太用力',
    instruction: '出料后从一角缓慢轻柔撕除废膜，箔膜或螺钿层即完整留在光油区域上。',
    warning: '不要撕太快、不要用力过猛，避免漏烫或边缘拉扯起翘。',
  },
];

export const LaminatorGuideStage: React.FC<LaminatorGuideStageProps> = ({
  variant = 'foil',
  compact = false,
}) => {
  const [frameIdx, setFrameIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % FRAMES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const active = FRAMES[frameIdx];
  const isNacre = variant === 'nacre';
  const shimmerStart = isNacre ? '#ec4899' : '#f59e0b';
  const shimmerMid = isNacre ? '#38bdf8' : '#fef08a';
  const shimmerEnd = isNacre ? '#a855f7' : '#d97706';

  return (
    <div className={`w-full flex flex-col ${compact ? 'gap-2.5' : 'gap-3.5 max-w-[660px] mx-auto'}`}>
      {/* Step Switcher + Auto-play Control */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-900/8 dark:bg-white/8 border border-[var(--bd)]">
          {FRAMES.map((f, idx) => (
            <button
              key={f.step}
              type="button"
              onClick={() => {
                setFrameIdx(idx);
                setAutoPlay(false);
              }}
              className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                idx === frameIdx
                  ? 'bg-[var(--inv)] text-[var(--ink)]'
                  : 'text-[var(--t2)] hover:text-[var(--t1)]'
              }`}
            >
              {f.shortTitle}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          className="h-7 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[11px] text-[var(--t2)] inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          {autoPlay ? <Pause size={11} /> : <Play size={11} />}
          <span>{autoPlay ? '暂停轮播' : '自动轮播'}</span>
        </button>
      </div>

      {/* Animated Vector Diagram Stage */}
      <div
        className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950 relative overflow-hidden ${
          compact ? 'h-[195px]' : 'h-[260px]'
        }`}
      >
        <svg viewBox="0 0 560 240" className="w-full h-full">
          <defs>
            <linearGradient id={`filmGrad-${variant}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={shimmerStart} />
              <stop offset="50%" stopColor={shimmerMid} />
              <stop offset="100%" stopColor={shimmerEnd} />
            </linearGradient>
            <linearGradient id="boardGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>

          {/* Subtle blueprint grid */}
          <pattern id="lamGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
          </pattern>
          <rect width="560" height="240" fill="url(#lamGrid)" />

          {/* FRAME 1: Cold Laminate Switch + Film Face Down */}
          {frameIdx === 0 && (
            <g>
              {/* Left: Laminator Side Control Box */}
              <rect x="34" y="42" width="166" height="156" rx="14" fill="#111827" stroke="#334155" strokeWidth="1.5" />
              <text x="117" y="68" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="600">
                覆膜机模式开关
              </text>

              {/* Cold Mode Active (Blue) */}
              <rect x="52" y="84" width="130" height="44" rx="10" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.5" />
              <circle cx="76" cy="106" r="11" fill="rgba(255,255,255,0.2)" />
              <text x="76" y="110" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">
                ❄
              </text>
              <text x="96" y="103" fill="#ffffff" fontSize="13" fontWeight="700">
                冷裱 · 29℃
              </text>
              <text x="96" y="118" fill="#e0f2fe" fontSize="9.5">
                推荐覆膜温度 · 已选中
              </text>

              {/* Hot Mode Disabled (Greyed out + Crossed) */}
              <rect x="52" y="138" width="130" height="40" rx="10" fill="#1e293b" stroke="#334155" strokeWidth="1" opacity="0.65" />
              <text x="76" y="162" fill="#64748b" fontSize="12" fontWeight="600">
                热裱加热（禁开）
              </text>
              <line x1="60" y1="158" x2="172" y2="158" stroke="#ef4444" strokeWidth="1.8" opacity="0.85" />

              {/* Right: Film Orientation Diagram */}
              <text x="385" y="42" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="600">
                转印膜正反面放置示意
              </text>

              {/* Glossy/Colored Film descending onto board */}
              <g>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0,-16; 0,4; 0,4; 0,-16"
                  dur="3.4s"
                  repeatCount="indefinite"
                />
                <rect
                  x="265"
                  y="74"
                  width="240"
                  height="16"
                  rx="4"
                  fill={`url(#filmGrad-${variant})`}
                  stroke="#ffffff"
                  strokeOpacity="0.4"
                />
                <text x="385" y="66" textAnchor="middle" fill={shimmerMid} fontSize="11" fontWeight="600">
                  ▲ 有色 / 光面朝上
                </text>
                <text x="385" y="106" textAnchor="middle" fill="#38bdf8" fontSize="10.5" fontWeight="600">
                  ▼ 贴合面朝下轻盖
                </text>
              </g>

              {/* Printed Board with Adhesive Layer */}
              <rect x="260" y="138" width="250" height="10" rx="3" fill="#fde68a" opacity="0.85" />
              <rect x="252" y="148" width="266" height="28" rx="6" fill="url(#boardGrad)" stroke="#475569" strokeWidth="1.5" />
              <text x="385" y="166" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontWeight="500">
                刚印好底胶的板材
              </text>
              <text x="385" y="196" textAnchor="middle" fill="#94a3b8" fontSize="10.5">
                {isNacre ? '螺钿幻彩转印膜对齐覆盖在底胶上方' : '金属箔膜对齐覆盖在冷烫底胶上方'}
              </text>
            </g>
          )}

          {/* FRAME 2: Flat Feed + Forward Roller Pressing */}
          {frameIdx === 1 && (
            <g>
              {/* Laminator Machine Cross-section */}
              <rect x="195" y="42" width="170" height="150" rx="14" fill="#111827" stroke="#475569" strokeWidth="1.5" />
              <text x="280" y="64" textAnchor="middle" fill="#cbd5e1" fontSize="11.5" fontWeight="600">
                冷裱胶辊匀速压实
              </text>

              {/* Forward Button Indicator */}
              <rect x="242" y="162" width="76" height="22" rx="6" fill="#0284c7" />
              <text x="280" y="177" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                ▶ 正转中
              </text>

              {/* Upper & Lower Rollers */}
              <g transform="translate(280, 96)">
                <circle r="20" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
                <line x1="-14" y1="0" x2="14" y2="0" stroke="#38bdf8" strokeWidth="2">
                  <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.8s" repeatCount="indefinite" />
                </line>
                <line x1="0" y1="-14" x2="0" y2="14" stroke="#38bdf8" strokeWidth="2">
                  <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.8s" repeatCount="indefinite" />
                </line>
              </g>
              <g transform="translate(280, 144)">
                <circle r="20" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
                <line x1="-14" y1="0" x2="14" y2="0" stroke="#38bdf8" strokeWidth="2">
                  <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="1.8s" repeatCount="indefinite" />
                </line>
                <line x1="0" y1="-14" x2="0" y2="14" stroke="#38bdf8" strokeWidth="2">
                  <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="1.8s" repeatCount="indefinite" />
                </line>
              </g>

              {/* Moving Board + Film passing smoothly left to right */}
              <g>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="-70,0; 110,0; 110,0; -70,0"
                  dur="3.6s"
                  repeatCount="indefinite"
                />
                <rect x="130" y="114" width="180" height="5" rx="2" fill={`url(#filmGrad-${variant})`} />
                <rect x="130" y="119" width="180" height="10" rx="3" fill="url(#boardGrad)" stroke="#64748b" />
              </g>

              {/* Left Entry Label */}
              <text x="95" y="96" textAnchor="middle" fill="#e2e8f0" fontSize="11.5" fontWeight="600">
                进料口平推
              </text>
              <path d="M 65 110 L 145 110" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 3" />
              <polygon points="145,106 154,110 145,114" fill="#38bdf8" />

              {/* Right Exit Label */}
              <text x="462" y="96" textAnchor="middle" fill="#4ade80" fontSize="11.5" fontWeight="600">
                压实出料 · 无气泡
              </text>
              <path d="M 412 110 L 492 110" stroke="#4ade80" strokeWidth="2" />
              <polygon points="492,106 501,110 492,114" fill="#4ade80" />
            </g>
          )}

          {/* FRAME 3: 30° Low-Angle Slow Peel */}
          {frameIdx === 2 && (
            <g>
              {/* Board resting flat on table */}
              <rect x="90" y="158" width="380" height="24" rx="6" fill="url(#boardGrad)" stroke="#475569" strokeWidth="1.5" />
              <text x="280" y="174" textAnchor="middle" fill="#cbd5e1" fontSize="11">
                平放板材（从机器后方取出）
              </text>

              {/* Revealed Metallic / Shell Shimmer Pattern on the right */}
              <rect x="210" y="149" width="230" height="9" rx="3" fill={`url(#filmGrad-${variant})`} />
              <text x="355" y="205" textAnchor="middle" fill={shimmerMid} fontSize="11.5" fontWeight="600">
                {isNacre ? '✦ 幻彩贝壳光泽留在图案上' : '✦ 24K 镜面金属光泽留在图案上'}
              </text>

              {/* Peeling Waste Film pulled back at low 30° angle */}
              <g>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="85,0; -35,0; -35,0; 85,0"
                  dur="3.6s"
                  repeatCount="indefinite"
                />
                {/* Unpeeled film left segment */}
                <rect x="110" y="150" width="125" height="6" rx="2" fill="#94a3b8" opacity="0.8" />
                {/* Folded 30° peeling flap pulling to the left */}
                <path
                  d="M 235 153 L 105 92"
                  stroke="#e2e8f0"
                  strokeWidth="6"
                  strokeLinecap="round"
                  opacity="0.9"
                />
                {/* Pinch point badge */}
                <circle cx="105" cy="92" r="10" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                <text x="105" y="74" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="700">
                  捏住一角向后慢撕
                </text>
              </g>

              {/* Gentle Slow Peel Label */}
              <path d="M 260 150 A 48 48 0 0 0 218 124" fill="none" stroke="#4ade80" strokeWidth="1.8" strokeDasharray="3 2" />
              <text x="274" y="128" fill="#4ade80" fontSize="12" fontWeight="700">
                缓慢匀速轻撕
              </text>

              {/* Wrong Fast Pull Crossed */}
              <line x1="410" y1="145" x2="410" y2="62" stroke="#ef4444" strokeWidth="1.8" strokeDasharray="4 3" opacity="0.8" />
              <text x="410" y="52" textAnchor="middle" fill="#f87171" fontSize="10.5" fontWeight="600">
                ✕ 勿撕太快太用力
              </text>
            </g>
          )}
        </svg>

        {/* Cold-mode subtle corner tag */}
        <div className="absolute left-3 top-2.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-200/90 bg-slate-900/75 px-2 py-0.5 rounded-md border border-sky-400/25">
          <Snowflake size={11} className="text-sky-300" />
          <span>冷裱覆膜机标准操作 · {active.step}/3</span>
        </div>
      </div>

      {/* Plain-language Instruction + Crimson Anti-Failure Warning */}
      <div className="flex flex-col gap-1.5">
        <div className="text-[12.5px] font-medium text-[var(--t1)] leading-relaxed">
          {active.instruction}
        </div>
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/75 dark:bg-red-950/30 px-2.5 py-1.5 text-[11.5px] font-medium text-red-700 dark:text-red-300 flex items-center gap-1.5">
          <AlertTriangle size={13} className="shrink-0" />
          <span>{active.warning}</span>
        </div>
      </div>
    </div>
  );
};
