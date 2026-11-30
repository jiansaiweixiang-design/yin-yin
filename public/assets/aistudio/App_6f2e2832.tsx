import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AlertTriangle, RefreshCw, Settings, X } from 'lucide-react';
import {
  CRAFT_CASES,
  EFFECTS_META,
  GENERATED_IMAGES,
  INITIAL_DEVICES,
  MATERIALS,
  PLATFORMS,
  createDefaultImageOps,
  createProjectTab,
  createWorkpieceForBed,
  getRecommendedPrintParams,
} from './data/studioData';
import {
  AppNotification,
  CanvasObject,
  CanvasObjectKind,
  CanvasTool,
  CasesSubView,
  DeviceInfo,
  DeviceType,
  EditorKind,
  EffectKind,
  EffectLayer,
  ImageOps,
  ProjectSnapshot,
  ProjectTab,
  RailTab,
  ShapeKind,
  TextureRecommendation,
  WorkpieceShape,
} from './types/studio';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { LeftWorkspacePanel } from './components/LeftWorkspacePanel';
import { StudioCanvas, getBedRect } from './components/StudioCanvas';
import { RightInspector } from './components/RightInspector';
import { EditorsModal } from './components/EditorsModal';
import { LenticularEditorModal } from './components/LenticularEditorModal';
import { PreviewModal } from './components/PreviewModal';
import { CraftGuideModal } from './components/CraftGuideModal';
import { MaterialGuideModal } from './components/MaterialGuideModal';
import { SubstrateGuideModal } from './components/SubstrateGuideModal';
import { DeviceView } from './components/DeviceView';
import { CommandSearchModal } from './components/CommandSearchModal';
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
  const [rail, setRail] = useState<RailTab>('cases');
  const [casesView, setCasesView] = useState<CasesSubView>('flow');
  const [canvasTool, setCanvasTool] = useState<CanvasTool>('select');
  const [activeShapeType, setActiveShapeType] = useState<ShapeKind>('rect');
  const [zoom, setZoom] = useState<number>(100);
  const [selMode, setSelMode] = useState(false);
  const [selTool, setSelTool] = useState<'wand' | 'brush'>('wand');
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
  const [platformMismatchModal, setPlatformMismatchModal] = useState<{
    chosenName: string;
    installedName: string;
    installedId: string;
    installedIdx: number;
  } | null>(null);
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
  const [activeAppTool, setActiveAppTool] = useState<string | null>('grid');
  const [editorKind, setEditorKind] = useState<EditorKind | null>(null);
  const [lenticularOpen, setLenticularOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [guideId, setGuideId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [dismissedHint, setDismissedHint] = useState(false);
  const [dismissedLowInk, setDismissedLowInk] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const layerUidRef = useRef(10);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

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

  const activeProject = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const activeDevice =
    devices.find((d) => d.type === activeProject.dev) ?? devices[0];

  const updateProject = useCallback(
    (updater: (p: ProjectTab) => ProjectTab, tabId: string = activeTabId) => {
      setTabs((prev) =>
        prev.map((t) => (t.id === tabId ? { ...updater(t), updatedAt: '刚刚编辑' } : t))
      );
    },
    [activeTabId]
  );

  // Live Job progress timer for all devices
  useEffect(() => {
    const timer = window.setInterval(() => {
      setDevices((prev) => {
        let changed = false;
        const next = prev.map((d) => {
          if (!d.job || !d.job.running) return d;
          changed = true;
          const np = Math.min(100, d.job.progress + 3);
          if (np >= 100) {
            toast(`${d.name} 加工任务已完成！`);
            return { ...d, job: { ...d.job, progress: 100, running: false } };
          }
          return { ...d, job: { ...d.job, progress: np } };
        });
        return changed ? next : prev;
      });
    }, 550);
    return () => window.clearInterval(timer);
  }, [toast]);

  // Global keyboard shortcuts (Cmd+K, Cmd+Z, Cmd+Shift+Z, Delete, Esc)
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
        setSearchOpen(false);
        setSelMode(false);
        setCutoutMode(false);
        setCropMode(false);
        setCanvasTool('select');
        return;
      }
      if (isInput || page !== 'work') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && activeProject.selectedId) {
        e.preventDefault();
        handleDeleteObject(activeProject.selectedId);
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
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
      updateProject((p) => ({
        ...p,
        recId: craft.id,
        name: craft.name,
        dev: craft.dev,
        step: 0,
        done: {},
        layers: [],
        activeLayerId: null,
        selectedEffectLayerId: null,
        selectedId: null,
        pp: getRecommendedPrintParams(craft.id, p.mat),
        lz: { ...p.lz, mode: craft.id === 'engr' ? 1 : 0 },
        im: createDefaultImageOps(targetImg),
        objects: hasCustomArtwork
          ? buildPrimaryArtworkObjects(p.objects, craft.name, craft.dev)
          : [],
      }));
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
    setRail('cases');
    setCasesView('flow');
    setGuideId(null);
    setPage('work');
  };

  const handleCreateBlankProject = () => {
    const id = `tab-${Date.now()}`;
    const name = `未命名画布 ${tabs.length + 1}`;
    const tab = createProjectTab({
      id,
      name,
      recId: null,
      dev: 'e',
      emptyCanvas: true,
    });
    setTabs((prev) => [tab, ...prev]);
    setActiveTabId(id);
    setSelMode(false);
    setCutoutMode(false);
    setCropMode(false);
    setRail('up');
    setCasesView('library');
    setPage('work');
    toast(`已新建空白画板「${name}」`);
  };

  const handleSelectCraftInWork = (recId: string) => {
    const craft = CRAFT_CASES.find((c) => c.id === recId);
    if (!craft) return;
    const targetImg = customImages[craft.id] ?? craft.image;
    updateProject((p) => ({
      ...p,
      recId: craft.id,
      name: craft.name,
      dev: craft.dev,
      step: 0,
      done: {},
      layers: [],
      activeLayerId: null,
      selectedEffectLayerId: null,
      selectedId: null,
      pp: getRecommendedPrintParams(craft.id, p.mat),
      lz: { ...p.lz, mode: craft.id === 'engr' ? 1 : 0 },
      im: createDefaultImageOps(targetImg),
      objects: [],
    }));
    setSelMode(false);
    setCutoutMode(false);
    setCropMode(false);
    setDismissedHint(true);
    setRail('cases');
    setCasesView('flow');
    setGuideId(null);
    toast(`已切换工艺案例：${craft.name}`);
  };

  // Object Operations
  const handleUpdateObject = (id: string, patch: Partial<CanvasObject>, commit = false) => {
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

  const handleAlignObject = (dir: 'left' | 'centerH' | 'right' | 'top' | 'centerV' | 'bottom') => {
    if (!activeProject.selectedId) return;
    const obj = activeProject.objects.find((o) => o.id === activeProject.selectedId);
    if (!obj) return;
    const b = getActiveBed();
    const pad = 12;
    const patch: Partial<CanvasObject> = {};
    if (dir === 'left') patch.x = b.x + pad;
    if (dir === 'centerH') patch.x = b.x + (b.w - obj.w) / 2;
    if (dir === 'right') patch.x = b.x + b.w - obj.w - pad;
    if (dir === 'top') patch.y = b.y + pad;
    if (dir === 'centerV') patch.y = b.y + (b.h - obj.h) / 2;
    if (dir === 'bottom') patch.y = b.y + b.h - obj.h - pad;
    handleUpdateObject(obj.id, patch, true);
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
            scanned: true,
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
        toast(
          autoFilled
            ? '视觉扫描完成：已识别工件并建立填充轮廓，主图已自动填充'
            : '视觉扫描完成：已识别工件并建立填充轮廓，导入图片将自动填充'
        );
      } else {
        setScanning(pct);
      }
    }, 150);
  };

  // Import or Replace Artwork — works even when canvas & layers are completely empty, and auto-fills scanned contour!
  const handleImportArtwork = (url: string, label?: string) => {
    const cleanName = label ? label.replace(/\.[^/.]+$/, '') : '导入图片';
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

      if (existingPrimary) {
        return {
          ...p,
          history: pushHistory(p),
          future: [],
          im: createDefaultImageOps(url),
          selectedId: existingPrimary.id,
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
        im: createDefaultImageOps(url),
        objects: [...p.objects, newObj],
        selectedId: newObj.id,
      };
    });

    handleAutoExpandForObject('image');
    if (filledContour) {
      toast(`已导入「${cleanName}」并自动填充至扫描工件轮廓`);
    } else if (createdNewLayer) {
      toast(`已将「${cleanName}」添加到画布与图层`);
    } else {
      toast(`已更新画布主图：${cleanName}`);
    }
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
    updateProject((p) => ({
      ...p,
      dev: 'e',
      selectedId: null,
      pp: { ...p.pp, printMode: 'relief', useRecommended: false },
    }));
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
    toast('已切换至右侧「UV 工艺参数 → 浮雕」深度图设置');
  };

  // On-Canvas Manual Cutout Mode
  const handleStartCanvasCutout = () => {
    const selected = activeProject.objects.find(
      (o) => o.id === activeProject.selectedId && o.kind === 'image'
    );
    const imgObj = selected ?? activeProject.objects.find((o) => o.kind === 'image' && !o.imageUrl);
    if (!imgObj) {
      toast('画布上暂无可抠图的主图，请先导入图片');
      return;
    }
    if (activeProject.selectedId !== imgObj.id) {
      updateProject((p) => ({ ...p, selectedId: imgObj.id, selectedEffectLayerId: null }));
    }
    setSelMode(false);
    setCropMode(false);
    setBoardSettingsOpen(false);
    setCanvasTool('select');
    setCutoutMode(true);
  };

  const handleUpdateIm = (updater: (im: ImageOps) => ImageOps, commit = false) => {
    updateProject((p) => ({
      ...p,
      history: commit ? pushHistory(p) : p.history,
      future: commit ? [] : p.future,
      im: updater(p.im),
    }));
  };

  const handleSelectEffectLayer = (id: number | null) => {
    updateProject((p) => ({
      ...p,
      selectedId: null,
      selectedEffectLayerId: id,
    }));
    if (id !== null) {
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

      setSelMode(false);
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
                      ? { ...l, vis: true, seeds, dots: [], autoMode: mode }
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
    handleUpdateLayer(layerId, (l) => ({ ...l, seeds: [], dots: [], autoMode: 'manual' }));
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

  // Effect Region Layers
  const handleAddEffectLayer = (fx: EffectKind) => {
    const id = layerUidRef.current++;
    const targetTabId = activeTabId;
    const imgUrl = activeProject.im.src;
    const newLayer: EffectLayer = {
      id,
      fx,
      vis: true,
      seeds: [],
      dots: [],
      params: {},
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
    setSelMode(false);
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
    toast(`已添加「${fx}」并自动识别选区，可在右侧调整样式或手动微调`);
  };

  const handleStartEffectSelection = (fx: EffectKind) => {
    const existing = activeProject.layers.find((l) => l.fx === fx);
    if (existing) {
      handleToggleManualEffectSelect(existing.id);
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
    updateProject((p) => ({
      ...p,
      layers: p.layers.map((l) => (l.id === id ? updater(l) : l)),
    }));
  };

  const handleRemoveLayer = (id: number) => {
    updateProject((p) => ({
      ...p,
      history: pushHistory(p),
      future: [],
      layers: p.layers.filter((l) => l.id !== id),
      activeLayerId: p.activeLayerId === id ? null : p.activeLayerId,
      selectedEffectLayerId: p.selectedEffectLayerId === id ? null : p.selectedEffectLayerId,
    }));
    if (activeProject.activeLayerId === id) setSelMode(false);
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
      updateProject((p) => ({
        ...p,
        history: pushHistory(p),
        future: [],
        im: { ...p.im, dp: { ...p.im.dp, gen: 2, src: 2 } },
      }));
      toast('AI 深度图已自动生成，可在深度图编辑器或 3D 预览中检视');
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
      toast('已生成盲文点阵（可配合光油堆高打印触感凸点）');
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

  // Device Job Dispatch & Queue
  const handleStartJob = () => {
    const platList = PLATFORMS[activeProject.dev];
    const currentPlat = platList[activeProject.platIdx[activeProject.dev]] ?? platList[0];
    const installedIdx = Math.max(
      0,
      platList.findIndex((p) => p.id === activeDevice.installedPlatformId)
    );
    const installedPlat = platList[installedIdx] ?? platList[0];

    if (currentPlat.id !== activeDevice.installedPlatformId) {
      setPlatformMismatchModal({
        chosenName: currentPlat.name,
        installedName: installedPlat.name,
        installedId: installedPlat.id,
        installedIdx,
      });
      toast(`平台选择与设备实际安装不符，无法打印`);
      return;
    }

    const craft = CRAFT_CASES.find((c) => c.id === activeProject.recId);
    const stageMsg =
      craft?.id === 'gem'
        ? '已按「白彩垫底 → 弧面堆叠 → 镜面流平固化」下发至 ' + activeDevice.name
        : craft?.id === 'nacre'
        ? '已下发仿螺钿第一步（底色+胶水光油），完成后请覆膜再放回二次彩印'
        : craft?.id === 'varn'
        ? '已按工艺顺序分轮下发至 ' + activeDevice.name + '，开始加工'
        : `已下发任务至 ${activeDevice.name}，开始加工`;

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
                craftName: craft?.name ?? '自定义项目',
                hasAfterStep: !!craft?.steps.includes('after'),
                stageLabel: craft?.executionStages?.[0] ?? '标准加工',
              },
            }
          : d
      )
    );
    setSelectedDevId(activeDevice.id);
    setPage('dev');
    toast(stageMsg);
  };

  const handleAddToQueue = () => {
    const craft = CRAFT_CASES.find((c) => c.id === activeProject.recId);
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
                  craftName: craft?.name ?? '自定义项目',
                  material: mat.name,
                  estMinutes: 8 + activeProject.layers.length * 3,
                },
              ],
            }
          : d
      )
    );
    toast(`已将「${activeProject.name}」加入 ${activeDevice.name} 队列`);
  };

  const handleSaveRecipe = () => {
    const craft = CRAFT_CASES.find((c) => c.id === activeProject.recId);
    const mat = MATERIALS[activeProject.mat] ?? MATERIALS[0];
    toast(`已保存当前工艺参数：${mat.name} · ${craft?.name ?? activeProject.name}`);
  };

  const currentCraft = CRAFT_CASES.find((c) => c.id === activeProject.recId) ?? null;
  const currentStepId = currentCraft?.steps[activeProject.step] ?? null;
  const activeCraftStep =
    rail === 'cases' && casesView === 'flow' && currentCraft ? currentStepId : null;
  const stepHint =
    !dismissedHint && currentCraft && currentStepId
      ? currentCraft.stepHints[currentStepId] ?? null
      : null;

  // Automatically reveal the corresponding Right Inspector interaction whenever the Craft Flow step changes
  useEffect(() => {
    if (!activeCraftStep || !currentCraft) return;
    if (activeCraftStep === 'place' || activeCraftStep === 'raster') {
      setSelMode(false);
      updateProject((p) =>
        p.selectedId || p.selectedEffectLayerId
          ? { ...p, selectedId: null, selectedEffectLayerId: null }
          : p
      );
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
    } else if (activeCraftStep === 'image') {
      setSelMode(false);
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
        pp: false,
        lzp: false,
      });
    } else if (activeCraftStep === 'effect') {
      setSelMode(false);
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
      ensureCraftEffectForStep();
    } else if (activeCraftStep === 'run') {
      setSelMode(false);
      updateProject((p) =>
        p.selectedId || p.selectedEffectLayerId
          ? { ...p, selectedId: null, selectedEffectLayerId: null }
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

  // Re-ensure default craft effect & smart auto-selection whenever image is added while on Step 3 (effect)
  useEffect(() => {
    if (activeCraftStep === 'effect' && hasPrimaryImageOnCanvas) {
      ensureCraftEffectForStep();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCraftStep, hasPrimaryImageOnCanvas, activeProject.im.src]);

  const uvDev = devices.find((d) => d.type === 'e');
  const whiteInkLow =
    !dismissedLowInk &&
    activeProject.dev === 'e' &&
    currentStepId === 'run' &&
    (uvDev?.inks?.find((i) => i.name.includes('白'))?.pct ?? 100) < 30;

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
        onCloseTab={(id) => {
          setTabs((prev) => {
            const next = prev.filter((t) => t.id !== id);
            if (activeTabId === id && next.length > 0) setActiveTabId(next[0].id);
            return next;
          });
        }}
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
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
      />

      {page === 'home' && (
        <HomeView
          tabs={tabs}
          customImages={customImages}
          onOpenCraft={handleOpenCraft}
          onCreateBlankProject={handleCreateBlankProject}
          onSelectTab={(id) => {
            setActiveTabId(id);
            setPage('work');
          }}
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
          onDeleteTab={(id) => {
            setTabs((prev) => {
              const next = prev.filter((t) => t.id !== id);
              if (activeTabId === id && next.length > 0) setActiveTabId(next[0].id);
              return next;
            });
            toast('项目已移除');
          }}
          onOpenGuide={(id) => {
            setGuideId(id);
            setPage('work');
          }}
          onToast={toast}
        />
      )}

      {page === 'work' && (
        <div className="flex-1 min-h-0 flex relative">
          <LeftWorkspacePanel
            project={activeProject}
            device={activeDevice}
            rail={rail}
            setRail={setRail}
            casesView={casesView}
            setCasesView={setCasesView}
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
            onOpenGuide={(id) => setGuideId(id)}
            onOpenSubstrateGuide={() => setSubstrateGuideOpen(true)}
            onFocusInspectorSection={(sec) => {
              if (sec === 'pj' || sec === 'pp' || sec === 'lzp') {
                updateProject((p) => ({ ...p, selectedId: null, selectedEffectLayerId: null }));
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
            onSelectObject={(id) =>
              updateProject((p) => ({ ...p, selectedId: id, selectedEffectLayerId: null }))
            }
            onSelectEffectLayer={handleSelectEffectLayer}
            onUpdateObject={handleUpdateObject}
            onAddObject={handleAddObject}
            onDeleteObject={handleDeleteObject}
            onDuplicateObject={handleDuplicateObject}
            onReorderObject={handleReorderObject}
            onAddEffectLayer={handleAddEffectLayer}
            onApplyRecommendedEffect={handleApplyRecommendedEffect}
            onActivateLayer={(id) => {
              updateProject((p) => ({
                ...p,
                activeLayerId: id,
                selectedEffectLayerId: id,
                selectedId: null,
              }));
              setCutoutMode(false);
              setCropMode(false);
              setSelMode(true);
            }}
            onAutoSelectEffect={handleAutoSelectEffect}
            onToggleManualEffectSelect={handleToggleManualEffectSelect}
            onEnsureCraftEffect={ensureCraftEffectForStep}
            onUpdateLayer={handleUpdateLayer}
            onRemoveLayer={handleRemoveLayer}
            onOpenEditor={(k) => setEditorKind(k)}
            onStartCanvasCutout={handleStartCanvasCutout}
            onFocusReliefDepth={handleFocusReliefDepth}
            onOpenLenticular={() => setLenticularOpen(true)}
            onStartScan={handleStartScan}
            onConnectDevice={() => {
              setDevices((prev) =>
                prev.map((d) => (d.id === activeDevice.id ? { ...d, connected: true } : d))
              );
              toast(`已连接 ${activeDevice.name}`);
            }}
            onStartJob={handleStartJob}
            onQuickAi={handleQuickAi}
            onReplaceArtwork={handleImportArtwork}
            onApplyAppAction={handleApplyAppAction}
            onGoHome={() => setPage('home')}
            onToast={toast}
          />

          <StudioCanvas
            project={activeProject}
            device={activeDevice}
            canvasTool={canvasTool}
            setCanvasTool={setCanvasTool}
            activeShapeType={activeShapeType}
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
            onExitCanvasCutout={() => {
              setCutoutMode(false);
              toast('已完成画布抠图精修');
            }}
            onUpdateIm={handleUpdateIm}
            onStartEffectSelection={handleStartEffectSelection}
            onSelectEffectLayer={handleSelectEffectLayer}
            zoom={zoom}
            setZoom={setZoom}
            scanning={scanning}
            boardSettingsOpen={boardSettingsOpen}
            setBoardSettingsOpen={setBoardSettingsOpen}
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
            onSelectObject={(id) =>
              updateProject((p) => ({ ...p, selectedId: id, selectedEffectLayerId: null }))
            }
            onUpdateObject={handleUpdateObject}
            onAddObject={handleAddObject}
            onDuplicateObject={handleDuplicateObject}
            onDeleteObject={handleDeleteObject}
            onUpdateLayer={handleUpdateLayer}
            onClearActiveLayer={() => {
              if (activeProject.activeLayerId === null) return;
              handleUpdateLayer(activeProject.activeLayerId, (l) => ({
                ...l,
                seeds: [],
                dots: [],
              }));
              toast('已清空当前效果选区');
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
            onOpenEditor={(k) => setEditorKind(k)}
            onQuickAi={handleQuickAi}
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
            onUndo={handleUndo}
            onRedo={handleRedo}
            onToast={toast}
          />

          <RightInspector
            project={activeProject}
            devices={devices}
            activeCraft={currentCraft}
            activeCraftStep={activeCraftStep}
            scanning={scanning}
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
              setCutoutMode(false);
              setSelMode(false);
              updateProject((p) => ({
                ...p,
                dev,
                selectedId: null,
                selectedEffectLayerId: null,
                scanned: false,
                scannedWorkpiece: null,
                recId: needResetCraft ? null : p.recId,
              }));
              if (needResetCraft) {
                setRail('cases');
                setCasesView('library');
                toast(`已切换至 ${dev === 'e' ? 'ePrint UV' : 'Ray5 激光'}，请选择对应工艺案例`);
              }
            }}
            onToggleConnect={(devType) => {
              const target = devices.find((d) => d.type === devType);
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
            onSelectObject={(id) =>
              updateProject((p) => ({ ...p, selectedId: id, selectedEffectLayerId: null }))
            }
            onUpdateObject={handleUpdateObject}
            onAlignObject={handleAlignObject}
            onAddEffectLayer={handleAddEffectLayer}
            onStartEffectSelection={handleStartEffectSelection}
            onSelectEffectLayer={handleSelectEffectLayer}
            onUpdateLayer={handleUpdateLayer}
            onActivateLayer={(id) => {
              updateProject((p) => ({
                ...p,
                activeLayerId: id,
                selectedEffectLayerId: id,
                selectedId: null,
              }));
              setCutoutMode(false);
              setCropMode(false);
              setSelMode(true);
            }}
            onAutoSelectEffect={handleAutoSelectEffect}
            onToggleManualEffectSelect={handleToggleManualEffectSelect}
            onClearEffectLayer={handleClearEffectLayer}
            onSwitchEffectLayerKind={handleSwitchEffectLayerKind}
            onRemoveLayer={handleRemoveLayer}
            onStartScan={handleStartScan}
            onOpenLenticular={() => setLenticularOpen(true)}
            onOpenUploadPanel={() => setRail('up')}
            onImportArtwork={handleImportArtwork}
            onUseCraftSampleImage={() => {
              if (!currentCraft) return;
              handleImportArtwork(
                customImages[currentCraft.id] ?? currentCraft.image,
                `${currentCraft.name}示例图`
              );
            }}
            onOpenPreview={() => setPreviewOpen(true)}
            onOpenEditor={(k) => setEditorKind(k)}
            onStartCanvasCrop={handleStartCanvasCrop}
            onResetCanvasCrop={handleResetCanvasCrop}
            onQuickAi={handleQuickAi}
            onStartJob={handleStartJob}
            onAddToQueue={handleAddToQueue}
            onSaveRecipe={handleSaveRecipe}
            onMeasureHeight={handleMeasureHeight}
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
            value={activeProject.rz}
            onChange={(nextRz) => updateProject((p) => ({ ...p, rz: nextRz }))}
            onClose={() => setLenticularOpen(false)}
            onToast={toast}
          />

          {/* Fullscreen 3D Optical Preview */}
          <PreviewModal
            open={previewOpen}
            project={activeProject}
            onClose={() => setPreviewOpen(false)}
          />

          {/* Fullscreen Craft Guide Encyclopedia */}
          <CraftGuideModal
            guideId={guideId}
            customImages={customImages}
            onSelectGuide={(id) => setGuideId(id)}
            onClose={() => setGuideId(null)}
            onUseCraft={handleSelectCraftInWork}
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

          {/* Platform Mismatch Blocking Dialog */}
          {platformMismatchModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
              <div className="w-full max-w-[440px] rounded-2xl border border-red-500/35 bg-[var(--card)] shadow-2xl overflow-hidden">
                <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 border-b border-[var(--bdr)] bg-red-500/[0.06]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                      <AlertTriangle size={19} />
                    </div>
                    <div>
                      <h3 className="text-[14.5px] font-semibold text-[var(--t1)]">
                        平台选择不匹配，无法开始打印
                      </h3>
                      <p className="text-[11.5px] text-red-600 dark:text-red-400 mt-0.5">
                        请确保软件画布平台与设备实际安装的硬件平台一致
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setPlatformMismatchModal(null)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--t3)] hover:bg-[var(--s2)] hover:text-[var(--t1)]"
                    aria-label="关闭"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="px-5 py-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-red-500/30 bg-red-500/[0.05] p-3">
                      <div className="text-[10.5px] text-[var(--t3)]">当前画布选择</div>
                      <div className="text-[13px] font-semibold text-red-600 dark:text-red-400 mt-0.5">
                        {platformMismatchModal.chosenName}
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.05] p-3">
                      <div className="text-[10.5px] text-[var(--t3)]">设备实际已安装</div>
                      <div className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                        {platformMismatchModal.installedName}
                      </div>
                    </div>
                  </div>

                  <p className="text-[12px] text-[var(--t2)] leading-relaxed">
                    继续打印可能导致喷头碰撞或定位偏移，系统已拦截本次下发。您可以一键将画布切换为设备当前已安装的平台，或在画布左上角打开平台设置重新确认。
                  </p>
                </div>

                <div className="px-5 py-3.5 bg-[var(--s1)] border-t border-[var(--bdr)] flex flex-wrap items-center justify-end gap-2">
                  <button
                    onClick={() => {
                      setPlatformMismatchModal(null);
                      setBoardSettingsOpen(true);
                    }}
                    className="h-8 px-3 rounded-lg border border-[var(--bdr2)] bg-[var(--card)] text-[12px] font-medium text-[var(--t1)] hover:bg-[var(--s2)] inline-flex items-center gap-1.5"
                  >
                    <Settings size={13} />
                    打开平台设置
                  </button>
                  <button
                    onClick={() => {
                      const idx = platformMismatchModal.installedIdx;
                      const name = platformMismatchModal.installedName;
                      updateProject((p) => ({
                        ...p,
                        platIdx: { ...p.platIdx, [p.dev]: idx },
                        scanned: false,
                      }));
                      setPlatformMismatchModal(null);
                      toast(`已切换画布为「${name}」，现在可以正常开始打印`);
                    }}
                    className="h-8 px-3.5 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-semibold hover:opacity-90 inline-flex items-center gap-1.5"
                  >
                    <RefreshCw size={13} />
                    一键切换为{platformMismatchModal.installedName}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {page === 'dev' && (
        <DeviceView
          devices={devices}
          selectedDevId={selectedDevId}
          onSelectDev={setSelectedDevId}
          onUpdateDevice={(id, updater) =>
            setDevices((prev) => prev.map((d) => (d.id === id ? updater(d) : d)))
          }
          onAddDevice={(dev) => setDevices((prev) => [...prev, dev])}
          onOpenProject={() => setPage('work')}
          onGoAfterStep={() => {
            const afterIdx = currentCraft?.steps.indexOf('after') ?? -1;
            if (afterIdx >= 0) {
              updateProject((p) => ({ ...p, step: afterIdx }));
            }
            setRail('cases');
            setCasesView('flow');
            setPage('work');
          }}
          onToast={toast}
        />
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

      {/* Toast Notification */}
      <div
        className={`fixed left-1/2 bottom-6 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[var(--inv)] text-[var(--ink)] text-[12.5px] font-medium shadow-xl pointer-events-none transition-all duration-200 ${
          toastMsg ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        }`}
      >
        {toastMsg}
      </div>
    </div>
  );
}
