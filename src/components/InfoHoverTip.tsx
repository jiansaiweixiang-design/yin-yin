import React, { useEffect, useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface InfoHoverTipProps {
  title?: string;
  content: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  iconSize?: number;
  className?: string;
  label?: string;
}

/**
 * Unified hover-only explanation button:
 * - Hover opens a clean viewport-clamped popover.
 * - Mouse leave, click, scroll, blur, or page change immediately closes it.
 */
export const InfoHoverTip: React.FC<InfoHoverTipProps> = ({
  title,
  content,
  side = 'top',
  iconSize = 13,
  className = '',
  label,
}) => {
  const [pos, setPos] = useState<{ left: number; top: number; placement: 'top' | 'bottom' | 'left' | 'right' } | null>(
    null
  );

  useEffect(() => {
    if (!pos) return;
    const dismiss = () => setPos(null);
    window.addEventListener('pointerdown', dismiss, true);
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('wheel', dismiss, true);
    window.addEventListener('keydown', dismiss, true);
    window.addEventListener('blur', dismiss);
    document.addEventListener('visibilitychange', dismiss);
    return () => {
      window.removeEventListener('pointerdown', dismiss, true);
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('wheel', dismiss, true);
      window.removeEventListener('keydown', dismiss, true);
      window.removeEventListener('blur', dismiss);
      document.removeEventListener('visibilitychange', dismiss);
    };
  }, [pos]);

  const handleEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let placement = side;

    if (placement === 'top' && r.top < 120) placement = 'bottom';
    if (placement === 'bottom' && vh - r.bottom < 120) placement = 'top';
    if (placement === 'right' && vw - r.right < 270) placement = 'left';
    if (placement === 'left' && r.left < 270) placement = 'right';

    if (placement === 'left') {
      setPos({
        left: Math.max(12, r.left - 10),
        top: Math.max(24, Math.min(vh - 24, r.top + r.height / 2)),
        placement,
      });
    } else if (placement === 'right') {
      setPos({
        left: Math.min(vw - 12, r.right + 10),
        top: Math.max(24, Math.min(vh - 24, r.top + r.height / 2)),
        placement,
      });
    } else if (placement === 'bottom') {
      setPos({
        left: Math.max(140, Math.min(vw - 140, r.left + r.width / 2)),
        top: r.bottom + 8,
        placement,
      });
    } else {
      setPos({
        left: Math.max(140, Math.min(vw - 140, r.left + r.width / 2)),
        top: r.top - 8,
        placement: 'top',
      });
    }
  };

  const handleLeave = () => {
    setPos(null);
  };

  const transformStyle =
    pos?.placement === 'top'
      ? 'translate(-50%, -100%)'
      : pos?.placement === 'bottom'
      ? 'translate(-50%, 0)'
      : pos?.placement === 'left'
      ? 'translate(-100%, -50%)'
      : 'translate(0, -50%)';

  return (
    <span className={`inline-flex items-center ${className}`}>
      <button
        type="button"
        aria-label={label || title || '查看说明'}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={(e) => handleEnter(e as unknown as React.MouseEvent<HTMLButtonElement>)}
        onBlur={handleLeave}
        onClick={(e) => {
          e.stopPropagation();
          setPos(null);
        }}
        className="w-4.5 h-4.5 rounded-full inline-flex items-center justify-center text-[var(--t3)] hover:text-[var(--t1)] hover:bg-[var(--hv)] transition-colors cursor-help shrink-0"
      >
        <HelpCircle size={iconSize} strokeWidth={1.9} />
      </button>

      {pos && (
        <div
          role="tooltip"
          style={{
            position: 'fixed',
            left: pos.left,
            top: pos.top,
            transform: transformStyle,
            zIndex: 120,
          }}
          className="pointer-events-none w-max max-w-[260px] rounded-xl border border-white/12 bg-[#161922] text-white/95 shadow-2xl px-3 py-2.5 text-[11.5px] leading-relaxed"
        >
          {title && (
            <div className="font-semibold text-white text-[12px] mb-1 leading-snug">{title}</div>
          )}
          <div className="text-white/85">{content}</div>
        </div>
      )}
    </span>
  );
};
