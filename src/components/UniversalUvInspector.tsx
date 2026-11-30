import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  Download,
  Layers,
  Loader2,
  Paintbrush,
  Plus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { getLayerSpotInk, getRecommendedPrintParams } from '../data/studioData';
import { CRAFT_PLUGINS, getCraftPluginById } from '../data/craftPlugins';
import {
  CanvasObject,
  CoachTargetId,
  DeviceInfo,
  EditorKind,
  InkChannelMode,
  MaterialSpec,
  PrintParams,
  PrintSurfaceMode,
  ProjectTab,
  SavedRecipe,
  VarnishFinish,
} from '../types/studio';
import { loadImage, renderDepthMapCanvas } from '../utils/imageProcessor';
import { HoverTipPayload, ParamDiagramVisual } from './ParamDiagramPopover';
import { ToggleSwitch } from './ProcessedArtwork';

type InkLayerSlot = 'w' | 'c' | 'v';

interface InkModeOption {
  id: InkChannelMode;
  label: string;
  desc?: string;
  tip?: string;
  seq: InkLayerSlot[];
}

interface UniversalUvInspectorProps {
  project: ProjectTab;
  activeDevice: DeviceInfo;
  activeCoachTarget?: CoachTargetId | null;
  currentMat: MaterialSpec;
  primaryPreviewObj: CanvasObject | null;
  cid: string;
  currentInkOpt: InkModeOption;
  availablePrimaryInkModes: InkModeOption[];
  availableStackInkModes: InkModeOption[];
  modeHasVarnish: boolean;
  chokeActive: boolean;
  totalActiveLayers: number;
  getSlotPasses: (slot: 'w' | 'c' | 'v') => number;
  getInkSlotLabel: (
    slot: 'w' | 'c' | 'v',
    craftId?: string | null,
    inkPack?: string
  ) => string;
  openDropdown: string | null;
  setOpenDropdown: React.Dispatch<React.SetStateAction<string | null>>;
  inkStackSubOpen: boolean;
  setInkStackSubOpen: React.Dispatch<React.SetStateAction<boolean>>;
  patchPp: (patch: Partial<PrintParams>) => void;
  applyRecommendedPp: () => void;
  handleSelectInkMode: (mode: InkChannelMode) => void;
  handleStepSlotLayers: (slot: 'w' | 'c' | 'v', delta: number) => void;
  selectVarnishFinish: (finish: VarnishFinish) => void;
  hasAnyModified: boolean;
  modQuality: boolean;
  modInset: boolean;
  modInkMode: boolean;
  modMirror: boolean;
  modVarnishFinish: boolean;
  qualityTip: string;
  chokeTip: string;
  effectivePreviewCraftId: string;
  previewCraftName: string;
  renderParamLabel: (
    label: string,
    tipText?: string,
    isModified?: boolean,
    rightNode?: React.ReactNode
  ) => React.ReactNode;
  showHoverTip: (
    e: React.MouseEvent<HTMLElement>,
    text: string,
    title?: string,
    visual?: ParamDiagramVisual,
    inkStack?: {
      seq: InkLayerSlot[];
      labels: string[];
      craftId?: string | null;
      inkPack?: string;
    }
  ) => void;
  clearHoverTip: () => void;
  setDirectHoverTip: (tip: HoverTipPayload | null) => void;
  onUpdateProject: (updater: (p: ProjectTab) => ProjectTab) => void;
  onEnterSpotMode?: () => void;
  savedRecipes?: SavedRecipe[];
  onSaveRecipe?: () => void;
  onApplySavedRecipe?: (recipe: SavedRecipe) => void;
  onQuickAi?: (kind: 'cutout' | 'lineart' | 'adjust' | 'depth') => void;
  onOpenEditor: (k: EditorKind) => void;
  onOpenPreview: () => void;
  onToast: (msg: string) => void;
}

const SURFACE_MODE_LABELS: Record<PrintSurfaceMode, string> = {
  flat: '平面',
  texture: '纹理',
  relief: '浮雕',
};

const QUALITY_LABELS = ['快速', '标准', '高质量'] as const;
const FEATHER_OPTIONS = [0, 50, 75, 100] as const;

export const UniversalUvInspector: React.FC<UniversalUvInspectorProps> = ({
  project,
  activeDevice,
  activeCoachTarget = null,
  currentMat,
  primaryPreviewObj,
  cid,
  currentInkOpt,
  availablePrimaryInkModes,
  availableStackInkModes,
  modeHasVarnish,
  getSlotPasses,
  getInkSlotLabel,
  openDropdown,
  setOpenDropdown,
  inkStackSubOpen,
  setInkStackSubOpen,
  patchPp,
  handleSelectInkMode,
  handleStepSlotLayers,
  selectVarnishFinish,
  effectivePreviewCraftId,
  previewCraftName,
  showHoverTip,
  clearHoverTip,
  setDirectHoverTip,
  onUpdateProject,
  onEnterSpotMode,
  savedRecipes = [],
  onSaveRecipe,
  onApplySavedRecipe,
  onOpenEditor,
  onOpenPreview,
  onToast,
}) => {
  const depthInputRef = useRef<HTMLInputElement | null>(null);
  const miniDepthGrayRef = useRef<HTMLCanvasElement | null>(null);
  // 2-level inspector:
  // 'global' = 打印精度 / 羽化 / 白墨收缩 / 高落差打印 / 图像镜像打印 / 参数总览
  // 'detail' = < 对象名 | 我的配方 -> 平面|纹理|浮雕 -> 工艺凹凸高度图预览 -> 墨水模式 -> 参数
  const [viewLevel, setViewLevel] = useState<'global' | 'detail'>('detail');
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);
  const [aiGeneratingDepth, setAiGeneratingDepth] = useState(false);

  const surfaceMode: PrintSurfaceMode = project.pp.printMode ?? 'flat';
  const showReliefControls = surfaceMode === 'texture' || surfaceMode === 'relief';
  const isSpotAllowed = surfaceMode === 'flat';
  const hasDepthMap = project.im.dp.gen === 2;
  const inkConfigMode: 'normal' | 'spot' =
    isSpotAllowed && project.pp.inkConfigMode === 'spot' ? 'spot' : 'normal';
  const spotHasWhite = project.layers.some((l) => l.vis && getLayerSpotInk(l) === 'white');
  const spotHasVarnish = project.layers.some((l) => l.vis && getLayerSpotInk(l) === 'varnish');

  const getRecipeSurfaceMode = (r: SavedRecipe): PrintSurfaceMode => {
    if (r.pp?.printMode) return r.pp.printMode;
    const pl = getCraftPluginById(r.craftId);
    return pl?.exportDefaults.printMode ?? 'flat';
  };

  // Strictly show ONLY same-type crafts/recipes matching the current surfaceMode (平面 / 纹理 / 浮雕)
  const sameTypeCraftPresets = CRAFT_PLUGINS.filter(
    (p) => (p.exportDefaults.printMode ?? 'flat') === surfaceMode
  );
  const deviceRecipes = savedRecipes.filter(
    (r) => r.dev === project.dev && getRecipeSurfaceMode(r) === surfaceMode
  );

  const selectedPresetId = project.selectedPresetId ?? null;
  const activeBuiltInPreset =
    selectedPresetId?.startsWith('preset:')
      ? sameTypeCraftPresets.find((p) => `preset:${p.id}` === selectedPresetId) ?? null
      : null;
  const activeSavedRecipe =
    selectedPresetId?.startsWith('saved:')
      ? deviceRecipes.find((r) => `saved:${r.id}` === selectedPresetId) ?? null
      : null;
  const activeRecipeLabel = activeBuiltInPreset?.title ?? activeSavedRecipe?.name ?? null;

  // Render live grayscale heightmap inside the inspector's heightmap box
  useEffect(() => {
    if (!showReliefControls || !hasDepthMap || !project.im.src) {
      return;
    }
    let cancelled = false;
    const customUrl = project.im.dp.customMapUrl || null;
    Promise.all([
      loadImage(project.im.src),
      customUrl ? loadImage(customUrl).catch(() => null) : Promise.resolve(null),
    ])
      .then(([img, customImg]) => {
        if (cancelled || !miniDepthGrayRef.current) return;
        renderDepthMapCanvas(img, miniDepthGrayRef.current, project.im, 'grayscale', 50, customImg);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [showReliefControls, hasDepthMap, project.im]);

  const handleApplyCraftPreset = (presetId: string) => {
    const plugin = sameTypeCraftPresets.find((p) => p.id === presetId);
    if (!plugin) return;
    const rec = getRecommendedPrintParams(plugin.id, project.mat);
    const nextPrintMode = plugin.exportDefaults.printMode ?? surfaceMode;
    const nextInkMode = plugin.exportDefaults.inkMode ?? rec.inkMode;
    const nextReliefHeight = plugin.exportDefaults.reliefHeight ?? rec.reliefHeight;
    const nextVarnishFinish = plugin.exportDefaults.varnishFinish ?? rec.varnishFinish;
    const nextMirror = plugin.exportDefaults.mirror ?? rec.mirror;
    onUpdateProject((p) => ({
      ...p,
      activeCraftMode: plugin.id,
      selectedPresetId: `preset:${plugin.id}`,
      recipeAppliedName: plugin.title,
      paramsCustomized: false,
      pp: {
        ...p.pp,
        ...rec,
        useRecommended: true,
        printMode: nextPrintMode,
        inkConfigMode: nextPrintMode === 'flat' ? p.pp.inkConfigMode ?? 'normal' : 'normal',
        inkMode: nextInkMode,
        reliefHeight: nextReliefHeight,
        varnishFinish: nextVarnishFinish,
        mirror: nextMirror,
      },
      im:
        nextPrintMode === 'relief' || nextPrintMode === 'texture'
          ? {
              ...p.im,
              dp: {
                ...p.im.dp,
                gen: p.im.src ? 2 : p.im.dp.gen,
                th: nextReliefHeight,
              },
            }
          : p.im,
    }));
    setOpenDropdown(null);
    onToast(`已选用「${plugin.title}」工艺预设`);
  };

  const handleClearRecipeSelection = () => {
    onUpdateProject((p) => ({
      ...p,
      selectedPresetId: null,
      recipeAppliedName: undefined,
    }));
    setOpenDropdown(null);
    onToast('已取消配方选中，当前为手动参数');
  };

  const renderMyRecipesControl = () => (
    <div className="relative shrink-0" data-custom-dropdown>
      <button
        type="button"
        onClick={() => setOpenDropdown((cur) => (cur === 'my_recipes' ? null : 'my_recipes'))}
        className={`h-6.5 px-2 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 max-w-[144px] cursor-pointer transition-colors ${
          openDropdown === 'my_recipes' || activeRecipeLabel
            ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]'
            : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--sub)]'
        }`}
      >
        <Bookmark size={11} className="shrink-0" />
        <span className="truncate">{activeRecipeLabel ?? '我的配方'}</span>
        <ChevronDown size={11} className="opacity-70 shrink-0" />
      </button>

      {openDropdown === 'my_recipes' && (
        <div className="absolute right-0 top-[30px] w-60 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-2 flex flex-col gap-2 z-40">
          <div className="flex items-center justify-between px-1 pb-1.5 border-b border-[var(--bd)]">
            <span className="text-[11.5px] font-semibold text-[var(--t1)]">
              我的配方 · {SURFACE_MODE_LABELS[surfaceMode]}工艺
            </span>
            {onSaveRecipe && (
              <button
                type="button"
                onClick={() => {
                  setOpenDropdown(null);
                  onSaveRecipe();
                }}
                className="text-[11px] text-[var(--ac)] hover:underline font-medium inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Plus size={11} />
                <span>存为配方</span>
              </button>
            )}
          </div>

          {activeRecipeLabel && (
            <button
              type="button"
              onClick={handleClearRecipeSelection}
              className="w-full px-2 py-1 rounded-lg bg-[var(--sub)] hover:bg-[var(--hv)] text-[11px] text-[var(--t2)] hover:text-[var(--t1)] inline-flex items-center justify-between cursor-pointer transition-colors"
            >
              <span>不选用配方（手动参数）</span>
              <X size={11.5} />
            </button>
          )}

          {/* Built-in Craft Presets (Strictly filtered to current surfaceMode!) */}
          <div className="flex flex-col gap-1">
            <span className="px-1 text-[10.5px] font-medium text-[var(--t3)]">
              内置{SURFACE_MODE_LABELS[surfaceMode]}工艺预设
            </span>
            <div className="max-h-[168px] overflow-y-auto flex flex-col gap-0.5">
              {sameTypeCraftPresets.map((preset) => {
                const active = selectedPresetId === `preset:${preset.id}`;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyCraftPreset(preset.id)}
                    className={`w-full px-2 py-1.5 rounded-lg text-left text-[11.5px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--acs)] text-[var(--ac)] font-semibold'
                        : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                    }`}
                  >
                    <span className="truncate">{preset.title}</span>
                    {active && <Check size={12} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[var(--bd)] pt-1.5 flex flex-col gap-1">
            <span className="px-1 text-[10.5px] font-medium text-[var(--t3)]">
              自定义{SURFACE_MODE_LABELS[surfaceMode]}配方
            </span>
            {deviceRecipes.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  setOpenDropdown(null);
                  onSaveRecipe?.();
                }}
                className="w-full h-8 rounded-lg border border-dashed border-[var(--bd2)] bg-[var(--sub)]/50 hover:border-[var(--ac)] hover:text-[var(--ac)] text-[11px] font-medium text-[var(--t2)] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <Plus size={12} />
                <span>保存当前参数为配方</span>
              </button>
            ) : (
              <div className="max-h-[130px] overflow-y-auto flex flex-col gap-1">
                {deviceRecipes.slice(0, 8).map((r) => {
                  const active = selectedPresetId === `saved:${r.id}`;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        onApplySavedRecipe?.(r);
                        setOpenDropdown(null);
                      }}
                      className={`w-full px-2 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                        active
                          ? 'border-[var(--ac)] bg-[var(--acs)]/60'
                          : 'border-[var(--bd)] bg-[var(--sf)] hover:border-[var(--bd2)] hover:bg-[var(--sub)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-medium text-[var(--t1)] truncate">
                          {r.name}
                        </div>
                        <div className="text-[10px] text-[var(--t3)] truncate">{r.summary}</div>
                      </div>
                      {active ? (
                        <Check size={12} className="text-[var(--ac)] shrink-0" />
                      ) : (
                        <span className="text-[10.5px] text-[var(--ac)] font-medium shrink-0">
                          套用
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const renderTipLabel = (
    label: string,
    visual: ParamDiagramVisual,
    title: string,
    text: string,
    inkStack?: {
      seq: InkLayerSlot[];
      labels: string[];
      craftId?: string | null;
      inkPack?: string;
    }
  ) => (
    <span className="inline-flex items-center text-[12px] text-[var(--t2)] select-none">
      <span>{label}</span>
    </span>
  );

  const clearHoverTipRef = useRef(clearHoverTip);
  clearHoverTipRef.current = clearHoverTip;
  useEffect(() => {
    return () => {
      clearHoverTipRef.current();
    };
  }, []);

  // Auto-switch to detail view whenever coachmark targets a detail control
  useEffect(() => {
    if (
      activeCoachTarget === 'print-params-panel' ||
      activeCoachTarget === 'surface-mode-tabs' ||
      activeCoachTarget === 'ink-mode-select' ||
      activeCoachTarget === 'open-depth-editor'
    ) {
      setViewLevel('detail');
    }
  }, [activeCoachTarget]);

  const allowFoilVarnish = cid === 'foil' || cid === 'nacre';
  const formatInkModeDisplayLabel = (opt: InkModeOption): string => {
    if (activeDevice.inkPack === 'standard' || !activeDevice.inkPack) return opt.label;
    if (activeDevice.inkPack === 'cold_foil' && !allowFoilVarnish) return opt.label;
    const vLabel = getInkSlotLabel('v', null, activeDevice.inkPack);
    return opt.label.replace(/光油/g, vLabel);
  };

  const getHardwareSlotLabel = (slot: 'w' | 'c' | 'v') => {
    if (slot === 'w') return '白色';
    if (slot === 'c') return '彩色';
    if (activeDevice.inkPack === 'cold_foil' && !allowFoilVarnish) return '光油';
    return getInkSlotLabel('v', null, activeDevice.inkPack);
  };

  const handleUploadDepthFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : undefined;
      if (!url) return;
      onUpdateProject((p) => ({
        ...p,
        im: {
          ...p.im,
          dp: { ...p.im.dp, gen: 2, src: 1, customMapUrl: url, customMapName: file.name },
        },
        pp: {
          ...p.pp,
          printMode: p.pp.printMode === 'texture' ? 'texture' : 'relief',
          inkConfigMode: 'normal',
        },
      }));
      onToast(`已导入高度图「${file.name}」`);
    };
    reader.readAsDataURL(file);
    e.currentTarget.value = '';
  };

  const handleDownloadDepthMap = () => {
    if (!project.im.src && !project.im.dp.customMapUrl) {
      onToast('当前暂无可导出的高度图');
      return;
    }
    const baseSrc = project.im.src || project.im.dp.customMapUrl!;
    const customUrl = project.im.dp.customMapUrl || null;
    Promise.all([
      loadImage(baseSrc),
      customUrl ? loadImage(customUrl).catch(() => null) : Promise.resolve(null),
    ])
      .then(([img, customImg]) => {
        const off = document.createElement('canvas');
        renderDepthMapCanvas(img, off, project.im, 'grayscale', 50, customImg);
        const a = document.createElement('a');
        a.href = off.toDataURL('image/png');
        a.download = `${project.im.dp.customMapName || project.name || 'heightmap'}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        onToast('已导出灰度高度图 PNG');
      })
      .catch(() => {
        onToast('高度图导出失败，请重试');
      });
  };

  const handleInlineAiGenerateDepth = () => {
    if (!project.im.src) {
      onToast('请先向画布导入图案后再 AI 生成高度图');
      return;
    }
    setAiGeneratingDepth(true);
    setTimeout(() => {
      setAiGeneratingDepth(false);
      onUpdateProject((p) => ({
        ...p,
        im: {
          ...p.im,
          dp: {
            ...p.im.dp,
            gen: 2,
            src: 2,
            customMapUrl: null,
            customMapName: `${p.name || '图案'}AI高度图`,
            th: p.pp.reliefHeight || 2.0,
          },
        },
      }));
      onToast('AI 高度图已生成并加载');
    }, 450);
  };

  const inspectedObj =
    project.objects.find((o) => o.id === detailTargetId) ?? primaryPreviewObj;
  const detailTitle = inspectedObj?.name ?? '当前图层';
  const isStandardVarnish =
    modeHasVarnish && (activeDevice.inkPack === 'standard' || !activeDevice.inkPack);

  // =========================================================================
  // LEVEL 1: 全局参数与参数总览 (Exact order from Reference Screenshot A)
  // 1. 打印精度 (dpi)  2. 羽化 (%)  3. 白墨收缩 (mm)  4. 高落差打印  5. 图像镜像打印  6. 参数总览
  // =========================================================================
  if (viewLevel === 'global') {
    const overviewObjects = project.objects.filter((o) => o.visible);
    const qualityIdx = Math.max(0, Math.min(2, project.pp.quality ?? 2));
    const featherPct = project.pp.featherPct ?? 100;

    return (
      <div
        className="flex flex-col px-3.5 py-3 gap-3.5 text-[12px]"
        data-coach-target="print-params-panel"
      >
        <div className="flex items-center justify-between gap-2 pb-1 border-b border-[var(--bd)]">
          <span className="text-[12.5px] font-semibold text-[var(--t1)]">工艺参数设置</span>
          {renderMyRecipesControl()}
        </div>

        {/* 1. 打印精度 (dpi) */}
        <div className="flex items-center justify-between gap-2 relative" data-custom-dropdown>
          {renderTipLabel(
            '打印精度 (dpi)',
            'quality',
            '打印精度 (dpi)',
            '决定墨点细腻度与出图速度：高质量墨点更密、细节更锐利，适合精细图案与文字；快速适合大面积打样。'
          )}
          <button
            type="button"
            onClick={() => setOpenDropdown((cur) => (cur === 'quality' ? null : 'quality'))}
            className="inline-flex items-center gap-1 font-medium text-[var(--t1)] hover:text-[var(--ac)] cursor-pointer"
          >
            <span>{QUALITY_LABELS[qualityIdx]}</span>
            <ChevronDown size={13} className="text-[var(--t3)]" />
          </button>
          {openDropdown === 'quality' && (
            <div className="absolute right-0 top-[26px] w-28 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-1 z-30">
              {QUALITY_LABELS.map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => {
                    patchPp({ quality: idx });
                    setOpenDropdown(null);
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] cursor-pointer ${
                    qualityIdx === idx
                      ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                      : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2. 羽化 (%) */}
        <div className="flex items-center justify-between gap-2 relative" data-custom-dropdown>
          {renderTipLabel(
            '羽化 (%)',
            'feather',
            '羽化 (%)',
            '通过交错雾化喷墨消除每遍走纸之间的横向接缝（道子）。羽化值越高画面过渡越均匀，推荐保持 100%。'
          )}
          <button
            type="button"
            onClick={() => setOpenDropdown((cur) => (cur === 'feather' ? null : 'feather'))}
            className="inline-flex items-center gap-1 font-medium font-mono-num text-[var(--t1)] hover:text-[var(--ac)] cursor-pointer"
          >
            <span>{featherPct}</span>
            <ChevronDown size={13} className="text-[var(--t3)]" />
          </button>
          {openDropdown === 'feather' && (
            <div className="absolute right-0 top-[26px] w-24 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-1 z-30">
              {FEATHER_OPTIONS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    patchPp({ featherPct: v });
                    setOpenDropdown(null);
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] font-mono-num cursor-pointer ${
                    featherPct === v
                      ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                      : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 3. 白墨收缩 (mm) */}
        <div className="flex items-center justify-between gap-2">
          {renderTipLabel(
            '白墨收缩 (mm)',
            'choke',
            '白墨收缩 (mm)',
            '将白色打底轮廓向内微缩，避免彩墨边缘错位露出白边；深色或透明基材推荐设置 0.05–0.10 mm。'
          )}
          <input
            type="number"
            min={0}
            max={0.5}
            step={0.01}
            value={project.pp.inset}
            onChange={(e) => {
              const v = Math.max(0, Math.min(0.5, Number(e.target.value) || 0));
              patchPp({ inset: +v.toFixed(2) });
            }}
            className="w-16 text-right font-mono-num text-[12px] text-[var(--t1)] bg-transparent border border-transparent hover:border-[var(--bd2)] focus:border-[var(--ac)] rounded px-1.5 py-0.5 outline-none"
          />
        </div>

        {/* 4. 高落差打印 */}
        <div className="flex items-center justify-between gap-2">
          {renderTipLabel(
            '高落差打印',
            'high_drop',
            '高落差打印',
            '适用于有曲面弧度或台阶高低差的异形物体（如手机壳摄像头框、玩具、礼盒），提高喷射穿透距离确保落点精准。'
          )}
          <ToggleSwitch
            checked={!!project.pp.highDropPrint}
            onChange={(next) => patchPp({ highDropPrint: next })}
          />
        </div>

        {/* 5. 图像镜像打印 */}
        <div className="flex items-center justify-between gap-2">
          {renderTipLabel(
            '图像镜像打印',
            'mirror',
            '图像镜像打印',
            '水平翻转图案输出，常用于透明亚克力、玻璃等材质的背面反打，使图案从正面观看时方向正确且更耐磨。'
          )}
          <ToggleSwitch
            checked={!!project.pp.mirror}
            onChange={(next) => patchPp({ mirror: next })}
          />
        </div>

        {/* Divider */}
        <div className="border-t border-[var(--bd)]" />

        {/* 6. 参数总览 (Click any card to open Level 2 Object Detail) */}
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-medium text-[var(--t2)]">参数总览</span>
          {(overviewObjects.length > 0 ? overviewObjects : [null]).map((obj, idx) => (
            <button
              key={obj?.id ?? `default-${idx}`}
              type="button"
              onClick={() => {
                setDetailTargetId(obj?.id ?? null);
                setViewLevel('detail');
              }}
              className="w-full p-2.5 rounded-xl bg-[var(--sub)] hover:bg-[var(--hv)] border border-transparent hover:border-[var(--bd2)] flex items-center gap-3 text-left cursor-pointer transition-colors"
            >
              <div className="w-11 h-11 rounded-lg bg-[var(--sf)] border border-black/5 overflow-hidden shrink-0 grid place-items-center">
                {obj?.imageUrl ? (
                  <img
                    src={obj.imageUrl}
                    alt={obj.name}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-6 h-6 rounded bg-[var(--bd2)]/50" />
                )}
              </div>
              <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                <span className="text-[12.5px] font-semibold text-[var(--t1)] truncate">
                  {SURFACE_MODE_LABELS[surfaceMode]}
                </span>
                <span className="text-[11.5px] text-[var(--t3)] truncate">
                  {formatInkModeDisplayLabel(currentInkOpt)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // LEVEL 2: 对象/图层打印参数 (Exact order from Reference Screenshot B + 1–3)
  // 0. < 对象名  |  执行 [开关]
  // 1. 平面 | 纹理 | 浮雕
  // 2. 预览
  // 3. 墨水模式 + 横排分格遍数盒 (1 白色 | 1 彩色 | 1 光油)
  // 4. 白墨收缩 (mm)
  // 5. 光油类型 (镜面/哑光)   [仅常规光油激活时]
  // 6. 光油外扩 [开关]        [仅常规光油激活时]
  // 7. 厚度 (mm) / 平滑度 / 反转 / 边缘类型 [仅纹理/浮雕]
  // =========================================================================
  const slotCols =
    currentInkOpt.seq.length >= 3
      ? 'grid-cols-3'
      : currentInkOpt.seq.length === 2
      ? 'grid-cols-2'
      : 'grid-cols-1';

  return (
    <div className="flex flex-col" data-coach-target="print-params-panel">
      <input
        ref={depthInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUploadDepthFile}
      />

      {/* 0. Object Header: < 对象名  |  我的配方 */}
      <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            clearHoverTip();
            setViewLevel('global');
          }}
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--t1)] hover:text-[var(--ac)] min-w-0 cursor-pointer"
        >
          <ChevronLeft size={15} className="text-[var(--t3)] shrink-0" />
          <span className="truncate">{detailTitle}</span>
        </button>
        {renderMyRecipesControl()}
      </div>

      {/* 1. Segmented Mode Bar: 平面 | 纹理 | 浮雕 */}
      <div
        className="px-3.5 pt-2 pb-2"
        data-coach-target="surface-mode-tabs"
      >
        <div className="grid grid-cols-3 gap-0.5 p-1 rounded-xl bg-[var(--hv)]">
          {(
            [
              ['flat', '平面'],
              ['texture', '纹理'],
              ['relief', '浮雕'],
            ] as Array<[PrintSurfaceMode, string]>
          ).map(([mode, label]) => {
            const active = surfaceMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  clearHoverTip();
                  const shouldClearPreset = (() => {
                    if (!project.selectedPresetId) return false;
                    if (project.selectedPresetId.startsWith('preset:')) {
                      const pl = getCraftPluginById(project.selectedPresetId.slice(7));
                      return (pl?.exportDefaults.printMode ?? 'flat') !== mode;
                    }
                    if (project.selectedPresetId.startsWith('saved:')) {
                      const r = savedRecipes.find(
                        (item) => `saved:${item.id}` === project.selectedPresetId
                      );
                      return r ? getRecipeSurfaceMode(r) !== mode : true;
                    }
                    return false;
                  })();

                  onUpdateProject((p) => {
                    const nextHeight =
                      mode === 'relief'
                        ? Math.max(p.pp.reliefHeight || 2.0, 1.5)
                        : mode === 'texture'
                        ? Math.min(p.pp.reliefHeight || 1.0, 2.0)
                        : p.pp.reliefHeight;
                    return {
                      ...p,
                      ...(shouldClearPreset
                        ? { selectedPresetId: null, recipeAppliedName: undefined }
                        : {}),
                      pp: {
                        ...p.pp,
                        printMode: mode,
                        inkConfigMode: mode === 'flat' ? p.pp.inkConfigMode : 'normal',
                        reliefHeight: nextHeight,
                      },
                      im:
                        mode === 'relief' || mode === 'texture'
                          ? {
                              ...p.im,
                              dp: {
                                ...p.im.dp,
                                gen: p.im.src ? 2 : p.im.dp.gen,
                                th: nextHeight,
                              },
                            }
                          : p.im,
                    };
                  });
                }}
                className={`h-7.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs font-semibold'
                    : 'text-[var(--t2)] hover:text-[var(--t1)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. 高度图（仅纹理/浮雕显示） */}
      {showReliefControls && (
        <div className="px-3.5 pb-3 flex flex-col gap-1.5">
          <span className="text-[11.5px] font-medium text-[var(--t2)]">高度图</span>
          <div
            className="relative rounded-xl overflow-hidden border border-[var(--bd)] bg-[#191d24]"
            data-coach-target="open-depth-editor"
          >
            {/* Top-left INSIDE preview: Import & Export Heightmap */}
            <div className="absolute left-2 top-2 z-20 flex items-center gap-1.5">
              <button
                type="button"
                title="导入高度图"
                onClick={() => depthInputRef.current?.click()}
                className="w-7 h-7 rounded-lg border border-white/20 bg-black/55 hover:bg-black/80 text-white grid place-items-center cursor-pointer transition-colors backdrop-blur-xs"
              >
                <Upload size={13} />
              </button>
              {hasDepthMap && (
                <button
                  type="button"
                  title="导出高度图"
                  onClick={handleDownloadDepthMap}
                  className="w-7 h-7 rounded-lg border border-white/20 bg-black/55 hover:bg-black/80 text-white grid place-items-center cursor-pointer transition-colors backdrop-blur-xs"
                >
                  <Download size={13} />
                </button>
              )}
            </div>

            {/* Top-right INSIDE preview: AI Generate / Regenerate Heightmap */}
            <button
              type="button"
              disabled={aiGeneratingDepth}
              onClick={handleInlineAiGenerateDepth}
              className="absolute right-2 top-2 z-20 h-7 px-2.5 rounded-lg border border-white/20 bg-black/55 hover:bg-black/80 text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors backdrop-blur-xs disabled:opacity-60"
            >
              {aiGeneratingDepth ? (
                <Loader2 size={11.5} className="animate-spin text-amber-400" />
              ) : (
                <Sparkles size={11.5} className="text-amber-400" />
              )}
              <span>{aiGeneratingDepth ? '生成中' : hasDepthMap ? '再次生成' : 'AI 生成'}</span>
            </button>

            {/* Bottom-right INSIDE preview: Edit Heightmap button */}
            <button
              type="button"
              onClick={() => onOpenEditor('depth')}
              className="absolute right-2 bottom-2 z-20 h-7 px-2.5 rounded-lg border border-white/25 bg-black/65 hover:bg-black/85 text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors backdrop-blur-xs shadow-sm"
            >
              <Paintbrush size={11.5} />
              <span>编辑高度图</span>
            </button>

            {!hasDepthMap ? (
              <div className="w-full h-[168px] flex flex-col items-center justify-center gap-2 select-none px-4 text-center">
                <div className="w-10 h-10 rounded-xl bg-white/6 border border-white/10 grid place-items-center text-slate-300">
                  <Sparkles size={18} />
                </div>
                <span className="text-[11.5px] text-slate-300 font-medium">
                  点击 AI 生成或导入高度图
                </span>
              </div>
            ) : (
              <div className="w-full h-[168px] bg-[#12151b] flex items-center justify-center p-3 pt-10 pb-9">
                <canvas
                  ref={miniDepthGrayRef}
                  className="max-w-full max-h-full rounded-md border border-white/15 shadow-lg"
                />
              </div>
            )}

            {aiGeneratingDepth && (
              <div className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1.5 text-white text-[11.5px]">
                <Loader2 size={18} className="animate-spin text-amber-400" />
                <span>生成高度图中…</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3–8. Strictly Ordered Controls Matching Screenshot B & Screenshots 2–3 */}
      <div className="px-3.5 pb-4 flex flex-col gap-3">
        {/* 3. 墨水模式: 普通 | 专色（严格层级隔离，切换到专色时不混出普通墨水下拉与遍数盒） */}
        <div className="flex flex-col gap-2" data-coach-target="ink-mode-select">
          <div className="flex items-center justify-between">
            {inkConfigMode === 'spot'
              ? renderTipLabel(
                  '墨水模式',
                  'spot_mode',
                  '专色模式',
                  '专色模式支持灵活定制加工工艺：您可以用多种方式在图像上划定区域，并为每个区域设置墨水类型和层数。'
                )
              : renderTipLabel(
                  '墨水模式',
                  'ink_stack',
                  formatInkModeDisplayLabel(currentInkOpt),
                  currentInkOpt.desc ?? currentInkOpt.tip ?? '按预设墨层顺序对整图统一出墨打印。',
                  {
                    seq: currentInkOpt.seq,
                    labels: currentInkOpt.seq.map((s) => getHardwareSlotLabel(s)),
                    craftId: cid,
                    inkPack: activeDevice.inkPack,
                  }
                )}
          </div>

          {/* 普通 / 专色 Segmented Control — STRICTLY shown ONLY in 平面 (flat) mode! */}
          {isSpotAllowed && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--sub)] border border-[var(--bd)]/60">
              <button
                type="button"
                onClick={() => {
                  clearHoverTip();
                  setOpenDropdown(null);
                  patchPp({ inkConfigMode: 'normal' });
                }}
                className={`h-8 rounded-lg text-[12.5px] font-medium cursor-pointer transition-all ${
                  inkConfigMode === 'normal'
                    ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                    : 'text-[var(--t2)] hover:text-[var(--t1)]'
                }`}
              >
                普通
              </button>
              <button
                type="button"
                onClick={() => {
                  clearHoverTip();
                  setOpenDropdown(null);
                  patchPp({ inkConfigMode: 'spot' });
                  onEnterSpotMode?.();
                }}
                className={`h-8 rounded-lg text-[12.5px] font-medium cursor-pointer transition-all inline-flex items-center justify-center ${
                  inkConfigMode === 'spot'
                    ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                    : 'text-[var(--t2)] hover:text-[var(--t1)]'
                }`}
              >
                <span>专色</span>
              </button>
            </div>
          )}

          {inkConfigMode === 'normal' ? (
            <>
              <div className="relative" data-custom-dropdown>
                <button
                  type="button"
                  onClick={() => {
                    setInkStackSubOpen(false);
                    setOpenDropdown((cur) => (cur === 'ink' ? null : 'ink'));
                  }}
                  className={`w-full h-9 px-3 rounded-lg border bg-[var(--sf)] hover:bg-[var(--sub)] flex items-center justify-between gap-2 text-[12.5px] font-medium text-[var(--t1)] cursor-pointer transition-colors ${
                    openDropdown === 'ink'
                      ? 'border-emerald-500 ring-2 ring-emerald-500/15'
                      : 'border-[var(--bd2)]'
                  }`}
                >
                  <span className="truncate">{formatInkModeDisplayLabel(currentInkOpt)}</span>
                  <ChevronDown size={14} className="text-[var(--t3)] shrink-0" />
                </button>

                {openDropdown === 'ink' && (
                  <div
                    onMouseLeave={() => clearHoverTip()}
                    className="absolute left-0 right-0 top-[40px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-1 flex flex-col gap-0.5 z-30"
                  >
                    {availablePrimaryInkModes.map((opt) => {
                      const active = project.pp.inkMode === opt.id;
                      const displayLabel = formatInkModeDisplayLabel(opt);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            clearHoverTip();
                            handleSelectInkMode(opt.id);
                          }}
                          className={`w-full px-2.5 py-2 rounded-lg text-left text-[12px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold'
                              : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                          }`}
                        >
                          <span className="truncate">{displayLabel}</span>
                          {active && <span className="text-[11px] shrink-0">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Horizontal Side-by-Side Pass Boxes in Flat Mode matching Screenshot B: [1 白色] [1 彩色] [1 光油] */}
              {surfaceMode === 'flat' && (
                <div className={`grid ${slotCols} gap-1.5`}>
                  {currentInkOpt.seq.map((slot, idx) => {
                    const passes = getSlotPasses(slot);
                    const slotName = getHardwareSlotLabel(slot);
                    return (
                      <button
                        key={`${slot}-${idx}`}
                        type="button"
                        title={`点击增加「${slotName}」遍数（右键减少）`}
                        onClick={() => handleStepSlotLayers(slot, passes >= 3 ? -(passes - 1) : 1)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          if (passes > 1) handleStepSlotLayers(slot, -1);
                        }}
                        className="h-8.5 px-2.5 rounded-lg bg-[var(--sub)] hover:bg-[var(--hv)] border border-transparent hover:border-[var(--bd2)] flex items-center justify-between gap-1 text-[12px] cursor-pointer transition-colors"
                      >
                        <span className="font-mono-num font-semibold text-[var(--t1)]">{passes}</span>
                        <span className="text-[11.5px] text-[var(--t3)] truncate">{slotName}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => onEnterSpotMode?.()}
              className="w-full h-9 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] hover:border-[var(--ac)] text-[var(--t1)] text-[12px] font-medium inline-flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-1.5">
                <Layers size={13} className="text-[var(--ac)]" />
                <span>进入专色编辑</span>
              </span>
              {project.layers.length > 0 && (
                <span className="text-[11px] font-mono-num text-[var(--t3)]">
                  {project.layers.length} 个墨层
                </span>
              )}
            </button>
          )}
        </div>

        {/* 4. 白墨收缩 (mm) — shown in Normal mode, OR in Spot mode only when a 白墨 layer exists */}
        {(inkConfigMode === 'normal' || spotHasWhite) && (
          <div className="flex items-center justify-between gap-2">
            {renderTipLabel(
              '白墨收缩 (mm)',
              'choke',
              '白墨收缩 (mm)',
              '将白色打底轮廓向内微缩，避免彩墨边缘错位露出白边；深色或透明基材推荐设置 0.05–0.10 mm。'
            )}
            <input
              type="number"
              min={0}
              max={0.5}
              step={0.01}
              value={project.pp.inset}
              onChange={(e) => {
                const v = Math.max(0, Math.min(0.5, Number(e.target.value) || 0));
                patchPp({ inset: +v.toFixed(2) });
              }}
              className="w-16 text-right font-mono-num text-[12px] text-[var(--t2)] focus:text-[var(--t1)] bg-transparent border border-transparent hover:border-[var(--bd2)] focus:border-[var(--ac)] rounded px-1.5 py-0.5 outline-none"
            />
          </div>
        )}

        {/* 5. 光油类型（镜面 / 哑光）：严格只在此参数表设置，绝不放到左侧图层下拉中！ */}
        {((inkConfigMode === 'normal' && isStandardVarnish) ||
          (inkConfigMode === 'spot' && spotHasVarnish)) && (
          <div className="pt-2 border-t border-[var(--bd)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 relative" data-custom-dropdown>
              {renderTipLabel(
                '光油类型',
                'varnish_finish',
                '光油类型（镜面 / 哑光）',
                '镜面光油形成光滑高亮反光釉面，提升鲜艳度；哑光光油形成柔和细腻磨砂质感，防反光且不易留指纹。'
              )}
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((cur) => (cur === 'varnishType' ? null : 'varnishType'))
                }
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--t1)] hover:text-[var(--ac)] cursor-pointer"
              >
                <span>{project.pp.varnishFinish === 'matte' ? '哑光' : '镜面'}</span>
                <ChevronDown size={13} className="text-[var(--t3)]" />
              </button>
              {openDropdown === 'varnishType' && (
                <div className="absolute right-0 top-[26px] w-24 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-1 z-30">
                  {(
                    [
                      ['glossy', '镜面'],
                      ['matte', '哑光'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        selectVarnishFinish(val);
                        setOpenDropdown(null);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] cursor-pointer ${
                        project.pp.varnishFinish === val
                          ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                          : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              {renderTipLabel(
                '光油外扩',
                'varnish_expand',
                '光油外扩',
                '让透明光油超出彩墨轮廓微幅外扩包边，防止边缘漏涂并增强耐磨防刮保护。'
              )}
              <ToggleSwitch
                checked={!!project.pp.varnishExpand}
                onChange={(next) => patchPp({ varnishExpand: next })}
              />
            </div>
          </div>
        )}

        {/* 7. Texture & Relief Only Controls: 厚度 (mm), 平滑度, 反转, 边缘类型 */}
        {showReliefControls && (
          <>
            <div className="flex flex-col gap-1">
              {renderTipLabel(
                '厚度 (mm)',
                'relief_height',
                '立体堆叠厚度 (mm)',
                '控制浮雕/纹理的最大堆墨高度：数值越大立体起伏越明显，相应堆叠遍数与打印耗时也会增加。'
              )}
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0.2}
                  max={5}
                  step={0.1}
                  value={project.pp.reliefHeight}
                  onChange={(e) => patchPp({ reliefHeight: +e.target.value })}
                  className="flex-1 accent-emerald-500 cursor-pointer"
                />
                <span className="w-8 text-right font-mono-num text-[12.5px] font-medium text-[var(--t1)]">
                  {Number.isInteger(project.pp.reliefHeight)
                    ? project.pp.reliefHeight
                    : project.pp.reliefHeight.toFixed(1)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              {renderTipLabel(
                '平滑度',
                'smoothness',
                '表面平滑度',
                '控制浮雕高度过渡的柔顺程度：低平滑度保留锐利细节与棱角，高平滑度使立体曲面圆润流畅。'
              )}
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={project.pp.smoothness}
                  onChange={(e) => patchPp({ smoothness: +e.target.value })}
                  className="flex-1 accent-emerald-500 cursor-pointer"
                />
                <span className="w-8 text-right font-mono-num text-[12.5px] font-medium text-[var(--t1)]">
                  {project.pp.smoothness}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              {renderTipLabel(
                '反转',
                'invert_relief',
                '深度反转',
                '默认灰度图亮部凸起、暗部凹陷；开启反转后变为暗部凸起、亮部凹陷，适合雕刻印章或阴刻效果。'
              )}
              <ToggleSwitch
                checked={!!project.pp.invertRelief}
                onChange={(next) => patchPp({ invertRelief: next })}
              />
            </div>

            <div className="flex items-center justify-between gap-2 relative" data-custom-dropdown>
              {renderTipLabel(
                '边缘类型',
                'edge_style',
                '边缘类型（垂直 / 斜坡）',
                '垂直边缘呈 90° 硬朗直壁，适合徽章与铭牌；斜坡边缘平滑收边过渡，手感更圆润不易磕碰。'
              )}
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((cur) => (cur === 'edgeStyle' ? null : 'edgeStyle'))
                }
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--t1)] hover:text-[var(--ac)] cursor-pointer"
              >
                <span>{project.pp.edgeStyle === 'smooth' ? '斜坡' : '垂直'}</span>
                <ChevronDown size={13} className="text-[var(--t3)]" />
              </button>
              {openDropdown === 'edgeStyle' && (
                <div className="absolute right-0 top-[26px] w-24 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-1 z-30">
                  {(
                    [
                      ['vertical', '垂直'],
                      ['smooth', '斜坡'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        patchPp({ edgeStyle: val });
                        setOpenDropdown(null);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] cursor-pointer ${
                        project.pp.edgeStyle === val
                          ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                          : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
