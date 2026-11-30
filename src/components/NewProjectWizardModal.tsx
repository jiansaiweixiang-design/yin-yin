import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Printer,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import {
  CRAFT_CASES,
  MATERIALS,
  PLATFORMS,
  checkCraftInkCompatibility,
  getCraftInkMaterialSummary,
} from '../data/studioData';
import { DeviceInfo } from '../types/studio';

interface NewProjectWizardModalProps {
  open: boolean;
  devices: DeviceInfo[];
  customImages: Record<string, string>;
  onClose: () => void;
  onCreate: (opts: {
    deviceId: string;
    platIdx: number;
    matIdx: number;
    recId: string | null;
    projectName?: string;
  }) => void;
}

export const NewProjectWizardModal: React.FC<NewProjectWizardModalProps> = ({
  open,
  devices,
  customImages,
  onClose,
  onCreate,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [deviceId, setDeviceId] = useState<string>(devices[0]?.id ?? 'eprint-1');
  const [platIdx, setPlatIdx] = useState<number>(0);
  const [matIdx, setMatIdx] = useState<number>(0);
  const [selectedRecId, setSelectedRecId] = useState<string | null>(null);
  const [matFilter, setMatFilter] = useState<string>('全部');

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === deviceId) ?? devices[0],
    [devices, deviceId]
  );

  const platforms = useMemo(
    () => PLATFORMS[selectedDevice?.type ?? 'e'] ?? PLATFORMS.e,
    [selectedDevice]
  );

  useEffect(() => {
    if (!open) return;
    const dev = devices.find((d) => d.id === deviceId) ?? devices[0];
    if (dev) {
      setDeviceId(dev.id);
      const inst = PLATFORMS[dev.type].findIndex((p) => p.id === dev.installedPlatformId);
      setPlatIdx(inst >= 0 ? inst : 0);
    }
  }, [open, devices]);

  const craftCases = useMemo(() => {
    const list = CRAFT_CASES.filter((c) => c.dev === (selectedDevice?.type ?? 'e'));
    if (!selectedDevice || selectedDevice.type !== 'e') return list;
    return [...list].sort((a, b) => {
      const ca = checkCraftInkCompatibility(a.id, selectedDevice).compatible ? 0 : 1;
      const cb = checkCraftInkCompatibility(b.id, selectedDevice).compatible ? 0 : 1;
      return ca - cb;
    });
  }, [selectedDevice]);

  const materialCategories = useMemo(
    () => ['全部', '塑料', '木材', '金属', '陶瓷与石材', '皮革与布料', '玻璃与硅胶'],
    []
  );

  const filteredMaterials = useMemo(() => {
    if (matFilter === '全部') return MATERIALS;
    return MATERIALS.filter((m) => m.category === matFilter);
  }, [matFilter]);

  if (!open || !selectedDevice) return null;

  const handleSelectDevice = (dev: DeviceInfo) => {
    setDeviceId(dev.id);
    const installed = PLATFORMS[dev.type].findIndex((p) => p.id === dev.installedPlatformId);
    setPlatIdx(installed >= 0 ? installed : 0);
    setMatIdx(dev.type === 'r' ? 4 : 0);
    setSelectedRecId(null);
  };

  const handleFinish = (recIdOverride?: string | null) => {
    const finalRec = recIdOverride !== undefined ? recIdOverride : selectedRecId;
    const mat = MATERIALS[matIdx] ?? MATERIALS[0];
    const craft = CRAFT_CASES.find((c) => c.id === finalRec);
    onCreate({
      deviceId: selectedDevice.id,
      platIdx,
      matIdx,
      recId: finalRec,
      projectName: craft ? `${mat.name} · ${craft.name}` : `${mat.name}画布`,
    });
    setStep(1);
    setSelectedRecId(null);
  };

  const currentPlat = platforms[platIdx] ?? platforms[0];
  const currentMat = MATERIALS[matIdx] ?? MATERIALS[0];

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[680px] max-h-[86vh] flex flex-col rounded-2xl bg-[var(--p)] border border-[var(--bd)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--bd)] flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-bold text-[var(--t1)]">新建画布</h2>
            <p className="text-[11px] text-[var(--t3)] mt-0.5">
              绑定打印机、平台与材料，参数与工艺自动匹配
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--t3)] hover:bg-[var(--s2)] hover:text-[var(--t1)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Step Indicator */}
        <div className="px-5 py-2.5 bg-[var(--s)] border-b border-[var(--bd)] flex items-center gap-2 text-[12px]">
          {[
            { num: 1 as const, label: '1. 选打印机', sub: selectedDevice.name },
            { num: 2 as const, label: '2. 选平台', sub: currentPlat?.name ?? '' },
            { num: 3 as const, label: '3. 选材料与工艺', sub: currentMat?.name ?? '' },
          ].map((s, i) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <React.Fragment key={s.num}>
                <button
                  onClick={() => setStep(s.num)}
                  className={`flex items-center gap-2 px-2.5 py-1 rounded-lg transition-colors ${
                    active
                      ? 'bg-[var(--p)] text-[var(--ac)] font-semibold border border-[var(--ac)]/30 shadow-xs'
                      : done
                      ? 'text-[var(--t1)] hover:bg-[var(--s2)]'
                      : 'text-[var(--t3)] hover:bg-[var(--s2)]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center ${
                      done
                        ? 'bg-[var(--ok)] text-white'
                        : active
                        ? 'bg-[var(--ac)] text-white'
                        : 'bg-[var(--s2)] text-[var(--t3)]'
                    }`}
                  >
                    {done ? <Check className="w-2.5 h-2.5" /> : s.num}
                  </span>
                  <span>{s.label}</span>
                  {done && (
                    <span className="text-[10.5px] text-[var(--t3)] font-normal hidden sm:inline">
                      · {s.sub}
                    </span>
                  )}
                </button>
                {i < 2 && <ChevronRight className="w-3.5 h-3.5 text-[var(--t3)] shrink-0" />}
              </React.Fragment>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 1 && (
            <div className="space-y-3">
              <div className="text-[12px] font-semibold text-[var(--t2)]">
                选择要绑定的加工设备
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {devices.map((dev) => {
                  const selected = dev.id === selectedDevice.id;
                  return (
                    <button
                      key={dev.id}
                      onClick={() => handleSelectDevice(dev)}
                      className={`text-left p-3.5 rounded-xl border transition-all ${
                        selected
                          ? 'border-[var(--ac)] bg-[var(--ac-l)]/40 ring-1 ring-[var(--ac)]'
                          : 'border-[var(--bd)] bg-[var(--p)] hover:border-[var(--bd2)]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-lg bg-[var(--s)] border border-[var(--bd)] flex items-center justify-center text-[var(--t2)]">
                          <Printer className="w-4 h-4" />
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-[10.5px] font-medium px-2 py-0.5 rounded-full ${
                            dev.connected
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-[var(--s2)] text-[var(--t3)]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              dev.connected ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {dev.connected ? '在线' : '离线'}
                        </span>
                      </div>
                      <div className="text-[13px] font-bold text-[var(--t1)]">{dev.name}</div>
                      <div className="text-[11px] text-[var(--t3)] mt-0.5">{dev.model}</div>
                      <div className="text-[10.5px] text-[var(--t2)] mt-2 pt-2 border-t border-[var(--bd)]">
                        {dev.bedLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="text-[12px] font-semibold text-[var(--t2)]">
                为 {selectedDevice.name} 选择加工平台
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {platforms.map((p, idx) => {
                  const selected = idx === platIdx;
                  const isInstalled = p.id === selectedDevice.installedPlatformId;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setPlatIdx(idx)}
                      className={`text-left p-3.5 rounded-xl border flex items-center gap-3 transition-all ${
                        selected
                          ? 'border-[var(--ac)] bg-[var(--ac-l)]/40 ring-1 ring-[var(--ac)]'
                          : 'border-[var(--bd)] bg-[var(--p)] hover:border-[var(--bd2)]'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-[var(--s)] border border-[var(--bd)] flex items-center justify-center shrink-0 text-[var(--t2)]">
                        <Square className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13px] font-semibold text-[var(--t1)]">
                            {p.name}
                          </span>
                          {isInstalled && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-medium">
                              已安装
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--t3)] mt-0.5">
                          {p.w} × {p.h} mm · {p.desc}
                        </div>
                      </div>
                      {selected && <Check className="w-4 h-4 text-[var(--ac)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[12px] font-semibold text-[var(--t2)]">选择常用材料</span>
                  <div className="flex items-center gap-1 overflow-x-auto">
                    {materialCategories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setMatFilter(cat)}
                        className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
                          matFilter === cat
                            ? 'bg-[var(--ac)] text-white font-medium'
                            : 'text-[var(--t2)] hover:bg-[var(--s2)]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[180px] overflow-y-auto pr-1">
                  {filteredMaterials.map((m) => {
                    const selected = m.id === matIdx;
                    return (
                      <button
                        key={m.id}
                        onClick={() => setMatIdx(m.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                          selected
                            ? 'border-[var(--ac)] bg-[var(--ac-l)]/40'
                            : 'border-[var(--bd)] hover:border-[var(--bd2)]'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-md border border-black/10 shrink-0"
                          style={{ background: m.textureGradient }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-semibold text-[var(--t1)] truncate">
                            {m.name}
                          </div>
                          <div className="text-[10px] text-[var(--t3)]">
                            {m.defaultThickness}mm · {m.category}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--bd)]">
                <div className="text-[12px] font-semibold text-[var(--t2)] mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--ac)]" />
                  <span>工艺模板（可选，默认空白画布）</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[168px] overflow-y-auto pr-1">
                  <button
                    onClick={() => setSelectedRecId(null)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      selectedRecId === null
                        ? 'border-[var(--ac)] bg-[var(--ac-l)]/40'
                        : 'border-[var(--bd)] hover:border-[var(--bd2)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--t1)]">
                      <Layers className="w-3.5 h-3.5 text-[var(--t3)]" />
                      <span>空白自由画布</span>
                    </div>
                    <div className="text-[10.5px] text-[var(--t3)] mt-1">
                      直接导入图案自由排版
                    </div>
                  </button>
                  {craftCases.map((c) => {
                    const selected = selectedRecId === c.id;
                    const inkCompat = checkCraftInkCompatibility(c.id, selectedDevice);
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSelectedRecId(c.id)}
                        className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                          selected
                            ? 'border-[var(--ac)] bg-[var(--ac-l)]/40'
                            : 'border-[var(--bd)] hover:border-[var(--bd2)]'
                        }`}
                      >
                        <img
                          src={customImages[c.id] ?? c.image}
                          alt={c.name}
                          className="w-9 h-9 rounded-lg object-cover shrink-0 bg-[var(--s2)]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[12px] font-semibold text-[var(--t1)] truncate">
                              {c.name}
                            </span>
                            {!inkCompat.compatible && (
                              <span className="text-[10px] text-amber-600 dark:text-amber-400 shrink-0">
                                需换墨
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-[var(--t3)] truncate">
                            {getCraftInkMaterialSummary(c)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--bd)] bg-[var(--s)] flex items-center justify-between">
          <div className="text-[11px] text-[var(--t3)]">
            {selectedDevice.name} · {currentPlat?.name} · {currentMat?.name}
          </div>
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="h-8 px-3 rounded-lg border border-[var(--bd)] bg-[var(--p)] text-[12px] text-[var(--t2)] hover:text-[var(--t1)] flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>上一步</span>
              </button>
            )}
            {step < 3 ? (
              <button
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="h-8 px-4 rounded-lg bg-[var(--ac)] hover:bg-[var(--ac-h)] text-white text-[12px] font-medium flex items-center gap-1"
              >
                <span>下一步</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={() => handleFinish()}
                className="h-8 px-4 rounded-lg bg-[var(--ac)] hover:bg-[var(--ac-h)] text-white text-[12px] font-medium"
              >
                {selectedRecId ? '按工艺创建' : '创建空白画布'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
