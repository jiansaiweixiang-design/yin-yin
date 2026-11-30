import React, { useState, useEffect, useRef } from 'react';
import { Search, Sparkles, Layers, Wrench, Cpu, ArrowRight, X } from 'lucide-react';
import { CRAFT_CASES } from '../data/studioData';
import { EditorKind } from '../types/studio';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  onOpenCraft: (recId: string) => void;
  onOpenEditor: (kind: EditorKind) => void;
  onStartCrop: () => void;
  onFocusReliefDepth: () => void;
  onOpenLenticular: () => void;
  onGoDevice: () => void;
  onOpenPreview: () => void;
}

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  open,
  onClose,
  onOpenCraft,
  onOpenEditor,
  onStartCrop,
  onFocusReliefDepth,
  onOpenLenticular,
  onGoDevice,
  onOpenPreview,
}) => {
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const trimmed = q.trim().toLowerCase();

  const quickActions = [
    { id: 'crop', label: '画布直接裁剪构图（自由比例 / 固定尺寸）', group: '工具', action: onStartCrop },
    { id: 'cutout', label: '抠图编辑器（魔法棒 / 画笔 / 一键去背）', group: '工具', action: () => onOpenEditor('cutout') },
    { id: 'lineart', label: '提取线稿（Sobel 边缘提取）', group: '工具', action: () => onOpenEditor('lineart') },
    { id: 'adjust', label: '调整图片（亮度 / 灰度 / Floyd 抖动）', group: '工具', action: () => onOpenEditor('adjust') },
    { id: 'depth', label: '浮雕 UV 打印深度图设置', group: '工艺', action: onFocusReliefDepth },
    { id: 'lent', label: '光栅图编辑器（多帧交错合成）', group: '工具', action: onOpenLenticular },
    { id: 'prev', label: '全屏 3D 光学效果预览', group: '视图', action: onOpenPreview },
    { id: 'dev', label: '设备管理与墨量维护', group: '设备', action: onGoDevice },
  ].filter((a) => !trimmed || a.label.toLowerCase().includes(trimmed));

  const matchedCrafts = CRAFT_CASES.filter(
    (c) =>
      !trimmed ||
      c.name.toLowerCase().includes(trimmed) ||
      c.desc.toLowerCase().includes(trimmed) ||
      c.category.toLowerCase().includes(trimmed)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] rounded-2xl border border-[var(--bd2)] bg-[var(--sf)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[var(--bd)] flex items-center gap-2.5">
          <Search size={16} className="text-[var(--t3)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            placeholder="搜索工艺案例、图像编辑器、设备功能…"
            className="flex-1 bg-transparent border-0 outline-none text-[13.5px] text-[var(--t1)] placeholder:text-[var(--t3)]"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-6 h-6 rounded-md grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {matchedCrafts.length > 0 && (
            <div className="mb-2">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--t3)] flex items-center gap-1.5">
                <Layers size={12} /> 工艺案例
              </div>
              {matchedCrafts.slice(0, 6).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onOpenCraft(c.id);
                    onClose();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--hv)] flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <img
                    src={c.image}
                    alt={c.name}
                    referrerPolicy="no-referrer"
                    className="w-9 h-7 rounded object-cover shrink-0 border border-[var(--bd)]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-[12.5px] text-[var(--t1)]">{c.name}</div>
                    <div className="text-[11px] text-[var(--t3)] truncate">{c.desc}</div>
                  </div>
                  <span className="text-[11px] text-[var(--t3)] shrink-0">{c.dev === 'e' ? 'UV' : '激光'}</span>
                  <ArrowRight size={13} className="text-[var(--t3)] shrink-0" />
                </button>
              ))}
            </div>
          )}

          {quickActions.length > 0 && (
            <div>
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--t3)] flex items-center gap-1.5">
                <Wrench size={12} /> 编辑器与设备指令
              </div>
              {quickActions.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    a.action();
                    onClose();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--hv)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                >
                  {a.group === '设备' ? (
                    <Cpu size={14} className="text-[var(--t2)] shrink-0" />
                  ) : (
                    <Sparkles size={14} className="text-[var(--ac)] shrink-0" />
                  )}
                  <span className="flex-1 text-[12.5px] text-[var(--t1)]">{a.label}</span>
                  <span className="text-[11px] text-[var(--t3)]">{a.group}</span>
                </button>
              ))}
            </div>
          )}

          {matchedCrafts.length === 0 && quickActions.length === 0 && (
            <div className="py-10 text-center text-[var(--t3)]">没有匹配的功能或工艺案例</div>
          )}
        </div>
      </div>
    </div>
  );
};
