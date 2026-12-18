import React, { useState } from 'react';
import {
  Play,
  Pause,
  Plus,
  Trash2,
  Eye,
  Users,
  Sparkles,
  LayoutGrid,
  HelpCircle,
  Calendar,
  Monitor,
  Smartphone,
  Upload,
  ArrowDownCircle,
  Image as ImageIcon,
  Palette,
  Layers,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import {
  PortalBlockType,
  PortalInnerBlock,
  PortalWebsiteSection,
} from '../types';
import {
  StudioNumberScrubber,
  StudioPropertyRow,
} from './WebsiteBuilderPickers';
import {
  SmoothColorPicker,
  ShapeAnd3DControlsCard,
} from './WebsiteSectionPresetsModal';
import { SocialBrandIcon, getSocialPlatformMeta } from '../utils/websiteSocialIcons';
import { CustomSelect } from './CustomSelect';
import { DEFAULT_STREAM_HERO_IMAGES } from '../utils/websiteBuilderTemplates';

const HERO_LAYOUTS: Array<{ id: NonNullable<NonNullable<PortalWebsiteSection['config']>['heroLayout']>; label: string }> = [
  { id: 'CENTER_OVERLAY', label: 'Center Overlay' },
  { id: 'SPLIT_LEFT', label: 'Split Left' },
  { id: 'SPLIT_RIGHT', label: 'Split Right' },
  { id: 'PHOTO_STREAM_SPLIT', label: 'Photo Stream Split' },
  { id: 'GALLERY_WALL', label: '3D Gallery Wall' },
  { id: 'ARCH_DRIFT', label: 'Arched Drift Columns' },
  { id: 'ROUTE_MAP', label: 'Interactive Route Map' },
  { id: 'CORNER_CUTOUT', label: 'Corner Cutout Panel' },
  { id: 'CARD_STACK', label: 'Draggable Card Stack' },
  { id: 'INLINE_PHOTOS', label: 'Inline Photo Statement' },
  { id: 'STORY_LOGOS', label: 'Ministry Story Deck' },
  { id: 'SOFT_FADE', label: 'Soft Fade & Social Proof' },
  { id: 'PORTRAIT_DIAL', label: 'Curved Portrait Dial' },
  { id: 'ACCORDION_SPLIT', label: 'Expanding Accordion Split' },
  { id: 'PARTICLE_WAVES', label: '3D Particle Wave Ocean' },
  { id: 'DIGIT_FLAME', label: 'Rising Digit Flame' },
  { id: 'SUNLIT_SHADOW', label: 'Sunlit Shadow Cards' },
  { id: 'MASKED_HEADING', label: 'Masked Photo Heading' },
  { id: 'EDITORIAL_FRAME', label: 'Editorial Frame' },
  { id: 'MOSAIC_GRID', label: 'Mosaic Grid' },
  { id: 'MINIMAL_TYPE', label: 'Minimal Type' },
  { id: 'FULL_CINEMA', label: 'Full Cinema' },
  { id: 'CAROUSEL_HERO', label: 'Carousel Hero' },
  { id: 'PARALLAX_COVER', label: 'Parallax Cover' },
  { id: 'GLASS_CARD', label: 'Glass Card' },
];

const PRAYER_LAYOUTS: Array<{ id: NonNullable<NonNullable<PortalWebsiteSection['config']>['prayerLayout']>; label: string }> = [
  { id: 'CARD_CLEAN', label: 'Clean Card' },
  { id: 'SPLIT_PHOTO', label: 'Split Photo' },
  { id: 'FLOATING_GLASS', label: 'Floating Glass' },
  { id: 'MINIMAL_WALL', label: 'Minimal Wall' },
  { id: 'DARK_SANCTUARY', label: 'Dark Sanctuary' },
];

const EVENTS_LAYOUTS: Array<{ id: NonNullable<NonNullable<PortalWebsiteSection['config']>['eventsLayout']>; label: string }> = [
  { id: 'CLEAN_GRID', label: 'Clean Grid' },
  { id: 'OVERLAY_CARDS', label: 'Overlay Cards' },
  { id: 'FEATURED_BANNER', label: 'Featured Banner' },
  { id: 'COMPACT_STRIP', label: 'Compact Strip' },
  { id: 'SPLIT_HIGHLIGHT', label: 'Split Highlight' },
  { id: 'CAROUSEL', label: 'Carousel' },
];

const PEOPLE_LAYOUTS: Array<{ id: NonNullable<NonNullable<PortalWebsiteSection['config']>['peopleLayout']>; label: string }> = [
  { id: 'CIRCLE_GRID', label: 'Circle Grid' },
  { id: 'ARCH_PORTRAIT', label: 'Arch Portrait' },
  { id: 'SPLIT_BIOS', label: 'Split Bios' },
  { id: 'EDITORIAL_CARDS', label: 'Editorial Cards' },
  { id: 'TESTIMONIAL_CAROUSEL', label: 'Testimonials' },
];

const SERMONS_LAYOUTS: Array<{ id: NonNullable<NonNullable<PortalWebsiteSection['config']>['sermonsLayout']>; label: string }> = [
  { id: 'THREE_UP_GRID', label: '3-Up Grid' },
  { id: 'CINEMA_FEATURE', label: 'Cinema Feature' },
  { id: 'SPLIT_PLAYER', label: 'Split Player' },
  { id: 'SERIES_LIST', label: 'Series List' },
];

const MARQUEE_STYLES: Array<{ id: NonNullable<NonNullable<PortalWebsiteSection['config']>['marqueeStyle']>; label: string }> = [
  { id: 'BOLD_BAR', label: 'Bold Bar' },
  { id: 'OUTLINE', label: 'Outline' },
  { id: 'GLASS_STRIP', label: 'Glass Strip' },
  { id: 'SERIF_EDITORIAL', label: 'Serif Editorial' },
  { id: 'KINETIC_CURVE', label: 'Kinetic Curve' },
];

const pillActive =
  'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 border-velaza-900 dark:border-white';
const pillIdle =
  'bg-velaza-50/70 dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:bg-velaza-100 dark:hover:bg-neutral-800';

const InspectorCollapsibleSection: React.FC<{
  title: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, icon, defaultOpen = true, action, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-velaza-50/70 dark:hover:bg-neutral-800/40 transition-colors">
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          className="flex items-center gap-1.5 text-[11px] font-bold text-velaza-900 dark:text-neutral-100 cursor-pointer flex-1 text-left min-w-0"
        >
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 text-velaza-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-velaza-500 shrink-0" />
          )}
          {icon}
          <span className="truncate">{title}</span>
        </button>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {open && (
        <div className="px-3 pb-3 pt-2 border-t border-velaza-100 dark:border-neutral-800 space-y-2.5">
          {children}
        </div>
      )}
    </div>
  );
};

export interface SectionAdvancedInspectorProps {
  section: PortalWebsiteSection;
  onUpdateSection: (
    sectionId: string,
    patch: Partial<PortalWebsiteSection>,
    cfgPatch?: Partial<NonNullable<PortalWebsiteSection['config']>>
  ) => void;
  onReplayAnimation: () => void;
  onOpenPresetsModal?: (type: PortalBlockType) => void;
}

export const SectionAdvancedInspector: React.FC<SectionAdvancedInspectorProps> = ({
  section,
  onUpdateSection,
  onReplayAnimation,
  onOpenPresetsModal,
}) => {
  const cfg = section.config || {};
  const updateCfg = (patch: Partial<NonNullable<PortalWebsiteSection['config']>>) =>
    onUpdateSection(section.id, {}, patch);

  const readUploadFile = (file: File | undefined, cb: (dataUrl: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      {/* 0. UNIFIED 15 BLOCK DESIGNS VISUAL GALLERY LAUNCHER */}
      {onOpenPresetsModal && (
        <button
          type="button"
          onClick={() => onOpenPresetsModal(section.type)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-velaza-900 hover:bg-velaza-800 text-white shadow-sm transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 text-xs font-bold">
            <Layers className="w-4 h-4" />
            <span>Change Block Design</span>
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/15">
            15 Layouts
          </span>
        </button>
      )}

      {/* 0b. MOSAIC 4-TILE PHOTO EDITOR */}
      {section.type === 'HERO' && cfg.heroLayout === 'MOSAIC_GRID' && (
        <div className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
            <ImageIcon className="w-3.5 h-3.5 text-teal-600" />
            <span>Mosaic Grid Photos (4 Tiles)</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[0, 1, 2, 3].map(idx => {
              const currentUrl = cfg.mosaicImages?.[idx] || '';
              return (
                <div
                  key={`mosaic-edit-${idx}`}
                  className="p-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950/40 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-velaza-600 dark:text-neutral-400">
                      Tile {idx + 1}
                    </span>
                    <label className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 text-[9px] font-bold cursor-pointer">
                      <Upload className="w-2.5 h-2.5" />
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e =>
                          readUploadFile(e.target.files?.[0], dataUrl => {
                            const next = [...(cfg.mosaicImages || ['', '', '', ''])];
                            next[idx] = dataUrl;
                            updateCfg({ mosaicImages: next });
                          })
                        }
                      />
                    </label>
                  </div>
                  <input
                    value={currentUrl}
                    onChange={e => {
                      const next = [...(cfg.mosaicImages || ['', '', '', ''])];
                      next[idx] = e.target.value;
                      updateCfg({ mosaicImages: next });
                    }}
                    placeholder="Image URL..."
                    className="w-full h-6 px-1.5 rounded border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px]"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 0b2. PHOTO STREAM SPLIT — 6 STREAMING PHOTOS & MOTION CONTROLS */}
      {section.type === 'HERO' && cfg.heroLayout === 'PHOTO_STREAM_SPLIT' && (
        <InspectorCollapsibleSection
          title="Streaming Photos & Motion"
          icon={<Sparkles className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
          defaultOpen={true}
        >
          <StudioPropertyRow label="Motion">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => updateCfg({ streamPaused: false })}
                className={`h-7 px-2 rounded-lg text-[10px] font-semibold border inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  !cfg.streamPaused ? pillActive : pillIdle
                }`}
              >
                <Play className="w-2.5 h-2.5 fill-current" />
                <span>Playing</span>
              </button>
              <button
                type="button"
                onClick={() => updateCfg({ streamPaused: true })}
                className={`h-7 px-2 rounded-lg text-[10px] font-semibold border inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  cfg.streamPaused ? pillActive : pillIdle
                }`}
              >
                <Pause className="w-2.5 h-2.5" />
                <span>Paused</span>
              </button>
            </div>
          </StudioPropertyRow>

          <StudioPropertyRow label="Stream Speed">
            <div className="grid grid-cols-3 gap-1">
              {([
                { id: 'CALM', label: 'Calm' },
                { id: 'MEDIUM', label: 'Medium' },
                { id: 'FAST', label: 'Fast' },
              ] as const).map(sp => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => updateCfg({ streamSpeed: sp.id })}
                  className={`h-7 px-1 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                    (cfg.streamSpeed || 'MEDIUM') === sp.id ? pillActive : pillIdle
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </StudioPropertyRow>

          <StudioPropertyRow label="Photo Side">
            <div className="grid grid-cols-2 gap-1">
              {([
                { id: 'RIGHT', label: 'Right' },
                { id: 'LEFT', label: 'Left' },
              ] as const).map(side => (
                <button
                  key={side.id}
                  type="button"
                  onClick={() => updateCfg({ streamSide: side.id })}
                  className={`h-7 px-2 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                    (cfg.streamSide || 'RIGHT') === side.id ? pillActive : pillIdle
                  }`}
                >
                  {side.label}
                </button>
              ))}
            </div>
          </StudioPropertyRow>

          <div className="pt-1 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold text-velaza-700 dark:text-neutral-300">
                Stream Photographs (6 Slots)
              </span>
              {cfg.streamImages && cfg.streamImages.some(Boolean) && (
                <button
                  type="button"
                  onClick={() => updateCfg({ streamImages: undefined })}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-velaza-500 hover:text-velaza-900 dark:text-neutral-400 dark:hover:text-white cursor-pointer"
                  title="Reset all stream photos to defaults"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  Reset all
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3, 4, 5].map(idx => {
                const customVal = cfg.streamImages?.[idx] || '';
                const previewSrc = customVal || DEFAULT_STREAM_HERO_IMAGES[idx];
                const baseList = [0, 1, 2, 3, 4, 5].map(i => cfg.streamImages?.[i] || '');
                return (
                  <div
                    key={`stream-slot-${idx}`}
                    className="p-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-velaza-600 dark:text-neutral-400">
                        Photo {idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        {customVal && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...baseList];
                              next[idx] = '';
                              updateCfg({ streamImages: next });
                            }}
                            title="Restore default photo"
                            className="p-0.5 text-velaza-500 hover:text-rose-600 cursor-pointer"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                          </button>
                        )}
                        <label className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 text-[9px] font-bold cursor-pointer">
                          <Upload className="w-2.5 h-2.5" />
                          Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={e =>
                              readUploadFile(e.target.files?.[0], dataUrl => {
                                const next = [...baseList];
                                next[idx] = dataUrl;
                                updateCfg({ streamImages: next });
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                    <div className="h-12 rounded-md overflow-hidden border border-velaza-200/80 dark:border-neutral-800 bg-velaza-100 dark:bg-neutral-900">
                      <img
                        src={previewSrc}
                        alt={`Stream slot ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <input
                      value={customVal}
                      onChange={e => {
                        const next = [...baseList];
                        next[idx] = e.target.value;
                        updateCfg({ streamImages: next });
                      }}
                      placeholder="Paste URL..."
                      className="w-full h-6 px-1.5 rounded border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px]"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </InspectorCollapsibleSection>
      )}

      {/* 0c. SPLIT PHOTO / FEATURE IMAGE EDITOR (Prayer & Split Sections) */}
      {(section.type === 'PRAYER' || cfg.layoutStyle === 'SPLIT') && (
        <div className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
              <ImageIcon className="w-3.5 h-3.5 text-teal-600" />
              <span>Section Feature Photo</span>
            </span>
            <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 text-[10px] font-semibold cursor-pointer">
              <Upload className="w-3 h-3" />
              Upload Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e =>
                  readUploadFile(e.target.files?.[0], dataUrl =>
                    updateCfg({ splitPhotoUrl: dataUrl, imageUrl: dataUrl })
                  )
                }
              />
            </label>
          </div>
          <input
            value={cfg.splitPhotoUrl || cfg.imageUrl || ''}
            onChange={e => updateCfg({ splitPhotoUrl: e.target.value, imageUrl: e.target.value })}
            placeholder="Paste image URL or click Upload Photo"
            className="w-full h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px]"
          />
        </div>
      )}
      {/* 1. HERO HEIGHT & BACKGROUND PHOTO (Collapsible Left-Label / Right-Control) */}
      {section.type === 'HERO' && (
        <InspectorCollapsibleSection
          title="Hero Layout & Photo"
          icon={<LayoutGrid className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
          defaultOpen={true}
        >
          <StudioPropertyRow label="Layout Style">
            <CustomSelect
              value={cfg.heroLayout || 'CENTER_OVERLAY'}
              onChange={val => updateCfg({ heroLayout: val as any })}
              options={HERO_LAYOUTS.map(opt => ({ value: opt.id, label: opt.label }))}
            />
          </StudioPropertyRow>

          <StudioPropertyRow label="Hero Height">
            <div className="grid grid-cols-4 gap-1">
              {([
                { id: 'AUTO', label: 'Auto' },
                { id: '50', label: '50%' },
                { id: '75', label: '75%' },
                { id: '100', label: '100%' },
              ] as const).map(h => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => updateCfg({ heightMode: h.id })}
                  className={`h-7 px-1 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                    (cfg.heightMode || 'AUTO') === h.id ? pillActive : pillIdle
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </StudioPropertyRow>

          {cfg.heroLayout !== 'PHOTO_STREAM_SPLIT' && cfg.heroLayout !== 'MOSAIC_GRID' && (
            <>
              <StudioPropertyRow label="Bg Photo">
                <div className="flex items-center justify-end gap-1">
                  <label className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 text-[10px] font-semibold cursor-pointer">
                    <Upload className="w-3 h-3" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e =>
                        readUploadFile(e.target.files?.[0], dataUrl =>
                          updateCfg({ backgroundImageUrl: dataUrl })
                        )
                      }
                    />
                  </label>
                  {(cfg.backgroundImageUrl || cfg.imageUrl) && (
                    <button
                      type="button"
                      onClick={() => updateCfg({ backgroundImageUrl: '', imageUrl: '' })}
                      className="inline-flex items-center gap-1 h-7 px-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 text-[10px] font-semibold cursor-pointer"
                      title="Remove hero background photo"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </StudioPropertyRow>

              <StudioPropertyRow label="Image URL">
                <input
                  value={cfg.backgroundImageUrl || ''}
                  onChange={e => updateCfg({ backgroundImageUrl: e.target.value })}
                  placeholder="Paste image URL..."
                  className="w-full h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px] text-velaza-900 dark:text-neutral-100"
                />
              </StudioPropertyRow>
            </>
          )}
        </InspectorCollapsibleSection>
      )}

      {/* 1b. MASKED HEADING HERO SETTINGS */}
      {section.type === 'HERO' && cfg.heroLayout === 'MASKED_HEADING' && (
        <InspectorCollapsibleSection
          title="Masked Heading Media & Motion"
          icon={<Sparkles className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
          defaultOpen={true}
        >
          <StudioPropertyRow label="Display Word">
            <input
              value={cfg.maskedHeading?.text ?? (section.title || 'WELCOME HOME')}
              onChange={e =>
                updateCfg({
                  maskedHeading: { ...(cfg.maskedHeading || {}), text: e.target.value },
                })
              }
              className="w-full h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px]"
            />
          </StudioPropertyRow>
          <StudioPropertyRow label="Entrance">
            <CustomSelect
              value={cfg.maskedHeading?.reveal || 'rise'}
              onChange={val =>
                updateCfg({
                  maskedHeading: { ...(cfg.maskedHeading || {}), reveal: val as any },
                })
              }
              options={[
                { value: 'rise', label: 'Glyph Rise' },
                { value: 'scale', label: 'Soft Scale' },
                { value: 'blur', label: 'Cinematic Blur' },
                { value: 'wipe', label: 'Directional Wipe' },
                { value: 'fade', label: 'Fade' },
                { value: 'none', label: 'Instant' },
              ]}
            />
          </StudioPropertyRow>
          <label className="flex items-center justify-between text-[11px] font-medium pt-1">
            <span>Pointer Spotlight Reveal</span>
            <input
              type="checkbox"
              checked={cfg.maskedHeading?.spotlight !== false}
              onChange={e =>
                updateCfg({
                  maskedHeading: { ...(cfg.maskedHeading || {}), spotlight: e.target.checked },
                })
              }
            />
          </label>
          <label className="flex items-center justify-between text-[11px] font-medium">
            <span>Hairline Glyph Outline</span>
            <input
              type="checkbox"
              checked={Boolean(cfg.maskedHeading?.outline)}
              onChange={e =>
                updateCfg({
                  maskedHeading: { ...(cfg.maskedHeading || {}), outline: e.target.checked },
                })
              }
            />
          </label>
        </InspectorCollapsibleSection>
      )}

      {/* 1b2. PRO HERO PHOTOGRAPHY SLOTS (Multi-Photo Pro Layouts) */}
      {section.type === 'HERO' &&
        (cfg.heroLayout === 'GALLERY_WALL' ||
          cfg.heroLayout === 'ARCH_DRIFT' ||
          cfg.heroLayout === 'CARD_STACK' ||
          cfg.heroLayout === 'INLINE_PHOTOS' ||
          cfg.heroLayout === 'STORY_LOGOS' ||
          cfg.heroLayout === 'PORTRAIT_DIAL' ||
          cfg.heroLayout === 'ACCORDION_SPLIT' ||
          cfg.heroLayout === 'SUNLIT_SHADOW') && (
          <InspectorCollapsibleSection
            title="Pro Hero Photos (Custom Slots)"
            icon={<ImageIcon className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
            defaultOpen={false}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-semibold text-velaza-600 dark:text-neutral-400">
                Override default church photos
              </span>
              {cfg.proHeroImages && cfg.proHeroImages.some(Boolean) && (
                <button
                  type="button"
                  onClick={() => updateCfg({ proHeroImages: undefined })}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-velaza-500 hover:text-velaza-900 dark:text-neutral-400 dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  Reset
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3, 4, 5].map(idx => {
                const customVal = cfg.proHeroImages?.[idx] || '';
                const baseList = [0, 1, 2, 3, 4, 5].map(i => cfg.proHeroImages?.[i] || '');
                return (
                  <div
                    key={`pro-slot-${idx}`}
                    className="p-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-velaza-600 dark:text-neutral-400">
                        Photo {idx + 1}
                      </span>
                      <label className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 text-[9px] font-bold cursor-pointer">
                        <Upload className="w-2.5 h-2.5" />
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e =>
                            readUploadFile(e.target.files?.[0], dataUrl => {
                              const next = [...baseList];
                              next[idx] = dataUrl;
                              updateCfg({ proHeroImages: next });
                            })
                          }
                        />
                      </label>
                    </div>
                    <input
                      value={customVal}
                      onChange={e => {
                        const next = [...baseList];
                        next[idx] = e.target.value;
                        updateCfg({ proHeroImages: next });
                      }}
                      placeholder="Image URL..."
                      className="w-full h-6 px-1.5 rounded border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px]"
                    />
                  </div>
                );
              })}
            </div>
          </InspectorCollapsibleSection>
        )}

      {/* 1c. PHOTO GALLERY — SINGLE PHOTO VS CIRCULAR 3D ARC */}
      {section.type === 'PHOTO' && (
        <InspectorCollapsibleSection
          title="Photo Gallery Layout (3D Arc)"
          icon={<ImageIcon className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
          defaultOpen={true}
        >
          <StudioPropertyRow label="Gallery Style">
            <div className="grid grid-cols-2 gap-1">
              {([
                { id: 'SINGLE', label: 'Single Photo' },
                { id: 'CIRCULAR_ARC', label: 'Circular 3D Arc' },
              ] as const).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateCfg({ photoLayout: opt.id })}
                  className={`h-7 px-2 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                    (cfg.photoLayout || 'SINGLE') === opt.id ? pillActive : pillIdle
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </StudioPropertyRow>

          {cfg.photoLayout === 'CIRCULAR_ARC' && (
            <>
              <StudioNumberScrubber
                compact
                label="Arc Bend"
                value={cfg.circularGallery?.bend ?? 2.6}
                min={-6}
                max={6}
                step={0.2}
                onChange={val =>
                  updateCfg({
                    circularGallery: { ...(cfg.circularGallery || {}), bend: val },
                  })
                }
              />
              <StudioNumberScrubber
                compact
                label="Auto Scroll"
                value={cfg.circularGallery?.autoScroll ?? 0.35}
                min={0}
                max={2}
                step={0.1}
                onChange={val =>
                  updateCfg({
                    circularGallery: { ...(cfg.circularGallery || {}), autoScroll: val },
                  })
                }
              />
              <StudioNumberScrubber
                compact
                label="Corner Radius"
                value={Math.round((cfg.circularGallery?.borderRadius ?? 0.06) * 100)}
                min={0}
                max={20}
                unit="%"
                onChange={val =>
                  updateCfg({
                    circularGallery: { ...(cfg.circularGallery || {}), borderRadius: val / 100 },
                  })
                }
              />
              <label className="flex items-center justify-between text-[11px] font-medium pt-1">
                <span>Show Captions</span>
                <input
                  type="checkbox"
                  checked={cfg.circularGallery?.showTitles !== false}
                  onChange={e =>
                    updateCfg({
                      circularGallery: { ...(cfg.circularGallery || {}), showTitles: e.target.checked },
                    })
                  }
                />
              </label>
              <label className="flex items-center justify-between text-[11px] font-medium">
                <span>Monochrome Filter</span>
                <input
                  type="checkbox"
                  checked={Boolean(cfg.circularGallery?.grayscale)}
                  onChange={e =>
                    updateCfg({
                      circularGallery: { ...(cfg.circularGallery || {}), grayscale: e.target.checked },
                    })
                  }
                />
              </label>
            </>
          )}
        </InspectorCollapsibleSection>
      )}

      {section.type === 'PRAYER' && (
        <div className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
            <LayoutGrid className="w-3.5 h-3.5 text-teal-600" />
            <span>Prayer Section Style (5 Layouts)</span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {PRAYER_LAYOUTS.map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateCfg({ prayerLayout: opt.id })}
                className={`h-7 px-2 rounded-lg text-[10px] font-semibold border transition-colors truncate ${
                  (cfg.prayerLayout || 'CARD_CLEAN') === opt.id ? pillActive : pillIdle
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {(section.type === 'EVENTS' || section.type === 'CALENDAR') && (
        <div className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
            <Calendar className="w-3.5 h-3.5 text-teal-600" />
            <span>Events Layout (6 Styles)</span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {EVENTS_LAYOUTS.map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateCfg({ eventsLayout: opt.id })}
                className={`h-7 px-2 rounded-lg text-[10px] font-semibold border transition-colors truncate ${
                  (cfg.eventsLayout || 'CLEAN_GRID') === opt.id ? pillActive : pillIdle
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-velaza-200/70 dark:border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-400">
                Custom Event Cards ({(cfg.eventOverrides || []).length})
              </span>
              <button
                type="button"
                onClick={() =>
                  updateCfg({
                    eventOverrides: [
                      ...(cfg.eventOverrides || []),
                      {
                        id: `ev-ovr-${Date.now()}`,
                        title: 'Sunday Community Gathering',
                        date: 'This Sunday',
                        time: '10:00 AM',
                        location: 'Main Sanctuary',
                        description: 'Join us for worship, teaching, and fellowship.',
                        ctaLabel: 'RSVP Now',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-velaza-900 text-white text-[10px] font-semibold"
              >
                <Plus className="w-3 h-3" /> Add Event
              </button>
            </div>
            {(cfg.eventOverrides || []).map(ev => (
              <div
                key={ev.id}
                className="p-2 rounded-lg border border-velaza-200/70 dark:border-neutral-700 space-y-1.5 bg-velaza-50/40 dark:bg-neutral-950/40"
              >
                <div className="flex items-center gap-1">
                  <input
                    value={ev.title}
                    onChange={e =>
                      updateCfg({
                        eventOverrides: (cfg.eventOverrides || []).map(x =>
                          x.id === ev.id ? { ...x, title: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Event title"
                    className="flex-1 h-7 px-2 rounded-md border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[11px] font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCfg({
                        eventOverrides: (cfg.eventOverrides || []).filter(x => x.id !== ev.id),
                      })
                    }
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    value={ev.date}
                    onChange={e =>
                      updateCfg({
                        eventOverrides: (cfg.eventOverrides || []).map(x =>
                          x.id === ev.id ? { ...x, date: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Date"
                    className="h-7 px-2 rounded-md border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px]"
                  />
                  <input
                    value={ev.time || ''}
                    onChange={e =>
                      updateCfg({
                        eventOverrides: (cfg.eventOverrides || []).map(x =>
                          x.id === ev.id ? { ...x, time: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Time"
                    className="h-7 px-2 rounded-md border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px]"
                  />
                </div>
                <input
                  value={ev.location || ''}
                  onChange={e =>
                    updateCfg({
                      eventOverrides: (cfg.eventOverrides || []).map(x =>
                        x.id === ev.id ? { ...x, location: e.target.value } : x
                      ),
                    })
                  }
                  placeholder="Location"
                  className="w-full h-7 px-2 rounded-md border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {section.type === 'PEOPLE' && (
        <div className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
            <Users className="w-3.5 h-3.5 text-teal-600" />
            <span>People / Team Layout (5 Styles)</span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {PEOPLE_LAYOUTS.map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateCfg({ peopleLayout: opt.id })}
                className={`h-7 px-2 rounded-lg text-[10px] font-semibold border transition-colors truncate ${
                  (cfg.peopleLayout || 'CIRCLE_GRID') === opt.id ? pillActive : pillIdle
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-velaza-200/70 dark:border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-400">
                Team & Testimonials ({(cfg.peopleItems || []).length})
              </span>
              <button
                type="button"
                onClick={() =>
                  updateCfg({
                    peopleItems: [
                      ...(cfg.peopleItems || []),
                      {
                        id: `person-${Date.now()}`,
                        name: 'Pastor Grace Lin',
                        role: 'Associate Pastor',
                        bio: 'Serving families and leading community outreach across our neighborhood.',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-velaza-900 text-white text-[10px] font-semibold"
              >
                <Plus className="w-3 h-3" /> Add Person
              </button>
            </div>
            {(cfg.peopleItems || []).map(person => (
              <div
                key={person.id}
                className="p-2 rounded-lg border border-velaza-200/70 dark:border-neutral-700 space-y-1.5 bg-velaza-50/40 dark:bg-neutral-950/40"
              >
                <div className="flex items-center gap-1">
                  <input
                    value={person.name}
                    onChange={e =>
                      updateCfg({
                        peopleItems: (cfg.peopleItems || []).map(x =>
                          x.id === person.id ? { ...x, name: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Full Name"
                    className="flex-1 h-7 px-2 rounded-md border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[11px] font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCfg({
                        peopleItems: (cfg.peopleItems || []).filter(x => x.id !== person.id),
                      })
                    }
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  value={person.role}
                  onChange={e =>
                    updateCfg({
                      peopleItems: (cfg.peopleItems || []).map(x =>
                        x.id === person.id ? { ...x, role: e.target.value } : x
                      ),
                    })
                  }
                  placeholder="Role / Title"
                  className="w-full h-7 px-2 rounded-md border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px]"
                />
                <textarea
                  rows={2}
                  value={person.bio || ''}
                  onChange={e =>
                    updateCfg({
                      peopleItems: (cfg.peopleItems || []).map(x =>
                        x.id === person.id ? { ...x, bio: e.target.value } : x
                      ),
                    })
                  }
                  placeholder="Short bio or quote"
                  className="w-full p-1.5 rounded-md border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {(section.type === 'SERMONS' || section.type === 'LIVE_STREAMING') && (
        <div className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
            <LayoutGrid className="w-3.5 h-3.5 text-teal-600" />
            <span>Sermons Layout (4 Styles)</span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {SERMONS_LAYOUTS.map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateCfg({ sermonsLayout: opt.id })}
                className={`h-7 px-2 rounded-lg text-[10px] font-semibold border transition-colors truncate ${
                  (cfg.sermonsLayout || 'THREE_UP_GRID') === opt.id ? pillActive : pillIdle
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {section.type === 'TEXT_HTML' && (
        <div className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
              <HelpCircle className="w-3.5 h-3.5 text-teal-600" />
              <span>Layout & FAQ Accordion</span>
            </div>
            <button
              type="button"
              onClick={() =>
                updateCfg({
                  faqItems: [
                    ...(cfg.faqItems || []),
                    {
                      id: `faq-${Date.now()}`,
                      question: 'What should I wear on Sunday?',
                      answer: 'Come just as you are — casual, comfortable, and welcome.',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-velaza-900 text-white text-[10px] font-semibold"
            >
              <Plus className="w-3 h-3" /> Add FAQ
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {([
              { id: 'COLUMNS', label: 'Single Column' },
              { id: 'SPLIT', label: 'Split 2-Column' },
            ] as const).map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateCfg({ layoutMode: m.id })}
                className={`h-7 rounded-lg text-[10px] font-semibold border ${
                  (cfg.layoutMode || 'COLUMNS') === m.id ? pillActive : pillIdle
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          {(cfg.faqItems || []).map(item => (
            <div
              key={item.id}
              className="p-2 rounded-lg border border-velaza-200/70 dark:border-neutral-700 space-y-1 bg-velaza-50/40 dark:bg-neutral-950/40"
            >
              <div className="flex items-center gap-1">
                <input
                  value={item.question}
                  onChange={e =>
                    updateCfg({
                      faqItems: (cfg.faqItems || []).map(x =>
                        x.id === item.id ? { ...x, question: e.target.value } : x
                      ),
                    })
                  }
                  placeholder="Question"
                  className="flex-1 h-7 px-2 rounded-md border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[11px] font-semibold"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateCfg({ faqItems: (cfg.faqItems || []).filter(x => x.id !== item.id) })
                  }
                  className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={item.answer}
                onChange={e =>
                  updateCfg({
                    faqItems: (cfg.faqItems || []).map(x =>
                      x.id === item.id ? { ...x, answer: e.target.value } : x
                    ),
                  })
                }
                placeholder="Answer"
                className="w-full p-1.5 rounded-md border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px]"
              />
            </div>
          ))}
        </div>
      )}

      {section.type === 'MARQUEE' && (
        <div className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-2.5">
          <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
            Marquee Style & Motion
          </div>
          <div className="grid grid-cols-2 gap-1">
            {MARQUEE_STYLES.map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateCfg({ marqueeStyle: opt.id })}
                className={`h-7 px-2 rounded-lg text-[10px] font-semibold border ${
                  (cfg.marqueeStyle || 'BOLD_BAR') === opt.id ? pillActive : pillIdle
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <StudioPropertyRow label="Direction">
            <div className="grid grid-cols-2 gap-1">
              {(['LEFT', 'RIGHT'] as const).map(dir => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => updateCfg({ marqueeDirection: dir })}
                  className={`h-7 rounded-lg text-[10px] font-semibold border ${
                    (cfg.marqueeDirection || 'LEFT') === dir ? pillActive : pillIdle
                  }`}
                >
                  {dir === 'LEFT' ? '← Left' : 'Right →'}
                </button>
              ))}
            </div>
          </StudioPropertyRow>
          <label className="flex items-center justify-between text-[11px] font-medium">
            <span>Pause on Hover</span>
            <input
              type="checkbox"
              checked={cfg.marqueePauseOnHover !== false}
              onChange={e => updateCfg({ marqueePauseOnHover: e.target.checked })}
            />
          </label>
          <StudioNumberScrubber
            compact
            label="Loop Speed"
            value={cfg.marqueeSpeedSec || 24}
            min={8}
            max={60}
            unit="s"
            onChange={val => updateCfg({ marqueeSpeedSec: val })}
          />
          {cfg.marqueeStyle === 'KINETIC_CURVE' && (
            <div className="pt-2 border-t border-velaza-200/70 dark:border-neutral-800 space-y-2">
              <div className="text-[10.5px] font-bold text-velaza-700 dark:text-neutral-300">
                Kinetic Curve Ribbon
              </div>
              <StudioPropertyRow label="Path Shape">
                <CustomSelect
                  value={cfg.textLoop?.shape || 'wave'}
                  onChange={val =>
                    updateCfg({
                      textLoop: { ...(cfg.textLoop || {}), shape: val as any },
                    })
                  }
                  options={[
                    { value: 'wave', label: 'Rolling Wave' },
                    { value: 'arch', label: 'Sanctuary Arch' },
                    { value: 'infinity', label: 'Infinity Loop' },
                    { value: 'circle', label: 'Halo Circle' },
                    { value: 'line', label: 'Diagonal Ribbon' },
                  ]}
                />
              </StudioPropertyRow>
              <StudioNumberScrubber
                compact
                label="Curviness"
                value={cfg.textLoop?.curviness ?? 55}
                min={5}
                max={100}
                unit="%"
                onChange={val =>
                  updateCfg({
                    textLoop: { ...(cfg.textLoop || {}), curviness: val },
                  })
                }
              />
              <label className="flex items-center justify-between text-[11px] font-medium">
                <span>Solid Backing Ribbon</span>
                <input
                  type="checkbox"
                  checked={cfg.textLoop?.ribbon !== false}
                  onChange={e =>
                    updateCfg({
                      textLoop: { ...(cfg.textLoop || {}), ribbon: e.target.checked },
                    })
                  }
                />
              </label>
              <label className="flex items-center justify-between text-[11px] font-medium">
                <span>Braided X-Ribbon</span>
                <input
                  type="checkbox"
                  checked={Boolean(cfg.textLoop?.cross)}
                  onChange={e =>
                    updateCfg({
                      textLoop: { ...(cfg.textLoop || {}), cross: e.target.checked },
                    })
                  }
                />
              </label>
              <label className="flex items-center justify-between text-[11px] font-medium">
                <span>Outline Text Stroke</span>
                <input
                  type="checkbox"
                  checked={Boolean(cfg.textLoop?.outline)}
                  onChange={e =>
                    updateCfg({
                      textLoop: { ...(cfg.textLoop || {}), outline: e.target.checked },
                    })
                  }
                />
              </label>
              <SmoothColorPicker
                label="Ribbon Accent"
                value={cfg.textLoop?.ribbonColor || '#0d9488'}
                onChange={hex =>
                  updateCfg({
                    textLoop: { ...(cfg.textLoop || {}), ribbonColor: hex },
                  })
                }
              />
            </div>
          )}
        </div>
      )}

      {/* 2. SPACING & SIZE (Collapsible Left-Label / Right-Control) */}
      <InspectorCollapsibleSection
        title="Spacing & Size"
        icon={<SlidersHorizontal className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
        defaultOpen={true}
      >
        <StudioNumberScrubber
          compact
          label="Min Height"
          value={cfg.heightPx || 0}
          min={0}
          max={960}
          step={10}
          unit="px"
          onChange={val => updateCfg({ heightPx: val > 0 ? val : undefined })}
        />
        <StudioNumberScrubber
          compact
          label="Card Pad X"
          value={cfg.columnPaddingX ?? 20}
          min={0}
          max={64}
          unit="px"
          onChange={val => updateCfg({ columnPaddingX: val })}
        />
        <StudioNumberScrubber
          compact
          label="Card Pad Y"
          value={cfg.columnPaddingY ?? 20}
          min={0}
          max={64}
          unit="px"
          onChange={val => updateCfg({ columnPaddingY: val })}
        />
      </InspectorCollapsibleSection>

      {/* 3. SECTION COLORS (Collapsible Left-Label / Right-Control with Color Picker Icon) */}
      <InspectorCollapsibleSection
        title="Section Colors"
        icon={<Palette className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
        defaultOpen={true}
      >
        <SmoothColorPicker
          label="Background"
          value={cfg.backgroundColor || '#ffffff'}
          onChange={hex => updateCfg({ backgroundColor: hex })}
        />
        <SmoothColorPicker
          label="Text Color"
          value={cfg.textColor || '#1e293b'}
          onChange={hex => updateCfg({ textColor: hex })}
        />
        <SmoothColorPicker
          label="Accent"
          value={cfg.accentColor || '#0d9488'}
          onChange={hex => updateCfg({ accentColor: hex })}
        />
      </InspectorCollapsibleSection>

      {/* 3b. SCROLL & APPEAR ANIMATION (Collapsible) */}
      <InspectorCollapsibleSection
        title="Scroll & Appear Animation"
        icon={<Sparkles className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
        defaultOpen={Boolean(cfg.animTrigger && cfg.animTrigger !== 'NONE')}
        action={
          <button
            type="button"
            onClick={onReplayAnimation}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-velaza-200 dark:border-neutral-700 text-[10px] font-semibold hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Play className="w-2.5 h-2.5" /> Replay
          </button>
        }
      >
        <StudioPropertyRow label="Trigger">
          <div className="grid grid-cols-3 gap-1">
            {([
              { id: 'NONE', label: 'None' },
              { id: 'ON_APPEAR', label: 'Appear' },
              { id: 'ON_SCROLL', label: 'Scroll' },
            ] as const).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  updateCfg({ animTrigger: t.id, animEffect: cfg.animEffect || 'FADE' });
                  onReplayAnimation();
                }}
                className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                  (cfg.animTrigger || 'NONE') === t.id ? pillActive : pillIdle
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </StudioPropertyRow>

        {cfg.animTrigger && cfg.animTrigger !== 'NONE' && (
          <>
            <StudioPropertyRow label="Effect">
              <CustomSelect
                value={cfg.animEffect || 'FADE'}
                onChange={val => {
                  updateCfg({ animEffect: val as any });
                  onReplayAnimation();
                }}
                options={[
                  { value: 'FADE', label: 'Fade' },
                  { value: 'SLIDE', label: 'Slide' },
                  { value: 'ZOOM', label: 'Zoom In' },
                  { value: 'ZOOM_OUT', label: 'Zoom Out' },
                  { value: 'BOUNCE', label: 'Bounce' },
                ]}
              />
            </StudioPropertyRow>
            <StudioPropertyRow label="From">
              <CustomSelect
                value={cfg.animFrom || 'FROM_BOTTOM'}
                onChange={val => {
                  updateCfg({ animFrom: val as any });
                  onReplayAnimation();
                }}
                options={[
                  { value: 'IN_PLACE', label: 'In Place' },
                  { value: 'FROM_BOTTOM', label: 'From Bottom' },
                  { value: 'FROM_TOP', label: 'From Top' },
                  { value: 'FROM_LEFT', label: 'From Left' },
                  { value: 'FROM_RIGHT', label: 'From Right' },
                ]}
              />
            </StudioPropertyRow>
            <StudioNumberScrubber
              compact
              label="Intensity"
              value={cfg.animIntensityPct ?? 60}
              min={10}
              max={100}
              unit="%"
              onChange={val => updateCfg({ animIntensityPct: val })}
            />
          </>
        )}
      </InspectorCollapsibleSection>

      {/* 3c. ANIMATED SHAPES & 3D CONTAINERS */}
      <ShapeAnd3DControlsCard
        presetId={cfg.shapePresetId}
        color={cfg.shapeColor}
        secondaryColor={cfg.shapeSecondaryColor}
        opacity={cfg.shapeOpacity}
        scale={cfg.shapeScale}
        speed={cfg.shapeMotionSpeed}
        paused={cfg.shapePaused}
        allowOverflow={Boolean(cfg.shapeAllowOverflow)}
        onUpdate={patch => updateCfg(patch)}
      />

      {/* 3d. HERO SCROLL BUTTON (Collapsible Left-Label / Right-Control) */}
      {section.type === 'HERO' && (
        <InspectorCollapsibleSection
          title="Hero Scroll Button"
          icon={<ArrowDownCircle className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
          defaultOpen={Boolean(cfg.scrollDownButton)}
          action={
            <button
              type="button"
              onClick={() => updateCfg({ scrollDownButton: !cfg.scrollDownButton })}
              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                cfg.scrollDownButton ? pillActive : pillIdle
              }`}
            >
              {cfg.scrollDownButton ? 'Visible' : 'Hidden'}
            </button>
          }
        >
          {cfg.scrollDownButton && (
            <>
              <StudioPropertyRow label="Label">
                <input
                  value={cfg.scrollDownLabel ?? 'Scroll to explore'}
                  onChange={e => updateCfg({ scrollDownLabel: e.target.value })}
                  placeholder="Button label"
                  className="w-full h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px] text-velaza-900 dark:text-neutral-100"
                />
              </StudioPropertyRow>
              <StudioPropertyRow label="Alignment">
                <div className="grid grid-cols-3 gap-1">
                  {(['LEFT', 'CENTER', 'RIGHT'] as const).map(al => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => updateCfg({ scrollDownAlign: al })}
                      className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                        (cfg.scrollDownAlign || 'CENTER') === al ? pillActive : pillIdle
                      }`}
                    >
                      {al.charAt(0) + al.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </StudioPropertyRow>
              <StudioPropertyRow label="Style">
                <CustomSelect
                  value={cfg.scrollDownStyle || 'CHEVRON_CIRCLE'}
                  onChange={val => updateCfg({ scrollDownStyle: val as any })}
                  options={[
                    { value: 'CHEVRON_CIRCLE', label: 'Clean Circle' },
                    { value: 'MINIMAL_LINE', label: 'Minimal Line' },
                    { value: 'MOUSE', label: 'Scroll Mouse' },
                    { value: 'GLASS_PILL', label: 'Frosted Pill' },
                  ]}
                />
              </StudioPropertyRow>
              <SmoothColorPicker
                label="Tint Color"
                value={cfg.scrollDownColor || '#ffffff'}
                onChange={hex => updateCfg({ scrollDownColor: hex })}
              />
            </>
          )}
        </InspectorCollapsibleSection>
      )}

      {/* 4. AUDIENCE VISIBILITY (Collapsible Left-Label / Right-Control) */}
      <InspectorCollapsibleSection
        title="Audience Visibility"
        icon={<Eye className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
        defaultOpen={false}
      >
        <StudioPropertyRow label="Show To">
          <div className="grid grid-cols-3 gap-1">
            {([
              { id: 'ALL', label: 'All' },
              { id: 'GUEST', label: 'Guests' },
              { id: 'MEMBER', label: 'Members' },
            ] as const).map(aud => (
              <button
                key={aud.id}
                type="button"
                onClick={() => updateCfg({ audience: aud.id })}
                className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                  (cfg.audience || 'ALL') === aud.id ? pillActive : pillIdle
                }`}
              >
                {aud.label}
              </button>
            ))}
          </div>
        </StudioPropertyRow>
      </InspectorCollapsibleSection>
    </div>
  );
};

/* ============================================================================
   INNER BLOCK ADVANCED CONTROLS (Odoo Animation + Real Social Brand Settings)
   ============================================================================ */
export const InnerBlockAdvancedInspector: React.FC<{
  sectionId: string;
  block: PortalInnerBlock;
  onUpdateInnerBlock: (sectionId: string, innerId: string, patch: Partial<PortalInnerBlock>) => void;
  onReplayAnimation: () => void;
}> = ({ sectionId, block, onUpdateInnerBlock, onReplayAnimation }) => {
  const update = (patch: Partial<PortalInnerBlock>) =>
    onUpdateInnerBlock(sectionId, block.id, patch);

  return (
    <div className="space-y-2.5 pt-2 border-t border-velaza-200/70 dark:border-neutral-800">
      {/* Social Media Inner Block Brand Controls */}
      {block.type === 'SOCIAL_MEDIA' && (
        <div className="space-y-2 p-2.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-950/60 border border-velaza-200/70 dark:border-neutral-800">
          <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
            Social Icon Style
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(['DISK', 'SQUARE', 'PILL', 'OUTLINE', 'PLAIN', 'TEXT_ONLY'] as const).map(ly => (
              <button
                key={ly}
                type="button"
                onClick={() => update({ socialLayout: ly })}
                className={`h-7 rounded-lg text-[10px] font-semibold border ${
                  (block.socialLayout || 'DISK') === ly ? pillActive : pillIdle
                }`}
              >
                {ly.replace('_', ' ')}
              </button>
            ))}
          </div>
          <StudioNumberScrubber
            compact
            label="Icon Size"
            value={block.socialSizePx || 38}
            min={24}
            max={64}
            unit="px"
            onChange={val => update({ socialSizePx: val })}
          />
          <label className="flex items-center justify-between text-[11px] font-medium">
            <span>Use Brand Colors</span>
            <input
              type="checkbox"
              checked={block.socialUseBrandColor !== false}
              onChange={e => update({ socialUseBrandColor: e.target.checked })}
            />
          </label>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {['youtube', 'instagram', 'facebook', 'whatsapp', 'x', 'spotify'].map(pf => {
              const meta = getSocialPlatformMeta(pf);
              return (
                <span
                  key={pf}
                  title={meta.label}
                  className="w-6 h-6 rounded-full inline-flex items-center justify-center text-white"
                  style={{ backgroundColor: meta.brandColor }}
                >
                  <SocialBrandIcon platform={pf} size={12} />
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Inner Element Colors (Collapsible Left-Label / Right-Control with Color Picker Icon) */}
      <InspectorCollapsibleSection
        title="Element Colors"
        icon={<Palette className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
        defaultOpen={true}
      >
        <SmoothColorPicker
          label="Fill"
          value={block.backgroundColor || '#ffffff'}
          onChange={hex => update({ backgroundColor: hex })}
        />
        <SmoothColorPicker
          label="Text"
          value={block.textColor || '#0f172a'}
          onChange={hex => update({ textColor: hex })}
        />
      </InspectorCollapsibleSection>

      {/* Shapes & 3D Animated Backdrop for Inner Elements/Containers */}
      <ShapeAnd3DControlsCard
        presetId={block.shapePresetId}
        color={block.shapeColor}
        secondaryColor={block.shapeSecondaryColor}
        opacity={block.shapeOpacity}
        scale={block.shapeScale}
        speed={block.shapeMotionSpeed}
        paused={block.shapePaused}
        allowOverflow={Boolean(block.shapeAllowOverflow)}
        onUpdate={patch => update(patch)}
      />

      {/* Inner Block Animation (Collapsible Left-Label / Right-Control) */}
      <InspectorCollapsibleSection
        title="Element Animation"
        icon={<Sparkles className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
        defaultOpen={Boolean(block.animTrigger && block.animTrigger !== 'NONE')}
        action={
          <button
            type="button"
            onClick={() => {
              update({ animReplayKey: (block.animReplayKey || 0) + 1 });
              onReplayAnimation();
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-velaza-200 dark:border-neutral-700 text-[10px] font-semibold hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Play className="w-2.5 h-2.5" /> Replay
          </button>
        }
      >
        <StudioPropertyRow label="Trigger">
          <div className="grid grid-cols-3 gap-1">
            {([
              { id: 'NONE', label: 'None' },
              { id: 'ON_APPEAR', label: 'Appear' },
              { id: 'ON_SCROLL', label: 'Scroll' },
            ] as const).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  update({
                    animTrigger: t.id,
                    animEffect: block.animEffect || 'FADE',
                    animReplayKey: (block.animReplayKey || 0) + 1,
                  });
                }}
                className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                  (block.animTrigger || 'NONE') === t.id ? pillActive : pillIdle
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </StudioPropertyRow>
        {block.animTrigger && block.animTrigger !== 'NONE' && (
          <>
            <StudioPropertyRow label="Effect">
              <CustomSelect
                value={block.animEffect || 'FADE'}
                onChange={val =>
                  update({
                    animEffect: val as any,
                    animReplayKey: (block.animReplayKey || 0) + 1,
                  })
                }
                options={[
                  { value: 'FADE', label: 'Fade' },
                  { value: 'SLIDE', label: 'Slide' },
                  { value: 'ZOOM', label: 'Zoom' },
                  { value: 'BOUNCE', label: 'Bounce' },
                ]}
              />
            </StudioPropertyRow>
            <StudioPropertyRow label="Direction">
              <CustomSelect
                value={block.animFrom || 'FROM_BOTTOM'}
                onChange={val =>
                  update({
                    animFrom: val as any,
                    animReplayKey: (block.animReplayKey || 0) + 1,
                  })
                }
                options={[
                  { value: 'IN_PLACE', label: 'In Place' },
                  { value: 'FROM_BOTTOM', label: 'Bottom' },
                  { value: 'FROM_TOP', label: 'Top' },
                  { value: 'FROM_LEFT', label: 'Left' },
                  { value: 'FROM_RIGHT', label: 'Right' },
                ]}
              />
            </StudioPropertyRow>
          </>
        )}
      </InspectorCollapsibleSection>

      {/* Per-device visibility (Collapsible Left-Label / Right-Control) */}
      <InspectorCollapsibleSection
        title="Device Visibility"
        icon={<Eye className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
        defaultOpen={false}
      >
        <StudioPropertyRow label="Desktop">
          <button
            type="button"
            onClick={() => update({ hideDesktop: !block.hideDesktop })}
            className={`w-full flex items-center justify-center gap-1.5 h-7 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
              block.hideDesktop
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-800'
                : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:bg-velaza-50'
            }`}
          >
            <Monitor className="w-3 h-3" />
            <span>{block.hideDesktop ? 'Hidden' : 'Visible'}</span>
          </button>
        </StudioPropertyRow>
        <StudioPropertyRow label="Mobile">
          <button
            type="button"
            onClick={() => update({ hideMobile: !block.hideMobile })}
            className={`w-full flex items-center justify-center gap-1.5 h-7 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
              block.hideMobile
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-800'
                : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:bg-velaza-50'
            }`}
          >
            <Smartphone className="w-3 h-3" />
            <span>{block.hideMobile ? 'Hidden' : 'Visible'}</span>
          </button>
        </StudioPropertyRow>
      </InspectorCollapsibleSection>
    </div>
  );
};
