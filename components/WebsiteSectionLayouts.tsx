import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Calendar,
  MapPin,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Radio,
  Headphones,
  Image as ImageIcon,
  Instagram,
  Send,
  CheckCircle2,
  HeartHandshake,
  Mail,
  ExternalLink,
  Plus,
} from 'lucide-react';
import {
  ChurchEvent,
  PortalSermon,
  PortalThemeTokens,
  PortalWebsiteSection,
} from '../types';
import { CHURCH_STOCK_PHOTOS, DEFAULT_STREAM_HERO_IMAGES } from '../utils/websiteBuilderTemplates';
import ProHeroVariants, { isProHeroLayout } from './ProHeroVariants';
import TextLoop from './TextLoop';

export interface SectionVariantCommonProps {
  sec: PortalWebsiteSection;
  editable: boolean;
  isMobileViewport: boolean;
  sectionIsDark: boolean;
  primaryColor: string;
  accentColor: string;
  inkColor: string;
  themeTokens: PortalThemeTokens;
  colStyle: React.CSSProperties;
  primaryBtnStyle: React.CSSProperties;
  secondaryBtnStyle: React.CSSProperties;
  heroFontPx: number;
  secHeadingPx: number;
  navigateTarget: (target?: string) => void;
  onInlineUpdateSection?: (
    sectionId: string,
    patch: Partial<PortalWebsiteSection>,
    cfgPatch?: Partial<NonNullable<PortalWebsiteSection['config']>>
  ) => void;
  onQuickPray?: (requesterName: string, title: string, details: string) => void;
  onSelectPage?: (page: any) => void;
  flashVisitorMsg?: (msg: string) => void;
  renderTitleNode?: () => React.ReactNode;
  renderSubtitleNode?: () => React.ReactNode;
}

const getYouTubeEmbed = (url?: string): string | null => {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
};

/* ============================================================================
   1. HERO — ALL 10 LAYOUT VARIANTS
   ============================================================================ */
export const HeroVariantView: React.FC<
  SectionVariantCommonProps & {
    heroPhotoBg?: string;
    sectionBg?: string;
    serviceTimes: string;
    locationAddress: string;
  }
> = ({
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
}) => {
  const cfg = sec.config || {};
  const layout = cfg.heroLayout || 'CENTER_OVERLAY';
  const [slideIdx, setSlideIdx] = useState(0);
  const [visitorStreamPaused, setVisitorStreamPaused] = useState(false);
  const [activeStreamIdx, setActiveStreamIdx] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const heroImg = heroPhotoBg || cfg.imageUrl || CHURCH_STOCK_PHOTOS.worship;
  const defaultMosaic = [
    CHURCH_STOCK_PHOTOS.worship,
    CHURCH_STOCK_PHOTOS.fellowship,
    CHURCH_STOCK_PHOTOS.doors,
    CHURCH_STOCK_PHOTOS.bible,
  ];
  const mosaicImgs =
    cfg.mosaicImages && cfg.mosaicImages.length > 0
      ? [0, 1, 2, 3].map(idx => cfg.mosaicImages?.[idx] || defaultMosaic[idx])
      : cfg.galleryUrls && cfg.galleryUrls.length >= 3
      ? [0, 1, 2, 3].map(idx => cfg.galleryUrls?.[idx] || defaultMosaic[idx])
      : defaultMosaic;

  const streamImgs = [0, 1, 2, 3, 4, 5].map(
    idx => cfg.streamImages?.[idx] || cfg.galleryUrls?.[idx] || DEFAULT_STREAM_HERO_IMAGES[idx]
  );

  const [activeMosaicTileIdx, setActiveMosaicTileIdx] = useState<number | null>(null);

  const handleMosaicPhotoUpload = (idx: number, file?: File) => {
    if (!file || !onInlineUpdateSection) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next = [...mosaicImgs];
      next[idx] = String(reader.result || '');
      onInlineUpdateSection(sec.id, {}, { mosaicImages: next });
    };
    reader.readAsDataURL(file);
  };

  const handleStreamPhotoUpload = (idx: number, file?: File) => {
    if (!file || !onInlineUpdateSection) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next = [...streamImgs];
      next[idx] = String(reader.result || '');
      onInlineUpdateSection(sec.id, {}, { streamImages: next });
    };
    reader.readAsDataURL(file);
  };

  const slides =
    cfg.carouselSlides && cfg.carouselSlides.length > 0
      ? cfg.carouselSlides
      : [
          {
            id: 'h-slide-1',
            title: sec.title || 'Welcome Home This Sunday',
            subtitle: sec.subtitle || 'Experience heartfelt worship and authentic community.',
            imageUrl: heroImg,
            ctaLabel: cfg.buttonLabel || 'Plan a Visit',
            ctaUrl: cfg.url || 'events',
          },
          {
            id: 'h-slide-2',
            title: 'Watch Live & Recent Messages',
            subtitle: 'Join our weekly teaching series from wherever you are.',
            imageUrl: CHURCH_STOCK_PHOTOS.fellowship,
            ctaLabel: 'Watch Sermons',
            ctaUrl: 'sermons',
          },
          {
            id: 'h-slide-3',
            title: 'Serve & Belong Together',
            subtitle: 'Find a small group, youth gathering, or local outreach team.',
            imageUrl: CHURCH_STOCK_PHOTOS.doors,
            ctaLabel: 'Explore Events',
            ctaUrl: 'events',
          },
        ];

  const ctaGroup = (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      {cfg.buttonLabel !== '' && (
        <button
          type="button"
          onClick={e => {
            if (editable) return;
            e.stopPropagation();
            navigateTarget(cfg.url || 'events');
          }}
          style={primaryBtnStyle}
          className="inline-flex items-center gap-2 font-semibold transition-transform hover:-translate-y-0.5 whitespace-nowrap"
        >
          <span>{cfg.buttonLabel || 'Plan a Visit'}</span>
        </button>
      )}
      {cfg.secondaryButtonLabel && (
        <button
          type="button"
          onClick={e => {
            if (editable) return;
            e.stopPropagation();
            navigateTarget(cfg.secondaryButtonUrl || 'sermons');
          }}
          style={secondaryBtnStyle}
          className="px-5 py-2.5 text-sm font-semibold border transition-transform hover:-translate-y-0.5 whitespace-nowrap"
        >
          {cfg.secondaryButtonLabel}
        </button>
      )}
    </div>
  );

  if (isProHeroLayout(layout)) {
    return (
      <ProHeroVariants
        sec={sec}
        editable={editable}
        isMobileViewport={isMobileViewport}
        sectionIsDark={sectionIsDark}
        primaryColor={primaryColor}
        accentColor={accentColor}
        inkColor={inkColor}
        themeTokens={themeTokens}
        primaryBtnStyle={primaryBtnStyle}
        secondaryBtnStyle={secondaryBtnStyle}
        heroPhotoBg={heroPhotoBg}
        sectionBg={sectionBg}
        serviceTimes={serviceTimes}
        locationAddress={locationAddress}
        navigateTarget={navigateTarget}
        onInlineUpdateSection={onInlineUpdateSection}
        renderTitleNode={renderTitleNode}
        renderSubtitleNode={renderSubtitleNode}
        ctaGroup={ctaGroup}
        prefersReducedMotion={prefersReducedMotion}
      />
    );
  }

  // 1b. PHOTO_STREAM_SPLIT — Split Hero with 3D Photographs Streaming Toward the Viewer
  if (layout === 'PHOTO_STREAM_SPLIT') {
    const streamLeft = cfg.streamSide === 'LEFT';
    const isPaused = Boolean(cfg.streamPaused) || visitorStreamPaused || prefersReducedMotion;
    const speedMode = cfg.streamSpeed || 'MEDIUM';
    const durationSec = speedMode === 'FAST' ? 9 : speedMode === 'CALM' ? 20 : 14;
    const edgeColor = sectionBg || (sectionIsDark ? '#0b1120' : '#ffffff');
    const spreadScale = isMobileViewport ? 0.62 : 1;

    const lanes = [
      { sx: '-54px', sy: '-42px', mx: '-132px', my: '-96px', ex: '-210px', ey: '-154px', r0: '-4deg', r1: '-2deg', aspect: 'aspect-[4/5]', size: 'w-32 sm:w-44' },
      { sx: '58px', sy: '-36px', mx: '138px', my: '-82px', ex: '215px', ey: '-136px', r0: '4deg', r1: '2deg', aspect: 'aspect-[5/4]', size: 'w-36 sm:w-48' },
      { sx: '-66px', sy: '26px', mx: '-156px', my: '48px', ex: '-235px', ey: '84px', r0: '-3deg', r1: '-5deg', aspect: 'aspect-[4/3]', size: 'w-36 sm:w-48' },
      { sx: '54px', sy: '40px', mx: '132px', my: '94px', ex: '205px', ey: '152px', r0: '3deg', r1: '5deg', aspect: 'aspect-[4/5]', size: 'w-32 sm:w-44' },
      { sx: '-6px', sy: '-54px', mx: '16px', my: '-118px', ex: '34px', ey: '-178px', r0: '2deg', r1: '-1deg', aspect: 'aspect-[3/4]', size: 'w-28 sm:w-40' },
      { sx: '-24px', sy: '52px', mx: '-56px', my: '120px', ex: '-92px', ey: '184px', r0: '-2deg', r1: '2deg', aspect: 'aspect-[5/4]', size: 'w-36 sm:w-48' },
    ];

    const togglePause = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (editable && onInlineUpdateSection) {
        onInlineUpdateSection(sec.id, {}, { streamPaused: !cfg.streamPaused });
      } else {
        setVisitorStreamPaused(prev => !prev);
      }
    };

    return (
      <div
        className={`grid gap-8 lg:gap-10 items-center ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
        onClick={() => setActiveStreamIdx(null)}
      >
        <style>{`
          @keyframes photoStreamTowardViewer {
            0% {
              opacity: 0;
              transform: translate3d(calc(var(--sx) * var(--spread)), calc(var(--sy) * var(--spread)), -720px) scale(0.45) rotate(var(--r0));
            }
            16% {
              opacity: 0.78;
            }
            56% {
              opacity: 1;
              transform: translate3d(calc(var(--mx) * var(--spread)), calc(var(--my) * var(--spread)), -110px) scale(0.92) rotate(0deg);
            }
            84% {
              opacity: 0.92;
            }
            100% {
              opacity: 0;
              transform: translate3d(calc(var(--ex) * var(--spread)), calc(var(--ey) * var(--spread)), 310px) scale(1.26) rotate(var(--r1));
            }
          }
        `}</style>

        {/* Editorial Copy Column */}
        <div
          className={`flex flex-col justify-center space-y-5 ${
            isMobileViewport ? '' : 'lg:col-span-5'
          } ${streamLeft && !isMobileViewport ? 'lg:order-2' : 'lg:order-1'}`}
        >
          <div className="text-xs font-semibold tracking-wide opacity-70">
            {serviceTimes} · {locationAddress}
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>

        {/* 3D Photo Stream Stage */}
        <div
          className={`relative rounded-2xl overflow-hidden border select-none ${
            isMobileViewport ? 'min-h-[300px]' : 'lg:col-span-7 min-h-[340px] lg:min-h-[460px]'
          } ${streamLeft && !isMobileViewport ? 'lg:order-1' : 'lg:order-2'}`}
          style={{
            borderColor: sectionIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.09)',
            backgroundColor: sectionIsDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.025)',
          }}
        >
          {/* Ambient vanishing-point depth glow inheriting active accent */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${accentColor || primaryColor}22 0%, transparent 62%)`,
            }}
          />

          {/* 3D Perspective Tunnel */}
          <div
            className="absolute inset-0"
            style={{
              perspective: '1050px',
              perspectiveOrigin: '50% 50%',
              transformStyle: 'preserve-3d',
            }}
          >
            {streamImgs.map((src, i) => {
              const lane = lanes[i % lanes.length];
              const isSelectedCard = editable && activeStreamIdx === i;
              const staticMidTransform = `translate3d(calc(${lane.mx} * ${spreadScale}), calc(${lane.my} * ${spreadScale}), ${-360 + i * 75}px) scale(${0.74 + i * 0.05}) rotate(${lane.r0})`;
              return (
                <div
                  key={`stream-lane-${i}`}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div
                    onClick={e => {
                      if (!editable) return;
                      e.stopPropagation();
                      setActiveStreamIdx(prev => (prev === i ? null : i));
                    }}
                    style={
                      {
                        '--sx': lane.sx,
                        '--sy': lane.sy,
                        '--mx': lane.mx,
                        '--my': lane.my,
                        '--ex': lane.ex,
                        '--ey': lane.ey,
                        '--r0': lane.r0,
                        '--r1': lane.r1,
                        '--spread': spreadScale,
                        animationName: prefersReducedMotion ? 'none' : 'photoStreamTowardViewer',
                        animationDuration: `${durationSec}s`,
                        animationTimingFunction: 'cubic-bezier(0.32, 0.08, 0.24, 1)',
                        animationIterationCount: 'infinite',
                        animationDelay: `${-((durationSec / streamImgs.length) * i)}s`,
                        animationPlayState: isPaused ? 'paused' : 'running',
                        transform: prefersReducedMotion ? staticMidTransform : undefined,
                        willChange: 'transform, opacity',
                      } as React.CSSProperties
                    }
                    className={`pointer-events-auto relative ${lane.size} ${lane.aspect} rounded-2xl overflow-hidden shadow-2xl border transition-shadow ${
                      editable ? 'cursor-pointer hover:ring-2 hover:ring-teal-400/80' : ''
                    } ${
                      isSelectedCard
                        ? 'ring-2 ring-teal-400 border-teal-400'
                        : sectionIsDark
                        ? 'border-white/20'
                        : 'border-white/90'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`Church moment ${i + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      draggable={false}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Feathered Theme-Matched Perimeter Mask */}
          <div
            className="pointer-events-none absolute inset-0 rounded-2xl"
            style={{
              boxShadow: `inset 0 0 44px 14px ${edgeColor}`,
            }}
          />

          {/* Inline Replace Photo Popover (Edit Mode) */}
          {editable && activeStreamIdx !== null && (
            <div
              onClick={e => e.stopPropagation()}
              className="absolute bottom-3 left-3 z-20 flex items-center gap-2 py-1.5 px-3 rounded-xl bg-white/95 text-velaza-900 text-[11px] font-bold shadow-xl border border-velaza-200 animate-fade-in"
            >
              <label className="inline-flex items-center gap-1.5 cursor-pointer hover:text-teal-700">
                <ImageIcon className="w-3.5 h-3.5 shrink-0 text-teal-600" />
                <span>Replace Stream Photo {activeStreamIdx + 1}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleStreamPhotoUpload(activeStreamIdx, file);
                      setActiveStreamIdx(null);
                    }
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => setActiveStreamIdx(null)}
                className="text-[10px] font-bold text-velaza-500 hover:text-velaza-900 px-1 cursor-pointer"
              >
                Done
              </button>
            </div>
          )}

          {/* Subtle Playback Toggle */}
          {!prefersReducedMotion && (
            <button
              type="button"
              onClick={togglePause}
              aria-label={isPaused ? 'Resume photo stream' : 'Pause photo stream'}
              title={isPaused ? 'Resume photo stream' : 'Pause photo stream'}
              className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold backdrop-blur-md border transition-colors cursor-pointer"
              style={{
                backgroundColor: sectionIsDark ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.86)',
                borderColor: sectionIsDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.1)',
                color: sectionIsDark ? '#f8fafc' : '#0f172a',
              }}
            >
              {isPaused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
              <span>{isPaused ? 'Play' : 'Pause'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // 1. SPLIT_LEFT / 2. SPLIT_RIGHT
  if (layout === 'SPLIT_LEFT' || layout === 'SPLIT_RIGHT') {
    const imgFirst = layout === 'SPLIT_RIGHT';
    return (
      <div
        className={`grid gap-8 items-stretch ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'
        }`}
      >
        <div
          className={`flex flex-col justify-center space-y-5 ${
            imgFirst && !isMobileViewport ? 'lg:order-2' : ''
          }`}
        >
          <div className="text-xs font-semibold tracking-wide opacity-75">
            {serviceTimes} · {locationAddress}
          </div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>
        <div
          className={`relative rounded-2xl overflow-hidden min-h-[280px] lg:min-h-[380px] shadow-xl ${
            imgFirst && !isMobileViewport ? 'lg:order-1' : ''
          }`}
        >
          <img
            src={heroImg}
            alt={sec.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        </div>
      </div>
    );
  }

  // 3. EDITORIAL_FRAME
  if (layout === 'EDITORIAL_FRAME') {
    return (
      <div className="space-y-8">
        <div className="max-w-3xl space-y-4">
          <div className="text-xs font-medium tracking-wider opacity-70">{serviceTimes}</div>
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
        </div>
        <div className="p-2.5 sm:p-3.5 rounded-2xl bg-white/10 border border-current/15 backdrop-blur-sm shadow-2xl">
          <div className="relative aspect-[21/9] rounded-xl overflow-hidden">
            <img
              src={heroImg}
              alt={sec.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white/90 bg-black/45 backdrop-blur-md px-4 py-2 rounded-lg">
              <span className="font-medium truncate">{locationAddress}</span>
              <span className="font-semibold shrink-0">{serviceTimes}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. MOSAIC_GRID — Zero permanent overlays; click any individual tile to reveal its photo editor
  if (layout === 'MOSAIC_GRID') {
    return (
      <div
        className={`grid gap-8 items-center ${
          isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
        onClick={() => setActiveMosaicTileIdx(null)}
      >
        <div className="lg:col-span-6 space-y-5">
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          {ctaGroup}
          <div className="pt-2 text-xs opacity-75">
            {serviceTimes} · {locationAddress}
          </div>
        </div>
        <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
          {mosaicImgs.slice(0, 4).map((url, i) => {
            const isTileActive = editable && activeMosaicTileIdx === i;
            return (
              <div
                key={`mosaic-tile-${i}`}
                onClick={e => {
                  if (!editable) return;
                  e.stopPropagation();
                  setActiveMosaicTileIdx(prev => (prev === i ? null : i));
                }}
                className={`group/tile relative rounded-2xl overflow-hidden shadow-lg border aspect-[4/3] bg-black/15 transition-all ${
                  editable ? 'cursor-pointer' : ''
                } ${
                  isTileActive
                    ? 'border-teal-400 ring-2 ring-teal-400/70'
                    : 'border-white/20 hover:border-white/45'
                }`}
              >
                <img
                  src={url}
                  alt={`Church gathering ${i + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover/tile:scale-105"
                />
                {isTileActive && (
                  <div
                    onClick={e => e.stopPropagation()}
                    className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1.5 py-1.5 px-2.5 rounded-xl bg-white/95 text-velaza-900 text-[11px] font-bold shadow-lg border border-velaza-200 animate-fade-in"
                  >
                    <label className="inline-flex items-center gap-1.5 cursor-pointer flex-1 min-w-0 hover:text-teal-700">
                      <ImageIcon className="w-3.5 h-3.5 shrink-0 text-teal-600" />
                      <span className="truncate">Replace Photo {i + 1}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleMosaicPhotoUpload(i, file);
                            setActiveMosaicTileIdx(null);
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveMosaicTileIdx(null)}
                      className="text-[10px] font-bold text-velaza-500 hover:text-velaza-900 px-1 cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 5. MINIMAL_TYPE
  if (layout === 'MINIMAL_TYPE') {
    return (
      <div className="max-w-4xl mx-auto text-center space-y-6 py-4">
        <div className="text-xs font-medium tracking-widest opacity-65">
          {serviceTimes} · {locationAddress}
        </div>
        <div className="mx-auto max-w-3xl">{renderTitleNode?.()}</div>
        <div className="mx-auto max-w-xl">{renderSubtitleNode?.()}</div>
        <div className="flex justify-center">{ctaGroup}</div>
        <div className="pt-4 border-t border-current/15 max-w-md mx-auto text-xs opacity-65">
          Everyone is welcome — join us in person or online every Sunday.
        </div>
      </div>
    );
  }

  // 6. FULL_CINEMA
  if (layout === 'FULL_CINEMA') {
    return (
      <div className="min-h-[380px] sm:min-h-[460px] flex flex-col justify-end space-y-5">
        <div className="max-w-3xl space-y-4">
          {renderTitleNode?.()}
          {renderSubtitleNode?.()}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            {ctaGroup}
            <button
              type="button"
              onClick={e => {
                if (editable) return;
                e.stopPropagation();
                navigateTarget('sermons');
              }}
              className="inline-flex items-center gap-2.5 text-sm font-semibold text-white/95 hover:text-white group"
            >
              <span
                className="w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition-transform group-hover:scale-105"
                style={{ backgroundColor: accentColor }}
              >
                <Play className="w-4 h-4 fill-white text-white ml-0.5" />
              </span>
              <span>Watch Latest Message</span>
            </button>
          </div>
        </div>
        <div className="pt-4 border-t border-white/20 flex flex-wrap items-center justify-between gap-3 text-xs text-white/80">
          <span>{serviceTimes}</span>
          <span>{locationAddress}</span>
        </div>
      </div>
    );
  }

  // 7. CAROUSEL_HERO
  if (layout === 'CAROUSEL_HERO') {
    const active = slides[slideIdx % slides.length] || slides[0];
    return (
      <div className="relative rounded-2xl overflow-hidden min-h-[380px] sm:min-h-[440px] flex flex-col justify-end p-6 sm:p-10 shadow-2xl">
        <img
          src={active.imageUrl || heroImg}
          alt={active.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover transition-all duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/15" />
        <div className="relative z-10 max-w-2xl space-y-4 text-white">
          {slideIdx === 0 ? (
            <>
              {renderTitleNode?.()}
              {renderSubtitleNode?.()}
            </>
          ) : (
            <>
              <h1
                className="font-bold tracking-tight leading-tight text-3xl sm:text-5xl"
                style={{ fontFamily: themeTokens.headingFont }}
              >
                {active.title}
              </h1>
              {active.subtitle && <p className="text-sm sm:text-base text-white/85">{active.subtitle}</p>}
            </>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={e => {
                if (editable) return;
                e.stopPropagation();
                navigateTarget(active.ctaUrl || cfg.url || 'events');
              }}
              style={primaryBtnStyle}
              className="whitespace-nowrap"
            >
              {active.ctaLabel || cfg.buttonLabel || 'Plan a Visit'}
            </button>
          </div>
        </div>
        <div className="relative z-10 mt-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setSlideIdx(i);
                }}
                aria-label={`Slide ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === slideIdx % slides.length ? 'w-8 bg-white' : 'w-2.5 bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setSlideIdx(prev => (prev - 1 + slides.length) % slides.length);
              }}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setSlideIdx(prev => (prev + 1) % slides.length);
              }}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 8. PARALLAX_COVER
  if (layout === 'PARALLAX_COVER') {
    return (
      <div className="max-w-3xl mx-auto text-center space-y-6 py-8">
        <div className="text-xs font-semibold tracking-widest uppercase opacity-80">
          {serviceTimes}
        </div>
        {renderTitleNode?.()}
        {renderSubtitleNode?.()}
        <div className="flex justify-center">{ctaGroup}</div>
        <div className="text-xs opacity-75 pt-2">{locationAddress}</div>
      </div>
    );
  }

  // 9. GLASS_CARD
  if (layout === 'GLASS_CARD') {
    return (
      <div className="max-w-2xl mx-auto rounded-3xl p-7 sm:p-10 bg-white/14 backdrop-blur-xl border border-white/25 shadow-2xl space-y-5 text-white">
        <div className="text-xs font-medium text-white/80">
          {serviceTimes} · {locationAddress}
        </div>
        {renderTitleNode?.()}
        {renderSubtitleNode?.()}
        {ctaGroup}
      </div>
    );
  }

  // 10. CENTER_OVERLAY (Default)
  return (
    <div className="max-w-3xl space-y-5">
      {renderTitleNode?.()}
      {renderSubtitleNode?.()}
      {ctaGroup}
    </div>
  );
};

/* ============================================================================
   2. PRAYER — ALL 5 LAYOUT VARIANTS
   ============================================================================ */
export const PrayerVariantView: React.FC<SectionVariantCommonProps> = ({
  sec,
  editable,
  isMobileViewport,
  sectionIsDark,
  primaryColor,
  accentColor,
  colStyle,
  primaryBtnStyle,
  onInlineUpdateSection,
  onQuickPray,
  flashVisitorMsg,
}) => {
  const cfg = sec.config || {};
  const layout = cfg.prayerLayout || 'CARD_CLEAN';
  const splitPhoto = cfg.splitPhotoUrl || cfg.imageUrl || CHURCH_STOCK_PHOTOS.bible;

  const handlePrayerPhotoUpload = (file?: File) => {
    if (!file || !onInlineUpdateSection) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      onInlineUpdateSection(sec.id, {}, { splitPhotoUrl: dataUrl, imageUrl: dataUrl });
    };
    reader.readAsDataURL(file);
  };
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [isConfidential, setIsConfidential] = useState(true);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [wantsFollowUp, setWantsFollowUp] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editable) return;
    const reqName = isAnonymous ? 'Anonymous' : name.trim() || 'Church Friend';
    if (!details.trim() && !title.trim()) return;
    onQuickPray?.(
      reqName,
      title.trim() || 'Prayer Request',
      `${details.trim()}${isConfidential ? ' [Pastors Only]' : ''}${wantsFollowUp ? ' [Requested Follow-up]' : ''}`
    );
    setSubmitted(true);
    flashVisitorMsg?.('Your prayer request has been received by our prayer team.');
    setTimeout(() => {
      setName('');
      setTitle('');
      setDetails('');
      setSubmitted(false);
    }, 3200);
  };

  const formContent = submitted ? (
    <div className="py-8 text-center space-y-2">
      <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500" />
      <div className="font-bold text-base">We are praying with you</div>
      <p className="text-xs opacity-75">Our pastoral prayer team has received your request.</p>
    </div>
  ) : (
    <form onSubmit={handleSubmit} className="space-y-3" onClick={e => e.stopPropagation()}>
      <div className={`grid gap-3 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {!isAnonymous && (
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your Name"
            className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white text-slate-900 text-sm outline-none focus:ring-2 focus:ring-teal-500/40"
          />
        )}
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Prayer Topic (e.g. Healing, Family, Peace)"
          className={`w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white text-slate-900 text-sm outline-none focus:ring-2 focus:ring-teal-500/40 ${
            isAnonymous ? 'sm:col-span-2' : ''
          }`}
        />
      </div>
      <textarea
        rows={3}
        value={details}
        onChange={e => setDetails(e.target.value)}
        placeholder="Share how our church family can pray for you today..."
        className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white text-slate-900 text-sm outline-none focus:ring-2 focus:ring-teal-500/40"
      />
      <div className="flex flex-wrap items-center gap-4 text-xs opacity-85 pt-0.5">
        {cfg.prayerShowConfidentialCheckbox !== false && (
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isConfidential}
              onChange={e => setIsConfidential(e.target.checked)}
              className="rounded"
            />
            <span>Pastors only (Confidential)</span>
          </label>
        )}
        {cfg.prayerShowAnonymousCheckbox !== false && (
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={e => setIsAnonymous(e.target.checked)}
              className="rounded"
            />
            <span>Submit anonymously</span>
          </label>
        )}
        {cfg.prayerShowFollowUpCheckbox !== false && (
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={wantsFollowUp}
              onChange={e => setWantsFollowUp(e.target.checked)}
              className="rounded"
            />
            <span>Request pastoral call</span>
          </label>
        )}
      </div>
      <button type="submit" style={primaryBtnStyle} className="inline-flex items-center gap-2 font-semibold">
        <Send className="w-3.5 h-3.5" />
        <span>{cfg.buttonLabel || 'Submit Prayer Request'}</span>
      </button>
    </form>
  );

  if (layout === 'SPLIT_PHOTO') {
    return (
      <div className={`grid gap-8 items-stretch ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
        <div className="group/pimg relative rounded-2xl overflow-hidden min-h-[280px] shadow-lg bg-slate-900">
          <img
            src={splitPhoto}
            alt="Prayer Ministry"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          {editable && (
            <label
              onClick={e => e.stopPropagation()}
              className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/75 hover:bg-black/90 text-white text-xs font-semibold cursor-pointer backdrop-blur-md shadow-lg transition-all"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Change Photo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) handlePrayerPhotoUpload(file);
                  e.target.value = '';
                }}
              />
            </label>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-6 text-white">
            <div
              contentEditable={editable}
              suppressContentEditableWarning
              onBlur={e => {
                if (!editable || !onInlineUpdateSection) return;
                onInlineUpdateSection(sec.id, {}, { htmlContent: e.currentTarget.textContent || '' });
              }}
              className={`text-sm font-bold ${editable ? 'outline-none focus:ring-1 focus:ring-white/60 rounded px-1 -mx-1' : ''}`}
            >
              {cfg.htmlContent || 'Need Someone to Pray With You?'}
            </div>
            <p
              contentEditable={editable}
              suppressContentEditableWarning
              onBlur={e => {
                if (!editable || !onInlineUpdateSection) return;
                onInlineUpdateSection(sec.id, {}, { bodyText: e.currentTarget.textContent || '' });
              }}
              className={`text-xs text-white/85 mt-1 ${editable ? 'outline-none focus:ring-1 focus:ring-white/60 rounded px-1 -mx-1' : ''}`}
            >
              {cfg.bodyText ||
                'Every prayer request is lifted up personally by our elders and intercessory team.'}
            </p>
          </div>
        </div>
        <div style={colStyle} className="p-6 flex flex-col justify-center">
          {formContent}
        </div>
      </div>
    );
  }

  if (layout === 'FLOATING_GLASS') {
    return (
      <div
        className="relative rounded-3xl overflow-hidden p-6 sm:p-10 shadow-xl"
        style={{
          backgroundImage: `linear-gradient(135deg, ${primaryColor}DD, ${accentColor}BB), url(${
            cfg.imageUrl || CHURCH_STOCK_PHOTOS.worship
          })`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="max-w-2xl mx-auto rounded-2xl p-6 sm:p-8 bg-white/15 backdrop-blur-xl border border-white/25 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/85 mb-3">
            <HeartHandshake className="w-4 h-4" />
            <span>Confidential Care & Prayer</span>
          </div>
          {formContent}
        </div>
      </div>
    );
  }

  if (layout === 'MINIMAL_WALL') {
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="border-y border-current/15 py-6">{formContent}</div>
        <div className="text-xs opacity-70 text-center">
          “Cast all your anxiety on Him because He cares for you.” — 1 Peter 5:7
        </div>
      </div>
    );
  }

  if (layout === 'DARK_SANCTUARY') {
    return (
      <div
        className="rounded-3xl p-6 sm:p-10 text-white shadow-2xl border border-white/10"
        style={{ backgroundColor: '#121820' }}
      >
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="text-xs font-semibold tracking-wider text-amber-300/90">
            24/7 Pastoral Prayer Wall
          </div>
          {formContent}
        </div>
      </div>
    );
  }

  // CARD_CLEAN (Default)
  return (
    <div style={colStyle} className="p-6 sm:p-8 max-w-3xl">
      {formContent}
    </div>
  );
};

/* ============================================================================
   3. EVENTS — ALL 6 LAYOUT VARIANTS + EDITABLE EVENT OVERRIDES
   ============================================================================ */
export const EventsVariantView: React.FC<
  SectionVariantCommonProps & { events: ChurchEvent[] }
> = ({
  sec,
  editable,
  isMobileViewport,
  primaryColor,
  accentColor,
  colStyle,
  primaryBtnStyle,
  events,
  navigateTarget,
  flashVisitorMsg,
}) => {
  const cfg = sec.config || {};
  const layout = cfg.eventsLayout || 'CLEAN_GRID';
  const [carouselOffset, setCarouselOffset] = useState(0);

  const items =
    cfg.eventOverrides && cfg.eventOverrides.length > 0
      ? cfg.eventOverrides
      : events.slice(0, 6).map((ev, i) => ({
          id: ev.id,
          title: ev.title,
          date: ev.date || 'This Sunday',
          time: ev.time || ev.startTime || '10:00 AM',
          location: ev.location || 'Main Sanctuary',
          description: ev.description || 'Join our church family for this special gathering.',
          imageUrl:
            [
              CHURCH_STOCK_PHOTOS.fellowship,
              CHURCH_STOCK_PHOTOS.worship,
              CHURCH_STOCK_PHOTOS.doors,
              CHURCH_STOCK_PHOTOS.bible,
            ][i % 4],
          ctaLabel: 'RSVP Now',
        }));

  const fallbackItems =
    items.length > 0
      ? items
      : [
          {
            id: 'ev-demo-1',
            title: 'Sunday Worship & Fellowship Lunch',
            date: 'This Sunday',
            time: '10:00 AM',
            location: 'Main Sanctuary',
            description: 'Stay after service for coffee, lunch, and meeting our ministry leaders.',
            imageUrl: CHURCH_STOCK_PHOTOS.fellowship,
            ctaLabel: 'Plan to Attend',
          },
          {
            id: 'ev-demo-2',
            title: 'Midweek Prayer & Worship Night',
            date: 'Wednesday',
            time: '7:00 PM',
            location: 'Chapel Hall',
            description: 'An unhurried evening of acoustic worship and scripture-led prayer.',
            imageUrl: CHURCH_STOCK_PHOTOS.worship,
            ctaLabel: 'Save Seat',
          },
          {
            id: 'ev-demo-3',
            title: 'City Serve Saturday Outreach',
            date: 'Next Saturday',
            time: '9:00 AM',
            location: 'Community Center',
            description: 'Serving families across our neighborhood with groceries and practical care.',
            imageUrl: CHURCH_STOCK_PHOTOS.doors,
            ctaLabel: 'Volunteer',
          },
        ];

  const handleRsvp = (evTitle: string) => {
    if (editable) return;
    flashVisitorMsg?.(`RSVP confirmed for "${evTitle}"`);
  };

  if (layout === 'OVERLAY_CARDS') {
    return (
      <div className={`grid gap-5 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
        {fallbackItems.slice(0, 6).map(ev => (
          <div
            key={ev.id}
            className="group relative rounded-2xl overflow-hidden min-h-[290px] flex flex-col justify-end p-5 text-white shadow-lg"
          >
            <img
              src={ev.imageUrl || CHURCH_STOCK_PHOTOS.fellowship}
              alt={ev.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            <div className="relative z-10 space-y-2">
              <div className="text-xs font-medium text-white/85">
                {ev.date} · {ev.time || '10:00 AM'}
              </div>
              <h3 className="text-lg font-bold leading-snug">{ev.title}</h3>
              {ev.location && (
                <div className="text-xs text-white/75 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{ev.location}</span>
                </div>
              )}
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  handleRsvp(ev.title);
                }}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg text-white"
                style={{ backgroundColor: accentColor }}
              >
                <span>{ev.ctaLabel || 'RSVP'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (layout === 'FEATURED_BANNER') {
    const [lead, ...rest] = fallbackItems;
    return (
      <div className="space-y-6">
        {lead && (
          <div
            style={colStyle}
            className={`overflow-hidden grid ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}
          >
            <div className="lg:col-span-6 bg-slate-900/5 flex items-center justify-center overflow-hidden min-h-[240px]">
              <img
                src={lead.imageUrl || CHURCH_STOCK_PHOTOS.fellowship}
                alt={lead.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain max-h-[360px]"
              />
            </div>
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center space-y-3">
              <div className="text-xs font-semibold" style={{ color: accentColor }}>
                Featured Gathering · {lead.date} · {lead.time}
              </div>
              <h3 className="text-2xl font-bold leading-tight">{lead.title}</h3>
              {lead.description && <p className="text-sm opacity-80 leading-relaxed">{lead.description}</p>}
              {lead.location && (
                <div className="text-xs opacity-75 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{lead.location}</span>
                </div>
              )}
              <div className="pt-2">
                <button type="button" onClick={() => handleRsvp(lead.title)} style={primaryBtnStyle}>
                  {lead.ctaLabel || 'Register Now'}
                </button>
              </div>
            </div>
          </div>
        )}
        {rest.length > 0 && (
          <div className={`grid gap-4 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
            {rest.slice(0, 3).map(ev => (
              <div key={ev.id} style={colStyle} className="p-4 space-y-2">
                <div className="text-xs font-medium opacity-70">
                  {ev.date} · {ev.time}
                </div>
                <div className="font-bold text-sm">{ev.title}</div>
                <div className="text-xs opacity-75">{ev.location}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (layout === 'COMPACT_STRIP') {
    return (
      <div className="divide-y divide-current/12 border-y border-current/12">
        {fallbackItems.map(ev => (
          <div
            key={ev.id}
            className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div
                className="w-14 h-14 rounded-xl shrink-0 flex flex-col items-center justify-center text-white text-center px-1"
                style={{ backgroundColor: primaryColor }}
              >
                <Calendar className="w-4 h-4 mb-0.5" />
                <span className="text-[10px] font-bold leading-none truncate w-full">{ev.date.slice(0, 6)}</span>
              </div>
              <div className="min-w-0">
                <div className="font-bold text-base truncate">{ev.title}</div>
                <div className="text-xs opacity-75 flex flex-wrap items-center gap-2 mt-0.5">
                  <span>{ev.date}</span>
                  <span>·</span>
                  <span>{ev.time || '10:00 AM'}</span>
                  {ev.location && (
                    <>
                      <span>·</span>
                      <span>{ev.location}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleRsvp(ev.title)}
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-current/20 hover:bg-current/5 self-start sm:self-center whitespace-nowrap"
            >
              {ev.ctaLabel || 'Details & RSVP'}
            </button>
          </div>
        ))}
      </div>
    );
  }

  if (layout === 'SPLIT_HIGHLIGHT') {
    const first = fallbackItems[0];
    return (
      <div className={`grid gap-6 items-start ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden shadow-lg bg-slate-900/5">
          <img
            src={first?.imageUrl || CHURCH_STOCK_PHOTOS.fellowship}
            alt={first?.title || 'Church Event'}
            referrerPolicy="no-referrer"
            className="w-full h-auto max-h-[360px] object-contain"
          />
        </div>
        <div className="lg:col-span-7 space-y-3">
          {fallbackItems.slice(0, 4).map(ev => (
            <div key={ev.id} style={colStyle} className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold" style={{ color: accentColor }}>
                  {ev.date} · {ev.time}
                </div>
                <div className="font-bold text-base">{ev.title}</div>
                <div className="text-xs opacity-75">{ev.location}</div>
              </div>
              <button
                type="button"
                onClick={() => handleRsvp(ev.title)}
                style={primaryBtnStyle}
                className="text-xs shrink-0"
              >
                {ev.ctaLabel || 'RSVP'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (layout === 'CAROUSEL') {
    const count = fallbackItems.length;
    const visible = [0, 1, 2]
      .slice(0, isMobileViewport ? 1 : Math.min(3, count))
      .map(i => fallbackItems[(carouselOffset + i) % count]);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setCarouselOffset(prev => (prev - 1 + count) % count);
            }}
            className="w-9 h-9 rounded-full border border-current/20 flex items-center justify-center hover:bg-current/5"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setCarouselOffset(prev => (prev + 1) % count);
            }}
            className="w-9 h-9 rounded-full border border-current/20 flex items-center justify-center hover:bg-current/5"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className={`grid gap-5 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
          {visible.map(ev => (
            <div key={ev.id} style={colStyle} className="overflow-hidden flex flex-col">
              <div className="bg-slate-900/5 flex items-center justify-center">
                <img
                  src={ev.imageUrl || CHURCH_STOCK_PHOTOS.fellowship}
                  alt={ev.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-48 object-contain"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium opacity-70">
                    {ev.date} · {ev.time}
                  </div>
                  <h4 className="font-bold text-base">{ev.title}</h4>
                  <p className="text-xs opacity-75 line-clamp-2">{ev.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRsvp(ev.title)}
                  className="text-xs font-semibold inline-flex items-center gap-1"
                  style={{ color: accentColor }}
                >
                  <span>{ev.ctaLabel || 'RSVP Now'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // CLEAN_GRID (Default — Full uncropped photo support)
  return (
    <div className="space-y-5">
      <div className={`grid gap-5 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
        {fallbackItems.slice(0, 6).map(ev => (
          <div key={ev.id} style={colStyle} className="overflow-hidden flex flex-col">
            {ev.imageUrl && (
              <div className="bg-slate-900/[0.04] flex items-center justify-center overflow-hidden">
                <img
                  src={ev.imageUrl}
                  alt={ev.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-52 object-contain"
                />
              </div>
            )}
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: accentColor }}>
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    {ev.date} · {ev.time || '10:00 AM'}
                  </span>
                </div>
                <h4 className="font-bold text-base leading-snug">{ev.title}</h4>
                {ev.description && <p className="text-xs opacity-75 leading-relaxed">{ev.description}</p>}
                {ev.location && (
                  <div className="text-xs opacity-70 flex items-center gap-1 pt-0.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{ev.location}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  handleRsvp(ev.title);
                }}
                style={primaryBtnStyle}
                className="w-full justify-center text-xs"
              >
                {ev.ctaLabel || 'RSVP'}
              </button>
            </div>
          </div>
        ))}
      </div>
      {cfg.buttonLabel && (
        <div>
          <button type="button" onClick={() => !editable && navigateTarget('events')} className="text-xs font-semibold underline underline-offset-4">
            {cfg.buttonLabel}
          </button>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   4. PEOPLE / LEADERSHIP — ALL 5 LAYOUT VARIANTS + INLINE EDITABLE ITEMS
   ============================================================================ */
export const PeopleVariantView: React.FC<SectionVariantCommonProps> = ({
  sec,
  editable,
  isMobileViewport,
  accentColor,
  primaryColor,
  colStyle,
  onInlineUpdateSection,
}) => {
  const cfg = sec.config || {};
  const layout = cfg.peopleLayout || 'CIRCLE_GRID';
  const [activeIdx, setActiveIdx] = useState(0);

  const people =
    cfg.peopleItems && cfg.peopleItems.length > 0
      ? cfg.peopleItems
      : [
          {
            id: 'p-1',
            name: 'Pastor Daniel Brooks',
            role: 'Lead Pastor',
            bio: 'Dedicated to teaching Scripture clearly and caring deeply for every household.',
            photoUrl: CHURCH_STOCK_PHOTOS.sanctuary,
            email: 'pastor@churchcommunity.org',
          },
          {
            id: 'p-2',
            name: 'Hannah Morales',
            role: 'Worship & Creative Director',
            bio: 'Leading congregational worship and equipping musicians across generations.',
            photoUrl: CHURCH_STOCK_PHOTOS.fellowship,
            email: 'worship@churchcommunity.org',
          },
          {
            id: 'p-3',
            name: 'Samuel Osei',
            role: 'Family & Outreach Pastor',
            bio: 'Guiding small groups, youth ministries, and local city care partnerships.',
            photoUrl: CHURCH_STOCK_PHOTOS.doors,
            email: 'care@churchcommunity.org',
          },
        ];

  const updatePerson = (personId: string, patch: Partial<(typeof people)[number]>) => {
    if (!editable) return;
    const next = people.map(p => (p.id === personId ? { ...p, ...patch } : p));
    onInlineUpdateSection?.(sec.id, {}, { peopleItems: next });
  };

  if (layout === 'TESTIMONIAL_CAROUSEL') {
    const active = people[activeIdx % people.length] || people[0];
    return (
      <div style={colStyle} className="p-7 sm:p-10 max-w-3xl mx-auto text-center space-y-5">
        <div className="w-20 h-20 rounded-full overflow-hidden mx-auto border-2 border-current/15 shadow-md">
          {active.photoUrl ? (
            <img src={active.photoUrl} alt={active.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-lg font-bold text-white" style={{ backgroundColor: primaryColor }}>
              {active.name.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
        <blockquote
          contentEditable={editable}
          suppressContentEditableWarning
          onClick={e => editable && e.stopPropagation()}
          onBlur={e => updatePerson(active.id, { bio: e.currentTarget.textContent || '' })}
          className="text-lg sm:text-xl font-medium leading-relaxed outline-none"
        >
          “{active.bio || 'This church feels like home from the moment you walk through the doors.'}”
        </blockquote>
        <div>
          <div className="font-bold text-base">{active.name}</div>
          <div className="text-xs opacity-70">{active.role}</div>
        </div>
        {people.length > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setActiveIdx(prev => (prev - 1 + people.length) % people.length);
              }}
              className="w-8 h-8 rounded-full border border-current/20 flex items-center justify-center hover:bg-current/5"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setActiveIdx(prev => (prev + 1) % people.length);
              }}
              className="w-8 h-8 rounded-full border border-current/20 flex items-center justify-center hover:bg-current/5"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  if (layout === 'SPLIT_BIOS') {
    return (
      <div className="space-y-5">
        {people.map(person => (
          <div
            key={person.id}
            style={colStyle}
            className={`p-5 grid gap-5 items-center ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-12'}`}
          >
            <div className="sm:col-span-3 aspect-square rounded-2xl overflow-hidden bg-slate-200">
              {person.photoUrl ? (
                <img src={person.photoUrl} alt={person.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-white" style={{ backgroundColor: primaryColor }}>
                  {person.name.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="sm:col-span-9 space-y-2">
              <div className="text-xs font-semibold" style={{ color: accentColor }}>
                {person.role}
              </div>
              <h4
                contentEditable={editable}
                suppressContentEditableWarning
                onClick={e => editable && e.stopPropagation()}
                onBlur={e => updatePerson(person.id, { name: e.currentTarget.textContent || person.name })}
                className="text-xl font-bold outline-none"
              >
                {person.name}
              </h4>
              <p
                contentEditable={editable}
                suppressContentEditableWarning
                onClick={e => editable && e.stopPropagation()}
                onBlur={e => updatePerson(person.id, { bio: e.currentTarget.textContent || '' })}
                className="text-sm opacity-80 leading-relaxed outline-none"
              >
                {person.bio}
              </p>
              {person.email && (
                <div className="text-xs opacity-70 inline-flex items-center gap-1.5 pt-1">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{person.email}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (layout === 'ARCH_PORTRAIT') {
    return (
      <div className={`grid gap-6 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
        {people.map(person => (
          <div key={person.id} className="text-center space-y-3">
            <div className="aspect-[3/4] rounded-t-full rounded-b-2xl overflow-hidden shadow-md border border-current/10 mx-auto max-w-[260px]">
              {person.photoUrl ? (
                <img src={person.photoUrl} alt={person.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-white" style={{ backgroundColor: primaryColor }}>
                  {person.name.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="space-y-1">
              <div
                contentEditable={editable}
                suppressContentEditableWarning
                onClick={e => editable && e.stopPropagation()}
                onBlur={e => updatePerson(person.id, { name: e.currentTarget.textContent || person.name })}
                className="font-bold text-base outline-none"
              >
                {person.name}
              </div>
              <div className="text-xs font-medium opacity-75">{person.role}</div>
              {person.bio && <p className="text-xs opacity-70 max-w-xs mx-auto">{person.bio}</p>}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (layout === 'EDITORIAL_CARDS') {
    return (
      <div className={`grid gap-5 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
        {people.map(person => (
          <div key={person.id} style={colStyle} className="overflow-hidden flex flex-col">
            <div className="aspect-[4/3] overflow-hidden bg-slate-200">
              {person.photoUrl ? (
                <img src={person.photoUrl} alt={person.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-white" style={{ backgroundColor: primaryColor }}>
                  {person.name.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="p-5 space-y-1.5">
              <div className="text-xs font-semibold" style={{ color: accentColor }}>
                {person.role}
              </div>
              <div
                contentEditable={editable}
                suppressContentEditableWarning
                onClick={e => editable && e.stopPropagation()}
                onBlur={e => updatePerson(person.id, { name: e.currentTarget.textContent || person.name })}
                className="font-bold text-base outline-none"
              >
                {person.name}
              </div>
              {person.bio && <p className="text-xs opacity-75 leading-relaxed">{person.bio}</p>}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // CIRCLE_GRID (Default)
  return (
    <div className={`grid gap-6 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
      {people.map(person => (
        <div key={person.id} style={colStyle} className="p-6 text-center space-y-3">
          <div className="w-24 h-24 rounded-full overflow-hidden mx-auto border-2 border-current/15 shadow-sm">
            {person.photoUrl ? (
              <img src={person.photoUrl} alt={person.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xl font-bold text-white" style={{ backgroundColor: primaryColor }}>
                {person.name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div
            contentEditable={editable}
            suppressContentEditableWarning
            onClick={e => editable && e.stopPropagation()}
            onBlur={e => updatePerson(person.id, { name: e.currentTarget.textContent || person.name })}
            className="font-bold text-base outline-none"
          >
            {person.name}
          </div>
          <div className="text-xs font-semibold" style={{ color: accentColor }}>
            {person.role}
          </div>
          {person.bio && (
            <p
              contentEditable={editable}
              suppressContentEditableWarning
              onClick={e => editable && e.stopPropagation()}
              onBlur={e => updatePerson(person.id, { bio: e.currentTarget.textContent || '' })}
              className="text-xs opacity-75 leading-relaxed outline-none"
            >
              {person.bio}
            </p>
          )}
        </div>
      ))}
    </div>
  );
};

/* ============================================================================
   5. SERMONS — ALL 4 LAYOUT VARIANTS + ALL 5 MEDIA FORMATS
   ============================================================================ */
export const SermonsVariantView: React.FC<
  SectionVariantCommonProps & {
    sermons: PortalSermon[];
    livestreamUrl?: string;
    isLiveNow?: boolean;
  }
> = ({
  sec,
  editable,
  isMobileViewport,
  accentColor,
  primaryColor,
  colStyle,
  sermons,
  livestreamUrl,
  isLiveNow,
  onSelectPage,
  flashVisitorMsg,
}) => {
  const cfg = sec.config || {};
  const layout = cfg.sermonsLayout || 'THREE_UP_GRID';
  const [selectedId, setSelectedId] = useState<string | null>(sermons[0]?.id || null);

  const list: PortalSermon[] =
    sermons.length > 0
      ? sermons
      : [
          {
            id: 's-demo-1',
            title: 'Walking in Unshakeable Peace',
            speaker: 'Pastor Daniel Brooks',
            series: 'Anchored Hope',
            date: 'Last Sunday',
            scripture: 'Philippians 4:6–7',
            mediaKind: 'VIDEO',
            duration: '38 min',
            thumbnailUrl: CHURCH_STOCK_PHOTOS.worship,
          },
          {
            id: 's-demo-2',
            title: 'Sunday Worship Reel & Highlights',
            speaker: 'Worship Collective',
            series: 'Moments of Grace',
            date: '3 days ago',
            scripture: 'Psalm 100',
            mediaKind: 'INSTAGRAM',
            instagramUrl: 'https://instagram.com',
            duration: '2 min',
            thumbnailUrl: CHURCH_STOCK_PHOTOS.fellowship,
          },
          {
            id: 's-demo-3',
            title: 'Midweek Audio Devotional: Trusting God',
            speaker: 'Hannah Morales',
            series: 'Daily Bread',
            date: 'Wednesday',
            scripture: 'Proverbs 3:5–6',
            mediaKind: 'AUDIO',
            duration: '14 min',
            thumbnailUrl: CHURCH_STOCK_PHOTOS.bible,
          },
        ];

  const activeSermon = list.find(s => s.id === selectedId) || list[0];

  const renderMediaBadgeLabel = (s: PortalSermon) => {
    const k = s.mediaKind || (s.isLiveStream ? 'LIVESTREAM' : s.audioUrl && !s.videoUrl ? 'AUDIO' : 'VIDEO');
    if (k === 'LIVESTREAM') return 'Livestream';
    if (k === 'INSTAGRAM') return 'Instagram';
    if (k === 'AUDIO') return 'Audio Podcast';
    if (k === 'PHOTO') return 'Photo Gallery';
    return 'Video';
  };

  const renderMediaPlayer = (s: PortalSermon) => {
    const kind = s.mediaKind || (s.isLiveStream ? 'LIVESTREAM' : s.audioUrl && !s.videoUrl ? 'AUDIO' : 'VIDEO');
    const yt = getYouTubeEmbed(s.youtubeLiveUrl || s.videoUrl || (kind === 'LIVESTREAM' ? livestreamUrl : undefined));

    if (kind === 'PHOTO' || s.photoUrl) {
      return (
        <div className="relative rounded-2xl overflow-hidden bg-slate-900/5">
          <img
            src={s.photoUrl || s.thumbnailUrl || CHURCH_STOCK_PHOTOS.worship}
            alt={s.title}
            referrerPolicy="no-referrer"
            className="w-full max-h-[380px] object-contain mx-auto"
          />
        </div>
      );
    }
    if (kind === 'INSTAGRAM') {
      return (
        <div className="relative rounded-2xl overflow-hidden aspect-[16/9] bg-gradient-to-br from-rose-500 via-fuchsia-600 to-amber-500 p-6 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold">
              <Instagram className="w-4 h-4" />
              <span>Instagram Reel / Post</span>
            </span>
            <span className="text-xs opacity-85">{s.date}</span>
          </div>
          <div className="space-y-2 max-w-lg">
            <div className="text-xl font-bold">{s.title}</div>
            <div className="text-xs text-white/85">
              {s.speaker} · {s.series}
            </div>
          </div>
          <div>
            <a
              href={editable ? undefined : s.instagramUrl || 'https://instagram.com'}
              target="_blank"
              rel="noreferrer"
              onClick={e => {
                e.stopPropagation();
                if (editable) e.preventDefault();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold shadow-md"
            >
              <span>Open on Instagram</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      );
    }
    if (kind === 'AUDIO') {
      return (
        <div
          className="rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center gap-5"
          style={{ backgroundColor: primaryColor }}
        >
          <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <Headphones className="w-7 h-7" />
          </div>
          <div className="flex-1 w-full space-y-2">
            <div className="text-xs opacity-80">
              Audio Podcast · {s.speaker} · {s.duration || '25 min'}
            </div>
            <div className="font-bold text-lg">{s.title}</div>
            {s.audioUrl ? (
              <audio controls src={s.audioUrl} className="w-full h-9" />
            ) : (
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  flashVisitorMsg?.(`Playing audio message: ${s.title}`);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-900 text-xs font-bold"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Listen Now</span>
              </button>
            )}
          </div>
        </div>
      );
    }
    if (yt) {
      return (
        <div className="aspect-video rounded-2xl overflow-hidden bg-black shadow-lg">
          <iframe
            src={yt}
            title={s.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }
    return (
      <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 group">
        <img
          src={s.thumbnailUrl || CHURCH_STOCK_PHOTOS.worship}
          alt={s.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-between p-5 text-white">
          <div className="flex items-center justify-between text-xs">
            <span>{renderMediaBadgeLabel(s)}</span>
            {kind === 'LIVESTREAM' && isLiveNow && (
              <span className="inline-flex items-center gap-1.5 font-bold text-rose-300">
                <Radio className="w-3.5 h-3.5" /> LIVE NOW
              </span>
            )}
          </div>
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="text-lg font-bold">{s.title}</div>
              <div className="text-xs text-white/80">
                {s.speaker} · {s.scripture}
              </div>
            </div>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                if (!editable) onSelectPage?.('sermons');
              }}
              className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              <Play className="w-5 h-5 fill-white text-white ml-0.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (layout === 'CINEMA_FEATURE') {
    return (
      <div className="space-y-5">
        {activeSermon && renderMediaPlayer(activeSermon)}
        {list.length > 1 && (
          <div className={`grid gap-3 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'}`}>
            {list.slice(0, 3).map(s => (
              <button
                key={s.id}
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setSelectedId(s.id);
                }}
                style={colStyle}
                className={`p-3.5 text-left transition-all ${
                  activeSermon?.id === s.id ? 'ring-2 ring-teal-500' : 'opacity-85 hover:opacity-100'
                }`}
              >
                <div className="text-[11px] font-medium opacity-70">
                  {renderMediaBadgeLabel(s)} · {s.date}
                </div>
                <div className="font-bold text-sm mt-0.5 line-clamp-1">{s.title}</div>
                <div className="text-xs opacity-70 truncate">{s.speaker}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (layout === 'SPLIT_PLAYER') {
    return (
      <div className={`grid gap-6 items-start ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
        <div className="lg:col-span-7">{activeSermon && renderMediaPlayer(activeSermon)}</div>
        <div className="lg:col-span-5 space-y-2.5">
          {list.slice(0, 4).map(s => (
            <button
              key={s.id}
              type="button"
              onClick={e => {
                e.stopPropagation();
                setSelectedId(s.id);
              }}
              style={colStyle}
              className={`w-full p-3.5 text-left flex items-center gap-3 transition-all ${
                activeSermon?.id === s.id ? 'ring-2 ring-teal-500' : ''
              }`}
            >
              <div
                className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-white"
                style={{ backgroundColor: activeSermon?.id === s.id ? accentColor : primaryColor }}
              >
                {s.mediaKind === 'AUDIO' ? (
                  <Headphones className="w-4 h-4" />
                ) : s.mediaKind === 'PHOTO' ? (
                  <ImageIcon className="w-4 h-4" />
                ) : s.mediaKind === 'INSTAGRAM' ? (
                  <Instagram className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm truncate">{s.title}</div>
                <div className="text-[11px] opacity-70 truncate">
                  {s.speaker} · {renderMediaBadgeLabel(s)}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (layout === 'SERIES_LIST') {
    return (
      <div className="divide-y divide-current/12 border-y border-current/12">
        {list.slice(0, 6).map(s => (
          <div key={s.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-medium opacity-70">
                {s.series || 'Sunday Teaching'} · {renderMediaBadgeLabel(s)} · {s.date}
              </div>
              <div className="font-bold text-base">{s.title}</div>
              <div className="text-xs opacity-75">
                {s.speaker} {s.scripture ? `· ${s.scripture}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setSelectedId(s.id);
                if (!editable) onSelectPage?.('sermons');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-current/20 hover:bg-current/5 self-start sm:self-center whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{s.mediaKind === 'AUDIO' ? 'Listen' : s.mediaKind === 'PHOTO' ? 'View Photos' : 'Watch'}</span>
            </button>
          </div>
        ))}
      </div>
    );
  }

  // THREE_UP_GRID (Default)
  return (
    <div className={`grid gap-5 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
      {list.slice(0, 6).map(s => (
        <div key={s.id} style={colStyle} className="overflow-hidden flex flex-col group">
          <div className="relative aspect-video bg-slate-900 overflow-hidden">
            <img
              src={s.photoUrl || s.thumbnailUrl || CHURCH_STOCK_PHOTOS.worship}
              alt={s.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end justify-between p-3.5 text-white">
              <span className="text-[11px] font-semibold">{renderMediaBadgeLabel(s)}</span>
              <span
                className="w-9 h-9 rounded-full flex items-center justify-center shadow-md"
                style={{ backgroundColor: accentColor }}
              >
                {s.mediaKind === 'AUDIO' ? (
                  <Headphones className="w-4 h-4" />
                ) : s.mediaKind === 'INSTAGRAM' ? (
                  <Instagram className="w-4 h-4" />
                ) : s.mediaKind === 'PHOTO' ? (
                  <ImageIcon className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                )}
              </span>
            </div>
          </div>
          <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
            <div>
              <div className="text-[11px] opacity-70">
                {s.date} · {s.series || 'Sunday Message'}
              </div>
              <h4 className="font-bold text-sm mt-0.5 leading-snug">{s.title}</h4>
              <div className="text-xs opacity-75 mt-1">
                {s.speaker} {s.scripture ? `· ${s.scripture}` : ''}
              </div>
            </div>
            {s.mediaKind === 'AUDIO' && s.audioUrl && (
              <audio controls src={s.audioUrl} className="w-full h-8 mt-2" />
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

/* ============================================================================
   6. FAQ ACCORDION & SPLIT TEXT VIEW (TEXT_HTML)
   ============================================================================ */
export const FaqAccordionView: React.FC<{
  sec: PortalWebsiteSection;
  editable: boolean;
  colStyle: React.CSSProperties;
  accentColor: string;
  onInlineUpdateSection?: SectionVariantCommonProps['onInlineUpdateSection'];
}> = ({ sec, editable, colStyle, accentColor, onInlineUpdateSection }) => {
  const cfg = sec.config || {};
  const faqItems = cfg.faqItems || [];
  const [openId, setOpenId] = useState<string | null>(faqItems[0]?.id || null);

  if (faqItems.length === 0) return null;

  const updateFaq = (id: string, patch: { question?: string; answer?: string }) => {
    if (!editable) return;
    onInlineUpdateSection?.(
      sec.id,
      {},
      { faqItems: faqItems.map(item => (item.id === id ? { ...item, ...patch } : item)) }
    );
  };

  return (
    <div className="space-y-2.5 mt-4">
      {faqItems.map(item => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} style={colStyle} className="overflow-hidden">
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setOpenId(isOpen ? null : item.id);
              }}
              className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left"
            >
              <span
                contentEditable={editable}
                suppressContentEditableWarning
                onClick={e => editable && e.stopPropagation()}
                onBlur={e => updateFaq(item.id, { question: e.currentTarget.textContent || item.question })}
                className="font-semibold text-sm outline-none"
              >
                {item.question}
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                style={{ color: accentColor }}
              />
            </button>
            {isOpen && (
              <div
                contentEditable={editable}
                suppressContentEditableWarning
                onClick={e => editable && e.stopPropagation()}
                onBlur={e => updateFaq(item.id, { answer: e.currentTarget.textContent || item.answer })}
                className="px-5 pb-4 text-xs sm:text-sm opacity-80 leading-relaxed border-t border-current/10 pt-3 outline-none"
              >
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
      {editable && (
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            const nextId = `faq-${Date.now()}`;
            onInlineUpdateSection?.(
              sec.id,
              {},
              {
                faqItems: [
                  ...faqItems,
                  {
                    id: nextId,
                    question: 'What time should I arrive on Sunday?',
                    answer: 'Doors open 20 minutes before service with fresh coffee and kids check-in ready.',
                  },
                ],
              }
            );
            setOpenId(nextId);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-dashed border-current/30 opacity-80 hover:opacity-100"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add FAQ Question</span>
        </button>
      )}
    </div>
  );
};

/* ============================================================================
   7. MARQUEE — 4 STYLES + DIRECTION + PAUSE ON HOVER
   ============================================================================ */
export const MarqueeVariantView: React.FC<{
  sec: PortalWebsiteSection;
  accentColor: string;
  themeTokens: PortalThemeTokens;
}> = ({ sec, accentColor, themeTokens }) => {
  const cfg = sec.config || {};
  const words =
    cfg.marqueeWords && cfg.marqueeWords.length > 0
      ? cfg.marqueeWords
      : ['SUNDAY WORSHIP', 'COMMUNITY GROUPS', 'YOUTH & KIDS', 'LOCAL OUTREACH', 'PRAYER NIGHTS'];
  const repeated = [...words, ...words, ...words];
  const style = cfg.marqueeStyle || 'BOLD_BAR';
  const direction = cfg.marqueeDirection === 'RIGHT' ? 'reverse' : 'normal';
  const pauseHover = cfg.marqueePauseOnHover !== false;

  if (style === 'KINETIC_CURVE') {
    const tl = cfg.textLoop || {};
    const bannerText = words.join(` ${tl.separator || '•'} `);
    return (
      <div className="w-full py-2">
        <TextLoop
          text={bannerText}
          shape={tl.shape || 'wave'}
          curviness={tl.curviness ?? 55}
          tilt={tl.tilt ?? 0}
          speed={tl.speed ?? (cfg.marqueeSpeedSec ? Math.max(0.4, Math.min(3, 24 / cfg.marqueeSpeedSec)) : 1)}
          direction={cfg.marqueeDirection === 'RIGHT' ? 'reverse' : 'forward'}
          separator={tl.separator || '•'}
          ribbon={tl.ribbon ?? true}
          ribbonColor={tl.ribbonColor || accentColor}
          ribbonWidth={tl.ribbonWidth ?? 44}
          cross={Boolean(tl.cross)}
          crossAngle={tl.crossAngle ?? 10}
          outline={Boolean(tl.outline)}
          edgeFade={tl.edgeFade ?? 0.2}
          draggable={tl.draggable !== false}
          pauseOnHover={pauseHover}
          style={{ fontFamily: themeTokens.headingFont }}
        />
      </div>
    );
  }

  const wrapperClass =
    style === 'GLASS_STRIP'
      ? 'rounded-2xl bg-white/12 backdrop-blur-md border border-current/15 py-2.5'
      : style === 'OUTLINE'
      ? 'border-y border-current/20 py-2.5'
      : 'py-1.5';

  return (
    <div className={`overflow-hidden w-full select-none ${wrapperClass} group/marquee`}>
      <div
        className={`wb-marquee-track items-center gap-8 ${
          pauseHover ? 'group-hover/marquee:[animation-play-state:paused]' : ''
        }`}
        style={{
          animationDuration: `${cfg.marqueeSpeedSec || 24}s`,
          animationDirection: direction,
        }}
      >
        {repeated.map((w, i) => (
          <span
            key={`${w}-${i}`}
            className={`inline-flex items-center gap-8 whitespace-nowrap ${
              style === 'SERIF_EDITORIAL'
                ? 'text-lg sm:text-xl italic font-medium tracking-normal'
                : style === 'OUTLINE'
                ? 'text-base sm:text-lg font-extrabold tracking-[0.16em] uppercase opacity-85'
                : 'text-sm sm:text-base font-extrabold tracking-[0.18em] uppercase'
            }`}
            style={{
              fontFamily:
                style === 'SERIF_EDITORIAL'
                  ? 'Georgia, "Playfair Display", serif'
                  : themeTokens.headingFont,
              WebkitTextStroke: style === 'OUTLINE' ? '1px currentColor' : undefined,
              color: style === 'OUTLINE' ? 'transparent' : undefined,
            }}
          >
            <span>{w}</span>
            <span
              className="w-2 h-2 rounded-full opacity-75 shrink-0"
              style={{ backgroundColor: accentColor }}
            />
          </span>
        ))}
      </div>
    </div>
  );
};
