import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Wand2,
  Paintbrush,
  Eraser,
  Sparkles,
  AlertTriangle,
  X,
  Check,
  Maximize2,
  Settings,
  Scissors,
  ChevronUp,
  ChevronDown,
  Info,
  Crop,
  Link2,
  Unlink2,
  RotateCcw,
  SlidersHorizontal,
  PenTool,
  UserRoundMinus,
  Layers,
  Eye,
  MoreHorizontal,
  Lasso,
  Upload,
  AlignLeft,
  AlignCenterHorizontal,
  AlignRight,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  Images,
  Droplets,
  FlipHorizontal,
  Columns2,
  Box,
  Plus,
  MoveHorizontal,
} from 'lucide-react';
import {
  EFFECTS_META,
  MATERIALS,
  PLATFORMS,
  checkCraftInkCompatibility,
  createWorkpieceForBed,
} from '../data/studioData';
import {
  CanvasEditMode,
  CanvasObject,
  CanvasTool,
  CraftCase,
  DeviceInfo,
  EditorKind,
  EffectKind,
  EffectLayer,
  EffectSelTool,
  ImageOps,
  PlatformSpec,
  ProjectTab,
  ShapeKind,
  StepId,
  WorkpieceShape,
} from '../types/studio';
import { ProcessedArtwork } from './ProcessedArtwork';
import { BatchPreviewItem } from './BatchReplacePanel';
import { PlatformIcon } from './Icons';
import { isPointSelectedInLayer } from '../utils/imageProcessor';

export type ImageAiAction =
  | 'remove_bg'
  | 'upscale'
  | 'style_transfer'
  | 'magic_erase'
  | 'extract_lineart'
  | 'gen_depth';

interface StudioCanvasProps {
  project: ProjectTab;
  device: DeviceInfo;
  activeCraftStep?: StepId | null;
  canvasTool: CanvasTool;
  setCanvasTool: (t: CanvasTool) => void;
  activeShapeType: ShapeKind;
  canvasEditMode: CanvasEditMode | null;
  onEnterEditMode: (mode: CanvasEditMode) => void;
  onCancelEditMode: () => void;
  onApplyEditMode: () => void;
  onModeUndo: () => void;
  onModeRedo: () => void;
  canModeUndo: boolean;
  canModeRedo: boolean;
  modeHintText: string | null;
  onDismissModeHint: () => void;
  cutoutTool: 'wand' | 'brush' | 'erase';
  setCutoutTool: (t: 'wand' | 'brush' | 'erase') => void;
  cutoutBrush: number;
  cutoutTol: number;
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
  cutoutMode: boolean;
  onStartCanvasCutout: () => void;
  onExitCanvasCutout: () => void;
  onUpdateIm: (updater: (im: ImageOps) => ImageOps, commit?: boolean) => void;
  onStartEffectSelection: (fx: EffectKind) => void;
  onAddSelectionZone: () => void;
  onSelectEffectLayer: (id: number | null) => void;
  zoom: number;
  setZoom: (z: number) => void;
  scanning: number; // 0 idle, 1..100 progress
  boardSettingsOpen: boolean;
  setBoardSettingsOpen: (v: boolean) => void;
  compareOriginal?: boolean;
  onToggleCompareOriginal?: () => void;
  cropMode: boolean;
  onStartCrop: () => void;
  onCommitCrop: (
    nextCrop: { x: number; y: number; w: number; h: number },
    nextObjBounds: { x: number; y: number; w: number; h: number }
  ) => void;
  onResetCrop: () => void;
  onCancelCrop: () => void;
  hintText: string | null;
  lowInkWarning: boolean;
  onDismissLowInk: () => void;
  onGoFixInk: () => void;
  onDismissHint: () => void;
  onSelectObject: (id: string | null, additive?: boolean) => void;
  onSelectObjects: (ids: string[]) => void;
  onAlignObjects: (dir: 'left' | 'centerH' | 'right' | 'top' | 'centerV' | 'bottom') => void;
  onUpdateObject: (id: string, patch: Partial<CanvasObject>, commit?: boolean) => void;
  onUpdateObjects: (ids: string[], patch: Partial<CanvasObject>, commit?: boolean) => void;
  onAddObject: (obj: CanvasObject) => void;
  onDuplicateObject: (id: string) => void;
  onDeleteObject: (id: string) => void;
  onReorderObject?: (id: string, dir: -1 | 1) => void;
  onReorderObjectExtreme?: (id: string, to: 'front' | 'back') => void;
  onUpdateLayer: (id: number, updater: (l: EffectLayer) => EffectLayer) => void;
  onClearActiveLayer: () => void;
  onSwitchPlatform: (idx: number) => void;
  onChangeDeviceInstalledPlatform: (platId: string) => void;
  onUpdateRollLength: (nextLen: number) => void;
  onOpenMaterialGuide: (matIdx?: number) => void;
  onScanSizeChange: (sz: 0 | 1 | 2) => void;
  onStartScan: () => void;
  onFillObjectToContour: (objId: string) => void;
  onImportArtwork: (url: string, label?: string) => void;
  onImportArtworks?: (items: Array<{ url: string; name: string }>) => void;
  onUseCraftSampleImage?: () => void;
  onFitToBed: () => void;
  onOpenEditor: (kind: EditorKind) => void;
  onQuickAi: (kind: 'cutout' | 'lineart' | 'adjust' | 'upscale' | 'vectorize' | 'depth') => void;
  onRunImageAiAction: (action: ImageAiAction) => void;
  onOpenInspectorSection: (sec: string) => void;
  onOpenAppsTool: (tool: string) => void;
  batchPreview?: BatchPreviewItem[] | null;
  activeCraft?: CraftCase | null;
  onAutoSelectEffect?: (layerId: number, mode?: 'auto' | 'subject' | 'full') => void;
  onOpenAiPanel?: () => void;
  onOpenAssetsPanel?: () => void;
  onOpenPreview?: () => void;
  onRetriggerCoach?: () => void;
  onGoDevice?: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToast: (msg: string) => void;
}

const LOGICAL_W = 420;
const LOGICAL_H = 524;

export function getBedRect(project: ProjectTab): {
  plat: PlatformSpec;
  w: number;
  h: number;
  x: number;
  y: number;
  k: number;
  effectiveH: number;
  clampPx: number;
} {
  const plat = PLATFORMS[project.dev][project.platIdx[project.dev]] ?? PLATFORMS[project.dev][0];
  const effectiveH =
    plat.shapeKind === 'roll'
      ? Math.max(220, Math.min(460, project.rollLengthMm ?? plat.h))
      : plat.h;

  // Reserve vertical space for rotary labels or DTG collar tab / roll spool
  const maxW = plat.shapeKind === 'rotary' ? 392 : 352;
  const maxH =
    plat.shapeKind === 'dtg'
      ? 426
      : plat.shapeKind === 'roll'
      ? 414
      : plat.shapeKind === 'rotary'
      ? 230
      : 468;

  const k = Math.min(maxW / plat.w, maxH / effectiveH);
  const w = plat.w * k;
  const h = effectiveH * k;
  const x = (LOGICAL_W - w) / 2;
  const y =
    plat.shapeKind === 'dtg'
      ? (LOGICAL_H - h) / 2 + 16
      : plat.shapeKind === 'roll'
      ? (LOGICAL_H - h) / 2 + 10
      : (LOGICAL_H - h) / 2;

  const clampPx = plat.clampMarginMm ? plat.clampMarginMm * k : 0;

  return { plat, w, h, x, y, k, effectiveH, clampPx };
}

function buildShapeSvgPath(obj: CanvasObject): string {
  const { w, h, shapeType = 'rect' } = obj;
  if (shapeType === 'star') {
    const cx = w / 2;
    const cy = h / 2;
    const rOuter = Math.min(w, h) / 2;
    const rInner = rOuter * 0.44;
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? rOuter : rInner;
      pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`);
    }
    return `M ${pts.join(' L ')} Z`;
  }
  if (shapeType === 'polygon') {
    const cx = w / 2;
    return `M ${cx.toFixed(1)},2 L ${(w - 2).toFixed(1)},${(h - 2).toFixed(1)} L 2,${(h - 2).toFixed(1)} Z`;
  }
  if (shapeType === 'hex') {
    const cx = w / 2;
    const cy = h / 2;
    const rx = w / 2;
    const ry = h / 2;
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 - Math.PI / 6;
      pts.push(`${(cx + Math.cos(ang) * rx).toFixed(1)},${(cy + Math.sin(ang) * ry).toFixed(1)}`);
    }
    return `M ${pts.join(' L ')} Z`;
  }
  return '';
}

const BRAILLE_MAP: Record<string, number[]> = {
  a: [1], b: [1, 2], c: [1, 4], d: [1, 4, 5], e: [1, 5], f: [1, 2, 4], g: [1, 2, 4, 5],
  h: [1, 2, 5], i: [2, 4], j: [2, 4, 5], k: [1, 3], l: [1, 2, 3], m: [1, 3, 4], n: [1, 3, 4, 5],
  o: [1, 3, 5], p: [1, 2, 3, 4], q: [1, 2, 3, 4, 5], r: [1, 2, 3, 5], s: [2, 3, 4], t: [2, 3, 4, 5],
  u: [1, 3, 6], v: [1, 2, 3, 6], w: [2, 4, 5, 6], x: [1, 3, 4, 6], y: [1, 3, 4, 5, 6], z: [1, 3, 5, 6],
};

export const StudioCanvas: React.FC<StudioCanvasProps> = ({
  project,
  device,
  activeCraftStep,
  canvasTool,
  setCanvasTool,
  activeShapeType,
  canvasEditMode,
  onEnterEditMode,
  onCancelEditMode,
  onApplyEditMode,
  onModeUndo,
  onModeRedo,
  canModeUndo,
  canModeRedo,
  modeHintText,
  onDismissModeHint,
  cutoutTool,
  setCutoutTool,
  cutoutBrush,
  cutoutTol,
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
  cutoutMode,
  onUpdateIm,
  onAddSelectionZone,
  onSelectEffectLayer,
  zoom,
  setZoom,
  scanning,
  boardSettingsOpen,
  setBoardSettingsOpen,
  compareOriginal = false,
  onToggleCompareOriginal,
  cropMode,
  onStartCrop,
  onCommitCrop,
  onResetCrop,
  onCancelCrop,
  lowInkWarning,
  onDismissLowInk,
  onGoFixInk,
  onSelectObject,
  onSelectObjects,
  onAlignObjects,
  onUpdateObject,
  onUpdateObjects,
  onAddObject,
  onDuplicateObject,
  onDeleteObject,
  onReorderObject,
  onReorderObjectExtreme,
  onUpdateLayer,
  onClearActiveLayer,
  onSwitchPlatform,
  onChangeDeviceInstalledPlatform,
  onUpdateRollLength,
  onOpenMaterialGuide,
  onScanSizeChange,
  onStartScan,
  onFillObjectToContour,
  onImportArtwork,
  onImportArtworks,
  onUseCraftSampleImage,
  onFitToBed,
  onRunImageAiAction,
  onOpenInspectorSection,
  onOpenAppsTool,
  batchPreview = null,
  activeCraft = null,
  onAutoSelectEffect,
  onOpenAiPanel,
  onOpenAssetsPanel,
  onOpenPreview,
  onRetriggerCoach,
  onGoDevice,
  onUndo,
  onRedo,
  onToast,
}) => {
  void lowInkWarning;
  void onDismissLowInk;
  void onGoFixInk;
  const [dragOverFile, setDragOverFile] = useState(false);
  const [bevelOpen, setBevelOpen] = useState(false);
  const [opacityPopOpen, setOpacityPopOpen] = useState(false);
  const [multiAlignOpen, setMultiAlignOpen] = useState(false);
  const [compareSplitPct, setCompareSplitPct] = useState(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [brushCursor, setBrushCursor] = useState<{ x: number; y: number } | null>(null);
  const [selMoreOpen, setSelMoreOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    objId: string | null;
  } | null>(null);
  const [clipboardObj, setClipboardObj] = useState<CanvasObject | null>(null);
  const replaceImgInputRef = useRef<HTMLInputElement | null>(null);
  const inkCompat = checkCraftInkCompatibility(project.activeCraftMode, device);
  void onFillObjectToContour;

  // Close right-click context menu on outside click / Escape
  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextMenu]);

  const [aiTask, setAiTask] = useState<{
    action: ImageAiAction;
    label: string;
    progress: number;
  } | null>(null);
  const aiTimerRef = useRef<number | null>(null);
  const [marquee, setMarquee] = useState<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    type: 'move' | 'resize';
    objId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    corner?: string;
  } | null>(null);

  const paintingRef = useRef(false);
  const didMarqueeSelectRef = useRef(false);
  const hoverThrottleRef = useRef<number>(0);
  const [hoverPoint, setHoverPoint] = useState<{ nx: number; ny: number } | null>(null);
  const [penPoints, setPenPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [selRectDraft, setSelRectDraft] = useState<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);
  const [selLassoDraft, setSelLassoDraft] = useState<Array<{ nx: number; ny: number }>>([]);

  // On-Canvas Interactive Crop State
  const [cropDraft, setCropDraft] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0,
    y: 0,
    w: 1,
    h: 1,
  });
  const [cropRatio, setCropRatio] = useState<string>('free');
  const [cropRatioLock, setCropRatioLock] = useState<boolean>(false);
  const [cropRatioOpen, setCropRatioOpen] = useState<boolean>(false);
  const [isCropDragging, setIsCropDragging] = useState<boolean>(false);
  const cropDragRef = useRef<{
    handle: 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e';
    startClientX: number;
    startClientY: number;
    orig: { x: number; y: number; w: number; h: number };
    objW: number;
    objH: number;
    lockedAspect: number | null; // physical w / h ratio
  } | null>(null);

  const bed = getBedRect(project);
  const platList = PLATFORMS[project.dev];
  const installedPlat =
    platList.find((p) => p.id === device.installedPlatformId) ?? platList[0];
  const platformMismatch = bed.plat.id !== device.installedPlatformId;

  const scanHeights = [
    bed.effectiveH,
    Math.round(bed.effectiveH / 2),
    Math.min(100, Math.round(bed.effectiveH / 4)),
  ];
  const supportsScanSize = bed.plat.shapeKind !== 'rotary';
  const scanY = supportsScanSize
    ? bed.y + bed.h - scanHeights[project.scanSize] * bed.k
    : bed.y;
  const hasRestrictedScanZone = supportsScanSize && project.scanSize > 0;

  // Inner printable bounds (accounting for DTG clamp margin + active scan zone)
  const printableMinX = bed.x + bed.clampPx;
  const printableMaxX = bed.x + bed.w - bed.clampPx;
  const printableMinY = Math.max(bed.y + bed.clampPx, scanY);
  const printableMaxY = bed.y + bed.h - bed.clampPx;

  // Physical blank workpiece sitting on the bed (before scan: preview blank; after scan: confirmed contour)
  const currentMat = MATERIALS[project.mat] ?? MATERIALS[0];
  const bedWorkpiece =
    project.scanned && project.scannedWorkpiece
      ? {
          ...project.scannedWorkpiece,
          materialName: currentMat.name,
          materialGradient: currentMat.textureGradient,
        }
      : createWorkpieceForBed({
          bedX: bed.x,
          bedY: bed.y,
          bedW: bed.w,
          bedH: bed.h,
          clampPx: bed.clampPx,
          scanY,
          k: bed.k,
          matIdx: project.mat,
          shape: project.workpieceShape,
        });

  const getWorkpieceBorderRadius = (shape: WorkpieceShape, cornerRadius: number) => {
    if (shape === 'circle') return '50%';
    if (shape === 'arch') return '50% 50% 10px 10px / 40% 40% 10px 10px';
    return `${cornerRadius}px`;
  };

  const outOfBounds = project.objects.some((o) => {
    if (!o.visible) return false;
    return (
      o.x < printableMinX - 2 ||
      o.y < printableMinY - 2 ||
      o.x + o.w > printableMaxX + 2 ||
      o.y + o.h > printableMaxY + 2
    );
  });

  const activeLayer = project.layers.find((l) => l.id === project.activeLayerId) ?? null;
  const selectedIds = project.selectedIds && project.selectedIds.length > 0
    ? project.selectedIds
    : project.selectedId
    ? [project.selectedId]
    : [];
  const isMultiSelect = selectedIds.length > 1;
  const selectedObj = !isMultiSelect
    ? project.objects.find((o) => o.id === (selectedIds[0] ?? project.selectedId)) ?? null
    : null;
  const primaryImageObj =
    project.objects.find((o) => o.visible && o.kind === 'image' && !o.imageUrl) ??
    project.objects.find((o) => o.visible && o.kind === 'image') ??
    null;
  const isCropping = cropMode && !!selectedObj && selectedObj.kind === 'image';
  const hasExistingCrop =
    project.im.crop.x > 0.002 ||
    project.im.crop.y > 0.002 ||
    project.im.crop.w < 0.998 ||
    project.im.crop.h < 0.998;

  // Trigger simulated AI progress overlay on image (C.3)
  const triggerImageAi = (action: ImageAiAction, label: string) => {
    if (aiTimerRef.current) window.clearInterval(aiTimerRef.current);
    setAiTask({ action, label, progress: 12 });
    let pct = 12;
    aiTimerRef.current = window.setInterval(() => {
      pct += 22;
      if (pct >= 100) {
        if (aiTimerRef.current) window.clearInterval(aiTimerRef.current);
        aiTimerRef.current = null;
        setAiTask(null);
        onRunImageAiAction(action);
      } else {
        setAiTask((prev) => (prev ? { ...prev, progress: pct } : null));
      }
    }, 220);
  };

  const cancelImageAi = () => {
    if (aiTimerRef.current) {
      window.clearInterval(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    setAiTask(null);
    onToast('已取消 AI 处理');
  };

  useEffect(() => {
    return () => {
      if (aiTimerRef.current) window.clearInterval(aiTimerRef.current);
    };
  }, []);

  // Reset crop draft whenever entering crop mode
  useEffect(() => {
    if (cropMode) {
      setCropDraft({ x: 0, y: 0, w: 1, h: 1 });
      setCropRatio('free');
      setCropRatioLock(false);
      setCropRatioOpen(false);
    }
  }, [cropMode, selectedObj?.id]);

  // Close floating popovers when selection or editing mode changes
  useEffect(() => {
    setBevelOpen(false);
    setOpacityPopOpen(false);
    setMultiAlignOpen(false);
    setBrushCursor(null);
    setHoverPoint(null);
  }, [selectedObj?.id, selectedIds.length, cropMode, cutoutMode, selMode, selTool, canvasEditMode]);

  // Reset split divider to center whenever Compare Original is opened
  useEffect(() => {
    if (compareOriginal) {
      setCompareSplitPct(50);
    }
  }, [compareOriginal]);

  // Escape key exits Compare Original split mode when not in crop/edit/context menu
  useEffect(() => {
    if (!compareOriginal || isCropping || canvasEditMode || contextMenu) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onToggleCompareOriginal?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [compareOriginal, isCropping, canvasEditMode, contextMenu, onToggleCompareOriginal]);

  const showCompareSplit =
    !!compareOriginal &&
    !!canvasEditMode &&
    canvasEditMode !== 'select_zone' &&
    !isCropping;
  const compareImgObj =
    (selectedObj?.kind === 'image' ? selectedObj : null) ??
    primaryImageObj ??
    project.objects.find((o) => o.visible && o.kind === 'image') ??
    null;
  const compareBox = compareImgObj
    ? { x: compareImgObj.x, y: compareImgObj.y, w: compareImgObj.w, h: compareImgObj.h }
    : { x: bed.x, y: bed.y, w: bed.w, h: bed.h };
  const splitStageX = compareBox.x + (compareSplitPct / 100) * compareBox.w;
  const splitStagePct = (splitStageX / LOGICAL_W) * 100;

  const updateCompareSplitFromClientX = (clientX: number) => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const boxLeftPx = rect.left + (compareBox.x / LOGICAL_W) * rect.width;
    const boxWidthPx = (compareBox.w / LOGICAL_W) * rect.width;
    if (boxWidthPx <= 0) return;
    const next = ((clientX - boxLeftPx) / boxWidthPx) * 100;
    setCompareSplitPct(Math.max(4, Math.min(96, next)));
  };

  // Enter key confirms on-canvas crop
  useEffect(() => {
    if (!isCropping) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'INPUT') return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleConfirmCrop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const CROP_RATIOS: Array<{ id: string; label: string; rw?: number; rh?: number }> = [
    { id: 'free', label: '自由' },
    { id: '1:1', label: '1:1', rw: 1, rh: 1 },
    { id: '2:3', label: '2:3', rw: 2, rh: 3 },
    { id: '3:2', label: '3:2', rw: 3, rh: 2 },
    { id: '3:4', label: '3:4', rw: 3, rh: 4 },
    { id: '4:3', label: '4:3', rw: 4, rh: 3 },
    { id: '4:5', label: '4:5', rw: 4, rh: 5 },
    { id: '5:4', label: '5:4', rw: 5, rh: 4 },
    { id: '16:9', label: '16:9', rw: 16, rh: 9 },
  ];

  const applyCropRatioPreset = (ratioId: string) => {
    setCropRatio(ratioId);
    setCropRatioOpen(false);
    if (!selectedObj) return;
    const preset = CROP_RATIOS.find((r) => r.id === ratioId);
    if (!preset || !preset.rw || !preset.rh) {
      setCropRatioLock(false);
      return;
    }
    setCropRatioLock(true);
    const targetPhysicalAspect = preset.rw / preset.rh;
    const objAspect = selectedObj.w / Math.max(1, selectedObj.h);
    // Fit largest centered rect with targetPhysicalAspect inside normalized [0..1] x [0..1]
    let nw = 1;
    let nh = 1;
    if (objAspect > targetPhysicalAspect) {
      nh = 1;
      nw = targetPhysicalAspect / objAspect;
    } else {
      nw = 1;
      nh = objAspect / targetPhysicalAspect;
    }
    setCropDraft({
      x: +((1 - nw) / 2).toFixed(4),
      y: +((1 - nh) / 2).toFixed(4),
      w: +nw.toFixed(4),
      h: +nh.toFixed(4),
    });
  };

  const handleConfirmCrop = () => {
    if (!selectedObj || selectedObj.kind !== 'image') return;
    const base = project.im.crop;
    const nextCrop = {
      x: +Math.max(0, Math.min(0.95, base.x + cropDraft.x * base.w)).toFixed(4),
      y: +Math.max(0, Math.min(0.95, base.y + cropDraft.y * base.h)).toFixed(4),
      w: +Math.max(0.05, Math.min(1, cropDraft.w * base.w)).toFixed(4),
      h: +Math.max(0.05, Math.min(1, cropDraft.h * base.h)).toFixed(4),
    };
    const nextBounds = {
      x: +(selectedObj.x + cropDraft.x * selectedObj.w).toFixed(1),
      y: +(selectedObj.y + cropDraft.y * selectedObj.h).toFixed(1),
      w: +Math.max(20, cropDraft.w * selectedObj.w).toFixed(1),
      h: +Math.max(20, cropDraft.h * selectedObj.h).toFixed(1),
    };
    onCommitCrop(nextCrop, nextBounds);
  };

  const handleCropHandlePointerDown = (
    e: React.PointerEvent,
    handle: 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e'
  ) => {
    if (!selectedObj) return;
    e.stopPropagation();
    const curPhysicalAspect =
      (cropDraft.w * selectedObj.w) / Math.max(1, cropDraft.h * selectedObj.h);
    const preset = CROP_RATIOS.find((r) => r.id === cropRatio);
    const lockedAspect = cropRatioLock
      ? preset?.rw && preset?.rh
        ? preset.rw / preset.rh
        : curPhysicalAspect
      : null;

    cropDragRef.current = {
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      orig: { ...cropDraft },
      objW: selectedObj.w,
      objH: selectedObj.h,
      lockedAspect,
    };
    setIsCropDragging(true);
    setCropRatioOpen(false);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const clientToLogical = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * LOGICAL_W,
      y: ((clientY - r.top) / r.height) * LOGICAL_H,
    };
  };

  const clearSelectionAndExitEditMode = () => {
    setContextMenu(null);
    if (boardSettingsOpen) setBoardSettingsOpen(false);
    setBevelOpen(false);
    setOpacityPopOpen(false);
    setMultiAlignOpen(false);
    if (isCropping) {
      setCropRatioOpen(false);
      onCancelCrop();
    }
    onSelectObject(null);
  };

  const isNonObjectCanvasTarget = (target: EventTarget | null) => {
    const el = target as HTMLElement | null;
    if (!el) return false;
    if (
      el.closest(
        '[data-canvas-object], [data-floating-bar], button, input, select, textarea, [role="menu"], [role="dialog"]'
      )
    ) {
      return false;
    }
    return (
      el.classList.contains('checker-bg') ||
      Boolean(el.closest('[data-canvas-bg="true"]')) ||
      el === stageRef.current
    );
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Clicking any non-object area (checker-bg / outer viewport backdrop) exits selection & right-panel edit mode
    if (!isNonObjectCanvasTarget(e.target)) {
      return;
    }
    clearSelectionAndExitEditMode();
  };

  const handleCanvasBackgroundClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (didMarqueeSelectRef.current) {
      didMarqueeSelectRef.current = false;
      return;
    }
    if (!isNonObjectCanvasTarget(e.target)) {
      return;
    }
    clearSelectionAndExitEditMode();
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setContextMenu(null);
    if (boardSettingsOpen) setBoardSettingsOpen(false);
    setBevelOpen(false);
    setOpacityPopOpen(false);
    setMultiAlignOpen(false);
    if (isCropping) {
      setCropRatioOpen(false);
      onCancelCrop();
      onSelectObject(null);
      return;
    }
    if (selMode || cutoutMode || canvasEditMode) {
      // Clicking empty print bed outside the active image exits right-panel edit mode & deselects
      onSelectObject(null);
      return;
    }
    if (canvasTool === 'pen') {
      const pt = clientToLogical(e.clientX, e.clientY);
      setPenPoints((prev) => [...prev, pt]);
      return;
    }
    if (canvasTool === 'text') {
      const pt = clientToLogical(e.clientX, e.clientY);
      const id = `tx-${Date.now()}`;
      onAddObject({
        id,
        name: '新建文字',
        kind: 'text',
        x: Math.max(printableMinX + 6, pt.x - 60),
        y: Math.max(printableMinY + 6, pt.y - 18),
        w: 136,
        h: 36,
        rotation: 0,
        opacity: 100,
        visible: true,
        locked: false,
        lockAspect: false,
        process: project.dev,
        text: '新建标题',
        fontSize: 22,
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 700,
        fill: '#141923',
        letterSpacing: 1,
        lineHeight: 1.1,
        arc: 0,
      });
      setCanvasTool('select');
      onToast('已添加文字');
      return;
    }
    if (canvasTool === 'shape') {
      const pt = clientToLogical(e.clientX, e.clientY);
      const id = `shp-${Date.now()}`;
      const shapeNames: Record<ShapeKind, string> = {
        rect: '圆角矩形',
        circle: '椭圆图形',
        polygon: '多边形',
        star: '星形徽章',
        hex: '六边形',
      };
      onAddObject({
        id,
        name: shapeNames[activeShapeType] ?? '矢量图形',
        kind: 'shape',
        shapeType: activeShapeType,
        x: Math.max(printableMinX + 6, pt.x - 50),
        y: Math.max(printableMinY + 6, pt.y - 50),
        w: 100,
        h: 100,
        cornerRadius: activeShapeType === 'rect' ? 12 : 0,
        rotation: 0,
        opacity: 100,
        visible: true,
        locked: false,
        lockAspect: false,
        process: project.dev,
        fill: project.dev === 'r' ? 'none' : '#2563eb22',
        strokeEnabled: true,
        strokeColor: project.dev === 'r' ? '#c2410c' : '#2563eb',
        strokeWidth: 2,
        strokeDash: 'solid',
      });
      setCanvasTool('select');
      onToast(`已添加「${shapeNames[activeShapeType]}」`);
      return;
    }
    // Start marquee selection box on empty bed
    const pt = clientToLogical(e.clientX, e.clientY);
    setMarquee({ x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y });
    onSelectObject(null);
  };

  const commitPenPath = (closed: boolean) => {
    if (penPoints.length < 2) {
      setPenPoints([]);
      setCanvasTool('select');
      return;
    }
    const xs = penPoints.map((p) => p.x);
    const ys = penPoints.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);
    const w = Math.max(12, maxX - minX);
    const h = Math.max(12, maxY - minY);
    onAddObject({
      id: `path-${Date.now()}`,
      name: closed ? '钢笔闭合路径' : '钢笔开放路径',
      kind: 'path',
      x: minX,
      y: minY,
      w,
      h,
      rotation: 0,
      opacity: 100,
      visible: true,
      locked: false,
      lockAspect: false,
      process: project.dev,
      points: penPoints.map((p) => ({ x: p.x - minX, y: p.y - minY })),
      closed,
      fill: closed && project.dev === 'e' ? '#2563eb18' : 'none',
      strokeEnabled: true,
      strokeColor: project.dev === 'r' ? '#c2410c' : '#2563eb',
      strokeWidth: 2,
      strokeDash: 'solid',
    });
    setPenPoints([]);
    setCanvasTool('select');
    onToast('钢笔矢量路径已添加到画布');
  };

  const handleObjectPointerDown = (e: React.PointerEvent, obj: CanvasObject) => {
    e.stopPropagation();
    if (boardSettingsOpen) setBoardSettingsOpen(false);
    if (selMode || cutoutMode || canvasEditMode) return;
    if (canvasTool !== 'select') return;
    const isAdditive = e.shiftKey || e.metaKey || e.ctrlKey;
    onSelectObject(obj.id, isAdditive);
    if (isAdditive || obj.locked) return;
    dragRef.current = {
      type: 'move',
      objId: obj.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: obj.x,
      origY: obj.y,
      origW: obj.w,
      origH: obj.h,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleResizePointerDown = (e: React.PointerEvent, obj: CanvasObject, corner: string) => {
    e.stopPropagation();
    if (obj.locked) return;
    dragRef.current = {
      type: 'resize',
      objId: obj.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: obj.x,
      origY: obj.y,
      origW: obj.w,
      origH: obj.h,
      corner,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleGlobalPointerMove = (e: React.PointerEvent) => {
    // Handle on-canvas crop dragging first
    const cDrag = cropDragRef.current;
    if (cDrag && stageRef.current) {
      const r = stageRef.current.getBoundingClientRect();
      const dLogX = ((e.clientX - cDrag.startClientX) / r.width) * LOGICAL_W;
      const dLogY = ((e.clientY - cDrag.startClientY) / r.height) * LOGICAL_H;
      const dnx = dLogX / Math.max(1, cDrag.objW);
      const dny = dLogY / Math.max(1, cDrag.objH);
      const o = cDrag.orig;
      const minSize = 0.08;

      if (cDrag.handle === 'move') {
        const nx = Math.max(0, Math.min(1 - o.w, o.x + dnx));
        const ny = Math.max(0, Math.min(1 - o.h, o.y + dny));
        setCropDraft({ x: +nx.toFixed(4), y: +ny.toFixed(4), w: o.w, h: o.h });
        return;
      }

      let left = o.x;
      let right = o.x + o.w;
      let top = o.y;
      let bottom = o.y + o.h;

      if (cDrag.handle.includes('w')) left = Math.max(0, Math.min(right - minSize, o.x + dnx));
      if (cDrag.handle.includes('e')) right = Math.min(1, Math.max(left + minSize, o.x + o.w + dnx));
      if (cDrag.handle.includes('n')) top = Math.max(0, Math.min(bottom - minSize, o.y + dny));
      if (cDrag.handle.includes('s')) bottom = Math.min(1, Math.max(top + minSize, o.y + o.h + dny));

      let nw = right - left;
      let nh = bottom - top;

      if (cDrag.lockedAspect) {
        const normAspect = cDrag.lockedAspect * (cDrag.objH / Math.max(1, cDrag.objW));
        const drivenByHeight = cDrag.handle === 'n' || cDrag.handle === 's';
        if (drivenByHeight) {
          nw = nh * normAspect;
          const cx = o.x + o.w / 2;
          left = Math.max(0, Math.min(1 - nw, cx - nw / 2));
          if (nw > 1) {
            nw = 1;
            nh = nw / normAspect;
            left = 0;
            if (cDrag.handle === 'n') top = bottom - nh;
          }
        } else {
          nh = nw / normAspect;
          if (cDrag.handle.includes('n')) {
            top = bottom - nh;
            if (top < 0) {
              top = 0;
              nh = bottom;
              nw = nh * normAspect;
              if (cDrag.handle.includes('w')) left = right - nw;
            }
          } else {
            if (top + nh > 1) {
              nh = 1 - top;
              nw = nh * normAspect;
              if (cDrag.handle.includes('w')) left = right - nw;
            }
          }
        }
      }

      setCropDraft({
        x: +Math.max(0, Math.min(1 - minSize, left)).toFixed(4),
        y: +Math.max(0, Math.min(1 - minSize, top)).toFixed(4),
        w: +Math.max(minSize, Math.min(1 - left, nw)).toFixed(4),
        h: +Math.max(minSize, Math.min(1 - top, nh)).toFixed(4),
      });
      return;
    }

    if (marquee && stageRef.current) {
      const pt = clientToLogical(e.clientX, e.clientY);
      setMarquee((prev) => (prev ? { ...prev, x1: pt.x, y1: pt.y } : null));
      return;
    }

    const drag = dragRef.current;
    if (!drag || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const dx = ((e.clientX - drag.startClientX) / r.width) * LOGICAL_W;
    const dy = ((e.clientY - drag.startClientY) / r.height) * LOGICAL_H;

    if (drag.type === 'move') {
      onUpdateObject(
        drag.objId,
        { x: +(drag.origX + dx).toFixed(1), y: +(drag.origY + dy).toFixed(1) },
        false
      );
    } else if (drag.type === 'resize') {
      let nw = drag.origW;
      let nh = drag.origH;
      let nx = drag.origX;
      let ny = drag.origY;
      if (drag.corner?.includes('e')) nw = Math.max(24, drag.origW + dx);
      if (drag.corner?.includes('s')) nh = Math.max(20, drag.origH + dy);
      if (drag.corner?.includes('w')) {
        nw = Math.max(24, drag.origW - dx);
        nx = drag.origX + (drag.origW - nw);
      }
      if (drag.corner?.includes('n')) {
        nh = Math.max(20, drag.origH - dy);
        ny = drag.origY + (drag.origH - nh);
      }
      onUpdateObject(
        drag.objId,
        { x: +nx.toFixed(1), y: +ny.toFixed(1), w: +nw.toFixed(1), h: +nh.toFixed(1) },
        false
      );
    }
  };

  const commitSelectionShape = () => {
    if (!selMode || !activeLayer) {
      setSelRectDraft(null);
      setSelLassoDraft([]);
      return;
    }
    if (selRectDraft) {
      const rx = Math.min(selRectDraft.x0, selRectDraft.x1);
      const ry = Math.min(selRectDraft.y0, selRectDraft.y1);
      const rw = Math.abs(selRectDraft.x1 - selRectDraft.x0);
      const rh = Math.abs(selRectDraft.y1 - selRectDraft.y0);
      if (rw > 0.01 && rh > 0.01) {
        onUpdateLayer(activeLayer.id, (l) => ({
          ...l,
          autoMode: 'manual',
          rects: [...(l.rects ?? []), { x: rx, y: ry, w: rw, h: rh, erase: selErase }],
        }));
      }
      setSelRectDraft(null);
    }
    if (selLassoDraft.length >= 3) {
      const pts = [...selLassoDraft];
      onUpdateLayer(activeLayer.id, (l) => ({
        ...l,
        autoMode: 'manual',
        lassos: [...(l.lassos ?? []), { points: pts, erase: selErase }],
      }));
      setSelLassoDraft([]);
    } else if (selLassoDraft.length > 0) {
      setSelLassoDraft([]);
    }
  };

  const handleGlobalPointerUp = () => {
    if (marquee) {
      const rx0 = Math.min(marquee.x0, marquee.x1);
      const ry0 = Math.min(marquee.y0, marquee.y1);
      const rx1 = Math.max(marquee.x0, marquee.x1);
      const ry1 = Math.max(marquee.y0, marquee.y1);
      if (rx1 - rx0 > 8 && ry1 - ry0 > 8) {
        const hitIds = project.objects
          .filter(
            (o) =>
              o.visible &&
              o.x < rx1 &&
              o.x + o.w > rx0 &&
              o.y < ry1 &&
              o.y + o.h > ry0
          )
          .map((o) => o.id);
        if (hitIds.length > 0) {
          didMarqueeSelectRef.current = true;
          onSelectObjects(hitIds);
        }
      }
      setMarquee(null);
    }
    if (cropDragRef.current) {
      cropDragRef.current = null;
      setIsCropDragging(false);
    }
    if (dragRef.current) {
      const obj = project.objects.find((o) => o.id === dragRef.current?.objId);
      if (obj) onUpdateObject(obj.id, {}, true);
      dragRef.current = null;
    }
    if (selRectDraft || selLassoDraft.length > 0) {
      commitSelectionShape();
    }
    paintingRef.current = false;
  };

  // Artwork pointer handlers for Effect Selection Mode & On-Canvas Manual Cutout Mode
  const handleArtworkSelPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    if (cutoutMode || canvasEditMode === 'cutout') {
      e.stopPropagation();
      if (modeHintText) onDismissModeHint();
      if (cutoutTool === 'wand') {
        onUpdateIm(
          (im) => ({
            ...im,
            cutoutSeeds: [...im.cutoutSeeds, { nx, ny, tolerance: cutoutTol }],
          }),
          true
        );
      } else {
        paintingRef.current = true;
        onUpdateIm(
          (im) => ({
            ...im,
            cutoutDots: [
              ...im.cutoutDots,
              { nx, ny, r: cutoutBrush / 320, restore: cutoutTool === 'brush' },
            ],
          }),
          true
        );
      }
      return;
    }

    if ((!selMode && canvasEditMode !== 'select_zone') || !activeLayer) return;
    e.stopPropagation();
    if (modeHintText) onDismissModeHint();
    if (selTool === 'wand') {
      const targetLayerId = activeLayer.id;
      const targetLayerSnapshot = activeLayer;
      const srcUrl = project.im.src;
      const imSnapshot = project.im;
      const tolSnapshot = selTol;
      isPointSelectedInLayer(srcUrl, imSnapshot, targetLayerSnapshot, nx, ny).then(
        (alreadySelected) => {
          const shouldErase = selErase || alreadySelected;
          onUpdateLayer(targetLayerId, (l) => ({
            ...l,
            vis: true,
            autoMode: 'manual',
            seeds: [...l.seeds, { nx, ny, tolerance: tolSnapshot, erase: shouldErase }],
          }));
        }
      );
    } else if (selTool === 'rect') {
      paintingRef.current = true;
      setSelRectDraft({ x0: nx, y0: ny, x1: nx, y1: ny });
    } else if (selTool === 'lasso') {
      paintingRef.current = true;
      setSelLassoDraft([{ nx, ny }]);
    } else {
      paintingRef.current = true;
      onUpdateLayer(activeLayer.id, (l) => ({
        ...l,
        vis: true,
        autoMode: 'manual',
        dots: [...l.dots, { nx, ny, r: selBrush / 320, erase: selErase }],
      }));
    }
  };

  const handleArtworkSelPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const nx = Math.max(0, Math.min(1, localX / rect.width));
    const ny = Math.max(0, Math.min(1, localY / rect.height));

    const inCutout = cutoutMode || canvasEditMode === 'cutout';
    const inSel = selMode || canvasEditMode === 'select_zone';

    if (
      (inCutout && (cutoutTool === 'erase' || cutoutTool === 'brush')) ||
      (inSel && selTool === 'brush')
    ) {
      setBrushCursor({ x: localX, y: localY });
    }

    if (inSel && !inCutout && selTool === 'wand' && activeLayer && !paintingRef.current) {
      const now = performance.now();
      if (now - hoverThrottleRef.current > 45) {
        hoverThrottleRef.current = now;
        setHoverPoint((prev) =>
          prev && Math.hypot(prev.nx - nx, prev.ny - ny) < 0.012 ? prev : { nx, ny }
        );
      }
    }

    if (inCutout) {
      if (!paintingRef.current || cutoutTool === 'wand') return;
      e.stopPropagation();
      onUpdateIm(
        (im) => ({
          ...im,
          cutoutDots: [
            ...im.cutoutDots,
            { nx, ny, r: cutoutBrush / 320, restore: cutoutTool === 'brush' },
          ],
        }),
        false
      );
      return;
    }

    if (!selMode || !activeLayer || !paintingRef.current) return;
    e.stopPropagation();

    if (selTool === 'rect') {
      setSelRectDraft((prev) => (prev ? { ...prev, x1: nx, y1: ny } : null));
      return;
    }
    if (selTool === 'lasso') {
      setSelLassoDraft((prev) => {
        const last = prev[prev.length - 1];
        if (last && Math.hypot(last.nx - nx, last.ny - ny) < 0.012) return prev;
        return [...prev, { nx, ny }];
      });
      return;
    }
    if (selTool !== 'brush') return;
    onUpdateLayer(activeLayer.id, (l) => ({
      ...l,
      vis: true,
      autoMode: 'manual',
      dots: [...l.dots, { nx, ny, r: selBrush / 320, erase: selErase }],
    }));
  };

  const scaleFactor = zoom / 100;
  const gridSmall = Math.max(8, 10 * bed.k);
  const gridMajor = gridSmall * 5;

  return (
    <div
      className="flex-1 min-w-0 relative bg-[var(--vp)] flex flex-col overflow-hidden select-none"
      onPointerMove={handleGlobalPointerMove}
      onPointerUp={handleGlobalPointerUp}
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.types).includes('Files')) {
          e.preventDefault();
          if (!dragOverFile) setDragOverFile(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOverFile(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOverFile(false);
        const files = Array.from(e.dataTransfer.files ?? []).filter((f) =>
          f.type.startsWith('image/')
        );
        if (files.length === 0) {
          if (e.dataTransfer.files?.length) {
            onToast('请拖入 PNG / JPG / WebP 等常见图片文件');
          }
          return;
        }
        Promise.all(
          files.map(
            (file) =>
              new Promise<{ url: string; name: string } | null>((resolve) => {
                const reader = new FileReader();
                reader.onload = () =>
                  resolve(
                    typeof reader.result === 'string'
                      ? { url: reader.result, name: file.name }
                      : null
                  );
                reader.onerror = () => resolve(null);
                reader.readAsDataURL(file);
              })
          )
        ).then((results) => {
          const valid = results.filter((r): r is { url: string; name: string } => r !== null);
          if (valid.length === 0) {
            onToast('读取本地图片失败，请重试');
            return;
          }
          if (onImportArtworks) {
            onImportArtworks(valid);
          } else {
            onImportArtwork(valid[0].url, valid[0].name);
          }
        });
      }}
      onWheel={(e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          setZoom(Math.max(60, Math.min(200, Math.round(zoom - e.deltaY * 0.15))));
        }
      }}
      onContextMenu={(e) => {
        if (canvasEditMode || isCropping) return;
        e.preventDefault();
        setContextMenu({
          x: Math.min(e.clientX, window.innerWidth - 224),
          y: Math.min(e.clientY, window.innerHeight - 160),
          objId: null,
        });
      }}
    >
      {/* Hidden input for Context Menu -> 替换图像 */}
      <input
        ref={replaceImgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              onImportArtwork(reader.result, file.name);
            }
          };
          reader.readAsDataURL(file);
        }}
      />
      {dragOverFile && (
        <div className="absolute inset-3 z-50 rounded-2xl border-2 border-dashed border-[var(--ac)] bg-[var(--acs)]/55 backdrop-blur-[1px] pointer-events-none flex items-center justify-center">
          <div className="px-5 py-3 rounded-xl bg-[var(--sf)] border border-[var(--ac)] shadow-lg text-[13px] font-semibold text-[var(--ac)]">
            {project.scanned && project.scannedWorkpiece
              ? '松开即可导入图片并自动填充至扫描工件轮廓'
              : '松开即可将本地图片添加到画布与图层'}
          </div>
        </div>
      )}
      {/* Skipped Scan Light Reminder (hidden while Step 3 already displays it) */}
      {project.scanSkipped &&
        !project.scanned &&
        activeCraftStep !== 'place' && (
          <div className="w-full px-4 py-1.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 text-[11.5px] text-amber-800 dark:text-amber-300 flex items-center justify-center gap-2 z-20 shrink-0">
            <AlertTriangle size={13} className="shrink-0" />
            <span>未扫描工件：请确认材料已紧贴平台左下原点放置</span>
            <button
              type="button"
              onClick={onStartScan}
              className="font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer shrink-0"
            >
              立即扫描
            </button>
          </div>
        )}

      {/* DTG Garment Platen Orientation Info Bar */}
      {bed.plat.shapeKind === 'dtg' && (
        <div className="w-full px-4 py-1.5 bg-[#eef5ff] dark:bg-[#17233b] border-b border-[#d5e4ff] dark:border-[#243b66] text-[12px] text-[var(--t1)] flex items-center justify-center gap-2 z-20 shrink-0">
          <Info size={14} className="text-[var(--ac)] shrink-0" />
          <span>已自动镜像适配服装托盘方向</span>
          <button
            type="button"
            onClick={() => onOpenMaterialGuide(10)}
            className="text-[var(--ac)] font-medium hover:underline cursor-pointer shrink-0"
          >
            查看预处理指引
          </button>
        </div>
      )}

      {/* Top Floating On-Canvas Crop Toolbar (matches reference screenshots 3 & 4) */}
      {isCropping && selectedObj && (
        <div
          data-floating-bar="true"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-40 h-11 px-2.5 rounded-xl bg-[var(--sf)] border border-[var(--bd2)] shadow-2xl flex items-center gap-2 whitespace-nowrap"
        >
          {/* Ratio Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setCropRatioOpen((v) => !v)}
              className="h-8 px-2.5 rounded-lg hover:bg-[var(--hv)] border border-transparent hover:border-[var(--bd)] text-[12px] font-medium text-[var(--t1)] flex items-center gap-1.5 cursor-pointer"
            >
              <Crop size={14} className="text-[var(--t2)]" />
              <span className="min-w-[30px] text-left">
                {CROP_RATIOS.find((r) => r.id === cropRatio)?.label ?? '自由'}
              </span>
              <ChevronDown size={13} className="text-[var(--t3)]" />
            </button>

            {cropRatioOpen && (
              <div className="absolute left-0 top-10 w-[132px] max-h-[280px] overflow-y-auto rounded-xl bg-[var(--sf)] border border-[var(--bd2)] shadow-xl p-1.5 z-50 flex flex-col gap-0.5">
                {CROP_RATIOS.map((r) => {
                  const active = cropRatio === r.id;
                  const boxW = !r.rw || !r.rh ? 14 : r.rw >= r.rh ? 15 : Math.max(8, Math.round(15 * (r.rw / r.rh)));
                  const boxH = !r.rw || !r.rh ? 14 : r.rh >= r.rw ? 15 : Math.max(8, Math.round(15 * (r.rh / r.rw)));
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => applyCropRatioPreset(r.id)}
                      className={`h-8 px-2.5 rounded-lg text-[12px] flex items-center gap-2.5 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--hv)] text-[var(--t1)] font-semibold'
                          : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
                      }`}
                    >
                      <span className="w-4 h-4 flex items-center justify-center shrink-0">
                        {r.id === 'free' ? (
                          <Crop size={13} />
                        ) : (
                          <span
                            className="border-[1.5px] border-current rounded-[2px] block"
                            style={{ width: `${boxW}px`, height: `${boxH}px` }}
                          />
                        )}
                      </span>
                      <span>{r.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="w-px h-5 bg-[var(--bd)]" />

          {/* W mm input */}
          <label className="h-8 px-2 rounded-lg border border-[var(--bd2)] bg-[var(--sub)] flex items-center gap-1.5 text-[11.5px]">
            <span className="text-[var(--t3)] font-medium">W</span>
            <input
              type="number"
              step={1}
              min={5}
              max={Math.round(selectedObj.w / bed.k)}
              value={+((cropDraft.w * selectedObj.w) / bed.k).toFixed(1)}
              onChange={(e) => {
                const mm = Math.max(5, +e.target.value || 5);
                const maxMm = selectedObj.w / bed.k;
                const nw = Math.max(0.08, Math.min(1, mm / maxMm));
                let nh = cropDraft.h;
                if (cropRatioLock) {
                  const curAspect = (cropDraft.w * selectedObj.w) / Math.max(1, cropDraft.h * selectedObj.h);
                  const normAspect = curAspect * (selectedObj.h / Math.max(1, selectedObj.w));
                  nh = Math.max(0.08, Math.min(1, nw / normAspect));
                }
                setCropDraft((prev) => ({
                  x: +Math.max(0, Math.min(1 - nw, prev.x)).toFixed(4),
                  y: +Math.max(0, Math.min(1 - nh, prev.y)).toFixed(4),
                  w: +nw.toFixed(4),
                  h: +nh.toFixed(4),
                }));
              }}
              className="w-[54px] bg-transparent font-mono-num text-[12px] text-[var(--t1)] focus:outline-none text-right"
            />
            <span className="text-[10.5px] text-[var(--t3)]">mm</span>
          </label>

          {/* H mm input */}
          <label className="h-8 px-2 rounded-lg border border-[var(--bd2)] bg-[var(--sub)] flex items-center gap-1.5 text-[11.5px]">
            <span className="text-[var(--t3)] font-medium">H</span>
            <input
              type="number"
              step={1}
              min={5}
              max={Math.round(selectedObj.h / bed.k)}
              value={+((cropDraft.h * selectedObj.h) / bed.k).toFixed(1)}
              onChange={(e) => {
                const mm = Math.max(5, +e.target.value || 5);
                const maxMm = selectedObj.h / bed.k;
                const nh = Math.max(0.08, Math.min(1, mm / maxMm));
                let nw = cropDraft.w;
                if (cropRatioLock) {
                  const curAspect = (cropDraft.w * selectedObj.w) / Math.max(1, cropDraft.h * selectedObj.h);
                  const normAspect = curAspect * (selectedObj.h / Math.max(1, selectedObj.w));
                  nw = Math.max(0.08, Math.min(1, nh * normAspect));
                }
                setCropDraft((prev) => ({
                  x: +Math.max(0, Math.min(1 - nw, prev.x)).toFixed(4),
                  y: +Math.max(0, Math.min(1 - nh, prev.y)).toFixed(4),
                  w: +nw.toFixed(4),
                  h: +nh.toFixed(4),
                }));
              }}
              className="w-[54px] bg-transparent font-mono-num text-[12px] text-[var(--t1)] focus:outline-none text-right"
            />
            <span className="text-[10.5px] text-[var(--t3)]">mm</span>
          </label>

          {/* Aspect Ratio Lock */}
          <button
            type="button"
            title={cropRatioLock ? '已锁定宽高比（点击解锁）' : '自由比例（点击锁定当前宽高比）'}
            onClick={() => setCropRatioLock((v) => !v)}
            className={`w-7 h-7 rounded-lg grid place-items-center transition-colors cursor-pointer ${
              cropRatioLock
                ? 'bg-[var(--acs)] text-[var(--ac)] border border-[var(--ac)]/40'
                : 'text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)]'
            }`}
          >
            {cropRatioLock ? <Link2 size={14} /> : <Unlink2 size={14} />}
          </button>

          {/* Confirm Crop Button */}
          <button
            type="button"
            onClick={handleConfirmCrop}
            className="h-8 px-4 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-semibold hover:opacity-90 cursor-pointer"
          >
            裁剪
          </button>

          {hasExistingCrop && (
            <button
              type="button"
              title="还原为未裁剪原图"
              onClick={onResetCrop}
              className="h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[11.5px] text-[var(--t2)] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} /> 还原
            </button>
          )}

          <button
            type="button"
            title="取消裁剪 (Esc)"
            onClick={onCancelCrop}
            className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* D.1: Unified Top Mode Bar for On-Canvas Edit Modes: 模式名 | 撤销 重做 | 取消 应用 */}
      {!isCropping && canvasEditMode && (() => {
        const modeTitleMap: Record<CanvasEditMode, string> = {
          cutout: '抠图',
          lineart: '线稿',
          adjust: '调色',
          select_zone: activeLayer ? `选区 · ${activeLayer.name || activeLayer.fx}` : '选区',
        };
        return (
          <div
            data-floating-bar="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2"
          >
            <div className="h-10 px-2.5 rounded-xl bg-[var(--sf)] border border-[var(--bd2)] shadow-xl flex items-center gap-2 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[var(--ac)]" />
              <span className="text-[12.5px] font-semibold text-[var(--t1)]">
                {modeTitleMap[canvasEditMode]}
              </span>

              <div className="w-px h-4 bg-[var(--bd)] mx-0.5" />

              <button
                type="button"
                title="撤销"
                disabled={!canModeUndo}
                onClick={onModeUndo}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] disabled:opacity-35 cursor-pointer"
              >
                <Undo2 size={14} />
              </button>
              <button
                type="button"
                title="重做"
                disabled={!canModeRedo}
                onClick={onModeRedo}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] disabled:opacity-35 cursor-pointer"
              >
                <Redo2 size={14} />
              </button>

              {onToggleCompareOriginal && canvasEditMode !== 'select_zone' && (
                <>
                  <div className="w-px h-4 bg-[var(--bd)] mx-0.5" />
                  <button
                    type="button"
                    onClick={onToggleCompareOriginal}
                    className={`h-7 px-2.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      compareOriginal
                        ? 'bg-[var(--ac)] text-white shadow-xs'
                        : 'border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[var(--t2)] hover:text-[var(--t1)]'
                    }`}
                  >
                    <Columns2 size={13} />
                    <span>对比原图</span>
                  </button>
                </>
              )}

              <div className="w-px h-4 bg-[var(--bd)] mx-0.5" />

              <button
                type="button"
                onClick={onCancelEditMode}
                className="h-7 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] text-[var(--t2)] hover:text-[var(--t1)] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={onApplyEditMode}
                className="h-7 px-3 rounded-lg bg-[var(--ac)] hover:opacity-95 text-white text-[12px] font-medium cursor-pointer"
              >
                {canvasEditMode === 'select_zone' ? '保存' : '应用'}
              </button>
            </div>
          </div>
        );
      })()}

      {!isCropping && !canvasEditMode && (canvasTool === 'pen' ? (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 h-8.5 px-2.5 rounded-lg bg-[var(--sf)] border border-[var(--ac)] shadow-sm flex items-center gap-2 whitespace-nowrap">
          <span className="text-[11.5px] font-medium text-[var(--ac)]">
            钢笔 ({penPoints.length})
          </span>
          <button
            type="button"
            disabled={penPoints.length < 2}
            onClick={() => commitPenPath(false)}
            className="h-6 px-2 rounded border border-[var(--bd2)] text-[11px] disabled:opacity-40 cursor-pointer"
          >
            开放
          </button>
          <button
            type="button"
            disabled={penPoints.length < 3}
            onClick={() => commitPenPath(true)}
            className="h-6 px-2 rounded bg-[var(--inv)] text-[var(--ink)] text-[11px] font-medium disabled:opacity-40 cursor-pointer"
          >
            闭合
          </button>
          <button
            type="button"
            onClick={() => {
              setPenPoints([]);
              setCanvasTool('select');
            }}
            className="w-6 h-6 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
          >
            <X size={12} />
          </button>
        </div>
      ) : (activeCraftStep === 'run' || activeCraftStep === 'second_print') &&
        project.objects.some((o) => o.visible && o.kind === 'image') ? (
        (() => {
          const visLayers = project.layers.filter((l) => l.vis);
          const firstLayer = visLayers[0];
          const variantLabel = firstLayer
            ? firstLayer.fx === '荧光'
              ? (EFFECTS_META['荧光'].params[0]?.options?.[firstLayer.params['荧光颜色'] ?? firstLayer.params['荧光色系'] ?? 0] ?? '荧光红')
              : firstLayer.fx === '夜光'
              ? (EFFECTS_META['夜光'].params[0]?.options?.[firstLayer.params['发光色系'] ?? 0] ?? '经典绿光')
              : firstLayer.fx === '烫金'
              ? (EFFECTS_META['烫金'].params[0]?.options?.[firstLayer.params['烫印效果'] ?? firstLayer.params['箔膜材质'] ?? 0] ?? '烫金')
              : firstLayer.fx
            : null;
          const legendText = firstLayer
            ? `${firstLayer.fx} · ${variantLabel} ×${visLayers.length}`
            : activeCraft?.name ?? '加工效果预览';
          const dotColor = firstLayer ? EFFECTS_META[firstLayer.fx]?.color ?? '#2563eb' : 'var(--ac)';

          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 px-2.5 py-1 rounded-xl bg-[var(--sf)]/95 backdrop-blur-md border border-[var(--bd2)] shadow-md flex items-center gap-2 whitespace-nowrap text-[11.5px]"
            >
              <span className="inline-flex items-center gap-1.5 text-[var(--t2)] px-0.5">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: dotColor }} />
                <span className="font-medium text-[var(--t1)]">{legendText}</span>
              </span>
            </div>
          );
        })()
      ) : selectedObj?.kind === 'image' || isMultiSelect ? null : outOfBounds ? (
        <div
          className={`absolute ${
            bed.plat.shapeKind === 'dtg' ? 'top-11' : 'top-2.5'
          } left-1/2 -translate-x-1/2 z-20 px-2.5 py-1 rounded-lg bg-[#fffbeb] dark:bg-[#35280d] border border-[#fde68a] dark:border-[#854d0e] text-[#92400e] dark:text-[#fde68a] flex items-center gap-2 shadow-xs whitespace-nowrap text-[11.5px]`}
        >
          <AlertTriangle size={13} />
          <span>超出有效区</span>
          <button
            type="button"
            onClick={onFitToBed}
            className="h-5.5 px-2 rounded bg-[var(--inv)] text-[var(--ink)] text-[11px] font-medium cursor-pointer"
          >
            自动适应
          </button>
        </div>
      ) : null)}

      {/* Centered Zoomable Stage (clicking non-object checker-bg / gray backdrop or empty print bed exits selection & edit mode) */}
      <div
        data-canvas-bg="true"
        onPointerDown={handleViewportPointerDown}
        onClick={handleCanvasBackgroundClick}
        className="checker-bg flex-1 min-h-0 flex items-center justify-center p-10 overflow-auto"
        style={{
          backgroundColor: 'var(--vp)',
          backgroundImage: 'none',
        }}
      >
        <div
          ref={stageRef}
          data-canvas-bg="true"
          onPointerDown={handleStagePointerDown}
          className="relative shrink-0 transition-transform duration-75"
          style={{
            height: `${Math.round(LOGICAL_H * scaleFactor)}px`,
            width: `${Math.round(LOGICAL_W * scaleFactor)}px`,
            cursor:
              canvasTool === 'pen' || selMode
                ? 'crosshair'
                : canvasTool === 'text'
                ? 'text'
                : 'default',
          }}
        >
          {/* SVG Physical Bed Shape (Standard / Mini / Rotary / Roll-to-Roll / DTG) + Restricted Mask */}
          <svg
            viewBox={`0 0 ${LOGICAL_W} ${LOGICAL_H}`}
            className="w-full h-full block overflow-visible pointer-events-none"
          >
            <defs>
              {/* Minor & Major millimeter grid */}
              <pattern
                id="bed-grid-minor"
                width={gridSmall}
                height={gridSmall}
                patternUnits="userSpaceOnUse"
                x={bed.x}
                y={bed.y}
              >
                <path
                  d={`M ${gridSmall} 0 H 0 V ${gridSmall}`}
                  fill="none"
                  stroke="var(--bd)"
                  strokeWidth="0.65"
                />
              </pattern>
              <pattern
                id="bed-grid-major"
                width={gridMajor}
                height={gridMajor}
                patternUnits="userSpaceOnUse"
                x={bed.x}
                y={bed.y}
              >
                <rect width={gridMajor} height={gridMajor} fill="url(#bed-grid-minor)" />
                <path
                  d={`M ${gridMajor} 0 H 0 V ${gridMajor}`}
                  fill="none"
                  stroke="var(--bd2)"
                  strokeWidth="1"
                />
              </pattern>

              {/* Diagonal stripe pattern for restricted non-printable zones */}
              <pattern
                id="restricted-hatch"
                width="8"
                height="8"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <rect width="8" height="8" fill="#94a3b8" fillOpacity="0.16" />
                <line x1="0" y1="0" x2="0" y2="8" stroke="#64748b" strokeOpacity="0.34" strokeWidth="2.4" />
              </pattern>

              {/* Stronger gray-hatched clamping frame pattern for DTG platen (matches Screenshot 3) */}
              <pattern
                id="dtg-clamp-hatch"
                width="7"
                height="7"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <rect width="7" height="7" fill="#8b909a" fillOpacity="0.72" />
                <line x1="0" y1="0" x2="0" y2="7" stroke="#c7cbd4" strokeOpacity="0.65" strokeWidth="1.6" />
              </pattern>
            </defs>

            {/* === PLATFORM SHAPE 1: DTG GARMENT PLATEN (Matches Screenshot 3) === */}
            {bed.plat.shapeKind === 'dtg' && (
              <g>
                {/* Top pointed collar / neck alignment tab */}
                <path
                  d={`M ${bed.x + bed.w * 0.19} ${bed.y - 6}
                      V ${bed.y - 22}
                      L ${bed.x + bed.w * 0.5} ${bed.y - 40}
                      L ${bed.x + bed.w * 0.81} ${bed.y - 22}
                      V ${bed.y - 6}`}
                  fill="var(--sf)"
                  stroke="var(--bd2)"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                {/* Center collar notch line */}
                <line
                  x1={bed.x + bed.w * 0.5}
                  y1={bed.y - 34}
                  x2={bed.x + bed.w * 0.5}
                  y2={bed.y - 11}
                  stroke="var(--bd2)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                {/* Outer white platen tray frame */}
                <rect
                  x={bed.x - 6}
                  y={bed.y - 6}
                  width={bed.w + 12}
                  height={bed.h + 12}
                  rx={4}
                  fill="var(--sf)"
                  stroke="var(--bd2)"
                  strokeWidth="1.2"
                />
                {/* Left & Right midpoint alignment ticks */}
                <line
                  x1={bed.x - 5}
                  y1={bed.y + bed.h / 2}
                  x2={bed.x - 1}
                  y2={bed.y + bed.h / 2}
                  stroke="var(--bd2)"
                  strokeWidth="1.4"
                />
                <line
                  x1={bed.x + bed.w + 1}
                  y1={bed.y + bed.h / 2}
                  x2={bed.x + bed.w + 5}
                  y2={bed.y + bed.h / 2}
                  stroke="var(--bd2)"
                  strokeWidth="1.4"
                />
                {/* Clamping restricted border with diagonal gray hatch */}
                <rect
                  x={bed.x}
                  y={bed.y}
                  width={bed.w}
                  height={bed.h}
                  fill="url(#dtg-clamp-hatch)"
                />
                {/* Inner printable white bed + millimeter grid */}
                <rect
                  x={bed.x + bed.clampPx}
                  y={bed.y + bed.clampPx}
                  width={bed.w - bed.clampPx * 2}
                  height={bed.h - bed.clampPx * 2}
                  fill="var(--sf)"
                  stroke="var(--bd2)"
                  strokeWidth="0.9"
                />
                <rect
                  x={bed.x + bed.clampPx}
                  y={bed.y + bed.clampPx}
                  width={bed.w - bed.clampPx * 2}
                  height={bed.h - bed.clampPx * 2}
                  fill="url(#bed-grid-major)"
                />
              </g>
            )}

            {/* === PLATFORM SHAPE 2: ROLL-TO-ROLL MEDIA SPOOL (Matches Screenshot 2) === */}
            {bed.plat.shapeKind === 'roll' && (
              <g>
                {/* Top white roll cylinder body extending right */}
                <path
                  d={`M ${bed.x - 16} ${bed.y - 34}
                      H ${bed.x + bed.w - 10}
                      A 10 17 0 0 1 ${bed.x + bed.w} ${bed.y - 17}
                      V ${bed.y}
                      H ${bed.x - 16}
                      Z`}
                  fill="var(--sf)"
                  stroke="var(--bd2)"
                  strokeWidth="1.2"
                />
                {/* Left roll end-cap circle & hollow spool core */}
                <circle
                  cx={bed.x - 16}
                  cy={bed.y - 17}
                  r={17}
                  fill="var(--sf)"
                  stroke="var(--bd2)"
                  strokeWidth="1.2"
                />
                <circle
                  cx={bed.x - 16}
                  cy={bed.y - 17}
                  r={5.5}
                  fill="var(--vp)"
                  stroke="var(--bd2)"
                  strokeWidth="1"
                />

                {/* Unrolled printable grid sheet */}
                <rect
                  x={bed.x}
                  y={bed.y}
                  width={bed.w}
                  height={bed.h}
                  fill="var(--sf)"
                  stroke="var(--bd2)"
                  strokeWidth="1.15"
                />
                <rect
                  x={bed.x}
                  y={bed.y}
                  width={bed.w}
                  height={bed.h}
                  fill="url(#bed-grid-major)"
                />

                {/* Horizontal dashed auto-cut line extending right towards scissors */}
                <line
                  x1={bed.x}
                  y1={bed.y + 8}
                  x2={bed.x + bed.w + 34}
                  y2={bed.y + 8}
                  stroke="#94a3b8"
                  strokeWidth="1.35"
                  strokeDasharray="6 5"
                />
              </g>
            )}

            {/* === PLATFORM SHAPE 3: ROTARY / CYLINDER UNWRAPPED CANVAS (Matches Screenshot 1) === */}
            {bed.plat.shapeKind === 'rotary' && (
              <g>
                <rect
                  x={bed.x}
                  y={bed.y}
                  width={bed.w}
                  height={bed.h}
                  fill="var(--sf)"
                  stroke="var(--bd2)"
                  strokeWidth="1.15"
                />
                <rect
                  x={bed.x}
                  y={bed.y}
                  width={bed.w}
                  height={bed.h}
                  fill="url(#bed-grid-major)"
                />

                {/* Vertical dashed lines at 90°, Center Axis (green), and -90° */}
                <line
                  x1={bed.x + bed.w * 0.25}
                  y1={bed.y}
                  x2={bed.x + bed.w * 0.25}
                  y2={bed.y + bed.h}
                  stroke="#64748b"
                  strokeWidth="1.3"
                  strokeDasharray="6 5"
                />
                <line
                  x1={bed.x + bed.w * 0.5}
                  y1={bed.y}
                  x2={bed.x + bed.w * 0.5}
                  y2={bed.y + bed.h}
                  stroke="#10b981"
                  strokeWidth="1.6"
                  strokeDasharray="6 5"
                />
                <line
                  x1={bed.x + bed.w * 0.75}
                  y1={bed.y}
                  x2={bed.x + bed.w * 0.75}
                  y2={bed.y + bed.h}
                  stroke="#64748b"
                  strokeWidth="1.3"
                  strokeDasharray="6 5"
                />

                {/* Angle Axis Labels along bottom */}
                <text x={bed.x} y={bed.y + bed.h + 15} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#64748b">
                  180度
                </text>
                <text x={bed.x + bed.w * 0.25} y={bed.y + bed.h + 15} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#64748b">
                  90度
                </text>
                <text x={bed.x + bed.w * 0.5} y={bed.y + bed.h + 15} textAnchor="middle" fontSize="10" fontWeight="700" fill="#10b981">
                  中轴线
                </text>
                <text x={bed.x + bed.w * 0.75} y={bed.y + bed.h + 15} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#64748b">
                  -90度
                </text>
                <text x={bed.x + bed.w} y={bed.y + bed.h + 15} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#64748b">
                  -180度
                </text>

                {/* Signature mini tumbler/cylinder diagram below Center Axis (matches Screenshot 1) */}
                <g transform={`translate(${bed.x + bed.w * 0.5 - 8}, ${bed.y + bed.h + 22})`}>
                  <path
                    d="M 1 2 H 15 L 14.5 29 C 14.5 31 1.5 31 1.5 29 Z"
                    fill="var(--sf)"
                    stroke="#94a3b8"
                    strokeWidth="1"
                  />
                  <line x1="1" y1="5.5" x2="15" y2="5.5" stroke="#cbd5e1" strokeWidth="0.9" />
                  <line
                    x1="8"
                    y1="1.5"
                    x2="8"
                    y2="30.5"
                    stroke="#10b981"
                    strokeWidth="1.2"
                    strokeDasharray="2.5 2"
                  />
                </g>
              </g>
            )}

            {/* === PLATFORM SHAPE 4: STANDARD FLATBED / MINI FIXTURE === */}
            {(bed.plat.shapeKind === 'flatbed' || bed.plat.shapeKind === 'mini') && (
              <g>
                <rect
                  x={bed.x}
                  y={bed.y}
                  width={bed.w}
                  height={bed.h}
                  rx={4}
                  fill="var(--sf)"
                  stroke="var(--bd2)"
                  strokeWidth="1.2"
                />
                <rect
                  x={bed.x}
                  y={bed.y}
                  width={bed.w}
                  height={bed.h}
                  rx={4}
                  fill="url(#bed-grid-major)"
                />
                {bed.plat.shapeKind === 'mini' && (
                  <>
                    {/* Mini fixture side clamp bars */}
                    <rect
                      x={bed.x - 5}
                      y={bed.y + 8}
                      width={5}
                      height={bed.h - 16}
                      rx={2}
                      fill="var(--bd2)"
                    />
                    <rect
                      x={bed.x + bed.w}
                      y={bed.y + 8}
                      width={5}
                      height={bed.h - 16}
                      rx={2}
                      fill="var(--bd2)"
                    />
                  </>
                )}
              </g>
            )}

            {/* === RESTRICTED AREA COLOR MASK OVERLAY (Always visible when scanSize restricts area!) === */}
            {hasRestrictedScanZone && (
              <g>
                {/* Translucent color tint + diagonal stripe mask over restricted upper bed */}
                <rect
                  x={bed.x + bed.clampPx}
                  y={bed.y + bed.clampPx}
                  width={bed.w - bed.clampPx * 2}
                  height={Math.max(0, scanY - (bed.y + bed.clampPx))}
                  fill="#ef4444"
                  fillOpacity="0.08"
                />
                <rect
                  x={bed.x + bed.clampPx}
                  y={bed.y + bed.clampPx}
                  width={bed.w - bed.clampPx * 2}
                  height={Math.max(0, scanY - (bed.y + bed.clampPx))}
                  fill="url(#restricted-hatch)"
                />
                {scanY - (bed.y + bed.clampPx) > 28 && (
                  <text
                    x={bed.x + bed.w / 2}
                    y={bed.y + bed.clampPx + (scanY - (bed.y + bed.clampPx)) / 2 + 3}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="500"
                    fill="#64748b"
                  >
                    受限区域（当前为「{['大', '中', '小'][project.scanSize]}」范围 · {scanHeights[project.scanSize]}mm）
                  </text>
                )}
                {/* Boundary separator line */}
                <line
                  x1={bed.x + bed.clampPx}
                  y1={scanY}
                  x2={bed.x + bed.w - bed.clampPx}
                  y2={scanY}
                  stroke={project.scanned ? '#16a34a' : '#ef4444'}
                  strokeWidth="1.35"
                  strokeDasharray="5 4"
                />
              </g>
            )}

            {/* === CONTEXTUAL SCAN RANGE MARKERS (Shown ONLY while Platform Settings popover is open) === */}
            {supportsScanSize && boardSettingsOpen && (
              <g>
                {(['大', '中', '小'] as const).map((lbl, idx) => {
                  const yLine = Math.max(
                    bed.y + bed.clampPx,
                    bed.y + bed.h - scanHeights[idx] * bed.k
                  );
                  const active = project.scanSize === idx;
                  const markerLabel = `${lbl} ${scanHeights[idx]}mm`;
                  return (
                    <g
                      key={lbl}
                      onClick={(e) => {
                        e.stopPropagation();
                        onScanSizeChange(idx as 0 | 1 | 2);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <line
                        x1={bed.x - 6}
                        y1={yLine}
                        x2={bed.x + bed.w}
                        y2={yLine}
                        stroke={active ? '#2563eb' : '#94a3b8'}
                        strokeWidth={active ? 1.5 : 1}
                        strokeDasharray={active ? '5 3' : '3 4'}
                        opacity={active ? 0.9 : 0.65}
                      />
                      <rect
                        x={bed.x - 86}
                        y={yLine - 11}
                        width={76}
                        height={22}
                        rx={6}
                        fill={active ? '#eff6ff' : '#ffffff'}
                        stroke={active ? '#2563eb' : '#cbd5e1'}
                        strokeWidth={active ? 1.25 : 1}
                      />
                      <text
                        x={bed.x - 48}
                        y={yLine + 3.5}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={active ? '600' : '500'}
                        fill={active ? '#2563eb' : '#64748b'}
                      >
                        {markerLabel}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* Subtle scanned highlight over active printable zone */}
            {project.scanned && (
              <rect
                x={bed.x + bed.clampPx}
                y={Math.max(bed.y + bed.clampPx, scanY)}
                width={bed.w - bed.clampPx * 2}
                height={Math.max(0, bed.y + bed.h - bed.clampPx - Math.max(bed.y + bed.clampPx, scanY))}
                fill="#16a34a"
                opacity={0.04}
              />
            )}

            {/* Active Camera Scan Sweep Animation */}
            {scanning > 0 && (
              <line
                x1={bed.x + bed.clampPx}
                y1={scanY + ((bed.y + bed.h - bed.clampPx - scanY) * scanning) / 100}
                x2={bed.x + bed.w - bed.clampPx}
                y2={scanY + ((bed.y + bed.h - bed.clampPx - scanY) * scanning) / 100}
                stroke="#2563eb"
                strokeWidth="2.5"
              />
            )}

            {/* Live Pen Tool Preview */}
            {penPoints.length > 0 && (
              <g>
                <polyline
                  points={penPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill="none"
                  stroke="var(--ac)"
                  strokeWidth="1.8"
                  strokeDasharray="4 3"
                />
                {penPoints.map((p, idx) => (
                  <circle
                    key={idx}
                    cx={p.x}
                    cy={p.y}
                    r={3.5}
                    fill="var(--sf)"
                    stroke="var(--ac)"
                    strokeWidth="1.6"
                  />
                ))}
              </g>
            )}
          </svg>

          {/* Roll-to-Roll Scissors Cut Icon & Bottom Up/Down Feed Handle (Matches Screenshot 2) */}
          {bed.plat.shapeKind === 'roll' && (
            <>
              <div
                style={{
                  left: `calc(${((bed.x + bed.w + 36) / LOGICAL_W) * 100}%)`,
                  top: `${((bed.y + 8) / LOGICAL_H) * 100}%`,
                  transform: 'translateY(-50%)',
                }}
                title="自动裁切参考线"
                className="absolute text-[var(--t1)] pointer-events-none"
              >
                <Scissors size={15} strokeWidth={2} />
              </div>

              <div
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  left: `${((bed.x + bed.w / 2) / LOGICAL_W) * 100}%`,
                  top: `${((bed.y + bed.h) / LOGICAL_H) * 100}%`,
                  transform: 'translate(-50%, 0)',
                }}
                className="absolute z-10 bg-[var(--sf)] border border-[var(--bd2)] rounded-b-xl shadow-sm flex flex-col overflow-hidden"
              >
                <button
                  type="button"
                  title="缩短卷材画布长度"
                  onClick={() => onUpdateRollLength(Math.max(220, (project.rollLengthMm ?? 360) - 40))}
                  className="w-7 h-5 grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                >
                  <ChevronUp size={13} />
                </button>
                <button
                  type="button"
                  title="延伸卷材画布长度"
                  onClick={() => onUpdateRollLength(Math.min(460, (project.rollLengthMm ?? 360) + 40))}
                  className="w-7 h-5 grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer border-t border-[var(--bd)]"
                >
                  <ChevronDown size={13} />
                </button>
              </div>
            </>
          )}

          {/* === SCANNED PHYSICAL WORKPIECE & FILL CONTOUR (Strictly rendered ONLY after visual scan) === */}
          {project.scanned && project.scannedWorkpiece && (
            <div
              style={{
                left: `${(bedWorkpiece.x / LOGICAL_W) * 100}%`,
                top: `${(bedWorkpiece.y / LOGICAL_H) * 100}%`,
                width: `${(bedWorkpiece.w / LOGICAL_W) * 100}%`,
                height: `${(bedWorkpiece.h / LOGICAL_H) * 100}%`,
                borderRadius: getWorkpieceBorderRadius(bedWorkpiece.shape, bedWorkpiece.cornerRadius),
                background: bedWorkpiece.materialGradient,
                boxShadow:
                  '0 8px 20px -6px rgba(15, 23, 42, 0.24), inset 0 1px 1px rgba(255,255,255,0.65)',
              }}
              className="absolute pointer-events-none transition-all duration-200 border-[1.5px] border-emerald-500/80"
            >
              {/* Subtle specular material sheen on scanned physical workpiece */}
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  borderRadius: 'inherit',
                  background:
                    'linear-gradient(135deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 48%, rgba(15,23,42,0.08) 100%)',
                }}
              />

              {/* Dashed Fill Contour Ring */}
              <div
                style={{ borderRadius: 'inherit' }}
                className="absolute -inset-[4px] border-[1.5px] border-dashed border-emerald-500/90"
              />

              {/* Compact Corner Contour Badge */}
              <div className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-emerald-600/90 text-white text-[10px] font-medium whitespace-nowrap">
                {bedWorkpiece.materialName}
              </div>
            </div>
          )}

          {/* Step 3 ("放件扫描与对位") or Lenticular face check: Non-blocking corner framing */}
          {(activeCraftStep === 'place' || activeCraftStep === 'lent_face') &&
            !project.scanned && (
              <div
                style={{
                  left: `${((bed.x + bed.clampPx + 14) / LOGICAL_W) * 100}%`,
                  top: `${((Math.max(bed.y + bed.clampPx, scanY) + 14) / LOGICAL_H) * 100}%`,
                  width: `${((bed.w - bed.clampPx * 2 - 28) / LOGICAL_W) * 100}%`,
                  height: `${((bed.y + bed.h - bed.clampPx - Math.max(bed.y + bed.clampPx, scanY) - 28) / LOGICAL_H) * 100}%`,
                }}
                className="absolute z-10 pointer-events-none flex flex-col items-center justify-start pt-2"
              >
                <span className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[var(--ac)]/70 rounded-tl-xs" />
                <span className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[var(--ac)]/70 rounded-tr-xs" />
                <span className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[var(--ac)]/70 rounded-bl-xs" />
                <span className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[var(--ac)]/70 rounded-br-xs" />
                <div className="pointer-events-auto px-2.5 py-1 rounded-lg bg-[var(--sf)]/95 border border-[var(--bd2)] text-[11px] text-[var(--t2)] shadow-xs flex items-center gap-2">
                  <span>{project.scanSkipped ? '已跳过扫描 · 工件贴齐左下原点' : '工件放稳后扫描对位'}</span>
                  <button
                    type="button"
                    onClick={onStartScan}
                    className="h-5.5 px-2 rounded bg-[var(--inv)] text-[var(--ink)] text-[10.5px] font-medium hover:opacity-90 cursor-pointer shrink-0"
                  >
                    立即扫描
                  </button>
                </div>
              </div>
            )}

          {/* Step 1 ("导入图案") / Blank Canvas: Direct 3-option Import Card */}
          {activeCraftStep !== 'lent_face' &&
            project.objects.filter((o) => o.visible).length === 0 && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  left: `${((bed.x + bed.w / 2) / LOGICAL_W) * 100}%`,
                  top: `${((bed.y + bed.h / 2) / LOGICAL_H) * 100}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute z-20 flex flex-col items-center gap-2.5 px-4 py-3.5 rounded-2xl bg-[var(--sf)]/95 border border-[var(--bd2)] shadow-md backdrop-blur-xs"
              >
                <div className="flex items-center gap-1.5">
                  <label
                    data-coach-target="canvas-empty-import"
                    className="h-8.5 px-3.5 rounded-lg bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-opacity whitespace-nowrap"
                  >
                    <Upload size={13} />
                    <span>本地上传</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files ?? []).filter((f) =>
                          f.type.startsWith('image/')
                        );
                        e.target.value = '';
                        if (files.length === 0) return;
                        Promise.all(
                          files.map(
                            (file) =>
                              new Promise<{ url: string; name: string } | null>((resolve) => {
                                const reader = new FileReader();
                                reader.onload = () =>
                                  resolve(
                                    typeof reader.result === 'string'
                                      ? { url: reader.result, name: file.name }
                                      : null
                                  );
                                reader.onerror = () => resolve(null);
                                reader.readAsDataURL(file);
                              })
                          )
                        ).then((results) => {
                          const valid = results.filter(
                            (r): r is { url: string; name: string } => r !== null
                          );
                          if (valid.length === 0) return;
                          if (onImportArtworks) {
                            onImportArtworks(valid);
                          } else {
                            onImportArtwork(valid[0].url, valid[0].name);
                          }
                        });
                      }}
                    />
                  </label>
                  {onOpenAiPanel && (
                    <button
                      type="button"
                      onClick={onOpenAiPanel}
                      className="h-8.5 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] font-medium text-[var(--t1)] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles size={13} />
                      <span>AI 生成</span>
                    </button>
                  )}
                  {onOpenAssetsPanel && (
                    <button
                      type="button"
                      onClick={onOpenAssetsPanel}
                      className="h-8.5 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] font-medium text-[var(--t1)] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Images size={13} />
                      <span>素材库</span>
                    </button>
                  )}
                </div>
                {onUseCraftSampleImage && (
                  <button
                    type="button"
                    onClick={onUseCraftSampleImage}
                    className="text-[11px] text-[var(--t3)] hover:text-[var(--t1)] cursor-pointer"
                  >
                    使用案例示例图
                  </button>
                )}
              </div>
            )}

          {/* Marquee Multi-Select Rectangle */}
          {marquee && (
            <div
              className="absolute pointer-events-none z-40 border border-[var(--ac)] bg-[var(--ac)]/10"
              style={{
                left: `${(Math.min(marquee.x0, marquee.x1) / LOGICAL_W) * 100}%`,
                top: `${(Math.min(marquee.y0, marquee.y1) / LOGICAL_H) * 100}%`,
                width: `${(Math.abs(marquee.x1 - marquee.x0) / LOGICAL_W) * 100}%`,
                height: `${(Math.abs(marquee.y1 - marquee.y0) / LOGICAL_H) * 100}%`,
              }}
            />
          )}

          {/* Compare Original Left Side: Pure Unfiltered Original Bottom Image (Zero Filters, Zero Effect Layers) */}
          {showCompareSplit && (
            <div
              className={`absolute inset-0 pointer-events-none ${
                canvasEditMode ? 'z-[37]' : 'z-20'
              }`}
              style={{
                clipPath: `inset(0 ${(100 - splitStagePct).toFixed(3)}% 0 0)`,
              }}
            >
              {project.objects.map((obj) => {
                if (!obj.visible || obj.kind !== 'image') return null;
                // Skip secondary craft pass overlays (e.g., gem depth pass / lightbox lineart pass) on the raw original side
                if (obj.id === 'gem-pass-2-depth' || obj.id === 'lb-lineart-layer') return null;
                const leftPct = (obj.x / LOGICAL_W) * 100;
                const topPct = (obj.y / LOGICAL_H) * 100;
                const widthPct = (obj.w / LOGICAL_W) * 100;
                const heightPct = (obj.h / LOGICAL_H) * 100;
                const isContourFilled =
                  !!obj.fillToContour && project.scanned && !!project.scannedWorkpiece;
                const contourRadius =
                  isContourFilled && project.scannedWorkpiece
                    ? getWorkpieceBorderRadius(
                        project.scannedWorkpiece.shape,
                        project.scannedWorkpiece.cornerRadius
                      )
                    : undefined;
                const rawSrc = obj.imageUrl || project.im.src;
                if (!rawSrc) return null;
                const fitClass =
                  obj.imageFit === 'contain'
                    ? 'object-contain'
                    : obj.imageFit === 'fill'
                    ? 'object-fill'
                    : isContourFilled
                    ? 'object-cover'
                    : obj.imageUrl
                    ? 'object-cover'
                    : 'object-contain';
                const crop = !obj.imageUrl ? project.im.crop : null;
                const useCropFrame =
                  !!crop &&
                  (crop.x > 0.002 || crop.y > 0.002 || crop.w < 0.998 || crop.h < 0.998);

                return (
                  <div
                    key={`raw-orig-${obj.id}`}
                    style={{
                      position: 'absolute',
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${widthPct}%`,
                      height: `${heightPct}%`,
                      transform: `rotate(${obj.rotation}deg) scale(${obj.flipH ? -1 : 1}, ${
                        obj.flipV ? -1 : 1
                      })`,
                      opacity: obj.opacity / 100,
                      borderRadius: isContourFilled
                        ? contourRadius
                        : obj.cornerRadius
                        ? `${obj.cornerRadius}px`
                        : '6px',
                    }}
                    className="overflow-hidden"
                  >
                    {useCropFrame && crop ? (
                      <div className="relative w-full h-full overflow-hidden">
                        <img
                          src={rawSrc}
                          alt={obj.name}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          style={{
                            position: 'absolute',
                            width: `${(100 / crop.w).toFixed(3)}%`,
                            height: `${(100 / crop.h).toFixed(3)}%`,
                            left: `${(-(crop.x / crop.w) * 100).toFixed(3)}%`,
                            top: `${(-(crop.y / crop.h) * 100).toFixed(3)}%`,
                            maxWidth: 'none',
                          }}
                          className="object-fill block"
                        />
                      </div>
                    ) : (
                      <img
                        src={rawSrc}
                        alt={obj.name}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className={`w-full h-full ${fitClass} block`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Interactive Layer Stack (clipped to Right Side of Split Divider when Compare Original is active) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={
              showCompareSplit
                ? { clipPath: `inset(0 0 0 ${splitStagePct.toFixed(3)}%)` }
                : undefined
            }
          >
          {project.objects.map((obj) => {
            if (!obj.visible) return null;
            const isSelected = selectedIds.includes(obj.id) && !canvasEditMode;
            const isActiveEditTarget =
              !!canvasEditMode &&
              obj.kind === 'image' &&
              (primaryImageObj?.id === obj.id || project.selectedId === obj.id);
            const isPrimaryCoachImg = obj.kind === 'image' && primaryImageObj?.id === obj.id;
            const previewMatch = batchPreview?.find((b) => b.targetId === obj.id) ?? null;
            const leftPct = (obj.x / LOGICAL_W) * 100;
            const topPct = (obj.y / LOGICAL_H) * 100;
            const widthPct = (obj.w / LOGICAL_W) * 100;
            const heightPct = (obj.h / LOGICAL_H) * 100;
            const isContourFilled =
              obj.kind === 'image' &&
              !!obj.fillToContour &&
              project.scanned &&
              !!project.scannedWorkpiece;
            const contourRadius = isContourFilled && project.scannedWorkpiece
              ? getWorkpieceBorderRadius(
                  project.scannedWorkpiece.shape,
                  project.scannedWorkpiece.cornerRadius
                )
              : undefined;
            const fitClass =
              (previewMatch?.fit ?? obj.imageFit) === 'contain'
                ? 'object-contain'
                : (previewMatch?.fit ?? obj.imageFit) === 'fill'
                ? 'object-fill'
                : isContourFilled
                ? 'object-cover'
                : obj.imageUrl
                ? 'object-cover'
                : 'object-contain';

            return (
              <div
                key={obj.id}
                data-canvas-object="true"
                data-coach-target={isPrimaryCoachImg ? 'canvas-subject-zone' : undefined}
                onPointerDown={(e) => handleObjectPointerDown(e, obj)}
                onClick={(e) => e.stopPropagation()}
                onContextMenu={(e) => {
                  if (canvasEditMode || isCropping) return;
                  e.preventDefault();
                  e.stopPropagation();
                  if (!selectedIds.includes(obj.id)) {
                    onSelectObject(obj.id, false);
                  }
                  const menuW = 228;
                  const menuH = obj.kind === 'image' ? 470 : 390;
                  setContextMenu({
                    x: Math.max(8, Math.min(e.clientX, window.innerWidth - menuW - 8)),
                    y: Math.max(8, Math.min(e.clientY, window.innerHeight - menuH - 8)),
                    objId: obj.id,
                  });
                }}
                style={{
                  position: 'absolute',
                  zIndex: isActiveEditTarget ? 36 : isSelected && isCropping ? 35 : undefined,
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: `${widthPct}%`,
                  height: `${heightPct}%`,
                  transform: `rotate(${obj.rotation}deg) scale(${obj.flipH ? -1 : 1}, ${
                    obj.flipV ? -1 : 1
                  })`,
                  opacity: obj.opacity / 100,
                  boxShadow: isActiveEditTarget
                    ? '0 0 0 9999px rgba(15, 23, 42, 0.40)'
                    : undefined,
                  cursor: canvasEditMode
                    ? obj.kind === 'image'
                      ? 'crosshair'
                      : 'default'
                    : obj.locked
                    ? 'not-allowed'
                    : 'move',
                }}
                className="group pointer-events-auto"
              >
                {/* IMAGE OBJECT — Real Pixel-Processed Artwork with On-Canvas Edit Modes & Batch Preview */}
                {obj.kind === 'image' && (
                  <div
                    className={`w-full h-full relative overflow-hidden ${
                      isActiveEditTarget ? 'ring-2 ring-[var(--ac)]' : ''
                    }`}
                    style={{
                      borderRadius: isContourFilled
                        ? contourRadius
                        : obj.cornerRadius
                        ? `${obj.cornerRadius}px`
                        : '6px',
                      backgroundImage:
                        isActiveEditTarget && canvasEditMode === 'cutout'
                          ? 'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)'
                          : undefined,
                      backgroundSize:
                        isActiveEditTarget && canvasEditMode === 'cutout' ? '14px 14px' : undefined,
                      backgroundPosition:
                        isActiveEditTarget && canvasEditMode === 'cutout'
                          ? '0 0, 0 7px, 7px -7px, -7px 0px'
                          : undefined,
                      backgroundColor:
                        isActiveEditTarget && canvasEditMode === 'cutout' ? '#ffffff' : undefined,
                      outline: obj.strokeEnabled
                        ? `${obj.strokeWidth ?? 2}px ${obj.strokeDash === 'dashed' ? 'dashed' : 'solid'} ${
                            obj.strokeColor ?? '#0c1017'
                          }`
                        : undefined,
                      boxShadow: obj.shadowEnabled
                        ? `0 ${obj.shadowOffsetY ?? 6}px ${obj.shadowBlur ?? 10}px ${
                            obj.shadowColor ?? 'rgba(0,0,0,0.28)'
                          }`
                        : undefined,
                    }}
                  >
                    {previewMatch ? (
                      <>
                        <img
                          src={previewMatch.url}
                          alt={previewMatch.name}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className={`w-full h-full ${fitClass} block`}
                        />
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[var(--ac)] text-white text-[9.5px] font-medium pointer-events-none">
                          替换预览
                        </span>
                      </>
                    ) : obj.imageUrl ? (
                      <div className="relative w-full h-full">
                        <img
                          src={obj.imageUrl}
                          alt={obj.name}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className={`w-full h-full ${fitClass} block`}
                          style={
                            obj.id === 'gem-pass-2-depth'
                              ? {
                                  filter:
                                    'saturate(1.25) contrast(1.08) brightness(1.04) drop-shadow(0 5px 8px rgba(15,10,38,0.42)) drop-shadow(0 -1px 2px rgba(255,255,255,0.65))',
                                }
                              : undefined
                          }
                        />
                        {obj.id === 'gem-pass-2-depth' && (
                          <div
                            className="absolute inset-0 pointer-events-none mix-blend-screen"
                            style={{
                              WebkitMaskImage: `url("${obj.imageUrl}")`,
                              maskImage: `url("${obj.imageUrl}")`,
                              WebkitMaskSize: '100% 100%',
                              maskSize: '100% 100%',
                              WebkitMaskRepeat: 'no-repeat',
                              maskRepeat: 'no-repeat',
                              background:
                                'radial-gradient(95% 75% at 32% 24%, rgba(255,255,255,0.72), rgba(255,255,255,0.18) 28%, transparent 58%)',
                            }}
                          />
                        )}
                      </div>
                    ) : (
                      <>
                        <ProcessedArtwork
                          im={project.im}
                          layers={project.layers}
                          options={{
                            maxDim: 420,
                            raw: false,
                            ghostCutout: canvasEditMode === 'cutout',
                            showEffectOverlay:
                              canvasEditMode !== 'cutout' &&
                              canvasEditMode !== 'lineart' &&
                              ((showCompareSplit && project.layers.some((l) => l.vis && !l.channelMapUrl)) ||
                                ((project.pp.printMode ?? 'flat') === 'flat' &&
                                  (canvasEditMode === 'select_zone' || project.pp.inkConfigMode === 'spot') &&
                                  (project.layers.some((l) => l.vis && !l.channelMapUrl) ||
                                    (canvasEditMode === 'select_zone' && selTool === 'wand' && !!hoverPoint)))),
                            activeLayerId: project.activeLayerId,
                            hoverPreview:
                              canvasEditMode === 'select_zone' && selTool === 'wand' && activeLayer && hoverPoint
                                ? {
                                    nx: hoverPoint.nx,
                                    ny: hoverPoint.ny,
                                    tolerance: selTol,
                                    contiguous: activeLayer.contiguous ?? true,
                                    color: EFFECTS_META[activeLayer.fx].color,
                                  }
                                : null,
                          }}
                          className={`w-full h-full block ${fitClass}`}
                          style={{
                            cursor:
                              canvasEditMode === 'cutout'
                                ? cutoutTool === 'wand'
                                  ? 'crosshair'
                                  : 'none'
                                : canvasEditMode === 'select_zone'
                                ? selTool === 'brush'
                                  ? 'none'
                                  : selTool === 'wand'
                                  ? 'pointer'
                                  : 'crosshair'
                                : undefined,
                          }}
                          onPointerDown={handleArtworkSelPointerDown}
                          onPointerMove={handleArtworkSelPointerMove}
                          onPointerUp={() => {
                            if (selRectDraft || selLassoDraft.length > 0) {
                              commitSelectionShape();
                            }
                            paintingRef.current = false;
                          }}
                          onPointerLeave={() => {
                            setBrushCursor(null);
                            setHoverPoint(null);
                          }}
                        />

                        {/* Real CSS-masked spot cutout overlays (仿螺钿 / 烫金 / 荧光 / 局部光油):
                            ONLY the cutout area shows the special finish; unselected regions cleanly reveal original artwork! */}
                        {((showCompareSplit && project.layers.some((l) => l.vis && !!l.channelMapUrl)) ||
                          ((project.pp.printMode ?? 'flat') === 'flat' &&
                            project.pp.inkConfigMode === 'spot')) &&
                          project.layers
                            .filter((l) => l.vis && !!l.channelMapUrl)
                            .map((l) => {
                              const maskCss: React.CSSProperties = {
                                WebkitMaskImage: `url("${l.channelMapUrl}")`,
                                maskImage: `url("${l.channelMapUrl}")`,
                                WebkitMaskSize: '100% 100%',
                                maskSize: '100% 100%',
                                WebkitMaskRepeat: 'no-repeat',
                                maskRepeat: 'no-repeat',
                              };
                              let bg =
                                'linear-gradient(120deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.12) 48%, rgba(255,255,255,0.38) 100%)';
                              let blend: React.CSSProperties['mixBlendMode'] = 'screen';
                              if (l.fx === '仿螺钿') {
                                bg =
                                  'linear-gradient(118deg, rgba(253,230,138,0.82) 0%, rgba(249,168,212,0.8) 28%, rgba(165,243,252,0.85) 56%, rgba(196,181,253,0.82) 82%, rgba(254,243,199,0.8) 100%)';
                                blend = 'hard-light';
                              } else if (l.fx === '烫金') {
                                const foilIdx = l.params['烫印效果'] ?? 0;
                                bg =
                                  foilIdx === 1
                                    ? 'linear-gradient(120deg, #94a3b8 0%, #f8fafc 36%, #cbd5e1 58%, #ffffff 78%, #64748b 100%)'
                                    : foilIdx === 2
                                    ? 'linear-gradient(120deg, #b86b67 0%, #ffd5cc 38%, #e29587 60%, #fff1ee 80%, #a15552 100%)'
                                    : 'linear-gradient(120deg, #a16207 0%, #fef08a 34%, #eab308 55%, #ffffff 74%, #854d0e 100%)';
                                blend = 'hard-light';
                              } else if (l.fx === '荧光') {
                                const neon =
                                  l.spotInk === 'fluo_orange' || l.params['荧光颜色'] === 1
                                    ? 'rgba(255,107,26,0.78)'
                                    : 'rgba(255,42,95,0.78)';
                                bg = `radial-gradient(circle at 50% 45%, ${neon}, rgba(255,255,255,0.22) 85%)`;
                                blend = 'screen';
                              }
                              return (
                                <div
                                  key={`spot-cutout-${l.id}`}
                                  style={{ ...maskCss, background: bg, mixBlendMode: blend }}
                                  className="absolute inset-0 pointer-events-none z-10 opacity-85"
                                />
                              );
                            })}

                        {/* C.3: In-place AI Progress Overlay directly over the image with Cancel button */}
                        {aiTask && (
                          <div
                            onPointerDown={(e) => e.stopPropagation()}
                            className="absolute inset-0 z-30 bg-slate-950/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2.5 p-4"
                          >
                            <div className="text-[12px] font-medium text-white">
                              {aiTask.label} {aiTask.progress}%
                            </div>
                            <div className="w-[72%] max-w-[180px] h-1.5 rounded-full bg-white/25 overflow-hidden">
                              <div
                                className="h-full bg-[var(--ac)] transition-all duration-200"
                                style={{ width: `${aiTask.progress}%` }}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={cancelImageAi}
                              className="h-6.5 px-3 rounded-md bg-white/15 hover:bg-white/25 text-white text-[11px] font-medium cursor-pointer"
                            >
                              取消
                            </button>
                          </div>
                        )}

                        {/* Live Rect / Lasso Draft Selection Overlay */}
                        {canvasEditMode === 'select_zone' && selRectDraft && (
                          <div
                            className="pointer-events-none absolute border-2 border-dashed"
                            style={{
                              left: `${Math.min(selRectDraft.x0, selRectDraft.x1) * 100}%`,
                              top: `${Math.min(selRectDraft.y0, selRectDraft.y1) * 100}%`,
                              width: `${Math.abs(selRectDraft.x1 - selRectDraft.x0) * 100}%`,
                              height: `${Math.abs(selRectDraft.y1 - selRectDraft.y0) * 100}%`,
                              borderColor: selErase ? '#ef4444' : '#2563eb',
                              backgroundColor: selErase
                                ? 'rgba(239,68,68,0.16)'
                                : 'rgba(37,99,235,0.16)',
                            }}
                          />
                        )}
                        {canvasEditMode === 'select_zone' && selLassoDraft.length > 1 && (
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            className="pointer-events-none absolute inset-0 w-full h-full"
                          >
                            <polygon
                              points={selLassoDraft
                                .map((p) => `${(p.nx * 100).toFixed(2)},${(p.ny * 100).toFixed(2)}`)
                                .join(' ')}
                              fill={selErase ? 'rgba(239,68,68,0.18)' : 'rgba(37,99,235,0.18)'}
                              stroke={selErase ? '#ef4444' : '#2563eb'}
                              strokeWidth="0.9"
                              strokeDasharray="2.5 1.5"
                            />
                          </svg>
                        )}
                        {/* Live Circular Brush Cursor Ring during Cutout / Zone Brush */}
                        {brushCursor &&
                          ((canvasEditMode === 'cutout' &&
                            (cutoutTool === 'erase' || cutoutTool === 'brush')) ||
                            (canvasEditMode === 'select_zone' && selTool === 'brush')) && (
                            <div
                              className="pointer-events-none absolute rounded-full border-2 shadow-xs"
                              style={{
                                left: brushCursor.x,
                                top: brushCursor.y,
                                width: `${Math.max(
                                  10,
                                  (canvasEditMode === 'cutout' ? cutoutBrush : selBrush) *
                                    scaleFactor *
                                    1.15
                                )}px`,
                                height: `${Math.max(
                                  10,
                                  (canvasEditMode === 'cutout' ? cutoutBrush : selBrush) *
                                    scaleFactor *
                                    1.15
                                )}px`,
                                transform: 'translate(-50%, -50%)',
                                borderColor:
                                  canvasEditMode === 'cutout'
                                    ? cutoutTool === 'erase'
                                      ? '#ef4444'
                                      : '#10b981'
                                    : selErase
                                    ? '#ef4444'
                                    : '#2563eb',
                                backgroundColor:
                                  canvasEditMode === 'cutout'
                                    ? cutoutTool === 'erase'
                                      ? 'rgba(239,68,68,0.14)'
                                      : 'rgba(16,185,129,0.14)'
                                    : 'rgba(37,99,235,0.12)',
                              }}
                            />
                          )}
                      </>
                    )}
                  </div>
                )}

                {/* TEXT OBJECT */}
                {obj.kind === 'text' && (
                  <svg
                    viewBox={`0 0 ${obj.w} ${obj.h}`}
                    className="w-full h-full overflow-visible block"
                  >
                    <defs>
                      {obj.arc && obj.arc !== 0 ? (
                        <path
                          id={`arc-${obj.id}`}
                          d={`M 4 ${obj.h * 0.72} Q ${obj.w / 2} ${
                            obj.h * 0.72 - obj.arc * 0.65
                          } ${obj.w - 4} ${obj.h * 0.72}`}
                        />
                      ) : null}
                    </defs>
                    <text
                      x={obj.arc ? undefined : obj.w / 2}
                      y={obj.arc ? undefined : obj.h * 0.72}
                      textAnchor="middle"
                      fontSize={obj.fontSize ?? 24}
                      fontWeight={obj.fontWeight ?? 700}
                      fontStyle={obj.fontItalic ? 'italic' : 'normal'}
                      fontFamily={obj.fontFamily ?? 'Plus Jakarta Sans'}
                      letterSpacing={obj.letterSpacing ?? 0}
                      fill={obj.fill ?? '#141923'}
                      stroke={obj.strokeEnabled ? obj.strokeColor ?? '#ffffff' : 'none'}
                      strokeWidth={obj.strokeEnabled ? obj.strokeWidth ?? 1 : 0}
                      style={{
                        filter: obj.shadowEnabled
                          ? `drop-shadow(0 ${obj.shadowOffsetY ?? 3}px ${obj.shadowBlur ?? 5}px ${
                              obj.shadowColor ?? 'rgba(0,0,0,0.35)'
                            })`
                          : undefined,
                      }}
                    >
                      {obj.arc && obj.arc !== 0 ? (
                        <textPath href={`#arc-${obj.id}`} startOffset="50%">
                          {obj.text}
                        </textPath>
                      ) : (
                        obj.text
                      )}
                    </text>
                  </svg>
                )}

                {/* SHAPE OBJECT */}
                {obj.kind === 'shape' && (
                  <svg viewBox={`0 0 ${obj.w} ${obj.h}`} className="w-full h-full overflow-visible block">
                    {obj.shapeType === 'circle' ? (
                      <ellipse
                        cx={obj.w / 2}
                        cy={obj.h / 2}
                        rx={obj.w / 2 - 1}
                        ry={obj.h / 2 - 1}
                        fill={obj.fill ?? 'none'}
                        stroke={obj.strokeEnabled !== false ? obj.strokeColor ?? '#c2410c' : 'none'}
                        strokeWidth={obj.strokeWidth ?? 2}
                        strokeDasharray={
                          obj.strokeDash === 'dashed' || (project.dev === 'r' && project.lz.mode === 2)
                            ? '6 4'
                            : undefined
                        }
                      />
                    ) : obj.shapeType === 'star' ||
                      obj.shapeType === 'hex' ||
                      obj.shapeType === 'polygon' ? (
                      <path
                        d={buildShapeSvgPath(obj)}
                        fill={obj.fill ?? 'none'}
                        stroke={obj.strokeEnabled !== false ? obj.strokeColor ?? '#2563eb' : 'none'}
                        strokeWidth={obj.strokeWidth ?? 2}
                        strokeDasharray={
                          obj.strokeDash === 'dashed' || (project.dev === 'r' && project.lz.mode === 2)
                            ? '6 4'
                            : undefined
                        }
                      />
                    ) : (
                      <rect
                        x={1}
                        y={1}
                        width={Math.max(2, obj.w - 2)}
                        height={Math.max(2, obj.h - 2)}
                        rx={obj.cornerRadius ?? 8}
                        fill={
                          project.dev === 'r' && project.lz.mode === 1 && (!obj.fill || obj.fill === 'none')
                            ? 'rgba(194, 65, 12, 0.12)'
                            : obj.fill ?? 'none'
                        }
                        stroke={obj.strokeEnabled !== false ? obj.strokeColor ?? '#c2410c' : 'none'}
                        strokeWidth={obj.strokeWidth ?? 2}
                        strokeDasharray={
                          obj.strokeDash === 'dashed' || (project.dev === 'r' && project.lz.mode === 2)
                            ? '6 4'
                            : undefined
                        }
                      />
                    )}
                  </svg>
                )}

                {/* CUSTOM PEN / VECTORIZED PATH */}
                {obj.kind === 'path' && obj.points && obj.points.length >= 2 && (
                  <svg viewBox={`0 0 ${obj.w} ${obj.h}`} className="w-full h-full overflow-visible block">
                    <path
                      d={
                        `M ${obj.points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')}` +
                        (obj.closed ? ' Z' : '')
                      }
                      fill={obj.fill ?? 'none'}
                      stroke={obj.strokeEnabled !== false ? obj.strokeColor ?? '#c2410c' : 'none'}
                      strokeWidth={obj.strokeWidth ?? 2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={
                        obj.strokeDash === 'dashed' || (project.dev === 'r' && project.lz.mode === 2)
                          ? '5 4'
                          : undefined
                      }
                    />
                  </svg>
                )}

                {/* BARCODE / QR OBJECT */}
                {obj.kind === 'barcode' && (
                  <div className="w-full h-full bg-white border border-black/15 rounded p-1.5 flex flex-col items-center justify-center overflow-hidden">
                    {obj.codeType === 'qr' ? (
                      <svg viewBox="0 0 21 21" className="w-full h-full">
                        {Array.from({ length: 21 * 21 }).map((_, idx) => {
                          const x = idx % 21;
                          const y = Math.floor(idx / 21);
                          const inCorner =
                            (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
                          const cornerBorder =
                            inCorner &&
                            (x === 0 ||
                              x === 6 ||
                              y === 0 ||
                              y === 6 ||
                              x === 14 ||
                              x === 20 ||
                              y === 14 ||
                              y === 20 ||
                              (x >= 2 && x <= 4 && y >= 2 && y <= 4) ||
                              (x >= 16 && x <= 18 && y >= 2 && y <= 4) ||
                              (x >= 2 && x <= 4 && y >= 16 && y <= 18));
                          const seed =
                            ((obj.codeValue ?? 'LONGER').charCodeAt(
                              idx % (obj.codeValue?.length || 6)
                            ) +
                              x * 7 +
                              y * 13) %
                              3 ===
                            0;
                          return cornerBorder || (!inCorner && seed) ? (
                            <rect key={idx} x={x} y={y} width={1} height={1} fill="#111" />
                          ) : null;
                        })}
                      </svg>
                    ) : (
                      <>
                        <div className="flex-1 w-full flex items-stretch gap-[1px]">
                          {(obj.codeValue ?? 'LONGER-2026').split('').flatMap((ch, ci) => {
                            const code = ch.charCodeAt(0);
                            return [0, 1, 2].map((b) => (
                              <div
                                key={`${ci}-${b}`}
                                style={{
                                  flex: (code >> b) & 1 ? 2 : 1,
                                  background: b % 2 === 0 ? '#111' : 'transparent',
                                }}
                              />
                            ));
                          })}
                        </div>
                        <span className="font-mono-num text-[8px] text-black tracking-widest mt-0.5 truncate max-w-full">
                          {obj.codeValue ?? 'LONGER-2026'}
                        </span>
                      </>
                    )}
                  </div>
                )}

                {/* TACTILE BRAILLE OBJECT */}
                {obj.kind === 'braille' && (
                  <div className="w-full h-full bg-[#e0f2fe]/70 border border-[#0284c7]/40 rounded-md px-2 py-1 flex items-center justify-center gap-2 overflow-hidden">
                    {(obj.brailleText ?? 'longer')
                      .toLowerCase()
                      .slice(0, 12)
                      .split('')
                      .map((ch, ci) => {
                        const dots = BRAILLE_MAP[ch] ?? [];
                        return (
                          <div key={ci} className="grid grid-cols-2 gap-[3px]">
                            {[1, 4, 2, 5, 3, 6].map((dotNum) => (
                              <span
                                key={dotNum}
                                className={`w-[5px] h-[5px] rounded-full ${
                                  dots.includes(dotNum)
                                    ? 'bg-[#0369a1] shadow-[0_1px_1px_rgba(0,0,0,0.3)]'
                                    : 'bg-[#0369a1]/15'
                                }`}
                              />
                            ))}
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* Selection Frame & Corner Resize Handles (hidden while cropping or cutout editing) */}
                {isSelected && !isCropping && !cutoutMode && (
                  <>
                    <div className="absolute -inset-[2px] border-[1.5px] border-[var(--ac)] rounded-sm pointer-events-none" />
                    {!obj.locked &&
                      (['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                        <div
                          key={corner}
                          onPointerDown={(e) => handleResizePointerDown(e, obj, corner)}
                          className={`absolute w-2.5 h-2.5 bg-[var(--sf)] border-[1.5px] border-[var(--ac)] rounded-[2px] z-10 ${
                            corner === 'nw'
                              ? '-left-1.5 -top-1.5 cursor-nwse-resize'
                              : corner === 'ne'
                              ? '-right-1.5 -top-1.5 cursor-nesw-resize'
                              : corner === 'sw'
                              ? '-left-1.5 -bottom-1.5 cursor-nesw-resize'
                              : '-right-1.5 -bottom-1.5 cursor-nwse-resize'
                          }`}
                        />
                      ))}
                  </>
                )}

                {/* On-Canvas Interactive Crop Overlay (matches reference screenshots 3 & 4) */}
                {isSelected && isCropping && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute inset-0 z-30"
                  >
                    <div
                      onPointerDown={(e) => handleCropHandlePointerDown(e, 'move')}
                      style={{
                        left: `${cropDraft.x * 100}%`,
                        top: `${cropDraft.y * 100}%`,
                        width: `${cropDraft.w * 100}%`,
                        height: `${cropDraft.h * 100}%`,
                        boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.48)',
                      }}
                      className="absolute border-[1.5px] border-[#22c55e] cursor-move"
                    >
                      {/* Rule-of-thirds subtle grid lines */}
                      <div
                        className={`absolute inset-0 pointer-events-none transition-opacity duration-150 ${
                          isCropDragging ? 'opacity-90' : 'opacity-35'
                        }`}
                      >
                        <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/70" />
                        <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/70" />
                        <div className="absolute top-1/3 left-0 right-0 h-px bg-white/70" />
                        <div className="absolute top-2/3 left-0 right-0 h-px bg-white/70" />
                      </div>

                      {/* 4 Corner L-Bracket Handles */}
                      <div
                        onPointerDown={(e) => handleCropHandlePointerDown(e, 'nw')}
                        className="absolute -left-2 -top-2 w-5 h-5 cursor-nwse-resize flex items-start justify-start p-0.5"
                      >
                        <span className="w-3.5 h-3.5 border-t-[3px] border-l-[3px] border-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] block" />
                      </div>
                      <div
                        onPointerDown={(e) => handleCropHandlePointerDown(e, 'ne')}
                        className="absolute -right-2 -top-2 w-5 h-5 cursor-nesw-resize flex items-start justify-end p-0.5"
                      >
                        <span className="w-3.5 h-3.5 border-t-[3px] border-r-[3px] border-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] block" />
                      </div>
                      <div
                        onPointerDown={(e) => handleCropHandlePointerDown(e, 'sw')}
                        className="absolute -left-2 -bottom-2 w-5 h-5 cursor-nesw-resize flex items-end justify-start p-0.5"
                      >
                        <span className="w-3.5 h-3.5 border-b-[3px] border-l-[3px] border-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] block" />
                      </div>
                      <div
                        onPointerDown={(e) => handleCropHandlePointerDown(e, 'se')}
                        className="absolute -right-2 -bottom-2 w-5 h-5 cursor-nwse-resize flex items-end justify-end p-0.5"
                      >
                        <span className="w-3.5 h-3.5 border-b-[3px] border-r-[3px] border-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] block" />
                      </div>

                      {/* 4 Edge Mid-Bar Handles */}
                      <div
                        onPointerDown={(e) => handleCropHandlePointerDown(e, 'n')}
                        className="absolute left-1/2 -top-2 -translate-x-1/2 w-8 h-4 cursor-ns-resize flex items-center justify-center"
                      >
                        <span className="w-5 h-[3px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.55)] block" />
                      </div>
                      <div
                        onPointerDown={(e) => handleCropHandlePointerDown(e, 's')}
                        className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-8 h-4 cursor-ns-resize flex items-center justify-center"
                      >
                        <span className="w-5 h-[3px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.55)] block" />
                      </div>
                      <div
                        onPointerDown={(e) => handleCropHandlePointerDown(e, 'w')}
                        className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-8 cursor-ew-resize flex items-center justify-center"
                      >
                        <span className="h-5 w-[3px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.55)] block" />
                      </div>
                      <div
                        onPointerDown={(e) => handleCropHandlePointerDown(e, 'e')}
                        className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-8 cursor-ew-resize flex items-center justify-center"
                      >
                        <span className="h-5 w-[3px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.55)] block" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          </div>

          {/* Compare Original Draggable Vertical Split Line scoped strictly to image bounds */}
          {showCompareSplit && (
            <div
              data-floating-bar="true"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setIsDraggingSplit(true);
                updateCompareSplitFromClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (!isDraggingSplit) return;
                e.stopPropagation();
                updateCompareSplitFromClientX(e.clientX);
              }}
              onPointerUp={(e) => {
                if (isDraggingSplit) {
                  e.stopPropagation();
                  setIsDraggingSplit(false);
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }
              }}
              onPointerCancel={() => setIsDraggingSplit(false)}
              style={{
                left: `${splitStagePct}%`,
                top: `${(compareBox.y / LOGICAL_H) * 100}%`,
                height: `${(compareBox.h / LOGICAL_H) * 100}%`,
                transform: 'translateX(-50%)',
              }}
              className="absolute z-[45] w-8 cursor-ew-resize flex items-center justify-center touch-none select-none group"
            >
              <div
                className={`h-full w-[2px] bg-white shadow-[0_0_8px_rgba(0,0,0,0.55)] transition-colors ${
                  isDraggingSplit ? 'bg-[var(--ac)]' : 'group-hover:bg-[var(--ac)]'
                }`}
              />
              <div
                className={`absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-full border shadow-lg flex items-center justify-center transition-transform ${
                  isDraggingSplit
                    ? 'bg-[var(--ac)] border-white text-white scale-110'
                    : 'bg-white border-slate-200 text-slate-800 group-hover:scale-105 group-hover:border-[var(--ac)] group-hover:text-[var(--ac)]'
                }`}
              >
                <MoveHorizontal size={14} strokeWidth={2.2} />
              </div>
            </div>
          )}

          {/* === RIGHT-EDGE UNIFIED BED CONTROLS (Camera + Settings + ? hover help) === */}
          <div
            style={{
              left: `calc(${((bed.x + bed.w) / LOGICAL_W) * 100}% + ${
                bed.plat.shapeKind === 'roll' ? '56px' : '12px'
              })`,
              top: `${(bed.y / LOGICAL_H) * 100}%`,
            }}
            data-floating-bar="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute z-30 flex flex-col items-start gap-1.5"
          >
            {/* Visual Scan Trigger (Camera icon) */}
            <div
              data-coach-target="scan-bed"
              className={`rounded-xl shadow-sm transition-all ${
                activeCraftStep === 'place' && !project.scanned && !project.scanSkipped
                  ? 'ring-2 ring-[var(--ac)]/35'
                  : ''
              }`}
            >
              <button
                type="button"
                title={scanning > 0 ? `正在扫描材料 ${scanning}%` : '视觉扫描与拍照定位'}
                onClick={onStartScan}
                className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                  activeCraftStep === 'place' && !project.scanned && !project.scanSkipped
                    ? 'border-[var(--ac)] bg-[var(--ac)] text-white hover:opacity-95'
                    : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t2)] hover:text-[var(--t1)] hover:border-[var(--ac)]'
                }`}
              >
                {scanning > 0 ? (
                  <span className="text-[10px] font-mono-num font-semibold">{scanning}%</span>
                ) : (
                  <Camera size={15} strokeWidth={1.85} />
                )}
              </button>
            </div>

            {/* Unified Platform Settings Entry */}
            <div className="relative" data-coach-target="board-settings">
              <button
                type="button"
                title={
                  platformMismatch
                    ? `平台不匹配：设备已装「${installedPlat.name}」，点击切换平台`
                    : `平台设置（当前：${bed.plat.name}）`
                }
                onClick={() => setBoardSettingsOpen(!boardSettingsOpen)}
                className={`relative h-9 rounded-xl border shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  platformMismatch
                    ? 'px-2.5 border-red-500 bg-red-50 dark:bg-red-950/80 text-red-600 dark:text-red-400 ring-2 ring-red-500/20'
                    : boardSettingsOpen
                    ? 'w-9 border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]'
                    : 'w-9 border-[var(--bd2)] bg-[var(--sf)] text-[var(--t2)] hover:text-[var(--t1)] hover:border-[var(--ac)]'
                }`}
              >
                <Settings size={15} strokeWidth={1.85} />
                {platformMismatch && (
                  <span className="text-[11px] font-medium whitespace-nowrap">平台切换</span>
                )}
                {platformMismatch && (
                  <span className="absolute -right-1 -top-1 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-[var(--sf)]" />
                )}
              </button>

              {boardSettingsOpen && (
                <div className="absolute right-full mr-2 top-0 w-[248px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-2 flex flex-col gap-1.5 z-40">
                  <div className="px-1.5 py-0.5 flex items-center justify-between">
                    <span className="font-semibold text-[12px] text-[var(--t1)]">平台</span>
                    <button
                      type="button"
                      onClick={() => setBoardSettingsOpen(false)}
                      className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>

                  {platformMismatch && (
                    <div className="px-2 py-1.5 rounded-lg bg-red-500/8 text-[11px] text-red-600 dark:text-red-400 flex items-center justify-between gap-1.5">
                      <span className="truncate">已装：{installedPlat.name}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const matchIdx = platList.findIndex(
                              (p) => p.id === device.installedPlatformId
                            );
                            if (matchIdx >= 0) onSwitchPlatform(matchIdx);
                          }}
                          className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10.5px] font-medium hover:bg-red-700 cursor-pointer"
                        >
                          切回
                        </button>
                        <button
                          type="button"
                          title="将设备已装平台更新为当前所选"
                          onClick={() => onChangeDeviceInstalledPlatform(bed.plat.id)}
                          className="px-1.5 py-0.5 rounded hover:bg-red-500/15 text-[10.5px] font-medium cursor-pointer"
                        >
                          同步
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-0.5">
                    {platList.map((p, idx) => {
                      const active = project.platIdx[project.dev] === idx;
                      const isInstalled = device.installedPlatformId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onSwitchPlatform(idx)}
                          className={`h-8 px-2 rounded-lg text-left flex items-center gap-2 transition-colors cursor-pointer ${
                            active
                              ? !isInstalled
                                ? 'bg-red-500/10 text-red-600 dark:text-red-400 font-medium'
                                : 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                              : 'text-[var(--t1)] hover:bg-[var(--sub)]'
                          }`}
                        >
                          <PlatformIcon
                            iconKey={p.iconKey}
                            size={16}
                            className="shrink-0 opacity-80"
                          />
                          <span className="flex-1 text-[12px] truncate">{p.name}</span>
                          <span className="text-[10.5px] font-mono-num text-[var(--t3)] shrink-0">
                            {p.desc}
                          </span>
                          {isInstalled && (
                            <span
                              title="设备已安装"
                              className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                            />
                          )}
                          {active && (
                            <Check
                              size={13}
                              className={!isInstalled ? 'text-red-500 shrink-0' : 'text-[var(--ac)] shrink-0'}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {supportsScanSize && (
                    <div className="pt-2 mt-0.5 border-t border-[var(--bd)] flex flex-col gap-1.5 px-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--t2)] font-medium">扫描范围</span>
                        <span className="font-mono-num text-[var(--t3)]">
                          {bed.plat.w} × {scanHeights[project.scanSize]} mm
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--hv)]">
                        {(['大', '中', '小'] as const).map((lbl, idx) => (
                          <button
                            key={lbl}
                            type="button"
                            onClick={() => onScanSizeChange(idx as 0 | 1 | 2)}
                            className={`py-1 rounded-md flex flex-col items-center justify-center leading-tight cursor-pointer transition-all ${
                              project.scanSize === idx
                                ? 'bg-[var(--sf)] text-[var(--ac)] shadow-xs font-semibold'
                                : 'text-[var(--t2)] hover:text-[var(--t1)]'
                            }`}
                          >
                            <span className="text-[11px]">{lbl}</span>
                            <span className="text-[9.5px] font-mono-num opacity-80">
                              {scanHeights[idx]}mm
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>

          {/* P1-2 / 3.5: Contextual In-Place Fine-Line Matte Tip (ONLY for fine-line/small-text objects in Varnish Glossy mode; NEVER when empty) */}
          {!canvasEditMode &&
            project.activeCraftMode === 'varn' &&
            project.pp.varnishFinish === 'glossy' &&
            project.objects
              .filter(
                (o) =>
                  o.visible &&
                  !o.fineLineMatte &&
                  ((o.kind === 'text' && (o.fontSize ?? 24) <= 18) ||
                    (o.kind === 'path' && (o.strokeWidth ?? 2) <= 2))
              )
              .slice(0, 1)
              .map((obj) => (
                <div
                  key={`fine-tip-${obj.id}`}
                  data-floating-bar="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    left: `${Math.max(12, Math.min(82, ((obj.x + obj.w / 2) / LOGICAL_W) * 100))}%`,
                    top: `${Math.max(5, ((obj.y - 8) / LOGICAL_H) * 100)}%`,
                    transform: 'translate(-50%, -100%)',
                  }}
                  className="absolute z-30 h-7 px-2 rounded-lg border border-amber-500/35 bg-[var(--sf)] shadow-md flex items-center gap-2 whitespace-nowrap text-[11px]"
                >
                  <span className="text-amber-700 dark:text-amber-400">
                    细线镜面易糊边
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateObject(obj.id, { fineLineMatte: true }, true);
                      onToast(`已将「${obj.name}」设为哑光防糊边`);
                    }}
                    className="h-5 px-2 rounded bg-[var(--acs)] text-[var(--ac)] font-medium hover:opacity-90 cursor-pointer"
                  >
                    一键转哑光
                  </button>
                </div>
              ))}

          {/* C.5: Multi-Select Floating Toolbar — ONLY 对齐 | 透明度 | 批量替换 */}
          {!isCropping && !canvasEditMode && isMultiSelect && (() => {
            const selObjs = project.objects.filter((o) => o.visible && selectedIds.includes(o.id));
            if (selObjs.length < 2) return null;
            const minX = Math.min(...selObjs.map((o) => o.x));
            const minY = Math.min(...selObjs.map((o) => o.y));
            const maxX = Math.max(...selObjs.map((o) => o.x + o.w));
            const maxY = Math.max(...selObjs.map((o) => o.y + o.h));
            const placeBelow = minY < 62;
            const centerPct = Math.max(18, Math.min(82, (((minX + maxX) / 2) / LOGICAL_W) * 100));
            const topPct = placeBelow
              ? Math.min(95, ((maxY + 8) / LOGICAL_H) * 100)
              : Math.max(4, ((minY - 8) / LOGICAL_H) * 100);
            const avgOpacity = Math.round(
              selObjs.reduce((s, o) => s + o.opacity, 0) / selObjs.length
            );
            return (
              <div
                data-floating-bar="true"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                style={{
                  left: `${centerPct}%`,
                  top: `${topPct}%`,
                  transform: placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
                }}
                className="absolute z-30 h-9.5 px-1.5 rounded-xl bg-[var(--sf)] border border-[var(--bd2)] shadow-xl flex items-center gap-0.5 whitespace-nowrap"
              >
                {/* 对齐 */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setMultiAlignOpen((v) => !v);
                      setOpacityPopOpen(false);
                    }}
                    className={`h-7 px-2 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                      multiAlignOpen
                        ? 'bg-[var(--acs)] text-[var(--ac)]'
                        : 'text-[var(--t1)] hover:bg-[var(--hv)]'
                    }`}
                  >
                    <AlignCenterHorizontal size={13} />
                    <span>对齐</span>
                  </button>
                  {multiAlignOpen && (
                    <div className="absolute left-0 top-9 p-1 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl flex items-center gap-0.5 z-40">
                      {(
                        [
                          ['left', AlignLeft, '左对齐'],
                          ['centerH', AlignCenterHorizontal, '水平居中'],
                          ['right', AlignRight, '右对齐'],
                          ['top', AlignStartVertical, '顶对齐'],
                          ['centerV', AlignCenterVertical, '垂直居中'],
                          ['bottom', AlignEndVertical, '底对齐'],
                        ] as const
                      ).map(([dir, Icon, title]) => (
                        <button
                          key={dir}
                          type="button"
                          title={title}
                          onClick={() => {
                            onAlignObjects(dir);
                            setMultiAlignOpen(false);
                          }}
                          className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                        >
                          <Icon size={13} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="w-px h-4 bg-[var(--bd)] mx-0.5" />

                {/* 透明度 */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setOpacityPopOpen((v) => !v);
                      setMultiAlignOpen(false);
                    }}
                    className={`h-7 px-2 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                      opacityPopOpen
                        ? 'bg-[var(--acs)] text-[var(--ac)]'
                        : 'text-[var(--t1)] hover:bg-[var(--hv)]'
                    }`}
                  >
                    <Droplets size={12.5} />
                    <span>透明度</span>
                    <span className="font-mono-num text-[10.5px] text-[var(--t3)]">{avgOpacity}%</span>
                  </button>
                  {opacityPopOpen && (
                    <div className="absolute left-1/2 -translate-x-1/2 top-9 w-[210px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-xl p-2.5 z-40 flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={avgOpacity}
                        onChange={(e) =>
                          onUpdateObjects(selectedIds, { opacity: +e.target.value }, false)
                        }
                        onPointerUp={() => onUpdateObjects(selectedIds, {}, true)}
                        className="flex-1"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={avgOpacity}
                        onChange={(e) =>
                          onUpdateObjects(
                            selectedIds,
                            { opacity: Math.max(0, Math.min(100, +e.target.value || 0)) },
                            true
                          )
                        }
                        className="w-11 h-6.5 px-1 rounded border border-[var(--bd2)] bg-[var(--sub)] text-[11px] font-mono-num text-right"
                      />
                    </div>
                  )}
                </div>

                <div className="w-px h-4 bg-[var(--bd)] mx-0.5" />

                {/* 批量替换 */}
                <button
                  type="button"
                  onClick={() => onOpenAppsTool('batch_replace')}
                  className="h-7 px-2 rounded-lg text-[11.5px] font-medium text-[var(--ac)] hover:bg-[var(--acs)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Images size={13} />
                  <span>批量替换</span>
                </button>
              </div>
            );
          })()}

          {/* C.1–C.4: Expanded Element-Anchored Image Toolbar (generous direct tools; Copy/Delete in right-click menu) */}
          {!isCropping && !canvasEditMode && !isMultiSelect && selectedObj && selectedObj.kind === 'image' && (() => {
            const placeBelow = selectedObj.y < 62;
            const centerPct = Math.max(24, Math.min(76, ((selectedObj.x + selectedObj.w / 2) / LOGICAL_W) * 100));
            const topPct = placeBelow
              ? Math.min(95, ((selectedObj.y + selectedObj.h + 8) / LOGICAL_H) * 100)
              : Math.max(4, ((selectedObj.y - 8) / LOGICAL_H) * 100);

            const showCutout = project.dev === 'e';
            const showZone = project.dev === 'e';

            return (
              <div
                data-floating-bar="true"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                style={{
                  left: `${centerPct}%`,
                  top: `${topPct}%`,
                  transform: placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
                }}
                className="absolute z-30 h-10 px-2 rounded-xl bg-[var(--sf)] border border-[var(--bd2)] shadow-xl flex items-center gap-1 whitespace-nowrap"
              >
                {/* 1. 裁剪 */}
                <button
                  type="button"
                  title="裁剪图片"
                  onClick={() => onStartCrop()}
                  className="h-7.5 px-2 rounded-lg text-[12px] font-medium text-[var(--t1)] hover:bg-[var(--hv)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Crop size={13.5} className="text-[var(--t2)]" />
                  <span>裁剪</span>
                </button>

                {/* 2. 透明度 */}
                <div className="relative">
                  <button
                    type="button"
                    title="调整透明度"
                    onClick={() => {
                      setOpacityPopOpen((v) => !v);
                      setBevelOpen(false);
                    }}
                    className={`h-7.5 px-2 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      opacityPopOpen
                        ? 'bg-[var(--acs)] text-[var(--ac)]'
                        : 'text-[var(--t1)] hover:bg-[var(--hv)]'
                    }`}
                  >
                    <Droplets size={13.5} className="text-[var(--t2)]" />
                    <span>透明度</span>
                    {selectedObj.opacity < 100 && (
                      <span className="font-mono-num text-[10.5px] text-[var(--ac)]">
                        {selectedObj.opacity}%
                      </span>
                    )}
                  </button>
                  {opacityPopOpen && (
                    <div className="absolute left-0 top-9.5 w-[216px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl p-2.5 z-40 flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={selectedObj.opacity}
                        onChange={(e) =>
                          onUpdateObject(selectedObj.id, { opacity: +e.target.value }, false)
                        }
                        onPointerUp={() => onUpdateObject(selectedObj.id, {}, true)}
                        className="flex-1"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={selectedObj.opacity}
                        onChange={(e) =>
                          onUpdateObject(
                            selectedObj.id,
                            { opacity: Math.max(0, Math.min(100, +e.target.value || 0)) },
                            true
                          )
                        }
                        className="w-11 h-6.5 px-1 rounded border border-[var(--bd2)] bg-[var(--sub)] text-[11px] font-mono-num text-right"
                      />
                      <span className="text-[10.5px] text-[var(--t3)]">%</span>
                    </div>
                  )}
                </div>

                <div className="w-px h-4.5 bg-[var(--bd)] mx-0.5" />

                {/* 3. 移除背景 / 抠图 */}
                {showCutout && (
                  <button
                    type="button"
                    onClick={() => onEnterEditMode('cutout')}
                    className="h-7.5 px-2 rounded-lg text-[12px] font-medium text-[var(--t1)] hover:bg-[var(--hv)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserRoundMinus size={13.5} className="text-[var(--t2)]" />
                    <span>移除背景</span>
                  </button>
                )}

                {/* 4. 选区 (craft effect region) */}
                {showZone && (
                  <button
                    type="button"
                    data-coach-target="canvas-pick-zone"
                    onClick={() => {
                      if (project.layers.length === 0) {
                        onAddSelectionZone();
                      } else {
                        onEnterEditMode('select_zone');
                      }
                    }}
                    className="h-7.5 px-2 rounded-lg text-[12px] font-medium text-[var(--t1)] hover:bg-[var(--hv)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Wand2 size={13.5} className="text-[var(--t2)]" />
                    <span>局部选区</span>
                  </button>
                )}

                {/* 5. 调整 / 调色 */}
                <button
                  type="button"
                  onClick={() => onEnterEditMode('adjust')}
                  className="h-7.5 px-2 rounded-lg text-[12px] font-medium text-[var(--t1)] hover:bg-[var(--hv)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal size={13.5} className="text-[var(--t2)]" />
                  <span>调整</span>
                </button>

                {/* 6. 线稿提取 */}
                <button
                  type="button"
                  onClick={() => onEnterEditMode('lineart')}
                  className="h-7.5 px-2 rounded-lg text-[12px] font-medium text-[var(--t1)] hover:bg-[var(--hv)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PenTool size={13.5} className="text-[var(--t2)]" />
                  <span>线稿</span>
                </button>

                {/* 7. 超分辨率 */}
                <button
                  type="button"
                  onClick={() => triggerImageAi('upscale', 'AI 超分辨率')}
                  className="h-7.5 px-2 rounded-lg text-[12px] font-medium text-[var(--t1)] hover:bg-[var(--hv)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles size={13.5} className="text-[var(--ac)]" />
                  <span>超分辨率</span>
                </button>

                {/* 7b. 快捷 AI 生成入口（所有图片均可一键打开 AI 生成/替换） */}
                {onOpenAiPanel && (
                  <button
                    type="button"
                    onClick={onOpenAiPanel}
                    className="h-7.5 px-2 rounded-lg text-[12px] font-medium text-[var(--ac)] hover:bg-[var(--acs)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles size={13.5} className="text-[var(--ac)]" />
                    <span>AI 生成</span>
                  </button>
                )}

                {hasExistingCrop && (
                  <>
                    <div className="w-px h-4.5 bg-[var(--bd)] mx-0.5" />
                    <button
                      type="button"
                      onClick={() => onResetCrop()}
                      className="h-7.5 px-2 rounded-lg text-[12px] font-medium text-[var(--t1)] hover:bg-[var(--hv)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw size={13} className="text-[var(--t2)]" />
                      <span>还原裁剪</span>
                    </button>
                  </>
                )}
              </div>
            );
          })()}

          {/* Contextual Floating Action Bar Above Selected Non-Image Object (Copy/Delete in right-click menu) */}
          {selectedObj && selectedObj.kind !== 'image' && !selMode && !isCropping && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                left: `${((selectedObj.x + selectedObj.w / 2) / LOGICAL_W) * 100}%`,
                top: `${Math.max(4, ((selectedObj.y - 10) / LOGICAL_H) * 100)}%`,
                transform: 'translate(-50%, -100%)',
              }}
              className="absolute z-20 bg-[var(--sf)] border border-[var(--bd2)] rounded-xl shadow-lg p-1 flex items-center gap-0.5 whitespace-nowrap"
            >
              {selectedObj.kind === 'text' && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenInspectorSection('font')}
                    className="h-7 px-2.5 rounded-lg text-[11.5px] font-medium hover:bg-[var(--hv)] cursor-pointer"
                  >
                    文字排版
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateObject(selectedObj.id, { arc: selectedObj.arc ? 0 : 42 }, true);
                      onOpenInspectorSection('font');
                    }}
                    className="h-7 px-2.5 rounded-lg text-[11.5px] font-medium hover:bg-[var(--hv)] cursor-pointer"
                  >
                    弧形
                  </button>
                </>
              )}
              {(selectedObj.kind === 'shape' ||
                selectedObj.kind === 'path' ||
                selectedObj.kind === 'barcode' ||
                selectedObj.kind === 'braille') && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAppsTool('grid')}
                    className="h-7 px-2.5 rounded-lg text-[11.5px] font-medium hover:bg-[var(--hv)] cursor-pointer"
                  >
                    阵列
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateObject(
                        selectedObj.id,
                        { rotation: (selectedObj.rotation + 45) % 360 },
                        true
                      );
                    }}
                    className="h-7 px-2.5 rounded-lg text-[11.5px] font-medium hover:bg-[var(--hv)] cursor-pointer"
                  >
                    旋转 45°
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* D.2–D.5: Compact Floating Bottom Tool Strip for Active On-Canvas Edit Mode (cutout / lineart / adjust only; zone selection lives solely in ZoneSelectionModal) */}
      {canvasEditMode && canvasEditMode !== 'select_zone' && (
        <div
          data-floating-bar="true"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 px-2 py-1.5 rounded-xl bg-[var(--sf)]/95 backdrop-blur-md border border-[var(--bd2)] shadow-xl flex items-center gap-1.5 whitespace-nowrap"
        >
          {canvasEditMode === 'cutout' && (
            <>
              {(
                [
                  { id: 'wand' as const, label: '魔法棒', icon: Wand2 },
                  { id: 'brush' as const, label: '画笔', icon: Paintbrush },
                  { id: 'erase' as const, label: '擦除', icon: Eraser },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCutoutTool(id)}
                  className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    cutoutTool === id
                      ? 'bg-[var(--ac)] text-white'
                      : 'text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)]'
                  }`}
                >
                  <Icon size={12} /> {label}
                </button>
              ))}
              <div className="w-px h-4 bg-[var(--bd)] mx-0.5" />
              <button
                type="button"
                onClick={() =>
                  onUpdateIm((im) => ({ ...im, cutoutInvert: !im.cutoutInvert }), true)
                }
                className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                  project.im.cutoutInvert
                    ? 'bg-[var(--acs)] text-[var(--ac)]'
                    : 'text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)]'
                }`}
              >
                <FlipHorizontal size={12} /> 反选
              </button>
            </>
          )}
        </div>
      )}

      {/* Bottom Left Platform Info */}
      <div className="absolute left-4 bottom-3.5 text-[11px] text-[var(--t3)] flex items-center gap-1.5 pointer-events-none">
        <PlatformIcon iconKey={bed.plat.iconKey} size={14} />
        <span className="text-[var(--t2)] font-medium">{bed.plat.name}</span>
        <span>·</span>
        <span className="font-mono-num">{bed.plat.w}×{bed.plat.h}mm</span>
      </div>

      {/* Bottom Right Undo/Redo & Zoom Bar */}
      <div
        data-floating-bar="true"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="absolute right-4 bottom-3 bg-[var(--sf)] border border-[var(--bd)] rounded-xl px-1.5 py-1 flex items-center gap-1 shadow-xs z-10"
      >
        <button
          type="button"
          title="撤销 (⌘Z)"
          disabled={project.history.length === 0}
          onClick={onUndo}
          className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] disabled:opacity-35 cursor-pointer"
        >
          <Undo2 size={14} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          title="重做 (⌘⇧Z)"
          disabled={project.future.length === 0}
          onClick={onRedo}
          className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] disabled:opacity-35 cursor-pointer"
        >
          <Redo2 size={14} strokeWidth={1.75} />
        </button>
        <span className="w-[1px] h-4 bg-[var(--bd2)] mx-0.5" />
        <button
          type="button"
          title="缩小画布"
          onClick={() => setZoom(Math.max(60, zoom - 15))}
          className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
        >
          <ZoomOut size={14} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          title="重置 100%"
          onClick={() => setZoom(100)}
          className="px-1.5 h-7 rounded-md text-[11.5px] font-semibold font-mono-num text-[var(--t1)] hover:bg-[var(--hv)] cursor-pointer"
        >
          {zoom}%
        </button>
        <button
          type="button"
          title="放大画布"
          onClick={() => setZoom(Math.min(200, zoom + 15))}
          className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
        >
          <ZoomIn size={14} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          title="适应平台显示"
          onClick={() => setZoom(100)}
          className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
        >
          <Maximize2 size={13} strokeWidth={1.75} />
        </button>
      </div>

      {/* Desktop Right-Click Context Menu */}
      {contextMenu && (() => {
        const ctxObj = contextMenu.objId
          ? project.objects.find((o) => o.id === contextMenu.objId) ?? null
          : null;
        const objIndex = ctxObj ? project.objects.findIndex((o) => o.id === ctxObj.id) : -1;
        const canMoveUp = objIndex >= 0 && objIndex < project.objects.length - 1;
        const canMoveDown = objIndex > 0;
        const hasImagesOnCanvas = project.objects.some((o) => o.kind === 'image');

        const handlePasteFromClipboard = () => {
          if (!clipboardObj) return;
          const pasted: CanvasObject = {
            ...JSON.parse(JSON.stringify(clipboardObj)),
            id: `${clipboardObj.kind}-${Date.now()}`,
            name: `${clipboardObj.name} 副本`,
            x: Math.min(LOGICAL_W - 40, clipboardObj.x + 18),
            y: Math.min(LOGICAL_H - 40, clipboardObj.y + 18),
          };
          onAddObject(pasted);
          onToast(`已粘贴「${clipboardObj.name}」`);
        };

        const MenuRow: React.FC<{
          label: string;
          shortcut?: string;
          disabled?: boolean;
          danger?: boolean;
          onClick: () => void;
        }> = ({ label, shortcut, disabled, danger, onClick }) => (
          <button
            type="button"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation();
              if (disabled) return;
              setContextMenu(null);
              onClick();
            }}
            className={`w-full h-8 px-3 rounded-lg flex items-center justify-between gap-4 text-[12.5px] transition-colors ${
              disabled
                ? 'text-[var(--t3)]/55 cursor-not-allowed'
                : danger
                ? 'text-[var(--t1)] hover:bg-red-500/10 hover:text-[var(--warn)] cursor-pointer'
                : 'text-[var(--t1)] hover:bg-[var(--hv)] cursor-pointer'
            }`}
          >
            <span className="truncate">{label}</span>
            {shortcut && (
              <span className="text-[11px] font-mono-num text-[var(--t3)] shrink-0">
                {shortcut}
              </span>
            )}
          </button>
        );

        return (
          <div
            data-floating-bar="true"
            role="menu"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            style={{ left: contextMenu.x, top: contextMenu.y }}
            className="fixed z-[90] w-[224px] py-1.5 px-1 rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-[0_12px_36px_rgba(15,23,42,0.18)] flex flex-col gap-0.5 select-none"
          >
            {ctxObj ? (
              <>
                <MenuRow
                  label="复制"
                  shortcut="Ctrl + C"
                  onClick={() => {
                    setClipboardObj(JSON.parse(JSON.stringify(ctxObj)));
                    onToast(`已复制「${ctxObj.name}」`);
                  }}
                />
                <MenuRow
                  label="剪切"
                  shortcut="Ctrl + X"
                  onClick={() => {
                    setClipboardObj(JSON.parse(JSON.stringify(ctxObj)));
                    onDeleteObject(ctxObj.id);
                    onToast(`已剪切「${ctxObj.name}」`);
                  }}
                />
                <MenuRow
                  label="粘贴"
                  shortcut="Ctrl + V"
                  disabled={!clipboardObj}
                  onClick={handlePasteFromClipboard}
                />
                <MenuRow
                  label="复制并粘贴"
                  shortcut="Ctrl + D"
                  onClick={() => onDuplicateObject(ctxObj.id)}
                />
                <MenuRow
                  label="删除"
                  shortcut="退格"
                  danger
                  onClick={() => onDeleteObject(ctxObj.id)}
                />

                <div className="h-px bg-[var(--bd)] my-1 mx-2" />

                <MenuRow
                  label="移至最前"
                  shortcut="Ctrl + Shift + ]"
                  disabled={!canMoveUp}
                  onClick={() => onReorderObjectExtreme?.(ctxObj.id, 'front')}
                />
                <MenuRow
                  label="上移一层"
                  shortcut="]"
                  disabled={!canMoveUp}
                  onClick={() => onReorderObject?.(ctxObj.id, 1)}
                />
                <MenuRow
                  label="下移一层"
                  shortcut="["
                  disabled={!canMoveDown}
                  onClick={() => onReorderObject?.(ctxObj.id, -1)}
                />
                <MenuRow
                  label="移至最后"
                  shortcut="Ctrl + Shift + ["
                  disabled={!canMoveDown}
                  onClick={() => onReorderObjectExtreme?.(ctxObj.id, 'back')}
                />

                {ctxObj.kind === 'image' && (
                  <>
                    <div className="h-px bg-[var(--bd)] my-1 mx-2" />
                    <MenuRow
                      label="替换图像"
                      onClick={() => replaceImgInputRef.current?.click()}
                    />
                    {onOpenAiPanel && (
                      <MenuRow
                        label="AI 生成替换"
                        onClick={onOpenAiPanel}
                      />
                    )}
                    <MenuRow
                      label="批量替换图片"
                      onClick={() => onOpenAppsTool('batch_replace')}
                    />
                  </>
                )}

                <div className="h-px bg-[var(--bd)] my-1 mx-2" />

                <MenuRow
                  label={ctxObj.visible ? '隐藏' : '显示'}
                  shortcut="Ctrl + Alt + H"
                  onClick={() =>
                    onUpdateObject(ctxObj.id, { visible: !ctxObj.visible }, true)
                  }
                />
                <MenuRow
                  label="水平翻转"
                  shortcut="Shift + H"
                  onClick={() =>
                    onUpdateObject(ctxObj.id, { flipH: !ctxObj.flipH }, true)
                  }
                />
                <MenuRow
                  label="垂直翻转"
                  shortcut="Shift + V"
                  onClick={() =>
                    onUpdateObject(ctxObj.id, { flipV: !ctxObj.flipV }, true)
                  }
                />
                <MenuRow
                  label={ctxObj.locked ? '解锁' : '锁定'}
                  shortcut="Ctrl + Alt + L"
                  onClick={() =>
                    onUpdateObject(ctxObj.id, { locked: !ctxObj.locked }, true)
                  }
                />

                {ctxObj.kind === 'image' && (
                  <>
                    <div className="h-px bg-[var(--bd)] my-1 mx-2" />
                    <MenuRow
                      label="导出图像"
                      onClick={() => {
                        const src = ctxObj.imageUrl || project.im.src;
                        if (!src) return;
                        const a = document.createElement('a');
                        a.href = src;
                        a.download = `${ctxObj.name || 'image'}.png`;
                        a.click();
                        onToast(`已导出「${ctxObj.name}」`);
                      }}
                    />
                  </>
                )}
              </>
            ) : (
              <>
                <MenuRow
                  label="粘贴"
                  shortcut="Ctrl + V"
                  disabled={!clipboardObj}
                  onClick={handlePasteFromClipboard}
                />
                {hasImagesOnCanvas && (
                  <MenuRow
                    label="批量替换图片"
                    onClick={() => onOpenAppsTool('batch_replace')}
                  />
                )}
              </>
            )}
          </div>
        );
      })()}
    </div>
  );
};
