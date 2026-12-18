import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CalendarClock,
  ClipboardList,
  Code2,
  DollarSign,
  FolderOpen,
  GalleryHorizontalEnd,
  HandHeart,
  Headphones,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  MapPin,
  Newspaper,
  PhoneCall,
  Radio,
  Rss,
  Share2,
  Sparkles,
  Users,
  Video,
  X,
  Check,
  Search,
  BarChart3,
  MoveHorizontal,
  Play,
  Pause,
  GripVertical,
  Type,
  MousePointerClick,
  Minus,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  ListChecks,
  Square,
  Quote,
  Gauge,
  Hash,
  Timer,
  Map,
  CalendarCheck,
  HeartHandshake,
  Pipette,
} from 'lucide-react';
import { PortalBlockType, PortalInnerBlock, PortalInnerBlockType, PortalWebsiteSection } from '../types';
import { CHURCH_STOCK_PHOTOS, DEFAULT_STREAM_HERO_IMAGES } from '../utils/websiteBuilderTemplates';
import { DottedWavesBackdrop, StippleGradientBackdrop } from './AnimatedCanvasBackdrops';

/* ============================================================================
   1. LAG-FREE BUFFERED COLOR PICKER (Zero render-thrashing on drag)
   ============================================================================ */
export const SmoothColorPicker: React.FC<{
  value: string;
  onChange: (hex: string) => void;
  label?: string;
  swatches?: string[];
  allowClear?: boolean;
  onClear?: () => void;
  className?: string;
}> = ({
  value,
  onChange,
  label,
  swatches = ['#0f172a', '#ffffff', '#0d9488', '#2563eb', '#d97706', '#e11d48', '#7c3aed', '#f5f5f4'],
  allowClear = false,
  onClear,
  className = '',
}) => {
  const [localColor, setLocalColor] = useState(value || '#0d9488');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (value && value !== localColor) {
      setLocalColor(value);
    }
  }, [value]);

  const commitDebounced = (next: string) => {
    setLocalColor(next);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      onChange(next);
    }, 65);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="grid grid-cols-[100px_1fr] items-center gap-2">
        {label ? (
          <span className="text-[11px] font-medium text-velaza-600 dark:text-neutral-400 truncate">
            {label}
          </span>
        ) : (
          <span className="text-[11px] font-medium text-velaza-600 dark:text-neutral-400">
            Color
          </span>
        )}
        <div className="flex items-center justify-end gap-1.5 min-w-0">
          <label
            title="Pick custom color"
            className="relative h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-velaza-400 dark:hover:border-neutral-500 inline-flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors min-w-0"
          >
            <span
              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0 shadow-inner"
              style={{ backgroundColor: localColor || '#0d9488' }}
            />
            <span className="text-[10px] font-mono font-semibold text-velaza-800 dark:text-neutral-200 uppercase tabular-nums truncate">
              {localColor || 'Auto'}
            </span>
            <span className="w-4 h-4 rounded-md bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 inline-flex items-center justify-center shrink-0">
              <Pipette className="w-2.5 h-2.5" />
            </span>
            <input
              type="color"
              aria-label={label ? `Pick ${label}` : 'Pick custom color'}
              value={localColor?.startsWith('#') && localColor.length === 7 ? localColor : '#0d9488'}
              onChange={e => commitDebounced(e.target.value)}
              onBlur={e => onChange(e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
          </label>
          {allowClear && onClear && (
            <button
              type="button"
              onClick={onClear}
              className="h-7 px-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[9.5px] font-semibold text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
              title="Reset to theme default"
            >
              Auto
            </button>
          )}
        </div>
      </div>

      {swatches.length > 0 && (
        <div className="flex items-center justify-end gap-1 flex-wrap">
          {swatches.map(hex => {
            const active = (localColor || '').toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  setLocalColor(hex);
                  onChange(hex);
                }}
                title={hex}
                className={`w-4 h-4 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                  active
                    ? 'border-velaza-900 dark:border-white ring-1 ring-velaza-800 dark:ring-white scale-110'
                    : 'border-velaza-300/90 dark:border-neutral-600'
                }`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   2. ANIMATED SHAPES & 3D CONTAINER BACKDROP LIBRARY (Sections + Inner Elements)
   ============================================================================ */
export interface AnimatedShapePreset {
  id: string;
  name: string;
  category: 'CONNECTIONS' | 'GRIDS' | 'WAVES' | '3D_ORBS' | 'RIBBONS' | 'AURORA';
}

export const ANIMATED_SHAPE_PRESETS: AnimatedShapePreset[] = [
  { id: 'connections_nodes', name: 'Connections Nodes', category: 'CONNECTIONS' },
  { id: 'constellation_web', name: 'Follow-Up Web', category: 'CONNECTIONS' },
  { id: 'pulse_network', name: 'Community Graph', category: 'CONNECTIONS' },
  { id: 'arch_grid', name: 'Architectural Grid', category: 'GRIDS' },
  { id: 'perspective_3d_grid', name: '3D Isometric Grid', category: 'GRIDS' },
  { id: 'dot_matrix', name: 'Radial Dot Matrix', category: 'GRIDS' },
  { id: 'liquid_wave', name: 'Liquid Sanctuary Wave', category: 'WAVES' },
  { id: 'dual_crest', name: 'Dual Ribbon Crest', category: 'WAVES' },
  { id: 'floating_orbs_3d', name: '3D Floating Orbs', category: '3D_ORBS' },
  { id: 'glass_sphere_rings', name: 'Halo Orbit Rings', category: '3D_ORBS' },
  { id: 'prism_ribbons', name: 'Prism Light Beams', category: 'RIBBONS' },
  { id: 'aurora_mesh', name: 'Aurora Soft Mesh', category: 'AURORA' },
  { id: 'dotted_waves', name: 'Dotted Waves (3D Grid)', category: 'WAVES' },
  { id: 'stipple_gradient', name: 'Stipple Blue-Noise Gradient', category: 'AURORA' },
];

export const AnimatedShapeBackdrop: React.FC<{
  presetId?: string;
  color?: string;
  secondaryColor?: string;
  opacity?: number;
  scale?: number;
  speed?: 'OFF' | 'CALM' | 'MEDIUM' | 'FAST';
  paused?: boolean;
}> = ({
  presetId,
  color = '#0d9488',
  secondaryColor = '#38bdf8',
  opacity = 0.22,
  scale = 100,
  speed = 'CALM',
  paused = false,
}) => {
  if (!presetId || presetId === 'NONE') return null;

  const isStopped = paused || speed === 'OFF';
  const durationSec = speed === 'FAST' ? 4 : speed === 'MEDIUM' ? 8 : 16;
  const animStyle: React.CSSProperties = {
    opacity: Math.max(0.05, Math.min(1, opacity)),
    transform: `scale(${Math.max(0.5, Math.min(2, scale / 100))})`,
    transformOrigin: 'center center',
    animationPlayState: isStopped ? 'paused' : 'running',
  };

  if (presetId === 'dotted_waves') {
    return (
      <DottedWavesBackdrop
        color={color}
        secondaryColor={secondaryColor}
        opacity={opacity}
        scale={scale}
        speed={speed}
        paused={paused}
      />
    );
  }

  if (presetId === 'stipple_gradient') {
    return (
      <StippleGradientBackdrop
        color={color}
        secondaryColor={secondaryColor}
        opacity={opacity}
        scale={scale}
        speed={speed}
        paused={paused}
      />
    );
  }

  if (presetId === 'connections_nodes' || presetId === 'constellation_web' || presetId === 'pulse_network') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" style={animStyle}>
        <style>{`
          @keyframes shapeNodeFloat {
            0%, 100% { transform: translate(0px, 0px); }
            50% { transform: translate(10px, -10px); }
          }
        `}</style>
        <svg
          viewBox="0 0 800 420"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          style={{
            animation: isStopped ? 'none' : `shapeNodeFloat ${durationSec}s ease-in-out infinite`,
          }}
        >
          <g stroke={color} strokeWidth="1.5" strokeOpacity="0.65" fill="none">
            <line x1="90" y1="80" x2="260" y2="150" />
            <line x1="260" y1="150" x2="450" y2="95" />
            <line x1="450" y1="95" x2="670" y2="170" />
            <line x1="260" y1="150" x2="340" y2="310" />
            <line x1="340" y1="310" x2="580" y2="290" />
            <line x1="450" y1="95" x2="580" y2="290" />
            <line x1="90" y1="80" x2="170" y2="310" />
            <line x1="170" y1="310" x2="340" y2="310" />
            {presetId === 'pulse_network' && (
              <>
                <circle cx="260" cy="150" r="34" stroke={secondaryColor} strokeDasharray="4 4" />
                <circle cx="580" cy="290" r="42" stroke={secondaryColor} strokeDasharray="5 5" />
              </>
            )}
          </g>
          {[
            [90, 80, 6],
            [260, 150, 9],
            [450, 95, 7],
            [670, 170, 8],
            [170, 310, 6],
            [340, 310, 8],
            [580, 290, 9],
          ].map(([cx, cy, r], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r + 5} fill={i % 2 === 0 ? color : secondaryColor} opacity="0.22" />
              <circle cx={cx} cy={cy} r={r} fill={i % 2 === 0 ? color : secondaryColor} />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (presetId === 'arch_grid' || presetId === 'perspective_3d_grid' || presetId === 'dot_matrix') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" style={animStyle}>
        <style>{`
          @keyframes shapeGridDrift {
            0% { background-position: 0px 0px; }
            100% { background-position: 48px 48px; }
          }
        `}</style>
        <div
          className="w-full h-full"
          style={{
            backgroundImage:
              presetId === 'dot_matrix'
                ? `radial-gradient(${color} 1.6px, transparent 1.6px)`
                : `linear-gradient(to right, ${color}55 1px, transparent 1px), linear-gradient(to bottom, ${color}55 1px, transparent 1px)`,
            backgroundSize: presetId === 'dot_matrix' ? '22px 22px' : '36px 36px',
            transform: presetId === 'perspective_3d_grid' ? 'perspective(460px) rotateX(48deg) scale(1.35)' : undefined,
            animation: isStopped ? 'none' : `shapeGridDrift ${durationSec}s linear infinite`,
          }}
        />
      </div>
    );
  }

  if (presetId === 'floating_orbs_3d' || presetId === 'glass_sphere_rings' || presetId === 'aurora_mesh') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" style={animStyle}>
        <style>{`
          @keyframes shapeOrbFloatA {
            0%, 100% { transform: translate(0, 0) scale(1); }
            50% { transform: translate(24px, -18px) scale(1.08); }
          }
          @keyframes shapeOrbFloatB {
            0%, 100% { transform: translate(0, 0) scale(1); }
            50% { transform: translate(-22px, 16px) scale(0.94); }
          }
        `}</style>
        <div
          className="absolute -top-12 -left-12 w-56 h-56 rounded-full blur-2xl"
          style={{
            background: `radial-gradient(circle at 30% 30%, ${color}, transparent 70%)`,
            animation: isStopped ? 'none' : `shapeOrbFloatA ${durationSec}s ease-in-out infinite`,
          }}
        />
        <div
          className="absolute -bottom-16 -right-10 w-64 h-64 rounded-full blur-2xl"
          style={{
            background: `radial-gradient(circle at 70% 70%, ${secondaryColor}, transparent 70%)`,
            animation: isStopped ? 'none' : `shapeOrbFloatB ${durationSec * 1.15}s ease-in-out infinite`,
          }}
        />
        {presetId === 'glass_sphere_rings' && (
          <svg viewBox="0 0 600 320" className="w-full h-full">
            <ellipse
              cx="300"
              cy="160"
              rx="220"
              ry="70"
              fill="none"
              stroke={color}
              strokeWidth="1.5"
              strokeDasharray="6 6"
              style={{
                transformOrigin: '300px 160px',
                animation: isStopped ? 'none' : `shapeOrbFloatA ${durationSec}s ease-in-out infinite`,
              }}
            />
            <ellipse
              cx="300"
              cy="160"
              rx="150"
              ry="110"
              fill="none"
              stroke={secondaryColor}
              strokeWidth="1.2"
            />
          </svg>
        )}
      </div>
    );
  }

  // Waves & Prism Ribbons
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" style={animStyle}>
      <style>{`
        @keyframes shapeWaveSway {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(-24px); }
        }
      `}</style>
      <svg
        viewBox="0 0 900 320"
        preserveAspectRatio="none"
        className="w-[108%] h-full"
        style={{
          animation: isStopped ? 'none' : `shapeWaveSway ${durationSec}s ease-in-out infinite`,
        }}
      >
        <path
          d="M0,210 C180,120 340,290 540,180 C700,95 810,200 900,150 L900,320 L0,320 Z"
          fill={color}
          fillOpacity="0.45"
        />
        <path
          d="M0,250 C200,170 400,310 640,210 C780,150 850,230 900,200 L900,320 L0,320 Z"
          fill={secondaryColor}
          fillOpacity="0.35"
        />
      </svg>
    </div>
  );
};

/* ============================================================================
   3. UNIFIED 22 QUICK CHURCH SECTIONS CATALOG (Distinct Odoo-style Icons)
   ============================================================================ */
export interface ChurchSection22Item {
  type: PortalBlockType;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  defaultTitle: string;
  defaultSubtitle: string;
}

export const CHURCH_SECTION_22_CATALOG: ChurchSection22Item[] = [
  { type: 'HERO', label: 'Hero Banner', shortDesc: 'Welcome & Sunday CTA', icon: Sparkles, accent: '#0d9488', defaultTitle: 'Welcome Home This Sunday', defaultSubtitle: 'Join us in person at 9:00 AM & 11:00 AM or worship live online.' },
  { type: 'PRAYER', label: 'Prayer Box', shortDesc: 'Prayer requests & wall', icon: HandHeart, accent: '#e11d48', defaultTitle: 'How Can We Pray For You?', defaultSubtitle: 'Our pastoral team prays over every submitted request.' },
  { type: 'EVENTS', label: 'Events', shortDesc: 'Gatherings & RSVP', icon: Calendar, accent: '#2563eb', defaultTitle: 'Upcoming Gatherings', defaultSubtitle: 'Find your next step in community this week.' },
  { type: 'SERMONS', label: 'Sermons', shortDesc: 'Messages & series', icon: Video, accent: '#7c3aed', defaultTitle: 'Latest Sermons & Media', defaultSubtitle: 'Watch, listen, and grow in Scripture.' },
  { type: 'LIVE_STREAMING', label: 'Live Stream', shortDesc: 'Sunday online player', icon: Radio, accent: '#dc2626', defaultTitle: 'Watch Sunday Live', defaultSubtitle: 'Experience live worship from wherever you are.' },
  { type: 'PEOPLE', label: 'Leadership & Team', shortDesc: 'Pastors & staff bios', icon: Users, accent: '#0891b2', defaultTitle: 'Meet Our Pastors & Team', defaultSubtitle: 'Dedicated shepherds serving our church family.' },
  { type: 'GIVING', label: 'Giving & Tithes', shortDesc: 'Generosity & funds', icon: DollarSign, accent: '#059669', defaultTitle: 'Support the Mission', defaultSubtitle: 'Your generosity fuels local outreach and ministry.' },
  { type: 'VERSE_OF_DAY', label: 'Bible & Devotional', shortDesc: 'Scripture & daily verse', icon: BookOpen, accent: '#b45309', defaultTitle: 'Verse of the Day', defaultSubtitle: 'Read, highlight, and study Scripture together.' },
  { type: 'APPOINTMENTS', label: 'Appointment & Calendar', shortDesc: 'Pastoral booking & schedule', icon: CalendarClock, accent: '#4f46e5', defaultTitle: 'Schedule a Visit or Pastoral Appointment', defaultSubtitle: 'Pick a time to meet with our team or explore church dates.' },
  { type: 'FORM', label: 'Connect Form', shortDesc: 'Visitor card & sign-ups', icon: ClipboardList, accent: '#0284c7', defaultTitle: 'Plan Your Visit', defaultSubtitle: 'Let us know you are coming — we would love to greet you.' },
  { type: 'TEXT_HTML', label: 'FAQ & Editorial Text', shortDesc: 'Questions, columns & story', icon: Code2, accent: '#475569', defaultTitle: 'Frequently Asked Questions', defaultSubtitle: 'Everything new guests want to know before Sunday.' },
  { type: 'PHOTO', label: 'Photo Gallery', shortDesc: 'Community photo showcase', icon: ImageIcon, accent: '#db2777', defaultTitle: 'Life in Community', defaultSubtitle: 'Snapshots from worship, youth, and outreach.' },
  { type: 'CAROUSEL', label: 'Story Carousel', shortDesc: 'Sliding featured stories', icon: GalleryHorizontalEnd, accent: '#ea580c', defaultTitle: 'Ministry Highlights', defaultSubtitle: 'Explore stories of faith across every generation.' },
  { type: 'TEXT_IMAGE', label: 'Text & Feature Story', shortDesc: 'Split story, stats & mission', icon: BarChart3, accent: '#16a34a', defaultTitle: 'Our Church Impact', defaultSubtitle: 'Celebrating what God is doing in our city.' },
  { type: 'MARQUEE', label: 'Ticker Marquee', shortDesc: 'Moving church values bar', icon: MoveHorizontal, accent: '#9333ea', defaultTitle: 'LOVE GOD · LOVE PEOPLE · SERVE THE CITY', defaultSubtitle: 'Animated editorial banner' },
  { type: 'GOOGLE_MAPS', label: 'Campus & Map', shortDesc: 'Directions & service times', icon: MapPin, accent: '#0f766e', defaultTitle: 'Visit Our Campus', defaultSubtitle: 'Easy parking, warm coffee, and safe kids check-in.' },
  { type: 'CONTACT', label: 'Contact & Care', shortDesc: 'Phone, email & office hours', icon: PhoneCall, accent: '#0369a1', defaultTitle: 'Get in Touch', defaultSubtitle: 'Have a question? Reach out to our church office.' },
  { type: 'AUDIO', label: 'Podcast & Worship', shortDesc: 'Audio sermons & playlists', icon: Headphones, accent: '#6d28d9', defaultTitle: 'Church Podcast & Worship', defaultSubtitle: 'Listen to weekly teachings on the go.' },
  { type: 'MEDIA', label: 'Media Library', shortDesc: 'Drive folders & resources', icon: FolderOpen, accent: '#ca8a04', defaultTitle: 'Media & Resources', defaultSubtitle: 'Study guides, downloads, and ministry media.' },
  { type: 'BLOGS', label: 'Church Blog', shortDesc: 'Stories & pastor letters', icon: Newspaper, accent: '#be123c', defaultTitle: 'Latest Stories & Articles', defaultSubtitle: 'Encouragement and updates from our community.' },
  { type: 'SOCIAL_LINKS', label: 'Social Connect', shortDesc: 'Branded social channels', icon: Share2, accent: '#1d4ed8', defaultTitle: 'Follow Our Church Online', defaultSubtitle: 'Stay connected all week across social platforms.' },
  { type: 'CONTAINER', label: 'Custom Container', shortDesc: 'Flexible card, link & grid', icon: Layers, accent: '#334155', defaultTitle: 'Featured Ministry Spotlight', defaultSubtitle: 'Build any custom layout with nested blocks and 3D shapes.' },
];

/* ============================================================================
   4. 15 VISUAL LAYOUT PRESETS GENERATOR FOR EVERY ONE OF THE 22 CHURCH SECTIONS
   ============================================================================ */
export interface Section15PresetItem {
  id: string;
  name: string;
  tagline: string;
  thumbStyle: 'OVERLAY' | 'SPLIT_L' | 'SPLIT_R' | 'STREAM_SPLIT' | 'CARDS_3' | 'MOSAIC' | 'DARK' | 'GLASS' | 'MINIMAL' | 'CAROUSEL' | 'LIST' | 'BENTO' | 'CENTER' | 'ACCENT' | 'ARCH' | 'TIMELINE';
  bgHex: string;
  fgHex: string;
  accentHex: string;
  patchConfig: Partial<NonNullable<PortalWebsiteSection['config']>>;
  defaultTitle?: string;
  defaultSubtitle?: string;
}

const PRESET_RECIPES: Array<{
  suffix: string;
  name: string;
  tagline: string;
  thumbStyle: Section15PresetItem['thumbStyle'];
  bgHex: string;
  fgHex: string;
  accentHex: string;
  configExtras: (type: PortalBlockType) => Partial<NonNullable<PortalWebsiteSection['config']>>;
}> = [
  {
    suffix: 'classic_clean',
    name: 'Clean Editorial',
    tagline: 'Balanced spacing & crisp card',
    thumbStyle: 'CENTER',
    bgHex: '#ffffff',
    fgHex: '#0f172a',
    accentHex: '#0d9488',
    configExtras: t => ({
      layoutStyle: 'CARD',
      heroLayout: t === 'HERO' ? 'CENTER_OVERLAY' : undefined,
      prayerLayout: t === 'PRAYER' ? 'CARD_CLEAN' : undefined,
      eventsLayout: t === 'EVENTS' ? 'CLEAN_GRID' : undefined,
      peopleLayout: t === 'PEOPLE' ? 'CIRCLE_GRID' : undefined,
      sermonsLayout: t === 'SERMONS' ? 'THREE_UP_GRID' : undefined,
      columnRadiusPx: 16,
      columnShadow: 'SMALL',
    }),
  },
  {
    suffix: 'split_photo_left',
    name: 'Split Photo Left',
    tagline: 'Editable photo left, content right',
    thumbStyle: 'SPLIT_L',
    bgHex: '#f8fafc',
    fgHex: '#0f172a',
    accentHex: '#2563eb',
    configExtras: t => ({
      layoutStyle: 'SPLIT',
      layoutMode: 'SPLIT',
      splitPhotoUrl: CHURCH_STOCK_PHOTOS.fellowship,
      backgroundImageUrl: CHURCH_STOCK_PHOTOS.fellowship,
      heroLayout: t === 'HERO' ? 'SPLIT_LEFT' : undefined,
      prayerLayout: t === 'PRAYER' ? 'SPLIT_PHOTO' : undefined,
      eventsLayout: t === 'EVENTS' ? 'SPLIT_HIGHLIGHT' : undefined,
      peopleLayout: t === 'PEOPLE' ? 'SPLIT_BIOS' : undefined,
      sermonsLayout: t === 'SERMONS' ? 'SPLIT_PLAYER' : undefined,
    }),
  },
  {
    suffix: 'split_photo_right',
    name: 'Split Photo Right',
    tagline: 'Story on left, feature photo right',
    thumbStyle: 'SPLIT_R',
    bgHex: '#faf7f2',
    fgHex: '#1c1917',
    accentHex: '#b45309',
    configExtras: t => ({
      layoutStyle: 'SPLIT',
      layoutMode: 'SPLIT',
      splitPhotoUrl: CHURCH_STOCK_PHOTOS.worship,
      backgroundImageUrl: CHURCH_STOCK_PHOTOS.worship,
      heroLayout: t === 'HERO' ? 'SPLIT_RIGHT' : undefined,
      prayerLayout: t === 'PRAYER' ? 'SPLIT_PHOTO' : undefined,
      eventsLayout: t === 'EVENTS' ? 'SPLIT_HIGHLIGHT' : undefined,
      peopleLayout: t === 'PEOPLE' ? 'EDITORIAL_CARDS' : undefined,
    }),
  },
  {
    suffix: 'dark_sanctuary',
    name: 'Dark Sanctuary',
    tagline: 'High-contrast obsidian mood',
    thumbStyle: 'DARK',
    bgHex: '#0b1120',
    fgHex: '#f8fafc',
    accentHex: '#38bdf8',
    configExtras: t => ({
      backgroundColor: '#0b1120',
      textColor: '#f8fafc',
      heroLayout: t === 'HERO' ? 'FULL_CINEMA' : undefined,
      prayerLayout: t === 'PRAYER' ? 'DARK_SANCTUARY' : undefined,
      eventsLayout: t === 'EVENTS' ? 'OVERLAY_CARDS' : undefined,
      sermonsLayout: t === 'SERMONS' ? 'CINEMA_FEATURE' : undefined,
      marqueeStyle: t === 'MARQUEE' ? 'BOLD_BAR' : undefined,
    }),
  },
  {
    suffix: 'liquid_glass',
    name: 'Frosted Liquid Glass',
    tagline: 'Translucent blur over soft glow',
    thumbStyle: 'GLASS',
    bgHex: '#ecfeff',
    fgHex: '#0f172a',
    accentHex: '#0891b2',
    configExtras: t => ({
      surfaceStyle: 'LIQUID_GLASS',
      backgroundColor: '#ecfeff',
      shapePresetId: 'floating_orbs_3d',
      shapeColor: '#06b6d4',
      shapeOpacity: 0.25,
      heroLayout: t === 'HERO' ? 'GLASS_CARD' : undefined,
      prayerLayout: t === 'PRAYER' ? 'FLOATING_GLASS' : undefined,
      marqueeStyle: t === 'MARQUEE' ? 'GLASS_STRIP' : undefined,
    }),
  },
  {
    suffix: 'mosaic_4up',
    name: 'Mosaic 4-Photo Grid',
    tagline: '4 individually editable photo tiles',
    thumbStyle: 'MOSAIC',
    bgHex: '#ffffff',
    fgHex: '#0f172a',
    accentHex: '#0d9488',
    configExtras: t => ({
      layoutStyle: 'GRID',
      heroLayout: t === 'HERO' ? 'MOSAIC_GRID' : undefined,
      mosaicImages: [
        CHURCH_STOCK_PHOTOS.worship,
        CHURCH_STOCK_PHOTOS.fellowship,
        CHURCH_STOCK_PHOTOS.sanctuary,
        CHURCH_STOCK_PHOTOS.bible,
      ],
      columnCount: 2,
    }),
  },
  {
    suffix: 'featured_banner',
    name: 'Full-Bleed Cinema',
    tagline: 'Edge-to-edge photography overlay',
    thumbStyle: 'OVERLAY',
    bgHex: '#111827',
    fgHex: '#ffffff',
    accentHex: '#f59e0b',
    configExtras: t => ({
      contentWidth: 'FULL',
      backgroundImageUrl: CHURCH_STOCK_PHOTOS.sanctuary,
      heroLayout: t === 'HERO' ? 'PARALLAX_COVER' : undefined,
      eventsLayout: t === 'EVENTS' ? 'FEATURED_BANNER' : undefined,
      sermonsLayout: t === 'SERMONS' ? 'CINEMA_FEATURE' : undefined,
    }),
  },
  {
    suffix: 'three_column_grid',
    name: 'Three-Column Showcase',
    tagline: 'Structured 3-up card deck',
    thumbStyle: 'CARDS_3',
    bgHex: '#f8fafc',
    fgHex: '#0f172a',
    accentHex: '#4f46e5',
    configExtras: t => ({
      columnCount: 3,
      layoutStyle: 'GRID',
      eventsLayout: t === 'EVENTS' ? 'CLEAN_GRID' : undefined,
      peopleLayout: t === 'PEOPLE' ? 'CIRCLE_GRID' : undefined,
      sermonsLayout: t === 'SERMONS' ? 'THREE_UP_GRID' : undefined,
    }),
  },
  {
    suffix: 'arch_editorial',
    name: 'Arched Portrait Frame',
    tagline: 'Warm magazine frames & serif tone',
    thumbStyle: 'ARCH',
    bgHex: '#fdf8f3',
    fgHex: '#292524',
    accentHex: '#c2410c',
    configExtras: t => ({
      backgroundColor: '#fdf8f3',
      textColor: '#292524',
      heroLayout: t === 'HERO' ? 'EDITORIAL_FRAME' : undefined,
      peopleLayout: t === 'PEOPLE' ? 'ARCH_PORTRAIT' : undefined,
      marqueeStyle: t === 'MARQUEE' ? 'SERIF_EDITORIAL' : undefined,
      columnRadiusPx: 24,
    }),
  },
  {
    suffix: 'carousel_strip',
    name: 'Interactive Carousel',
    tagline: 'Horizontal swipeable cards',
    thumbStyle: 'CAROUSEL',
    bgHex: '#ffffff',
    fgHex: '#0f172a',
    accentHex: '#7c3aed',
    configExtras: t => ({
      heroLayout: t === 'HERO' ? 'CAROUSEL_HERO' : undefined,
      eventsLayout: t === 'EVENTS' ? 'CAROUSEL' : undefined,
      peopleLayout: t === 'PEOPLE' ? 'TESTIMONIAL_CAROUSEL' : undefined,
    }),
  },
  {
    suffix: 'minimal_type',
    name: 'Minimal Typography',
    tagline: 'Quiet whitespace & crisp dividers',
    thumbStyle: 'MINIMAL',
    bgHex: '#ffffff',
    fgHex: '#18181b',
    accentHex: '#18181b',
    configExtras: t => ({
      backgroundColor: '#ffffff',
      columnShadow: 'NONE',
      columnBorderPx: 1,
      heroLayout: t === 'HERO' ? 'MINIMAL_TYPE' : undefined,
      prayerLayout: t === 'PRAYER' ? 'MINIMAL_WALL' : undefined,
      eventsLayout: t === 'EVENTS' ? 'COMPACT_STRIP' : undefined,
      marqueeStyle: t === 'MARQUEE' ? 'OUTLINE' : undefined,
    }),
  },
  {
    suffix: 'bento_asymmetric',
    name: 'Bento Modular Grid',
    tagline: 'Asymmetric spotlight blocks',
    thumbStyle: 'BENTO',
    bgHex: '#f1f5f9',
    fgHex: '#0f172a',
    accentHex: '#059669',
    configExtras: () => ({
      backgroundColor: '#f1f5f9',
      layoutStyle: 'GRID',
      columnCount: 3,
      columnRadiusPx: 22,
      columnShadow: 'NORMAL',
    }),
  },
  {
    suffix: 'timeline_rows',
    name: 'Structured List & Schedule',
    tagline: 'Scannable rows with instant CTA',
    thumbStyle: 'LIST',
    bgHex: '#ffffff',
    fgHex: '#0f172a',
    accentHex: '#0284c7',
    configExtras: t => ({
      layoutStyle: 'CARD',
      eventsLayout: t === 'EVENTS' ? 'COMPACT_STRIP' : undefined,
      sermonsLayout: t === 'SERMONS' ? 'SERIES_LIST' : undefined,
    }),
  },
  {
    suffix: 'connections_3d',
    name: 'Animated Nodes Backdrop',
    tagline: 'Live network geometry behind content',
    thumbStyle: 'TIMELINE',
    bgHex: '#0f172a',
    fgHex: '#f8fafc',
    accentHex: '#14b8a6',
    configExtras: () => ({
      backgroundColor: '#0f172a',
      textColor: '#f8fafc',
      shapePresetId: 'connections_nodes',
      shapeColor: '#14b8a6',
      shapeSecondaryColor: '#38bdf8',
      shapeOpacity: 0.35,
      shapeMotionSpeed: 'CALM',
    }),
  },
  {
    suffix: 'brand_accent_band',
    name: 'Warm Brand Accent Band',
    tagline: 'Rich tinted callout with subtle grid',
    thumbStyle: 'ACCENT',
    bgHex: '#0f766e',
    fgHex: '#ffffff',
    accentHex: '#fbbf24',
    configExtras: () => ({
      backgroundColor: '#0f766e',
      textColor: '#ffffff',
      shapePresetId: 'arch_grid',
      shapeColor: '#ffffff',
      shapeOpacity: 0.14,
      columnRadiusPx: 20,
    }),
  },
];

export function get15PresetsForSectionType(type: PortalBlockType): Section15PresetItem[] {
  const meta =
    CHURCH_SECTION_22_CATALOG.find(item => item.type === type) || CHURCH_SECTION_22_CATALOG[0];

  const baseRecipes =
    type === 'HERO'
      ? PRESET_RECIPES.filter(r => r.suffix !== 'timeline_rows')
      : PRESET_RECIPES;

  const items: Section15PresetItem[] = baseRecipes.map((recipe, idx) => ({
    id: `${type.toLowerCase()}__${recipe.suffix}`,
    name: `${recipe.name}`,
    tagline: `${meta.label} · ${recipe.tagline}`,
    thumbStyle: recipe.thumbStyle,
    bgHex: recipe.bgHex,
    fgHex: recipe.fgHex,
    accentHex: recipe.accentHex,
    defaultTitle: meta.defaultTitle,
    defaultSubtitle: meta.defaultSubtitle,
    patchConfig: {
      presetId: `${type.toLowerCase()}__${recipe.suffix}`,
      backgroundColor: recipe.bgHex,
      textColor: recipe.fgHex,
      accentColor: recipe.accentHex,
      ...recipe.configExtras(type),
      ...(idx === 0 ? { columnPaddingY: 48, columnPaddingX: 28 } : {}),
    },
  }));

  if (type === 'HERO') {
    const streamPreset: Section15PresetItem = {
      id: 'hero__photo_stream_split',
      name: 'Streaming Photo Split',
      tagline: `${meta.label} · 3D photos streaming toward viewer`,
      thumbStyle: 'STREAM_SPLIT',
      bgHex: '#f8fafc',
      fgHex: '#0f172a',
      accentHex: '#0d9488',
      defaultTitle: meta.defaultTitle,
      defaultSubtitle: meta.defaultSubtitle,
      patchConfig: {
        presetId: 'hero__photo_stream_split',
        heroLayout: 'PHOTO_STREAM_SPLIT',
        layoutStyle: 'SPLIT',
        backgroundColor: undefined,
        textColor: undefined,
        accentColor: undefined,
        streamImages: [...DEFAULT_STREAM_HERO_IMAGES],
        streamSpeed: 'MEDIUM',
        streamPaused: false,
        streamSide: 'RIGHT',
        heightMode: '75',
      },
    };
    items.splice(3, 0, streamPreset);

    const proHeroDefs: Array<{
      layout: NonNullable<NonNullable<PortalWebsiteSection['config']>['heroLayout']>;
      name: string;
      tagline: string;
      thumb: Section15PresetItem['thumbStyle'];
    }> = [
      { layout: 'GALLERY_WALL', name: '3D Gallery Wall', tagline: 'Perspective prints receding cleanly', thumb: 'SPLIT_R' },
      { layout: 'ARCH_DRIFT', name: 'Arched Drift Columns', tagline: 'Drifting photos & arched doorway', thumb: 'ARCH' },
      { layout: 'ROUTE_MAP', name: 'Campus Route Map', tagline: 'Interactive SVG map & drawn route', thumb: 'SPLIT_L' },
      { layout: 'CORNER_CUTOUT', name: 'Corner Cutout Panel', tagline: 'Concave inset copy panel on photo', thumb: 'OVERLAY' },
      { layout: 'CARD_STACK', name: 'Draggable Card Stack', tagline: 'Swipeable layered photo deck', thumb: 'CAROUSEL' },
      { layout: 'INLINE_PHOTOS', name: 'Inline Photo Statement', tagline: 'Display headline with inline pills', thumb: 'MINIMAL' },
      { layout: 'STORY_LOGOS', name: 'Ministry Story Deck', tagline: 'Depth testimony carousel & tabs', thumb: 'SPLIT_L' },
      { layout: 'SOFT_FADE', name: 'Soft Fade & Proof', tagline: 'Avatar social proof & dissolved edge', thumb: 'SPLIT_R' },
      { layout: 'PORTRAIT_DIAL', name: 'Curved Portrait Dial', tagline: '3-card curved pastoral selector', thumb: 'SPLIT_R' },
      { layout: 'ACCORDION_SPLIT', name: 'Expanding Accordion', tagline: '4-slice interactive photo panels', thumb: 'MOSAIC' },
      { layout: 'PARTICLE_WAVES', name: '3D Particle Ocean', tagline: 'Glittering canvas particle swell', thumb: 'DARK' },
      { layout: 'DIGIT_FLAME', name: 'Rising Digit Flame', tagline: 'Interactive outreach metric embers', thumb: 'DARK' },
      { layout: 'SUNLIT_SHADOW', name: 'Sunlit Shadow Cards', tagline: 'Pointer-shifting morning shadows', thumb: 'SPLIT_R' },
      { layout: 'MASKED_HEADING', name: 'Masked Photo Type', tagline: 'Sanctuary photo masked inside text', thumb: 'CENTER' },
    ];

    proHeroDefs.forEach(def => {
      items.push({
        id: `hero__${def.layout.toLowerCase()}`,
        name: def.name,
        tagline: `Hero Pro · ${def.tagline}`,
        thumbStyle: def.thumb,
        bgHex: def.thumb === 'DARK' ? '#0f172a' : '#f8fafc',
        fgHex: def.thumb === 'DARK' ? '#f8fafc' : '#0f172a',
        accentHex: '#0d9488',
        defaultTitle: meta.defaultTitle,
        defaultSubtitle: meta.defaultSubtitle,
        patchConfig: {
          presetId: `hero__${def.layout.toLowerCase()}`,
          heroLayout: def.layout,
          backgroundColor: undefined,
          textColor: undefined,
          accentColor: undefined,
          heightMode: '75',
        },
      });
    });
  }

  if (type === 'PHOTO') {
    items.unshift({
      id: 'photo__circular_arc',
      name: 'Circular 3D WebGL Gallery',
      tagline: 'Curved drag-and-zoom 3D photo arc',
      thumbStyle: 'CAROUSEL',
      bgHex: '#f8fafc',
      fgHex: '#0f172a',
      accentHex: '#0d9488',
      defaultTitle: meta.defaultTitle,
      defaultSubtitle: meta.defaultSubtitle,
      patchConfig: {
        presetId: 'photo__circular_arc',
        photoLayout: 'CIRCULAR_ARC',
        backgroundColor: undefined,
        textColor: undefined,
        accentColor: undefined,
      },
    });
  }

  if (type === 'MARQUEE') {
    items.unshift({
      id: 'marquee__kinetic_curve',
      name: 'Kinetic Curve Text Loop',
      tagline: 'Curved SVG ribbon with inertia drag',
      thumbStyle: 'CENTER',
      bgHex: '#f8fafc',
      fgHex: '#0f172a',
      accentHex: '#0d9488',
      defaultTitle: meta.defaultTitle,
      defaultSubtitle: meta.defaultSubtitle,
      patchConfig: {
        presetId: 'marquee__kinetic_curve',
        marqueeStyle: 'KINETIC_CURVE',
        backgroundColor: undefined,
        textColor: undefined,
        accentColor: undefined,
      },
    });
  }

  return items;
}

/* ============================================================================
   5. VISUAL MODAL GRID WITH LIVE THUMBNAILS (15 Presets per Section Type)
   ============================================================================ */
const PresetMiniThumbnail: React.FC<{
  preset: Section15PresetItem;
  sectionType?: PortalBlockType;
}> = ({ preset, sectionType = 'HERO' }) => {
  const { thumbStyle, bgHex, fgHex, accentHex } = preset;

  // Tailored block-type miniature previews so every one of the 22 church blocks has its own recognizable design!
  const renderBlockContentPreview = () => {
    if (sectionType === 'SERMONS' || sectionType === 'LIVE_STREAMING') {
      const isLive = sectionType === 'LIVE_STREAMING';
      if (thumbStyle === 'SPLIT_L' || thumbStyle === 'SPLIT_R') {
        return (
          <div className="grid grid-cols-12 gap-2 h-full items-center">
            <div className={`${thumbStyle === 'SPLIT_R' ? 'order-2' : ''} col-span-6 h-full rounded-lg bg-slate-900 relative overflow-hidden flex items-center justify-center`}>
              <img src={CHURCH_STOCK_PHOTOS.worship} alt="" className="absolute inset-0 w-full h-full object-cover opacity-55" />
              <div className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-white shadow" style={{ backgroundColor: isLive ? '#dc2626' : accentHex }}>
                <Play className="w-3 h-3 fill-current ml-0.5" />
              </div>
              {isLive && <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-red-600 text-[7px] font-bold text-white">LIVE</span>}
            </div>
            <div className="col-span-6 space-y-1.5">
              <div className="h-2 w-4/5 rounded-sm opacity-90" style={{ backgroundColor: fgHex }} />
              <div className="h-1.5 w-full rounded-sm opacity-35" style={{ backgroundColor: fgHex }} />
              <div className="h-3.5 w-14 rounded-md mt-1.5" style={{ backgroundColor: accentHex }} />
            </div>
          </div>
        );
      }
      return (
        <div className="flex flex-col justify-between h-full gap-1.5">
          <div className="flex-1 rounded-lg bg-slate-900 relative overflow-hidden flex items-center justify-center">
            <img src={CHURCH_STOCK_PHOTOS.sanctuary} alt="" className="absolute inset-0 w-full h-full object-cover opacity-50" />
            <div className="relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-white shadow-md" style={{ backgroundColor: isLive ? '#dc2626' : accentHex }}>
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            </div>
            {isLive && <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-red-600 text-[7px] font-bold text-white tracking-wider">LIVE</span>}
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="h-1.5 w-2/3 rounded-full opacity-80" style={{ backgroundColor: fgHex }} />
            <div className="h-2 w-8 rounded-full" style={{ backgroundColor: accentHex }} />
          </div>
        </div>
      );
    }

    if (sectionType === 'EVENTS' || sectionType === 'APPOINTMENTS') {
      return (
        <div className="space-y-1.5 h-full flex flex-col justify-center">
          {[
            { d: 'SUN', n: '14' },
            { d: 'WED', n: '17' },
            { d: 'FRI', n: '19' },
          ].slice(0, thumbStyle === 'CARDS_3' ? 2 : 3).map((ev, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg border border-black/10 px-2 py-1" style={{ backgroundColor: bgHex === '#ffffff' ? '#f8fafc' : 'rgba(255,255,255,0.12)' }}>
              <div className="w-6 h-6 rounded-md flex flex-col items-center justify-center text-white leading-none shrink-0" style={{ backgroundColor: accentHex }}>
                <span className="text-[6px] font-bold opacity-85">{ev.d}</span>
                <span className="text-[8px] font-extrabold">{ev.n}</span>
              </div>
              <div className="flex-1 space-y-1 min-w-0">
                <div className="h-1.5 w-3/4 rounded-full opacity-85" style={{ backgroundColor: fgHex }} />
                <div className="h-1 w-1/2 rounded-full opacity-40" style={{ backgroundColor: fgHex }} />
              </div>
              <div className="h-3 w-7 rounded-md shrink-0 opacity-90" style={{ backgroundColor: accentHex }} />
            </div>
          ))}
        </div>
      );
    }

    if (sectionType === 'GIVING') {
      return (
        <div className="h-full flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="h-2 w-24 rounded-full opacity-90" style={{ backgroundColor: fgHex }} />
            <span className="text-[8px] font-extrabold px-1.5 py-0.5 rounded-full text-white" style={{ backgroundColor: accentHex }}>Give</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 my-1">
            {['$25', '$50', '$100'].map((amt, i) => (
              <div
                key={amt}
                className="h-7 rounded-lg border flex items-center justify-center text-[9px] font-bold"
                style={
                  i === 1
                    ? { backgroundColor: accentHex, color: '#ffffff', borderColor: accentHex }
                    : { borderColor: 'rgba(148,163,184,0.35)', color: fgHex }
                }
              >
                {amt}
              </div>
            ))}
          </div>
          <div className="h-4 w-full rounded-lg opacity-90" style={{ backgroundColor: accentHex }} />
        </div>
      );
    }

    if (sectionType === 'PRAYER' || sectionType === 'FORM' || sectionType === 'CONTACT') {
      return (
        <div className="grid grid-cols-12 gap-2 h-full items-center">
          {(thumbStyle === 'SPLIT_L' || thumbStyle === 'SPLIT_R') && (
            <div className={`${thumbStyle === 'SPLIT_R' ? 'order-2' : ''} col-span-5 h-full rounded-lg overflow-hidden`}>
              <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div className={`${thumbStyle === 'SPLIT_L' || thumbStyle === 'SPLIT_R' ? 'col-span-7' : 'col-span-12'} space-y-1.5`}>
            <div className="h-2 w-2/3 rounded-full opacity-85" style={{ backgroundColor: fgHex }} />
            <div className="h-4 w-full rounded-md border border-black/15 bg-white/75" />
            <div className="h-6 w-full rounded-md border border-black/15 bg-white/75" />
            <div className="h-4 w-16 rounded-md" style={{ backgroundColor: accentHex }} />
          </div>
        </div>
      );
    }

    if (sectionType === 'PEOPLE') {
      return (
        <div className="grid grid-cols-3 gap-2 h-full items-center">
          {[CHURCH_STOCK_PHOTOS.fellowship, CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.sanctuary].map((src, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <img
                src={src}
                alt=""
                className={`w-10 h-10 object-cover border-2 ${thumbStyle === 'ARCH' ? 'rounded-t-full rounded-b-md' : 'rounded-full'}`}
                style={{ borderColor: accentHex }}
              />
              <div className="h-1.5 w-10 rounded-full opacity-85" style={{ backgroundColor: fgHex }} />
              <div className="h-1 w-7 rounded-full opacity-40" style={{ backgroundColor: fgHex }} />
            </div>
          ))}
        </div>
      );
    }

    if (sectionType === 'VERSE_OF_DAY') {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center px-2 space-y-1.5">
          <span className="text-lg leading-none font-serif font-bold" style={{ color: accentHex }}>&ldquo;</span>
          <div className="h-2 w-4/5 rounded-full opacity-85" style={{ backgroundColor: fgHex }} />
          <div className="h-1.5 w-3/5 rounded-full opacity-50" style={{ backgroundColor: fgHex }} />
          <div className="h-1.5 w-12 rounded-full mt-1" style={{ backgroundColor: accentHex }} />
        </div>
      );
    }

    if (sectionType === 'GOOGLE_MAPS') {
      return (
        <div className="h-full rounded-lg border border-black/10 relative overflow-hidden flex items-center justify-center" style={{ backgroundColor: '#e2e8f0' }}>
          <div className="absolute inset-0 opacity-45" style={{ backgroundImage: 'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
          <div className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-white shadow-md" style={{ backgroundColor: accentHex }}>
            <MapPin className="w-3.5 h-3.5" />
          </div>
          <div className="absolute bottom-1.5 left-1.5 right-1.5 h-4 rounded-md bg-white/95 px-2 flex items-center justify-between shadow-xs">
            <div className="h-1.5 w-14 rounded-full bg-slate-700" />
            <div className="h-2 w-6 rounded-full" style={{ backgroundColor: accentHex }} />
          </div>
        </div>
      );
    }

    if (sectionType === 'AUDIO') {
      return (
        <div className="h-full flex flex-col justify-center gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0" style={{ backgroundColor: accentHex }}>
              <Play className="w-3 h-3 fill-current ml-0.5" />
            </div>
            <div className="flex-1 flex items-end gap-0.5 h-7">
              {[35, 70, 50, 90, 60, 100, 45, 80, 55, 75, 40, 65, 85, 50].map((h, i) => (
                <div key={i} className="flex-1 rounded-full" style={{ height: `${h}%`, backgroundColor: i < 7 ? accentHex : fgHex, opacity: i < 7 ? 0.95 : 0.25 }} />
              ))}
            </div>
          </div>
          <div className="h-1.5 w-3/4 rounded-full opacity-50" style={{ backgroundColor: fgHex }} />
        </div>
      );
    }

    if (sectionType === 'MARQUEE') {
      return (
        <div className="h-full flex flex-col justify-center gap-2">
          <div className="h-7 rounded-lg flex items-center gap-2 px-2 overflow-hidden" style={{ backgroundColor: accentHex }}>
            {[0, 1, 2, 3].map(i => (
              <React.Fragment key={i}>
                <div className="h-2 w-12 rounded-full bg-white shrink-0" />
                <div className="w-1.5 h-1.5 rounded-full bg-white/60 shrink-0" />
              </React.Fragment>
            ))}
          </div>
          <div className="h-1.5 w-1/2 mx-auto rounded-full opacity-35" style={{ backgroundColor: fgHex }} />
        </div>
      );
    }

    if (sectionType === 'SOCIAL_LINKS') {
      return (
        <div className="h-full flex flex-col items-center justify-center gap-2.5">
          <div className="h-2 w-24 rounded-full opacity-80" style={{ backgroundColor: fgHex }} />
          <div className="flex items-center gap-2">
            {['#ef4444', '#ec4899', '#2563eb', '#10b981', '#0f172a'].map(c => (
              <div key={c} className="w-6 h-6 rounded-full shadow-xs" style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
      );
    }

    if (sectionType === 'TEXT_HTML') {
      return (
        <div className="h-full flex flex-col justify-center gap-1.5">
          {[0, 1, 2].map(i => (
            <div key={i} className="rounded-lg border border-black/10 px-2 py-1.5 flex items-center justify-between" style={{ backgroundColor: bgHex === '#ffffff' ? '#f8fafc' : 'rgba(255,255,255,0.1)' }}>
              <div className="h-1.5 w-3/4 rounded-full opacity-80" style={{ backgroundColor: fgHex }} />
              <ChevronDown className="w-3 h-3 opacity-60" />
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  const tailoredPreview = renderBlockContentPreview();

  return (
    <div
      className="w-full h-28 rounded-xl overflow-hidden relative border border-black/10 p-3 flex flex-col justify-between select-none"
      style={{ backgroundColor: bgHex, color: fgHex }}
    >
      {tailoredPreview ? (
        tailoredPreview
      ) : (
        <>
          {thumbStyle === 'SPLIT_L' && (
            <div className="grid grid-cols-12 gap-2 h-full items-center">
              <div className="col-span-5 h-full rounded-lg overflow-hidden bg-slate-300">
                <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="col-span-7 space-y-1.5">
                <div className="h-2.5 w-4/5 rounded-sm opacity-85" style={{ backgroundColor: fgHex }} />
                <div className="h-1.5 w-full rounded-sm opacity-35" style={{ backgroundColor: fgHex }} />
                <div className="h-1.5 w-3/4 rounded-sm opacity-35" style={{ backgroundColor: fgHex }} />
                <div className="h-4 w-14 rounded-md mt-2" style={{ backgroundColor: accentHex }} />
              </div>
            </div>
          )}
          {thumbStyle === 'SPLIT_R' && (
            <div className="grid grid-cols-12 gap-2 h-full items-center">
              <div className="col-span-7 space-y-1.5">
                <div className="h-2.5 w-4/5 rounded-sm opacity-85" style={{ backgroundColor: fgHex }} />
                <div className="h-1.5 w-full rounded-sm opacity-35" style={{ backgroundColor: fgHex }} />
                <div className="h-4 w-14 rounded-md mt-2" style={{ backgroundColor: accentHex }} />
              </div>
              <div className="col-span-5 h-full rounded-lg overflow-hidden bg-slate-300">
                <img src={CHURCH_STOCK_PHOTOS.worship} alt="" className="w-full h-full object-cover" />
              </div>
            </div>
          )}
          {thumbStyle === 'STREAM_SPLIT' && (
            <div className="grid grid-cols-12 gap-2 h-full items-center">
              <div className="col-span-5 space-y-1.5">
                <div className="h-2.5 w-4/5 rounded-sm opacity-85" style={{ backgroundColor: fgHex }} />
                <div className="h-1.5 w-full rounded-sm opacity-35" style={{ backgroundColor: fgHex }} />
                <div className="h-1.5 w-2/3 rounded-sm opacity-30" style={{ backgroundColor: fgHex }} />
                <div className="h-4 w-12 rounded-md mt-2" style={{ backgroundColor: accentHex }} />
              </div>
              <div className="col-span-7 h-full rounded-lg relative overflow-hidden border border-black/10 bg-slate-900/5">
                <img src={CHURCH_STOCK_PHOTOS.doors} alt="" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded object-cover opacity-50 shadow-sm" />
                <img src={CHURCH_STOCK_PHOTOS.bible} alt="" className="absolute top-1.5 right-2 w-10 h-8 rounded-md object-cover shadow-md border border-white/80 rotate-3" />
                <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="absolute bottom-1.5 left-1.5 w-11 h-8 rounded-md object-cover shadow-md border border-white/80 -rotate-3" />
                <img src={CHURCH_STOCK_PHOTOS.worship} alt="" className="absolute bottom-1.5 right-1.5 w-12 h-9 rounded-md object-cover shadow-lg border border-white/90" />
                <img src={CHURCH_STOCK_PHOTOS.sanctuary} alt="" className="absolute top-1.5 left-2 w-10 h-9 rounded-md object-cover shadow-md border border-white/80 -rotate-2" />
              </div>
            </div>
          )}
          {thumbStyle === 'MOSAIC' && (
            <div className="grid grid-cols-12 gap-2 h-full items-center">
              <div className="col-span-5 space-y-1.5">
                <div className="h-2.5 w-full rounded-sm opacity-85" style={{ backgroundColor: fgHex }} />
                <div className="h-1.5 w-4/5 rounded-sm opacity-35" style={{ backgroundColor: fgHex }} />
                <div className="h-3.5 w-12 rounded-md" style={{ backgroundColor: accentHex }} />
              </div>
              <div className="col-span-7 grid grid-cols-2 gap-1 h-full">
                {[CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.fellowship, CHURCH_STOCK_PHOTOS.sanctuary, CHURCH_STOCK_PHOTOS.bible].map((src, i) => (
                  <img key={i} src={src} alt="" className="w-full h-full object-cover rounded-md" />
                ))}
              </div>
            </div>
          )}
          {thumbStyle === 'OVERLAY' && (
            <>
              <img src={CHURCH_STOCK_PHOTOS.sanctuary} alt="" className="absolute inset-0 w-full h-full object-cover opacity-55" />
              <div className="relative z-10 m-auto text-center space-y-1.5">
                <div className="h-2.5 w-28 mx-auto rounded-sm bg-white" />
                <div className="h-1.5 w-20 mx-auto rounded-sm bg-white/70" />
                <div className="h-4 w-16 mx-auto rounded-full" style={{ backgroundColor: accentHex }} />
              </div>
            </>
          )}
          {thumbStyle === 'CARDS_3' && (
            <div className="grid grid-cols-3 gap-1.5 h-full items-end">
              {[0, 1, 2].map(i => (
                <div key={i} className="h-full rounded-lg bg-white border border-black/10 p-1.5 flex flex-col justify-between">
                  <div className="h-9 rounded bg-slate-200 overflow-hidden">
                    <img src={[CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.fellowship, CHURCH_STOCK_PHOTOS.bible][i]} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="h-1.5 w-4/5 rounded bg-slate-800/75" />
                  <div className="h-1 w-3/5 rounded bg-slate-400" />
                </div>
              ))}
            </div>
          )}
          {thumbStyle === 'ARCH' && (
            <div className="flex items-center justify-around h-full gap-2">
              {[CHURCH_STOCK_PHOTOS.fellowship, CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.sanctuary].map((src, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <img src={src} alt="" className="w-11 h-14 object-cover rounded-t-full border border-amber-800/20" />
                  <div className="h-1.5 w-9 rounded bg-stone-700/75" />
                </div>
              ))}
            </div>
          )}
          {thumbStyle === 'BENTO' && (
            <div className="grid grid-cols-3 grid-rows-2 gap-1.5 h-full">
              <div className="col-span-2 row-span-2 rounded-lg p-2 flex flex-col justify-end" style={{ backgroundColor: accentHex }}>
                <div className="h-2.5 w-16 rounded bg-white" />
                <div className="h-1.5 w-24 rounded bg-white/70 mt-1" />
              </div>
              <div className="rounded-lg bg-white border border-black/10 p-1.5" />
              <div className="rounded-lg bg-slate-900 p-1.5" />
            </div>
          )}
          {(thumbStyle === 'CENTER' ||
            thumbStyle === 'DARK' ||
            thumbStyle === 'GLASS' ||
            thumbStyle === 'MINIMAL' ||
            thumbStyle === 'CAROUSEL' ||
            thumbStyle === 'LIST' ||
            thumbStyle === 'TIMELINE' ||
            thumbStyle === 'ACCENT') && (
            <div className="relative z-10 m-auto w-full flex flex-col items-center text-center gap-1.5">
              {thumbStyle === 'GLASS' && (
                <div className="w-4/5 rounded-xl bg-white/65 backdrop-blur-md border border-white p-2.5 space-y-1.5 shadow-xs">
                  <div className="h-2 w-24 mx-auto rounded" style={{ backgroundColor: fgHex }} />
                  <div className="h-1.5 w-32 mx-auto rounded opacity-40" style={{ backgroundColor: fgHex }} />
                  <div className="h-3.5 w-14 mx-auto rounded-full" style={{ backgroundColor: accentHex }} />
                </div>
              )}
              {thumbStyle === 'LIST' && (
                <div className="w-full space-y-1.5">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="h-5 rounded-md border border-black/10 px-2 flex items-center justify-between">
                      <div className="h-1.5 w-24 rounded opacity-70" style={{ backgroundColor: fgHex }} />
                      <div className="h-2.5 w-8 rounded" style={{ backgroundColor: accentHex }} />
                    </div>
                  ))}
                </div>
              )}
              {thumbStyle === 'CAROUSEL' && (
                <div className="flex items-center gap-1.5 w-full">
                  <div className="w-5 h-16 rounded-lg opacity-35" style={{ backgroundColor: accentHex }} />
                  <div className="flex-1 h-20 rounded-xl p-2 flex flex-col justify-end border border-black/10 bg-slate-900 text-white">
                    <div className="h-2 w-20 rounded bg-white" />
                    <div className="h-1.5 w-14 rounded bg-white/60 mt-1" />
                  </div>
                  <div className="w-5 h-16 rounded-lg opacity-35" style={{ backgroundColor: accentHex }} />
                </div>
              )}
              {thumbStyle !== 'GLASS' && thumbStyle !== 'LIST' && thumbStyle !== 'CAROUSEL' && (
                <>
                  <div className="h-2.5 w-2/3 rounded-sm opacity-90" style={{ backgroundColor: fgHex }} />
                  <div className="h-1.5 w-4/5 rounded-sm opacity-45" style={{ backgroundColor: fgHex }} />
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <div className="h-4 w-14 rounded-md" style={{ backgroundColor: accentHex }} />
                    <div className="h-4 w-10 rounded-md border opacity-60" style={{ borderColor: fgHex }} />
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export interface WebsiteSectionPresetsModalProps {
  isOpen: boolean;
  sectionType: PortalBlockType | null;
  mode: 'INSERT' | 'APPLY_TO_SELECTED';
  activePresetId?: string;
  onClose: () => void;
  onSelectPreset: (type: PortalBlockType, preset: Section15PresetItem) => void;
  onStartDragPreset?: (type: PortalBlockType, preset: Section15PresetItem) => void;
}

export const WebsiteSectionPresetsModal: React.FC<WebsiteSectionPresetsModalProps> = ({
  isOpen,
  sectionType,
  mode,
  activePresetId,
  onClose,
  onSelectPreset,
  onStartDragPreset,
}) => {
  const [search, setSearch] = useState('');
  const [activeType, setActiveType] = useState<PortalBlockType>(sectionType || 'HERO');

  useEffect(() => {
    if (sectionType) setActiveType(sectionType);
  }, [sectionType]);

  const presets = useMemo(() => {
    const all = get15PresetsForSectionType(activeType);
    if (!search.trim()) return all;
    const q = search.toLowerCase();
    return all.filter(
      p => p.name.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q)
    );
  }, [activeType, search]);

  if (!isOpen) return null;

  const activeMeta =
    CHURCH_SECTION_22_CATALOG.find(item => item.type === activeType) || CHURCH_SECTION_22_CATALOG[0];

  return (
    <div
      className="fixed inset-0 z-[260] bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl h-[88vh] rounded-2xl bg-white dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 shadow-2xl flex flex-col overflow-hidden text-velaza-900 dark:text-neutral-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Crisp Header */}
        <div className="px-5 py-3.5 border-b border-velaza-200 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-900/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
              style={{ backgroundColor: activeMeta.accent }}
            >
              <activeMeta.icon className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                {activeMeta.label} — 15 Visual Block Designs
              </h2>
              <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                {mode === 'APPLY_TO_SELECTED'
                  ? 'Select a layout design to restyle this block while keeping every photo, text, and color editable'
                  : 'Choose a block type on the left, then click or drag any design straight onto your canvas'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search block designs..."
                className="h-8 pl-8 pr-3 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs text-velaza-900 dark:text-white w-48 focus:outline-none focus:border-velaza-700"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close block designs"
              className="w-8 h-8 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center justify-center text-velaza-600 dark:text-neutral-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Unified Two-Pane Body: Vertical Left Sidebar (All 22 Blocks) + Right Visual Grid */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          <aside className="sm:w-60 lg:w-64 shrink-0 border-b sm:border-b-0 sm:border-r border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-900/50 p-2.5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto custom-scrollbar">
            <div className="hidden sm:flex items-center justify-between px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              <span>Church Blocks</span>
              <span className="tabular-nums">{CHURCH_SECTION_22_CATALOG.length}</span>
            </div>
            {CHURCH_SECTION_22_CATALOG.map(item => {
              const Icon = item.icon;
              const selected = item.type === activeType;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setActiveType(item.type)}
                  className={`px-2.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-between gap-2 whitespace-nowrap sm:w-full text-left transition-all cursor-pointer shrink-0 ${
                    selected
                      ? 'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 shadow-xs'
                      : 'text-velaza-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800/80'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: selected ? 'rgba(255,255,255,0.18)' : `${item.accent}18`,
                        color: selected ? 'currentColor' : item.accent,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">
                      {item.type === 'SERMONS' ? 'Sermons & Media' : item.label}
                    </span>
                  </span>
                  <span
                    className={`hidden sm:inline-block text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                      selected
                        ? 'bg-white/20 dark:bg-black/15 text-current'
                        : 'bg-velaza-200/60 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400'
                    }`}
                  >
                    15
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right Pane: 15 Live Thumbnail Cards */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-velaza-50/20 dark:bg-neutral-950/30 custom-scrollbar">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {presets.map((preset, idx) => {
                const isCurrent = activePresetId === preset.id;
                return (
                  <div
                    key={preset.id}
                    role="button"
                    tabIndex={0}
                    draggable={mode === 'INSERT'}
                    onDragStart={e => {
                      if (mode !== 'INSERT') return;
                      e.dataTransfer.setData('application/x-cfb-block-type', activeType);
                      e.dataTransfer.setData(
                        'application/x-cfb-section-preset',
                        JSON.stringify({
                          blockType: activeType,
                          patch: { ...preset.patchConfig, presetId: preset.id },
                        })
                      );
                      e.dataTransfer.effectAllowed = 'copy';
                      onStartDragPreset?.(activeType, preset);
                      window.setTimeout(() => onClose(), 0);
                    }}
                    onClick={() => {
                      onSelectPreset(activeType, preset);
                      onClose();
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectPreset(activeType, preset);
                        onClose();
                      }
                    }}
                    className={`group rounded-2xl border p-3 text-left transition-all cursor-pointer flex flex-col gap-2.5 ${
                      isCurrent
                        ? 'border-velaza-800 dark:border-white bg-velaza-50 dark:bg-neutral-900 ring-2 ring-velaza-800/15 dark:ring-white/20'
                        : 'border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900/70 hover:border-velaza-700 dark:hover:border-neutral-500 hover:shadow-md'
                    }`}
                  >
                    <PresetMiniThumbnail preset={preset} sectionType={activeType} />
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-velaza-900 dark:text-white flex items-center gap-1.5">
                          <span className="text-[10px] font-mono text-velaza-400 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate">{preset.name}</span>
                        </div>
                        <div className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                          {preset.tagline}
                        </div>
                      </div>
                      {isCurrent ? (
                        <span className="w-5 h-5 rounded-full bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      ) : mode === 'INSERT' ? (
                        <span
                          title="Drag onto canvas or click to add"
                          className="text-velaza-400 group-hover:text-velaza-700 dark:group-hover:text-white p-0.5 shrink-0"
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   6. REUSABLE SHAPE & 3D CONTAINER CONTROL BLOCK (Crisp Light Studio Theme)
   ============================================================================ */
export const ShapeAnd3DControlsCard: React.FC<{
  presetId?: string;
  color?: string;
  secondaryColor?: string;
  opacity?: number;
  scale?: number;
  speed?: 'OFF' | 'CALM' | 'MEDIUM' | 'FAST';
  paused?: boolean;
  allowOverflow?: boolean;
  onUpdate: (patch: {
    shapePresetId?: string;
    shapeColor?: string;
    shapeSecondaryColor?: string;
    shapeOpacity?: number;
    shapeScale?: number;
    shapeMotionSpeed?: 'OFF' | 'CALM' | 'MEDIUM' | 'FAST';
    shapePaused?: boolean;
    shapeAllowOverflow?: boolean;
  }) => void;
}> = ({
  presetId,
  color = '#0d9488',
  secondaryColor = '#38bdf8',
  opacity = 0.25,
  scale = 100,
  speed = 'CALM',
  paused = false,
  allowOverflow = false,
  onUpdate,
}) => {
  const activeId = presetId || 'NONE';
  const [open, setOpen] = useState(activeId !== 'NONE');

  return (
    <div className="rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-velaza-50/70 dark:hover:bg-neutral-800/40 transition-colors">
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className="flex items-center gap-1.5 text-[11px] font-bold text-velaza-900 dark:text-neutral-100 cursor-pointer flex-1 text-left"
        >
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 text-velaza-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-velaza-500 shrink-0" />
          )}
          <Sparkles className="w-3.5 h-3.5 text-teal-600 shrink-0" />
          <span className="truncate">Shapes &amp; 3D Backdrops</span>
        </button>

        {activeId !== 'NONE' && (
          <button
            type="button"
            onClick={() => onUpdate({ shapePaused: !paused })}
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0 ${
              paused
                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
            }`}
          >
            {paused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>
        )}
      </div>

      {open && (
        <div className="px-3 pb-3 pt-1 border-t border-velaza-100 dark:border-neutral-800 space-y-2.5">
          {/* Left-label / Right-control: Backdrop Style */}
          <div className="grid grid-cols-[100px_1fr] items-center gap-2">
            <span className="text-[11px] font-medium text-velaza-600 dark:text-neutral-400">
              Backdrop
            </span>
            <select
              value={activeId}
              onChange={e => {
                const nextId = e.target.value;
                onUpdate({
                  shapePresetId: nextId,
                  shapePaused: nextId === 'NONE' ? true : false,
                  shapeMotionSpeed: nextId === 'NONE' ? speed : speed === 'OFF' ? 'CALM' : speed,
                });
              }}
              className="h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-900 text-[11px] font-semibold text-velaza-900 dark:text-neutral-100 focus:outline-none focus:border-velaza-600 cursor-pointer"
            >
              <option value="NONE">None (Clean)</option>
              {ANIMATED_SHAPE_PRESETS.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {activeId !== 'NONE' && (
            <div className="space-y-2.5 pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <SmoothColorPicker
                label="Primary Color"
                value={color}
                onChange={hex => onUpdate({ shapeColor: hex })}
              />
              <SmoothColorPicker
                label="Secondary Color"
                value={secondaryColor}
                onChange={hex => onUpdate({ shapeSecondaryColor: hex })}
              />

              {/* Left-label / Right-control: Scale */}
              <div className="grid grid-cols-[100px_1fr] items-center gap-2">
                <span className="text-[11px] font-medium text-velaza-600 dark:text-neutral-400">
                  Size / Scale
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={50}
                    max={180}
                    step={5}
                    value={scale}
                    onChange={e => onUpdate({ shapeScale: Number(e.target.value) })}
                    className="flex-1 accent-velaza-800 dark:accent-white cursor-pointer"
                  />
                  <span className="w-9 text-right text-[10px] font-mono tabular-nums font-semibold text-velaza-800 dark:text-neutral-200">
                    {scale}%
                  </span>
                </div>
              </div>

              {/* Left-label / Right-control: Opacity */}
              <div className="grid grid-cols-[100px_1fr] items-center gap-2">
                <span className="text-[11px] font-medium text-velaza-600 dark:text-neutral-400">
                  Opacity
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={5}
                    max={95}
                    step={5}
                    value={Math.round(opacity * 100)}
                    onChange={e => onUpdate({ shapeOpacity: Number(e.target.value) / 100 })}
                    className="flex-1 accent-velaza-800 dark:accent-white cursor-pointer"
                  />
                  <span className="w-9 text-right text-[10px] font-mono tabular-nums font-semibold text-velaza-800 dark:text-neutral-200">
                    {Math.round(opacity * 100)}%
                  </span>
                </div>
              </div>

              {/* Left-label / Right-control: Boundary */}
              <div className="grid grid-cols-[100px_1fr] items-center gap-2">
                <span className="text-[11px] font-medium text-velaza-600 dark:text-neutral-400">
                  Boundary
                </span>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdate({ shapeAllowOverflow: false })}
                    className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors ${
                      !allowOverflow
                        ? 'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 border-velaza-900 dark:border-white'
                        : 'bg-velaza-50/70 dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300'
                    }`}
                  >
                    Inside
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ shapeAllowOverflow: true })}
                    className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors ${
                      allowOverflow
                        ? 'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 border-velaza-900 dark:border-white'
                        : 'bg-velaza-50/70 dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300'
                    }`}
                  >
                    Overflow
                  </button>
                </div>
              </div>

              {/* Left-label / Right-control: Speed */}
              <div className="grid grid-cols-[100px_1fr] items-center gap-2">
                <span className="text-[11px] font-medium text-velaza-600 dark:text-neutral-400">
                  Speed
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {([
                    { id: 'OFF', label: 'Off' },
                    { id: 'CALM', label: 'Slow' },
                    { id: 'MEDIUM', label: 'Med' },
                    { id: 'FAST', label: 'Fast' },
                  ] as const).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdate({
                          shapeMotionSpeed: opt.id,
                          shapePaused: opt.id === 'OFF',
                        })
                      }
                      className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors ${
                        speed === opt.id && !paused
                          ? 'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 border-velaza-900 dark:border-white'
                          : 'bg-velaza-50/70 dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   7. INNER CONTENT ELEMENT GALLERY MODAL (20 Elements × 15 Distinct Styles)
   ============================================================================ */
export interface InnerElementCatalogItem {
  type: PortalInnerBlockType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

export const INNER_ELEMENT_20_CATALOG: InnerElementCatalogItem[] = [
  { type: 'TEXT', label: 'Text Block', icon: Type, accent: '#0f766e' },
  { type: 'BUTTON', label: 'Action Button', icon: MousePointerClick, accent: '#2563eb' },
  { type: 'SEPARATOR', label: 'Divider Line', icon: Minus, accent: '#64748b' },
  { type: 'IMAGE', label: 'Photo / Image', icon: ImageIcon, accent: '#0284c7' },
  { type: 'VIDEO', label: 'Video Player', icon: Video, accent: '#dc2626' },
  { type: 'ACCORDION', label: 'FAQ Accordion', icon: ChevronDown, accent: '#4f46e5' },
  { type: 'ALERT', label: 'Notice Callout', icon: AlertCircle, accent: '#d97706' },
  { type: 'ICON_LIST', label: 'Icon Checklist', icon: ListChecks, accent: '#059669' },
  { type: 'CARD', label: 'Feature Card', icon: Square, accent: '#0f4c45' },
  { type: 'SHARE', label: 'Share Strip', icon: Share2, accent: '#7c3aed' },
  { type: 'SOCIAL_MEDIA', label: 'Social Icons', icon: Share2, accent: '#e11d48' },
  { type: 'BLOCKQUOTE', label: 'Scripture Quote', icon: Quote, accent: '#9a3412' },
  { type: 'PROGRESS_BAR', label: 'Goal Progress', icon: Gauge, accent: '#0d9488' },
  { type: 'COUNTER', label: 'Impact Counter', icon: Hash, accent: '#1d4ed8' },
  { type: 'FORM', label: 'Inline Form', icon: ClipboardList, accent: '#0369a1' },
  { type: 'COUNTDOWN', label: 'Countdown Timer', icon: Timer, accent: '#b45309' },
  { type: 'MAP', label: 'Campus Map', icon: Map, accent: '#15803d' },
  { type: 'APPOINTMENT_BTN', label: 'Book Meeting', icon: CalendarCheck, accent: '#0f766e' },
  { type: 'DONATION_INLINE', label: 'Quick Donate', icon: HeartHandshake, accent: '#c2410c' },
  { type: 'EMBED_CODE', label: 'Custom Embed', icon: Code2, accent: '#475569' },
];

export interface InnerElement15Preset {
  id: string;
  name: string;
  tagline: string;
  bgHex: string;
  fgHex: string;
  accentHex: string;
  patch: Partial<PortalInnerBlock>;
}

const INNER_15_ARCHETYPES: Array<{
  suffix: string;
  name: string;
  tagline: string;
  bgHex: string;
  fgHex: string;
  accentHex: string;
  buildPatch: () => Partial<PortalInnerBlock>;
}> = [
  { suffix: 'clean_light', name: 'Clean Light Card', tagline: 'Crisp white surface with balanced padding', bgHex: '#ffffff', fgHex: '#0f172a', accentHex: '#0f766e', buildPatch: () => ({ backgroundColor: '#ffffff', textColor: '#0f172a', buttonType: 'PRIMARY', buttonShape: 'DEFAULT', align: 'LEFT' }) },
  { suffix: 'centered_editorial', name: 'Centered Editorial', tagline: 'Centered alignment with refined contrast', bgHex: '#faf8f5', fgHex: '#1c1917', accentHex: '#b45309', buildPatch: () => ({ backgroundColor: '#faf8f5', textColor: '#1c1917', align: 'CENTER', buttonShape: 'PILL' }) },
  { suffix: 'soft_tint', name: 'Soft Mint Tint', tagline: 'Gentle tinted surface that stands out', bgHex: '#f0fdfa', fgHex: '#134e4a', accentHex: '#0d9488', buildPatch: () => ({ backgroundColor: '#f0fdfa', textColor: '#134e4a', buttonBgColor: '#0d9488', buttonTextColor: '#ffffff' }) },
  { suffix: 'warm_sand', name: 'Warm Sand Frame', tagline: 'Inviting hospitality cream tone', bgHex: '#fffbeb', fgHex: '#451a03', accentHex: '#d97706', buildPatch: () => ({ backgroundColor: '#fffbeb', textColor: '#451a03', buttonBgColor: '#b45309', buttonTextColor: '#ffffff' }) },
  { suffix: 'transparent_minimal', name: 'Borderless Minimal', tagline: 'Transparent background blending into section', bgHex: '#f8fafc', fgHex: '#0f172a', accentHex: '#334155', buildPatch: () => ({ transparentBg: true, align: 'LEFT' }) },
  { suffix: 'pill_accent', name: 'Rounded Pill Focus', tagline: 'Soft pill action styling with center focus', bgHex: '#eff6ff', fgHex: '#1e3a8a', accentHex: '#2563eb', buildPatch: () => ({ backgroundColor: '#eff6ff', textColor: '#1e3a8a', buttonShape: 'PILL', buttonBgColor: '#2563eb', buttonTextColor: '#ffffff', align: 'CENTER' }) },
  { suffix: 'dark_contrast', name: 'Deep Sanctuary Card', tagline: 'High-contrast slate accent element', bgHex: '#0f172a', fgHex: '#f8fafc', accentHex: '#38bdf8', buildPatch: () => ({ backgroundColor: '#0f172a', textColor: '#f8fafc', buttonBgColor: '#38bdf8', buttonTextColor: '#0f172a' }) },
  { suffix: 'floating_orbs', name: '3D Orbs Backdrop', tagline: 'Subtle animated orbs behind element', bgHex: '#ecfeff', fgHex: '#0f172a', accentHex: '#0891b2', buildPatch: () => ({ backgroundColor: '#ecfeff', textColor: '#0f172a', shapePresetId: 'floating_orbs_3d', shapeColor: '#06b6d4', shapeOpacity: 0.25 }) },
  { suffix: 'compact_half', name: 'Half-Width Split', tagline: '50% width ready for side-by-side layout', bgHex: '#ffffff', fgHex: '#0f172a', accentHex: '#4f46e5', buildPatch: () => ({ widthPct: 50, backgroundColor: '#ffffff', textColor: '#0f172a' }) },
  { suffix: 'outline_crisp', name: 'Crisp Outline Style', tagline: 'Clean outlined buttons & subtle tones', bgHex: '#ffffff', fgHex: '#18181b', accentHex: '#18181b', buildPatch: () => ({ backgroundColor: '#ffffff', textColor: '#18181b', buttonType: 'OUTLINE', buttonShape: 'SQUARE' }) },
  { suffix: 'rose_highlight', name: 'Grace Rose Accent', tagline: 'Soft rose tint ideal for announcements', bgHex: '#fff1f2', fgHex: '#881337', accentHex: '#e11d48', buildPatch: () => ({ backgroundColor: '#fff1f2', textColor: '#881337', alertTone: 'WARM', buttonBgColor: '#e11d48', buttonTextColor: '#ffffff' }) },
  { suffix: 'emerald_growth', name: 'Emerald Harvest', tagline: 'Fresh botanical tone for giving & milestones', bgHex: '#ecfdf5', fgHex: '#064e3b', accentHex: '#059669', buildPatch: () => ({ backgroundColor: '#ecfdf5', textColor: '#064e3b', alertTone: 'SUCCESS', buttonBgColor: '#059669', buttonTextColor: '#ffffff' }) },
  { suffix: 'wave_backdrop', name: 'Sanctuary Wave', tagline: 'Flowing wave shape accent inside card', bgHex: '#f8fafc', fgHex: '#0f172a', accentHex: '#0d9488', buildPatch: () => ({ backgroundColor: '#f8fafc', textColor: '#0f172a', shapePresetId: 'liquid_wave', shapeColor: '#0d9488', shapeOpacity: 0.22 }) },
  { suffix: 'wide_spotlight', name: 'Full-Width Spotlight', tagline: '100% span with centered bold emphasis', bgHex: '#f5f3ff', fgHex: '#3b0764', accentHex: '#7c3aed', buildPatch: () => ({ widthPct: 100, align: 'CENTER', backgroundColor: '#f5f3ff', textColor: '#3b0764', buttonSize: 'LG', buttonBgColor: '#7c3aed', buttonTextColor: '#ffffff' }) },
  { suffix: 'grid_architect', name: 'Architectural Grid', tagline: 'Fine geometric line backdrop with crisp contrast', bgHex: '#ffffff', fgHex: '#0f172a', accentHex: '#0284c7', buildPatch: () => ({ backgroundColor: '#ffffff', textColor: '#0f172a', shapePresetId: 'arch_grid', shapeColor: '#0284c7', shapeOpacity: 0.18 }) },
];

export function get15PresetsForInnerElement(type: PortalInnerBlockType): InnerElement15Preset[] {
  return INNER_15_ARCHETYPES.map(arch => ({
    id: `${type.toLowerCase()}__${arch.suffix}`,
    name: arch.name,
    tagline: arch.tagline,
    bgHex: arch.bgHex,
    fgHex: arch.fgHex,
    accentHex: arch.accentHex,
    patch: {
      stylePresetId: `${type.toLowerCase()}__${arch.suffix}`,
      ...arch.buildPatch(),
    },
  }));
}

export const WebsiteInnerElementGalleryModal: React.FC<{
  isOpen: boolean;
  initialType?: PortalInnerBlockType;
  onClose: () => void;
  onSelectElement: (type: PortalInnerBlockType, preset: InnerElement15Preset) => void;
  onStartDragElement?: (type: PortalInnerBlockType, preset: InnerElement15Preset) => void;
}> = ({ isOpen, initialType = 'TEXT', onClose, onSelectElement, onStartDragElement }) => {
  const [activeType, setActiveType] = useState<PortalInnerBlockType>(initialType);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (initialType) setActiveType(initialType);
  }, [initialType]);

  const presets = useMemo(() => {
    const list = get15PresetsForInnerElement(activeType);
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(p => p.name.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q));
  }, [activeType, search]);

  if (!isOpen) return null;

  const activeMeta =
    INNER_ELEMENT_20_CATALOG.find(item => item.type === activeType) || INNER_ELEMENT_20_CATALOG[0];
  const ActiveIcon = activeMeta.icon;

  const renderElementMiniPreview = (preset: InnerElement15Preset) => {
    const centered = preset.patch.align === 'CENTER';
    if (activeType === 'SEPARATOR') {
      return (
        <div className="w-full flex items-center gap-2">
          <div className="flex-1 h-0.5 rounded-full" style={{ backgroundColor: preset.accentHex }} />
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: preset.accentHex }} />
          <div className="flex-1 h-0.5 rounded-full" style={{ backgroundColor: preset.accentHex }} />
        </div>
      );
    }
    if (activeType === 'IMAGE') {
      return (
        <div className="w-full h-full rounded-lg overflow-hidden border border-black/10 relative">
          <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="w-full h-full object-cover" />
        </div>
      );
    }
    if (activeType === 'VIDEO') {
      return (
        <div className="w-full h-full rounded-lg bg-slate-900 relative overflow-hidden flex items-center justify-center">
          <img src={CHURCH_STOCK_PHOTOS.worship} alt="" className="absolute inset-0 w-full h-full object-cover opacity-55" />
          <div className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-white shadow" style={{ backgroundColor: preset.accentHex }}>
            <Play className="w-3 h-3 fill-current ml-0.5" />
          </div>
        </div>
      );
    }
    if (activeType === 'PROGRESS_BAR') {
      return (
        <div className="w-full space-y-1.5">
          <div className="flex items-center justify-between text-[9px] font-bold">
            <span>Building Fund</span>
            <span style={{ color: preset.accentHex }}>72%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-black/10 overflow-hidden">
            <div className="h-full w-[72%] rounded-full" style={{ backgroundColor: preset.accentHex }} />
          </div>
        </div>
      );
    }
    if (activeType === 'COUNTER') {
      return (
        <div className={`w-full ${centered ? 'text-center' : ''}`}>
          <div className="text-xl font-extrabold font-mono leading-none tabular-nums" style={{ color: preset.accentHex }}>
            1,450+
          </div>
          <div className="h-1.5 w-20 rounded-full opacity-55 mt-1.5" style={{ backgroundColor: preset.fgHex, marginInline: centered ? 'auto' : undefined }} />
        </div>
      );
    }
    if (activeType === 'COUNTDOWN') {
      return (
        <div className="grid grid-cols-4 gap-1 w-full">
          {[
            { v: '03', u: 'D' },
            { v: '14', u: 'H' },
            { v: '22', u: 'M' },
            { v: '09', u: 'S' },
          ].map(item => (
            <div key={item.u} className="rounded-md py-1 text-center border border-black/10" style={{ backgroundColor: 'rgba(255,255,255,0.65)' }}>
              <div className="text-[10px] font-extrabold font-mono leading-none" style={{ color: preset.accentHex }}>{item.v}</div>
              <div className="text-[7px] opacity-60 mt-0.5">{item.u}</div>
            </div>
          ))}
        </div>
      );
    }
    if (activeType === 'ACCORDION') {
      return (
        <div className="w-full space-y-1">
          {[0, 1].map(i => (
            <div key={i} className="h-5 rounded-md border border-black/10 px-2 flex items-center justify-between bg-white/55">
              <div className="h-1.5 w-2/3 rounded-full opacity-75" style={{ backgroundColor: preset.fgHex }} />
              <ChevronDown className="w-2.5 h-2.5 opacity-60" />
            </div>
          ))}
        </div>
      );
    }
    if (activeType === 'ICON_LIST') {
      return (
        <div className="w-full space-y-1.5">
          {[0, 1, 2].map(i => (
            <div key={i} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full flex items-center justify-center text-white shrink-0" style={{ backgroundColor: preset.accentHex }}>
                <Check className="w-2 h-2" />
              </span>
              <div className="h-1.5 flex-1 rounded-full opacity-70" style={{ backgroundColor: preset.fgHex }} />
            </div>
          ))}
        </div>
      );
    }
    if (activeType === 'BLOCKQUOTE') {
      return (
        <div className="w-full border-l-2 pl-2 space-y-1" style={{ borderColor: preset.accentHex }}>
          <div className="h-1.5 w-5/6 rounded-full opacity-80" style={{ backgroundColor: preset.fgHex }} />
          <div className="h-1.5 w-3/5 rounded-full opacity-50" style={{ backgroundColor: preset.fgHex }} />
          <div className="h-1 w-10 rounded-full mt-1" style={{ backgroundColor: preset.accentHex }} />
        </div>
      );
    }
    if (activeType === 'SOCIAL_MEDIA' || activeType === 'SHARE') {
      return (
        <div className={`flex items-center gap-1.5 w-full ${centered ? 'justify-center' : ''}`}>
          {['#ef4444', '#ec4899', '#2563eb', '#10b981'].map(c => (
            <span key={c} className="w-5 h-5 rounded-full shadow-2xs" style={{ backgroundColor: c }} />
          ))}
        </div>
      );
    }
    if (activeType === 'MAP') {
      return (
        <div className="w-full h-full rounded-lg border border-black/10 relative overflow-hidden flex items-center justify-center bg-slate-200">
          <div className="absolute inset-0 opacity-45" style={{ backgroundImage: 'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)', backgroundSize: '12px 12px' }} />
          <span className="relative z-10 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: preset.accentHex }}>
            <MapPin className="w-3 h-3" />
          </span>
        </div>
      );
    }
    if (activeType === 'DONATION_INLINE') {
      return (
        <div className="w-full space-y-1.5">
          <div className="grid grid-cols-3 gap-1">
            {['$25', '$50', '$100'].map((amt, i) => (
              <div
                key={amt}
                className="h-5 rounded flex items-center justify-center text-[8px] font-bold border"
                style={i === 1 ? { backgroundColor: preset.accentHex, color: '#fff', borderColor: preset.accentHex } : { borderColor: 'rgba(148,163,184,0.4)' }}
              >
                {amt}
              </div>
            ))}
          </div>
          <div className="h-3.5 w-full rounded" style={{ backgroundColor: preset.accentHex }} />
        </div>
      );
    }

    return (
      <>
        <div className={`flex items-center gap-1.5 ${centered ? 'justify-center' : ''}`}>
          <ActiveIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[11px] font-extrabold truncate">{activeMeta.label}</span>
        </div>
        <div
          className={`h-1.5 rounded-full opacity-40 ${centered ? 'w-3/4 mx-auto' : 'w-4/5'}`}
          style={{ backgroundColor: preset.fgHex }}
        />
        <div className={`mt-1 flex ${centered ? 'justify-center' : ''}`}>
          <span
            className={`px-2.5 py-0.5 text-[9px] font-bold ${
              preset.patch.buttonShape === 'PILL'
                ? 'rounded-full'
                : preset.patch.buttonShape === 'SQUARE'
                ? 'rounded-none'
                : 'rounded-md'
            }`}
            style={
              preset.patch.buttonType === 'OUTLINE'
                ? { border: `1px solid ${preset.accentHex}`, color: preset.accentHex }
                : { backgroundColor: preset.accentHex, color: '#ffffff' }
            }
          >
            {activeType === 'APPOINTMENT_BTN'
              ? 'Book Now'
              : activeType === 'BUTTON'
              ? 'Action CTA'
              : 'Preview'}
          </span>
        </div>
      </>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[260] bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl h-[88vh] rounded-2xl bg-white dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 shadow-2xl flex flex-col overflow-hidden text-velaza-900 dark:text-neutral-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Crisp Header */}
        <div className="px-5 py-3.5 border-b border-velaza-200 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-900/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
              style={{ backgroundColor: activeMeta.accent }}
            >
              <ActiveIcon className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                {activeMeta.label} — 15 Visual Element Styles
              </h2>
              <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                Choose a content element on the left, then click or drag any style straight into a section on your canvas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search element styles..."
                className="h-8 pl-8 pr-3 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs text-velaza-900 dark:text-white w-48 focus:outline-none focus:border-velaza-700"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close element gallery"
              className="w-8 h-8 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center justify-center text-velaza-600 dark:text-neutral-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Unified Two-Pane Body: Vertical Left Sidebar (All 20 Elements) + Right Visual Grid */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          <aside className="sm:w-60 lg:w-64 shrink-0 border-b sm:border-b-0 sm:border-r border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-900/50 p-2.5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto custom-scrollbar">
            <div className="hidden sm:flex items-center justify-between px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              <span>Content Elements</span>
              <span className="tabular-nums">{INNER_ELEMENT_20_CATALOG.length}</span>
            </div>
            {INNER_ELEMENT_20_CATALOG.map(item => {
              const Icon = item.icon;
              const selected = item.type === activeType;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setActiveType(item.type)}
                  className={`px-2.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-between gap-2 whitespace-nowrap sm:w-full text-left transition-all cursor-pointer shrink-0 ${
                    selected
                      ? 'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 shadow-xs'
                      : 'text-velaza-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800/80'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: selected ? 'rgba(255,255,255,0.18)' : `${item.accent}18`,
                        color: selected ? 'currentColor' : item.accent,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span
                    className={`hidden sm:inline-block text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                      selected
                        ? 'bg-white/20 dark:bg-black/15 text-current'
                        : 'bg-velaza-200/60 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400'
                    }`}
                  >
                    15
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right Pane: 15 Visual Style Cards */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-velaza-50/20 dark:bg-neutral-950/30 custom-scrollbar">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {presets.map((preset, idx) => (
                <div
                  key={preset.id}
                  role="button"
                  tabIndex={0}
                  draggable
                  onDragStart={e => {
                    e.dataTransfer.setData('application/x-cfb-inner-type', activeType);
                    e.dataTransfer.setData(
                      'application/x-cfb-inner-preset',
                      JSON.stringify({ innerType: activeType, patch: preset.patch })
                    );
                    e.dataTransfer.effectAllowed = 'copy';
                    onStartDragElement?.(activeType, preset);
                    window.setTimeout(() => onClose(), 0);
                  }}
                  onClick={() => {
                    onSelectElement(activeType, preset);
                    onClose();
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectElement(activeType, preset);
                      onClose();
                    }
                  }}
                  className="group rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900/70 p-3 text-left hover:border-velaza-700 dark:hover:border-neutral-500 hover:shadow-md transition-all cursor-pointer flex flex-col gap-2.5"
                >
                  {/* Crisp Element-Specific Visual Live Thumbnail */}
                  <div
                    className="h-24 rounded-xl border border-black/8 p-3 flex flex-col justify-center gap-1.5 relative overflow-hidden"
                    style={{ backgroundColor: preset.bgHex, color: preset.fgHex }}
                  >
                    {preset.patch.shapePresetId && (
                      <div
                        className="absolute -right-4 -bottom-4 w-16 h-16 rounded-full opacity-25 blur-sm"
                        style={{ backgroundColor: preset.accentHex }}
                      />
                    )}
                    <div className="relative z-10 w-full h-full flex flex-col justify-center gap-1.5">
                      {renderElementMiniPreview(preset)}
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-velaza-900 dark:text-white flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-velaza-400 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="truncate">{preset.name}</span>
                      </div>
                      <div className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                        {preset.tagline}
                      </div>
                    </div>
                    <span className="text-velaza-400 group-hover:text-velaza-700 dark:group-hover:text-white p-0.5 shrink-0">
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

