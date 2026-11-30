import React from 'react';
import { PlatformIconKey } from '../types/studio';

interface IconProps {
  size?: number;
  className?: string;
}

/** Precision geometric Longer Studio prism mark */
export const LongerLogoMark: React.FC<IconProps> = ({ size = 24, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className}>
    <rect width="28" height="28" rx="7" fill="currentColor" />
    <path
      d="M9 7.25V19.25C9 20.08 9.67 20.75 10.5 20.75H19.25"
      stroke="var(--ink)"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14.25 7.25L19.5 12.5L14.25 15.5"
      stroke="#60a5fa"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="19.5" cy="12.5" r="1.4" fill="#93c5fd" />
  </svg>
);

/** Illustrative Standard UV Vacuum Flatbed Platform (perspective table + ruler + vacuum holes) */
export const PlatformFlatbedIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className}>
    {/* Outer machine tray frame */}
    <rect x="3" y="4.5" width="22" height="16.5" rx="2.5" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="1.5" />
    {/* Bottom platen thickness lip */}
    <path d="M4.5 21V22.8C4.5 23.46 5.04 24 5.7 24H22.3C22.96 24 23.5 23.46 23.5 22.8V21" stroke="currentColor" strokeWidth="1.4" />
    {/* Top/Left precision millimeter ruler bar */}
    <path d="M3 8.2H25M7.2 4.5V21" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.45" />
    {/* Ruler ticks */}
    <path d="M10.5 6.4V8.2M14 6.4V8.2M17.5 6.4V8.2M21 6.4V8.2" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
    {/* Vacuum bed suction grid matrix */}
    <circle cx="10.8" cy="11.8" r="0.95" fill="currentColor" fillOpacity="0.65" />
    <circle cx="15.2" cy="11.8" r="0.95" fill="currentColor" fillOpacity="0.65" />
    <circle cx="19.6" cy="11.8" r="0.95" fill="currentColor" fillOpacity="0.65" />
    <circle cx="10.8" cy="16.2" r="0.95" fill="currentColor" fillOpacity="0.65" />
    <circle cx="15.2" cy="16.2" r="0.95" fill="currentColor" fillOpacity="0.65" />
    <circle cx="19.6" cy="16.2" r="0.95" fill="currentColor" fillOpacity="0.65" />
    {/* Origin crosshair corner */}
    <circle cx="5.1" cy="6.4" r="1" fill="currentColor" />
  </svg>
);

/** Illustrative Compact Mini Jig Platform (low narrow strip with side clamps & badge slot) */
export const PlatformMiniIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className}>
    {/* Recessed outer frame reference */}
    <rect x="3" y="4.5" width="22" height="19" rx="2.5" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2.5 2" strokeOpacity="0.35" />
    {/* Active compact mini tray */}
    <rect x="3.5" y="13.5" width="21" height="9" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.5" />
    {/* Side clamping rails */}
    <path d="M7.5 13.5V22.5M20.5 13.5V22.5" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.55" />
    {/* Centered small badge workpiece */}
    <rect x="10.5" y="15.8" width="7" height="4.4" rx="1" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.2" />
    {/* Clamp pins */}
    <circle cx="5.5" cy="18" r="0.9" fill="currentColor" />
    <circle cx="22.5" cy="18" r="0.9" fill="currentColor" />
  </svg>
);

/** Illustrative Rotary / Cylinder Platform (chuck jaws + horizontal tumbler + 360° axis arrow) */
export const PlatformRotaryIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className}>
    {/* Left rotary chuck headstock */}
    <rect x="2.8" y="9.5" width="3.8" height="11" rx="1.2" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.4" />
    {/* Cylinder / Tumbler body */}
    <ellipse cx="9.2" cy="15" rx="2.4" ry="5.2" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.4" />
    <path d="M9.2 9.8H21.2C22.55 9.8 23.6 12.13 23.6 15C23.6 17.87 22.55 20.2 21.2 20.2H9.2" stroke="currentColor" strokeWidth="1.5" />
    {/* Center green/accent axis line */}
    <path d="M10.5 15H22.2" stroke="#16a34a" strokeWidth="1.25" strokeDasharray="2.2 1.8" strokeLinecap="round" />
    {/* Rotation curved arrow above tumbler */}
    <path d="M12.5 6.4C14.2 4.6 17.6 4.6 19.4 6.4" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    <path d="M18.2 4.6L19.8 6.6L17.4 7.1" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    {/* Base rail */}
    <path d="M4.5 23H23.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.55" />
  </svg>
);

/** Illustrative Roll-to-Roll Platform (media cylinder spool + continuous sheet + dashed cut line) */
export const PlatformRollIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className}>
    {/* Top rolled media cylinder with left core */}
    <circle cx="6.8" cy="7.2" r="3.4" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.45" />
    <circle cx="6.8" cy="7.2" r="1.1" fill="currentColor" />
    <path d="M6.8 3.8H21.6C23.1 3.8 24.2 5.3 24.2 7.2V10.6H6.8" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
    {/* Unrolled media sheet descending */}
    <path d="M8.5 10.6V23.8H24.2V10.6" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
    {/* Dashed cut line */}
    <path d="M8.5 13.8H26" stroke="currentColor" strokeWidth="1.15" strokeDasharray="2.2 1.8" strokeOpacity="0.7" />
    {/* Sheet grid lines */}
    <path d="M13.7 13.8V23.8M19 13.8V23.8M8.5 18.8H24.2" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
    {/* Bottom feed indicator */}
    <path d="M15.2 21.3L16.4 22.5L17.6 21.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Illustrative DTG Garment Platen Platform (top collar tab + hatched clamp border + print grid) */
export const PlatformDtgIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className}>
    {/* Top collar / neck tab (signature DTG platen silhouette) */}
    <path d="M9.5 6.8V5.2L14 3.4L18.5 5.2V6.8" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M14 4.2V6.4" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
    {/* Outer platen frame */}
    <rect x="6" y="6.8" width="16" height="18" rx="1.6" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.45" />
    {/* Inner printable area */}
    <rect x="8.6" y="9.4" width="10.8" height="12.8" rx="0.8" fill="var(--sf)" stroke="currentColor" strokeWidth="1.15" />
    {/* Inner grid cross */}
    <path d="M14 9.4V22.2M8.6 15.8H19.4" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.4" />
  </svg>
);

/** Illustrative Laser Conveyor / Pass-Through Platform */
export const PlatformConveyorIcon: React.FC<IconProps> = ({ size = 22, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className}>
    <rect x="3" y="9" width="22" height="10" rx="5" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="8" cy="14" r="2" stroke="currentColor" strokeWidth="1.35" />
    <circle cx="14" cy="14" r="1.4" fill="currentColor" fillOpacity="0.55" />
    <circle cx="20" cy="14" r="2" stroke="currentColor" strokeWidth="1.35" />
    <path d="M9.5 5.5H18.5M16.2 3.4L18.5 5.5L16.2 7.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7.5 22.5H20.5" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2.2 2" strokeOpacity="0.5" />
  </svg>
);

/** Unified platform icon renderer */
export const PlatformIcon: React.FC<{ iconKey: PlatformIconKey; size?: number; className?: string }> = ({
  iconKey,
  size = 20,
  className = '',
}) => {
  switch (iconKey) {
    case 'mini':
      return <PlatformMiniIcon size={size} className={className} />;
    case 'rotary':
      return <PlatformRotaryIcon size={size} className={className} />;
    case 'roll':
      return <PlatformRollIcon size={size} className={className} />;
    case 'dtg':
      return <PlatformDtgIcon size={size} className={className} />;
    case 'conveyor':
      return <PlatformConveyorIcon size={size} className={className} />;
    default:
      return <PlatformFlatbedIcon size={size} className={className} />;
  }
};

/** Visual Scan Range: Full / Mid / Compact Bed */
export const ScanRangeIcon: React.FC<{ level: 0 | 1 | 2; size?: number }> = ({ level, size = 16 }) => {
  const fillTop = level === 0 ? 2.5 : level === 1 ? 8 : 11.5;
  const fillH = 15.5 - fillTop;
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <rect x="2.5" y="2.5" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.45" />
      <rect
        x="2.5"
        y={fillTop}
        width="13"
        height={fillH}
        rx="1.5"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <line x1="2.5" y1={fillTop} x2="15.5" y2={fillTop} stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
};

/** 6 Architectural Object Alignment Icons */
export const AlignIcon: React.FC<{
  dir: 'left' | 'centerH' | 'right' | 'top' | 'centerV' | 'bottom';
  size?: number;
}> = ({ dir, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    {dir === 'left' && (
      <>
        <path d="M2.5 2V14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="5" y="3.5" width="8.5" height="3.2" rx="1" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
        <rect x="5" y="9.3" width="5.5" height="3.2" rx="1" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
      </>
    )}
    {dir === 'centerH' && (
      <>
        <path d="M8 2V14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.55" />
        <rect x="3" y="3.5" width="10" height="3.2" rx="1" fill="var(--sf)" stroke="currentColor" strokeWidth="1.3" />
        <rect x="4.8" y="9.3" width="6.4" height="3.2" rx="1" fill="var(--sf)" stroke="currentColor" strokeWidth="1.3" />
      </>
    )}
    {dir === 'right' && (
      <>
        <path d="M13.5 2V14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="2.5" y="3.5" width="8.5" height="3.2" rx="1" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
        <rect x="5.5" y="9.3" width="5.5" height="3.2" rx="1" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
      </>
    )}
    {dir === 'top' && (
      <>
        <path d="M2 2.5H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="3.5" y="5" width="3.2" height="8.5" rx="1" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
        <rect x="9.3" y="5" width="3.2" height="5.5" rx="1" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
      </>
    )}
    {dir === 'centerV' && (
      <>
        <path d="M2 8H14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.55" />
        <rect x="3.5" y="3" width="3.2" height="10" rx="1" fill="var(--sf)" stroke="currentColor" strokeWidth="1.3" />
        <rect x="9.3" y="4.8" width="3.2" height="6.4" rx="1" fill="var(--sf)" stroke="currentColor" strokeWidth="1.3" />
      </>
    )}
    {dir === 'bottom' && (
      <>
        <path d="M2 13.5H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="3.5" y="2.5" width="3.2" height="8.5" rx="1" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
        <rect x="9.3" y="5.5" width="3.2" height="5.5" rx="1" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" />
      </>
    )}
  </svg>
);

/** Bespoke UV Printhead Emblem */
export const UvPrinterIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" className={className}>
    <rect x="3" y="2.5" width="12" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.5" />
    <path d="M6.2 9.5V12.5H11.8V9.5" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M6.8 14.2L5.5 16M9 14.2V16.2M11.2 14.2L12.5 16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="12.5" cy="6" r="1" fill="currentColor" />
  </svg>
);

/** Bespoke Laser Module Emblem */
export const LaserModuleIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" className={className}>
    <path d="M6 2.5H12L11 8.5H7L6 2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M9 8.5V14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M6.2 14.5H11.8M7.3 12.2L10.7 15.8M10.7 12.2L7.3 15.8" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
  </svg>
);

/** Craft Flow Stepper Emblem */
export const CraftFlowIcon: React.FC<IconProps> = ({ size = 18, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className}>
    <circle cx="5.2" cy="5" r="2.2" stroke="currentColor" strokeWidth="1.6" />
    <circle cx="5.2" cy="15" r="2.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M5.2 7.2V12.8" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 1.8" />
    <path d="M9.5 5H16.5M9.5 10H15M9.5 15H16.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Tactile Braille Matrix Icon */
export const BrailleIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className}>
    <circle cx="4.5" cy="3.5" r="1.4" fill="currentColor" />
    <circle cx="4.5" cy="8" r="1.4" fill="currentColor" />
    <circle cx="4.5" cy="12.5" r="1.1" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="11.5" cy="3.5" r="1.1" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="11.5" cy="8" r="1.4" fill="currentColor" />
    <circle cx="11.5" cy="12.5" r="1.4" fill="currentColor" />
  </svg>
);

/** Lenticular Ribs Icon */
export const LenticularIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" fill="none" className={className}>
    <rect x="2.5" y="3.5" width="13" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5.8 3.5V14.5M9 3.5V14.5M12.2 3.5V14.5" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.7" />
  </svg>
);
