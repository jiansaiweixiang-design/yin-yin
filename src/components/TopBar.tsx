import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  X,
  Search,
  Bell,
  Sun,
  Moon,
  AlertTriangle,
  CheckCircle2,
  Info,
  Check,
  User,
  Home,
  Pencil,
  Download,
  Loader2,
  CornerUpLeft,
  ChevronRight,
} from 'lucide-react';
import { AppNotification, DeviceInfo, ProjectTab } from '../types/studio';
import { LongerLogoMark } from './Icons';

export type TopBarMenuAction =
  | 'file_new'
  | 'file_import'
  | 'file_save'
  | 'edit_undo'
  | 'edit_redo'
  | 'edit_duplicate'
  | 'edit_delete'
  | 'arrange_center_h'
  | 'arrange_center_v'
  | 'arrange_flip_h'
  | 'arrange_flip_v'
  | 'arrange_front'
  | 'arrange_back'
  | 'obj_fit'
  | 'obj_lock'
  | 'obj_clear'
  | 'text_add_title'
  | 'text_add_body'
  | 'view_zoom_in'
  | 'view_zoom_out'
  | 'view_zoom_reset';

interface TopBarProps {
  page: 'home' | 'work' | 'dev';
  setPage: (p: 'home' | 'work' | 'dev') => void;
  tabs: ProjectTab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onRenameTab?: (id: string, nextName: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  devices: DeviceInfo[];
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  onNotificationAction: (n: AppNotification) => void;
  onOpenSearch: () => void;
  dark: boolean;
  onToggleTheme: () => void;
  userProfile: { name: string; email: string; plan: string } | null;
  onOpenAccount: () => void;
  onOpenUsageGuide?: () => void;
  onMenuAction?: (action: TopBarMenuAction) => void;
  onToast?: (msg: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  page,
  setPage,
  tabs,
  activeTabId,
  onSelectTab,
  onRenameTab,
  onCloseTab,
  onNewTab,
  devices,
  notifications,
  onMarkAllRead,
  onNotificationAction,
  onOpenSearch,
  dark,
  onToggleTheme,
  userProfile,
  onOpenAccount,
  onOpenUsageGuide,
  onMenuAction,
  onToast,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const [activeSubMenu, setActiveSubMenu] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [unitPref, setUnitPref] = useState<'mm' | 'in'>('mm');
  const [snapGrid, setSnapGrid] = useState(true);
  const [autoSave, setAutoSave] = useState(true);
  const [renamingTabId, setRenamingTabId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const brandMenuRef = useRef<HTMLDivElement>(null);
  const isStandaloneOffline =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' ||
      Boolean((window as unknown as { __LONGER_STANDALONE__?: boolean }).__LONGER_STANDALONE__));

  const handleDownloadOfflineHtml = async () => {
    if (downloadingHtml) return;
    if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
      onToast?.('当前已是离线单文件版');
      return;
    }
    setDownloadingHtml(true);
    try {
      const resp = await fetch(`/api/download-html?t=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok || resp.headers.get('X-Longer-Standalone') !== '1') {
        throw new Error(`HTTP ${resp.status}`);
      }
      const blob = await resp.blob();
      if (blob.size < 10000) {
        throw new Error('empty');
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'longer-studio-local.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      onToast?.('已开始下载离线单文件 HTML');
    } catch {
      onToast?.('下载离线版失败，请稍后重试');
    } finally {
      setDownloadingHtml(false);
    }
  };

  const commitTabRename = (tabId: string) => {
    const trimmed = renameVal.trim();
    if (trimmed) {
      onRenameTab?.(tabId, trimmed);
    }
    setRenamingTabId(null);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const connectedCount = devices.filter((d) => d.connected).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (brandMenuRef.current && !brandMenuRef.current.contains(e.target as Node)) {
        setBrandMenuOpen(false);
        setActiveSubMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBrandMenuOpen(false);
        setActiveSubMenu(null);
        setShortcutsOpen(false);
        setSettingsOpen(false);
      }
    };
    if (notifOpen || brandMenuOpen || shortcutsOpen || settingsOpen) {
      document.addEventListener('mousedown', onDocClick);
      document.addEventListener('keydown', onKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [notifOpen, brandMenuOpen, shortcutsOpen, settingsOpen]);

  const runMenuAction = (action: TopBarMenuAction) => {
    setBrandMenuOpen(false);
    setActiveSubMenu(null);
    onMenuAction?.(action);
  };

  const SUBMENU_ITEMS: Array<{
    id: string;
    label: string;
    items: Array<{ label: string; shortcut?: string; onClick: () => void }>;
  }> = [
    {
      id: 'file',
      label: '文件',
      items: [
        { label: '新建项目', shortcut: '⌘N', onClick: () => runMenuAction('file_new') },
        { label: '导入图片', shortcut: '⌘I', onClick: () => runMenuAction('file_import') },
        { label: '保存项目', shortcut: '⌘S', onClick: () => runMenuAction('file_save') },
        ...(!isStandaloneOffline
          ? [
              {
                label: '下载离线版 HTML',
                onClick: () => {
                  setBrandMenuOpen(false);
                  setActiveSubMenu(null);
                  handleDownloadOfflineHtml();
                },
              },
            ]
          : []),
      ],
    },
    {
      id: 'edit',
      label: '编辑',
      items: [
        { label: '撤销', shortcut: '⌘Z', onClick: () => runMenuAction('edit_undo') },
        { label: '重做', shortcut: '⇧⌘Z', onClick: () => runMenuAction('edit_redo') },
        { label: '复制选中对象', shortcut: '⌘D', onClick: () => runMenuAction('edit_duplicate') },
        { label: '删除选中对象', shortcut: 'Del', onClick: () => runMenuAction('edit_delete') },
      ],
    },
    {
      id: 'arrange',
      label: '排列',
      items: [
        { label: '水平居中', onClick: () => runMenuAction('arrange_center_h') },
        { label: '垂直居中', onClick: () => runMenuAction('arrange_center_v') },
        { label: '水平翻转', onClick: () => runMenuAction('arrange_flip_h') },
        { label: '垂直翻转', onClick: () => runMenuAction('arrange_flip_v') },
        { label: '置于顶层', onClick: () => runMenuAction('arrange_front') },
        { label: '置于底层', onClick: () => runMenuAction('arrange_back') },
      ],
    },
    {
      id: 'object',
      label: '对象',
      items: [
        { label: '适配工作台', onClick: () => runMenuAction('obj_fit') },
        { label: '锁定 / 解锁对象', onClick: () => runMenuAction('obj_lock') },
        { label: '清空画布对象', onClick: () => runMenuAction('obj_clear') },
      ],
    },
    {
      id: 'text',
      label: '文字',
      items: [
        { label: '添加标题文字', onClick: () => runMenuAction('text_add_title') },
        { label: '添加正文文字', onClick: () => runMenuAction('text_add_body') },
      ],
    },
    {
      id: 'view',
      label: '视图',
      items: [
        { label: '放大画布', shortcut: '⌘+', onClick: () => runMenuAction('view_zoom_in') },
        { label: '缩小画布', shortcut: '⌘-', onClick: () => runMenuAction('view_zoom_out') },
        { label: '重置视图 (100%)', shortcut: '⌘0', onClick: () => runMenuAction('view_zoom_reset') },
        {
          label: dark ? '切换浅色外观' : '切换深色外观',
          onClick: () => {
            setBrandMenuOpen(false);
            setActiveSubMenu(null);
            onToggleTheme();
          },
        },
      ],
    },
  ];

  return (
    <header className="h-[44px] shrink-0 bg-[var(--sf)] border-b border-[var(--bd)] flex items-end gap-2 px-3 select-none relative z-20">
      {/* Brand Icon with bottom-right corner triangle dropdown + Home Button */}
      <div className="flex items-center gap-1.5 self-center pr-1">
        <div className="relative" ref={brandMenuRef}>
          <button
            type="button"
            onClick={() => {
              setBrandMenuOpen((o) => !o);
              setActiveSubMenu(null);
            }}
            aria-expanded={brandMenuOpen}
            title="主菜单"
            className={`relative w-8 h-8 rounded-lg grid place-items-center transition-colors cursor-pointer ${
              brandMenuOpen
                ? 'bg-[var(--hv)]'
                : 'hover:bg-[var(--sub)]'
            }`}
          >
            <LongerLogoMark size={22} />
            <span
              aria-hidden="true"
              className="absolute right-[2.5px] bottom-[2.5px] w-0 h-0 border-l-[5px] border-l-transparent border-b-[5px] border-b-[var(--t1)]"
            />
          </button>

          {brandMenuOpen && (
            <div className="absolute left-0 top-[38px] w-[204px] rounded-2xl border border-[var(--bd)] bg-[var(--sf)] shadow-[0_12px_36px_rgba(15,23,42,0.14)] py-1.5 z-50 text-[13px] text-[var(--t1)]">
              <button
                type="button"
                onClick={() => {
                  setBrandMenuOpen(false);
                  setActiveSubMenu(null);
                  setPage('home');
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-[var(--sub)] transition-colors cursor-pointer text-left"
              >
                <CornerUpLeft size={14} strokeWidth={1.85} className="text-[var(--t2)]" />
                <span>返回首页</span>
              </button>

              <div className="my-1 mx-3 h-px bg-[var(--bd)]" />

              {SUBMENU_ITEMS.map((group) => {
                const isOpen = activeSubMenu === group.id;
                return (
                  <div
                    key={group.id}
                    className="relative"
                    onMouseEnter={() => setActiveSubMenu(group.id)}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveSubMenu((cur) => (cur === group.id ? null : group.id))}
                      className={`w-full px-3.5 py-2 flex items-center justify-between transition-colors cursor-pointer text-left ${
                        isOpen ? 'bg-[var(--sub)]' : 'hover:bg-[var(--sub)]'
                      }`}
                    >
                      <span>{group.label}</span>
                      <ChevronRight size={13.5} className="text-[var(--t3)]" />
                    </button>

                    {isOpen && (
                      <div className="absolute left-full top-0 ml-1.5 w-[184px] rounded-xl border border-[var(--bd)] bg-[var(--sf)] shadow-[0_12px_32px_rgba(15,23,42,0.14)] py-1.5 z-50">
                        {group.items.map((sub) => (
                          <button
                            key={sub.label}
                            type="button"
                            onClick={sub.onClick}
                            className="w-full px-3.5 py-2 flex items-center justify-between gap-2 text-[12.5px] text-[var(--t1)] hover:bg-[var(--sub)] transition-colors cursor-pointer text-left"
                          >
                            <span>{sub.label}</span>
                            {sub.shortcut && (
                              <kbd className="font-mono-num text-[10.5px] text-[var(--t3)]">
                                {sub.shortcut}
                              </kbd>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onMouseEnter={() => setActiveSubMenu(null)}
                onClick={() => {
                  setBrandMenuOpen(false);
                  setActiveSubMenu(null);
                  if (onOpenUsageGuide) onOpenUsageGuide();
                  else onToast?.('已打开帮助文档');
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-[var(--sub)] transition-colors cursor-pointer text-left"
              >
                <span>帮助</span>
              </button>

              <div className="my-1 mx-3 h-px bg-[var(--bd)]" />

              <button
                type="button"
                onMouseEnter={() => setActiveSubMenu(null)}
                onClick={() => {
                  setBrandMenuOpen(false);
                  setActiveSubMenu(null);
                  setShortcutsOpen(true);
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-[var(--sub)] transition-colors cursor-pointer text-left"
              >
                <span>快捷键</span>
              </button>

              <div className="my-1 mx-3 h-px bg-[var(--bd)]" />

              <button
                type="button"
                onMouseEnter={() => setActiveSubMenu(null)}
                onClick={() => {
                  setBrandMenuOpen(false);
                  setActiveSubMenu(null);
                  if (onOpenUsageGuide) onOpenUsageGuide();
                  else onToast?.('已开启新手引导');
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-[var(--sub)] transition-colors cursor-pointer text-left"
              >
                <span>新手引导</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => setActiveSubMenu(null)}
                onClick={() => {
                  setBrandMenuOpen(false);
                  setActiveSubMenu(null);
                  setSettingsOpen(true);
                }}
                className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-[var(--sub)] transition-colors cursor-pointer text-left"
              >
                <span>设置</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setPage('home')}
          title="首页"
          className={`w-7 h-7 rounded-lg grid place-items-center transition-colors cursor-pointer ${
            page === 'home'
              ? 'bg-[var(--hv)] text-[var(--ac)]'
              : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
          }`}
        >
          <Home size={15} strokeWidth={1.85} />
        </button>
      </div>

      {/* Tabs Strip */}
      <div className="flex items-end gap-0.5 flex-1 min-w-0 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setPage('dev')}
          className={`h-[35px] px-3 rounded-t-lg flex items-center gap-1.5 text-[12px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            page === 'dev'
              ? 'bg-[var(--bg)] text-[var(--t1)] font-semibold'
              : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              connectedCount > 0 ? 'bg-[var(--ok)]' : 'bg-[var(--t3)]'
            }`}
          />
          <span>设备 · 在线 {connectedCount} / 共 {devices.length}</span>
        </button>

        <span className="w-[1px] h-[16px] bg-[var(--bd)] mx-1 mb-2.5 shrink-0" />

        {tabs.map((tab) => {
          const isActive = page === 'work' && tab.id === activeTabId;
          const boundDev = devices.find((d) => d.id === tab.deviceId);
          const devShort = boundDev
            ? boundDev.name.replace('二号机', '2').slice(0, 8)
            : tab.dev === 'r'
            ? 'Ray5'
            : 'ePrint';
          return (
            <div
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`group h-[35px] pl-2.5 pr-1.5 rounded-t-lg flex items-center gap-1.5 text-[12px] whitespace-nowrap shrink-0 cursor-pointer transition-colors max-w-[220px] ${
                isActive
                  ? 'bg-[var(--bg)] text-[var(--t1)]'
                  : 'text-[var(--t2)] hover:bg-[var(--sub)] hover:text-[var(--t1)]'
              }`}
            >
              <span
                className="w-[6px] h-[6px] rounded-full shrink-0"
                style={{ background: tab.dev === 'e' ? 'var(--uv)' : 'var(--lz)' }}
              />
              <span className="text-[10.5px] text-[var(--t3)] font-medium shrink-0">
                {devShort}
              </span>
              {renamingTabId === tab.id ? (
                <input
                  type="text"
                  value={renameVal}
                  autoFocus
                  onFocus={(e) => e.currentTarget.select()}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setRenameVal(e.target.value)}
                  onBlur={() => commitTabRename(tab.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitTabRename(tab.id);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setRenamingTabId(null);
                    }
                  }}
                  className="w-[104px] h-5 px-1.5 rounded border border-[var(--ac)] bg-[var(--sf)] text-[12px] font-medium text-[var(--t1)] outline-none"
                />
              ) : (
                <span
                  title="双击重命名项目"
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setRenamingTabId(tab.id);
                    setRenameVal(tab.name);
                  }}
                  className={`truncate ${isActive ? 'font-semibold' : 'font-medium'}`}
                >
                  {tab.name}
                </span>
              )}
              {renamingTabId !== tab.id && onRenameTab && (
                <button
                  type="button"
                  title="重命名项目"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenamingTabId(tab.id);
                    setRenameVal(tab.name);
                  }}
                  className={`w-4 h-4 rounded grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] transition-opacity cursor-pointer ${
                    isActive ? 'opacity-65 hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                >
                  <Pencil size={10} strokeWidth={1.8} />
                </button>
              )}
              <button
                type="button"
                title="关闭"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                className="w-4 h-4 rounded grid place-items-center text-[var(--t3)] hover:bg-[var(--hv)] hover:text-[var(--t1)] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <X size={11} strokeWidth={1.8} />
              </button>
            </div>
          );
        })}

        <button
          type="button"
          onClick={onNewTab}
          title="新建画布"
          className="w-7 h-7 mb-1 ml-0.5 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] shrink-0 transition-colors cursor-pointer"
        >
          <Plus size={15} strokeWidth={1.8} />
        </button>
      </div>

      {/* Right Utility Controls */}
      <div className="flex items-center gap-1 self-center shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          title="搜索 (⌘K)"
          className="h-7 px-2 rounded-md border border-[var(--bd)] bg-[var(--sub)] hover:bg-[var(--hv)] text-[var(--t2)] hover:text-[var(--t1)] flex items-center gap-1.5 text-[11px] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Search size={12} strokeWidth={1.75} />
          <span className="hidden sm:inline">搜索</span>
          <kbd className="font-mono-num text-[10px] text-[var(--t3)]">⌘K</kbd>
        </button>

        {!isStandaloneOffline && (
          <button
            type="button"
            onClick={handleDownloadOfflineHtml}
            disabled={downloadingHtml}
            title="下载离线单文件 HTML"
            className="h-7 px-2 rounded-md border border-[var(--bd)] bg-[var(--sub)] hover:bg-[var(--hv)] text-[var(--t2)] hover:text-[var(--t1)] flex items-center gap-1.5 text-[11px] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {downloadingHtml ? (
              <Loader2 size={12} strokeWidth={1.9} className="animate-spin" />
            ) : (
              <Download size={12} strokeWidth={1.9} />
            )}
            <span className="hidden sm:inline">下载</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          title={dark ? '切换到浅色外观' : '切换到深色外观'}
          className="w-7 h-7 rounded-md grid place-items-center text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)] transition-colors cursor-pointer"
        >
          {dark ? <Sun size={15} strokeWidth={1.75} /> : <Moon size={15} strokeWidth={1.75} />}
        </button>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            title="通知中心"
            className={`w-7 h-7 rounded-md grid place-items-center relative transition-colors cursor-pointer ${
              notifOpen ? 'bg-[var(--hv)] text-[var(--t1)]' : 'text-[var(--t2)] hover:bg-[var(--hv)] hover:text-[var(--t1)]'
            }`}
          >
            <Bell size={15} strokeWidth={1.75} />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[var(--warn)] text-white text-[9px] font-semibold font-mono-num grid place-items-center leading-none">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-[36px] w-[320px] rounded-xl border border-[var(--bd2)] bg-[var(--sf)] shadow-lg overflow-hidden z-50">
              <div className="px-3.5 py-2.5 border-b border-[var(--bd)] flex items-center justify-between">
                <span className="font-semibold text-[13px]">通知中心</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="text-[11px] text-[var(--ac)] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Check size={12} /> 全部已读
                  </button>
                )}
              </div>
              <div className="max-h-[300px] overflow-y-auto divide-y divide-[var(--bd)]">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-[var(--t3)]">暂无通知</div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onNotificationAction(n);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-3 flex items-start gap-2.5 hover:bg-[var(--sub)] transition-colors cursor-pointer ${
                        n.read ? 'opacity-70' : ''
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {n.severity === 'warn' ? (
                          <AlertTriangle size={14} className="text-[var(--warn)]" />
                        ) : n.severity === 'ok' ? (
                          <CheckCircle2 size={14} className="text-[var(--ok)]" />
                        ) : (
                          <Info size={14} className="text-[var(--ac)]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[var(--t1)] truncate">{n.title}</span>
                          <span className="text-[10px] text-[var(--t3)] shrink-0">{n.time}</span>
                        </div>
                        <p className="text-[11px] text-[var(--t2)] mt-0.5 line-clamp-2">{n.desc}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <span className="w-[1px] h-4 bg-[var(--bd)] mx-0.5 shrink-0" />

        <button
          type="button"
          onClick={onOpenAccount}
          title={userProfile ? `${userProfile.name} · 个人中心` : '登录账号'}
          className={`h-7 px-2 rounded-md flex items-center gap-1.5 text-[11.5px] transition-colors cursor-pointer whitespace-nowrap ${
            userProfile
              ? 'hover:bg-[var(--hv)] text-[var(--t1)] font-medium'
              : 'border border-[var(--bd2)] bg-[var(--sf)] hover:border-[var(--ac)] hover:text-[var(--ac)] text-[var(--t1)] font-medium'
          }`}
        >
          <span
            className={`w-4.5 h-4.5 rounded-full grid place-items-center text-[10px] font-bold shrink-0 ${
              userProfile
                ? 'bg-[var(--ac)] text-white'
                : 'bg-[var(--sub)] text-[var(--t2)]'
            }`}
          >
            {userProfile ? userProfile.name.slice(0, 1).toUpperCase() : <User size={11} />}
          </span>
          <span>{userProfile ? userProfile.name : '登录'}</span>
        </button>
      </div>

      {/* Keyboard Shortcuts Modal */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] grid place-items-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShortcutsOpen(false);
          }}
        >
          <div className="w-[min(420px,92vw)] rounded-2xl border border-[var(--bd)] bg-[var(--sf)] shadow-2xl overflow-hidden text-[var(--t1)]">
            <div className="px-4 py-3 border-b border-[var(--bd)] flex items-center justify-between">
              <span className="font-bold text-[14px]">快捷键</span>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t2)] hover:bg-[var(--sub)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="p-4 space-y-2 text-[12.5px]">
              {[
                ['全局搜索', '⌘ K'],
                ['撤销', '⌘ Z'],
                ['重做', '⇧ ⌘ Z'],
                ['复制选中对象', '⌘ D'],
                ['删除选中对象', 'Delete / Backspace'],
                ['放大 / 缩小画布', '⌘ + / ⌘ -'],
                ['重置视图', '⌘ 0'],
              ].map(([name, keys]) => (
                <div
                  key={name}
                  className="flex items-center justify-between py-1.5 border-b border-[var(--bd)]/60 last:border-b-0"
                >
                  <span className="text-[var(--t2)]">{name}</span>
                  <kbd className="px-2 py-0.5 rounded-md bg-[var(--sub)] border border-[var(--bd)] font-mono-num text-[11px] text-[var(--t1)]">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] grid place-items-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSettingsOpen(false);
          }}
        >
          <div className="w-[min(420px,92vw)] rounded-2xl border border-[var(--bd)] bg-[var(--sf)] shadow-2xl overflow-hidden text-[var(--t1)]">
            <div className="px-4 py-3 border-b border-[var(--bd)] flex items-center justify-between">
              <span className="font-bold text-[14px]">设置</span>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="w-7 h-7 rounded-lg grid place-items-center text-[var(--t2)] hover:bg-[var(--sub)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="p-4 space-y-3.5 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--t2)]">界面外观</span>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="px-3 py-1.5 rounded-lg border border-[var(--bd)] bg-[var(--sub)] hover:bg-[var(--hv)] text-[12px] font-medium cursor-pointer"
                >
                  {dark ? '深色模式' : '浅色模式'}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--t2)]">尺寸单位</span>
                <div className="inline-flex rounded-lg bg-[var(--sub)] p-0.5 border border-[var(--bd)]">
                  {(['mm', 'in'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        setUnitPref(u);
                        onToast?.(`尺寸单位已切换为 ${u === 'mm' ? '毫米 (mm)' : '英寸 (in)'}`);
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium cursor-pointer transition-colors ${
                        unitPref === u
                          ? 'bg-[var(--sf)] text-[var(--t1)] shadow-xs'
                          : 'text-[var(--t2)]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--t2)]">画布网格吸附</span>
                <input
                  type="checkbox"
                  checked={snapGrid}
                  onChange={(e) => {
                    setSnapGrid(e.target.checked);
                    onToast?.(e.target.checked ? '已开启画布吸附' : '已关闭画布吸附');
                  }}
                  className="accent-[var(--ac)] w-4 h-4 cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--t2)]">自动保存本地项目</span>
                <input
                  type="checkbox"
                  checked={autoSave}
                  onChange={(e) => {
                    setAutoSave(e.target.checked);
                    onToast?.(e.target.checked ? '已开启自动保存' : '已关闭自动保存');
                  }}
                  className="accent-[var(--ac)] w-4 h-4 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
