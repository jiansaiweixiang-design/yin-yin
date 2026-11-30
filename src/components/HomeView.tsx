import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Plus,
  FolderOpen,
  Image as ImageIcon,
  Copy,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Layers,
  RefreshCw,
  Search,
  X,
  Pencil,
  Droplets,
  Package,
  Wrench,
} from 'lucide-react';
import {
  CRAFT_CASES,
  MATERIALS,
  PLATFORMS,
  SAMPLE_ART_GALLERY,
} from '../data/studioData';
import {
  CRAFT_PLUGINS,
  CraftPluginSpec,
  getCraftPluginById,
} from '../data/craftPlugins';
import { InfoHoverTip } from './InfoHoverTip';
import { CraftHoverMotionPreview } from './CraftHoverMotionPreview';
import { DeviceInfo, DeviceType, HomeSection, ProjectTab } from '../types/studio';

interface HomeViewProps {
  tabs: ProjectTab[];
  devices: DeviceInfo[];
  customImages: Record<string, string>;
  onLaunchPlugin: (pluginId: string, customArtwork?: string) => void;
  onCreateBlankProject: (customArtwork?: string) => void;
  onSelectTab: (id: string) => void;
  onRenameTab?: (id: string, nextName: string) => void;
  onDuplicateTab: (id: string) => void;
  onDeleteTab: (id: string) => void;
  onOpenSwitchDevice: (tabId: string) => void;
  onGoDevice: (devId?: string) => void;
  onApplyMaterial: (matIdx: number, thickness: number, matName: string) => void;
  onToast: (msg: string) => void;
}

export const DEVICE_GUIDES: Record<
  DeviceType,
  {
    name: string;
    subtitle: string;
    quickSteps: Array<{ step: string; title: string; detail: string }>;
    maintenance: Array<{ title: string; interval: string; tip: string }>;
    faqs: Array<{ q: string; a: string }>;
  }
> = {
  e: {
    name: 'ePrint UV 打印机',
    subtitle: 'CMYK + 白墨 + 光油全能平板 UV 打印指南',
    quickSteps: [
      {
        step: '01',
        title: '安装对应打印平台',
        detail: '按工件形态卡入标准平台、迷你平台、圆柱旋转夹具或卷对卷送料模块，确认磁吸锁定到位。',
      },
      {
        step: '02',
        title: '放置基材与表面除尘',
        detail: '撕除亚克力保护膜并用无尘布轻拭表面静电；金属、玻璃类光滑基材可先涂抹专用附着涂层。',
      },
      {
        step: '03',
        title: '视觉扫描建立填充轮廓',
        detail: '点击画布右上角相机图标执行顶部视觉扫描，系统自动识别实物位置并生成填充边界。',
      },
      {
        step: '04',
        title: '使用工艺生成器出图',
        detail: '从首页「玩法广场」或左侧「应用工具箱」打开工艺插件，选好效果导出到画布即可打印。',
      },
    ],
    maintenance: [
      { title: '白墨自动搅拌与循环', interval: '每日开机', tip: '防止白墨沉淀堵头，建议保持设备通电待机。' },
      { title: '喷头测试条检查', interval: '打印前', tip: '在「设备」页执行喷嘴检查，缺线时启动轻度清洗。' },
      { title: 'UV 固化灯窗擦拭', interval: '每周一次', tip: '用异丙醇棉签轻擦灯窗，避免飞墨影响固化效率。' },
      { title: '废墨瓶液位检查', interval: '每月一次', tip: '液位达到 80% 时及时清空并重置计数。' },
    ],
    faqs: [
      {
        q: '为什么仿玻璃珐琅不打白墨？',
        a: '仿玻璃珐琅是在透明亚克力或玻璃上叠加 CMYK 彩窗渐变与透明光油浮雕；不打白墨才能保持通透感，让光线穿透形成彩色玻璃光影。',
      },
      {
        q: '彩色边缘出现轻微白边怎么办？',
        a: '系统会自动处理白墨边缘对齐；如图案边缘仍有半透明杂边，先抠图清理后再打印。',
      },
      {
        q: '如何给图片添加荧光、夜光、宝石或烫金效果？',
        a: '从首页「玩法广场」或工作台左侧「应用工具箱」打开对应工艺插件，按需勾选区域并导出到画布，系统会自动配齐墨层与参数。',
      },
    ],
  },
  r: {
    name: 'Ray5 激光雕刻机',
    subtitle: '20W 蓝光激光精密切割与照片雕刻指南',
    quickSteps: [
      {
        step: '01',
        title: '铺设蜂窝工作台与排烟',
        detail: '切割亚克力、椴木胶合板等穿透任务务必架设蜂窝底板，并开启排烟净化风机。',
      },
      {
        step: '02',
        title: '激光对焦与安全护罩确认',
        detail: '放下对焦杆贴合材料表面后锁紧滑块，确认防护罩闭合且佩戴激光护目镜。',
      },
      {
        step: '03',
        title: '视觉扫描与红光走框预览',
        detail: '在画布定位轮廓，或打开「设备」页开启红光走框确认加工范围未碰触夹具。',
      },
      {
        step: '04',
        title: '调色与抖动算法',
        detail: '照片雕刻可在画布上方工具条进入「调色」启用 Floyd / Bayer / 半调抖动算法。',
      },
    ],
    maintenance: [
      { title: '激光保护镜片清洁', interval: '每 10 小时', tip: '用无尘棉签蘸取无水乙醇轻拭镜片，防止烟渍烧蚀。' },
      { title: '气泵气嘴疏通', interval: '每周一次', tip: '保持吹气辅助通畅可显著减少木板切口熏黑。' },
      { title: 'XY 同步带与导轨除尘', interval: '每两周', tip: '清理粉尘残留并检查皮带张紧度，确保圆弧闭合精准。' },
    ],
    faqs: [
      {
        q: '为什么在 UV 项目中无法切换为 Ray5？',
        a: '不同设备的墨水通道与加工模组存在物理差异，更换设备会自动校验兼容性并列出差异。',
      },
      {
        q: '雕刻木板时边缘熏黑严重如何改善？',
        a: '打开气泵辅助吹气，或在表面贴附一层美纹纸后再雕刻，完成后撕除即可获得干净切口。',
      },
    ],
  },
};

const PLAYBOOK_CATEGORIES: Array<'全部' | CraftPluginSpec['category']> = [
  '全部',
  '特色玩法',
  '立体肌理',
  '特种光效',
  '平面贴画',
];

export const HomeView: React.FC<HomeViewProps> = ({
  tabs,
  devices,
  customImages,
  onLaunchPlugin,
  onCreateBlankProject,
  onSelectTab,
  onRenameTab,
  onDuplicateTab,
  onDeleteTab,
  onOpenSwitchDevice,
  onGoDevice,
  onApplyMaterial,
  onToast,
}) => {
  const [section, setSection] = useState<Exclude<HomeSection, 'guide'>>('home');
  const [activeGuideId, setActiveGuideId] = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState<'全部' | CraftPluginSpec['category']>('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [projectDevFilter, setProjectDevFilter] = useState<string>('all');
  const [assetCategory, setAssetCategory] = useState<'全部' | '国风' | '自然' | '徽章' | '艺术'>('全部');
  const [renamingCardId, setRenamingCardId] = useState<string | null>(null);
  const [renameCardVal, setRenameCardVal] = useState('');
  const [hoveredPluginId, setHoveredPluginId] = useState<string | null>(null);
  const [hoveredFinalStep, setHoveredFinalStep] = useState(false);

  const commitCardRename = (tabId: string) => {
    const trimmed = renameCardVal.trim();
    if (trimmed) {
      onRenameTab?.(tabId, trimmed);
    }
    setRenamingCardId(null);
  };

  const getPluginCover = (plugin: CraftPluginSpec) =>
    customImages[plugin.id] || plugin.coverImage;

  const filteredPlugins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CRAFT_PLUGINS.filter((p) => {
      if (catFilter !== '全部' && p.category !== catFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.tagline} ${p.summary} ${p.category} ${p.material.name} ${p.ink.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [catFilter, searchQuery]);

  const activePlugin = useMemo(
    () => (activeGuideId ? getCraftPluginById(activeGuideId) ?? null : null),
    [activeGuideId]
  );

  const filteredProjects = useMemo(() => {
    if (projectDevFilter === 'all') return tabs;
    return tabs.filter((t) => t.deviceId === projectDevFilter);
  }, [tabs, projectDevFilter]);

  const lastProject = tabs[0] ?? null;
  const lastProjectDev = lastProject
    ? devices.find((d) => d.id === lastProject.deviceId) ??
      devices.find((d) => d.type === lastProject.dev) ??
      devices[0]
    : null;
  const lastProjectCraftName = lastProject
    ? getCraftPluginById(lastProject.recId ?? lastProject.activeCraftMode)?.title ??
      CRAFT_CASES.find((c) => c.id === lastProject.recId)?.name ??
      '自由画布'
    : '自由画布';
  const lastProjectMat = lastProject ? MATERIALS[lastProject.mat] ?? MATERIALS[0] : null;
  const lastProjectPlat = lastProject
    ? PLATFORMS[lastProject.dev]?.[lastProject.platIdx[lastProject.dev]] ??
      PLATFORMS[lastProject.dev]?.[0]
    : null;

  const defaultUvDevice = useMemo(
    () => devices.find((d) => d.type === 'e') ?? devices[0] ?? null,
    [devices]
  );

  const handleLaunchFromGuide = (pluginId: string) => {
    onLaunchPlugin(pluginId);
  };

  return (
    <div className="flex-1 min-h-0 flex bg-[var(--bg)] overflow-hidden">
      {/* Narrow Left Icon Rail (68px) */}
      <aside className="w-[68px] shrink-0 bg-[var(--sf)] border-r border-[var(--bd)] py-3 flex flex-col items-center gap-2 select-none">
        <button
          type="button"
          onClick={() => onCreateBlankProject()}
          title="新建空白画布"
          className="w-11 h-11 rounded-xl bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 flex flex-col items-center justify-center gap-0.5 transition-opacity cursor-pointer shadow-xs"
        >
          <Plus size={18} strokeWidth={2.2} />
        </button>
        <span className="text-[10px] text-[var(--t3)] -mt-1 mb-1">新建</span>

        {([
          { id: 'home', label: '玩法', icon: <Sparkles size={17} strokeWidth={1.75} /> },
          {
            id: 'projects',
            label: '项目',
            icon: <FolderOpen size={17} strokeWidth={1.75} />,
            count: tabs.length,
          },
          { id: 'assets', label: '素材', icon: <ImageIcon size={17} strokeWidth={1.75} /> },
        ] as Array<{
          id: Exclude<HomeSection, 'guide'>;
          label: string;
          icon: React.ReactNode;
          count?: number;
        }>).map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                if (item.id === 'home') setActiveGuideId(null);
              }}
              className={`w-12 py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer relative ${
                active
                  ? 'bg-[var(--hv)] text-[var(--t1)] font-semibold'
                  : 'text-[var(--t3)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
              }`}
            >
              <span className={active ? 'text-[var(--t1)]' : 'text-[var(--t3)]'}>{item.icon}</span>
              <span className="text-[10.5px] leading-none">{item.label}</span>
              {item.count !== undefined && item.count > 0 && (
                <span className="absolute right-1.5 top-1 text-[9px] font-mono-num text-[var(--t3)]">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 overflow-y-auto px-7 py-6">
        <div className="max-w-[1220px] mx-auto flex flex-col gap-6">
          {/* SECTION: PLAYBOOK GALLERY OR PLAYBOOK DETAIL GUIDE */}
          {section === 'home' && !activePlugin && (
            <div className="flex flex-col gap-5">
              {/* Top Title + Full-Width Clean Search Bar (Make It Real Style) */}
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-4">
                  <h1 className="text-[22px] font-bold tracking-tight text-[var(--t1)]">
                    工艺玩法广场
                  </h1>
                  {defaultUvDevice && (
                    <button
                      type="button"
                      onClick={() => onGoDevice(defaultUvDevice.id)}
                      className="h-8 px-3 rounded-lg border border-[var(--bd)] bg-[var(--sf)] hover:border-[var(--t2)] text-[12px] text-[var(--t2)] flex items-center gap-2 cursor-pointer transition-colors shrink-0"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          defaultUvDevice.connected ? 'bg-[var(--ok)]' : 'bg-[var(--t3)]'
                        }`}
                      />
                      <span>{defaultUvDevice.name}</span>
                      <span className="text-[var(--t3)]">·</span>
                      <span className="text-[var(--t3)]">
                        {defaultUvDevice.inkPack === 'standard'
                          ? '标准彩白光油'
                          : defaultUvDevice.inkPack === 'fluorescent'
                          ? '荧光墨盒组'
                          : defaultUvDevice.inkPack === 'glow'
                          ? '夜光墨盒组'
                          : defaultUvDevice.inkPack === 'cold_foil'
                          ? '冷烫金墨盒组'
                          : '激光模组'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--t3)] pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索玩法名称、成品效果或推荐基材，如 仿宝石、灯光画、亚克力、烫金…"
                    className="w-full h-10 pl-10 pr-9 rounded-xl border border-[var(--bd)] bg-[var(--sf)] text-[13px] text-[var(--t1)] placeholder:text-[var(--t3)] focus:outline-none focus:border-[var(--ac)] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--t3)] hover:text-[var(--t1)] cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Compact "继续上次" Resume Strip */}
              {lastProject && lastProjectDev && (
                <div className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] px-4 py-2.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-9 rounded-lg bg-[var(--sub)] overflow-hidden shrink-0 border border-[var(--bd)] flex items-center justify-center">
                      {lastProject.objects.some((o) => o.kind === 'image') ? (
                        <img
                          src={lastProject.im.src}
                          alt={lastProject.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Layers size={15} className="text-[var(--t3)] opacity-55" />
                      )}
                    </div>
                    <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
                      <span className="text-[11px] font-medium text-[var(--t3)]">继续上次</span>
                      <span className="text-[13px] font-semibold text-[var(--t1)] truncate">
                        {lastProject.name}
                      </span>
                      <span className="text-[11.5px] text-[var(--t3)] truncate">
                        {lastProjectCraftName} · {lastProjectMat?.name} · {lastProjectPlat?.name}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTab(lastProject.id)}
                    className="h-7 px-3 rounded-lg bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[12px] font-medium flex items-center gap-1 shrink-0 cursor-pointer transition-opacity"
                  >
                    <span>继续编辑</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              )}

              {/* Category Underline Tabs */}
              <div className="flex items-center justify-between gap-3 border-b border-[var(--bd)]">
                <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
                  {PLAYBOOK_CATEGORIES.map((cat) => {
                    const active = catFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCatFilter(cat)}
                        className={`pb-2.5 text-[13.5px] whitespace-nowrap transition-colors cursor-pointer relative ${
                          active
                            ? 'text-[var(--t1)] font-semibold'
                            : 'text-[var(--t2)] hover:text-[var(--t1)] font-medium'
                        }`}
                      >
                        {cat}
                        {active && (
                          <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--t1)] rounded-full" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11.5px] text-[var(--t3)] pb-2 font-mono-num shrink-0">
                  {filteredPlugins.length} 种玩法
                </span>
              </div>

              {/* Make-It-Real Playbook Card Grid */}
              {filteredPlugins.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--bd2)] bg-[var(--sf)] py-14 text-center text-[13px] text-[var(--t2)]">
                  未找到匹配的工艺玩法，试试清空搜索词或切换分类
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredPlugins.map((plugin) => {
                    const coverUrl = getPluginCover(plugin);
                    return (
                      <div
                        key={plugin.id}
                        onClick={() => setActiveGuideId(plugin.id)}
                        onMouseEnter={() => setHoveredPluginId(plugin.id)}
                        onMouseLeave={() =>
                          setHoveredPluginId((curr) => (curr === plugin.id ? null : curr))
                        }
                        className="group rounded-2xl border border-[var(--bd)] hover:border-[var(--t2)] bg-[var(--sf)] overflow-hidden flex flex-col cursor-pointer transition-all hover:shadow-md"
                      >
                        {/* 4:3 Animated Original → Craft Effect Preview (plays on hover) */}
                        <div className="aspect-[4/3] bg-[var(--sub)] relative overflow-hidden">
                          <CraftHoverMotionPreview
                            craftId={plugin.id}
                            title={plugin.shortTitle}
                            coverUrl={coverUrl}
                            sourceUrl={plugin.insetImage}
                            hovered={hoveredPluginId === plugin.id}
                          />
                        </div>

                        {/* Card Body */}
                        <div className="p-3.5 flex-1 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-semibold text-[14.5px] text-[var(--t1)] truncate">
                              {plugin.title}
                            </h3>
                            <span className="text-[11px] text-[var(--t3)] shrink-0">
                              {plugin.category}
                            </span>
                          </div>
                          <p className="text-[12px] text-[var(--t2)] leading-relaxed line-clamp-2 flex-1">
                            {plugin.tagline}
                          </p>
                          <div className="pt-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveGuideId(plugin.id);
                              }}
                              className="w-full h-9 rounded-xl bg-[var(--sub)] group-hover:bg-[var(--inv)] text-[var(--t1)] group-hover:text-[var(--ink)] text-[12.5px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Sparkles size={13} />
                              <span>试一试</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PLAYBOOK DETAIL VIEW: Clean 3-Step Visual Guide + Summary/CTA + Minimal 你需要准备 */}
          {section === 'home' && activePlugin && (() => {
            const coverUrl = getPluginCover(activePlugin);
            const inkReady =
              !defaultUvDevice ||
              defaultUvDevice.inkPack === activePlugin.ink.requiredPack;
            const matSpec = MATERIALS[activePlugin.material.matIdx] ?? MATERIALS[0];
            const stepImages = activePlugin.stepImages;

            return (
              <div className="flex flex-col gap-7 pb-10">
                {/* Clean Top Back Bar */}
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveGuideId(null)}
                      className="h-8 px-3 rounded-lg border border-[var(--bd)] bg-[var(--sf)] hover:border-[var(--t2)] text-[12.5px] font-medium text-[var(--t1)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ArrowLeft size={14} />
                      <span>返回</span>
                    </button>
                    <h1 className="text-[20px] font-bold tracking-tight text-[var(--t1)]">
                      {activePlugin.title}
                    </h1>
                  </div>
                </div>

                {/* Variable-Count Real Workflow Step Cards (2, 3, or 4 steps depending on actual craft) */}
                {(() => {
                  const totalSteps = activePlugin.steps.length;
                  const gridColsClass =
                    totalSteps <= 2
                      ? 'grid-cols-1 md:grid-cols-2 max-w-[820px]'
                      : totalSteps === 3
                      ? 'grid-cols-1 md:grid-cols-3'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

                  return (
                    <div className={`grid ${gridColsClass} gap-5`}>
                      {activePlugin.steps.map((step, idx) => {
                        const dedicatedImg = stepImages?.[idx];
                        const isFirst = idx === 0 && totalSteps <= 4;
                        const isLast = idx === totalSteps - 1;
                        return (
                          <div
                            key={idx}
                            className="rounded-2xl border border-[var(--bd)] bg-[var(--sf)] overflow-hidden flex flex-col"
                          >
                            <div className="aspect-[16/10] bg-[var(--sub)] relative overflow-hidden">
                              {dedicatedImg ? (
                                <img
                                  src={dedicatedImg}
                                  alt={step.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : isFirst ? (
                                <div className="w-full h-full p-4 flex items-center justify-center bg-[var(--sub)]">
                                  <div className="w-[74%] h-full rounded-xl border border-dashed border-[var(--bd2)] bg-[var(--sf)] p-2 flex items-center justify-center overflow-hidden">
                                    <img
                                      src={activePlugin.insetImage}
                                      alt={step.title}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover rounded-lg"
                                    />
                                  </div>
                                </div>
                              ) : isLast ? (
                                <div
                                  onMouseEnter={() => setHoveredFinalStep(true)}
                                  onMouseLeave={() => setHoveredFinalStep(false)}
                                  className="w-full h-full p-4 flex items-center justify-center bg-[#1c1f27]"
                                >
                                  <div className="w-[82%] h-full rounded-xl border border-white/12 bg-[#111318] p-2 flex items-center justify-center">
                                    <CraftHoverMotionPreview
                                      craftId={activePlugin.id}
                                      title={activePlugin.shortTitle}
                                      coverUrl={coverUrl}
                                      sourceUrl={activePlugin.insetImage}
                                      hovered={hoveredFinalStep}
                                      className="h-full aspect-[4/3] rounded-lg border border-white/15"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div className="w-full h-full relative flex flex-col items-center justify-center p-5 text-center bg-[#181b24]">
                                  <img
                                    src={coverUrl}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    className="absolute inset-0 w-full h-full object-cover opacity-20 blur-[3px] scale-105 pointer-events-none"
                                  />
                                  <div className="relative z-10 flex flex-col items-center gap-2 max-w-[92%]">
                                    <span className="px-2.5 py-0.5 rounded-md bg-white/12 border border-white/15 text-[11px] font-mono-num font-semibold text-white/90">
                                      STEP {String(idx + 1).padStart(2, '0')}
                                    </span>
                                    <p className="text-[12.5px] font-medium text-white/90 leading-snug">
                                      {step.desc}
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="px-4 py-3.5 bg-[var(--sf)] border-t border-[var(--bd)] flex items-center justify-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-[var(--sub)] border border-[var(--bd)] text-[11px] font-bold font-mono-num text-[var(--t1)] grid place-items-center shrink-0">
                                {idx + 1}
                              </span>
                              <span className="text-[13px] font-semibold text-[var(--t1)] truncate">
                                {step.title}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Single-line Summary + Primary CTA Row (open clean layout, no card-in-card) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 py-1">
                  <p className="text-[14px] font-medium text-[var(--t1)] leading-relaxed">
                    {activePlugin.summary}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleLaunchFromGuide(activePlugin.id)}
                    className="h-11 px-10 rounded-full bg-[var(--inv)] text-[var(--ink)] hover:opacity-90 text-[13.5px] font-semibold inline-flex items-center justify-center shrink-0 cursor-pointer transition-opacity whitespace-nowrap"
                  >
                    开始创作
                  </button>
                </div>

                <div className="border-t border-[var(--bd)]" />

                {/* Clean "你需要准备" Soft Container (exact match to reference: icon + item name + hover ? tip + right link) */}
                <section className="rounded-2xl bg-[var(--sub)] p-6 flex flex-col gap-3">
                  <h2 className="text-[14px] font-semibold text-[var(--t1)] pb-1">你需要准备</h2>

                  <div className="flex flex-col gap-2.5">
                    {/* Item 1: Substrate Material */}
                    <div className="py-1.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="w-12 h-12 rounded-xl border border-[var(--bd)] shrink-0 flex items-center justify-center bg-[var(--sf)]"
                          style={{ background: matSpec.textureGradient }}
                        >
                          <Package size={18} className="text-[var(--t1)] opacity-70" />
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[14px] font-medium text-[var(--t1)] truncate">
                            {activePlugin.material.name}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onApplyMaterial(
                            activePlugin.material.matIdx,
                            activePlugin.material.thickness,
                            activePlugin.material.name
                          );
                          onToast(`已打开「${activePlugin.material.name}」购买链接`);
                        }}
                        className="text-[13px] font-medium text-[var(--t1)] hover:text-[var(--ac)] inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <span>立即购买</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>

                    {/* Item 2: Ink */}
                    <div className="py-1.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-12 h-12 rounded-xl border shrink-0 flex items-center justify-center ${
                            activePlugin.ink.isSpecialInk
                              ? 'border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                              : 'border-[var(--bd)] bg-[var(--sf)] text-[var(--t2)]'
                          }`}
                        >
                          <Droplets size={19} />
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[14px] font-medium text-[var(--t1)] truncate">
                            {activePlugin.ink.name}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        {!inkReady && (
                          <button
                            type="button"
                            onClick={() => onGoDevice(defaultUvDevice?.id)}
                            className="text-[13px] font-medium text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <span>去换墨</span>
                            <ArrowRight size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onToast(`已打开「${activePlugin.ink.name}」购买链接`)
                          }
                          className="text-[13px] font-medium text-[var(--t1)] hover:text-[var(--ac)] inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <span>立即购买</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Item 3+: Accessories / Tools */}
                    {activePlugin.accessories.map((acc) => (
                      <div
                        key={acc.name}
                        className="py-1.5 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-12 h-12 rounded-xl border border-[var(--bd)] bg-[var(--sf)] shrink-0 flex items-center justify-center text-[var(--t2)]">
                            <Wrench size={18} />
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[14px] font-medium text-[var(--t1)] truncate">
                              {acc.name}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToast(`已打开「${acc.name}」详情`)}
                          className="text-[13px] font-medium text-[var(--t1)] hover:text-[var(--ac)] inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <span>{acc.actionLabel === '去购买' ? '立即购买' : acc.actionLabel}</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            );
          })()}

          {/* SECTION: MY PROJECTS */}
          {section === 'projects' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-[20px] font-bold text-[var(--t1)]">我的项目</h2>
                  <span className="text-[12px] font-mono-num text-[var(--t3)]">
                    {filteredProjects.length}
                  </span>
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setProjectDevFilter('all')}
                    className={`h-7 px-2.5 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                      projectDevFilter === 'all'
                        ? 'bg-[var(--inv)] text-[var(--ink)]'
                        : 'text-[var(--t2)] hover:bg-[var(--hv)]'
                    }`}
                  >
                    全部设备
                  </button>
                  {devices.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setProjectDevFilter(d.id)}
                      className={`h-7 px-2.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                        projectDevFilter === d.id
                          ? 'bg-[var(--inv)] text-[var(--ink)]'
                          : 'text-[var(--t2)] hover:bg-[var(--hv)]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          d.connected ? 'bg-[var(--ok)]' : 'bg-[var(--t3)]'
                        }`}
                      />
                      <span>{d.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {filteredProjects.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--bd2)] bg-[var(--sf)] py-14 flex flex-col items-center justify-center gap-2 text-center">
                  <FolderOpen size={28} className="text-[var(--t3)] opacity-60" />
                  <div className="text-[13px] font-medium text-[var(--t2)]">
                    {projectDevFilter === 'all'
                      ? '暂无项目，点击左侧「+ 新建」开始'
                      : '该设备下暂无绑定项目'}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProjects.map((t) => {
                    const craftTitle =
                      getCraftPluginById(t.recId ?? t.activeCraftMode)?.title ??
                      CRAFT_CASES.find((c) => c.id === t.recId)?.name ??
                      '自由创作';
                    const mat = MATERIALS[t.mat] ?? MATERIALS[0];
                    const boundDev =
                      devices.find((d) => d.id === t.deviceId) ??
                      devices.find((d) => d.type === t.dev) ??
                      devices[0];
                    const plat =
                      PLATFORMS[t.dev]?.[t.platIdx[t.dev]] ?? PLATFORMS[t.dev]?.[0];
                    return (
                      <div
                        key={t.id}
                        onClick={() => onSelectTab(t.id)}
                        className="group rounded-2xl border border-[var(--bd)] hover:border-[var(--t2)] bg-[var(--sf)] overflow-hidden flex flex-col cursor-pointer transition-all hover:shadow-sm"
                      >
                        <div className="h-[148px] bg-[var(--sub)] relative overflow-hidden flex items-center justify-center">
                          {t.objects.some((o) => o.kind === 'image') ? (
                            <img
                              src={t.im.src}
                              alt={t.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1.5 text-[var(--t3)] text-[12px]">
                              <Layers size={20} className="opacity-45" />
                              <span>空白画布</span>
                            </div>
                          )}
                        </div>
                        <div className="p-3.5 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            {renamingCardId === t.id ? (
                              <input
                                type="text"
                                value={renameCardVal}
                                autoFocus
                                onFocus={(e) => e.currentTarget.select()}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => setRenameCardVal(e.target.value)}
                                onBlur={() => commitCardRename(t.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    commitCardRename(t.id);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setRenamingCardId(null);
                                  }
                                }}
                                className="flex-1 min-w-0 h-6 px-1.5 rounded border border-[var(--ac)] bg-[var(--sf)] text-[13px] font-semibold text-[var(--t1)] outline-none"
                              />
                            ) : (
                              <h3
                                title="双击重命名项目"
                                onDoubleClick={(e) => {
                                  e.stopPropagation();
                                  setRenamingCardId(t.id);
                                  setRenameCardVal(t.name);
                                }}
                                className="font-semibold text-[13.5px] text-[var(--t1)] truncate"
                              >
                                {t.name}
                              </h3>
                            )}
                            <span className="text-[11px] text-[var(--t3)] shrink-0">
                              {t.updatedAt}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--t2)]">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                boundDev?.connected ? 'bg-[var(--ok)]' : 'bg-[var(--t3)]'
                              }`}
                            />
                            <span className="truncate">
                              {boundDev?.name ?? 'ePrint'} ·{' '}
                              {boundDev?.connected ? '在线' : '离线'} · {plat?.name ?? '标准平台'}
                            </span>
                          </div>

                          <div className="text-[11.5px] text-[var(--t3)] flex items-center justify-between gap-2 pt-1 border-t border-[var(--bd)]">
                            <span className="truncate">
                              {craftTitle} · {mat.name}
                            </span>
                            <div className="flex items-center gap-0.5 shrink-0 opacity-75 group-hover:opacity-100">
                              {onRenameTab && (
                                <button
                                  type="button"
                                  title="重命名项目"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setRenamingCardId(t.id);
                                    setRenameCardVal(t.name);
                                  }}
                                  className="w-6 h-6 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] cursor-pointer"
                                >
                                  <Pencil size={12} />
                                </button>
                              )}
                              <button
                                type="button"
                                title="更换设备"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenSwitchDevice(t.id);
                                }}
                                className="w-6 h-6 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--ac)] cursor-pointer"
                              >
                                <RefreshCw size={12} />
                              </button>
                              <button
                                type="button"
                                title="复制"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDuplicateTab(t.id);
                                }}
                                className="w-6 h-6 rounded grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
                              >
                                <Copy size={12} />
                              </button>
                              <button
                                type="button"
                                title="删除"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteTab(t.id);
                                }}
                                className="w-6 h-6 rounded grid place-items-center text-[var(--t2)] hover:text-[var(--warn)] hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SECTION: ASSETS LIBRARY */}
          {section === 'assets' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[20px] font-bold text-[var(--t1)]">素材库</h2>
                <div className="flex items-center gap-1">
                  {(['全部', '国风', '自然', '徽章', '艺术'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setAssetCategory(cat)}
                      className={`h-7 px-3 rounded-lg text-[12px] font-medium cursor-pointer ${
                        assetCategory === cat
                          ? 'bg-[var(--inv)] text-[var(--ink)]'
                          : 'text-[var(--t2)] hover:bg-[var(--hv)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {SAMPLE_ART_GALLERY.filter(
                  (item) => assetCategory === '全部' || item.tag === assetCategory
                ).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      onCreateBlankProject(item.url);
                      onToast(`已载入「${item.name}」到新画布`);
                    }}
                    className="group rounded-2xl border border-[var(--bd)] hover:border-[var(--t2)] bg-[var(--sf)] overflow-hidden cursor-pointer transition-all hover:shadow-sm"
                  >
                    <div className="aspect-square bg-[var(--sub)] overflow-hidden">
                      <img
                        src={item.url}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="px-3 py-2.5 flex items-center justify-between">
                      <span className="font-medium text-[12.5px] text-[var(--t1)] truncate">
                        {item.name}
                      </span>
                      <span className="text-[11px] text-[var(--t3)]">{item.tag}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
