import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  LogIn,
  LogOut,
  Printer,
  RefreshCw,
  RotateCcw,
  Settings,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  CRAFT_CASES,
  EFFECTS_META,
  GENERATED_IMAGES,
  INITIAL_DEVICES,
  INK_PACK_OPTIONS,
  MATERIALS,
  PLATFORMS,
  checkCraftInkCompatibility,
  checkDeviceCompatibility,
  createDefaultImageOps,
  createProjectTab,
  createWorkpieceForBed,
  evaluateJobPreflight,
  getEffectKindsForCraft,
  getProjectLockedEffectKind,
  getRecommendedPrintParams,
  isDepthMapAllowed,
} from './data/studioData';
import {
  AppNotification,
  CanvasEditMode,
  CanvasObject,
  CanvasObjectKind,
  CanvasTool,
  CoachTargetId,
  DeviceInfo,
  DeviceType,
  EditorKind,
  EffectKind,
  EffectLayer,
  EffectSelTool,
  ImageOps,
  InkUsageRecord,
  PreflightActionType,
  PreflightItem,
  ProjectSnapshot,
  ProjectTab,
  RailTab,
  SavedRecipe,
  ShapeKind,
  SpotInkChannel,
  StepId,
  TextureRecommendation,
  ToastPayload,
  WorkpieceShape,
} from './types/studio';
import { TopBar, TopBarMenuAction } from './components/TopBar';
import { DEVICE_GUIDES, HomeView } from './components/HomeView';
import { LeftWorkspacePanel } from './components/LeftWorkspacePanel';
import { ImageAiAction, StudioCanvas, getBedRect } from './components/StudioCanvas';
import { RightInspector } from './components/RightInspector';
import { EditorsModal } from './components/EditorsModal';
import {
  CraftPluginExportResult,
  CraftGeneratorModal,
} from './components/CraftGeneratorModal';
import { getCraftPluginById } from './data/craftPlugins';
import { LenticularEditorModal } from './components/LenticularEditorModal';
import { PreviewModal } from './components/PreviewModal';
import { AiImageDialogModal } from './components/AiImageDialogModal';
import { MaterialGuideModal } from './components/MaterialGuideModal';
import { SubstrateGuideModal } from './components/SubstrateGuideModal';
import { DeviceView } from './components/DeviceView';
import { CommandSearchModal } from './components/CommandSearchModal';
import { LaminatorGuideStage } from './components/LaminatorGuideStage';
import { BatchPreviewItem } from './components/BatchReplacePanel';
import { loadAllCustomImages } from './utils/idb';
import { detectSmartEffectSelection } from './utils/imageProcessor';

function pushHistory(p: ProjectTab): ProjectSnapshot[] {
  const snap: ProjectSnapshot = {
    objects: JSON.parse(JSON.stringify(p.objects)),
    im: JSON.parse(JSON.stringify(p.im)),
    layers: JSON.parse(JSON.stringify(p.layers)),
  };
  return [...p.history.slice(-24), snap];
}

export default function App() {
  const [dark, setDark] = useState(false);
  const [page, setPage] = useState<'home' | 'work' | 'dev'>('home');
  const [tabs, setTabs] = useState<ProjectTab[]>(() => [
    createProjectTab({
      id: 'tab-1',
      name: '亚克力荧光徽章',
      recId: 'fluo',
      dev: 'e',
      artworkUrl: GENERATED_IMAGES.fluo,
      updatedAt: '昨天编辑',
    }),
    createProjectTab({
      id: 'tab-2',
      name: '樱桃木风景雕刻',
      recId: 'engr',
      dev: 'r',
      artworkUrl: GENERATED_IMAGES.engr,
      updatedAt: '2 天前',
    }),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-1');
  const [devices, setDevices] = useState<DeviceInfo[]>(INITIAL_DEVICES);
  const [selectedDevId, setSelectedDevId] = useState<string>('eprint-1');
  const [customImages, setCustomImages] = useState<Record<string, string>>({});
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'n1',
      title: 'ePrint 白墨余量偏低（24%）',
      desc: '建议在打印大面积白墨打底或浮雕前补充墨盒。',
      time: '10 分钟前',
      read: false,
      severity: 'warn',
      targetPage: 'dev',
      targetDevId: 'eprint-1',
    },
    {
      id: 'n2',
      title: 'Ray5 视觉与焦点校准完成',
      desc: '平台平面度偏差 0.04mm，可直接投入精密切割任务。',
      time: '1 小时前',
      read: false,
      severity: 'ok',
      targetPage: 'dev',
      targetDevId: 'ray5-1',
    },
  ]);

  // Workspace UI states
  const [rail, setRail] = useState<RailTab>('layers');
  const [canvasTool, setCanvasTool] = useState<CanvasTool>('select');
  const [activeShapeType, setActiveShapeType] = useState<ShapeKind>('rect');
  const [zoom, setZoom] = useState<number>(100);
  const [canvasEditMode, setCanvasEditMode] = useState<CanvasEditMode | null>(null);
  const [cutoutTool, setCutoutTool] = useState<'wand' | 'brush' | 'erase'>('wand');
  const [cutoutBrush, setCutoutBrush] = useState(18);
  const [cutoutTol, setCutoutTol] = useState(34);
  const [modeUndoStack, setModeUndoStack] = useState<Array<{ im: ImageOps; layers: EffectLayer[] }>>([]);
  const [modeRedoStack, setModeRedoStack] = useState<Array<{ im: ImageOps; layers: EffectLayer[] }>>([]);
  const editDraftRef = useRef<{ im: ImageOps; layers: EffectLayer[] } | null>(null);
  const seenModeHintsRef = useRef<Record<string, boolean>>({});
  const [activeModeHint, setActiveModeHint] = useState<string | null>(null);

  const [selMode, setSelMode] = useState(false);
  const [selTool, setSelTool] = useState<EffectSelTool>('wand');
  const [selErase, setSelErase] = useState(false);
  const [selBrush, setSelBrush] = useState(14);
  const [selTol, setSelTol] = useState(34);
  const [cutoutMode, setCutoutMode] = useState(false);
  const [scanning, setScanning] = useState(0);
  const [measuringHeight, setMeasuringHeight] = useState(false);
  const [boardSettingsOpen, setBoardSettingsOpen] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [materialGuideOpen, setMaterialGuideOpen] = useState(false);
  const [materialGuideInitialIdx, setMaterialGuideInitialIdx] = useState<number>(0);
  const [substrateGuideOpen, setSubstrateGuideOpen] = useState(false);
  const [inkChangedNoticeOpen, setInkChangedNoticeOpen] = useState(false);
  const [usageGuideOpen, setUsageGuideOpen] = useState(false);
  const [usageGuideDev, setUsageGuideDev] = useState<DeviceType>('e');
  const [switchDeviceTabId, setSwitchDeviceTabId] = useState<string | null>(null);
  const [batchPreview, setBatchPreview] = useState<BatchPreviewItem[] | null>(null);
  const [coachState, setCoachState] = useState<{
    targetId: CoachTargetId | null;
    secondaryTargetId?: CoachTargetId | null;
    message: string;
    flashKey: number;
  }>({ targetId: null, secondaryTargetId: null, message: '', flashKey: 0 });
  const [devInkModalOpen, setDevInkModalOpen] = useState(false);
  const [coachSessionId, setCoachSessionId] = useState(0);
  const seenCoachKeysRef = useRef<Record<string, boolean>>({});
  const resetCoachSession = useCallback(() => {
    seenCoachKeysRef.current = {};
    setCoachState((s) =>
      s.targetId || s.secondaryTargetId
        ? { ...s, targetId: null, secondaryTargetId: null }
        : s
    );
    setCoachSessionId((n) => n + 1);
  }, []);

  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);
  const [recentImages, setRecentImages] = useState<
    Array<{ id: string; name: string; url: string; importedAt: string }>
  >(() => {
    try {
      const raw = window.localStorage.getItem('longer_studio_recent_images');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (item): item is { id: string; name: string; url: string; importedAt: string } =>
              item &&
              typeof item.id === 'string' &&
              typeof item.name === 'string' &&
              typeof item.url === 'string'
          );
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return [];
  });
  const [favoriteMaterialIds, setFavoriteMaterialIds] = useState<number[]>(() => {
    try {
      const raw = window.localStorage.getItem('longer_studio_favorite_materials');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (id): id is number =>
              typeof id === 'number' && id >= 0 && id < MATERIALS.length
          );
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return [0, 1, 2, 5];
  });
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<{ name: string; email: string; plan: string } | null>(null);
  const [loginInput, setLoginInput] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [deleteConfirmTabId, setDeleteConfirmTabId] = useState<string | null>(null);
  const [openAcc, setOpenAcc] = useState<Record<string, boolean>>({
    tf: false,
    shapeProps: false,
    codeProps: false,
    brailleProps: false,
    font: false,
    stroke: false,
    pp: true,
    lzp: true,
  });
  const [activeAppTool, setActiveAppTool] = useState<string | null>(null);
  const [editorKind, setEditorKind] = useState<EditorKind | null>(null);
  const [lenticularOpen, setLenticularOpen] = useState(false);
  const [activePluginId, setActivePluginId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [aiDialogTarget, setAiDialogTarget] = useState<{
    objId: string | null;
    src: string;
    name: string;
  } | null>(null);
  const [aiPanelRefImage, setAiPanelRefImage] = useState<{
    url: string;
    name: string;
    tick: number;
  } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [dismissedHint, setDismissedHint] = useState(false);
  const [dismissedLowInk, setDismissedLowInk] = useState(false);
  const [inkUsageLogs, setInkUsageLogs] = useState<InkUsageRecord[]>([]);
  const [completedJobInfo, setCompletedJobInfo] = useState<{
    deviceName: string;
    deviceType: DeviceType;
    projectName: string;
    craftName: string;
    directionLabel: string;
    finishedAt: string;
    durationText: string;
    totalInkMl: number;
    inkChannels: Array<{
      code: string;
      ml: number;
      bg: string;
      fg: string;
      bordered?: boolean;
    }>;
    artworkUrl: string;
    rating: number;
    hoverRating: number;
    selectedTags: string[];
    feedbackText: string;
    feedbackSubmitted: boolean;
  } | null>(null);
  const [reprintConfirmModal, setReprintConfirmModal] = useState<{
    confirmedSamePlace: boolean;
  } | null>(null);
  const [craftSwitchConfirm, setCraftSwitchConfirm] = useState<{
    nextCraftId: string;
    nextCraftName: string;
    prevCraftName: string;
    openFlowOnConfirm?: boolean;
  } | null>(null);
  const [recipeBlockedModal, setRecipeBlockedModal] = useState<{
    recipeName: string;
    missingInks: string[];
  } | null>(null);
  const [preStartConfirmOpen, setPreStartConfirmOpen] = useState(false);
  const [foilAfterModal, setFoilAfterModal] = useState<{
    deviceName: string;
    projectName: string;
    totalMinutes: number;
  } | null>(null);
  const [toastState, setToastState] = useState<ToastPayload | null>(null);
  const [compareOriginal, setCompareOriginal] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const layerUidRef = useRef(10);

  const toast = useCallback(
    (
      msg: string,
      opts?: { undoLabel?: string; onUndo?: () => void; durationMs?: number }
    ) => {
      const duration = opts?.durationMs ?? (opts?.onUndo ? 5000 : 2400);
      setToastState({
        msg,
        undoLabel: opts?.undoLabel,
        onUndo: opts?.onUndo,
      });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToastState(null), duration);
    },
    []
  );

  // Sync dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  // Load persisted custom craft images from IndexedDB
  useEffect(() => {
    loadAllCustomImages().then((imgs) => {
      if (Object.keys(imgs).length > 0) setCustomImages(imgs);
    });
  }, []);

  // Persist favorite materials to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        'longer_studio_favorite_materials',
        JSON.stringify(favoriteMaterialIds)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [favoriteMaterialIds]);

  const handleToggleFavoriteMaterial = useCallback(
    (id: number) => {
      const mat = MATERIALS.find((m) => m.id === id);
      setFavoriteMaterialIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [id, ...prev];
        if (mat) {
          toast(
            exists
              ? `已从常用材料移除「${mat.name}」`
              : `已收藏「${mat.name}」至常用材料`
          );
        }
        return next;
      });
    },
    [toast]
  );

  const fallbackProject = useMemo(
    () =>
      createProjectTab({
        id: '__empty__',
        name: '未命名画布',
        recId: null,
        dev: 'e',
        emptyCanvas: true,
      }),
    []
  );
  const activeProject = tabs.find((t) => t.id === activeTabId) ?? tabs[0] ?? fallbackProject;
  const activeDevice =
    devices.find((d) => d.id === activeProject.deviceId) ??
    devices.find((d) => d.type === activeProject.dev) ??
    devices[0];

  useEffect(() => {
    if (tabs.length === 0 && page === 'work') {
      setPage('home');
    }
  }, [tabs.length, page]);

  useEffect(() => {
    if (page !== 'work' || cropMode || !canvasEditMode) {
      setCompareOriginal(false);
    }
  }, [page, cropMode, canvasEditMode]);

  const confirmDeleteTab = useCallback(
    (id: string) => {
      const targetIdx = tabs.findIndex((t) => t.id === id);
      const target = targetIdx >= 0 ? tabs[targetIdx] : null;
      if (!target) {
        setDeleteConfirmTabId(null);
        return;
      }
      const backup: ProjectTab = JSON.parse(JSON.stringify(target));
      const prevActiveId = activeTabId;
      setTabs((prev) => {
        const next = prev.filter((t) => t.id !== id);
        if (activeTabId === id) {
          if (next.length > 0) {
            setActiveTabId(next[0].id);
          } else {
            setActiveTabId('');
            setPage('home');
          }
        }
        return next;
      });
      setDeleteConfirmTabId(null);
      toast(`已删除项目「${backup.name}」`, {
        undoLabel: '撤销',
        durationMs: 5000,
        onUndo: () => {
          setTabs((prev) => {
            if (prev.some((t) => t.id === backup.id)) return prev;
            const copy = [...prev];
            copy.splice(Math.min(targetIdx, copy.length), 0, backup);
            return copy;
          });
          if (prevActiveId === backup.id) setActiveTabId(backup.id);
          setToastState(null);
        },
      });
    },
    [tabs, activeTabId, toast]
  );

  const handleRenameTab = useCallback(
    (id: string, nextName: string) => {
      const trimmed = nextName.trim();
      if (!trimmed) return;
      setTabs((prev) =>
        prev.map((t) => (t.id === id ? { ...t, name: trimmed, updatedAt: '刚刚编辑' } : t))
      );
      toast(`已重命名为「${trimmed}」`);
    },
    [toast]
  );

  const handleFlashCoachTarget = useCallback((target: CoachTargetId) => {
    const el = document.querySelector(`[data-coach="${target}"]`) as HTMLElement | null;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    el.classList.add('ring-2', 'ring-[var(--ac)]');
    window.setTimeout(() => {
      el.classList.remove('ring-2', 'ring-[var(--ac)]');
    }, 1200);
  }, []);

  const handleFlashBlocker = useCallback(
    (blocker: PreflightItem) => {
      toast(blocker.label || '请先完成必要准备后再开始加工');
      if (blocker.actionType === 'goto_device_ink') {
        setSelectedDevId(activeDevice.id);
        setPage('dev');
      } else if (blocker.actionType === 'connect_device') {
        handleFlashCoachTarget('connect-device');
      } else if (blocker.actionType === 'goto_step_image') {
        handleFlashCoachTarget('canvas-empty-import');
      }
    },
    [toast, activeDevice.id, handleFlashCoachTarget]
  );

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const account = loginInput.trim() || 'creator@longer.studio';
    const displayName = account.includes('@') ? account.split('@')[0] : account;
    setUserProfile({
      name: displayName,
      email: account.includes('@') ? account : `${account}@longer.studio`,
      plan: '创作者专业版',
    });
    setAccountModalOpen(false);
    setLoginPassword('');
    toast(`欢迎回来，${displayName}`);
  };

  const updateProject = useCallback(
    (updater: (p: ProjectTab) => ProjectTab, tabId: string = activeTabId) => {
      setTabs((prev) =>
        prev.map((t) => (t.id === tabId ? { ...updater(t), updatedAt: '刚刚编辑' } : t))
      );
    },
    [activeTabId]
  );

  // Live Job progress timer for all devices (supports Foil 100% cold-laminator & Nacre Stage 1/2)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setDevices((prev) => {
        let changed = false;
        const next = prev.map((d) => {
          if (!d.job || !d.job.running || d.job.paused) return d;
          changed = true;
          const np = Math.min(100, d.job.progress + 5);
          const nextStage =
            d.type === 'e'
              ? d.job.craftId === 'nacre' && d.job.nacreStage === 1
                ? '底色与贴合胶打印中'
                : d.job.craftId === 'nacre' && d.job.nacreStage === 2
                ? '表层彩色打印中'
                : 'UV 打印中'
              : '激光加工中';
          if (np >= 100) {
            const finishedJob = d.job;
            if (finishedJob.craftId === 'nacre' && finishedJob.nacreStage === 1) {
              setTabs((prevTabs) =>
                prevTabs.map((t) =>
                  t.id === activeTabId ? { ...t, nacreStage1Done: true } : t
                )
              );
              toast('仿螺钿第 1/2 步已印完！请取出覆膜，再前往对位进行二次上色');
              return {
                ...d,
                job: {
                  ...finishedJob,
                  running: false,
                  paused: false,
                  progress: 100,
                  stageLabel: '第 1/2 步完成：底色与贴合胶已印好',
                },
              };
            }
            setTabs((prevTabs) =>
              prevTabs.map((t) =>
                t.id === activeTabId ? { ...t, jobCompletedOnce: true } : t
              )
            );
            if (finishedJob.craftId === 'foil') {
              toast(`${d.name} 冷烫印胶已完成，请按动图完成覆膜与撕废膜`);
              setFoilAfterModal({
                deviceName: d.name,
                projectName: finishedJob.projectName,
                totalMinutes: finishedJob.totalMinutes ?? 18,
              });
              return { ...d, job: null };
            }
            toast(`${d.name} 加工任务已完成！`);
            const now = new Date();
            const pad2 = (n: number) => String(n).padStart(2, '0');
            const hour = now.getHours();
            const ampm = hour < 12 ? '上午' : '下午';
            const finishedAt = `${now.getFullYear()}/${pad2(now.getMonth() + 1)}/${pad2(
              now.getDate()
            )} ${pad2(hour)}:${pad2(now.getMinutes())} ${ampm}`;
            const estMin = Math.max(1, Math.round(finishedJob.totalMinutes ?? 8));
            const extraSec = ((finishedJob.projectName.length * 17 + estMin * 13) % 52) + 6;
            const durationText = `${estMin}分钟${extraSec}秒`;
            // Estimate realistic per-channel UV ink usage (ml) from active print params & canvas area
            const visibleObjs = activeProject.objects.filter((o) => o.visible);
            const areaFactor = Math.max(
              0.35,
              Math.min(
                2.4,
                visibleObjs.reduce((s, o) => s + (o.w * o.h) / (150 * 150), 0) || 0.85
              )
            );
            const pp = activeProject.pp;
            const hasC = pp.inkMode.includes('c');
            const hasW = pp.inkMode.includes('w');
            const hasV = pp.inkMode.includes('v');
            const cPass = hasC ? Math.max(1, pp.colorPasses || 1) : 0;
            const wPass = hasW ? Math.max(1, pp.whitePasses || 1) : 0;
            const vPass = hasV ? Math.max(1, pp.varnishPasses || 1) : 0;
            const round2 = (n: number) => Math.round(n * 100) / 100;
            const cMl = hasC ? round2(0.015 * areaFactor * cPass) : 0;
            const mMl = hasC ? round2(0.025 * areaFactor * cPass) : 0;
            const yMl = hasC ? round2(0.014 * areaFactor * cPass) : 0;
            const kMl = hasC ? round2(0.032 * areaFactor * cPass) : 0;
            const wMl = hasW ? round2(0.36 * areaFactor * wPass) : 0;
            const gMl = hasV ? round2(0.32 * areaFactor * vPass) : 0;
            const totalInkMl = round2(cMl + mMl + yMl + kMl + wMl + gMl);
            if (d.type === 'e' && totalInkMl > 0) {
              setInkUsageLogs((prevLogs) => [
                ...prevLogs,
                {
                  id: `ink-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  deviceId: d.id,
                  dateLabel: '今天',
                  projectName: finishedJob.projectName,
                  c: cMl,
                  m: mMl,
                  y: yMl,
                  k: kMl,
                  w: wMl,
                  g: gMl,
                },
              ]);
            }
            setCompletedJobInfo({
              deviceName: d.name,
              deviceType: d.type,
              projectName: finishedJob.projectName,
              craftName: finishedJob.craftName,
              directionLabel: d.type === 'e' ? '双向' : activeProject.lz.mode === 2 ? '切割' : '雕刻',
              finishedAt,
              durationText,
              totalInkMl,
              inkChannels: [
                { code: 'C', ml: cMl, bg: '#00a8e8', fg: '#ffffff' },
                { code: 'M', ml: mMl, bg: '#e6007e', fg: '#ffffff' },
                { code: 'Y', ml: yMl, bg: '#ffd400', fg: '#141923' },
                { code: 'K', ml: kMl, bg: '#141923', fg: '#ffffff' },
                { code: 'W', ml: wMl, bg: '#ffffff', fg: '#141923', bordered: true },
                { code: 'G', ml: gMl, bg: '#64748b', fg: '#ffffff' },
              ],
              artworkUrl: activeProject.im.src,
              rating: 0,
              hoverRating: 0,
              selectedTags: [],
              feedbackText: '',
              feedbackSubmitted: false,
            });
            return { ...d, job: null };
          }
          return { ...d, job: { ...d.job, progress: np, stageLabel: nextStage } };
        });
        return changed ? next : prev;
      });
    }, 550);
    return () => window.clearInterval(timer);
  }, [toast, activeProject.im.src, activeProject.objects, activeProject.pp, activeProject.lz.mode, activeTabId]);

  // Global keyboard shortcuts (Cmd+K, Cmd+Z, Cmd+Shift+Z, Delete, Esc, Enter)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        if (canvasEditMode) {
          e.preventDefault();
          handleCancelEditMode();
          return;
        }
        setSearchOpen(false);
        setAccountModalOpen(false);
        setDeleteConfirmTabId(null);
        setBoardSettingsOpen(false);
        setUsageGuideOpen(false);
        setSwitchDeviceTabId(null);
        setSelMode(false);
        setCutoutMode(false);
        setCropMode(false);
        setCanvasTool('select');
        return;
      }
      if (e.key === 'Enter' && canvasEditMode && !isInput) {
        e.preventDefault();
        handleApplyEditMode();
        return;
      }
      if (isInput || page !== 'work') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (canvasEditMode) {
          if (e.shiftKey) handleModeRedo();
          else handleModeUndo();
        } else {
          if (e.shiftKey) handleRedo();
          else handleUndo();
        }
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && !canvasEditMode) {
        const ids =
          activeProject.selectedIds && activeProject.selectedIds.length > 0
            ? activeProject.selectedIds
            : activeProject.selectedId
            ? [activeProject.selectedId]
            : [];
        if (ids.length > 0) {
          e.preventDefault();
          updateProject((p) => ({
            ...p,
            history: pushHistory(p),
            future: [],
            objects: p.objects.filter((o) => !ids.includes(o.id)),
            selectedId: null,
            selectedIds: [],
          }));
          toast(ids.length > 1 ? `已删除 ${ids.length} 个对象` : '已删除对象');
        }
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey && !canvasEditMode) {
        const k = e.key.toLowerCase();
        if (k === 'r') {
          setActiveShapeType('rect');
          setCanvasTool('shape');
        } else if (k === 'o') {
          setActiveShapeType('circle');
          setCanvasTool('shape');
        } else if (k === 'p') {
          setCanvasTool('pen');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Undo & Redo
  const handleUndo = () => {
    updateProject((p) => {
      if (p.history.length === 0) return p;
      const last = p.history[p.history.length - 1];
      const curSnap: ProjectSnapshot = {
        objects: JSON.parse(JSON.stringify(p.objects)),
        im: JSON.parse(JSON.stringify(p.im)),
        layers: JSON.parse(JSON.stringify(p.layers)),
      };
      return {
        ...p,
        objects: last.objects,
        im: last.im,
        layers: last.layers,
        history: p.history.slice(0, -1),
        future: [curSnap, ...p.future.slice(0, 24)],
      };
    });
    toast('已撤销上一步操作');
  };

  const handleRedo = () => {
    updateProject((p) => {
      if (p.future.length === 0) return p;
      const next = p.future[0];
      const curSnap: ProjectSnapshot = {
        objects: JSON.parse(JSON.stringify(p.objects)),
        im: JSON.parse(JSON.stringify(p.im)),
        layers: JSON.parse(JSON.stringify(p.layers)),
      };
      return {
        ...p,
        objects: next.objects,
        im: next.im,
        layers: next.layers,
        history: [...p.history, curSnap],
        future: p.future.slice(1),
      };
    });
    toast('已重做操作');
  };

  // Apply / Open Craft Case — always loads that case's own image (never default fox or English text)
  const buildPrimaryArtworkObjects = (
    prevObjects: CanvasObject[],
    craftName: string,
    dev: DeviceType
  ): CanvasObject[] => {
    const existingImg = prevObjects.find((o) => o.kind === 'image' && !o.imageUrl);
    if (existingImg) {
      return [
        {
          ...existingImg,
          name: `${craftName}示例图`,
          visible: true,
          process: dev,
        },
      ];
    }
    return [
      {
        id: `obj-img-${Date.now()}`,
        name: `${craftName}示例图`,
        kind: 'image',
        x: 84,
        y: 88,
        w: 252,
        h: 320,
        cornerRadius: 0,
        rotation: 0,
        opacity: 100,
        visible: true,
        locked: false,
        lockAspect: true,
        flipH: false,
        flipV: false,
        process: dev,
        strokeEnabled: false,
        strokeColor: '#0c1017',
        strokeWidth: 2,
        strokeDash: 'solid',
        shadowEnabled: false,
        shadowBlur: 10,
        shadowOffsetY: 6,
        shadowColor: '#00000040',
      },
    ];
  };

  const handleOpenCraft = (recId: string, customArtwork?: string) => {
    const craft = CRAFT_CASES.find((c) => c.id === recId) ?? CRAFT_CASES[0];
    const targetImg = customArtwork ?? customImages[craft.id] ?? craft.image;
    const hasCustomArtwork = !!customArtwork;
    const existingTab = tabs.find((t) => t.id === activeTabId);
    if (existingTab && page === 'work') {
      updateProject((p) => {
        const primaryImgObj = p.objects.find((o) => o.kind === 'image');
        const hasExistingImage = !!primaryImgObj;
        const isOnlySampleImage =
          !!primaryImgObj &&
          (primaryImgObj.name.endsWith('示例图') || primaryImgObj.name.endsWith('图案'));
        const hasExistingObjects = p.objects.length > 0;
        const shouldSwapSample = hasCustomArtwork || isOnlySampleImage;
        const nextObjects = shouldSwapSample
          ? buildPrimaryArtworkObjects(
              p.objects,
              hasCustomArtwork ? craft.name : `${craft.name}示例图`,
              craft.dev
            )
          : hasExistingObjects
          ? p.objects.map((o) => ({ ...o, process: craft.dev }))
          : [];
        const nextIm =
          shouldSwapSample || !hasExistingImage
            ? createDefaultImageOps(targetImg)
            : p.im;
        const isDefaultName =
          p.name.startsWith('未命名画布') || CRAFT_CASES.some((c) => c.name === p.name);
        return {
          ...p,
          recId: craft.id,
          activeCraftMode: craft.id,
          dualLayerMode:
            craft.id === 'lightbox'
              ? 'lightbox'
              : craft.id === 'quicksand'
                ? 'quicksand'
                : 'none',
          name: isDefaultName ? craft.name : p.name,
          dev: craft.dev,
          step: 0,
          done: (hasCustomArtwork || hasExistingImage ? { image: true } : {}) as Record<
            string,
            boolean
          >,
          inkConfirmed: true,
          jobCompletedOnce: false,
          nacreStage1Done: false,
          paramsCustomized: false,
          selectedPresetId: `preset:${craft.id}`,
          recipeAppliedName: craft.name,
          layers: [],
          activeLayerId: null,
          selectedEffectLayerId: null,
          selectedId: hasExistingObjects ? p.selectedId : null,
          pp: getRecommendedPrintParams(craft.id, p.mat),
          lz: { ...p.lz, mode: craft.id === 'engr' ? 1 : 0 },
          im: nextIm,
          objects: nextObjects,
        };
      });
    } else {
      const id = `tab-${Date.now()}`;
      const newTab = createProjectTab({
        id,
        name: craft.name,
        recId: craft.id,
        dev: craft.dev,
        artworkUrl: targetImg,
        emptyCanvas: !hasCustomArtwork,
      });
      setTabs((prev) => [newTab, ...prev]);
      setActiveTabId(id);
    }
    setSelMode(false);
    setCutoutMode(false);
    setCropMode(false);
    setDismissedHint(true);
    setRail('layers');
    setPage('work');
    resetCoachSession();
  };

  // Launch any Craft Plugin directly from Home Playbook Guide or Studio Apps Toolbox
  const handleLaunchCraftPlugin = (pluginId: string, customArtwork?: string) => {
    const plugin = getCraftPluginById(pluginId);
    if (!plugin) return;

    // Ensure we have an active ePrint UV tab ready for export
    const uvDev =
      devices.find((d) => d.type === 'e' && d.connected) ??
      devices.find((d) => d.type === 'e') ??
      devices[0];
    if (page !== 'work' || activeProject.dev !== 'e') {
      const existingUv = tabs.find((t) => t.dev === 'e');
      if (existingUv && !customArtwork) {
        setActiveTabId(existingUv.id);
      } else {
        const id = `tab-${Date.now()}`;
        const newTab = createProjectTab({
          id,
          name: plugin.title,
          recId: null,
          dev: 'e',
          deviceId: uvDev.id,
          artworkUrl: customArtwork || plugin.insetImage,
          emptyCanvas: !customArtwork,
        });
        newTab.activeCraftMode = plugin.id;
        newTab.mat = plugin.material.matIdx;
        newTab.thickness = plugin.material.thickness;
        setTabs((prev) => [newTab, ...prev]);
        setActiveTabId(id);
      }
      setPage('work');
    }

    setCanvasEditMode(null);
    setSelMode(false);
    setCutoutMode(false);
    setCropMode(false);
    setRail('layers');

    if (plugin.engine === 'lenticular') {
      setLenticularOpen(true);
    } else {
      setActivePluginId(plugin.id);
    }
  };

  // Directly create a new blank canvas on default device — ZERO 3-step popup wizard
  const handleCreateBlankProject = (customArtwork?: string) => {
    const devObj =
      devices.find((d) => d.type === 'e' && d.connected) ??
      devices.find((d) => d.type === 'e') ??
      devices[0];
    const id = `tab-${Date.now()}`;
    const name = `未命名画布 ${tabs.length + 1}`;
    const nextTab = createProjectTab({
      id,
      name,
      recId: null,
      dev: devObj.type,
      deviceId: devObj.id,
      artworkUrl: customArtwork,
      emptyCanvas: !customArtwork,
    });
    setTabs((prev) => [nextTab, ...prev]);
    setActiveTabId(id);
    setCanvasEditMode(null);
    setSelMode(false);
    setCutoutMode(false);
    setCropMode(false);
    setRail(customArtwork ? 'layers' : 'up');
    setPage('work');
    toast(`已新建「${name}」`);
  };

  const applySelectCraftInWork = (recId: string, openFlow = true) => {
    const craft = CRAFT_CASES.find((c) => c.id === recId);
    if (!craft) return;
    const targetImg = customImages[craft.id] ?? craft.image;
    updateProject((p) => {
      const hasExistingImage = p.objects.some((o) => o.kind === 'image');
      const hasExistingObjects = p.objects.length > 0;
      const isDefaultName =
        p.name.startsWith('未命名画布') || CRAFT_CASES.some((c) => c.name === p.name);
      const nextDepthAllowed = isDepthMapAllowed(craft.id, false);
      const nextPp = getRecommendedPrintParams(craft.id, p.mat);
      return {
        ...p,
        recId: craft.id,
        activeCraftMode: craft.id,
        dualLayerMode:
          craft.id === 'lightbox'
            ? 'lightbox'
            : craft.id === 'quicksand'
              ? 'quicksand'
              : 'none',
        name: isDefaultName ? craft.name : p.name,
        dev: craft.dev,
        step: 0,
        done: (hasExistingImage ? { image: true } : {}) as Record<string, boolean>,
        jobCompletedOnce: false,
        nacreStage1Done: false,
        nacreReliefBase: craft.id === 'nacre' ? p.nacreReliefBase : false,
        thickness: craft.id === 'nacre' ? 2 : p.thickness,
        paramsCustomized: false,
        selectedPresetId: `preset:${craft.id}`,
        recipeAppliedName: craft.name,
        layers: [],
        activeLayerId: null,
        selectedEffectLayerId: null,
        selectedId: hasExistingObjects ? p.selectedId : null,
        pp: nextPp,
        lz: { ...p.lz, mode: craft.id === 'engr' ? 1 : 0 },
        im: hasExistingImage
          ? {
              ...p.im,
              dp: {
                ...p.im.dp,
                gen: nextDepthAllowed ? p.im.dp.gen : 0,
                th: nextDepthAllowed ? nextPp.reliefHeight : p.im.dp.th,
              },
            }
          : createDefaultImageOps(targetImg),
        objects: hasExistingObjects
          ? p.objects.map((o) => ({ ...o, process: craft.dev }))
          : [],
      };
    });
    setCanvasEditMode(null);
    setSelMode(false);
    setCutoutMode(false);
    setCropMode(false);
    setDismissedHint(true);
    setRail('layers');
    resetCoachSession();
    toast(`已应用「${craft.name}」预设`);
  };

  const handleSelectCraftInWork = (recId: string) => {
    applySelectCraftInWork(recId, false);
  };

  // Single-craft mutex switch: atomically binds craft preset <-> print params
  const applySwitchCraft = (nextCraftId: string, openFlow = false) => {
    applySelectCraftInWork(nextCraftId, openFlow);
  };

  const handleRequestSwitchCraft = (nextCraftId: string) => {
    applySelectCraftInWork(nextCraftId, false);
  };

  // Object Operations
  const handleUpdateObject = (id: string, patch: Partial<CanvasObject>, commit = false) => {
    // FR-L-03: Lock 100% canvas scale after lenticular interlacing to prevent LPI mismatch
    if (
      activeProject.recId === 'lent' &&
      activeProject.rz.gen === 2 &&
      (patch.w !== undefined || patch.h !== undefined)
    ) {
      const target = activeProject.objects.find((o) => o.id === id);
      if (target && target.kind === 'image' && (patch.w !== target.w || patch.h !== target.h)) {
        toast('光栅交错图已锁定 100% 尺寸，禁止缩放（避免 LPI 失配）');
        return;
      }
    }
    updateProject((p) => ({
      ...p,
      history: commit ? pushHistory(p) : p.history,
      future: commit ? [] : p.future,
      objects: p.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    }));
  };

  const handleAddObject = (obj: CanvasObject) => {
    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      objects: [...p.objects, obj],
      selectedId: obj.id,
    }));
  };

  const handleDuplicateObject = (id: string) => {
    const target = activeProject.objects.find((o) => o.id === id);
    if (!target) return;
    const copy: CanvasObject = {
      ...JSON.parse(JSON.stringify(target)),
      id: `${target.kind}-${Date.now()}`,
      name: `${target.name} 副本`,
      x: target.x + 16,
      y: target.y + 16,
    };
    handleAddObject(copy);
    toast(`已复制「${target.name}」`);
  };

  const handleDeleteObject = (id: string) => {
    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      objects: p.objects.filter((o) => o.id !== id),
      selectedId: p.selectedId === id ? null : p.selectedId,
    }));
    toast('已删除对象');
  };

  const handleReorderObject = (id: string, dir: -1 | 1) => {
    updateProject((p) => {
      const idx = p.objects.findIndex((o) => o.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= p.objects.length) return p;
      const next = [...p.objects];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...p, history: pushHistory(p), future: [], objects: next };
    });
  };

  const handleReorderObjectExtreme = (id: string, to: 'front' | 'back') => {
    updateProject((p) => {
      const idx = p.objects.findIndex((o) => o.id === id);
      if (idx < 0) return p;
      const target = p.objects[idx];
      const rest = p.objects.filter((o) => o.id !== id);
      const next = to === 'front' ? [...rest, target] : [target, ...rest];
      return { ...p, history: pushHistory(p), future: [], objects: next };
    });
  };

  // Bed Alignment & Fit (uses exact StudioCanvas bed geometry & DTG clamp margin)
  const getActiveBed = () => {
    const b = getBedRect(activeProject);
    return {
      x: b.x + b.clampPx,
      y: b.y + b.clampPx,
      w: Math.max(40, b.w - b.clampPx * 2),
      h: Math.max(40, b.h - b.clampPx * 2),
    };
  };

  // Selection with Multi-Select: selecting any object switches left rail to 图层 & right sidebar to Object/Image Edit;
  // clicking blank canvas clears selection so right sidebar switches to Print Parameters.
  const handleSelectObject = (id: string | null, additive = false) => {
    let nextSelected: string | null = id;
    if (id === null) {
      if (canvasEditMode) {
        commitActiveEditModeSilent();
        setCanvasEditMode(null);
      }
      if (selMode) setSelMode(false);
      if (cutoutMode) setCutoutMode(false);
      if (cropMode) setCropMode(false);
      setActiveModeHint(null);
    }
    updateProject((p) => {
      if (id === null) {
        nextSelected = null;
        return { ...p, selectedId: null, selectedIds: [], selectedEffectLayerId: null };
      }
      if (additive) {
        const cur =
          p.selectedIds && p.selectedIds.length > 0
            ? p.selectedIds
            : p.selectedId
            ? [p.selectedId]
            : [];
        const exists = cur.includes(id);
        const nextIds = exists ? cur.filter((x) => x !== id) : [...cur, id];
        nextSelected = nextIds[0] ?? null;
        return {
          ...p,
          selectedIds: nextIds,
          selectedId: nextIds[0] ?? null,
          selectedEffectLayerId: null,
        };
      }
      nextSelected = id;
      return {
        ...p,
        selectedId: id,
        selectedIds: [id],
        selectedEffectLayerId: null,
      };
    });
    if (nextSelected !== null) {
      setRail('layers');
    }
  };

  const handleSelectObjects = (ids: string[]) => {
    updateProject((p) => ({
      ...p,
      selectedIds: ids,
      selectedId: ids[0] ?? null,
      selectedEffectLayerId: null,
    }));
    if (ids.length > 0) {
      setRail('layers');
    }
  };

  // Selection remains free across all left workspace drawers.

  const handleUpdateObjects = (
    ids: string[],
    patch: Partial<CanvasObject>,
    commit = false
  ) => {
    if (ids.length === 0) return;
    updateProject((p) => ({
      ...p,
      history: commit ? pushHistory(p) : p.history,
      future: commit ? [] : p.future,
      objects: p.objects.map((o) => (ids.includes(o.id) ? { ...o, ...patch } : o)),
    }));
  };

  const handleAlignObject = (dir: 'left' | 'centerH' | 'right' | 'top' | 'centerV' | 'bottom') => {
    const ids =
      activeProject.selectedIds && activeProject.selectedIds.length > 0
        ? activeProject.selectedIds
        : activeProject.selectedId
        ? [activeProject.selectedId]
        : [];
    if (ids.length === 0) return;
    const targets = activeProject.objects.filter((o) => ids.includes(o.id));
    if (targets.length === 0) return;
    const b = getActiveBed();
    const pad = 12;

    if (targets.length === 1) {
      const obj = targets[0];
      const patch: Partial<CanvasObject> = {};
      if (dir === 'left') patch.x = b.x + pad;
      if (dir === 'centerH') patch.x = b.x + (b.w - obj.w) / 2;
      if (dir === 'right') patch.x = b.x + b.w - obj.w - pad;
      if (dir === 'top') patch.y = b.y + pad;
      if (dir === 'centerV') patch.y = b.y + (b.h - obj.h) / 2;
      if (dir === 'bottom') patch.y = b.y + b.h - obj.h - pad;
      handleUpdateObject(obj.id, patch, true);
      return;
    }

    const minX = Math.min(...targets.map((o) => o.x));
    const maxX = Math.max(...targets.map((o) => o.x + o.w));
    const minY = Math.min(...targets.map((o) => o.y));
    const maxY = Math.max(...targets.map((o) => o.y + o.h));
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      objects: p.objects.map((o) => {
        if (!ids.includes(o.id)) return o;
        if (dir === 'left') return { ...o, x: minX };
        if (dir === 'centerH') return { ...o, x: +(midX - o.w / 2).toFixed(1) };
        if (dir === 'right') return { ...o, x: +(maxX - o.w).toFixed(1) };
        if (dir === 'top') return { ...o, y: minY };
        if (dir === 'centerV') return { ...o, y: +(midY - o.h / 2).toFixed(1) };
        if (dir === 'bottom') return { ...o, y: +(maxY - o.h).toFixed(1) };
        return o;
      }),
    }));
  };

  const handleFitToBed = () => {
    const b = getActiveBed();
    const pad = 14;
    updateProject((p) => {
      const vis = p.objects.filter((o) => o.visible);
      if (vis.length === 0) return p;
      const minX = Math.min(...vis.map((o) => o.x));
      const minY = Math.min(...vis.map((o) => o.y));
      const maxX = Math.max(...vis.map((o) => o.x + o.w));
      const maxY = Math.max(...vis.map((o) => o.y + o.h));
      const groupW = Math.max(1, maxX - minX);
      const groupH = Math.max(1, maxY - minY);
      const scale = Math.min(1, (b.w - pad * 2) / groupW, (b.h - pad * 2) / groupH);
      const newGroupW = groupW * scale;
      const newGroupH = groupH * scale;
      const offX = b.x + (b.w - newGroupW) / 2;
      const offY = b.y + (b.h - newGroupH) / 2;
      return {
        ...p,
        history: pushHistory(p),
        future: [],
        objects: p.objects.map((o) => ({
          ...o,
          x: +(offX + (o.x - minX) * scale).toFixed(1),
          y: +(offY + (o.y - minY) * scale).toFixed(1),
          w: +(o.w * scale).toFixed(1),
          h: +(o.h * scale).toFixed(1),
        })),
      };
    });
    toast('已自动缩放并居中至当前平台有效区域');
  };

  // Helper to compute active scanY and workpiece geometry for a project
  const computeWorkpieceForProject = (p: ProjectTab, shapeOverride?: WorkpieceShape) => {
    const b = getBedRect(p);
    const scanHeights = [
      b.effectiveH,
      Math.round(b.effectiveH / 2),
      Math.min(100, Math.round(b.effectiveH / 4)),
    ];
    const supportsScanSize = b.plat.shapeKind !== 'rotary';
    const scanY = supportsScanSize
      ? b.y + b.h - scanHeights[p.scanSize] * b.k
      : b.y;
    return createWorkpieceForBed({
      bedX: b.x,
      bedY: b.y,
      bedW: b.w,
      bedH: b.h,
      clampPx: b.clampPx,
      scanY,
      k: b.k,
      matIdx: p.mat,
      shape: shapeOverride ?? p.workpieceShape,
    });
  };

  // Scan & Establish Fill Contour for Physical Workpiece on Bed
  const handleStartScan = () => {
    if (!activeDevice.connected) {
      toast(`请先连接 ${activeDevice.name} 后再执行扫描`);
      return;
    }
    if (scanning > 0) return;
    updateProject((p) => ({ ...p, scanError: null, scanSkipped: false }));
    setScanning(10);
    let pct = 10;
    const t = window.setInterval(() => {
      pct += 18;
      if (pct >= 100) {
        window.clearInterval(t);
        setScanning(0);
        let autoFilled = false;
        updateProject((p) => {
          const wp = computeWorkpieceForProject(p);
          const hasPrimaryImg = p.objects.some((o) => o.kind === 'image' && !o.imageUrl);
          autoFilled = hasPrimaryImg;
          return {
            ...p,
            history: hasPrimaryImg ? pushHistory(p) : p.history,
            future: hasPrimaryImg ? [] : p.future,
            scanned: true,
            scanSkipped: false,
            scanError: null,
            scannedWorkpiece: wp,
            measuredHeight: +(p.thickness + 0.1).toFixed(1),
            objects: hasPrimaryImg
              ? p.objects.map((o) =>
                  o.kind === 'image' && !o.imageUrl
                    ? {
                        ...o,
                        x: wp.x,
                        y: wp.y,
                        w: wp.w,
                        h: wp.h,
                        fillToContour: true,
                      }
                    : o
                )
              : p.objects,
          };
        });
        if (autoFilled) {
          toast('已按扫描轮廓调整，可撤销', {
            undoLabel: '撤销',
            onUndo: () => handleUndo(),
          });
        } else {
          toast('视觉扫描完成：已识别材料轮廓');
        }
      } else {
        setScanning(pct);
      }
    }, 150);
  };

  const handleSkipScan = () => {
    updateProject((p) => ({
      ...p,
      scanned: false,
      scanSkipped: true,
      scanError: null,
      scannedWorkpiece: null,
    }));
    toast('已跳过扫描，加工前请确保工件贴齐平台左下原点');
  };

  const handleSimulateScanError = () => {
    updateProject((p) => ({
      ...p,
      scanned: false,
      scanSkipped: false,
      scanError: '未检测到清晰的工件边界轮廓',
    }));
  };

  // P1 #8: Modifying an earlier step NEVER wipes downstream work; marks downstream steps for reconfirmation
  const handleModifyEarlierStep = (stepIdx: number) => {
    const craft = CRAFT_CASES.find((c) => c.id === activeProject.recId);
    if (!craft) return;
    updateProject((p) => {
      const nextReconfirm = { ...(p.reconfirmSteps ?? {}) };
      for (let i = stepIdx + 1; i < craft.steps.length - 1; i++) {
        const sid = craft.steps[i];
        if (p.done[sid]) nextReconfirm[sid] = true;
      }
      return {
        ...p,
        step: stepIdx,
        reconfirmSteps: nextReconfirm,
      };
    });
  };

  const recordRecentImage = useCallback((url: string, name: string) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const importedAt = `${hh}:${mm}`;
    setRecentImages((prev) => {
      const next = [
        { id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name, url, importedAt },
        ...prev.filter((item) => item.url !== url),
      ].slice(0, 10);
      try {
        window.localStorage.setItem('longer_studio_recent_images', JSON.stringify(next));
      } catch {
        // Ignore quota errors for large base64 images
      }
      return next;
    });
  }, []);

  const handleClearRecentImages = useCallback(() => {
    setRecentImages([]);
    try {
      window.localStorage.removeItem('longer_studio_recent_images');
    } catch {
      // Ignore storage errors
    }
    toast('已清空最近导入记录');
  }, [toast]);

  // Import or Replace Artwork — works even when canvas & layers are completely empty, and auto-fills scanned contour!
  const handleImportArtwork = (url: string, label?: string) => {
    const cleanName = label ? label.replace(/\.[^/.]+$/, '') : '导入图片';
    recordRecentImage(url, cleanName);
    let filledContour = false;
    let createdNewLayer = false;

    updateProject((p) => {
      const existingPrimary = p.objects.find((o) => o.kind === 'image' && !o.imageUrl);
      const wp = p.scanned ? p.scannedWorkpiece : null;
      filledContour = !!wp;

      let targetRect: { x: number; y: number; w: number; h: number };
      if (wp) {
        targetRect = { x: wp.x, y: wp.y, w: wp.w, h: wp.h };
      } else {
        const b = getBedRect(p);
        const scanHeights = [
          b.effectiveH,
          Math.round(b.effectiveH / 2),
          Math.min(100, Math.round(b.effectiveH / 4)),
        ];
        const supportsScanSize = b.plat.shapeKind !== 'rotary';
        const scanY = supportsScanSize
          ? b.y + b.h - scanHeights[p.scanSize] * b.k
          : b.y;
        const minX = b.x + b.clampPx;
        const maxX = b.x + b.w - b.clampPx;
        const minY = Math.max(b.y + b.clampPx, scanY);
        const maxY = b.y + b.h - b.clampPx;
        const availW = Math.max(60, maxX - minX);
        const availH = Math.max(60, maxY - minY);
        const w = +Math.min(availW * 0.72, 240).toFixed(1);
        const h = +Math.min(availH * 0.72, 260).toFixed(1);
        targetRect = {
          x: +(minX + (availW - w) / 2).toFixed(1),
          y: +(minY + (availH - h) / 2).toFixed(1),
          w,
          h,
        };
      }

      const nextIm = createDefaultImageOps(url);
      if (p.pp.printMode === 'relief') {
        nextIm.dp = {
          ...nextIm.dp,
          gen: 2,
          th: p.pp.reliefHeight > 0.4 ? p.pp.reliefHeight : 2.0,
        };
      }

      if (existingPrimary) {
        return {
          ...p,
          history: pushHistory(p),
          future: [],
          im: nextIm,
          selectedId: existingPrimary.id,
          selectedIds: [existingPrimary.id],
          selectedEffectLayerId: null,
          objects: p.objects.map((o) =>
            o.id === existingPrimary.id
              ? {
                  ...o,
                  name: cleanName,
                  visible: true,
                  ...(wp ? { ...targetRect, fillToContour: true } : {}),
                }
              : o
          ),
        };
      }

      createdNewLayer = true;
      const newObj: CanvasObject = {
        id: `obj-img-${Date.now()}`,
        name: cleanName,
        kind: 'image',
        x: targetRect.x,
        y: targetRect.y,
        w: targetRect.w,
        h: targetRect.h,
        rotation: 0,
        opacity: 100,
        visible: true,
        locked: false,
        lockAspect: true,
        flipH: false,
        flipV: false,
        process: p.dev,
        fillToContour: !!wp,
        strokeEnabled: false,
        strokeColor: '#0c1017',
        strokeWidth: 2,
        strokeDash: 'solid',
        shadowEnabled: false,
        shadowBlur: 10,
        shadowOffsetY: 6,
        shadowColor: '#00000040',
      };

      return {
        ...p,
        history: pushHistory(p),
        future: [],
        im: nextIm,
        objects: [...p.objects, newObj],
        selectedId: newObj.id,
        selectedIds: [newObj.id],
        selectedEffectLayerId: null,
      };
    });

    handleAutoExpandForObject('image');
    setRail('layers');
    if (filledContour) {
      toast(`已导入「${cleanName}」并自动填充至扫描工件轮廓`);
    } else if (createdNewLayer) {
      toast(`已将「${cleanName}」添加到画布与图层`);
    } else {
      toast(`已更新画布主图：${cleanName}`);
    }
  };

  // Multi-image batch import: supports selecting or dropping N images at once and tiling them cleanly on the bed
  const handleImportArtworks = (items: Array<{ url: string; name: string }>) => {
    if (items.length === 0) return;
    if (items.length === 1) {
      handleImportArtwork(items[0].url, items[0].name);
      return;
    }

    items.forEach((it) => {
      const cleanName = it.name.replace(/\.[^/.]+$/, '') || '导入图片';
      recordRecentImage(it.url, cleanName);
    });

    updateProject((p) => {
      const b = getBedRect(p);
      const minX = b.x + b.clampPx + 10;
      const maxX = b.x + b.w - b.clampPx - 10;
      const minY = b.y + b.clampPx + 10;
      const maxY = b.y + b.h - b.clampPx - 10;
      const availW = Math.max(80, maxX - minX);
      const availH = Math.max(80, maxY - minY);

      const count = items.length;
      const cols = count <= 2 ? 2 : count <= 6 ? 2 : 3;
      const rows = Math.ceil(count / cols);
      const gap = 10;
      const cellW = Math.max(48, Math.min(165, (availW - gap * (cols - 1)) / cols));
      const cellH = Math.max(48, Math.min(165, (availH - gap * (rows - 1)) / rows));
      const side = +Math.min(cellW, cellH).toFixed(1);
      const gridW = cols * side + (cols - 1) * gap;
      const gridH = rows * side + (rows - 1) * gap;
      const startX = minX + (availW - gridW) / 2;
      const startY = minY + (availH - gridH) / 2;

      const hasExistingPrimary = p.objects.some((o) => o.kind === 'image' && !o.imageUrl);
      const stamp = Date.now();
      const newObjs: CanvasObject[] = items.map((it, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cleanName = it.name.replace(/\.[^/.]+$/, '') || `导入图片 ${idx + 1}`;
        const isFirstPrimary = !hasExistingPrimary && idx === 0;
        return {
          id: `obj-img-${stamp}-${idx}`,
          name: cleanName,
          kind: 'image',
          x: +(startX + col * (side + gap)).toFixed(1),
          y: +(startY + row * (side + gap)).toFixed(1),
          w: side,
          h: side,
          rotation: 0,
          opacity: 100,
          visible: true,
          locked: false,
          lockAspect: true,
          flipH: false,
          flipV: false,
          process: p.dev,
          imageUrl: isFirstPrimary ? undefined : it.url,
          imageFit: 'cover',
          fillToContour: false,
          strokeEnabled: false,
          strokeColor: '#0c1017',
          strokeWidth: 2,
          strokeDash: 'solid',
          shadowEnabled: false,
          shadowBlur: 10,
          shadowOffsetY: 6,
          shadowColor: '#00000040',
        };
      });

      const batchIm = !hasExistingPrimary ? createDefaultImageOps(items[0].url) : p.im;
      if (!hasExistingPrimary && p.pp.printMode === 'relief') {
        batchIm.dp = {
          ...batchIm.dp,
          gen: 2,
          th: p.pp.reliefHeight > 0.4 ? p.pp.reliefHeight : 2.0,
        };
      }

      return {
        ...p,
        history: pushHistory(p),
        future: [],
        im: batchIm,
        objects: [...p.objects, ...newObjs],
        selectedId: newObjs[0].id,
        selectedIds: newObjs.map((o) => o.id),
        selectedEffectLayerId: null,
      };
    });

    handleAutoExpandForObject('image');
    setRail('layers');
    toast(`已导入 ${items.length} 张图片并自动排布至画布`);
  };

  // Toggle or re-snap image into the detected scanned workpiece contour
  const handleFillObjectToContour = (objId: string) => {
    const wp = activeProject.scanned ? activeProject.scannedWorkpiece : null;
    if (!wp) {
      toast('请先执行视觉扫描以建立工件填充轮廓');
      return;
    }
    const obj = activeProject.objects.find((o) => o.id === objId);
    if (!obj) return;
    const alreadyExact =
      obj.fillToContour &&
      Math.abs(obj.x - wp.x) < 2 &&
      Math.abs(obj.y - wp.y) < 2 &&
      Math.abs(obj.w - wp.w) < 2 &&
      Math.abs(obj.h - wp.h) < 2;

    if (alreadyExact) {
      handleUpdateObject(objId, { fillToContour: false }, true);
      toast('已取消轮廓裁切填充，可自由缩放排版');
    } else {
      handleUpdateObject(
        objId,
        { x: wp.x, y: wp.y, w: wp.w, h: wp.h, rotation: 0, fillToContour: true },
        true
      );
      toast('图片已自动填充并贴合至扫描工件轮廓');
    }
  };

  const handleMeasureHeight = () => {
    if (!activeDevice.connected) return toast(`请先连接 ${activeDevice.name} 后再进行机器测高`);
    if (measuringHeight) return;
    setMeasuringHeight(true);
    const mat = MATERIALS[activeProject.mat] ?? MATERIALS[0];
    window.setTimeout(() => {
      const base = activeProject.thickness > 0 ? activeProject.thickness : mat.defaultThickness;
      const measured = +Math.max(0.2, base + (Math.random() * 0.16 - 0.04)).toFixed(1);
      updateProject((p) => ({
        ...p,
        thickness: measured,
        measuredHeight: measured,
        thicknessSource: 'measured',
      }));
      setMeasuringHeight(false);
      toast(`机器激光测高完成：已自动填充厚度 ${measured} mm`);
    }, 700);
  };

  const handleAutoExpandForObject = useCallback(
    (kind: CanvasObjectKind | null, dev: DeviceType = 'e') => {
      const base: Record<string, boolean> = {
        tf: false,
        shapeProps: false,
        codeProps: false,
        brailleProps: false,
        font: false,
        stroke: false,
        pp: false,
        lzp: false,
      };
      if (kind === null) {
        if (dev === 'r') base.lzp = true;
        else base.pp = true;
      } else if (kind === 'image') {
        base.tf = true;
      } else if (kind === 'text') {
        base.font = true;
      } else if (kind === 'shape' || kind === 'path') {
        base.shapeProps = true;
      } else if (kind === 'barcode') {
        base.codeProps = true;
      } else if (kind === 'braille') {
        base.brailleProps = true;
      }
      setOpenAcc(base);
    },
    []
  );

  const handleOpenMaterialGuide = useCallback(
    (matIdx?: number) => {
      setMaterialGuideInitialIdx(matIdx ?? activeProject.mat);
      setMaterialGuideOpen(true);
    },
    [activeProject.mat]
  );

  const handleStartCanvasCrop = () => {
    const selected = activeProject.objects.find(
      (o) => o.id === activeProject.selectedId && o.kind === 'image'
    );
    const imgObj = selected ?? activeProject.objects.find((o) => o.kind === 'image');
    if (!imgObj) {
      toast('画布上暂无可裁剪的图像对象');
      return;
    }
    if (activeProject.selectedId !== imgObj.id) {
      updateProject((p) => ({ ...p, selectedId: imgObj.id }));
    }
    setSelMode(false);
    setBoardSettingsOpen(false);
    setCanvasTool('select');
    setCropMode(true);
  };

  const handleCommitCanvasCrop = (
    nextCrop: { x: number; y: number; w: number; h: number },
    nextObjBounds: { x: number; y: number; w: number; h: number }
  ) => {
    const imgId = activeProject.selectedId;
    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      im: { ...p.im, crop: { ...p.im.crop, ...nextCrop } },
      objects: p.objects.map((o) => (o.id === imgId ? { ...o, ...nextObjBounds } : o)),
    }));
    setCropMode(false);
    toast('画布裁剪已应用');
  };

  const handleResetCanvasCrop = () => {
    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      im: { ...p.im, crop: { x: 0, y: 0, w: 1, h: 1, shape: 'rect' } },
    }));
    setCropMode(false);
    toast('已还原为完整未裁剪原图');
  };

  const handleFocusReliefDepth = () => {
    setPage('work');
    setCropMode(false);
    updateProject((p) => {
      const nextHeight = p.pp.reliefHeight > 0.4 ? p.pp.reliefHeight : 1.5;
      return {
        ...p,
        dev: 'e',
        selectedId: null,
        pp: {
          ...p.pp,
          printMode: 'relief',
          reliefHeight: nextHeight,
        },
        im: {
          ...p.im,
          dp: {
            ...p.im.dp,
            gen: 2,
            th: nextHeight,
          },
        },
      };
    });
    setOpenAcc({
      tf: false,
      shapeProps: false,
      codeProps: false,
      brailleProps: false,
      font: false,
      stroke: false,
      pp: true,
      lzp: false,
    });
    toast('已生成立体高度图，可在右侧「立体与高度图」中调整高度与编辑');
  };

  // Unified On-Canvas Edit Modes (D.1–D.8: cutout / lineart / adjust / select_zone)
  const MODE_FIRST_HINTS: Record<CanvasEditMode, string> = {
    cutout: '点击要去掉的背景，或画笔微调边缘',
    lineart: '拖动右侧滑块调线稿，按住下方按钮对比原图',
    adjust: '拖动右侧滑块实时预览调色',
    select_zone: '点选或涂抹需要施加工艺的区域',
  };

  const commitActiveEditModeSilent = () => {
    if (!canvasEditMode) return;
    const draft = editDraftRef.current;
    if (draft) {
      updateProject((p) => ({
        ...p,
        history: [
          ...p.history.slice(-24),
          {
            objects: JSON.parse(JSON.stringify(p.objects)),
            im: draft.im,
            layers: draft.layers,
          },
        ],
        future: [],
      }));
    }
    editDraftRef.current = null;
    setModeUndoStack([]);
    setModeRedoStack([]);
  };

  const handleEnterEditMode = (nextMode: CanvasEditMode) => {
    const imgObj =
      activeProject.objects.find((o) => o.id === activeProject.selectedId && o.kind === 'image') ??
      activeProject.objects.find((o) => o.kind === 'image');
    if (!imgObj) {
      toast('请先在画布中导入图片');
      return;
    }

    // D.7: Switching directly to another mode auto-applies current edits
    if (canvasEditMode && canvasEditMode !== nextMode) {
      commitActiveEditModeSilent();
    }
    if (canvasEditMode === nextMode) return;

    editDraftRef.current = {
      im: JSON.parse(JSON.stringify(activeProject.im)),
      layers: JSON.parse(JSON.stringify(activeProject.layers)),
    };
    setModeUndoStack([]);
    setModeRedoStack([]);
    setCropMode(false);
    setBoardSettingsOpen(false);
    setCanvasTool('select');

    if (nextMode === 'select_zone') {
      handleEnterCanvasZonePick();
      return;
    }

    if (nextMode === 'lineart') {
      updateProject((p) => ({
        ...p,
        selectedId: imgObj.id,
        selectedIds: [imgObj.id],
        selectedEffectLayerId: null,
        im: { ...p.im, line: { ...p.im.line, on: true } },
      }));
    } else {
      updateProject((p) => ({
        ...p,
        selectedId: imgObj.id,
        selectedIds: [imgObj.id],
        selectedEffectLayerId: null,
      }));
    }

    setCanvasEditMode(nextMode);
    setSelMode(false);
    setCutoutMode(nextMode === 'cutout');

    if (!seenModeHintsRef.current[nextMode]) {
      seenModeHintsRef.current[nextMode] = true;
      setActiveModeHint(MODE_FIRST_HINTS[nextMode]);
    } else {
      setActiveModeHint(null);
    }
  };

  const handleCancelEditMode = () => {
    const draft = editDraftRef.current;
    const wasZone = canvasEditMode === 'select_zone';
    updateProject((p) => ({
      ...p,
      ...(draft ? { im: draft.im, layers: draft.layers } : {}),
      ...(wasZone ? { selectedEffectLayerId: null } : {}),
    }));
    editDraftRef.current = null;
    setModeUndoStack([]);
    setModeRedoStack([]);
    setCanvasEditMode(null);
    setSelMode(false);
    setCutoutMode(false);
    setActiveModeHint(null);
  };

  const handleApplyEditMode = () => {
    const modeLabelMap: Record<CanvasEditMode, string> = {
      cutout: '抠图',
      lineart: '线稿',
      adjust: '调色',
      select_zone: '选区',
    };
    const label = canvasEditMode ? modeLabelMap[canvasEditMode] : '编辑';
    const wasZone = canvasEditMode === 'select_zone';
    commitActiveEditModeSilent();
    if (wasZone) {
      updateProject((p) => ({
        ...p,
        selectedEffectLayerId: null,
      }));
    }
    setCanvasEditMode(null);
    setSelMode(false);
    setCutoutMode(false);
    setActiveModeHint(null);
    toast(`已应用${label}修改`);
  };

  const handleModeUndo = () => {
    if (modeUndoStack.length === 0) return;
    const prevSnap = modeUndoStack[modeUndoStack.length - 1];
    const curSnap = {
      im: JSON.parse(JSON.stringify(activeProject.im)),
      layers: JSON.parse(JSON.stringify(activeProject.layers)),
    };
    setModeUndoStack((s) => s.slice(0, -1));
    setModeRedoStack((s) => [curSnap, ...s.slice(0, 20)]);
    updateProject((p) => ({ ...p, im: prevSnap.im, layers: prevSnap.layers }));
  };

  const handleModeRedo = () => {
    if (modeRedoStack.length === 0) return;
    const nextSnap = modeRedoStack[0];
    const curSnap = {
      im: JSON.parse(JSON.stringify(activeProject.im)),
      layers: JSON.parse(JSON.stringify(activeProject.layers)),
    };
    setModeRedoStack((s) => s.slice(1));
    setModeUndoStack((s) => [...s.slice(-20), curSnap]);
    updateProject((p) => ({ ...p, im: nextSnap.im, layers: nextSnap.layers }));
  };

  const pushModeUndoPoint = () => {
    setModeUndoStack((s) => [
      ...s.slice(-20),
      {
        im: JSON.parse(JSON.stringify(activeProject.im)),
        layers: JSON.parse(JSON.stringify(activeProject.layers)),
      },
    ]);
    setModeRedoStack([]);
  };

  // On-Canvas Manual Cutout Mode (routes into unified canvasEditMode)
  const handleStartCanvasCutout = () => {
    handleEnterEditMode('cutout');
  };

  const handleUpdateIm = (updater: (im: ImageOps) => ImageOps, commit = false) => {
    if (canvasEditMode) {
      pushModeUndoPoint();
      updateProject((p) => ({ ...p, im: updater(p.im) }));
      return;
    }
    updateProject((p) => ({
      ...p,
      history: commit ? pushHistory(p) : p.history,
      future: commit ? [] : p.future,
      im: updater(p.im),
    }));
  };

  const handleSelectEffectLayer = (id: number | null) => {
    if (id !== null) {
      if (canvasEditMode !== 'select_zone') {
        editDraftRef.current = {
          im: JSON.parse(JSON.stringify(activeProject.im)),
          layers: JSON.parse(JSON.stringify(activeProject.layers)),
        };
        setModeUndoStack([]);
        setModeRedoStack([]);
      }
      updateProject((p) => ({
        ...p,
        activeLayerId: id,
        selectedEffectLayerId: id,
        selectedId: null,
        selectedIds: [],
      }));
      setRail('layers');
      setCropMode(false);
      setBoardSettingsOpen(false);
      setCanvasTool('select');
      setCutoutMode(false);
      setCanvasEditMode('select_zone');
      setSelMode(true);
    } else {
      updateProject((p) => ({ ...p, selectedEffectLayerId: null }));
      if (canvasEditMode === 'select_zone') {
        setCanvasEditMode(null);
        setSelMode(false);
      }
    }
  };

  // Run real pixel-based smart auto-selection on a target effect layer
  const handleAutoSelectEffect = useCallback(
    (layerId: number, mode: 'auto' | 'subject' | 'full' = 'auto', imgUrlOverride?: string) => {
      const targetTabId = activeTabId;
      const targetProject = tabs.find((t) => t.id === targetTabId) ?? tabs[0];
      const layer = targetProject?.layers.find((l) => l.id === layerId);
      const srcUrl = imgUrlOverride ?? targetProject?.im.src;
      if (!layer || !srcUrl) return;

      setSelMode(true);
      setSelTool('wand');
      setSelErase(false);
      detectSmartEffectSelection(srcUrl, layer.fx, mode).then((seeds) => {
        setTabs((prev) =>
          prev.map((t) =>
            t.id === targetTabId
              ? {
                  ...t,
                  activeLayerId: layerId,
                  selectedEffectLayerId: layerId,
                  selectedId: null,
                  layers: t.layers.map((l) =>
                    l.id === layerId
                      ? { ...l, vis: true, seeds, dots: [], rects: [], lassos: [], autoMode: mode }
                      : l
                  ),
                }
              : t
          )
        );
      });
    },
    [activeTabId, tabs]
  );

  const handleToggleManualEffectSelect = (layerId: number) => {
    const isCurrentlyEditingThis = selMode && activeProject.activeLayerId === layerId;
    if (isCurrentlyEditingThis) {
      setSelMode(false);
      toast('已退出手动选区调节');
      return;
    }
    updateProject((p) => ({
      ...p,
      activeLayerId: layerId,
      selectedEffectLayerId: layerId,
      selectedId: null,
      layers: p.layers.map((l) => (l.id === layerId ? { ...l, autoMode: 'manual' } : l)),
    }));
    setOpenAcc({
      tf: false,
      shapeProps: false,
      codeProps: false,
      brailleProps: false,
      font: false,
      stroke: false,
      pp: false,
      lzp: false,
    });
    setCutoutMode(false);
    setCropMode(false);
    setSelMode(true);
    setSelTool('brush');
    setSelErase(false);
    toast('已开启手动调节：可在画布上涂抹或魔棒点选微调选区');
  };

  const handleClearEffectLayer = (layerId: number) => {
    handleUpdateLayer(layerId, (l) => ({
      ...l,
      seeds: [],
      dots: [],
      rects: [],
      lassos: [],
      channelMapUrl: null,
      channelMapName: undefined,
      inverted: false,
      autoMode: 'manual',
    }));
    toast('已清空当前效果选区');
  };

  const handleSwitchEffectLayerKind = (layerId: number, nextFx: EffectKind) => {
    handleUpdateLayer(layerId, (l) => ({ ...l, fx: nextFx, params: {} }));
    toast(`已切换效果类型：${nextFx}`);
  };

  // Ensure the active craft's default effect layer exists & has smart auto-selected regions
  const ensureCraftEffectForStep = useCallback(() => {
    const craft = CRAFT_CASES.find((c) => c.id === activeProject.recId);
    if (!craft) return;
    const hasImg = activeProject.objects.some((o) => o.visible && o.kind === 'image');
    if (!hasImg) return;

    if (craft.defaultFx) {
      const fx = craft.defaultFx;
      const existing = activeProject.layers.find((l) => l.fx === fx);
      const targetTabId = activeTabId;
      const imgUrl = activeProject.im.src;

      if (existing) {
        updateProject((p) => ({
          ...p,
          activeLayerId: existing.id,
          selectedEffectLayerId: existing.id,
          selectedId: null,
        }));
        if (existing.seeds.length === 0 && existing.dots.length === 0) {
          detectSmartEffectSelection(imgUrl, fx, 'auto').then((seeds) => {
            setTabs((prev) =>
              prev.map((t) =>
                t.id === targetTabId
                  ? {
                      ...t,
                      layers: t.layers.map((l) =>
                        l.id === existing.id
                          ? { ...l, vis: true, seeds, autoMode: 'auto' }
                          : l
                      ),
                    }
                  : t
              )
            );
          });
        }
      } else {
        const newId = layerUidRef.current++;
        const newLayer: EffectLayer = {
          id: newId,
          fx,
          vis: true,
          seeds: [],
          dots: [],
          params: {},
          autoMode: 'auto',
        };
        updateProject((p) => ({
          ...p,
          layers: [...p.layers, newLayer],
          activeLayerId: newId,
          selectedEffectLayerId: newId,
          selectedId: null,
        }));
        detectSmartEffectSelection(imgUrl, fx, 'auto').then((seeds) => {
          setTabs((prev) =>
            prev.map((t) =>
              t.id === targetTabId
                ? {
                    ...t,
                    layers: t.layers.map((l) =>
                      l.id === newId ? { ...l, seeds, autoMode: 'auto' } : l
                    ),
                  }
                : t
            )
          );
        });
      }
      setCutoutMode(false);
      setCropMode(false);
      setSelMode(true);
      setSelTool('wand');
      setSelErase(false);
      return;
    }

    if (craft.imageTools.includes('depth') && activeProject.im.dp.gen !== 2) {
      updateProject((p) => ({
        ...p,
        selectedId: null,
        selectedEffectLayerId: null,
        pp: { ...p.pp, printMode: 'relief' },
        im: { ...p.im, dp: { ...p.im.dp, gen: 2 } },
      }));
    }
  }, [activeProject.recId, activeProject.objects, activeProject.layers, activeProject.im.src, activeProject.im.dp.gen, activeTabId]);

  // Effect Region Layers (universally available across both free-edit and case guides)
  const handleAddEffectLayer = (fx: EffectKind, initialParams?: Record<string, number>) => {
    const hasImg = activeProject.objects.some((o) => o.kind === 'image');
    if (!hasImg) {
      toast('请先在画布中导入图片');
      return;
    }
    const id = layerUidRef.current++;
    const targetTabId = activeTabId;
    const imgUrl = activeProject.im.src;
    const existingNums = activeProject.layers
      .map((l) => {
        const m = l.name?.match(/选区\s*(\d+)/);
        return m ? parseInt(m[1], 10) : 0;
      })
      .filter((n) => n > 0);
    const nextNum = Math.max(activeProject.layers.length, ...existingNums, 0) + 1;
    const newLayer: EffectLayer = {
      id,
      fx,
      name: `选区 ${nextNum}`,
      vis: true,
      seeds: [],
      dots: [],
      params: initialParams ? { ...initialParams } : {},
      autoMode: 'auto',
    };
    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      layers: [...p.layers, newLayer],
      activeLayerId: id,
      selectedEffectLayerId: id,
      selectedId: null,
      selectedIds: [],
      im:
        fx === '仿宝石'
          ? { ...p.im, dp: { ...p.im.dp, gen: 2, th: p.pp.reliefHeight > 0.4 ? p.pp.reliefHeight : 2.0 } }
          : p.im,
    }));
    if (canvasEditMode !== 'select_zone') {
      editDraftRef.current = {
        im: JSON.parse(JSON.stringify(activeProject.im)),
        layers: JSON.parse(JSON.stringify(activeProject.layers)),
      };
      setModeUndoStack([]);
      setModeRedoStack([]);
    }
    setCutoutMode(false);
    setCropMode(false);
    setRail('layers');
    setCanvasEditMode('select_zone');
    setSelMode(true);
    setSelTool('wand');
    setSelErase(false);
    detectSmartEffectSelection(imgUrl, fx, 'auto').then((seeds) => {
      setTabs((prev) =>
        prev.map((t) =>
          t.id === targetTabId
            ? {
                ...t,
                layers: t.layers.map((l) =>
                  l.id === id ? { ...l, seeds, autoMode: 'auto' } : l
                ),
              }
            : t
        )
      );
    });
  };

  const handleStartEffectSelection = (fx: EffectKind) => {
    const existing = activeProject.layers.find((l) => l.fx === fx);
    if (existing) {
      handleSelectEffectLayer(existing.id);
    } else {
      handleAddEffectLayer(fx);
    }
  };

  const handleApplyRecommendedEffect = (rec: TextureRecommendation) => {
    const id = layerUidRef.current++;
    const meta = EFFECTS_META[rec.effectKind];
    const params: Record<string, number> = {};

    meta.params.forEach((p, idx) => {
      if (p.type === 'slider') {
        params[p.label] = +rec.heightMm.toFixed(1);
      } else {
        const rawIdx = idx === 0 ? rec.choiceIndex : rec.secondaryChoiceIndex;
        const maxIdx = Math.max(0, (p.options?.length ?? 1) - 1);
        params[p.label] = Math.max(0, Math.min(maxIdx, rawIdx));
      }
    });

    // Build initial mask coverage matching the AI-recommended strategy so the effect renders immediately
    const seeds: EffectLayer['seeds'] = [];
    const dots: EffectLayer['dots'] = [];

    if (rec.coveragePreset === 'subject') {
      seeds.push({ nx: 0.5, ny: 0.56, tolerance: 40 });
      seeds.push({ nx: 0.48, ny: 0.44, tolerance: 36 });
    } else if (rec.coveragePreset === 'accent') {
      seeds.push({ nx: 0.34, ny: 0.28, tolerance: 38 });
      seeds.push({ nx: 0.5, ny: 0.48, tolerance: 32 });
    } else if (rec.coveragePreset === 'border') {
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const t = 0.08 + (i / steps) * 0.84;
        dots.push({ nx: t, ny: 0.09, r: 0.045 });
        dots.push({ nx: t, ny: 0.91, r: 0.045 });
        dots.push({ nx: 0.09, ny: t, r: 0.045 });
        dots.push({ nx: 0.91, ny: t, r: 0.045 });
      }
    } else {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          dots.push({ nx: 0.16 + c * 0.22, ny: 0.16 + r * 0.22, r: 0.16 });
        }
      }
    }

    const newLayer: EffectLayer = {
      id,
      fx: rec.effectKind,
      vis: true,
      seeds,
      dots,
      params,
    };

    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      layers: [...p.layers, newLayer],
      activeLayerId: id,
    }));

    const displayFx = rec.effectKind === '烫金' && rec.choiceIndex === 1 ? '烫银' : rec.effectKind;
    toast(`已一键应用辅助纹理「${rec.title}（${displayFx}）」至效果层，可在 3D 预览中查看`);
  };

  const handleUpdateLayer = (id: number, updater: (l: EffectLayer) => EffectLayer) => {
    if (canvasEditMode === 'select_zone') {
      pushModeUndoPoint();
    }
    updateProject((p) => ({
      ...p,
      layers: p.layers.map((l) => (l.id === id ? updater(l) : l)),
    }));
  };

  // Universal entry for adding a selection zone (works in both free-edit and case guides)
  const handleAddSelectionZone = () => {
    const primaryImg = activeProject.objects.find((o) => o.kind === 'image');
    if (!primaryImg) {
      handleFlashCoachTarget('canvas-empty-import');
      toast('请先在画布中导入图片');
      return;
    }
    const guideCraftId = activeProject.recId ?? activeProject.activeCraftMode ?? 'print';
    const guideFx = getEffectKindsForCraft(guideCraftId)[0];
    const lockedFx: EffectKind =
      guideFx ?? activeProject.layers[0]?.fx ?? getProjectLockedEffectKind(guideCraftId);
    const id = layerUidRef.current++;
    const targetTabId = activeTabId;
    const imgUrl = activeProject.im.src;
    // Compute strictly unique incrementing zone name ("选区 1", "选区 2", ...)
    const existingNums = activeProject.layers
      .map((l) => {
        const m = l.name?.match(/(?:选区|Ink)\s*(\d+)/);
        return m ? parseInt(m[1], 10) : 0;
      })
      .filter((n) => n > 0);
    const nextNum = Math.max(activeProject.layers.length, ...existingNums, 0) + 1;
    const zoneName = `Ink ${nextNum}`;
    const isFirstZone = activeProject.layers.length === 0;

    // Assign default spot ink channel matching craft or general UV spot stack (white / cmyk / varnish / fluo)
    const initialParams: Record<string, number> = { 层数: 1 };
    let resolvedFx: EffectKind = lockedFx;
    let spotInk: SpotInkChannel = 'varnish';
    if (guideCraftId === 'fluo' || lockedFx === '荧光') {
      const idx = (nextNum - 1) % 2;
      initialParams['荧光颜色'] = idx;
      resolvedFx = '荧光';
      spotInk = idx === 1 ? 'fluo_orange' : 'fluo_red';
    } else if (guideCraftId === 'foil' || lockedFx === '烫金') {
      initialParams['烫印效果'] = (nextNum - 1) % 3;
      resolvedFx = '烫金';
      spotInk = 'foil';
    } else if (guideCraftId === 'glow' || lockedFx === '夜光') {
      resolvedFx = '夜光';
      spotInk = 'glow';
    } else {
      const cycle: SpotInkChannel[] = ['varnish', 'cmyk', 'white'];
      spotInk = cycle[(nextNum - 1) % cycle.length];
      resolvedFx = '镜面';
    }

    const newLayer: EffectLayer = {
      id,
      fx: resolvedFx,
      spotInk,
      name: zoneName,
      vis: true,
      seeds: [],
      dots: [],
      params: initialParams,
      autoMode: isFirstZone ? 'auto' : 'manual',
    };

    if (canvasEditMode !== 'select_zone') {
      editDraftRef.current = {
        im: JSON.parse(JSON.stringify(activeProject.im)),
        layers: JSON.parse(JSON.stringify(activeProject.layers)),
      };
      setModeUndoStack([]);
      setModeRedoStack([]);
    }
    setCropMode(false);
    setBoardSettingsOpen(false);
    setCanvasTool('select');
    setCutoutMode(false);
    setRail('layers');
    setCanvasEditMode('select_zone');
    setSelMode(true);
    setSelTool('wand');
    setSelErase(false);

    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      pp: { ...p.pp, inkConfigMode: 'spot' },
      layers: [...p.layers, newLayer],
      activeLayerId: id,
      selectedEffectLayerId: id,
      selectedId: null,
      selectedIds: [],
      im:
        p.activeCraftMode === 'gem'
          ? { ...p.im, dp: { ...p.im.dp, gen: 2, th: p.pp.reliefHeight > 0.4 ? p.pp.reliefHeight : 2.0 } }
          : p.im,
    }));

    if (isFirstZone) {
      // Run smart initial subject pick ONLY for the first ink layer so it starts ready to refine
      detectSmartEffectSelection(imgUrl, resolvedFx, 'auto').then((seeds) => {
        setTabs((prev) =>
          prev.map((t) =>
            t.id === targetTabId
              ? {
                  ...t,
                  layers: t.layers.map((l) =>
                    l.id === id ? { ...l, seeds, autoMode: 'auto' } : l
                  ),
                }
              : t
          )
        );
      });
    }
  };

  // Entry from Print Parameters「墨水模式 -> 专色」into direct on-canvas spot editing + Left 图层 subset
  const handleEnterSpotMode = () => {
    const primaryImg = activeProject.objects.find((o) => o.kind === 'image');
    if (!primaryImg) {
      handleFlashCoachTarget('canvas-empty-import');
      toast('请先在画布中导入图片后再配置专色墨层');
      return;
    }
    if (activeProject.layers.length > 0) {
      const target =
        activeProject.layers.find((l) => l.id === activeProject.activeLayerId) ??
        activeProject.layers[activeProject.layers.length - 1];
      updateProject((p) => ({ ...p, pp: { ...p.pp, printMode: 'flat', inkConfigMode: 'spot' } }));
      handleSelectEffectLayer(target.id);
      return;
    }
    // Bootstrap clean 2-layer spot stack (bottom: CMYK, top: craft special ink or 光油)
    const guideCraftId = activeProject.recId ?? activeProject.activeCraftMode ?? 'print';
    const topSpot: SpotInkChannel =
      guideCraftId === 'fluo'
        ? 'fluo_red'
        : guideCraftId === 'glow'
        ? 'glow'
        : guideCraftId === 'foil'
        ? 'foil'
        : 'varnish';
    const topFx: EffectKind =
      topSpot === 'fluo_red'
        ? '荧光'
        : topSpot === 'glow'
        ? '夜光'
        : topSpot === 'foil'
        ? '烫金'
        : '镜面';
    const baseId = layerUidRef.current++;
    const topId = layerUidRef.current++;
    const targetTabId = activeTabId;
    const imgUrl = activeProject.im.src;
    const baseLayer: EffectLayer = {
      id: baseId,
      fx: '镜面',
      spotInk: 'cmyk',
      name: 'Ink 1',
      vis: true,
      seeds: [],
      dots: [],
      params: { 层数: 1 },
      autoMode: 'full',
      inverted: true,
    };
    const topLayer: EffectLayer = {
      id: topId,
      fx: topFx,
      spotInk: topSpot,
      name: 'Ink 2',
      vis: true,
      seeds: [],
      dots: [],
      params: topFx === '荧光' ? { 荧光颜色: 0, 层数: 1 } : { 层数: 1 },
      autoMode: 'auto',
    };
    if (canvasEditMode !== 'select_zone') {
      editDraftRef.current = {
        im: JSON.parse(JSON.stringify(activeProject.im)),
        layers: JSON.parse(JSON.stringify(activeProject.layers)),
      };
      setModeUndoStack([]);
      setModeRedoStack([]);
    }
    setCropMode(false);
    setBoardSettingsOpen(false);
    setCanvasTool('select');
    setCutoutMode(false);
    setRail('layers');
    setCanvasEditMode('select_zone');
    setSelMode(true);
    setSelTool('wand');
    setSelErase(false);
    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      pp: { ...p.pp, printMode: 'flat', inkConfigMode: 'spot' },
      layers: [baseLayer, topLayer],
      activeLayerId: topId,
      selectedEffectLayerId: topId,
      selectedId: null,
      selectedIds: [],
    }));
    detectSmartEffectSelection(imgUrl, topFx, 'auto').then((seeds) => {
      setTabs((prev) =>
        prev.map((t) =>
          t.id === targetTabId
            ? {
                ...t,
                layers: t.layers.map((l) =>
                  l.id === topId ? { ...l, seeds, autoMode: 'auto' } : l
                ),
              }
            : t
        )
      );
    });
  };

  const handleReorderEffectLayer = (fromId: number, toId: number) => {
    if (fromId === toId) return;
    updateProject((p) => {
      const fromIdx = p.layers.findIndex((l) => l.id === fromId);
      const toIdx = p.layers.findIndex((l) => l.id === toId);
      if (fromIdx < 0 || toIdx < 0) return p;
      const next = [...p.layers];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return {
        ...p,
        history: pushHistory(p),
        future: [],
        layers: next,
      };
    });
  };

  const handleMoveEffectLayer = (id: number, dir: 'up' | 'down') => {
    // Remember: Left panel renders layers top-to-bottom (reversed), so visual 'up' = higher index (printed later / on top)
    updateProject((p) => {
      const idx = p.layers.findIndex((l) => l.id === id);
      if (idx < 0) return p;
      const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= p.layers.length) return p;
      const next = [...p.layers];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return {
        ...p,
        history: pushHistory(p),
        future: [],
        layers: next,
      };
    });
  };

  const handleDuplicateLayer = (id: number) => {
    const src = activeProject.layers.find((l) => l.id === id);
    if (!src) return;
    const newId = layerUidRef.current++;
    const existingNums = activeProject.layers
      .map((l) => {
        const m = l.name?.match(/(?:选区|Ink)\s*(\d+)/);
        return m ? parseInt(m[1], 10) : 0;
      })
      .filter((n) => n > 0);
    const nextNum = Math.max(activeProject.layers.length, ...existingNums, 0) + 1;
    const cloned: EffectLayer = {
      ...JSON.parse(JSON.stringify(src)),
      id: newId,
      name: `Ink ${nextNum}`,
      vis: true,
    };
    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      layers: [...p.layers, cloned],
      activeLayerId: newId,
      selectedEffectLayerId: newId,
      selectedId: null,
      selectedIds: [],
    }));
    setRail('layers');
    setCanvasEditMode('select_zone');
    setSelMode(true);
    toast(`已复制为「${cloned.name}」`);
  };

  // B.3: Delete zone with 5-second Undo Toast
  const handleRemoveLayer = (id: number) => {
    const targetIdx = activeProject.layers.findIndex((l) => l.id === id);
    const target = targetIdx >= 0 ? activeProject.layers[targetIdx] : null;
    if (!target) return;
    const backup: EffectLayer = JSON.parse(JSON.stringify(target));
    const displayName = backup.name || `选区 ${targetIdx + 1}`;
    const remainingLayers = activeProject.layers.filter((l) => l.id !== id);
    const fallbackActiveId = remainingLayers[Math.min(targetIdx, remainingLayers.length - 1)]?.id ?? null;
    updateProject((p) => {
      const nextLayers = p.layers.filter((l) => l.id !== id);
      const nextFallback = nextLayers[Math.min(targetIdx, nextLayers.length - 1)]?.id ?? null;
      return {
        ...p,
        history: pushHistory(p),
        future: [],
        layers: nextLayers,
        activeLayerId: p.activeLayerId === id ? nextFallback : p.activeLayerId,
        selectedEffectLayerId:
          p.selectedEffectLayerId === id ? nextFallback : p.selectedEffectLayerId,
      };
    });
    if (
      activeProject.activeLayerId === id &&
      canvasEditMode === 'select_zone' &&
      fallbackActiveId === null
    ) {
      setCanvasEditMode(null);
      setSelMode(false);
    }
    toast(`已删除「${displayName}」`, {
      undoLabel: '撤销',
      durationMs: 5000,
      onUndo: () => {
        updateProject((p) => {
          if (p.layers.some((l) => l.id === backup.id)) return p;
          const next = [...p.layers];
          next.splice(Math.min(targetIdx, next.length), 0, backup);
          return {
            ...p,
            layers: next,
            activeLayerId: backup.id,
          };
        });
        setToastState(null);
      },
    });
  };

  // C.3: In-place AI dropdown actions from image toolbar (replaces image, undoable)
  const handleRunImageAiAction = (action: ImageAiAction) => {
    if (action === 'remove_bg') {
      handleQuickAi('cutout');
    } else if (action === 'upscale') {
      handleQuickAi('upscale');
    } else if (action === 'extract_lineart') {
      handleQuickAi('lineart');
    } else if (action === 'gen_depth') {
      handleQuickAi('depth');
    } else if (action === 'style_transfer') {
      updateProject((p) => ({
        ...p,
        history: pushHistory(p),
        future: [],
        im: {
          ...p.im,
          adj: {
            ...p.im.adj,
            ct: Math.min(60, p.im.adj.ct + 14),
            sat: Math.min(70, p.im.adj.sat + 24),
            temp: Math.min(40, (p.im.adj.temp ?? 0) + 12),
          },
        },
      }));
      toast('AI 风格转换已应用，可按 Ctrl+Z 撤销');
    } else if (action === 'magic_erase') {
      updateProject((p) => ({
        ...p,
        history: pushHistory(p),
        future: [],
        im: {
          ...p.im,
          smartCutout: true,
          adj: { ...p.im.adj, br: Math.min(40, p.im.adj.br + 4) },
        },
      }));
      toast('AI 魔法擦除已完成，可按 Ctrl+Z 撤销');
    }
  };

  // G.7: Apply batch replacement with a single Undo snapshot
  const handleApplyBatchReplace = (opts: {
    items: BatchPreviewItem[];
    zonePolicy: 'keep' | 'clear';
  }) => {
    if (opts.items.length === 0) return;
    const map = new Map<string, BatchPreviewItem>(opts.items.map((it) => [it.targetId, it]));
    updateProject((p) => {
      let nextIm = p.im;
      const nextObjects = p.objects.map((o) => {
        const rep = map.get(o.id);
        if (!rep) return o;
        const isPrimary = o.kind === 'image' && !o.imageUrl;
        if (isPrimary) {
          nextIm = { ...p.im, src: rep.url };
        }
        return {
          ...o,
          name: rep.name.replace(/\.[^/.]+$/, '') || o.name,
          imageUrl: isPrimary ? undefined : rep.url,
          imageFit: rep.fit,
          imageMeta: { w: rep.w, h: rep.h },
        };
      });
      return {
        ...p,
        history: pushHistory(p),
        future: [],
        im: nextIm,
        objects: nextObjects,
        layers: opts.zonePolicy === 'clear' ? [] : p.layers,
        activeLayerId: opts.zonePolicy === 'clear' ? null : p.activeLayerId,
      };
    });
    setBatchPreview(null);
    toast(`已批量替换 ${opts.items.length} 张图片，按 Ctrl+Z 可一键撤销`);
  };

  // Quick AI Actions
  const handleQuickAi = (
    kind: 'cutout' | 'lineart' | 'adjust' | 'depth' | 'upscale' | 'vectorize'
  ) => {
    if (kind === 'cutout') {
      updateProject((p) => ({
        ...p,
        history: pushHistory(p),
        future: [],
        im: { ...p.im, smartCutout: true },
      }));
      toast('AI 已一键抠除四周背景，保留主体图案');
    } else if (kind === 'lineart') {
      updateProject((p) => ({
        ...p,
        history: pushHistory(p),
        future: [],
        im: { ...p.im, line: { ...p.im.line, on: true, dt: 60 } },
      }));
      toast('AI 已一键提取清晰线稿');
    } else if (kind === 'adjust') {
      updateProject((p) => ({
        ...p,
        history: pushHistory(p),
        future: [],
        im: { ...p.im, adj: { ...p.im.adj, br: 6, ct: 18, sat: 12 } },
      }));
      toast('AI 已自动优化亮度、对比度与色彩通透度');
    } else if (kind === 'depth') {
      updateProject((p) => {
        const nextHeight = p.pp.reliefHeight > 0.4 ? p.pp.reliefHeight : 1.5;
        return {
          ...p,
          history: pushHistory(p),
          future: [],
          pp: { ...p.pp, printMode: 'relief', reliefHeight: nextHeight },
          im: { ...p.im, dp: { ...p.im.dp, gen: 2, src: 2, th: nextHeight } },
        };
      });
      toast('AI 高度图已自动生成，可在右侧调整高度或打开编辑器微调');
    } else if (kind === 'upscale') {
      updateProject((p) => ({
        ...p,
        im: { ...p.im, upscaled: true, adj: { ...p.im.adj, ct: Math.min(50, p.im.adj.ct + 6) } },
      }));
      toast('AI 超分放大完成：输出分辨率已提升至 300 DPI 打印标准');
    } else if (kind === 'vectorize') {
      const imgObj = activeProject.objects.find((o) => o.kind === 'image');
      const ox = (imgObj?.x ?? 78) - 8;
      const oy = (imgObj?.y ?? 86) - 8;
      const ow = (imgObj?.w ?? 244) + 16;
      const oh = (imgObj?.h ?? 312) + 16;
      handleAddObject({
        id: `vec-${Date.now()}`,
        name: 'AI 矢量化外轮廓',
        kind: 'path',
        x: ox,
        y: oy,
        w: ow,
        h: oh,
        rotation: 0,
        opacity: 100,
        visible: true,
        locked: false,
        process: activeProject.dev,
        closed: true,
        fill: 'none',
        strokeEnabled: true,
        strokeColor: '#c2410c',
        strokeWidth: 2,
        points: [
          { x: ow * 0.12, y: 2 },
          { x: ow * 0.88, y: 2 },
          { x: ow - 2, y: oh * 0.12 },
          { x: ow - 2, y: oh * 0.88 },
          { x: ow * 0.88, y: oh - 2 },
          { x: ow * 0.12, y: oh - 2 },
          { x: 2, y: oh * 0.88 },
          { x: 2, y: oh * 0.12 },
        ],
      });
      toast('AI 矢量化完成：已沿主体生成可编辑激光外轮廓路径');
    }
  };

  // Mini-Apps Real Actions
  const handleApplyAppAction = (action: string, params: Record<string, any>) => {
    const b = getActiveBed();
    const target =
      activeProject.objects.find((o) => o.id === activeProject.selectedId) ??
      activeProject.objects[0];

    if (action === 'grid') {
      if (!target) return toast('请先选中一个对象');
      const { rows, cols, gap } = params;
      const newObjs: CanvasObject[] = [];
      const itemW = Math.min(target.w, (b.w - 24 - gap * (cols - 1)) / cols);
      const itemH = (target.h / target.w) * itemW;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r === 0 && c === 0) continue;
          newObjs.push({
            ...JSON.parse(JSON.stringify(target)),
            id: `grid-${Date.now()}-${r}-${c}`,
            name: `${target.name} (${r + 1},${c + 1})`,
            x: +(b.x + 12 + c * (itemW + gap)).toFixed(1),
            y: +(b.y + 12 + r * (itemH + gap)).toFixed(1),
            w: +itemW.toFixed(1),
            h: +itemH.toFixed(1),
            imageUrl: target.kind === 'image' ? target.imageUrl || activeProject.im.src : undefined,
          });
        }
      }
      updateProject((p) => ({
        ...p,
        history: pushHistory(p),
        future: [],
        objects: [
          ...p.objects.map((o) =>
            o.id === target.id
              ? { ...o, x: +(b.x + 12).toFixed(1), y: +(b.y + 12).toFixed(1), w: +itemW.toFixed(1), h: +itemH.toFixed(1) }
              : o
          ),
          ...newObjs,
        ],
      }));
      toast(`已生成 ${rows} × ${cols} 网格阵列`);
    } else if (action === 'ring') {
      if (!target) return toast('请先选中一个对象');
      const { count, radius } = params;
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const sz = Math.min(54, target.w, target.h);
      const copies: CanvasObject[] = [];
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2;
        copies.push({
          ...JSON.parse(JSON.stringify(target)),
          id: `ring-${Date.now()}-${i}`,
          name: `${target.name} #${i + 1}`,
          x: +(cx + Math.cos(ang) * radius - sz / 2).toFixed(1),
          y: +(cy + Math.sin(ang) * radius - sz / 2).toFixed(1),
          w: sz,
          h: sz,
          rotation: Math.round((ang * 180) / Math.PI + 90),
          imageUrl: target.kind === 'image' ? target.imageUrl || activeProject.im.src : undefined,
        });
      }
      updateProject((p) => ({
        ...p,
        history: pushHistory(p),
        future: [],
        objects: [...p.objects, ...copies],
      }));
      toast(`已生成 ${count} 枚环形阵列`);
    } else if (action === 'code') {
      const isQr = params.codeType === 'qr';
      handleAddObject({
        id: `code-${Date.now()}`,
        name: isQr ? `二维码 · ${params.codeValue}` : `条形码 · ${params.codeValue}`,
        kind: 'barcode',
        codeType: params.codeType,
        codeValue: params.codeValue,
        x: b.x + b.w - (isQr ? 92 : 148),
        y: b.y + b.h - (isQr ? 92 : 66),
        w: isQr ? 78 : 134,
        h: isQr ? 78 : 50,
        rotation: 0,
        opacity: 100,
        visible: true,
        locked: false,
        process: activeProject.dev,
      });
      toast(`已插入${isQr ? '二维码' : '条形码'}到画布`);
    } else if (action === 'braille') {
      handleAddObject({
        id: `braille-${Date.now()}`,
        name: `盲文点阵 · ${params.text}`,
        kind: 'braille',
        brailleText: params.text,
        x: b.x + 28,
        y: b.y + b.h - 56,
        w: Math.min(b.w - 56, Math.max(90, params.text.length * 22)),
        h: 36,
        rotation: 0,
        opacity: 100,
        visible: true,
        locked: false,
        process: 'e',
      });
      toast('已生成盲文点阵（可配合浮雕模式打印触感凸点）');
    } else if (action === 'nest') {
      updateProject((p) => {
        let curX = b.x + 12;
        let curY = b.y + 12;
        let rowH = 0;
        const nextObjs = p.objects.map((o) => {
          const nw = Math.min(o.w, b.w - 24);
          const nh = (o.h / o.w) * nw;
          if (curX + nw > b.x + b.w - 10) {
            curX = b.x + 12;
            curY += rowH + 10;
            rowH = 0;
          }
          const placed = { ...o, x: +curX.toFixed(1), y: +curY.toFixed(1), w: +nw.toFixed(1), h: +nh.toFixed(1) };
          curX += nw + 10;
          rowH = Math.max(rowH, nh);
          return placed;
        });
        return { ...p, history: pushHistory(p), future: [], objects: nextObjs };
      });
      toast('智能排料完成：对象已按紧凑网格自动排版');
    } else if (action === 'fill') {
      if (!target) return toast('请先选中要铺满的对象');
      const cols = 3;
      const rows = 3;
      const gap = 10;
      const itemW = (b.w - 24 - gap * (cols - 1)) / cols;
      const itemH = Math.min((b.h - 24 - gap * (rows - 1)) / rows, (target.h / target.w) * itemW);
      const tiled: CanvasObject[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          tiled.push({
            ...JSON.parse(JSON.stringify(target)),
            id: `fill-${Date.now()}-${r}-${c}`,
            name: `${target.name} #${r * cols + c + 1}`,
            x: +(b.x + 12 + c * (itemW + gap)).toFixed(1),
            y: +(b.y + 12 + r * (itemH + gap)).toFixed(1),
            w: +itemW.toFixed(1),
            h: +itemH.toFixed(1),
            imageUrl: target.kind === 'image' ? target.imageUrl || activeProject.im.src : undefined,
          });
        }
      }
      updateProject((p) => ({
        ...p,
        history: pushHistory(p),
        future: [],
        objects: tiled,
        selectedId: null,
      }));
      toast(`已按 3 × 3 批量铺满当前平台`);
    }
  };

  // Entry from Left Flow Step 2 directly into Left 图层 (showing image-nested zones) + ZoneSelectionModal
  const handleEnterCanvasZonePick = () => {
    const primaryImg = activeProject.objects.find((o) => o.kind === 'image');
    if (!primaryImg) {
      handleFlashCoachTarget('canvas-empty-import');
      toast('请先导入图案后再圈选工艺区域');
      return;
    }
    const existing = activeProject.layers[0];
    if (existing) {
      handleSelectEffectLayer(existing.id);
      return;
    }
    handleAddSelectionZone();
  };

  // Device Job Dispatch & Queue (enforces Iron Law #3 ink check + lightweight pre-start modal for temp issues)
  const dispatchJobNow = () => {
    const effectiveCraftId =
      activeProject.activeCraftMode ??
      activeProject.recId ??
      (activeProject.dev === 'e' ? 'print' : 'engr');
    const craft = CRAFT_CASES.find((c) => c.id === effectiveCraftId);
    const isNacreStage2 =
      effectiveCraftId === 'nacre' &&
      (currentStepId === 'second_print' || !!activeProject.nacreStage1Done);
    const nacreStage: 1 | 2 | undefined =
      effectiveCraftId === 'nacre' ? (isNacreStage2 ? 2 : 1) : undefined;

    const stageMsg =
      effectiveCraftId === 'nacre'
        ? nacreStage === 2
          ? `已下发仿螺钿第 2/2 步（表层彩印）至 ${activeDevice.name}`
          : `已下发仿螺钿第 1/2 步（底色与贴合胶），印完后请取出覆膜再放回对位`
        : effectiveCraftId === 'foil'
        ? `已下发冷烫印胶任务至 ${activeDevice.name}，印完后将提示覆膜机冷裱步骤`
        : `已下发「${craft?.name ?? '当前项目'}」至 ${activeDevice.name}，开始加工`;

    const totalEstMin = preflight.totalMinutes;
    setPreStartConfirmOpen(false);
    setDevices((prev) =>
      prev.map((d) =>
        d.id === activeDevice.id
          ? {
              ...d,
              connected: true,
              job: {
                running: true,
                paused: false,
                progress: 0,
                projectName: activeProject.name,
                craftName: craft?.name ?? '自由创作',
                craftId: effectiveCraftId,
                nacreStage,
                hasAfterStep: !!craft?.steps.includes('after'),
                totalMinutes: totalEstMin,
                stageLabel:
                  effectiveCraftId === 'nacre'
                    ? nacreStage === 2
                      ? '表层彩色打印中'
                      : '底色与贴合胶打印中'
                    : activeProject.dev === 'e'
                    ? 'UV 打印中'
                    : '激光加工中',
              },
            }
          : d
      )
    );
    setSelectedDevId(activeDevice.id);
    toast(stageMsg);
  };

  const handleStartJob = () => {
    if (!preflight.canStart && preflight.blocking[0]) {
      handleFlashBlocker(preflight.blocking[0]);
      return;
    }
    if (preflight.tempIssues.length > 0) {
      setPreStartConfirmOpen(true);
      return;
    }
    dispatchJobNow();
  };

  const handlePauseResumeJob = (devId: string) => {
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== devId || !d.job) return d;
        const nextPaused = !d.job.paused;
        toast(nextPaused ? `${d.name} 加工已暂停` : `${d.name} 加工已继续`);
        return { ...d, job: { ...d.job, paused: nextPaused } };
      })
    );
  };

  const handleCancelJob = (devId: string) => {
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== devId || !d.job) return d;
        toast(`已取消 ${d.name} 当前作业`);
        return { ...d, job: null };
      })
    );
  };

  const handleRefillWhiteInkResume = (devId: string) => {
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== devId) return d;
        return {
          ...d,
          inks: d.inks?.map((ink) => (ink.name.includes('白') ? { ...ink, pct: 85 } : ink)),
          job: d.job ? { ...d.job, paused: false, lowInkPaused: false } : d.job,
        };
      })
    );
    toast('已补充白墨并恢复加工');
  };

  const handleAddToQueue = () => {
    if (!preflight.inkCompatible) {
      toast('当前设备缺少本工艺所需墨水，请先前往设备页更换墨水配置');
      return;
    }
    const effectiveCraftId = activeProject.activeCraftMode ?? activeProject.recId ?? undefined;
    const craft = CRAFT_CASES.find((c) => c.id === effectiveCraftId);
    const mat = MATERIALS[activeProject.mat] ?? MATERIALS[0];
    setDevices((prev) =>
      prev.map((d) =>
        d.id === activeDevice.id
          ? {
              ...d,
              queue: [
                ...d.queue,
                {
                  id: `q-${Date.now()}`,
                  title: activeProject.name,
                  craftId: effectiveCraftId,
                  craftName: craft?.name ?? '自由创作',
                  material: mat.name,
                  estMinutes: preflight.totalMinutes,
                },
              ],
            }
          : d
      )
    );
    toast(`已将「${activeProject.name}」加入 ${activeDevice.name} 队列`);
  };

  const handleSaveRecipe = () => {
    const effectiveCraftId = activeProject.activeCraftMode ?? activeProject.recId ?? null;
    const craft = CRAFT_CASES.find((c) => c.id === effectiveCraftId);
    const mat = MATERIALS[activeProject.mat] ?? MATERIALS[0];
    const modeLabel =
      activeProject.pp.printMode === 'relief'
        ? `立体 ${activeProject.pp.reliefHeight.toFixed(1)}mm`
        : activeProject.pp.printMode === 'texture'
        ? '微纹理'
        : activeProject.pp.varnishPasses > 0
        ? activeProject.pp.varnishFinish === 'glossy'
          ? '高光亮面'
          : '细腻哑光'
        : '标准彩印';
    const recipe: SavedRecipe = {
      id: `rcp-${Date.now()}`,
      name: `${mat.name.slice(0, 5)} · ${craft?.name ?? modeLabel}`,
      craftId: effectiveCraftId ?? 'free',
      dev: activeProject.dev,
      materialIdx: activeProject.mat,
      thickness: activeProject.thickness,
      summary: `${mat.name} · ${modeLabel}`,
      pp: JSON.parse(JSON.stringify(activeProject.pp)),
      updatedAt: '刚刚保存',
    };
    setSavedRecipes((prev) => [recipe, ...prev.slice(0, 7)]);
    toast(`已存为我的配方：「${recipe.name}」，在自由创作模式可一键调用`);
  };

  // Iron Law #6: Silent parameter-pack apply (checks ink first, never clears artwork, never pops guide)
  const handleApplySavedRecipe = (recipe: SavedRecipe) => {
    const targetCraftId = recipe.craftId !== 'free' ? recipe.craftId : activeProject.activeCraftMode ?? 'print';
    if (activeDevice.type === 'e') {
      const compat = checkCraftInkCompatibility(targetCraftId, activeDevice);
      if (!compat.compatible) {
        setRecipeBlockedModal({
          recipeName: recipe.name,
          missingInks: compat.missingInks,
        });
        return;
      }
    }
    updateProject((p) => ({
      ...p,
      mat: recipe.materialIdx,
      thickness: recipe.thickness,
      activeCraftMode: targetCraftId,
      selectedPresetId: `saved:${recipe.id}`,
      recipeAppliedName: recipe.name,
      paramsCustomized: false,
      pp: recipe.pp ? { ...JSON.parse(JSON.stringify(recipe.pp)), useRecommended: false } : p.pp,
    }));
    toast(`已套用配方「${recipe.name}」，当前画布图案已保留`);
  };

  // Open Left AI Toolbar and auto-load the currently selected canvas image into its prompt box
  const openCanvasAiDialog = () => {
    const selectedImgObj =
      activeProject.objects.find(
        (o) => o.id === activeProject.selectedId && o.kind === 'image'
      ) ?? activeProject.objects.find((o) => o.kind === 'image');
    const targetSrc = selectedImgObj?.imageUrl || activeProject.im.src || '';
    const targetName = selectedImgObj?.name || activeProject.name || '当前画布图片';
    if (targetSrc) {
      setAiPanelRefImage({
        url: targetSrc,
        name: targetName,
        tick: Date.now(),
      });
    }
    setRail('ai');
  };

  const handleReplaceCanvasImageFromAi = (generatedUrl: string, promptUsed: string) => {
    const targetObjId = aiDialogTarget?.objId ?? null;
    updateProject((p) => {
      const targetObj = targetObjId
        ? p.objects.find((o) => o.id === targetObjId && o.kind === 'image')
        : p.objects.find((o) => o.kind === 'image');
      if (!targetObj) {
        return {
          ...p,
          history: pushHistory(p),
          future: [],
          im: { ...p.im, src: generatedUrl },
        };
      }
      const usesPerObjectUrl = Boolean(targetObj.imageUrl);
      return {
        ...p,
        history: pushHistory(p),
        future: [],
        im: usesPerObjectUrl ? p.im : { ...p.im, src: generatedUrl },
        objects: p.objects.map((o) =>
          o.id === targetObj.id
            ? {
                ...o,
                imageUrl: usesPerObjectUrl ? generatedUrl : undefined,
              }
            : o
        ),
      };
    });
    setAiDialogTarget(null);
    toast(
      promptUsed
        ? `已将 AI 生成图替换为画布原图（${promptUsed.slice(0, 14)}${promptUsed.length > 14 ? '…' : ''}）`
        : '已将 AI 生成图替换为画布原图'
    );
  };

  const currentCraft = CRAFT_CASES.find((c) => c.id === activeProject.recId) ?? null;
  const currentStepId = currentCraft?.steps[activeProject.step] ?? null;
  const activeCraftStep = null;
  const stepHint = null;

  // Single Source of Truth for Start Job readiness
  const preflight = useMemo(
    () => evaluateJobPreflight(activeProject, activeDevice, currentCraft),
    [activeProject, activeDevice, currentCraft]
  );

  const handlePreflightAction = useCallback(
    (action: PreflightActionType) => {
      if (action === 'connect_device') {
        setDevices((prev) =>
          prev.map((d) => (d.id === activeDevice.id ? { ...d, connected: true } : d))
        );
        toast(`已连接 ${activeDevice.name}`);
      } else if (action === 'goto_device_ink' || action === 'view_ink') {
        setSelectedDevId(activeDevice.id);
        setPage('dev');
      } else if (action === 'sync_platform') {
        const platList = PLATFORMS[activeProject.dev];
        const instIdx = Math.max(
          0,
          platList.findIndex((pl) => pl.id === activeDevice.installedPlatformId)
        );
        updateProject((p) => ({
          ...p,
          platIdx: { ...p.platIdx, [p.dev]: instIdx },
          scanned: false,
        }));
        toast(`已同步为设备当前平台「${platList[instIdx]?.name ?? '标准平台'}」`);
      } else if (action === 'switch_platform') {
        setBoardSettingsOpen(true);
      } else if (action === 'confirm_ink') {
        updateProject((p) => ({ ...p, inkConfirmed: true }));
        toast('已确认工艺墨盒就绪');
      } else if (action === 'skip_scan_continue') {
        updateProject((p) => ({ ...p, scanSkipped: true }));
        toast('已跳过扫描，按平台左下原点定位');
      } else if (action === 'open_material') {
        setBoardSettingsOpen(true);
      } else if (action === 'goto_step_image') {
        setRail('up');
        toast('请在左侧或画布导入图案');
      } else if (action === 'goto_step_place') {
        handleStartScan();
      } else if (action === 'goto_step_effect') {
        handleEnterCanvasZonePick();
      }
    },
    [
      activeDevice.id,
      activeDevice.name,
      activeDevice.installedPlatformId,
      activeProject.dev,
      currentCraft,
      toast,
      updateProject,
    ]
  );

  // Automatically reveal the corresponding Right Inspector interaction whenever the Craft Flow step changes
  useEffect(() => {
    if (!activeCraftStep || !currentCraft) return;
    if (
      activeCraftStep === 'place' ||
      activeCraftStep === 'raster' ||
      activeCraftStep === 'lent_face' ||
      activeCraftStep === 'preview' ||
      activeCraftStep === 'film_peel'
    ) {
      setSelMode(false);
      setCanvasEditMode(null);
      updateProject((p) =>
        p.selectedId || p.selectedEffectLayerId
          ? { ...p, selectedId: null, selectedIds: [], selectedEffectLayerId: null }
          : p
      );
      setOpenAcc({
        tf: false,
        shapeProps: false,
        codeProps: false,
        brailleProps: false,
        font: false,
        stroke: false,
        pp: activeProject.dev === 'e',
        lzp: activeProject.dev === 'r',
      });
    } else if (activeCraftStep === 'image') {
      setSelMode(false);
      setCanvasEditMode(null);
      updateProject((p) =>
        p.selectedEffectLayerId ? { ...p, selectedEffectLayerId: null } : p
      );
      setOpenAcc({
        tf: false,
        shapeProps: false,
        codeProps: false,
        brailleProps: false,
        font: false,
        stroke: false,
        pp: activeProject.dev === 'e',
        lzp: activeProject.dev === 'r',
      });
    } else if (activeCraftStep === 'effect') {
      setOpenAcc({
        tf: false,
        shapeProps: false,
        codeProps: false,
        brailleProps: false,
        font: false,
        stroke: false,
        pp: activeProject.dev === 'e',
        lzp: false,
      });
      if (!currentCraft.defaultFx) {
        setSelMode(false);
      }
    } else if (activeCraftStep === 'run' || activeCraftStep === 'second_print') {
      setSelMode(false);
      setCanvasEditMode(null);
      updateProject((p) =>
        p.selectedId || p.selectedEffectLayerId
          ? { ...p, selectedId: null, selectedIds: [], selectedEffectLayerId: null }
          : p
      );
      setOpenAcc({
        tf: false,
        shapeProps: false,
        codeProps: false,
        brailleProps: false,
        font: false,
        stroke: false,
        pp: activeProject.dev === 'e',
        lzp: activeProject.dev === 'r',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCraftStep, currentCraft?.id]);

  const hasPrimaryImageOnCanvas = activeProject.objects.some((o) => o.visible && o.kind === 'image');
  const hasValidEffectZone = activeProject.layers.some(
    (l) =>
      l.vis &&
      (l.seeds.length > 0 ||
        l.dots.length > 0 ||
        (l.rects?.length ?? 0) > 0 ||
        (l.lassos?.length ?? 0) > 0 ||
        !!l.channelMapUrl)
  );

  const requiredInkPackForCraft: DeviceInfo['inkPack'] | null =
    currentCraft?.id === 'fluo'
      ? 'fluorescent'
      : currentCraft?.id === 'foil' || currentCraft?.id === 'nacre'
      ? 'cold_foil'
      : currentCraft?.id === 'gem' ||
        currentCraft?.id === 'enamel' ||
        currentCraft?.id === 'relief_lent' ||
        currentCraft?.id === 'crystal'
      ? 'standard'
      : null;

  const targetInkLabelForCraft =
    requiredInkPackForCraft === 'fluorescent'
      ? '荧光墨水'
      : requiredInkPackForCraft === 'cold_foil'
      ? '冷烫专用光油'
      : '标准透明光油';

  const handleRetriggerCoach = useCallback(() => {}, []);

  // Step 2 NEVER auto-advances on import (lets user inspect 图案体检 and click 下一步).
  const whiteInkLow = false;
  void dismissedLowInk;

  return (
    <div className="h-full w-full flex flex-col bg-[var(--bg)] text-[var(--t1)] overflow-hidden relative">
      <TopBar
        page={page}
        setPage={setPage}
        tabs={tabs}
        activeTabId={activeTabId}
        onSelectTab={(id) => {
          setActiveTabId(id);
          setPage('work');
        }}
        onCloseTab={(id) => setDeleteConfirmTabId(id)}
        onRenameTab={handleRenameTab}
        onNewTab={() => setPage('home')}
        devices={devices}
        notifications={notifications}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onNotificationAction={(n) => {
          setNotifications((prev) =>
            prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
          );
          if (n.targetDevId) setSelectedDevId(n.targetDevId);
          if (n.targetPage) setPage(n.targetPage);
        }}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenUsageGuide={() => setUsageGuideOpen(true)}
        onMenuAction={(action: TopBarMenuAction) => {
          const ensureWork = () => {
            if (page !== 'work') setPage('work');
          };
          const targetObjId =
            activeProject.selectedId ||
            activeProject.objects.find((o) => o.visible)?.id ||
            null;
          const bed = getBedRect(activeProject);

          switch (action) {
            case 'file_new':
              handleCreateBlankProject('e');
              return;
            case 'file_import':
              ensureWork();
              setRail('up');
              toast('请在左侧面板选择或上传图片');
              return;
            case 'file_save':
              toast(`已保存项目「${activeProject.name}」`);
              return;
            case 'edit_undo':
              ensureWork();
              handleUndo();
              return;
            case 'edit_redo':
              ensureWork();
              handleRedo();
              return;
            case 'edit_duplicate':
              ensureWork();
              if (targetObjId) handleDuplicateObject(targetObjId);
              else toast('当前画布暂无可复制对象');
              return;
            case 'edit_delete':
              ensureWork();
              if (targetObjId) handleDeleteObject(targetObjId);
              else toast('当前画布暂无可删除对象');
              return;
            case 'arrange_center_h':
              ensureWork();
              if (!targetObjId) return;
              updateProject((p) => ({
                ...p,
                history: pushHistory(p),
                objects: p.objects.map((o) =>
                  o.id === targetObjId ? { ...o, x: Math.round(bed.x + (bed.w - o.w) / 2) } : o
                ),
              }));
              toast('已水平居中');
              return;
            case 'arrange_center_v':
              ensureWork();
              if (!targetObjId) return;
              updateProject((p) => ({
                ...p,
                history: pushHistory(p),
                objects: p.objects.map((o) =>
                  o.id === targetObjId ? { ...o, y: Math.round(bed.y + (bed.h - o.h) / 2) } : o
                ),
              }));
              toast('已垂直居中');
              return;
            case 'arrange_flip_h':
              ensureWork();
              if (!targetObjId) return;
              updateProject((p) => ({
                ...p,
                history: pushHistory(p),
                objects: p.objects.map((o) =>
                  o.id === targetObjId ? { ...o, flipH: !o.flipH } : o
                ),
              }));
              toast('已水平翻转');
              return;
            case 'arrange_flip_v':
              ensureWork();
              if (!targetObjId) return;
              updateProject((p) => ({
                ...p,
                history: pushHistory(p),
                objects: p.objects.map((o) =>
                  o.id === targetObjId ? { ...o, flipV: !o.flipV } : o
                ),
              }));
              toast('已垂直翻转');
              return;
            case 'arrange_front':
              ensureWork();
              if (!targetObjId) return;
              updateProject((p) => {
                const idx = p.objects.findIndex((o) => o.id === targetObjId);
                if (idx < 0 || idx === p.objects.length - 1) return p;
                const copy = [...p.objects];
                const [item] = copy.splice(idx, 1);
                copy.push(item);
                return { ...p, history: pushHistory(p), objects: copy };
              });
              toast('已置于顶层');
              return;
            case 'arrange_back':
              ensureWork();
              if (!targetObjId) return;
              updateProject((p) => {
                const idx = p.objects.findIndex((o) => o.id === targetObjId);
                if (idx <= 0) return p;
                const copy = [...p.objects];
                const [item] = copy.splice(idx, 1);
                copy.unshift(item);
                return { ...p, history: pushHistory(p), objects: copy };
              });
              toast('已置于底层');
              return;
            case 'obj_fit':
              ensureWork();
              if (!targetObjId) return;
              updateProject((p) => ({
                ...p,
                history: pushHistory(p),
                objects: p.objects.map((o) =>
                  o.id === targetObjId
                    ? {
                        ...o,
                        w: Math.round(bed.w * 0.72),
                        h: Math.round(bed.h * 0.72),
                        x: Math.round(bed.x + bed.w * 0.14),
                        y: Math.round(bed.y + bed.h * 0.14),
                      }
                    : o
                ),
              }));
              toast('已适配工作台尺寸');
              return;
            case 'obj_lock':
              ensureWork();
              if (!targetObjId) return;
              updateProject((p) => ({
                ...p,
                objects: p.objects.map((o) =>
                  o.id === targetObjId ? { ...o, locked: !o.locked } : o
                ),
              }));
              toast('已切换对象锁定状态');
              return;
            case 'obj_clear':
              ensureWork();
              updateProject((p) => ({
                ...p,
                history: pushHistory(p),
                objects: [],
                selectedId: null,
                selectedIds: [],
              }));
              toast('已清空画布对象');
              return;
            case 'text_add_title':
            case 'text_add_body': {
              ensureWork();
              const isTitle = action === 'text_add_title';
              const newId = `txt-${Date.now()}`;
              const textObj: CanvasObject = {
                id: newId,
                kind: 'text',
                name: isTitle ? '标题文字' : '正文文字',
                text: isTitle ? 'Longer Studio' : '点击编辑正文内容',
                fontFamily: 'system-ui, sans-serif',
                fontSize: isTitle ? 32 : 18,
                fontWeight: isTitle ? 700 : 400,
                fill: '#1A1817',
                x: Math.round(bed.x + bed.w * 0.25),
                y: Math.round(bed.y + bed.h * 0.42),
                w: Math.round(bed.w * 0.5),
                h: isTitle ? 48 : 32,
                rotation: 0,
                opacity: 100,
                visible: true,
                locked: false,
                lockAspect: false,
                process: activeProject.dev,
              };
              updateProject((p) => ({
                ...p,
                history: pushHistory(p),
                objects: [...p.objects, textObj],
                selectedId: newId,
                selectedIds: [newId],
              }));
              toast(isTitle ? '已添加标题文字' : '已添加正文文字');
              return;
            }
            case 'view_zoom_in':
              ensureWork();
              setZoom((z) => Math.min(250, z + 15));
              return;
            case 'view_zoom_out':
              ensureWork();
              setZoom((z) => Math.max(40, z - 15));
              return;
            case 'view_zoom_reset':
              ensureWork();
              setZoom(100);
              return;
          }
        }}
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
        userProfile={userProfile}
        onOpenAccount={() => setAccountModalOpen(true)}
        onToast={toast}
      />

      {page === 'home' && (
        <HomeView
          tabs={tabs}
          devices={devices}
          customImages={customImages}
          onLaunchPlugin={handleLaunchCraftPlugin}
          onCreateBlankProject={handleCreateBlankProject}
          onSelectTab={(id) => {
            setActiveTabId(id);
            setPage('work');
          }}
          onRenameTab={handleRenameTab}
          onDuplicateTab={(id) => {
            const src = tabs.find((t) => t.id === id);
            if (!src) return;
            const copy: ProjectTab = {
              ...JSON.parse(JSON.stringify(src)),
              id: `tab-${Date.now()}`,
              name: `${src.name} 副本`,
              updatedAt: '刚刚复制',
            };
            setTabs((prev) => [copy, ...prev]);
            toast(`已复制项目「${src.name}」`);
          }}
          onDeleteTab={(id) => setDeleteConfirmTabId(id)}
          onOpenSwitchDevice={(tabId) => setSwitchDeviceTabId(tabId)}
          onGoDevice={(devId) => {
            if (devId) setSelectedDevId(devId);
            setPage('dev');
          }}
          onApplyMaterial={(matIdx, thickness, matName) => {
            updateProject((p) => ({
              ...p,
              mat: matIdx,
              thickness,
              thicknessSource: 'manual',
            }));
            toast(`已将当前画布基材设为「${matName}」`);
          }}
          onToast={toast}
        />
      )}

      {page === 'work' && (
        <div className="flex-1 min-h-0 flex flex-col relative">
          {/* Calm notice ONLY after device ink config changed and current craft no longer matches */}
          {inkChangedNoticeOpen && !preflight.inkCompatible && (
            <div className="h-9 px-4 border-b border-amber-200 dark:border-amber-900/60 bg-amber-50/90 dark:bg-amber-950/50 text-[12px] text-amber-900 dark:text-amber-200 flex items-center justify-center gap-3 shrink-0">
              <span>
                当前墨水不支持「{getCraftPluginById(activeProject.activeCraftMode)?.title ?? '当前工艺'}」，已有图层已保留
              </span>
              <button
                type="button"
                onClick={() => {
                  setInkChangedNoticeOpen(false);
                  setSelectedDevId(activeDevice.id);
                  setPage('dev');
                }}
                className="font-medium text-[var(--ac)] hover:underline cursor-pointer"
              >
                去设备页换墨
              </button>
              <button
                type="button"
                onClick={() => setInkChangedNoticeOpen(false)}
                className="text-[var(--t2)] hover:text-[var(--t1)] cursor-pointer"
              >
                保留预览
              </button>
            </div>
          )}
          <div className="flex-1 min-h-0 flex relative">
          <LeftWorkspacePanel
            project={activeProject}
            tabs={tabs}
            onSelectTab={(id) => setActiveTabId(id)}
            onCreateCanvasTab={handleCreateBlankProject}
            device={activeDevice}
            rail={rail}
            setRail={setRail}
            canvasTool={canvasTool}
            setCanvasTool={setCanvasTool}
            activeShapeType={activeShapeType}
            setActiveShapeType={setActiveShapeType}
            customImages={customImages}
            scanning={scanning}
            selMode={selMode}
            setSelMode={setSelMode}
            activeAppTool={activeAppTool}
            setActiveAppTool={setActiveAppTool}
            onSelectCraft={handleSelectCraftInWork}
            onOpenGuide={() => {}}
            onOpenSubstrateGuide={() => setSubstrateGuideOpen(true)}
            onFocusInspectorSection={(sec) => {
              if (sec === 'pj' || sec === 'pp' || sec === 'lzp') {
                updateProject((p) => ({
                  ...p,
                  selectedId: null,
                  selectedIds: [],
                  selectedEffectLayerId: null,
                }));
              }
              setOpenAcc({
                tf: false,
                shapeProps: false,
                codeProps: false,
                brailleProps: false,
                font: false,
                stroke: false,
                pp: false,
                lzp: false,
                [sec]: true,
              });
            }}
            onOpenBoardSettings={() => setBoardSettingsOpen(true)}
            onUpdateProject={(fn) => updateProject(fn)}
            onSelectObject={(id) => handleSelectObject(id, false)}
            onSelectEffectLayer={handleSelectEffectLayer}
            onUpdateObject={handleUpdateObject}
            onAddObject={handleAddObject}
            onDeleteObject={handleDeleteObject}
            onDuplicateObject={handleDuplicateObject}
            onReorderObject={handleReorderObject}
            onAddEffectLayer={handleAddEffectLayer}
            onApplyRecommendedEffect={handleApplyRecommendedEffect}
            onActivateLayer={handleSelectEffectLayer}
            onAutoSelectEffect={handleAutoSelectEffect}
            onToggleManualEffectSelect={handleToggleManualEffectSelect}
            onEnsureCraftEffect={ensureCraftEffectForStep}
            onUpdateLayer={handleUpdateLayer}
            onRemoveLayer={handleRemoveLayer}
            onOpenEditor={(k) => {
              if (k === 'cutout') handleEnterEditMode('cutout');
              else if (k === 'lineart') handleEnterEditMode('lineart');
              else if (k === 'adjust') handleEnterEditMode('adjust');
              else setEditorKind(k);
            }}
            onStartCanvasCutout={handleStartCanvasCutout}
            onFocusReliefDepth={handleFocusReliefDepth}
            onOpenLenticular={() => setLenticularOpen(true)}
            onOpenCraftPlugin={(pid) => handleLaunchCraftPlugin(pid)}
            onStartScan={handleStartScan}
            onFitImageToContour={() => {
              const primary = activeProject.objects.find((o) => o.kind === 'image' && !o.imageUrl);
              if (primary) handleFillObjectToContour(primary.id);
              else toast('请先导入图片再对齐至工件轮廓');
            }}
            onConnectDevice={() => {
              setDevices((prev) =>
                prev.map((d) => (d.id === activeDevice.id ? { ...d, connected: true } : d))
              );
              toast(`已连接 ${activeDevice.name}`);
            }}
            onStartJob={handleStartJob}
            onQuickAi={handleQuickAi}
            onReplaceArtwork={handleImportArtwork}
            onImportArtworks={handleImportArtworks}
            recentImages={recentImages}
            onClearRecentImages={handleClearRecentImages}
            onApplyAppAction={handleApplyAppAction}
            onAddSelectionZone={handleAddSelectionZone}
            onDuplicateLayer={handleDuplicateLayer}
            onReorderEffectLayer={handleReorderEffectLayer}
            onMoveEffectLayer={handleMoveEffectLayer}
            onFlashCoachTarget={handleFlashCoachTarget}
            onRetriggerCoach={handleRetriggerCoach}
            onBatchPreviewChange={setBatchPreview}
            onApplyBatchReplace={handleApplyBatchReplace}
            onSelectObjects={handleSelectObjects}
            preflight={preflight}
            onPreflightAction={handlePreflightAction}
            onFlashBlocker={handleFlashBlocker}
            onOpenPreview={() => {
              setPreviewOpen(true);
              if (activeProject.recId) {
                updateProject((p) => (p.lentPreviewOk ? p : { ...p, lentPreviewOk: true }));
              }
            }}
            onSkipScan={handleSkipScan}
            onSimulateScanError={handleSimulateScanError}
            onFitToBed={handleFitToBed}
            onGoHome={() => {
              toast('当前草稿已自动保存，可随时从首页「继续上次」恢复');
              setPage('home');
            }}
            onGoDevice={() => {
              setSelectedDevId(activeDevice.id);
              setPage('dev');
            }}
            onOpenSaveRecipe={handleSaveRecipe}
            onReprintSame={handleStartJob}
            onEnterCanvasZonePick={handleEnterCanvasZonePick}
            aiRefImage={aiPanelRefImage}
            onClearAiRefImage={() => setAiPanelRefImage(null)}
            onToast={toast}
          />

          <StudioCanvas
            project={activeProject}
            device={activeDevice}
            activeCraftStep={activeCraftStep}
            canvasTool={canvasTool}
            setCanvasTool={setCanvasTool}
            activeShapeType={activeShapeType}
            canvasEditMode={canvasEditMode}
            onEnterEditMode={handleEnterEditMode}
            onCancelEditMode={handleCancelEditMode}
            onApplyEditMode={handleApplyEditMode}
            onModeUndo={handleModeUndo}
            onModeRedo={handleModeRedo}
            canModeUndo={modeUndoStack.length > 0}
            canModeRedo={modeRedoStack.length > 0}
            modeHintText={null}
            onDismissModeHint={() => setActiveModeHint(null)}
            cutoutTool={cutoutTool}
            setCutoutTool={setCutoutTool}
            cutoutBrush={cutoutBrush}
            cutoutTol={cutoutTol}
            selMode={selMode}
            setSelMode={setSelMode}
            selTool={selTool}
            setSelTool={setSelTool}
            selErase={selErase}
            setSelErase={setSelErase}
            selBrush={selBrush}
            setSelBrush={setSelBrush}
            selTol={selTol}
            setSelTol={setSelTol}
            cutoutMode={cutoutMode}
            onStartCanvasCutout={handleStartCanvasCutout}
            onExitCanvasCutout={handleApplyEditMode}
            onUpdateIm={handleUpdateIm}
            onStartEffectSelection={handleStartEffectSelection}
            onAddSelectionZone={handleAddSelectionZone}
            onSelectEffectLayer={handleSelectEffectLayer}
            zoom={zoom}
            setZoom={setZoom}
            scanning={scanning}
            boardSettingsOpen={boardSettingsOpen}
            setBoardSettingsOpen={setBoardSettingsOpen}
            compareOriginal={compareOriginal}
            onToggleCompareOriginal={() => setCompareOriginal((v) => !v)}
            cropMode={cropMode}
            onStartCrop={handleStartCanvasCrop}
            onCommitCrop={handleCommitCanvasCrop}
            onResetCrop={handleResetCanvasCrop}
            onCancelCrop={() => setCropMode(false)}
            hintText={stepHint}
            lowInkWarning={whiteInkLow}
            onDismissLowInk={() => setDismissedLowInk(true)}
            onGoFixInk={() => {
              setDismissedLowInk(true);
              setSelectedDevId('eprint-1');
              setPage('dev');
            }}
            onDismissHint={() => setDismissedHint(true)}
            onSelectObject={handleSelectObject}
            onSelectObjects={handleSelectObjects}
            onAlignObjects={handleAlignObject}
            onUpdateObject={handleUpdateObject}
            onUpdateObjects={handleUpdateObjects}
            onAddObject={handleAddObject}
            onDuplicateObject={handleDuplicateObject}
            onDeleteObject={handleDeleteObject}
            onReorderObject={handleReorderObject}
            onReorderObjectExtreme={handleReorderObjectExtreme}
            onUpdateLayer={handleUpdateLayer}
            onClearActiveLayer={() => {
              if (activeProject.activeLayerId === null) return;
              handleClearEffectLayer(activeProject.activeLayerId);
            }}
            onSwitchPlatform={(idx) => {
              const plat = PLATFORMS[activeProject.dev][idx];
              updateProject((p) => ({
                ...p,
                platIdx: { ...p.platIdx, [p.dev]: idx },
                scanned: false,
                scannedWorkpiece: null,
              }));
              if (plat) toast(`已切换画布平台：${plat.name}`);
            }}
            onChangeDeviceInstalledPlatform={(platId) => {
              const plat = PLATFORMS[activeDevice.type].find((p) => p.id === platId);
              setDevices((prev) =>
                prev.map((d) =>
                  d.id === activeDevice.id ? { ...d, installedPlatformId: platId } : d
                )
              );
              if (plat) toast(`设备端硬件检测已更新为：${plat.name}`);
            }}
            onUpdateRollLength={(nextLen) => {
              updateProject((p) => ({ ...p, rollLengthMm: nextLen }));
            }}
            onOpenMaterialGuide={handleOpenMaterialGuide}
            onScanSizeChange={(sz) =>
              updateProject((p) => ({ ...p, scanSize: sz, scanned: false, scannedWorkpiece: null }))
            }
            onStartScan={handleStartScan}
            onFillObjectToContour={handleFillObjectToContour}
            onImportArtwork={handleImportArtwork}
            onImportArtworks={handleImportArtworks}
            onUseCraftSampleImage={
              currentCraft
                ? () =>
                    handleImportArtwork(
                      customImages[currentCraft.id] ?? currentCraft.image,
                      `${currentCraft.name}示例图`
                    )
                : undefined
            }
            onFitToBed={handleFitToBed}
            onOpenEditor={(k) => {
              if (k === 'cutout') handleEnterEditMode('cutout');
              else if (k === 'lineart') handleEnterEditMode('lineart');
              else if (k === 'adjust') handleEnterEditMode('adjust');
              else setEditorKind(k);
            }}
            onQuickAi={handleQuickAi}
            onRunImageAiAction={handleRunImageAiAction}
            onOpenInspectorSection={(sec) =>
              setOpenAcc({
                tf: false,
                shapeProps: false,
                codeProps: false,
                brailleProps: false,
                font: false,
                stroke: false,
                pp: false,
                lzp: false,
                [sec]: true,
              })
            }
            onOpenAppsTool={(tool) => {
              setRail('apps');
              setActiveAppTool(tool);
            }}
            batchPreview={batchPreview}
            activeCraft={currentCraft}
            onAutoSelectEffect={handleAutoSelectEffect}
            onOpenAiPanel={openCanvasAiDialog}
            onOpenAssetsPanel={() => setRail('assets')}
            onOpenPreview={() => {
              setPreviewOpen(true);
              if (activeProject.recId) {
                updateProject((p) => (p.lentPreviewOk ? p : { ...p, lentPreviewOk: true }));
              }
            }}
            onRetriggerCoach={handleRetriggerCoach}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onGoDevice={() => {
              setSelectedDevId(activeDevice.id);
              setPage('dev');
            }}
            onToast={toast}
          />

          <RightInspector
            project={activeProject}
            devices={devices}
            activeCraft={currentCraft}
            activeCraftStep={activeCraftStep}
            activeCoachTarget={coachState.targetId}
            scanning={scanning}
            canvasEditMode={canvasEditMode}
            cutoutTool={cutoutTool}
            setCutoutTool={setCutoutTool}
            cutoutBrush={cutoutBrush}
            setCutoutBrush={setCutoutBrush}
            cutoutTol={cutoutTol}
            setCutoutTol={setCutoutTol}
            onUpdateIm={handleUpdateIm}
            selMode={selMode}
            setSelMode={setSelMode}
            selTool={selTool}
            setSelTool={setSelTool}
            selErase={selErase}
            setSelErase={setSelErase}
            selBrush={selBrush}
            setSelBrush={setSelBrush}
            selTol={selTol}
            setSelTol={setSelTol}
            openAcc={openAcc}
            favoriteMaterialIds={favoriteMaterialIds}
            toggleAcc={(key) => setOpenAcc((prev) => ({ ...prev, [key]: !prev[key] }))}
            onAutoExpandForObject={handleAutoExpandForObject}
            measuringHeight={measuringHeight}
            onSwitchDev={(dev) => {
              if (activeProject.dev === dev) return;
              const needResetCraft = !!currentCraft && currentCraft.dev !== dev;
              const matchedDev = devices.find((d) => d.type === dev);
              setCanvasEditMode(null);
              setCutoutMode(false);
              setSelMode(false);
              updateProject((p) => ({
                ...p,
                dev,
                deviceId: matchedDev?.id ?? p.deviceId,
                selectedId: null,
                selectedIds: [],
                selectedEffectLayerId: null,
                scanned: false,
                scannedWorkpiece: null,
                recId: needResetCraft ? null : p.recId,
              }));
              if (needResetCraft) {
                setRail('layers');
                toast(`已切换至 ${dev === 'e' ? 'ePrint UV' : 'Ray5 激光'}`);
              }
            }}
            onOpenSwitchDevice={() => setSwitchDeviceTabId(activeProject.id)}
            onToggleConnect={(devType) => {
              const target =
                devices.find((d) => d.id === activeDevice.id && d.type === devType) ??
                devices.find((d) => d.type === devType);
              if (!target) return;
              setDevices((prev) =>
                prev.map((d) => (d.id === target.id ? { ...d, connected: !d.connected } : d))
              );
              toast(target.connected ? `已断开 ${target.name}` : `已连接 ${target.name}`);
            }}
            onOpenBoardSettings={() => setBoardSettingsOpen(true)}
            onOpenMaterialGuide={handleOpenMaterialGuide}
            onOpenSubstrateGuide={() => setSubstrateGuideOpen(true)}
            onJogDevice={(devType, dx, dy, dz, home) => {
              const target = devices.find((d) => d.type === devType);
              if (!target) return;
              if (!target.connected) return toast('请先连接设备');
              setDevices((prev) =>
                prev.map((d) =>
                  d.id === target.id
                    ? {
                        ...d,
                        jog: home
                          ? { ...d.jog, x: 0, y: 0, z: 0 }
                          : {
                              ...d.jog,
                              x: Math.max(0, +(d.jog.x + dx * d.jog.step).toFixed(1)),
                              y: Math.max(0, +(d.jog.y + dy * d.jog.step).toFixed(1)),
                              z: Math.max(0, +(d.jog.z + dz * d.jog.step).toFixed(1)),
                            },
                      }
                    : d
                )
              );
              if (home) toast(`${target.name} 已归零`);
            }}
            onUpdateProject={(fn) => updateProject(fn)}
            onSelectObject={(id) => handleSelectObject(id, false)}
            onUpdateObject={handleUpdateObject}
            onAlignObject={handleAlignObject}
            onAddEffectLayer={handleAddEffectLayer}
            onAddSelectionZone={handleAddSelectionZone}
            onEnterSpotMode={handleEnterSpotMode}
            onStartEffectSelection={handleStartEffectSelection}
            onSelectEffectLayer={handleSelectEffectLayer}
            onUpdateLayer={handleUpdateLayer}
            onActivateLayer={handleSelectEffectLayer}
            onAutoSelectEffect={handleAutoSelectEffect}
            onToggleManualEffectSelect={handleToggleManualEffectSelect}
            onClearEffectLayer={handleClearEffectLayer}
            onSwitchEffectLayerKind={handleSwitchEffectLayerKind}
            onRemoveLayer={handleRemoveLayer}
            onStartScan={handleStartScan}
            onFitImageToContour={() => {
              const primary = activeProject.objects.find((o) => o.kind === 'image' && !o.imageUrl);
              if (primary) handleFillObjectToContour(primary.id);
              else toast('请先导入图片再对齐至工件轮廓');
            }}
            onOpenLenticular={() => setLenticularOpen(true)}
            onOpenUploadPanel={() => setRail('up')}
            onOpenAiPanel={() => setRail('ai')}
            onImportArtwork={handleImportArtwork}
            onUseCraftSampleImage={() => {
              if (!currentCraft) return;
              handleImportArtwork(
                customImages[currentCraft.id] ?? currentCraft.image,
                `${currentCraft.name}示例图`
              );
            }}
            onOpenPreview={() => {
              setPreviewOpen(true);
              if (activeProject.recId) {
                updateProject((p) => (p.lentPreviewOk ? p : { ...p, lentPreviewOk: true }));
              }
            }}
            onOpenEditor={(k) => {
              if (k === 'cutout') handleEnterEditMode('cutout');
              else if (k === 'lineart') handleEnterEditMode('lineart');
              else if (k === 'adjust') handleEnterEditMode('adjust');
              else setEditorKind(k);
            }}
            onStartCanvasCrop={handleStartCanvasCrop}
            onResetCanvasCrop={handleResetCanvasCrop}
            onQuickAi={handleQuickAi}
            onStartJob={handleStartJob}
            onAddToQueue={handleAddToQueue}
            onSaveRecipe={handleSaveRecipe}
            savedRecipes={savedRecipes}
            onApplySavedRecipe={handleApplySavedRecipe}
            onMeasureHeight={handleMeasureHeight}
            preflight={preflight}
            onPreflightAction={handlePreflightAction}
            onFlashBlocker={handleFlashBlocker}
            onRequestSwitchCraft={handleRequestSwitchCraft}
            onGoDevice={() => {
              setSelectedDevId(activeDevice.id);
              setPage('dev');
            }}
            onPauseResumeJob={handlePauseResumeJob}
            onCancelJob={handleCancelJob}
            onRefillWhiteInkResume={handleRefillWhiteInkResume}
            onToast={toast}
          />

          {/* Fullscreen Pixel Editors */}
          <EditorsModal
            kind={editorKind}
            dev={activeProject.dev}
            recId={activeProject.recId}
            initialIm={activeProject.im}
            layers={activeProject.layers}
            onApply={(nextIm: ImageOps) => {
              updateProject((p) => ({
                ...p,
                history: pushHistory(p),
                future: [],
                im: nextIm,
              }));
              setEditorKind(null);
              toast('图像编辑结果已应用');
            }}
            onCancel={() => setEditorKind(null)}
            onToast={toast}
          />

          {/* Fullscreen Lenticular Editor */}
          <LenticularEditorModal
            open={lenticularOpen}
            mode={activeProject.recId === 'relief_lent' ? 'relief' : 'standard'}
            value={activeProject.rz}
            onChange={(nextRz) =>
              updateProject((p) => ({
                ...p,
                rz: nextRz,
                ...(p.recId === 'lent' && nextRz.gen === 2
                  ? { pp: { ...p.pp, mirror: true } }
                  : {}),
                ...(p.recId === 'relief_lent'
                  ? {
                      pp: {
                        ...p.pp,
                        reliefHeight: nextRz.reliefTotalHeight ?? p.pp.reliefHeight,
                        whitePasses: nextRz.reliefLayers ?? p.pp.whitePasses,
                      },
                      im: {
                        ...p.im,
                        dp: {
                          ...p.im.dp,
                          gen: nextRz.reliefMapReady ? 2 : p.im.dp.gen,
                          th: nextRz.reliefTotalHeight ?? p.im.dp.th,
                        },
                      },
                    }
                  : {}),
              }))
            }
            onClose={() => setLenticularOpen(false)}
            onToast={toast}
          />

          {/* Plugin-Driven Unified Craft Generator (All UV Crafts) */}
          <CraftGeneratorModal
            pluginId={activePluginId}
            device={activeDevice}
            initialImageUrl={
              activeProject.objects.find(
                (o) =>
                  o.visible &&
                  o.kind === 'image' &&
                  !o.id.startsWith('gem-pass-') &&
                  !o.id.startsWith('lb-') &&
                  !o.id.startsWith('qs-')
              )?.imageUrl ||
              activeProject.im.src ||
              undefined
            }
            initialImageName={
              activeProject.objects.find(
                (o) =>
                  o.visible &&
                  o.kind === 'image' &&
                  !o.id.startsWith('gem-pass-') &&
                  !o.id.startsWith('lb-') &&
                  !o.id.startsWith('qs-')
              )?.name || '画布图片'
            }
            onClose={() => setActivePluginId(null)}
            onGoDevice={() => {
              setActivePluginId(null);
              setSelectedDevId(activeDevice.id);
              setPage('dev');
            }}
            onExportToCanvas={(res: CraftPluginExportResult) => {
              const plugin = res.plugin;
              const bed = getBedRect(activeProject);
              const existingImg = activeProject.objects.find(
                (o) =>
                  o.kind === 'image' &&
                  !o.id.startsWith('gem-pass-') &&
                  !o.id.startsWith('lb-') &&
                  !o.id.startsWith('qs-')
              );
              const boxW = existingImg ? existingImg.w : Math.round(bed.w * 0.62);
              const boxH = existingImg ? existingImg.h : Math.round(bed.w * 0.62);
              const boxX = existingImg ? existingImg.x : Math.round(bed.x + (bed.w - boxW) / 2);
              const boxY = existingImg ? existingImg.y : Math.round(bed.y + (bed.h - boxH) / 2);

              const baseMeta = {
                kind: 'image' as const,
                x: boxX,
                y: boxY,
                w: boxW,
                h: boxH,
                rotation: 0,
                opacity: 100,
                locked: false,
                lockAspect: true,
                process: 'e' as const,
              };

              const recPp = getRecommendedPrintParams(plugin.id, plugin.material.matIdx);
              const nextPp = {
                ...activeProject.pp,
                ...recPp,
                useRecommended: true,
                printMode: plugin.exportDefaults.printMode ?? recPp.printMode,
                inkConfigMode: 'normal' as const,
                inkMode: plugin.exportDefaults.inkMode ?? recPp.inkMode,
                reliefHeight: res.reliefHeight ?? plugin.exportDefaults.reliefHeight ?? recPp.reliefHeight,
                inset: plugin.exportDefaults.inset ?? recPp.inset,
                varnishFinish: plugin.exportDefaults.varnishFinish ?? recPp.varnishFinish,
                varnishScope: plugin.exportDefaults.varnishScope ?? recPp.varnishScope,
                mirror: plugin.exportDefaults.mirror ?? recPp.mirror,
              };

              if (plugin.id === 'gem') {
                // Gem relief craft:
                // - Bottom layer: full untouched original artwork (彩画底图)
                // - Top layer: transparent-background CUTOUT of only the gem relief area (宝石立体层)
                //   so all non-gem areas cleanly reveal the original artwork underneath!
                // - Strictly 浮雕 mode (NO 专色模式) with heightmap directly loaded!
                const gemPassObjects: CanvasObject[] = [
                  {
                    ...baseMeta,
                    id: 'gem-pass-1-color',
                    name: `${res.name} · 彩画底图`,
                    visible: true,
                    imageUrl: undefined,
                  },
                  {
                    ...baseMeta,
                    id: 'gem-pass-2-depth',
                    name: `${res.name} · 宝石立体层`,
                    visible: true,
                    imageUrl: res.cutoutUrl || res.colorUrl,
                  },
                ];

                updateProject((p) => ({
                  ...p,
                  history: pushHistory(p),
                  future: [],
                  activeCraftMode: 'gem',
                  selectedPresetId: 'preset:gem',
                  recipeAppliedName: plugin.title,
                  paramsCustomized: false,
                  mat: plugin.material.matIdx,
                  thickness: plugin.material.thickness,
                  gemQualityOk: true,
                  im: {
                    ...p.im,
                    src: res.colorUrl,
                    dp: {
                      ...p.im.dp,
                      gen: 2,
                      customMapUrl: res.depthUrl,
                      customMapName: `${res.name}宝石高度图`,
                      th: nextPp.reliefHeight,
                    },
                  },
                  pp: { ...nextPp, printMode: 'relief', inkConfigMode: 'normal' },
                  layers: [],
                  activeLayerId: null,
                  selectedEffectLayerId: null,
                  objects: [
                    ...p.objects.filter(
                      (o) => !o.id.startsWith('gem-pass-') && o.id !== existingImg?.id
                    ),
                    ...gemPassObjects,
                  ],
                  selectedId: 'gem-pass-2-depth',
                  selectedIds: ['gem-pass-2-depth'],
                }));
                toast('已导出仿宝石画：原图底图 + 抠出宝石立体层（已直接加载高度图）');
              } else if (plugin.id === 'lightbox') {
                const lbW = res.customSizeMm?.w ?? baseMeta.w;
                const lbH = res.customSizeMm?.h ?? baseMeta.h;
                const colorLayer: CanvasObject = {
                  ...baseMeta,
                  w: lbW,
                  h: lbH,
                  id: 'lb-color-layer',
                  name: `${res.name} · 开灯彩画`,
                  visible: true,
                  flipH: true,
                  imageUrl: res.colorUrl,
                };
                const lineLayer: CanvasObject = {
                  ...baseMeta,
                  w: lbW,
                  h: lbH,
                  id: 'lb-lineart-layer',
                  name: `${res.name} · 关灯线稿`,
                  visible: false,
                  flipH: false,
                  imageUrl: res.lineartUrl || res.colorUrl,
                };
                updateProject((p) => ({
                  ...p,
                  history: pushHistory(p),
                  future: [],
                  activeCraftMode: 'lightbox',
                  selectedPresetId: 'preset:lightbox',
                  recipeAppliedName: plugin.title,
                  paramsCustomized: false,
                  dualLayerMode: 'lightbox',
                  mat: plugin.material.matIdx,
                  thickness: plugin.material.thickness,
                  lightboxLit: true,
                  lightboxLineartUrl: res.lineartUrl,
                  lightboxLineartReady: true,
                  lightboxSizePreset: res.sizePreset,
                  im: { ...p.im, src: res.colorUrl },
                  pp: {
                    ...nextPp,
                    ...(res.reliefHeight != null ? { reliefHeight: res.reliefHeight } : {}),
                  },
                  layers: [],
                  activeLayerId: null,
                  selectedEffectLayerId: null,
                  objects: [
                    ...p.objects.filter(
                      (o) =>
                        o.id !== 'lb-color-layer' &&
                        o.id !== 'lb-lineart-layer' &&
                        o.id !== existingImg?.id
                    ),
                    colorLayer,
                    lineLayer,
                  ],
                  selectedId: 'lb-color-layer',
                  selectedIds: ['lb-color-layer'],
                }));
                toast(
                  res.customSizeMm
                    ? `已导出灯光画（${Math.round(lbW)}×${Math.round(lbH)}mm）到画布`
                    : '已导出灯光画（开灯彩画 + 关灯线稿）到画布'
                );
              } else if (plugin.id === 'quicksand') {
                const backLayer: CanvasObject = {
                  ...baseMeta,
                  id: 'qs-back-layer',
                  name: `${res.name} · 后景底图`,
                  visible: false,
                  flipH: true,
                  imageUrl: res.colorUrl,
                };
                const frontLayer: CanvasObject = {
                  ...baseMeta,
                  id: 'qs-front-layer',
                  name: `${res.name} · 前景（扣背景）`,
                  visible: true,
                  flipH: false,
                  imageUrl: res.frontCutoutUrl || res.colorUrl,
                };
                updateProject((p) => ({
                  ...p,
                  history: pushHistory(p),
                  future: [],
                  activeCraftMode: 'quicksand',
                  selectedPresetId: 'preset:quicksand',
                  recipeAppliedName: plugin.title,
                  paramsCustomized: false,
                  dualLayerMode: 'quicksand',
                  mat: plugin.material.matIdx,
                  thickness: plugin.material.thickness,
                  quicksandFgUrl: res.frontCutoutUrl || res.colorUrl,
                  quicksandFgReady: true,
                  quicksandPreviewLayer: 'front',
                  im: { ...p.im, src: res.colorUrl },
                  pp: nextPp,
                  layers: [],
                  activeLayerId: null,
                  selectedEffectLayerId: null,
                  objects: [
                    ...p.objects.filter(
                      (o) =>
                        o.id !== 'qs-front-layer' &&
                        o.id !== 'qs-back-layer' &&
                        o.id !== existingImg?.id
                    ),
                    backLayer,
                    frontLayer,
                  ],
                  selectedId: 'qs-front-layer',
                  selectedIds: ['qs-front-layer'],
                }));
                toast('已导出流沙画「前景抠图 + 后景底图」到画布，可分批打印到流沙板');
              } else {
                // Unified export:
                // - Flat special-effect crafts (fluo, foil, nacre, print) -> primary ProcessedArtwork + 专色墨层 (printMode: 'flat', inkConfigMode: 'spot')
                // - Glow (夜光打印画) -> AI lineart + selected inkMode (白 w / 白彩 wc / 白彩光 wcv), printMode: 'flat', inkConfigMode: 'normal'
                // - Relief / texture crafts (relief, enamel, oilpaint, embroidery, woodgrain, stonegrain, crystal) -> directly load heightmap, NO spot mode!
                const mainId = existingImg?.id ?? `obj-craft-${Date.now()}`;
                const mainLayer: CanvasObject = {
                  ...baseMeta,
                  id: mainId,
                  name: `${res.name} · ${plugin.shortTitle}`,
                  visible: true,
                  imageUrl: undefined,
                };

                const isGlowCraft = plugin.id === 'glow';
                const glowInkMode: ProjectTab['pp']['inkMode'] =
                  res.styleId === 'glow_w'
                    ? 'w'
                    : res.styleId === 'glow_wc'
                    ? 'wc'
                    : 'wcv';

                const isSpotSpecialCraft =
                  (nextPp.printMode ?? 'flat') === 'flat' &&
                  (plugin.id === 'fluo' ||
                    plugin.id === 'foil' ||
                    plugin.id === 'nacre' ||
                    plugin.id === 'print');

                const baseId = Date.now();
                let nextEffectLayers: EffectLayer[] = [];
                if (isSpotSpecialCraft) {
                  let topSpotInk: SpotInkChannel = 'varnish';
                  let topFx: EffectKind = '镜面';
                  let topParams: Record<string, number> = { 层数: 1 };
                  if (plugin.id === 'fluo') {
                    const isOrange = res.styleId === 'fluo_orange';
                    topSpotInk = isOrange ? 'fluo_orange' : 'fluo_red';
                    topFx = '荧光';
                    topParams = { 层数: 2, 荧光颜色: isOrange ? 1 : 0 };
                  } else if (plugin.id === 'foil') {
                    topSpotInk = 'foil';
                    topFx = '烫金';
                    topParams = {
                      层数: 2,
                      烫印效果: res.styleId === 'silver' ? 1 : res.styleId === 'rosegold' ? 2 : 0,
                    };
                  } else if (plugin.id === 'nacre') {
                    topSpotInk = 'foil';
                    topFx = '仿螺钿';
                    topParams = { 层数: 2 };
                  } else if (plugin.id === 'print') {
                    topSpotInk = 'varnish';
                    topFx = res.styleId === 'matte' ? '哑光' : '镜面';
                    topParams = { 层数: 1 };
                  }

                  nextEffectLayers = [
                    {
                      id: baseId,
                      name: 'Ink 1',
                      fx: '哑光',
                      spotInk: 'cmyk',
                      vis: true,
                      seeds: [],
                      dots: [],
                      params: { 层数: 1 },
                      autoMode: 'auto',
                    },
                    {
                      id: baseId + 1,
                      name: 'Ink 2',
                      fx: topFx,
                      spotInk: topSpotInk,
                      vis: true,
                      seeds: [],
                      dots: [],
                      params: topParams,
                      autoMode: 'auto',
                      channelMapUrl: res.varnishMaskUrl || res.maskDataUrl,
                      channelMapName: `${plugin.shortTitle}专色选区`,
                    },
                  ];
                }

                const primaryArtSrc =
                  isGlowCraft && res.styleId === 'glow_w' && res.lineartUrl
                    ? res.lineartUrl
                    : res.colorUrl;
                const isReliefOrTexture =
                  nextPp.printMode === 'relief' || nextPp.printMode === 'texture';

                updateProject((p) => ({
                  ...p,
                  history: pushHistory(p),
                  future: [],
                  activeCraftMode: plugin.id,
                  selectedPresetId: `preset:${plugin.id}`,
                  recipeAppliedName: plugin.title,
                  paramsCustomized: false,
                  dualLayerMode: 'none',
                  mat: plugin.material.matIdx,
                  thickness: plugin.material.thickness,
                  ...(isGlowCraft && res.lineartUrl
                    ? { lightboxLineartUrl: res.lineartUrl, lightboxLineartReady: true }
                    : {}),
                  im: {
                    ...p.im,
                    src: primaryArtSrc,
                    dp:
                      res.depthUrl || isReliefOrTexture
                        ? {
                            ...p.im.dp,
                            gen: 2,
                            customMapUrl: res.depthUrl || p.im.dp.customMapUrl,
                            customMapName: `${res.name}高度图`,
                            th: nextPp.reliefHeight,
                          }
                        : p.im.dp,
                  },
                  pp: {
                    ...nextPp,
                    inkMode: isGlowCraft ? glowInkMode : nextPp.inkMode,
                    inkConfigMode: isSpotSpecialCraft ? 'spot' : 'normal',
                  },
                  layers: nextEffectLayers,
                  activeLayerId:
                    nextEffectLayers.length > 0
                      ? nextEffectLayers[nextEffectLayers.length - 1].id
                      : null,
                  selectedEffectLayerId: null,
                  objects: [
                    ...p.objects.filter(
                      (o) =>
                        !o.id.startsWith('gem-pass-') &&
                        o.id !== 'lb-color-layer' &&
                        o.id !== 'lb-lineart-layer' &&
                        o.id !== 'qs-front-layer' &&
                        o.id !== 'qs-back-layer' &&
                        o.id !== existingImg?.id
                    ),
                    mainLayer,
                  ],
                  selectedId: mainId,
                  selectedIds: [mainId],
                }));
                toast(
                  isSpotSpecialCraft
                    ? `已导出「${plugin.title}」到画布并生成专色抠图墨层`
                    : isReliefOrTexture
                    ? `已导出「${plugin.title}」到画布并直接加载高度图`
                    : isGlowCraft
                    ? `已导出「${plugin.title}」（${
                        res.styleId === 'glow_w'
                          ? '白'
                          : res.styleId === 'glow_wc'
                          ? '白彩'
                          : '白彩光'
                      }模式）到画布`
                    : `已导出「${plugin.title}」到画布并应用工艺预设`
                );
              }

              setActivePluginId(null);
              setRail('layers');
            }}
            onToast={toast}
          />

          {/* Fullscreen 3D Optical Preview & Print Time / Ink Consumption Estimator */}
          <PreviewModal
            open={previewOpen}
            project={activeProject}
            activeDevice={activeDevice}
            onStartJob={handleStartJob}
            onClose={() => setPreviewOpen(false)}
          />

          {/* Canvas Image AI Generation Dialog (auto-loads selected canvas image) */}
          <AiImageDialogModal
            open={Boolean(aiDialogTarget)}
            sourceImageUrl={aiDialogTarget?.src ?? ''}
            sourceName={aiDialogTarget?.name ?? activeProject.name}
            onReplaceCanvasImage={handleReplaceCanvasImageFromAi}
            onInsertAsNewLayer={(url, promptUsed) => {
              handleImportArtwork(url, promptUsed ? `AI · ${promptUsed.slice(0, 12)}` : 'AI 生成图');
              setAiDialogTarget(null);
            }}
            onClose={() => setAiDialogTarget(null)}
            onToast={toast}
          />

          {/* Material Library & Guide Modal */}
          <MaterialGuideModal
            open={materialGuideOpen}
            currentMaterialIdx={materialGuideInitialIdx}
            favoriteMaterialIds={favoriteMaterialIds}
            onToggleFavorite={handleToggleFavoriteMaterial}
            onSelectMaterial={(idx) => {
              const m = MATERIALS[idx] ?? MATERIALS[0];
              updateProject((p) => ({
                ...p,
                mat: idx,
                thickness: m.defaultThickness,
                thicknessSource: 'manual',
                pp: p.pp.useRecommended ? getRecommendedPrintParams(p.recId, idx) : p.pp,
                lz: { ...p.lz, power: m.laserPower, speed: m.laserSpeed },
              }));
              setMaterialGuideOpen(false);
              toast(`已应用材料「${m.name}」并同步推荐工艺参数`);
            }}
            onClose={() => setMaterialGuideOpen(false)}
            onToast={toast}
          />

          {/* Substrate Placement & Print Usage Demo Modal (? Icon) */}
          <SubstrateGuideModal
            open={substrateGuideOpen}
            material={MATERIALS[activeProject.mat] ?? MATERIALS[0]}
            onClose={() => setSubstrateGuideOpen(false)}
            onOpenFullMaterialGuide={() => handleOpenMaterialGuide(activeProject.mat)}
          />
        </div>
        </div>
      )}

      {page === 'dev' && (
        <DeviceView
          devices={devices}
          tabs={tabs}
          selectedDevId={selectedDevId}
          inkUsageLogs={inkUsageLogs}
          requiredInkPack={null}
          guideBanner={null}
          onInkModalOpenChange={setDevInkModalOpen}
          onSelectDev={setSelectedDevId}
          onUpdateDevice={(id, updater) =>
            setDevices((prev) =>
              prev.map((d) => {
                if (d.id !== id) return d;
                const next = updater(d);
                if (next.inkPack !== d.inkPack) {
                  setInkChangedNoticeOpen(true);
                  if (
                    next.inkPack === 'fluorescent' ||
                    next.inkPack === 'glow' ||
                    next.inkPack === 'cold_foil'
                  ) {
                    const slotLabel =
                      next.inkPack === 'fluorescent'
                        ? '荧光'
                        : next.inkPack === 'glow'
                        ? '夜光'
                        : '冷烫光油';
                    updateProject((p) => {
                      if (p.dev !== 'e') return p;
                      const nextMode = p.pp.inkMode.includes('v') ? p.pp.inkMode : 'wcv';
                      return {
                        ...p,
                        pp: {
                          ...p.pp,
                          inkMode: nextMode,
                          varnishPasses: Math.max(1, p.pp.varnishPasses || 1),
                        },
                      };
                    });
                    toast(`已装入${slotLabel}墨水，软件已自动选择「白墨+彩色+${slotLabel}」`);
                  } else {
                    const packName =
                      INK_PACK_OPTIONS.find((o) => o.id === next.inkPack)?.name ?? '标准墨水';
                    toast(`已切换设备墨水配置：${packName}`);
                  }
                }
                return next;
              })
            )
          }
          onAddDevice={(dev) => setDevices((prev) => [...prev, dev])}
          onSelectTab={(id) => {
            setActiveTabId(id);
            setPage('work');
          }}
          onOpenProject={() => {
            if (tabs.length === 0) handleCreateBlankProject();
            else setPage('work');
          }}
          onGoAfterStep={() => {
            if (tabs.length === 0) {
              setPage('home');
              return;
            }
            setRail('layers');
            setPage('work');
          }}
          onGoNacreSecondPrint={() => {
            setDevices((prev) =>
              prev.map((d) => (d.id === selectedDevId ? { ...d, job: null } : d))
            );
            updateProject((p) => ({
              ...p,
              nacreStage1Done: true,
            }));
            setRail('layers');
            setPage('work');
            toast('已返回画布，确认对位后即可开始第 2 遍打印');
          }}
          onToast={toast}
        />
      )}

      {/* I.2: Switch Bound Device Modal with Compatibility Check */}
      {switchDeviceTabId &&
        (() => {
          const targetTab = tabs.find((t) => t.id === switchDeviceTabId);
          if (!targetTab) return null;
          return (
            <div
              onClick={() => setSwitchDeviceTabId(null)}
              className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[460px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-[var(--bd)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Printer size={16} className="text-[var(--ac)]" />
                    <div>
                      <div className="text-[14px] font-semibold text-[var(--t1)]">更换绑定设备</div>
                      <div className="text-[11px] text-[var(--t3)]">项目：{targetTab.name}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSwitchDeviceTabId(null)}
                    className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="p-4 flex flex-col gap-2.5 max-h-[60vh] overflow-y-auto">
                  {devices.map((dev) => {
                    const isCurrent =
                      targetTab.deviceId === dev.id ||
                      (!targetTab.deviceId && targetTab.dev === dev.type);
                    const compat = checkDeviceCompatibility(targetTab, dev);
                    return (
                      <div
                        key={dev.id}
                        className={`p-3 rounded-xl border transition-colors ${
                          isCurrent
                            ? 'border-[var(--ac)] bg-[var(--ac-bg)]'
                            : 'border-[var(--bd)] bg-[var(--sub)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  dev.connected ? 'bg-[var(--ok)]' : 'bg-[var(--t3)]'
                                }`}
                              />
                              <span className="text-[13px] font-semibold text-[var(--t1)] truncate">
                                {dev.name}
                              </span>
                              <span className="text-[10.5px] text-[var(--t3)]">
                                {dev.connected ? '在线' : '离线'}
                              </span>
                            </div>
                            <div className="text-[11px] text-[var(--t3)] mt-0.5 pl-4">
                              {dev.model} · {dev.type === 'e' ? 'UV 平板打印' : '激光雕刻切割'}
                            </div>
                          </div>

                          {isCurrent ? (
                            <span className="px-2 py-1 rounded-md bg-[var(--ac)]/15 text-[var(--ac)] text-[11px] font-medium shrink-0 inline-flex items-center gap-1">
                              <Check size={12} /> 当前绑定
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!compat.compatible}
                              onClick={() => {
                                const installedIdx = Math.max(
                                  0,
                                  PLATFORMS[dev.type].findIndex(
                                    (pl) => pl.id === dev.installedPlatformId
                                  )
                                );
                                setTabs((prev) =>
                                  prev.map((t) =>
                                    t.id === targetTab.id
                                      ? {
                                          ...t,
                                          deviceId: dev.id,
                                          dev: dev.type,
                                          platIdx: { ...t.platIdx, [dev.type]: installedIdx },
                                          scanned: false,
                                          scannedWorkpiece: null,
                                          updatedAt: '刚刚更换设备',
                                        }
                                      : t
                                  )
                                );
                                setSwitchDeviceTabId(null);
                                toast(`已将「${targetTab.name}」迁移至 ${dev.name}`);
                              }}
                              className={`h-7 px-3 rounded-lg text-[11.5px] font-medium shrink-0 ${
                                compat.compatible
                                  ? 'bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 cursor-pointer'
                                  : 'bg-[var(--hv)] text-[var(--t3)] cursor-not-allowed opacity-60'
                              }`}
                            >
                              {compat.compatible ? '切换至此设备' : '不兼容'}
                            </button>
                          )}
                        </div>

                        {compat.reasons.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-[var(--bd)] flex flex-col gap-1">
                            {compat.reasons.map((r, i) => (
                              <div
                                key={i}
                                className="text-[11px] text-amber-600 dark:text-amber-400 flex items-start gap-1.5"
                              >
                                <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                                <span>{r}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

      {/* H.2: Usage Guide Modal (Moved from HomeView sidebar to TopBar ?) */}
      {usageGuideOpen && (
        <div
          onClick={() => setUsageGuideOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[680px] max-h-[82vh] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--bd)] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 font-semibold text-[14.5px] text-[var(--t1)]">
                <BookOpen size={16} className="text-[var(--ac)]" />
                <span>设备使用指南</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex p-0.5 rounded-lg bg-[var(--sub)] border border-[var(--bd)] text-[11.5px]">
                  {(['e', 'r'] as DeviceType[]).map((dt) => (
                    <button
                      key={dt}
                      type="button"
                      onClick={() => setUsageGuideDev(dt)}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        usageGuideDev === dt
                          ? 'bg-[var(--sf)] text-[var(--t1)] font-semibold shadow-sm'
                          : 'text-[var(--t3)] hover:text-[var(--t1)]'
                      }`}
                    >
                      {dt === 'e' ? 'ePrint UV' : 'Ray5 激光'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setUsageGuideOpen(false)}
                  className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {(() => {
              const g = DEVICE_GUIDES[usageGuideDev];
              return (
                <div className="flex-1 overflow-y-auto p-5 space-y-5">
                  <div>
                    <div className="text-[15px] font-bold text-[var(--t1)]">{g.name}</div>
                    <div className="text-[12px] text-[var(--t3)] mt-0.5">{g.subtitle}</div>
                  </div>

                  <div>
                    <div className="text-[12px] font-semibold text-[var(--t1)] mb-2.5">快速上手步骤</div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {g.quickSteps.map((s) => (
                        <div
                          key={s.step}
                          className="p-3 rounded-xl border border-[var(--bd)] bg-[var(--sub)]"
                        >
                          <div className="text-[11px] font-mono-num font-bold text-[var(--ac)]">
                            STEP {s.step}
                          </div>
                          <div className="text-[12.5px] font-semibold text-[var(--t1)] mt-0.5">
                            {s.title}
                          </div>
                          <div className="text-[11.5px] text-[var(--t2)] mt-1 leading-relaxed">
                            {s.detail}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[12px] font-semibold text-[var(--t1)] mb-2">日常维护建议</div>
                    <div className="divide-y divide-[var(--bd)] rounded-xl border border-[var(--bd)] overflow-hidden">
                      {g.maintenance.map((m) => (
                        <div key={m.title} className="px-3.5 py-2.5 bg-[var(--sf)] flex items-start justify-between gap-3">
                          <div>
                            <div className="text-[12px] font-medium text-[var(--t1)]">{m.title}</div>
                            <div className="text-[11px] text-[var(--t3)] mt-0.5">{m.tip}</div>
                          </div>
                          <span className="text-[10.5px] px-2 py-0.5 rounded bg-[var(--sub)] text-[var(--t2)] shrink-0">
                            {m.interval}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[12px] font-semibold text-[var(--t1)] mb-2">常见问题</div>
                    <div className="space-y-2">
                      {g.faqs.map((f) => (
                        <div key={f.q} className="p-3 rounded-xl border border-[var(--bd)] bg-[var(--sub)]">
                          <div className="text-[12px] font-semibold text-[var(--t1)]">{f.q}</div>
                          <div className="text-[11.5px] text-[var(--t2)] mt-1 leading-relaxed">{f.a}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Command Search Palette (Cmd+K) */}
      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpenCraft={(id) => handleOpenCraft(id)}
        onOpenEditor={(k) => {
          setPage('work');
          setEditorKind(k);
        }}
        onStartCrop={() => {
          setPage('work');
          handleStartCanvasCrop();
        }}
        onFocusReliefDepth={handleFocusReliefDepth}
        onOpenLenticular={() => {
          setPage('work');
          setLenticularOpen(true);
        }}
        onGoDevice={() => setPage('dev')}
        onOpenPreview={() => {
          setPage('work');
          setPreviewOpen(true);
        }}
      />

      {/* Unified Global Account / Login Modal */}
      {accountModalOpen && (
        <div
          onClick={() => setAccountModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--bd)] flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-[14px]">
                <User size={16} className="text-[var(--ac)]" />
                <span>{userProfile ? '个人中心' : '登录 Longer Studio'}</span>
              </div>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {userProfile ? (
              <div className="p-5 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[var(--ac)] text-white text-[18px] font-bold grid place-items-center">
                    {userProfile.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-[var(--t1)] truncate">
                      {userProfile.name}
                    </div>
                    <div className="text-[12px] text-[var(--t3)] truncate">{userProfile.email}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-center">
                  <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                    <div className="text-[18px] font-bold font-mono-num text-[var(--t1)]">
                      {tabs.length}
                    </div>
                    <div className="text-[11px] text-[var(--t3)]">云端同步项目</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                    <div className="text-[13px] font-semibold text-[var(--ac)] mt-1">
                      {userProfile.plan}
                    </div>
                    <div className="text-[11px] text-[var(--t3)] mt-0.5">设备联机已授权</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUserProfile(null);
                    setAccountModalOpen(false);
                    toast('已退出登录');
                  }}
                  className="h-9 rounded-lg border border-[var(--bd2)] hover:bg-red-500/10 hover:text-[var(--warn)] hover:border-red-400/40 text-[12.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut size={14} /> 退出登录
                </button>
              </div>
            ) : (
              <form onSubmit={handleLoginSubmit} className="p-5 flex flex-col gap-3.5">
                <p className="text-[12px] text-[var(--t2)] m-0">
                  登录后可跨设备同步项目、常用材料与设备配置。
                </p>
                <label className="flex flex-col gap-1">
                  <span className="text-[11.5px] text-[var(--t2)] font-medium">邮箱 / 手机号</span>
                  <input
                    type="text"
                    value={loginInput}
                    onChange={(e) => setLoginInput(e.target.value)}
                    placeholder="creator@longer.studio"
                    className="h-9 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12.5px] outline-none focus:border-[var(--ac)]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11.5px] text-[var(--t2)] font-medium">密码</span>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="输入登录密码"
                    className="h-9 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12.5px] outline-none focus:border-[var(--ac)]"
                  />
                </label>
                <button
                  type="submit"
                  className="h-9 mt-1 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12.5px] font-medium hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogIn size={14} /> 立即登录
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Secondary Confirmation Dialog for Deleting Any Project (Including the Last One) */}
      {deleteConfirmTabId && (() => {
        const targetTab = tabs.find((t) => t.id === deleteConfirmTabId);
        if (!targetTab) return null;
        return (
          <div
            onClick={() => setDeleteConfirmTabId(null)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[360px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[var(--bd)] flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[14px] text-[var(--t1)]">
                  <Trash2 size={15} className="text-[var(--warn)]" />
                  <span>确认删除项目</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmTabId(null)}
                  className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="px-5 py-4 text-[12.5px] text-[var(--t2)] leading-relaxed">
                确定删除项目 <b className="text-[var(--t1)]">「{targetTab.name}」</b> 吗？删除后该画布内容及工艺进度将无法恢复。
              </div>
              <div className="px-5 py-3 bg-[var(--sub)] border-t border-[var(--bd)] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmTabId(null)}
                  className="h-8 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] font-medium text-[var(--t1)] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => confirmDeleteTab(targetTab.id)}
                  className="h-8 px-3.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[12px] font-medium cursor-pointer"
                >
                  确认删除
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Step 6: Processing Completed Summary Modal (打印耗时 + 墨水使用 + 用户评分反馈) */}
      {completedJobInfo && (() => {
        const displayRating = completedJobInfo.hoverRating || completedJobInfo.rating;
        const feedbackTags =
          completedJobInfo.rating >= 4
            ? ['色彩准确', '边缘清晰', '对位精准', '速度满意']
            : ['偏色/偏暗', '白墨漏边', '对位偏差', '耗时偏长'];
        const formatMl = (ml: number) =>
          ml <= 0 ? '0.00 ml' : ml < 0.01 ? '<0.01 ml' : `${ml.toFixed(2)} ml`;
        return (
          <div
            onClick={() => setCompletedJobInfo(null)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[640px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden"
            >
              {/* Top Window Header */}
              <div className="px-5 py-3 border-b border-[var(--bd)] flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[var(--t2)]">
                  {completedJobInfo.deviceName}
                </span>
                <button
                  type="button"
                  onClick={() => setCompletedJobInfo(null)}
                  className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Centered Status Banner */}
              <div className="pt-4 pb-2 flex items-center justify-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={18} strokeWidth={2} />
                <span className="text-[15px] font-semibold">
                  {completedJobInfo.deviceType === 'e' ? '打印完成' : '加工完成'}
                </span>
              </div>

              {/* Two-Column Body: Left Preview & Usage Stats | Right User Rating & Feedback */}
              <div className="px-6 py-4 grid grid-cols-1 sm:grid-cols-[1.08fr_1fr] gap-5 items-start">
                {/* Left Column */}
                <div className="flex flex-col gap-3.5">
                  <div className="rounded-xl bg-[var(--sub)] border border-[var(--bd)] p-3 flex items-center justify-center h-[184px] overflow-hidden">
                    <img
                      src={completedJobInfo.artworkUrl}
                      alt={completedJobInfo.projectName}
                      className="max-w-full max-h-full object-contain rounded-lg"
                    />
                  </div>

                  <div className="flex flex-col gap-2 text-[12.5px]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[var(--t3)] shrink-0">文件名</span>
                      <span className="font-medium text-[var(--t1)] truncate">
                        {completedJobInfo.projectName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[var(--t3)] shrink-0">
                        {completedJobInfo.deviceType === 'e' ? '打印方向' : '加工模式'}
                      </span>
                      <span className="font-medium text-[var(--t1)]">
                        {completedJobInfo.directionLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[var(--t3)] shrink-0">结束时间</span>
                      <span className="font-mono-num text-[var(--t1)]">
                        {completedJobInfo.finishedAt}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[var(--t3)] shrink-0">打印耗时</span>
                      <span className="font-mono-num font-semibold text-[var(--t1)]">
                        {completedJobInfo.durationText}
                      </span>
                    </div>
                    {completedJobInfo.deviceType === 'e' && (
                      <>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[var(--t3)] shrink-0">墨水使用</span>
                          <span className="font-mono-num font-semibold text-[var(--t1)]">
                            {completedJobInfo.totalInkMl.toFixed(2)} ml
                          </span>
                        </div>
                        <div className="pt-2.5 mt-0.5 border-t border-[var(--bd)] grid grid-cols-3 gap-x-2.5 gap-y-2">
                          {completedJobInfo.inkChannels.map((ch) => (
                            <div
                              key={ch.code}
                              className="flex items-center gap-1.5 min-w-0"
                            >
                              <span
                                className={`w-5 h-5 rounded-md grid place-items-center text-[10.5px] font-bold shrink-0 ${
                                  ch.bordered ? 'border border-[var(--bd2)]' : ''
                                }`}
                                style={{ background: ch.bg, color: ch.fg }}
                              >
                                {ch.code}
                              </span>
                              <span className="text-[11.5px] font-mono-num text-[var(--t2)] truncate">
                                {formatMl(ch.ml)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Right Column: User Rating & Feedback Collection */}
                <div className="rounded-xl bg-[var(--sub)] border border-[var(--bd)] p-4 flex flex-col gap-3">
                  <div className="text-[13.5px] font-semibold text-[var(--t1)] text-center">
                    你对这次打印的评分怎么样？
                  </div>

                  {/* Interactive 5-Star Selector */}
                  <div
                    className="flex items-center justify-center gap-1.5 py-1"
                    onMouseLeave={() =>
                      setCompletedJobInfo((prev) => (prev ? { ...prev, hoverRating: 0 } : null))
                    }
                  >
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= displayRating;
                      return (
                        <button
                          key={star}
                          type="button"
                          aria-label={`${star}星`}
                          disabled={completedJobInfo.feedbackSubmitted}
                          onMouseEnter={() =>
                            setCompletedJobInfo((prev) =>
                              prev ? { ...prev, hoverRating: star } : null
                            )
                          }
                          onClick={() =>
                            setCompletedJobInfo((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    rating: star,
                                    selectedTags: [],
                                  }
                                : null
                            )
                          }
                          className={`p-1 rounded-lg transition-transform ${
                            completedJobInfo.feedbackSubmitted
                              ? 'cursor-default'
                              : 'cursor-pointer hover:scale-110'
                          }`}
                        >
                          <Star
                            size={24}
                            className={
                              active
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-[var(--bd2)] fill-[var(--bd)]'
                            }
                          />
                        </button>
                      );
                    })}
                  </div>

                  {completedJobInfo.rating > 0 && !completedJobInfo.feedbackSubmitted && (
                    <div className="flex flex-col gap-2.5 pt-1 border-t border-[var(--bd)]">
                      <div className="flex flex-wrap gap-1.5">
                        {feedbackTags.map((tag) => {
                          const picked = completedJobInfo.selectedTags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() =>
                                setCompletedJobInfo((prev) => {
                                  if (!prev) return null;
                                  const exists = prev.selectedTags.includes(tag);
                                  return {
                                    ...prev,
                                    selectedTags: exists
                                      ? prev.selectedTags.filter((t) => t !== tag)
                                      : [...prev.selectedTags, tag],
                                  };
                                })
                              }
                              className={`h-7 px-2.5 rounded-lg border text-[11.5px] transition-colors cursor-pointer ${
                                picked
                                  ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)] font-medium'
                                  : 'border-[var(--bd)] bg-[var(--sf)] text-[var(--t2)] hover:border-[var(--bd2)]'
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                      <textarea
                        rows={3}
                        value={completedJobInfo.feedbackText}
                        onChange={(e) =>
                          setCompletedJobInfo((prev) =>
                            prev ? { ...prev, feedbackText: e.target.value } : null
                          )
                        }
                        placeholder="补充打印效果反馈或建议（选填）"
                        className="w-full px-2.5 py-2 rounded-lg border border-[var(--bd)] bg-[var(--sf)] text-[12px] text-[var(--t1)] placeholder:text-[var(--t3)] resize-none outline-none focus:border-[var(--ac)]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setCompletedJobInfo((prev) =>
                            prev ? { ...prev, feedbackSubmitted: true } : null
                          );
                          toast('感谢你的评分与反馈！');
                        }}
                        className="h-8 w-full rounded-lg bg-[var(--ac)] text-white hover:opacity-90 text-[12px] font-medium cursor-pointer transition-opacity"
                      >
                        提交反馈
                      </button>
                    </div>
                  )}

                  {completedJobInfo.feedbackSubmitted && (
                    <div className="pt-2 border-t border-[var(--bd)] flex items-center justify-center gap-1.5 text-[12px] text-emerald-600 dark:text-emerald-400 font-medium">
                      <Check size={14} strokeWidth={2.5} />
                      <span>已收到你的 {completedJobInfo.rating} 星评分，感谢反馈</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="px-6 py-3.5 bg-[var(--sub)]/60 border-t border-[var(--bd)] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCompletedJobInfo(null)}
                  className="h-8.5 px-4 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12.5px] font-medium text-[var(--t1)] cursor-pointer"
                >
                  结束
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompletedJobInfo(null);
                    setReprintConfirmModal({ confirmedSamePlace: false });
                  }}
                  className="h-8.5 px-4 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12.5px] font-medium text-[var(--t1)] cursor-pointer"
                >
                  重新打印
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSaveRecipe();
                  }}
                  className="h-8.5 px-4 rounded-lg bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[12.5px] font-medium cursor-pointer"
                >
                  存为配方
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Reprint / Print Another Piece Safety Confirmation Modal */}
      {reprintConfirmModal && (
        <div
          onClick={() => setReprintConfirmModal(null)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-[var(--bd)] flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-[14px] text-[var(--t1)]">
                <AlertTriangle size={15} className="text-amber-500 shrink-0" />
                <span>重新打印前请更换工件</span>
              </div>
              <button
                type="button"
                onClick={() => setReprintConfirmModal(null)}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-3.5">
              {/* Required physical swap steps */}
              <div className="rounded-xl bg-[var(--sub)] border border-[var(--bd)] p-3.5 flex flex-col gap-2 text-[12.5px] text-[var(--t1)]">
                <div className="flex items-start gap-2">
                  <span className="w-4.5 h-4.5 rounded-full bg-[var(--inv)] text-[var(--ink)] text-[11px] font-semibold grid place-items-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>请先从平台取走已打印完成的工件，清理表面残留灰尘。</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-4.5 h-4.5 rounded-full bg-[var(--inv)] text-[var(--ink)] text-[11px] font-semibold grid place-items-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>放上新的空白工件，再选择下方是否执行扫描测高：</span>
                </div>
              </div>

              {/* Option A: Recommended Scan & Measure */}
              <div className="rounded-xl border border-[var(--ac)]/35 bg-[var(--acs)]/40 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-[var(--t1)]">
                    执行扫描测高（推荐）
                  </div>
                  <div className="text-[11.5px] text-[var(--t2)] mt-0.5">
                    重新拍照定位并测量新工件高度，防止错位或喷头刮擦。
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReprintConfirmModal(null);
                    updateProject((p) => ({
                      ...p,
                      scanned: false,
                      scanSkipped: false,
                    }));
                    window.setTimeout(() => handleStartScan(), 60);
                  }}
                  className="h-8 px-3.5 rounded-lg bg-[var(--ac)] text-white hover:opacity-90 text-[12px] font-medium shrink-0 cursor-pointer"
                >
                  扫描测高
                </button>
              </div>

              {/* Option B: Skip Scan (strict confirmation checkbox required) */}
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 flex flex-col gap-2.5">
                <div className="text-[12px] font-medium text-amber-900 dark:text-amber-200">
                  不扫描直接打印？请务必确认：
                </div>
                <label className="flex items-start gap-2 text-[12px] text-[var(--t1)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={reprintConfirmModal.confirmedSamePlace}
                    onChange={(e) =>
                      setReprintConfirmModal({ confirmedSamePlace: e.target.checked })
                    }
                    className="mt-0.5 accent-[var(--ac)] cursor-pointer"
                  />
                  <span>
                    我已取走旧工件并放入新的空白工件，确认<strong>工件仍在原位置</strong>且为
                    <strong>相同的基材与厚度</strong>。
                  </span>
                </label>
              </div>
            </div>

            <div className="px-5 py-3 bg-[var(--sub)]/60 border-t border-[var(--bd)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReprintConfirmModal(null)}
                className="h-8 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] font-medium text-[var(--t1)] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                disabled={!reprintConfirmModal.confirmedSamePlace}
                onClick={() => {
                  setReprintConfirmModal(null);
                  handleStartJob();
                }}
                className={`h-8 px-4 rounded-lg text-[12px] font-medium transition-opacity ${
                  reprintConfirmModal.confirmedSamePlace
                    ? 'bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 cursor-pointer'
                    : 'bg-[var(--hv)] text-[var(--t3)] cursor-not-allowed'
                }`}
              >
                跳过扫描，直接打印
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scheme B Secondary Confirmation Modal: Clear Zones + Machine Ink Pack Verification */}
      {craftSwitchConfirm && (() => {
        const nextCompat = checkCraftInkCompatibility(craftSwitchConfirm.nextCraftId, activeDevice);
        const curPackOpt = INK_PACK_OPTIONS.find(
          (o) => o.id === (activeDevice.inkPack ?? 'standard')
        );
        const targetRequiredPack: DeviceInfo['inkPack'] | null =
          craftSwitchConfirm.nextCraftId === 'fluo'
            ? 'fluorescent'
            : craftSwitchConfirm.nextCraftId === 'foil' ||
                craftSwitchConfirm.nextCraftId === 'nacre'
              ? 'cold_foil'
              : ['gem', 'enamel', 'relief_lent', 'crystal'].includes(
                    craftSwitchConfirm.nextCraftId
                  )
                ? 'standard'
                : null;
        const targetPackOpt = targetRequiredPack
          ? INK_PACK_OPTIONS.find((o) => o.id === targetRequiredPack)
          : null;
        const compatibleOtherDev = !nextCompat.compatible
          ? devices.find(
              (d) =>
                d.id !== activeDevice.id &&
                checkCraftInkCompatibility(craftSwitchConfirm.nextCraftId, d).compatible
            )
          : undefined;
        const zoneCount = activeProject.layers.length;

        return (
          <div
            onClick={() => setCraftSwitchConfirm(null)}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[436px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-[var(--bd)] flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[14px] text-[var(--t1)]">
                  <AlertTriangle
                    size={15}
                    className={nextCompat.compatible ? 'text-amber-500' : 'text-red-500'}
                  />
                  <span>确认更换案例</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCraftSwitchConfirm(null)}
                  className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="px-5 py-4 flex flex-col gap-3 text-[12.5px] text-[var(--t2)]">
                <div>
                  将从 <b className="text-[var(--t1)]">「{craftSwitchConfirm.prevCraftName}」</b>{' '}
                  切换为 <b className="text-[var(--t1)]">「{craftSwitchConfirm.nextCraftName}」</b>
                  ：
                </div>

                {/* Clear Impact List */}
                <div className="rounded-xl border border-[var(--bd)] bg-[var(--sub)]/70 p-3 flex flex-col gap-1.5 text-[12px]">
                  <div className="flex items-start gap-2">
                    <Check size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-[var(--t1)]">画布中已导入的图案将完整保留</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      size={13}
                      className={`shrink-0 mt-0.5 ${
                        zoneCount > 0 ? 'text-amber-500' : 'text-[var(--t3)]'
                      }`}
                    />
                    <span className={zoneCount > 0 ? 'text-[var(--t1)] font-medium' : 'text-[var(--t2)]'}>
                      {zoneCount > 0
                        ? `当前已绘制的 ${zoneCount} 个效果区域选区将被清空`
                        : '原有效果区域选区会被清空（当前暂无已绘选区）'}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <RotateCcw size={12.5} className="text-[var(--t3)] shrink-0 mt-0.5" />
                    <span>打印参数、高度与引导步骤将重置为新案例推荐预设</span>
                  </div>
                </div>

                {/* Machine Ink Pack Check */}
                {nextCompat.compatible ? (
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2.5 flex items-center gap-2 text-[11.5px] text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 size={14} className="shrink-0" />
                    <span>
                      当前设备「{activeDevice.name}」已装入适配墨水
                      {activeDevice.type === 'e' && curPackOpt ? `（${curPackOpt.name}）` : ''}
                      ，切换后可直接加工。
                    </span>
                  </div>
                ) : (
                  <div className="rounded-xl border border-red-500/35 bg-red-500/[0.06] p-3 flex flex-col gap-2">
                    <div className="flex items-start gap-2 text-[12px] text-red-700 dark:text-red-300">
                      <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <div className="font-semibold">
                          机器墨水不匹配：需要「{nextCompat.missingInks.join(' / ')}」
                        </div>
                        <div className="text-[11px] opacity-90 mt-0.5">
                          当前设备「{activeDevice.name}」配置为
                          {curPackOpt ? `「${curPackOpt.name}」` : '其他墨水'}
                          。可先切换预览，或换装对应墨水后再打印。
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {compatibleOtherDev && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextId = craftSwitchConfirm.nextCraftId;
                            const openFlow = craftSwitchConfirm.openFlowOnConfirm ?? true;
                            updateProject((p) => ({
                              ...p,
                              deviceId: compatibleOtherDev.id,
                              dev: compatibleOtherDev.type,
                              scanned: false,
                              scannedWorkpiece: null,
                            }));
                            setCraftSwitchConfirm(null);
                            applySwitchCraft(nextId, openFlow);
                            toast(`已同步切换至匹配设备「${compatibleOtherDev.name}」`);
                          }}
                          className="h-7 px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11.5px] font-medium cursor-pointer"
                        >
                          切至匹配设备（{compatibleOtherDev.name}）
                        </button>
                      )}
                      {activeDevice.type === 'e' && targetRequiredPack && targetPackOpt && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextId = craftSwitchConfirm.nextCraftId;
                            const openFlow = craftSwitchConfirm.openFlowOnConfirm ?? true;
                            setDevices((prev) =>
                              prev.map((d) =>
                                d.id === activeDevice.id
                                  ? { ...d, inkPack: targetRequiredPack }
                                  : d
                              )
                            );
                            setCraftSwitchConfirm(null);
                            applySwitchCraft(nextId, openFlow);
                            toast(`已将「${activeDevice.name}」墨水方案同步为「${targetPackOpt.name}」`);
                          }}
                          className="h-7 px-2.5 rounded-lg border border-red-500/40 bg-[var(--sf)] hover:bg-red-500/10 text-[11.5px] font-medium text-red-700 dark:text-red-300 cursor-pointer"
                        >
                          已换装「{targetPackOpt.name}」并切换
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCraftSwitchConfirm(null);
                          setSelectedDevId(activeDevice.id);
                          setPage('dev');
                        }}
                        className="h-7 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[11.5px] font-medium text-[var(--t1)] cursor-pointer"
                      >
                        去设备页更换墨水
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 py-3 bg-[var(--sub)] border-t border-[var(--bd)] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCraftSwitchConfirm(null)}
                  className="h-8 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] font-medium text-[var(--t1)] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextId = craftSwitchConfirm.nextCraftId;
                    const openFlow = craftSwitchConfirm.openFlowOnConfirm ?? true;
                    setCraftSwitchConfirm(null);
                    applySwitchCraft(nextId, openFlow);
                  }}
                  className="h-8 px-3.5 rounded-lg bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[12px] font-medium cursor-pointer"
                >
                  {nextCompat.compatible ? '确认清空选区并切换' : '仍切换为预览'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Recipe Ink-Mismatch Blocking Modal (Iron Law #3 & #6) */}
      {recipeBlockedModal && (
        <div
          onClick={() => setRecipeBlockedModal(null)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-2xl border border-red-500/35 bg-[var(--sf)] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--bd)] bg-red-500/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-[14px] text-red-700 dark:text-red-300">
                <AlertTriangle size={16} />
                <span>墨水不匹配，无法套用配方</span>
              </div>
              <button
                type="button"
                onClick={() => setRecipeBlockedModal(null)}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="px-5 py-4 text-[12.5px] text-[var(--t2)] leading-relaxed">
              当前设备未装入{' '}
              <b className="text-red-600 dark:text-red-400">
                「{recipeBlockedModal.missingInks.join(' / ')}」
              </b>
              ，无法套用配方{' '}
              <b className="text-[var(--t1)]">「{recipeBlockedModal.recipeName}」</b>。请先前往设备页更换墨水配置。
            </div>
            <div className="px-5 py-3 bg-[var(--sub)] border-t border-[var(--bd)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRecipeBlockedModal(null)}
                className="h-8 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] font-medium text-[var(--t1)] cursor-pointer"
              >
                关闭
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecipeBlockedModal(null);
                  setSelectedDevId(activeDevice.id);
                  setPage('dev');
                }}
                className="h-8 px-3.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[12px] font-medium cursor-pointer"
              >
                前往设备页更换墨水
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightweight Pre-Start Confirmation Modal (Temp Issues: Skipped Scan / Platform Mismatch / Low Ink) */}
      {preStartConfirmOpen && (
        <div
          onClick={() => setPreStartConfirmOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--bd)] flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-[14px] text-[var(--t1)]">
                <AlertTriangle size={16} className="text-amber-500" />
                <span>加工前确认提醒</span>
              </div>
              <button
                type="button"
                onClick={() => setPreStartConfirmOpen(false)}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="p-5 flex flex-col gap-2.5">
              {preflight.tempIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-[var(--t1)]">
                      {issue.shortName}
                    </div>
                    <div className="text-[11.5px] text-[var(--t2)] mt-0.5 leading-snug">
                      {issue.label}
                    </div>
                  </div>
                  {issue.actionType && issue.actionLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreStartConfirmOpen(false);
                        if (issue.actionType === 'goto_step_place') {
                          handleStartScan();
                        } else if (
                          issue.actionType === 'sync_platform' ||
                          issue.actionType === 'switch_platform'
                        ) {
                          handlePreflightAction('sync_platform');
                        } else if (issue.actionType) {
                          handlePreflightAction(issue.actionType);
                        }
                      }}
                      className="h-7 px-2.5 rounded-lg border border-amber-500/40 bg-[var(--sf)] hover:bg-[var(--sub)] text-[11.5px] font-medium text-[var(--t1)] shrink-0 cursor-pointer"
                    >
                      {issue.actionLabel}
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="px-5 py-3 bg-[var(--sub)] border-t border-[var(--bd)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreStartConfirmOpen(false)}
                className="h-8 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] font-medium text-[var(--t1)] cursor-pointer"
              >
                返回检查
              </button>
              <button
                type="button"
                onClick={() => dispatchJobNow()}
                className="h-8 px-3.5 rounded-lg bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[12px] font-medium cursor-pointer"
              >
                忽略提醒，立即开始
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cold-Foil 100% Post-Print Animated Laminator Guide Modal (Iron Law #5) */}
      {foilAfterModal && (
        <div
          onClick={() => setFoilAfterModal(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--bd)] flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-[14px] text-[var(--t1)]">
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white grid place-items-center">
                  <Check size={12} strokeWidth={2.5} />
                </span>
                <span>冷烫印胶已完成 · 覆膜机压合与撕膜指引</span>
              </div>
              <button
                type="button"
                onClick={() => setFoilAfterModal(null)}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="p-5 flex flex-col gap-3.5">
              <div className="text-[12px] text-[var(--t2)]">
                项目 <b className="text-[var(--t1)]">{foilAfterModal.projectName}</b> 已由 {foilAfterModal.deviceName} 完成打印（约 {foilAfterModal.totalMinutes} 分钟）。请按下方 3 步动图完成金箔冷裱转印：
              </div>
              <LaminatorGuideStage variant="foil" compact />
            </div>
            <div className="px-5 py-3 bg-[var(--sub)] border-t border-[var(--bd)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  handleSaveRecipe();
                }}
                className="h-8 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] text-[12px] font-medium text-[var(--t1)] cursor-pointer"
              >
                存为我的配方
              </button>
              <button
                type="button"
                onClick={() => {
                  setFoilAfterModal(null);
                  toast('冷烫成品已确认完成');
                }}
                className="h-8 px-3.5 rounded-lg bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[12px] font-medium cursor-pointer"
              >
                已撕完废膜，完成制作 ✓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification (supports 5-second Undo action for deleted zones/projects) */}
      <div
        className={`fixed left-1/2 bottom-6 -translate-x-1/2 z-[70] px-4 py-2 rounded-xl bg-[var(--inv)] text-[var(--ink)] text-[12.5px] font-medium shadow-xl flex items-center gap-3 transition-all duration-200 ${
          toastState ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <span>{toastState?.msg}</span>
        {toastState?.onUndo && (
          <button
            type="button"
            onClick={() => toastState.onUndo?.()}
            className="px-2 py-0.5 rounded-md bg-[var(--ac)] text-white text-[11.5px] font-semibold hover:opacity-90 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={11} />
            {toastState.undoLabel || '撤销'}
          </button>
        )}
      </div>
    </div>
  );
}
