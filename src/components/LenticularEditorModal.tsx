import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Upload,
  Sparkles,
  Play,
  Layers,
  Check,
  Trash2,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  Ruler,
  Lock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LenticularState } from '../types/studio';
import { LENTICULAR_SCENES, SAMPLE_ART_GALLERY } from '../data/studioData';

interface LenticularEditorModalProps {
  open: boolean;
  mode?: 'standard' | 'relief';
  value: LenticularState;
  onChange: (next: LenticularState) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const CARD_SPECS = [
  { label: '明信片 120 × 76 mm', w: 120, h: 76 },
  { label: '标准卡 85.6 × 54 mm', w: 85.6, h: 54 },
  { label: '方形挂件 80 × 80 mm', w: 80, h: 80 },
  { label: 'A6 展板 105 × 148 mm', w: 105, h: 148 },
];

const STANDARD_LPI_PRESETS = [40, 50, 60, 70, 75, 90];
const RELIEF_LPI_PRESETS = [20, 40, 60, 80];

export const LenticularEditorModal: React.FC<LenticularEditorModalProps> = ({
  open,
  mode = 'standard',
  value,
  onChange,
  onClose,
  onToast,
}) => {
  const [reliefSubMode, setReliefSubMode] = useState(mode === 'relief');
  const isRelief = reliefSubMode;
  const [state, setState] = useState<LenticularState>(value);
  const [activeFrameIdx, setActiveFrameIdx] = useState(0);
  const [paramsOpen, setParamsOpen] = useState(false);
  const [cardMode, setCardMode] = useState<'preset' | 'custom'>('preset');
  const [lpiInput, setLpiInput] = useState(String(value.lpi));
  const [testReadbackLpi, setTestReadbackLpi] = useState(value.lpi.toFixed(2));
  const [layersInput, setLayersInput] = useState(String(value.reliefLayers ?? 8));
  const [heightInput, setHeightInput] = useState(String((value.reliefTotalHeight ?? 0.8).toFixed(2)));
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const initRelief = mode === 'relief';
      setReliefSubMode(initRelief);
      setParamsOpen(false);
      setCardMode('preset');
      const initScene = LENTICULAR_SCENES[value.scene] ?? LENTICULAR_SCENES[0];
      const normalized: LenticularState = initRelief
        ? {
            ...value,
            lpi: RELIEF_LPI_PRESETS.includes(value.lpi) ? value.lpi : 20,
            dir: value.dir ?? 0,
            frames: value.frames.slice(0, 2),
            reliefLayers: value.reliefLayers ?? 8,
            reliefTotalHeight: value.reliefTotalHeight ?? 0.8,
            reliefPreviewKind: value.reliefPreviewKind ?? 'color',
          }
        : {
            ...value,
            dir: value.scene === 3 ? value.dir : initScene.defaultDir,
          };
      setState(normalized);
      setActiveFrameIdx(0);
      setLpiInput(normalized.lpi.toFixed(initRelief ? 0 : 2));
      setTestReadbackLpi(normalized.lpi.toFixed(2));
      setLayersInput(String(normalized.reliefLayers ?? 8));
      setHeightInput((normalized.reliefTotalHeight ?? 0.8).toFixed(2));
    }
  }, [open, value, mode]);

  if (!open) return null;

  const scene = LENTICULAR_SCENES[state.scene] ?? LENTICULAR_SCENES[0];
  const maxFrames = isRelief ? 2 : Math.min(20, scene.max);
  const minFrames = isRelief ? 2 : scene.min;

  const patch = (partial: Partial<LenticularState>) => {
    setState((prev) => ({ ...prev, ...partial }));
  };

  // FR-L-04: Validate LPI in [10, 100] with 0.01 precision
  const commitStandardLpi = (raw: string) => {
    const num = Number(raw);
    if (Number.isNaN(num) || num < 10 || num > 100) {
      onToast('LPI 有效范围为 10.00 – 100.00，已拦截超限值');
      setLpiInput(state.lpi.toFixed(2));
      return;
    }
    const rounded = Math.round(num * 100) / 100;
    patch({ lpi: rounded, gen: state.gen === 2 ? 0 : state.gen });
    setLpiInput(rounded.toFixed(2));
    setTestReadbackLpi(rounded.toFixed(2));
  };

  // FR-R-03: Validate relief layers [6, 11] and total height [0.6, 1.0]
  const commitReliefLayers = (raw: string) => {
    const num = Math.round(Number(raw));
    if (Number.isNaN(num) || num < 6 || num > 11) {
      onToast('浮雕层数仅支持 6 – 11 层，已拦截超限值');
      setLayersInput(String(state.reliefLayers ?? 8));
      return;
    }
    patch({ reliefLayers: num, reliefMapReady: state.reliefMapReady ? true : false });
    setLayersInput(String(num));
  };

  const commitReliefHeight = (raw: string) => {
    const num = Number(raw);
    if (Number.isNaN(num) || num < 0.6 || num > 1.0) {
      onToast('浮雕总高度仅支持 0.60 – 1.00 mm，已拦截超限值');
      setHeightInput((state.reliefTotalHeight ?? 0.8).toFixed(2));
      return;
    }
    const rounded = Math.round(num * 100) / 100;
    patch({ reliefTotalHeight: rounded, reliefMapReady: state.reliefMapReady ? true : false });
    setHeightInput(rounded.toFixed(2));
  };

  const handleUploadFrames = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remaining = maxFrames - state.frames.length;
    if (remaining <= 0) {
      onToast(
        isRelief
          ? '浮雕光栅当前最多支持 2 帧翻转，请先移除旧帧'
          : `当前场景「${scene.name}」最多支持 ${maxFrames} 帧，已拦截超限导入`
      );
      e.target.value = '';
      return;
    }

    const chosen = Array.from(files).slice(0, remaining);
    if (files.length > remaining) {
      onToast(`超出帧数上限（最多 ${maxFrames} 帧），仅导入前 ${remaining} 张`);
    }

    const nextFrames = [...state.frames];
    let loaded = 0;
    chosen.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          nextFrames.push({
            id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            url: reader.result,
            label: file.name.replace(/\.[^.]+$/, ''),
          });
        }
        loaded += 1;
        if (loaded === chosen.length) {
          patch({ frames: nextFrames, gen: 0, reliefMapReady: false });
          onToast(`已导入 ${chosen.length} 张光栅帧`);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleAddSampleFrame = () => {
    if (state.frames.length >= maxFrames) {
      onToast(
        isRelief
          ? '浮雕光栅默认支持 2 帧翻转，已达帧数上限'
          : `当前场景「${scene.name}」最多支持 ${maxFrames} 帧`
      );
      return;
    }
    const sample = SAMPLE_ART_GALLERY[state.frames.length % SAMPLE_ART_GALLERY.length];
    patch({
      frames: [
        ...state.frames,
        {
          id: `f-${Date.now()}`,
          url: sample.url,
          label: `帧 ${state.frames.length + 1} · ${sample.name}`,
        },
      ],
      gen: 0,
      reliefMapReady: false,
    });
  };

  const handleMoveFrame = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= state.frames.length) return;
    const next = [...state.frames];
    [next[idx], next[target]] = [next[target], next[idx]];
    patch({ frames: next, gen: 0, reliefMapReady: false });
    setActiveFrameIdx(target);
  };

  const handleRemoveFrame = (id: string) => {
    const next = state.frames.filter((f) => f.id !== id);
    patch({ frames: next, gen: 0, reliefMapReady: false });
    setActiveFrameIdx(Math.max(0, Math.min(activeFrameIdx, next.length - 1)));
  };

  // FR-L-05: LPI Test Chart & Readback
  const handlePrintTestChart = () => {
    patch({ testChartPrinted: true });
    onToast(`已下发 LPI 标定测试图（中心 ${state.lpi.toFixed(2)} LPI），观察全黑/全白条纹后回填`);
  };

  const handleApplyReadbackLpi = () => {
    commitStandardLpi(testReadbackLpi);
    onToast(`已回填实测 LPI：${Number(testReadbackLpi).toFixed(2)}`);
  };

  // FR-L-06: 0.5mm parallel calibration lines
  const handlePrintCalibrationLines = () => {
    patch({ parallelCalibrated: true });
    onToast('已打印两条 0.5 mm 平行标定白线，请紧贴光栅片边缘对齐固定');
  };

  const handleGenerateInterlace = () => {
    if (state.dir === null) {
      onToast('请先选择翻转方向（左右或上下）');
      return;
    }
    if (state.frames.length < minFrames) {
      onToast(`至少需要 ${minFrames} 帧图片`);
      return;
    }
    if (state.frames.length > maxFrames) {
      onToast(`当前最多支持 ${maxFrames} 帧，请先删减多余帧`);
      return;
    }
    patch({ gen: 1 });
    window.setTimeout(() => {
      setState((prev) => ({
        ...prev,
        gen: 2,
        tab: 'prev',
        reliefMapReady: isRelief ? true : prev.reliefMapReady,
      }));
      onToast(
        isRelief
          ? `已成对生成交错彩色图 + ${state.reliefLayers ?? 8} 层棱镜深度图（${state.lpi} LPI）`
          : `已完成 ${state.frames.length} 帧交错合成（${state.lpi.toFixed(2)} LPI，自动镜像并锁定 100% 尺寸）`
      );
    }, 600);
  };

  const handleApplyAndClose = () => {
    onChange(state);
    onClose();
    onToast(
      isRelief
        ? '浮雕光栅彩色图与深度图已同步至画布'
        : '光栅交错图已回填至画布（背印镜像已开启，尺寸锁定 100%）'
    );
  };

  const currentFrameIndex =
    state.tab === 'prev' && state.frames.length > 0
      ? Math.min(
          state.frames.length - 1,
          Math.floor((state.view / 100) * state.frames.length)
        )
      : Math.min(activeFrameIdx, Math.max(0, state.frames.length - 1));

  const currentFrame = state.frames[currentFrameIndex] ?? state.frames[0];
  const tiltDeg = ((state.view - 50) / 50) * 18;
  const reliefLayers = state.reliefLayers ?? 8;
  const reliefTotalHeight = state.reliefTotalHeight ?? 0.8;
  const singleLayerHeight = (reliefTotalHeight / Math.max(1, reliefLayers)).toFixed(3);
  const showingDepth = isRelief && state.reliefPreviewKind === 'depth';

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-[1100px] h-[min(86vh,740px)] bg-[var(--sf)] border border-[var(--bd2)] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="h-[50px] px-4 border-b border-[var(--bd)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[var(--acs)] text-[var(--ac)] grid place-items-center">
              <Layers size={15} />
            </div>
            <div className="font-semibold text-[13.5px] text-[var(--t1)]">
              {isRelief ? '浮雕光栅生成器' : '光栅图编辑器'}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex p-0.5 rounded-lg bg-[var(--hv)] border border-[var(--bd)]">
              <button
                type="button"
                onClick={() => patch({ tab: 'edit' })}
                className={`h-7 px-3 rounded-md text-[12px] font-medium cursor-pointer transition-colors ${
                  state.tab === 'edit'
                    ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                    : 'text-[var(--t2)]'
                }`}
              >
                编辑与参数
              </button>
              <button
                type="button"
                onClick={() => patch({ tab: 'prev' })}
                className={`h-7 px-3 rounded-md text-[12px] font-medium cursor-pointer transition-colors flex items-center gap-1 ${
                  state.tab === 'prev'
                    ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                    : 'text-[var(--t2)]'
                }`}
              >
                <Play size={11} /> 效果预览
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex">
          {/* Left: Scene Cards + Frame List (0/20) */}
          <div className="w-[262px] border-r border-[var(--bd)] bg-[var(--sub)] flex flex-col shrink-0">
            <div className="p-3 border-b border-[var(--bd)] flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--t2)]">场景玩法</span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--t2)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={reliefSubMode}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setReliefSubMode(next);
                      patch({
                        gen: 0,
                        reliefMapReady: false,
                        frames: next ? state.frames.slice(0, 2) : state.frames,
                      });
                    }}
                    className="accent-[var(--ac)]"
                  />
                  <span className="font-medium text-[var(--t1)]">浮雕光栅</span>
                </label>
              </div>
              {!isRelief && (
                <div className="grid grid-cols-2 gap-1.5">
                  {LENTICULAR_SCENES.map((s, idx) => {
                    const active = state.scene === idx;
                    return (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => {
                          const clampedFrames = state.frames.slice(0, s.max);
                          patch({
                            scene: idx,
                            dir: s.defaultDir,
                            frames: clampedFrames,
                            gen: 0,
                          });
                        }}
                        className={`px-2 py-1.5 rounded-lg border text-left text-[11.5px] cursor-pointer transition-colors ${
                          active
                            ? 'border-[var(--ac)] bg-[var(--acs)]/70 text-[var(--ac)] font-semibold'
                            : 'border-[var(--bd)] bg-[var(--sf)] text-[var(--t1)] hover:border-[var(--bd2)]'
                        }`}
                      >
                        <div className="truncate">{s.name}</div>
                        <div className="text-[10px] opacity-70 font-normal">
                          {s.defaultDir === 1
                            ? '默认上下'
                            : s.defaultDir === 0
                            ? '默认左右'
                            : '自选方向'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-3 pt-3 pb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--t2)]">
                图片帧（{state.frames.length}/{isRelief ? 2 : 20}）
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleAddSampleFrame}
                  className="h-6 px-2 rounded-md border border-[var(--ac)]/45 bg-[var(--acs)]/40 hover:border-[var(--ac)] text-[var(--ac)] text-[11px] font-medium cursor-pointer"
                >
                  + AI / 案例图
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="h-6 px-2 rounded-md border border-[var(--bd2)] bg-[var(--sf)] hover:border-[var(--ac)] hover:text-[var(--ac)] text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload size={11} /> 导入
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleUploadFrames}
              />
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-3 flex flex-col gap-1.5">
              {state.frames.length === 0 && (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleAddSampleFrame}
                    className="rounded-lg border border-[var(--ac)]/55 bg-[var(--acs)]/30 hover:bg-[var(--acs)]/50 px-3 py-4 flex flex-col items-center justify-center gap-1 text-center cursor-pointer transition-colors"
                  >
                    <Sparkles size={17} className="text-[var(--ac)]" />
                    <span className="text-[11.5px] font-semibold text-[var(--t1)]">
                      AI 生图 / 载入案例帧
                    </span>
                    <span className="text-[10px] text-[var(--t3)]">
                      点击快速添加光栅示例画面
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-lg border border-dashed border-[var(--bd2)] bg-[var(--sf)] hover:border-[var(--ac)] px-3 py-3 flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[var(--t2)] hover:text-[var(--ac)] cursor-pointer transition-colors"
                  >
                    <Upload size={13} />
                    <span>或上传本地图片（至少 {minFrames} 张）</span>
                  </button>
                </div>
              )}
              {state.frames.map((frame, idx) => {
                const active = idx === activeFrameIdx;
                return (
                  <div
                    key={frame.id}
                    onClick={() => setActiveFrameIdx(idx)}
                    className={`p-1.5 rounded-lg border flex items-center gap-2 cursor-pointer transition-all group ${
                      active
                        ? 'border-[var(--ac)] bg-[var(--sf)] shadow-xs'
                        : 'border-[var(--bd)] bg-[var(--sf)] hover:border-[var(--bd2)]'
                    }`}
                  >
                    <img
                      src={frame.url}
                      alt={frame.label}
                      className="w-10 h-10 rounded object-cover shrink-0 border border-[var(--bd)]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11.5px] font-medium text-[var(--t1)] truncate">
                        {frame.label}
                      </div>
                      <div className="text-[10px] text-[var(--t3)] font-mono-num">
                        第 {idx + 1} 帧
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        title="上移"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveFrame(idx, -1);
                        }}
                        className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowLeft size={11} />
                      </button>
                      <button
                        type="button"
                        title="下移"
                        disabled={idx === state.frames.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveFrame(idx, 1);
                        }}
                        className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowRight size={11} />
                      </button>
                      <button
                        type="button"
                        title="删除"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveFrame(frame.id);
                        }}
                        className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Center Viewport */}
          <div className="flex-1 bg-[var(--bg)] flex flex-col items-center justify-center p-6 relative overflow-hidden">
            {/* Top Mode Indicator / Relief Color-Depth Toggle */}
            <div className="absolute top-3 left-4 right-4 flex items-center justify-between text-[11px] text-[var(--t2)]">
              <span className="inline-flex items-center gap-1.5">
                {isRelief ? (
                  <span>
                    {state.reliefMapReady ? '成对彩图与深度图已就绪' : '待生成彩色图与深度图'}
                  </span>
                ) : (
                  <>
                    <Lock size={11} className="text-[var(--t3)]" />
                    <span>棱线面观看预览 · 打印自动水平镜像（锁定 100% 尺寸）</span>
                  </>
                )}
              </span>

              {isRelief && (
                <div className="inline-flex p-0.5 rounded-lg bg-[var(--hv)] border border-[var(--bd)]">
                  {(
                    [
                      ['color', '彩色图'],
                      ['depth', '深度图'],
                    ] as const
                  ).map(([kind, lbl]) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => patch({ reliefPreviewKind: kind })}
                      className={`h-6 px-2.5 rounded-md text-[11px] font-medium cursor-pointer ${
                        (state.reliefPreviewKind ?? 'color') === kind
                          ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                          : 'text-[var(--t2)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div
              className="relative rounded-xl overflow-hidden shadow-xl border border-[var(--bd2)] bg-white transition-transform duration-150"
              style={{
                width: 340,
                height: Math.round((340 * state.h) / Math.max(1, state.w)),
                maxHeight: 380,
                transform:
                  state.tab === 'prev'
                    ? state.dir === 1
                      ? `perspective(800px) rotateX(${tiltDeg}deg)`
                      : `perspective(800px) rotateY(${tiltDeg}deg)`
                    : 'none',
              }}
            >
              {currentFrame ? (
                <img
                  src={currentFrame.url}
                  alt={currentFrame.label}
                  className="w-full h-full object-cover"
                  style={
                    showingDepth
                      ? { filter: 'grayscale(1) contrast(1.45) brightness(0.95)' }
                      : undefined
                  }
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2.5 p-6 text-center bg-[var(--sub)]/60">
                  <Upload size={26} className="text-[var(--ac)]" />
                  <div className="text-[13px] font-semibold text-[var(--t1)]">
                    请先上传图片帧后再编辑光栅图
                  </div>
                  <div className="text-[11.5px] text-[var(--t3)] leading-relaxed">
                    当前场景需上传至少 {minFrames} 张图片（最多 {maxFrames} 张），支持多选导入。
                  </div>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="h-8 px-3.5 rounded-lg bg-[var(--ac)] text-white text-[12px] font-medium hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload size={13} />
                    <span>选择本地图片</span>
                  </button>
                </div>
              )}

              {/* Prism / Lenticular Stripe Overlay */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  opacity: showingDepth ? 0.72 : state.gen === 2 ? 0.34 : 0.16,
                  backgroundImage:
                    state.dir === 1
                      ? showingDepth
                        ? 'repeating-linear-gradient(0deg, #000 0px, #fff 4px, #000 8px)'
                        : 'repeating-linear-gradient(0deg, rgba(255,255,255,0.45) 0px, rgba(0,0,0,0.22) 2px, transparent 5px)'
                      : showingDepth
                      ? 'repeating-linear-gradient(90deg, #000 0px, #fff 4px, #000 8px)'
                      : 'repeating-linear-gradient(90deg, rgba(255,255,255,0.45) 0px, rgba(0,0,0,0.22) 2px, transparent 5px)',
                }}
              />

              {/* Specular Glint on Preview */}
              {state.tab === 'prev' && !showingDepth && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(${state.dir === 1 ? 0 : 105}deg, transparent ${
                      state.view - 16
                    }%, rgba(255,255,255,0.42) ${state.view}%, transparent ${state.view + 16}%)`,
                  }}
                />
              )}

              {state.gen === 1 && (
                <div className="absolute inset-0 bg-black/55 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-2">
                  <Sparkles size={20} className="animate-pulse" />
                  <div className="text-[12px] font-medium">
                    {isRelief ? '正在生成彩色图与棱镜深度图…' : '正在生成光栅交错图…'}
                  </div>
                </div>
              )}
            </div>

            {state.tab === 'prev' && (
              <div className="mt-5 w-[340px] flex items-center gap-3">
                <span className="text-[11px] text-[var(--t2)] shrink-0">视角</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={state.view}
                  onChange={(e) => patch({ view: +e.target.value })}
                  className="flex-1"
                />
                <span className="text-[11px] font-mono-num text-[var(--t2)] w-12 text-right">
                  {Math.round(tiltDeg)}°
                </span>
              </div>
            )}
          </div>

          {/* Right: Parameters Panel */}
          <div className="w-[292px] border-l border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-3.5 overflow-y-auto shrink-0">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--t1)]">
              <SlidersHorizontal size={13} className="text-[var(--t3)]" />
              {isRelief ? '浮雕光栅参数' : '光栅规格与标定'}
            </div>

            {/* Direction */}
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span className="text-[var(--t2)]">翻转方向</span>
              <div className="inline-flex p-0.5 rounded-lg bg-[var(--hv)]">
                {[
                  { id: 0, label: '左右（竖纹）' },
                  { id: 1, label: '上下（横纹）' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => patch({ dir: d.id, gen: 0 })}
                    className={`h-6 px-2.5 rounded-md text-[11px] font-medium cursor-pointer ${
                      state.dir === d.id
                        ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                        : 'text-[var(--t2)]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
            {state.dir === null && (
              <div className="text-[11px] text-amber-700 dark:text-amber-300 -mt-2">
                自由创作模式请先手动选择左右或上下方向
              </div>
            )}

            {/* Collapsible 光栅参数 (collapsed by default per §6.1) */}
            <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)]/50 overflow-hidden">
              <button
                type="button"
                onClick={() => setParamsOpen((v) => !v)}
                className="w-full px-3 py-2 flex items-center justify-between text-[12px] font-medium text-[var(--t1)] hover:bg-[var(--sub)] cursor-pointer"
              >
                <span>光栅参数</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--t3)] font-mono-num">
                  <span>{cardMode === 'preset' ? CARD_SPECS[state.card]?.label.split(' ')[0] : `${state.lpi} LPI`}</span>
                  {paramsOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </span>
              </button>

              {paramsOpen && (
                <div className="px-3 pb-3 pt-2 border-t border-[var(--bd)] flex flex-col gap-3">
                  {/* Card Type: Preset vs Custom */}
                  {!isRelief && (
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="text-[var(--t2)]">光栅卡类型</span>
                      <div className="inline-flex p-0.5 rounded-lg bg-[var(--hv)]">
                        {(
                          [
                            ['preset', '预设卡片'],
                            ['custom', '自定义'],
                          ] as const
                        ).map(([cm, lbl]) => (
                          <button
                            key={cm}
                            type="button"
                            onClick={() => setCardMode(cm)}
                            className={`h-6 px-2 rounded-md text-[11px] font-medium cursor-pointer ${
                              cardMode === cm
                                ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                                : 'text-[var(--t2)]'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Size */}
                  <div>
                    <div className="text-[11.5px] text-[var(--t2)] mb-1">成品尺寸 (mm)</div>
                    {!isRelief && cardMode === 'preset' && (
                      <select
                        value={state.card}
                        onChange={(e) => {
                          const idx = +e.target.value;
                          const spec = CARD_SPECS[idx];
                          patch({ card: idx, w: spec.w, h: spec.h, gen: 0 });
                        }}
                        className="w-full h-8 px-2.5 mb-2 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12px] text-[var(--t1)]"
                      >
                        {CARD_SPECS.map((s, idx) => (
                          <option key={s.label} value={idx}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="h-8 px-2 rounded-lg border border-[var(--bd)] bg-[var(--sf)] flex items-center justify-between text-[11.5px]">
                        <span className="text-[var(--t3)]">宽</span>
                        <input
                          type="number"
                          min={20}
                          max={400}
                          step={0.1}
                          value={state.w}
                          onChange={(e) => patch({ w: Math.max(20, +e.target.value || 80), gen: 0 })}
                          className="w-16 bg-transparent text-right font-mono-num text-[var(--t1)] focus:outline-none"
                        />
                      </label>
                      <label className="h-8 px-2 rounded-lg border border-[var(--bd)] bg-[var(--sf)] flex items-center justify-between text-[11.5px]">
                        <span className="text-[var(--t3)]">高</span>
                        <input
                          type="number"
                          min={20}
                          max={400}
                          step={0.1}
                          value={state.h}
                          onChange={(e) => patch({ h: Math.max(20, +e.target.value || 80), gen: 0 })}
                          className="w-16 bg-transparent text-right font-mono-num text-[var(--t1)] focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>

                  {/* LPI Control: shown in Relief mode OR when Custom card is selected */}
                  {isRelief ? (
                    <>
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="text-[var(--t2)]">线数 (LPI)</span>
                        <select
                          value={state.lpi}
                          onChange={(e) => patch({ lpi: +e.target.value, gen: 0 })}
                          className="h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12px] font-mono-num text-[var(--t1)]"
                        >
                          {RELIEF_LPI_PRESETS.map((v) => (
                            <option key={v} value={v}>
                              {v} LPI
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="text-[var(--t2)]">浮雕层数 (6–11)</span>
                        <input
                          type="number"
                          min={6}
                          max={11}
                          step={1}
                          value={layersInput}
                          onChange={(e) => setLayersInput(e.target.value)}
                          onBlur={() => commitReliefLayers(layersInput)}
                          onKeyDown={(e) => e.key === 'Enter' && commitReliefLayers(layersInput)}
                          className="w-20 h-8 px-2 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-right font-mono-num text-[12px] text-[var(--t1)] focus:outline-none focus:border-[var(--ac)]"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="text-[var(--t2)]">总高度 (0.6–1.0 mm)</span>
                        <input
                          type="number"
                          min={0.6}
                          max={1.0}
                          step={0.05}
                          value={heightInput}
                          onChange={(e) => setHeightInput(e.target.value)}
                          onBlur={() => commitReliefHeight(heightInput)}
                          onKeyDown={(e) => e.key === 'Enter' && commitReliefHeight(heightInput)}
                          className="w-20 h-8 px-2 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-right font-mono-num text-[12px] text-[var(--t1)] focus:outline-none focus:border-[var(--ac)]"
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11.5px] py-1.5 px-2.5 rounded-lg bg-[var(--sf)] border border-[var(--bd)]">
                        <span className="text-[var(--t2)]">自动计算单层高度</span>
                        <span className="font-mono-num font-semibold text-[var(--t1)]">
                          {singleLayerHeight} mm/层
                        </span>
                      </div>
                    </>
                  ) : cardMode === 'custom' ? (
                    <>
                      <div>
                        <div className="flex items-center justify-between text-[11.5px] text-[var(--t2)] mb-1">
                          <span>线数 LPI（仅自定义卡片可调）</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={10}
                            max={100}
                            step={0.01}
                            value={lpiInput}
                            onChange={(e) => setLpiInput(e.target.value)}
                            onBlur={() => commitStandardLpi(lpiInput)}
                            onKeyDown={(e) => e.key === 'Enter' && commitStandardLpi(lpiInput)}
                            className="flex-1 h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] font-mono-num text-[12px] text-[var(--t1)] focus:outline-none focus:border-[var(--ac)]"
                          />
                          <select
                            value={STANDARD_LPI_PRESETS.includes(state.lpi) ? state.lpi : ''}
                            onChange={(e) => {
                              if (!e.target.value) return;
                              commitStandardLpi(e.target.value);
                            }}
                            className="h-8 px-2 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[11.5px] text-[var(--t2)]"
                          >
                            <option value="">常用</option>
                            {STANDARD_LPI_PRESETS.map((v) => (
                              <option key={v} value={v}>
                                {v} LPI
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[var(--bd)] flex flex-col gap-2">
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className="text-[var(--t2)] font-medium">LPI 测试图校准</span>
                          <button
                            type="button"
                            onClick={handlePrintTestChart}
                            className="text-[11px] text-[var(--ac)] hover:underline cursor-pointer"
                          >
                            {state.testChartPrinted ? '重新打印测试图' : '打印测试图'}
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step={0.01}
                            min={10}
                            max={100}
                            value={testReadbackLpi}
                            onChange={(e) => setTestReadbackLpi(e.target.value)}
                            placeholder="实测 LPI"
                            className="flex-1 h-7 px-2 rounded-md border border-[var(--bd)] bg-[var(--sf)] font-mono-num text-[11.5px] text-[var(--t1)] focus:outline-none focus:border-[var(--ac)]"
                          />
                          <button
                            type="button"
                            onClick={handleApplyReadbackLpi}
                            className="h-7 px-2.5 rounded-md border border-[var(--bd2)] bg-[var(--sf)] hover:border-[var(--ac)] hover:text-[var(--ac)] text-[11px] font-medium cursor-pointer"
                          >
                            回填
                          </button>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[var(--bd)] flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="text-[var(--t2)] flex items-center gap-1">
                          <Ruler size={12} className="text-[var(--t3)]" />
                          <span>0.5mm 平行白线</span>
                        </span>
                        <button
                          type="button"
                          onClick={handlePrintCalibrationLines}
                          className={`h-7 px-2.5 rounded-md border text-[11px] font-medium cursor-pointer ${
                            state.parallelCalibrated
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700'
                              : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t1)] hover:border-[var(--ac)]'
                          }`}
                        >
                          {state.parallelCalibrated ? '已标定' : '打印标定线'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] text-[var(--t3)]">
                      已自动匹配官方预设光栅卡规格；如需自行调整 LPI，请切换为「自定义」。
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-auto pt-3 border-t border-[var(--bd)] flex flex-col gap-2">
              <button
                type="button"
                onClick={handleGenerateInterlace}
                disabled={state.gen === 1 || state.frames.length < minFrames}
                className="h-9 rounded-lg border border-[var(--bd2)] bg-[var(--sub)] hover:border-[var(--ac)] hover:text-[var(--ac)] text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Sparkles size={13} />
                {state.frames.length < minFrames
                  ? `请先上传至少 ${minFrames} 张图片（当前 ${state.frames.length} 张）`
                  : isRelief
                  ? state.reliefMapReady
                    ? '重新生成复合图与深度图'
                    : '生成复合图（含浮雕深度图）'
                  : state.gen === 2
                  ? '重新生成复合图'
                  : '生成复合图'}
              </button>

              <button
                type="button"
                disabled={state.frames.length < minFrames}
                onClick={handleApplyAndClose}
                className="h-9 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Check size={13} /> 应用到画布
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
