import React, { useEffect, useRef, useState } from 'react';
import { EffectLayer, ImageOps } from '../types/studio';
import { loadImage, renderArtworkToCanvas, RenderOptions } from '../utils/imageProcessor';

interface ProcessedArtworkProps {
  im: ImageOps;
  layers: EffectLayer[];
  options?: RenderOptions;
  className?: string;
  style?: React.CSSProperties;
  onPointerDown?: React.PointerEventHandler<HTMLCanvasElement>;
  onPointerMove?: React.PointerEventHandler<HTMLCanvasElement>;
  onPointerUp?: React.PointerEventHandler<HTMLCanvasElement>;
  onPointerLeave?: React.PointerEventHandler<HTMLCanvasElement>;
  canvasRefExternal?: React.RefObject<HTMLCanvasElement | null>;
}

export const ProcessedArtwork: React.FC<ProcessedArtworkProps> = ({
  im,
  layers,
  options,
  className = '',
  style,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerLeave,
  canvasRefExternal,
}) => {
  const internalRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = canvasRefExternal ?? internalRef;
  const [paintedSrc, setPaintedSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!im.src) return;
    loadImage(im.src)
      .then((img) => {
        if (cancelled || !canvasRef.current) return;
        renderArtworkToCanvas(img, canvasRef.current, im, layers, options);
        setPaintedSrc(im.src);
      })
      .catch(() => {
        if (!cancelled) setPaintedSrc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [
    im,
    layers,
    options?.maxDim,
    options?.raw,
    options?.ghostCutout,
    options?.forceLineart,
    options?.showEffectOverlay,
    options?.activeLayerId,
    options?.hoverPreview?.nx,
    options?.hoverPreview?.ny,
    options?.hoverPreview?.tolerance,
    options?.hoverPreview?.contiguous,
    options?.hoverPreview?.color,
    options?.simulateEffects,
    options?.uvBlacklight,
    options?.darkroomMode,
    options?.tiltAngle,
    canvasRef,
  ]);

  const showFallbackImg = !!im.src && paintedSrc !== im.src;

  return (
    <>
      {showFallbackImg && (
        <img
          src={im.src}
          alt=""
          draggable={false}
          className={`absolute inset-0 pointer-events-none ${className}`}
        />
      )}
      <canvas
        ref={canvasRef}
        className={`relative ${className}`}
        style={style}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerLeave}
      />
    </>
  );
};

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel?: string;
}> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ac)] ${
      checked ? 'bg-[var(--ac)]' : 'bg-[var(--bd2)]'
    }`}
  >
    <span
      className={`inline-block h-[14px] w-[14px] rounded-full bg-white shadow-xs transition-transform duration-150 ${
        checked ? 'translate-x-[16px]' : 'translate-x-[2px]'
      }`}
    />
  </button>
);
