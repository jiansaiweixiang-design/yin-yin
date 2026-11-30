import React from 'react';

interface CraftSchematicDiagramProps {
  craftId: string;
  zoneReady?: boolean;
  inkReady?: boolean;
  depthReady?: boolean;
}

/**
 * Compact, zero-prose technical SVG schematics for the Craft Case Guide.
 * Communicates local area marking, hardware ink setup, layer ordering, and physical post-processing at a glance.
 */
export const CraftSchematicDiagram: React.FC<CraftSchematicDiagramProps> = ({
  craftId,
  zoneReady = false,
  inkReady = true,
  depthReady = false,
}) => {
  // 1. Specialty Ink Bay Schematics (Fluorescent / Glow)
  if (craftId === 'fluo' || craftId === 'glow') {
    const isFluo = craftId === 'fluo';
    const slotAccent = isFluo ? '#f43f5e' : '#10b981';
    const slotGlow = isFluo ? 'rgba(244,63,94,0.24)' : 'rgba(16,185,129,0.28)';
    const slotCode = isFluo ? 'F' : 'G';
    const slotLabel = isFluo ? '荧光红/橙' : '夜光墨';
    const slots = [
      { k: 'C', c: '#06b6d4' },
      { k: 'M', c: '#ec4899' },
      { k: 'Y', c: '#eab308' },
      { k: 'K', c: '#334155' },
      { k: 'W', c: '#e2e8f0' },
    ];

    return (
      <div className="w-full rounded-lg border border-[var(--bd)] bg-[var(--sub)]/75 overflow-hidden">
        <svg viewBox="0 0 220 92" className="w-full h-[92px] block select-none">
          {/* Printer Ink Bay Frame */}
          <rect
            x="10"
            y="18"
            width="130"
            height="58"
            rx="7"
            fill="var(--sf)"
            stroke="var(--bd2)"
            strokeWidth="1.2"
          />
          <text x="16" y="12" fontSize="8.5" fill="var(--t3)" fontWeight="600">
            设备墨盒槽位
          </text>

          {/* Standard CMYKW Slots */}
          {slots.map((s, idx) => {
            const x = 16 + idx * 19;
            return (
              <g key={s.k}>
                <rect
                  x={x}
                  y="25"
                  width="15"
                  height="34"
                  rx="3"
                  fill="var(--sub)"
                  stroke="var(--bd2)"
                  strokeWidth="0.9"
                />
                <rect x={x + 2} y="34" width="11" height="23" rx="1.5" fill={s.c} opacity="0.88" />
                <text
                  x={x + 7.5}
                  y="69"
                  textAnchor="middle"
                  fontSize="8"
                  fill="var(--t3)"
                  fontWeight="600"
                >
                  {s.k}
                </text>
              </g>
            );
          })}

          {/* Slot 6: Specialty Ink Cartridge */}
          <g>
            <rect
              x="112"
              y={inkReady ? 24 : 15}
              width="22"
              height="36"
              rx="3.5"
              fill={slotGlow}
              stroke={slotAccent}
              strokeWidth="1.5"
              strokeDasharray={inkReady ? undefined : '2.5 1.5'}
            />
            <rect
              x="115"
              y={inkReady ? 31 : 22}
              width="16"
              height="26"
              rx="2"
              fill={slotAccent}
            />
            <text
              x="123"
              y={inkReady ? 47 : 38}
              textAnchor="middle"
              fontSize="9"
              fill="#ffffff"
              fontWeight="700"
            >
              {slotCode}
            </text>
            {!inkReady && (
              <path
                d="M123 6 L123 13 M120 10 L123 13 L126 10"
                stroke={slotAccent}
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}
            <text
              x="123"
              y="70"
              textAnchor="middle"
              fontSize="7.8"
              fill={slotAccent}
              fontWeight="700"
            >
              {slotLabel}
            </text>
          </g>

          {/* Arrow to Effect Preview */}
          <path
            d="M145 47 L157 47 M154 44 L157 47 L154 50"
            stroke="var(--t3)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* Right Mini Effect Card: ① 标定局部区域 */}
          <rect
            x="162"
            y="18"
            width="48"
            height="58"
            rx="7"
            fill="#0f172a"
            stroke={zoneReady ? '#10b981' : slotAccent}
            strokeOpacity={zoneReady ? '0.9' : '0.65'}
            strokeWidth="1.2"
          />
          <text x="186" y="12" textAnchor="middle" fontSize="8" fill={zoneReady ? '#10b981' : 'var(--t3)'} fontWeight="600">
            {zoneReady ? '已标定选区' : '画布标定区'}
          </text>
          {/* Dashed selection marquee around local zone */}
          <rect
            x="170"
            y="26"
            width="32"
            height="32"
            rx="4"
            fill="none"
            stroke={zoneReady ? '#34d399' : '#f8fafc'}
            strokeWidth="1"
            strokeDasharray="3 2"
            opacity="0.85"
          />
          {isFluo ? (
            <>
              <circle cx="186" cy="42" r="9" fill={slotAccent} opacity="0.28" />
              <polygon
                points="186,34 188.5,39.5 194,40.5 189.8,44 191,49.5 186,46.8 181,49.5 182.2,44 178,40.5 183.5,39.5"
                fill={slotAccent}
              />
              <text x="186" y="69" textAnchor="middle" fontSize="7.5" fill="#f9a8d4" fontWeight="600">
                局部荧光
              </text>
            </>
          ) : (
            <>
              <circle cx="186" cy="42" r="9" fill="#10b981" opacity="0.24" />
              <path
                d="M189 35 A7.5 7.5 0 1 0 193 47 A5.8 5.8 0 1 1 189 35 Z"
                fill="#34d399"
              />
              <text x="186" y="69" textAnchor="middle" fontSize="7.5" fill="#6ee7b7" fontWeight="600">
                局部夜光
              </text>
            </>
          )}
        </svg>
      </div>
    );
  }

  // 2. Cold Foil / Nacre: Cold-Foil Varnish Cartridge -> Cold Laminator Roller + Peel
  if (craftId === 'foil' || craftId === 'nacre') {
    const isNacre = craftId === 'nacre';
    const foilFill = isNacre ? 'url(#nacreGrad)' : 'url(#goldGrad)';
    return (
      <div className="w-full rounded-lg border border-[var(--bd)] bg-[var(--sub)]/75 overflow-hidden">
        <svg viewBox="0 0 220 92" className="w-full h-[92px] block select-none">
          <defs>
            <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="nacreGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="50%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#f9a8d4" />
            </linearGradient>
          </defs>

          {/* Step 1: Local Zone + Cold-foil Varnish Slot */}
          <rect
            x="8"
            y="18"
            width="64"
            height="58"
            rx="7"
            fill="var(--sf)"
            stroke={zoneReady && inkReady ? '#10b981' : '#ef4444'}
            strokeWidth="1.2"
          />
          <text x="40" y="12" textAnchor="middle" fontSize="8" fill="var(--t3)" fontWeight="600">
            {isNacre ? '① 彩底+烫金光油' : '① 标定出胶区'}
          </text>
          <rect
            x="22"
            y="24"
            width="36"
            height="30"
            rx="4"
            fill="rgba(245,158,11,0.16)"
            stroke={zoneReady ? '#10b981' : '#f59e0b'}
            strokeDasharray={zoneReady ? undefined : '3 2'}
            strokeWidth="1.2"
          />
          <path d="M40 31 C40 31 46 39 46 43 A6 6 0 0 1 34 43 C34 39 40 31 40 31 Z" fill="#f59e0b" />
          <text x="40" y="67" textAnchor="middle" fontSize="8" fill="#d97706" fontWeight="700">
            {isNacre ? '第1遍同印' : '烫金光油'}
          </text>

          {/* Arrow */}
          <path
            d="M76 47 L88 47 M85 44 L88 47 L85 50"
            stroke="var(--t3)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* Step 2: Laminator Cold-Press (29C) + Slow Peel */}
          <rect
            x="92"
            y="18"
            width="120"
            height="58"
            rx="7"
            fill="var(--sf)"
            stroke="var(--bd2)"
            strokeWidth="1.2"
          />
          <text x="152" y="12" textAnchor="middle" fontSize="8" fill="var(--t3)" fontWeight="600">
            {isNacre ? '② 29℃冷裱慢撕 → 二次彩印' : '② 覆膜冷裱 · 缓慢撕废膜'}
          </text>

          {/* Substrate base */}
          <rect x="102" y="54" width="100" height="8" rx="2" fill="#94a3b8" opacity="0.45" />
          {/* Foil layer stuck to varnish */}
          <rect x="116" y="49" width="50" height="5" rx="1.5" fill={foilFill} />
          {/* Laminator roller */}
          <circle cx="128" cy="36" r="10" fill="var(--sub)" stroke="#3b82f6" strokeWidth="1.6" />
          <circle cx="128" cy="36" r="3.5" fill="#3b82f6" />
          {/* Peeling film at 30 deg */}
          <path
            d="M166 51 Q178 48 194 31"
            stroke={isNacre ? '#a855f7' : '#d97706'}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M190 31 L195 30 L194 35"
            stroke={isNacre ? '#a855f7' : '#d97706'}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <text x="184" y="69" textAnchor="middle" fontSize="7.5" fill="var(--t2)" fontWeight="600">
            覆膜撕废膜
          </text>
          <text x="128" y="69" textAnchor="middle" fontSize="7.5" fill="var(--t2)" fontWeight="600">
            冷裱辊压
          </text>
        </svg>
      </div>
    );
  }

  // 3. Relief / Enamel / Oilpaint / Gem: Grayscale Heightmap -> Stacked 3D Ink Cross-section
  if (
    craftId === 'relief' ||
    craftId === 'enamel' ||
    craftId === 'oilpaint' ||
    craftId === 'gem'
  ) {
    return (
      <div className="w-full rounded-lg border border-[var(--bd)] bg-[var(--sub)]/75 overflow-hidden">
        <svg viewBox="0 0 220 84" className="w-full h-[84px] block select-none">
          <defs>
            <radialGradient id="depthRad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="65%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#1e293b" />
            </radialGradient>
            <linearGradient id="reliefTop" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="50%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>

          {/* Left: Local Selection + Depth Map Box */}
          <rect
            x="10"
            y="14"
            width="62"
            height="54"
            rx="6"
            fill="#0f172a"
            stroke={depthReady ? '#10b981' : 'var(--bd2)'}
            strokeWidth="1.2"
          />
          <circle cx="41" cy="41" r="17" fill="url(#depthRad)" />
          {craftId === 'gem' && (
            <rect
              x="21"
              y="21"
              width="40"
              height="40"
              rx="4"
              fill="none"
              stroke={zoneReady ? '#34d399' : '#facc15'}
              strokeWidth="1.1"
              strokeDasharray="3 2"
            />
          )}
          <text x="41" y="78" textAnchor="middle" fontSize="8" fill="var(--t2)" fontWeight="600">
            {craftId === 'gem' ? '圆弧高度图' : '灰度深度图'}
          </text>

          {/* Arrow */}
          <path
            d="M78 41 L92 41 M89 38 L92 41 L89 44"
            stroke="var(--t3)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* Right: Cross-Section Relief Profile */}
          <rect
            x="98"
            y="14"
            width="112"
            height="54"
            rx="6"
            fill="var(--sf)"
            stroke="var(--bd2)"
            strokeWidth="1.1"
          />
          {/* Substrate */}
          <rect x="106" y="54" width="96" height="8" rx="1.5" fill="#94a3b8" opacity="0.4" />
          {/* White Ink Stacked Layers */}
          <path
            d="M114 54 C126 54 134 28 154 28 C174 28 182 54 194 54 Z"
            fill="#e2e8f0"
            stroke="#94a3b8"
            strokeWidth="0.9"
          />
          {/* Color Topcoat */}
          <path
            d="M114 54 C126 54 134 25 154 25 C174 25 182 54 194 54"
            fill="none"
            stroke="url(#reliefTop)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Height indicator */}
          <line x1="154" y1="26" x2="154" y2="54" stroke="#2563eb" strokeWidth="1" strokeDasharray="2 1.5" />
          <text x="154" y="78" textAnchor="middle" fontSize="8" fill="var(--t2)" fontWeight="600">
            白墨堆高 + 彩墨表层
          </text>
        </svg>
      </div>
    );
  }

  // 4. Lightbox: Dual-state schematic (Off = Lineart / On = Color + Lineart)
  if (craftId === 'lightbox') {
    return (
      <div className="w-full rounded-lg border border-[var(--bd)] bg-[var(--sub)]/75 overflow-hidden">
        <svg viewBox="0 0 220 84" className="w-full h-[84px] block select-none">
          <rect x="10" y="12" width="92" height="54" rx="6" fill="var(--sf)" stroke="var(--bd2)" strokeWidth="1.1" />
          <path d="M26 52 L42 30 L56 46 L68 34 L86 52 Z" fill="none" stroke="var(--t2)" strokeWidth="1.5" />
          <circle cx="72" cy="24" r="5" fill="none" stroke="var(--t2)" strokeWidth="1.3" />
          <text x="56" y="77" textAnchor="middle" fontSize="8" fill="var(--t2)" fontWeight="600">
            关灯 · 仅线稿层
          </text>

          <rect x="118" y="12" width="92" height="54" rx="6" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.2" />
          <path d="M134 52 L150 30 L164 46 L176 34 L194 52 Z" fill="#3b82f6" fillOpacity="0.65" stroke="#1e293b" strokeWidth="1.2" />
          <circle cx="180" cy="24" r="6" fill="#f59e0b" />
          <text x="164" y="77" textAnchor="middle" fontSize="8" fill="#d97706" fontWeight="700">
            开灯 · 彩画+线稿
          </text>
        </svg>
      </div>
    );
  }

  // 5. Quicksand: 3-Layer Sandwich Schematic
  if (craftId === 'quicksand') {
    return (
      <div className="w-full rounded-lg border border-[var(--bd)] bg-[var(--sub)]/75 overflow-hidden">
        <svg viewBox="0 0 220 84" className="w-full h-[84px] block select-none">
          {/* Layer 1: Front Cutout */}
          <rect x="12" y="14" width="54" height="50" rx="5" fill="var(--sf)" stroke="#3b82f6" strokeWidth="1.2" />
          <circle cx="39" cy="39" r="11" fill="#3b82f6" opacity="0.8" />
          <text x="39" y="75" textAnchor="middle" fontSize="7.8" fill="var(--t2)" fontWeight="600">
            前景抠背景
          </text>

          <text x="75" y="42" textAnchor="middle" fontSize="11" fill="var(--t3)">+</text>

          {/* Layer 2: Quicksand */}
          <rect x="84" y="14" width="52" height="50" rx="5" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.1" strokeDasharray="3 2" />
          <circle cx="100" cy="48" r="2.2" fill="#f59e0b" />
          <circle cx="110" cy="44" r="2.6" fill="#ec4899" />
          <circle cx="120" cy="51" r="2" fill="#38bdf8" />
          <circle cx="105" cy="54" r="1.8" fill="#f59e0b" />
          <text x="110" y="75" textAnchor="middle" fontSize="7.8" fill="#d97706" fontWeight="600">
            中层流沙
          </text>

          <text x="145" y="42" textAnchor="middle" fontSize="11" fill="var(--t3)">+</text>

          {/* Layer 3: Back Full Mirror */}
          <rect x="154" y="14" width="54" height="50" rx="5" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.2" />
          <path d="M164 52 L176 32 L188 46 L198 36 L204 52 Z" fill="#6366f1" opacity="0.7" />
          <text x="181" y="75" textAnchor="middle" fontSize="7.8" fill="var(--t2)" fontWeight="600">
            后景全图镜像
          </text>
        </svg>
      </div>
    );
  }

  // 6. Lenticular / Relief Lenticular: Smooth Side Up, Ridges Down, Color -> White
  if (craftId === 'lent' || craftId === 'relief_lent') {
    return (
      <div className="w-full rounded-lg border border-[var(--bd)] bg-[var(--sub)]/75 overflow-hidden">
        <svg viewBox="0 0 220 84" className="w-full h-[84px] block select-none">
          {/* Printhead arrow down */}
          <text x="110" y="13" textAnchor="middle" fontSize="8" fill="#2563eb" fontWeight="700">
            平滑面朝上 · 先彩后白（镜像）
          </text>
          {/* White + Color Ink on top flat face */}
          <rect x="26" y="20" width="168" height="5" rx="1.5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.8" />
          <rect x="26" y="26" width="168" height="5" rx="1.5" fill="#3b82f6" opacity="0.82" />
          {/* Lenticular sheet ridges facing down */}
          <path
            d="M26 32 L194 32 L194 46 Q184 54 174 46 Q164 54 154 46 Q144 54 134 46 Q124 54 114 46 Q104 54 94 46 Q84 54 74 46 Q64 54 54 46 Q44 54 34 46 L26 46 Z"
            fill="rgba(56,189,248,0.18)"
            stroke="#0284c7"
            strokeWidth="1.2"
          />
          <text x="110" y="72" textAnchor="middle" fontSize="8" fill="var(--t2)" fontWeight="600">
            条纹光栅面朝下 · 从背面观看 3D 视差
          </text>
        </svg>
      </div>
    );
  }

  // 7. Crystal AB Film
  if (craftId === 'crystal') {
    return (
      <div className="w-full rounded-lg border border-[var(--bd)] bg-[var(--sub)]/75 overflow-hidden">
        <svg viewBox="0 0 220 76" className="w-full h-[76px] block select-none">
          <rect x="10" y="14" width="56" height="40" rx="5" fill="var(--sf)" stroke="var(--bd2)" />
          <rect x="18" y="34" width="40" height="8" rx="2" fill="#3b82f6" opacity="0.75" />
          <text x="38" y="66" textAnchor="middle" fontSize="7.8" fill="var(--t2)" fontWeight="600">
            ① A 膜打印
          </text>

          <path d="M70 34 L80 34" stroke="var(--t3)" strokeWidth="1.3" />

          <rect x="82" y="14" width="56" height="40" rx="5" fill="var(--sf)" stroke="var(--bd2)" />
          <rect x="90" y="28" width="40" height="14" rx="2" fill="#10b981" opacity="0.25" stroke="#10b981" />
          <text x="110" y="66" textAnchor="middle" fontSize="7.8" fill="var(--t2)" fontWeight="600">
            ② 覆 B 转移膜
          </text>

          <path d="M142 34 L152 34" stroke="var(--t3)" strokeWidth="1.3" />

          <rect x="154" y="14" width="56" height="40" rx="5" fill="var(--sf)" stroke="var(--bd2)" />
          <path d="M164 42 Q180 38 198 22" stroke="#f59e0b" strokeWidth="2" fill="none" />
          <text x="182" y="66" textAnchor="middle" fontSize="7.8" fill="var(--t2)" fontWeight="600">
            ③ 转贴撕膜
          </text>
        </svg>
      </div>
    );
  }

  // 8. Texture / Embroidery / Woodgrain / Stonegrain / General Flat Print
  const isTexture =
    craftId === 'embroidery' || craftId === 'woodgrain' || craftId === 'stonegrain';
  return (
    <div className="w-full rounded-lg border border-[var(--bd)] bg-[var(--sub)]/75 overflow-hidden">
      <svg viewBox="0 0 220 74" className="w-full h-[74px] block select-none">
        <rect x="18" y="44" width="184" height="10" rx="2" fill="#94a3b8" opacity="0.4" />
        <rect x="30" y="34" width="160" height="8" rx="2" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="0.8" />
        {isTexture ? (
          <path
            d="M32 32 Q42 24 52 32 T72 32 T92 32 T112 32 T132 32 T152 32 T172 32 T188 32"
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        ) : (
          <rect x="30" y="24" width="160" height="8" rx="2" fill="#3b82f6" opacity="0.82" />
        )}
        <text x="110" y="16" textAnchor="middle" fontSize="8" fill="var(--t2)" fontWeight="600">
          {isTexture ? 'AI 纹理原图 · 多遍纹理堆叠' : '白墨打底 → 彩色 → 可选光油'}
        </text>
        <text x="110" y="66" textAnchor="middle" fontSize="7.6" fill="var(--t3)">
          基材表面
        </text>
      </svg>
    </div>
  );
};
