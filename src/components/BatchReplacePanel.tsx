import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  FolderOpen,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Trash2,
  Upload,
} from 'lucide-react';
import { GENERATED_IMAGES } from '../data/studioData';
import { CanvasObject, ProjectTab } from '../types/studio';

export interface BatchSourceImage {
  id: string;
  name: string;
  url: string;
  w: number;
  h: number;
}

export interface BatchPreviewItem {
  targetId: string;
  url: string;
  name: string;
  fit: 'cover' | 'contain' | 'fill';
  w: number;
  h: number;
}

interface BatchReplacePanelProps {
  project: ProjectTab;
  onPreviewChange: (items: BatchPreviewItem[] | null) => void;
  onApply: (opts: {
    items: BatchPreviewItem[];
    zonePolicy: 'keep' | 'clear';
  }) => void;
  onSelectTargets: (ids: string[]) => void;
  onToast: (msg: string) => void;
}

const BUILTIN_ASSET_SOURCES: Array<{ id: string; name: string; url: string }> = [
  { id: 'ba-1', name: '霓虹插画', url: GENERATED_IMAGES.fluo },
  { id: 'ba-2', name: '夜光星图', url: GENERATED_IMAGES.glow },
  { id: 'ba-3', name: '烫金徽章', url: GENERATED_IMAGES.foil },
  { id: 'ba-4', name: '彩釉花纹', url: GENERATED_IMAGES.enamel },
  { id: 'ba-5', name: '宝石胸针', url: GENERATED_IMAGES.gem },
  { id: 'ba-6', name: '螺钿折扇', url: GENERATED_IMAGES.nacre },
  { id: 'ba-7', name: '油画浮雕', url: GENERATED_IMAGES.relief },
  { id: 'ba-8', name: '秋林狐狸', url: GENERATED_IMAGES.artwork },
];

function sortTargetsReadingOrder(objs: CanvasObject[]): CanvasObject[] {
  return [...objs].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 24) return a.y - b.y;
    return a.x - b.x;
  });
}

function measureImageDims(url: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 800, h: img.naturalHeight || 800 });
    img.onerror = () => resolve({ w: 800, h: 800 });
    img.src = url;
  });
}

export const BatchReplacePanel: React.FC<BatchReplacePanelProps> = ({
  project,
  onPreviewChange,
  onApply,
  onSelectTargets,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const [sources, setSources] = useState<BatchSourceImage[]>([]);
  const [mismatchPolicy, setMismatchPolicy] = useState<'loop' | 'blank' | 'ignore'>('loop');
  const [fitMode, setFitMode] = useState<'cover' | 'contain' | 'fill'>('cover');
  const [zonePolicy, setZonePolicy] = useState<'keep' | 'clear'>('keep');
  const [assetPickerOpen, setAssetPickerOpen] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [livePreview, setLivePreview] = useState(true);

  const allImageObjs = useMemo(
    () => sortTargetsReadingOrder(project.objects.filter((o) => o.kind === 'image' && o.visible)),
    [project.objects]
  );

  // G.2: If user multi-selected specific images (Shift-click or marquee), scope to those; otherwise all images on bed
  const targetObjs = useMemo(() => {
    const selSet = new Set(project.selectedIds ?? (project.selectedId ? [project.selectedId] : []));
    const selectedImages = allImageObjs.filter((o) => selSet.has(o.id));
    return selectedImages.length >= 2 ? selectedImages : allImageObjs;
  }, [allImageObjs, project.selectedIds, project.selectedId]);

  // Compute target -> source mapping (G.3, G.4, G.5)
  const mappings = useMemo(() => {
    return targetObjs.map((t, idx) => {
      let src: BatchSourceImage | null = null;
      if (sources.length > 0) {
        if (idx < sources.length) {
          src = sources[idx];
        } else if (mismatchPolicy === 'loop') {
          src = sources[idx % sources.length];
        } else {
          src = null;
        }
      }
      return { target: t, source: src, index: idx };
    });
  }, [targetObjs, sources, mismatchPolicy]);

  // G.8: Non-blocking low resolution warnings
  const lowResWarnings = useMemo(() => {
    const warnings: Array<{ name: string; w: number; h: number; targetName: string }> = [];
    for (const m of mappings) {
      if (!m.source) continue;
      if (m.source.w < 400 || m.source.h < 400) {
        warnings.push({
          name: m.source.name,
          w: m.source.w,
          h: m.source.h,
          targetName: m.target.name,
        });
      }
    }
    return warnings;
  }, [mappings]);

  // G.7: Live canvas preview sync
  useEffect(() => {
    if (!livePreview || sources.length === 0) {
      onPreviewChange(null);
      return;
    }
    const items: BatchPreviewItem[] = mappings
      .filter((m): m is { target: CanvasObject; source: BatchSourceImage; index: number } => !!m.source)
      .map((m) => ({
        targetId: m.target.id,
        url: m.source.url,
        name: m.source.name,
        fit: fitMode,
        w: m.source.w,
        h: m.source.h,
      }));
    onPreviewChange(items.length > 0 ? items : null);
  }, [livePreview, sources, mappings, fitMode, onPreviewChange]);

  useEffect(() => {
    return () => onPreviewChange(null);
  }, [onPreviewChange]);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const valid = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) {
      onToast('未检测到可用图片文件');
      return;
    }
    const loaded: BatchSourceImage[] = [];
    for (const f of valid) {
      const url = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(f);
      });
      if (!url) continue;
      const dims = await measureImageDims(url);
      loaded.push({
        id: `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: f.name.replace(/\.[^/.]+$/, ''),
        url,
        w: dims.w,
        h: dims.h,
      });
    }
    setSources((prev) => [...prev, ...loaded]);
    onToast(`已载入 ${loaded.length} 张图片`);
  };

  const handleAddBuiltin = async (item: { id: string; name: string; url: string }) => {
    const dims = await measureImageDims(item.url);
    setSources((prev) => [
      ...prev,
      {
        id: `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: item.name,
        url: item.url,
        w: dims.w,
        h: dims.h,
      },
    ]);
  };

  const handleDropReorder = (toIdx: number) => {
    if (dragIdx === null || dragIdx === toIdx) return;
    setSources((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setDragIdx(null);
  };

  const diff = sources.length - targetObjs.length;
  const hasZones = project.layers.length > 0;

  return (
    <div className="space-y-3 text-[12px]">
      {/* Targets summary (G.2) */}
      <div className="rounded-xl border border-[var(--bd)] bg-[var(--p)] p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[var(--t1)]">
            替换目标（{targetObjs.length}）
          </span>
          <button
            onClick={() => onSelectTargets(allImageObjs.map((o) => o.id))}
            className="text-[11px] text-[var(--ac)] hover:underline"
          >
            全选平台图片
          </button>
        </div>
        {targetObjs.length === 0 ? (
          <div className="text-[11px] text-[var(--t3)] py-2 text-center">
            画布暂无图片工件（支持框选或 Shift 多选）
          </div>
        ) : (
          <div className="space-y-1 max-h-[120px] overflow-y-auto">
            {targetObjs.map((obj, idx) => (
              <div
                key={obj.id}
                className="flex items-center gap-2 px-1.5 py-1 rounded-lg bg-[var(--s)]"
              >
                <span className="w-4 h-4 rounded bg-[var(--ac-l)] text-[var(--ac)] text-[10px] font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <img
                  src={obj.imageUrl ?? project.im.src}
                  alt={obj.name}
                  className="w-6 h-6 rounded object-cover border border-[var(--bd)] shrink-0"
                />
                <span className="truncate flex-1 text-[11px] text-[var(--t1)]">{obj.name}</span>
                <span className="text-[10px] text-[var(--t3)] tabular-nums shrink-0">
                  {Math.round(obj.w)}×{Math.round(obj.h)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sources upload & asset library (G.3) */}
      <div className="rounded-xl border border-[var(--bd)] bg-[var(--p)] p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[var(--t1)]">
            新图片源（{sources.length}）
          </span>
          {sources.length > 0 && (
            <button
              onClick={() => setSources([])}
              className="text-[11px] text-[var(--t3)] hover:text-[var(--err)]"
            >
              清空
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={folderInputRef}
          type="file"
          accept="image/*"
          multiple
          // @ts-expect-error webkitdirectory is standard in Chromium/Edge/Safari
          webkitdirectory=""
          className="hidden"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="h-8 rounded-lg border border-[var(--bd)] bg-[var(--s)] hover:border-[var(--ac)] text-[11px] font-medium text-[var(--t1)] flex items-center justify-center gap-1"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--ac)]" />
            <span>多图上传</span>
          </button>
          <button
            onClick={() => folderInputRef.current?.click()}
            className="h-8 rounded-lg border border-[var(--bd)] bg-[var(--s)] hover:border-[var(--ac)] text-[11px] font-medium text-[var(--t1)] flex items-center justify-center gap-1"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[var(--ac)]" />
            <span>文件夹</span>
          </button>
          <button
            onClick={() => setAssetPickerOpen((v) => !v)}
            className={`h-8 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 ${
              assetPickerOpen
                ? 'border-[var(--ac)] bg-[var(--ac-l)] text-[var(--ac)]'
                : 'border-[var(--bd)] bg-[var(--s)] hover:border-[var(--ac)] text-[var(--t1)]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>素材库</span>
          </button>
        </div>

        {assetPickerOpen && (
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {BUILTIN_ASSET_SOURCES.map((item) => (
              <button
                key={item.id}
                onClick={() => handleAddBuiltin(item)}
                className="group relative rounded-lg overflow-hidden border border-[var(--bd)] hover:border-[var(--ac)] aspect-square"
                title={`添加「${item.name}」`}
              >
                <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-black/55 text-white text-[9px] py-0.5 text-center truncate">
                  {item.name}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Mismatch indicator & strategy (G.3) */}
        {sources.length > 0 && targetObjs.length > 0 && diff !== 0 && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 px-2.5 py-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-amber-800 dark:text-amber-300">
                {diff < 0 ? `缺 ${Math.abs(diff)} 张` : `多 ${diff} 张`}
              </span>
              <span className="text-[10px] text-amber-700/80 dark:text-amber-400/80">
                处理方式
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  ['loop', '循环'],
                  ['blank', '留空'],
                  ['ignore', '忽略多余'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setMismatchPolicy(k)}
                  className={`h-6 rounded text-[11px] transition-colors ${
                    mismatchPolicy === k
                      ? 'bg-[var(--ac)] text-white font-medium'
                      : 'bg-[var(--p)] text-[var(--t2)] border border-[var(--bd)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Drag-to-reorder source list (G.4) */}
        {sources.length > 0 && (
          <div className="space-y-1 max-h-[150px] overflow-y-auto pt-1">
            {sources.map((src, idx) => (
              <div
                key={src.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropReorder(idx)}
                className={`flex items-center gap-1.5 px-1.5 py-1 rounded-lg border bg-[var(--s)] cursor-grab active:cursor-grabbing ${
                  dragIdx === idx ? 'border-[var(--ac)] opacity-60' : 'border-transparent'
                }`}
              >
                <GripVertical className="w-3.5 h-3.5 text-[var(--t3)] shrink-0" />
                <span className="text-[10px] font-mono text-[var(--t3)] w-4">{idx + 1}</span>
                <img
                  src={src.url}
                  alt={src.name}
                  className="w-6 h-6 rounded object-cover border border-[var(--bd)] shrink-0"
                />
                <span className="truncate flex-1 text-[11px] text-[var(--t1)]">{src.name}</span>
                <button
                  onClick={() => setSources((prev) => prev.filter((s) => s.id !== src.id))}
                  className="p-0.5 text-[var(--t3)] hover:text-[var(--err)]"
                  title="移除"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fit Mode (G.5) */}
      <div className="rounded-xl border border-[var(--bd)] bg-[var(--p)] p-2.5 space-y-2">
        <div className="text-[11px] font-semibold text-[var(--t2)]">适应方式</div>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              ['cover', '铺满裁切'],
              ['contain', '完整适应'],
              ['fill', '拉伸'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              onClick={() => setFitMode(mode)}
              className={`h-7 rounded-lg text-[11px] transition-colors ${
                fitMode === mode
                  ? 'bg-[var(--ac)] text-white font-medium'
                  : 'bg-[var(--s)] text-[var(--t2)] hover:text-[var(--t1)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Selection Zone Policy (G.6) */}
        {hasZones && (
          <div className="pt-2 border-t border-[var(--bd)] space-y-1.5">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--t2)]">
              <Layers className="w-3 h-3 text-[var(--ac)]" />
              <span>已有选区处理</span>
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                onClick={() => setZonePolicy('keep')}
                className={`h-7 rounded-lg text-[11px] ${
                  zonePolicy === 'keep'
                    ? 'bg-[var(--ac)] text-white font-medium'
                    : 'bg-[var(--s)] text-[var(--t2)]'
                }`}
              >
                沿用相对位置
              </button>
              <button
                onClick={() => setZonePolicy('clear')}
                className={`h-7 rounded-lg text-[11px] ${
                  zonePolicy === 'clear'
                    ? 'bg-[var(--ac)] text-white font-medium'
                    : 'bg-[var(--s)] text-[var(--t2)]'
                }`}
              >
                清除选区
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Low-resolution non-blocking warning list (G.8) */}
      {lowResWarnings.length > 0 && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-2.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>分辨率偏低提示（不阻塞应用）</span>
          </div>
          {lowResWarnings.map((w, idx) => (
            <div key={idx} className="text-[10.5px] text-amber-700 dark:text-amber-400">
              · {w.name}（{w.w}×{w.h}px）→ {w.targetName}
            </div>
          ))}
        </div>
      )}

      {/* Live Preview toggle + Apply button (G.7) */}
      <div className="flex items-center justify-between pt-1">
        <label className="flex items-center gap-1.5 text-[11px] text-[var(--t2)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={livePreview}
            onChange={(e) => setLivePreview(e.target.checked)}
            className="accent-[var(--ac)] rounded"
          />
          <span>画布实时预览</span>
        </label>
        <button
          disabled={sources.length === 0 || targetObjs.length === 0}
          onClick={() => {
            const items: BatchPreviewItem[] = mappings
              .filter((m): m is { target: CanvasObject; source: BatchSourceImage; index: number } => !!m.source)
              .map((m) => ({
                targetId: m.target.id,
                url: m.source.url,
                name: m.source.name,
                fit: fitMode,
                w: m.source.w,
                h: m.source.h,
              }));
            if (items.length === 0) return;
            onApply({ items, zonePolicy });
            setSources([]);
          }}
          className="h-8 px-4 rounded-lg bg-[var(--ac)] hover:bg-[var(--ac-h)] disabled:opacity-40 text-white text-[12px] font-medium flex items-center gap-1"
        >
          <Check className="w-3.5 h-3.5" />
          <span>应用替换</span>
        </button>
      </div>
    </div>
  );
};
