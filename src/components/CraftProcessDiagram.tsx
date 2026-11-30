import React from 'react';
import { Hand, Printer } from 'lucide-react';
import { CraftProcessStep, ProcessVisualKey } from '../data/craftPlugins';

interface CraftProcessDiagramProps {
  steps: CraftProcessStep[];
  craftId?: string;
  compact?: boolean;
}

const GLOW_INK_MODES = [
  {
    id: 'glow_w',
    label: '白',
    ink: '仅白墨',
    dayDesc: '素白线稿',
    nightDesc: '整幅最亮',
    recommended: false,
  },
  {
    id: 'glow_wc',
    label: '白彩',
    ink: '白墨 + 彩墨',
    dayDesc: '彩色图案',
    nightDesc: '轮廓透光',
    recommended: false,
  },
  {
    id: 'glow_wcv',
    label: '白彩光',
    ink: '白 + 彩 + 光油',
    dayDesc: '高亮耐磨',
    nightDesc: '夜光通透',
    recommended: true,
  },
] as const;

const StepVisualSvg: React.FC<{ visual?: ProcessVisualKey; isManual: boolean }> = ({
  visual,
  isManual,
}) => {
  switch (visual) {
    case 'wipe_clean':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          <defs>
            <linearGradient id="subGradWipe" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>
          {/* Substrate board */}
          <rect x="28" y="54" width="124" height="24" rx="6" fill="url(#subGradWipe)" stroke="#64748b" strokeWidth="1.2" />
          <line x1="36" y1="62" x2="144" y2="62" stroke="#94a3b8" strokeOpacity="0.25" strokeWidth="2" />
          {/* Animated dust-free cloth */}
          <g className="animate-proc-wipe">
            <rect x="72" y="28" width="38" height="24" rx="7" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" />
            <path d="M78 36h26M80 42h20" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="91" cy="54" r="3" fill="#38bdf8" fillOpacity="0.45" />
          </g>
          {/* Clean sparkles */}
          <g className="animate-proc-charge">
            <path d="M46 38l2-5 2 5 5 2-5 2-2 5-2-5-5-2z" fill="#38bdf8" />
            <path d="M134 32l1.5-3.5 1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5z" fill="#7dd3fc" />
          </g>
        </svg>
      );

    case 'lineart_ai':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          {/* Frame */}
          <rect x="44" y="14" width="92" height="76" rx="10" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
          {/* Stylized star/butterfly lineart */}
          <path
            d="M90 28 C76 28 64 40 66 54 C68 66 78 74 90 76 C102 74 112 66 114 54 C116 40 104 28 90 28 Z"
            fill="none"
            stroke="#34d399"
            strokeWidth="2"
            strokeLinecap="round"
            className="animate-glow-pulse"
          />
          <path
            d="M90 36 L96 48 L108 50 L98 58 L101 70 L90 64 L79 70 L82 58 L72 50 L84 48 Z"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Animated AI scan beam */}
          <g className="animate-proc-scan">
            <line x1="48" y1="52" x2="132" y2="52" stroke="#34d399" strokeWidth="2" />
            <rect x="48" y="44" width="84" height="8" fill="#34d399" fillOpacity="0.18" />
          </g>
        </svg>
      );

    case 'ink_layers':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          {/* Base board */}
          <path d="M40 76 L90 90 L140 76 L90 62 Z" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
          {/* Layer 1: White W */}
          <path d="M44 64 L90 77 L136 64 L90 51 Z" fill="#f8fafc" fillOpacity="0.88" stroke="#cbd5e1" strokeWidth="1" />
          {/* Layer 2: CMYK */}
          <g className="animate-proc-float">
            <path d="M44 50 L90 63 L136 50 L90 37 Z" fill="url(#cmykGrad)" fillOpacity="0.88" stroke="#f472b6" strokeWidth="1" />
          </g>
          {/* Layer 3: Varnish V */}
          <g className="animate-proc-float" style={{ animationDelay: '0.35s' }}>
            <path d="M44 36 L90 49 L136 36 L90 23 Z" fill="#38bdf8" fillOpacity="0.32" stroke="#7dd3fc" strokeWidth="1.2" />
          </g>
          <defs>
            <linearGradient id="cmykGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="50%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          {/* Tiny stack pills */}
          <text x="148" y="39" fontSize="9" fontWeight="700" fill="#7dd3fc">V</text>
          <text x="148" y="53" fontSize="9" fontWeight="700" fill="#f472b6">C</text>
          <text x="148" y="67" fontSize="9" fontWeight="700" fill="#e2e8f0">W</text>
        </svg>
      );

    case 'charge_glow':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          {/* Split day light -> darkroom glow */}
          <rect x="20" y="18" width="60" height="68" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="1" />
          {/* Sun / light rays charging */}
          <g className="animate-proc-charge">
            <circle cx="50" cy="36" r="9" fill="#fbbf24" />
            <path d="M50 49v10M41 47l-5 7M59 47l5 7" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" />
          </g>
          <rect x="34" y="66" width="32" height="10" rx="3" fill="#e2e8f0" />

          {/* Arrow */}
          <path d="M86 52h10m-3-3l3 3-3 3" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

          {/* Darkroom glowing card */}
          <rect x="102" y="18" width="58" height="68" rx="8" fill="#030712" stroke="#10b981" strokeWidth="1.2" />
          <g className="animate-glow-pulse">
            <path
              d="M131 32 L136 44 L148 46 L139 54 L141 66 L131 60 L121 66 L123 54 L114 46 L126 44 Z"
              fill="#34d399"
              fillOpacity="0.25"
              stroke="#34d399"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case 'foil_laminate':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          <defs>
            <linearGradient id="goldFoilG" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
          </defs>
          {/* Base card */}
          <rect x="34" y="56" width="112" height="22" rx="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
          {/* Transferred gold emblem */}
          <circle cx="90" cy="67" r="7" fill="url(#goldFoilG)" />
          {/* Peeling foil film */}
          <g className="animate-proc-peel">
            <path d="M42 54 L132 54 L124 30 L52 30 Z" fill="url(#goldFoilG)" fillOpacity="0.82" stroke="#fef08a" strokeWidth="1.2" />
            <line x1="62" y1="42" x2="112" y2="42" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
          </g>
          {/* Laminator roller hint */}
          <circle cx="42" cy="48" r="7" fill="#475569" stroke="#94a3b8" strokeWidth="1.2" />
        </svg>
      );

    case 'nacre_film':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          <defs>
            <linearGradient id="nacreGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="45%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#fbcfe8" />
            </linearGradient>
          </defs>
          <rect x="34" y="58" width="112" height="22" rx="5" fill="#0f172a" stroke="#475569" strokeWidth="1.2" />
          <path d="M74 69 Q90 58 106 69 Q90 77 74 69 Z" fill="url(#nacreGrad)" />
          {/* Iridescent film sheet peeling */}
          <g className="animate-proc-peel">
            <path d="M44 54 L134 54 L124 28 L52 28 Z" fill="url(#nacreGrad)" fillOpacity="0.72" stroke="#e9d5ff" strokeWidth="1.2" />
          </g>
        </svg>
      );

    case 'flip_double':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          {/* Rotating acrylic board */}
          <g className="animate-proc-flip">
            <rect x="44" y="34" width="92" height="36" rx="7" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M58 52 L74 44 L88 56 L104 42 L122 58" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* Circular flip arrows */}
          <path d="M62 22 C76 14 104 14 118 22" fill="none" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M114 18 L120 23 L113 25" fill="none" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M118 82 C104 90 76 90 62 82" fill="none" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M66 86 L60 81 L67 79" fill="none" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'split_layers':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          {/* Back plate */}
          <rect x="26" y="24" width="52" height="58" rx="7" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
          <rect x="33" y="31" width="38" height="44" rx="4" fill="#334155" />
          <text x="52" y="92" textAnchor="middle" fontSize="9" fill="#94a3b8">后景</text>

          {/* Glitter sand dots in middle */}
          <g className="animate-proc-charge">
            <circle cx="90" cy="40" r="2.2" fill="#fbbf24" />
            <circle cx="86" cy="54" r="1.8" fill="#f472b6" />
            <circle cx="94" cy="64" r="2.4" fill="#fde68a" />
          </g>

          {/* Front cutout plate */}
          <g className="animate-proc-float">
            <rect x="102" y="20" width="52" height="58" rx="7" fill="#0f172a" stroke="#f472b6" strokeWidth="1.4" />
            <circle cx="128" cy="49" r="14" fill="#f472b6" fillOpacity="0.3" stroke="#fbcfe8" strokeWidth="1.5" />
          </g>
          <text x="128" y="92" textAnchor="middle" fontSize="9" fill="#f472b6">前景抠图</text>
        </svg>
      );

    case 'lent_align':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          {/* L-ruler */}
          <path d="M36 22 V82 H142" fill="none" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Striped lenticular sheet */}
          <g className="animate-proc-float">
            <rect x="44" y="26" width="88" height="48" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
            {[54, 64, 74, 84, 94, 104, 114, 124].map((x) => (
              <line key={x} x1={x} y1="28" x2={x} y2="72" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.2" />
            ))}
          </g>
        </svg>
      );

    case 'ab_transfer':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          {/* A film base */}
          <rect x="26" y="60" width="128" height="18" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
          <text x="36" y="72" fontSize="8.5" fontWeight="700" fill="#cbd5e1">A 膜</text>
          {/* Crystal printed badge */}
          <rect x="74" y="54" width="34" height="10" rx="5" fill="#38bdf8" />
          {/* B transfer film peeling */}
          <g className="animate-proc-peel">
            <path d="M46 52 L134 52 L126 28 L56 28 Z" fill="#e2e8f0" fillOpacity="0.28" stroke="#94a3b8" strokeDasharray="3 2" strokeWidth="1.2" />
            <text x="64" y="42" fontSize="8.5" fontWeight="700" fill="#e2e8f0">B 转印膜</text>
          </g>
        </svg>
      );

    case 'uv_inspect':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          <rect x="34" y="56" width="112" height="24" rx="6" fill="#090616" stroke="#7c3aed" strokeWidth="1.2" />
          {/* UV Torch beam */}
          <g className="animate-proc-head">
            <rect x="82" y="14" width="16" height="14" rx="3" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
            <path d="M84 28 L66 64 L114 64 L96 28 Z" fill="#a855f7" fillOpacity="0.32" />
          </g>
          {/* Neon fluorescent glow */}
          <circle cx="90" cy="68" r="8" fill="#ff2a5f" className="animate-proc-charge" />
        </svg>
      );

    case 'cure_rest':
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          {/* Base plate */}
          <rect x="34" y="62" width="112" height="18" rx="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
          {/* Crystal gem domes */}
          <path d="M56 62 Q72 34 88 62 Z" fill="#38bdf8" fillOpacity="0.55" stroke="#bae6fd" strokeWidth="1.4" />
          <path d="M92 62 Q108 38 124 62 Z" fill="#818cf8" fillOpacity="0.55" stroke="#c7d2fe" strokeWidth="1.4" />
          {/* Cure shimmer sparkles */}
          <g className="animate-proc-charge">
            <path d="M72 28l2-5 2 5 5 2-5 2-2 5-2-5-5-2z" fill="#fde68a" />
            <path d="M114 30l1.5-3.5 1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5z" fill="#bae6fd" />
          </g>
        </svg>
      );

    case 'uv_print':
    default:
      return (
        <svg viewBox="0 0 180 104" className="w-full h-full">
          {/* Gantry bar */}
          <rect x="20" y="24" width="140" height="6" rx="3" fill="#334155" />
          {/* Moving UV printhead carriage */}
          <g className="animate-proc-head">
            <rect x="74" y="18" width="32" height="22" rx="4" fill={isManual ? '#f59e0b' : '#475569'} stroke="#cbd5e1" strokeWidth="1.2" />
            <path d="M80 40 L74 62 L106 62 L100 40 Z" fill="#8b5cf6" fillOpacity="0.32" />
          </g>
          {/* Flatbed + workpiece */}
          <rect x="28" y="64" width="124" height="18" rx="5" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
          <rect x="52" y="60" width="76" height="6" rx="2" fill="#38bdf8" fillOpacity="0.75" />
        </svg>
      );
  }
};

export const CraftProcessDiagram: React.FC<CraftProcessDiagramProps> = ({
  steps,
  craftId,
  compact = false,
}) => {
  if (!steps || steps.length === 0) return null;

  const colsClass =
    steps.length >= 4
      ? compact
        ? 'grid-cols-2 md:grid-cols-4'
        : 'grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-3';

  return (
    <div className="flex flex-col gap-3.5">
      {/* Horizontal animated visual step cards */}
      <div className={`grid ${colsClass} gap-3`}>
        {steps.map((step, idx) => {
          const isManual = step.actor === 'manual';
          return (
            <div
              key={`${step.title}-${idx}`}
              className="rounded-xl border border-[var(--bd)] bg-[var(--bg)] overflow-hidden flex flex-col"
            >
              {/* Animated SVG Schematic Stage */}
              <div className="aspect-[16/10] bg-[#11151d] relative flex items-center justify-center p-2 overflow-hidden">
                <StepVisualSvg visual={step.visual} isManual={isManual} />
                <span className="absolute left-2 top-2 w-5 h-5 rounded-md bg-white/10 text-white text-[10.5px] font-bold font-mono-num grid place-items-center">
                  {idx + 1}
                </span>
                <span
                  className={`absolute right-2 top-2 px-1.5 py-0.5 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 ${
                    isManual
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/25'
                      : 'bg-sky-500/20 text-sky-300 border border-sky-400/25'
                  }`}
                >
                  {isManual ? <Hand size={10} /> : <Printer size={10} />}
                  <span>{isManual ? '手工' : '设备'}</span>
                </span>
              </div>

              {/* Ultra-concise label */}
              <div className="px-3 py-2.5 bg-[var(--sf)] border-t border-[var(--bd)] flex flex-col gap-0.5">
                <div className="text-[12.5px] font-semibold text-[var(--t1)] truncate">
                  {step.title}
                </div>
                <div className="text-[11px] text-[var(--t3)] truncate">{step.detail}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Visual Day / Night Ink Mode Comparison Strip for Glow Craft */}
      {craftId === 'glow' && (
        <div className="grid grid-cols-3 gap-2.5">
          {GLOW_INK_MODES.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl border p-2.5 flex items-center gap-2.5 ${
                m.recommended
                  ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
                  : 'border-[var(--bd)] bg-[var(--bg)]'
              }`}
            >
              {/* Mini split Day / Night swatch */}
              <div className="w-10 h-10 rounded-lg overflow-hidden border border-[var(--bd)] shrink-0 grid grid-cols-2">
                <div
                  className="h-full"
                  style={{
                    background:
                      m.id === 'glow_w'
                        ? '#f8fafc'
                        : m.id === 'glow_wc'
                        ? 'linear-gradient(135deg,#38bdf8,#f472b6,#f59e0b)'
                        : 'linear-gradient(135deg,#38bdf8,#a855f7,#fde047)',
                  }}
                />
                <div
                  className="h-full relative flex items-center justify-center"
                  style={{ background: '#041210' }}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full animate-glow-pulse"
                    style={{
                      background: m.id === 'glow_w' ? '#34d399' : 'transparent',
                      border: '2px solid #34d399',
                      boxShadow:
                        m.id === 'glow_wcv'
                          ? '0 0 10px #34d399, inset 0 0 6px #a7f3d0'
                          : '0 0 6px #34d399',
                    }}
                  />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12.5px] font-bold text-[var(--t1)]">{m.label}</span>
                  {m.recommended && (
                    <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      推荐打样
                    </span>
                  )}
                </div>
                <div className="text-[10.5px] text-[var(--t3)] truncate mt-0.5">
                  日：{m.dayDesc} · 夜：{m.nightDesc}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
