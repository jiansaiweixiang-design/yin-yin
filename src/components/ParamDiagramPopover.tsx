import React from 'react';

export type ParamDiagramVisual =
  | 'spot_mode'
  | 'choke'
  | 'ink_stack'
  | 'quality'
  | 'feather'
  | 'high_drop'
  | 'mirror'
  | 'surface_mode'
  | 'varnish_finish'
  | 'varnish_expand'
  | 'relief_height'
  | 'smoothness'
  | 'invert_relief'
  | 'edge_style';

export interface HoverTipPayload {
  title?: string;
  text: string;
  top: number;
  right: number;
  visual?: ParamDiagramVisual;
  inkStack?: {
    seq: Array<'w' | 'c' | 'v'>;
    labels: string[];
    craftId?: string | null;
    inkPack?: string;
  };
}

interface ParamDiagramPopoverProps {
  tip: HoverTipPayload;
}

export const ParamDiagramPopover: React.FC<ParamDiagramPopoverProps> = ({ tip }) => {
  const hasVisual = !!tip.visual;

  return (
    <div
      style={{ top: tip.top, right: tip.right }}
      className={`fixed z-[70] -translate-y-1/2 rounded-xl bg-[#181d26] text-white/95 text-[11.5px] leading-relaxed shadow-2xl pointer-events-none border border-white/12 ${
        hasVisual ? 'w-[286px] p-2.5' : 'max-w-[232px] px-3 py-2'
      }`}
    >
      {/* 1. 专色模式 (3D Exploded Layers on Checkerboard matching reference schematic) */}
      {tip.visual === 'spot_mode' && (
        <div className="mb-2.5 rounded-lg overflow-hidden border border-white/10">
          <svg
            width="100%"
            height="152"
            viewBox="0 0 264 152"
            aria-hidden="true"
            className="block"
          >
            <defs>
              <pattern id="spot-checker" width="12" height="12" patternUnits="userSpaceOnUse">
                <rect width="12" height="12" fill="#464b54" />
                <rect width="6" height="6" fill="#535964" />
                <rect x="6" y="6" width="6" height="6" fill="#535964" />
              </pattern>
              <linearGradient id="spot-white-sheet" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </linearGradient>
              <linearGradient id="spot-cmyk-bg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="48%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#fb923c" />
              </linearGradient>
              <linearGradient id="spot-gloss-fill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.48" />
              </linearGradient>
            </defs>

            {/* Transparent Checkerboard Stage */}
            <rect width="264" height="152" fill="url(#spot-checker)" />

            {/* Bottom Layer: White Base Sheet (Perspective Trapezoid) */}
            <polygon
              points="46,96 144,96 126,138 14,138"
              fill="url(#spot-white-sheet)"
              stroke="#e2e8f0"
              strokeWidth="0.8"
            />
            <polygon points="14,138 126,138 126,141 14,141" fill="#94a3b8" />

            {/* Middle Layer: CMYK Color Artwork Card */}
            <g>
              <polygon
                points="58,54 152,54 139,98 38,98"
                fill="url(#spot-cmyk-bg)"
                stroke="#ffffff"
                strokeOpacity="0.45"
                strokeWidth="0.9"
              />
              {/* Stylized Vector Motif inside CMYK card */}
              <ellipse cx="95" cy="76" rx="22" ry="13" fill="#f97316" />
              <polygon points="81,66 86,58 92,65" fill="#fdba74" />
              <polygon points="102,65 109,58 113,67" fill="#fdba74" />
              <ellipse cx="95" cy="79" rx="15" ry="7.5" fill="#fde047" opacity="0.85" />
              <circle cx="88" cy="74" r="2.8" fill="#1e293b" />
              <circle cx="102" cy="74" r="2.8" fill="#1e293b" />
              <ellipse cx="115" cy="88" rx="13" ry="6" fill="#22d3ee" stroke="#0f172a" strokeWidth="0.7" />
              <circle cx="64" cy="64" r="5" fill="#fde047" />
            </g>

            {/* Top Layer: Localized Spot / Gloss Cover Islands */}
            <g>
              <path
                d="M72 28 C82 22, 108 21, 118 26 C113 30, 96 31, 76 31 Z"
                fill="url(#spot-gloss-fill)"
                stroke="#e0f2fe"
                strokeWidth="0.8"
              />
              <path
                d="M96 39 C108 34, 134 35, 138 43 C131 48, 118 50, 106 47 C101 46, 93 43, 96 39 Z"
                fill="url(#spot-gloss-fill)"
                stroke="#e0f2fe"
                strokeWidth="0.8"
              />
              {/* Subtle specular highlight sparkle */}
              <path d="M126 32 L127.5 35.5 L131 37 L127.5 38.5 L126 42 L124.5 38.5 L121 37 L124.5 35.5 Z" fill="#ffffff" opacity="0.9" />
            </g>

            {/* Leader Lines & Layer Labels (Green Accent) */}
            {/* Top: 光油 / 专色 */}
            <circle cx="152" cy="39" r="3" fill="#22c55e" />
            <line x1="155" y1="39" x2="192" y2="39" stroke="#22c55e" strokeWidth="1.4" />
            <text x="197" y="42.5" fontSize="10.5" fill="#4ade80" fontWeight="600">
              光油 / 专色
            </text>

            {/* Middle: CMYK */}
            <circle cx="152" cy="76" r="3" fill="#22c55e" />
            <line x1="155" y1="76" x2="192" y2="76" stroke="#22c55e" strokeWidth="1.4" />
            <text x="197" y="79.5" fontSize="10.5" fill="#4ade80" fontWeight="600">
              CMYK 彩色
            </text>

            {/* Bottom: 白墨 */}
            <circle cx="152" cy="117" r="3" fill="#22c55e" />
            <line x1="155" y1="117" x2="192" y2="117" stroke="#22c55e" strokeWidth="1.4" />
            <text x="197" y="120.5" fontSize="10.5" fill="#4ade80" fontWeight="600">
              白墨打底
            </text>
          </svg>
        </div>
      )}

      {/* 2. 白墨收缩 (Choke) */}
      {tip.visual === 'choke' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-3 py-2.5 grid grid-cols-2 gap-2 items-center border border-white/8">
          <div className="flex flex-col items-center gap-1.5">
            <svg width="64" height="48" viewBox="0 0 64 48" aria-hidden="true">
              <circle cx="32" cy="24" r="18" fill="#ffffff" />
              <circle cx="32" cy="24" r="15.2" fill="#f97316" />
              <circle cx="26" cy="20" r="2.4" fill="#ffffff" />
              <circle cx="26" cy="28" r="1.9" fill="#ffffff" />
            </svg>
            <span className="text-[10.5px] font-medium text-white/80">无缩边（露白边）</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 border-l border-white/10 pl-2">
            <svg width="64" height="48" viewBox="0 0 64 48" aria-hidden="true">
              <circle cx="32" cy="24" r="16" fill="#f97316" />
              <circle cx="26" cy="20" r="2.4" fill="#232934" />
              <circle cx="26" cy="28" r="1.9" fill="#232934" />
            </svg>
            <span className="text-[10.5px] font-medium text-emerald-400">有缩边（彩墨覆盖）</span>
          </div>
        </div>
      )}

      {/* 3. 普通墨水层序 (Isometric Ink Stack) */}
      {tip.visual === 'ink_stack' && tip.inkStack && (() => {
        const { seq, labels, craftId, inkPack } = tip.inkStack;
        const layerStepY = 22;
        const baseY = 24 + seq.length * layerStepY;
        const svgH = baseY + 34;

        const getSlotStyle = (slot: 'w' | 'c' | 'v') => {
          if (slot === 'w') return { fill: '#f8fafc', stroke: '#cbd5e1', dot: '#ffffff' };
          if (slot === 'c') return { fill: 'url(#ink-cmyk-grad)', stroke: '#f472b6', dot: '#38bdf8' };
          if (craftId === 'fluo' || inkPack === 'fluo') {
            return { fill: 'rgba(244,63,94,0.58)', stroke: '#fb7185', dot: '#fb7185' };
          }
          if (craftId === 'glow' || inkPack === 'glow') {
            return { fill: 'rgba(74,222,128,0.5)', stroke: '#4ade80', dot: '#4ade80' };
          }
          if (craftId === 'foil' || craftId === 'nacre' || inkPack === 'cold_foil') {
            return { fill: 'rgba(251,191,36,0.52)', stroke: '#fbbf24', dot: '#fbbf24' };
          }
          return { fill: 'rgba(186,230,253,0.42)', stroke: '#7dd3fc', dot: '#7dd3fc' };
        };

        return (
          <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2 border border-white/8">
            <svg width="100%" height={svgH} viewBox={`0 0 248 ${svgH}`} aria-hidden="true" className="block">
              <defs>
                <linearGradient id="ink-cmyk-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="50%" stopColor="#ec4899" />
                  <stop offset="100%" stopColor="#facc15" />
                </linearGradient>
              </defs>
              <polygon points={`80,${baseY - 14} 142,${baseY} 80,${baseY + 14} 18,${baseY}`} fill="#334155" stroke="#64748b" strokeWidth="1.1" />
              <polygon points={`18,${baseY} 80,${baseY + 14} 80,${baseY + 20} 18,${baseY + 6}`} fill="#1e293b" />
              <polygon points={`142,${baseY} 80,${baseY + 14} 80,${baseY + 20} 142,${baseY + 6}`} fill="#0f172a" />
              <line x1="146" y1={baseY + 2} x2="162" y2={baseY + 2} stroke="#64748b" strokeWidth="0.9" strokeDasharray="2 2" />
              <text x="166" y={baseY + 5} fontSize="10" fill="#94a3b8" fontWeight="500">基材（底）</text>
              {seq.map((slot, idx) => {
                const y = baseY - (idx + 1) * layerStepY;
                const st = getSlotStyle(slot);
                const lbl = labels[idx] ?? slot;
                return (
                  <g key={`${slot}-${idx}`}>
                    <polygon points={`80,${y - 13} 138,${y} 80,${y + 13} 22,${y}`} fill={st.fill} stroke={st.stroke} strokeWidth="1.2" />
                    <line x1="142" y1={y} x2="162" y2={y} stroke={st.stroke} strokeWidth="0.9" strokeDasharray="2 2" />
                    <circle cx="169" cy={y} r="3" fill={st.dot} />
                    <text x="177" y={y + 3.5} fontSize="10" fill="#f8fafc" fontWeight="600">
                      {idx + 1}. {lbl}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        );
      })()}

      {/* 4. 打印精度 (DPI Droplet Density Comparison) */}
      {tip.visual === 'quality' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2 py-2.5 grid grid-cols-3 gap-1.5 border border-white/8">
          <div className="flex flex-col items-center gap-1">
            <svg width="64" height="44" viewBox="0 0 64 44" aria-hidden="true">
              <rect x="6" y="4" width="52" height="36" rx="6" fill="#181d26" stroke="#334155" />
              {[16, 32, 48].map((x) =>
                [14, 24, 34].map((y) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" fill="#38bdf8" opacity="0.85" />
                ))
              )}
            </svg>
            <span className="text-[10px] text-white/75">快速 · 墨点疏</span>
          </div>
          <div className="flex flex-col items-center gap-1 border-x border-white/10 px-1">
            <svg width="64" height="44" viewBox="0 0 64 44" aria-hidden="true">
              <rect x="6" y="4" width="52" height="36" rx="6" fill="#181d26" stroke="#334155" />
              {[14, 23, 32, 41, 50].map((x) =>
                [12, 20, 28, 36].map((y) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill="#38bdf8" opacity="0.9" />
                ))
              )}
            </svg>
            <span className="text-[10px] text-white/85">标准 · 均衡</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <svg width="64" height="44" viewBox="0 0 64 44" aria-hidden="true">
              <rect x="6" y="4" width="52" height="36" rx="6" fill="#181d26" stroke="#22c55e" strokeOpacity="0.6" />
              {[12, 18, 24, 30, 36, 42, 48, 54].map((x) =>
                [10, 15, 20, 25, 30, 35].map((y) => (
                  <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" fill="#4ade80" />
                ))
              )}
            </svg>
            <span className="text-[10px] font-medium text-emerald-400">高质量 · 细腻</span>
          </div>
        </div>
      )}

      {/* 5. 羽化 (Pass Banding vs Smooth Feathering) */}
      {tip.visual === 'feather' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2.5 grid grid-cols-2 gap-2 border border-white/8">
          <div className="flex flex-col items-center gap-1.5">
            <svg width="104" height="48" viewBox="0 0 104 48" aria-hidden="true">
              <rect x="4" y="4" width="96" height="12" fill="#38bdf8" />
              <rect x="4" y="17" width="96" height="12" fill="#0284c7" />
              <rect x="4" y="30" width="96" height="12" fill="#38bdf8" />
              <line x1="4" y1="16.5" x2="100" y2="16.5" stroke="#0f172a" strokeWidth="1.2" />
              <line x1="4" y1="29.5" x2="100" y2="29.5" stroke="#0f172a" strokeWidth="1.2" />
            </svg>
            <span className="text-[10px] text-white/75">0% 羽化（易现道子）</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 border-l border-white/10 pl-2">
            <svg width="104" height="48" viewBox="0 0 104 48" aria-hidden="true">
              <defs>
                <linearGradient id="feather-smooth" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#22d3ee" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>
              <rect x="4" y="4" width="96" height="38" rx="3" fill="url(#feather-smooth)" />
              <line x1="12" y1="17" x2="92" y2="17" stroke="#ffffff" strokeOpacity="0.22" strokeDasharray="3 3" />
              <line x1="12" y1="29" x2="92" y2="29" stroke="#ffffff" strokeOpacity="0.22" strokeDasharray="3 3" />
            </svg>
            <span className="text-[10px] font-medium text-emerald-400">100% 羽化（无接缝）</span>
          </div>
        </div>
      )}

      {/* 6. 高落差打印 (High-Drop Printhead Clearance over Stepped/Curved Surface) */}
      {tip.visual === 'high_drop' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2 border border-white/8">
          <svg width="100%" height="78" viewBox="0 0 248 78" aria-hidden="true" className="block">
            {/* UV Printhead */}
            <rect x="78" y="6" width="92" height="16" rx="3" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
            <text x="124" y="17" fontSize="9.5" fill="#f8fafc" textAnchor="middle" fontWeight="600">UV 喷头</text>
            {/* Ink Droplet Streams reaching different heights */}
            {[94, 114, 134, 154].map((x, i) => (
              <line
                key={x}
                x1={x}
                y1="23"
                x2={x}
                y2={i < 2 ? 45 : 58}
                stroke="#38bdf8"
                strokeWidth="1.4"
                strokeDasharray="2 2.5"
              />
            ))}
            {/* Stepped/Curved Object */}
            <path
              d="M24 68 L24 46 L122 46 Q130 46 134 54 L138 60 L224 60 L224 68 Z"
              fill="#334155"
              stroke="#64748b"
              strokeWidth="1.2"
            />
            {/* Ink coating on both levels */}
            <path d="M84 45 L121 45" stroke="#f472b6" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M139 59 L166 59" stroke="#f472b6" strokeWidth="2.5" strokeLinecap="round" />
            {/* Drop height arrow */}
            <line x1="184" y1="46" x2="184" y2="60" stroke="#4ade80" strokeWidth="1.2" />
            <line x1="179" y1="46" x2="189" y2="46" stroke="#4ade80" strokeWidth="1" />
            <line x1="179" y1="60" x2="189" y2="60" stroke="#4ade80" strokeWidth="1" />
            <text x="193" y="56" fontSize="9.5" fill="#4ade80" fontWeight="600">高落差</text>
          </svg>
        </div>
      )}

      {/* 7. 图像镜像打印 (Mirror Reverse Print for Clear Acrylic) */}
      {tip.visual === 'mirror' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2.5 grid grid-cols-2 gap-2 border border-white/8">
          <div className="flex flex-col items-center gap-1">
            <svg width="102" height="50" viewBox="0 0 102 50" aria-hidden="true">
              <rect x="10" y="8" width="82" height="34" rx="5" fill="#1e293b" stroke="#64748b" />
              <text x="51" y="31" fontSize="17" fontWeight="700" fill="#38bdf8" textAnchor="middle">ABC</text>
            </svg>
            <span className="text-[10px] text-white/75">关闭 · 正面直打</span>
          </div>
          <div className="flex flex-col items-center gap-1 border-l border-white/10 pl-2">
            <svg width="102" height="50" viewBox="0 0 102 50" aria-hidden="true">
              <rect x="10" y="8" width="82" height="34" rx="5" fill="rgba(186,230,253,0.12)" stroke="#7dd3fc" strokeDasharray="3 2" />
              <g transform="translate(102, 0) scale(-1, 1)">
                <text x="51" y="31" fontSize="17" fontWeight="700" fill="#4ade80" textAnchor="middle">ABC</text>
              </g>
            </svg>
            <span className="text-[10px] font-medium text-emerald-400">开启 · 透明件背打</span>
          </div>
        </div>
      )}

      {/* 8. 表面工艺：平面 / 纹理 / 浮雕 */}
      {tip.visual === 'surface_mode' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2 py-2.5 grid grid-cols-3 gap-1.5 border border-white/8">
          <div className="flex flex-col items-center gap-1">
            <svg width="68" height="44" viewBox="0 0 68 44" aria-hidden="true">
              <rect x="6" y="31" width="56" height="9" rx="2" fill="#334155" />
              <rect x="12" y="28" width="44" height="3" rx="1" fill="#38bdf8" />
            </svg>
            <span className="text-[10px] text-white/80">平面 · 光滑</span>
          </div>
          <div className="flex flex-col items-center gap-1 border-x border-white/10 px-1">
            <svg width="68" height="44" viewBox="0 0 68 44" aria-hidden="true">
              <rect x="6" y="31" width="56" height="9" rx="2" fill="#334155" />
              <path d="M12 31 Q18 23 24 27 Q31 20 38 26 Q45 21 56 31 Z" fill="#a78bfa" />
            </svg>
            <span className="text-[10px] text-white/85">纹理 · 微凸</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <svg width="68" height="44" viewBox="0 0 68 44" aria-hidden="true">
              <rect x="6" y="31" width="56" height="9" rx="2" fill="#334155" />
              <path d="M12 31 C16 14, 24 10, 34 10 C44 10, 52 16, 56 31 Z" fill="#f59e0b" />
            </svg>
            <span className="text-[10px] font-medium text-amber-300">浮雕 · 立体</span>
          </div>
        </div>
      )}

      {/* 9. 光油类型（镜面 vs 哑光） */}
      {tip.visual === 'varnish_finish' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2.5 grid grid-cols-2 gap-2 border border-white/8">
          <div className="flex flex-col items-center gap-1.5">
            <svg width="102" height="54" viewBox="0 0 102 54" aria-hidden="true">
              {/* Incoming light rays */}
              <line x1="18" y1="8" x2="46" y2="34" stroke="#fde047" strokeWidth="1.4" />
              <line x1="34" y1="8" x2="62" y2="34" stroke="#fde047" strokeWidth="1.4" />
              {/* Parallel crisp specular reflection */}
              <line x1="46" y1="34" x2="74" y2="8" stroke="#38bdf8" strokeWidth="1.6" />
              <line x1="62" y1="34" x2="90" y2="8" stroke="#38bdf8" strokeWidth="1.6" />
              {/* Smooth Gloss Coat */}
              <rect x="8" y="34" width="86" height="6" rx="1.5" fill="#bae6fd" opacity="0.7" />
              <rect x="8" y="40" width="86" height="8" rx="1.5" fill="#334155" />
            </svg>
            <span className="text-[10px] font-medium text-sky-300">镜面 · 高亮反光</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 border-l border-white/10 pl-2">
            <svg width="102" height="54" viewBox="0 0 102 54" aria-hidden="true">
              <line x1="22" y1="8" x2="50" y2="33" stroke="#fde047" strokeWidth="1.4" />
              {/* Diffused rays */}
              <line x1="50" y1="33" x2="36" y2="12" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="2 2" />
              <line x1="50" y1="33" x2="55" y2="10" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="2 2" />
              <line x1="50" y1="33" x2="74" y2="14" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="2 2" />
              <line x1="50" y1="33" x2="84" y2="24" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="2 2" />
              {/* Frosted micro-matte surface */}
              <path d="M8 35 L14 33 L20 36 L26 33 L32 36 L38 33 L44 36 L50 33 L56 36 L62 33 L68 36 L74 33 L80 36 L86 33 L94 35 L94 40 L8 40 Z" fill="#94a3b8" opacity="0.7" />
              <rect x="8" y="40" width="86" height="8" rx="1.5" fill="#334155" />
            </svg>
            <span className="text-[10px] font-medium text-white/85">哑光 · 细腻磨砂</span>
          </div>
        </div>
      )}

      {/* 10. 光油外扩 (Varnish Expand) */}
      {tip.visual === 'varnish_expand' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2.5 grid grid-cols-2 gap-2 border border-white/8">
          <div className="flex flex-col items-center gap-1.5">
            <svg width="80" height="48" viewBox="0 0 80 48" aria-hidden="true">
              <rect x="18" y="10" width="44" height="28" rx="8" fill="#f97316" />
              <rect x="18" y="10" width="44" height="28" rx="8" fill="none" stroke="#bae6fd" strokeWidth="1.5" strokeDasharray="3 2" />
            </svg>
            <span className="text-[10px] text-white/75">关闭 · 齐边覆盖</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 border-l border-white/10 pl-2">
            <svg width="80" height="48" viewBox="0 0 80 48" aria-hidden="true">
              <rect x="12" y="6" width="56" height="36" rx="11" fill="#bae6fd" fillOpacity="0.28" stroke="#7dd3fc" strokeWidth="1.4" />
              <rect x="18" y="10" width="44" height="28" rx="8" fill="#f97316" />
            </svg>
            <span className="text-[10px] font-medium text-emerald-400">开启 · 外扩包边</span>
          </div>
        </div>
      )}

      {/* 11. 厚度 (Relief Height) */}
      {tip.visual === 'relief_height' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2.5 grid grid-cols-2 gap-2 border border-white/8">
          <div className="flex flex-col items-center gap-1">
            <svg width="102" height="50" viewBox="0 0 102 50" aria-hidden="true">
              <rect x="10" y="38" width="82" height="8" rx="2" fill="#334155" />
              <path d="M22 38 C28 31, 74 31, 80 38 Z" fill="#f59e0b" />
              <line x1="88" y1="32" x2="88" y2="38" stroke="#4ade80" strokeWidth="1.2" />
            </svg>
            <span className="text-[10px] text-white/80">浅浮雕（0.5mm）</span>
          </div>
          <div className="flex flex-col items-center gap-1 border-l border-white/10 pl-2">
            <svg width="102" height="50" viewBox="0 0 102 50" aria-hidden="true">
              <rect x="10" y="38" width="82" height="8" rx="2" fill="#334155" />
              <path d="M22 38 C28 10, 74 10, 80 38 Z" fill="#f59e0b" />
              <line x1="88" y1="14" x2="88" y2="38" stroke="#4ade80" strokeWidth="1.2" />
              <line x1="84" y1="14" x2="92" y2="14" stroke="#4ade80" strokeWidth="1" />
              <line x1="84" y1="38" x2="92" y2="38" stroke="#4ade80" strokeWidth="1" />
            </svg>
            <span className="text-[10px] font-medium text-amber-300">高浮雕（3.5mm）</span>
          </div>
        </div>
      )}

      {/* 12. 平滑度 (Smoothness) */}
      {tip.visual === 'smoothness' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2.5 grid grid-cols-2 gap-2 border border-white/8">
          <div className="flex flex-col items-center gap-1">
            <svg width="102" height="48" viewBox="0 0 102 48" aria-hidden="true">
              <rect x="10" y="37" width="82" height="7" rx="2" fill="#334155" />
              <polyline
                points="18,37 24,25 32,29 42,13 52,22 62,15 72,27 84,37"
                fill="rgba(56,189,248,0.28)"
                stroke="#38bdf8"
                strokeWidth="1.8"
                strokeLinejoin="miter"
              />
            </svg>
            <span className="text-[10px] text-white/80">低平滑 · 细节锐利</span>
          </div>
          <div className="flex flex-col items-center gap-1 border-l border-white/10 pl-2">
            <svg width="102" height="48" viewBox="0 0 102 48" aria-hidden="true">
              <rect x="10" y="37" width="82" height="7" rx="2" fill="#334155" />
              <path
                d="M18 37 C28 37, 32 14, 51 14 C70 14, 74 37, 84 37 Z"
                fill="rgba(74,222,128,0.28)"
                stroke="#4ade80"
                strokeWidth="1.8"
              />
            </svg>
            <span className="text-[10px] font-medium text-emerald-400">高平滑 · 曲面柔和</span>
          </div>
        </div>
      )}

      {/* 13. 反转 (Invert Relief) */}
      {tip.visual === 'invert_relief' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2.5 grid grid-cols-2 gap-2 border border-white/8">
          <div className="flex flex-col items-center gap-1">
            <svg width="102" height="48" viewBox="0 0 102 48" aria-hidden="true">
              <rect x="10" y="36" width="82" height="8" rx="2" fill="#334155" />
              <path d="M22 36 C32 10, 70 10, 80 36 Z" fill="#38bdf8" />
            </svg>
            <span className="text-[10px] text-white/80">正常 · 亮部凸起</span>
          </div>
          <div className="flex flex-col items-center gap-1 border-l border-white/10 pl-2">
            <svg width="102" height="48" viewBox="0 0 102 48" aria-hidden="true">
              <rect x="10" y="36" width="82" height="8" rx="2" fill="#334155" />
              <path d="M16 36 L16 16 L28 16 C36 32, 66 32, 74 16 L86 16 L86 36 Z" fill="#a78bfa" />
            </svg>
            <span className="text-[10px] font-medium text-violet-300">反转 · 亮部凹陷</span>
          </div>
        </div>
      )}

      {/* 14. 边缘类型（垂直 vs 斜坡） */}
      {tip.visual === 'edge_style' && (
        <div className="mb-2 rounded-lg bg-[#232934] px-2.5 py-2.5 grid grid-cols-2 gap-2 border border-white/8">
          <div className="flex flex-col items-center gap-1">
            <svg width="102" height="48" viewBox="0 0 102 48" aria-hidden="true">
              <rect x="10" y="36" width="82" height="8" rx="2" fill="#334155" />
              <path d="M28 36 L28 14 L74 14 L74 36 Z" fill="#f59e0b" />
              <path d="M28 30 L34 30 L34 36" fill="none" stroke="#ffffff" strokeWidth="1" />
            </svg>
            <span className="text-[10px] text-white/85">垂直 · 90°硬边</span>
          </div>
          <div className="flex flex-col items-center gap-1 border-l border-white/10 pl-2">
            <svg width="102" height="48" viewBox="0 0 102 48" aria-hidden="true">
              <rect x="10" y="36" width="82" height="8" rx="2" fill="#334155" />
              <path d="M18 36 L34 14 L68 14 L84 36 Z" fill="#4ade80" />
            </svg>
            <span className="text-[10px] font-medium text-emerald-400">斜坡 · 顺滑过渡</span>
          </div>
        </div>
      )}

      {tip.title && (
        <div className="font-semibold text-white text-[12px] mb-0.5">{tip.title}</div>
      )}
      <div className="text-white/85 text-[11px] leading-[1.55]">{tip.text}</div>
    </div>
  );
};
