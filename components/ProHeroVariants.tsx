import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Heart,
  MapPin,
  Navigation,
  Sparkles,
  Star,
  Sun,
  Users,
} from 'lucide-react';
import { PortalThemeTokens, PortalWebsiteSection } from '../types';
import { CHURCH_STOCK_PHOTOS, DEFAULT_STREAM_HERO_IMAGES } from '../utils/websiteBuilderTemplates';
import MaskedHeading from './MaskedHeading';

export const PRO_HERO_LAYOUT_IDS = new Set<string>([
  'GALLERY_WALL',
  'ARCH_DRIFT',
  'ROUTE_MAP',
  'CORNER_CUTOUT',
  'CARD_STACK',
  'INLINE_PHOTOS',
  'STORY_LOGOS',
  'SOFT_FADE',
  'PORTRAIT_DIAL',
  'ACCORDION_SPLIT',
  'PARTICLE_WAVES',
  'DIGIT_FLAME',
  'SUNLIT_SHADOW',
  'MASKED_HEADING',
]);

export function isProHeroLayout(layout?: string): boolean {
  return Boolean(layout && PRO_HERO_LAYOUT_IDS.has(layout));
}

export interface ProHeroVariantsProps {
  sec: PortalWebsiteSection;
  editable: boolean;
  isMobileViewport: boolean;
  sectionIsDark: boolean;
  primaryColor: string;
  accentColor: string;
  inkColor: string;
  themeTokens: PortalThemeTokens;
  primaryBtnStyle: React.CSSProperties;
  secondaryBtnStyle: React.CSSProperties;
  heroPhotoBg?: string;
  sectionBg?: string;
  serviceTimes: string;
  locationAddress: string;
  navigateTarget: (target?: string) => void;
  onInlineUpdateSection?: (
    sectionId: string,
    patch: Partial<PortalWebsiteSection>,
    cfgPatch?: Partial<NonNullable<PortalWebsiteSection['config']>>
  ) => void;
  renderTitleNode?: () => React.ReactNode;
  renderSubtitleNode?: () => React.ReactNode;
  ctaGroup: React.ReactNode;
  prefersReducedMotion: boolean;
}

/* ============================================================================
   Particle Waves Canvas (Hero 34)
   ============================================================================ */
const ParticleWavesCanvas: React.FC<{
  accentColor: string;
  inkColor: string;
  sectionIsDark: boolean;
  swellIntensity: number;
  paused: boolean;
}> = ({ accentColor, inkColor, sectionIsDark, swellIntensity, paused }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inViewRef = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;
    let t = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth || 640;
      height = parent.clientHeight || 260;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const io = new IntersectionObserver(
      entries => {
        inViewRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const draw = () => {
      if (!paused && inViewRef.current) {
        t += 0.022;
      }
      ctx.clearRect(0, 0, width, height);

      const cols = Math.max(24, Math.min(54, Math.floor(width / 18)));
      const rows = 14;
      const horizonY = height * 0.14;
      const baseH = height * 0.84;
      const waveAmp = 14 + swellIntensity * 12;

      for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1);
        const persp = 0.35 + depth * 0.95;
        const yBase = horizonY + Math.pow(depth, 1.35) * baseH;

        for (let c = 0; c < cols; c++) {
          const nx = c / (cols - 1) - 0.5;
          const x = width * 0.5 + nx * width * (0.62 + depth * 0.68);
          const wave =
            Math.sin(c * 0.28 + t * 1.4 + r * 0.45) * Math.cos(r * 0.35 - t * 0.85);
          const y = yBase + wave * waveAmp * (0.45 + depth * 0.55);

          const radius = (0.9 + depth * 2.1) * (1 + Math.max(0, wave) * 0.45);
          const highlight = Math.max(0, wave);

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          if (highlight > 0.45) {
            ctx.fillStyle = accentColor;
            ctx.globalAlpha = Math.min(0.95, (0.28 + depth * 0.65) * persp);
          } else {
            ctx.fillStyle = sectionIsDark ? '#ffffff' : inkColor;
            ctx.globalAlpha = Math.min(0.55, (0.1 + depth * 0.32) * persp);
          }
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (!paused) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [accentColor, inkColor, sectionIsDark, swellIntensity, paused]);

  return <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />;
};

/* ============================================================================
   Digit Flame Canvas (Hero 30)
   ============================================================================ */
const DigitFlameCanvas: React.FC<{
  accentColor: string;
  sectionIsDark: boolean;
  inkColor: string;
  intensityPct: number;
  paused: boolean;
}> = ({ accentColor, sectionIsDark, inkColor, intensityPct, paused }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inViewRef = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;

    interface EmberDigit {
      x: number;
      y: number;
      vy: number;
      vx: number;
      char: string;
      alpha: number;
      size: number;
      hot: boolean;
    }

    const chars = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+'];
    const particles: EmberDigit[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth || 420;
      height = parent.clientHeight || 340;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seed = (count: number) => {
      particles.length = 0;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: width * (0.14 + Math.random() * 0.72),
          y: height * (0.2 + Math.random() * 0.8),
          vy: -(0.45 + Math.random() * 1.4),
          vx: (Math.random() - 0.5) * 0.4,
          char: chars[Math.floor(Math.random() * chars.length)],
          alpha: 0.25 + Math.random() * 0.75,
          size: 11 + Math.floor(Math.random() * 11),
          hot: Math.random() > 0.32,
        });
      }
    };

    resize();
    seed(Math.max(40, Math.round(40 + (intensityPct / 100) * 65)));

    const ro = new ResizeObserver(() => {
      resize();
      seed(Math.max(40, Math.round(40 + (intensityPct / 100) * 65)));
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const io = new IntersectionObserver(
      entries => {
        inViewRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Flame core radial glow
      const glow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.88,
        10,
        width * 0.5,
        height * 0.55,
        Math.max(width, height) * (0.35 + (intensityPct / 100) * 0.32)
      );
      glow.addColorStop(0, `${accentColor}44`);
      glow.addColorStop(0.55, `${accentColor}16`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const speedMult = 0.6 + (intensityPct / 100) * 1.15;
      const heightReach = 0.28 + (1 - intensityPct / 100) * 0.45;

      for (const p of particles) {
        if (!paused && inViewRef.current) {
          p.y += p.vy * speedMult;
          p.x += p.vx + Math.sin(p.y * 0.03) * 0.25;
          if (Math.random() < 0.04) {
            p.char = chars[Math.floor(Math.random() * chars.length)];
          }
          if (p.y < height * heightReach * 0.5 || p.alpha <= 0.05) {
            p.x = width * (0.2 + Math.random() * 0.6);
            p.y = height * (0.88 + Math.random() * 0.12);
            p.alpha = 0.7 + Math.random() * 0.3;
          }
        }
        const fadeFactor = Math.max(0, Math.min(1, (p.y - height * 0.12) / (height * 0.72)));
        ctx.font = `700 ${p.size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = p.hot ? accentColor : sectionIsDark ? '#f8fafc' : inkColor;
        ctx.globalAlpha = p.alpha * fadeFactor * (0.4 + (intensityPct / 100) * 0.6);
        ctx.fillText(p.char, p.x, p.y);
      }
      ctx.globalAlpha = 1;

      if (!paused) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [accentColor, sectionIsDark, inkColor, intensityPct, paused]);

  return <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />;
};

/* ============================================================================
   PRO HERO VARIANTS DISPATCHER (14 LAYOUTS)
   ============================================================================ */
export const ProHeroVariants: React.FC<ProHeroVariantsProps> = ({
  sec,
  editable,
  isMobileViewport,
  sectionIsDark,
  primaryColor,
  accentColor,
  inkColor,
  themeTokens,
  primaryBtnStyle,
  secondaryBtnStyle,
  heroPhotoBg,
  sectionBg,
  serviceTimes,
  locationAddress,
  navigateTarget,
  onInlineUpdateSection,
  renderTitleNode,
  renderSubtitleNode,
  ctaGroup,
  prefersReducedMotion,
}) => {
  const cfg = sec.config || {};
  const layout = cfg.heroLayout || 'GALLERY_WALL';
  const surfaceHex = sectionBg || (sectionIsDark ? '#0f172a' : '#ffffff');
  const heroImg = heroPhotoBg || cfg.imageUrl || CHURCH_STOCK_PHOTOS.worship;

  const images = useMemo(() => {
    const custom = cfg.proHeroImages && cfg.proHeroImages.length > 0 ? cfg.proHeroImages : [];
    const fallback = [
      CHURCH_STOCK_PHOTOS.worship,
      CHURCH_STOCK_PHOTOS.sanctuary,
      CHURCH_STOCK_PHOTOS.fellowship,
      CHURCH_STOCK_PHOTOS.bible,
      CHURCH_STOCK_PHOTOS.doors,
      ...DEFAULT_STREAM_HERO_IMAGES,
    ];
    return Array.from({ length: 12 }, (_, idx) => custom[idx] || fallback[idx % fallback.length]);
  }, [cfg.proHeroImages]);

  const items = useMemo(() => {
    if (cfg.proHeroItems && cfg.proHeroItems.length > 0) {
      return cfg.proHeroItems;
    }
    return [
      {
        id: 'pro-1',
        title: 'Sunday Worship',
        subtitle: '9:00 AM & 11:00 AM',
        description: 'Christ-centered liturgy, live acoustic & choral worship, and practical Scripture.',
        imageUrl: images[0],
        badge: 'Worship',
      },
      {
        id: 'pro-2',
        title: 'Home Groups',
        subtitle: 'Wednesdays Across the City',
        description: 'Neighborhood tables where friendships deepen around shared meals and prayer.',
        imageUrl: images[2],
        badge: 'Connect',
      },
      {
        id: 'pro-3',
        title: 'Local Care & Missions',
        subtitle: 'Serving 180+ Families Weekly',
        description: 'Mobile pantry, tutoring, and benevolent meals partnering with nearby schools.',
        imageUrl: images[4],
        badge: 'Serve',
      },
      {
        id: 'pro-4',
        title: 'Kids & Youth Nights',
        subtitle: 'Every Sunday & Friday',
        description: 'Safe, joyful rooms crafted for nursery through high school discipleship.',
        imageUrl: images[3],
        badge: 'Grow',
      },
    ];
  }, [cfg.proHeroItems, images]);

  // Interactive local states shared across Pro layouts
  const [routeOrigin, setRouteOrigin] = useState('Downtown Station');
  const [routeDrawKey, setRouteDrawKey] = useState(0);
  const [cardIdx, setCardIdx] = useState(0);
  const [dragDx, setDragDx] = useState(0);
  const dragStartRef = useRef<number | null>(null);
  const [storyIdx, setStoryIdx] = useState(0);
  const [dialIdx, setDialIdx] = useState(1);
  const [accordionIdx, setAccordionIdx] = useState(0);
  const [campusIdx, setCampusIdx] = useState(0);
  const [impactLevel, setImpactLevel] = useState(68);
  const [sunlitCardIdx, setSunlitCardIdx] = useState(0);
  const [sunTilt, setSunTilt] = useState({ x: 0, y: 0 });
  const [archPaused, setArchPaused] = useState(false);

  // 1. GALLERY_WALL (Hero 51) — Split hero with angled 3D wall of receding prints
  if (layout === 'GALLERY_WALL') {
    return (
      <div
        className={`grid gap-8 lg:gap-12 items-center ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        <div
          className={`relative overflow-hidden rounded-3xl ${
            isMobileViewport ? 'h-[260px]' : 'lg:col-span-6 h-[380px] lg:h-[440px]'
          }`}
          style={{
            perspective: '1150px',
            backgroundColor: surfaceHex,
          }}
        >
          <div
            className="w-full h-full grid grid-cols-3 gap-3 p-3"
            style={{
              transform: 'rotateY(22deg) rotateX(5deg) scale(1.06)',
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
            }}
          >
            {images.slice(0, 12).map((src, idx) => (
              <div
                key={`gw-${idx}`}
                className="aspect-[16/10] rounded-xl overflow-hidden shadow-lg border transition-transform duration-500 hover:scale-105"
                style={{
                  borderColor: sectionIsDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)',
                }}
              >
                <img
                  src={src}
                  alt={`Sanctuary gallery ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
          {/* Soft feather edge blending receding wall into sectionBg */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(90deg, transparent 52%, ${surfaceHex} 100%), linear-gradient(180deg, ${surfaceHex}cc 0%, transparent 18%, transparent 82%, ${surfaceHex}cc 100%)`,
            }}
          />
        </div>

        <div className={`space-y-5 ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-70">
            <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
            <span>{serviceTimes}</span>
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>
      </div>
    );
  }

  // 2. ARCH_DRIFT (Hero 50) — Wall of drifting portrait photo columns behind an arched doorway
  if (layout === 'ARCH_DRIFT') {
    const colIndices = [0, 1, 2, 3, 4, 5];
    const shouldPause = archPaused || prefersReducedMotion;
    return (
      <div
        className="relative rounded-3xl overflow-hidden min-h-[440px] sm:min-h-[510px] flex items-center justify-center px-4 py-12 border"
        style={{
          borderColor: sectionIsDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
          backgroundColor: surfaceHex,
        }}
        onMouseEnter={() => setArchPaused(true)}
        onMouseLeave={() => setArchPaused(false)}
      >
        <style>{`
          @keyframes archDriftUp {
            0% { transform: translateY(0%); }
            100% { transform: translateY(-50%); }
          }
          @keyframes archDriftDown {
            0% { transform: translateY(-50%); }
            100% { transform: translateY(0%); }
          }
        `}</style>
        <div
          className={`absolute inset-0 grid gap-3 px-3 opacity-85 ${
            isMobileViewport ? 'grid-cols-3' : 'grid-cols-6'
          }`}
        >
          {colIndices.map(col => {
            const colImgs = [
              images[col % images.length],
              images[(col + 3) % images.length],
              images[(col + 5) % images.length],
            ];
            return (
              <div key={`arch-col-${col}`} className="overflow-hidden h-full">
                <div
                  className="flex flex-col gap-3"
                  style={{
                    animation: `${col % 2 === 0 ? 'archDriftUp' : 'archDriftDown'} ${
                      22 + (col % 3) * 5
                    }s linear infinite`,
                    animationPlayState: shouldPause ? 'paused' : 'running',
                  }}
                >
                  {[...colImgs, ...colImgs].map((src, i) => (
                    <div
                      key={`arch-tile-${col}-${i}`}
                      className="aspect-[3/4] rounded-xl overflow-hidden shadow-sm shrink-0"
                    >
                      <img src={src} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Soft edge vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 50%, transparent 25%, ${surfaceHex}bb 100%)`,
          }}
        />

        {/* Arched Sanctuary Doorway */}
        <div
          className="relative z-10 w-full max-w-md sm:max-w-lg rounded-t-full rounded-b-3xl px-7 sm:px-10 pt-14 pb-9 text-center space-y-4 shadow-2xl border"
          style={{
            backgroundColor: surfaceHex,
            borderColor: sectionIsDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)',
          }}
        >
          <div className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: accentColor }}>
            {serviceTimes}
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          <div className="flex justify-center pt-1">{ctaGroup}</div>
        </div>
      </div>
    );
  }

  // 3. ROUTE_MAP (Hero 55) — Church Visit Map with address field & animated path to campus pin
  if (layout === 'ROUTE_MAP') {
    const mapBg = sectionIsDark ? '#111827' : '#f1f5f9';
    const roadStroke = sectionIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.09)';
    const parkFill = sectionIsDark ? 'rgba(16,185,129,0.12)' : 'rgba(16,185,129,0.16)';
    const waterFill = sectionIsDark ? 'rgba(56,189,248,0.14)' : 'rgba(56,189,248,0.22)';

    return (
      <div
        className="relative rounded-3xl overflow-hidden border p-6 sm:p-10 min-h-[430px] flex items-center"
        style={{
          backgroundColor: mapBg,
          borderColor: sectionIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.09)',
        }}
      >
        <style>{`
          @keyframes routeDrawLine {
            0% { stroke-dashoffset: 640; }
            100% { stroke-dashoffset: 0; }
          }
        `}</style>

        {/* Interactive Crisp Street Map SVG */}
        <svg
          viewBox="0 0 900 440"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {/* Park & River */}
          <path
            d="M 560 0 Q 620 140 540 240 T 620 440 L 900 440 L 900 0 Z"
            fill={waterFill}
          />
          <rect x="440" y="60" width="160" height="120" rx="28" fill={parkFill} />
          <rect x="650" y="230" width="180" height="140" rx="24" fill={parkFill} />

          {/* City Street Grid */}
          {[70, 150, 230, 310, 385].map(y => (
            <line key={`h-${y}`} x1="0" y1={y} x2="900" y2={y} stroke={roadStroke} strokeWidth="7" />
          ))}
          {[140, 290, 440, 590, 740].map(x => (
            <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="440" stroke={roadStroke} strokeWidth="7" />
          ))}

          {/* Animated Route to Church Campus Pin */}
          <path
            key={`route-${routeDrawKey}`}
            d="M 420 365 L 440 310 L 590 310 L 590 150 L 740 150 L 740 112"
            fill="none"
            stroke={accentColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="640"
            style={{
              animation: prefersReducedMotion ? 'none' : 'routeDrawLine 1.8s cubic-bezier(0.22,1,0.36,1) forwards',
            }}
          />
          {/* Origin Pulse Dot */}
          <circle cx="420" cy="365" r="7" fill={primaryColor} />
          {/* Destination Church Pin */}
          <circle cx="740" cy="112" r="16" fill={`${accentColor}30`} />
          <circle cx="740" cy="112" r="8" fill={accentColor} />
        </svg>

        {/* Left Frost Scrim for Editorial Readability */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: isMobileViewport
              ? `linear-gradient(180deg, ${surfaceHex}ee 0%, ${surfaceHex}aa 65%, transparent 100%)`
              : `linear-gradient(90deg, ${surfaceHex}f5 0%, ${surfaceHex}dc 46%, transparent 82%)`,
          }}
        />

        {/* Editorial Form Card */}
        <div className="relative z-10 max-w-lg space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: accentColor }}>
            <MapPin className="w-3.5 h-3.5" />
            <span>{locationAddress}</span>
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}

          <form
            onSubmit={e => {
              e.preventDefault();
              setRouteDrawKey(k => k + 1);
            }}
            className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-1.5 rounded-full border shadow-sm max-w-md"
            style={{
              backgroundColor: surfaceHex,
              borderColor: sectionIsDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)',
            }}
          >
            <Navigation className="w-4 h-4 ml-3 shrink-0 opacity-60" />
            <input
              type="text"
              value={routeOrigin}
              onChange={e => setRouteOrigin(e.target.value)}
              placeholder="Where are you visiting from?"
              className="flex-1 min-w-0 bg-transparent text-sm px-2 py-1.5 focus:outline-none"
              style={{ color: inkColor }}
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full text-xs font-bold text-white shrink-0 transition-transform active:scale-95"
              style={{ backgroundColor: accentColor }}
            >
              Get Directions
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-3 text-xs opacity-80 pt-1">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5" style={{ color: accentColor }} />
              {serviceTimes}
            </span>
            <span>·</span>
            <span>Route from {routeOrigin || 'Your Neighborhood'} (~12 min)</span>
          </div>
          {ctaGroup}
        </div>
      </div>
    );
  }

  // 4. CORNER_CUTOUT (Hero 47) — Full photo with concave top-left architectural cutout panel
  if (layout === 'CORNER_CUTOUT') {
    return (
      <div className="relative rounded-3xl overflow-hidden min-h-[420px] sm:min-h-[490px] shadow-xl">
        <img
          src={heroImg}
          alt={sec.title || 'Sanctuary Worship'}
          className="w-full h-full min-h-[420px] sm:min-h-[490px] object-cover"
        />
        {/* Concave L-Shaped Top-Left Panel */}
        <div
          className="relative sm:absolute sm:top-0 sm:left-0 max-w-lg rounded-br-3xl p-6 sm:p-9 space-y-4"
          style={{ backgroundColor: surfaceHex }}
        >
          {/* Concave Right Fillet SVG */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            className="hidden sm:block absolute top-0 -right-[27px]"
            aria-hidden="true"
          >
            <path d="M0,0 L28,0 A28,28 0 0,0 0,28 Z" fill={surfaceHex} />
          </svg>
          {/* Concave Bottom Fillet SVG */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            className="hidden sm:block absolute -bottom-[27px] left-0"
            aria-hidden="true"
          >
            <path d="M0,0 L28,0 A28,28 0 0,0 0,28 Z" fill={surfaceHex} />
          </svg>

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span
              className="px-2.5 py-1 rounded-full"
              style={{
                backgroundColor: `${accentColor}1f`,
                color: accentColor,
              }}
            >
              {serviceTimes}
            </span>
            <span className="opacity-70">{locationAddress}</span>
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>
      </div>
    );
  }

  // 5. CARD_STACK (Hero 49) — Interactive draggable 4-card photo deck
  if (layout === 'CARD_STACK') {
    const deck = items.slice(0, 4);
    const activeItem = deck[cardIdx % deck.length];
    const nextCard = () => setCardIdx(prev => (prev + 1) % deck.length);
    const prevCard = () => setCardIdx(prev => (prev - 1 + deck.length) % deck.length);

    return (
      <div
        className={`grid gap-8 lg:gap-12 items-center ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        <div className={`space-y-5 ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          <div className="text-xs font-semibold uppercase tracking-widest opacity-70">
            {serviceTimes} · {locationAddress}
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>

        <div className={`flex flex-col items-center ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          <div className="relative w-full max-w-sm h-[320px] sm:h-[360px] select-none touch-pan-y">
            {deck.map((item, idx) => {
              const offset = (idx - cardIdx + deck.length) % deck.length;
              const isFront = offset === 0;
              const translateY = -offset * 14;
              const scale = 1 - offset * 0.055;
              const rotate = offset === 0 ? dragDx * 0.05 : (offset % 2 === 0 ? 2 : -2) * offset;

              return (
                <div
                  key={item.id || idx}
                  onPointerDown={e => {
                    if (!isFront) return;
                    dragStartRef.current = e.clientX;
                  }}
                  onPointerMove={e => {
                    if (!isFront || dragStartRef.current === null) return;
                    setDragDx(e.clientX - dragStartRef.current);
                  }}
                  onPointerUp={() => {
                    if (!isFront) return;
                    if (Math.abs(dragDx) > 48) {
                      nextCard();
                    }
                    dragStartRef.current = null;
                    setDragDx(0);
                  }}
                  onPointerLeave={() => {
                    dragStartRef.current = null;
                    setDragDx(0);
                  }}
                  className="absolute inset-x-0 bottom-0 h-[285px] sm:h-[315px] rounded-3xl overflow-hidden shadow-2xl border cursor-grab active:cursor-grabbing transition-all duration-300"
                  style={{
                    zIndex: deck.length - offset,
                    opacity: offset > 3 ? 0 : 1 - offset * 0.14,
                    transform: `translateX(${isFront ? dragDx : 0}px) translateY(${translateY}px) scale(${scale}) rotate(${rotate}deg)`,
                    borderColor: sectionIsDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.9)',
                  }}
                >
                  <img
                    src={item.imageUrl || images[idx]}
                    alt={item.title}
                    className="w-full h-full object-cover pointer-events-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <div className="text-[11px] font-bold uppercase tracking-wider opacity-85">
                      {item.subtitle || item.badge}
                    </div>
                    <div className="text-base font-bold">{item.title}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between w-full max-w-sm mt-4 px-1">
            <span className="text-xs font-medium opacity-75 truncate pr-3">
              {activeItem?.description || activeItem?.title}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={prevCard}
                className="w-9 h-9 rounded-full border flex items-center justify-center transition-colors hover:opacity-80"
                style={{
                  borderColor: sectionIsDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.15)',
                }}
                aria-label="Previous card"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextCard}
                className="w-9 h-9 rounded-full border flex items-center justify-center transition-colors hover:opacity-80"
                style={{
                  borderColor: sectionIsDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.15)',
                }}
                aria-label="Next card"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 6. INLINE_PHOTOS (Hero 45) — Display headline with inline photo pills & campus strip
  if (layout === 'INLINE_PHOTOS') {
    const inlinePills = images.slice(0, 3);
    const pillClasses =
      'inline-block align-middle w-16 sm:w-24 h-10 sm:h-13 rounded-2xl overflow-hidden mx-2 shadow-md border border-white/40 -translate-y-1 transition-transform hover:scale-105';
    return (
      <div className="space-y-8 py-4">
        <div className="max-w-4xl space-y-5">
          <div className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: accentColor }}>
            {serviceTimes}
          </div>
          <h1
            className="text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.15] tracking-tight"
            style={{ fontFamily: themeTokens.headingFont }}
          >
            <span>Gather in</span>
            <span className={pillClasses}>
              <img src={inlinePills[0]} alt="Worship" className="w-full h-full object-cover" />
            </span>
            <span>faith, grow in</span>
            <span className={pillClasses}>
              <img src={inlinePills[1]} alt="Fellowship" className="w-full h-full object-cover" />
            </span>
            <span>community, &amp; serve</span>
            <span className={pillClasses}>
              <img src={inlinePills[2]} alt="Outreach" className="w-full h-full object-cover" />
            </span>
            <span>our city together.</span>
          </h1>
          {editable && (
            <div className="opacity-80 text-xs">{renderTitleNode?.()}</div>
          )}
          <div className="max-w-2xl">{renderSubtitleNode?.()}</div>
          {ctaGroup}
        </div>

        <div
          className={`grid gap-5 pt-6 border-t ${
            isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
          }`}
          style={{
            borderColor: sectionIsDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)',
          }}
        >
          {[
            { icon: Clock, label: 'Sunday Gatherings', value: serviceTimes },
            { icon: MapPin, label: 'Main Sanctuary', value: locationAddress },
            { icon: Users, label: 'Kids & Youth', value: 'Check-in opens 20 min prior' },
          ].map((meta, idx) => (
            <div key={idx} className="flex items-start gap-3">
              <meta.icon className="w-4 h-4 mt-0.5 shrink-0" style={{ color: accentColor }} />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider opacity-60">{meta.label}</div>
                <div className="text-sm font-medium mt-0.5">{meta.value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 7. STORY_LOGOS (Hero 44) — Split hero with 3-card testimony carousel + 6 ministry selectors
  if (layout === 'STORY_LOGOS') {
    const ministries = [
      { id: 'm1', label: 'Worship', quote: '"Our Sunday mornings feel honest, peaceful, and deeply rooted in grace."', author: 'Hannah M., Choir Lead', img: images[0] },
      { id: 'm2', label: 'Kids', quote: '"Our children sprint into class every Sunday asking when we come back."', author: 'David & Priya K.', img: images[3] },
      { id: 'm3', label: 'Youth', quote: '"Friday youth nights gave our teens mentors who genuinely listen."', author: 'Caleb R., Student Mentor', img: images[1] },
      { id: 'm4', label: 'Groups', quote: '"We moved to town knowing nobody and found lifelong family in a week."', author: 'Rachel T., Home Group', img: images[2] },
      { id: 'm5', label: 'Care', quote: '"When our family needed meals and prayer, thirty neighbors showed up."', author: 'Marcus L., Deacon Team', img: images[4] },
      { id: 'm6', label: 'Outreach', quote: '"Serving beside local schools turned our Sundays into everyday purpose."', author: 'Elena S., Missions', img: images[5] },
    ];
    const active = ministries[storyIdx % ministries.length];
    const prev = ministries[(storyIdx - 1 + ministries.length) % ministries.length];
    const next = ministries[(storyIdx + 1) % ministries.length];

    return (
      <div
        className={`grid gap-8 lg:gap-12 items-center ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        <div
          className={`rounded-3xl p-5 sm:p-6 border space-y-5 ${
            isMobileViewport ? '' : 'lg:col-span-6'
          }`}
          style={{
            backgroundColor: sectionIsDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.03)',
            borderColor: sectionIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)',
          }}
        >
          {/* 3-Card Depth Testimony Stage */}
          <div className="relative h-[225px] flex items-center justify-center overflow-hidden">
            <div className="absolute left-3 w-36 h-[185px] rounded-2xl overflow-hidden opacity-45 scale-90 -rotate-3">
              <img src={prev.img} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="absolute right-3 w-36 h-[185px] rounded-2xl overflow-hidden opacity-45 scale-90 rotate-3">
              <img src={next.img} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="relative z-10 w-[82%] max-w-xs h-[215px] rounded-2xl overflow-hidden shadow-2xl border border-white/25">
              <img src={active.img} alt={active.label} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute bottom-3.5 left-4 right-4 text-white space-y-1">
                <p className="text-xs leading-snug font-medium">{active.quote}</p>
                <div className="text-[11px] font-bold opacity-80">{active.author}</div>
              </div>
            </div>
          </div>

          {/* 6 Ministry Selectors */}
          <div className="grid grid-cols-3 gap-2">
            {ministries.map((m, idx) => {
              const selected = idx === storyIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setStoryIdx(idx)}
                  className="px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: selected
                      ? accentColor
                      : sectionIsDark
                      ? 'rgba(255,255,255,0.06)'
                      : '#ffffff',
                    color: selected ? '#ffffff' : inkColor,
                    borderColor: selected
                      ? accentColor
                      : sectionIsDark
                      ? 'rgba(255,255,255,0.12)'
                      : 'rgba(15,23,42,0.1)',
                  }}
                >
                  <Heart className="w-3 h-3" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className={`space-y-5 ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          <div className="text-xs font-bold uppercase tracking-widest" style={{ color: accentColor }}>
            Stories From Our Parish
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>
      </div>
    );
  }

  // 8. SOFT_FADE (Hero 43) — Split hero with avatar proof stack & horizontally dissolved edge photo
  if (layout === 'SOFT_FADE') {
    return (
      <div
        className={`grid gap-8 items-center ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        <div className={`space-y-5 ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          <div className="text-xs font-semibold uppercase tracking-widest opacity-70">
            {serviceTimes}
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex -space-x-2">
              {images.slice(0, 5).map((src, i) => (
                <img
                  key={`av-${i}`}
                  src={src}
                  alt=""
                  className="w-8 h-8 rounded-full object-cover border-2"
                  style={{ borderColor: surfaceHex }}
                />
              ))}
            </div>
            <div className="text-xs">
              <div className="flex items-center gap-0.5" style={{ color: accentColor }}>
                {[0, 1, 2, 3, 4].map(s => (
                  <Star key={s} className="w-3.5 h-3.5 fill-current" />
                ))}
              </div>
              <span className="font-semibold opacity-80">4.9 · 1,200+ families welcomed</span>
            </div>
          </div>
        </div>

        <div
          className={`relative rounded-3xl overflow-hidden min-h-[320px] sm:min-h-[420px] ${
            isMobileViewport ? '' : 'lg:col-span-6'
          }`}
        >
          <img
            src={heroImg}
            alt="Sunday Gathering"
            className="w-full h-full min-h-[320px] sm:min-h-[420px] object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: isMobileViewport
                ? `linear-gradient(180deg, ${surfaceHex} 0%, transparent 40%)`
                : `linear-gradient(90deg, ${surfaceHex} 0%, ${surfaceHex}88 18%, transparent 52%)`,
            }}
          />
        </div>
      </div>
    );
  }

  // 9. PORTRAIT_DIAL (Hero 41) — Vertical 3-card curved portrait dial focusing center leader
  if (layout === 'PORTRAIT_DIAL') {
    const pastors = [
      { id: 'd1', name: 'Pastor Caleb & Maya', role: 'Lead Teaching Pastors', img: images[0] },
      { id: 'd2', name: 'Hannah Morales', role: 'Worship & Arts Director', img: images[1] },
      { id: 'd3', name: 'Marcus Lin', role: 'Care & Neighborhoods', img: images[2] },
    ];
    const topIdx = (dialIdx - 1 + pastors.length) % pastors.length;
    const midIdx = dialIdx % pastors.length;
    const botIdx = (dialIdx + 1) % pastors.length;
    const dialRows = [
      { idx: topIdx, pos: 'top' as const, person: pastors[topIdx] },
      { idx: midIdx, pos: 'mid' as const, person: pastors[midIdx] },
      { idx: botIdx, pos: 'bot' as const, person: pastors[botIdx] },
    ];

    return (
      <div
        className={`grid gap-8 lg:gap-12 items-center ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        <div className={`space-y-5 ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          <div className="text-xs font-bold uppercase tracking-widest" style={{ color: accentColor }}>
            Pastoral Leadership · {serviceTimes}
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>

        <div className={`space-y-3 ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          {dialRows.map(row => {
            const isCenter = row.pos === 'mid';
            const tiltDeg = row.pos === 'top' ? -3 : row.pos === 'bot' ? 3 : 0;
            return (
              <button
                key={`${row.pos}-${row.person.id}`}
                type="button"
                onClick={() => setDialIdx(row.idx)}
                className="w-full text-left flex items-center gap-4 p-3 rounded-2xl border transition-all duration-300"
                style={{
                  transform: `perspective(700px) rotateX(${tiltDeg}deg) scale(${isCenter ? 1 : 0.93})`,
                  opacity: isCenter ? 1 : 0.5,
                  backgroundColor: isCenter
                    ? sectionIsDark
                      ? 'rgba(255,255,255,0.08)'
                      : '#ffffff'
                    : 'transparent',
                  borderColor: isCenter
                    ? accentColor
                    : sectionIsDark
                    ? 'rgba(255,255,255,0.1)'
                    : 'rgba(15,23,42,0.08)',
                  boxShadow: isCenter ? '0 14px 32px rgba(15,23,42,0.12)' : undefined,
                }}
              >
                <img
                  src={row.person.img}
                  alt={row.person.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-base font-bold truncate">{row.person.name}</div>
                  <div className="text-xs font-medium opacity-75">{row.person.role}</div>
                </div>
                {isCenter && (
                  <span
                    className="ml-auto px-2.5 py-1 rounded-full text-[11px] font-bold text-white shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    Connect
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 10. ACCORDION_SPLIT (Hero 40) — Horizontal 4-panel slice accordion
  if (layout === 'ACCORDION_SPLIT') {
    const panels = items.slice(0, 4);
    return (
      <div
        className={`grid gap-8 lg:gap-10 items-center ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        <div className={`space-y-5 ${isMobileViewport ? '' : 'lg:col-span-5'}`}>
          <div className="text-xs font-semibold uppercase tracking-widest opacity-70">
            {serviceTimes}
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>

        <div
          className={`flex gap-2.5 h-[330px] sm:h-[400px] ${
            isMobileViewport ? '' : 'lg:col-span-7'
          }`}
        >
          {panels.map((panel, idx) => {
            const expanded = idx === accordionIdx;
            return (
              <div
                key={panel.id || idx}
                role="button"
                tabIndex={0}
                onMouseEnter={() => setAccordionIdx(idx)}
                onClick={() => setAccordionIdx(idx)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') setAccordionIdx(idx);
                }}
                className="relative rounded-2xl overflow-hidden cursor-pointer transition-all duration-500 ease-out border"
                style={{
                  flex: expanded ? 4 : 0.85,
                  borderColor: expanded
                    ? accentColor
                    : sectionIsDark
                    ? 'rgba(255,255,255,0.14)'
                    : 'rgba(15,23,42,0.09)',
                }}
              >
                <img
                  src={panel.imageUrl || images[idx]}
                  alt={panel.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                {expanded ? (
                  <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
                    <span
                      className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                      style={{ backgroundColor: accentColor }}
                    >
                      {panel.badge || 'Ministry'}
                    </span>
                    <div className="text-lg font-bold">{panel.title}</div>
                    <p className="text-xs opacity-85 line-clamp-2">{panel.description}</p>
                  </div>
                ) : (
                  <div className="absolute inset-x-0 bottom-5 flex justify-center">
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/95 [writing-mode:vertical-rl] rotate-180">
                      {panel.badge || panel.title.split(' ')[0]}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 11. PARTICLE_WAVES (Hero 34) — Editorial copy above interactive Canvas 2D glittering particle ocean
  if (layout === 'PARTICLE_WAVES') {
    const gatherings = [
      { id: 'c1', label: '9:00 AM', title: 'Traditional Chapel', note: 'Hymns & Choir' },
      { id: 'c2', label: '11:00 AM', title: 'Sanctuary Worship', note: 'Kids Check-In Open' },
      { id: 'c3', label: '5:30 PM', title: 'Evening Acoustic', note: 'Young Adults & Dinner' },
      { id: 'c4', label: 'Online', title: 'Livestream Room', note: 'Chat & Prayer Hosts' },
    ];

    return (
      <div
        className="relative rounded-3xl overflow-hidden border p-6 sm:p-10 min-h-[450px] flex flex-col justify-between gap-6"
        style={{
          backgroundColor: surfaceHex,
          borderColor: sectionIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.09)',
        }}
      >
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: accentColor }}>
            Come Expecting Renewal
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>

        {/* Lower Particle Ocean Canvas */}
        <div className="relative h-[190px] sm:h-[230px] -mx-6 sm:-mx-10 -mb-6 sm:-mb-10">
          <ParticleWavesCanvas
            accentColor={accentColor}
            inkColor={inkColor}
            sectionIsDark={sectionIsDark}
            swellIntensity={campusIdx + 1}
            paused={prefersReducedMotion}
          />
          <div className="absolute inset-x-4 bottom-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {gatherings.map((g, idx) => {
              const active = idx === campusIdx;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setCampusIdx(idx)}
                  className="text-left p-2.5 rounded-xl border backdrop-blur-md transition-all"
                  style={{
                    backgroundColor: active
                      ? `${accentColor}dd`
                      : sectionIsDark
                      ? 'rgba(15,23,42,0.72)'
                      : 'rgba(255,255,255,0.86)',
                    color: active ? '#ffffff' : inkColor,
                    borderColor: active
                      ? accentColor
                      : sectionIsDark
                      ? 'rgba(255,255,255,0.14)'
                      : 'rgba(15,23,42,0.1)',
                  }}
                >
                  <div className="text-[11px] font-bold uppercase opacity-80">{g.label}</div>
                  <div className="text-xs font-bold truncate">{g.title}</div>
                  <div className="text-[11px] opacity-75 truncate">{g.note}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 12. DIGIT_FLAME (Hero 30) — Rising glowing tabular outreach digits responding to interactive slider
  if (layout === 'DIGIT_FLAME') {
    const familiesServed = Math.round(120 + impactLevel * 3.4);
    const mealsShared = Math.round(480 + impactLevel * 18);

    return (
      <div
        className={`grid gap-8 items-center rounded-3xl p-6 sm:p-10 border overflow-hidden ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
        style={{
          backgroundColor: surfaceHex,
          borderColor: sectionIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.09)',
        }}
      >
        <div className={`space-y-5 ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: accentColor }}>
            <Compass className="w-3.5 h-3.5" />
            <span>Citywide Compassion Impact</span>
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}

          <div
            className="p-4 rounded-2xl border space-y-2.5"
            style={{
              backgroundColor: sectionIsDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.025)',
              borderColor: sectionIsDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
            }}
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Monthly Outreach Commitment</span>
              <span className="tabular-nums" style={{ color: accentColor }}>
                {impactLevel}% Capacity
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={100}
              value={impactLevel}
              onChange={e => setImpactLevel(Number(e.target.value))}
              className="w-full accent-current cursor-pointer"
              style={{ color: accentColor }}
            />
            <div className="flex items-center justify-between text-xs opacity-75 tabular-nums">
              <span>{familiesServed} families cared for</span>
              <span>{mealsShared.toLocaleString()} shared meals</span>
            </div>
          </div>

          {ctaGroup}
        </div>

        <div
          className={`relative h-[300px] sm:h-[360px] rounded-2xl overflow-hidden border ${
            isMobileViewport ? '' : 'lg:col-span-6'
          }`}
          style={{
            backgroundColor: sectionIsDark ? '#090d16' : '#0f172a',
            borderColor: 'rgba(255,255,255,0.12)',
          }}
        >
          <DigitFlameCanvas
            accentColor={accentColor}
            sectionIsDark={true}
            inkColor="#ffffff"
            intensityPct={impactLevel}
            paused={prefersReducedMotion}
          />
          <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-white">
            <span className="text-[11px] font-bold uppercase tracking-widest opacity-70">
              Live Generosity Spark
            </span>
            <span className="text-xl font-black tabular-nums" style={{ color: accentColor }}>
              {mealsShared.toLocaleString()}+
            </span>
          </div>
        </div>
      </div>
    );
  }

  // 13. SUNLIT_SHADOW (Hero 28) — Sunlit architectural cards casting pointer-responsive shadows
  if (layout === 'SUNLIT_SHADOW') {
    const hospitalityCards = items.slice(0, 3);
    const activeSun = hospitalityCards[sunlitCardIdx % hospitalityCards.length];

    return (
      <div
        className={`relative rounded-3xl overflow-hidden p-6 sm:p-10 border grid gap-8 items-center ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
        style={{
          backgroundColor: sectionIsDark ? '#18181b' : '#faf6ef',
          borderColor: sectionIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(180,140,80,0.2)',
        }}
        onPointerMove={e => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 18;
          const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 10;
          setSunTilt({ x: nx, y: ny });
        }}
      >
        {/* Warm Morning Sunbeam */}
        <div
          className="pointer-events-none absolute -top-24 -right-16 w-[440px] h-[440px] rounded-full opacity-35 blur-3xl"
          style={{
            background: `radial-gradient(circle, ${accentColor}88 0%, transparent 70%)`,
          }}
        />

        <div className={`relative z-10 space-y-5 ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: accentColor }}>
            <Sun className="w-3.5 h-3.5" />
            <span>Warm Hospitality Every Week</span>
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>

        <div className={`relative z-10 space-y-4 ${isMobileViewport ? '' : 'lg:col-span-6'}`}>
          <div className="relative">
            {/* Elongated Diagonal Architectural Shadow */}
            <div
              className="pointer-events-none absolute inset-x-4 top-6 -bottom-6 rounded-3xl blur-xl transition-transform duration-300"
              style={{
                backgroundColor: sectionIsDark ? 'rgba(0,0,0,0.65)' : 'rgba(120,82,35,0.28)',
                transform: `skewX(${-14 + sunTilt.x * 0.4}deg) translate(${18 + sunTilt.x}px, ${14 + sunTilt.y}px)`,
              }}
            />
            <div
              className="relative rounded-3xl overflow-hidden border shadow-xl"
              style={{
                backgroundColor: surfaceHex,
                borderColor: sectionIsDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)',
              }}
            >
              <img
                src={activeSun.imageUrl || images[0]}
                alt={activeSun.title}
                className="w-full h-52 sm:h-60 object-cover"
              />
              <div className="p-5 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: accentColor }}>
                  {activeSun.subtitle}
                </div>
                <div className="text-lg font-bold">{activeSun.title}</div>
                <p className="text-xs opacity-75 leading-relaxed">{activeSun.description}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {hospitalityCards.map((c, idx) => {
              const selected = idx === sunlitCardIdx;
              return (
                <button
                  key={c.id || idx}
                  type="button"
                  onClick={() => setSunlitCardIdx(idx)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all"
                  style={{
                    backgroundColor: selected ? accentColor : surfaceHex,
                    color: selected ? '#ffffff' : inkColor,
                    borderColor: selected
                      ? accentColor
                      : sectionIsDark
                      ? 'rgba(255,255,255,0.16)'
                      : 'rgba(15,23,42,0.12)',
                  }}
                >
                  {c.badge || c.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 14. MASKED_HEADING — Oversized photo-filled kinetic typography hero
  const mhCfg = cfg.maskedHeading || {};
  const mhText = (mhCfg.text || sec.title || 'WELCOME HOME').toUpperCase();
  return (
    <div className="space-y-6 py-4 text-center">
      <div className="text-xs font-bold uppercase tracking-[0.22em]" style={{ color: accentColor }}>
        {serviceTimes} · {locationAddress}
      </div>

      <MaskedHeading
        tag="h1"
        text={mhText}
        mediaType={mhCfg.mediaType || 'image'}
        src={mhCfg.src || heroImg}
        weight={900}
        textScale={isMobileViewport ? 0.145 : 0.115}
        style={{ fontFamily: themeTokens.headingFont || "'Bebas Neue', sans-serif" }}
        reveal={mhCfg.reveal || 'rise'}
        trigger={mhCfg.trigger || 'mount'}
        spotlight={mhCfg.spotlight !== false}
        spotlightRadius={mhCfg.spotlightRadius || 230}
        outline={Boolean(mhCfg.outline)}
        outlineColor={sectionIsDark ? 'rgba(255,255,255,0.55)' : 'rgba(15,23,42,0.35)'}
        tint={mhCfg.tint || `${accentColor}44`}
        grayscale={Boolean(mhCfg.grayscale)}
      />

      {editable && (
        <div className="max-w-xl mx-auto opacity-80 text-xs">{renderTitleNode?.()}</div>
      )}
      <div className="max-w-2xl mx-auto">{renderSubtitleNode?.()}</div>
      <div className="flex justify-center">{ctaGroup}</div>
    </div>
  );
};

export default ProHeroVariants;
