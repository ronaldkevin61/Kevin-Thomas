import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  X,
  Smartphone,
  Monitor,
  GripVertical,
  Plus,
  LayoutTemplate,
  Columns3,
  FileText,
  Image as ImageIcon,
  Users,
  AlignLeft,
  Mail,
  Share2,
  Heart,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { PortalWebsiteSection } from '../types';
import {
  BLOCK_GALLERY_CATEGORIES,
  BlockDesignPreset,
  BlockGalleryCategoryId,
  ODOO_BLOCK_DESIGN_PRESETS,
} from '../utils/websiteBlockPresets';
import { CHURCH_STOCK_PHOTOS } from '../utils/websiteBuilderTemplates';

interface WebsiteBlockGalleryModalProps {
  open: boolean;
  initialCategory?: BlockGalleryCategoryId;
  churchName: string;
  address: string;
  palette: [string, string, string, string, string];
  onClose: () => void;
  onInsertSection: (section: PortalWebsiteSection) => void;
  onStartDragPreset?: (section: PortalWebsiteSection) => void;
}

const CATEGORY_ICONS: Record<BlockGalleryCategoryId, React.ComponentType<{ className?: string }>> = {
  INTRO: LayoutTemplate,
  MOTION: Sparkles,
  COLUMNS: Columns3,
  CONTENT: FileText,
  IMAGES: ImageIcon,
  PEOPLE: Users,
  TEXT: AlignLeft,
  CONTACT_FORMS: Mail,
  SOCIAL: Share2,
  CHURCH_MINISTRY: Heart,
  EVENTS: Calendar,
};

/** Visual miniature preview card matching each preset's distinct structural layout */
const PresetMiniPreview: React.FC<{
  preset: BlockDesignPreset;
  primary: string;
  accent: string;
  surface: string;
  mobilePreview: boolean;
}> = ({ preset, primary, accent, surface, mobilePreview }) => {
  const kind = preset.previewKind;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-velaza-200/80 dark:border-neutral-700/80 bg-white dark:bg-neutral-900 transition-all ${
        mobilePreview ? 'max-w-[180px] mx-auto aspect-[9/14]' : 'aspect-[16/9]'
      }`}
    >
      {preset.badge && (
        <span
          className="absolute top-2 right-2 z-20 px-2 py-0.5 rounded-md text-[10px] font-bold text-white shadow-sm"
          style={{ backgroundColor: accent }}
        >
          {preset.badge}
        </span>
      )}

      {/* HERO PREVIEWS */}
      {(kind === 'HERO_FULL' || kind === 'HERO_PARALLAX' || kind === 'HERO_CAROUSEL') && (
        <div className="w-full h-full relative flex flex-col justify-end p-3">
          <img
            src={
              kind === 'HERO_PARALLAX'
                ? CHURCH_STOCK_PHOTOS.worship
                : kind === 'HERO_CAROUSEL'
                ? CHURCH_STOCK_PHOTOS.fellowship
                : CHURCH_STOCK_PHOTOS.doors
            }
            alt={preset.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />
          <div className={`relative z-10 ${kind === 'HERO_PARALLAX' ? 'text-center items-center flex flex-col my-auto' : ''}`}>
            <div className="text-[11px] font-bold text-white leading-tight line-clamp-2">
              {preset.name}
            </div>
            <div className="mt-1.5 flex gap-1.5">
              <span className="px-2 py-0.5 rounded text-[8px] font-bold text-white" style={{ backgroundColor: accent }}>
                Plan Visit
              </span>
              <span className="px-2 py-0.5 rounded text-[8px] font-bold bg-white/20 text-white backdrop-blur-sm">
                Watch
              </span>
            </div>
          </div>
          {kind === 'HERO_CAROUSEL' && (
            <div className="relative z-10 flex justify-center gap-1 mt-1.5">
              <span className="w-3 h-1 rounded-full bg-white" />
              <span className="w-1.5 h-1 rounded-full bg-white/50" />
              <span className="w-1.5 h-1 rounded-full bg-white/50" />
            </div>
          )}
        </div>
      )}

      {(kind === 'HERO_SPLIT' || kind === 'HERO_EDITORIAL') && (
        <div className={`w-full h-full grid ${mobilePreview ? 'grid-cols-1' : 'grid-cols-2'} bg-velaza-50/70 dark:bg-neutral-900`}>
          {kind === 'HERO_EDITORIAL' && (
            <div className="relative overflow-hidden">
              <img src={CHURCH_STOCK_PHOTOS.bible} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="p-3 flex flex-col justify-center gap-1.5">
            <div className="text-[11px] font-serif font-bold text-velaza-900 dark:text-white leading-tight">
              Welcome Home
            </div>
            <div className="h-1.5 w-4/5 rounded bg-velaza-300/70 dark:bg-neutral-700" />
            <div className="h-1.5 w-2/3 rounded bg-velaza-200/80 dark:bg-neutral-800" />
            <span className="mt-1 w-fit px-2 py-0.5 rounded text-[8px] font-bold text-white" style={{ backgroundColor: primary }}>
              Discover
            </span>
          </div>
          {kind === 'HERO_SPLIT' && (
            <div className="relative p-2">
              <img src={CHURCH_STOCK_PHOTOS.sanctuary} alt="" className="w-full h-full object-cover rounded-lg" />
            </div>
          )}
        </div>
      )}

      {kind === 'HERO_STREAM_SPLIT' && (
        <div className={`w-full h-full grid ${mobilePreview ? 'grid-cols-1' : 'grid-cols-12'} gap-1.5 p-2.5 bg-velaza-50/70 dark:bg-neutral-900`}>
          <div className={`${mobilePreview ? '' : 'col-span-5'} flex flex-col justify-center gap-1`}>
            <div className="text-[10.5px] font-serif font-bold text-velaza-900 dark:text-white leading-tight">
              Streaming Faith
            </div>
            <div className="h-1.5 w-4/5 rounded bg-velaza-300/80 dark:bg-neutral-700" />
            <div className="h-1 w-2/3 rounded bg-velaza-200/80 dark:bg-neutral-800" />
            <span className="mt-1 w-fit px-1.5 py-0.5 rounded text-[7px] font-bold text-white" style={{ backgroundColor: primary }}>
              Plan Visit
            </span>
          </div>
          <div className={`${mobilePreview ? 'h-20' : 'col-span-7 h-full'} relative rounded-lg overflow-hidden border border-velaza-200/80 dark:border-neutral-700 bg-white/60 dark:bg-neutral-950/60`}>
            <img src={CHURCH_STOCK_PHOTOS.doors} alt="" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded object-cover opacity-55" />
            <img src={CHURCH_STOCK_PHOTOS.sanctuary} alt="" className="absolute top-1.5 left-1.5 w-10 h-9 rounded-md object-cover shadow-md border border-white/85 -rotate-3" />
            <img src={CHURCH_STOCK_PHOTOS.bible} alt="" className="absolute top-1.5 right-1.5 w-10 h-8 rounded-md object-cover shadow-md border border-white/85 rotate-3" />
            <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="absolute bottom-1.5 left-2 w-11 h-8 rounded-md object-cover shadow-md border border-white/85 rotate-2" />
            <img src={CHURCH_STOCK_PHOTOS.worship} alt="" className="absolute bottom-1.5 right-2 w-12 h-9 rounded-md object-cover shadow-lg border border-white/90 -rotate-2" />
          </div>
        </div>
      )}

      {kind === 'HERO_GLASS' && (
        <div className="w-full h-full relative flex items-center justify-center p-3">
          <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="relative z-10 w-4/5 rounded-xl bg-white/75 backdrop-blur-md border border-white/60 p-2.5 shadow-md text-center">
            <div className="text-[10px] font-bold text-slate-900">Frosted Sanctuary Hero</div>
            <div className="h-1 w-2/3 mx-auto mt-1 rounded bg-slate-600/40" />
            <div className="mt-2 inline-block px-2 py-0.5 rounded-full text-[8px] font-bold text-white" style={{ backgroundColor: primary }}>
              Join Sunday
            </div>
          </div>
        </div>
      )}

      {kind === 'HERO_MOSAIC' && (
        <div className="w-full h-full p-2.5 grid grid-cols-12 gap-1.5 bg-velaza-50 dark:bg-neutral-900">
          <div className="col-span-5 flex flex-col justify-center gap-1">
            <div className="text-[10px] font-bold text-velaza-900 dark:text-white leading-tight">Together in Mission</div>
            <div className="h-1 w-full rounded bg-velaza-300 dark:bg-neutral-700" />
            <span className="mt-1 w-fit px-1.5 py-0.5 rounded text-[7px] font-bold text-white" style={{ backgroundColor: accent }}>Connect</span>
          </div>
          <div className="col-span-7 grid grid-cols-2 gap-1">
            <img src={CHURCH_STOCK_PHOTOS.worship} alt="" className="w-full h-full object-cover rounded-md row-span-2" />
            <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="w-full h-full object-cover rounded-md" />
            <img src={CHURCH_STOCK_PHOTOS.bible} alt="" className="w-full h-full object-cover rounded-md" />
          </div>
        </div>
      )}

      {kind === 'HERO_MINIMAL' && (
        <div className="w-full h-full p-3 flex flex-col items-center justify-center text-center" style={{ backgroundColor: surface }}>
          <div className="text-[12px] font-serif font-bold text-slate-900 leading-tight">Love God · Love People</div>
          <div className="h-1 w-1/2 mt-1.5 rounded bg-slate-400/60" />
          <div className="mt-2 flex gap-1">
            <span className="px-2 py-0.5 rounded text-[8px] font-bold text-white" style={{ backgroundColor: primary }}>Join Sunday</span>
            <span className="px-2 py-0.5 rounded border border-slate-300 text-[8px] font-bold text-slate-700">Give</span>
          </div>
        </div>
      )}

      {(kind === 'HERO_GALLERY_WALL' || kind === 'HERO_CARD_STACK' || kind === 'HERO_STORY_LOGOS' || kind === 'HERO_PORTRAIT_DIAL' || kind === 'HERO_ACCORDION_SPLIT' || kind === 'HERO_SOFT_FADE' || kind === 'HERO_SUNLIT_SHADOW') && (
        <div className="w-full h-full p-2.5 grid grid-cols-12 gap-2 items-center bg-velaza-50/70 dark:bg-neutral-900">
          <div className="col-span-5 space-y-1">
            <div className="text-[9.5px] font-bold text-velaza-900 dark:text-white leading-tight line-clamp-2">{preset.name}</div>
            <div className="h-1 w-4/5 rounded bg-velaza-300 dark:bg-neutral-700" />
            <span className="inline-block px-1.5 py-0.5 rounded text-[7px] font-bold text-white" style={{ backgroundColor: accent }}>Explore</span>
          </div>
          <div className="col-span-7 h-full rounded-lg overflow-hidden relative flex items-center justify-center bg-white/80 dark:bg-neutral-950/60 border border-velaza-200/70 dark:border-neutral-700">
            {kind === 'HERO_ACCORDION_SPLIT' ? (
              <div className="flex gap-1 w-full h-full p-1">
                <img src={CHURCH_STOCK_PHOTOS.worship} alt="" className="flex-[3] h-full object-cover rounded" />
                <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="flex-1 h-full object-cover rounded opacity-75" />
                <img src={CHURCH_STOCK_PHOTOS.bible} alt="" className="flex-1 h-full object-cover rounded opacity-75" />
              </div>
            ) : kind === 'HERO_GALLERY_WALL' ? (
              <div className="grid grid-cols-3 gap-0.5 p-1 -skew-y-3 scale-95">
                {[CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.sanctuary, CHURCH_STOCK_PHOTOS.fellowship, CHURCH_STOCK_PHOTOS.bible, CHURCH_STOCK_PHOTOS.doors, CHURCH_STOCK_PHOTOS.worship].map((src, i) => (
                  <img key={i} src={src} alt="" className="w-full h-7 object-cover rounded-xs" />
                ))}
              </div>
            ) : (
              <img src={CHURCH_STOCK_PHOTOS.sanctuary} alt="" className="w-full h-full object-cover" />
            )}
          </div>
        </div>
      )}

      {(kind === 'HERO_ARCH_DRIFT' || kind === 'HERO_ROUTE_MAP' || kind === 'HERO_CORNER_CUTOUT' || kind === 'HERO_INLINE_PHOTOS' || kind === 'HERO_PARTICLE_WAVES' || kind === 'HERO_DIGIT_FLAME' || kind === 'HERO_MASKED_HEADING' || kind === 'IMG_CIRCULAR_ARC' || kind === 'CONTENT_TEXT_LOOP' || kind === 'BG_DOTTED_WAVES' || kind === 'BG_STIPPLE_GRADIENT') && (
        <div className={`w-full h-full relative p-2.5 flex flex-col justify-center items-center text-center overflow-hidden ${kind === 'HERO_DIGIT_FLAME' || kind === 'HERO_PARTICLE_WAVES' ? 'bg-slate-900 text-white' : 'bg-velaza-50 dark:bg-neutral-900 text-velaza-900 dark:text-white'}`}>
          {kind === 'HERO_ARCH_DRIFT' && (
            <div className="relative z-10 px-4 py-2 rounded-t-full bg-white/95 dark:bg-neutral-900/95 shadow-md border border-velaza-200 dark:border-neutral-700 text-[9px] font-bold">
              {preset.name}
            </div>
          )}
          {kind === 'HERO_CORNER_CUTOUT' && (
            <>
              <img src={CHURCH_STOCK_PHOTOS.sanctuary} alt="" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute top-0 left-0 bg-white dark:bg-neutral-900 rounded-br-xl px-2.5 py-2 text-[9px] font-bold shadow">
                Rooted In Scripture
              </div>
            </>
          )}
          {kind !== 'HERO_ARCH_DRIFT' && kind !== 'HERO_CORNER_CUTOUT' && (
            <div className="space-y-1 z-10">
              <div className="text-[10.5px] font-extrabold tracking-tight leading-tight">{preset.name}</div>
              <div className="flex items-center justify-center gap-1">
                <span className="h-1.5 w-8 rounded-full" style={{ backgroundColor: accent }} />
                <span className="h-1.5 w-4 rounded-full opacity-40 bg-current" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* COLUMNS PREVIEWS */}
      {(kind === 'COL_3_CARDS' || kind === 'COL_6_GRID') && (
        <div className="w-full h-full p-2.5 bg-velaza-50/50 dark:bg-neutral-900 flex flex-col justify-center gap-1.5">
          <div className={`grid ${mobilePreview ? 'grid-cols-1' : 'grid-cols-3'} gap-1.5`}>
            {[CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.fellowship, CHURCH_STOCK_PHOTOS.bible].map((src, i) => (
              <div key={i} className="rounded-md bg-white dark:bg-neutral-800 border border-velaza-200/70 dark:border-neutral-700 overflow-hidden">
                <img src={src} alt="" className="w-full h-9 object-cover" />
                <div className="p-1 space-y-0.5">
                  <div className="h-1.5 w-3/4 rounded bg-velaza-700/70 dark:bg-neutral-300" />
                  <div className="h-1 w-full rounded bg-velaza-200 dark:bg-neutral-700" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {kind === 'COL_NUMBERED' && (
        <div className="w-full h-full p-3 bg-white dark:bg-neutral-900 flex flex-col justify-center gap-2">
          <div className="text-[10px] font-serif font-bold text-velaza-900 dark:text-white">Your Next Steps</div>
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3'].map(num => (
              <div key={num} className="space-y-1">
                <div className="text-sm font-bold" style={{ color: primary }}>{num}</div>
                <div className="h-1 w-full rounded bg-velaza-300 dark:bg-neutral-700" />
                <div className="h-1 w-2/3 rounded bg-velaza-200 dark:bg-neutral-800" />
              </div>
            ))}
          </div>
        </div>
      )}

      {kind === 'COL_BENTO_STATS' && (
        <div className="w-full h-full p-2.5 grid grid-cols-2 gap-1.5" style={{ backgroundColor: `${accent}18` }}>
          <div className="rounded-lg bg-white dark:bg-neutral-800 p-2 flex flex-col justify-between">
            <span className="text-xs font-black text-velaza-900 dark:text-white">1.2k</span>
            <span className="text-[8px] text-velaza-500">Worshippers</span>
          </div>
          <div className="rounded-lg p-2 flex flex-col justify-between text-white" style={{ backgroundColor: primary }}>
            <span className="text-xs font-black">36</span>
            <span className="text-[8px] text-white/80">Small Groups</span>
          </div>
          <div className="col-span-2 rounded-lg p-1.5 text-white flex items-center justify-between" style={{ backgroundColor: accent }}>
            <span className="text-[10px] font-black">100% Missions Focused</span>
            <span className="text-[8px] opacity-85">Learn more →</span>
          </div>
        </div>
      )}

      {(kind === 'COL_2_SPLIT' || kind === 'COL_4_ICON') && (
        <div className="w-full h-full p-2.5 bg-white dark:bg-neutral-900 flex items-center">
          <div className={`w-full grid ${kind === 'COL_4_ICON' && !mobilePreview ? 'grid-cols-4' : 'grid-cols-2'} gap-1.5`}>
            {(kind === 'COL_4_ICON' ? [0, 1, 2, 3] : [0, 1]).map(i => (
              <div key={i} className="rounded-lg border border-velaza-200/80 dark:border-neutral-700 p-2 space-y-1">
                <div className="w-4 h-4 rounded-md" style={{ backgroundColor: `${accent}30` }} />
                <div className="h-1.5 w-3/4 rounded bg-velaza-800/70 dark:bg-neutral-300" />
                <div className="h-1 w-full rounded bg-velaza-200 dark:bg-neutral-700" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTENT & MARQUEE */}
      {(kind === 'CONTENT_SPLIT_R' || kind === 'CONTENT_SPLIT_L' || kind === 'CONTENT_ARCH' || kind === 'CONTENT_DEVICE') && (
        <div className="w-full h-full p-2.5 grid grid-cols-2 gap-2 items-center bg-white dark:bg-neutral-900">
          {(kind === 'CONTENT_SPLIT_L' || kind === 'CONTENT_ARCH') && (
            <img
              src={CHURCH_STOCK_PHOTOS.sanctuary}
              alt=""
              className={`w-full h-20 object-cover ${kind === 'CONTENT_ARCH' ? 'rounded-full' : 'rounded-lg'}`}
            />
          )}
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-velaza-900 dark:text-white leading-tight">{preset.name}</div>
            <div className="h-1 w-full rounded bg-velaza-300 dark:bg-neutral-700" />
            <div className="h-1 w-4/5 rounded bg-velaza-200 dark:bg-neutral-800" />
            <span className="inline-block mt-1 px-2 py-0.5 rounded text-[7px] font-bold text-white" style={{ backgroundColor: primary }}>Learn More</span>
          </div>
          {(kind === 'CONTENT_SPLIT_R' || kind === 'CONTENT_DEVICE') && (
            <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="w-full h-20 object-cover rounded-lg" />
          )}
        </div>
      )}

      {kind === 'CONTENT_MARQUEE' && (
        <div className="w-full h-full flex items-center justify-center px-2" style={{ backgroundColor: primary }}>
          <div className="whitespace-nowrap text-[11px] font-black tracking-widest text-white/95 uppercase">
            LOVE GOD · LOVE PEOPLE · SERVE OUR CITY
          </div>
        </div>
      )}

      {/* IMAGES PREVIEWS */}
      {(kind === 'IMG_BENTO' || kind === 'IMG_GALLERY' || kind === 'IMG_SHAPES' || kind === 'IMG_CAROUSEL' || kind === 'IMG_PARALLAX') && (
        <div className="w-full h-full p-2 bg-velaza-50 dark:bg-neutral-900 grid grid-cols-3 gap-1">
          <img
            src={CHURCH_STOCK_PHOTOS.worship}
            alt=""
            className={`w-full h-full object-cover ${kind === 'IMG_SHAPES' ? 'rounded-full' : 'rounded-md'} col-span-2`}
          />
          <div className="grid grid-rows-2 gap-1">
            <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className={`w-full h-full object-cover ${kind === 'IMG_SHAPES' ? 'rounded-full' : 'rounded-md'}`} />
            <img src={CHURCH_STOCK_PHOTOS.bible} alt="" className="w-full h-full object-cover rounded-md" />
          </div>
        </div>
      )}

      {/* PEOPLE PREVIEWS */}
      {(kind === 'PEOPLE_CIRCLES' || kind === 'PEOPLE_ARCHES' || kind === 'PEOPLE_BIOS' || kind === 'PEOPLE_TESTIMONIALS' || kind === 'PEOPLE_PARTNERS') && (
        <div className="w-full h-full p-2.5 bg-white dark:bg-neutral-900 flex flex-col justify-center gap-2">
          <div className="text-[9px] font-bold text-center text-velaza-800 dark:text-neutral-200">{preset.name}</div>
          <div className="grid grid-cols-3 gap-2">
            {[CHURCH_STOCK_PHOTOS.sanctuary, CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.fellowship].map((src, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <img
                  src={src}
                  alt=""
                  className={`w-9 h-9 object-cover ${kind === 'PEOPLE_ARCHES' ? 'rounded-t-full rounded-b-md' : 'rounded-full'}`}
                />
                <div className="h-1 w-10 rounded bg-velaza-300 dark:bg-neutral-700" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TEXT & FAQ PREVIEWS */}
      {(kind === 'TEXT_STATEMENT' || kind === 'TEXT_FAQ_SPLIT' || kind === 'TEXT_FAQ_CENTER' || kind === 'TEXT_TOC' || kind === 'TEXT_HIGHLIGHTS') && (
        <div className="w-full h-full p-3 bg-white dark:bg-neutral-900 flex flex-col justify-center gap-1.5">
          <div className="text-[10px] font-serif font-bold text-velaza-900 dark:text-white leading-snug">
            {kind.includes('FAQ') ? 'Frequently Asked Questions' : preset.name}
          </div>
          <div className="space-y-1">
            <div className="h-2.5 rounded border border-velaza-200 dark:border-neutral-700 px-1.5 flex items-center justify-between">
              <span className="h-1 w-2/3 bg-velaza-400/70 rounded" />
              <span className="text-[7px] text-velaza-500">▾</span>
            </div>
            <div className="h-2.5 rounded border border-velaza-200 dark:border-neutral-700 px-1.5 flex items-center justify-between">
              <span className="h-1 w-1/2 bg-velaza-400/70 rounded" />
              <span className="text-[7px] text-velaza-500">▾</span>
            </div>
          </div>
        </div>
      )}

      {/* CONTACT, FORMS, PRAYER, GIVING, SOCIAL, SERMONS, EVENTS */}
      {(kind === 'CONTACT_FORM_FULL' || kind === 'CONTACT_MAP_SPLIT' || kind === 'CONTACT_PHOTO_FORM' || kind === 'CONTACT_NEWSLETTER' || kind === 'CONTACT_POPUP') && (
        <div className="w-full h-full p-2.5 bg-velaza-50/70 dark:bg-neutral-900 grid grid-cols-2 gap-2 items-center">
          <div className="space-y-1">
            <div className="text-[9px] font-bold text-velaza-900 dark:text-white">{preset.name}</div>
            <div className="h-3 rounded bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700" />
            <div className="h-3 rounded bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700" />
            <span className="inline-block px-2 py-0.5 rounded text-[7px] font-bold text-white" style={{ backgroundColor: primary }}>Submit</span>
          </div>
          <div className="h-full rounded-lg overflow-hidden bg-velaza-200/70 dark:bg-neutral-800 flex items-center justify-center">
            {kind === 'CONTACT_MAP_SPLIT' ? (
              <div className="w-full h-full bg-emerald-100/80 dark:bg-emerald-950/40 flex items-center justify-center">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: accent }} />
              </div>
            ) : (
              <img src={CHURCH_STOCK_PHOTOS.doors} alt="" className="w-full h-full object-cover" />
            )}
          </div>
        </div>
      )}

      {(kind === 'SOCIAL_GRID' || kind === 'SOCIAL_WHATSAPP' || kind === 'SOCIAL_STRIP') && (
        <div className="w-full h-full p-3 bg-white dark:bg-neutral-900 flex flex-col items-center justify-center gap-2">
          <div className="text-[9px] font-bold text-velaza-900 dark:text-white">{preset.name}</div>
          <div className="flex items-center gap-1.5">
            {['#FF0000', '#E1306C', '#1877F2', '#25D366'].map((col, idx) => (
              <span key={idx} className="w-6 h-6 rounded-full" style={{ backgroundColor: col }} />
            ))}
          </div>
        </div>
      )}

      {(kind === 'PRAYER_CLEAN' || kind === 'PRAYER_SPLIT' || kind === 'PRAYER_GLASS' || kind === 'PRAYER_DARK' || kind === 'GIVING_CARD' || kind === 'SERMON_CINEMA' || kind === 'SERMON_GRID' || kind === 'LIVESTREAM_BAR' || kind === 'TIMES_GRID' || kind === 'VERSE_EDITORIAL') && (
        <div
          className={`w-full h-full p-2.5 flex flex-col justify-center gap-1.5 ${
            kind === 'PRAYER_DARK' || kind === 'SERMON_CINEMA' ? 'bg-slate-900 text-white' : 'bg-white dark:bg-neutral-900'
          }`}
        >
          <div className="text-[10px] font-bold leading-tight">{preset.name}</div>
          <div className="grid grid-cols-3 gap-1">
            {[0, 1, 2].map(i => (
              <div
                key={i}
                className={`h-7 rounded-md border flex items-center justify-center text-[8px] font-bold ${
                  kind === 'PRAYER_DARK' || kind === 'SERMON_CINEMA'
                    ? 'border-white/15 bg-white/10 text-white'
                    : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                }`}
              >
                {kind === 'GIVING_CARD' ? `$${[25, 50, 100][i]}` : kind === 'TIMES_GRID' ? ['9:00', '11:00', '7:00'][i] : '•••'}
              </div>
            ))}
          </div>
        </div>
      )}

      {(kind === 'EVENTS_OVERLAY' || kind === 'EVENTS_CARDS_4' || kind === 'EVENTS_BANNER' || kind === 'EVENTS_STRIP' || kind === 'EVENTS_SPLIT' || kind === 'EVENTS_CAROUSEL') && (
        <div className="w-full h-full p-2 bg-white dark:bg-neutral-900 flex flex-col justify-center gap-1.5">
          <div className="text-[9px] font-bold text-velaza-900 dark:text-white">Upcoming Events</div>
          {kind === 'EVENTS_STRIP' ? (
            <div className="h-6 rounded-full border border-velaza-200 dark:border-neutral-700 px-2 flex items-center justify-between text-[8px]">
              <span className="font-semibold">Worship Night · Sun 6 PM</span>
              <span className="font-bold" style={{ color: accent }}>RSVP →</span>
            </div>
          ) : (
            <div className={`grid ${kind === 'EVENTS_BANNER' ? 'grid-cols-1' : 'grid-cols-3'} gap-1`}>
              {(kind === 'EVENTS_BANNER' ? [CHURCH_STOCK_PHOTOS.worship] : [CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.fellowship, CHURCH_STOCK_PHOTOS.doors]).map((src, i) => (
                <div key={i} className="relative h-14 rounded-md overflow-hidden">
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent flex items-end p-1">
                    <span className="text-[7px] font-bold text-white truncate">Sunday Gathering</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const WebsiteBlockGalleryModal: React.FC<WebsiteBlockGalleryModalProps> = ({
  open,
  initialCategory = 'INTRO',
  churchName,
  address,
  palette,
  onClose,
  onInsertSection,
  onStartDragPreset,
}) => {
  const [activeCategory, setActiveCategory] = useState<BlockGalleryCategoryId>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobilePreview, setMobilePreview] = useState(false);

  React.useEffect(() => {
    if (open && initialCategory) {
      setActiveCategory(initialCategory);
    }
  }, [open, initialCategory]);

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return ODOO_BLOCK_DESIGN_PRESETS.filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          (p.badge || '').toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }
    return ODOO_BLOCK_DESIGN_PRESETS.filter(
      p => p.category === activeCategory || p.alsoInCategories?.includes(activeCategory)
    );
  }, [activeCategory, searchQuery]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[260] bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      onMouseDown={onClose}
    >
      <div
        onMouseDown={e => e.stopPropagation()}
        className="w-full max-w-6xl h-[88vh] rounded-2xl border border-velaza-200 bg-white shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-900 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-base font-extrabold text-velaza-900 dark:text-white tracking-tight">
              Insert a Block
            </h2>
            <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
              Click any design to insert immediately, or drag straight onto your website canvas
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobilePreview(prev => !prev)}
              title={mobilePreview ? 'Switch to Desktop Previews' : 'Switch to Mobile Previews'}
              className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                mobilePreview
                  ? 'border-velaza-800 dark:border-brand-500 bg-velaza-800 dark:bg-brand-600 text-white'
                  : 'border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
              }`}
            >
              {mobilePreview ? <Smartphone className="w-3.5 h-3.5" /> : <Monitor className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{mobilePreview ? 'Mobile Preview' : 'Desktop Preview'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close block picker"
              className="w-8 h-8 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Left Category Rail + Right Visual Preset Grid */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Left Category Sidebar */}
          <aside className="w-full md:w-56 border-b md:border-b-0 md:border-r border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-900/60 p-3 flex flex-col gap-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search for a block"
                className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto no-scrollbar py-0.5">
              {BLOCK_GALLERY_CATEGORIES.map(cat => {
                const Icon = CATEGORY_ICONS[cat.id];
                const isActive = !searchQuery.trim() && activeCategory === cat.id;
                const count = ODOO_BLOCK_DESIGN_PRESETS.filter(
                  p => p.category === cat.id || p.alsoInCategories?.includes(cat.id)
                ).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory(cat.id);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-velaza-800 dark:bg-brand-600 text-white shadow-xs'
                        : 'text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100/80 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{cat.label}</span>
                    </span>
                    <span className={`text-[10px] font-mono ${isActive ? 'text-white/80' : 'text-velaza-400'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Grid of Curated Visual Designs */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-velaza-50/25 dark:bg-neutral-950 custom-scrollbar">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPresets.map(preset => (
                <div
                  key={preset.id}
                  draggable
                  onDragStart={e => {
                    const sec = preset.createSection(churchName, address);
                    e.dataTransfer.setData('application/x-cfb-preset-section', JSON.stringify(sec));
                    e.dataTransfer.effectAllowed = 'copy';
                    onStartDragPreset?.(sec);
                    // Close modal on next tick so browser captures drag ghost while exposing canvas drop zones
                    window.setTimeout(() => onClose(), 0);
                  }}
                  onClick={() => {
                    onInsertSection(preset.createSection(churchName, address));
                    onClose();
                  }}
                  className="group rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-2.5 hover:border-velaza-700 dark:hover:border-brand-500 hover:shadow-lg transition-all cursor-pointer flex flex-col gap-2"
                >
                  <PresetMiniPreview
                    preset={preset}
                    primary={palette[0]}
                    accent={palette[1]}
                    surface={palette[2]}
                    mobilePreview={mobilePreview}
                  />
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                      {preset.name}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 opacity-75 group-hover:opacity-100">
                      <span
                        title="Drag onto canvas"
                        className="p-1 rounded text-velaza-400 group-hover:text-velaza-700 dark:group-hover:text-neutral-200"
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-velaza-800 dark:bg-brand-600 text-white text-[10px] font-bold inline-flex items-center gap-0.5">
                        <Plus className="w-3 h-3" />
                        Add
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
