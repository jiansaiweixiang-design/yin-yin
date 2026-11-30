import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Droplets,
  Moon,
  Play,
  Sparkles,
  Sun,
} from 'lucide-react';
import { MATERIALS, getLayerSpotInk } from '../data/studioData';
import { DeviceInfo, ProjectTab } from '../types/studio';
import { ProcessedArtwork } from './ProcessedArtwork';

interface PreviewModalProps {
  open: boolean;
  project: ProjectTab;
  activeDevice?: DeviceInfo;
  onClose: () => void;
  onStartJob?: () => void;
}

interface InkEstimateChannel {
  key: string;
  label: string;
  color: string;
  border?: string;
  ml: number;
}

function formatDuration(totalSec: number): string {
  const sec = Math.max(10, Math.round(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h} 小时 ${m} 分`;
  if (m > 0) return `${m} 分 ${s.toString().padStart(2, '0')} 秒`;
  return `${s} 秒`;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  open,
  project,
  activeDevice,
  onClose,
  onStartJob,
}) => {
  const effectiveCraftId = project.activeCraftMode || project.recId || 'print';
  const [tilt, setTilt] = useState(54);
  const [lightEnv, setLightEnv] = useState<'studio' | 'uv' | 'dark'>(
    effectiveCraftId === 'fluo' ? 'uv' : effectiveCraftId === 'glow' ? 'dark' : 'studio'
  );

  useEffect(() => {
    if (!open) return;
    setLightEnv(
      effectiveCraftId === 'fluo' ? 'uv' : effectiveCraftId === 'glow' ? 'dark' : 'studio'
    );
  }, [open, effectiveCraftId]);

  const surfaceMode = project.pp.printMode ?? 'flat';
  const isFlatSpot = surfaceMode === 'flat' && project.pp.inkConfigMode === 'spot';
  const isReliefOrTexture = surfaceMode === 'relief' || surfaceMode === 'texture';
  const isLaser = project.dev === 'r';
  const isLenticular = effectiveCraftId === 'lent' || effectiveCraftId === 'relief_lent';
  const mat = MATERIALS[project.mat] ?? MATERIALS[0];
  const copies = Math.max(1, project.copies ?? 1);

  const gemCutoutObj = project.objects.find((o) => o.id === 'gem-pass-2-depth' && o.visible);
  const activeSpotLayers = useMemo(
    () => (isFlatSpot ? project.layers.filter((l) => l.vis && l.channelMapUrl) : []),
    [isFlatSpot, project.layers]
  );

  // Clean Print Time & Per-Channel Ink Consumption Estimator
  const estimate = useMemo(() => {
    const visibleObjs = project.objects.filter((o) => o.visible);
    const primaryObj = visibleObjs.find((o) => o.kind === 'image') ?? visibleObjs[0];
    const widthMm = primaryObj ? Math.max(25, Math.round(primaryObj.w * 0.48)) : 120;
    const heightMm = primaryObj ? Math.max(25, Math.round(primaryObj.h * 0.48)) : 145;
    const areaCm2 = Math.max(6, (widthMm * heightMm) / 100);
    const qualityIdx = Math.max(0, Math.min(2, project.pp.quality ?? 2));
    const qualityTimeFactor = qualityIdx === 0 ? 0.68 : qualityIdx === 1 ? 1.0 : 1.46;
    const qualityInkFactor = qualityIdx === 0 ? 0.86 : qualityIdx === 1 ? 1.0 : 1.14;

    if (isLaser) {
      const passes = Math.max(1, project.lz.passes || 1);
      const speed = Math.max(8, project.lz.speed || 25);
      const isEngrave = project.lz.mode === 1;
      const runSec = isEngrave
        ? areaCm2 * 2.6 * passes * (45 / speed) * copies
        : (((widthMm + heightMm) * 2) / speed) * passes * 1.45 * copies + 18;
      return {
        totalSec: Math.round(runSec + 12),
        channels: [] as InkEstimateChannel[],
        totalMl: 0,
      };
    }

    const mode = project.pp.inkMode || 'wcv';
    const hasW = mode.includes('w');
    const hasC = mode.includes('c');
    const hasV = mode.includes('v');

    let whitePasses = hasW ? Math.max(1, project.pp.whitePasses || 1) : 0;
    let colorPasses = hasC ? Math.max(1, project.pp.colorPasses || 1) : 0;
    let varnishPasses = hasV ? Math.max(1, project.pp.varnishPasses || 1) : 0;
    let foilAdhesivePasses = 0;
    let fluoRedPasses = 0;
    let fluoOrangePasses = 0;
    const spotCoverage = 0.45;

    if (isFlatSpot && project.layers.length > 0) {
      whitePasses = 0;
      colorPasses = 0;
      varnishPasses = 0;
      for (const l of project.layers) {
        if (!l.vis) continue;
        const passes = Math.max(1, Math.round(l.params['层数'] ?? 1));
        const ch = getLayerSpotInk(l);
        if (ch === 'white') whitePasses += passes;
        else if (ch === 'cmyk') colorPasses += passes;
        else if (ch === 'varnish') varnishPasses += passes;
        else if (ch === 'foil') foilAdhesivePasses += passes;
        else if (ch === 'fluo_red') fluoRedPasses += passes;
        else if (ch === 'fluo_orange') fluoOrangePasses += passes;
      }
      if (colorPasses === 0 && whitePasses === 0) colorPasses = 1;
    }

    if (surfaceMode === 'relief') {
      const reliefStack = Math.max(3, Math.round((project.pp.reliefHeight || 2.0) / 0.16));
      whitePasses = Math.max(whitePasses, reliefStack);
    } else if (surfaceMode === 'texture') {
      const reliefStack = Math.max(2, Math.round((project.pp.reliefHeight || 0.8) / 0.18));
      whitePasses = Math.max(whitePasses, reliefStack);
    }

    const totalPasses =
      whitePasses +
      colorPasses +
      varnishPasses +
      foilAdhesivePasses +
      fluoRedPasses +
      fluoOrangePasses;

    const secPerPassBase = 16 + areaCm2 * 0.42;
    const printSec = Math.round(
      secPerPassBase * Math.max(1, totalPasses) * qualityTimeFactor * copies
    );
    const cureSec = Math.round(
      (22 + (varnishPasses > 0 || isReliefOrTexture ? 24 : 8) + (project.pp.cureOnlyPass ? 35 : 0)) *
        copies
    );

    const channels: InkEstimateChannel[] = [];
    const baseColorMl =
      colorPasses > 0 ? areaCm2 * 0.0046 * colorPasses * qualityInkFactor * copies : 0;

    if (baseColorMl > 0) {
      channels.push(
        { key: 'c', label: 'C 青色', color: '#06b6d4', ml: +(baseColorMl * 0.27).toFixed(2) },
        { key: 'm', label: 'M 品红', color: '#ec4899', ml: +(baseColorMl * 0.29).toFixed(2) },
        { key: 'y', label: 'Y 黄色', color: '#eab308', ml: +(baseColorMl * 0.26).toFixed(2) },
        { key: 'k', label: 'K 黑色', color: '#1e293b', ml: +(baseColorMl * 0.18).toFixed(2) }
      );
    }

    if (whitePasses > 0) {
      const reliefFillRatio =
        surfaceMode === 'relief' ? 0.56 : surfaceMode === 'texture' ? 0.48 : 0.78;
      const wMl = +(
        areaCm2 *
        0.0058 *
        whitePasses *
        reliefFillRatio *
        qualityInkFactor *
        copies
      ).toFixed(2);
      channels.push({
        key: 'w',
        label: 'W 白色',
        color: '#f1f5f9',
        border: '#94a3b8',
        ml: wMl,
      });
    }

    if (varnishPasses > 0) {
      const vCoverage = isFlatSpot ? spotCoverage : 0.84;
      const vMl = +(
        areaCm2 *
        0.0044 *
        varnishPasses *
        vCoverage *
        qualityInkFactor *
        copies
      ).toFixed(2);
      const isColdFoilHardware =
        activeDevice?.inkPack === 'cold_foil' &&
        (effectiveCraftId === 'foil' || effectiveCraftId === 'nacre');
      channels.push({
        key: 'v',
        label: isColdFoilHardware ? '冷烫胶' : 'V 光油',
        color: isColdFoilHardware ? '#f59e0b' : '#38bdf8',
        ml: vMl,
      });
    }

    if (foilAdhesivePasses > 0) {
      const fMl = +(
        areaCm2 *
        0.0048 *
        foilAdhesivePasses *
        spotCoverage *
        qualityInkFactor *
        copies
      ).toFixed(2);
      channels.push({
        key: 'foil',
        label: '冷烫胶',
        color: '#f59e0b',
        ml: fMl,
      });
    }

    if (fluoRedPasses > 0) {
      const frMl = +(
        areaCm2 *
        0.0045 *
        fluoRedPasses *
        spotCoverage *
        qualityInkFactor *
        copies
      ).toFixed(2);
      channels.push({
        key: 'fluo_r',
        label: '荧光红',
        color: '#ff2a5f',
        ml: frMl,
      });
    }

    if (fluoOrangePasses > 0) {
      const foMl = +(
        areaCm2 *
        0.0045 *
        fluoOrangePasses *
        spotCoverage *
        qualityInkFactor *
        copies
      ).toFixed(2);
      channels.push({
        key: 'fluo_o',
        label: '荧光橙',
        color: '#ff6b1a',
        ml: foMl,
      });
    }

    const totalMl = +channels.reduce((sum, ch) => sum + ch.ml, 0).toFixed(2);

    return {
      totalSec: printSec + cureSec,
      channels,
      totalMl,
    };
  }, [
    project,
    activeDevice,
    surfaceMode,
    isFlatSpot,
    isReliefOrTexture,
    isLaser,
    effectiveCraftId,
    copies,
  ]);

  if (!open) return null;

  const frames = project.rz.frames;
  const lentIdx =
    frames.length > 0 ? Math.min(frames.length - 1, Math.floor((tilt / 100) * frames.length)) : 0;

  const bgClass =
    lightEnv === 'dark'
      ? 'bg-[#090c12]'
      : lightEnv === 'uv'
      ? 'bg-[#120d26]'
      : 'bg-[var(--vp)]';

  return (
    <div className={`absolute inset-0 z-40 flex flex-col ${bgClass} transition-colors duration-200`}>
      {/* Minimal Header */}
      <div className="px-4 py-2.5 bg-[var(--sf)] border-b border-[var(--bd)] flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="h-7.5 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft size={13} /> 返回画布
        </button>

        <b className="text-[13.5px] font-semibold text-[var(--t1)]">加工效果预览</b>

        {!isLenticular && !isLaser && (
          <div className="grid grid-cols-3 gap-1 p-1 ml-1 rounded-lg bg-[var(--hv)]">
            <button
              type="button"
              onClick={() => setLightEnv('studio')}
              className={`h-6 px-2.5 rounded-md text-[11.5px] font-medium flex items-center gap-1 cursor-pointer ${
                lightEnv === 'studio'
                  ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                  : 'text-[var(--t2)]'
              }`}
            >
              <Sun size={12} /> 自然光
            </button>
            <button
              type="button"
              onClick={() => setLightEnv('uv')}
              className={`h-6 px-2.5 rounded-md text-[11.5px] font-medium flex items-center gap-1 cursor-pointer ${
                lightEnv === 'uv'
                  ? 'bg-[var(--sf)] text-[#7c3aed] shadow-xs'
                  : 'text-[var(--t2)]'
              }`}
            >
              <Sparkles size={12} /> 紫外灯
            </button>
            <button
              type="button"
              onClick={() => setLightEnv('dark')}
              className={`h-6 px-2.5 rounded-md text-[11.5px] font-medium flex items-center gap-1 cursor-pointer ${
                lightEnv === 'dark'
                  ? 'bg-[var(--sf)] text-[#16a34a] shadow-xs'
                  : 'text-[var(--t2)]'
              }`}
            >
              <Moon size={12} /> 暗室
            </button>
          </div>
        )}

        <span className="flex-1" />

        <span className="text-[11.5px] text-[var(--t2)]">
          {mat.name} · {project.thickness}mm
        </span>
      </div>

      {/* Main Body: Left Preview Stage + Right Simplified Time & Ink Panel */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Stage */}
        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex-1 min-h-0 flex items-center justify-center p-6 [perspective:1200px] overflow-hidden relative">
            {isLenticular ? (
              <div
                className="relative rounded-xl overflow-hidden shadow-2xl border border-white/25 transition-transform duration-75"
                style={{
                  width: 'min(58vw, 520px)',
                  aspectRatio: '120 / 76',
                  transform: `rotateY(${(tilt - 50) * 0.55}deg)`,
                }}
              >
                {frames[lentIdx] && (
                  <img
                    src={frames[lentIdx].url}
                    alt={frames[lentIdx].label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0px, rgba(0,0,0,0.08) 1px, transparent 2px, transparent 4px)',
                  }}
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(110deg, transparent ${Math.max(
                      0,
                      tilt - 24
                    )}%, rgba(255,255,255,0.34) ${tilt}%, transparent ${Math.min(
                      100,
                      tilt + 24
                    )}%)`,
                  }}
                />
              </div>
            ) : (
              <div
                className="relative rounded-2xl p-6 shadow-2xl border border-white/20 transition-transform duration-75 flex flex-col items-center justify-center gap-3 overflow-hidden"
                style={{
                  width: 'min(52vw, 390px)',
                  height: 'min(68vh, 490px)',
                  background: mat.textureGradient,
                  transform: `rotateY(${(tilt - 50) * 0.55}deg) rotateX(${(50 - tilt) * 0.12}deg)`,
                  boxShadow:
                    lightEnv === 'uv'
                      ? '0 24px 70px rgba(124, 58, 237, 0.38)'
                      : lightEnv === 'dark'
                      ? '0 24px 70px rgba(34, 197, 94, 0.24)'
                      : '0 26px 60px rgba(0, 0, 0, 0.24)',
                }}
              >
                {/* Dynamic specular sheen */}
                <div
                  className="absolute inset-0 pointer-events-none z-20"
                  style={{
                    background: `linear-gradient(120deg, transparent ${Math.max(
                      0,
                      tilt - 22
                    )}%, rgba(255,255,255,${
                      project.pp.varnishFinish === 'matte' ? 0.12 : 0.28
                    }) ${tilt}%, transparent ${Math.min(100, tilt + 22)}%)`,
                  }}
                />

                <div className="relative z-0 w-full flex-1 min-h-0 flex items-center justify-center">
                  <div className="relative max-w-full max-h-full flex items-center justify-center">
                    <ProcessedArtwork
                      im={project.im}
                      layers={project.layers}
                      options={{
                        maxDim: 520,
                        raw: false,
                        simulateEffects: true,
                        uvBlacklight: lightEnv === 'uv',
                        darkroomMode: lightEnv === 'dark',
                        tiltAngle: tilt,
                      }}
                      className="max-w-full max-h-full rounded-lg block"
                      style={{
                        filter:
                          isReliefOrTexture && project.im.dp.gen === 2
                            ? `drop-shadow(${((tilt - 50) * 0.18).toFixed(1)}px ${(
                                project.pp.reliefHeight * 2.2
                              ).toFixed(1)}px ${(project.pp.reliefHeight * 2.4).toFixed(
                                1
                              )}px rgba(0,0,0,0.46))`
                            : undefined,
                      }}
                    />

                    {gemCutoutObj?.imageUrl && (
                      <div className="absolute inset-0 pointer-events-none rounded-lg overflow-hidden">
                        <img
                          src={gemCutoutObj.imageUrl}
                          alt="仿宝石立体层"
                          className="w-full h-full object-contain"
                          style={{
                            filter: `saturate(1.24) brightness(1.08) drop-shadow(${(
                              (tilt - 50) *
                              0.12
                            ).toFixed(1)}px 4px 7px rgba(15,23,42,0.52))`,
                          }}
                        />
                      </div>
                    )}

                    {activeSpotLayers.map((l) => {
                      const maskStyle: React.CSSProperties = {
                        WebkitMaskImage: `url(${l.channelMapUrl})`,
                        maskImage: `url(${l.channelMapUrl})`,
                        WebkitMaskSize: '100% 100%',
                        maskSize: '100% 100%',
                        WebkitMaskRepeat: 'no-repeat',
                        maskRepeat: 'no-repeat',
                      };
                      if (l.fx === '仿螺钿') {
                        return (
                          <div
                            key={`prev-spot-${l.id}`}
                            className="absolute inset-0 pointer-events-none rounded-lg"
                            style={{
                              ...maskStyle,
                              background: `linear-gradient(${
                                118 + (tilt - 50) * 1.4
                              }deg, rgba(167,243,208,0.88), rgba(147,197,253,0.9), rgba(240,171,252,0.88), rgba(253,230,138,0.82))`,
                              mixBlendMode: 'screen',
                              opacity: 0.9,
                            }}
                          />
                        );
                      }
                      if (l.fx === '烫金') {
                        const tone = l.params['烫印效果'] ?? l.params['箔膜材质'] ?? 0;
                        const foilBg =
                          tone === 1
                            ? `linear-gradient(${122 + (tilt - 50)}deg, #f8fafc, #cbd5e1, #94a3b8, #ffffff)`
                            : tone === 2
                            ? `linear-gradient(${122 + (tilt - 50)}deg, #ffe4e6, #f4a29e, #c06c64, #ffd8d2)`
                            : `linear-gradient(${122 + (tilt - 50)}deg, #fef08a, #f59e0b, #b45309, #fde68a)`;
                        return (
                          <div
                            key={`prev-spot-${l.id}`}
                            className="absolute inset-0 pointer-events-none rounded-lg"
                            style={{
                              ...maskStyle,
                              background: foilBg,
                              mixBlendMode: 'hard-light',
                              opacity: 0.9,
                            }}
                          />
                        );
                      }
                      if (l.fx === '荧光') {
                        const isOrange = l.spotInk === 'fluo_orange';
                        return (
                          <div
                            key={`prev-spot-${l.id}`}
                            className="absolute inset-0 pointer-events-none rounded-lg"
                            style={{
                              ...maskStyle,
                              background: isOrange
                                ? 'radial-gradient(circle, rgba(255,140,26,0.92), rgba(255,85,0,0.8))'
                                : 'radial-gradient(circle, rgba(255,42,108,0.92), rgba(236,72,153,0.8))',
                              mixBlendMode: lightEnv === 'uv' ? 'screen' : 'lighten',
                              opacity: lightEnv === 'uv' ? 0.95 : 0.72,
                            }}
                          />
                        );
                      }
                      if (l.fx === '镜面' || l.fx === '哑光') {
                        return (
                          <div
                            key={`prev-spot-${l.id}`}
                            className="absolute inset-0 pointer-events-none rounded-lg"
                            style={{
                              ...maskStyle,
                              background:
                                l.fx === '镜面'
                                  ? `linear-gradient(125deg, transparent ${Math.max(
                                      0,
                                      tilt - 20
                                    )}%, rgba(255,255,255,0.7) ${tilt}%, transparent ${Math.min(
                                      100,
                                      tilt + 20
                                    )}%)`
                                  : 'rgba(226,232,240,0.24)',
                              mixBlendMode: l.fx === '镜面' ? 'screen' : 'soft-light',
                            }}
                          />
                        );
                      }
                      return null;
                    })}
                  </div>
                </div>

                {project.objects
                  .filter((o) => o.kind === 'text' && o.visible)
                  .map((tx) => (
                    <div
                      key={tx.id}
                      className="relative z-0 text-center font-bold tracking-wide"
                      style={{
                        fontFamily: tx.fontFamily,
                        fontSize: `${Math.max(16, (tx.fontSize ?? 24) * 0.9)}px`,
                        color:
                          lightEnv === 'dark'
                            ? '#86efac'
                            : lightEnv === 'uv'
                            ? '#f472b6'
                            : tx.fill ?? '#141923',
                        textShadow:
                          lightEnv === 'dark'
                            ? '0 0 12px rgba(74, 222, 128, 0.8)'
                            : lightEnv === 'uv'
                            ? '0 0 12px rgba(244, 114, 182, 0.8)'
                            : undefined,
                      }}
                    >
                      {tx.text}
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Bottom Tilt Angle Slider */}
          <div className="px-4 py-2.5 bg-[var(--sf)] border-t border-[var(--bd)] flex items-center justify-center gap-3 shrink-0">
            <span className="text-[11.5px] text-[var(--t2)]">角度</span>
            <input
              type="range"
              min={0}
              max={100}
              value={tilt}
              onChange={(e) => setTilt(+e.target.value)}
              className="w-[180px] sm:w-[220px] accent-[var(--ac)]"
            />
            <span className="font-mono-num text-[11.5px] text-[var(--t2)] w-9">
              {Math.round((tilt - 50) * 0.6)}°
            </span>
          </div>
        </div>

        {/* Right: Restrained Print Time + Per-Channel & Total Ink Estimate */}
        <aside className="w-[276px] shrink-0 bg-[var(--sf)] border-l border-[var(--bd)] flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
            {/* Print Time Estimate */}
            <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)]/50 p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[var(--t1)] inline-flex items-center gap-1.5">
                  <Clock size={13.5} className="text-[var(--ac)]" />
                  <span>预估打印时间</span>
                </span>
                {copies > 1 && (
                  <span className="text-[11px] font-mono-num text-[var(--t3)]">{copies} 份</span>
                )}
              </div>
              <div className="text-[22px] font-bold font-mono-num tracking-tight text-[var(--t1)] leading-none">
                {formatDuration(estimate.totalSec)}
              </div>
            </div>

            {/* Per-Channel & Total Ink Consumption */}
            {!isLaser && estimate.channels.length > 0 && (
              <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-3.5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[var(--t1)] inline-flex items-center gap-1.5">
                    <Droplets size={13.5} className="text-[var(--ac)]" />
                    <span>耗墨量预估</span>
                  </span>
                  <span className="text-[12px] font-mono-num font-semibold text-[var(--ac)]">
                    共 {estimate.totalMl.toFixed(2)} mL
                  </span>
                </div>

                <div className="flex flex-col divide-y divide-[var(--bd)]/60">
                  {estimate.channels.map((ch) => (
                    <div
                      key={ch.key}
                      className="py-2 first:pt-0 last:pb-0 flex items-center justify-between text-[12px]"
                    >
                      <span className="inline-flex items-center gap-2 text-[var(--t1)]">
                        <i
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            background: ch.color,
                            border: ch.border ? `1px solid ${ch.border}` : undefined,
                          }}
                        />
                        <span>{ch.label}</span>
                      </span>
                      <span className="font-mono-num font-medium text-[var(--t1)]">
                        {ch.ml.toFixed(2)} mL
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="p-3.5 border-t border-[var(--bd)] flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] font-medium text-[var(--t1)] cursor-pointer transition-colors"
            >
              返回调整
            </button>
            {onStartJob && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartJob();
                }}
                className="flex-1 h-9 px-3.5 rounded-lg bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-opacity"
              >
                <Play size={12.5} fill="currentColor" />
                <span>开始加工</span>
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
