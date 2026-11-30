import React, { useState, useEffect, useRef } from 'react';
import {
  MousePointer2,
  Type,
  Shapes,
  PenTool,
  Image as ImageIcon,
  Layers,
  Sparkles,
  LayoutGrid,
  BookOpen,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  Copy,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Check,
  AlertCircle,
  AlertTriangle,
  Play,
  Plus,
  Minus,
  Upload,
  Clock,
  QrCode,
  Grid2x2,
  Compass,
  PackageCheck,
  ArrowUp,
  ArrowDown,
  HelpCircle,
  CheckSquare,
  Square,
  Camera,
  Loader2,
  RefreshCw,
  Wand2,
  ChevronLeft,
  ArrowRight,
  Circle,
  Triangle,
  Star,
  Heading,
  AlignLeft,
  SlidersHorizontal,
  Hash,
  Ban,
  X,
  SquarePlus,
  Palette,
  Sticker,
  Globe,
  ImagePlus,
  Folder,
  MessageSquarePlus,
  History,
  Images,
  Search,
  Lightbulb,
  Sun,
  Moon,
  FlipHorizontal2,
  Droplets,
  Flame,
  Wrench,
  GripVertical,
} from 'lucide-react';
import {
  CRAFT_CASES,
  EFFECTS_META,
  GENERATED_IMAGES,
  MATERIALS,
  PLATFORMS,
  SAMPLE_ART_GALLERY,
  SPOT_INK_META,
  STEP_META,
  TEXT_PRESETS,
  checkCraftInkCompatibility,
  getAvailableSpotInks,
  getEffectKindsForCraft,
  getLayerSpotInk,
  getProjectLockedEffectKind,
  isDepthMapAllowed,
} from '../data/studioData';
import {
  CanvasObject,
  CanvasTool,
  CoachTargetId,
  DeviceInfo,
  EditorKind,
  EffectKind,
  EffectLayer,
  JobPreflightResult,
  PreflightActionType,
  PreflightItem,
  ProjectTab,
  RailTab,
  ShapeKind,
  SpotInkChannel,
  StepId,
  TextPreset,
  TextureRecommendation,
} from '../types/studio';
import {
  estimateLayerAreaPct,
  generateEmbroideryCutoutUrl,
  generateEnamelPack,
  generateOilPaintingPack,
  generateStoneTexturePack,
  generateWoodTexturePack,
} from '../utils/imageProcessor';
import { BatchPreviewItem, BatchReplacePanel } from './BatchReplacePanel';
import { CRAFT_PLUGINS } from '../data/craftPlugins';
import { CraftHoverMotionPreview } from './CraftHoverMotionPreview';
import { BrailleIcon } from './Icons';

interface LeftWorkspacePanelProps {
  project: ProjectTab;
  tabs?: ProjectTab[];
  onSelectTab?: (id: string) => void;
  onCreateCanvasTab?: () => void;
  device: DeviceInfo;
  rail: RailTab;
  setRail: (r: RailTab) => void;
  canvasTool: CanvasTool;
  setCanvasTool: (t: CanvasTool) => void;
  activeShapeType: ShapeKind;
  setActiveShapeType: (s: ShapeKind) => void;
  customImages: Record<string, string>;
  scanning: number;
  selMode: boolean;
  setSelMode: (v: boolean) => void;
  activeAppTool: string | null;
  setActiveAppTool: (t: string | null) => void;
  onSelectCraft: (recId: string) => void;
  onOpenGuide: (recId: string, stepId?: StepId) => void;
  onOpenSubstrateGuide: () => void;
  onFocusInspectorSection: (sec: string) => void;
  onOpenBoardSettings: () => void;
  onUpdateProject: (updater: (p: ProjectTab) => ProjectTab) => void;
  onSelectObject: (id: string | null) => void;
  onSelectEffectLayer: (id: number | null) => void;
  onUpdateObject: (id: string, patch: Partial<CanvasObject>, commit?: boolean) => void;
  onAddObject: (obj: CanvasObject) => void;
  onDeleteObject: (id: string) => void;
  onDuplicateObject: (id: string) => void;
  onReorderObject: (id: string, dir: -1 | 1) => void;
  onAddEffectLayer: (fx: EffectKind, initialParams?: Record<string, number>) => void;
  onApplyRecommendedEffect: (rec: TextureRecommendation) => void;
  onActivateLayer: (id: number) => void;
  onAutoSelectEffect: (layerId: number, mode?: 'auto' | 'subject' | 'full') => void;
  onToggleManualEffectSelect: (layerId: number) => void;
  onEnsureCraftEffect: () => void;
  onUpdateLayer: (id: number, updater: (l: EffectLayer) => EffectLayer) => void;
  onRemoveLayer: (id: number) => void;
  onOpenEditor: (kind: EditorKind) => void;
  onStartCanvasCutout: () => void;
  onFocusReliefDepth: () => void;
  onOpenLenticular: () => void;
  onOpenCraftPlugin?: (pluginId: string) => void;
  onStartScan: () => void;
  onFitImageToContour?: () => void;
  onConnectDevice: () => void;
  onStartJob: () => void;
  onQuickAi: (kind: 'cutout' | 'lineart' | 'adjust' | 'depth' | 'upscale' | 'vectorize') => void;
  onReplaceArtwork: (url: string, label?: string) => void;
  onImportArtworks?: (items: Array<{ url: string; name: string }>) => void;
  recentImages?: Array<{ id: string; name: string; url: string; importedAt: string }>;
  onClearRecentImages?: () => void;
  onApplyAppAction: (action: string, params: Record<string, any>) => void;
  onAddSelectionZone?: () => void;
  onDuplicateLayer?: (id: number) => void;
  onReorderEffectLayer?: (fromId: number, toId: number) => void;
  onMoveEffectLayer?: (id: number, dir: 'up' | 'down') => void;
  onFlashCoachTarget?: (target: CoachTargetId, customMsg?: string) => void;
  onRetriggerCoach?: () => void;
  onBatchPreviewChange?: (items: BatchPreviewItem[] | null) => void;
  onApplyBatchReplace?: (opts: { items: BatchPreviewItem[]; zonePolicy: 'keep' | 'clear' }) => void;
  onSelectObjects?: (ids: string[]) => void;
  preflight?: JobPreflightResult;
  onPreflightAction?: (action: PreflightActionType) => void;
  onFlashBlocker?: (blocker: PreflightItem) => void;
  onOpenPreview?: () => void;
  onSkipScan?: () => void;
  onSimulateScanError?: () => void;
  onFitToBed?: () => void;
  onGoDevice?: () => void;
  onOpenSaveRecipe?: () => void;
  onReprintSame?: () => void;
  onEnterCanvasZonePick?: () => void;
  aiRefImage?: { url: string; name: string; tick: number } | null;
  onClearAiRefImage?: () => void;
  onGoHome: () => void;
  onToast: (msg: string) => void;
}

export const LeftWorkspacePanel: React.FC<LeftWorkspacePanelProps> = ({
  project,
  tabs = [],
  onSelectTab,
  onCreateCanvasTab,
  device,
  rail,
  setRail,
  canvasTool,
  setCanvasTool,
  activeShapeType,
  setActiveShapeType,
  customImages,
  scanning,
  selMode,
  setSelMode,
  activeAppTool,
  setActiveAppTool,
  onSelectCraft,
  onOpenGuide,
  onOpenSubstrateGuide,
  onFocusInspectorSection,
  onOpenBoardSettings,
  onUpdateProject,
  onSelectObject,
  onSelectEffectLayer,
  onUpdateObject,
  onAddObject,
  onDeleteObject,
  onDuplicateObject,
  onReorderObject,
  onAddEffectLayer,
  onApplyRecommendedEffect,
  onActivateLayer,
  onAutoSelectEffect,
  onToggleManualEffectSelect,
  onEnsureCraftEffect,
  onUpdateLayer,
  onRemoveLayer,
  onOpenEditor,
  onStartCanvasCutout,
  onFocusReliefDepth,
  onOpenLenticular,
  onOpenCraftPlugin,
  onStartScan,
  onFitImageToContour,
  onConnectDevice,
  onStartJob,
  onQuickAi,
  onReplaceArtwork,
  onImportArtworks,
  recentImages = [],
  onClearRecentImages,
  onApplyAppAction,
  onAddSelectionZone,
  onDuplicateLayer,
  onReorderEffectLayer,
  onMoveEffectLayer,
  onFlashCoachTarget,
  onRetriggerCoach,
  onBatchPreviewChange,
  onApplyBatchReplace,
  onSelectObjects,
  preflight,
  onPreflightAction,
  onFlashBlocker,
  onOpenPreview,
  onSkipScan,
  onSimulateScanError,
  onFitToBed,
  onGoDevice,
  onOpenSaveRecipe,
  onReprintSame,
  onEnterCanvasZonePick,
  aiRefImage,
  onClearAiRefImage,
  onGoHome,
  onToast,
}) => {
  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const [groupExpanded, setGroupExpanded] = useState(true);
  const [canvasTreeExpanded, setCanvasTreeExpanded] = useState<Record<string, boolean>>({});
  const [drawerClosed, setDrawerClosed] = useState(false);
  const [renamingLayerId, setRenamingLayerId] = useState<number | null>(null);
  const [renameLayerVal, setRenameLayerVal] = useState('');
  const [dragLayerId, setDragLayerId] = useState<number | null>(null);
  const [dragOverLayerId, setDragOverLayerId] = useState<number | null>(null);
  const [passedChecksOpen, setPassedChecksOpen] = useState(false);
  const [expandedDoneStep, setExpandedDoneStep] = useState<StepId | null>(null);
  const [aiModel, setAiModel] = useState<'Longer-Img 2.0' | 'UV-Style Pro' | 'LineArt-HD'>('Longer-Img 2.0');
  const [aiModelMenuOpen, setAiModelMenuOpen] = useState(false);
  const [aiRefImgName, setAiRefImgName] = useState<string | null>(null);
  const [aiRefImgUrl, setAiRefImgUrl] = useState<string | null>(null);
  const aiTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [aiHistory, setAiHistory] = useState<Array<{ id: string; prompt: string; url: string; time: string }>>([]);
  const [aiTab, setAiTab] = useState<'skills' | 'history'>('skills');
  const [aiWebRef, setAiWebRef] = useState(false);
  const [caseAiQuery, setCaseAiQuery] = useState('');

  useEffect(() => {
    setDrawerClosed(false);
  }, [rail]);

  useEffect(() => {
    if (!aiRefImage) return;
    setDrawerClosed(false);
    setAiTab('skills');
    setAiRefImgName(aiRefImage.name);
    setAiRefImgUrl(aiRefImage.url);
    window.setTimeout(() => {
      aiTextareaRef.current?.focus();
    }, 60);
  }, [aiRefImage?.tick]);

  // F.1: Auto-scroll selected layer row into view when Layers panel is active
  useEffect(() => {
    if (rail !== 'layers') return;
    const targetId = project.selectedEffectLayerId
      ? `layer-fx-${project.selectedEffectLayerId}`
      : project.selectedId
      ? `layer-obj-${project.selectedId}`
      : null;
    if (!targetId) return;
    const t = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-layer-row="${targetId}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
    return () => window.clearTimeout(t);
  }, [rail, project.selectedId, project.selectedEffectLayerId]);

  const [textCatFilter, setTextCatFilter] = useState<'全部' | TextPreset['category']>('全部');
  const [assetSearch, setAssetSearch] = useState('');
  const [aiPromptText, setAiPromptText] = useState('');
  const [aiStyleIdx, setAiStyleIdx] = useState(0);
  const [aiBusy, setAiBusy] = useState(false);

  // Unused texture recommendation state retained minimal for prop compatibility
  const [texLoading] = useState(false);
  void texLoading;
  void onApplyRecommendedEffect;

  // Mini-app parameter states & App Center (Screenshot 4) states
  const [appSearch, setAppSearch] = useState('');
  const [appCat, setAppCat] = useState<'all' | 'scenario' | 'efficiency'>('all');
  const [appProcBusy, setAppProcBusy] = useState(false);
  const [recentAppIds, setRecentAppIds] = useState<string[]>([
    'lenticular',
    'lightbox',
    'quicksand',
    'nest',
    'code',
    'grid',
  ]);
  const [gridRows, setGridRows] = useState(2);
  const [gridCols, setGridCols] = useState(2);
  const [gridGap, setGridGap] = useState(14);
  const [ringCount, setRingCount] = useState(6);
  const [ringRadius, setRingRadius] = useState(86);
  const [codeValue, setCodeValue] = useState('LONGER-STUDIO-2026');
  const [codeType, setCodeType] = useState<'qr' | 'barcode'>('qr');
  const [brailleInput, setBrailleInput] = useState('longer');

  const craft = CRAFT_CASES.find((c) => c.id === project.recId) ?? null;
  const currentMaterial = MATERIALS[project.mat] ?? MATERIALS[0];
  const craftInkCompat = checkCraftInkCompatibility(craft?.id ?? project.activeCraftMode, device);

  const recordRecentApp = (id: string) => {
    setRecentAppIds((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 6));
  };

  const openAiWithCraftPrompt = (craftId: string) => {
    const promptMap: Record<string, string> = {
      oilpaint: '立体厚涂油画日落云海，油彩肌理与配套灰度高度图',
      enamel: '仿玻璃珐琅彩窗图案，透明玻璃分格黑线与宝石蓝金橙透彩渐变',
      embroidery: '无底刺绣花卉纹章，透明背景，立体丝线缎面绣针脚质感',
      woodgrain: '仿真胡桃木纹直纹肌理，自然原木导管质感与立体年轮',
      stonegrain: '仿真爵士白大理石脉纹，天然矿物裂纹与微凸石材肌理',
      quicksand: '二次元动漫角色立绘，清晰前景主体与柔和梦幻星空背景，适合流沙画前后景拆分',
      lightbox: '日系插画风夜景街道与温暖橱窗灯光，清晰线条轮廓与丰富光影色彩，适合灯光画',
    };
    setAiTab('skills');
    if (promptMap[craftId]) setAiPromptText(promptMap[craftId]);
    setRail('ai');
    setDrawerClosed(false);
    onToast('已跳转到「图像AI」，可直接点击发送生成图案');
  };

  const openAppCenterTool = (toolId: string) => {
    recordRecentApp(toolId);
    if (toolId.startsWith('plugin:')) {
      const pid = toolId.slice('plugin:'.length);
      if (pid === 'lent') {
        onOpenLenticular();
      } else {
        onOpenCraftPlugin?.(pid);
      }
      return;
    }
    if (toolId === 'lenticular') {
      onOpenLenticular();
      return;
    }
    setRail('apps');
    setDrawerClosed(false);
    setActiveAppTool(toolId);
  };

  const craftImg = (id: string) =>
    customImages[id] || CRAFT_CASES.find((c) => c.id === id)?.image || '';

  const handleUploadLocalImages = (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      onToast('请选择 PNG / JPG / WebP 等常见图片文件');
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
        onToast('读取本地图片失败，请重新选择');
        return;
      }
      if (onImportArtworks) {
        onImportArtworks(valid);
      } else if (valid[0]) {
        onReplaceArtwork(valid[0].url, valid[0].name);
      }
    });
  };

  const handleGenerateAiArt = (promptOverride?: string) => {
    const text = (promptOverride ?? aiPromptText).trim();
    if (!text) return onToast('请输入创作想法或点击上方模板');
    setAiBusy(true);
    setTimeout(() => {
      let match: { name: string; url: string; depthUrl?: string };
      if (/刺绣|绣花|徽章绣|无底绣/.test(text)) {
        const url = generateEmbroideryCutoutUrl(Date.now() % 97);
        match = { name: '无底仿刺绣图', url };
      } else if (/珐琅|玻璃|彩窗/.test(text)) {
        match = { name: '仿玻璃珐琅彩窗图', url: GENERATED_IMAGES.enamel };
      } else if (/油画|厚涂|印象派/.test(text)) {
        const pack = generateOilPaintingPack(Date.now() % 97);
        match = { name: '立体厚涂油画', url: pack.colorUrl, depthUrl: pack.depthUrl };
      } else {
        match =
          /荧光|霓虹|潮玩/.test(text)
            ? { name: '霓虹荧光徽章', url: GENERATED_IMAGES.fluo }
            : /夜光|鹿|夜|星/.test(text)
            ? { name: '星宿夜光插画', url: GENERATED_IMAGES.glow }
            : /烫金|徽章|金|纹/.test(text)
            ? { name: '复古烫金纹章', url: GENERATED_IMAGES.foil }
            : /浮雕|山/.test(text)
            ? { name: '立体浮雕画', url: GENERATED_IMAGES.relief }
            : /宝石|胸针|水晶/.test(text)
            ? { name: '水晶宝石胸针', url: GENERATED_IMAGES.gem }
            : /螺钿|贝|莲/.test(text)
            ? { name: '螺钿流光扇面', url: GENERATED_IMAGES.nacre }
            : SAMPLE_ART_GALLERY[(aiStyleIdx + text.length) % SAMPLE_ART_GALLERY.length];
      }
      setAiBusy(false);
      setAiPromptText('');
      setAiRefImgName(null);
      setAiRefImgUrl(null);
      onClearAiRefImage?.();
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setAiHistory((prev) => [
        { id: `aih-${Date.now()}`, prompt: text, url: match.url, time },
        ...prev.slice(0, 11),
      ]);
      onReplaceArtwork(match.url, `AI · ${match.name}`);
      if (match.depthUrl) {
        const isTex = /木纹|石纹/.test(text);
        onUpdateProject((p) => ({
          ...p,
          aiTextureGenerated: true,
          pp: {
            ...p.pp,
            printMode: isTex ? 'texture' : 'relief',
            reliefHeight: Math.max(0.8, p.pp.reliefHeight),
          },
          im: {
            ...p.im,
            dp: {
              ...p.im.dp,
              gen: 2,
              src: 1,
              customMapUrl: match.depthUrl,
              customMapName: `${match.name}高度图`,
              th: Math.max(0.8, p.pp.reliefHeight),
            },
          },
        }));
      } else if (/刺绣|绣花|徽章绣|无底绣/.test(text)) {
        onUpdateProject((p) => ({
          ...p,
          aiTextureGenerated: true,
          pp: { ...p.pp, printMode: 'texture', whitePasses: Math.max(4, p.pp.whitePasses) },
        }));
      }
      onToast(`已生成「${match.name}」并载入画布`);
    }, 650);
  };

  const isManualStep = (s: StepId): boolean =>
    s === 'lent_face' || s === 'film_peel' || s === 'verify' || s === 'after';

  const confirmManualStepAndAdvance = (s: StepId) => {
    if (!craft) return;
    const isLast = project.step >= craft.steps.length - 1;
    onUpdateProject((p) => {
      const nextReconfirm = { ...(p.reconfirmSteps ?? {}) };
      delete nextReconfirm[s];
      return {
        ...p,
        lentFaceConfirmed: s === 'lent_face' ? true : p.lentFaceConfirmed,
        filmPeelDone: s === 'film_peel' ? true : p.filmPeelDone,
        manualConfirmed: { ...(p.manualConfirmed ?? {}), [s]: true },
        done: { ...p.done, [s]: true },
        reconfirmSteps: nextReconfirm,
        step: isLast ? p.step : Math.min(craft.steps.length - 1, p.step + 1),
      };
    });
    if (isLast) {
      onToast('本工艺全部步骤已完成');
    }
  };

  const stepSummary = (s: StepId): string => {
    const hasMarkedZone = project.layers.some(
      (l) =>
        l.vis &&
        (l.seeds.length > 0 ||
          l.dots.length > 0 ||
          (l.rects?.length ?? 0) > 0 ||
          (l.lassos?.length ?? 0) > 0 ||
          !!l.channelMapUrl)
    );
    if (s === 'lent_face') {
      return project.lentFaceConfirmed || project.manualConfirmed?.lent_face
        ? '光滑面朝上已确认'
        : '待确认正反面';
    }
    if (s === 'place') {
      const scanLabel = project.scanned
        ? '已扫描定位'
        : project.scanSkipped
        ? '已跳过扫描（标准原点）'
        : '待扫描定位';
      return `${MATERIALS[project.mat].name} · ${scanLabel}`;
    }
    if (s === 'image') {
      const img = project.objects.find((o) => o.visible && o.kind === 'image');
      if (!img) return '待导入原图';
      if (craft?.id === 'crystal') {
        return project.im.smartCutout ? `已抠图透明底 · ${img.name}` : `已导入 · 待自动抠图`;
      }
      return `已导入 · ${img.name}`;
    }
    if (s === 'ai_art') {
      const img = project.objects.find((o) => o.visible && o.kind === 'image');
      if (!img) return '待 AI 生成或导入原图';
      if (craft?.id === 'embroidery') {
        return project.im.smartCutout ? `已生成并抠图去底 · ${img.name}` : `已生成原图 · 待自动抠图`;
      }
      return `已就绪 · ${img.name}`;
    }
    if (s === 'zone') {
      if (!hasMarkedZone) return craft?.id === 'foil' ? '待框选烫印区域' : '待框选荧光区域';
      if (craft?.id === 'foil') {
        return `已框选 ${project.layers.filter((l) => l.vis).length} 区 · ${project.foilType ?? '烫金'}`;
      }
      return `已标定 ${project.layers.filter((l) => l.vis).length} 个荧光区域`;
    }
    if (s === 'lineart') {
      return project.im.line.on || project.manualConfirmed?.lineart ? '线稿已提取确认' : '待提取并确认线稿';
    }
    if (s === 'depth_gen') {
      return project.im.dp.gen === 2
        ? `深度图已生成 · ${project.pp.reliefHeight.toFixed(1)}mm`
        : '待生成深度图';
    }
    if (s === 'split_assets') {
      if (craft?.id === 'nacre') {
        if (project.nacreQualityOk === false) return '原图质量未达标，需重做';
        return project.nacreSplitReady ? '底色图 + 螺钿灰度图已校验' : '待生成双图并校验';
      }
      if (craft?.id === 'gem') {
        if (project.gemQualityOk === false) return '圆弧灰度图未达标，需重做';
        return project.im.dp.gen === 2 ? '白彩底图 + 圆弧灰度图已校验' : '待生成底图与圆弧灰度图';
      }
      return '辅助图已拆分';
    }
    if (s === 'generator') {
      if (craft?.id === 'gem') {
        return project.im.dp.gen === 2 && project.gemQualityOk !== false
          ? '三工序仿宝石套图已导出到画布'
          : '待打开仿宝石画生成器';
      }
      if (craft?.id === 'lightbox') {
        return project.lightboxLineartReady ? '关灯/开灯两态已拆分' : '待打开灯光画编辑器';
      }
      if (craft?.id === 'quicksand') {
        return project.quicksandFgReady ? '前景抠图 + 后景镜像已生成' : '待打开流沙画编辑器';
      }
      return '生成器已完成';
    }
    if (s === 'effect') {
      if (craft?.id === 'fluo') {
        if (!craftInkCompat.compatible) return `设备缺「${craftInkCompat.missingInks[0] ?? '荧光墨水'}」`;
        return `荧光专色 · ${project.fluoColor ?? '荧光红'}`;
      }
      if (craft?.id === 'glow') {
        if (!craftInkCompat.compatible) return `设备缺「${craftInkCompat.missingInks[0] ?? '夜光墨水'}」`;
        return '整图夜光发光区已确认';
      }
      if (craft?.id === 'nacre') {
        if (!craftInkCompat.compatible) return `设备缺「${craftInkCompat.missingInks[0] ?? '烫金光油'}」`;
        return '烫金光油模式已配置';
      }
      if (craft?.id === 'gem') {
        return `弧面高度 ${project.pp.reliefHeight.toFixed(2)}mm · 内缩 ${project.pp.inset.toFixed(2)}mm`;
      }
      if (craft?.id === 'enamel') {
        return `浮雕骨架 · 厚度 ${project.pp.reliefHeight.toFixed(1)}mm`;
      }
      if (craft?.id === 'embroidery') {
        const ep = project.embroideryParams;
        return `刺绣 ${ep?.layers ?? 5} 层 · 线宽 ${ep?.width ?? 0.35}mm`;
      }
      if (craft?.id === 'lightbox') {
        return `显示：${project.lightboxLit === false ? '关灯态' : '开灯态'} · ${project.lightboxSizePreset ?? 'A4'}`;
      }
      if (craft?.id === 'quicksand') {
        return '前后景纯平面打印已配置';
      }
      if (craft?.id === 'crystal') {
        return `光油厚度 ${project.crystalParams?.varnishThickness ?? 3} 层`;
      }
      return project.pp.printMode === 'texture'
        ? `纹理 · ${project.pp.reliefHeight.toFixed(1)}mm`
        : project.pp.printMode === 'relief'
        ? `浮雕 · ${project.pp.reliefHeight.toFixed(1)}mm`
        : '平面参数已配置';
    }
    if (s === 'raster') {
      const sub = project.lentReliefEnabled ? ' · 含浮雕光栅' : '';
      return `${project.rz.frames.length} 帧 · ${project.rz.gen === 2 ? '已生成复合图' : '待生成复合图'}${sub}`;
    }
    if (s === 'preview') return project.lentPreviewOk ? '软打样与 3D 已确认' : '待预览确认';
    if (s === 'film_peel') {
      return project.filmPeelDone || project.manualConfirmed?.film_peel
        ? '已完成 29℃ 冷裱并慢撕废膜'
        : '待手工冷裱与慢撕废膜';
    }
    if (s === 'second_print') {
      if (craft?.id === 'lightbox') return '切换另一态 · 第 2 遍打印';
      if (craft?.id === 'quicksand') return '后景全图镜像 · 第 2 遍打印';
      return '放回二次对位 · 第 2 遍罩印彩色';
    }
    if (s === 'nacre_gloss') {
      return project.pp.inkMode.includes('v') ? '已启用表层镜面保护光油' : '已跳过保护光油';
    }
    if (s === 'verify') {
      return project.manualConfirmed?.verify ? '成品验效已确认' : '待验效确认';
    }
    if (s === 'after') {
      return project.manualConfirmed?.after ? '后道手工已确认' : '待手工完成';
    }
    return '';
  };

  const getStepTitle = (s: StepId): string => {
    if (craft?.stepLabels?.[s]) return craft.stepLabels[s]!;
    return STEP_META[s][0];
  };

  const formatEffectDisplayName = (l: EffectLayer) => {
    if (l.fx === '烫金') {
      const opts = EFFECTS_META['烫金'].params[0]?.options ?? ['烫金', '烫银', '玫瑰金'];
      return opts[l.params['烫印效果'] ?? l.params['箔膜材质'] ?? 0] ?? '烫金';
    }
    if (l.fx === '荧光') {
      const opts = EFFECTS_META['荧光'].params[0]?.options ?? ['荧光红', '荧光橙'];
      const col = opts[l.params['荧光颜色'] ?? l.params['荧光色系'] ?? 0];
      return col ? `荧光 · ${col}` : '荧光';
    }
    if (l.fx === '夜光') {
      const opts = EFFECTS_META['夜光'].params[0]?.options ?? [];
      const col = opts[l.params['发光色系'] ?? 0];
      return col ? `夜光 · ${col}` : '夜光';
    }
    if (l.fx === '仿珐琅') {
      return '仿玻璃珐琅';
    }
    return l.fx;
  };

  const insertTextPreset = (preset: TextPreset) => {
    onAddObject({
      id: `tx-${Date.now()}`,
      name: preset.label,
      kind: 'text',
      x: 112,
      y: 230,
      w: 196,
      h: Math.max(40, Math.round(preset.fontSize * 1.7)),
      rotation: 0,
      opacity: 100,
      visible: true,
      locked: false,
      lockAspect: false,
      process: project.dev,
      text: preset.text,
      fontSize: preset.fontSize,
      fontFamily: preset.fontFamily,
      fontWeight: preset.fontWeight,
      fontItalic: !!preset.fontItalic,
      fill: preset.fill,
      letterSpacing: preset.letterSpacing,
      lineHeight: 1.15,
      arc: preset.arc ?? 0,
      strokeEnabled: !!preset.strokeEnabled,
      strokeColor: preset.strokeColor ?? '#ffffff',
      strokeWidth: preset.strokeWidth ?? 1,
    });
    setCanvasTool('select');
    onToast(`已插入样式文字「${preset.label}」`);
  };


  return (
    <div className="flex shrink-0 min-h-0">
      {/* Narrow Tool Rail (Merged Shape+Pen flyout & Text Drawer) */}
      <nav className="w-[58px] shrink-0 bg-[var(--sf)] border-r border-[var(--bd)] py-2 flex flex-col items-center gap-0.5 select-none relative z-30">
        {/* Select */}
        <button
          type="button"
          onClick={() => {
            setShapeMenuOpen(false);
            setCanvasTool('select');
          }}
          className={`w-[46px] py-1.5 rounded-lg flex flex-col items-center gap-1 text-[10.5px] transition-colors cursor-pointer ${
            canvasTool === 'select' && rail !== 'text'
              ? 'bg-[var(--hv)] text-[var(--t1)] font-medium'
              : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
          }`}
        >
          <MousePointer2 size={16} strokeWidth={1.75} />
          <span>选择</span>
        </button>

        {/* Text Tool — opens rich Text Presets Drawer */}
        <button
          type="button"
          onClick={() => {
            setShapeMenuOpen(false);
            setRail('text');
            setCanvasTool('select');
          }}
          className={`w-[46px] py-1.5 rounded-lg flex flex-col items-center gap-1 text-[10.5px] transition-colors cursor-pointer ${
            rail === 'text' || canvasTool === 'text'
              ? 'bg-[var(--hv)] text-[var(--t1)] font-medium'
              : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
          }`}
        >
          <Type size={16} strokeWidth={1.75} />
          <span>文字</span>
        </button>

        {/* Merged Shape & Pen Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShapeMenuOpen((v) => !v)}
            className={`w-[46px] py-1.5 rounded-lg flex flex-col items-center gap-1 text-[10.5px] transition-colors relative cursor-pointer ${
              canvasTool === 'shape' || canvasTool === 'pen' || shapeMenuOpen
                ? 'bg-[var(--hv)] text-[var(--t1)] font-medium'
                : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
            }`}
          >
            {canvasTool === 'pen' ? (
              <PenTool size={16} strokeWidth={1.75} />
            ) : activeShapeType === 'circle' ? (
              <Circle size={16} strokeWidth={1.75} />
            ) : activeShapeType === 'polygon' ? (
              <Triangle size={16} strokeWidth={1.75} />
            ) : activeShapeType === 'star' ? (
              <Star size={16} strokeWidth={1.75} />
            ) : (
              <Square size={16} strokeWidth={1.75} />
            )}
            <span>{canvasTool === 'pen' ? '钢笔' : '形状'}</span>
            <ChevronRight
              size={9}
              className="absolute right-1 top-1.5 text-[var(--t3)]"
            />
          </button>

          {shapeMenuOpen && (
            <div className="absolute left-[54px] top-0 w-[156px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl p-1.5 flex flex-col gap-0.5 z-50">
              {([
                { id: 'rect' as ShapeKind, label: '矩形', key: 'R', icon: <Square size={14} /> },
                { id: 'circle' as ShapeKind, label: '椭圆', key: 'O', icon: <Circle size={14} /> },
                { id: 'polygon' as ShapeKind, label: '多边形', key: '', icon: <Triangle size={14} /> },
                { id: 'star' as ShapeKind, label: '星形', key: '', icon: <Star size={14} /> },
              ]).map((item) => {
                const active = canvasTool === 'shape' && activeShapeType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveShapeType(item.id);
                      setCanvasTool('shape');
                      setShapeMenuOpen(false);
                      onToast(`已选择「${item.label}」工具：点击画布放置图形`);
                    }}
                    className={`h-8 px-2.5 rounded-lg flex items-center justify-between text-[12px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                        : 'text-[var(--t1)] hover:bg-[var(--hv)]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.key && (
                      <span className="px-1.5 py-0.5 rounded border border-[var(--bd2)] text-[10px] font-mono-num text-[var(--t3)]">
                        {item.key}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="h-px bg-[var(--bd)] my-1" />

              <button
                type="button"
                onClick={() => {
                  setCanvasTool('pen');
                  setShapeMenuOpen(false);
                  onToast('钢笔工具已激活：在画布点击放置矢量锚点');
                }}
                className={`h-8 px-2.5 rounded-lg flex items-center justify-between text-[12px] cursor-pointer transition-colors ${
                  canvasTool === 'pen'
                    ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                    : 'text-[var(--t1)] hover:bg-[var(--hv)]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <PenTool size={14} />
                  <span>钢笔工具</span>
                </span>
                <span className="px-1.5 py-0.5 rounded border border-[var(--bd2)] text-[10px] font-mono-num text-[var(--t3)]">
                  P
                </span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setShapeMenuOpen(false);
            setRail('up');
          }}
          className={`relative w-[46px] py-1.5 rounded-lg flex flex-col items-center gap-1 text-[10.5px] transition-colors cursor-pointer ${
            rail === 'up'
              ? 'bg-[var(--hv)] text-[var(--t1)] font-medium'
              : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
          }`}
        >
          <ImageIcon size={16} strokeWidth={1.75} />
          <span>图片</span>
        </button>

        <div className="w-8 h-[1px] bg-[var(--bd)] my-1" />

        {/* Drawer Panels: 图层 / 素材 / 应用工具箱 / AI */}
        {([
          ['layers', '图层', <Layers size={16} strokeWidth={1.75} />],
          ['assets', '素材', <Sparkles size={16} strokeWidth={1.75} />],
          ['apps', '应用', <LayoutGrid size={16} strokeWidth={1.75} />],
          ['ai', 'AI', <Sparkles size={16} strokeWidth={1.75} className="text-[var(--ac)]" />],
        ] as const).map(([tab, label, icon]) => (
          <button
            key={tab}
            type="button"
            data-coach-target={
              tab === 'layers'
                ? 'layers-tab'
                : tab === 'apps'
                ? 'apps-tab'
                : tab === 'ai'
                ? 'ai-tab'
                : undefined
            }
            onClick={() => {
              setShapeMenuOpen(false);
              setDrawerClosed(false);
              setRail(tab);
            }}
            className={`w-[46px] py-1.5 rounded-lg flex flex-col items-center gap-1 text-[10.5px] transition-colors relative cursor-pointer ${
              !drawerClosed && rail === tab
                ? 'bg-[var(--hv)] text-[var(--t1)] font-medium'
                : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
            }`}
          >
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* Expandable Left Drawer */}
      {!drawerClosed && (
      <aside
        className={`${
          rail === 'ai'
            ? 'w-[308px]'
            : rail === 'apps'
            ? 'w-[288px]'
            : 'w-[258px]'
        } shrink-0 bg-[var(--sf)] border-r border-[var(--bd)] flex flex-col min-h-0`}
      >
        {/* DEDICATED TEXT TOOL DRAWER (Reference Screenshot 3) */}
        {rail === 'text' && (
          <>
            <div className="px-3.5 pt-3 pb-2 border-b border-[var(--bd)] flex items-center justify-between">
              <span className="font-semibold text-[13px]">文本</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onAddObject({
                      id: `tx-${Date.now()}`,
                      name: '大标题',
                      kind: 'text',
                      x: 112,
                      y: 220,
                      w: 196,
                      h: 46,
                      rotation: 0,
                      opacity: 100,
                      visible: true,
                      locked: false,
                      process: project.dev,
                      text: '标题文字',
                      fontSize: 28,
                      fontFamily: 'Plus Jakarta Sans',
                      fontWeight: 700,
                      fill: '#141923',
                      letterSpacing: 1,
                      lineHeight: 1.1,
                      arc: 0,
                    });
                    onToast('已添加标题');
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[var(--sub)] hover:bg-[var(--hv)] flex items-center justify-center gap-1.5 text-[12px] font-semibold text-[var(--t1)] cursor-pointer transition-colors"
                >
                  <Heading size={14} />
                  <span>标题</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddObject({
                      id: `tx-${Date.now()}`,
                      name: '正文段落',
                      kind: 'text',
                      x: 112,
                      y: 274,
                      w: 196,
                      h: 32,
                      rotation: 0,
                      opacity: 100,
                      visible: true,
                      locked: false,
                      process: project.dev,
                      text: '双击编辑正文',
                      fontSize: 15,
                      fontFamily: 'Plus Jakarta Sans',
                      fontWeight: 400,
                      fill: '#374151',
                      letterSpacing: 0,
                      lineHeight: 1.35,
                      arc: 0,
                    });
                    onToast('已添加正文');
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[var(--sub)] hover:bg-[var(--hv)] flex items-center justify-center gap-1.5 text-[12px] font-medium text-[var(--t2)] hover:text-[var(--t1)] cursor-pointer transition-colors"
                >
                  <AlignLeft size={14} />
                  <span>正文</span>
                </button>
              </div>

              {/* Category Filter Chips */}
              <div className="flex flex-wrap gap-1">
                {(['全部', '复古', '标语', '优雅', '徽章', '国风'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTextCatFilter(cat)}
                    className={`h-6 px-2 rounded-md text-[11px] font-medium cursor-pointer ${
                      textCatFilter === cat
                        ? 'bg-[var(--inv)] text-[var(--ink)]'
                        : 'bg-[var(--sub)] text-[var(--t2)] hover:text-[var(--t1)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Styled Text Preset Gallery */}
              {(['复古', '标语', '优雅', '徽章', '国风'] as const)
                .filter((cat) => textCatFilter === '全部' || textCatFilter === cat)
                .map((cat) => {
                  const items = TEXT_PRESETS.filter((p) => p.category === cat);
                  return (
                    <div key={cat} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[var(--t2)]">{cat}</span>
                        <span className="text-[var(--t3)]">{items.length} 款</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {items.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => insertTextPreset(preset)}
                            className="group rounded-xl border border-[var(--bd)] hover:border-[var(--ac)] overflow-hidden text-left transition-all cursor-pointer"
                          >
                            <div
                              className="h-[62px] px-2 flex items-center justify-center overflow-hidden"
                              style={{ background: preset.previewBg }}
                            >
                              <span
                                className="truncate max-w-full text-center leading-tight"
                                style={{
                                  fontFamily: preset.fontFamily,
                                  fontWeight: preset.fontWeight,
                                  fontStyle: preset.fontItalic ? 'italic' : 'normal',
                                  letterSpacing: `${Math.min(2, preset.letterSpacing * 0.5)}px`,
                                  color: preset.fill,
                                  fontSize: `${Math.min(16, Math.max(11, Math.round(preset.fontSize * 0.62)))}px`,
                                  WebkitTextStroke: preset.strokeEnabled
                                    ? `0.5px ${preset.strokeColor ?? '#fff'}`
                                    : undefined,
                                }}
                              >
                                {preset.text}
                              </span>
                            </div>
                            <div className="px-2 py-1 bg-[var(--sf)] text-[10.5px] text-[var(--t2)] group-hover:text-[var(--ac)] truncate">
                              {preset.label}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          </>
        )}


        {/* UNIFIED LAYERS PANEL (B.2/B.3 selection zones only + F.1 auto-scroll sync) */}
        {rail === 'layers' && (() => {
          const primaryImg =
            project.objects.find((o) => o.kind === 'image' && !o.imageUrl) ??
            project.objects.find((o) => o.kind === 'image') ??
            null;
          const reversedObjects = [...project.objects].reverse();
          const reversedEffects = [...project.layers].reverse();
          const isFlatPrintMode = (project.pp.printMode ?? 'flat') === 'flat';
          const craftSupportsZones =
            isFlatPrintMode &&
            (selMode || (project.pp.inkConfigMode === 'spot' && project.layers.length > 0));
          const hasAutoGroup = !!primaryImg && craftSupportsZones;
          const availableSpotInks = getAvailableSpotInks(device, project.activeCraftMode);

          const hasMultiProcess = (project.processSteps?.length ?? 1) > 1;
          const renderProcessBadge = (proc: 'e' | 'r') =>
            hasMultiProcess ? (
              <span
                title={proc === 'e' ? '工序 · UV 打印' : '工序 · 激光切割'}
                className={`w-2 h-2 rounded-[2px] shrink-0 ${
                  proc === 'r' ? 'bg-[var(--lz)]' : 'bg-[var(--uv)]'
                }`}
              />
            ) : null;

          const renderKindIcon = (obj: CanvasObject) => {
            if (obj.kind === 'text') return <Type size={14} strokeWidth={1.7} className="text-[var(--t2)] shrink-0" />;
            if (obj.kind === 'image') return <ImageIcon size={14} strokeWidth={1.7} className="text-[var(--t2)] shrink-0" />;
            if (obj.kind === 'barcode' || obj.kind === 'braille') {
              return <QrCode size={14} strokeWidth={1.7} className="text-[var(--t2)] shrink-0" />;
            }
            if (obj.shapeType === 'circle') {
              return <Circle size={14} strokeWidth={1.7} className="text-[var(--t2)] shrink-0" />;
            }
            if (obj.shapeType === 'star') {
              return <Star size={14} strokeWidth={1.7} className="text-[var(--t2)] shrink-0" />;
            }
            return <Square size={14} strokeWidth={1.7} className="text-[var(--t2)] shrink-0" />;
          };

          const renderEffectLayerRow = (l: EffectLayer, origIndex: number, revIndex: number) => {
            const isSelectedFx =
              project.selectedEffectLayerId === l.id ||
              (selMode && project.activeLayerId === l.id && project.selectedEffectLayerId == null);
            const displayName = l.name || `Ink ${origIndex + 1}`;
            const curSpot = getLayerSpotInk(l);
            const spotMeta = SPOT_INK_META[curSpot];
            const spotOptions = availableSpotInks.includes(curSpot)
              ? availableSpotInks
              : [...availableSpotInks, curSpot];
            const passes = Math.max(1, Math.min(5, Math.round(l.params['层数'] ?? 1)));
            const swatch = spotMeta.color;
            const isDragTarget = dragOverLayerId === l.id && dragLayerId !== l.id;
            const canMoveUp = revIndex > 0;
            const canMoveDown = revIndex < reversedEffects.length - 1;

            const handleSpotInkChange = (nextInk: SpotInkChannel) => {
              onUpdateLayer(l.id, (prev) => {
                const nextParams = { ...prev.params };
                let nextFx: EffectKind = prev.fx;
                if (nextInk === 'fluo_red') {
                  nextFx = '荧光';
                  nextParams['荧光颜色'] = 0;
                } else if (nextInk === 'fluo_orange') {
                  nextFx = '荧光';
                  nextParams['荧光颜色'] = 1;
                } else if (nextInk === 'glow') {
                  nextFx = '夜光';
                } else if (nextInk === 'foil') {
                  nextFx = '烫金';
                } else if (nextInk === 'varnish') {
                  nextFx = '镜面';
                }
                return { ...prev, spotInk: nextInk, fx: nextFx, params: nextParams };
              });
              if (nextInk === 'fluo_red') {
                onUpdateProject((p) => ({ ...p, fluoColor: '荧光红' }));
              } else if (nextInk === 'fluo_orange') {
                onUpdateProject((p) => ({ ...p, fluoColor: '荧光橙' }));
              }
            };

            const dragHandlers = {
              draggable: true,
              onDragStart: (e: React.DragEvent) => {
                setDragLayerId(l.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(l.id));
              },
              onDragOver: (e: React.DragEvent) => {
                if (dragLayerId === null || dragLayerId === l.id) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverLayerId !== l.id) setDragOverLayerId(l.id);
              },
              onDragLeave: () => {
                if (dragOverLayerId === l.id) setDragOverLayerId(null);
              },
              onDrop: (e: React.DragEvent) => {
                e.preventDefault();
                if (dragLayerId !== null && dragLayerId !== l.id) {
                  onReorderEffectLayer?.(dragLayerId, l.id);
                }
                setDragLayerId(null);
                setDragOverLayerId(null);
              },
              onDragEnd: () => {
                setDragLayerId(null);
                setDragOverLayerId(null);
              },
            };

            if (isSelectedFx) {
              return (
                <div
                  key={`fx-${l.id}`}
                  data-layer-row={`layer-fx-${l.id}`}
                  {...dragHandlers}
                  onClick={() => onSelectEffectLayer(l.id)}
                  className={`ml-6 mr-1 my-1 rounded-xl border bg-[var(--sub)]/75 p-2.5 flex flex-col gap-2 cursor-pointer transition-all ${
                    isDragTarget
                      ? 'border-emerald-500 ring-2 ring-emerald-500/25'
                      : 'border-[var(--bd2)]'
                  }`}
                >
                  {/* Card Header: Drag Grip + Dot + Name + Up/Down + Copy / Eye / Delete */}
                  <div className="flex items-center gap-1">
                    <span
                      title="拖动调整叠加打印顺序"
                      className="text-[var(--t3)] hover:text-[var(--t1)] cursor-grab active:cursor-grabbing shrink-0"
                    >
                      <GripVertical size={13} />
                    </span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/15"
                      style={{ background: swatch }}
                    />
                    {renamingLayerId === l.id ? (
                      <input
                        type="text"
                        value={renameLayerVal}
                        onChange={(e) => setRenameLayerVal(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        onBlur={() => {
                          const nextName = renameLayerVal.trim();
                          if (nextName) {
                            onUpdateLayer(l.id, (prev) => ({ ...prev, name: nextName }));
                          }
                          setRenamingLayerId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const nextName = renameLayerVal.trim();
                            if (nextName) {
                              onUpdateLayer(l.id, (prev) => ({ ...prev, name: nextName }));
                            }
                            setRenamingLayerId(null);
                          } else if (e.key === 'Escape') {
                            setRenamingLayerId(null);
                          }
                        }}
                        autoFocus
                        className="flex-1 min-w-0 h-5 px-1 rounded border border-[var(--ac)] bg-[var(--sf)] text-[11.5px] outline-none"
                      />
                    ) : (
                      <span
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setRenamingLayerId(l.id);
                          setRenameLayerVal(displayName);
                        }}
                        title="双击重命名"
                        className={`flex-1 min-w-0 text-[12px] font-semibold text-[var(--t1)] truncate ${
                          !l.vis ? 'opacity-45 line-through' : ''
                        }`}
                      >
                        {displayName}
                      </span>
                    )}

                    <div className="flex items-center gap-0.5 shrink-0">
                      {reversedEffects.length > 1 && onMoveEffectLayer && (
                        <>
                          <button
                            type="button"
                            title="上移叠加层（更后打印/覆盖在上）"
                            disabled={!canMoveUp}
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveEffectLayer(l.id, 'up');
                            }}
                            className="w-4.5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowUp size={11} />
                          </button>
                          <button
                            type="button"
                            title="下移叠加层（更先打印/位于底层）"
                            disabled={!canMoveDown}
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveEffectLayer(l.id, 'down');
                            }}
                            className="w-4.5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowDown size={11} />
                          </button>
                        </>
                      )}
                      {onDuplicateLayer && (
                        <button
                          type="button"
                          title="复制墨层"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateLayer(l.id);
                          }}
                          className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                        >
                          <Copy size={11.5} />
                        </button>
                      )}
                      <button
                        type="button"
                        title={l.vis ? '隐藏' : '显示'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateLayer(l.id, (prev) => ({ ...prev, vis: !prev.vis }));
                        }}
                        className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                      >
                        {l.vis ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                      <button
                        type="button"
                        title="删除墨层"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveLayer(l.id);
                        }}
                        className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={11.5} />
                      </button>
                    </div>
                  </div>

                  {/* Row 1: 墨层（白墨 / CMYK / 光油 / 荧光红等 — 绝不出现哑光/镜面光油，质感在参数表设置！） */}
                  <div
                    className="flex items-center justify-between gap-2 pt-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[11.5px] text-[var(--t2)] shrink-0">墨层</span>
                    <select
                      value={curSpot}
                      onChange={(e) => handleSpotInkChange(e.target.value as SpotInkChannel)}
                      className="h-6.5 px-2 rounded-md bg-[var(--sf)] border border-emerald-500/70 text-[11.5px] font-medium text-[var(--t1)] outline-none cursor-pointer"
                    >
                      {spotOptions.map((inkKey) => (
                        <option key={inkKey} value={inkKey}>
                          {SPOT_INK_META[inkKey].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Row 2: 层数 (passes stepper matching reference 层数 | 1) */}
                  <div
                    className="flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[11.5px] text-[var(--t2)] shrink-0">层数</span>
                    <div className="inline-flex items-center gap-1 rounded-md border border-[var(--bd)] bg-[var(--sf)] px-1 h-6">
                      <button
                        type="button"
                        disabled={passes <= 1}
                        onClick={() =>
                          onUpdateLayer(l.id, (prev) => ({
                            ...prev,
                            params: { ...prev.params, 层数: Math.max(1, passes - 1) },
                          }))
                        }
                        className="w-4 h-4 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] disabled:opacity-30 cursor-pointer"
                      >
                        <Minus size={10} />
                      </button>
                      <span className="w-4 text-center text-[11.5px] font-mono-num font-medium text-[var(--t1)]">
                        {passes}
                      </span>
                      <button
                        type="button"
                        disabled={passes >= 5}
                        onClick={() =>
                          onUpdateLayer(l.id, (prev) => ({
                            ...prev,
                            params: { ...prev.params, 层数: Math.min(5, passes + 1) },
                          }))
                        }
                        className="w-4 h-4 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] disabled:opacity-30 cursor-pointer"
                      >
                        <Plus size={10} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            // Collapsed inactive zone row (matches reference: "⋮⋮ Ink 1    CMYK: 1")
            return (
              <div
                key={`fx-${l.id}`}
                data-layer-row={`layer-fx-${l.id}`}
                {...dragHandlers}
                onClick={() => onSelectEffectLayer(l.id)}
                className={`group h-8 pl-6 pr-2.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-all ${
                  isDragTarget
                    ? 'bg-emerald-500/10 ring-1 ring-emerald-500'
                    : 'hover:bg-[var(--sub)] text-[var(--t1)]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <GripVertical
                    size={12}
                    className="text-[var(--t3)] opacity-55 group-hover:opacity-100 cursor-grab shrink-0"
                  />
                  <span
                    className="w-2 h-2 rounded-full shrink-0 ring-1 ring-black/15"
                    style={{ background: swatch }}
                  />
                  <span
                    className={`text-[12px] truncate ${
                      !l.vis ? 'opacity-45 line-through' : ''
                    }`}
                  >
                    {displayName}
                  </span>
                </div>

                <span className="text-[11px] text-[var(--t3)] font-mono-num shrink-0 group-hover:hidden">
                  {spotMeta.label}: {passes}
                </span>

                <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    title={l.vis ? '隐藏' : '显示'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateLayer(l.id, (prev) => ({ ...prev, vis: !prev.vis }));
                    }}
                    className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
                  >
                    {l.vis ? <Eye size={12} /> : <EyeOff size={12} />}
                  </button>
                  <button
                    type="button"
                    title="删除墨层"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveLayer(l.id);
                    }}
                    className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            );
          };

          const renderObjectRow = (obj: CanvasObject, hasNestedFx = false) => {
            const selSet = new Set(project.selectedIds ?? (project.selectedId ? [project.selectedId] : []));
            const selected = selSet.has(obj.id);
            return (
              <div
                key={obj.id}
                data-layer-row={`layer-obj-${obj.id}`}
                onClick={() => onSelectObject(obj.id)}
                className={`group h-8 pl-7 pr-2.5 rounded-lg flex items-center gap-2 cursor-pointer transition-colors ${
                  selected
                    ? 'bg-[var(--acs)] text-[var(--t1)] font-medium'
                    : 'hover:bg-[var(--sub)] text-[var(--t1)]'
                }`}
              >
                {hasNestedFx ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setGroupExpanded((v) => !v);
                    }}
                    className="-ml-4 w-4 h-4 grid place-items-center text-[var(--t3)] hover:text-[var(--t1)] shrink-0 cursor-pointer"
                  >
                    {groupExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  </button>
                ) : null}

                {renderKindIcon(obj)}

                <span
                  className={`flex-1 text-[12.5px] truncate ${
                    !obj.visible ? 'text-[var(--t3)]' : 'text-[var(--t1)]'
                  }`}
                >
                  {obj.name}
                </span>

                <div className="flex items-center gap-1 shrink-0 group-hover:hidden">
                  {!obj.visible && <Ban size={13} strokeWidth={1.7} className="text-[var(--t3)]" />}
                  {obj.locked && <Lock size={12} strokeWidth={1.7} className="text-[var(--t3)]" />}
                </div>

                <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    title={obj.visible ? '隐藏 / 跳过输出' : '恢复显示'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateObject(obj.id, { visible: !obj.visible }, true);
                    }}
                    className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
                  >
                    {obj.visible ? <Eye size={12} /> : <Ban size={12} />}
                  </button>
                  <button
                    type="button"
                    title={obj.locked ? '解锁' : '锁定'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateObject(obj.id, { locked: !obj.locked }, true);
                    }}
                    className="w-5 h-5 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
                  >
                    {obj.locked ? <Lock size={11} /> : <Unlock size={11} />}
                  </button>
                  <button
                    type="button"
                    title="删除"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteObject(obj.id);
                    }}
                    className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:text-[var(--warn)] cursor-pointer"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>

                {renderProcessBadge(obj.process)}
              </div>
            );
          };

          const objectCount = project.objects.length + (hasAutoGroup ? project.layers.length : 0);
          const allowedFxKinds = getEffectKindsForCraft(project.activeCraftMode);
          const activeInkCompat = checkCraftInkCompatibility(project.activeCraftMode, device);

          return (
            <>
              <div className="h-10 px-3 border-b border-[var(--bd)] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-semibold text-[13px] text-[var(--t1)]">图层</span>
                  <span className="text-[11px] text-[var(--t3)] font-mono-num">
                    · {objectCount}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    title="收起面板"
                    onClick={() => setDrawerClosed(true)}
                    className="w-6 h-6 rounded-md grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-2 px-1.5 flex flex-col gap-0.5">
                {reversedObjects.map((obj) => {
                  const isPrimary = primaryImg && obj.id === primaryImg.id;
                  const isGroupedPrimary = hasAutoGroup && isPrimary;
                  const lockedFxLabel = allowedFxKinds[0] ?? getProjectLockedEffectKind(project.activeCraftMode);
                  const inkMissing = !activeInkCompat.compatible;
                  return (
                    <React.Fragment key={obj.id}>
                      {renderObjectRow(obj, !!isGroupedPrimary)}
                      {isGroupedPrimary && groupExpanded && (
                                  <div className="flex flex-col gap-0.5">
                                    {reversedEffects.length > 1 && (
                                      <div className="pl-7 pr-2 pt-1 pb-0.5 text-[10px] text-[var(--t3)] flex items-center justify-between">
                                        <span>墨层叠加顺序（上盖下）</span>
                                        <span>可拖动排序</span>
                                      </div>
                                    )}
                                    {reversedEffects.map((l, revIdx) => {
                                      const origIdx = project.layers.findIndex((x) => x.id === l.id);
                                      return renderEffectLayerRow(l, origIdx >= 0 ? origIdx : 0, revIdx);
                                    })}
                                    {onAddSelectionZone && (
                                      <button
                                        type="button"
                                        data-coach-target="add-selection-zone"
                                        onClick={() => onAddSelectionZone()}
                                        className="ml-6 mr-1 mt-1 h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[var(--t1)] text-[12px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                                      >
                                        <Plus size={13} />
                                        <span>新增墨层</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                                {/* Dual-State Output Layers for Lightbox (灯光画) & Quicksand (流沙画) */}
                                {isPrimary &&
                                  project.dev === 'e' &&
                                  (project.dualLayerMode === 'lightbox' ||
                                    (project.dualLayerMode === undefined &&
                                      project.activeCraftMode === 'lightbox')) && (
                                  <div className="flex flex-col gap-0.5 pl-4">
                                    <button
                                      type="button"
                                      onClick={() => onUpdateProject((p) => ({ ...p, lightboxLit: false }))}
                                      className={`h-7 px-2 rounded-lg flex items-center justify-between gap-1.5 text-left text-[11.5px] cursor-pointer transition-colors ${
                                        project.lightboxLit === false
                                          ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                                          : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
                                      }`}
                                    >
                                      <span className="inline-flex items-center gap-1.5 truncate">
                                        <PenTool size={11.5} className="shrink-0" />
                                        <span className="truncate">表层 · 关灯线稿</span>
                                      </span>
                                      <span className="text-[10px] opacity-80 shrink-0">仅线稿</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onUpdateProject((p) => ({ ...p, lightboxLit: true }))}
                                      className={`h-7 px-2 rounded-lg flex items-center justify-between gap-1.5 text-left text-[11.5px] cursor-pointer transition-colors ${
                                        project.lightboxLit !== false
                                          ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                                          : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
                                      }`}
                                    >
                                      <span className="inline-flex items-center gap-1.5 truncate">
                                        <Palette size={11.5} className="shrink-0" />
                                        <span className="truncate">背层 · 开灯彩印</span>
                                      </span>
                                      <span className="text-[10px] opacity-80 shrink-0">彩色+线稿</span>
                                    </button>
                                  </div>
                                )}
                                {isPrimary &&
                                  project.dev === 'e' &&
                                  (project.dualLayerMode === 'quicksand' ||
                                    (project.dualLayerMode === undefined &&
                                      project.activeCraftMode === 'quicksand')) && (
                                  <div className="flex flex-col gap-0.5 pl-4">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateProject((p) => ({ ...p, quicksandPreviewLayer: 'front' }))
                                      }
                                      className={`h-7 px-2 rounded-lg flex items-center justify-between gap-1.5 text-left text-[11.5px] cursor-pointer transition-colors ${
                                        project.quicksandPreviewLayer === 'front'
                                          ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                                          : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
                                      }`}
                                    >
                                      <span className="inline-flex items-center gap-1.5 truncate">
                                        <Layers size={11.5} className="shrink-0" />
                                        <span className="truncate">前景 · 抠背景正印</span>
                                      </span>
                                      <span className="text-[10px] opacity-80 shrink-0">
                                        {project.quicksandFgReady ? '已抠图' : '前片'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateProject((p) => ({ ...p, quicksandPreviewLayer: 'back' }))
                                      }
                                      className={`h-7 px-2 rounded-lg flex items-center justify-between gap-1.5 text-left text-[11.5px] cursor-pointer transition-colors ${
                                        project.quicksandPreviewLayer === 'back'
                                          ? 'bg-[var(--acs)] text-[var(--ac)] font-medium'
                                          : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
                                      }`}
                                    >
                                      <span className="inline-flex items-center gap-1.5 truncate">
                                        <ImageIcon size={11.5} className="shrink-0" />
                                        <span className="truncate">后景 · 全图镜像</span>
                                      </span>
                                      <span className="text-[10px] opacity-80 shrink-0">左右镜像</span>
                                    </button>
                                  </div>
                                )}
                              </React.Fragment>
                            );
                          })}

                {project.objects.length === 0 && (
                  <div className="px-3 py-6 text-center text-[12px] text-[var(--t3)]">
                    当前画布暂无图层，请上传图片或添加文字/图形
                  </div>
                )}
              </div>

              {hasMultiProcess && project.processSteps && (
                <div className="px-3 py-2.5 border-t border-[var(--bd)] flex flex-col gap-1.5 shrink-0">
                  {project.processSteps.map((st, idx) => (
                    <div
                      key={st.id}
                      className="flex items-center gap-2 text-[11px] text-[var(--t2)]"
                    >
                      <span
                        className={`w-2 h-2 rounded-[2px] shrink-0 ${
                          st.dev === 'e' ? 'bg-[var(--uv)]' : 'bg-[var(--lz)]'
                        }`}
                      />
                      <span>
                        工序 {idx === 0 ? '①' : '②'} {st.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          );
        })()}

        {/* ASSETS PANEL */}
        {rail === 'assets' && (
          <>
            <div className="px-3.5 pt-3 pb-2 border-b border-[var(--bd)] font-semibold text-[13px]">
              素材
            </div>
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
              <input
                type="text"
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                placeholder="筛选…"
                className="w-full h-7.5 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12px]"
              />
              <div className="grid grid-cols-4 gap-1">
                {([
                  ['圆形', 'circle'],
                  ['星形', 'star'],
                  ['矩形', 'rect'],
                  ['六边', 'hex'],
                ] as const)
                  .filter(([n]) => !assetSearch.trim() || n.includes(assetSearch.trim()))
                  .map(([name, shapeType]) => (
                    <button
                      key={shapeType}
                      type="button"
                      onClick={() => {
                        onAddObject({
                          id: `shp-${Date.now()}`,
                          name,
                          kind: 'shape',
                          shapeType,
                          x: 145,
                          y: 195,
                          w: 110,
                          h: 110,
                          cornerRadius: 14,
                          rotation: 0,
                          opacity: 100,
                          visible: true,
                          locked: false,
                          process: project.dev,
                          fill: project.dev === 'r' ? 'none' : '#2563eb1c',
                          strokeEnabled: true,
                          strokeColor: project.dev === 'r' ? '#c2410c' : '#2563eb',
                          strokeWidth: 2,
                        });
                        onToast(`已插入「${name}」`);
                      }}
                      className="h-10 rounded-lg bg-[var(--sub)] hover:bg-[var(--hv)] flex flex-col items-center justify-center gap-0.5 text-[10.5px] text-[var(--t2)] hover:text-[var(--t1)] cursor-pointer transition-colors"
                    >
                      <Shapes size={13} className="text-[var(--ac)]" />
                      <span>{name}</span>
                    </button>
                  ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {SAMPLE_ART_GALLERY.filter(
                  (a) =>
                    !assetSearch.trim() ||
                    a.name.includes(assetSearch.trim()) ||
                    a.tag.includes(assetSearch.trim())
                ).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onReplaceArtwork(a.url, a.name)}
                    className="rounded-lg border border-[var(--bd)] hover:border-[var(--ac)] overflow-hidden text-left bg-[var(--sf)] cursor-pointer"
                  >
                    <img
                      src={a.url}
                      alt={a.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-[68px] object-cover block"
                    />
                    <div className="px-1.5 py-1 text-[11px] truncate font-medium">{a.name}</div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* === 应用中心 PANEL (Matches Screenshot 4: 搜索 + 分类 + 最近使用 + 场景化生成器 + 效率工具) === */}
        {rail === 'apps' && (() => {
          type AppItemDef = {
            id: string;
            title: string;
            desc: string;
            cat: 'scenario' | 'efficiency';
            thumb?: string;
            icon?: React.ReactNode;
            tint?: string;
            badge?: string;
            craftId?: string;
            sourceThumb?: string;
          };

          const ALL_APPS: AppItemDef[] = [
            // 工艺生成器插件（统一由 CRAFT_PLUGINS 驱动，未来新增工艺直接在此扩展）
            ...CRAFT_PLUGINS.map((p) => ({
              id: `plugin:${p.id}`,
              title: p.engine === 'lenticular' ? '光栅图编辑器' : `${p.shortTitle}生成器`,
              desc: p.tagline,
              cat: 'scenario' as const,
              thumb: customImages[p.id] || p.coverImage,
              sourceThumb: p.insetImage,
              craftId: p.id,
            })),
            // 效率工具
            {
              id: 'grid',
              title: '方形阵列',
              desc: '按行列批量复制所选对象',
              cat: 'efficiency',
              icon: <Grid2x2 size={22} className="text-[#3b5bdb]" />,
              tint: 'bg-[#eef2ff] dark:bg-indigo-950/40',
            },
            {
              id: 'nest',
              title: '智能排料',
              desc: '紧凑整理全部对象节省耗材',
              cat: 'efficiency',
              icon: <PackageCheck size={22} className="text-[#3b5bdb]" />,
              tint: 'bg-[#eef2ff] dark:bg-indigo-950/40',
            },
            {
              id: 'fill',
              title: '批量填充',
              desc: '铺满可加工平台区域',
              cat: 'efficiency',
              icon: <LayoutGrid size={22} className="text-[#9c36b5]" />,
              tint: 'bg-[#f8f0fc] dark:bg-purple-950/40',
            },
            {
              id: 'ring',
              title: '环形阵列',
              desc: '围绕中心等角环形排列',
              cat: 'efficiency',
              icon: <Compass size={22} className="text-[#3b5bdb]" />,
              tint: 'bg-[#eef2ff] dark:bg-indigo-950/40',
            },
            {
              id: 'batch_replace',
              title: '批量替换图片',
              desc: '多工件一次批量换图并实时预览',
              cat: 'efficiency',
              icon: <Images size={22} className="text-[#0c8599]" />,
              tint: 'bg-[#e3fafc] dark:bg-cyan-950/40',
              badge: 'NEW',
            },
            {
              id: 'code',
              title: '条码',
              desc: '生成二维码与商品条形码',
              cat: 'efficiency',
              icon: <QrCode size={22} className="text-[#495057] dark:text-slate-200" />,
              tint: 'bg-[#f1f3f5] dark:bg-slate-800/70',
            },
            {
              id: 'braille',
              title: '盲文点阵',
              desc: '文本转触感浮雕盲文点阵',
              cat: 'efficiency',
              icon: <BrailleIcon size={22} className="text-[#9c36b5]" />,
              tint: 'bg-[#f8f0fc] dark:bg-purple-950/40',
            },
          ];

          const q = appSearch.trim().toLowerCase();
          const filteredApps = ALL_APPS.filter(
            (a) =>
              (appCat === 'all' || a.cat === appCat) &&
              (!q || a.title.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q))
          );
          const recentApps = recentAppIds
            .map((id) => ALL_APPS.find((a) => a.id === id))
            .filter((x): x is AppItemDef => !!x);
          const scenarioApps = filteredApps.filter((a) => a.cat === 'scenario');
          const efficiencyApps = filteredApps.filter((a) => a.cat === 'efficiency');
          const activeAppDef = ALL_APPS.find((a) => a.id === activeAppTool) ?? null;

          const renderAppTile = (app: AppItemDef) => (
            <button
              key={app.id}
              type="button"
              title={app.desc}
              onClick={() => openAppCenterTool(app.id)}
              className="group flex flex-col items-center gap-1.5 text-center cursor-pointer"
            >
              <div
                className={`relative w-full aspect-square rounded-xl overflow-hidden border border-black/5 dark:border-white/8 grid place-items-center transition-all group-hover:scale-[1.03] group-hover:border-[var(--ac)]/50 ${
                  app.thumb ? 'bg-[var(--sub)]' : app.tint ?? 'bg-[var(--sub)]'
                }`}
              >
                {app.thumb && app.craftId ? (
                  <CraftHoverMotionPreview
                    craftId={app.craftId}
                    title={app.title}
                    coverUrl={app.thumb}
                    sourceUrl={app.sourceThumb}
                    compact
                  />
                ) : app.thumb ? (
                  <img
                    src={app.thumb}
                    alt={app.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  app.icon
                )}
                {app.badge && (
                  <span className="absolute right-1 top-1 px-1.5 py-0.5 rounded-full bg-orange-500 text-white text-[9px] font-bold leading-none">
                    {app.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[var(--t2)] group-hover:text-[var(--t1)] leading-tight line-clamp-1 w-full">
                {app.title}
              </span>
            </button>
          );

          return (
            <div className="flex-1 min-h-0 flex flex-col bg-[var(--sf)]">
              <div className="px-3.5 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0">
                <span className="font-semibold text-[15px] text-[var(--t1)]">应用工具箱</span>
                <button
                  type="button"
                  title="关闭应用工具箱"
                  onClick={() => setDrawerClosed(true)}
                  className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)] cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {activeAppDef ? (
                <div className="flex-1 min-h-0 overflow-y-auto px-3.5 pb-4 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveAppTool(null)}
                    className="self-start inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--t2)] hover:text-[var(--t1)] cursor-pointer"
                  >
                    <ChevronLeft size={13} />
                    <span>返回应用中心</span>
                  </button>

                  <div className="pb-2 border-b border-[var(--bd)]">
                    <div className="text-[13.5px] font-semibold text-[var(--t1)]">
                      {activeAppDef.title}
                    </div>
                    <div className="text-[11px] text-[var(--t3)] mt-0.5">
                      {activeAppDef.desc}
                    </div>
                  </div>

                  {/* === 效率工具复用 === */}
                  {activeAppTool === 'batch_replace' && (
                    <BatchReplacePanel
                      project={project}
                      onPreviewChange={(items) => onBatchPreviewChange?.(items)}
                      onApply={(opts) => {
                        onApplyBatchReplace?.(opts);
                      }}
                      onSelectTargets={(ids) => {
                        if (onSelectObjects) onSelectObjects(ids);
                        else if (ids[0]) onSelectObject(ids[0]);
                      }}
                      onToast={onToast}
                    />
                  )}

                  {activeAppTool === 'grid' && (
                    <div className="flex flex-col gap-2.5">
                      <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                        <label className="flex flex-col gap-0.5">
                          <span className="text-[var(--t3)]">行数</span>
                          <input
                            type="number"
                            min={1}
                            max={4}
                            value={gridRows}
                            onChange={(e) => setGridRows(Math.max(1, Math.min(4, +e.target.value)))}
                            className="h-7 px-2 rounded border border-[var(--bd2)] bg-[var(--sf)] font-mono-num"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5">
                          <span className="text-[var(--t3)]">列数</span>
                          <input
                            type="number"
                            min={1}
                            max={4}
                            value={gridCols}
                            onChange={(e) => setGridCols(Math.max(1, Math.min(4, +e.target.value)))}
                            className="h-7 px-2 rounded border border-[var(--bd2)] bg-[var(--sf)] font-mono-num"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5">
                          <span className="text-[var(--t3)]">间距</span>
                          <input
                            type="number"
                            min={2}
                            max={40}
                            value={gridGap}
                            onChange={(e) => setGridGap(+e.target.value)}
                            className="h-7 px-2 rounded border border-[var(--bd2)] bg-[var(--sf)] font-mono-num"
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onApplyAppAction('grid', { rows: gridRows, cols: gridCols, gap: gridGap })
                        }
                        className="h-8 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
                      >
                        生成 {gridRows}×{gridCols} 阵列
                      </button>
                    </div>
                  )}

                  {activeAppTool === 'ring' && (
                    <div className="flex flex-col gap-2.5">
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <label className="flex flex-col gap-0.5">
                          <span className="text-[var(--t3)]">数量</span>
                          <input
                            type="number"
                            min={3}
                            max={12}
                            value={ringCount}
                            onChange={(e) => setRingCount(Math.max(3, Math.min(12, +e.target.value)))}
                            className="h-7 px-2 rounded border border-[var(--bd2)] bg-[var(--sf)] font-mono-num"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5">
                          <span className="text-[var(--t3)]">半径</span>
                          <input
                            type="number"
                            min={30}
                            max={140}
                            value={ringRadius}
                            onChange={(e) => setRingRadius(+e.target.value)}
                            className="h-7 px-2 rounded border border-[var(--bd2)] bg-[var(--sf)] font-mono-num"
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onApplyAppAction('ring', { count: ringCount, radius: ringRadius })
                        }
                        className="h-8 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
                      >
                        生成环形阵列
                      </button>
                    </div>
                  )}

                  {activeAppTool === 'code' && (
                    <div className="flex flex-col gap-2.5">
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[var(--hv)]">
                        <button
                          type="button"
                          onClick={() => setCodeType('qr')}
                          className={`h-7 rounded text-[11.5px] font-medium cursor-pointer ${
                            codeType === 'qr' ? 'bg-[var(--sf)] text-[var(--t1)]' : 'text-[var(--t2)]'
                          }`}
                        >
                          二维码
                        </button>
                        <button
                          type="button"
                          onClick={() => setCodeType('barcode')}
                          className={`h-7 rounded text-[11.5px] font-medium cursor-pointer ${
                            codeType === 'barcode' ? 'bg-[var(--sf)] text-[var(--t1)]' : 'text-[var(--t2)]'
                          }`}
                        >
                          条形码
                        </button>
                      </div>
                      <input
                        type="text"
                        value={codeValue}
                        onChange={(e) => setCodeValue(e.target.value)}
                        className="h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12px] font-mono-num"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onApplyAppAction('code', { codeType, codeValue: codeValue || 'LONGER' })
                        }
                        className="h-8 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
                      >
                        插入到画布
                      </button>
                    </div>
                  )}

                  {activeAppTool === 'braille' && (
                    <div className="flex flex-col gap-2.5">
                      <input
                        type="text"
                        value={brailleInput}
                        onChange={(e) => setBrailleInput(e.target.value)}
                        placeholder="输入英文…"
                        className="h-8 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12px]"
                      />
                      <button
                        type="button"
                        onClick={() => onApplyAppAction('braille', { text: brailleInput || 'longer' })}
                        className="h-8 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
                      >
                        生成盲文点阵
                      </button>
                    </div>
                  )}

                  {activeAppTool === 'nest' && (
                    <button
                      type="button"
                      onClick={() => onApplyAppAction('nest', {})}
                      className="h-8 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
                    >
                      执行智能排料
                    </button>
                  )}

                  {activeAppTool === 'fill' && (
                    <button
                      type="button"
                      onClick={() => onApplyAppAction('fill', {})}
                      className="h-8 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
                    >
                      批量铺满平台
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Search bar + category filter row matching Screenshot 4 */}
                  <div className="px-3.5 pb-2.5 flex flex-col gap-2 shrink-0">
                    <div className="h-8.5 px-2.5 rounded-lg bg-[var(--sub)] flex items-center gap-2">
                      <Search size={13.5} className="text-[var(--t3)] shrink-0" />
                      <input
                        type="text"
                        value={appSearch}
                        onChange={(e) => setAppSearch(e.target.value)}
                        placeholder="搜索应用"
                        className="flex-1 bg-transparent text-[12px] text-[var(--t1)] placeholder:text-[var(--t3)] outline-none min-w-0"
                      />
                      {appSearch && (
                        <button
                          type="button"
                          onClick={() => setAppSearch('')}
                          className="text-[var(--t3)] hover:text-[var(--t1)] cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          ['all', '全部'],
                          ['scenario', '工艺插件'],
                          ['efficiency', '效率工具'],
                        ] as const
                      ).map(([cat, lbl]) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setAppCat(cat)}
                          className={`h-7 px-2.5 rounded-lg border text-[11.5px] font-medium transition-colors cursor-pointer ${
                            appCat === cat
                              ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]'
                              : 'border-[var(--bd2)] bg-[var(--sf)] text-[var(--t2)] hover:text-[var(--t1)]'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Scrollable 3-column App Toolbox Grid */}
                  <div className="flex-1 min-h-0 overflow-y-auto px-3.5 pb-4 flex flex-col gap-4">
                    {!q && appCat === 'all' && recentApps.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-2 text-[12px] font-semibold text-[var(--t1)]">
                          <History size={13} className="text-[var(--t2)]" />
                          <span>最近使用</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                          {recentApps.map((a) => renderAppTile(a))}
                        </div>
                      </div>
                    )}

                    {scenarioApps.length > 0 && (
                      <div className="pt-2 border-t border-[var(--bd)]/70">
                        <div className="flex items-center justify-between gap-1.5 mb-2 text-[12px] font-semibold text-[var(--t1)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Sparkles size={13} className="text-[var(--t2)]" />
                            <span>工艺生成器插件</span>
                          </span>
                          <span className="text-[10.5px] font-mono-num text-[var(--t3)] font-normal">
                            {scenarioApps.length}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                          {scenarioApps.map((a) => renderAppTile(a))}
                        </div>
                      </div>
                    )}

                    {efficiencyApps.length > 0 && (
                      <div className="pt-2 border-t border-[var(--bd)]/70">
                        <div className="flex items-center gap-1.5 mb-2 text-[12px] font-semibold text-[var(--t1)]">
                          <Wrench size={13} className="text-[var(--t2)]" />
                          <span>效率工具</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                          {efficiencyApps.map((a) => renderAppTile(a))}
                        </div>
                      </div>
                    )}

                    {filteredApps.length === 0 && (
                      <div className="py-10 text-center text-[12px] text-[var(--t3)]">
                        未找到匹配应用
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {/* IMAGE AI PANEL (Matches user's reference screenshot: 图像AI + skill cards + bottom composer) */}
        {rail === 'ai' && (() => {
          const AI_SKILLS = [
            {
              id: 'sk-emb',
              title: 'AI 无底仿刺绣图',
              desc: 'AI 直接生成透明无背景丝线刺绣图案，按层数叠印即得立体绣感。',
              img: GENERATED_IMAGES.print,
              prompt: '无底刺绣花卉纹章，透明背景，立体丝线缎面绣针脚质感',
            },
            {
              id: 'sk-enamel',
              title: 'AI 仿玻璃珐琅',
              desc: '生成彩窗玻璃珐琅图案，免白墨叠加透明光油浮雕透光打印。',
              img: GENERATED_IMAGES.enamel,
              prompt: '仿玻璃珐琅彩窗图案，透明玻璃分格黑线与宝石蓝金橙透彩渐变',
            },
            {
              id: 'sk-oil',
              title: 'AI 立体厚涂油画',
              desc: '生成笔触厚重的油画图案与灰度高度图，支持自定义叠印层数。',
              img: GENERATED_IMAGES.relief,
              prompt: '立体厚涂油画日落云海，油彩肌理与配套灰度高度图',
            },
            {
              id: 'sk-fluo',
              title: '霓虹荧光徽章',
              desc: '生成高对比霓虹潮流插画，适配紫光灯荧光局部提亮打印。',
              img: GENERATED_IMAGES.fluo,
              prompt: '霓虹荧光潮玩徽章，深色底衬高饱和荧光轮廓光效',
            },
            {
              id: 'sk-foil',
              title: '复古烫金纹章',
              desc: '定制古典金色线条徽章与名字日期，适合冷烫金银礼卡。',
              img: GENERATED_IMAGES.foil,
              prompt: '复古烫金品牌纹章，精致金色枝叶边框与定制铭文',
            },
            {
              id: 'sk-gem',
              title: '水晶宝石胸针',
              desc: '创作高光折面珠宝花卉图案，呈现圆润晶莹的仿宝石弧面。',
              img: GENERATED_IMAGES.gem,
              prompt: '水晶宝石胸针插画，繁复花卉镶嵌紫红宝石高光质感',
            },
            {
              id: 'sk-nacre',
              title: '螺钿贝壳流光',
              desc: '国风漆器底纹与幻彩贝母折光设计，适合覆膜螺钿工艺。',
              img: GENERATED_IMAGES.nacre,
              prompt: '国风黑漆螺钿折扇，荷花锦鲤幻彩贝壳流光纹样',
            },
          ];

          return (
            <div className="flex-1 min-h-0 flex flex-col bg-[var(--sf)]">
              {/* Top Header */}
              <div className="px-4 pt-3.5 pb-1 flex items-center justify-between gap-2 shrink-0">
                <h2 className="text-[17px] font-bold tracking-tight text-[var(--t1)]">图像AI</h2>
                <div className="flex items-center gap-1 text-[var(--t2)]">
                  <button
                    type="button"
                    title="新建对话"
                    onClick={() => {
                      setAiTab('skills');
                      setAiPromptText('');
                      setAiRefImgName(null);
                      setAiRefImgUrl(null);
                      onClearAiRefImage?.();
                    }}
                    className="w-7 h-7 rounded-lg grid place-items-center hover:bg-[var(--sub)] hover:text-[var(--t1)] cursor-pointer"
                  >
                    <MessageSquarePlus size={15} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    title="生成历史"
                    onClick={() => setAiTab((t) => (t === 'history' ? 'skills' : 'history'))}
                    className={`w-7 h-7 rounded-lg grid place-items-center cursor-pointer ${
                      aiTab === 'history'
                        ? 'bg-[var(--hv)] text-[var(--ac)]'
                        : 'hover:bg-[var(--sub)] hover:text-[var(--t1)]'
                    }`}
                  >
                    <History size={15} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    title="素材收藏"
                    onClick={() => setRail('assets')}
                    className="w-7 h-7 rounded-lg grid place-items-center hover:bg-[var(--sub)] hover:text-[var(--t1)] cursor-pointer"
                  >
                    <Folder size={15} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    title="关闭面板"
                    onClick={() => setDrawerClosed(true)}
                    className="w-7 h-7 rounded-lg grid place-items-center hover:bg-[var(--sub)] hover:text-[var(--t1)] cursor-pointer"
                  >
                    <X size={16} strokeWidth={1.8} />
                  </button>
                </div>
              </div>

              <div className="px-4 pb-3 text-[13px] font-semibold text-[var(--t1)] shrink-0">
                让我们开始今天的创作吧！
              </div>

              {/* Scrollable Skill Cards / History */}
              <div className="flex-1 min-h-0 overflow-y-auto px-3.5 pb-3 flex flex-col gap-2.5">
                {aiTab === 'history' ? (
                  aiHistory.length === 0 ? (
                    <div className="py-12 text-center text-[12px] text-[var(--t3)]">
                      暂无生成记录
                    </div>
                  ) : (
                    aiHistory.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onReplaceArtwork(item.url, item.prompt.slice(0, 12))}
                        className="w-full p-2.5 rounded-xl bg-[var(--sub)] hover:bg-[var(--hv)] text-left flex items-center gap-3 transition-colors cursor-pointer"
                      >
                        <img
                          src={item.url}
                          alt={item.prompt}
                          className="w-[62px] h-[52px] rounded-lg object-cover shrink-0 border border-black/5"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-medium text-[var(--t1)] line-clamp-2">
                            {item.prompt}
                          </div>
                          <div className="text-[10.5px] text-[var(--t3)] mt-1">{item.time}</div>
                        </div>
                      </button>
                    ))
                  )
                ) : (
                  AI_SKILLS.map((sk) => (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => {
                        setAiPromptText(sk.prompt);
                        onToast(`已载入模板「${sk.title}」，点击发送即可生成`);
                      }}
                      className="group w-full p-3 rounded-xl bg-[#f4f5f7] dark:bg-[var(--sub)] hover:bg-[#eceef2] dark:hover:bg-[var(--hv)] text-left flex items-center gap-3 transition-colors cursor-pointer"
                    >
                      <div className="relative w-[84px] h-[58px] rounded-lg overflow-hidden shrink-0 bg-[var(--sf)] border border-black/5">
                        <img
                          src={sk.img}
                          alt={sk.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute right-1 bottom-1 w-4.5 h-4.5 rounded bg-white/90 shadow-xs p-0.5 overflow-hidden">
                          <img
                            src={sk.img}
                            alt=""
                            className="w-full h-full object-cover rounded-[2px]"
                          />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-bold text-[var(--t1)] truncate">
                          {sk.title}
                        </div>
                        <div className="text-[11px] text-[var(--t3)] leading-[1.45] line-clamp-2 mt-0.5">
                          {sk.desc}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>

              {/* Bottom Composer Dock */}
              <div className="px-3.5 pt-1.5 pb-3 border-t border-[var(--bd)]/70 bg-[var(--sf)] shrink-0 flex flex-col gap-2">
                {/* Floating top-right circular quick pills */}
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    title="切换风格倾向"
                    onClick={() => {
                      const styles = ['插画版画', '彩窗琉璃', '金属纹章', '厚涂油画'];
                      const next = (aiStyleIdx + 1) % styles.length;
                      setAiStyleIdx(next);
                      onToast(`生成风格：${styles[next]}`);
                    }}
                    className="w-7 h-7 rounded-full bg-[var(--sub)] hover:bg-[var(--hv)] text-[var(--t2)] hover:text-[var(--t1)] grid place-items-center cursor-pointer transition-colors"
                  >
                    <Palette size={13.5} />
                  </button>
                  <button
                    type="button"
                    title="贴纸/徽章构图"
                    onClick={() =>
                      setAiPromptText((p) => (p.includes('贴纸') ? p : `${p ? p + '，' : ''}独立居中贴纸构图，纯色背景`))
                    }
                    className="w-7 h-7 rounded-full bg-[var(--sub)] hover:bg-[var(--hv)] text-[var(--t2)] hover:text-[var(--t1)] grid place-items-center cursor-pointer transition-colors"
                  >
                    <Sticker size={13.5} />
                  </button>
                  <button
                    type="button"
                    title="返回模板推荐"
                    onClick={() => setAiTab('skills')}
                    className="w-7 h-7 rounded-full bg-[var(--sub)] hover:bg-[var(--hv)] text-[var(--t2)] hover:text-[var(--t1)] grid place-items-center cursor-pointer transition-colors"
                  >
                    <LayoutGrid size={13.5} />
                  </button>
                </div>

                {/* Bordered Prompt Box */}
                <div className="rounded-xl border border-[var(--bd2)] focus-within:border-[var(--ac)] bg-[var(--sf)] p-2.5 flex flex-col gap-2 transition-colors">
                  {(aiRefImgName || aiRefImgUrl) && (
                    <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[var(--sub)] text-[11px] text-[var(--t2)]">
                      <div className="flex items-center gap-2 min-w-0">
                        {aiRefImgUrl && (
                          <img
                            src={aiRefImgUrl}
                            alt={aiRefImgName || '参考图'}
                            className="w-8 h-8 rounded-md object-cover shrink-0 border border-black/10"
                          />
                        )}
                        <span className="truncate font-medium text-[var(--t1)]">
                          {aiRefImgName || '已载入参考图'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAiRefImgName(null);
                          setAiRefImgUrl(null);
                          onClearAiRefImage?.();
                        }}
                        className="w-5 h-5 rounded grid place-items-center text-[var(--t3)] hover:text-[var(--t1)] hover:bg-[var(--hv)] shrink-0 cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  )}
                  <textarea
                    ref={aiTextareaRef}
                    value={aiPromptText}
                    onChange={(e) => setAiPromptText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleGenerateAiArt();
                      }
                    }}
                    placeholder="从一个想法开始，或使用模板"
                    rows={3}
                    className="w-full bg-transparent text-[12px] text-[var(--t1)] placeholder:text-[var(--t3)] resize-none outline-none leading-relaxed"
                  />

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1 text-[var(--t2)]">
                      <button
                        type="button"
                        title="润色提示词"
                        onClick={() => {
                          if (!aiPromptText.trim()) {
                            setAiPromptText('霓虹荧光潮玩徽章，高清细节，纯净边缘，适合 UV 彩印');
                          } else {
                            setAiPromptText((p) => `${p.trim()}，高清印刷细节，色彩饱满`);
                          }
                        }}
                        className="w-6.5 h-6.5 rounded-md hover:bg-[var(--sub)] text-[#10b981] grid place-items-center cursor-pointer"
                      >
                        <Sparkles size={14} />
                      </button>
                      <label
                        title="上传参考图"
                        className="w-6.5 h-6.5 rounded-md hover:bg-[var(--sub)] text-[var(--t2)] hover:text-[var(--t1)] grid place-items-center cursor-pointer"
                      >
                        <ImagePlus size={14} />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setAiRefImgName(f.name);
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  setAiRefImgUrl(reader.result);
                                }
                              };
                              reader.readAsDataURL(f);
                            }
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        title={aiWebRef ? '已开启联网风格参考（点击关闭）' : '开启联网风格参考'}
                        onClick={() => {
                          setAiWebRef((v) => {
                            const next = !v;
                            onToast(next ? '已开启在线风格参考' : '已关闭在线风格参考');
                            return next;
                          });
                        }}
                        className={`w-6.5 h-6.5 rounded-md grid place-items-center cursor-pointer transition-colors ${
                          aiWebRef
                            ? 'bg-[var(--ac-bg)] text-[var(--ac)]'
                            : 'hover:bg-[var(--sub)] text-[var(--t2)] hover:text-[var(--t1)]'
                        }`}
                      >
                        <Globe size={14} />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 relative">
                      <button
                        type="button"
                        onClick={() => setAiModelMenuOpen((v) => !v)}
                        className="h-7 px-2 rounded-lg hover:bg-[var(--sub)] text-[11px] font-medium text-[var(--t2)] flex items-center gap-1 cursor-pointer"
                      >
                        <span>{aiModel}</span>
                        <ChevronDown size={11} />
                      </button>
                      {aiModelMenuOpen && (
                        <div className="absolute right-8 bottom-8 w-[132px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-lg py-1 z-30">
                          {(['Longer-Img 2.0', 'UV-Style Pro', 'LineArt-HD'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => {
                                setAiModel(m);
                                setAiModelMenuOpen(false);
                              }}
                              className={`w-full px-2.5 py-1.5 text-left text-[11.5px] hover:bg-[var(--sub)] cursor-pointer ${
                                aiModel === m ? 'text-[var(--ac)] font-semibold' : 'text-[var(--t1)]'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        data-coach-target="ai-generate-btn"
                        disabled={aiBusy || !aiPromptText.trim()}
                        onClick={() => handleGenerateAiArt()}
                        title="开始生成"
                        className={`w-7.5 h-7.5 rounded-full grid place-items-center transition-colors cursor-pointer ${
                          aiPromptText.trim()
                            ? 'bg-[var(--inv)] text-[var(--ink)] hover:opacity-90'
                            : 'bg-[var(--bd2)] text-white/90 cursor-not-allowed'
                        }`}
                      >
                        {aiBusy ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <ArrowUp size={14} strokeWidth={2.2} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* IMAGE UPLOAD PANEL */}
        {rail === 'up' && (
          <>
            <div className="px-3.5 pt-3 pb-2 border-b border-[var(--bd)] flex items-center justify-between gap-2">
              <span className="font-semibold text-[13px]">图片</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.length) {
                    handleUploadLocalImages(e.dataTransfer.files);
                  }
                }}
                className="h-[86px] rounded-xl border border-dashed border-[var(--bd2)] hover:border-[var(--ac)] bg-[var(--sub)] flex flex-col items-center justify-center gap-1 text-[12px] text-[var(--t2)] cursor-pointer transition-colors px-3 text-center"
              >
                <Upload size={16} className="text-[var(--ac)]" />
                <span className="font-medium text-[var(--t1)]">导入本地图片（支持多选）</span>
                <span className="text-[10.5px] text-[var(--t3)]">可一次选择或拖入多张 PNG / JPG</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      handleUploadLocalImages(e.target.files);
                    }
                    e.currentTarget.value = '';
                  }}
                />
              </label>

              {/* Recent Imported Images History (Only rendered when non-empty) */}
              {recentImages.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-[var(--t3)] inline-flex items-center gap-1">
                      <Clock size={11} />
                      最近导入
                    </span>
                    {onClearRecentImages && (
                      <button
                        type="button"
                        onClick={onClearRecentImages}
                        className="text-[10.5px] text-[var(--t3)] hover:text-[var(--warn)] cursor-pointer"
                      >
                        清空
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {recentImages.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onReplaceArtwork(item.url, item.name)}
                        className="rounded-lg border border-[var(--bd)] hover:border-[var(--ac)] overflow-hidden text-left bg-[var(--sf)] cursor-pointer transition-colors"
                      >
                        <img
                          src={item.url}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-[60px] object-cover block bg-[var(--sub)]"
                        />
                        <div className="px-1.5 py-1 flex items-center justify-between gap-1">
                          <span className="text-[10.5px] truncate font-medium text-[var(--t1)]">
                            {item.name}
                          </span>
                          <span className="text-[9.5px] font-mono-num text-[var(--t3)] shrink-0">
                            {item.importedAt}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11px] text-[var(--t3)] mb-1.5">示例</div>
                <div className="grid grid-cols-2 gap-2">
                  {SAMPLE_ART_GALLERY.slice(0, 6).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onReplaceArtwork(a.url, a.name)}
                      className="rounded-lg border border-[var(--bd)] hover:border-[var(--ac)] overflow-hidden text-left bg-[var(--sf)] cursor-pointer"
                    >
                      <img
                        src={a.url}
                        alt={a.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-[64px] object-cover block"
                      />
                      <div className="px-1.5 py-1 text-[10.5px] truncate font-medium">{a.name}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </aside>
      )}
    </div>
  );
};
