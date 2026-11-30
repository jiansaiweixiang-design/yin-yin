import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Lightbulb, Maximize2, Moon, RotateCcw, Sparkles, Sun } from 'lucide-react';
import { CanvasObject, DeviceType, MaterialSpec, ProjectTab } from '../types/studio';
import {
  extractLightboxLineartDataUrl,
  extractQuicksandForegroundDataUrl,
} from '../utils/imageProcessor';

export type PreviewInkSlot = 'w' | 'c' | 'v';

interface PrintParam3DPreviewProps {
  project: ProjectTab;
  detailObj?: CanvasObject | null;
  effectiveCraftDev: DeviceType;
  craftId: string | null;
  craftName: string;
  material: MaterialSpec;
  inkModeLabel: string;
  inkSeq: PreviewInkSlot[];
  modeHasVarnish: boolean;
  embedded?: boolean;
  onOpenPreview?: () => void;
  onToggleLightboxLit?: (lit: boolean) => void;
}

type MiniEnv = 'studio' | 'lit' | 'uv' | 'dark';

const QUICKSAND_PALETTES = {
  gold: ['#fef08a', '#f59e0b', '#fbbf24', '#ffffff'],
  pink: ['#fbcfe8', '#f472b6', '#f9a8d4', '#fde68a'],
  blue: ['#bae6fd', '#38bdf8', '#e0f2fe', '#a5f3fc'],
} as const;

const SAND_PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  x: (i * 37 + 11) % 88 + 6,
  y: (i * 53 + 17) % 82 + 9,
  size: i % 4 === 0 ? 3.5 : i % 2 === 0 ? 2.4 : 1.7,
  depth: ((i * 19) % 10) / 10,
}));

export const PrintParam3DPreview: React.FC<PrintParam3DPreviewProps> = ({
  project,
  detailObj,
  effectiveCraftDev,
  craftId,
  craftName,
  material,
  inkModeLabel,
  inkSeq,
  modeHasVarnish,
  embedded = false,
  onOpenPreview,
  onToggleLightboxLit,
}) => {
  const uid = useId().replace(/:/g, '');
  const cid = effectiveCraftDev === 'r' ? (craftId === 'engr' ? 'engr' : 'cut') : craftId || 'print';

  const defaultEnv: MiniEnv =
    cid === 'fluo'
      ? 'uv'
      : cid === 'glow'
      ? 'dark'
      : cid === 'lightbox'
      ? project.lightboxLit === false
        ? 'studio'
        : 'lit'
      : 'studio';

  const [env, setEnv] = useState<MiniEnv>(defaultEnv);
  const [rot, setRot] = useState<{ yaw: number; pitch: number }>({ yaw: -16, pitch: 13 });
  const [autoLineartUrl, setAutoLineartUrl] = useState<string | null>(null);
  const [autoFgUrl, setAutoFgUrl] = useState<string | null>(null);
  const [lentViewSide, setLentViewSide] = useState<'bottom' | 'top'>('bottom');
  const dragRef = useRef<{
    startX: number;
    startY: number;
    baseYaw: number;
    basePitch: number;
  } | null>(null);

  // Sync environment & lenticular viewing face when craft or lightbox switch changes
  useEffect(() => {
    if (cid === 'fluo') setEnv('uv');
    else if (cid === 'glow') setEnv('dark');
    else if (cid === 'lightbox') setEnv(project.lightboxLit === false ? 'studio' : 'lit');
    else setEnv('studio');
    if (cid === 'lent') setLentViewSide('bottom');
  }, [cid, project.lightboxLit]);

  const artworkSrc =
    detailObj?.kind === 'image'
      ? detailObj.imageUrl || project.im.src
      : project.im.src;

  // Auto-generate real lineart preview for Lightbox (lights-off = lineart only; lights-on = color + lineart)
  useEffect(() => {
    if (cid !== 'lightbox' || !artworkSrc) return;
    if (project.lightboxLineartUrl) {
      setAutoLineartUrl(project.lightboxLineartUrl);
      return;
    }
    let cancelled = false;
    extractLightboxLineartDataUrl(artworkSrc, project.lightboxLineThreshold ?? 52)
      .then((url) => {
        if (!cancelled) setAutoLineartUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cid, artworkSrc, project.lightboxLineartUrl, project.lightboxLineThreshold]);

  // Auto-generate real background-removed foreground cutout for Quicksand (front plate cutout + back plate mirrored full)
  useEffect(() => {
    if (cid !== 'quicksand' || !artworkSrc) return;
    if (project.quicksandFgUrl) {
      setAutoFgUrl(project.quicksandFgUrl);
      return;
    }
    let cancelled = false;
    extractQuicksandForegroundDataUrl(artworkSrc, 44)
      .then((url) => {
        if (!cancelled) setAutoFgUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cid, artworkSrc, project.quicksandFgUrl]);

  const lightboxLineartSrc = project.lightboxLineartUrl || autoLineartUrl;
  const quicksandFgSrc = project.quicksandFgUrl || autoFgUrl;
  const quicksandLayerView = project.quicksandPreviewLayer ?? 'both';

  const isLenticular = cid === 'lent' || cid === 'relief_lent';
  const isLaser = effectiveCraftDev === 'r';
  const pp = project.pp;
  const lz = project.lz;

  const hasWhite = inkSeq.includes('w');
  const hasColor = inkSeq.includes('c');
  const isStackedInk = pp.inkMode.endsWith('_stack');

  const whitePasses = hasWhite ? Math.max(1, pp.whitePasses || 1) : 0;
  const colorPasses = hasColor ? Math.max(1, pp.colorPasses || 1) : 0;
  const varnishPasses = modeHasVarnish ? Math.max(1, pp.varnishPasses || 1) : 0;

  // Compute physical relief/extrusion height in visual pixels
  const oilLayers = project.oilPaintLayers ?? Math.max(2, pp.whitePasses || 5);
  const embLayers = project.embroideryLayers ?? Math.max(2, pp.whitePasses || 4);
  const enamelLayers = project.enamelLayers ?? Math.max(2, pp.whitePasses || 5);

  const reliefCrafts = new Set([
    'relief',
    'oilpaint',
    'embroidery',
    'enamel',
    'woodgrain',
    'stonegrain',
    'gem',
    'relief_lent',
  ]);
  const effectiveReliefMm = useMemo(() => {
    if (isLaser) return 0;
    if (cid === 'relief_lent') return project.rz.reliefTotalHeight ?? 0.8;
    if (cid === 'oilpaint') return Math.min(3.0, Math.max(0.4, oilLayers * 0.24));
    if (cid === 'embroidery') return Math.min(2.4, Math.max(0.35, embLayers * 0.2));
    if (cid === 'enamel') return Math.min(3.0, Math.max(0.4, enamelLayers * 0.24));
    if (cid === 'crystal') {
      return Math.min(1.4, whitePasses * 0.08 + colorPasses * 0.06 + varnishPasses * 0.22);
    }
    if (reliefCrafts.has(cid)) return Math.max(0.2, pp.reliefHeight || 0.8);
    if (isStackedInk) return Math.min(3.5, (whitePasses + varnishPasses) * 0.28);
    return Math.min(1.2, (whitePasses + colorPasses + varnishPasses) * 0.08);
  }, [
    cid,
    isLaser,
    isStackedInk,
    pp.reliefHeight,
    project.rz.reliefTotalHeight,
    oilLayers,
    embLayers,
    enamelLayers,
    whitePasses,
    colorPasses,
    varnishPasses,
  ]);

  const slabEdgePx = Math.round(
    Math.min(16, Math.max(4, (project.thickness || 3) * 1.15 + effectiveReliefMm * 2.2))
  );

  // Lenticular frame index driven live by yaw/pitch drag
  const lentFrames = project.rz.frames;
  const lentDir = project.rz.dir ?? 0; // 0 vertical, 1 horizontal
  const lentProgress =
    lentDir === 0
      ? Math.max(0, Math.min(1, (rot.yaw + 40) / 80))
      : Math.max(0, Math.min(1, (rot.pitch + 24) / 48));
  const lentIdx =
    lentFrames.length > 0
      ? Math.min(lentFrames.length - 1, Math.floor(lentProgress * lentFrames.length))
      : 0;
  const activeSrc =
    isLenticular && lentFrames[lentIdx]?.url ? lentFrames[lentIdx].url : artworkSrc;

  // Specular highlight position driven by live 3D angle
  const lightPosPct = Math.max(8, Math.min(92, 50 + rot.yaw * 1.15 - rot.pitch * 0.55));
  const shadowX = Math.round(-rot.yaw * 0.36);
  const shadowY = Math.round(8 + rot.pitch * 0.38 + effectiveReliefMm * 2.2);

  // Build real-time CSS image filter responding to EVERY print/craft/laser parameter
  const imageFilter = useMemo(() => {
    const parts: string[] = [];

    if (isLaser) {
      const burnStrength = Math.max(0.35, Math.min(1.6, (lz.power / 75) * (1 + (lz.passes - 1) * 0.25) * (50 / Math.max(12, lz.speed))));
      if (lz.mode === 1 || cid === 'engr') {
        parts.push(`grayscale(1) sepia(0.68) contrast(${(1.05 + burnStrength * 0.45).toFixed(2)}) brightness(${Math.max(0.45, 1.12 - burnStrength * 0.28).toFixed(2)})`);
      } else {
        parts.push(`grayscale(1) contrast(${(1.25 + burnStrength * 0.3).toFixed(2)}) brightness(0.95)`);
      }
      return parts.join(' ');
    }

    // Ink mode effects
    if (hasWhite && !hasColor && !modeHasVarnish) {
      // 仅白墨
      parts.push(`grayscale(1) brightness(${(1.55 + whitePasses * 0.08).toFixed(2)}) contrast(1.4)`);
    } else if (modeHasVarnish && !hasColor && !hasWhite) {
      // 仅光油
      parts.push(`grayscale(1) contrast(1.25) brightness(1.18) opacity(0.32)`);
    } else {
      // Color saturation scales with colorPasses & white base
      const satBoost =
        (hasColor ? 0.94 + Math.min(4, colorPasses) * 0.08 : 0.2) *
        (!hasWhite && cid !== 'enamel' ? 0.86 : 1.0);
      const brightBoost = !hasWhite && cid !== 'enamel' && material.id !== 2 && material.id !== 8 ? 0.9 : 1.0;
      const qualityContrast = pp.quality === 2 ? 1.06 : pp.quality === 0 ? 0.96 : 1.0;
      parts.push(`saturate(${satBoost.toFixed(2)}) brightness(${brightBoost.toFixed(2)}) contrast(${qualityContrast.toFixed(2)})`);
    }

    // Craft & lighting modifiers
    if (cid === 'lightbox') {
      const isLit = env === 'lit';
      const isDouble = (project.lightboxLayerMode ?? 'double') === 'double';
      if (isLit) {
        parts.push(`brightness(${isDouble ? 1.32 : 1.44}) contrast(${isDouble ? 1.18 : 1.04}) saturate(${isDouble ? 1.35 : 1.15})`);
      } else {
        parts.push(`brightness(${isDouble ? 0.95 : 0.72}) contrast(${isDouble ? 1.04 : 0.85})`);
      }
    } else if (cid === 'fluo' && env === 'uv') {
      const lvl = project.fluoIntensity === 'vivid' ? 1.75 : project.fluoIntensity === 'soft' ? 1.28 : 1.5;
      parts.push(`saturate(${lvl}) brightness(1.18) contrast(1.18)`);
    } else if (cid === 'glow' && env === 'dark') {
      const glowBoost = 1 + Math.min(3, varnishPasses) * 0.14;
      parts.push(`brightness(${(0.75 * glowBoost).toFixed(2)}) saturate(1.4) hue-rotate(48deg) contrast(1.2)`);
    } else if (cid === 'oilpaint') {
      parts.push(`contrast(${(1.06 + effectiveReliefMm * 0.07).toFixed(2)}) saturate(1.16)`);
    } else if (cid === 'woodgrain') {
      parts.push(`sepia(0.28) saturate(1.08) contrast(${(1.05 + effectiveReliefMm * 0.08).toFixed(2)})`);
    } else if (cid === 'stonegrain') {
      parts.push(`saturate(0.72) contrast(${(1.12 + effectiveReliefMm * 0.09).toFixed(2)})`);
    } else if (cid === 'enamel') {
      parts.push(`saturate(1.26) contrast(${(1.08 + effectiveReliefMm * 0.08).toFixed(2)}) brightness(1.04)`);
    }

    // Live SVG bump/emboss filter for textured/relief crafts (including AI enamel heightmap & AI oilpaint)
    if (
      cid === 'relief' ||
      cid === 'enamel' ||
      cid === 'oilpaint' ||
      cid === 'embroidery' ||
      cid === 'woodgrain' ||
      cid === 'stonegrain'
    ) {
      parts.push(`url(#bump-${uid})`);
    }

    return parts.join(' ');
  }, [
    isLaser,
    lz.power,
    lz.passes,
    lz.speed,
    lz.mode,
    cid,
    hasWhite,
    hasColor,
    modeHasVarnish,
    whitePasses,
    colorPasses,
    varnishPasses,
    material.id,
    pp.quality,
    env,
    project.lightboxLayerMode,
    project.fluoIntensity,
    project.enamelStyle,
    effectiveReliefMm,
    uid,
  ]);

  // Procedural surface overlay for craft textures (stitch, wood, stone, oil, lenticular, crystal, foil, nacre)
  const craftTextureOverlay = useMemo((): React.CSSProperties | null => {
    const strength = Math.min(0.62, 0.18 + effectiveReliefMm * 0.14);

    if (cid === 'oilpaint') {
      return {
        backgroundImage: `repeating-linear-gradient(28deg, rgba(255,255,255,${(strength * 0.55).toFixed(2)}) 0px, rgba(0,0,0,${(strength * 0.35).toFixed(2)}) 1.5px, transparent 2.5px, transparent 5px)`,
        mixBlendMode: 'overlay',
      };
    }

    if (cid === 'embroidery') {
      return {
        backgroundImage: `repeating-linear-gradient(58deg, rgba(255,255,255,${(strength * 0.68).toFixed(2)}) 0px, rgba(0,0,0,${(strength * 0.4).toFixed(2)}) 1px, transparent 1.8px, transparent 3.2px)`,
        mixBlendMode: 'overlay',
      };
    }

    if (cid === 'woodgrain') {
      const style = project.woodGrainStyle ?? 'walnut';
      const deg = style === 'oak' ? 84 : style === 'brushed' ? 90 : 88;
      const gap = style === 'brushed' ? 3.5 : style === 'oak' ? 7 : 5.5;
      return {
        backgroundImage: `repeating-linear-gradient(${deg}deg, rgba(70,38,14,${(strength * 0.48).toFixed(2)}) 0px, rgba(255,236,204,${(strength * 0.38).toFixed(2)}) 1.2px, transparent 2.2px, transparent ${gap}px)`,
        mixBlendMode: 'soft-light',
      };
    }

    if (cid === 'stonegrain') {
      const style = project.stoneGrainStyle ?? 'slate';
      if (style === 'marble') {
        return {
          backgroundImage: `linear-gradient(128deg, transparent 24%, rgba(255,255,255,${(strength * 0.65).toFixed(2)}) 26%, transparent 29%, transparent 62%, rgba(30,41,59,${(strength * 0.45).toFixed(2)}) 64%, transparent 67%)`,
          mixBlendMode: 'overlay',
        };
      }
      const dotSize = style === 'travertine' ? 6 : 4;
      return {
        backgroundImage: `radial-gradient(rgba(0,0,0,${(strength * 0.52).toFixed(2)}) 1px, transparent 1.4px), radial-gradient(rgba(255,255,255,${(strength * 0.45).toFixed(2)}) 0.8px, transparent 1.2px)`,
        backgroundSize: `${dotSize}px ${dotSize}px, ${dotSize + 3}px ${dotSize + 3}px`,
        backgroundPosition: '0 0, 2px 2px',
        mixBlendMode: 'overlay',
      };
    }

    if (isLenticular && (cid !== 'lent' || lentViewSide === 'bottom')) {
      const ribGap = Math.max(2.5, Math.min(6, Math.round(320 / Math.max(50, project.rz.lpi || 75))));
      return {
        backgroundImage: `repeating-linear-gradient(${lentDir === 0 ? 90 : 0}deg, rgba(255,255,255,0.26) 0px, rgba(0,0,0,0.14) 1px, transparent 1.8px, transparent ${ribGap}px)`,
      };
    }

    return null;
  }, [
    cid,
    effectiveReliefMm,
    project.woodGrainStyle,
    project.stoneGrainStyle,
    isLenticular,
    lentViewSide,
    project.rz.lpi,
    lentDir,
  ]);

  // Stage backdrop based on active environment
  const stageBg =
    env === 'dark'
      ? 'radial-gradient(circle at 50% 45%, #11241a 0%, #070b0f 82%)'
      : env === 'uv'
      ? 'radial-gradient(circle at 50% 45%, #231147 0%, #0c071b 82%)'
      : env === 'lit'
      ? 'radial-gradient(circle at 50% 50%, #2a2417 0%, #10131a 82%)'
      : 'radial-gradient(circle at 50% 35%, var(--sf) 0%, var(--hv) 100%)';

  // Live concise parameter readout inside bottom-left of the 3D card
  const liveReadout = useMemo(() => {
    if (isLaser) {
      const modeName = ['切割', '雕刻', '划线'][lz.mode] ?? '切割';
      return `${modeName} · ${lz.power}% · ${lz.speed}mm/s · ${lz.passes}次`;
    }
    const parts: string[] = [];
    if (cid === 'lightbox') {
      parts.push(env === 'lit' ? '开灯 · 彩色+线稿' : '关灯 · 仅线稿');
      parts.push((project.lightboxLayerMode ?? 'double') === 'double' ? '彩白彩' : '单层透光');
    } else if (cid === 'quicksand') {
      parts.push(
        quicksandLayerView === 'front'
          ? '前景 · 抠背景正印'
          : quicksandLayerView === 'back'
          ? '后景 · 全图左右镜像'
          : '前景抠图 + 流沙 + 后景镜像'
      );
    } else if (cid === 'oilpaint') {
      parts.push(`AI 油画 · ${oilLayers} 层 · ${project.im.dp.gen === 2 ? '灰度图已就绪' : '待生成灰度图'}`);
    } else if (cid === 'enamel') {
      parts.push(`仿玻璃珐琅 · 免白墨光油浮雕`);
    } else if (cid === 'embroidery') {
      parts.push(`AI 无底刺绣 · ${embLayers} 层`);
    } else if (cid === 'relief' || cid === 'woodgrain' || cid === 'stonegrain') {
      parts.push(`立体 ${effectiveReliefMm.toFixed(1)}mm`);
    } else if (cid === 'crystal') {
      parts.push(inkModeLabel);
    } else if (cid === 'gem') {
      parts.push(`弧面 ${effectiveReliefMm.toFixed(1)}mm`);
    } else if (cid === 'lent') {
      parts.push(
        lentViewSide === 'bottom'
          ? `底面光栅观看 · ${lentDir === 0 ? '竖纹' : '横纹'} ${project.rz.lpi} LPI`
          : '顶面平滑印刷面 · 先彩后白封底'
      );
    } else if (isLenticular) {
      parts.push(`${lentDir === 0 ? '竖纹' : '横纹'} ${project.rz.lpi} LPI`);
    } else {
      parts.push(inkModeLabel);
    }

    if (modeHasVarnish && cid !== 'oilpaint' && cid !== 'enamel' && cid !== 'embroidery') {
      parts.push(pp.varnishFinish === 'glossy' ? '镜面光油' : '哑光');
    } else if (
      cid !== 'print' &&
      cid !== 'crystal' &&
      !isLenticular &&
      cid !== 'lightbox' &&
      cid !== 'quicksand' &&
      cid !== 'oilpaint' &&
      cid !== 'enamel' &&
      cid !== 'embroidery'
    ) {
      parts.push(inkModeLabel);
    }
    if (pp.mirror && cid !== 'quicksand' && cid !== 'lent') {
      parts.push('镜像');
    }
    return parts.join(' · ');
  }, [
    isLaser,
    lz.mode,
    lz.power,
    lz.speed,
    lz.passes,
    cid,
    env,
    project.lightboxLayerMode,
    project.quicksandColor,
    project.im.dp.gen,
    quicksandLayerView,
    oilLayers,
    embLayers,
    enamelLayers,
    effectiveReliefMm,
    isLenticular,
    lentViewSide,
    lentDir,
    project.rz.lpi,
    inkModeLabel,
    modeHasVarnish,
    pp.varnishFinish,
    pp.mirror,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseYaw: rot.yaw,
      basePitch: rot.pitch,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setRot({
      yaw: Math.max(-42, Math.min(42, Math.round(dragRef.current.baseYaw + dx * 0.45))),
      pitch: Math.max(-22, Math.min(28, Math.round(dragRef.current.basePitch - dy * 0.35))),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const enamelEdgeHex =
    project.enamelEdgeColor === 'silver'
      ? '#e2e8f0'
      : project.enamelEdgeColor === 'rosegold'
      ? '#f59e8b'
      : '#f5b942';

  const sandColors = QUICKSAND_PALETTES[project.quicksandColor ?? 'gold'];
  const isGlossyActive =
    (modeHasVarnish && pp.varnishFinish === 'glossy') ||
    cid === 'crystal' ||
    cid === 'gem' ||
    (cid === 'nacre' && (project.nacreTopGloss ?? true)) ||
    (cid === 'enamel' && (project.enamelStyle ?? 'glass') === 'glass');
  const isMatteActive = modeHasVarnish && pp.varnishFinish === 'matte' && !isGlossyActive;

  const bumpScale = Math.max(0.8, Math.min(4.8, effectiveReliefMm * 1.45));
  const bumpAzimuth = Math.round(45 - rot.yaw * 1.8);

  return (
    <div
      className={
        embedded
          ? 'flex flex-col'
          : 'px-3.5 pt-2.5 pb-2 border-b border-[var(--bd)] flex flex-col gap-1.5'
      }
    >
      {/* Compact Header (hidden in embedded inspector preview so top heightmap controls have clean space) */}
      {!embedded && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-semibold text-[var(--t1)]">3D 实时预览</span>
        <div className="flex items-center gap-1">
          {cid === 'lent' && (
            <button
              type="button"
              title="光栅画平滑面朝上先打彩色后打白色，需翻至底面光栅纹路侧才能看到变画效果"
              onClick={() => setLentViewSide((v) => (v === 'bottom' ? 'top' : 'bottom'))}
              className={`h-5.5 px-1.5 rounded-md border text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                lentViewSide === 'bottom'
                  ? 'border-[var(--ac)]/45 bg-[var(--acs)] text-[var(--ac)]'
                  : 'border-[var(--bd)] bg-[var(--sf)] text-[var(--t2)] hover:text-[var(--t1)]'
              }`}
            >
              <span>{lentViewSide === 'bottom' ? '底面光栅' : '顶面印刷面'}</span>
            </button>
          )}
          {!isLaser && cid !== 'lent' && (
            <button
              type="button"
              title="切换预览光照环境"
              onClick={() => {
                if (cid === 'lightbox') {
                  const nextLit = env !== 'lit';
                  setEnv(nextLit ? 'lit' : 'studio');
                  onToggleLightboxLit?.(nextLit);
                } else if (cid === 'fluo') {
                  setEnv((v) => (v === 'uv' ? 'studio' : 'uv'));
                } else if (cid === 'glow') {
                  setEnv((v) => (v === 'dark' ? 'studio' : 'dark'));
                } else {
                  setEnv((v) =>
                    v === 'studio' ? 'lit' : v === 'lit' ? 'uv' : v === 'uv' ? 'dark' : 'studio'
                  );
                }
              }}
              className="h-5.5 px-1.5 rounded-md border border-[var(--bd)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[10.5px] text-[var(--t2)] hover:text-[var(--t1)] inline-flex items-center gap-1 cursor-pointer"
            >
              {env === 'uv' ? (
                <>
                  <Sparkles size={10.5} className="text-violet-500" />
                  <span>紫光</span>
                </>
              ) : env === 'dark' ? (
                <>
                  <Moon size={10.5} className="text-emerald-500" />
                  <span>暗室</span>
                </>
              ) : env === 'lit' ? (
                <>
                  <Lightbulb size={10.5} className="text-amber-500" />
                  <span>{cid === 'lightbox' ? '开灯' : '亮灯'}</span>
                </>
              ) : (
                <>
                  <Sun size={10.5} className="text-amber-500" />
                  <span>{cid === 'lightbox' ? '关灯' : '自然光'}</span>
                </>
              )}
            </button>
          )}
          {(rot.yaw !== -16 || rot.pitch !== 13) && (
            <button
              type="button"
              title="重置视角"
              onClick={() => setRot({ yaw: -16, pitch: 13 })}
              className="w-5.5 h-5.5 rounded-md border border-[var(--bd)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[var(--t2)] grid place-items-center cursor-pointer"
            >
              <RotateCcw size={10.5} />
            </button>
          )}
          {onOpenPreview && (
            <button
              type="button"
              title="全屏 3D 预览"
              onClick={onOpenPreview}
              className="w-5.5 h-5.5 rounded-md border border-[var(--bd)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[var(--t2)] hover:text-[var(--t1)] grid place-items-center cursor-pointer"
            >
              <Maximize2 size={10.5} />
            </button>
          )}
        </div>
      </div>
      )}

      {/* Hidden SVG Live Relief/Bump Filter for Tactile Crafts */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={`bump-${uid}`} x="-5%" y="-5%" width="110%" height="110%">
            <feColorMatrix type="luminanceToAlpha" result="lum" />
            <feDiffuseLighting
              in="lum"
              surfaceScale={bumpScale}
              diffuseConstant={1.08}
              lightingColor="#ffffff"
              result="lit"
            >
              <feDistantLight azimuth={bumpAzimuth} elevation={46} />
            </feDiffuseLighting>
            <feBlend in="SourceGraphic" in2="lit" mode="multiply" result="shaded" />
            <feComponentTransfer in="shaded">
              <feFuncR type="linear" slope={1.18} />
              <feFuncG type="linear" slope={1.18} />
              <feFuncB type="linear" slope={1.18} />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      {/* Interactive 3D Viewport Card */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => setRot({ yaw: -16, pitch: 13 })}
        className={`relative select-none cursor-grab active:cursor-grabbing group overflow-hidden ${
          embedded ? 'h-[178px]' : 'h-[154px] rounded-xl border border-[var(--bd)]'
        }`}
        style={{
          background: stageBg,
          perspective: '640px',
        }}
      >
        {/* Subtle studio grid horizon */}
        <div
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            backgroundImage:
              env === 'studio'
                ? 'radial-gradient(rgba(100,116,139,0.28) 1px, transparent 1px)'
                : 'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: '12px 12px',
          }}
        />

        {/* Centered 3D Slab */}
        <div className="absolute inset-0 flex items-center justify-center pb-3">
          <div
            className="relative transition-transform duration-75 will-change-transform"
            style={{
              width: isLenticular ? '144px' : '118px',
              height: isLenticular ? '96px' : '106px',
              transform: `rotateX(${rot.pitch}deg) rotateY(${rot.yaw}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Extruded 3D Side/Bottom Thickness Block (shows real substrate + ink/relief build-up) */}
            <div
              className="absolute inset-0 rounded-[10px] pointer-events-none"
              style={{
                transform: `translate3d(${Math.round(rot.yaw * 0.14)}px, ${slabEdgePx}px, -4px)`,
                background:
                  cid === 'crystal'
                    ? 'linear-gradient(180deg, rgba(186,230,253,0.9), rgba(226,232,240,0.95))'
                    : cid === 'quicksand'
                    ? 'linear-gradient(180deg, rgba(224,242,254,0.85), rgba(148,163,184,0.75))'
                    : cid === 'relief' || cid === 'oilpaint' || isStackedInk
                    ? 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 48%, #475569 100%)'
                    : material.textureGradient,
                boxShadow:
                  env === 'lit' && cid === 'lightbox'
                    ? `0 0 28px 6px rgba(251, 191, 36, 0.55), ${shadowX}px ${shadowY}px 22px rgba(0,0,0,0.45)`
                    : env === 'uv' && cid === 'fluo'
                    ? `0 0 24px 4px rgba(236, 72, 153, 0.52), ${shadowX}px ${shadowY}px 20px rgba(0,0,0,0.5)`
                    : env === 'dark' && cid === 'glow'
                    ? `0 0 24px 4px rgba(74, 222, 128, 0.45), ${shadowX}px ${shadowY}px 20px rgba(0,0,0,0.55)`
                    : `${shadowX}px ${shadowY}px 20px rgba(15, 23, 42, 0.34)`,
                border: '1px solid rgba(255,255,255,0.22)',
              }}
            />

            {/* Top Printable Surface */}
            <div
              className="relative w-full h-full rounded-[10px] overflow-hidden border flex items-center justify-center"
              style={{
                background:
                  cid === 'crystal'
                    ? 'repeating-conic-gradient(#e2e8f0 0% 25%, #f8fafc 0% 50%) 50% / 10px 10px'
                    : cid === 'lightbox' && env === 'lit'
                    ? 'radial-gradient(circle, #fffbeb 0%, #fef3c7 100%)'
                    : material.textureGradient,
                borderColor:
                  cid === 'enamel'
                    ? enamelEdgeHex
                    : cid === 'cut'
                    ? '#f97316'
                    : cid === 'crystal'
                    ? 'rgba(56,189,248,0.65)'
                    : 'rgba(255,255,255,0.4)',
                borderWidth: cid === 'enamel' || cid === 'cut' ? '2px' : '1px',
                boxShadow:
                  cid === 'crystal'
                    ? `inset 0 2px 6px rgba(255,255,255,0.9), inset 0 -2px 5px rgba(14,165,233,0.35)`
                    : cid === 'gem'
                    ? `inset 0 4px 10px rgba(255,255,255,0.85), inset 0 -4px 10px rgba(15,23,42,0.3)`
                    : cid === 'lightbox' && env === 'lit'
                    ? `inset 0 0 18px rgba(254,243,199,0.75)`
                    : undefined,
              }}
            >
              {/* Quicksand Dual-Layer 3D Rendering: Backplate (Full Mirrored) + Flowing Glitter Cavity + Frontplate (Cutout Subject) */}
              {cid === 'quicksand' ? (
                <div className="relative w-[86%] h-[86%] rounded-[7px] overflow-hidden">
                  {/* Layer 1 (Backplate): Full background artwork (mirrored when inspecting back-print or viewed upright through front in composite) */}
                  {(quicksandLayerView === 'both' || quicksandLayerView === 'back') && activeSrc && (
                    <img
                      src={activeSrc}
                      alt={`${craftName}-后景`}
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                      style={{
                        filter:
                          quicksandLayerView === 'both'
                            ? 'brightness(0.92) saturate(1.04)'
                            : imageFilter,
                        transform: `scaleX(${quicksandLayerView === 'back' ? (pp.mirror ? -1 : 1) : 1})`,
                      }}
                    />
                  )}

                  {/* Layer 2 (Middle Cavity): Shimmering flowing glitter sand particles */}
                  {quicksandLayerView === 'both' && (
                    <div className="absolute inset-0 pointer-events-none overflow-hidden">
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            project.quicksandColor === 'pink'
                              ? 'linear-gradient(155deg, rgba(251,207,232,0.34), rgba(244,114,182,0.22))'
                              : project.quicksandColor === 'blue'
                              ? 'linear-gradient(155deg, rgba(186,230,253,0.34), rgba(56,189,248,0.22))'
                              : 'linear-gradient(155deg, rgba(254,240,138,0.34), rgba(245,158,11,0.22))',
                        }}
                      />
                      {SAND_PARTICLES.map((pt) => {
                        const shiftX = rot.yaw * (0.34 + pt.depth * 0.42);
                        const shiftY = rot.pitch * (0.26 + pt.depth * 0.36);
                        const col = sandColors[pt.id % sandColors.length];
                        return (
                          <span
                            key={pt.id}
                            className="absolute rounded-full"
                            style={{
                              left: `${pt.x}%`,
                              top: `${pt.y}%`,
                              width: `${pt.size}px`,
                              height: `${pt.size}px`,
                              background: col,
                              boxShadow: `0 0 5px ${col}`,
                              transform: `translate(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px)`,
                            }}
                          />
                        );
                      })}
                    </div>
                  )}

                  {/* Layer 3 (Frontplate): Foreground cutout (background removed, upright) floating with 3D parallax */}
                  {(quicksandLayerView === 'both' || quicksandLayerView === 'front') &&
                    (quicksandFgSrc || activeSrc) && (
                      <img
                        src={quicksandFgSrc || activeSrc}
                        alt={`${craftName}-前景抠图`}
                        draggable={false}
                        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                        style={{
                          transform:
                            quicksandLayerView === 'both'
                              ? `translate(${(-rot.yaw * 0.16).toFixed(1)}px, ${(rot.pitch * 0.14).toFixed(1)}px) scale(1.01)`
                              : 'none',
                          filter:
                            quicksandLayerView === 'both'
                              ? 'drop-shadow(0 3px 5px rgba(15,23,42,0.42))'
                              : 'drop-shadow(0 1px 3px rgba(15,23,42,0.22))',
                        }}
                      />
                    )}

                  {/* Subtle layer badge inside preview for back-mirror clarity */}
                  {quicksandLayerView !== 'both' && (
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-medium pointer-events-none">
                      {quicksandLayerView === 'front' ? '前片 · 抠背景正印' : '背板 · 全图左右镜像'}
                    </span>
                  )}
                </div>
              ) : (
                /* Artwork / Object Graphic Layer (all other crafts including Lightbox dual-state) */
                <div
                  className="relative flex items-center justify-center overflow-hidden"
                  style={{
                    width: cid === 'crystal' ? '82%' : '88%',
                    height: cid === 'crystal' ? '82%' : '88%',
                    borderRadius: cid === 'gem' ? '999px' : cid === 'crystal' ? '12px' : '6px',
                    background:
                      cid === 'lightbox'
                        ? env === 'lit'
                          ? '#fffbeb'
                          : '#f8fafc'
                        : undefined,
                    transform: `scaleX(${
                      cid === 'lent'
                        ? lentViewSide === 'bottom'
                          ? 1
                          : -1
                        : pp.mirror
                        ? -1
                        : 1
                    }) translateZ(${Math.min(8, effectiveReliefMm * 2.4).toFixed(1)}px)`,
                    boxShadow:
                      cid === 'relief' ||
                      cid === 'oilpaint' ||
                      cid === 'enamel' ||
                      cid === 'crystal' ||
                      cid === 'gem'
                        ? `${(-rot.yaw * 0.14).toFixed(1)}px ${(1.5 + effectiveReliefMm * 1.4).toFixed(1)}px ${(2 + effectiveReliefMm * 1.6).toFixed(1)}px rgba(0,0,0,${cid === 'crystal' ? 0.25 : 0.42})`
                        : undefined,
                    border:
                      cid === 'crystal'
                        ? '1.5px solid rgba(255,255,255,0.88)'
                        : cid === 'cut'
                        ? '1.5px dashed rgba(249,115,22,0.92)'
                        : undefined,
                  }}
                >
                  {detailObj?.kind === 'text' ? (
                    <div
                      className="w-full h-full flex items-center justify-center px-2 text-center font-bold leading-tight"
                      style={{
                        fontFamily: detailObj.fontFamily,
                        fontSize: '15px',
                        color:
                          env === 'dark' && cid === 'glow'
                            ? '#86efac'
                            : env === 'uv' && cid === 'fluo'
                            ? '#f472b6'
                            : detailObj.fill || '#0f172a',
                        filter: imageFilter,
                      }}
                    >
                      {detailObj.text || detailObj.name}
                    </div>
                  ) : cid === 'lightbox' ? (
                    /* Lightbox Dual-State Rendering: Lights OFF = crisp B&W lineart ONLY; Lights ON = backlit full color + lineart overlay */
                    <div className="relative w-full h-full">
                      {env === 'lit' && activeSrc && (
                        <img
                          src={activeSrc}
                          alt={`${craftName}-开灯彩层`}
                          draggable={false}
                          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                          style={{ filter: imageFilter }}
                        />
                      )}
                      {lightboxLineartSrc ? (
                        <img
                          src={lightboxLineartSrc}
                          alt={`${craftName}-线稿层`}
                          draggable={false}
                          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                          style={{
                            mixBlendMode: env === 'lit' ? 'multiply' : 'normal',
                            opacity: env === 'lit' ? 0.78 : 0.96,
                          }}
                        />
                      ) : activeSrc ? (
                        <img
                          src={activeSrc}
                          alt={craftName}
                          draggable={false}
                          className="w-full h-full object-cover pointer-events-none"
                          style={{
                            filter:
                              env === 'lit'
                                ? imageFilter
                                : 'grayscale(1) contrast(3.4) brightness(1.32)',
                          }}
                        />
                      ) : null}
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/55 text-white text-[9px] font-medium pointer-events-none">
                        {env === 'lit' ? '开灯 · 彩色+线稿' : '关灯 · 仅线稿'}
                      </span>
                    </div>
                  ) : cid === 'lent' ? (
                    /* Lenticular Physical Side View: Top = smooth printed face (Color first, then White backing seal); Bottom = ribbed optical lens showing flip/3D */
                    <div className="relative w-full h-full">
                      {activeSrc && (
                        <img
                          src={activeSrc}
                          alt={craftName}
                          draggable={false}
                          className="w-full h-full object-cover pointer-events-none"
                          style={{
                            filter:
                              lentViewSide === 'top'
                                ? 'grayscale(0.35) brightness(1.38) contrast(0.55) opacity(0.24)'
                                : imageFilter,
                          }}
                        />
                      )}
                      {lentViewSide === 'top' && (
                        <div
                          className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center px-2 text-center"
                          style={{
                            background:
                              'linear-gradient(145deg, rgba(255,255,255,0.82), rgba(241,245,249,0.88))',
                          }}
                        >
                          <span className="text-[9.5px] font-semibold text-slate-700 leading-tight">
                            平滑印刷面（先彩后白）
                          </span>
                          <span className="text-[8.5px] text-slate-500 mt-0.5">
                            顶面白墨封底 · 切底面观光栅
                          </span>
                        </div>
                      )}
                      {lentViewSide === 'bottom' && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/55 text-white text-[8.5px] font-medium pointer-events-none">
                          底面光栅 · 拖动看变画
                        </span>
                      )}
                    </div>
                  ) : activeSrc ? (
                    <img
                      src={activeSrc}
                      alt={craftName}
                      draggable={false}
                      className={`w-full h-full pointer-events-none ${
                        cid === 'embroidery' ? 'object-contain p-1' : 'object-cover'
                      }`}
                      style={{
                        filter:
                          cid === 'embroidery'
                            ? `${imageFilter} drop-shadow(${(-rot.yaw * 0.08).toFixed(1)}px ${(1 + effectiveReliefMm * 1.1).toFixed(1)}px 2px rgba(15,23,42,0.42))`
                            : imageFilter,
                        opacity:
                          !hasWhite && cid !== 'enamel' && !isLaser
                            ? 0.84
                            : 1,
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-[var(--hv)] grid place-items-center text-[10px] text-[var(--t3)]">
                      {craftName}
                    </div>
                  )}

                  {/* Craft Procedural Texture Overlay */}
                  {craftTextureOverlay && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={craftTextureOverlay}
                    />
                  )}

                  {/* Foil Metallic Sweep */}
                  {cid === 'foil' && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: `linear-gradient(122deg, transparent ${Math.max(
                          0,
                          lightPosPct - 24
                        )}%, rgba(253,224,71,${(0.38 + Math.min(2, varnishPasses) * 0.12).toFixed(2)}) ${lightPosPct}%, rgba(217,119,6,0.22) ${Math.min(
                          100,
                          lightPosPct + 16
                        )}%, transparent ${Math.min(100, lightPosPct + 32)}%)`,
                        mixBlendMode: 'screen',
                      }}
                    />
                  )}

                  {/* Nacre Mother-of-Pearl Holographic Iridescence */}
                  {cid === 'nacre' && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: `linear-gradient(${115 + rot.yaw}deg, rgba(45,212,191,0.32) ${Math.max(
                          0,
                          lightPosPct - 30
                        )}%, rgba(129,140,248,0.34) ${lightPosPct}%, rgba(244,114,182,0.32) ${Math.min(
                          100,
                          lightPosPct + 30
                        )}%)`,
                        mixBlendMode: 'color-dodge',
                      }}
                    />
                  )}

                  {/* Gem Convex Dome Refraction */}
                  {cid === 'gem' && (
                    <div
                      className="absolute inset-0 pointer-events-none rounded-full"
                      style={{
                        background: `radial-gradient(circle at ${Math.max(20, Math.min(80, lightPosPct))}% ${Math.max(
                          18,
                          Math.min(72, 34 - rot.pitch * 0.7)
                        )}%, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.16) 28%, transparent 56%, rgba(15,23,42,0.28) 100%)`,
                      }}
                    />
                  )}
                </div>
              )}

              {/* Glossy Varnish Specular Mirror Sweep (strictly when varnish is glossy or crystal/gem) */}
              {isGlossyActive && !isLaser && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(118deg, transparent ${Math.max(
                      0,
                      lightPosPct - 18
                    )}%, rgba(255,255,255,${Math.min(0.62, 0.28 + varnishPasses * 0.1).toFixed(2)}) ${lightPosPct}%, transparent ${Math.min(
                      100,
                      lightPosPct + 18
                    )}%)`,
                  }}
                />
              )}

              {/* Matte Varnish Frosted Satin Diffuser */}
              {isMatteActive && !isLaser && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(125deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.16) ${lightPosPct}%, rgba(15,23,42,0.06) 100%)`,
                    backdropFilter: 'blur(0.25px)',
                  }}
                />
              )}

              {/* Bottom Layer Stack Color Indicator Strip on Slab Edge */}
              {!isLaser && inkSeq.length > 0 && (
                <div className="absolute bottom-0 inset-x-0 h-[3px] flex pointer-events-none opacity-85">
                  {inkSeq.map((slot, idx) => (
                    <span
                      key={`${slot}-${idx}`}
                      className="flex-1"
                      style={{
                        background:
                          slot === 'w'
                            ? '#f8fafc'
                            : slot === 'c'
                            ? 'linear-gradient(90deg,#06b6d4,#ec4899,#eab308)'
                            : '#38bdf8',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Dynamic Parameter Caption & Drag Hint */}
        <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 pointer-events-none">
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-medium truncate backdrop-blur-xs ${
              embedded ? 'max-w-[132px]' : 'max-w-[200px]'
            } ${
              env === 'studio'
                ? 'bg-[var(--sf)]/85 text-[var(--t2)] border border-[var(--bd)]/70'
                : 'bg-black/45 text-white/90 border border-white/15'
            }`}
          >
            {liveReadout}
          </span>
          {!embedded && (
            <span
              className={`text-[9.5px] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ${
                env === 'studio' ? 'text-[var(--t3)]' : 'text-white/65'
              }`}
            >
              拖动旋转
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
