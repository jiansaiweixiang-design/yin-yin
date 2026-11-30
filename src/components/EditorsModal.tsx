import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Wand2,
  Paintbrush,
  Eraser,
  Sparkles,
  RotateCcw,
  Upload,
  Circle,
  Square,
  ChevronLeft,
  Layers,
  Columns2,
  Download,
  Undo2,
  Redo2,
  Trash2,
} from 'lucide-react';
import { DeviceType, EditorKind, EffectLayer, ImageOps } from '../types/studio';
import { ProcessedArtwork, ToggleSwitch } from './ProcessedArtwork';
import { SplitCompareFrame } from './SplitCompareFrame';
import { loadImage, renderDepthMapCanvas } from '../utils/imageProcessor';

interface EditorsModalProps {
  kind: EditorKind | null;
  dev: DeviceType;
  recId: string | null;
  initialIm: ImageOps;
  layers: EffectLayer[];
  onApply: (nextIm: ImageOps) => void;
  onCancel: () => void;
  onToast: (msg: string) => void;
}

export const EditorsModal: React.FC<EditorsModalProps> = ({
  kind,
  dev,
  recId,
  initialIm,
  layers,
  onApply,
  onCancel,
  onToast,
}) => {
  const [draft, setDraft] = useState<ImageOps>(initialIm);
  const [cutTool, setCutTool] = useState<'wand' | 'brush'>('wand');
  const [cutRestore, setCutRestore] = useState(false);
  const [wandTol, setWandTol] = useState(34);
  const [brushSize, setBrushSize] = useState(18);
  const [tilt, setTilt] = useState(62);
  const [pitch, setPitch] = useState(26);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [depthUndoStack, setDepthUndoStack] = useState<ImageOps['dp']['dots'][]>([]);
  const [depthRedoStack, setDepthRedoStack] = useState<ImageOps['dp']['dots'][]>([]);

  const paintingRef = useRef(false);
  const orbitRef = useRef<{ x: number; y: number; tilt: number; pitch: number } | null>(null);
  const editCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const depthGrayRef = useRef<HTMLCanvasElement | null>(null);
  const depth3dRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cloned: ImageOps = JSON.parse(JSON.stringify(initialIm));
    if (kind === 'depth' && cloned.dp.gen === 0) {
      cloned.dp.gen = 2;
      cloned.dp.src = 2;
    }
    setDraft(cloned);
    setCompareOriginal(false);
    setDepthUndoStack([]);
    setDepthRedoStack([]);
    setTilt(62);
    setPitch(26);
  }, [initialIm, kind]);

  // Render Depth / Height map canvases when in depth mode
  useEffect(() => {
    if (kind !== 'depth' || draft.dp.gen !== 2) return;
    let cancelled = false;
    const customUrl = draft.dp.src === 1 && draft.dp.customMapUrl ? draft.dp.customMapUrl : null;
    Promise.all([
      loadImage(draft.src),
      customUrl ? loadImage(customUrl).catch(() => null) : Promise.resolve(null),
    ]).then(([img, customImg]) => {
      if (cancelled) return;
      if (depthGrayRef.current) {
        renderDepthMapCanvas(img, depthGrayRef.current, draft, 'grayscale', tilt, customImg);
      }
      if (depth3dRef.current) {
        renderDepthMapCanvas(img, depth3dRef.current, draft, 'relief3d', tilt, customImg);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [kind, draft, tilt]);

  if (!kind) return null;

  const getNormCoords = (e: React.PointerEvent<HTMLCanvasElement>, el: HTMLCanvasElement) => {
    const r = el.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    return { nx, ny };
  };

  const handleCutoutPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const el = editCanvasRef.current;
    if (!el) return;
    const { nx, ny } = getNormCoords(e, el);
    if (cutTool === 'wand') {
      setDraft((prev) => ({
        ...prev,
        cutoutSeeds: [
          ...prev.cutoutSeeds,
          { nx, ny, tolerance: wandTol, erase: cutRestore },
        ],
      }));
    } else {
      paintingRef.current = true;
      setDraft((prev) => ({
        ...prev,
        cutoutDots: [
          ...prev.cutoutDots,
          { nx, ny, r: brushSize / 360, erase: cutRestore },
        ],
      }));
    }
  };

  const handleCutoutPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!paintingRef.current || cutTool !== 'brush') return;
    const el = editCanvasRef.current;
    if (!el) return;
    const { nx, ny } = getNormCoords(e, el);
    setDraft((prev) => ({
      ...prev,
      cutoutDots: [
        ...prev.cutoutDots,
        { nx, ny, r: brushSize / 360, erase: cutRestore },
      ],
    }));
  };

  const pushDepthDot = (nx: number, ny: number) => {
    setDraft((prev) => {
      const mode: 'lighten' | 'darken' | 'flatten' =
        prev.dp.tool === 0 ? 'lighten' : prev.dp.tool === 1 ? 'darken' : 'flatten';
      return {
        ...prev,
        dp: {
          ...prev.dp,
          dots: [
            ...prev.dp.dots,
            {
              nx,
              ny,
              r: prev.dp.br / 300,
              lower: mode === 'darken',
              mode,
              strength: prev.dp.strength,
              hardness: prev.dp.hardness ?? 60,
            },
          ],
        },
      };
    });
  };

  const handleDepthPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draft.dp.gen !== 2 || !depthGrayRef.current) return;
    setDepthUndoStack((s) => [...s.slice(-24), [...draft.dp.dots]]);
    setDepthRedoStack([]);
    paintingRef.current = true;
    const { nx, ny } = getNormCoords(e, depthGrayRef.current);
    pushDepthDot(nx, ny);
  };

  const handleDepthPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!paintingRef.current || draft.dp.gen !== 2 || !depthGrayRef.current) return;
    const { nx, ny } = getNormCoords(e, depthGrayRef.current);
    pushDepthDot(nx, ny);
  };

  const handleDepthUndo = () => {
    if (depthUndoStack.length === 0) return;
    const prevDots = depthUndoStack[depthUndoStack.length - 1];
    setDepthRedoStack((r) => [...r, [...draft.dp.dots]]);
    setDepthUndoStack((s) => s.slice(0, -1));
    setDraft((p) => ({ ...p, dp: { ...p.dp, dots: prevDots } }));
  };

  const handleDepthRedo = () => {
    if (depthRedoStack.length === 0) return;
    const nextDots = depthRedoStack[depthRedoStack.length - 1];
    setDepthUndoStack((s) => [...s, [...draft.dp.dots]]);
    setDepthRedoStack((r) => r.slice(0, -1));
    setDraft((p) => ({ ...p, dp: { ...p.dp, dots: nextDots } }));
  };

  const triggerAiDepth = () => {
    setAiGenerating(true);
    setDraft((p) => ({ ...p, dp: { ...p.dp, gen: 1 } }));
    setTimeout(() => {
      setAiGenerating(false);
      setDraft((p) => ({
        ...p,
        dp: { ...p.dp, gen: 2, src: 2, customMapUrl: null, customMapName: undefined },
      }));
      onToast('AI 高度图已重新估算完成');
    }, 650);
  };

  const handleUploadDepth = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((p) => ({
          ...p,
          dp: {
            ...p.dp,
            gen: 2,
            src: 1,
            customMapUrl: reader.result as string,
            customMapName: file.name,
          },
        }));
        setLayerMenuOpen(false);
        onToast(`已载入自定义灰度高度图：${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportHeightmap = () => {
    const cv = depthGrayRef.current;
    if (!cv) return;
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = recId === 'gem' ? 'gem-heightmap.png' : 'depth-heightmap.png';
    a.click();
    onToast('已导出灰度高度图 PNG');
  };

  const handleApply = () => {
    const finalIm = { ...draft };
    if (kind === 'lineart') {
      finalIm.line = { ...finalIm.line, on: true };
    }
    onApply(finalIm);
  };

  // === DARK 3-COLUMN DEPTH / HEIGHTMAP STUDIO (Matches Screenshot 4) ===
  if (kind === 'depth') {
    const dpBrightness = draft.dp.brightness ?? 0;
    const dpContrast = draft.dp.contrast ?? 0;
    const dpHighlights = draft.dp.highlights ?? 0;
    const dpShadows = draft.dp.shadows ?? 0;
    const dpHardness = draft.dp.hardness ?? 60;

    return (
      <div
        className="absolute inset-0 z-30 bg-[#141518] text-slate-100 flex overflow-hidden select-none"
        onPointerMove={(e) => {
          if (!orbitRef.current) return;
          const dx = e.clientX - orbitRef.current.x;
          const dy = e.clientY - orbitRef.current.y;
          setTilt(Math.max(10, Math.min(95, Math.round(orbitRef.current.tilt + dx * 0.35))));
          setPitch(Math.max(5, Math.min(60, Math.round(orbitRef.current.pitch - dy * 0.3))));
        }}
        onPointerUp={() => {
          orbitRef.current = null;
          paintingRef.current = false;
        }}
      >
        {/* Left Column: 2D Grayscale Heightmap Canvas */}
        <section className="flex-1 min-w-0 bg-[#1b1c20] border-r border-white/10 relative flex flex-col">
          {/* Top-left Back Button */}
          <div className="absolute top-3 left-3 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              title="返回"
              className="w-8 h-8 rounded-lg bg-[#26282e] hover:bg-[#31343c] border border-white/10 grid place-items-center text-slate-200 cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-[12px] font-medium text-slate-300 bg-[#26282e]/90 border border-white/10 px-2.5 py-1 rounded-lg">
              {recId === 'gem' ? '仿宝石灰度高度图' : '深度灰度高度图'}
              {draft.dp.src === 1 && draft.dp.customMapName ? ` · ${draft.dp.customMapName}` : ''}
            </span>
          </div>

          {/* Interactive 2D Heightmap Stage */}
          <div className="flex-1 min-h-0 flex items-center justify-center p-10">
            {draft.dp.gen === 2 ? (
              <div className="relative rounded-xl overflow-hidden shadow-2xl border border-white/10 bg-black">
                <canvas
                  ref={depthGrayRef}
                  className="max-w-full max-h-[72vh] block cursor-crosshair"
                  onPointerDown={handleDepthPointerDown}
                  onPointerMove={handleDepthPointerMove}
                  onPointerUp={() => {
                    paintingRef.current = false;
                  }}
                  onPointerLeave={() => {
                    paintingRef.current = false;
                  }}
                />
              </div>
            ) : (
              <div className="text-[13px] text-slate-400 flex items-center gap-2">
                <Sparkles size={16} className="text-emerald-400 animate-pulse" />
                正在 AI 估算灰度高度图…
              </div>
            )}
          </div>

          {/* Bottom-left Floating Tools (图层 / 帮助 / 上传灰度图 / AI生成 / 导出) */}
          <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setLayerMenuOpen((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-[12px] font-medium flex items-center gap-1.5 cursor-pointer ${
                  layerMenuOpen
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-[#26282e] border-white/10 text-slate-200 hover:bg-[#32353d]'
                }`}
              >
                <Layers size={13} /> 图层
              </button>

              {layerMenuOpen && (
                <div className="absolute left-0 bottom-10 w-[210px] rounded-xl bg-[#24262c] border border-white/15 shadow-2xl p-2 flex flex-col gap-1 z-30">
                  <div className="px-2 py-1 text-[10.5px] text-slate-400">高度图来源</div>
                  <button
                    type="button"
                    onClick={() => {
                      setLayerMenuOpen(false);
                      triggerAiDepth();
                    }}
                    className={`h-8 px-2.5 rounded-lg text-left text-[12px] flex items-center gap-2 cursor-pointer ${
                      draft.dp.src === 2
                        ? 'bg-emerald-500/20 text-emerald-300 font-medium'
                        : 'text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <Sparkles size={13} /> {aiGenerating ? 'AI 生成中…' : 'AI 智能生成高度图'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLayerMenuOpen(false);
                      setDraft((p) => ({
                        ...p,
                        dp: { ...p.dp, gen: 2, src: 3, customMapUrl: null },
                      }));
                    }}
                    className={`h-8 px-2.5 rounded-lg text-left text-[12px] flex items-center gap-2 cursor-pointer ${
                      draft.dp.src === 3
                        ? 'bg-emerald-500/20 text-emerald-300 font-medium'
                        : 'text-slate-200 hover:bg-white/5'
                    }`}
                  >
                    <Layers size={13} /> 原图亮度转灰度
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleExportHeightmap}
              title="导出当前灰度高度图"
              className="w-8 h-8 rounded-lg bg-[#26282e] hover:bg-[#32353d] border border-white/10 grid place-items-center text-slate-300 cursor-pointer"
            >
              <Download size={14} />
            </button>
          </div>
        </section>

        {/* Center Column: 3D Perspective Relief Slab Preview */}
        <section
          className="flex-1 min-w-0 bg-[#141518] relative flex flex-col items-center justify-center overflow-hidden [perspective:1000px] cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            orbitRef.current = { x: e.clientX, y: e.clientY, tilt, pitch };
          }}
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-3 right-4 z-20"
          >
            <button
              type="button"
              onClick={() => setCompareOriginal((v) => !v)}
              className={`h-7.5 px-2.5 rounded-lg border text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                compareOriginal
                  ? 'border-[var(--ac)] bg-[var(--ac)] text-white shadow-sm'
                  : 'border-white/15 bg-[#24262c]/90 text-slate-200 hover:bg-[#2f323a]'
              }`}
            >
              <Columns2 size={13} />
              <span>对比原图</span>
            </button>
          </div>

          {draft.dp.gen === 2 && (
            <div
              className="transition-transform duration-75 relative"
              style={{
                transform: compareOriginal
                  ? 'none'
                  : `rotateX(${pitch}deg) rotateY(${(tilt - 50) * 0.72}deg)`,
                transformStyle: 'preserve-3d',
              }}
            >
              <div className="p-2.5 rounded-2xl bg-gradient-to-br from-slate-200 to-slate-400 shadow-[0_28px_60px_rgba(0,0,0,0.65)] border border-white/40">
                <SplitCompareFrame
                  active={compareOriginal}
                  leftLabel="原图"
                  rightLabel="3D 浮雕"
                  className="rounded-lg overflow-hidden"
                  original={
                    <img
                      src={draft.src}
                      alt="原图"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-fill rounded-lg block"
                    />
                  }
                  effect={
                    <canvas
                      ref={depth3dRef}
                      className="max-w-[340px] max-h-[54vh] rounded-lg block"
                    />
                  }
                />
              </div>
              {/* Simulated 3D thickness edge */}
              {!compareOriginal && (
                <div
                  className="h-3 mx-3 rounded-b-xl bg-gradient-to-b from-slate-400 to-slate-700 opacity-85"
                  style={{
                    height: `${Math.max(6, Math.round(draft.dp.th * 3.5))}px`,
                  }}
                />
              )}
            </div>
          )}

          {/* Bottom-right Viewport Controls (Undo / Redo / Reset / Clear) */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-4 right-4 z-20 flex items-center gap-1.5 bg-[#24262c]/95 border border-white/10 rounded-xl p-1 shadow-xl"
          >
            <button
              type="button"
              disabled={depthUndoStack.length === 0}
              onClick={handleDepthUndo}
              title="撤销画笔"
              className="w-7 h-7 rounded-lg grid place-items-center text-slate-200 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <Undo2 size={14} />
            </button>
            <button
              type="button"
              disabled={depthRedoStack.length === 0}
              onClick={handleDepthRedo}
              title="重做画笔"
              className="w-7 h-7 rounded-lg grid place-items-center text-slate-200 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <Redo2 size={14} />
            </button>
            <div className="w-px h-4 bg-white/10" />
            <button
              type="button"
              onClick={() => {
                setTilt(62);
                setPitch(26);
              }}
              title="重置 3D 视角"
              className="w-7 h-7 rounded-lg grid place-items-center text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw size={13} />
            </button>
            <button
              type="button"
              onClick={() => {
                setDepthUndoStack((s) => [...s.slice(-24), [...draft.dp.dots]]);
                setDraft((p) => ({ ...p, dp: { ...p.dp, dots: [] } }));
              }}
              title="清空画笔绘制"
              className="w-7 h-7 rounded-lg grid place-items-center text-slate-200 hover:bg-white/10 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </section>

        {/* Right Inspector Sidebar (Matches Screenshot 4 emerald sliders & brush controls) */}
        <aside className="w-[292px] shrink-0 bg-[#1e2025] border-l border-white/10 flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5">
            {/* Thickness */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-slate-100">厚度</span>
                <div className="flex items-center gap-1 bg-[#2a2d34] border border-white/10 rounded-lg px-2 py-0.5">
                  <input
                    type="number"
                    min={0.1}
                    max={5}
                    step={0.1}
                    value={draft.dp.th}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        dp: { ...p.dp, th: Math.max(0.1, Math.min(5, +e.target.value || 0.1)) },
                      }))
                    }
                    className="w-11 bg-transparent text-right font-mono-num text-[12px] text-slate-100 focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-400">mm</span>
                </div>
              </div>
              <input
                type="range"
                min={0.1}
                max={5}
                step={0.1}
                value={draft.dp.th}
                onChange={(e) => setDraft((p) => ({ ...p, dp: { ...p.dp, th: +e.target.value } }))}
                className="w-full accent-emerald-500"
              />
            </div>

            <div className="h-px bg-white/10" />

            {/* Heightmap Adjustments */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold text-slate-100">高度图调整</span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      dp: {
                        ...p.dp,
                        brightness: 0,
                        contrast: 0,
                        highlights: 0,
                        shadows: 0,
                        inv: false,
                      },
                    }))
                  }
                  className="text-[11px] text-slate-400 hover:text-emerald-400 cursor-pointer"
                >
                  重置
                </button>
              </div>

              {(
                [
                  ['亮度', 'brightness', dpBrightness, -100, 100, ''],
                  ['对比度', 'contrast', dpContrast, -100, 100, ''],
                  ['亮点', 'highlights', dpHighlights, -100, 100, ''],
                  ['阴影', 'shadows', dpShadows, -100, 100, ''],
                ] as const
              ).map(([label, key, val, min, max, unit]) => (
                <div key={key} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11.5px] text-slate-300">
                    <span>{label}</span>
                    <span className="font-mono-num text-slate-200 bg-[#2a2d34] px-1.5 py-0.5 rounded text-[11px]">
                      {val}
                      {unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={val}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, dp: { ...p.dp, [key]: +e.target.value } }))
                    }
                    className="w-full accent-emerald-500"
                  />
                </div>
              ))}

              <div className="flex items-center justify-between pt-1">
                <span className="text-[12px] text-slate-300">反转</span>
                <ToggleSwitch
                  checked={draft.dp.inv}
                  onChange={(v) => setDraft((p) => ({ ...p, dp: { ...p.dp, inv: v } }))}
                />
              </div>
            </div>

            <div className="h-px bg-white/10" />

            {/* Brush Settings */}
            <div className="flex flex-col gap-3">
              <span className="text-[12.5px] font-semibold text-slate-100">刷头设置</span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#2a2d34]">
                {(
                  [
                    [0, '减淡'],
                    [1, '加深'],
                    [2, '平整'],
                  ] as const
                ).map(([toolVal, lbl]) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, dp: { ...p.dp, tool: toolVal } }))}
                    className={`h-7 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
                      draft.dp.tool === toolVal
                        ? 'bg-[#3b3f4a] text-white shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11.5px] text-slate-300">
                  <span>画笔大小</span>
                  <span className="font-mono-num text-slate-200">{draft.dp.br}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={draft.dp.br}
                  onChange={(e) => setDraft((p) => ({ ...p, dp: { ...p.dp, br: +e.target.value } }))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11.5px] text-slate-300">
                  <span>强度</span>
                  <span className="font-mono-num text-slate-200">{draft.dp.strength}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={draft.dp.strength}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, dp: { ...p.dp, strength: +e.target.value } }))
                  }
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11.5px] text-slate-300">
                  <span>硬度</span>
                  <span className="font-mono-num text-slate-200">{dpHardness}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={dpHardness}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, dp: { ...p.dp, hardness: +e.target.value } }))
                  }
                  className="w-full accent-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Bottom White Primary Action CTA */}
          <div className="p-4 border-t border-white/10">
            <button
              type="button"
              onClick={handleApply}
              className="w-full h-10 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-[13px] shadow-md cursor-pointer transition-colors"
            >
              应用高度图并返回
            </button>
          </div>
        </aside>
      </div>
    );
  }

  // === OTHER EDITORS (Cutout / Lineart / Adjust / Crop) ===
  const meta = {
    cutout: {
      title: '抠图编辑器',
      rightTitle: '抠图结果',
    },
    lineart: {
      title: '提取线稿编辑器',
      rightTitle: '线稿结果',
    },
    adjust: {
      title: '图像调整',
      rightTitle: '调整效果',
    },
    crop: {
      title: '裁剪与造型裁切',
      rightTitle: '裁剪效果',
    },
  }[kind];

  return (
    <div className="absolute inset-0 z-30 bg-[var(--sf)] flex flex-col">
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-[var(--bd)] flex items-center gap-3 shrink-0">
        <b className="text-[14px] font-semibold text-[var(--t1)]">{meta.title}</b>
        <span className="flex-1" />
        {(kind === 'cutout' || kind === 'lineart' || kind === 'adjust') && (
          <button
            type="button"
            onClick={() => setCompareOriginal((v) => !v)}
            className={`h-7.5 px-2.5 rounded-lg border text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              compareOriginal
                ? 'border-[var(--ac)] bg-[var(--ac)] text-white shadow-xs'
                : 'border-[var(--bd2)] bg-[var(--sub)] hover:bg-[var(--hv)] text-[var(--t2)] hover:text-[var(--t1)]'
            }`}
          >
            <Columns2 size={13} />
            <span>对比原图</span>
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Controls */}
        <aside className="w-[300px] shrink-0 border-r border-[var(--bd)] overflow-y-auto p-4 flex flex-col gap-3.5">
          {kind === 'cutout' && (
            <>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--hv)]">
                <button
                  type="button"
                  onClick={() => setCutTool('wand')}
                  className={`h-7 rounded-md text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                    cutTool === 'wand' ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs' : 'text-[var(--t2)]'
                  }`}
                >
                  <Wand2 size={13} /> 魔法棒
                </button>
                <button
                  type="button"
                  onClick={() => setCutTool('brush')}
                  className={`h-7 rounded-md text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                    cutTool === 'brush' ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs' : 'text-[var(--t2)]'
                  }`}
                >
                  <Paintbrush size={13} /> 画笔
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--hv)]">
                <button
                  type="button"
                  onClick={() => setCutRestore(false)}
                  className={`h-7 rounded-md text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                    !cutRestore ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs' : 'text-[var(--t2)]'
                  }`}
                >
                  <Eraser size={13} /> 去除区域
                </button>
                <button
                  type="button"
                  onClick={() => setCutRestore(true)}
                  className={`h-7 rounded-md text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                    cutRestore ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs' : 'text-[var(--t2)]'
                  }`}
                >
                  <RotateCcw size={13} /> 恢复区域
                </button>
              </div>

              {cutTool === 'wand' ? (
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[12px] text-[var(--t2)]">
                    <span>色彩容差</span>
                    <span className="font-mono-num">{wandTol}</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={80}
                    value={wandTol}
                    onChange={(e) => setWandTol(+e.target.value)}
                  />
                  <p className="text-[11px] text-[var(--t3)]">在中间画布上单击任意背景色块，即可按容差去除连通区域。</p>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[12px] text-[var(--t2)]">
                    <span>画笔直径</span>
                    <span className="font-mono-num">{brushSize} px</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={48}
                    value={brushSize}
                    onChange={(e) => setBrushSize(+e.target.value)}
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setDraft((p) => ({ ...p, smartCutout: true }));
                  onToast('AI 已智能识别并扣除四周背景');
                }}
                className="h-9 rounded-lg border border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)] font-medium text-[12px] flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer"
              >
                <Sparkles size={14} /> 一键 AI 抠出主体
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, cutoutInvert: !p.cutoutInvert }))}
                  className="h-8 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] cursor-pointer"
                >
                  反选蒙版
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      smartCutout: false,
                      cutoutSeeds: [],
                      cutoutDots: [],
                      cutoutInvert: false,
                    }))
                  }
                  className="h-8 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] cursor-pointer"
                >
                  重置全部
                </button>
              </div>
            </>
          )}

          {kind === 'lineart' && (
            <>
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[12px] text-[var(--t2)]">
                  <span>边缘检测阈值</span>
                  <span className="font-mono-num">{draft.line.dt}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={draft.line.dt}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, line: { ...p.line, dt: +e.target.value } }))
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[12px] text-[var(--t2)]">
                  <span>线条粗细</span>
                  <span className="font-mono-num">{draft.line.w} px</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={1}
                  value={draft.line.w}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, line: { ...p.line, w: +e.target.value } }))
                  }
                />
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-[12px] text-[var(--t2)]">反相（白线黑底）</span>
                <ToggleSwitch
                  checked={draft.line.inv}
                  onChange={(v) => setDraft((p) => ({ ...p, line: { ...p.line, inv: v } }))}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setDraft((p) => ({ ...p, line: { on: true, dt: 62, w: 2, inv: false } }));
                  onToast('已按最佳阈值一键提取线稿');
                }}
                className="h-9 rounded-lg border border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)] font-medium text-[12px] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles size={14} /> 一键智能提取
              </button>
            </>
          )}

          {kind === 'adjust' && (
            <>
              {(
                [
                  ['亮度', 'br', -50, 50],
                  ['对比度', 'ct', -50, 50],
                  ['饱和度', 'sat', -100, 100],
                ] as const
              ).map(([label, key, min, max]) => (
                <div key={key} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[12px] text-[var(--t2)]">
                    <span>{label}</span>
                    <span className="font-mono-num">{draft.adj[key]}</span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={draft.adj[key]}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, adj: { ...p.adj, [key]: +e.target.value } }))
                    }
                  />
                </div>
              ))}

              <div className="border-t border-[var(--bd)] pt-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[var(--t2)]">灰度模式</span>
                  <ToggleSwitch
                    checked={draft.adj.gray}
                    onChange={(v) => setDraft((p) => ({ ...p, adj: { ...p.adj, gray: v } }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[var(--t2)]">色彩反相</span>
                  <ToggleSwitch
                    checked={draft.adj.inv}
                    onChange={(v) => setDraft((p) => ({ ...p, adj: { ...p.adj, inv: v } }))}
                  />
                </div>
                {dev === 'r' && (
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[var(--t2)]">黑白二值化（雕刻）</span>
                    <ToggleSwitch
                      checked={draft.adj.bin}
                      onChange={(v) => setDraft((p) => ({ ...p, adj: { ...p.adj, bin: v } }))}
                    />
                  </div>
                )}
              </div>

              {dev === 'r' && (
                <div>
                  <div className="text-[11.5px] text-[var(--t3)] mb-1.5">抖动网点算法（激光照片雕刻）</div>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--hv)]">
                    {['无', 'Floyd', '半调'].map((lbl, idx) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            adj: { ...p.adj, dith: idx, gray: idx > 0 ? true : p.adj.gray },
                          }))
                        }
                        className={`h-7 rounded-md text-[12px] font-medium cursor-pointer ${
                          draft.adj.dith === idx ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs' : 'text-[var(--t2)]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDraft((p) => ({
                      ...p,
                      adj: { ...p.adj, br: 6, ct: 18, sat: 12 },
                    }));
                    onToast('已自动优化亮度、对比度与饱和度');
                  }}
                  className="h-8 rounded-lg border border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)] font-medium text-[12px] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Sparkles size={13} /> 自动优化
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      adj: { br: 0, ct: 0, sat: 0, gray: false, inv: false, bin: false, dith: 0 },
                    }))
                  }
                  className="h-8 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] cursor-pointer"
                >
                  重置
                </button>
              </div>
            </>
          )}

          {kind === 'crop' && (
            <>
              <div>
                <div className="text-[11.5px] text-[var(--t3)] mb-1.5">造型裁切</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, crop: { ...p.crop, shape: 'rect' } }))}
                    className={`h-9 rounded-lg border text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                      draft.crop.shape === 'rect'
                        ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]'
                        : 'border-[var(--bd2)] text-[var(--t2)]'
                    }`}
                  >
                    <Square size={14} /> 矩形画面
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        crop: { x: 0.1, y: 0.14, w: 0.8, h: 0.72, shape: 'circle' },
                      }))
                    }
                    className={`h-9 rounded-lg border text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                      draft.crop.shape === 'circle'
                        ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]'
                        : 'border-[var(--bd2)] text-[var(--t2)]'
                    }`}
                  >
                    <Circle size={14} /> 圆形徽章
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[11.5px] text-[var(--t3)] mb-1.5">快捷构图比例</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    ['原图全幅', { x: 0, y: 0, w: 1, h: 1 }],
                    ['居中 1:1', { x: 0.05, y: 0.14, w: 0.9, h: 0.72 }],
                    ['特写主体', { x: 0.14, y: 0.22, w: 0.72, h: 0.62 }],
                  ].map(([lbl, rect]) => (
                    <button
                      key={lbl as string}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          crop: { ...p.crop, ...(rect as { x: number; y: number; w: number; h: number }) },
                        }))
                      }
                      className="h-8 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[11.5px] cursor-pointer"
                    >
                      {lbl as string}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <div className="flex justify-between text-[12px] text-[var(--t2)]">
                  <span>水平偏移 X</span>
                  <span className="font-mono-num">{Math.round(draft.crop.x * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.round((1 - draft.crop.w) * 100)}
                  value={Math.round(draft.crop.x * 100)}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, crop: { ...p.crop, x: +e.target.value / 100 } }))
                  }
                />

                <div className="flex justify-between text-[12px] text-[var(--t2)]">
                  <span>垂直偏移 Y</span>
                  <span className="font-mono-num">{Math.round(draft.crop.y * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.round((1 - draft.crop.h) * 100)}
                  value={Math.round(draft.crop.y * 100)}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, crop: { ...p.crop, y: +e.target.value / 100 } }))
                  }
                />

                <div className="flex justify-between text-[12px] text-[var(--t2)]">
                  <span>裁切宽度</span>
                  <span className="font-mono-num">{Math.round(draft.crop.w * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={Math.round(draft.crop.w * 100)}
                  onChange={(e) => {
                    const nw = +e.target.value / 100;
                    setDraft((p) => ({
                      ...p,
                      crop: { ...p.crop, w: nw, x: Math.min(p.crop.x, 1 - nw) },
                    }));
                  }}
                />

                <div className="flex justify-between text-[12px] text-[var(--t2)]">
                  <span>裁切高度</span>
                  <span className="font-mono-num">{Math.round(draft.crop.h * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={Math.round(draft.crop.h * 100)}
                  onChange={(e) => {
                    const nh = +e.target.value / 100;
                    setDraft((p) => ({
                      ...p,
                      crop: { ...p.crop, h: nh, y: Math.min(p.crop.y, 1 - nh) },
                    }));
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({ ...p, crop: { x: 0, y: 0, w: 1, h: 1, shape: 'rect' } }))
                }
                className="h-8 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] cursor-pointer"
              >
                恢复完整画面
              </button>
            </>
          )}
        </aside>

        {/* Unified Single-Stage Preview for Lineart & Adjust with Draggable Split Compare */}
        {(kind === 'lineart' || kind === 'adjust') && (
          <section className="flex-1 min-w-0 bg-[var(--vp)] p-5 flex flex-col gap-2">
            <div className="flex-1 min-h-0 rounded-xl checker-bg border border-[var(--bd)] flex items-center justify-center p-5 overflow-hidden">
              <SplitCompareFrame
                active={compareOriginal}
                resetKey={kind}
                leftLabel="原图"
                rightLabel={kind === 'lineart' ? '线稿' : '调色效果'}
                className="max-w-full max-h-full rounded-lg overflow-hidden shadow-sm"
                original={
                  <img
                    src={draft.src}
                    alt="原图"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-fill rounded-lg block"
                  />
                }
                effect={
                  <ProcessedArtwork
                    im={draft}
                    layers={[]}
                    options={{ maxDim: 560, forceLineart: kind === 'lineart' }}
                    className="max-w-full max-h-[68vh] rounded-lg block"
                  />
                }
              />
            </div>
          </section>
        )}

        {/* Interactive Edit + Split-Compare Result for Cutout & Crop */}
        {(kind === 'cutout' || kind === 'crop') && (
          <>
            <section className="flex-1 min-w-0 bg-[var(--vp)] p-4 flex flex-col gap-2">
              <div className="text-[11.5px] font-medium text-[var(--t2)]">
                {kind === 'cutout' ? '交互抠图' : '裁切框'}
              </div>
              <div className="flex-1 min-h-0 rounded-xl checker-bg border border-[var(--bd)] flex items-center justify-center p-4 overflow-hidden relative">
                {kind === 'cutout' && (
                  <ProcessedArtwork
                    im={draft}
                    layers={[]}
                    options={{ maxDim: 460, raw: true, ghostCutout: true }}
                    canvasRefExternal={editCanvasRef}
                    className="max-w-full max-h-full rounded-lg shadow-sm cursor-crosshair select-none"
                    onPointerDown={handleCutoutPointerDown}
                    onPointerMove={handleCutoutPointerMove}
                    onPointerUp={() => {
                      paintingRef.current = false;
                    }}
                    onPointerLeave={() => {
                      paintingRef.current = false;
                    }}
                  />
                )}

                {kind === 'crop' && (
                  <div className="relative max-w-full max-h-full flex items-center justify-center">
                    <img
                      src={draft.src}
                      alt="裁剪原图"
                      referrerPolicy="no-referrer"
                      className="max-w-full max-h-[64vh] rounded-lg shadow-sm block select-none"
                    />
                    <div
                      className="absolute border-2 border-[var(--ac)] bg-[var(--ac)]/10 pointer-events-none shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]"
                      style={{
                        left: `${draft.crop.x * 100}%`,
                        top: `${draft.crop.y * 100}%`,
                        width: `${draft.crop.w * 100}%`,
                        height: `${draft.crop.h * 100}%`,
                        borderRadius: draft.crop.shape === 'circle' ? '9999px' : '6px',
                      }}
                    />
                  </div>
                )}
              </div>
            </section>

            <section className="flex-1 min-w-0 bg-[var(--vp)] border-l border-[var(--bd)] p-4 flex flex-col gap-2">
              <div className="text-[11.5px] font-medium text-[var(--t2)]">{meta.rightTitle}</div>
              <div className="flex-1 min-h-0 rounded-xl checker-bg border border-[var(--bd)] flex items-center justify-center p-4 overflow-hidden">
                {kind === 'cutout' ? (
                  <SplitCompareFrame
                    active={compareOriginal}
                    resetKey="cutout"
                    leftLabel="原图"
                    rightLabel="抠图结果"
                    className="max-w-full max-h-full rounded-lg overflow-hidden"
                    original={
                      <img
                        src={draft.src}
                        alt="原图"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-full object-fill rounded-lg block"
                      />
                    }
                    effect={
                      <ProcessedArtwork
                        im={draft}
                        layers={layers}
                        options={{ maxDim: 460 }}
                        className="max-w-full max-h-full rounded-lg block"
                      />
                    }
                  />
                ) : (
                  <ProcessedArtwork
                    im={draft}
                    layers={layers}
                    options={{ maxDim: 460 }}
                    className="max-w-full max-h-full rounded-lg shadow-sm"
                  />
                )}
              </div>
            </section>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-[var(--bd)] flex items-center justify-end gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          className="h-8 px-4 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12px] font-medium hover:bg-[var(--sub)] cursor-pointer"
        >
          取消
        </button>
        <button
          type="button"
          onClick={handleApply}
          className="h-8 px-4 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium hover:opacity-90 cursor-pointer"
        >
          确定并应用
        </button>
      </div>
    </div>
  );
};
