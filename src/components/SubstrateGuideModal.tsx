import React, { useEffect, useState } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Droplets,
  Wind,
  Flame,
  ShieldAlert,
  Crosshair,
  BookOpen,
} from 'lucide-react';
import { MaterialPrecaution, MaterialSpec } from '../types/studio';

interface SubstrateGuideModalProps {
  open: boolean;
  material: MaterialSpec;
  onClose: () => void;
  onOpenFullMaterialGuide: () => void;
}

const PRECAUTION_ICONS: Record<MaterialPrecaution['icon'], React.ReactNode> = {
  primer: <Droplets size={14} />,
  static: <Sparkles size={14} />,
  ventilation: <Wind size={14} />,
  heat: <Flame size={14} />,
  clean: <ShieldAlert size={14} />,
  focus: <Crosshair size={14} />,
};

const DEMO_STAGES = [
  { id: 0, title: '1. 表面处理并平放基材', tag: '撕膜 / 擦净 / 平放' },
  { id: 1, title: '2. 相机视觉扫描定位', tag: '自动框选轮廓' },
  { id: 2, title: '3. 填入图案并精准打印', tag: '按轮廓对位输出' },
];

export const SubstrateGuideModal: React.FC<SubstrateGuideModalProps> = ({
  open,
  material,
  onClose,
  onOpenFullMaterialGuide,
}) => {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!open) return;
    setStage(0);
    setPlaying(true);
  }, [open, material.id]);

  useEffect(() => {
    if (!open || !playing) return;
    const timer = window.setInterval(() => {
      setStage((s) => (s + 1) % DEMO_STAGES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [open, playing]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--bd)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-5 h-5 rounded-md border border-black/15 shrink-0"
              style={{ background: material.textureGradient }}
            />
            <span className="font-semibold text-[13.5px] text-[var(--t1)] truncate">
              {material.name} · 摆放与打印演示
            </span>
          </div>
          <button
            type="button"
            title="关闭"
            onClick={onClose}
            className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* Visual Animated Schematic / Video-Style Guide */}
        <div className="p-4 flex flex-col gap-3">
          <div className="rounded-xl border border-[var(--bd)] bg-[#131822] overflow-hidden">
            <div className="h-[192px] relative flex items-center justify-center p-4">
              {/* Print Bed Schematic */}
              <div className="w-[270px] h-[142px] rounded-lg border border-white/15 bg-[#1b2230] relative overflow-hidden shadow-inner">
                {/* Grid */}
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }}
                />

                {/* Substrate Block */}
                <div
                  className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[132px] h-[88px] rounded-lg border transition-all duration-500 flex items-center justify-center ${
                    stage === 0
                      ? 'scale-100 border-white/40 shadow-lg'
                      : stage === 1
                      ? 'scale-100 border-emerald-400 shadow-[0_0_0_3px_rgba(16,185,129,0.28)]'
                      : 'scale-100 border-sky-400 shadow-lg'
                  }`}
                  style={{ background: material.textureGradient }}
                >
                  {stage === 0 && (
                    <span className="px-2 py-0.5 rounded bg-black/55 text-white text-[10.5px] font-medium">
                      平放于打印区
                    </span>
                  )}
                  {stage === 1 && (
                    <span className="px-2 py-0.5 rounded bg-emerald-600/90 text-white text-[10.5px] font-medium flex items-center gap-1">
                      <CheckCircle2 size={11} /> 已锁定轮廓
                    </span>
                  )}
                  {stage === 2 && (
                    <div className="w-[104px] h-[64px] rounded bg-gradient-to-br from-sky-500 via-indigo-500 to-rose-400 opacity-90 shadow-inner flex items-center justify-center">
                      <span className="text-[10.5px] font-semibold text-white drop-shadow">
                        精准对位打印
                      </span>
                    </div>
                  )}
                </div>

                {/* Stage 1: Scan Beam */}
                {stage === 1 && (
                  <div
                    className="absolute inset-x-0 h-[2px] bg-emerald-400 shadow-[0_0_12px_3px_rgba(52,211,153,0.75)] animate-pulse"
                    style={{ top: '48%' }}
                  />
                )}

                {/* Stage 2: Print Head Carriage */}
                {stage === 2 && (
                  <div className="absolute inset-x-0 top-5 h-5 bg-white/10 border-y border-white/20 flex items-center justify-center">
                    <div className="w-12 h-4 rounded bg-sky-500/90 border border-white/40 shadow-md" />
                  </div>
                )}
              </div>

              {/* Stage Caption Overlay */}
              <div className="absolute left-3 top-2.5 px-2 py-0.5 rounded-md bg-black/55 text-white/95 text-[11px] font-medium">
                {DEMO_STAGES[stage].title}
              </div>
              <div className="absolute right-3 top-2.5 px-2 py-0.5 rounded-md bg-white/10 text-white/80 text-[10.5px]">
                {DEMO_STAGES[stage].tag}
              </div>
            </div>

            {/* Player Controls */}
            <div className="px-3 py-2 bg-black/40 border-t border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPlaying((v) => !v)}
                  className="h-6 px-2 rounded bg-white/10 hover:bg-white/20 text-white text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {playing ? <Pause size={11} /> : <Play size={11} />}
                  <span>{playing ? '暂停' : '播放'}</span>
                </button>
                <button
                  type="button"
                  title="重播"
                  onClick={() => {
                    setStage(0);
                    setPlaying(true);
                  }}
                  className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-white grid place-items-center cursor-pointer"
                >
                  <RotateCcw size={11} />
                </button>
              </div>
              <div className="flex items-center gap-1">
                {DEMO_STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setStage(st.id);
                      setPlaying(false);
                    }}
                    className={`h-5 px-2 rounded text-[10.5px] cursor-pointer transition-colors ${
                      stage === st.id
                        ? 'bg-[var(--ac)] text-white font-medium'
                        : 'text-white/65 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    步骤 {st.id + 1}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Concise Practical Material Print Usage */}
          <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)] px-3 py-2.5 flex flex-col gap-1">
            <div className="text-[11px] font-semibold text-[var(--t2)]">打印用法</div>
            <div className="text-[12px] text-[var(--t1)] leading-relaxed">{material.uvInkTip}</div>
          </div>

          {/* Key Precautions */}
          {material.precautions.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {material.precautions.map((pre) => (
                <div
                  key={pre.title}
                  className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] px-3 py-2 flex items-start gap-2.5"
                >
                  <span className="w-6 h-6 rounded-lg bg-[var(--acs)] text-[var(--ac)] grid place-items-center shrink-0 mt-0.5">
                    {PRECAUTION_ICONS[pre.icon]}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[var(--t1)]">{pre.title}</div>
                    <div className="text-[11px] text-[var(--t2)] mt-0.5 leading-relaxed">
                      {pre.summary}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[var(--bd)] bg-[var(--sub)]/50 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullMaterialGuide();
            }}
            className="text-[11.5px] text-[var(--ac)] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <BookOpen size={12} /> 全部材料库与耗材
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-7 px-3.5 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
          >
            知道了
          </button>
        </div>
      </div>
    </div>
  );
};
