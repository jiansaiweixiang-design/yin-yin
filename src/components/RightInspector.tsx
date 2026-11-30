import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Sliders,
  SlidersHorizontal,
  Power,
  Sparkles,
  BookmarkPlus,
  Download,
  ListPlus,
  Pause,
  Play,
  Square,
  HelpCircle,
  Maximize2,
  Link2,
  Unlink2,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  AlertTriangle,
  X,
  Check,
  Layers,
  Upload,
  Star,
  Eye,
  EyeOff,
  Plus,
  Minus,
  Lock,
  Unlock,
  ArrowLeftRight,
  Info,
  Wand2,
  Trash2,
} from 'lucide-react';
import {
  CRAFT_CASES,
  EFFECTS_META,
  FONTS,
  MATERIALS,
  PLATFORMS,
  SPOT_INK_META,
  checkCraftInkCompatibility,
  getEffectKindsForCraft,
  getLayerSpotInk,
  getProjectCraftBadge,
  getRecommendedPrintParams,
  isDepthMapAllowed,
} from '../data/studioData';
import {
  CanvasEditMode,
  CanvasObject,
  CanvasObjectKind,
  CoachTargetId,
  CraftCase,
  DeviceInfo,
  DeviceType,
  EditorKind,
  EffectKind,
  EffectLayer,
  EffectSelTool,
  ImageOps,
  InkChannelMode,
  JobPreflightResult,
  PreflightActionType,
  PreflightItem,
  PrintParams,
  PrintSurfaceMode,
  ProcessStepConfig,
  ProjectTab,
  SavedRecipe,
  StepId,
  VarnishFinish,
} from '../types/studio';
import {
  AlignIcon,
  LaserModuleIcon,
  UvPrinterIcon,
} from './Icons';
import { ProcessedArtwork, ToggleSwitch } from './ProcessedArtwork';
import { PrintParam3DPreview } from './PrintParam3DPreview';
import { UniversalUvInspector } from './UniversalUvInspector';
import {
  HoverTipPayload,
  ParamDiagramPopover,
  ParamDiagramVisual,
} from './ParamDiagramPopover';

interface RightInspectorProps {
  project: ProjectTab;
  devices: DeviceInfo[];
  activeCraft: CraftCase | null;
  activeCraftStep: StepId | null;
  activeCoachTarget?: CoachTargetId | null;
  scanning: number;
  canvasEditMode: CanvasEditMode | null;
  cutoutTool: 'wand' | 'brush' | 'erase';
  setCutoutTool: (t: 'wand' | 'brush' | 'erase') => void;
  cutoutBrush: number;
  setCutoutBrush: (v: number) => void;
  cutoutTol: number;
  setCutoutTol: (v: number) => void;
  onUpdateIm: (updater: (im: ImageOps) => ImageOps, commit?: boolean) => void;
  selMode: boolean;
  setSelMode: (v: boolean) => void;
  selTool: EffectSelTool;
  setSelTool: (t: EffectSelTool) => void;
  selErase: boolean;
  setSelErase: (v: boolean) => void;
  selBrush: number;
  setSelBrush: (v: number) => void;
  selTol: number;
  setSelTol: (v: number) => void;
  favoriteMaterialIds: number[];
  openAcc: Record<string, boolean>;
  toggleAcc: (key: string) => void;
  onAutoExpandForObject: (kind: CanvasObjectKind | null, dev?: DeviceType) => void;
  measuringHeight: boolean;
  onSwitchDev: (dev: DeviceType) => void;
  onOpenSwitchDevice: () => void;
  onToggleConnect: (devType: DeviceType) => void;
  onOpenBoardSettings: () => void;
  onOpenMaterialGuide: (matIdx?: number) => void;
  onOpenSubstrateGuide: () => void;
  onJogDevice: (devType: DeviceType, dx: number, dy: number, dz: number, home?: boolean) => void;
  onUpdateProject: (updater: (p: ProjectTab) => ProjectTab) => void;
  onSelectObject: (id: string | null) => void;
  onUpdateObject: (id: string, patch: Partial<CanvasObject>, commit?: boolean) => void;
  onAlignObject: (dir: 'left' | 'centerH' | 'right' | 'top' | 'centerV' | 'bottom') => void;
  onAddEffectLayer: (fx: EffectKind, initialParams?: Record<string, number>) => void;
  onAddSelectionZone?: () => void;
  onEnterSpotMode?: () => void;
  onStartEffectSelection: (fx: EffectKind) => void;
  onSelectEffectLayer: (id: number | null) => void;
  onUpdateLayer: (id: number, updater: (l: EffectLayer) => EffectLayer) => void;
  onActivateLayer: (id: number) => void;
  onAutoSelectEffect: (layerId: number, mode?: 'auto' | 'subject' | 'full') => void;
  onToggleManualEffectSelect: (layerId: number) => void;
  onClearEffectLayer: (layerId: number) => void;
  onSwitchEffectLayerKind: (layerId: number, fx: EffectKind) => void;
  onRemoveLayer: (id: number) => void;
  onStartScan: () => void;
  onFitImageToContour?: () => void;
  onOpenLenticular: () => void;
  onOpenUploadPanel: () => void;
  onOpenAiPanel?: () => void;
  onImportArtwork: (url: string, label?: string) => void;
  onUseCraftSampleImage: () => void;
  onOpenPreview: () => void;
  onOpenEditor: (kind: EditorKind) => void;
  onStartCanvasCrop: () => void;
  onResetCanvasCrop: () => void;
  onQuickAi: (kind: 'cutout' | 'lineart' | 'adjust' | 'depth') => void;
  onStartJob: () => void;
  onAddToQueue: () => void;
  onSaveRecipe: () => void;
  savedRecipes?: SavedRecipe[];
  onApplySavedRecipe?: (recipe: SavedRecipe) => void;
  onMeasureHeight: () => void;
  preflight?: JobPreflightResult;
  onPreflightAction?: (action: PreflightActionType) => void;
  onFlashBlocker?: (blocker: PreflightItem) => void;
  onRequestSwitchCraft?: (craftId: string) => void;
  onGoDevice?: () => void;
  onPauseResumeJob?: (devId: string) => void;
  onCancelJob?: (devId: string) => void;
  onRefillWhiteInkResume?: (devId: string) => void;
  onToast: (msg: string) => void;
}

const SWATCH_COLORS = ['#141923', '#ffffff', '#2563eb', '#dc2626', '#d97706', '#16a34a', '#7c3aed', '#ec4899'];

const EFFECT_CHOICE_SWATCHES: Record<string, string> = {
  烫金: 'linear-gradient(135deg, #fde68a 0%, #d97706 55%, #92400e 100%)',
  烫银: 'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 50%, #64748b 100%)',
  玫瑰金: 'linear-gradient(135deg, #fed7aa 0%, #e18b7e 55%, #9f4a45 100%)',
  荧光红: '#ff2a5f',
  荧光橙: '#ff6b1a',
  经典绿光: '#4ade80',
  冰湖蓝光: '#38bdf8',
  紫罗兰光: '#a855f7',
  '24K金边': 'linear-gradient(135deg, #fde68a, #ca8a04)',
  亮银边: 'linear-gradient(135deg, #f1f5f9, #94a3b8)',
  玫瑰金边: 'linear-gradient(135deg, #fecdd3, #be6a62)',
};

const KIND_LABELS: Record<CanvasObjectKind, string> = {
  image: '图片',
  text: '文字',
  shape: '图形',
  path: '路径',
  barcode: '条码',
  braille: '盲文',
};

type InkLayerSlot = 'w' | 'c' | 'v';
const MAX_TOTAL_INK_LAYERS = 12;

interface InkModeOptionDef {
  id: InkChannelMode;
  label: string;
  seq: InkLayerSlot[];
  useCase: string;
  stacked?: boolean;
}

const INK_MODE_PRIMARY_OPTIONS: InkModeOptionDef[] = [
  { id: 'c', label: '仅彩色', seq: ['c'], useCase: '浅白底基材直接彩印，无需白墨' },
  { id: 'w', label: '仅白墨', seq: ['w'], useCase: '仅输出纯白图案（深色/透明基材单色白印）' },
  { id: 'v', label: '仅光油', seq: ['v'], useCase: '仅输出透明光油（镜面或哑光）' },
  { id: 'cv', label: '彩色+光油', seq: ['c', 'v'], useCase: '浅白底彩印并叠加表层光油保护' },
  { id: 'wc', label: '白墨+彩色', seq: ['w', 'c'], useCase: '深色或透明基材标准正面彩印' },
  { id: 'wv', label: '白墨+光油', seq: ['w', 'v'], useCase: '纯白打底并叠加光油光泽保护' },
  { id: 'wcv', label: '白墨+彩色+光油', seq: ['w', 'c', 'v'], useCase: '白底彩印加表层光油，色彩饱满有光泽' },
  { id: 'cw', label: '彩色+白墨', seq: ['c', 'w'], useCase: '透明材质背面反打（先彩后白）' },
  { id: 'cwc', label: '彩色+白墨+彩色', seq: ['c', 'w', 'c'], useCase: '透明材质双面可视，中间白墨隔层' },
  { id: 'cwcv', label: '彩色+白墨+彩色+光油', seq: ['c', 'w', 'c', 'v'], useCase: '透明材质双面可视并加表层光油' },
];

const INK_MODE_STACK_OPTIONS: InkModeOptionDef[] = [
  { id: 'w_stack', label: '仅白色（堆高）', seq: ['w'], useCase: '多层白墨平面堆高，形成触感微凸白底', stacked: true },
  { id: 'v_stack', label: '仅光油（堆高）', seq: ['v'], useCase: '多层光油平面堆高，形成立体晶莹水滴质感', stacked: true },
  { id: 'wc_stack', label: '白色+彩色（堆高）', seq: ['w', 'c'], useCase: '多层白墨平面堆高后覆彩色图案', stacked: true },
  { id: 'wcv_stack', label: '白色+彩色+光油（堆高）', seq: ['w', 'c', 'v'], useCase: '多层白墨堆高+彩色+表层光油保护', stacked: true },
];

const INK_MODE_OPTIONS: InkModeOptionDef[] = [
  ...INK_MODE_PRIMARY_OPTIONS,
  ...INK_MODE_STACK_OPTIONS,
];

function getInkModeOption(mode: InkChannelMode): InkModeOptionDef {
  return INK_MODE_OPTIONS.find((o) => o.id === mode) ?? INK_MODE_PRIMARY_OPTIONS[4];
}

function getInkSlotLabel(
  slot: InkLayerSlot,
  _craftId: string | null | undefined,
  inkPack?: string
): string {
  if (slot === 'w') return '白色';
  if (slot === 'c') return '彩色';
  if (inkPack === 'fluorescent' || inkPack === 'fluo') return '荧光';
  if (inkPack === 'glow') return '夜光';
  if (inkPack === 'cold_foil') return '冷烫光油';
  return '光油';
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  project,
  devices,
  activeCraft,
  activeCraftStep,
  activeCoachTarget,
  scanning,
  canvasEditMode,
  cutoutTool,
  setCutoutTool,
  cutoutBrush,
  setCutoutBrush,
  cutoutTol,
  setCutoutTol,
  onUpdateIm,
  selMode,
  setSelMode,
  selTool,
  setSelTool,
  selErase,
  setSelErase,
  selBrush,
  setSelBrush,
  selTol,
  setSelTol,
  favoriteMaterialIds,
  openAcc,
  toggleAcc,
  onAutoExpandForObject,
  measuringHeight,
  onSwitchDev,
  onOpenSwitchDevice,
  onToggleConnect,
  onOpenBoardSettings,
  onOpenMaterialGuide,
  onOpenSubstrateGuide,
  onJogDevice,
  onUpdateProject,
  onSelectObject,
  onUpdateObject,
  onAlignObject,
  onAddEffectLayer,
  onAddSelectionZone,
  onEnterSpotMode,
  onStartEffectSelection,
  onSelectEffectLayer,
  onUpdateLayer,
  onActivateLayer,
  onAutoSelectEffect,
  onToggleManualEffectSelect,
  onClearEffectLayer,
  onSwitchEffectLayerKind,
  onRemoveLayer,
  onStartScan,
  onFitImageToContour,
  onOpenLenticular,
  onOpenUploadPanel,
  onOpenAiPanel,
  onImportArtwork,
  onUseCraftSampleImage,
  onOpenPreview,
  onOpenEditor,
  onStartCanvasCrop,
  onResetCanvasCrop,
  onQuickAi,
  onStartJob,
  onAddToQueue,
  onSaveRecipe,
  savedRecipes = [],
  onApplySavedRecipe,
  onMeasureHeight,
  preflight,
  onPreflightAction,
  onFlashBlocker,
  onRequestSwitchCraft,
  onGoDevice,
  onPauseResumeJob,
  onCancelJob,
  onRefillWhiteInkResume,
  onToast,
}) => {
  void onRequestSwitchCraft;
  const [splitMenuOpen, setSplitMenuOpen] = useState(false);
  const [fontDropOpen, setFontDropOpen] = useState(false);
  const [materialDropOpen, setMaterialDropOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [zoneToolTab, setZoneToolTab] = useState<'smart' | 'manual'>('smart');
  const [inkStackSubOpen, setInkStackSubOpen] = useState(false);
  const [laserParamsOpen, setLaserParamsOpen] = useState(true);
  const [copiesProcessOpen, setCopiesProcessOpen] = useState(false);
  const [edgeOptVisible, setEdgeOptVisible] = useState(false);
  const [hoverTip, setHoverTip] = useState<HoverTipPayload | null>(null);

  const deviceSectionRef = useRef<HTMLDivElement>(null);
  const splitMenuRef = useRef<HTMLDivElement>(null);
  const materialDropRef = useRef<HTMLDivElement>(null);
  const edgeOptTimerRef = useRef<number | null>(null);

  const flashAutoEdgeOptimized = () => {
    setEdgeOptVisible(true);
    if (edgeOptTimerRef.current) window.clearTimeout(edgeOptTimerRef.current);
    edgeOptTimerRef.current = window.setTimeout(() => setEdgeOptVisible(false), 3200);
  };

  useEffect(() => {
    setMaterialDropOpen(false);
    setOpenDropdown(null);
    setInkStackSubOpen(false);
    setSplitMenuOpen(false);
    setHoverTip(null);
  }, [project.id, project.recId]);

  // Auto-close floating dropdowns and hover tips when switching device, mode, or selection
  useEffect(() => {
    setOpenDropdown(null);
    setInkStackSubOpen(false);
    setHoverTip(null);
  }, [
    project.dev,
    project.selectedId,
    project.selectedEffectLayerId,
    project.pp.inkConfigMode,
    project.pp.printMode,
    project.activeCraftMode,
  ]);

  // Guarantee hoverTip never lingers after clicking, scrolling, switching views, or losing focus
  useEffect(() => {
    if (!hoverTip) return;
    const dismiss = () => setHoverTip(null);
    window.addEventListener('pointerdown', dismiss, true);
    window.addEventListener('mousedown', dismiss, true);
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('wheel', dismiss, true);
    window.addEventListener('keydown', dismiss, true);
    window.addEventListener('blur', dismiss);
    document.addEventListener('visibilitychange', dismiss);
    return () => {
      window.removeEventListener('pointerdown', dismiss, true);
      window.removeEventListener('mousedown', dismiss, true);
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('wheel', dismiss, true);
      window.removeEventListener('keydown', dismiss, true);
      window.removeEventListener('blur', dismiss);
      document.removeEventListener('visibilitychange', dismiss);
    };
  }, [hoverTip]);

  // Auto-close floating popovers on outside pointerdown or Escape
  useEffect(() => {
    if (!splitMenuOpen && !materialDropOpen && !openDropdown) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (splitMenuOpen && !splitMenuRef.current?.contains(target)) {
        setSplitMenuOpen(false);
      }
      if (materialDropOpen && !materialDropRef.current?.contains(target)) {
        setMaterialDropOpen(false);
      }
      if (openDropdown && !(target instanceof Element && target.closest('[data-custom-dropdown]'))) {
        setOpenDropdown(null);
        setInkStackSubOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSplitMenuOpen(false);
        setMaterialDropOpen(false);
        setOpenDropdown(null);
        setInkStackSubOpen(false);
        setFontDropOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [splitMenuOpen, materialDropOpen, openDropdown]);

  const patchPp = (patch: Partial<PrintParams>) => {
    onUpdateProject((p) => ({
      ...p,
      paramsCustomized: true,
      pp: { ...p.pp, ...patch, useRecommended: false },
    }));
  };

  const applyRecommendedPp = () => {
    const rec = getRecommendedPrintParams(project.activeCraftMode, project.mat);
    onUpdateProject((p) => ({
      ...p,
      paramsCustomized: false,
      gemTier: 'std',
      gemBrightScope: 'gem',
      enamelStyle: 'glass',
      nacreTopGloss: true,
      reliefTier: 'std',
      fluoIntensity: 'std',
      fluoWhiteMask: true,
      lightboxLit: true,
      lightboxLayerMode: 'double',
      lightboxLineartUrl: undefined,
      lightboxLineartReady: false,
      lightboxLineThreshold: 52,
      quicksandColor: 'gold',
      quicksandWindow: 'frame',
      quicksandFgUrl: undefined,
      quicksandFgReady: false,
      quicksandPreviewLayer: 'both',
      oilBrushStyle: 'classic',
      oilPaintLayers: 5,
      embroideryStyle: 'satin',
      embroideryLayers: 4,
      enamelLayers: 5,
      woodGrainStyle: 'walnut',
      stoneGrainStyle: 'slate',
      pp: rec,
      im: { ...p.im, dp: { ...p.im.dp, th: rec.reliefHeight } },
    }));
    onToast('已恢复推荐参数');
  };

  const showHoverTip = (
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
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverTip({
      title,
      text,
      top: Math.max(138, Math.min(window.innerHeight - 152, rect.top + rect.height / 2)),
      right: 324,
      visual,
      inkStack,
    });
  };

  const renderParamLabel = (
    label: string,
    tipText?: string,
    isModified?: boolean,
    rightNode?: React.ReactNode
  ) => (
    <div className="mb-1 flex items-center justify-between gap-1.5">
      <div className="flex items-center gap-1 min-w-0">
        {isModified && (
          <span
            title="已修改（偏离推荐值）"
            className="w-1.5 h-1.5 rounded-full bg-[var(--ac)] shrink-0"
          />
        )}
        <span className="text-[11.5px] font-medium text-[var(--t2)] truncate">{label}</span>
        {tipText && (
          <button
            type="button"
            aria-label={`${label}说明`}
            onMouseEnter={(e) => showHoverTip(e, tipText, label)}
            onMouseLeave={() => setHoverTip(null)}
            onClick={(e) => {
              e.stopPropagation();
              setHoverTip(null);
            }}
            className="w-4 h-4 rounded-full grid place-items-center text-[var(--t3)] hover:text-[var(--t1)] cursor-help shrink-0"
          >
            <Info size={11.5} />
          </button>
        )}
      </div>
      {rightNode}
    </div>
  );

  const activeDevice =
    devices.find((d) => d.id === project.deviceId) ??
    devices.find((d) => d.type === project.dev) ??
    devices[0];
  const resolvedProcessSteps: ProcessStepConfig[] =
    project.processSteps && project.processSteps.length > 0
      ? project.processSteps
      : [
          {
            id: 'step-primary',
            dev: project.dev,
            deviceId: activeDevice.id,
            label: project.dev === 'e' ? 'UV 打印' : '激光加工',
            printRegistrationMarks: false,
          },
        ];
  const isMultiProcess = resolvedProcessSteps.length > 1;
  const secondaryStep = isMultiProcess ? resolvedProcessSteps[1] : null;
  const secondaryDevice = secondaryStep
    ? devices.find((d) => d.id === secondaryStep.deviceId) ??
      devices.find((d) => d.type === secondaryStep.dev) ??
      null
    : null;

  const handleAddProcessStep = () => {
    const existingDevs = new Set(resolvedProcessSteps.map((s) => s.dev));
    const nextDev: DeviceType = existingDevs.has('e') ? 'r' : 'e';
    const nextDevice = devices.find((d) => d.type === nextDev) ?? activeDevice;
    const baseSteps: ProcessStepConfig[] = resolvedProcessSteps.map((s) =>
      s.dev === 'e' ? { ...s, printRegistrationMarks: true } : s
    );
    const addedStep: ProcessStepConfig = {
      id: `step-${nextDev}-${Date.now()}`,
      dev: nextDev,
      deviceId: nextDevice.id,
      label: nextDev === 'e' ? 'UV 打印' : '激光加工',
      printRegistrationMarks: nextDev === 'e',
    };
    onUpdateProject((p) => ({
      ...p,
      processSteps: [...baseSteps, addedStep],
      transferAlignMode: p.transferAlignMode ?? 'auto_vision',
    }));
    onToast(`已串联工序「${addedStep.label} · ${nextDevice.name}」`);
  };

  const handleRemoveProcessStep = (stepId: string) => {
    const remaining = resolvedProcessSteps.filter((s) => s.id !== stepId);
    if (remaining.length === 0) return;
    const keep = remaining[0];
    onUpdateProject((p) => ({
      ...p,
      dev: keep.dev,
      deviceId: keep.deviceId,
      processSteps: remaining.length === 1 ? undefined : remaining,
      objects: p.objects.map((o) =>
        remaining.some((s) => s.dev === o.process) ? o : { ...o, process: keep.dev }
      ),
    }));
    onToast('已移除串联工序');
  };

  const handleSwapProcessOrder = () => {
    if (resolvedProcessSteps.length < 2) return;
    const swapped = [resolvedProcessSteps[1], resolvedProcessSteps[0]];
    onUpdateProject((p) => ({
      ...p,
      processSteps: swapped,
    }));
  };

  const handleChangeStepDevice = (stepId: string, nextDeviceId: string) => {
    const nextSteps = resolvedProcessSteps.map((s) =>
      s.id === stepId ? { ...s, deviceId: nextDeviceId } : s
    );
    const isFirst = nextSteps[0]?.id === stepId;
    onUpdateProject((p) => ({
      ...p,
      deviceId: isFirst ? nextDeviceId : p.deviceId,
      processSteps: isMultiProcess ? nextSteps : undefined,
    }));
  };

  const handleToggleRegMarks = (stepId: string) => {
    const nextSteps = resolvedProcessSteps.map((s) =>
      s.id === stepId ? { ...s, printRegistrationMarks: !s.printRegistrationMarks } : s
    );
    onUpdateProject((p) => ({
      ...p,
      processSteps: nextSteps,
    }));
  };

  const craftBadge = getProjectCraftBadge(project.activeCraftMode, activeDevice, project.dev);
  const selectedObj = project.objects.find((o) => o.id === project.selectedId) ?? null;
  const effectiveCraftDev: DeviceType =
    selectedObj && isMultiProcess ? selectedObj.process : project.dev;
  const activeZoneLayer =
    project.layers.find((l) => l.id === project.activeLayerId) ??
    project.layers[project.layers.length - 1] ??
    null;

  const selectedEffectLayer =
    !selectedObj && project.selectedEffectLayerId != null
      ? project.layers.find((l) => l.id === project.selectedEffectLayerId) ?? null
      : null;

  const inspectedEffectLayer =
    canvasEditMode === 'select_zone'
      ? activeZoneLayer ?? selectedEffectLayer
      : !canvasEditMode
      ? selectedEffectLayer
      : null;
  const currentMat = MATERIALS[project.mat] ?? MATERIALS[0];

  // Selection-centric auto-expand: keep print params collapsed when image is selected (E.3)
  useEffect(() => {
    if (inspectedEffectLayer || canvasEditMode) return;
    onAutoExpandForObject(selectedObj ? selectedObj.kind : null, project.dev);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedObj?.id, inspectedEffectLayer?.id, canvasEditMode, project.id, project.dev]);

  const EFFECT_VARIANT_CHOICES: Array<{
    label: string;
    fx: EffectKind;
    swatch: string;
    initialParams?: Record<string, number>;
  }> = [
    { label: '荧光', fx: '荧光', swatch: '#ff2a5f' },
    { label: '夜光', fx: '夜光', swatch: '#22c55e' },
    {
      label: '烫金',
      fx: '烫金',
      swatch: 'linear-gradient(135deg,#fde68a,#d97706)',
      initialParams: { 烫印效果: 0 },
    },
    {
      label: '烫银',
      fx: '烫金',
      swatch: 'linear-gradient(135deg,#f8fafc,#94a3b8)',
      initialParams: { 烫印效果: 1 },
    },
    {
      label: '玫瑰金',
      fx: '烫金',
      swatch: 'linear-gradient(135deg,#fed7aa,#e18b7e)',
      initialParams: { 烫印效果: 2 },
    },
    { label: '仿宝石', fx: '仿宝石', swatch: '#a855f7' },
    {
      label: '仿螺钿',
      fx: '仿螺钿',
      swatch: 'linear-gradient(135deg,#2dd4bf,#818cf8,#f472b6)',
    },
    { label: '仿玻璃珐琅', fx: '仿珐琅', swatch: '#2563eb' },
    { label: '镜面', fx: '镜面', swatch: '#0ea5e9' },
    { label: '哑光', fx: '哑光', swatch: '#64748b' },
  ];

  const formatEffectChipName = (l: EffectLayer) => {
    if (l.fx === '烫金') {
      const idx = l.params['烫印效果'] ?? l.params['箔膜材质'] ?? 0;
      return ['烫金', '烫银', '玫瑰金'][idx] ?? '烫金';
    }
    if (l.fx === '荧光') {
      const idx = l.params['荧光颜色'] ?? l.params['荧光色系'] ?? 0;
      return ['荧光红', '荧光橙'][idx] ?? '荧光红';
    }
    return l.fx;
  };

  const getEffectSwatch = (l: EffectLayer) => {
    if (l.fx === '烫金') {
      const idx = l.params['烫印效果'] ?? l.params['箔膜材质'] ?? 0;
      if (idx === 1) return 'linear-gradient(135deg,#f8fafc,#94a3b8)';
      if (idx === 2) return 'linear-gradient(135deg,#fed7aa,#e18b7e)';
      return 'linear-gradient(135deg,#fde68a,#d97706)';
    }
    if (l.fx === '荧光') {
      const idx = l.params['荧光颜色'] ?? l.params['荧光色系'] ?? 0;
      return idx === 1 ? '#ff6b1a' : '#ff2a5f';
    }
    if (l.fx === '仿螺钿') {
      return 'linear-gradient(135deg,#2dd4bf,#818cf8,#f472b6)';
    }
    return EFFECTS_META[l.fx].color;
  };

  const renderAcc = (
    id: string,
    title: string,
    summary: string,
    body: React.ReactNode,
    defaultOpen = false,
    headerAction?: React.ReactNode
  ) => {
    const isOpen = openAcc[id] ?? defaultOpen;
    return (
      <div className="border-b border-[var(--bd)]">
        <div className="px-3.5 py-2.5 flex items-center gap-1.5 hover:bg-[var(--sub)]/70 transition-colors">
          <button
            type="button"
            onClick={() => toggleAcc(id)}
            className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
          >
            <span className="font-semibold text-[12px] text-[var(--t1)] whitespace-nowrap">{title}</span>
            {!isOpen && summary && (
              <span className="flex-1 text-right text-[11px] text-[var(--t3)] truncate">{summary}</span>
            )}
          </button>
          {headerAction}
          <button
            type="button"
            onClick={() => toggleAcc(id)}
            title={isOpen ? '收起' : '展开'}
            className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:text-[var(--t1)] shrink-0 cursor-pointer"
          >
            <ChevronDown
              size={14}
              className={`transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
        {isOpen && <div className="px-3.5 pb-3.5 flex flex-col gap-2.5">{body}</div>}
      </div>
    );
  };

  const handleDimensionChange = (obj: CanvasObject, key: 'w' | 'h', nextVal: number) => {
    const safe = Math.max(16, nextVal);
    if (obj.lockAspect && obj.w > 0 && obj.h > 0) {
      const ratio = obj.w / obj.h;
      if (key === 'w') {
        onUpdateObject(obj.id, { w: safe, h: +(safe / ratio).toFixed(1) }, true);
      } else {
        onUpdateObject(obj.id, { h: safe, w: +(safe * ratio).toFixed(1) }, true);
      }
    } else {
      onUpdateObject(obj.id, { [key]: safe }, true);
    }
  };

  const currentPlatform =
    PLATFORMS[project.dev][project.platIdx[project.dev]] ?? PLATFORMS[project.dev][0];
  const hasArtOnCanvas = project.objects.some((o) => o.visible && o.kind === 'image');
  const printableUvObjects = project.objects.filter(
    (o) => o.visible && (isMultiProcess ? o.process === 'e' : true)
  );
  const hasPrintableObjects = printableUvObjects.length > 0;
  const primaryPreviewObj =
    (selectedObj && selectedObj.kind === 'image' ? selectedObj : null) ??
    printableUvObjects.find((o) => o.kind === 'image') ??
    printableUvObjects[0] ??
    null;
  const showObjectProps = !canvasEditMode && !!selectedObj;
  const showJobSettings = !canvasEditMode && !selectedObj && !inspectedEffectLayer;

  return (
    <aside className="w-[308px] shrink-0 bg-[var(--sf)] border-l border-[var(--bd)] flex flex-col min-h-0">
      {/* Compact Restrained Bound Device Row */}
      <div ref={deviceSectionRef} className="px-3 pt-2.5 pb-2 flex flex-col gap-2">
        <div className="h-[34px] px-2.5 rounded-lg bg-[var(--sub)] flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-[2px] shrink-0 ${
              activeDevice.type === 'e' ? 'bg-[var(--uv)]' : 'bg-[var(--lz)]'
            }`}
          />
          <span className="font-semibold text-[12px] text-[var(--t1)] truncate">
            {activeDevice.name}
          </span>
          <span
            className={`text-[11px] shrink-0 flex items-center gap-1 ${
              activeDevice.connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--t3)]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                activeDevice.connected ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {activeDevice.connected
              ? activeDevice.job?.running
                ? '加工中'
                : '空闲'
              : '离线'}
          </span>
          <span className="flex-1" />
          <button
            type="button"
            title="更换绑定设备"
            onClick={onOpenSwitchDevice}
            className="w-6 h-6 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--sf)] hover:text-[var(--t1)] cursor-pointer shrink-0"
          >
            <ArrowLeftRight size={12.5} />
          </button>
          <button
            type="button"
            title="前往设备管理与手动控制"
            onClick={(e) => {
              e.stopPropagation();
              setSplitMenuOpen(false);
              setMaterialDropOpen(false);
              setOpenDropdown(null);
              onGoDevice?.();
            }}
            className="w-6 h-6 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--sf)] hover:text-[var(--t1)] cursor-pointer shrink-0"
          >
            <Sliders size={12.5} />
          </button>
          <button
            type="button"
            data-coach-target="connect-device"
            title={activeDevice.connected ? '断开设备' : '连接设备'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleConnect(activeDevice.type);
            }}
            className={`w-6 h-6 rounded grid place-items-center hover:bg-[var(--sf)] cursor-pointer ${
              activeDevice.connected ? 'text-[var(--t2)] hover:text-[var(--t1)]' : 'text-[var(--t3)]'
            }`}
          >
            <Power size={12.5} />
          </button>
        </div>

        {/* Chained Secondary Device Status Row (only when multi-process is active) */}
        {isMultiProcess && secondaryDevice && (
          <div className="h-[30px] px-2.5 rounded-lg bg-[var(--sub)]/70 flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-[2px] shrink-0 ${
                secondaryDevice.type === 'e' ? 'bg-[var(--uv)]' : 'bg-[var(--lz)]'
              }`}
            />
            <span className="font-medium text-[12px] text-[var(--t1)] truncate">
              {secondaryDevice.name}
            </span>
            <span
              className={`text-[11px] shrink-0 flex items-center gap-1 ${
                secondaryDevice.connected
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[var(--t3)]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  secondaryDevice.connected ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              {secondaryDevice.connected ? '空闲' : '离线'}
            </span>
            <span className="flex-1" />
            <button
              type="button"
              title={secondaryDevice.connected ? '断开设备' : '连接设备'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleConnect(secondaryDevice.type);
              }}
              className={`w-6 h-6 rounded grid place-items-center hover:bg-[var(--sf)] cursor-pointer ${
                secondaryDevice.connected
                  ? 'text-[var(--t2)] hover:text-[var(--t1)]'
                  : 'text-[var(--t3)]'
              }`}
            >
              <Power size={12} />
            </button>
          </div>
        )}

        {/* Live Job Progress Bar directly under bound device */}
        {(() => {
          const liveJobDev =
            activeDevice.job && (activeDevice.job.running || activeDevice.job.paused)
              ? activeDevice
              : devices.find((d) => d.job && (d.job.running || d.job.paused));
          if (!liveJobDev || !liveJobDev.job) return null;
          const job = liveJobDev.job;
          const pct = Math.min(100, Math.max(0, Math.round(job.progress)));
          const totalMin = job.totalMinutes ?? 18;
          const remainMin = Math.max(1, Math.ceil(((100 - pct) / 100) * totalMin));
          const stage = job.lowInkPaused
            ? '白墨不足已暂停'
            : job.paused
            ? '已暂停'
            : job.stageLabel || (liveJobDev.type === 'e' ? 'UV 打印中' : '激光加工中');
          return (
            <div
              className={`px-2.5 py-2 rounded-lg border flex flex-col gap-1.5 text-[11.5px] ${
                job.lowInkPaused
                  ? 'border-red-300 dark:border-red-800 bg-red-50/90 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                  : 'border-[var(--bd2)] bg-[var(--sub)] text-[var(--t1)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      job.lowInkPaused
                        ? 'bg-red-500'
                        : job.paused
                        ? 'bg-amber-500'
                        : 'bg-[var(--ac)] animate-pulse'
                    }`}
                  />
                  {liveJobDev.id !== activeDevice.id && (
                    <span className="font-semibold shrink-0">{liveJobDev.name}</span>
                  )}
                  <span className="text-[var(--t2)] truncate">{stage}</span>
                  <span className="font-mono-num font-semibold shrink-0">{pct}%</span>
                  {!job.lowInkPaused && (
                    <span className="text-[10.5px] text-[var(--t3)] font-mono-num shrink-0">
                      余约 {remainMin} 分
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  {job.lowInkPaused ? (
                    <button
                      type="button"
                      onClick={() => onRefillWhiteInkResume?.(liveJobDev.id)}
                      className="h-5 px-2 rounded bg-[var(--inv)] text-[var(--ink)] text-[10.5px] font-medium cursor-pointer"
                    >
                      补充并继续
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        title={job.paused ? '继续加工' : '暂停加工'}
                        onClick={() => onPauseResumeJob?.(liveJobDev.id)}
                        className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                      >
                        {job.paused ? <Play size={11} /> : <Pause size={11} />}
                      </button>
                      <button
                        type="button"
                        title="取消作业"
                        onClick={() => onCancelJob?.(liveJobDev.id)}
                        className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:bg-red-500/10 hover:text-[var(--warn)] cursor-pointer"
                      >
                        <Square size={10} />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--hv)] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    job.lowInkPaused ? 'bg-red-500' : 'bg-[var(--ac)]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })()}

        {/* Primary Action Row: [预览] + [开始加工 · 设备名 ▾] */}
        <div className="flex items-center gap-2 relative">
          <button
            type="button"
            data-coach-target="preview-btn"
            title="加工效果预览"
            onClick={onOpenPreview}
            className="h-8 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] font-medium text-[var(--t1)] cursor-pointer shrink-0 transition-colors"
          >
            加工预览
          </button>
          <div ref={splitMenuRef} className="flex flex-1 relative min-w-0">
            <button
              type="button"
              data-coach-target="start-job"
              onClick={() => {
                if (preflight && !preflight.canStart) {
                  const firstBlocker = preflight.blocking[0];
                  if (firstBlocker && onFlashBlocker) {
                    onFlashBlocker(firstBlocker);
                  } else if (firstBlocker?.actionType && onPreflightAction) {
                    onPreflightAction(firstBlocker.actionType);
                  } else {
                    onToast(firstBlocker?.label ?? '请先处理阻断项后再开始加工');
                  }
                  return;
                }
                onStartJob();
              }}
              className={`flex-1 h-8 px-2 rounded-l-lg text-[12px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-opacity min-w-0 ${
                preflight && !preflight.canStart
                  ? 'bg-[var(--hv)] text-[var(--t3)] hover:text-[var(--t2)]'
                  : 'bg-[var(--inv)] text-[var(--ink)] hover:opacity-90'
              }`}
            >
              <span className="truncate">开始加工 · {activeDevice.name}</span>
            </button>
            <button
              type="button"
              title="更多加工选项"
              onClick={() => {
                setMaterialDropOpen(false);
                setOpenDropdown(null);
                setSplitMenuOpen((v) => !v);
              }}
              className={`w-7 h-8 rounded-r-lg border-l grid place-items-center cursor-pointer transition-opacity shrink-0 ${
                preflight && !preflight.canStart
                  ? 'border-[var(--bd)] bg-[var(--hv)] text-[var(--t3)] hover:text-[var(--t1)]'
                  : 'border-white/15 bg-[var(--inv)] text-[var(--ink)] hover:opacity-90'
              }`}
            >
              <ChevronDown size={13} />
            </button>

            {splitMenuOpen && (
              <div className="absolute right-0 top-[36px] w-[184px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-1 z-30">
                <button
                  type="button"
                  onClick={() => {
                    setSplitMenuOpen(false);
                    onAddToQueue();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-[12px] hover:bg-[var(--hv)] flex items-center gap-2 cursor-pointer"
                >
                  <ListPlus size={13} className="text-[var(--t2)]" /> 加入队列
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSplitMenuOpen(false);
                    onSaveRecipe();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-[12px] hover:bg-[var(--hv)] flex items-center gap-2 cursor-pointer"
                >
                  <BookmarkPlus size={13} className="text-[var(--t2)]" /> 存为配方
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSplitMenuOpen(false);
                    const blob = new Blob(
                      [JSON.stringify({ project: project.name, dev: project.dev, pp: project.pp, lz: project.lz }, null, 2)],
                      { type: 'application/json' }
                    );
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${project.name}.lgs.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    onToast(`已导出加工文件 ${project.name}.lgs.json`);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-[12px] hover:bg-[var(--hv)] flex items-center gap-2 cursor-pointer"
                >
                  <Download size={13} className="text-[var(--t2)]" /> 导出加工文件
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Single-Source Blocking Notice (hidden when Left Step 4 'run' preflight card already displays it!) */}
        {preflight &&
          !preflight.canStart &&
          preflight.blocking[0] &&
          !(activeCraft && activeCraftStep === 'run') && (
          <div className="flex items-center justify-between gap-2 text-[11px] text-red-600 dark:text-red-400 px-0.5">
            <span className="truncate">{preflight.blocking[0].label}</span>
            {preflight.blocking[0].actionType &&
              preflight.blocking[0].actionLabel &&
              onPreflightAction && (
                <button
                  type="button"
                  data-coach-target={
                    preflight.blocking[0].actionType === 'goto_device_ink' ||
                    preflight.blocking[0].actionType === 'view_ink'
                      ? 'goto-device-ink'
                      : undefined
                  }
                  onClick={() => onPreflightAction(preflight.blocking[0].actionType!)}
                  className="font-medium underline underline-offset-2 shrink-0 cursor-pointer"
                >
                  {preflight.blocking[0].actionLabel}
                </button>
              )}
          </div>
        )}
      </div>
      <div className="border-b border-[var(--bd)] shrink-0" />

      {/* Scrollable Inspector Sections */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* === D.2–D.5 & E.3: PINNED ON-CANVAS EDIT MODE PARAMETER PANEL === */}
        {canvasEditMode === 'cutout' && (
          <div className="px-3.5 py-3 border-b border-[var(--bd)] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-[var(--t1)]">抠图参数</span>
              <button
                type="button"
                onClick={() => onQuickAi('cutout')}
                className="h-7 px-2.5 rounded-lg bg-[var(--ac)] text-white text-[11.5px] font-medium inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
              >
                <Sparkles size={12} /> 一键抠主体
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--hv)]">
              <button
                type="button"
                onClick={() => setCutoutTool('brush')}
                className={`h-7 rounded-md text-[11.5px] font-medium cursor-pointer ${
                  cutoutTool === 'brush'
                    ? 'bg-[var(--sf)] text-emerald-600 shadow-xs'
                    : 'text-[var(--t2)]'
                }`}
              >
                保留
              </button>
              <button
                type="button"
                onClick={() => setCutoutTool('erase')}
                className={`h-7 rounded-md text-[11.5px] font-medium cursor-pointer ${
                  cutoutTool === 'erase'
                    ? 'bg-[var(--sf)] text-rose-600 shadow-xs'
                    : 'text-[var(--t2)]'
                }`}
              >
                去除
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                <span>容差</span>
                <span className="font-mono-num text-[var(--t1)]">{cutoutTol}</span>
              </div>
              <input
                type="range"
                min={5}
                max={80}
                value={cutoutTol}
                onChange={(e) => setCutoutTol(+e.target.value)}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                <span>羽化</span>
                <span className="font-mono-num text-[var(--t1)]">
                  {project.im.cutoutFeather ?? 0} px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                value={project.im.cutoutFeather ?? 0}
                onChange={(e) =>
                  onUpdateIm((im) => ({ ...im, cutoutFeather: +e.target.value }), false)
                }
                onPointerUp={() => onUpdateIm((im) => im, true)}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                <span>画笔大小</span>
                <span className="font-mono-num text-[var(--t1)]">{cutoutBrush} px</span>
              </div>
              <input
                type="range"
                min={6}
                max={48}
                value={cutoutBrush}
                onChange={(e) => setCutoutBrush(+e.target.value)}
                className="w-full"
              />
            </div>
          </div>
        )}

        {canvasEditMode === 'lineart' && (
          <div className="px-3.5 py-3 border-b border-[var(--bd)] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-[var(--t1)]">线稿参数</span>
              <button
                type="button"
                onClick={() => onQuickAi('lineart')}
                className="h-7 px-2.5 rounded-lg bg-[var(--ac)] text-white text-[11.5px] font-medium inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
              >
                <Sparkles size={12} /> 一键提取
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                <span>阈值</span>
                <span className="font-mono-num text-[var(--t1)]">{project.im.line.dt}</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={project.im.line.dt}
                onChange={(e) =>
                  onUpdateIm(
                    (im) => ({ ...im, line: { ...im.line, on: true, dt: +e.target.value } }),
                    false
                  )
                }
                onPointerUp={() => onUpdateIm((im) => im, true)}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                <span>粗细</span>
                <span className="font-mono-num text-[var(--t1)]">{project.im.line.w}</span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                step={0.5}
                value={project.im.line.w}
                onChange={(e) =>
                  onUpdateIm(
                    (im) => ({ ...im, line: { ...im.line, on: true, w: +e.target.value } }),
                    false
                  )
                }
                onPointerUp={() => onUpdateIm((im) => im, true)}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                <span>细节</span>
                <span className="font-mono-num text-[var(--t1)]">
                  {project.im.line.detail ?? 50}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={project.im.line.detail ?? 50}
                onChange={(e) =>
                  onUpdateIm(
                    (im) => ({ ...im, line: { ...im.line, on: true, detail: +e.target.value } }),
                    false
                  )
                }
                onPointerUp={() => onUpdateIm((im) => im, true)}
                className="w-full"
              />
            </div>

            <div className="flex items-center justify-between text-[12px] text-[var(--t2)]">
              <span>反相</span>
              <ToggleSwitch
                checked={project.im.line.inv}
                onChange={(v) =>
                  onUpdateIm((im) => ({ ...im, line: { ...im.line, on: true, inv: v } }), true)
                }
              />
            </div>
          </div>
        )}

        {canvasEditMode === 'adjust' && (
          <div className="px-3.5 py-3 border-b border-[var(--bd)] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-[var(--t1)]">调色参数</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onQuickAi('adjust')}
                  className="h-6.5 px-2 rounded-md bg-[var(--acs)] text-[var(--ac)] text-[11px] font-medium hover:opacity-90 cursor-pointer"
                >
                  自动优化
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateIm(
                      (im) => ({
                        ...im,
                        adj: {
                          br: 0,
                          ct: 0,
                          sat: 0,
                          temp: 0,
                          gray: false,
                          bin: false,
                          inv: false,
                          dith: 0,
                        },
                      }),
                      true
                    )
                  }
                  className="h-6.5 px-2 rounded-md border border-[var(--bd2)] text-[11px] text-[var(--t2)] hover:text-[var(--t1)] cursor-pointer"
                >
                  重置
                </button>
              </div>
            </div>

            {(
              [
                { key: 'br' as const, label: '亮度', min: -60, max: 60 },
                { key: 'ct' as const, label: '对比', min: -60, max: 60 },
                { key: 'sat' as const, label: '饱和', min: -100, max: 100 },
                { key: 'temp' as const, label: '色温', min: -60, max: 60 },
              ] as const
            ).map(({ key, label, min, max }) => {
              const val = (project.im.adj[key] ?? 0) as number;
              return (
                <div key={key}>
                  <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                    <span>{label}</span>
                    <span className="font-mono-num text-[var(--t1)]">{val}</span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={val}
                    onChange={(e) =>
                      onUpdateIm(
                        (im) => ({ ...im, adj: { ...im.adj, [key]: +e.target.value } }),
                        false
                      )
                    }
                    onPointerUp={() => onUpdateIm((im) => im, true)}
                    className="w-full"
                  />
                </div>
              );
            })}

            <div className="flex items-center justify-between text-[12px] text-[var(--t2)]">
              <span>灰度</span>
              <ToggleSwitch
                checked={project.im.adj.gray}
                onChange={(v) =>
                  onUpdateIm((im) => ({ ...im, adj: { ...im.adj, gray: v } }), true)
                }
              />
            </div>

            <div className="flex items-center justify-between text-[12px] text-[var(--t2)]">
              <span>二值化</span>
              <ToggleSwitch
                checked={project.im.adj.bin}
                onChange={(v) =>
                  onUpdateIm((im) => ({ ...im, adj: { ...im.adj, bin: v } }), true)
                }
              />
            </div>

            {/* D.4: Laser engraving additionally shows 抖动算法 */}
            {project.dev === 'r' && (
              <div>
                <div className="text-[11.5px] text-[var(--t2)] mb-1.5">抖动算法</div>
                <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-[var(--hv)]">
                  {(['无', 'Floyd', 'Bayer', '半调'] as const).map((lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() =>
                        onUpdateIm((im) => ({ ...im, adj: { ...im.adj, dith: idx } }), true)
                      }
                      className={`h-6.5 rounded-md text-[11px] font-medium cursor-pointer ${
                        project.im.adj.dith === idx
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
          </div>
        )}

        {/* === RIGHT PANEL ZONE TOOLS (Matches reference right column: 工具 -> 智能/手动 -> 提取方式 -> 编辑 保留/移除 -> 色差/画笔大小) === */}
        {inspectedEffectLayer && (() => {
          const z = inspectedEffectLayer;
          const spotMeta = SPOT_INK_META[getLayerSpotInk(z)];
          const subLbl = spotMeta.label;
          const swatch = spotMeta.color;
          const effectiveTab: 'smart' | 'manual' =
            selTool === 'brush' || selTool === 'lasso' ? 'manual' : zoneToolTab;

          return (
            <div className="border-b border-[var(--bd)] flex flex-col">
              {/* Top Title Row: 工具 + Active Zone Tag + Close */}
              <div className="px-3.5 py-2.5 bg-[var(--sub)]/45 border-b border-[var(--bd)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[13px] font-semibold text-[var(--t1)]">工具</span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--sf)] border border-[var(--bd)] text-[11px] text-[var(--t2)] truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ background: swatch }}
                    />
                    <span className="font-medium text-[var(--t1)] truncate">
                      {z.name || '选区 1'}
                    </span>
                    <span className="opacity-70 truncate">· {subLbl}</span>
                  </span>
                </div>
                <button
                  type="button"
                  title="退出选区编辑"
                  onClick={() => onSelectEffectLayer(null)}
                  className="w-6 h-6 rounded-md grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer shrink-0"
                >
                  <X size={13} />
                </button>
              </div>

              <div className="px-3.5 py-3 flex flex-col gap-3.5">
                {/* 智能 / 手动 Segmented Control */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--sub)] border border-[var(--bd)]/60">
                  <button
                    type="button"
                    onClick={() => {
                      setZoneToolTab('smart');
                      if (selTool === 'brush' || selTool === 'lasso') setSelTool('wand');
                      setSelMode(true);
                    }}
                    className={`h-8 rounded-lg text-[12.5px] font-medium cursor-pointer transition-all ${
                      effectiveTab === 'smart'
                        ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                        : 'text-[var(--t2)] hover:text-[var(--t1)]'
                    }`}
                  >
                    智能
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setZoneToolTab('manual');
                      if (selTool === 'wand') setSelTool('brush');
                      setSelMode(true);
                    }}
                    className={`h-8 rounded-lg text-[12.5px] font-medium cursor-pointer transition-all ${
                      effectiveTab === 'manual'
                        ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                        : 'text-[var(--t2)] hover:text-[var(--t1)]'
                    }`}
                  >
                    手动
                  </button>
                </div>

                {/* 提取方式 (智能) OR 工具类型 (手动) */}
                {effectiveTab === 'smart' ? (
                  <div className="flex flex-col gap-2">
                    <div className="text-[12px] text-[var(--t2)]">提取方式</div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelTool('wand');
                          setSelMode(true);
                        }}
                        className={`h-9 rounded-lg border text-[12.5px] font-medium cursor-pointer transition-all ${
                          selTool === 'wand' && z.autoMode !== 'subject' && z.autoMode !== 'full'
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5'
                            : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t1)] hover:bg-[var(--hv)]'
                        }`}
                      >
                        颜色
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelTool('rect');
                          setSelMode(true);
                        }}
                        className={`h-9 rounded-lg border text-[12.5px] font-medium cursor-pointer transition-all ${
                          selTool === 'rect'
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5'
                            : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t1)] hover:bg-[var(--hv)]'
                        }`}
                      >
                        局部
                      </button>
                      <button
                        type="button"
                        onClick={() => onAutoSelectEffect(z.id, 'auto')}
                        className={`h-9 rounded-lg border text-[12.5px] font-medium cursor-pointer transition-all ${
                          z.autoMode === 'auto'
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5'
                            : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t1)] hover:bg-[var(--hv)]'
                        }`}
                      >
                        目标
                      </button>
                      <button
                        type="button"
                        onClick={() => onAutoSelectEffect(z.id, 'subject')}
                        className={`h-9 rounded-lg border text-[12.5px] font-medium cursor-pointer transition-all ${
                          z.autoMode === 'subject'
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5'
                            : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t1)] hover:bg-[var(--hv)]'
                        }`}
                      >
                        主体
                      </button>
                      <button
                        type="button"
                        onClick={() => onAutoSelectEffect(z.id, 'full')}
                        className={`h-9 rounded-lg border text-[12.5px] font-medium cursor-pointer transition-all ${
                          z.autoMode === 'full'
                            ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5'
                            : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t1)] hover:bg-[var(--hv)]'
                        }`}
                      >
                        轮廓
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="text-[12px] text-[var(--t2)]">工具类型</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          ['brush', '画笔'],
                          ['lasso', '套索'],
                          ['rect', '框选'],
                        ] as const
                      ).map(([tid, lbl]) => (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => {
                            setSelTool(tid);
                            setSelMode(true);
                          }}
                          className={`h-9 rounded-lg border text-[12px] font-medium cursor-pointer transition-all ${
                            selTool === tid
                              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5'
                              : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t1)] hover:bg-[var(--hv)]'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 编辑: 保留 / 移除 */}
                <div className="flex flex-col gap-2">
                  <div className="text-[12px] text-[var(--t2)]">编辑</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelErase(false)}
                      className={`h-20 rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        !selErase
                          ? 'border-emerald-500 bg-[var(--sf)] text-[var(--t1)]'
                          : 'border-transparent bg-[var(--sub)]/75 text-[var(--t2)] hover:bg-[var(--hv)]'
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <Wand2 size={18} strokeWidth={1.8} />
                        <Plus size={10} strokeWidth={2.5} className="absolute -top-1 -right-2 text-emerald-600" />
                      </div>
                      <span className="text-[12.5px] font-medium">保留</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelErase(true)}
                      className={`h-20 rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        selErase
                          ? 'border-emerald-500 bg-[var(--sf)] text-[var(--t1)]'
                          : 'border-transparent bg-[var(--sub)]/75 text-[var(--t2)] hover:bg-[var(--hv)]'
                      }`}
                    >
                      <div className="relative flex items-center justify-center">
                        <Wand2 size={18} strokeWidth={1.8} />
                        <Minus size={10} strokeWidth={2.5} className="absolute -top-1 -right-2 text-rose-500" />
                      </div>
                      <span className="text-[12.5px] font-medium">移除</span>
                    </button>
                  </div>
                </div>

                {/* 色差 (智能) OR 画笔大小 (手动) */}
                {effectiveTab === 'manual' ? (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--t2)]">画笔大小</span>
                      <span className="font-mono-num text-[var(--t1)]">{selBrush}</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={64}
                      value={selBrush}
                      onChange={(e) => setSelBrush(+e.target.value)}
                      className="w-full accent-emerald-600"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--t2)]">色差</span>
                      <span className="font-mono-num text-[var(--t1)]">{selTol}</span>
                    </div>
                    <input
                      type="range"
                      min={8}
                      max={90}
                      value={selTol}
                      onChange={(e) => setSelTol(+e.target.value)}
                      className="w-full accent-emerald-600"
                    />
                  </div>
                )}

                {/* Compact Bottom Row: 反选 + 清空选区 */}
                <div className="pt-2 border-t border-[var(--bd)] grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(z.id, (prev) => ({ ...prev, inverted: !prev.inverted }))
                    }
                    className={`h-8 rounded-lg border text-[12px] font-medium cursor-pointer transition-colors ${
                      z.inverted
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t1)] hover:bg-[var(--hv)]'
                    }`}
                  >
                    反选
                  </button>
                  <button
                    type="button"
                    onClick={() => onClearEffectLayer(z.id)}
                    className="h-8 rounded-lg border border-[var(--bd)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] text-[var(--t2)] hover:text-[var(--t1)] cursor-pointer transition-colors"
                  >
                    清空选区
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* === SELECTED OBJECT PROPERTIES (Chapter 5: No image filename, no duplicate opacity/cutout/AI; Job Settings stay visible below) === */}
        {showObjectProps && selectedObj && (
          <div className="border-b-2 border-[var(--bd)]">
            <div className="px-3.5 py-2 bg-[var(--sub)]/50 border-b border-[var(--bd)] flex items-center justify-between">
              <span className="text-[11.5px] font-semibold text-[var(--t1)]">
                对象 · {KIND_LABELS[selectedObj.kind]}
              </span>
              <button
                type="button"
                title="取消选中"
                onClick={() => onSelectObject(null)}
                className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
              >
                <X size={12} />
              </button>
            </div>

            {/* Alignment + Flip Single Bar */}
            <div className="px-3 py-2 border-b border-[var(--bd)] flex flex-col gap-1.5">
              <div className="text-[11px] font-medium text-[var(--t3)] px-0.5">对齐</div>
              <div className="flex items-center justify-between gap-0.5">
              {(['left', 'centerH', 'right', 'top', 'centerV', 'bottom'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  title={
                    {
                      left: '左对齐平台',
                      centerH: '水平居中',
                      right: '右对齐平台',
                      top: '顶对齐平台',
                      centerV: '垂直居中',
                      bottom: '底对齐平台',
                    }[dir]
                  }
                  onClick={() => onAlignObject(dir)}
                  className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                >
                  <AlignIcon dir={dir} size={14} />
                </button>
              ))}
              <div className="w-px h-4 bg-[var(--bd)] mx-0.5 shrink-0" />
              <button
                type="button"
                title="水平翻转"
                onClick={() => onUpdateObject(selectedObj.id, { flipH: !selectedObj.flipH }, true)}
                className={`w-7 h-7 rounded-md grid place-items-center cursor-pointer ${
                  selectedObj.flipH
                    ? 'bg-[var(--acs)] text-[var(--ac)]'
                    : 'text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)]'
                }`}
              >
                <FlipHorizontal2 size={14} />
              </button>
              <button
                type="button"
                title="垂直翻转"
                onClick={() => onUpdateObject(selectedObj.id, { flipV: !selectedObj.flipV }, true)}
                className={`w-7 h-7 rounded-md grid place-items-center cursor-pointer ${
                  selectedObj.flipV
                    ? 'bg-[var(--acs)] text-[var(--ac)]'
                    : 'text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)]'
                }`}
              >
                <FlipVertical2 size={14} />
              </button>
              </div>
            </div>

            {/* === 1. ELEMENT-SPECIFIC CONTROLS FIRST (Auto-expanded for the selected element) === */}

            {/* TEXT SPECIFIC CONTROLS */}
            {selectedObj.kind === 'text' &&
              renderAcc(
                'font',
                '文字排版',
                selectedObj.fontFamily ?? '',
                <div className="flex flex-col gap-2.5">
                  <input
                    type="text"
                    value={selectedObj.text ?? ''}
                    onChange={(e) => onUpdateObject(selectedObj.id, { text: e.target.value }, true)}
                    className="w-full h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12px]"
                  />

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setFontDropOpen((v) => !v)}
                      className="w-full h-8 px-2.5 rounded-lg border border-[var(--bd)] bg-[var(--sf)] flex items-center justify-between text-[12px] cursor-pointer"
                    >
                      <span style={{ fontFamily: selectedObj.fontFamily }}>{selectedObj.fontFamily}</span>
                      <ChevronDown size={13} className="text-[var(--t3)]" />
                    </button>
                    {fontDropOpen && (
                      <div className="mt-1 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] p-1 flex flex-col gap-0.5">
                        {FONTS.map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => {
                              onUpdateObject(selectedObj.id, { fontFamily: f }, true);
                              setFontDropOpen(false);
                            }}
                            className={`h-7 px-2 rounded flex items-center justify-between text-[12px] cursor-pointer ${
                              f === selectedObj.fontFamily ? 'bg-[var(--acs)] text-[var(--ac)]' : 'hover:bg-[var(--hv)]'
                            }`}
                          >
                            <span style={{ fontFamily: f }}>{f}</span>
                            <span className="text-[11px] text-[var(--t3)]" style={{ fontFamily: f }}>
                              Aa
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--hv)]">
                    <button
                      type="button"
                      onClick={() => onUpdateObject(selectedObj.id, { fontWeight: 400 }, true)}
                      className={`h-6 rounded-md text-[11px] font-medium cursor-pointer ${
                        (selectedObj.fontWeight ?? 700) < 600
                          ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                          : 'text-[var(--t2)]'
                      }`}
                    >
                      常规体
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateObject(selectedObj.id, { fontWeight: 700 }, true)}
                      className={`h-6 rounded-md text-[11px] font-medium cursor-pointer ${
                        (selectedObj.fontWeight ?? 700) >= 600
                          ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                          : 'text-[var(--t2)]'
                      }`}
                    >
                      粗体
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateObject(selectedObj.id, { fontItalic: !selectedObj.fontItalic }, true)
                      }
                      className={`h-6 rounded-md text-[11px] font-medium italic cursor-pointer ${
                        selectedObj.fontItalic
                          ? 'bg-[var(--sf)] text-[var(--ac)] shadow-xs'
                          : 'text-[var(--t2)]'
                      }`}
                    >
                      斜体
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                      <span>字号</span>
                      <span className="font-mono-num">{selectedObj.fontSize ?? 24} px</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={64}
                      value={selectedObj.fontSize ?? 24}
                      onChange={(e) =>
                        onUpdateObject(selectedObj.id, { fontSize: +e.target.value }, true)
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                      <span>字距</span>
                      <span className="font-mono-num">{selectedObj.letterSpacing ?? 0}</span>
                    </div>
                    <input
                      type="range"
                      min={-2}
                      max={14}
                      value={selectedObj.letterSpacing ?? 0}
                      onChange={(e) =>
                        onUpdateObject(selectedObj.id, { letterSpacing: +e.target.value }, true)
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="text-[11px] text-[var(--t3)] mb-1.5">文字颜色</div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {SWATCH_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => onUpdateObject(selectedObj.id, { fill: hex }, true)}
                          className={`w-5 h-5 rounded-full border cursor-pointer ${
                            selectedObj.fill === hex
                              ? 'ring-2 ring-[var(--ac)] ring-offset-1 border-white'
                              : 'border-black/20'
                          }`}
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[11.5px] text-[var(--t2)] mb-1">
                      <span>弧形弯曲</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-num">{selectedObj.arc ?? 0}°</span>
                        {(selectedObj.arc ?? 0) !== 0 && (
                          <button
                            type="button"
                            title="归零"
                            onClick={() => onUpdateObject(selectedObj.id, { arc: 0 }, true)}
                            className="text-[var(--ac)] hover:underline cursor-pointer"
                          >
                            <RotateCcw size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={-80}
                      max={80}
                      value={selectedObj.arc ?? 0}
                      onChange={(e) =>
                        onUpdateObject(selectedObj.id, { arc: +e.target.value }, true)
                      }
                      className="w-full"
                    />
                  </div>
                </div>,
                true
              )}

            {/* SHAPE & PATH SPECIFIC PROPERTIES */}
            {(selectedObj.kind === 'shape' || selectedObj.kind === 'path') &&
              renderAcc(
                'shapeProps',
                selectedObj.kind === 'shape' ? '图形与填充属性' : '路径与填充属性',
                selectedObj.fill && selectedObj.fill !== 'none' ? '已填充' : '仅描边',
                <div className="flex flex-col gap-2.5">
                  {selectedObj.kind === 'shape' && (
                    <div>
                      <div className="text-[11px] text-[var(--t3)] mb-1">图形形态</div>
                      <div className="grid grid-cols-5 gap-1 p-0.5 rounded-lg bg-[var(--hv)]">
                        {([
                          ['rect', '矩形'],
                          ['circle', '圆形'],
                          ['polygon', '多边'],
                          ['star', '星形'],
                          ['hex', '六边'],
                        ] as const).map(([st, lbl]) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => onUpdateObject(selectedObj.id, { shapeType: st }, true)}
                            className={`h-6 rounded-md text-[10.5px] font-medium cursor-pointer ${
                              (selectedObj.shapeType ?? 'rect') === st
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

                  {selectedObj.kind === 'shape' && (selectedObj.shapeType ?? 'rect') === 'rect' && (
                    <div>
                      <div className="flex justify-between text-[11.5px] text-[var(--t2)] mb-1">
                        <span>圆角半径</span>
                        <span className="font-mono-num">{selectedObj.cornerRadius ?? 8} px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={48}
                        value={selectedObj.cornerRadius ?? 8}
                        onChange={(e) =>
                          onUpdateObject(selectedObj.id, { cornerRadius: +e.target.value }, true)
                        }
                        className="w-full"
                      />
                    </div>
                  )}

                  {selectedObj.kind === 'path' && (
                    <div className="flex items-center justify-between text-[12px] text-[var(--t2)]">
                      <span>闭合路径</span>
                      <ToggleSwitch
                        checked={!!selectedObj.closed}
                        onChange={(v) => onUpdateObject(selectedObj.id, { closed: v }, true)}
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between text-[11.5px] text-[var(--t2)] mb-1.5">
                      <span>内部填充</span>
                      {selectedObj.fill && selectedObj.fill !== 'none' ? (
                        <button
                          type="button"
                          title="删除填充"
                          onClick={() => onUpdateObject(selectedObj.id, { fill: 'none' }, true)}
                          className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--warn)] cursor-pointer"
                        >
                          <Minus size={13} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="添加填充"
                          onClick={() => onUpdateObject(selectedObj.id, { fill: '#2563eb38' }, true)}
                          className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--ac)] cursor-pointer"
                        >
                          <Plus size={13} />
                        </button>
                      )}
                    </div>
                    {selectedObj.fill && selectedObj.fill !== 'none' && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {SWATCH_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => onUpdateObject(selectedObj.id, { fill: `${hex}38` }, true)}
                            className={`w-5 h-5 rounded-full border cursor-pointer ${
                              selectedObj.fill?.startsWith(hex)
                                ? 'ring-2 ring-[var(--ac)] ring-offset-1 border-white'
                                : 'border-black/20'
                            }`}
                            style={{ background: hex }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>,
                true
              )}

            {/* BARCODE / QR SPECIFIC PROPERTIES */}
            {selectedObj.kind === 'barcode' &&
              renderAcc(
                'codeProps',
                '条码 / 二维码属性',
                selectedObj.codeType === 'qr' ? '二维码' : '条形码',
                <div className="flex flex-col gap-2.5">
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--hv)]">
                    <button
                      type="button"
                      onClick={() => onUpdateObject(selectedObj.id, { codeType: 'qr', w: 84, h: 84 }, true)}
                      className={`h-6 rounded-md text-[11.5px] font-medium cursor-pointer ${
                        selectedObj.codeType === 'qr'
                          ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                          : 'text-[var(--t2)]'
                      }`}
                    >
                      二维码 QR
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateObject(selectedObj.id, { codeType: 'barcode', w: 140, h: 52 }, true)
                      }
                      className={`h-6 rounded-md text-[11.5px] font-medium cursor-pointer ${
                        selectedObj.codeType === 'barcode'
                          ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                          : 'text-[var(--t2)]'
                      }`}
                    >
                      条形码 Code128
                    </button>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--t3)] mb-1">编码内容</div>
                    <input
                      type="text"
                      value={selectedObj.codeValue ?? ''}
                      onChange={(e) =>
                        onUpdateObject(selectedObj.id, { codeValue: e.target.value }, true)
                      }
                      className="w-full h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] font-mono-num text-[12px]"
                    />
                  </div>
                </div>,
                true
              )}

            {/* BRAILLE SPECIFIC PROPERTIES */}
            {selectedObj.kind === 'braille' &&
              renderAcc(
                'brailleProps',
                '盲文点阵属性',
                selectedObj.brailleText ?? '',
                <div className="flex flex-col gap-2.5">
                  <div>
                    <div className="text-[11px] text-[var(--t3)] mb-1">转换文本（英文）</div>
                    <input
                      type="text"
                      value={selectedObj.brailleText ?? ''}
                      onChange={(e) =>
                        onUpdateObject(selectedObj.id, { brailleText: e.target.value }, true)
                      }
                      className="w-full h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12px]"
                    />
                  </div>
                </div>,
                true
              )}

            {/* === 2. TRANSFORM (Unified 2x3 grid matching Screenshot 1) === */}
            {renderAcc(
              'tf',
              '变换',
              `${Math.round(selectedObj.w)} × ${Math.round(selectedObj.h)}`,
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <label className="h-7 px-2 rounded-md border border-[var(--bd)] bg-[var(--sf)] flex items-center justify-between text-[11.5px]">
                    <span className="text-[var(--t3)]">X</span>
                    <input
                      type="number"
                      value={Math.round(selectedObj.x)}
                      onChange={(e) =>
                        onUpdateObject(selectedObj.id, { x: +e.target.value }, true)
                      }
                      className="w-16 text-right font-mono-num bg-transparent outline-none"
                    />
                  </label>
                  <label className="h-7 px-2 rounded-md border border-[var(--bd)] bg-[var(--sf)] flex items-center justify-between text-[11.5px]">
                    <span className="text-[var(--t3)]">Y</span>
                    <input
                      type="number"
                      value={Math.round(selectedObj.y)}
                      onChange={(e) =>
                        onUpdateObject(selectedObj.id, { y: +e.target.value }, true)
                      }
                      className="w-16 text-right font-mono-num bg-transparent outline-none"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="flex-1 h-7 px-2 rounded-md border border-[var(--bd)] bg-[var(--sf)] flex items-center justify-between text-[11.5px]">
                    <span className="text-[var(--t3)]">W</span>
                    <input
                      type="number"
                      value={Math.round(selectedObj.w)}
                      onChange={(e) => handleDimensionChange(selectedObj, 'w', +e.target.value)}
                      className="w-14 text-right font-mono-num bg-transparent outline-none"
                    />
                  </label>
                  <button
                    type="button"
                    title={selectedObj.lockAspect ? '已锁定宽高比' : '自由缩放宽高'}
                    onClick={() =>
                      onUpdateObject(selectedObj.id, { lockAspect: !selectedObj.lockAspect }, true)
                    }
                    className={`w-7 h-7 rounded-md border grid place-items-center shrink-0 cursor-pointer ${
                      selectedObj.lockAspect
                        ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]'
                        : 'border-[var(--bd)] text-[var(--t3)] hover:text-[var(--t1)]'
                    }`}
                  >
                    {selectedObj.lockAspect ? <Link2 size={13} /> : <Unlink2 size={13} />}
                  </button>
                  <label className="flex-1 h-7 px-2 rounded-md border border-[var(--bd)] bg-[var(--sf)] flex items-center justify-between text-[11.5px]">
                    <span className="text-[var(--t3)]">H</span>
                    <input
                      type="number"
                      value={Math.round(selectedObj.h)}
                      onChange={(e) => handleDimensionChange(selectedObj, 'h', +e.target.value)}
                      className="w-14 text-right font-mono-num bg-transparent outline-none"
                    />
                  </label>
                </div>

                <div className={`grid gap-2 ${selectedObj.kind === 'image' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                  <label className="h-7 px-2 rounded-md border border-[var(--bd)] bg-[var(--sf)] flex items-center justify-between text-[11.5px]">
                    <span className="text-[var(--t3)]">旋转</span>
                    <input
                      type="number"
                      value={Math.round(selectedObj.rotation)}
                      onChange={(e) =>
                        onUpdateObject(selectedObj.id, { rotation: +e.target.value }, true)
                      }
                      className="w-14 text-right font-mono-num bg-transparent outline-none"
                    />
                  </label>
                  {selectedObj.kind !== 'image' && (
                    <label className="h-7 px-2 rounded-md border border-[var(--bd)] bg-[var(--sf)] flex items-center justify-between text-[11.5px]">
                      <span className="text-[var(--t3)]">不透明度</span>
                      <input
                        type="number"
                        min={10}
                        max={100}
                        value={Math.round(selectedObj.opacity)}
                        onChange={(e) =>
                          onUpdateObject(
                            selectedObj.id,
                            { opacity: Math.max(10, Math.min(100, +e.target.value)) },
                            true
                          )
                        }
                        className="w-12 text-right font-mono-num bg-transparent outline-none"
                      />
                    </label>
                  )}
                </div>
              </div>,
              true
            )}

            {/* Progressive Stroke Section (+ to add, - to remove) */}
            {(selectedObj.kind === 'shape' ||
              selectedObj.kind === 'path' ||
              selectedObj.kind === 'text') && (
              <div className="border-b border-[var(--bd)]">
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="font-semibold text-[12px] text-[var(--t1)]">描边轮廓</span>
                  {selectedObj.strokeEnabled ? (
                    <button
                      type="button"
                      title="删除描边"
                      onClick={() =>
                        onUpdateObject(selectedObj.id, { strokeEnabled: false }, true)
                      }
                      className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--warn)] cursor-pointer"
                    >
                      <Minus size={13} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      title="添加描边"
                      onClick={() =>
                        onUpdateObject(
                          selectedObj.id,
                          {
                            strokeEnabled: true,
                            strokeWidth: selectedObj.strokeWidth ?? 2,
                            strokeColor: selectedObj.strokeColor ?? '#141923',
                          },
                          true
                        )
                      }
                      className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--ac)] cursor-pointer"
                    >
                      <Plus size={13} />
                    </button>
                  )}
                </div>
                {selectedObj.strokeEnabled && (
                  <div className="px-3.5 pb-3.5 flex flex-col gap-2">
                    <div className="flex justify-between text-[11.5px] text-[var(--t2)]">
                      <span>线宽</span>
                      <span className="font-mono-num">{selectedObj.strokeWidth ?? 2} px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      value={selectedObj.strokeWidth ?? 2}
                      onChange={(e) =>
                        onUpdateObject(selectedObj.id, { strokeWidth: +e.target.value }, true)
                      }
                      className="w-full"
                    />
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[var(--hv)]">
                      {([
                        ['solid', '实线'],
                        ['dashed', '虚线'],
                      ] as const).map(([style, lbl]) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => onUpdateObject(selectedObj.id, { strokeDash: style }, true)}
                          className={`h-6 rounded text-[11px] font-medium cursor-pointer ${
                            (selectedObj.strokeDash ?? 'solid') === style
                              ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                              : 'text-[var(--t2)]'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {SWATCH_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => onUpdateObject(selectedObj.id, { strokeColor: hex }, true)}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            selectedObj.strokeColor === hex
                              ? 'ring-2 ring-[var(--ac)] ring-offset-1 border-white'
                              : 'border-black/20'
                          }`}
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Object-level Chained Process Assignment (Custom Dropdown — zero native <select>) */}
            {isMultiProcess && (
              <div className="px-3.5 py-2.5 border-b border-[var(--bd)] flex items-center justify-between gap-2">
                <span className="text-[11.5px] text-[var(--t2)] shrink-0">所属工序</span>
                <div className="relative flex-1 max-w-[184px]" data-custom-dropdown>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenDropdown(openDropdown === 'obj-proc' ? null : 'obj-proc')
                    }
                    className="w-full h-7.5 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] flex items-center justify-between gap-1.5 text-[11.5px] font-medium text-[var(--t1)] cursor-pointer"
                  >
                    <span className="truncate">
                      {(() => {
                        const idx = resolvedProcessSteps.findIndex(
                          (s) => s.dev === selectedObj.process
                        );
                        const step = resolvedProcessSteps[idx >= 0 ? idx : 0];
                        return `${idx === 1 ? '②' : '①'} ${step.label}`;
                      })()}
                    </span>
                    <ChevronDown size={12} className="text-[var(--t3)] shrink-0" />
                  </button>
                  {openDropdown === 'obj-proc' && (
                    <div className="absolute right-0 left-0 top-8.5 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-1 z-40 flex flex-col gap-0.5">
                      {resolvedProcessSteps.map((step, idx) => {
                        const d =
                          devices.find((x) => x.id === step.deviceId) ??
                          devices.find((x) => x.type === step.dev);
                        const active = selectedObj.process === step.dev;
                        return (
                          <button
                            key={step.id}
                            type="button"
                            onClick={() => {
                              onUpdateObject(selectedObj.id, { process: step.dev }, true);
                              setOpenDropdown(null);
                            }}
                            className={`w-full px-2 py-1.5 rounded-lg text-left text-[11.5px] flex items-center justify-between cursor-pointer ${
                              active
                                ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                                : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                            }`}
                          >
                            <span className="truncate">
                              {idx === 0 ? '①' : '②'} {step.label} · {d?.name ?? ''}
                            </span>
                            {active && <Check size={12} className="shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3.7: Object-Level Laser Properties (切割 / 雕刻 / 划线 + 功率 / 速度 / 次数) */}
            {effectiveCraftDev === 'r' && (() => {
              const objMode = selectedObj.laserMode ?? project.lz.mode;
              const objPower = selectedObj.laserPower ?? project.lz.power;
              const objSpeed = selectedObj.laserSpeed ?? project.lz.speed;
              const objPasses = selectedObj.laserPasses ?? project.lz.passes;
              const patchLaserObj = (
                patch: Partial<{
                  laserMode: 0 | 1 | 2;
                  laserPower: number;
                  laserSpeed: number;
                  laserPasses: number;
                }>
              ) => {
                onUpdateObject(selectedObj.id, patch, true);
                onUpdateProject((p) => ({
                  ...p,
                  lz: {
                    ...p.lz,
                    mode: patch.laserMode ?? p.lz.mode,
                    power: patch.laserPower ?? p.lz.power,
                    speed: patch.laserSpeed ?? p.lz.speed,
                    passes: patch.laserPasses ?? p.lz.passes,
                  },
                }));
              };
              return (
                <div className="px-3.5 py-3 flex flex-col gap-2.5">
                  <div>
                    {renderParamLabel(
                      '加工方式',
                      '切割用于切穿轮廓，雕刻用于填充图案表面，划线仅沿路径浅刻定位线。',
                      false
                    )}
                    <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--hv)]">
                      {(['切割', '雕刻', '划线'] as const).map((m, idx) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => patchLaserObj({ laserMode: idx as 0 | 1 | 2 })}
                          className={`h-7 rounded-md text-[11.5px] font-medium cursor-pointer ${
                            objMode === idx
                              ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                              : 'text-[var(--t2)] hover:text-[var(--t1)]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  {(
                    [
                      ['激光功率', 'laserPower', objPower, 10, 100, '%', '激光输出功率百分比；功率越高切得越深，过高易灼黑边缘。'],
                      ['移动速度', 'laserSpeed', objSpeed, 1, 100, 'mm/s', '激光头移动速度；速度越慢能量停留越久，切割越深。'],
                      ['加工次数', 'laserPasses', objPasses, 1, 10, '次', '沿同一路径重复加工的次数；厚材料建议多次低功率切割。'],
                    ] as const
                  ).map(([lbl, key, val, min, max, unit, tip]) => (
                    <div key={key}>
                      {renderParamLabel(
                        lbl,
                        tip,
                        false,
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={min}
                            max={max}
                            value={val}
                            onChange={(e) => {
                              const n = Math.max(min, Math.min(max, +e.target.value || min));
                              patchLaserObj({ [key]: n });
                            }}
                            className="w-12 h-6 px-1.5 rounded border border-[var(--bd)] bg-[var(--sf)] text-right font-mono-num text-[11px] text-[var(--t1)] outline-none"
                          />
                          <span className="text-[10.5px] text-[var(--t3)]">{unit}</span>
                        </div>
                      )}
                      <input
                        type="range"
                        min={min}
                        max={max}
                        value={val}
                        onChange={(e) => patchLaserObj({ [key]: +e.target.value })}
                        className="w-full"
                      />
                    </div>
                  ))}
                  {objMode === 0 && (
                    <div className="flex items-center justify-between text-[11.5px]">
                      {renderParamLabel(
                        '防掉落连接点',
                        '切割轮廓时保留微小断点，防止切穿后的小零件掉落移动。',
                        false
                      )}
                      <ToggleSwitch
                        checked={project.lz.tabs}
                        onChange={(v) =>
                          onUpdateProject((p) => ({ ...p, lz: { ...p.lz, tabs: v } }))
                        }
                      />
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* === SCHEME B: UNIVERSAL WORKSPACE INSPECTOR (Flat, Read-Only Case, ≤5 Decisions) === */}
        {showJobSettings && (
          <div className="flex flex-col">
            {/* Compact Collapsible Copies & Chained Processes */}
            {!selectedObj && (
              <div className="border-b border-[var(--bd)] order-2">
                <button
                  type="button"
                  onClick={() => setCopiesProcessOpen((v) => !v)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[var(--sub)]/70 transition-colors text-left cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {copiesProcessOpen ? (
                      <ChevronDown size={13} className="text-[var(--t3)] shrink-0" />
                    ) : (
                      <ChevronRight size={13} className="text-[var(--t3)] shrink-0" />
                    )}
                    <span className="font-semibold text-[12px] text-[var(--t1)]">份数与工序</span>
                  </span>
                  <span className="text-[11px] text-[var(--t3)] truncate font-mono-num">
                    {project.copies ?? 1} 份 · {resolvedProcessSteps.length} 工序
                  </span>
                </button>
                {copiesProcessOpen && (
                  <>
                <div className="px-3.5 py-2 border-t border-[var(--bd)] flex items-center justify-between gap-3">
                  <span className="text-[12px] text-[var(--t2)] shrink-0">打印份数</span>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={project.copies ?? 1}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        copies: Math.max(1, Math.min(99, +e.target.value || 1)),
                      }))
                    }
                    className="w-24 h-7 px-2.5 rounded-md border border-[var(--bd2)] bg-[var(--sf)] font-mono-num text-[12px] text-[var(--t1)] outline-none focus:border-[var(--ac)]"
                  />
                </div>

                {/* 加工准备已收敛至画布右侧扫描/平台入口与基材选择器，避免多处重复 */}

                {/* Chained Manufacturing Processes in Default Print View (Custom Dropdowns — zero native <select>) */}
                <div className="px-3.5 py-3 border-b border-[var(--bd)] flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-[var(--t1)]">工序</span>
                    {isMultiProcess && (
                      <button
                        type="button"
                        onClick={handleSwapProcessOrder}
                        className="text-[11px] text-[var(--t3)] hover:text-[var(--t1)] cursor-pointer"
                      >
                        调换顺序
                      </button>
                    )}
                  </div>

                  {resolvedProcessSteps.map((step, idx) => {
                    const stepDevices = devices.filter((d) => d.type === step.dev);
                    const stepDevObj =
                      stepDevices.find((d) => d.id === step.deviceId) ?? stepDevices[0];
                    const stepPlat =
                      PLATFORMS[step.dev][project.platIdx[step.dev]] ?? PLATFORMS[step.dev][0];
                    const objCount = project.objects.filter(
                      (o) => o.visible && o.process === step.dev
                    ).length;
                    const stepNum = idx === 0 ? '①' : '②';
                    const devDropKey = `step-dev-${step.id}`;

                    return (
                      <React.Fragment key={step.id}>
                        {idx === 1 && (
                          <div className="flex items-center justify-between gap-2 py-0.5">
                            <span className="text-[11px] text-[var(--t3)] shrink-0">
                              移动工件后对位
                            </span>
                            <div className="relative" data-custom-dropdown>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenDropdown(
                                    openDropdown === 'transfer-align' ? null : 'transfer-align'
                                  )
                                }
                                className="h-7 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[11.5px] text-[var(--t1)] inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <span>
                                  {(project.transferAlignMode ?? 'auto_vision') === 'auto_vision'
                                    ? '自动 · 视觉'
                                    : '手动 · 原点'}
                                </span>
                                <ChevronDown size={11.5} className="text-[var(--t3)]" />
                              </button>
                              {openDropdown === 'transfer-align' && (
                                <div className="absolute right-0 top-8 w-[124px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-1 z-40 flex flex-col gap-0.5">
                                  {(
                                    [
                                      ['auto_vision', '自动 · 视觉'],
                                      ['manual_origin', '手动 · 原点'],
                                    ] as const
                                  ).map(([mode, lbl]) => {
                                    const active =
                                      (project.transferAlignMode ?? 'auto_vision') === mode;
                                    return (
                                      <button
                                        key={mode}
                                        type="button"
                                        onClick={() => {
                                          onUpdateProject((p) => ({
                                            ...p,
                                            transferAlignMode: mode,
                                          }));
                                          setOpenDropdown(null);
                                        }}
                                        className={`w-full px-2 py-1.5 rounded-lg text-left text-[11.5px] flex items-center justify-between cursor-pointer ${
                                          active
                                            ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                                            : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                                        }`}
                                      >
                                        <span>{lbl}</span>
                                        {active && <Check size={11.5} />}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div
                          className={`rounded-xl border p-2.5 flex flex-col gap-2 ${
                            idx === 0
                              ? 'border-[var(--ac)]/55 bg-[var(--sf)]'
                              : 'border-[var(--bd)] bg-[var(--sub)]/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--t1)] min-w-0">
                              <span
                                className={`w-2 h-2 rounded-[2px] shrink-0 ${
                                  step.dev === 'e' ? 'bg-[var(--uv)]' : 'bg-[var(--lz)]'
                                }`}
                              />
                              <span className="truncate">
                                {stepNum} {step.label}
                              </span>
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[11px] text-[var(--t3)] font-mono-num">
                                {objCount} 个对象
                              </span>
                              {isMultiProcess && (
                                <button
                                  type="button"
                                  title="移除该工序"
                                  onClick={() => handleRemoveProcessStep(step.id)}
                                  className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:text-[var(--t1)] hover:bg-[var(--hv)] cursor-pointer"
                                >
                                  <X size={11.5} />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] text-[var(--t2)] shrink-0">设备</span>
                            <div className="relative flex-1 max-w-[172px]" data-custom-dropdown>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenDropdown(openDropdown === devDropKey ? null : devDropKey)
                                }
                                className="w-full h-7 px-2 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[11.5px] text-[var(--t1)] flex items-center justify-between gap-1 cursor-pointer"
                              >
                                <span className="truncate">{stepDevObj?.name ?? ''}</span>
                                <ChevronDown size={11.5} className="text-[var(--t3)] shrink-0" />
                              </button>
                              {openDropdown === devDropKey && (
                                <div className="absolute left-0 right-0 top-8 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-1 z-40 flex flex-col gap-0.5">
                                  {stepDevices.map((d) => {
                                    const active = d.id === step.deviceId;
                                    return (
                                      <button
                                        key={d.id}
                                        type="button"
                                        onClick={() => {
                                          handleChangeStepDevice(step.id, d.id);
                                          setOpenDropdown(null);
                                        }}
                                        className={`w-full px-2 py-1.5 rounded-lg text-left text-[11.5px] flex items-center justify-between cursor-pointer ${
                                          active
                                            ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                                            : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                                        }`}
                                      >
                                        <span className="truncate">{d.name}</span>
                                        {active && <Check size={11.5} />}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="text-[11px] text-[var(--t3)] font-mono-num">
                            平台 {stepPlat.desc}
                          </div>

                          {step.dev === 'e' && isMultiProcess && (
                            <div className="flex items-center justify-between text-[11.5px] pt-1 border-t border-[var(--bd)]">
                              <span className="text-[var(--t2)]">打印定位标记</span>
                              <ToggleSwitch
                                checked={!!step.printRegistrationMarks}
                                onChange={() => handleToggleRegMarks(step.id)}
                              />
                            </div>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })}

                  {resolvedProcessSteps.length < 2 && (
                    <button
                      type="button"
                      onClick={handleAddProcessStep}
                      className="h-8 px-2.5 rounded-lg border border-dashed border-[var(--bd2)] hover:border-[var(--t2)] bg-[var(--sf)] hover:bg-[var(--sub)] flex items-center justify-between text-[12px] text-[var(--t2)] hover:text-[var(--t1)] cursor-pointer transition-colors"
                    >
                      <span>添加工序</span>
                      <Plus size={13} />
                    </button>
                  )}
                </div>
                  </>
                )}
              </div>
            )}

            {/* === 1. GLOBAL BED SETTINGS (基材 / 质量 / 白墨缩边 — Always visible even on empty canvas) === */}
            {(() => {
              const cid = project.activeCraftMode;
              const recPp = getRecommendedPrintParams(cid, project.mat);
              const currentInkOpt = getInkModeOption(project.pp.inkMode);
              const modeHasWhite = currentInkOpt.seq.includes('w');
              const modeHasVarnish = currentInkOpt.seq.includes('v');
              const chokeActive = !hasPrintableObjects || modeHasWhite;

              const getSlotPasses = (slot: InkLayerSlot): number => {
                if (slot === 'w') return Math.max(1, project.pp.whitePasses || 1);
                if (slot === 'c') return Math.max(1, project.pp.colorPasses || 1);
                return Math.max(1, project.pp.varnishPasses || 1);
              };

              const totalActiveLayers = currentInkOpt.seq.reduce(
                (sum, slot) => sum + getSlotPasses(slot),
                0
              );

              const availablePrimaryInkModes = INK_MODE_PRIMARY_OPTIONS;
              const availableStackInkModes = INK_MODE_STACK_OPTIONS;

              const handleSelectInkMode = (nextMode: InkChannelMode) => {
                const opt = getInkModeOption(nextMode);
                const hasW = opt.seq.includes('w');
                const hasC = opt.seq.includes('c');
                const hasV = opt.seq.includes('v');
                let w = hasW ? Math.max(opt.stacked ? 4 : 1, project.pp.whitePasses || 1) : 0;
                let c = hasC ? Math.max(1, project.pp.colorPasses || 1) : 0;
                let v = hasV
                  ? Math.max(opt.stacked && !hasW ? 4 : 1, project.pp.varnishPasses || 1)
                  : 0;
                const countTotal = () =>
                  opt.seq.reduce(
                    (s, slot) => s + (slot === 'w' ? w : slot === 'c' ? c : v),
                    0
                  );
                while (countTotal() > MAX_TOTAL_INK_LAYERS) {
                  if (w > 1) w -= 1;
                  else if (v > 1) v -= 1;
                  else if (c > 1) c -= 1;
                  else break;
                }
                patchPp({
                  inkMode: nextMode,
                  whitePasses: w,
                  colorPasses: c,
                  varnishPasses: v,
                });
                setOpenDropdown(null);
                setInkStackSubOpen(false);
              };

              const handleStepSlotLayers = (slot: InkLayerSlot, delta: number) => {
                const cur = getSlotPasses(slot);
                const occurrences = currentInkOpt.seq.filter((s) => s === slot).length;
                if (delta > 0 && totalActiveLayers + occurrences > MAX_TOTAL_INK_LAYERS) {
                  onToast(`最多支持 ${MAX_TOTAL_INK_LAYERS} 层叠印`);
                  return;
                }
                const next = Math.max(1, Math.min(MAX_TOTAL_INK_LAYERS, cur + delta));
                if (slot === 'w') patchPp({ whitePasses: next });
                else if (slot === 'c') patchPp({ colorPasses: next });
                else patchPp({ varnishPasses: next });
              };

              const guideCraftObj = project.recId
                ? CRAFT_CASES.find((c) => c.id === project.recId) ?? null
                : null;
              const dualLayerMode: 'none' | 'lightbox' | 'quicksand' =
                project.dualLayerMode ??
                (project.recId === 'lightbox'
                  ? 'lightbox'
                  : project.recId === 'quicksand'
                    ? 'quicksand'
                    : 'none');
              const isDepthActive =
                project.im.dp.gen === 2 || project.pp.printMode === 'relief';

              const modQuality = project.pp.quality !== recPp.quality;
              const modInset = chokeActive && Math.abs(project.pp.inset - recPp.inset) > 0.005;
              const modInkMode =
                project.pp.inkMode !== recPp.inkMode ||
                project.pp.whitePasses !== recPp.whitePasses ||
                project.pp.colorPasses !== recPp.colorPasses ||
                project.pp.varnishPasses !== recPp.varnishPasses;
              const modMirror = project.pp.mirror !== recPp.mirror;
              const modReliefHeight =
                isDepthActive && Math.abs(project.pp.reliefHeight - recPp.reliefHeight) > 0.04;
              const modVarnishFinish =
                modeHasVarnish && project.pp.varnishFinish !== recPp.varnishFinish;

              const hasAnyModified =
                effectiveCraftDev === 'e' &&
                (modQuality ||
                  modInset ||
                  modInkMode ||
                  modMirror ||
                  modReliefHeight ||
                  modVarnishFinish);

              const selectVarnishFinish = (finish: VarnishFinish) => {
                patchPp({
                  varnishFinish: finish,
                  uvPrintPower: finish === 'glossy' ? 0 : 100,
                  cureOnlyPass: finish === 'glossy',
                });
              };

              const qualityTip =
                '控制打印精度与速度：「快速」适合打样，「标准」日常均衡，「高品质」微距细节更佳。';
              const chokeTip =
                '当白墨和彩墨叠加打印时，此功能可防止出现明显的白边。它会将白墨层略微向内收缩，使彩墨层完全覆盖白墨层。默认设置为 0.05 毫米，如有需要也可手动调整。';

              // Derive 3D preview visual mode directly from universal project settings & machine ink pack
              const effectivePreviewCraftId =
                dualLayerMode === 'lightbox'
                  ? 'lightbox'
                  : dualLayerMode === 'quicksand'
                    ? 'quicksand'
                    : project.rz.gen === 2 || project.recId === 'lent' || project.recId === 'relief_lent'
                      ? isDepthActive || project.recId === 'relief_lent'
                        ? 'relief_lent'
                        : 'lent'
                      : activeDevice.inkPack === 'fluorescent' && modeHasVarnish
                        ? 'fluo'
                        : activeDevice.inkPack === 'glow' && modeHasVarnish
                          ? 'glow'
                          : activeDevice.inkPack === 'cold_foil' && modeHasVarnish
                            ? project.recId === 'nacre'
                              ? 'nacre'
                              : 'foil'
                            : isDepthActive
                              ? project.recId === 'oilpaint' ||
                                project.recId === 'enamel'
                                ? project.recId
                                : 'relief'
                              : project.recId || 'print';

              const previewCraftName = guideCraftObj?.name ?? '自由编辑';

              return (
                <>
                  {/* === 1. 通用材料行 (Compact Material Selector) === */}
                  <div className="px-3.5 py-2.5 border-b border-[var(--bd)] order-1">
                    <div ref={materialDropRef} className="relative">
                      <button
                        type="button"
                        data-coach-target="select-material"
                        onClick={() => {
                          setSplitMenuOpen(false);
                          setOpenDropdown(null);
                          setMaterialDropOpen((v) => !v);
                        }}
                        className="w-full h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] flex items-center justify-between gap-2 cursor-pointer min-w-0"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="text-[11.5px] text-[var(--t3)] shrink-0">材料</span>
                          <span
                            className="w-3 h-3 rounded-[3px] border border-black/15 shrink-0"
                            style={{ background: currentMat.textureGradient }}
                          />
                          <span className="text-[12px] font-medium text-[var(--t1)] truncate">
                            {currentMat.name}
                          </span>
                          <span className="text-[11px] font-mono-num text-[var(--t3)] shrink-0">
                            {project.thickness}mm
                          </span>
                        </span>
                        <ChevronDown size={13} className="text-[var(--t3)] shrink-0" />
                      </button>

                      {materialDropOpen && (
                        <div className="absolute left-0 right-0 top-[36px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl overflow-hidden flex flex-col z-40">
                          <div className="max-h-[220px] overflow-y-auto p-1.5 flex flex-col gap-0.5">
                            {[...MATERIALS]
                              .sort((a, b) => {
                                const aFav = favoriteMaterialIds.includes(a.id) ? 1 : 0;
                                const bFav = favoriteMaterialIds.includes(b.id) ? 1 : 0;
                                return bFav - aFav;
                              })
                              .map((m) => {
                                const active = project.mat === m.id;
                                const isFav = favoriteMaterialIds.includes(m.id);
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => {
                                      onUpdateProject((p) => {
                                        const nextRec = getRecommendedPrintParams(
                                          p.activeCraftMode,
                                          m.id
                                        );
                                        return {
                                          ...p,
                                          mat: m.id,
                                          thickness:
                                            p.activeCraftMode === 'nacre'
                                              ? 2
                                              : m.defaultThickness,
                                          thicknessSource: 'manual',
                                          pp: p.pp.useRecommended
                                            ? nextRec
                                            : {
                                                ...p.pp,
                                                whitePasses: nextRec.whitePasses,
                                                inkMode: nextRec.inkMode,
                                              },
                                          lz: {
                                            ...p.lz,
                                            power: m.laserPower || p.lz.power,
                                            speed: m.laserSpeed || p.lz.speed,
                                          },
                                        };
                                      });
                                      setMaterialDropOpen(false);
                                    }}
                                    className={`w-full px-2 py-1.5 rounded-lg text-left flex items-center gap-2 transition-colors cursor-pointer ${
                                      active
                                        ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                                        : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                                    }`}
                                  >
                                    <span
                                      className="w-4 h-4 rounded border border-black/15 shrink-0"
                                      style={{ background: m.textureGradient }}
                                    />
                                    <span className="flex-1 text-[12px] truncate">{m.name}</span>
                                    {isFav && (
                                      <Star
                                        size={11}
                                        className="fill-amber-400 text-amber-500 shrink-0"
                                      />
                                    )}
                                    {active && (
                                      <Check size={13} className="text-[var(--ac)] shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* === 3. 通用 UV 打印能力面板（平面 / 纹理 / 浮雕，自由编辑与案例完全一致） === */}
                  {effectiveCraftDev === 'e' && (
                    <div className="order-3">
                      <UniversalUvInspector
                        project={project}
                        activeDevice={activeDevice}
                        activeCoachTarget={activeCoachTarget}
                        currentMat={currentMat}
                        primaryPreviewObj={primaryPreviewObj}
                        cid={cid}
                        currentInkOpt={currentInkOpt}
                        availablePrimaryInkModes={availablePrimaryInkModes}
                        availableStackInkModes={availableStackInkModes}
                        modeHasVarnish={modeHasVarnish}
                        chokeActive={chokeActive}
                        totalActiveLayers={totalActiveLayers}
                        getSlotPasses={getSlotPasses}
                        getInkSlotLabel={getInkSlotLabel}
                        openDropdown={openDropdown}
                        setOpenDropdown={setOpenDropdown}
                        inkStackSubOpen={inkStackSubOpen}
                        setInkStackSubOpen={setInkStackSubOpen}
                        patchPp={patchPp}
                        applyRecommendedPp={applyRecommendedPp}
                        handleSelectInkMode={handleSelectInkMode}
                        handleStepSlotLayers={handleStepSlotLayers}
                        selectVarnishFinish={selectVarnishFinish}
                        hasAnyModified={hasAnyModified}
                        modQuality={modQuality}
                        modInset={modInset}
                        modInkMode={modInkMode}
                        modMirror={modMirror}
                        modVarnishFinish={modVarnishFinish}
                        qualityTip={qualityTip}
                        chokeTip={chokeTip}
                        effectivePreviewCraftId={effectivePreviewCraftId}
                        previewCraftName={previewCraftName}
                        renderParamLabel={renderParamLabel}
                        showHoverTip={showHoverTip}
                        clearHoverTip={() => setHoverTip(null)}
                        setDirectHoverTip={(tip) => setHoverTip(tip)}
                        onUpdateProject={onUpdateProject}
                        onEnterSpotMode={onEnterSpotMode}
                        savedRecipes={savedRecipes}
                        onSaveRecipe={onSaveRecipe}
                        onApplySavedRecipe={onApplySavedRecipe}
                        onQuickAi={onQuickAi}
                        onOpenEditor={onOpenEditor}
                        onOpenPreview={onOpenPreview}
                        onToast={onToast}
                      />
                    </div>
                  )}

                  {/* === 3. 激光预设 (Laser device mode) === */}
                  {effectiveCraftDev === 'r' && (() => {
                    const patchDefaultLaser = (
                      patch: Partial<{ mode: 0 | 1 | 2; power: number; speed: number; passes: number }>
                    ) => {
                      onUpdateProject((p) => ({
                        ...p,
                        lz: { ...p.lz, ...patch },
                        objects: p.objects.map((o) =>
                          o.process === 'r'
                            ? {
                                ...o,
                                ...(patch.mode !== undefined ? { laserMode: patch.mode } : {}),
                                ...(patch.power !== undefined ? { laserPower: patch.power } : {}),
                                ...(patch.speed !== undefined ? { laserSpeed: patch.speed } : {}),
                                ...(patch.passes !== undefined ? { laserPasses: patch.passes } : {}),
                              }
                            : o
                        ),
                      }));
                    };
                    return (
                      <div className="border-b border-[var(--bd)] order-3">
                        {/* Live Parameter-Reactive 3D Preview Thumbnail directly above 激光预设 */}
                        <PrintParam3DPreview
                          project={project}
                          detailObj={selectedObj}
                          effectiveCraftDev="r"
                          craftId={cid}
                          craftName={craftBadge.craftLabel}
                          material={currentMat}
                          inkModeLabel="激光加工"
                          inkSeq={[]}
                          modeHasVarnish={false}
                          onOpenPreview={onOpenPreview}
                        />
                        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[var(--sub)]/70 transition-colors">
                          <button
                            type="button"
                            onClick={() => setLaserParamsOpen((v) => !v)}
                            className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
                          >
                            {laserParamsOpen ? (
                              <ChevronDown size={13} className="text-[var(--t3)] shrink-0" />
                            ) : (
                              <ChevronRight size={13} className="text-[var(--t3)] shrink-0" />
                            )}
                            <span className="font-semibold text-[12px] text-[var(--t1)] whitespace-nowrap">
                              激光预设
                            </span>
                            {!laserParamsOpen && (
                              <span className="flex-1 text-right text-[11px] text-[var(--t3)] truncate">
                                {currentMat.name} {project.thickness}mm · {project.lz.power}%
                              </span>
                            )}
                          </button>
                          {(() => {
                            const laserRecipes = savedRecipes.filter((r) => r.dev === project.dev);
                            return (
                              <div className="relative shrink-0" data-custom-dropdown>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenDropdown((cur) =>
                                      cur === 'my_recipes_laser' ? null : 'my_recipes_laser'
                                    )
                                  }
                                  className={`h-6.5 px-2 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                    openDropdown === 'my_recipes_laser'
                                      ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]'
                                      : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t2)] hover:text-[var(--t1)] hover:bg-[var(--sub)]'
                                  }`}
                                >
                                  <BookmarkPlus size={11} />
                                  <span>我的配方</span>
                                  {laserRecipes.length > 0 && (
                                    <span className="font-mono-num text-[10px] opacity-80">
                                      ({laserRecipes.length})
                                    </span>
                                  )}
                                  <ChevronDown size={11} className="opacity-70" />
                                </button>
                                {openDropdown === 'my_recipes_laser' && (
                                  <div className="absolute right-0 top-[30px] w-56 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-2 flex flex-col gap-1.5 z-40">
                                    <div className="flex items-center justify-between px-1 pb-1 border-b border-[var(--bd)]">
                                      <span className="text-[11.5px] font-semibold text-[var(--t1)]">
                                        我的配方
                                      </span>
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
                                    </div>
                                    {laserRecipes.length === 0 ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenDropdown(null);
                                          onSaveRecipe();
                                        }}
                                        className="w-full h-8 rounded-lg border border-dashed border-[var(--bd2)] bg-[var(--sub)]/50 hover:border-[var(--ac)] hover:text-[var(--ac)] text-[11.5px] font-medium text-[var(--t2)] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                                      >
                                        <Plus size={12} />
                                        <span>保存当前参数为配方</span>
                                      </button>
                                    ) : (
                                      <div className="max-h-[200px] overflow-y-auto flex flex-col gap-1">
                                        {laserRecipes.slice(0, 8).map((r) => (
                                          <button
                                            key={r.id}
                                            type="button"
                                            onClick={() => {
                                              onApplySavedRecipe?.(r);
                                              setOpenDropdown(null);
                                            }}
                                            className="w-full px-2 py-1.5 rounded-lg border border-[var(--bd)] bg-[var(--sf)] hover:border-[var(--bd2)] hover:bg-[var(--sub)] flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                                          >
                                            <div className="min-w-0">
                                              <div className="text-[11.5px] font-medium text-[var(--t1)] truncate">
                                                {r.name}
                                              </div>
                                              <div className="text-[10.5px] text-[var(--t3)] truncate">
                                                {r.summary}
                                              </div>
                                            </div>
                                            <span className="text-[10.5px] text-[var(--ac)] font-medium shrink-0">
                                              套用
                                            </span>
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                        {laserParamsOpen && (
                          <div className="px-3.5 pb-3.5 pt-0.5 flex flex-col gap-2.5 text-[11.5px]">
                            <div>
                              {renderParamLabel(
                                '加工方式',
                                '切割用于切穿轮廓，雕刻用于表面填充，划线仅浅刻定位线。',
                                false
                              )}
                              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--hv)]">
                                {(['切割', '雕刻', '划线'] as const).map((m, idx) => (
                                  <button
                                    key={m}
                                    type="button"
                                    onClick={() => patchDefaultLaser({ mode: idx as 0 | 1 | 2 })}
                                    className={`h-7 rounded-md text-[11.5px] font-medium cursor-pointer ${
                                      project.lz.mode === idx
                                        ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                                        : 'text-[var(--t2)] hover:text-[var(--t1)]'
                                    }`}
                                  >
                                    {m}
                                  </button>
                                ))}
                              </div>
                            </div>
                            {(
                              [
                                ['激光功率', 'power', project.lz.power, 10, 100, '%', '激光输出功率百分比。'],
                                ['移动速度', 'speed', project.lz.speed, 1, 100, 'mm/s', '激光头移动速度。'],
                                ['加工次数', 'passes', project.lz.passes, 1, 10, '次', '重复加工次数。'],
                              ] as const
                            ).map(([lbl, key, val, min, max, unit, tip]) => (
                              <div key={key}>
                                {renderParamLabel(
                                  lbl,
                                  tip,
                                  false,
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="number"
                                      min={min}
                                      max={max}
                                      value={val}
                                      onChange={(e) => {
                                        const n = Math.max(
                                          min,
                                          Math.min(max, +e.target.value || min)
                                        );
                                        patchDefaultLaser({ [key]: n });
                                      }}
                                      className="w-12 h-6 px-1.5 rounded border border-[var(--bd)] bg-[var(--sf)] text-right font-mono-num text-[11px] text-[var(--t1)] outline-none"
                                    />
                                    <span className="text-[10.5px] text-[var(--t3)]">{unit}</span>
                                  </div>
                                )}
                                <input
                                  type="range"
                                  min={min}
                                  max={max}
                                  value={val}
                                  onChange={(e) => patchDefaultLaser({ [key]: +e.target.value })}
                                  className="w-full"
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                patchDefaultLaser({
                                  power: currentMat.laserPower || 85,
                                  speed: currentMat.laserSpeed || 12,
                                });
                                onToast(`已应用「${currentMat.name}」推荐激光参数`);
                              }}
                              className="h-7 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[11.5px] font-medium text-[var(--t1)] cursor-pointer"
                            >
                              恢复「{currentMat.name}」推荐参数
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              );
            })()}

          </div>
        )}
      </div>

    </aside>
  );
};
