import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Columns2,
  FlipHorizontal2,
  Gem,
  Lightbulb,
  Loader2,
  Minus,
  Moon,
  Paintbrush,
  Pipette,
  Plus,
  Redo2,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  CraftPluginSpec,
  getCraftPluginById,
} from '../data/craftPlugins';
import { DeviceInfo } from '../types/studio';
import {
  extractLightboxLineartDataUrl,
  renderFauxEnamelEffect,
} from '../utils/imageProcessor';
import { SplitCompareFrame } from './SplitCompareFrame';

export interface CraftPluginExportResult {
  plugin: CraftPluginSpec;
  name: string;
  styleId: string;
  sizePreset?: 'A4' | 'A5' | '方形' | '自定义';
  customSizeMm?: { w: number; h: number };
  reliefHeight?: number;
  colorUrl: string;
  /** Transparent-background cutout PNG of only the selected craft area (e.g. gem relief layer) */
  cutoutUrl?: string;
  depthUrl?: string;
  varnishMaskUrl?: string;
  lineartUrl?: string;
  frontCutoutUrl?: string;
  maskDataUrl?: string;
}

interface CraftGeneratorModalProps {
  pluginId: string | null;
  device: DeviceInfo;
  initialImageUrl?: string;
  initialImageName?: string;
  onClose: () => void;
  onExportToCanvas: (result: CraftPluginExportResult) => void;
  onGoDevice?: () => void;
  onToast: (msg: string) => void;
}

const MASK_SIZE = 512;
const SAMPLE_SIZE = 200;

const SAND_PALETTE = ['#fde68a', '#f7b2c4', '#93c5fd', '#fcd34d', '#ffffff'];

interface SandParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
  alpha: number;
}

const QuicksandGlitterLayer: React.FC<{
  shakeTick: number;
}> = ({ shakeTick }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<SandParticle[]>([]);
  const paletteRef = useRef<string[]>(SAND_PALETTE);

  useEffect(() => {
    particlesRef.current.forEach((p) => {
      p.y = Math.random() * 240;
      p.vy = 0.35 + Math.random() * 1.1;
      p.vx = (Math.random() - 0.5) * 0.7;
    });
  }, [shakeTick]);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const W = 400;
    const H = 400;
    cvs.width = W;
    cvs.height = H;

    if (particlesRef.current.length === 0) {
      const pal = paletteRef.current;
      particlesRef.current = Array.from({ length: 140 }, (_, i) => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35,
        vy: 0.3 + Math.random() * 0.9,
        r: 1.2 + Math.random() * 2.4,
        color: pal[i % pal.length],
        phase: Math.random() * Math.PI * 2,
        alpha: 0.55 + Math.random() * 0.45,
      }));
    }

    let rafId = 0;
    let tick = 0;
    const render = () => {
      tick += 0.04;
      ctx.clearRect(0, 0, W, H);
      const pal = paletteRef.current;
      const grad = ctx.createLinearGradient(0, H * 0.72, 0, H);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(1, `${pal[0]}55`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, H * 0.72, W, H * 0.28);

      for (const p of particlesRef.current) {
        p.x += p.vx + Math.sin(tick + p.phase) * 0.22;
        p.y += p.vy;
        if (p.y > H - 4) {
          p.y = -4;
          p.x = Math.random() * W;
        }
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;

        const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(tick * 2.1 + p.phase));
        ctx.globalAlpha = p.alpha * twinkle;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        if (p.r > 2.5 && twinkle > 0.85) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(p.x - p.r * 1.8, p.y);
          ctx.lineTo(p.x + p.r * 1.8, p.y);
          ctx.moveTo(p.x, p.y - p.r * 1.8);
          ctx.lineTo(p.x, p.y + p.r * 1.8);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
};

export const CraftGeneratorModal: React.FC<CraftGeneratorModalProps> = ({
  pluginId,
  device,
  initialImageUrl,
  initialImageName,
  onClose,
  onExportToCanvas,
  onGoDevice,
  onToast,
}) => {
  const plugin = getCraftPluginById(pluginId);
  const supportsSelection = !!plugin?.supportsSelection;

  // Source image
  const [srcUrl, setSrcUrl] = useState<string>('');
  const [srcName, setSrcName] = useState<string>('样图');
  const [activeSampleIdx, setActiveSampleIdx] = useState<number>(-1);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const srcSampleDataRef = useRef<Uint8ClampedArray | null>(null);

  // Workbench mode: 'preview' | 'select'
  const [mode, setMode] = useState<'preview' | 'select'>('preview');
  const [brushMode, setBrushMode] = useState<'add' | 'erase'>('add');
  const [colorPickMode, setColorPickMode] = useState(false);
  const [brushSize, setBrushSize] = useState(56);
  const [zoom, setZoom] = useState(1);

  // Export & preview states
  const [exporting, setExporting] = useState(false);
  const [effectGenerated, setEffectGenerated] = useState(false);
  const [generatingEffect, setGeneratingEffect] = useState(false);
  const [aiGenCount, setAiGenCount] = useState(0);
  const [fxKey, setFxKey] = useState(0);

  // Real physical craft states (no fake AI style presets)
  const [styleId, setStyleId] = useState<string>('');
  const [sizePreset, setSizePreset] = useState<'A4' | 'A5' | '方形' | '自定义'>('A4');
  const [customWidthMm, setCustomWidthMm] = useState<number>(210);
  const [customHeightMm, setCustomHeightMm] = useState<number>(297);
  const [reliefHeightMm, setReliefHeightMm] = useState<number>(0.8);
  const [lightPos, setLightPos] = useState({ x: 32, y: 22 });
  const [lampOn, setLampOn] = useState(true); // Lightbox: lit, Fluo: UV light on, Glow: dark room on
  const [lineartUrl, setLineartUrl] = useState<string>('');
  const [enamelResult, setEnamelResult] = useState<{ colorUrl: string; depthUrl: string } | null>(null);
  const [aiBarOpen, setAiBarOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [quicksandView, setQuicksandView] = useState<'preview' | 'front' | 'back'>('preview');
  const [selectIsolateCutout, setSelectIsolateCutout] = useState(false);
  const [compareOriginal, setCompareOriginal] = useState(false);

  useEffect(() => {
    setCompareOriginal(false);
  }, [pluginId, mode]);

  // Mask canvas & undo/redo history
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [maskDataUrl, setMaskDataUrl] = useState<string>('');
  const histRef = useRef<ImageData[]>([]);
  const histIdxRef = useRef<number>(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Painting refs
  const origPaneRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const paintingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const syncQueuedRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const ensureMaskCanvas = useCallback(() => {
    if (!maskCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = MASK_SIZE;
      c.height = MASK_SIZE;
      maskCanvasRef.current = c;
    }
    return maskCanvasRef.current;
  }, []);

  const syncMask = useCallback(() => {
    if (syncQueuedRef.current) return;
    syncQueuedRef.current = true;
    requestAnimationFrame(() => {
      const c = ensureMaskCanvas();
      setMaskDataUrl(c.toDataURL('image/png'));
      syncQueuedRef.current = false;
    });
  }, [ensureMaskCanvas]);

  const updateHistFlags = useCallback(() => {
    setCanUndo(histIdxRef.current > 0);
    setCanRedo(histIdxRef.current < histRef.current.length - 1);
  }, []);

  const pushHist = useCallback(() => {
    const c = ensureMaskCanvas();
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const snap = new ImageData(
      new Uint8ClampedArray(ctx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data),
      MASK_SIZE,
      MASK_SIZE
    );
    const next = histRef.current.slice(0, histIdxRef.current + 1);
    next.push(snap);
    if (next.length > 16) next.shift();
    histRef.current = next;
    histIdxRef.current = next.length - 1;
    updateHistFlags();
  }, [ensureMaskCanvas, updateHistFlags]);

  const handleUndo = useCallback(() => {
    if (histIdxRef.current <= 0) return;
    histIdxRef.current -= 1;
    const c = ensureMaskCanvas();
    const ctx = c.getContext('2d');
    if (ctx && histRef.current[histIdxRef.current]) {
      ctx.putImageData(histRef.current[histIdxRef.current], 0, 0);
      syncMask();
    }
    updateHistFlags();
  }, [ensureMaskCanvas, syncMask, updateHistFlags]);

  const handleRedo = useCallback(() => {
    if (histIdxRef.current >= histRef.current.length - 1) return;
    histIdxRef.current += 1;
    const c = ensureMaskCanvas();
    const ctx = c.getContext('2d');
    if (ctx && histRef.current[histIdxRef.current]) {
      ctx.putImageData(histRef.current[histIdxRef.current], 0, 0);
      syncMask();
    }
    updateHistFlags();
  }, [ensureMaskCanvas, syncMask, updateHistFlags]);

  /** K-means + saturation + edge + center-bias automatic subject selection */
  const runAutoSelect = useCallback(
    (silent = false) => {
      const d = srcSampleDataRef.current;
      if (!d) {
        if (!silent) onToast('图片加载中，请稍等一下');
        return;
      }
      const c = ensureMaskCanvas();
      const mc = c.getContext('2d');
      if (!mc) return;

      if (!silent) pushHist();

      const S = SAMPLE_SIZE;
      const N = S * S;
      const sat = new Float32Array(N);
      const edge = new Float32Array(N);
      const cen = new Float32Array(N);

      let transparentCount = 0;
      for (let i = 0; i < N; i++) {
        if (d[i * 4 + 3] < 40) transparentCount++;
      }

      const tmp = document.createElement('canvas');
      tmp.width = S;
      tmp.height = S;
      const tx = tmp.getContext('2d');
      if (!tx) return;
      const out = tx.createImageData(S, S);

      if (transparentCount > N * 0.06) {
        for (let i = 0; i < N; i++) {
          const p = i * 4;
          out.data[p] = 255;
          out.data[p + 1] = 255;
          out.data[p + 2] = 255;
          out.data[p + 3] = d[p + 3] > 40 ? 255 : 0;
        }
      } else {
        for (let y = 0; y < S; y++) {
          for (let x = 0; x < S; x++) {
            const i = y * S + x;
            const p = i * 4;
            const r = d[p] / 255;
            const g = d[p + 1] / 255;
            const b = d[p + 2] / 255;
            sat[i] = Math.max(r, g, b) - Math.min(r, g, b);
            const pr = Math.min(N - 1, i + 1) * 4;
            const pd = (Math.min(S - 1, y + 1) * S + x) * 4;
            edge[i] = Math.min(
              1,
              (Math.abs(r - d[pr] / 255) +
                Math.abs(g - d[pr + 1] / 255) +
                Math.abs(b - d[pr + 2] / 255) +
                Math.abs(r - d[pd] / 255)) /
                1.2
            );
            const dx = x / S - 0.5;
            const dy = y / S - 0.5;
            cen[i] = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 1.5);
          }
        }

        const K = 5;
        const init: [number, number][] = [
          [0.3, 0.35],
          [0.68, 0.32],
          [0.35, 0.7],
          [0.7, 0.68],
          [0.5, 0.5],
        ];
        const C = init.map(([qx, qy]) => {
          const p = (Math.floor(qy * S) * S + Math.floor(qx * S)) * 4;
          return [d[p], d[p + 1], d[p + 2], qx, qy];
        });
        const asg = new Uint8Array(N);

        for (let it = 0; it < 10; it++) {
          for (let i = 0; i < N; i++) {
            const p = i * 4;
            const x = (i % S) / S;
            const y = Math.floor(i / S) / S;
            let best = 0;
            let bd = 1e9;
            for (let k = 0; k < K; k++) {
              const ck = C[k];
              const dr = (d[p] - ck[0]) / 255;
              const dg = (d[p + 1] - ck[1]) / 255;
              const db = (d[p + 2] - ck[2]) / 255;
              const dist = dr * dr + dg * dg + db * db + 4 * ((x - ck[3]) ** 2 + (y - ck[4]) ** 2);
              if (dist < bd) {
                bd = dist;
                best = k;
              }
            }
            asg[i] = best;
          }
          const sum = Array.from({ length: K }, () => [0, 0, 0, 0, 0, 0]);
          for (let i = 0; i < N; i++) {
            const k = asg[i];
            const p = i * 4;
            const s = sum[k];
            s[0] += d[p];
            s[1] += d[p + 1];
            s[2] += d[p + 2];
            s[3] += (i % S) / S;
            s[4] += Math.floor(i / S) / S;
            s[5] += 1;
          }
          for (let k = 0; k < K; k++) {
            const s = sum[k];
            if (s[5] > 0) {
              C[k] = [s[0] / s[5], s[1] / s[5], s[2] / s[5], s[3] / s[5], s[4] / s[5]];
            }
          }
        }

        const cornerClusters = new Set([asg[0], asg[S - 1], asg[(S - 1) * S], asg[N - 1]]);
        const score = new Float32Array(K);
        const cnt = new Float32Array(K);
        for (let i = 0; i < N; i++) {
          const k = asg[i];
          score[k] += sat[i] * 0.8 + edge[i] * 1.4 + cen[i] * 1.25;
          cnt[k] += 1;
        }
        for (let k = 0; k < K; k++) {
          score[k] = cnt[k] ? score[k] / cnt[k] : 0;
          if (cornerClusters.has(k)) score[k] *= 0.45;
        }

        let bestK = 0;
        for (let k = 1; k < K; k++) {
          if (score[k] > score[bestK]) bestK = k;
        }
        const threshold = score[bestK] * 0.72;
        const picked = new Set<number>([bestK]);
        for (let k = 0; k < K; k++) {
          if (!cornerClusters.has(k) && score[k] >= threshold) picked.add(k);
        }

        for (let i = 0; i < N; i++) {
          const p = i * 4;
          out.data[p] = 255;
          out.data[p + 1] = 255;
          out.data[p + 2] = 255;
          out.data[p + 3] = picked.has(asg[i]) ? 255 : 0;
        }
      }

      tx.putImageData(out, 0, 0);
      const blur = document.createElement('canvas');
      blur.width = S;
      blur.height = S;
      const bx = blur.getContext('2d');
      if (bx) {
        bx.filter = 'blur(2px)';
        bx.drawImage(tmp, 0, 0);
      }

      mc.clearRect(0, 0, MASK_SIZE, MASK_SIZE);
      mc.globalCompositeOperation = 'source-over';
      mc.drawImage(blur, 0, 0, MASK_SIZE, MASK_SIZE);
      syncMask();
      if (silent) {
        histRef.current = [];
        histIdxRef.current = -1;
        pushHist();
      } else {
        onToast('已自动识别主体，可用画笔微调');
      }
    },
    [ensureMaskCanvas, onToast, pushHist, syncMask]
  );

  const loadSourceImage = useCallback(
    (url: string, name: string, sampleIdx = -1, autoMask = false) => {
      setSrcUrl(url);
      setSrcName(name);
      setActiveSampleIdx(sampleIdx);
      setLineartUrl('');
      setEnamelResult(null);
      setEffectGenerated(false);
      setGeneratingEffect(false);
      setCompareOriginal(false);
      setZoom(1);
      setFxKey(0);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        loadedImgRef.current = img;
        const c = document.createElement('canvas');
        c.width = SAMPLE_SIZE;
        c.height = SAMPLE_SIZE;
        const ctx = c.getContext('2d');
        if (ctx) {
          const iw = img.naturalWidth || SAMPLE_SIZE;
          const ih = img.naturalHeight || SAMPLE_SIZE;
          const sc = Math.max(SAMPLE_SIZE / iw, SAMPLE_SIZE / ih);
          ctx.drawImage(
            img,
            (SAMPLE_SIZE - iw * sc) / 2,
            (SAMPLE_SIZE - ih * sc) / 2,
            iw * sc,
            ih * sc
          );
          srcSampleDataRef.current = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
          if (autoMask) {
            runAutoSelect(true);
          }
        }
      };
      img.src = url;
    },
    [runAutoSelect]
  );

  // Initialize when plugin opens or changes
  useEffect(() => {
    if (!plugin) return;
    setMode('preview');
    setBrushMode('add');
    setColorPickMode(false);
    setExporting(false);
    setLampOn(true);
    setLineartUrl('');
    setZoom(1);
    setSelectIsolateCutout(false);
    setStyleId(
      plugin.id === 'glow'
        ? 'glow_wcv'
        : plugin.styles[0]?.id ?? ''
    );
    setSizePreset('A4');
    setCustomWidthMm(210);
    setCustomHeightMm(297);
    setReliefHeightMm(plugin.exportDefaults.reliefHeight ?? 0.8);

    if (initialImageUrl) {
      loadSourceImage(initialImageUrl, initialImageName || '画布图片', -1, plugin.supportsSelection);
    } else if (plugin.samples[0]) {
      loadSourceImage(
        plugin.samples[0].url,
        plugin.samples[0].name,
        0,
        plugin.supportsSelection
      );
    } else {
      setSrcUrl('');
    }
    setEnamelResult(null);
    setEffectGenerated(false);
    setGeneratingEffect(false);
    setAiBarOpen(false);
    setAiPrompt('');
    setAiGenerating(false);
    setAiGenCount(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pluginId]);

  const handleAiGenerateSource = (customPrompt?: string) => {
    if (!plugin) return;
    const pool = plugin.samples;
    if (pool.length === 0) return;

    const rawQ = (customPrompt ?? aiPrompt).trim();
    const q = rawQ || pool[(aiGenCount + 1) % pool.length]?.aiPrompt || pool[0].name;
    setAiPrompt(q);
    setAiGenerating(true);

    window.setTimeout(() => {
      // Strictly stay within the current craft's FLAT 2D artwork pool (never finished effect photos, never other crafts)
      let pickedIdx = -1;
      if (rawQ) {
        const lower = rawQ.toLowerCase();
        pickedIdx = pool.findIndex(
          (item) =>
            item.name.toLowerCase().includes(lower) ||
            (item.aiPrompt && item.aiPrompt.toLowerCase().includes(lower)) ||
            lower.split(/[\s,，、]+/).some((tok) => tok.length >= 2 && (item.name.includes(tok) || (item.aiPrompt ?? '').includes(tok)))
        );
      }
      if (pickedIdx < 0) {
        // Alternate to a different flat 2D artwork in this craft's pool so the user always sees a fresh flat 2D source
        const nextIdx = (aiGenCount + 1) % pool.length;
        pickedIdx = pool[nextIdx]?.url === srcUrl && pool.length > 1 ? (nextIdx + 1) % pool.length : nextIdx;
      }
      const picked = pool[pickedIdx] ?? pool[0];
      setAiGenCount((c) => c + 1);
      // Always enters as an un-generated FLAT 2D source image (effectGenerated = false)
      loadSourceImage(picked.url, `AI 平面原图 · ${q.slice(0, 10)}`, pickedIdx, plugin.supportsSelection);
      setAiGenerating(false);
      setAiBarOpen(false);
      onToast(`已生成${plugin.shortTitle}风格平面原图，点击「${plugin.genLabel}」生成效果`);
    }, 520);
  };

  const handleGenerateCraftEffect = async () => {
    if (!plugin || !srcUrl || generatingEffect) return;
    setMode('preview');
    setCompareOriginal(false);
    setGeneratingEffect(true);

    const minDelay = new Promise<void>((resolve) => window.setTimeout(resolve, 480));
    try {
      if (plugin.previewMode === 'enamel' && !enamelResult) {
        const [res] = await Promise.all([
          renderFauxEnamelEffect(srcUrl, 'original_prism').catch(() => null),
          minDelay,
        ]);
        if (res) setEnamelResult(res);
      } else if ((plugin.previewMode === 'lightbox' || plugin.previewMode === 'glow') && !lineartUrl) {
        const thresh = plugin.previewMode === 'glow' ? 52 : 54;
        const [line] = await Promise.all([
          extractLightboxLineartDataUrl(srcUrl, thresh).catch(() => ''),
          minDelay,
        ]);
        if (line) setLineartUrl(line);
      } else {
        await minDelay;
      }
      setEffectGenerated(true);
      setFxKey((k) => k + 1);
      onToast(`已生成${plugin.shortTitle}效果图，可点击「导入画布」`);
    } finally {
      setGeneratingEffect(false);
    }
  };

  // Real-time Faux Enamel (透明基材 + 透明光油浮雕 + CMYK 变色渐变) conversion
  useEffect(() => {
    if (plugin?.previewMode !== 'enamel' || !srcUrl) {
      setEnamelResult(null);
      return;
    }
    let alive = true;
    renderFauxEnamelEffect(srcUrl, 'original_prism')
      .then((res) => {
        if (alive) setEnamelResult(res);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [plugin?.previewMode, srcUrl]);

  // Precompute lineart for Lightbox & Glow
  useEffect(() => {
    if ((plugin?.previewMode !== 'lightbox' && plugin?.previewMode !== 'glow') || !srcUrl) return;
    let alive = true;
    const thresh = plugin.previewMode === 'glow' ? 52 : 54;
    extractLightboxLineartDataUrl(srcUrl, thresh)
      .then((res) => {
        if (alive) setLineartUrl(res);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [plugin?.previewMode, srcUrl]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!plugin) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mode !== 'preview') setMode('preview');
        else onClose();
      } else if (mode === 'select' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [plugin, mode, onClose, handleUndo, handleRedo]);

  if (!plugin) return null;

  const inkReady =
    plugin.ink.requiredPack === 'standard' || device.inkPack === plugin.ink.requiredPack;

  const handleFileChange = (file?: File | null) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadSourceImage(
          reader.result,
          file.name.replace(/\.[^.]+$/, ''),
          -1,
          plugin.supportsSelection
        );
      }
    };
    reader.readAsDataURL(file);
  };

  /* ---------- Flood-fill color selection ---------- */
  const handleColorPickAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = srcSampleDataRef.current;
    const pane = origPaneRef.current;
    if (!d || !pane) return;
    const rect = pane.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * SAMPLE_SIZE);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * SAMPLE_SIZE);
    if (x < 0 || y < 0 || x >= SAMPLE_SIZE || y >= SAMPLE_SIZE) return;

    pushHist();
    const S = SAMPLE_SIZE;
    const startIdx = y * S + x;
    const sp = startIdx * 4;
    const tr = d[sp];
    const tg = d[sp + 1];
    const tb = d[sp + 2];
    const seen = new Uint8Array(S * S);
    const queue = [startIdx];
    const TH = 4200;
    seen[startIdx] = 1;

    while (queue.length > 0) {
      const i = queue.pop()!;
      const pi = i * 4;
      const dr = d[pi] - tr;
      const dg = d[pi + 1] - tg;
      const db = d[pi + 2] - tb;
      if (dr * dr + dg * dg + db * db > TH) continue;
      const cx = i % S;
      const cy = Math.floor(i / S);
      const neighbors: [number, number][] = [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ];
      for (const [nx, ny] of neighbors) {
        if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
        const j = ny * S + nx;
        if (!seen[j]) {
          seen[j] = 1;
          queue.push(j);
        }
      }
    }

    const tmp = document.createElement('canvas');
    tmp.width = S;
    tmp.height = S;
    const tx = tmp.getContext('2d');
    if (!tx) return;
    const im = tx.createImageData(S, S);
    for (let i = 0; i < S * S; i++) {
      const p = i * 4;
      im.data[p] = 255;
      im.data[p + 1] = 255;
      im.data[p + 2] = 255;
      im.data[p + 3] = seen[i] ? 255 : 0;
    }
    tx.putImageData(im, 0, 0);
    const c = ensureMaskCanvas();
    const mc = c.getContext('2d');
    if (mc) {
      mc.globalCompositeOperation = brushMode === 'erase' ? 'destination-out' : 'source-over';
      mc.drawImage(tmp, 0, 0, MASK_SIZE, MASK_SIZE);
      syncMask();
    }
    onToast(brushMode === 'erase' ? '已移除相近颜色区域' : '已选中相近颜色区域');
  };

  /* ---------- Brush painting ---------- */
  const getPanePos = (e: React.PointerEvent<HTMLDivElement>) => {
    const pane = origPaneRef.current;
    if (!pane) return null;
    const r = pane.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * MASK_SIZE,
      y: ((e.clientY - r.top) / r.height) * MASK_SIZE,
      cx: (e.clientX - r.left) / zoom,
      cy: (e.clientY - r.top) / zoom,
      sc: MASK_SIZE / r.width,
    };
  };

  const paintStroke = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    sc: number,
    erase: boolean
  ) => {
    const c = ensureMaskCanvas();
    const mc = c.getContext('2d');
    if (!mc) return;
    mc.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    mc.strokeStyle = erase ? '#000' : '#fff';
    mc.fillStyle = mc.strokeStyle;
    mc.lineCap = 'round';
    mc.lineJoin = 'round';
    const lw = brushSize * sc;
    mc.lineWidth = lw;
    mc.beginPath();
    mc.moveTo(a.x, a.y);
    mc.lineTo(b.x, b.y);
    mc.stroke();
    if (a.x === b.x && a.y === b.y) {
      mc.beginPath();
      mc.arc(b.x, b.y, lw / 2, 0, Math.PI * 2);
      mc.fill();
    }
    syncMask();
  };

  const handlePanePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 2) return;
    if (colorPickMode) {
      handleColorPickAt(e);
      return;
    }
    const p = getPanePos(e);
    if (!p) return;
    paintingRef.current = true;
    lastPtRef.current = { x: p.x, y: p.y };
    pushHist();
    e.currentTarget.setPointerCapture(e.pointerId);
    paintStroke(p, p, p.sc, e.button === 2 || brushMode === 'erase');
  };

  const handlePanePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = getPanePos(e);
    if (!p) return;
    if (cursorRef.current) {
      cursorRef.current.style.width = `${brushSize / zoom}px`;
      cursorRef.current.style.height = `${brushSize / zoom}px`;
      cursorRef.current.style.left = `${p.cx}px`;
      cursorRef.current.style.top = `${p.cy}px`;
    }
    if (!paintingRef.current || !lastPtRef.current) return;
    paintStroke(lastPtRef.current, p, p.sc, e.buttons === 2 || brushMode === 'erase');
    lastPtRef.current = { x: p.x, y: p.y };
  };

  const handlePanePointerUp = () => {
    paintingRef.current = false;
    lastPtRef.current = null;
  };

  const handleInvertMask = () => {
    pushHist();
    const c = ensureMaskCanvas();
    const mc = c.getContext('2d');
    if (!mc) return;
    const t = document.createElement('canvas');
    t.width = MASK_SIZE;
    t.height = MASK_SIZE;
    const x = t.getContext('2d');
    if (!x) return;
    x.fillStyle = '#fff';
    x.fillRect(0, 0, MASK_SIZE, MASK_SIZE);
    x.globalCompositeOperation = 'destination-out';
    x.drawImage(c, 0, 0);
    mc.clearRect(0, 0, MASK_SIZE, MASK_SIZE);
    mc.globalCompositeOperation = 'source-over';
    mc.drawImage(t, 0, 0);
    syncMask();
  };

  const handleClearMask = () => {
    pushHist();
    const c = ensureMaskCanvas();
    const mc = c.getContext('2d');
    if (!mc) return;
    mc.clearRect(0, 0, MASK_SIZE, MASK_SIZE);
    syncMask();
  };

  const handleSelectLightboxPreset = (preset: 'A4' | 'A5' | '方形' | '自定义') => {
    setSizePreset(preset);
    if (preset === 'A4') {
      setCustomWidthMm(210);
      setCustomHeightMm(297);
    } else if (preset === 'A5') {
      setCustomWidthMm(148);
      setCustomHeightMm(210);
    } else if (preset === '方形') {
      setCustomWidthMm(200);
      setCustomHeightMm(200);
    }
  };

  /* ---------- Quiet behind-the-scenes print-ready export ---------- */
  const handleExport = async () => {
    if (!srcUrl || exporting) return;
    setExporting(true);
    try {
      const img = loadedImgRef.current;
      const N = 1024;

      const makeSquareCoverUrl = () => {
        const c = document.createElement('canvas');
        c.width = N;
        c.height = N;
        const ctx = c.getContext('2d')!;
        if (img) {
          const iw = img.naturalWidth || N;
          const ih = img.naturalHeight || N;
          const s = Math.max(N / iw, N / ih);
          ctx.drawImage(img, (N - iw * s) / 2, (N - ih * s) / 2, iw * s, ih * s);
        }
        return c.toDataURL('image/png');
      };

      const makeHeightmapFromMask = (blurPx: number) => {
        const maskCvs = ensureMaskCanvas();
        const blurCvs = document.createElement('canvas');
        blurCvs.width = MASK_SIZE;
        blurCvs.height = MASK_SIZE;
        const bc = blurCvs.getContext('2d')!;
        bc.fillStyle = '#000';
        bc.fillRect(0, 0, MASK_SIZE, MASK_SIZE);
        bc.filter = `blur(${blurPx}px)`;
        bc.drawImage(maskCvs, 0, 0);
        bc.filter = 'none';

        const depthCvs = document.createElement('canvas');
        depthCvs.width = MASK_SIZE;
        depthCvs.height = MASK_SIZE;
        const dc = depthCvs.getContext('2d')!;
        const rawMask = maskCvs.getContext('2d')!.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
        const blurred = bc.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
        const depthImg = dc.createImageData(MASK_SIZE, MASK_SIZE);

        for (let i = 0; i < MASK_SIZE * MASK_SIZE; i++) {
          const p = i * 4;
          const m = rawMask[p + 3] / 255;
          if (m < 0.08) {
            depthImg.data[p] = 0;
            depthImg.data[p + 1] = 0;
            depthImg.data[p + 2] = 0;
            depthImg.data[p + 3] = 255;
          } else {
            const b = blurred[p] / 255;
            const dome = Math.min(1, Math.pow(Math.max(0.2, b), 0.72) * 1.15);
            const v = Math.round(50 + dome * 205);
            depthImg.data[p] = v;
            depthImg.data[p + 1] = v;
            depthImg.data[p + 2] = v;
            depthImg.data[p + 3] = 255;
          }
        }
        dc.putImageData(depthImg, 0, 0);
        return depthCvs.toDataURL('image/png');
      };

      const makeLumaHeightmap = () => {
        const c = document.createElement('canvas');
        c.width = MASK_SIZE;
        c.height = MASK_SIZE;
        const ctx = c.getContext('2d')!;
        if (img) {
          const iw = img.naturalWidth || MASK_SIZE;
          const ih = img.naturalHeight || MASK_SIZE;
          const s = Math.max(MASK_SIZE / iw, MASK_SIZE / ih);
          ctx.filter = 'grayscale(1) contrast(1.18) blur(1.5px)';
          ctx.drawImage(
            img,
            (MASK_SIZE - iw * s) / 2,
            (MASK_SIZE - ih * s) / 2,
            iw * s,
            ih * s
          );
          ctx.filter = 'none';
        }
        return c.toDataURL('image/png');
      };

      const makeMaskedCutoutUrl = () => {
        const maskCvs = ensureMaskCanvas();
        const fgCvs = document.createElement('canvas');
        fgCvs.width = N;
        fgCvs.height = N;
        const fc = fgCvs.getContext('2d')!;
        if (img) {
          const iw = img.naturalWidth || N;
          const ih = img.naturalHeight || N;
          const s = Math.max(N / iw, N / ih);
          fc.drawImage(img, (N - iw * s) / 2, (N - ih * s) / 2, iw * s, ih * s);
        }
        fc.globalCompositeOperation = 'destination-in';
        fc.drawImage(maskCvs, 0, 0, N, N);
        fc.globalCompositeOperation = 'source-over';
        return fgCvs.toDataURL('image/png');
      };

      const matchedSampleEffect = plugin.samples.find((s) => s.url === srcUrl)?.effectUrl;

      if (plugin.previewMode === 'gem') {
        onExportToCanvas({
          plugin,
          name: srcName || plugin.shortTitle,
          styleId: '',
          reliefHeight: reliefHeightMm,
          colorUrl: makeSquareCoverUrl(),
          cutoutUrl: makeMaskedCutoutUrl(),
          depthUrl: makeHeightmapFromMask(20),
          varnishMaskUrl: ensureMaskCanvas().toDataURL('image/png'),
          maskDataUrl,
        });
        return;
      }

      if (plugin.previewMode === 'lightbox') {
        const finalLine = lineartUrl || (await extractLightboxLineartDataUrl(srcUrl, 54));
        const safeW = Math.max(50, Math.min(400, Math.round(customWidthMm || 210)));
        const safeH = Math.max(50, Math.min(400, Math.round(customHeightMm || 297)));
        onExportToCanvas({
          plugin,
          name: srcName || plugin.shortTitle,
          styleId: '',
          sizePreset,
          customSizeMm: { w: safeW, h: safeH },
          colorUrl: matchedSampleEffect || srcUrl,
          lineartUrl: finalLine,
        });
        return;
      }

      if (plugin.previewMode === 'glow') {
        const finalLine = lineartUrl || (await extractLightboxLineartDataUrl(srcUrl, 52));
        onExportToCanvas({
          plugin,
          name: srcName || plugin.shortTitle,
          styleId: styleId || 'glow_wcv',
          colorUrl: matchedSampleEffect || makeSquareCoverUrl(),
          lineartUrl: finalLine,
        });
        return;
      }

      if (plugin.previewMode === 'quicksand') {
        onExportToCanvas({
          plugin,
          name: srcName || plugin.shortTitle,
          styleId: '',
          colorUrl: makeSquareCoverUrl(),
          frontCutoutUrl: makeMaskedCutoutUrl(),
          maskDataUrl,
        });
        return;
      }

      if (plugin.previewMode === 'enamel') {
        const finalEnamel =
          enamelResult ?? (await renderFauxEnamelEffect(srcUrl, 'original_prism'));
        onExportToCanvas({
          plugin,
          name: srcName || plugin.shortTitle,
          styleId: 'original_prism',
          reliefHeight: reliefHeightMm,
          colorUrl: matchedSampleEffect || finalEnamel.colorUrl || makeSquareCoverUrl(),
          depthUrl: finalEnamel.depthUrl || makeLumaHeightmap(),
        });
        return;
      }

      if (plugin.previewMode === 'relief_3d') {
        onExportToCanvas({
          plugin,
          name: srcName || plugin.shortTitle,
          styleId: '',
          reliefHeight: reliefHeightMm,
          colorUrl: matchedSampleEffect || makeSquareCoverUrl(),
          depthUrl: makeLumaHeightmap(),
        });
        return;
      }

      // Fluo / Foil / Nacre / Gloss Spot (平面专色模式)
      onExportToCanvas({
        plugin,
        name: srcName || plugin.shortTitle,
        styleId,
        colorUrl: matchedSampleEffect || makeSquareCoverUrl(),
        cutoutUrl: plugin.supportsSelection ? makeMaskedCutoutUrl() : undefined,
        maskDataUrl: plugin.supportsSelection ? maskDataUrl : undefined,
        varnishMaskUrl: plugin.supportsSelection ? ensureMaskCanvas().toDataURL('image/png') : undefined,
      });
    } finally {
      setExporting(false);
    }
  };

  const maskCssUrl = maskDataUrl ? `url("${maskDataUrl}")` : 'none';
  const maskStyle: React.CSSProperties = {
    WebkitMaskImage: maskCssUrl,
    maskImage: maskCssUrl,
    WebkitMaskSize: '100% 100%',
    maskSize: '100% 100%',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  };

  const handleLightMove = (e: React.PointerEvent<HTMLDivElement>, compact: boolean) => {
    if (compact) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = Math.round(((e.clientX - r.left) / r.width) * 100);
    const py = Math.round(((e.clientY - r.top) / r.height) * 100);
    setLightPos({
      x: Math.max(12, Math.min(88, px)),
      y: Math.max(10, Math.min(82, py)),
    });
  };

  /* ---------- Craft-specific visual stage preview ---------- */
  const renderLivePreview = (compact = false) => {
    const sizeClass = compact ? 'w-full max-w-[300px]' : 'w-full max-w-[410px]';
    const reliefFactor = Math.max(0.45, Math.min(1.45, reliefHeightMm / 0.8));
    const splitActive = !compact && compareOriginal && effectGenerated && !!srcUrl;
    const matchedSampleEffect = plugin.samples.find((s) => s.url === srcUrl)?.effectUrl;
    const rawOriginalLayer = (
      <img
        src={srcUrl}
        alt="平面原图"
        referrerPolicy="no-referrer"
        draggable={false}
        className="block w-full h-full object-cover select-none"
      />
    );
    const wrapSplit = (effectNode: React.ReactNode) =>
      splitActive ? (
        <SplitCompareFrame
          active={true}
          resetKey={`${plugin.id}-${srcUrl}`}
          leftLabel="平面原图"
          rightLabel="工艺效果"
          className="w-full h-full"
          original={rawOriginalLayer}
          effect={effectNode}
        />
      ) : (
        effectNode
      );

    // 1. Faux Enamel: transparent acrylic + clear UV varnish 3D relief + translucent CMYK gradient
    if (plugin.previewMode === 'enamel') {
      const tiltX = ((lightPos.y - 50) / 50) * -5 * reliefFactor;
      const tiltY = ((lightPos.x - 50) / 50) * 5 * reliefFactor;
      return (
        <div
          onPointerMove={(e) => handleLightMove(e, compact)}
          className={`relative ${sizeClass} aspect-square flex items-center justify-center p-3 select-none`}
        >
          {/* Soft backlit colored caustic shadow cast through transparent acrylic */}
          <div
            className="absolute inset-1 rounded-3xl blur-xl opacity-85 pointer-events-none transition-all duration-150"
            style={{
              background:
                'radial-gradient(ellipse at 55% 65%, rgba(56,189,248,0.28), rgba(139,92,246,0.22) 50%, rgba(251,191,36,0.16) 76%, transparent)',
              transform: `translate(${((50 - lightPos.x) * 0.25).toFixed(1)}px, ${((50 - lightPos.y) * 0.2 + 10).toFixed(1)}px)`,
            }}
          />
          <div
            className="relative w-full h-full rounded-2xl overflow-hidden bg-white/75 border-[2px] border-white/85 shadow-[0_14px_34px_rgba(15,23,42,0.14),inset_0_0_0_1px_rgba(148,163,184,0.32)] transition-transform duration-150"
            style={{
              transform:
                compact || splitActive
                  ? undefined
                  : `perspective(900px) rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg)`,
            }}
          >
            {wrapSplit(
              <div className="relative w-full h-full">
                <img
                  src={matchedSampleEffect || enamelResult?.colorUrl || srcUrl}
                  alt={plugin.title}
                  className="block w-full h-full object-cover opacity-95"
                />
                <div
                  className="absolute inset-0 pointer-events-none mix-blend-screen"
                  style={{
                    background: `radial-gradient(95% 75% at ${lightPos.x}% ${lightPos.y}%, rgba(255,255,255,${Math.min(0.65, 0.38 * reliefFactor).toFixed(2)}), rgba(255,255,255,0.12) 36%, transparent 66%)`,
                  }}
                />
                <div className="absolute inset-0 pointer-events-none rounded-2xl shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.92),inset_0_-2px_6px_rgba(15,23,42,0.12)]" />
                {fxKey > 0 && !compact && (
                  <div
                    key={fxKey}
                    className="absolute inset-x-0 top-0 h-[55%] pointer-events-none animate-craft-gem-sweep"
                    style={{
                      background:
                        'linear-gradient(180deg, transparent, rgba(255,255,255,0.78), transparent)',
                    }}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 2. Faux Gem: glossy dome varnish relief on selected region
    if (plugin.previewMode === 'gem') {
      return (
        <div
          onPointerMove={(e) => handleLightMove(e, compact)}
          className={`relative ${sizeClass} aspect-square rounded-2xl overflow-hidden bg-white shadow-[0_6px_22px_rgba(38,27,72,0.12)] select-none`}
        >
          {wrapSplit(
            <div className="relative w-full h-full">
              <img
                src={srcUrl}
                alt="原图"
                className="block w-full h-full object-cover [filter:saturate(0.92)_brightness(0.96)]"
              />
              <div
                style={maskStyle}
                className="absolute inset-0 pointer-events-none bg-[#1b1038]/30 translate-y-[8px] blur-[10px]"
              />
              <div key={fxKey} style={maskStyle} className="absolute inset-0 pointer-events-none">
                <img
                  src={matchedSampleEffect || srcUrl}
                  alt=""
                  className={`absolute inset-0 w-full h-full object-cover ${
                    matchedSampleEffect
                      ? ''
                      : '[filter:saturate(1.26)_contrast(1.08)_brightness(1.03)]'
                  } ${fxKey > 0 && !compact ? 'animate-craft-gem-flash' : ''}`}
                />
                <div className="absolute inset-0 shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.78),inset_0_-20px_30px_rgba(24,12,46,0.30),inset_0_14px_22px_rgba(255,255,255,0.36)]" />
                <div
                  className="absolute inset-0 mix-blend-screen"
                  style={{
                    background: `radial-gradient(110% 82% at ${lightPos.x}% ${lightPos.y}%, rgba(255,255,255,${Math.min(0.85, 0.62 * reliefFactor).toFixed(2)}), rgba(255,255,255,0.22) 22%, rgba(255,255,255,0) 54%)`,
                  }}
                />
                {fxKey > 0 && !compact && (
                  <div
                    className="absolute inset-x-0 top-0 h-[55%] animate-craft-gem-sweep"
                    style={{
                      background:
                        'linear-gradient(180deg, transparent, rgba(255,255,255,0.88), transparent)',
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    // 3. Lightbox: custom frame aspect ratio + lit / unlit toggle
    if (plugin.previewMode === 'lightbox') {
      const safeW = Math.max(50, Math.min(400, customWidthMm || 210));
      const safeH = Math.max(50, Math.min(400, customHeightMm || 297));
      const ratio = safeW / safeH;
      const maxBox = compact ? 290 : 390;
      const frameW = ratio >= 1 ? maxBox : Math.max(180, Math.round(maxBox * ratio));
      const frameH = ratio >= 1 ? Math.max(180, Math.round(maxBox / ratio)) : maxBox;

      return (
        <div className="flex flex-col items-center gap-3.5 w-full">
          <div
            onClick={() => !splitActive && setLampOn((v) => !v)}
            title={splitActive ? undefined : '点击切换开灯 / 关灯'}
            className={`relative rounded-2xl p-3 bg-[#e6dfd3] dark:bg-[#2a2621] border border-[#d6cdc0] dark:border-white/10 transition-all duration-300 select-none ${
              splitActive ? '' : 'cursor-pointer'
            }`}
            style={{
              width: `${frameW}px`,
              height: `${frameH}px`,
              maxWidth: '100%',
              boxShadow: lampOn
                ? '0 10px 36px rgba(255, 224, 178, 0.42), inset 0 0 18px rgba(255,255,255,0.4)'
                : '0 6px 20px rgba(0,0,0,0.08)',
            }}
          >
            <div className="relative w-full h-full rounded-xl overflow-hidden bg-white">
              {wrapSplit(
                <div className="relative w-full h-full">
                  <img
                    src={lineartUrl || srcUrl}
                    alt="关灯线稿"
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                      lampOn ? 'opacity-0' : 'opacity-100'
                    }`}
                  />
                  <img
                    src={matchedSampleEffect || srcUrl}
                    alt="开灯彩画"
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${
                      lampOn
                        ? 'opacity-100 [filter:brightness(1.06)_saturate(1.12)_contrast(1.03)]'
                        : 'opacity-0'
                    }`}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1EFEB] dark:bg-white/8">
              <button
                type="button"
                onClick={() => setLampOn(false)}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  !lampOn
                    ? 'bg-white dark:bg-[#252730] text-[#1A1817] dark:text-white shadow-xs'
                    : 'text-[#6B655F] dark:text-slate-400'
                }`}
              >
                <Moon size={12.5} />
                <span>关灯</span>
              </button>
              <button
                type="button"
                onClick={() => setLampOn(true)}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  lampOn
                    ? 'bg-white dark:bg-[#252730] text-[#1A1817] dark:text-white shadow-xs'
                    : 'text-[#6B655F] dark:text-slate-400'
                }`}
              >
                <Sun size={12.5} />
                <span>开灯</span>
              </button>
            </div>
            <span className="text-[11.5px] font-mono-num text-[#6B655F] dark:text-slate-400">
              {safeW} × {safeH} mm
            </span>
          </div>
        </div>
      );
    }

    // 4. Quicksand: foreground cutout + background split
    if (plugin.previewMode === 'quicksand') {
      return (
        <div className="flex flex-col items-center gap-3 w-full">
          {quicksandView === 'front' && !compact ? (
            <div
              className={`relative ${sizeClass} aspect-square rounded-2xl overflow-hidden shadow-[0_8px_26px_rgba(38,27,72,0.12)] border border-[#E9E6E0] dark:border-white/15 select-none`}
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
                backgroundSize: '18px 18px',
                backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
                backgroundColor: '#f8fafc',
              }}
            >
              {wrapSplit(
                <div className="relative w-full h-full">
                  <div style={maskStyle} className="absolute inset-0">
                    <img
                      src={srcUrl}
                      alt="前景（已扣背景）"
                      className="block w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : quicksandView === 'back' && !compact ? (
            <div
              className={`relative ${sizeClass} aspect-square rounded-2xl overflow-hidden bg-white shadow-[0_8px_26px_rgba(38,27,72,0.12)] border border-[#E9E6E0] dark:border-white/15 select-none`}
            >
              {wrapSplit(
                <img
                  src={srcUrl}
                  alt="后景底图"
                  className="block w-full h-full object-cover"
                />
              )}
            </div>
          ) : (
            <div
              onClick={() => !compact && !splitActive && setShakeTick((t) => t + 1)}
              title={compact || splitActive ? undefined : '点击晃动流沙板模拟效果'}
              className={`relative ${sizeClass} aspect-square rounded-2xl overflow-hidden bg-[#181622] shadow-[0_8px_26px_rgba(38,27,72,0.16)] border-4 border-white/85 dark:border-white/15 select-none ${
                compact || splitActive ? '' : 'cursor-pointer'
              }`}
            >
              {wrapSplit(
                <div className="relative w-full h-full">
                  <img
                    src={srcUrl}
                    alt="后景底图"
                    className="block w-full h-full object-cover scale-[1.03] [filter:brightness(0.84)_saturate(0.92)_blur(1.2px)]"
                  />
                  <QuicksandGlitterLayer shakeTick={shakeTick} />
                  <div
                    style={maskStyle}
                    className="absolute inset-0 pointer-events-none bg-black/35 translate-y-[6px] blur-[8px]"
                  />
                  <div style={maskStyle} className="absolute inset-0 pointer-events-none">
                    <img
                      src={srcUrl}
                      alt="前景（已扣背景）"
                      className="block w-full h-full object-cover [filter:contrast(1.05)_saturate(1.12)]"
                    />
                  </div>
                  <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.55),inset_0_18px_28px_rgba(255,255,255,0.22)]" />
                </div>
              )}
            </div>
          )}

          {!compact && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1EFEB] dark:bg-white/8">
              {(
                [
                  ['preview', '流沙板预览'],
                  ['front', '前景抠图'],
                  ['back', '后景底图'],
                ] as const
              ).map(([tabId, lbl]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setQuicksandView(tabId)}
                  className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer transition-all ${
                    quicksandView === tabId
                      ? 'bg-white dark:bg-[#252730] text-[#1A1817] dark:text-white shadow-xs'
                      : 'text-[#6B655F] dark:text-slate-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 5. Fluorescent UV blacklight preview
    if (plugin.previewMode === 'fluo') {
      const neonHex = styleId === 'fluo_orange' ? '#ff6b1a' : '#ff2a5f';
      return (
        <div className="flex flex-col items-center gap-3 w-full">
          <div
            onClick={() => !compact && !splitActive && setLampOn((v) => !v)}
            className={`relative ${sizeClass} aspect-square rounded-2xl overflow-hidden transition-all duration-500 select-none ${
              compact || splitActive ? '' : 'cursor-pointer'
            } ${lampOn ? 'bg-[#090616] shadow-[0_10px_36px_rgba(124,58,237,0.35)]' : 'bg-white shadow-md'}`}
          >
            {wrapSplit(
              <div className="relative w-full h-full">
                <img
                  src={srcUrl}
                  alt="原图"
                  className={`block w-full h-full object-cover transition-all duration-500 ${
                    lampOn ? '[filter:brightness(0.32)_contrast(1.15)_hue-rotate(12deg)]' : ''
                  }`}
                />
                {lampOn && (
                  <div
                    key={fxKey}
                    style={maskStyle}
                    className="absolute inset-0 pointer-events-none transition-opacity duration-300"
                  >
                    <img
                      src={srcUrl}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover [filter:brightness(1.35)_saturate(2.2)_contrast(1.15)]"
                    />
                    <div
                      className="absolute inset-0 mix-blend-screen opacity-65"
                      style={{
                        background: `radial-gradient(circle at 50% 45%, ${neonHex}, transparent 85%)`,
                      }}
                    />
                    <div
                      className="absolute inset-0"
                      style={{ boxShadow: `inset 0 0 36px ${neonHex}` }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
          {!compact && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1EFEB] dark:bg-white/8">
              <button
                type="button"
                onClick={() => setLampOn(false)}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer transition-all ${
                  !lampOn
                    ? 'bg-white dark:bg-[#252730] text-[#1A1817] dark:text-white shadow-xs'
                    : 'text-[#6B655F] dark:text-slate-400'
                }`}
              >
                自然光
              </button>
              <button
                type="button"
                onClick={() => setLampOn(true)}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer transition-all ${
                  lampOn
                    ? 'bg-white dark:bg-[#252730] text-[#1A1817] dark:text-white shadow-xs'
                    : 'text-[#6B655F] dark:text-slate-400'
                }`}
              >
                紫光灯开
              </button>
            </div>
          )}
        </div>
      );
    }

    // 6. Glow-in-the-dark preview (线稿 + 白 / 白彩 / 白彩光)
    if (plugin.previewMode === 'glow') {
      const activeMode = styleId || 'glow_wcv';
      const isWhiteOnly = activeMode === 'glow_w';
      const hasVarnish = activeMode === 'glow_wcv';
      const activeLine = lineartUrl || srcUrl;

      return (
        <div className="flex flex-col items-center gap-3 w-full">
          <div
            onClick={() => !compact && !splitActive && setLampOn((v) => !v)}
            title={splitActive ? undefined : '点击切换白天观感 / 暗室蓄光'}
            className={`relative ${sizeClass} aspect-square rounded-2xl overflow-hidden transition-all duration-500 select-none border ${
              splitActive ? '' : 'cursor-pointer'
            } ${
              lampOn
                ? 'bg-[#041410] border-emerald-500/35 shadow-[0_12px_40px_rgba(16,185,129,0.34)]'
                : 'bg-[#f6f8f5] border-[#E9E6E0] shadow-md'
            }`}
          >
            {wrapSplit(
              <div className="relative w-full h-full">
                {lampOn ? (
                  <>
                    <div
                      className="absolute inset-0 animate-glow-pulse pointer-events-none"
                      style={{
                        background: isWhiteOnly
                          ? 'radial-gradient(circle at 50% 48%, rgba(52,211,153,0.95) 0%, rgba(16,185,129,0.72) 58%, rgba(6,78,59,0.85) 100%)'
                          : hasVarnish
                          ? 'radial-gradient(circle at 50% 48%, rgba(110,231,183,0.92) 0%, rgba(16,185,129,0.68) 62%, rgba(4,47,46,0.9) 100%)'
                          : 'radial-gradient(circle at 50% 48%, rgba(52,211,153,0.82) 0%, rgba(16,185,129,0.56) 62%, rgba(4,47,46,0.92) 100%)',
                      }}
                    />
                    {isWhiteOnly ? (
                      <img
                        src={activeLine}
                        alt="夜光线稿"
                        className="relative block w-full h-full object-cover mix-blend-multiply opacity-72 [filter:contrast(1.4)]"
                      />
                    ) : (
                      <>
                        <img
                          src={srcUrl}
                          alt="彩色遮光层"
                          className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-68 [filter:contrast(1.25)_brightness(0.82)]"
                        />
                        <img
                          src={activeLine}
                          alt="发光线稿轮廓"
                          className="relative block w-full h-full object-cover mix-blend-screen opacity-85 [filter:invert(1)_sepia(1)_hue-rotate(102deg)_saturate(4.5)_brightness(1.25)]"
                        />
                      </>
                    )}
                    {hasVarnish && (
                      <div
                        className="absolute inset-0 pointer-events-none mix-blend-screen"
                        style={{
                          background:
                            'linear-gradient(125deg, rgba(255,255,255,0.22) 0%, transparent 40%, rgba(167,243,208,0.18) 68%, transparent 100%)',
                        }}
                      />
                    )}
                  </>
                ) : (
                  <>
                    {isWhiteOnly ? (
                      <img
                        src={activeLine}
                        alt="素白线稿"
                        className="block w-full h-full object-cover [filter:contrast(1.15)_brightness(1.06)]"
                      />
                    ) : (
                      <>
                        <img
                          src={srcUrl}
                          alt="白天彩色"
                          className={`block w-full h-full object-cover ${
                            hasVarnish ? '[filter:contrast(1.08)_saturate(1.16)_brightness(1.03)]' : ''
                          }`}
                        />
                        <img
                          src={activeLine}
                          alt="线稿叠层"
                          className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-28 pointer-events-none"
                        />
                        {hasVarnish && (
                          <div
                            className="absolute inset-0 pointer-events-none mix-blend-screen"
                            style={{
                              background:
                                'linear-gradient(120deg, transparent 22%, rgba(255,255,255,0.42) 48%, rgba(255,255,255,0.08) 58%, transparent 78%)',
                            }}
                          />
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
          {!compact && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1EFEB] dark:bg-white/8">
              <button
                type="button"
                onClick={() => setLampOn(false)}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  !lampOn
                    ? 'bg-white dark:bg-[#252730] text-[#1A1817] dark:text-white shadow-xs'
                    : 'text-[#6B655F] dark:text-slate-400'
                }`}
              >
                <Sun size={12.5} />
                <span>白天观感</span>
              </button>
              <button
                type="button"
                onClick={() => setLampOn(true)}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  lampOn
                    ? 'bg-white dark:bg-[#252730] text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-[#6B655F] dark:text-slate-400'
                }`}
              >
                <Moon size={12.5} />
                <span>暗室蓄光</span>
              </button>
            </div>
          )}
        </div>
      );
    }

    // 7. Foil & Nacre metallic / iridescent masked preview
    if (plugin.previewMode === 'foil' || plugin.previewMode === 'nacre') {
      const gradBg =
        plugin.previewMode === 'nacre'
          ? `linear-gradient(${110 + lightPos.x * 0.6}deg, #fde68a 0%, #f9a8d4 28%, #a5f3fc 54%, #c4b5fd 78%, #fef3c7 100%)`
          : styleId === 'silver'
          ? `linear-gradient(${115 + lightPos.x * 0.5}deg, #94a3b8 0%, #f8fafc 36%, #cbd5e1 58%, #ffffff 78%, #64748b 100%)`
          : `linear-gradient(${115 + lightPos.x * 0.5}deg, #a16207 0%, #fef08a 34%, #eab308 55%, #ffffff 74%, #854d0e 100%)`;

      return (
        <div
          onPointerMove={(e) => handleLightMove(e, compact)}
          className={`relative ${sizeClass} aspect-square rounded-2xl overflow-hidden bg-white shadow-[0_6px_22px_rgba(38,27,72,0.12)] select-none`}
        >
          {wrapSplit(
            <div className="relative w-full h-full">
              <img
                src={srcUrl}
                alt="原图"
                className="block w-full h-full object-cover [filter:brightness(0.95)]"
              />
              <div key={fxKey} style={maskStyle} className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-0 opacity-88" style={{ background: gradBg }} />
                <img
                  src={srcUrl}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-45"
                />
                <div
                  className="absolute inset-0 mix-blend-screen"
                  style={{
                    background: `radial-gradient(90% 70% at ${lightPos.x}% ${lightPos.y}%, rgba(255,255,255,0.78), transparent 55%)`,
                  }}
                />
                {fxKey > 0 && !compact && (
                  <div
                    className="absolute inset-x-0 top-0 h-[55%] animate-craft-gem-sweep"
                    style={{
                      background:
                        'linear-gradient(180deg, transparent, rgba(255,255,255,0.85), transparent)',
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    // 8. 2.5D Relief / Oilpaint / Embroidery / Crystal driven by physical reliefHeightMm
    const glossyFeel = plugin.id === 'crystal' || plugin.id === 'relief';
    const filterCss = matchedSampleEffect
      ? `contrast(${(1 + 0.04 * reliefFactor).toFixed(2)}) saturate(${(1 + 0.04 * reliefFactor).toFixed(2)})`
      : `contrast(${(1 + 0.08 * reliefFactor).toFixed(2)}) saturate(${(1 + 0.09 * reliefFactor).toFixed(2)})`;
    const tiltX = ((lightPos.y - 50) / 50) * -5.5 * reliefFactor;
    const tiltY = ((lightPos.x - 50) / 50) * 5.5 * reliefFactor;

    return (
      <div
        onPointerMove={(e) => handleLightMove(e, compact)}
        className={`relative ${sizeClass} aspect-square rounded-2xl overflow-hidden bg-white shadow-[0_12px_32px_rgba(24,20,40,0.16)] transition-transform duration-150 select-none`}
        style={{
          transform:
            compact || splitActive
              ? undefined
              : `perspective(900px) rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg)`,
        }}
      >
        {wrapSplit(
          <div className="relative w-full h-full">
            <img
              src={matchedSampleEffect || srcUrl}
              alt={plugin.title}
              style={{ filter: filterCss }}
              className="block w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 pointer-events-none mix-blend-overlay"
              style={{
                background: `radial-gradient(120% 90% at ${lightPos.x}% ${lightPos.y}%, rgba(255,255,255,${Math.min(0.48, 0.28 * reliefFactor).toFixed(2)}), rgba(0,0,0,${Math.min(0.28, 0.16 * reliefFactor).toFixed(2)}) 80%)`,
              }}
            />
            {glossyFeel && (
              <div
                className="absolute inset-0 pointer-events-none mix-blend-screen"
                style={{
                  background: `radial-gradient(95% 70% at ${lightPos.x}% ${lightPos.y}%, rgba(255,255,255,0.42), transparent 52%)`,
                }}
              />
            )}
            <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_0_2px_rgba(255,255,255,0.48),inset_0_-18px_28px_rgba(0,0,0,0.22)]" />
            {fxKey > 0 && !compact && (
              <div
                key={fxKey}
                className="absolute inset-x-0 top-0 h-[55%] pointer-events-none animate-craft-gem-sweep"
                style={{
                  background:
                    'linear-gradient(180deg, transparent, rgba(255,255,255,0.72), transparent)',
                }}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  const renderBrandIcon = () => {
    if (plugin.previewMode === 'gem') return <Gem size={16} />;
    if (plugin.previewMode === 'lightbox') return <Lightbulb size={16} />;
    return <Sparkles size={16} />;
  };

  const supportsReliefSlider =
    plugin.previewMode === 'relief_3d' ||
    plugin.previewMode === 'enamel' ||
    plugin.previewMode === 'gem';

  const reliefSliderLabel =
    plugin.id === 'enamel'
      ? '光油浮雕高度'
      : plugin.id === 'gem'
      ? '宝石弧面高度'
      : plugin.id === 'crystal'
      ? '光油立体厚度'
      : plugin.id === 'oilpaint' || plugin.id === 'embroidery'
      ? '纹理高度'
      : '浮雕高度';

  const hardwareChoiceTitle =
    plugin.id === 'glow'
      ? '墨水模式'
      : plugin.id === 'fluo'
      ? '专色墨水'
      : plugin.id === 'foil'
      ? '烫箔类型'
      : '打印选项';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(1180px,96vw)] h-[min(780px,92vh)] bg-[#F7F7F8] dark:bg-[#13141a] text-[#1A1817] dark:text-slate-100 rounded-2xl shadow-2xl border border-[#E7E5E0] dark:border-white/10 flex flex-col overflow-hidden">
        {/* Clean Minimal Header */}
        <header className="px-5 py-3.5 bg-white/85 dark:bg-[#181920] border-b border-[#ECEAE5] dark:border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-[#111318] dark:bg-white text-white dark:text-[#111318] grid place-items-center shrink-0">
              {renderBrandIcon()}
            </div>
            <div className="font-bold text-[15px] tracking-tight">{plugin.title}</div>
          </div>

          <div className="flex items-center gap-2">
            {srcUrl && mode === 'preview' && effectGenerated && (
              <button
                type="button"
                onClick={() => setCompareOriginal((v) => !v)}
                aria-pressed={compareOriginal}
                className={`h-8 px-3 rounded-lg border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  compareOriginal
                    ? 'bg-[#111318] dark:bg-white border-[#111318] dark:border-white text-white dark:text-[#111318] shadow-xs'
                    : 'bg-white dark:bg-[#23242e] border-[#E7E5E0] dark:border-white/15 text-[#1A1817] dark:text-slate-200 hover:border-[#111318] dark:hover:border-white/40'
                }`}
              >
                <Columns2 size={13.5} />
                <span>对比原图</span>
              </button>
            )}

            {!inkReady && onGoDevice && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoDevice();
                }}
                className="h-8 px-3 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap hover:bg-amber-100/80 transition-colors"
              >
                <AlertTriangle size={13} />
                <span>未装特种墨 · 去设备页换墨 →</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="w-8 h-8 rounded-lg grid place-items-center text-[#6B655F] dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#1A1817] dark:hover:text-white transition-colors cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>
        </header>

        {/* Main 3-Column Studio Layout matching clean reference */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 p-4 overflow-hidden">
          {/* LEFT COLUMN: Active Source Image (AI 生图 / 上传) + 2-Col 示例 Grid */}
          <aside className="w-full lg:w-[228px] shrink-0 flex flex-col gap-3 min-h-0 overflow-y-auto pr-0.5">
            {/* Top Active Source Square Card */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileChange(e.dataTransfer.files?.[0]);
              }}
              className="relative w-full aspect-square rounded-2xl overflow-hidden bg-white dark:bg-[#1c1d24] border border-[#E7E5E0] dark:border-white/10 shadow-xs group shrink-0"
            >
              {srcUrl ? (
                <img
                  src={srcUrl}
                  alt={srcName}
                  className="w-full h-full object-cover block"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#6B655F] dark:text-slate-400 cursor-pointer"
                >
                  <Upload size={20} />
                  <span className="text-[12px] font-semibold">上传图片</span>
                </button>
              )}

              {/* Clean bottom overlay actions on source card */}
              <div className="absolute inset-x-2 bottom-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAiBarOpen((v) => !v)}
                  className={`flex-1 h-8 px-2 rounded-lg text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 backdrop-blur-md transition-colors cursor-pointer ${
                    aiBarOpen
                      ? 'bg-[#111318] text-white'
                      : 'bg-white/90 dark:bg-[#1c1d24]/90 text-[#1A1817] dark:text-white hover:bg-white'
                  }`}
                >
                  <Sparkles size={12} />
                  <span>AI 生图</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 h-8 px-2 rounded-lg bg-white/90 dark:bg-[#1c1d24]/90 hover:bg-white text-[#1A1817] dark:text-white text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 backdrop-blur-md transition-colors cursor-pointer"
                >
                  <Upload size={12} />
                  <span>换图</span>
                </button>
              </div>
            </div>

            {/* Inline AI Prompt Box (generates craft-relevant FLAT 2D source artwork) */}
            {aiBarOpen && (
              <div className="bg-white dark:bg-[#1c1d24] border border-[#D8D5CE] dark:border-white/15 rounded-xl p-2 flex flex-col gap-1.5 shrink-0">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAiGenerateSource();
                  }}
                  placeholder={`描述${plugin.shortTitle}平面原图，如：${plugin.samples[0]?.name.replace(/（原图）$/, '') || '主题插画'}`}
                  className="w-full bg-transparent text-[12px] text-[#1A1817] dark:text-white outline-none placeholder:text-[#9A938A]"
                />
                {plugin.samples.some((s) => s.aiPrompt) && (
                  <div className="flex flex-wrap gap-1">
                    {plugin.samples.map((s, idx) =>
                      s.aiPrompt ? (
                        <button
                          key={`${s.name}-chip-${idx}`}
                          type="button"
                          onClick={() => handleAiGenerateSource(s.aiPrompt)}
                          className="px-1.5 py-0.5 rounded-md bg-[#F3F2EE] dark:bg-white/8 hover:bg-[#E7E5E0] dark:hover:bg-white/15 text-[10.5px] text-[#5C564F] dark:text-slate-300 truncate max-w-full cursor-pointer transition-colors"
                        >
                          {s.name.replace(/（原图）$/, '')}
                        </button>
                      ) : null
                    )}
                  </div>
                )}
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={() => handleAiGenerateSource()}
                  className="w-full h-7.5 rounded-lg bg-[#111318] dark:bg-white text-white dark:text-[#111318] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {aiGenerating ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                  <span>{aiGenerating ? '生成平面原图中...' : 'AI 生成平面原图'}</span>
                </button>
              </div>
            )}

            {/* 示例 2-Column Grid (craft-matched flat 2D originals only) */}
            <div className="flex flex-col gap-2">
              <div className="text-[12.5px] font-bold text-[#1A1817] dark:text-slate-200 px-0.5">
                示例原图
              </div>
              <div className="grid grid-cols-3 lg:grid-cols-2 gap-2">
                {plugin.samples.map((s, idx) => (
                  <button
                    key={`${s.name}-${idx}`}
                    type="button"
                    title={s.name}
                    onClick={() => loadSourceImage(s.url, s.name, idx, plugin.supportsSelection)}
                    className={`aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-white dark:bg-[#1c1d24] ${
                      activeSampleIdx === idx
                        ? 'border-[#111318] dark:border-white shadow-xs'
                        : 'border-transparent hover:border-[#CFC9C0] dark:hover:border-white/30'
                    }`}
                  >
                    <img
                      src={s.url}
                      alt={s.name}
                      className="w-full h-full object-cover block"
                    />
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* CENTER STAGE: Clean Live Preview OR Inline Selection Workbench */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileChange(e.dataTransfer.files?.[0]);
            }}
            className="flex-1 min-w-0 min-h-[380px] bg-white dark:bg-[#1b1c23] border border-[#ECEAE5] dark:border-white/10 rounded-[18px] overflow-hidden relative flex flex-col"
          >
            {!srcUrl ? (
              <div className="flex-1 grid place-items-center p-8 text-center">
                <div className="flex flex-col items-center gap-3 text-[#6B655F] dark:text-slate-400">
                  <b className="text-[15px] text-[#1A1817] dark:text-slate-100">先选一张图</b>
                  <span className="text-[12.5px]">点击左侧示例、AI 生图或直接拖入图片</span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-1 px-5 py-2.5 rounded-xl border border-dashed border-[#CFC9C0] dark:border-white/25 text-[#1A1817] dark:text-white font-semibold text-[13px] hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload size={15} />
                    <span>选择图片</span>
                  </button>
                </div>
              </div>
            ) : mode === 'select' && supportsSelection ? (
              /* Inline Selection Mode right inside the center stage */
              <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[178px_1fr_1fr]">
                <aside className="border-b md:border-b-0 md:border-r border-[#ECEAE5] dark:border-white/10 p-3 flex flex-col gap-2 overflow-y-auto">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold">
                      {plugin.selectLabel || '选区'}工具
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={!canUndo}
                        onClick={handleUndo}
                        title="撤销"
                        className="w-7 h-7 rounded-lg border border-[#E9E6E0] dark:border-white/12 grid place-items-center text-[#6B655F] dark:text-slate-400 hover:border-[#111318] hover:text-[#111318] disabled:opacity-35 cursor-pointer"
                      >
                        <Undo2 size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={!canRedo}
                        onClick={handleRedo}
                        title="重做"
                        className="w-7 h-7 rounded-lg border border-[#E9E6E0] dark:border-white/12 grid place-items-center text-[#6B655F] dark:text-slate-400 hover:border-[#111318] hover:text-[#111318] disabled:opacity-35 cursor-pointer"
                      >
                        <Redo2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="flex bg-[#F1EFEB] dark:bg-white/6 p-[3px] rounded-[9px] gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setBrushMode('add');
                        setColorPickMode(false);
                      }}
                      className={`flex-1 py-1.5 rounded-[7px] text-[12px] font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        brushMode === 'add' && !colorPickMode
                          ? 'bg-white dark:bg-[#2a2c38] text-[#1A1817] dark:text-white shadow-xs'
                          : 'text-[#6B655F] dark:text-slate-400'
                      }`}
                    >
                      <Plus size={12} />
                      <span>添加</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBrushMode('erase');
                        setColorPickMode(false);
                      }}
                      className={`flex-1 py-1.5 rounded-[7px] text-[12px] font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        brushMode === 'erase' && !colorPickMode
                          ? 'bg-white dark:bg-[#2a2c38] text-[#1A1817] dark:text-white shadow-xs'
                          : 'text-[#6B655F] dark:text-slate-400'
                      }`}
                    >
                      <Minus size={12} />
                      <span>移除</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setColorPickMode(false);
                      runAutoSelect(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-[9px] border border-[#E9E6E0] dark:border-white/10 bg-[#FAF9F7] dark:bg-white/4 hover:border-[#111318] text-left text-[12px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Sparkles size={13} />
                    <span>自动选区</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setColorPickMode((v) => {
                        const next = !v;
                        onToast(next ? '点击原图选取相近颜色区域' : '已切回画笔涂抹');
                        return next;
                      });
                    }}
                    className={`w-full px-2.5 py-2 rounded-[9px] border text-left text-[12px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                      colorPickMode
                        ? 'border-[#111318] bg-[#111318] text-white dark:bg-white dark:text-[#111318]'
                        : 'border-[#E9E6E0] dark:border-white/10 bg-[#FAF9F7] dark:bg-white/4 hover:border-[#111318]'
                    }`}
                  >
                    <Pipette size={13} />
                    <span>颜色选择</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleInvertMask}
                    className="w-full px-2.5 py-2 rounded-[9px] border border-[#E9E6E0] dark:border-white/10 bg-[#FAF9F7] dark:bg-white/4 hover:border-[#111318] text-left text-[12px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <FlipHorizontal2 size={13} />
                    <span>反选</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearMask}
                    className="w-full px-2.5 py-2 rounded-[9px] border border-[#E9E6E0] dark:border-white/10 bg-[#FAF9F7] dark:bg-white/4 hover:border-rose-400 hover:text-rose-600 text-left text-[12px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>清空选区</span>
                  </button>

                  <div className="rounded-[9px] border border-[#E9E6E0] dark:border-white/10 bg-[#FAF9F7] dark:bg-white/4 p-2.5 flex flex-col gap-1.5 mt-1">
                    <div className="flex items-center justify-between text-[11.5px] font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <Paintbrush size={12} />
                        画笔大小
                      </span>
                      <span className="font-mono-num">{brushSize}</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={140}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-full accent-[#111318] dark:accent-white"
                    />
                  </div>

                  <div className="flex-1" />

                  <button
                    type="button"
                    onClick={() => setMode('preview')}
                    className="w-full h-9 rounded-[9px] bg-[#111318] dark:bg-white text-white dark:text-[#111318] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Check size={14} />
                    <span>完成{plugin.selectLabel || '选区'}</span>
                  </button>
                </aside>

                {/* Original image for brushing / color picking */}
                <div className="flex flex-col min-w-0 relative border-b md:border-b-0 md:border-r border-[#ECEAE5] dark:border-white/10">
                  <div className="px-3 py-2 border-b border-[#ECEAE5] dark:border-white/10 text-[11.5px] text-[#6B655F] dark:text-slate-400 flex items-center justify-between">
                    <span>原图 · {colorPickMode ? '点击选色' : '涂抹选区'}</span>
                    {zoom !== 1 && (
                      <button
                        type="button"
                        onClick={() => setZoom(1)}
                        className="text-[11px] text-[#1A1817] dark:text-white hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw size={11} />
                        <span>还原</span>
                      </button>
                    )}
                  </div>
                  <div className="flex-1 grid place-items-center overflow-auto p-3 bg-[#FAF9F7] dark:bg-[#16171d]">
                    <div
                      ref={origPaneRef}
                      onContextMenu={(e) => e.preventDefault()}
                      onPointerEnter={() => {
                        if (cursorRef.current && !colorPickMode) {
                          cursorRef.current.style.display = 'block';
                        }
                      }}
                      onPointerLeave={() => {
                        if (cursorRef.current) cursorRef.current.style.display = 'none';
                        handlePanePointerUp();
                      }}
                      onPointerDown={handlePanePointerDown}
                      onPointerMove={handlePanePointerMove}
                      onPointerUp={handlePanePointerUp}
                      style={{ transform: `scale(${zoom})` }}
                      className={`w-full max-w-[290px] aspect-square relative rounded-xl overflow-hidden shadow-md bg-white transition-transform duration-150 touch-none select-none ${
                        colorPickMode ? 'cursor-crosshair' : 'cursor-none'
                      }`}
                    >
                      <img
                        src={srcUrl}
                        alt="原图"
                        className="w-full h-full object-cover block pointer-events-none [filter:brightness(0.45)_saturate(0.65)]"
                      />
                      <div style={maskStyle} className="absolute inset-0 pointer-events-none">
                        <img
                          src={srcUrl}
                          alt=""
                          className="w-full h-full object-cover block [filter:brightness(1.06)_saturate(1.12)]"
                        />
                        <div className="absolute inset-0 bg-[#5B46D6]/22 ring-2 ring-inset ring-white/75" />
                      </div>
                      <div
                        ref={cursorRef}
                        className="hidden absolute rounded-full border-[1.5px] border-[#111318] bg-white/20 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
                      />
                    </div>
                  </div>
                  <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-white dark:bg-[#23252e] border border-[#E9E6E0] dark:border-white/12 rounded-[9px] px-1.5 py-0.5 text-[11px] text-[#6B655F] dark:text-slate-300 shadow-xs">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
                      className="w-6 h-6 grid place-items-center hover:text-[#111318] cursor-pointer"
                    >
                      −
                    </button>
                    <span className="font-mono-num w-10 text-center">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
                      className="w-6 h-6 grid place-items-center hover:text-[#111318] cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Synchronized live preview */}
                <div className="hidden md:flex flex-col min-w-0">
                  <div className="px-3 py-2 border-b border-[#ECEAE5] dark:border-white/10 text-[11.5px] text-[#6B655F] dark:text-slate-400 flex items-center justify-between gap-2">
                    <span>实时预览</span>
                    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F1EFEB] dark:bg-white/8">
                      <button
                        type="button"
                        onClick={() => setSelectIsolateCutout(false)}
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors ${
                          !selectIsolateCutout
                            ? 'bg-white dark:bg-[#2a2c38] text-[#1A1817] dark:text-white shadow-xs'
                            : 'text-[#6B655F] dark:text-slate-400'
                        }`}
                      >
                        叠加原图
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectIsolateCutout(true)}
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors ${
                          selectIsolateCutout
                            ? 'bg-white dark:bg-[#2a2c38] text-[#1A1817] dark:text-white shadow-xs'
                            : 'text-[#6B655F] dark:text-slate-400'
                        }`}
                      >
                        仅看抠出层
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 grid place-items-center overflow-auto p-3 bg-[#FAF9F7] dark:bg-[#16171d]">
                    <div
                      style={{ transform: `scale(${zoom})` }}
                      className="w-full flex justify-center transition-transform duration-150"
                    >
                      {selectIsolateCutout ? (
                        <div
                          className="relative w-full max-w-[290px] aspect-square rounded-2xl overflow-hidden border border-[#E9E6E0] dark:border-white/15 shadow-md"
                          style={{
                            backgroundImage:
                              'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
                            backgroundSize: '16px 16px',
                            backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                            backgroundColor: '#f8fafc',
                          }}
                        >
                          <div style={maskStyle} className="absolute inset-0">
                            <img
                              src={srcUrl}
                              alt="抠出效果层"
                              className="w-full h-full object-cover block [filter:saturate(1.22)_contrast(1.06)]"
                            />
                            <div className="absolute inset-0 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.65)]" />
                          </div>
                        </div>
                      ) : (
                        renderLivePreview(true)
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : !effectGenerated ? (
              /* Stage 1: Pure Flat 2D Source Stage (strictly before craft effect generation) */
              <div className="flex-1 grid place-items-center p-6 relative">
                <div className="flex flex-col items-center gap-3 w-full">
                  <div
                    className="relative w-full max-w-[410px] aspect-square rounded-2xl overflow-hidden bg-white dark:bg-[#15161c] border border-[#ECEAE5] dark:border-white/10 shadow-xs select-none"
                    style={
                      plugin.previewMode === 'lightbox'
                        ? (() => {
                            const safeW = Math.max(50, Math.min(400, customWidthMm || 210));
                            const safeH = Math.max(50, Math.min(400, customHeightMm || 297));
                            const ratio = safeW / safeH;
                            const maxBox = 390;
                            const frameW = ratio >= 1 ? maxBox : Math.max(180, Math.round(maxBox * ratio));
                            const frameH = ratio >= 1 ? Math.max(180, Math.round(maxBox / ratio)) : maxBox;
                            return { width: `${frameW}px`, height: `${frameH}px`, maxWidth: '100%' };
                          })()
                        : undefined
                    }
                  >
                    <img
                      src={srcUrl}
                      alt={srcName}
                      draggable={false}
                      className="block w-full h-full object-cover select-none"
                    />
                    <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-black/60 text-white text-[11px] font-medium backdrop-blur-xs pointer-events-none">
                      平面原图
                    </span>
                    {generatingEffect && (
                      <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px] grid place-items-center">
                        <div className="px-4 py-2 rounded-xl bg-white/95 dark:bg-[#1c1d24]/95 text-[#1A1817] dark:text-white text-[12.5px] font-semibold inline-flex items-center gap-2 shadow-lg">
                          <Loader2 size={14} className="animate-spin" />
                          <span>正在生成{plugin.shortTitle}效果...</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* Stage 2: Generated Craft Effect Preview Stage */
              <div className="flex-1 grid place-items-center p-6 relative">
                {renderLivePreview(false)}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Real Physical Parameters Only + Bottom 去打印 CTA */}
          <aside className="w-full lg:w-[252px] shrink-0 flex flex-col justify-between gap-4 min-h-0">
            <div className="flex flex-col gap-4 overflow-y-auto pr-0.5">
              {/* 1. Lightbox Custom Frame Size (画框尺寸 + 自定义宽高 mm) */}
              {plugin.previewMode === 'lightbox' && (
                <div className="flex flex-col gap-3 pb-4 border-b border-[#E7E5E0] dark:border-white/10">
                  <div className="text-[13px] font-bold text-[#1A1817] dark:text-white">
                    画框尺寸
                  </div>
                  <div className="grid grid-cols-4 gap-1 bg-[#ECEAE5] dark:bg-white/8 p-1 rounded-[10px]">
                    {(['A4', 'A5', '方形', '自定义'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleSelectLightboxPreset(sz)}
                        className={`py-1.5 rounded-[7px] text-[12px] font-semibold transition-all cursor-pointer ${
                          sizePreset === sz
                            ? 'bg-white dark:bg-[#2a2c38] text-[#1A1817] dark:text-white shadow-xs'
                            : 'text-[#6B655F] dark:text-slate-400 hover:text-[#1A1817] dark:hover:text-white'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11.5px] text-[#6B655F] dark:text-slate-400">
                        宽 (mm)
                      </span>
                      <input
                        type="number"
                        min={50}
                        max={400}
                        value={customWidthMm}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setCustomWidthMm(Number.isFinite(v) ? v : 210);
                          setSizePreset('自定义');
                        }}
                        onBlur={() =>
                          setCustomWidthMm((v) => Math.max(50, Math.min(400, Math.round(v || 210))))
                        }
                        className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#1c1d24] border border-[#E2DFD9] dark:border-white/15 text-[13px] font-mono-num text-[#1A1817] dark:text-white outline-none focus:border-[#111318] dark:focus:border-white"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11.5px] text-[#6B655F] dark:text-slate-400">
                        高 (mm)
                      </span>
                      <input
                        type="number"
                        min={50}
                        max={400}
                        value={customHeightMm}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setCustomHeightMm(Number.isFinite(v) ? v : 297);
                          setSizePreset('自定义');
                        }}
                        onBlur={() =>
                          setCustomHeightMm((v) => Math.max(50, Math.min(400, Math.round(v || 297))))
                        }
                        className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#1c1d24] border border-[#E2DFD9] dark:border-white/15 text-[13px] font-mono-num text-[#1A1817] dark:text-white outline-none focus:border-[#111318] dark:focus:border-white"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* 2. Real Hardware Ink/Foil Choices (ONLY glow / fluo / foil have styles[]) */}
              {plugin.styles.length > 0 && (
                <div className="flex flex-col gap-2.5 pb-4 border-b border-[#E7E5E0] dark:border-white/10">
                  <div className="text-[13px] font-bold text-[#1A1817] dark:text-white">
                    {hardwareChoiceTitle}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {plugin.styles.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setStyleId(opt.id);
                          if (plugin.previewMode === 'fluo' || plugin.previewMode === 'glow') {
                            setLampOn(true);
                          }
                        }}
                        className={`flex-1 min-w-[68px] h-9 px-3 rounded-[9px] border text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          styleId === opt.id
                            ? 'border-[#111318] dark:border-white bg-[#111318] dark:bg-white text-white dark:text-[#111318]'
                            : 'border-[#E2DFD9] dark:border-white/12 bg-white dark:bg-[#1c1d24] text-[#1A1817] dark:text-slate-200 hover:border-[#9A938A]'
                        }`}
                      >
                        {opt.swatch && (
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                            style={{ background: opt.swatch }}
                          />
                        )}
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Physical Height Slider (Relief / Enamel / Gem / Oilpaint / Embroidery / Crystal) */}
              {supportsReliefSlider && (
                <div className="flex flex-col gap-2 pb-4 border-b border-[#E7E5E0] dark:border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-[#1A1817] dark:text-white">
                      {reliefSliderLabel}
                    </span>
                    <span className="text-[13px] font-bold font-mono-num text-[#1A1817] dark:text-white">
                      {reliefHeightMm.toFixed(1)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={2.5}
                    step={0.1}
                    value={reliefHeightMm}
                    onChange={(e) => setReliefHeightMm(Number(e.target.value))}
                    className="w-full accent-[#111318] dark:accent-white cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-[11px] font-mono-num text-[#8C857D] dark:text-slate-400">
                    <span>0.2 mm</span>
                    <span>2.5 mm</span>
                  </div>
                </div>
              )}

              {/* 4. Region Selection Controls (for gem / nacre / foil / fluo / quicksand) */}
              {supportsSelection && (
                <div className="flex flex-col gap-2 pb-4 border-b border-[#E7E5E0] dark:border-white/10">
                  <div className="text-[13px] font-bold text-[#1A1817] dark:text-white">
                    局部选区
                  </div>
                  <button
                    type="button"
                    disabled={!srcUrl}
                    onClick={() => {
                      setMode((m) => (m === 'select' ? 'preview' : 'select'));
                      setZoom(1);
                    }}
                    className={`w-full h-9 px-3 rounded-[10px] border text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 ${
                      mode === 'select'
                        ? 'border-[#111318] bg-[#111318] text-white dark:border-white dark:bg-white dark:text-[#111318]'
                        : 'border-[#E2DFD9] dark:border-white/15 bg-white dark:bg-[#1c1d24] text-[#1A1817] dark:text-white hover:border-[#111318]'
                    }`}
                  >
                    <Paintbrush size={13.5} />
                    <span>
                      {mode === 'select'
                        ? `完成${plugin.selectLabel || '选区'}`
                        : `调整${plugin.selectLabel || '选区'}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!srcUrl}
                    onClick={() => runAutoSelect(false)}
                    className="w-full h-8.5 px-3 rounded-[9px] bg-[#ECEAE5]/80 dark:bg-white/8 hover:bg-[#E2DFD9] dark:hover:bg-white/12 text-[#1A1817] dark:text-slate-200 text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45"
                  >
                    <Sparkles size={12.5} />
                    <span>重新自动识别主体</span>
                  </button>
                </div>
              )}

              {/* Compact Print Summary Card matching clean reference */}
              <div className="rounded-xl bg-[#EFEFED] dark:bg-white/6 p-3 flex flex-col gap-1.5 text-[11.5px] text-[#5C564F] dark:text-slate-300">
                <div className="font-bold text-[12px] text-[#1A1817] dark:text-white">
                  打印配置
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#7A746C] dark:text-slate-400">基材</span>
                  <span className="font-medium text-right truncate">{plugin.material.name}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#7A746C] dark:text-slate-400">墨水</span>
                  <span className="font-medium text-right truncate">{plugin.ink.channels}</span>
                </div>
              </div>
            </div>

            {/* Bottom Primary CTA: Stage 1 Generate Craft Effect -> Stage 2 Import to Canvas */}
            <div className="flex flex-col gap-2 pt-2 shrink-0">
              {!effectGenerated ? (
                <button
                  type="button"
                  disabled={!srcUrl || generatingEffect}
                  onClick={handleGenerateCraftEffect}
                  className="w-full h-11 rounded-xl bg-[#0D1117] hover:bg-[#1e242d] dark:bg-white dark:hover:bg-slate-100 text-white dark:text-[#0D1117] text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow-xs"
                >
                  {generatingEffect ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Sparkles size={15} />
                  )}
                  <span>{generatingEffect ? '正在生成...' : plugin.genLabel}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!srcUrl || exporting}
                    onClick={handleExport}
                    className="w-full h-11 rounded-xl bg-[#0D1117] hover:bg-[#1e242d] dark:bg-white dark:hover:bg-slate-100 text-white dark:text-[#0D1117] text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow-xs"
                  >
                    {exporting && <Loader2 size={15} className="animate-spin" />}
                    <span>{exporting ? '正在导入...' : '导入画布'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!srcUrl || generatingEffect || exporting}
                    onClick={handleGenerateCraftEffect}
                    className="w-full h-8.5 rounded-lg border border-[#E2DFD9] dark:border-white/15 bg-white dark:bg-[#1c1d24] hover:border-[#111318] dark:hover:border-white/40 text-[#5C564F] dark:text-slate-300 text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45"
                  >
                    <RotateCcw size={12.5} />
                    <span>重新生成效果</span>
                  </button>
                </>
              )}
            </div>
          </aside>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFileChange(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
};
