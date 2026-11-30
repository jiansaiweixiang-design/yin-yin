import React, { useState } from 'react';
import {
  Plus,
  Pause,
  Play,
  Square,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Home,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Trash2,
  X,
  Wifi,
  Crosshair,
  Thermometer,
  Droplets,
  BarChart3,
} from 'lucide-react';
import {
  DeviceInfo,
  DeviceInkPack,
  DeviceSubTab,
  DeviceType,
  InkUsageRecord,
  ProjectTab,
} from '../types/studio';
import {
  CRAFT_CASES,
  INK_PACK_OPTIONS,
  MATERIALS,
  PLATFORMS,
  getDeviceInksForPack,
} from '../data/studioData';
import { ToggleSwitch } from './ProcessedArtwork';
import { LaserModuleIcon, PlatformIcon, UvPrinterIcon } from './Icons';
import { LaminatorGuideStage } from './LaminatorGuideStage';

interface InkDayBucket {
  label: string;
  jobs: number;
  c: number;
  m: number;
  y: number;
  k: number;
  w: number;
  g: number;
}

const BASE_INK_STATS_7D: InkDayBucket[] = [
  { label: '6天前', jobs: 2, c: 0.22, m: 0.28, y: 0.19, k: 0.34, w: 1.45, g: 0.85 },
  { label: '5天前', jobs: 3, c: 0.38, m: 0.44, y: 0.31, k: 0.49, w: 2.35, g: 1.42 },
  { label: '4天前', jobs: 1, c: 0.14, m: 0.18, y: 0.12, k: 0.21, w: 0.88, g: 0.54 },
  { label: '3天前', jobs: 4, c: 0.52, m: 0.61, y: 0.43, k: 0.68, w: 3.18, g: 1.96 },
  { label: '前天', jobs: 2, c: 0.26, m: 0.31, y: 0.22, k: 0.37, w: 1.72, g: 1.08 },
  { label: '昨天', jobs: 3, c: 0.41, m: 0.49, y: 0.35, k: 0.55, w: 2.64, g: 1.58 },
  { label: '今天', jobs: 2, c: 0.29, m: 0.36, y: 0.25, k: 0.42, w: 1.95, g: 1.16 },
];

const BASE_INK_STATS_30D: InkDayBucket[] = [
  { label: '第1周', jobs: 12, c: 1.48, m: 1.82, y: 1.24, k: 2.15, w: 9.8, g: 5.9 },
  { label: '第2周', jobs: 16, c: 2.05, m: 2.46, y: 1.72, k: 2.84, w: 13.4, g: 8.1 },
  { label: '第3周', jobs: 14, c: 1.76, m: 2.11, y: 1.48, k: 2.42, w: 11.6, g: 6.9 },
  { label: '本周', jobs: 17, c: 2.22, m: 2.67, y: 1.87, k: 3.06, w: 14.17, g: 8.59 },
];

interface DeviceGuideBanner {
  craftName: string;
  stepIndex: number;
  totalSteps: number;
  inkReady: boolean;
  targetInkLabel: string;
  onReturnToWork: () => void;
  onFocusInk: () => void;
}

interface DeviceViewProps {
  devices: DeviceInfo[];
  tabs: ProjectTab[];
  selectedDevId: string;
  inkUsageLogs?: InkUsageRecord[];
  requiredInkPack?: DeviceInkPack | null;
  guideBanner?: DeviceGuideBanner | null;
  onInkModalOpenChange?: (open: boolean) => void;
  onSelectDev: (id: string) => void;
  onSelectTab: (tabId: string) => void;
  onUpdateDevice: (id: string, updater: (d: DeviceInfo) => DeviceInfo) => void;
  onAddDevice: (dev: DeviceInfo) => void;
  onOpenProject: () => void;
  onGoAfterStep: () => void;
  onGoNacreSecondPrint?: () => void;
  onToast: (msg: string) => void;
}

export const DeviceView: React.FC<DeviceViewProps> = ({
  devices,
  tabs,
  selectedDevId,
  inkUsageLogs = [],
  requiredInkPack = null,
  guideBanner = null,
  onInkModalOpenChange,
  onSelectDev,
  onSelectTab,
  onUpdateDevice,
  onAddDevice,
  onOpenProject,
  onGoAfterStep,
  onGoNacreSecondPrint,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<DeviceSubTab>('overview');
  const [renaming, setRenaming] = useState(false);
  const [renameVal, setRenameVal] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newDevName, setNewDevName] = useState('ePrint Pro 实验室');
  const [newDevType, setNewDevType] = useState<DeviceType>('e');
  const [newDevIp, setNewDevIp] = useState('192.168.1.132');
  const [runningMaint, setRunningMaint] = useState<string | null>(null);
  const [showNacreGuide, setShowNacreGuide] = useState(false);
  const [inkSimModalOpen, setInkSimModalOpenState] = useState(false);
  const setInkSimModalOpen = (open: boolean) => {
    setInkSimModalOpenState(open);
    onInkModalOpenChange?.(open);
  };
  const [inkStatsRange, setInkStatsRange] = useState<'7d' | '30d'>('7d');
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);

  const device = devices.find((d) => d.id === selectedDevId) ?? devices[0];

  const handleJog = (dx: number, dy: number, dz: number) => {
    if (!device.connected) {
      onToast('请先连接设备后再进行手动定位');
      return;
    }
    const step = device.jog.step;
    onUpdateDevice(device.id, (d) => ({
      ...d,
      jog: {
        ...d.jog,
        x: Math.max(0, +(d.jog.x + dx * step).toFixed(1)),
        y: Math.max(0, +(d.jog.y + dy * step).toFixed(1)),
        z: Math.max(0, +(d.jog.z + dz * step).toFixed(1)),
      },
    }));
  };

  const handleHome = () => {
    if (!device.connected) return onToast('请先连接设备');
    onUpdateDevice(device.id, (d) => ({ ...d, jog: { ...d.jog, x: 0, y: 0, z: 0 } }));
    onToast(`${device.name} 已执行三轴归零`);
  };

  const handleRunMaint = (name: string) => {
    if (!device.connected) return onToast('设备离线，无法执行维护动作');
    setRunningMaint(name);
    onToast(`正在执行：${name}…`);
    setTimeout(() => {
      setRunningMaint(null);
      onUpdateDevice(device.id, (d) => ({
        ...d,
        maintenanceLog: { ...d.maintenanceLog, [name]: '刚刚完成 · 状态正常' },
      }));
      onToast(`${name} 已完成`);
    }, 1100);
  };

  const handleRefillInk = (inkName: string) => {
    onUpdateDevice(device.id, (d) => ({
      ...d,
      inks: d.inks?.map((i) => (i.name === inkName ? { ...i, pct: 100 } : i)),
      alerts: d.alerts.map((a) =>
        inkName.includes('白') && a.title.includes('白墨') ? { ...a, resolved: true } : a
      ),
    }));
    onToast(`已将 ${inkName} 墨盒余量重置为 100%`);
  };

  const handleMoveQueue = (idx: number, dir: -1 | 1) => {
    onUpdateDevice(device.id, (d) => {
      const next = [...d.queue];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return d;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...d, queue: next };
    });
  };

  const handleSaveRename = () => {
    const trimmed = renameVal.trim();
    if (trimmed) {
      onUpdateDevice(device.id, (d) => ({ ...d, name: trimmed }));
      onToast(`设备已重命名为「${trimmed}」`);
    }
    setRenaming(false);
  };

  const handleCreateDevice = () => {
    const id = `dev-${Date.now()}`;
    const isUv = newDevType === 'e';
    onAddDevice({
      id,
      type: newDevType,
      name: newDevName.trim() || (isUv ? 'ePrint 新设备' : 'Ray5 新设备'),
      model: isUv ? 'Longer ePrint UV' : 'Longer Ray5 20W',
      bedLabel: isUv ? 'UV 打印机 · 330 × 420 mm' : '激光雕刻机 · 400 × 400 mm',
      ip: newDevIp.trim() || '192.168.1.140',
      firmware: isUv ? 'v2.4.18' : 'v1.9.4',
      connected: true,
      installedPlatformId: 'std',
      inkPack: isUv ? 'standard' : 'laser',
      job: null,
      queue: [],
      inks: isUv ? getDeviceInksForPack('standard') : undefined,
      jog: { x: 0, y: 0, z: 0, step: 1 },
      temps: { head: 28.5, bed: 24.0, humidity: 45 },
      alerts: [],
      settings: { autoSleep: true, safetyLid: true, airAssist: !isUv, autoWhiteCirc: isUv },
      maintenanceLog: isUv
        ? { 喷嘴检查: '首次校准正常', 清洗喷头: '—', 白墨循环: '已就绪', 平台与视觉校准: '已完成' }
        : { 激光镜片检查: '洁净', 气泵压力检测: '正常', 焦点高度校准: '已完成', 限位开关测试: '通过' },
    });
    onSelectDev(id);
    setAddModalOpen(false);
    onToast('新设备已配对并连接');
  };

  const subTabs: Array<{ id: DeviceSubTab; label: string }> = [
    { id: 'overview', label: '概览' },
    { id: 'manual', label: '手动控制' },
    { id: 'maintenance', label: '维护' },
    { id: 'health', label: '健康与报警' },
    { id: 'settings', label: '设置' },
  ];

  const activeAlerts = device.alerts.filter((a) => !a.resolved);

  return (
    <div className="flex-1 min-h-0 flex relative">
      {/* Left Device List */}
      <aside className="w-[292px] shrink-0 border-r border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-2.5 overflow-y-auto">
        <div className="flex items-center justify-between mb-1">
          <b className="text-[14px] font-semibold">我的设备</b>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="h-7 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[11.5px] font-medium flex items-center gap-1 cursor-pointer"
          >
            <Plus size={13} /> 添加设备
          </button>
        </div>

        {devices.map((d) => {
          const selected = d.id === device.id;
          const statusLabel = d.job?.running
            ? `加工中 ${d.job.progress}%`
            : d.job?.paused
            ? `已暂停 ${d.job.progress}%`
            : d.connected
            ? '在线空闲'
            : '离线';
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDev(d.id)}
              className={`w-full text-left p-3 rounded-xl border transition-colors flex flex-col gap-1.5 cursor-pointer ${
                selected
                  ? 'border-[var(--ac)] bg-[var(--acs)]/55'
                  : 'border-[var(--bd)] bg-[var(--sf)] hover:border-[var(--bd2)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[13px] flex items-center gap-2 text-[var(--t1)]">
                  {d.type === 'e' ? (
                    <UvPrinterIcon size={15} className="text-[var(--uv)]" />
                  ) : (
                    <LaserModuleIcon size={15} className="text-[var(--lz)]" />
                  )}
                  {d.name}
                </span>
                <span
                  className={`text-[11px] font-medium ${
                    d.job?.running
                      ? 'text-[var(--ac)]'
                      : d.connected
                      ? 'text-[var(--ok)]'
                      : 'text-[var(--t3)]'
                  }`}
                >
                  {statusLabel}
                </span>
              </div>
              <div className="text-[11px] text-[var(--t3)]">{d.bedLabel}</div>
              {d.job && (
                <div className="h-1.5 rounded-full bg-[var(--bd2)] overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-[var(--ac)] transition-all duration-300"
                    style={{ width: `${d.job.progress}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </aside>

      {/* Right Device Detail */}
      <main className="flex-1 min-w-0 overflow-y-auto px-8 py-6 flex flex-col gap-5">
        {/* Cross-Page Active Craft Guide Bar */}
        {guideBanner && (
          <div
            data-coach-keep="true"
            className={`rounded-xl border px-4 py-2.5 flex items-center justify-between gap-4 flex-wrap transition-colors ${
              guideBanner.inkReady
                ? 'border-emerald-500/40 bg-emerald-500/8'
                : 'border-[var(--ac)]/40 bg-[var(--acs)]/65'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0 text-[12.5px]">
              <span
                className={`font-semibold whitespace-nowrap ${
                  guideBanner.inkReady
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-[var(--ac)]'
                }`}
              >
                跨页引导 · {guideBanner.craftName} ({guideBanner.stepIndex}/{guideBanner.totalSteps})
              </span>
              <span className="text-[var(--t3)]">·</span>
              <span className="text-[var(--t1)] truncate">
                {guideBanner.inkReady
                  ? `已装「${guideBanner.targetInkLabel}」，软件墨水模式已自动同步`
                  : `请将本机墨水配置切换为「${guideBanner.targetInkLabel}」`}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!guideBanner.inkReady && (
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('overview');
                    guideBanner.onFocusInk();
                  }}
                  className="h-7.5 px-3 rounded-lg border border-[var(--ac)]/45 bg-[var(--sf)] hover:bg-[var(--hv)] text-[11.5px] font-medium text-[var(--ac)] whitespace-nowrap cursor-pointer"
                >
                  定位墨水设置
                </button>
              )}
              <button
                type="button"
                data-coach-target="cross-page-return"
                onClick={guideBanner.onReturnToWork}
                className={`h-7.5 px-3.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90 ${
                  guideBanner.inkReady
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[var(--inv)] text-[var(--ink)]'
                }`}
              >
                {guideBanner.inkReady ? '配置完成，返回画布继续 →' : '返回画布'}
              </button>
            </div>
          </div>
        )}

        {/* Device Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            {renaming ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={renameVal}
                  onChange={(e) => setRenameVal(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveRename()}
                  className="h-8 px-2.5 rounded-lg border border-[var(--ac)] bg-[var(--sf)] text-[16px] font-semibold"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveRename}
                  className="h-8 px-3 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
                >
                  保存
                </button>
                <button
                  type="button"
                  onClick={() => setRenaming(false)}
                  className="h-8 px-2.5 rounded-lg border border-[var(--bd2)] text-[12px] cursor-pointer"
                >
                  取消
                </button>
              </div>
            ) : (
              <h2 className="text-[20px] font-bold text-[var(--t1)] m-0">{device.name}</h2>
            )}
            <div className="text-[12px] text-[var(--t2)] mt-0.5 flex items-center gap-2">
              <span>{device.model}</span>
              <span>·</span>
              <span className="font-mono-num">{device.ip}</span>
              <span>·</span>
              <span className={device.connected ? 'text-[var(--ok)] font-medium' : 'text-[var(--t3)]'}>
                {device.connected ? '局域网已连接' : '未连接'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRenameVal(device.name);
                setRenaming(true);
              }}
              className="h-8 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] font-medium cursor-pointer"
            >
              重命名
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateDevice(device.id, (d) => ({
                  ...d,
                  connected: !d.connected,
                  job: d.connected && d.job ? { ...d.job, running: false, paused: true } : d.job,
                }));
                onToast(device.connected ? `已断开 ${device.name}` : `已重新连接 ${device.name}`);
              }}
              className="h-8 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] font-medium cursor-pointer"
            >
              {device.connected ? '断开连接' : '连接设备'}
            </button>
          </div>
        </div>

        {/* Sub-tab Segmented Bar */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--hv)] self-start">
          {subTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`h-7 px-3.5 rounded-md text-[12px] font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                subTab === t.id ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs' : 'text-[var(--t2)] hover:text-[var(--t1)]'
              }`}
            >
              <span>{t.label}</span>
              {t.id === 'health' && activeAlerts.length > 0 && (
                <span className="font-mono-num text-[10.5px] text-[var(--warn)] font-semibold">
                  {activeAlerts.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {subTab === 'overview' && (
          <div className="grid grid-cols-2 gap-4 max-w-[1000px]">
            {/* Current Job */}
            <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <b className="text-[13px]">当前作业</b>
                <button
                  type="button"
                  onClick={onOpenProject}
                  className="text-[12px] text-[var(--ac)] hover:underline cursor-pointer"
                >
                  返回画布项目
                </button>
              </div>
              {device.job ? (
                <>
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <div className="min-w-0">
                      <div className="font-medium truncate">
                        {device.job.craftName} · {device.job.projectName}
                      </div>
                      {device.job.stageLabel && (
                        <div className="text-[11px] text-[var(--t3)] mt-0.5">
                          当前阶段：{device.job.stageLabel}
                        </div>
                      )}
                    </div>
                    <span className="font-mono-num font-semibold text-[var(--ac)] shrink-0">
                      {device.job.progress}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bd2)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--ac)] transition-all duration-300"
                      style={{ width: `${device.job.progress}%` }}
                    />
                  </div>
                  {device.job.craftId === 'nacre' &&
                  device.job.nacreStage === 1 &&
                  device.job.progress >= 100 ? (
                    <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/8 p-3 flex flex-col gap-2.5">
                      <div className="flex items-center gap-1.5 text-[12px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 size={14} className="shrink-0" />
                        <span>第 1/2 步完成：底色与贴合胶已印好</span>
                      </div>
                      <p className="text-[11.5px] text-[var(--t2)] leading-relaxed m-0">
                        请取出工件，使用覆膜机冷裱贝壳膜并低角度撕除废膜，再紧贴左下原点放回平台。
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowNacreGuide((v) => !v)}
                          className="h-7 px-2.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[11.5px] font-medium cursor-pointer"
                        >
                          {showNacreGuide ? '收起覆膜机 3 步动图' : '查看覆膜机 3 步动图'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onGoNacreSecondPrint?.()}
                          className="h-7 px-3 rounded-lg bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[11.5px] font-medium cursor-pointer"
                        >
                          已覆膜并放回原位，去对位二次上色 →
                        </button>
                      </div>
                      {showNacreGuide && (
                        <div className="pt-1">
                          <LaminatorGuideStage variant="nacre" compact />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!device.job.running}
                        onClick={() =>
                          onUpdateDevice(device.id, (d) =>
                            d.job ? { ...d, job: { ...d.job, running: false, paused: true } } : d
                          )
                        }
                        className="h-7 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] disabled:opacity-40 text-[12px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pause size={12} /> 暂停
                      </button>
                      <button
                        type="button"
                        disabled={device.job.running || device.job.progress >= 100}
                        onClick={() =>
                          onUpdateDevice(device.id, (d) =>
                            d.job ? { ...d, job: { ...d.job, running: true, paused: false } } : d
                          )
                        }
                        className="h-7 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] disabled:opacity-40 text-[12px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play size={12} /> 继续
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateDevice(device.id, (d) => ({ ...d, job: null }));
                          onToast('当前加工任务已停止');
                        }}
                        className="h-7 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Square size={11} /> 停止
                      </button>
                      {device.job.progress >= 100 && device.job.hasAfterStep && (
                        <button
                          type="button"
                          onClick={onGoAfterStep}
                          className="ml-auto h-7 px-3 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
                        >
                          去完成后处理
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="py-5 text-center text-[var(--t3)] text-[12px]">
                  暂无正在执行的作业。在画布中点击“开始加工”即可下发。
                </div>
              )}
            </div>

            {/* Job Queue */}
            <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <b className="text-[13px]">加工队列</b>
                <span className="text-[11px] text-[var(--t3)] font-mono-num">{device.queue.length} 项</span>
              </div>
              {device.queue.length === 0 ? (
                <div className="py-5 text-center text-[var(--t3)] text-[12px]">队列为空</div>
              ) : (
                <div className="flex flex-col gap-2">
                  {device.queue.map((q, idx) => (
                    <div
                      key={q.id}
                      className="px-3 py-2 rounded-lg border border-[var(--bd)] bg-[var(--sub)] flex items-center gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-[12px] truncate">{q.title}</div>
                        <div className="text-[11px] text-[var(--t3)]">
                          {q.craftName} · {q.material} · 约 {q.estMinutes} 分钟
                        </div>
                      </div>
                      <button
                        type="button"
                        title="立即开始"
                        onClick={() => {
                          onUpdateDevice(device.id, (d) => ({
                            ...d,
                            connected: true,
                            job: {
                              running: true,
                              paused: false,
                              progress: 0,
                              projectName: q.title,
                              craftId: q.craftId,
                              craftName: q.craftName,
                              hasAfterStep: q.craftId === 'foil',
                              totalMinutes: q.estMinutes,
                              stageLabel: d.type === 'e' ? 'UV 打印中' : '激光加工中',
                            },
                            queue: d.queue.filter((x) => x.id !== q.id),
                          }));
                          onToast(`已开始队列任务：${q.title}`);
                        }}
                        className="w-6 h-6 rounded grid place-items-center text-[var(--ac)] hover:bg-[var(--hv)] cursor-pointer"
                      >
                        <Play size={12} />
                      </button>
                      <button
                        type="button"
                        title="上移"
                        disabled={idx === 0}
                        onClick={() => handleMoveQueue(idx, -1)}
                        className="w-6 h-6 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        title="移除"
                        onClick={() =>
                          onUpdateDevice(device.id, (d) => ({
                            ...d,
                            queue: d.queue.filter((x) => x.id !== q.id),
                          }))
                        }
                        className="w-6 h-6 rounded grid place-items-center text-[var(--t3)] hover:text-[var(--warn)] cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Hardware Ink Configuration (Read-Only Hardware Status; Prototype Simulation Separated) */}
            {device.type === 'e' &&
              (() => {
                const curPack =
                  INK_PACK_OPTIONS.find((o) => o.id === (device.inkPack ?? 'standard')) ??
                  INK_PACK_OPTIONS[0];
                const needsSwitch =
                  !!requiredInkPack && (device.inkPack ?? 'standard') !== requiredInkPack;
                return (
                  <div
                    className={`col-span-2 rounded-xl border px-4 py-3 flex items-center justify-between gap-4 flex-wrap transition-colors ${
                      needsSwitch
                        ? 'border-red-400/70 bg-red-50/55 dark:bg-red-950/25'
                        : 'border-[var(--bd)] bg-[var(--sf)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-[12.5px] font-semibold text-[var(--t1)] shrink-0">
                        墨水配置
                      </span>
                      <span className="text-[12.5px] font-medium text-[var(--t1)]">
                        {curPack.name}
                      </span>
                      <span className="text-[11.5px] text-[var(--t3)] truncate">
                        {curPack.channels.join(' · ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[11px] text-[var(--t3)]">硬件自动识别</span>
                      {needsSwitch && (
                        <button
                          type="button"
                          data-coach-target="device-ink-switch"
                          onClick={() => setInkSimModalOpen(true)}
                          className="h-7 px-2.5 rounded-lg border border-[var(--ac)] bg-[var(--ac)] text-white hover:opacity-90 text-[11.5px] font-medium cursor-pointer transition-colors"
                        >
                          切换墨水配置
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

            {/* Ink Levels (UV) or Optical Status (Laser) */}
            {device.inks ? (
              <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <b className="text-[13px]">墨盒余量</b>
                  <span className="text-[11px] text-[var(--t3)]">低于 30% 提醒</span>
                </div>
                {device.inks.map((ink) => (
                  <div key={ink.name} className="flex items-center gap-2.5 text-[12px]">
                    <span className="w-12 text-[var(--t2)] shrink-0">{ink.name}</span>
                    <div className="flex-1 h-2 rounded-full bg-[var(--bd2)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${ink.pct}%`,
                          background: ink.pct < 30 ? 'var(--warn)' : ink.color,
                        }}
                      />
                    </div>
                    <span
                      className={`w-10 text-right font-mono-num shrink-0 ${
                        ink.pct < 30 ? 'text-[var(--warn)] font-semibold' : 'text-[var(--t2)]'
                      }`}
                    >
                      {ink.pct}%
                    </span>
                    {ink.pct < 40 && (
                      <button
                        type="button"
                        onClick={() => handleRefillInk(ink.name)}
                        className="text-[11px] text-[var(--ac)] hover:underline shrink-0 cursor-pointer"
                      >
                        补充
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-3">
                <b className="text-[13px]">激光模组与气泵状态</b>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-lg bg-[var(--sub)] border border-[var(--bd)]">
                    <div className="text-[11px] text-[var(--t3)]">二极管温度</div>
                    <div className="text-[16px] font-semibold font-mono-num mt-1">{device.temps.head}°C</div>
                  </div>
                  <div className="p-3 rounded-lg bg-[var(--sub)] border border-[var(--bd)]">
                    <div className="text-[11px] text-[var(--t3)]">气泵辅助</div>
                    <div className="text-[15px] font-semibold mt-1 text-[var(--ok)]">
                      {device.settings.airAssist ? '已开启' : '关闭'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[var(--sub)] border border-[var(--bd)]">
                    <div className="text-[11px] text-[var(--t3)]">安全防护罩</div>
                    <div className="text-[15px] font-semibold mt-1 text-[var(--ok)]">已闭合</div>
                  </div>
                </div>
              </div>
            )}

            {/* Ink Consumption Statistics Chart (replaces duplicate Quick Maintenance) */}
            {device.type === 'e' ? (
              (() => {
                const liveLogs = inkUsageLogs.filter((l) => l.deviceId === device.id);
                const liveSum = liveLogs.reduce(
                  (acc, r) => ({
                    jobs: acc.jobs + 1,
                    c: acc.c + r.c,
                    m: acc.m + r.m,
                    y: acc.y + r.y,
                    k: acc.k + r.k,
                    w: acc.w + r.w,
                    g: acc.g + r.g,
                  }),
                  { jobs: 0, c: 0, m: 0, y: 0, k: 0, w: 0, g: 0 }
                );
                const baseBuckets =
                  inkStatsRange === '7d' ? BASE_INK_STATS_7D : BASE_INK_STATS_30D;
                const buckets = baseBuckets.map((b, i) =>
                  i === baseBuckets.length - 1
                    ? {
                        ...b,
                        jobs: b.jobs + liveSum.jobs,
                        c: +(b.c + liveSum.c).toFixed(2),
                        m: +(b.m + liveSum.m).toFixed(2),
                        y: +(b.y + liveSum.y).toFixed(2),
                        k: +(b.k + liveSum.k).toFixed(2),
                        w: +(b.w + liveSum.w).toFixed(2),
                        g: +(b.g + liveSum.g).toFixed(2),
                      }
                    : b
                );
                const bucketTotals = buckets.map((b) =>
                  +(b.c + b.m + b.y + b.k + b.w + b.g).toFixed(2)
                );
                const maxTotal = Math.max(1, ...bucketTotals);
                const grandTotal = +bucketTotals.reduce((a, b) => a + b, 0).toFixed(2);
                const totalJobs = buckets.reduce((a, b) => a + b.jobs, 0);
                const avgPerJob = totalJobs > 0 ? +(grandTotal / totalJobs).toFixed(2) : 0;
                const chTotals = [
                  { code: 'C', val: buckets.reduce((s, b) => s + b.c, 0), color: '#00a8e8' },
                  { code: 'M', val: buckets.reduce((s, b) => s + b.m, 0), color: '#e6007e' },
                  { code: 'Y', val: buckets.reduce((s, b) => s + b.y, 0), color: '#facc15' },
                  { code: 'K', val: buckets.reduce((s, b) => s + b.k, 0), color: '#1e293b' },
                  { code: 'W', val: buckets.reduce((s, b) => s + b.w, 0), color: '#cbd5e1' },
                  { code: 'G', val: buckets.reduce((s, b) => s + b.g, 0), color: '#64748b' },
                ];
                const hovered =
                  hoveredBucketIdx !== null ? buckets[hoveredBucketIdx] ?? null : null;
                const hoveredTotal =
                  hoveredBucketIdx !== null ? bucketTotals[hoveredBucketIdx] ?? 0 : 0;

                return (
                  <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <BarChart3 size={14} className="text-[var(--ac)]" />
                        <b className="text-[13px]">耗墨统计</b>
                      </div>
                      <div className="inline-flex p-0.5 rounded-lg bg-[var(--hv)] text-[11px]">
                        {(
                          [
                            ['7d', '近 7 天'],
                            ['30d', '近 30 天'],
                          ] as const
                        ).map(([rk, lbl]) => (
                          <button
                            key={rk}
                            type="button"
                            onClick={() => {
                              setInkStatsRange(rk);
                              setHoveredBucketIdx(null);
                            }}
                            className={`h-6 px-2.5 rounded-md font-medium cursor-pointer transition-colors ${
                              inkStatsRange === rk
                                ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                                : 'text-[var(--t2)] hover:text-[var(--t1)]'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* KPI strip */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="px-2.5 py-2 rounded-lg bg-[var(--sub)] border border-[var(--bd)]">
                        <div className="text-[10.5px] text-[var(--t3)]">累计耗墨</div>
                        <div className="text-[14px] font-semibold font-mono-num text-[var(--t1)] mt-0.5">
                          {grandTotal.toFixed(1)} <span className="text-[10.5px] font-normal text-[var(--t3)]">ml</span>
                        </div>
                      </div>
                      <div className="px-2.5 py-2 rounded-lg bg-[var(--sub)] border border-[var(--bd)]">
                        <div className="text-[10.5px] text-[var(--t3)]">完成任务</div>
                        <div className="text-[14px] font-semibold font-mono-num text-[var(--t1)] mt-0.5">
                          {totalJobs} <span className="text-[10.5px] font-normal text-[var(--t3)]">单</span>
                        </div>
                      </div>
                      <div className="px-2.5 py-2 rounded-lg bg-[var(--sub)] border border-[var(--bd)]">
                        <div className="text-[10.5px] text-[var(--t3)]">单次均值</div>
                        <div className="text-[14px] font-semibold font-mono-num text-[var(--t1)] mt-0.5">
                          {avgPerJob.toFixed(2)} <span className="text-[10.5px] font-normal text-[var(--t3)]">ml</span>
                        </div>
                      </div>
                    </div>

                    {/* Stacked bar chart */}
                    <div className="relative pt-1">
                      <div className="h-[118px] flex items-end gap-2 px-1">
                        {buckets.map((b, idx) => {
                          const total = bucketTotals[idx];
                          const hPct = Math.max(8, (total / maxTotal) * 100);
                          const segs = [
                            { key: 'c', val: b.c, bg: '#00a8e8' },
                            { key: 'm', val: b.m, bg: '#e6007e' },
                            { key: 'y', val: b.y, bg: '#facc15' },
                            { key: 'k', val: b.k, bg: '#1e293b' },
                            { key: 'w', val: b.w, bg: '#cbd5e1' },
                            { key: 'g', val: b.g, bg: '#64748b' },
                          ];
                          const isHov = hoveredBucketIdx === idx;
                          return (
                            <div
                              key={b.label}
                              onMouseEnter={() => setHoveredBucketIdx(idx)}
                              onMouseLeave={() => setHoveredBucketIdx(null)}
                              className="flex-1 h-full flex flex-col items-center justify-end gap-1 cursor-pointer group"
                            >
                              <span
                                className={`text-[10px] font-mono-num transition-opacity ${
                                  isHov ? 'text-[var(--t1)] font-semibold opacity-100' : 'text-[var(--t3)] opacity-75'
                                }`}
                              >
                                {total.toFixed(1)}
                              </span>
                              <div className="w-full max-w-[32px] h-[84px] flex items-end justify-center">
                                <div
                                  style={{ height: `${hPct}%` }}
                                  className={`w-full rounded-t-md overflow-hidden flex flex-col-reverse transition-all ${
                                    isHov ? 'ring-2 ring-[var(--ac)]/50 brightness-105' : ''
                                  }`}
                                >
                                  {segs.map((seg) =>
                                    seg.val > 0 ? (
                                      <div
                                        key={seg.key}
                                        style={{
                                          height: `${(seg.val / total) * 100}%`,
                                          background: seg.bg,
                                        }}
                                      />
                                    ) : null
                                  )}
                                </div>
                              </div>
                              <span className="text-[10px] text-[var(--t3)] truncate">
                                {b.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {hovered && (
                        <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-[var(--t1)] shrink-0">
                            {hovered.label} · {hovered.jobs} 单 · {hoveredTotal.toFixed(2)} ml
                          </span>
                          <span className="font-mono-num text-[10.5px] text-[var(--t2)] truncate">
                            C {hovered.c} · M {hovered.m} · Y {hovered.y} · K {hovered.k} · W {hovered.w} · G {hovered.g}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Channel totals legend */}
                    <div className="grid grid-cols-6 gap-1 pt-2 border-t border-[var(--bd)]">
                      {chTotals.map((ch) => (
                        <div key={ch.code} className="flex flex-col items-center gap-0.5">
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-[var(--t2)] font-medium">
                            <span
                              className="w-2 h-2 rounded-full border border-black/10"
                              style={{ background: ch.color }}
                            />
                            {ch.code}
                          </span>
                          <span className="text-[10px] font-mono-num text-[var(--t3)]">
                            {ch.val.toFixed(1)}ml
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <BarChart3 size={14} className="text-[var(--lz)]" />
                    <b className="text-[13px]">近 7 天激光加工统计</b>
                  </div>
                  <span className="text-[11px] font-mono-num text-[var(--t3)]">累计 6.4 小时</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-lg bg-[var(--sub)] border border-[var(--bd)]">
                    <div className="text-[10.5px] text-[var(--t3)]">完成任务</div>
                    <div className="text-[14px] font-semibold font-mono-num mt-0.5">14 单</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--sub)] border border-[var(--bd)]">
                    <div className="text-[10.5px] text-[var(--t3)]">平均功率</div>
                    <div className="text-[14px] font-semibold font-mono-num mt-0.5">68%</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--sub)] border border-[var(--bd)]">
                    <div className="text-[10.5px] text-[var(--t3)]">光路寿命</div>
                    <div className="text-[14px] font-semibold font-mono-num mt-0.5 text-[var(--ok)]">
                      96%
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-[var(--t3)]">
                  维护操作（镜片清洁、红光校准等）请切换至上方「维护」标签执行。
                </div>
              </div>
            )}

            {/* Hardware-Detected Platform Status + Installation Tutorial (NOT click-to-install) */}
            {(() => {
              const allPlats = PLATFORMS[device.type];
              const detectedPlat =
                allPlats.find((p) => p.id === device.installedPlatformId) ?? allPlats[0];
              return (
                <div className="col-span-2 rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[var(--acs)]/70 border border-[var(--ac)]/25 grid place-items-center shrink-0">
                        <PlatformIcon
                          iconKey={detectedPlat.iconKey}
                          size={22}
                          className="text-[var(--ac)]"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <b className="text-[13px] text-[var(--t1)]">
                            当前识别平台：{detectedPlat.name}
                          </b>
                          <span className="text-[11px] font-mono-num text-[var(--t3)]">
                            {detectedPlat.desc}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-[var(--t2)] mt-0.5">
                          打印平台由机腔硬件触点自动识别。
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Supported physical platforms */}
                  <div className="grid grid-cols-5 gap-2 pt-2 border-t border-[var(--bd)]">
                    {allPlats.map((p) => {
                      const isCurrent = detectedPlat.id === p.id;
                      return (
                        <div
                          key={p.id}
                          className={`p-2.5 rounded-xl border text-left flex flex-col gap-1 ${
                            isCurrent
                              ? 'border-[var(--ac)]/60 bg-[var(--acs)]/35'
                              : 'border-[var(--bd)] bg-[var(--sub)]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <PlatformIcon iconKey={p.iconKey} size={18} className="text-[var(--t1)]" />
                            {isCurrent && (
                              <span className="text-[10px] font-medium text-[var(--ac)]">
                                已识别
                              </span>
                            )}
                          </div>
                          <div className="text-[12px] font-medium truncate text-[var(--t1)]">
                            {p.name}
                          </div>
                          <div className="text-[10.5px] text-[var(--t3)] truncate font-mono-num">
                            {p.desc}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* I.5: Projects bound to this device */}
            <div className="col-span-2 rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <b className="text-[13px]">引用这台设备的项目</b>
                <span className="text-[11px] font-mono-num text-[var(--t3)]">
                  {tabs.filter((t) => t.deviceId === device.id).length} 个项目
                </span>
              </div>
              {(() => {
                const boundProjects = tabs.filter((t) => t.deviceId === device.id);
                if (boundProjects.length === 0) {
                  return (
                    <div className="text-[12px] text-[var(--t3)] py-4 text-center rounded-lg bg-[var(--sub)]/50">
                      暂无绑定到此设备的项目
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {boundProjects.map((t) => {
                      const craft = CRAFT_CASES.find((c) => c.id === t.recId);
                      const mat = MATERIALS[t.mat] ?? MATERIALS[0];
                      const plat =
                        PLATFORMS[t.dev]?.[t.platIdx[t.dev]] ?? PLATFORMS[t.dev]?.[0];
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onSelectTab(t.id)}
                          className="p-2.5 rounded-xl border border-[var(--bd)] hover:border-[var(--ac)] bg-[var(--sub)]/40 hover:bg-[var(--sub)] text-left flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <div className="w-10 h-10 rounded-lg bg-[var(--sf)] border border-[var(--bd)] overflow-hidden shrink-0">
                            {t.objects.some((o) => o.kind === 'image') ? (
                              <img
                                src={t.im.src}
                                alt={t.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full grid place-items-center text-[10px] text-[var(--t3)]">
                                空白
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[12.5px] font-semibold text-[var(--t1)] truncate">
                              {t.name}
                            </div>
                            <div className="text-[10.5px] text-[var(--t3)] truncate mt-0.5">
                              {craft?.name ?? '自由创作'} · {mat.name} · {plat?.name}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Manual Control Tab */}
        {subTab === 'manual' && (
          <div className="max-w-[760px] rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-5 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div>
                <b className="text-[14px]">三轴手动控制与对焦</b>
                <div className="text-[12px] text-[var(--t2)] mt-0.5 font-mono-num">
                  当前坐标：X {device.jog.x} mm · Y {device.jog.y} mm · Z {device.jog.z} mm
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--hv)]">
                {[0.1, 1, 10].map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() =>
                      onUpdateDevice(device.id, (d) => ({ ...d, jog: { ...d.jog, step } }))
                    }
                    className={`h-7 px-2.5 rounded-md font-mono-num text-[11.5px] font-medium cursor-pointer ${
                      device.jog.step === step
                        ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                        : 'text-[var(--t2)]'
                    }`}
                  >
                    {step} mm
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 items-center">
              <div className="grid grid-cols-3 gap-2 w-[180px] mx-auto">
                <div />
                <button
                  type="button"
                  onClick={() => handleJog(0, 1, 0)}
                  className="h-12 rounded-lg border border-[var(--bd2)] bg-[var(--sub)] hover:bg-[var(--hv)] grid place-items-center cursor-pointer"
                >
                  <ArrowUp size={16} />
                </button>
                <div />
                <button
                  type="button"
                  onClick={() => handleJog(-1, 0, 0)}
                  className="h-12 rounded-lg border border-[var(--bd2)] bg-[var(--sub)] hover:bg-[var(--hv)] grid place-items-center cursor-pointer"
                >
                  <ArrowLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={handleHome}
                  title="归零"
                  className="h-12 rounded-lg border border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)] grid place-items-center cursor-pointer"
                >
                  <Home size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => handleJog(1, 0, 0)}
                  className="h-12 rounded-lg border border-[var(--bd2)] bg-[var(--sub)] hover:bg-[var(--hv)] grid place-items-center cursor-pointer"
                >
                  <ArrowRight size={16} />
                </button>
                <div />
                <button
                  type="button"
                  onClick={() => handleJog(0, -1, 0)}
                  className="h-12 rounded-lg border border-[var(--bd2)] bg-[var(--sub)] hover:bg-[var(--hv)] grid place-items-center cursor-pointer"
                >
                  <ArrowDown size={16} />
                </button>
                <div />
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => handleJog(0, 0, 1)}
                  className="h-10 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12.5px] font-medium cursor-pointer"
                >
                  平台上升 Z +
                </button>
                <button
                  type="button"
                  onClick={() => handleJog(0, 0, -1)}
                  className="h-10 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12.5px] font-medium cursor-pointer"
                >
                  平台下降 Z −
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToast(device.type === 'e' ? '已触发自动激光测高：平台距喷头 2.0 mm' : '已开启 1% 低功率红光走边框预览')
                  }
                  className="h-10 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Crosshair size={14} />
                  {device.type === 'e' ? '自动测高对焦' : '走边框定位预览'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Maintenance Tab */}
        {subTab === 'maintenance' && (
          <div className="max-w-[760px] flex flex-col gap-2.5">
            {Object.entries(device.maintenanceLog).map(([name, lastRun]) => (
              <div
                key={name}
                className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] px-4 py-3.5 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="font-semibold text-[13px]">{name}</div>
                  <div className="text-[11.5px] text-[var(--t3)] mt-0.5">上次记录：{lastRun}</div>
                </div>
                <button
                  type="button"
                  disabled={runningMaint === name}
                  onClick={() => handleRunMaint(name)}
                  className="h-8 px-4 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] font-medium cursor-pointer"
                >
                  {runningMaint === name ? '执行中…' : '立即执行'}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Health & Alerts Tab */}
        {subTab === 'health' && (
          <div className="max-w-[820px] flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4">
                <div className="text-[11.5px] text-[var(--t3)] flex items-center gap-1.5">
                  <Thermometer size={13} /> {device.type === 'e' ? '喷头温度' : '激光头温度'}
                </div>
                <div className="text-[20px] font-bold font-mono-num mt-1">{device.temps.head}°C</div>
              </div>
              <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4">
                <div className="text-[11.5px] text-[var(--t3)] flex items-center gap-1.5">
                  <Thermometer size={13} /> 平台温度
                </div>
                <div className="text-[20px] font-bold font-mono-num mt-1">{device.temps.bed}°C</div>
              </div>
              <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4">
                <div className="text-[11.5px] text-[var(--t3)] flex items-center gap-1.5">
                  <Droplets size={13} /> 环境湿度
                </div>
                <div className="text-[20px] font-bold font-mono-num mt-1">{device.temps.humidity}%</div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-3">
              <b className="text-[13px]">报警与诊断</b>
              {activeAlerts.length === 0 ? (
                <div className="py-4 flex items-center gap-2 text-[var(--ok)] text-[12.5px]">
                  <CheckCircle2 size={16} /> 设备各项传感器与耗材状态正常，无活动报警。
                </div>
              ) : (
                activeAlerts.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-lg border border-red-300/60 bg-red-500/5 flex items-start gap-3"
                  >
                    <AlertTriangle size={16} className="text-[var(--warn)] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="font-semibold text-[12.5px] text-[var(--t1)]">{a.title}</div>
                      <div className="text-[11.5px] text-[var(--t2)] mt-0.5">{a.detail}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRefillInk('白 W')}
                      className="h-7 px-3 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[11.5px] font-medium shrink-0 cursor-pointer"
                    >
                      {a.actionLabel}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {subTab === 'settings' && (
          <div className="max-w-[680px] rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--bd)]">
              <div>
                <div className="font-semibold text-[13px]">固件版本</div>
                <div className="text-[11.5px] text-[var(--t3)] font-mono-num mt-0.5">
                  当前 {device.firmware} · 网络 {device.ip}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToast(`${device.name} 当前已是最新稳定版固件 ${device.firmware}`)}
                className="h-8 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw size={12} /> 检查更新
              </button>
            </div>

            {([
              ['开盖安全急停联锁', 'safetyLid', '加工期间打开防护盖时立即停止输出'],
              ['空闲自动休眠', 'autoSleep', '闲置超过 30 分钟后自动进入低功耗待机'],
              ...(device.type === 'e'
                ? ([['白墨定时自动循环', 'autoWhiteCirc', '每 4 小时轻柔搅拌白墨管路防止沉淀']] as const)
                : ([['切割自动开启气泵辅助', 'airAssist', '防止木板切口熏黑并提升切深']] as const)),
            ] as const).map(([label, key, desc]) => (
              <div key={key} className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-[12.5px]">{label}</div>
                  <div className="text-[11px] text-[var(--t3)]">{desc}</div>
                </div>
                <ToggleSwitch
                  checked={device.settings[key]}
                  onChange={(v) =>
                    onUpdateDevice(device.id, (d) => ({
                      ...d,
                      settings: { ...d.settings, [key]: v },
                    }))
                  }
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Add Device Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="w-full max-w-[420px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] p-5 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <b className="text-[15px] flex items-center gap-2">
                <Wifi size={16} className="text-[var(--ac)]" /> 添加局域网设备
              </b>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-[11.5px] text-[var(--t2)] mb-1">设备名称</label>
                <input
                  type="text"
                  value={newDevName}
                  onChange={(e) => setNewDevName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] text-[12.5px]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-[var(--t2)] mb-1">设备型号</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewDevType('e')}
                    className={`h-9 rounded-lg border text-[12px] font-medium cursor-pointer ${
                      newDevType === 'e' ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]' : 'border-[var(--bd2)]'
                    }`}
                  >
                    ePrint UV 打印机
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewDevType('r')}
                    className={`h-9 rounded-lg border text-[12px] font-medium cursor-pointer ${
                      newDevType === 'r' ? 'border-[var(--ac)] bg-[var(--acs)] text-[var(--ac)]' : 'border-[var(--bd2)]'
                    }`}
                  >
                    Ray5 激光雕刻机
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[11.5px] text-[var(--t2)] mb-1">局域网 IP 地址</label>
                <input
                  type="text"
                  value={newDevIp}
                  onChange={(e) => setNewDevIp(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] font-mono-num text-[12.5px]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="h-8 px-3.5 rounded-lg border border-[var(--bd2)] text-[12px] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleCreateDevice}
                className="h-8 px-4 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
              >
                配对并连接
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ink Pack Switch Modal */}
      {inkSimModalOpen && device.type === 'e' && (
        <div
          onClick={() => setInkSimModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/35 grid place-items-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[460px] max-w-full rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl p-5 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between">
              <b className="text-[14px]">切换墨水配置</b>
              <button
                type="button"
                onClick={() => setInkSimModalOpen(false)}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {INK_PACK_OPTIONS.map((opt) => {
                const active = (device.inkPack ?? 'standard') === opt.id;
                const isGuideTarget = requiredInkPack === opt.id && !active;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-coach-target={isGuideTarget ? 'device-ink-option' : undefined}
                    onClick={() => {
                      const nextPack: DeviceInkPack = opt.id;
                      onUpdateDevice(device.id, (d) => ({
                        ...d,
                        inkPack: nextPack,
                        inks: getDeviceInksForPack(nextPack),
                      }));
                      setInkSimModalOpen(false);
                    }}
                    className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--ac)] bg-[var(--acs)]/65'
                        : isGuideTarget
                        ? 'border-[var(--ac)] bg-[var(--acs)]/35 ring-2 ring-[var(--ac)]/25'
                        : 'border-[var(--bd)] hover:border-[var(--bd2)] bg-[var(--sf)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[12.5px] font-semibold text-[var(--t1)]">
                        {opt.name}
                      </span>
                      {active ? (
                        <span className="text-[10.5px] font-medium text-[var(--ac)] shrink-0">
                          当前
                        </span>
                      ) : isGuideTarget ? (
                        <span className="text-[10.5px] font-semibold text-[var(--ac)] shrink-0">
                          本工艺所需
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-[var(--t2)]">{opt.channels.join(' · ')}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
