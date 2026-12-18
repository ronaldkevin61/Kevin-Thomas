import React from 'react';
import { PortalShapeCategory } from '../types';

export interface WebsiteShapePreset {
  id: string;
  name: string;
  category: PortalShapeCategory;
  defaultPosition: 'TOP' | 'BOTTOM' | 'BACKGROUND';
  animated?: boolean;
  /** Optional clip-path when used as an Image Shape Mask */
  imageClipPath?: string;
}

export const SHAPE_CATEGORIES: Array<{
  id: PortalShapeCategory;
  label: string;
}> = [
  { id: 'CONNECTIONS', label: 'Connections' },
  { id: 'CONTAINERS', label: 'Containers' },
  { id: 'ANIMATED_CONTAINERS', label: 'Animated' },
  { id: 'BOLD', label: 'Bold' },
  { id: 'ANGULAR', label: 'Angular' },
  { id: 'BLOBS', label: 'Blobs' },
  { id: 'GEOMETRIC', label: 'Geometric' },
  { id: 'AERIAL', label: 'Aerial' },
  { id: 'GRIDS', label: 'Grids' },
  { id: 'LINES', label: 'Lines' },
];

export const WEBSITE_SHAPE_PRESETS: WebsiteShapePreset[] = [
  // 1. CONNECTIONS
  { id: 'conn-fellowship-nodes', name: 'Fellowship Nodes', category: 'CONNECTIONS', defaultPosition: 'BACKGROUND' },
  { id: 'conn-linked-arches', name: 'Linked Arches', category: 'CONNECTIONS', defaultPosition: 'BOTTOM' },
  { id: 'conn-bridge-ribbons', name: 'Bridge Ribbons', category: 'CONNECTIONS', defaultPosition: 'BACKGROUND' },
  { id: 'conn-community-arcs', name: 'Community Arcs', category: 'CONNECTIONS', defaultPosition: 'TOP' },

  // 2. CONTAINERS
  { id: 'cont-sanctuary-arch', name: 'Sanctuary Arch', category: 'CONTAINERS', defaultPosition: 'BACKGROUND', imageClipPath: 'inset(0 round 48% 48% 12px 12px)' },
  { id: 'cont-notched-card', name: 'Notched Panel', category: 'CONTAINERS', defaultPosition: 'BACKGROUND', imageClipPath: 'polygon(0 20px, 20px 0, 100% 0, 100% calc(100% - 20px), calc(100% - 20px) 100%, 0 100%)' },
  { id: 'cont-double-frame', name: 'Double Frame', category: 'CONTAINERS', defaultPosition: 'BACKGROUND' },
  { id: 'cont-split-capsule', name: 'Split Capsule', category: 'CONTAINERS', defaultPosition: 'BACKGROUND', imageClipPath: 'inset(0 round 999px)' },

  // 3. ANIMATED CONTAINERS (Modern 3D-feel, Liquid Glass & Sanctuary Motion)
  { id: 'anim-breathing-halo', name: 'Breathing Halo', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-3d-glass-prism', name: '3D Glass Prism', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-depth-parallax-orbs', name: 'Depth Parallax Orbs', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-perspective-grid', name: '3D Perspective Grid', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BOTTOM', animated: true },
  { id: 'anim-drifting-wave', name: 'Drifting Sanctuary Wave', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BOTTOM', animated: true },
  { id: 'anim-orbiting-ring', name: 'Orbiting Fellowship Ring', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-shimmer-arch', name: 'Floating Arch Glow', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-flowing-ribbon', name: 'Flowing Ribbon Pulse', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-aurora-mesh', name: 'Aurora Mesh Drift', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-liquid-halo', name: 'Liquid Glass Halo', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-kinetic-ribbons', name: 'Kinetic Ribbon Flow', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-luminous-grid', name: 'Luminous Grid Pulse', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-prism-lattice', name: 'Floating Prism Lattice', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },
  { id: 'anim-cathedral-beams', name: 'Cathedral Light Beams', category: 'ANIMATED_CONTAINERS', defaultPosition: 'TOP', animated: true },
  { id: 'anim-fluid-morph', name: 'Fluid Morph Blob', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true, imageClipPath: 'ellipse(46% 44% at 50% 50%)' },
  { id: 'anim-concentric-ripples', name: 'Concentric Wave Rings', category: 'ANIMATED_CONTAINERS', defaultPosition: 'BACKGROUND', animated: true },

  // 4. BOLD
  { id: 'bold-horizon-crest', name: 'Horizon Crest', category: 'BOLD', defaultPosition: 'BOTTOM' },
  { id: 'bold-sweeping-swoosh', name: 'Sweeping Swoosh', category: 'BOLD', defaultPosition: 'BOTTOM' },
  { id: 'bold-monument-cut', name: 'Monument Block', category: 'BOLD', defaultPosition: 'BACKGROUND' },
  { id: 'bold-heavy-curve', name: 'Deep Arch Swell', category: 'BOLD', defaultPosition: 'BOTTOM' },

  // 5. ANGULAR
  { id: 'ang-chevron-peak', name: 'Chevron Peak', category: 'ANGULAR', defaultPosition: 'BOTTOM', imageClipPath: 'polygon(50% 0%, 100% 18%, 100% 100%, 0% 100%, 0% 18%)' },
  { id: 'ang-twin-peaks', name: 'Twin Peaks', category: 'ANGULAR', defaultPosition: 'BOTTOM' },
  { id: 'ang-stepped-prism', name: 'Stepped Prism', category: 'ANGULAR', defaultPosition: 'BOTTOM' },
  { id: 'ang-diagonal-split', name: 'Diagonal Fold', category: 'ANGULAR', defaultPosition: 'BOTTOM', imageClipPath: 'polygon(0 0, 100% 8%, 100% 100%, 0 92%)' },

  // 6. BLOBS (Organic sanctuary shapes & image masks)
  { id: 'blob-organic-duo', name: 'Organic Duo', category: 'BLOBS', defaultPosition: 'BACKGROUND', imageClipPath: 'ellipse(48% 46% at 50% 50%)' },
  { id: 'blob-soft-wave', name: 'Fluid Wave', category: 'BLOBS', defaultPosition: 'BOTTOM' },
  { id: 'blob-pebble-splash', name: 'Pebble Splash', category: 'BLOBS', defaultPosition: 'BACKGROUND', imageClipPath: 'polygon(14% 4%, 86% 8%, 97% 46%, 84% 94%, 18% 96%, 3% 52%)' },
  { id: 'blob-corner-bloom', name: 'Corner Bloom', category: 'BLOBS', defaultPosition: 'BACKGROUND' },

  // 7. GEOMETRIC
  { id: 'geo-sacred-rings', name: 'Concentric Rings', category: 'GEOMETRIC', defaultPosition: 'BACKGROUND' },
  { id: 'geo-arch-colonade', name: 'Arch Colonnade', category: 'GEOMETRIC', defaultPosition: 'BACKGROUND' },
  { id: 'geo-diamond-lattice', name: 'Diamond Lattice', category: 'GEOMETRIC', defaultPosition: 'BACKGROUND', imageClipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' },
  { id: 'geo-overlap-circles', name: 'Overlapping Circles', category: 'GEOMETRIC', defaultPosition: 'BACKGROUND' },

  // 8. AERIAL
  { id: 'aer-layered-hills', name: 'Layered Hills', category: 'AERIAL', defaultPosition: 'BOTTOM' },
  { id: 'aer-cloud-horizon', name: 'Cloud Horizon', category: 'AERIAL', defaultPosition: 'BOTTOM' },
  { id: 'aer-ascending-arc', name: 'Ascending Sky', category: 'AERIAL', defaultPosition: 'TOP' },
  { id: 'aer-misty-ridges', name: 'Misty Ridges', category: 'AERIAL', defaultPosition: 'BOTTOM' },

  // 9. GRIDS
  { id: 'grid-dot-matrix', name: 'Dot Matrix', category: 'GRIDS', defaultPosition: 'BACKGROUND' },
  { id: 'grid-blueprint', name: 'Architectural Grid', category: 'GRIDS', defaultPosition: 'BACKGROUND' },
  { id: 'grid-cross-hatch', name: 'Cross-Hatch Weave', category: 'GRIDS', defaultPosition: 'BACKGROUND' },
  { id: 'grid-isometric', name: 'Isometric Lattice', category: 'GRIDS', defaultPosition: 'BACKGROUND' },

  // 10. LINES
  { id: 'line-flowing-waves', name: 'Flowing Wave Lines', category: 'LINES', defaultPosition: 'BACKGROUND' },
  { id: 'line-topographic', name: 'Topographic Contours', category: 'LINES', defaultPosition: 'BACKGROUND' },
  { id: 'line-double-rails', name: 'Double Hairline Rails', category: 'LINES', defaultPosition: 'BACKGROUND' },
  { id: 'line-sunburst-rays', name: 'Sanctuary Rays', category: 'LINES', defaultPosition: 'BACKGROUND' },
];

export function getShapePresetById(id?: string): WebsiteShapePreset | undefined {
  if (!id) return undefined;
  return WEBSITE_SHAPE_PRESETS.find(p => p.id === id);
}

/** Resolve legacy shapeType ('WAVE' | 'BLOB' | 'ARCH' | 'DIAGONAL') to preset ID */
export function resolveEffectiveShapePresetId(
  shapePresetId?: string,
  legacyShapeType?: 'NONE' | 'WAVE' | 'BLOB' | 'ARCH' | 'DIAGONAL'
): string | null {
  if (shapePresetId && shapePresetId !== 'NONE') return shapePresetId;
  if (!legacyShapeType || legacyShapeType === 'NONE') return null;
  if (legacyShapeType === 'WAVE') return 'blob-soft-wave';
  if (legacyShapeType === 'BLOB') return 'blob-organic-duo';
  if (legacyShapeType === 'ARCH') return 'bold-heavy-curve';
  if (legacyShapeType === 'DIAGONAL') return 'ang-diagonal-split';
  return null;
}

export function getImageShapeClipStyle(
  presetId?: string,
  fallbackShape?: 'RECT' | 'ROUNDED' | 'CIRCLE' | 'OVAL' | 'FRAMED'
): React.CSSProperties {
  const preset = getShapePresetById(presetId);
  if (preset?.imageClipPath) {
    return { clipPath: preset.imageClipPath };
  }
  switch (fallbackShape) {
    case 'CIRCLE':
      return { borderRadius: '9999px', aspectRatio: '1 / 1' };
    case 'OVAL':
      return { borderRadius: '50% / 42%' };
    case 'RECT':
      return { borderRadius: '0px' };
    case 'FRAMED':
      return { borderRadius: '18px', border: '6px solid rgba(255,255,255,0.85)', boxShadow: '0 14px 30px rgba(15,23,42,0.16)' };
    default:
      return { borderRadius: '18px' };
  }
}

function renderShapeSvgContent(
  presetId: string,
  primary: string,
  secondary: string,
  motionClass: (cls: string) => string
): React.ReactNode {
  switch (presetId) {
    // CONNECTIONS
    case 'conn-fellowship-nodes':
      return (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="none" className="w-full h-full">
          <g stroke={primary} strokeWidth="2" fill="none" opacity="0.55">
            <path d="M80,90 C280,180 420,40 620,160 C820,280 960,110 1120,190" />
            <path d="M120,320 C340,210 540,360 760,210 C940,90 1050,270 1150,260" stroke={secondary} />
            <line x1="280" y1="145" x2="340" y2="255" strokeDasharray="5 5" />
            <line x1="620" y1="160" x2="760" y2="210" strokeDasharray="5 5" />
          </g>
          <g fill={primary}>
            <circle cx="80" cy="90" r="8" />
            <circle cx="620" cy="160" r="10" fill={secondary} />
            <circle cx="1120" cy="190" r="8" />
            <circle cx="340" cy="255" r="7" />
            <circle cx="760" cy="210" r="9" fill={secondary} />
          </g>
        </svg>
      );
    case 'conn-linked-arches':
      return (
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full h-full">
          <path fill={secondary} opacity="0.45" d="M0,120 Q180,25 360,120 Q540,25 720,120 Q900,25 1080,120 Q1260,25 1440,120 Z" />
          <path fill={primary} d="M0,120 Q240,55 480,120 Q720,55 960,120 Q1200,55 1440,120 Z" />
        </svg>
      );
    case 'conn-bridge-ribbons':
      return (
        <svg viewBox="0 0 1200 400" preserveAspectRatio="none" className="w-full h-full">
          <path d="M-40,120 Q300,10 600,200 T1240,140" fill="none" stroke={primary} strokeWidth="28" opacity="0.22" />
          <path d="M-40,290 Q340,390 650,190 T1240,260" fill="none" stroke={secondary} strokeWidth="18" opacity="0.32" />
        </svg>
      );
    case 'conn-community-arcs':
      return (
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full h-full">
          <path fill={primary} d="M0,0 L1440,0 L1440,64 C1180,12 940,108 720,56 C500,4 260,104 0,48 Z" />
        </svg>
      );

    // CONTAINERS
    case 'cont-sanctuary-arch':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="none" className="w-full h-full">
          <path
            d="M110,480 L110,230 C110,85 330,24 600,24 C870,24 1090,85 1090,230 L1090,480 Z"
            fill={primary}
            opacity="0.16"
            stroke={secondary}
            strokeWidth="2.5"
          />
          <path
            d="M150,480 L150,245 C150,118 350,62 600,62 C850,62 1050,118 1050,245 L1050,480"
            fill="none"
            stroke={primary}
            strokeWidth="1.5"
            opacity="0.45"
          />
        </svg>
      );
    case 'cont-notched-card':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="none" className="w-full h-full">
          <polygon
            points="48,20 1152,20 1180,48 1180,392 1152,420 48,420 20,392 20,48"
            fill={primary}
            opacity="0.12"
            stroke={primary}
            strokeWidth="2"
          />
        </svg>
      );
    case 'cont-double-frame':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="none" className="w-full h-full">
          <rect x="22" y="20" width="1156" height="400" rx="22" fill="none" stroke={primary} strokeWidth="2" opacity="0.45" />
          <rect x="38" y="36" width="1124" height="368" rx="14" fill={secondary} fillOpacity="0.1" stroke={secondary} strokeWidth="1.2" opacity="0.55" />
        </svg>
      );
    case 'cont-split-capsule':
      return (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="none" className="w-full h-full">
          <rect x="40" y="40" width="540" height="340" rx="170" fill={primary} opacity="0.14" />
          <rect x="620" y="40" width="540" height="340" rx="170" fill={secondary} opacity="0.16" />
        </svg>
      );

    // ANIMATED CONTAINERS
    case 'anim-breathing-halo':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <radialGradient id="wb-halo-g1" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={primary} stopOpacity="0.42" />
              <stop offset="65%" stopColor={secondary} stopOpacity="0.14" />
              <stop offset="100%" stopColor={primary} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="wb-halo-g2" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={secondary} stopOpacity="0.38" />
              <stop offset="100%" stopColor={secondary} stopOpacity="0" />
            </radialGradient>
          </defs>
          <g className={motionClass('wb-anim-halo')}>
            <circle cx="600" cy="250" r="245" fill="url(#wb-halo-g1)" />
            <ellipse cx="260" cy="145" rx="210" ry="145" fill="url(#wb-halo-g2)" />
            <ellipse cx="940" cy="355" rx="235" ry="155" fill="url(#wb-halo-g1)" />
          </g>
          <circle cx="600" cy="250" r="190" fill="none" stroke={primary} strokeWidth="1.6" strokeDasharray="8 10" opacity="0.45" className={motionClass('wb-anim-orbit')} />
          <circle cx="600" cy="250" r="132" fill="none" stroke={secondary} strokeWidth="1.2" opacity="0.35" className={motionClass('wb-anim-halo')} />
        </svg>
      );
    case 'anim-3d-glass-prism':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <linearGradient id="wb-3d-prism-a" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={primary} stopOpacity="0.34" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.18" />
              <stop offset="100%" stopColor={secondary} stopOpacity="0.28" />
            </linearGradient>
            <linearGradient id="wb-3d-prism-b" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={secondary} stopOpacity="0.32" />
              <stop offset="100%" stopColor={primary} stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <g className={motionClass('wb-anim-3d-tilt')}>
            <polygon points="240,70 400,150 350,320 155,260" fill="url(#wb-3d-prism-a)" stroke={primary} strokeWidth="1.4" strokeOpacity="0.45" />
            <polygon points="240,70 400,150 280,195" fill="#FFFFFF" opacity="0.22" />
            <polygon points="880,90 1085,180 1015,385 820,315" fill="url(#wb-3d-prism-b)" stroke={secondary} strokeWidth="1.5" strokeOpacity="0.5" />
            <polygon points="880,90 1085,180 940,225" fill="#FFFFFF" opacity="0.18" />
            <polygon points="560,120 700,205 630,360 490,275" fill="none" stroke={primary} strokeWidth="1.2" opacity="0.32" />
          </g>
        </svg>
      );
    case 'anim-depth-parallax-orbs':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <radialGradient id="wb-orb-1" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
              <stop offset="35%" stopColor={primary} stopOpacity="0.35" />
              <stop offset="100%" stopColor={primary} stopOpacity="0.04" />
            </radialGradient>
            <radialGradient id="wb-orb-2" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
              <stop offset="40%" stopColor={secondary} stopOpacity="0.36" />
              <stop offset="100%" stopColor={secondary} stopOpacity="0.04" />
            </radialGradient>
          </defs>
          <g className={motionClass('wb-anim-depth-orb')}>
            <circle cx="210" cy="170" r="128" fill="url(#wb-orb-1)" stroke={primary} strokeOpacity="0.22" strokeWidth="1.2" />
            <circle cx="965" cy="310" r="158" fill="url(#wb-orb-2)" stroke={secondary} strokeOpacity="0.25" strokeWidth="1.2" />
          </g>
          <g className={motionClass('wb-anim-float')}>
            <circle cx="640" cy="120" r="64" fill="url(#wb-orb-2)" opacity="0.85" />
            <circle cx="445" cy="390" r="46" fill="url(#wb-orb-1)" opacity="0.8" />
          </g>
        </svg>
      );
    case 'anim-perspective-grid':
      return (
        <svg viewBox="0 0 1440 220" preserveAspectRatio="none" className="w-full h-full">
          <g className={motionClass('wb-anim-grid')} stroke={primary} strokeWidth="1.2" opacity="0.38">
            <line x1="0" y1="30" x2="1440" y2="30" />
            <line x1="0" y1="62" x2="1440" y2="62" />
            <line x1="0" y1="104" x2="1440" y2="104" />
            <line x1="0" y1="158" x2="1440" y2="158" />
            <line x1="0" y1="216" x2="1440" y2="216" />
            {[-400, -180, 40, 260, 480, 720, 960, 1180, 1400, 1620, 1840].map((xBottom, idx) => (
              <line
                key={idx}
                x1={720 + (xBottom - 720) * 0.25}
                y1="26"
                x2={xBottom}
                y2="220"
                stroke={idx % 2 === 0 ? primary : secondary}
              />
            ))}
          </g>
        </svg>
      );
    case 'anim-drifting-wave':
      return (
        <svg viewBox="0 0 1440 140" preserveAspectRatio="none" className="w-full h-full">
          <path
            className={motionClass('wb-anim-wave')}
            fill={secondary}
            opacity="0.4"
            d="M0,70 C240,12 480,126 720,64 C960,2 1200,118 1440,56 L1440,140 L0,140 Z"
          />
          <path
            className={motionClass('wb-anim-ribbon')}
            fill={primary}
            d="M0,92 C280,44 520,132 820,76 C1080,28 1280,104 1440,78 L1440,140 L0,140 Z"
          />
        </svg>
      );
    case 'anim-orbiting-ring':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <g className={motionClass('wb-anim-orbit')}>
            <circle cx="600" cy="250" r="210" fill="none" stroke={primary} strokeWidth="1.5" opacity="0.35" />
            <circle cx="600" cy="40" r="9" fill={primary} opacity="0.7" />
            <circle cx="810" cy="250" r="7" fill={secondary} opacity="0.8" />
          </g>
          <circle cx="600" cy="250" r="145" fill="none" stroke={secondary} strokeWidth="1.5" strokeDasharray="6 8" opacity="0.4" />
        </svg>
      );
    case 'anim-shimmer-arch':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="none" className="w-full h-full">
          <g className={motionClass('wb-anim-float')}>
            <path d="M180,490 L180,220 C180,90 368,36 600,36 C832,36 1020,90 1020,220 L1020,490 Z" fill={primary} opacity="0.16" />
            <path d="M240,490 L240,240 C240,128 400,76 600,76 C800,76 960,128 960,240 L960,490" fill="none" stroke={secondary} strokeWidth="2.5" opacity="0.55" />
          </g>
        </svg>
      );
    case 'anim-flowing-ribbon':
      return (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="none" className="w-full h-full">
          <g className={motionClass('wb-anim-ribbon')}>
            <path d="M-40,260 C220,120 460,360 720,180 C940,30 1080,220 1240,140" fill="none" stroke={primary} strokeWidth="36" opacity="0.18" />
            <path d="M-40,310 C260,180 500,390 780,220 C980,95 1100,260 1240,195" fill="none" stroke={secondary} strokeWidth="18" opacity="0.28" />
          </g>
        </svg>
      );
    case 'anim-aurora-mesh':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <g className={motionClass('wb-anim-aurora')}>
            <ellipse cx="280" cy="180" rx="340" ry="180" fill={primary} opacity="0.24" />
            <ellipse cx="860" cy="310" rx="360" ry="190" fill={secondary} opacity="0.24" />
            <ellipse cx="620" cy="110" rx="260" ry="130" fill={primary} opacity="0.15" />
          </g>
        </svg>
      );
    case 'anim-liquid-halo':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <g className={motionClass('wb-anim-liquid')}>
            <path
              d="M240,160 C350,60 580,50 760,140 C940,230 980,380 800,430 C620,480 340,440 210,340 C120,270 150,230 240,160 Z"
              fill={primary}
              opacity="0.18"
              stroke={secondary}
              strokeWidth="2"
            />
            <circle cx="600" cy="250" r="150" fill={secondary} opacity="0.14" />
          </g>
        </svg>
      );
    case 'anim-kinetic-ribbons':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="none" className="w-full h-full">
          <g className={motionClass('wb-anim-wave')}>
            <path d="M-60,140 Q280,20 600,190 T1260,120" fill="none" stroke={primary} strokeWidth="22" opacity="0.22" strokeLinecap="round" />
            <path d="M-60,260 Q320,390 640,210 T1260,280" fill="none" stroke={secondary} strokeWidth="14" opacity="0.3" strokeLinecap="round" />
            <path d="M-60,340 Q360,260 720,340 T1260,320" fill="none" stroke={primary} strokeWidth="6" opacity="0.36" strokeDasharray="14 10" />
          </g>
        </svg>
      );
    case 'anim-luminous-grid':
      return (
        <svg viewBox="0 0 1200 460" preserveAspectRatio="none" className="w-full h-full">
          <g className={motionClass('wb-anim-grid')} stroke={primary} strokeWidth="1.2" opacity="0.28">
            {[80, 160, 240, 320, 400].map(y => (
              <line key={`hy-${y}`} x1="0" y1={y} x2="1200" y2={y} />
            ))}
            {[150, 300, 450, 600, 750, 900, 1050].map(x => (
              <line key={`vx-${x}`} x1={x} y1="0" x2={x} y2="460" />
            ))}
            <circle cx="300" cy="160" r="6" fill={secondary} />
            <circle cx="750" cy="240" r="8" fill={primary} />
            <circle cx="900" cy="320" r="6" fill={secondary} />
          </g>
        </svg>
      );
    case 'anim-prism-lattice':
      return (
        <svg viewBox="0 0 1200 480" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <g className={motionClass('wb-anim-prism')}>
            <polygon points="220,70 370,180 220,290 70,180" fill={primary} opacity="0.16" stroke={primary} strokeWidth="1.5" />
            <polygon points="940,140 1110,270 940,400 770,270" fill={secondary} opacity="0.18" stroke={secondary} strokeWidth="1.5" />
            <polygon points="600,110 710,240 600,370 490,240" fill="none" stroke={primary} strokeWidth="1.5" opacity="0.35" />
          </g>
        </svg>
      );
    case 'anim-cathedral-beams':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="none" className="w-full h-full">
          <g className={motionClass('wb-anim-halo')}>
            <polygon points="480,0 720,0 980,440 220,440" fill={primary} opacity="0.13" />
            <polygon points="560,0 640,0 780,440 420,440" fill={secondary} opacity="0.16" />
          </g>
        </svg>
      );
    case 'anim-fluid-morph':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <g className={motionClass('wb-anim-liquid')}>
            <path d="M160,110 C320,20 510,90 540,220 C570,350 400,450 220,410 C60,370 40,180 160,110 Z" fill={primary} opacity="0.18" />
            <path d="M740,80 C920,30 1090,140 1070,290 C1050,430 860,460 720,380 C600,310 610,120 740,80 Z" fill={secondary} opacity="0.18" />
          </g>
        </svg>
      );
    case 'anim-concentric-ripples':
      return (
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <g className={motionClass('wb-anim-halo')} fill="none">
            <circle cx="600" cy="250" r="95" stroke={primary} strokeWidth="2" opacity="0.4" />
            <circle cx="600" cy="250" r="175" stroke={secondary} strokeWidth="1.6" opacity="0.3" />
            <circle cx="600" cy="250" r="260" stroke={primary} strokeWidth="1.3" opacity="0.22" strokeDasharray="8 8" />
            <circle cx="600" cy="250" r="345" stroke={secondary} strokeWidth="1" opacity="0.16" />
          </g>
        </svg>
      );

    // BOLD
    case 'bold-horizon-crest':
      return (
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full h-full">
          <path fill={primary} d="M0,120 C420,10 1020,10 1440,120 Z" />
        </svg>
      );
    case 'bold-sweeping-swoosh':
      return (
        <svg viewBox="0 0 1440 130" preserveAspectRatio="none" className="w-full h-full">
          <path fill={secondary} opacity="0.4" d="M0,100 C460,140 940,10 1440,70 L1440,130 L0,130 Z" />
          <path fill={primary} d="M0,120 C420,120 980,20 1440,18 L1440,130 L0,130 Z" />
        </svg>
      );
    case 'bold-monument-cut':
      return (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="none" className="w-full h-full">
          <polygon points="0,0 520,0 380,420 0,420" fill={primary} opacity="0.14" />
          <polygon points="940,0 1200,0 1200,420 820,420" fill={secondary} opacity="0.14" />
        </svg>
      );
    case 'bold-heavy-curve':
      return (
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none" className="w-full h-full">
          <path fill={primary} d="M0,110 Q720,-20 1440,110 L1440,110 L0,110 Z" />
        </svg>
      );

    // ANGULAR
    case 'ang-chevron-peak':
      return (
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none" className="w-full h-full">
          <polygon fill={secondary} opacity="0.35" points="0,110 720,0 1440,110" />
          <polygon fill={primary} points="0,110 720,26 1440,110" />
        </svg>
      );
    case 'ang-twin-peaks':
      return (
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none" className="w-full h-full">
          <polygon fill={secondary} opacity="0.38" points="0,110 360,18 720,96 1080,14 1440,110" />
          <polygon fill={primary} points="0,110 420,44 740,104 1140,36 1440,110" />
        </svg>
      );
    case 'ang-stepped-prism':
      return (
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none" className="w-full h-full">
          <polygon fill={primary} points="0,110 0,80 320,80 380,52 720,52 780,26 1120,26 1180,6 1440,6 1440,110" />
        </svg>
      );
    case 'ang-diagonal-split':
      return (
        <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="w-full h-full">
          <polygon fill={secondary} opacity="0.35" points="0,100 1440,0 1440,100" />
          <polygon fill={primary} points="0,100 1440,22 1440,100" />
        </svg>
      );

    // BLOBS
    case 'blob-organic-duo':
      return (
        <svg viewBox="0 0 1200 460" preserveAspectRatio="none" className="w-full h-full">
          <path fill={primary} opacity="0.18" d="M120,70 C240,10 380,95 330,220 C280,345 90,340 40,220 C-10,100 0,130 120,70 Z" />
          <path fill={secondary} opacity="0.2" d="M980,120 C1110,60 1220,180 1160,310 C1100,440 880,410 860,280 C840,150 850,180 980,120 Z" />
        </svg>
      );
    case 'blob-soft-wave':
      return (
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full h-full">
          <path fill={secondary} opacity="0.35" d="M0,48 C260,112 500,6 760,62 C1020,118 1240,18 1440,68 L1440,120 L0,120 Z" />
          <path fill={primary} d="M0,74 C240,18 480,114 720,66 C960,18 1200,108 1440,54 L1440,120 L0,120 Z" />
        </svg>
      );
    case 'blob-pebble-splash':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="none" className="w-full h-full">
          <path fill={primary} opacity="0.16" d="M320,40 C560,-10 920,30 1010,190 C1100,350 760,440 440,400 C120,360 80,90 320,40 Z" />
        </svg>
      );
    case 'blob-corner-bloom':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="none" className="w-full h-full">
          <path fill={primary} opacity="0.2" d="M0,0 L340,0 C310,130 190,220 0,240 Z" />
          <path fill={secondary} opacity="0.2" d="M1200,440 L840,440 C880,300 1010,210 1200,190 Z" />
        </svg>
      );

    // GEOMETRIC
    case 'geo-sacred-rings':
      return (
        <svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <circle cx="600" cy="230" r="240" fill="none" stroke={primary} strokeWidth="1.5" opacity="0.26" />
          <circle cx="600" cy="230" r="170" fill="none" stroke={secondary} strokeWidth="1.5" opacity="0.32" />
          <circle cx="600" cy="230" r="100" fill="none" stroke={primary} strokeWidth="1.5" opacity="0.24" />
        </svg>
      );
    case 'geo-arch-colonade':
      return (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="none" className="w-full h-full">
          {[80, 340, 600, 860].map((x, idx) => (
            <path
              key={x}
              d={`M${x},420 L${x},150 A110,110 0 0,1 ${x + 220},150 L${x + 220},420`}
              fill={idx % 2 === 0 ? primary : secondary}
              fillOpacity="0.1"
              stroke={primary}
              strokeOpacity="0.25"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      );
    case 'geo-diamond-lattice':
      return (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="none" className="w-full h-full">
          <g fill="none" stroke={primary} strokeWidth="1.2" opacity="0.24">
            {[100, 300, 500, 700, 900, 1100].map(x => (
              <polygon key={x} points={`${x},70 ${x + 90},210 ${x},350 ${x - 90},210`} />
            ))}
          </g>
        </svg>
      );
    case 'geo-overlap-circles':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <circle cx="180" cy="220" r="180" fill={primary} opacity="0.13" />
          <circle cx="310" cy="260" r="130" fill={secondary} opacity="0.16" />
          <circle cx="1020" cy="180" r="170" fill={primary} opacity="0.12" />
        </svg>
      );

    // AERIAL
    case 'aer-layered-hills':
      return (
        <svg viewBox="0 0 1440 140" preserveAspectRatio="none" className="w-full h-full">
          <path fill={secondary} opacity="0.3" d="M0,90 C280,10 560,110 880,44 C1140,-10 1320,66 1440,40 L1440,140 L0,140 Z" />
          <path fill={primary} opacity="0.6" d="M0,108 C320,40 620,126 980,68 C1220,30 1360,86 1440,74 L1440,140 L0,140 Z" />
          <path fill={primary} d="M0,124 C380,82 760,136 1120,96 C1280,78 1380,104 1440,100 L1440,140 L0,140 Z" />
        </svg>
      );
    case 'aer-cloud-horizon':
      return (
        <svg viewBox="0 0 1440 130" preserveAspectRatio="none" className="w-full h-full">
          <path fill={secondary} opacity="0.35" d="M0,130 C90,50 220,50 300,98 C390,32 560,32 650,94 C760,26 940,26 1040,94 C1150,42 1320,42 1440,110 L1440,130 Z" />
          <path fill={primary} d="M0,130 C120,76 260,76 360,114 C470,58 640,58 740,112 C860,54 1040,54 1160,114 C1260,72 1360,76 1440,118 L1440,130 Z" />
        </svg>
      );
    case 'aer-ascending-arc':
      return (
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className="w-full h-full">
          <path fill={primary} d="M0,0 L1440,0 L1440,34 C1040,124 400,124 0,34 Z" />
        </svg>
      );
    case 'aer-misty-ridges':
      return (
        <svg viewBox="0 0 1440 130" preserveAspectRatio="none" className="w-full h-full">
          <polygon fill={secondary} opacity="0.32" points="0,130 220,42 460,94 740,22 1040,86 1260,34 1440,96 1440,130" />
          <polygon fill={primary} points="0,130 280,72 560,112 860,52 1160,104 1340,62 1440,114 1440,130" />
        </svg>
      );

    // GRIDS
    case 'grid-dot-matrix':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <pattern id="wb-dot-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="2.2" fill={primary} opacity="0.4" />
            </pattern>
          </defs>
          <rect width="1200" height="440" fill="url(#wb-dot-grid)" />
        </svg>
      );
    case 'grid-blueprint':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <pattern id="wb-arch-grid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke={primary} strokeWidth="1" opacity="0.28" />
            </pattern>
          </defs>
          <rect width="1200" height="440" fill="url(#wb-arch-grid)" />
        </svg>
      );
    case 'grid-cross-hatch':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <pattern id="wb-hatch-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M0,32 L32,0 M-8,8 L8,-8 M24,40 L40,24" stroke={primary} strokeWidth="1" opacity="0.24" />
              <path d="M0,0 L32,32" stroke={secondary} strokeWidth="0.8" opacity="0.18" />
            </pattern>
          </defs>
          <rect width="1200" height="440" fill="url(#wb-hatch-grid)" />
        </svg>
      );
    case 'grid-isometric':
      return (
        <svg viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <pattern id="wb-iso-grid" width="56" height="32" patternUnits="userSpaceOnUse">
              <path d="M0,16 L28,0 L56,16 L28,32 Z" fill="none" stroke={primary} strokeWidth="1" opacity="0.25" />
            </pattern>
          </defs>
          <rect width="1200" height="440" fill="url(#wb-iso-grid)" />
        </svg>
      );

    // LINES
    case 'line-flowing-waves':
      return (
        <svg viewBox="0 0 1200 400" preserveAspectRatio="none" className="w-full h-full">
          {[0, 26, 52, 78, 104].map((offset, idx) => (
            <path
              key={offset}
              d={`M-20,${120 + offset} C260,${40 + offset} 520,${220 + offset} 820,${110 + offset} C1000,${45 + offset} 1120,${160 + offset} 1220,${120 + offset}`}
              fill="none"
              stroke={idx % 2 === 0 ? primary : secondary}
              strokeWidth="1.5"
              opacity={0.36 - idx * 0.04}
            />
          ))}
        </svg>
      );
    case 'line-topographic':
      return (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="none" className="w-full h-full">
          {[0, 32, 64, 96].map((r, idx) => (
            <ellipse
              key={r}
              cx="920"
              cy="190"
              rx={120 + r * 2.2}
              ry={70 + r * 1.3}
              fill="none"
              stroke={idx % 2 === 0 ? primary : secondary}
              strokeWidth="1.3"
              opacity="0.32"
            />
          ))}
        </svg>
      );
    case 'line-double-rails':
      return (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="none" className="w-full h-full">
          <line x1="0" y1="24" x2="1200" y2="24" stroke={primary} strokeWidth="1.5" opacity="0.4" />
          <line x1="0" y1="34" x2="1200" y2="34" stroke={secondary} strokeWidth="1" opacity="0.3" />
          <line x1="0" y1="386" x2="1200" y2="386" stroke={secondary} strokeWidth="1" opacity="0.3" />
          <line x1="0" y1="396" x2="1200" y2="396" stroke={primary} strokeWidth="1.5" opacity="0.4" />
        </svg>
      );
    case 'line-sunburst-rays':
      return (
        <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <g stroke={primary} strokeWidth="1.2" opacity="0.24">
            {Array.from({ length: 18 }, (_, i) => {
              const angle = (i * Math.PI) / 17;
              const x2 = 600 + Math.cos(angle) * 720;
              const y2 = 420 - Math.sin(angle) * 520;
              return <line key={i} x1="600" y1="420" x2={x2} y2={y2} />;
            })}
          </g>
        </svg>
      );
    default:
      return null;
  }
}

export const SectionShapeLayer: React.FC<{
  presetId?: string | null;
  primaryColor?: string;
  secondaryColor?: string;
  opacity?: number;
  position?: 'TOP' | 'BOTTOM' | 'BACKGROUND';
  motionSpeed?: 'OFF' | 'CALM' | 'MEDIUM';
  flipX?: boolean;
  flipY?: boolean;
}> = ({
  presetId,
  primaryColor = '#FFFFFF',
  secondaryColor = '#8FA391',
  opacity = 1,
  position,
  motionSpeed = 'CALM',
  flipX = false,
  flipY = false,
}) => {
  if (!presetId) return null;
  const preset = getShapePresetById(presetId);
  const resolvedPos = position || preset?.defaultPosition || 'BOTTOM';
  const duration = motionSpeed === 'MEDIUM' ? '5.5s' : '11s';
  const motionClass = (cls: string) => (motionSpeed === 'OFF' ? '' : cls);

  const transformParts: string[] = [];
  if (flipX) transformParts.push('scaleX(-1)');
  if (flipY) transformParts.push('scaleY(-1)');
  const transform = transformParts.join(' ') || undefined;

  const posClass =
    resolvedPos === 'BACKGROUND'
      ? 'inset-0 h-full w-full'
      : resolvedPos === 'TOP'
      ? 'inset-x-0 top-0 h-16 sm:h-24'
      : 'inset-x-0 bottom-0 h-16 sm:h-24';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute overflow-hidden leading-none z-[1] ${posClass}`}
      style={
        {
          opacity: Math.max(0.08, Math.min(1, opacity)),
          transform,
          '--wb-motion-dur': duration,
        } as React.CSSProperties
      }
    >
      {renderShapeSvgContent(presetId, primaryColor, secondaryColor, motionClass)}
    </div>
  );
};

export const ShapePreviewThumb: React.FC<{
  preset: WebsiteShapePreset;
  primaryColor: string;
  secondaryColor: string;
}> = ({ preset, primaryColor, secondaryColor }) => {
  const isBg = preset.defaultPosition === 'BACKGROUND';
  return (
    <div
      className="relative w-full h-12 rounded-lg overflow-hidden bg-velaza-100/80 dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800"
      style={{ '--wb-motion-dur': '5.5s' } as React.CSSProperties}
    >
      <div
        className={`absolute ${
          isBg
            ? 'inset-0'
            : preset.defaultPosition === 'TOP'
            ? 'inset-x-0 top-0 h-7'
            : 'inset-x-0 bottom-0 h-7'
        }`}
      >
        {renderShapeSvgContent(preset.id, primaryColor, secondaryColor, cls =>
          preset.animated ? cls : ''
        )}
      </div>
    </div>
  );
};
