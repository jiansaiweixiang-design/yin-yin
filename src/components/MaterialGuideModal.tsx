import React, { useState, useEffect } from 'react';
import {
  Search,
  X,
  Check,
  ShoppingBag,
  LayoutGrid,
  List,
  Sparkles,
  ShieldAlert,
  Droplets,
  Wind,
  Flame,
  Crosshair,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  Package,
  Info,
  HelpCircle,
  Star,
} from 'lucide-react';
import { MATERIAL_CATEGORIES, MATERIALS } from '../data/studioData';
import { MaterialCategory, MaterialPrecaution, MaterialSpec } from '../types/studio';

interface MaterialGuideModalProps {
  open: boolean;
  currentMaterialIdx: number;
  favoriteMaterialIds: number[];
  onToggleFavorite: (id: number) => void;
  onSelectMaterial: (idx: number) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const PRECAUTION_ICONS: Record<MaterialPrecaution['icon'], React.ReactNode> = {
  primer: <Droplets size={18} strokeWidth={1.65} />,
  static: <Sparkles size={18} strokeWidth={1.65} />,
  ventilation: <Wind size={18} strokeWidth={1.65} />,
  heat: <Flame size={18} strokeWidth={1.65} />,
  clean: <ShieldAlert size={18} strokeWidth={1.65} />,
  focus: <Crosshair size={18} strokeWidth={1.65} />,
};

export const MaterialGuideModal: React.FC<MaterialGuideModalProps> = ({
  open,
  currentMaterialIdx,
  favoriteMaterialIds,
  onToggleFavorite,
  onSelectMaterial,
  onClose,
  onToast,
}) => {
  const [category, setCategory] = useState<MaterialCategory>('常用');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [inspectIdx, setInspectIdx] = useState<number>(currentMaterialIdx);
  const [expandedDetailKey, setExpandedDetailKey] = useState<string | null>(null);
  const [buySheetOpen, setBuySheetOpen] = useState(false);
  const [buyQty, setBuyQty] = useState(1);

  useEffect(() => {
    if (open) {
      setInspectIdx(currentMaterialIdx);
      setBuySheetOpen(false);
      setExpandedDetailKey(null);
    }
  }, [open, currentMaterialIdx]);

  if (!open) return null;

  const trimmed = query.trim().toLowerCase();
  const favSet = new Set(favoriteMaterialIds);

  const filteredMaterials = MATERIALS.filter((m) => {
    const matchQuery =
      !trimmed ||
      m.name.toLowerCase().includes(trimmed) ||
      m.sku.toLowerCase().includes(trimmed) ||
      m.category.toLowerCase().includes(trimmed) ||
      m.recommendedModes.some((r) => r.toLowerCase().includes(trimmed));
    if (!matchQuery) return false;
    if (trimmed) return true;
    if (category === '常用') return favSet.has(m.id);
    return m.category === category;
  }).sort((a, b) => {
    // Keep favorited materials prioritized in search / category lists
    const aFav = favSet.has(a.id) ? 1 : 0;
    const bFav = favSet.has(b.id) ? 1 : 0;
    return bFav - aFav;
  });

  const activeMat: MaterialSpec = MATERIALS[inspectIdx] ?? MATERIALS[0];
  const activeIsFav = favSet.has(activeMat.id);

  const handleApply = () => {
    onSelectMaterial(activeMat.id);
    onToast(`已应用材料「${activeMat.name}」`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[1060px] h-[min(700px,88vh)] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl flex flex-col overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="h-[54px] px-5 border-b border-[var(--bd)] flex items-center gap-4 shrink-0">
          <span className="font-bold text-[15px] text-[var(--t1)] shrink-0">材料库与打印指南</span>
          <div className="relative flex-1 max-w-[380px]">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--t3)] pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索材料名称、型号或工艺（如 亚克力、陶瓷、DTG）…"
              className="w-full h-8 pl-8 pr-3 rounded-lg bg-[var(--sub)] border border-[var(--bd)] text-[12px] text-[var(--t1)] placeholder:text-[var(--t3)] focus:outline-none focus:border-[var(--ac)]"
            />
          </div>
          <span className="flex-1" />
          <span className="text-[11.5px] text-[var(--t3)] hidden md:inline-flex items-center gap-1">
            <HelpCircle size={13} /> 含材料特性、预处理提示与官方耗材补货
          </span>
          <button
            type="button"
            onClick={onClose}
            title="关闭"
            className="w-8 h-8 rounded-lg grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* 3-Column Body (Modeled after Reference Material Library UI) */}
        <div className="flex-1 min-h-0 flex">
          {/* Col 1: Category Sidebar */}
          <aside className="w-[164px] shrink-0 border-r border-[var(--bd)] bg-[var(--sf)] p-2.5 overflow-y-auto flex flex-col gap-0.5">
            {MATERIAL_CATEGORIES.map((cat) => {
              const active = !trimmed && category === cat;
              const isFavCat = cat === '常用';
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategory(cat);
                  }}
                  className={`h-9 px-3 rounded-lg text-[12.5px] flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--hv)] text-[var(--t1)] font-semibold'
                      : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {isFavCat && (
                      <Star
                        size={13}
                        className={active ? 'fill-amber-400 text-amber-500' : 'text-amber-500'}
                      />
                    )}
                    <span>{isFavCat ? '常用材料' : cat}</span>
                  </span>
                  {isFavCat ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-[var(--sub)] text-[10.5px] font-mono-num text-[var(--t2)]">
                      {favoriteMaterialIds.length}
                    </span>
                  ) : (
                    <ChevronRight size={13} className="text-[var(--t3)]" />
                  )}
                </button>
              );
            })}
          </aside>

          {/* Col 2: Material Selector List / Grid */}
          <div className="w-[300px] shrink-0 border-r border-[var(--bd)] bg-[var(--sf)] flex flex-col min-h-0">
            <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-[var(--bd)]/60 shrink-0">
              <span className="text-[11.5px] text-[var(--t3)]">
                共 <b className="font-mono-num text-[var(--t1)]">{filteredMaterials.length}</b> 种材料
              </span>
              <div className="inline-flex p-0.5 rounded-md bg-[var(--hv)]">
                <button
                  type="button"
                  title="网格视图"
                  onClick={() => setViewMode('grid')}
                  className={`w-6 h-6 rounded grid place-items-center cursor-pointer ${
                    viewMode === 'grid' ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs' : 'text-[var(--t3)]'
                  }`}
                >
                  <LayoutGrid size={13} />
                </button>
                <button
                  type="button"
                  title="列表视图"
                  onClick={() => setViewMode('list')}
                  className={`w-6 h-6 rounded grid place-items-center cursor-pointer ${
                    viewMode === 'list' ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs' : 'text-[var(--t3)]'
                  }`}
                >
                  <List size={13} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5">
              {filteredMaterials.length === 0 ? (
                <div className="py-12 px-4 text-center flex flex-col items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[var(--sub)] border border-[var(--bd)] grid place-items-center text-[var(--t3)]">
                    <Star size={18} />
                  </div>
                  <div className="text-[12px] text-[var(--t2)] font-medium">
                    {category === '常用' && !trimmed
                      ? '暂未收藏常用材料'
                      : '未找到匹配的材料'}
                  </div>
                  {category === '常用' && !trimmed && (
                    <>
                      <p className="text-[11px] text-[var(--t3)] m-0 leading-relaxed">
                        在其他分类中点击星标即可收藏，后续新建项目或切换材料时将优先置顶展示。
                      </p>
                      <button
                        type="button"
                        onClick={() => setCategory('塑料')}
                        className="h-7 px-3 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[11.5px] font-medium text-[var(--t1)] cursor-pointer"
                      >
                        去浏览材料库
                      </button>
                    </>
                  )}
                </div>
              ) : viewMode === 'list' ? (
                <div className="flex flex-col gap-1.5">
                  {filteredMaterials.map((m) => {
                    const isInspecting = m.id === activeMat.id;
                    const isApplied = m.id === currentMaterialIdx;
                    const isFav = favSet.has(m.id);
                    return (
                      <div
                        key={m.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setInspectIdx(m.id);
                          setExpandedDetailKey(null);
                          setBuySheetOpen(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setInspectIdx(m.id);
                            setExpandedDetailKey(null);
                            setBuySheetOpen(false);
                          }
                        }}
                        className={`group w-full px-2.5 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                          isInspecting
                            ? 'border-[#16a34a] bg-[#16a34a]/[0.04] ring-1 ring-[#16a34a]/30'
                            : 'border-transparent hover:bg-[var(--sub)]'
                        }`}
                      >
                        <span
                          className="w-8 h-8 rounded-lg border border-black/15 shrink-0 shadow-inner"
                          style={{ background: m.textureGradient }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-[12.5px] font-medium text-[var(--t1)] flex items-center gap-1.5">
                            <span className="truncate">{m.name}</span>
                            {isApplied && (
                              <Check size={13} strokeWidth={2.5} className="text-[#16a34a] shrink-0" />
                            )}
                          </div>
                          <div className="text-[10.5px] text-[var(--t3)] font-mono-num">
                            {m.sku} · {m.defaultThickness}mm
                          </div>
                        </div>
                        <button
                          type="button"
                          title={isFav ? '从常用材料取消收藏' : '收藏到常用材料'}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(m.id);
                          }}
                          className={`w-7 h-7 rounded-lg grid place-items-center shrink-0 transition-all cursor-pointer ${
                            isFav
                              ? 'text-amber-500 hover:bg-amber-500/10'
                              : 'text-[var(--t3)] opacity-0 group-hover:opacity-100 hover:bg-[var(--hv)] hover:text-amber-500'
                          }`}
                        >
                          <Star size={14} className={isFav ? 'fill-amber-400' : ''} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {filteredMaterials.map((m) => {
                    const isInspecting = m.id === activeMat.id;
                    const isApplied = m.id === currentMaterialIdx;
                    const isFav = favSet.has(m.id);
                    return (
                      <div
                        key={m.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setInspectIdx(m.id);
                          setExpandedDetailKey(null);
                          setBuySheetOpen(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setInspectIdx(m.id);
                            setExpandedDetailKey(null);
                            setBuySheetOpen(false);
                          }
                        }}
                        className={`group p-2 rounded-xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                          isInspecting
                            ? 'border-[#16a34a] bg-[#16a34a]/[0.04]'
                            : 'border-[var(--bd)] hover:border-[var(--bd2)]'
                        }`}
                      >
                        <div
                          className="h-14 w-full rounded-lg border border-black/10 relative"
                          style={{ background: m.textureGradient }}
                        >
                          <button
                            type="button"
                            title={isFav ? '取消收藏' : '收藏到常用材料'}
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(m.id);
                            }}
                            className={`absolute left-1.5 top-1.5 w-5 h-5 rounded-md grid place-items-center transition-all cursor-pointer ${
                              isFav
                                ? 'bg-black/55 text-amber-400'
                                : 'bg-black/40 text-white/80 opacity-0 group-hover:opacity-100 hover:text-amber-300'
                            }`}
                          >
                            <Star size={11} className={isFav ? 'fill-amber-400' : ''} />
                          </button>
                          {isApplied && (
                            <span className="absolute right-1.5 top-1.5 w-4 h-4 rounded-full bg-[#16a34a] text-white grid place-items-center">
                              <Check size={10} strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] font-medium truncate text-[var(--t1)]">{m.name}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Col 3: Material Detail, Attributes, Precautions & Purchase */}
          <div className="flex-1 min-w-0 overflow-y-auto p-6 bg-[var(--sf)] flex flex-col gap-5">
            {/* Hero Preview + Title + Apply / Buy */}
            <div className="flex items-start gap-6">
              {/* Large Material Swatch Tile */}
              <div className="w-[176px] h-[176px] rounded-2xl border border-[var(--bd)] bg-[var(--sub)] p-4 shrink-0 flex items-center justify-center relative overflow-hidden">
                <div
                  className="w-full h-full rounded-xl border border-black/12 shadow-md relative overflow-hidden"
                  style={{ background: activeMat.textureGradient }}
                >
                  {/* Subtle studio specular sheen */}
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(125deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 44%, transparent 45%)',
                    }}
                  />
                </div>
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-3">
                <div>
                  <h3 className="text-[20px] font-bold text-[var(--t1)] leading-tight">
                    {activeMat.name}
                  </h3>
                  <div className="mt-1.5 flex items-center gap-2 text-[12px] text-[var(--t3)] flex-wrap">
                    <span className="text-[#16a34a] font-semibold">官方</span>
                    <span>|</span>
                    <span className="font-mono-num">{activeMat.sku}</span>
                    <span>|</span>
                    <span>{activeMat.brand}</span>
                    <span>|</span>
                    <span className="font-mono-num">{activeMat.defaultThickness} mm</span>
                  </div>
                  <p className="text-[11.5px] text-[var(--t3)] mt-1">
                    推荐参数设置适用于 Longer 官方测试认证材料，可直接一键套用。
                  </p>
                </div>

                <div>
                  <div className="text-[11.5px] text-[var(--t2)] mb-1.5 flex items-center gap-1">
                    <span>推荐加工模式</span>
                    <Info size={12} className="text-[var(--t3)]" />
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {activeMat.recommendedModes.map((mode) => (
                      <span
                        key={mode}
                        className="px-2 py-0.5 rounded-md bg-[var(--hv)] text-[11px] font-medium text-[var(--t1)]"
                      >
                        {mode}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Primary Apply, Favorite & Purchase Buttons */}
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <button
                    type="button"
                    onClick={handleApply}
                    className="h-9 px-5 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12.5px] font-medium inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                  >
                    <CheckCircle2 size={14} />
                    <span>应用此材料</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(activeMat.id)}
                    className={`h-9 px-3.5 rounded-lg border text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      activeIsFav
                        ? 'border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[var(--t1)]'
                    }`}
                  >
                    <Star size={14} className={activeIsFav ? 'fill-amber-400 text-amber-500' : ''} />
                    <span>{activeIsFav ? '已收藏至常用' : '收藏'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuySheetOpen(true)}
                    className="h-9 px-4 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12.5px] font-medium text-[var(--t1)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag size={14} />
                    <span>{activeMat.inStock ? `购买材料 (${activeMat.price})` : '缺货 · 去官方商城补货'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Key Material Specs Strip */}
            <div className="grid grid-cols-3 gap-2.5 pt-1 border-t border-[var(--bd)]">
              <div className="rounded-xl bg-[var(--sub)] border border-[var(--bd)] px-3 py-2.5">
                <div className="text-[10.5px] text-[var(--t3)]">表面质感</div>
                <div className="text-[12px] font-semibold text-[var(--t1)] mt-0.5">
                  {activeMat.surfaceFinish}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--sub)] border border-[var(--bd)] px-3 py-2.5">
                <div className="text-[10.5px] text-[var(--t3)]">UV 墨层建议</div>
                <div className="text-[11.5px] font-medium text-[var(--t1)] mt-0.5 leading-snug">
                  {activeMat.uvInkTip}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--sub)] border border-[var(--bd)] px-3 py-2.5">
                <div className="text-[10.5px] text-[var(--t3)]">激光参考参数</div>
                <div className="text-[12px] font-semibold font-mono-num text-[var(--t1)] mt-0.5">
                  {activeMat.laserPower > 0
                    ? `功率 ${activeMat.laserPower}% · ${activeMat.laserSpeed} mm/s`
                    : '仅适用于 UV 打印'}
                </div>
              </div>
            </div>

            {/* Material Characteristics & Printing Precautions Cards (Matching Screenshots 4 & 5) */}
            <div>
              <h4 className="text-[14px] font-bold text-[var(--t1)] mb-3">材料特性与打印注意事项</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeMat.precautions.map((item, idx) => {
                  const key = `${activeMat.id}-${idx}`;
                  const isExpanded = expandedDetailKey === key;
                  return (
                    <div
                      key={key}
                      className="rounded-xl border border-[var(--bd)] bg-[var(--sf)] p-4 flex flex-col gap-2"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[var(--sub)] border border-[var(--bd)] grid place-items-center text-[var(--t1)]">
                        {PRECAUTION_ICONS[item.icon]}
                      </div>
                      <div className="font-semibold text-[13px] text-[var(--t1)]">{item.title}</div>
                      <p className="text-[12px] text-[var(--t2)] leading-relaxed m-0 flex-1">
                        {item.summary}
                      </p>
                      {isExpanded && (
                        <div className="p-2.5 rounded-lg bg-[var(--acs)]/65 text-[11.5px] text-[var(--t1)] leading-relaxed">
                          {item.detail}
                        </div>
                      )}
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setExpandedDetailKey(isExpanded ? null : key)}
                          className="h-7 px-3 rounded-md border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[11.5px] font-medium text-[var(--t1)] cursor-pointer"
                        >
                          {isExpanded ? '收起说明' : '查看说明'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Official Store Purchase Overlay (iframe-safe, plus external link) */}
        {buySheetOpen && (
          <div
            className="absolute inset-0 z-20 bg-black/35 flex items-center justify-center p-5"
            onClick={() => setBuySheetOpen(false)}
          >
            <div
              className="w-full max-w-[440px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl p-5 flex flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-[14.5px]">
                  <ShoppingBag size={16} className="text-[var(--ac)]" />
                  <span>官方耗材商城 · 材料补货</span>
                </div>
                <button
                  type="button"
                  onClick={() => setBuySheetOpen(false)}
                  className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="flex items-center gap-3.5 p-3 rounded-xl bg-[var(--sub)] border border-[var(--bd)]">
                <div
                  className="w-16 h-16 rounded-lg border border-black/10 shrink-0"
                  style={{ background: activeMat.textureGradient }}
                />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[13.5px] text-[var(--t1)]">{activeMat.name}</div>
                  <div className="text-[11.5px] text-[var(--t2)] mt-0.5 flex items-center gap-1.5">
                    <Package size={12} /> {activeMat.packSpec}
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="font-bold text-[15px] font-mono-num text-[var(--ac)]">
                      {activeMat.price}
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        activeMat.inStock ? 'text-[var(--ok)]' : 'text-[var(--warn)]'
                      }`}
                    >
                      {activeMat.inStock ? '官方现货 · 48h 发货' : '预计 3 天补货 · 支持预订'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[12.5px]">
                <span className="text-[var(--t2)]">采购数量</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBuyQty((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 rounded-md border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-8 text-center font-mono-num font-semibold">{buyQty}</span>
                  <button
                    type="button"
                    onClick={() => setBuyQty((q) => Math.min(20, q + 1))}
                    className="w-7 h-7 rounded-md border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--hv)] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <a
                  href={`${activeMat.buyUrl}?sku=${encodeURIComponent(activeMat.sku)}&qty=${buyQty}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    onToast(`正在前往官方商城购买「${activeMat.name} × ${buyQty}」`);
                    setBuySheetOpen(false);
                  }}
                  className="flex-1 h-9 rounded-lg bg-[var(--inv)] text-[var(--ink)] text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-90"
                >
                  <span>前往官方购买页</span>
                  <ExternalLink size={13} />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onToast(`已将「${activeMat.name} × ${buyQty}」加入采购清单`);
                    setBuySheetOpen(false);
                  }}
                  className="h-9 px-3.5 rounded-lg border border-[var(--bd2)] bg-[var(--sf)] hover:bg-[var(--sub)] text-[12px] font-medium cursor-pointer"
                >
                  加入采购单
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
