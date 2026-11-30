import React, { useEffect, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface SplitCompareFrameProps {
  active: boolean;
  original: React.ReactNode;
  effect: React.ReactNode;
  leftLabel?: string;
  rightLabel?: string;
  className?: string;
  resetKey?: string | number;
}

/**
 * Reusable draggable vertical split-line comparison wrapper.
 * Left side always renders the pure, unfiltered original artwork.
 * Right side renders the live edited / craft effect layer.
 */
export const SplitCompareFrame: React.FC<SplitCompareFrameProps> = ({
  active,
  original,
  effect,
  leftLabel = '原图',
  rightLabel = '效果层',
  className = '',
  resetKey,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(50);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (active) setPct(50);
  }, [active, resetKey]);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPct(Math.max(4, Math.min(96, next)));
  };

  if (!active) {
    return <div className={`relative ${className}`}>{effect}</div>;
  }

  return (
    <div ref={containerRef} className={`relative select-none ${className}`}>
      {/* Right layer (Effect) defines natural layout box and is clipped to the right side */}
      <div
        className="w-full h-full"
        style={{ clipPath: `inset(0 0 0 ${pct.toFixed(3)}%)` }}
      >
        {effect}
      </div>

      {/* Left layer (Raw Original) overlaid identically and clipped to the left side */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ clipPath: `inset(0 ${(100 - pct).toFixed(3)}% 0 0)` }}
      >
        {original}
      </div>

      {/* Draggable vertical split rail + center handle */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          e.stopPropagation();
          updateFromClientX(e.clientX);
        }}
        onPointerUp={(e) => {
          if (!dragging) return;
          e.stopPropagation();
          setDragging(false);
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onPointerCancel={() => setDragging(false)}
        style={{ left: `${pct}%`, transform: 'translateX(-50%)' }}
        className="absolute inset-y-0 z-30 w-8 cursor-ew-resize flex items-center justify-center touch-none group"
      >
        <div
          className={`h-full w-[2px] shadow-[0_0_8px_rgba(0,0,0,0.55)] transition-colors ${
            dragging ? 'bg-[var(--ac)]' : 'bg-white group-hover:bg-[var(--ac)]'
          }`}
        />
        <div
          className={`absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-full border shadow-lg flex items-center justify-center transition-transform ${
            dragging
              ? 'bg-[var(--ac)] border-white text-white scale-110'
              : 'bg-white border-slate-200 text-slate-800 group-hover:scale-105 group-hover:border-[var(--ac)] group-hover:text-[var(--ac)]'
          }`}
        >
          <MoveHorizontal size={14} strokeWidth={2.2} />
        </div>
      </div>
    </div>
  );
};
