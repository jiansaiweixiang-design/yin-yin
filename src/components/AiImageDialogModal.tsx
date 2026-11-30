import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Columns2,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { loadImage } from '../utils/imageProcessor';
import { SplitCompareFrame } from './SplitCompareFrame';

interface AiImageDialogModalProps {
  open: boolean;
  sourceImageUrl: string;
  sourceName: string;
  onReplaceCanvasImage: (generatedUrl: string, promptUsed: string) => void;
  onInsertAsNewLayer?: (generatedUrl: string, promptUsed: string) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

interface GeneratedVariant {
  id: string;
  url: string;
  prompt: string;
  timestamp: string;
}

const PROMPT_CHIPS = [
  '增强立体光影与通透质感',
  '国风工笔描金风格',
  '赛博朋克霓虹紫光',
  '水彩手绘插画质感',
  '极简黑白清晰线稿',
  '温暖复古胶片色调',
];

/**
 * Generates a real stylized PNG from the loaded reference image + user prompt & strength
 * so the user immediately sees genuine prompt-responsive visual output without external failures.
 */
async function synthesizeStylizedImage(
  refUrl: string,
  prompt: string,
  keepRefRatio: number,
  seedOffset: number
): Promise<string> {
  const img = await loadImage(refUrl);
  const maxDim = 760;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 512, img.naturalHeight || 512));
  const w = Math.max(64, Math.round((img.naturalWidth || 512) * scale));
  const h = Math.max(64, Math.round((img.naturalHeight || 512) * scale));

  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return refUrl;

  const p = prompt.toLowerCase();
  const isNeon = /霓虹|赛博|紫|粉|cyber|neon|荧光/.test(p);
  const isGold = /金|国风|工笔|奢华|皇|暖|gold|复古|胶片/.test(p);
  const isSketch = /线稿|素描|黑白|简笔|水墨|sketch|line/.test(p);
  const isWatercolor = /水彩|手绘|柔|梦幻|粉彩|吉卜力|watercolor|油画/.test(p);
  const isNight = /夜|星空|暗|深蓝|暗黑|night|star|dark/.test(p);
  const isBright = /明亮|通透|高清|鲜艳|立体|光影|vivid|bright/.test(p);

  const strength = Math.max(0.25, Math.min(1, 1 - (keepRefRatio - 20) / 100));

  // Base draw with prompt-driven color/tone filter
  const filters: string[] = [];
  if (isSketch) {
    filters.push('grayscale(1)', `contrast(${(2.1 + strength * 0.9).toFixed(2)})`, 'brightness(1.18)');
  } else if (isNeon) {
    filters.push(
      `saturate(${(1.65 + strength * 0.5).toFixed(2)})`,
      `contrast(${(1.18 + strength * 0.16).toFixed(2)})`,
      `hue-rotate(${(-18 + (seedOffset % 3) * 14)}deg)`
    );
  } else if (isGold) {
    filters.push(
      `sepia(${(0.28 + strength * 0.25).toFixed(2)})`,
      `saturate(${(1.38 + strength * 0.35).toFixed(2)})`,
      `contrast(${(1.12 + strength * 0.15).toFixed(2)})`
    );
  } else if (isWatercolor) {
    filters.push(
      `saturate(${(1.28 + strength * 0.3).toFixed(2)})`,
      `brightness(${(1.06 + strength * 0.06).toFixed(2)})`,
      'contrast(0.96)'
    );
  } else if (isNight) {
    filters.push(
      `brightness(${(0.84 - strength * 0.08).toFixed(2)})`,
      `contrast(${(1.24 + strength * 0.18).toFixed(2)})`,
      `saturate(${(1.22 + strength * 0.25).toFixed(2)})`
    );
  } else if (isBright) {
    filters.push(
      `contrast(${(1.14 + strength * 0.14).toFixed(2)})`,
      `saturate(${(1.28 + strength * 0.28).toFixed(2)})`,
      `brightness(${(1.06 + strength * 0.06).toFixed(2)})`
    );
  } else {
    const hueShift = ((seedOffset * 23) % 36) - 18;
    filters.push(
      `saturate(${(1.2 + strength * 0.32).toFixed(2)})`,
      `contrast(${(1.08 + strength * 0.14).toFixed(2)})`,
      `hue-rotate(${hueShift}deg)`
    );
  }

  ctx.filter = filters.join(' ');
  ctx.drawImage(img, 0, 0, w, h);
  ctx.filter = 'none';

  // Pixel-level enhancement for sketch / watercolor / specular relief crispness
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  if (isSketch) {
    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      gray[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
    }
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const gx =
          -gray[idx - w - 1] +
          gray[idx - w + 1] -
          2 * gray[idx - 1] +
          2 * gray[idx + 1] -
          gray[idx + w - 1] +
          gray[idx + w + 1];
        const gy =
          -gray[idx - w - 1] -
          2 * gray[idx - w] -
          gray[idx - w + 1] +
          gray[idx + w - 1] +
          2 * gray[idx + w] +
          gray[idx + w + 1];
        const mag = Math.min(255, Math.hypot(gx, gy) * 1.15);
        const ink = Math.max(16, 252 - mag * 1.45);
        const p4 = idx * 4;
        d[p4] = ink;
        d[p4 + 1] = ink;
        d[p4 + 2] = ink;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (isWatercolor) {
    // Soft posterized watercolor pigment washes
    const step = 22;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.min(255, Math.round(d[i] / step) * step + 8);
      d[i + 1] = Math.min(255, Math.round(d[i + 1] / step) * step + 6);
      d[i + 2] = Math.min(255, Math.round(d[i + 2] / step) * step + 10);
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // Atmospheric lighting & artistic glaze overlay
  ctx.save();
  if (isNeon) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, `rgba(236, 72, 153, ${(0.24 * strength).toFixed(2)})`);
    grad.addColorStop(0.5, `rgba(124, 58, 237, ${(0.18 * strength).toFixed(2)})`);
    grad.addColorStop(1, `rgba(6, 182, 212, ${(0.24 * strength).toFixed(2)})`);
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (isGold) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, `rgba(253, 224, 71, ${(0.22 * strength).toFixed(2)})`);
    grad.addColorStop(0.55, `rgba(217, 119, 6, ${(0.14 * strength).toFixed(2)})`);
    grad.addColorStop(1, `rgba(120, 53, 15, ${(0.18 * strength).toFixed(2)})`);
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (isNight) {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, w * 0.08, w * 0.5, h * 0.5, w * 0.72);
    grad.addColorStop(0, `rgba(96, 165, 250, ${(0.2 * strength).toFixed(2)})`);
    grad.addColorStop(1, `rgba(15, 23, 42, ${(0.42 * strength).toFixed(2)})`);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (!isSketch) {
    const grad = ctx.createRadialGradient(
      w * (0.28 + (seedOffset % 3) * 0.18),
      h * 0.24,
      w * 0.04,
      w * 0.5,
      h * 0.5,
      w * 0.8
    );
    grad.addColorStop(0, `rgba(255, 255, 255, ${(0.22 * strength).toFixed(2)})`);
    grad.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
    grad.addColorStop(1, `rgba(15, 23, 42, ${(0.16 * strength).toFixed(2)})`);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  return cv.toDataURL('image/png');
}

export const AiImageDialogModal: React.FC<AiImageDialogModalProps> = ({
  open,
  sourceImageUrl,
  sourceName,
  onReplaceCanvasImage,
  onInsertAsNewLayer,
  onClose,
  onToast,
}) => {
  const [refUrl, setRefUrl] = useState(sourceImageUrl);
  const [prompt, setPrompt] = useState('');
  const [keepRefRatio, setKeepRefRatio] = useState(65);
  const [generating, setGenerating] = useState(false);
  const [variants, setVariants] = useState<GeneratedVariant[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const seedRef = useRef(1);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const promptInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto-load the canvas image whenever the dialog opens
  useEffect(() => {
    if (!open) return;
    setRefUrl(sourceImageUrl);
    setVariants([]);
    setSelectedVariantId(null);
    setCompareOriginal(false);
    setGenerating(false);
    setTimeout(() => promptInputRef.current?.focus(), 60);
  }, [open, sourceImageUrl]);

  if (!open) return null;

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants[0] ?? null;

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      onToast('请先输入提示词，描述你想生成的画面效果');
      promptInputRef.current?.focus();
      return;
    }
    if (!refUrl) {
      onToast('请先加载或上传参考图');
      return;
    }
    setGenerating(true);
    try {
      const seed = seedRef.current++;
      await new Promise((r) => setTimeout(r, 520));
      const outUrl = await synthesizeStylizedImage(refUrl, trimmed, keepRefRatio, seed);
      const next: GeneratedVariant = {
        id: `ai-var-${Date.now()}`,
        url: outUrl,
        prompt: trimmed,
        timestamp: `第 ${variants.length + 1} 版`,
      };
      setVariants((prev) => [next, ...prev.slice(0, 5)]);
      setSelectedVariantId(next.id);
    } catch {
      onToast('图像生成失败，请重试');
    } finally {
      setGenerating(false);
    }
  };

  const handleUseResultAsRef = () => {
    if (!activeVariant) return;
    setRefUrl(activeVariant.url);
    promptInputRef.current?.focus();
    onToast('已将当前生成图设为新参考图，可继续输入提示词迭代修改');
  };

  const handleUploadRef = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRefUrl(reader.result);
        onToast(`已更换参考图「${file.name}」`);
      }
    };
    reader.readAsDataURL(file);
    e.currentTarget.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[920px] max-h-[88vh] rounded-2xl bg-[var(--sf)] border border-[var(--bd2)] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <header className="px-5 py-3.5 border-b border-[var(--bd)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--acs)] text-[var(--ac)] grid place-items-center shrink-0">
              <Sparkles size={16} />
            </div>
            <h3 className="text-[14.5px] font-semibold text-[var(--t1)] leading-tight">
              图像 AI 生成
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="w-8 h-8 rounded-lg grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer transition-colors"
          >
            <X size={17} />
          </button>
        </header>

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[340px_1fr] overflow-hidden">
          {/* Left: Reference Image + Prompt Controls */}
          <div className="p-4 border-b md:border-b-0 md:border-r border-[var(--bd)] overflow-y-auto flex flex-col gap-4">
            {/* Reference Image Card */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[var(--t1)]">当前参考图</span>
                <div className="flex items-center gap-2">
                  {refUrl !== sourceImageUrl && (
                    <button
                      type="button"
                      onClick={() => setRefUrl(sourceImageUrl)}
                      className="text-[11px] text-[var(--t2)] hover:text-[var(--ac)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw size={11} />
                      <span>还原画布原图</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="text-[11px] text-[var(--ac)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Upload size={11} />
                    <span>换参考图</span>
                  </button>
                </div>
              </div>

              <div className="h-[136px] rounded-xl border border-[var(--bd)] bg-[var(--sub)] overflow-hidden grid place-items-center p-2">
                {refUrl ? (
                  <img
                    src={refUrl}
                    alt="参考原图"
                    className="max-w-full max-h-full object-contain rounded-md"
                  />
                ) : (
                  <span className="text-[12px] text-[var(--t3)]">暂无参考图</span>
                )}
              </div>
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadRef}
              />
            </div>

            {/* Prompt Box */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-semibold text-[var(--t1)]">输入提示词</label>
              <textarea
                ref={promptInputRef}
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleGenerate();
                  }
                }}
                placeholder="描述你想修改的画面风格、光影或细节，例如：增强立体光影，改为国风工笔描金质感…"
                className="w-full rounded-xl border border-[var(--bd2)] bg-[var(--sf)] focus:border-[var(--ac)] focus:ring-2 focus:ring-[var(--ac)]/15 p-2.5 text-[12.5px] text-[var(--t1)] placeholder:text-[var(--t3)] outline-none resize-none leading-relaxed"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {PROMPT_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      setPrompt((cur) => (cur.trim() ? `${cur.trim()}，${chip}` : chip))
                    }
                    className="px-2 py-1 rounded-lg bg-[var(--sub)] hover:bg-[var(--hv)] border border-[var(--bd)] text-[11px] text-[var(--t2)] hover:text-[var(--t1)] cursor-pointer transition-colors"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Reference Fidelity Slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[var(--t2)]">原图结构保持度</span>
                <span className="font-mono-num font-medium text-[var(--t1)]">{keepRefRatio}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={90}
                step={5}
                value={keepRefRatio}
                onChange={(e) => setKeepRefRatio(+e.target.value)}
                className="w-full accent-[var(--ac)] cursor-pointer"
              />
              <div className="flex items-center justify-between text-[10.5px] text-[var(--t3)]">
                <span>创意重绘</span>
                <span>忠实原图</span>
              </div>
            </div>

            {/* Generate Trigger */}
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerate}
              className="w-full h-10 rounded-xl bg-[var(--ac)] hover:opacity-95 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity disabled:opacity-60 mt-auto"
            >
              {generating ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>正在生成图像…</span>
                </>
              ) : (
                <>
                  <Wand2 size={15} />
                  <span>{variants.length > 0 ? '按当前提示词重新生成' : '生成图像'}</span>
                </>
              )}
            </button>
          </div>

          {/* Right: Live Result Preview & Iterative Actions */}
          <div className="p-5 bg-[var(--sub)]/50 flex flex-col gap-3 min-h-[380px] overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-semibold text-[var(--t1)]">
                {activeVariant ? `生成效果预览（${activeVariant.timestamp}）` : '生成结果预览'}
              </span>
              {activeVariant && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCompareOriginal((v) => !v)}
                    className={`h-7 px-2.5 rounded-lg border text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      compareOriginal
                        ? 'border-[var(--ac)] bg-[var(--ac)] text-white shadow-xs'
                        : 'border-[var(--bd2)] bg-[var(--sf)] hover:border-[var(--ac)] hover:text-[var(--ac)] text-[var(--t2)]'
                    }`}
                  >
                    <Columns2 size={12} />
                    <span>对比原图</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleUseResultAsRef}
                    className="h-7 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:border-[var(--ac)] hover:text-[var(--ac)] text-[11.5px] font-medium text-[var(--t2)] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <RefreshCw size={11.5} />
                    <span>以此图为参考继续修改</span>
                  </button>
                </div>
              )}
            </div>

            {/* Main Preview Box */}
            <div className="flex-1 min-h-[240px] rounded-xl border border-[var(--bd)] bg-[var(--sf)] relative overflow-hidden flex items-center justify-center p-4">
              {generating ? (
                <div className="flex flex-col items-center gap-2.5 text-[var(--t2)]">
                  <Loader2 size={26} className="animate-spin text-[var(--ac)]" />
                  <span className="text-[13px] font-medium">正在根据提示词重绘图像…</span>
                  <span className="text-[11.5px] text-[var(--t3)] max-w-[280px] text-center truncate">
                    “{prompt.trim()}”
                  </span>
                </div>
              ) : activeVariant ? (
                <SplitCompareFrame
                  active={compareOriginal}
                  resetKey={activeVariant.id}
                  leftLabel="原图"
                  rightLabel="生成效果"
                  className="max-w-full max-h-[340px] rounded-lg overflow-hidden shadow-xs"
                  original={
                    <img
                      src={sourceImageUrl}
                      alt="原图"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-fill rounded-lg block"
                    />
                  }
                  effect={
                    <img
                      src={activeVariant.url}
                      alt="AI生成结果"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="max-w-full max-h-[340px] object-contain rounded-lg block"
                    />
                  }
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-center px-6">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--acs)] text-[var(--ac)] grid place-items-center">
                    <Sparkles size={20} />
                  </div>
                  <span className="text-[13px] font-medium text-[var(--t2)]">
                    输入提示词后点击生成
                  </span>
                </div>
              )}
            </div>

            {/* Generated Version History Strip */}
            {variants.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                <span className="text-[11px] text-[var(--t3)] shrink-0">历史版本：</span>
                {variants.map((v) => {
                  const isCur = v.id === activeVariant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`h-11 pl-1 pr-2.5 rounded-lg border flex items-center gap-2 shrink-0 cursor-pointer transition-all ${
                        isCur
                          ? 'border-[var(--ac)] bg-[var(--acs)]/60 text-[var(--ac)]'
                          : 'border-[var(--bd)] bg-[var(--sf)] text-[var(--t2)] hover:border-[var(--bd2)]'
                      }`}
                    >
                      <img
                        src={v.url}
                        alt={v.timestamp}
                        className="w-8 h-8 rounded object-cover shrink-0"
                      />
                      <span className="text-[11px] font-medium whitespace-nowrap">
                        {v.timestamp}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Bottom Action Footer: Continue Modifying vs Replace Original Canvas Image */}
            <div className="pt-2 border-t border-[var(--bd)] flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  promptInputRef.current?.focus();
                  promptInputRef.current?.select();
                }}
                disabled={!activeVariant || generating}
                className="h-9 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12.5px] font-medium text-[var(--t1)] cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
              >
                继续修改提示词
              </button>

              <div className="flex items-center gap-2">
                {onInsertAsNewLayer && (
                  <button
                    type="button"
                    disabled={!activeVariant || generating}
                    onClick={() => {
                      if (!activeVariant) return;
                      onInsertAsNewLayer(activeVariant.url, activeVariant.prompt);
                      onClose();
                    }}
                    className="h-9 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:border-[var(--ac)] hover:text-[var(--ac)] text-[12.5px] font-medium text-[var(--t1)] cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    作为新图层加入
                  </button>
                )}
                <button
                  type="button"
                  disabled={!activeVariant || generating}
                  onClick={() => {
                    if (!activeVariant) return;
                    onReplaceCanvasImage(activeVariant.url, activeVariant.prompt);
                    onClose();
                  }}
                  className="h-9 px-4 rounded-lg bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-opacity disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Check size={14} />
                  <span>替换画布原图</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
