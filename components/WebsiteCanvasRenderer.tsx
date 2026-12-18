import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  BookOpen,
  BringToFront,
  Bus,
  Calendar,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  ExternalLink,
  GripVertical,
  Heart,
  Image as ImageIcon,
  Italic,
  Layers,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Move,
  Phone,
  Play,
  Plus,
  Search,
  Send,
  SendToBack,
  Share2,
  Sparkles,
  TrainFront,
  Trash2,
  Underline,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  ChurchEvent,
  ChurchFormItem,
  Fund,
  Member,
  PortalArticle,
  PortalBlockType,
  PortalBlogPost,
  PortalFooterConfig,
  PortalHeaderConfig,
  PortalHeaderMenuItem,
  PortalInnerBlock,
  PortalInnerBlockType,
  PortalMediaItem,
  PortalMegaMenuTemplateId,
  PortalPageToggles,
  PortalSermon,
  PortalSiteConfig,
  PortalSubPageStyleConfig,
  PortalTextStyleOverride,
  PortalWebsiteSection,
  PrayerRequestItem,
} from '../types';
import { formatAppDate } from '../constants';
import {
  buildGoogleMapsEmbedUrl,
  extractYouTubeEmbedUrl,
} from './PortalLivePreview';
import {
  DEFAULT_SOCIAL_NETWORKS,
  DEFAULT_TRANSPORT_DIRECTIONS,
  WEBSITE_FONT_OPTIONS,
  WEBSITE_INNER_TILES,
  normalizeWebsiteSiteConfig,
} from '../utils/websiteBuilderTemplates';
import {
  SectionShapeLayer,
  getImageShapeClipStyle,
  resolveEffectiveShapePresetId,
} from '../utils/websiteShapeLibrary';
import { getMemberResolvedTitles } from '../utils/memberTitles';
import { WebsiteBibleReader } from './WebsiteBibleReader';
import { SocialBrandIcon, getSocialPlatformMeta } from '../utils/websiteSocialIcons';
import {
  HeroVariantView,
  PrayerVariantView,
  EventsVariantView,
  PeopleVariantView,
  SermonsVariantView,
  FaqAccordionView,
  MarqueeVariantView,
} from './WebsiteSectionLayouts';
import {
  ANIMATED_SHAPE_PRESETS,
  AnimatedShapeBackdrop,
  CHURCH_SECTION_22_CATALOG,
} from './WebsiteSectionPresetsModal';
import CircularGallery, { DEFAULT_CHURCH_CIRCULAR_ITEMS } from './CircularGallery';

export type WebsitePageKey = keyof PortalPageToggles;

export type WebsiteSelectionTarget =
  | { kind: 'HEADER' }
  | { kind: 'FOOTER' }
  | { kind: 'SUBPAGE'; pageKey: WebsitePageKey }
  | { kind: 'SECTION'; sectionId: string; innerId?: string }
  | null;

export interface WebsiteCanvasRendererProps {
  siteConfig: PortalSiteConfig;
  churchName: string;
  churchLogo?: string;
  sermons: PortalSermon[];
  mediaItems: PortalMediaItem[];
  blogs: PortalBlogPost[];
  articles: PortalArticle[];
  forms: ChurchFormItem[];
  events: ChurchEvent[];
  funds: Fund[];
  prayerRequests: PrayerRequestItem[];
  members: Member[];
  currencySymbol: string;
  votd: {
    reference: string;
    text: string;
    version: string;
    language?: string;
    secondaryText?: string;
    secondaryVersion?: string;
    secondaryLanguage?: string;
  };
  activePage: WebsitePageKey;
  onSelectPage: (page: WebsitePageKey) => void;
  viewport?: 'DESKTOP' | 'TABLET' | 'MOBILE';
  previewAudience?: 'ALL' | 'GUEST' | 'MEMBER';
  editable?: boolean;
  standalonePublicSite?: boolean;
  animationReplayKey?: number;
  highlightedTextField?: 'title' | 'subtitle' | 'body' | null;
  selectedTarget?: WebsiteSelectionTarget;
  onSelectTarget?: (target: WebsiteSelectionTarget) => void;
  onUpdateHeader?: (patch: Partial<PortalHeaderConfig>) => void;
  onUpdateFooter?: (patch: Partial<PortalFooterConfig>) => void;
  onUpdateSubPageStyle?: (page: WebsitePageKey, patch: Partial<PortalSubPageStyleConfig>) => void;
  onInlineUpdateSection?: (
    sectionId: string,
    patch: Partial<PortalWebsiteSection>,
    cfgPatch?: Partial<NonNullable<PortalWebsiteSection['config']>>
  ) => void;
  onMoveSection?: (sectionId: string, dir: -1 | 1) => void;
  onReorderSection?: (sourceSectionId: string, targetIndex: number) => void;
  onDropNewSection?: (tileType: PortalBlockType, insertIndex: number) => void;
  onDropPresetSection?: (section: PortalWebsiteSection, insertIndex: number) => void;
  onDropNewInnerBlock?: (sectionId: string, innerType: PortalInnerBlockType) => void;
  onDuplicateSection?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;
  onInsertInnerBlock?: (sectionId: string, block: PortalInnerBlock) => void;
  onUpdateInnerBlock?: (
    sectionId: string,
    innerId: string,
    patch: Partial<PortalInnerBlock>
  ) => void;
  onReorderInnerBlock?: (
    sectionId: string,
    sourceInnerId: string,
    targetInnerId: string,
    placement: 'LEFT' | 'RIGHT' | 'BEFORE' | 'AFTER'
  ) => void;
  onDuplicateInnerBlock?: (sectionId: string, innerId: string) => void;
  onDeleteInnerBlock?: (sectionId: string, innerId: string) => void;
  onDropSectionWithPreset?: (
    blockType: PortalBlockType,
    insertIndex: number,
    patch?: Partial<NonNullable<PortalWebsiteSection['config']>>
  ) => void;
  onDropInnerWithPreset?: (
    sectionId: string,
    innerType: PortalInnerBlockType,
    patch?: Partial<PortalInnerBlock>
  ) => void;
  onClearDragState?: () => void;
  onOpenEditMenu?: () => void;
  onOpenThemePanel?: () => void;
  onActiveTextFieldChange?: (field: 'title' | 'subtitle' | 'body' | null) => void;
  draggingBlockType?: PortalBlockType | null;
  draggingInnerType?: PortalInnerBlockType | null;
  onQuickGive: (amount: number, fundId: string, donorName: string) => void;
  onQuickPray: (requesterName: string, title: string, details: string) => void;
}

const PAGE_TITLES: Record<WebsitePageKey, string> = {
  home: 'Home',
  sermons: 'Media',
  bible: 'Bible',
  events: 'Events',
  giving: 'Giving',
  prayer: 'Prayer',
  blogs: 'Blog',
  articles: 'Articles',
  media: 'Drive',
  contact: 'Contact',
  profile: 'Profile',
  settings: 'Settings',
  notifications: 'Notifications',
};

function isDarkHex(hex?: string): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 135;
}

function getShadowCss(
  level: 'NONE' | 'SMALL' | 'NORMAL' | 'LARGE' | undefined,
  tokens: { shadowSmall: number; shadowNormal: number; shadowLarge: number }
): string {
  if (!level || level === 'NONE') return 'none';
  if (level === 'SMALL') return `0 ${tokens.shadowSmall}px ${tokens.shadowSmall * 4}px rgba(15,23,42,0.08)`;
  if (level === 'NORMAL') return `0 ${tokens.shadowNormal}px ${tokens.shadowNormal * 3}px rgba(15,23,42,0.12)`;
  return `0 ${tokens.shadowLarge}px ${tokens.shadowLarge * 2.5}px rgba(15,23,42,0.18)`;
}

function getImageFilterCss(filter?: string): string {
  switch (filter) {
    case 'WARM':
      return 'sepia(0.22) saturate(1.15) contrast(1.03)';
    case 'BW':
      return 'grayscale(1) contrast(1.08)';
    case 'CRISP':
      return 'contrast(1.14) saturate(1.12)';
    case 'SOFT':
      return 'brightness(1.06) contrast(0.92) saturate(0.92)';
    default:
      return 'none';
  }
}

function getWidthClass(width?: 'NARROW' | 'REGULAR' | 'FULL'): string {
  if (width === 'NARROW') return 'max-w-3xl mx-auto';
  if (width === 'FULL') return 'max-w-none w-full';
  return 'max-w-6xl mx-auto';
}

const SectionShapeDivider: React.FC<{
  shape?: 'NONE' | 'WAVE' | 'BLOB' | 'ARCH' | 'DIAGONAL';
  color?: string;
  flipX?: boolean;
  flipY?: boolean;
}> = ({ shape, color = '#FFFFFF', flipX, flipY }) => {
  if (!shape || shape === 'NONE') return null;
  const transform = `${flipX ? 'scaleX(-1)' : ''} ${flipY ? 'scaleY(-1)' : ''}`.trim() || undefined;
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden leading-none z-[1]"
      style={{ transform }}
    >
      {shape === 'WAVE' && (
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="w-full h-12 sm:h-16">
          <path
            fill={color}
            d="M0,32 C240,96 480,0 720,42 C960,84 1200,16 1440,54 L1440,90 L0,90 Z"
          />
        </svg>
      )}
      {shape === 'ARCH' && (
        <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="w-full h-12 sm:h-16">
          <path fill={color} d="M0,80 Q720,0 1440,80 L1440,80 L0,80 Z" />
        </svg>
      )}
      {shape === 'DIAGONAL' && (
        <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="w-full h-12 sm:h-16">
          <polygon fill={color} points="0,80 1440,12 1440,80" />
        </svg>
      )}
      {shape === 'BLOB' && (
        <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="w-full h-14 sm:h-20">
          <path
            fill={color}
            d="M0,64 C180,10 360,96 600,52 C840,8 1080,90 1440,32 L1440,100 L0,100 Z"
          />
        </svg>
      )}
    </div>
  );
};

export const WebsiteCanvasRenderer: React.FC<WebsiteCanvasRendererProps> = ({
  siteConfig,
  churchName,
  churchLogo,
  sermons,
  mediaItems,
  blogs,
  articles,
  forms,
  events,
  funds,
  prayerRequests,
  members,
  currencySymbol,
  votd,
  activePage,
  onSelectPage,
  viewport = 'DESKTOP',
  previewAudience = 'ALL',
  editable = false,
  standalonePublicSite = false,
  animationReplayKey = 0,
  highlightedTextField = null,
  selectedTarget,
  onSelectTarget,
  onUpdateHeader,
  onUpdateFooter,
  onInlineUpdateSection,
  onMoveSection,
  onReorderSection,
  onDropNewSection,
  onDropPresetSection,
  onDropNewInnerBlock,
  onDuplicateSection,
  onDeleteSection,
  onInsertInnerBlock,
  onUpdateInnerBlock,
  onReorderInnerBlock,
  onDuplicateInnerBlock,
  onDeleteInnerBlock,
  onDropSectionWithPreset,
  onDropInnerWithPreset,
  onClearDragState,
  onOpenEditMenu,
  onActiveTextFieldChange,
  draggingBlockType,
  draggingInnerType,
  onQuickGive,
  onQuickPray,
}) => {
  const normalized = useMemo(() => normalizeWebsiteSiteConfig(siteConfig), [siteConfig]);
  const { headerConfig, footerConfig, themeTokens } = normalized;
  const [primaryColor, accentColor, softSurface, pageSurface, inkColor] = themeTokens.palette;

  const isMobileViewport = viewport === 'MOBILE';
  const isTabletViewport = viewport === 'TABLET';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [openMegaMenuId, setOpenMegaMenuId] = useState<string | null>(null);
  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const [headerSocialOpen, setHeaderSocialOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [memberSignedIn, setMemberSignedIn] = useState(false);
  const [disclaimerDismissed, setDisclaimerDismissed] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; alt?: string } | null>(null);
  const [openAccordionIds, setOpenAccordionIds] = useState<Record<string, boolean>>({});
  const [carouselIndices, setCarouselIndices] = useState<Record<string, number>>({});
  const [slashTarget, setSlashTarget] = useState<{ sectionId: string; filter: string } | null>(null);
  const [visitorFeedback, setVisitorFeedback] = useState<string | null>(null);
  const [activeGridGuide, setActiveGridGuide] = useState(false);
  const [resizeHud, setResizeHud] = useState<string | null>(null);
  const [innerDropHint, setInnerDropHint] = useState<{
    sectionId: string;
    targetInnerId: string;
    placement: 'LEFT' | 'RIGHT' | 'BEFORE' | 'AFTER';
  } | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const [headerWidth, setHeaderWidth] = useState<number>(1120);

  // Header scroll effect state (tracks scroll container smoothly)
  const [scrollState, setScrollState] = useState<{ y: number; hidden: boolean }>({
    y: 0,
    hidden: false,
  });
  const lastScrollYRef = useRef(0);

  // Double-click inline editing & click-outside auto-save
  const [editingText, setEditingText] = useState<{
    sectionId: string;
    field: 'title' | 'subtitle' | 'body';
  } | null>(null);
  const activeTextContainerRef = useRef<HTMLDivElement | null>(null);
  const [dropZoneIdx, setDropZoneIdx] = useState<number | null>(null);
  const [dragOverSectionId, setDragOverSectionId] = useState<string | null>(null);

  // Interactive visitor module states
  const [giveAmount, setGiveAmount] = useState('50');
  const [giveDonor, setGiveDonor] = useState('');
  const [giveFundId, setGiveFundId] = useState(funds[0]?.id || '');
  const [giveRecurring, setGiveRecurring] = useState(false);
  const [prayName, setPrayName] = useState('');
  const [prayTitle, setPrayTitle] = useState('');
  const [prayDetails, setPrayDetails] = useState('');
  const [prayConfidential, setPrayConfidential] = useState(false);
  const [prayAnonymous, setPrayAnonymous] = useState(false);
  const [prayFollowUp, setPrayFollowUp] = useState(false);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [apptName, setApptName] = useState('');
  const [apptTopic, setApptTopic] = useState('Pastoral Counseling');
  const [apptDate, setApptDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [readerItem, setReaderItem] = useState<{ title: string; meta: string; body: string; image?: string } | null>(null);
  const [activeSermonVideo, setActiveSermonVideo] = useState<PortalSermon | null>(null);

  const canvasTopRef = useRef<HTMLDivElement | null>(null);

  const clearAllDragIndicators = () => {
    setDropZoneIdx(null);
    setDragOverSectionId(null);
    setInnerDropHint(null);
    setActiveGridGuide(false);
    onClearDragState?.();
  };

  // Global cleanup so drag-drop markers NEVER remain stuck after drop, dragend, sidebar drop, or Escape
  useEffect(() => {
    const resetDrag = () => {
      setDropZoneIdx(null);
      setDragOverSectionId(null);
      setInnerDropHint(null);
      setActiveGridGuide(false);
      onClearDragState?.();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetDrag();
        setOpenMegaMenuId(null);
        setMoreMenuOpen(false);
        setFontMenuOpen(false);
      }
    };
    window.addEventListener('dragend', resetDrag, true);
    window.addEventListener('drop', resetDrag, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('dragend', resetDrag, true);
      window.removeEventListener('drop', resetDrag, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClearDragState]);

  // Measure header width so nav links adapt smoothly into the "More" dropdown without clipping
  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(entries => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 0) setHeaderWidth(Math.round(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewport, headerConfig.template]);

  // Close Mega Menu / More dropdown when clicking anywhere outside header
  useEffect(() => {
    if (!openMegaMenuId && !moreMenuOpen) return;
    const close = () => {
      setOpenMegaMenuId(null);
      setMoreMenuOpen(false);
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [openMegaMenuId, moreMenuOpen]);

  // Auto-save & close floating text editor when clicking outside
  useEffect(() => {
    if (!editingText) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (activeTextContainerRef.current?.contains(target)) return;
      if (document.activeElement instanceof HTMLElement && document.activeElement.isContentEditable) {
        document.activeElement.blur();
      }
      setEditingText(null);
      setFontMenuOpen(false);
      onActiveTextFieldChange?.(null);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [editingText, onActiveTextFieldChange]);

  // Track scrolling for DISAPPEAR / FADE_OUT / FIXED header effects
  useEffect(() => {
    const el = canvasTopRef.current?.closest('.overflow-y-auto') || window;
    const onScroll = () => {
      const y = el === window ? window.scrollY : (el as HTMLElement).scrollTop;
      const goingDown = y > lastScrollYRef.current + 6 && y > 90;
      const goingUp = y < lastScrollYRef.current - 6 || y <= 40;
      lastScrollYRef.current = y;
      setScrollState(prev => ({
        y,
        hidden: goingDown ? true : goingUp ? false : prev.hidden,
      }));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Spatial resize drag helper for sections & inner blocks (left or right edge)
  // Smooth rAF-throttled drag with anchored opposite edge (left-edge drag shifts offsetX properly!)
  const startWidthResize = (
    e: React.PointerEvent,
    startPct: number,
    snap: boolean,
    containerEl: HTMLElement | null,
    onChangePct: (nextPct: number, nextOffsetX?: number) => void,
    direction: 1 | -1 = 1,
    startOffsetX = 0
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const baseWidth = containerEl?.getBoundingClientRect().width || 720;
    setActiveGridGuide(true);
    let rafId = 0;

    const onMove = (ev: PointerEvent) => {
      const clientX = ev.clientX;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const dx = (clientX - startX) * direction;
        const deltaPct = (dx / Math.max(240, baseWidth)) * 100;
        let next = Math.min(100, Math.max(25, startPct + deltaPct));
        if (snap) next = Math.round(next / 5) * 5;
        else next = Math.round(next);
        const appliedDeltaPx = ((next - startPct) / 100) * baseWidth;
        // When dragging left edge (direction === -1), shift offsetX so the right edge stays anchored
        const nextOffsetX =
          direction === -1 ? Math.round(startOffsetX - appliedDeltaPx) : startOffsetX;
        setResizeHud(`Width ${next}%${snap ? ' · Snap' : ''}`);
        onChangePct(next, direction === -1 ? nextOffsetX : undefined);
      });
    };
    const onUp = () => {
      if (rafId) cancelAnimationFrame(rafId);
      setActiveGridGuide(false);
      setResizeHud(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Spatial height resize helper (top or bottom edge)
  // Top-edge drag anchors the bottom edge by shifting offsetY accurately
  const startHeightResize = (
    e: React.PointerEvent,
    startPx: number,
    snap: boolean,
    onChangePx: (nextPx: number, nextOffsetY?: number) => void,
    direction: 1 | -1 = 1,
    startOffsetY = 0
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const startY = e.clientY;
    setActiveGridGuide(true);
    let rafId = 0;

    const onMove = (ev: PointerEvent) => {
      const clientY = ev.clientY;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const dy = (clientY - startY) * direction;
        let next = Math.min(960, Math.max(64, startPx + dy));
        if (snap) next = Math.round(next / 8) * 8;
        else next = Math.round(next);
        const appliedDeltaY = next - startPx;
        const nextOffsetY =
          direction === -1 ? Math.round(startOffsetY - appliedDeltaY) : startOffsetY;
        setResizeHud(`Height ${next}px${snap ? ' · Snap' : ''}`);
        onChangePx(next, direction === -1 ? nextOffsetY : undefined);
      });
    };
    const onUp = () => {
      if (rafId) cancelAnimationFrame(rafId);
      setActiveGridGuide(false);
      setResizeHud(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Spatial free-move drag helper (when Unsnapped or using Move handle)
  const startFreeOffsetDrag = (
    e: React.PointerEvent,
    startXVal: number,
    startYVal: number,
    snap: boolean,
    onChangeOffset: (nx: number, ny: number) => void
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const sx = e.clientX;
    const sy = e.clientY;
    setActiveGridGuide(true);
    let rafId = 0;

    const onMove = (ev: PointerEvent) => {
      const cx = ev.clientX;
      const cy = ev.clientY;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        let nx = startXVal + (cx - sx);
        let ny = startYVal + (cy - sy);
        if (snap) {
          nx = Math.round(nx / 12) * 12;
          ny = Math.round(ny / 12) * 12;
        } else {
          nx = Math.round(nx);
          ny = Math.round(ny);
        }
        setResizeHud(`Pos ${nx}px, ${ny}px${snap ? ' · Grid' : ' · Free'}`);
        onChangeOffset(nx, ny);
      });
    };
    const onUp = () => {
      if (rafId) cancelAnimationFrame(rafId);
      setActiveGridGuide(false);
      setResizeHud(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const activateTextEditor = (sectionId: string, field: 'title' | 'subtitle' | 'body') => {
    if (!editable) return;
    setEditingText({ sectionId, field });
    onSelectTarget?.({ kind: 'SECTION', sectionId });
    onActiveTextFieldChange?.(field);
  };

  const applyTextStyleOverride = (
    sec: PortalWebsiteSection,
    field: 'title' | 'subtitle' | 'body',
    patch: Partial<PortalTextStyleOverride>
  ) => {
    const key =
      field === 'title' ? 'titleStyle' : field === 'subtitle' ? 'subtitleStyle' : 'bodyStyle';
    const current = sec.config?.[key] || {};
    onInlineUpdateSection?.(sec.id, {}, { [key]: { ...current, ...patch } });
  };

  const resolveTextStyle = (
    base: React.CSSProperties,
    override?: PortalTextStyleOverride
  ): React.CSSProperties => {
    if (!override) return base;
    return {
      ...base,
      fontFamily: override.fontFamily || base.fontFamily,
      fontSize: override.fontSizePx ? `${override.fontSizePx}px` : base.fontSize,
      fontWeight: override.fontWeight || base.fontWeight,
      fontStyle: override.italic ? 'italic' : 'normal',
      textDecoration: override.underline ? 'underline' : undefined,
      color: override.color || base.color,
      backgroundColor: override.highlightColor || undefined,
      padding: override.highlightColor ? '2px 6px' : undefined,
      borderRadius: override.highlightColor ? '6px' : undefined,
      textAlign: override.align
        ? (override.align.toLowerCase() as 'left' | 'center' | 'right')
        : base.textAlign,
    };
  };

  // STRICT TEXT-FORMATTING-ONLY FLOATING TOOLBAR (zero Insert Block, zero Open Theme Settings)
  const renderFloatingTextToolbar = (
    sec: PortalWebsiteSection,
    field: 'title' | 'subtitle' | 'body',
    defaultSizePx: number
  ) => {
    if (!editable || editingText?.sectionId !== sec.id || editingText?.field !== field) {
      return null;
    }
    const key =
      field === 'title' ? 'titleStyle' : field === 'subtitle' ? 'subtitleStyle' : 'bodyStyle';
    const st = sec.config?.[key] || {};
    const curSize = st.fontSizePx || defaultSizePx;

    return (
      <div
        onMouseDown={e => e.stopPropagation()}
        onClick={e => e.stopPropagation()}
        className="mb-2 inline-flex flex-wrap items-center gap-1 px-2.5 py-1.5 rounded-2xl bg-white text-velaza-900 shadow-2xl border border-velaza-200 text-[11px] z-40 animate-fade-in"
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setFontMenuOpen(prev => !prev)}
            className="h-7 px-2.5 rounded-lg bg-velaza-50 hover:bg-velaza-100 text-velaza-900 border border-velaza-200 text-[11px] font-medium inline-flex items-center gap-1.5 max-w-[144px]"
            title="Font family"
          >
            <span className="truncate">
              {WEBSITE_FONT_OPTIONS.find(f => f.value === st.fontFamily)?.label || 'Theme Font'}
            </span>
            <ChevronDown className="w-3 h-3 text-velaza-500 shrink-0" />
          </button>
          {fontMenuOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-48 max-h-56 overflow-y-auto rounded-xl bg-white border border-velaza-200 shadow-xl py-1 z-50">
              <button
                type="button"
                onClick={() => {
                  applyTextStyleOverride(sec, field, { fontFamily: undefined });
                  setFontMenuOpen(false);
                }}
                className={`w-full px-3 py-1.5 text-left text-[11px] hover:bg-velaza-50 ${
                  !st.fontFamily ? 'font-bold text-velaza-900 bg-velaza-50' : 'text-velaza-700'
                }`}
              >
                Theme Default Font
              </button>
              {WEBSITE_FONT_OPTIONS.map(f => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => {
                    applyTextStyleOverride(sec, field, { fontFamily: f.value });
                    setFontMenuOpen(false);
                  }}
                  style={{ fontFamily: f.fontFamily }}
                  className={`w-full px-3 py-1.5 text-left text-[12px] hover:bg-velaza-50 ${
                    st.fontFamily === f.value ? 'font-bold text-velaza-900 bg-velaza-50' : 'text-velaza-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center rounded-lg bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700">
          <button
            type="button"
            onClick={() => applyTextStyleOverride(sec, field, { fontSizePx: Math.max(12, curSize - 2) })}
            className="px-1.5 h-7 hover:bg-velaza-100 dark:hover:bg-neutral-700 rounded-l-lg font-bold"
            title="Decrease size"
          >
            −
          </button>
          <span className="px-1.5 tabular-nums text-[10px] font-semibold">{curSize}px</span>
          <button
            type="button"
            onClick={() => applyTextStyleOverride(sec, field, { fontSizePx: Math.min(84, curSize + 2) })}
            className="px-1.5 h-7 hover:bg-velaza-100 dark:hover:bg-neutral-700 rounded-r-lg font-bold"
            title="Increase size"
          >
            +
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            applyTextStyleOverride(sec, field, {
              fontWeight: st.fontWeight === '700' ? '400' : '700',
            })
          }
          className={`h-7 w-7 rounded-lg flex items-center justify-center ${
            st.fontWeight === '700'
              ? 'bg-velaza-800 text-white dark:bg-white dark:text-neutral-900'
              : 'hover:bg-velaza-100 dark:hover:bg-neutral-800'
          }`}
          title="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyTextStyleOverride(sec, field, { italic: !st.italic })}
          className={`h-7 w-7 rounded-lg flex items-center justify-center ${
            st.italic
              ? 'bg-velaza-800 text-white dark:bg-white dark:text-neutral-900'
              : 'hover:bg-velaza-100 dark:hover:bg-neutral-800'
          }`}
          title="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyTextStyleOverride(sec, field, { underline: !st.underline })}
          className={`h-7 w-7 rounded-lg flex items-center justify-center ${
            st.underline
              ? 'bg-velaza-800 text-white dark:bg-white dark:text-neutral-900'
              : 'hover:bg-velaza-100 dark:hover:bg-neutral-800'
          }`}
          title="Underline"
        >
          <Underline className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-0.5 pl-1 border-l border-velaza-200 dark:border-neutral-700">
          {([
            { id: 'LEFT', icon: AlignLeft },
            { id: 'CENTER', icon: AlignCenter },
            { id: 'RIGHT', icon: AlignRight },
          ] as const).map(al => {
            const Icon = al.icon;
            return (
              <button
                key={al.id}
                type="button"
                onClick={() => applyTextStyleOverride(sec, field, { align: al.id })}
                className={`h-7 w-7 rounded-lg flex items-center justify-center ${
                  st.align === al.id
                    ? 'bg-velaza-800 text-white dark:bg-white dark:text-neutral-900'
                    : 'hover:bg-velaza-100 dark:hover:bg-neutral-800'
                }`}
                title={`Align ${al.id.toLowerCase()}`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 pl-1 border-l border-velaza-200 dark:border-neutral-700">
          {themeTokens.palette.slice(0, 4).map((hex, i) => (
            <button
              key={i}
              type="button"
              onClick={() => applyTextStyleOverride(sec, field, { color: hex })}
              className="w-4 h-4 rounded-full border border-black/20 hover:scale-110 transition-transform"
              style={{ backgroundColor: hex }}
              title={`Theme color ${hex}`}
            />
          ))}
          <input
            type="color"
            value={st.color || inkColor}
            onChange={e => applyTextStyleOverride(sec, field, { color: e.target.value })}
            className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
            title="Custom text color"
          />
          <button
            type="button"
            onClick={() =>
              applyTextStyleOverride(sec, field, {
                highlightColor: st.highlightColor ? undefined : `${accentColor}26`,
              })
            }
            className={`px-1.5 h-7 rounded-lg text-[10px] font-semibold ${
              st.highlightColor
                ? 'bg-amber-400 text-slate-900'
                : 'hover:bg-velaza-100 dark:hover:bg-neutral-800'
            }`}
            title="Toggle text highlight"
          >
            Hi
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (document.activeElement instanceof HTMLElement && document.activeElement.isContentEditable) {
              document.activeElement.blur();
            }
            setEditingText(null);
            onActiveTextFieldChange?.(null);
          }}
          className="h-7 w-7 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 flex items-center justify-center ml-0.5"
          title="Save & close formatting bar"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  const handleDropAt = (e: React.DragEvent, insertIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    clearAllDragIndicators();
    const sectionPresetRaw = e.dataTransfer.getData('application/x-cfb-section-preset');
    if (sectionPresetRaw) {
      try {
        const parsed = JSON.parse(sectionPresetRaw) as {
          blockType: PortalBlockType;
          patch?: Partial<NonNullable<PortalWebsiteSection['config']>>;
        };
        if (parsed?.blockType) {
          if (onDropSectionWithPreset) {
            onDropSectionWithPreset(parsed.blockType, insertIndex, parsed.patch);
          } else {
            onDropNewSection?.(parsed.blockType, insertIndex);
          }
          return;
        }
      } catch {}
    }
    const presetRaw = e.dataTransfer.getData('application/x-cfb-preset-section');
    if (presetRaw) {
      try {
        const sec = JSON.parse(presetRaw) as PortalWebsiteSection;
        if (sec && sec.type) {
          onDropPresetSection?.(sec, insertIndex);
          return;
        }
      } catch {}
    }
    const raw = e.dataTransfer.getData('application/x-church-wb') || e.dataTransfer.getData('text/plain');
    if (!raw) return;
    try {
      const payload = JSON.parse(raw);
      if (payload.kind === 'NEW_SECTION' && payload.tileType) {
        onDropNewSection?.(payload.tileType as PortalBlockType, insertIndex);
      } else if (payload.kind === 'MOVE_SECTION' && payload.sectionId) {
        onReorderSection?.(payload.sectionId, insertIndex);
      }
    } catch {}
  };

  const flashVisitorMsg = (msg: string) => {
    setVisitorFeedback(msg);
    setTimeout(() => setVisitorFeedback(prev => (prev === msg ? null : prev)), 2800);
  };

  useEffect(() => {
    if (!standalonePublicSite) return;
    if (churchName) {
      document.title = `${churchName} — Official Website`;
    }
  }, [standalonePublicSite, churchName]);

  const enabledPages = normalized.enabledWebsitePages || normalized.enabledAppTabs;
  const visibleNavPages = useMemo(
    () =>
      (Object.keys(PAGE_TITLES) as WebsitePageKey[]).filter(
        k => (k === 'contact' ? enabledPages.contact !== false : Boolean(enabledPages[k]))
      ),
    [enabledPages]
  );

  const leaders = useMemo(() => {
    const titled = members.filter(m => {
      const resolved = getMemberResolvedTitles(m);
      return resolved.allTitles.length > 0 || Boolean(m.churchTitle);
    });
    if (titled.length > 0) return titled.slice(0, 6);
    return members.slice(0, 3);
  }, [members]);

  const getButtonStyle = (
    type:
      | 'PRIMARY'
      | 'SECONDARY'
      | 'OUTLINE'
      | 'LIQUID_GLASS'
      | 'M3_ELEVATED'
      | 'SOFT_TONAL' = 'PRIMARY',
    size: 'SM' | 'MD' | 'LG' = 'MD',
    shape: 'DEFAULT' | 'PILL' | 'SQUARE' = 'DEFAULT'
  ): React.CSSProperties => {
    const padScale = size === 'SM' ? 0.75 : size === 'LG' ? 1.25 : 1;
    const radius =
      shape === 'PILL' ? 999 : shape === 'SQUARE' ? 2 : themeTokens.buttonRadiusPx;
    const baseTypo: React.CSSProperties = {
      fontFamily: themeTokens.buttonFont,
      fontSize: `${Math.round(themeTokens.buttonFontSizePx * (size === 'SM' ? 0.9 : size === 'LG' ? 1.08 : 1))}px`,
      padding: `${Math.round(themeTokens.buttonPaddingY * padScale)}px ${Math.round(themeTokens.buttonPaddingX * padScale)}px`,
      borderRadius: `${radius}px`,
      fontWeight: 600,
    };

    if (type === 'LIQUID_GLASS') {
      return {
        ...baseTypo,
        backgroundColor: 'rgba(255, 255, 255, 0.22)',
        color: '#FFFFFF',
        border: '1.5px solid rgba(255, 255, 255, 0.48)',
        backdropFilter: 'blur(16px) saturate(160%)',
        WebkitBackdropFilter: 'blur(16px) saturate(160%)',
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255,255,255,0.45)',
      };
    }

    if (type === 'M3_ELEVATED') {
      return {
        ...baseTypo,
        backgroundColor: '#FFFFFF',
        color: primaryColor,
        border: `1px solid ${primaryColor}22`,
        boxShadow: '0 6px 18px rgba(15, 23, 42, 0.14), 0 1px 3px rgba(15, 23, 42, 0.08)',
      };
    }

    if (type === 'SOFT_TONAL') {
      return {
        ...baseTypo,
        backgroundColor: `${accentColor}1E`,
        color: accentColor,
        border: `1.5px solid ${accentColor}30`,
      };
    }

    const mode =
      type === 'PRIMARY'
        ? themeTokens.buttonPrimaryStyle
        : type === 'SECONDARY'
        ? themeTokens.buttonSecondaryStyle
        : 'OUTLINE';
    const bg =
      type === 'OUTLINE' || mode === 'OUTLINE'
        ? 'transparent'
        : mode === 'SOFT'
        ? `${accentColor}1A`
        : type === 'SECONDARY'
        ? primaryColor
        : accentColor;
    const fg =
      type === 'OUTLINE' || mode === 'OUTLINE'
        ? accentColor
        : mode === 'SOFT'
        ? accentColor
        : '#FFFFFF';
    const border =
      type === 'OUTLINE' || mode === 'OUTLINE' ? `1.5px solid ${accentColor}` : '1.5px solid transparent';

    return {
      ...baseTypo,
      backgroundColor: bg,
      color: fg,
      border,
    };
  };

  const navigateTarget = (target?: string) => {
    if (!target) return;
    if ((Object.keys(PAGE_TITLES) as string[]).includes(target)) {
      onSelectPage(target as WebsitePageKey);
      canvasTopRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (target.startsWith('#')) {
      const el = document.getElementById(target.slice(1));
      el?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (/^https?:\/\//i.test(target) && !editable) {
      window.location.href = target;
    }
  };

  const headerIsDark = isDarkHex(headerConfig.background);
  const footerIsDark = isDarkHex(footerConfig.background);
  const isFooterHiddenOnCurrentPage = (footerConfig.hiddenOnPages || []).includes(activePage);

  // Helper to resolve Odoo animation class from animTrigger/animEffect/animFrom
  const getOdooAnimClass = (
    animTrigger?: 'NONE' | 'ON_APPEAR' | 'ON_SCROLL',
    animEffect?: 'FADE' | 'SLIDE' | 'ZOOM' | 'ZOOM_OUT' | 'BOUNCE',
    animFrom?: 'IN_PLACE' | 'FROM_TOP' | 'FROM_BOTTOM' | 'FROM_LEFT' | 'FROM_RIGHT',
    fallback?: string
  ): string => {
    if (animTrigger && animTrigger !== 'NONE') {
      if (animEffect === 'ZOOM' || animEffect === 'ZOOM_OUT') return 'wb-reveal-zoom-soft';
      if (animEffect === 'SLIDE') {
        if (animFrom === 'FROM_LEFT' || animFrom === 'FROM_RIGHT') return 'wb-reveal-slide-left';
        return 'wb-reveal-fade-up';
      }
      if (animEffect === 'BOUNCE') return 'wb-reveal-fade-up';
      return 'wb-reveal-fade-in';
    }
    return fallback || '';
  };

  // Render an inner block with 4-side resize handles, Google Sites-style side-by-side drop snapping,
  // unified floating action bar, and full inline editability (incl. FAQ, Cards, Maps, Socials)
  const renderInnerBlock = (sectionId: string, block: PortalInnerBlock, inRowGroup = false) => {
    if (!editable) {
      if (isMobileViewport && block.hideMobile) return null;
      if (!isMobileViewport && block.hideDesktop) return null;
    }

    const isSelected =
      editable &&
      selectedTarget?.kind === 'SECTION' &&
      selectedTarget.sectionId === sectionId &&
      selectedTarget.innerId === block.id;

    const effWidth = inRowGroup
      ? 100
      : isMobileViewport
      ? block.mobileWidthPct || block.widthPct || 100
      : block.widthPct || 100;
    const effOffX = isMobileViewport ? block.mobileOffsetX || 0 : block.offsetX || 0;
    const effOffY = isMobileViewport ? block.mobileOffsetY || 0 : block.offsetY || 0;
    const alignMarginClass =
      block.align === 'CENTER'
        ? 'mx-auto'
        : block.align === 'RIGHT'
        ? 'ml-auto'
        : 'mr-auto';

    const innerAnimClass = getOdooAnimClass(
      block.animTrigger,
      block.animEffect,
      block.animFrom,
      block.animation === 'FADE_UP'
        ? 'wb-reveal-fade-up'
        : block.animation === 'ZOOM_SOFT'
        ? 'wb-reveal-zoom-soft'
        : block.animation === 'SLIDE_LEFT'
        ? 'wb-reveal-slide-left'
        : ''
    );

    const dropHintHere =
      innerDropHint?.sectionId === sectionId && innerDropHint.targetInnerId === block.id
        ? innerDropHint.placement
        : null;

    const handleInnerDragOver = (e: React.DragEvent<HTMLDivElement>) => {
      if (!editable) return;
      const types = Array.from(e.dataTransfer.types || []);
      if (!types.includes('application/x-church-inner') && !types.includes('application/x-church-wb')) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
      let placement: 'LEFT' | 'RIGHT' | 'BEFORE' | 'AFTER' = 'AFTER';
      if (relX < 0.22) placement = 'LEFT';
      else if (relX > 0.78) placement = 'RIGHT';
      else if (relY < 0.5) placement = 'BEFORE';
      else placement = 'AFTER';
      setInnerDropHint({ sectionId, targetInnerId: block.id, placement });
    };

    const handleInnerDrop = (e: React.DragEvent<HTMLDivElement>) => {
      if (!editable) return;
      const rawInner = e.dataTransfer.getData('application/x-church-inner');
      if (rawInner) {
        e.preventDefault();
        e.stopPropagation();
        try {
          const parsed = JSON.parse(rawInner);
          if (parsed.sectionId === sectionId && parsed.innerId && parsed.innerId !== block.id) {
            onReorderInnerBlock?.(
              sectionId,
              parsed.innerId,
              block.id,
              dropHintHere || 'AFTER'
            );
          }
        } catch {}
        setInnerDropHint(null);
      }
    };

    return (
      <div
        key={`${block.id}-${block.animReplayKey || 0}`}
        onClick={e => {
          if (!editable) return;
          e.stopPropagation();
          onSelectTarget?.({ kind: 'SECTION', sectionId, innerId: block.id });
        }}
        onDragOver={handleInnerDragOver}
        onDragLeave={() => {
          if (innerDropHint?.targetInnerId === block.id) setInnerDropHint(null);
        }}
        onDrop={handleInnerDrop}
        style={{
          width: `${effWidth}%`,
          minHeight: block.heightPx ? `${block.heightPx}px` : undefined,
          zIndex: block.zIndex ?? 1,
          backgroundColor: block.backgroundColor || undefined,
          color: block.textColor || undefined,
          transform: effOffX || effOffY ? `translate(${effOffX}px, ${effOffY}px)` : undefined,
        }}
        className={`relative group/inner rounded-xl transition-all ${innerAnimClass} ${alignMarginClass} ${
          editable
            ? isSelected
              ? 'ring-2 ring-teal-500 p-2 bg-teal-500/[0.03]'
              : 'hover:ring-1 hover:ring-teal-400/60 p-1'
            : ''
        } ${
          editable && ((isMobileViewport && block.hideMobile) || (!isMobileViewport && block.hideDesktop))
            ? 'opacity-40'
            : ''
        }`}
      >
        {/* Optional Animated Shape & 3D Backdrop for this Inner Element (clipped inside unless allowOverflow is on) */}
        {block.shapePresetId && block.shapePresetId !== 'NONE' && (
          <div
            className={`pointer-events-none absolute inset-0 rounded-xl z-0 ${
              block.shapeAllowOverflow ? 'overflow-visible' : 'overflow-hidden'
            }`}
          >
            <AnimatedShapeBackdrop
              presetId={block.shapePresetId}
              color={block.shapeColor || primaryColor}
              secondaryColor={block.shapeSecondaryColor || accentColor}
              opacity={block.shapeOpacity ?? 0.55}
              scale={
                block.shapeScale !== undefined
                  ? block.shapeScale <= 3
                    ? Math.round(block.shapeScale * 100)
                    : block.shapeScale
                  : 100
              }
              speed={block.shapeMotionSpeed || 'CALM'}
              paused={Boolean(block.shapePaused)}
            />
          </div>
        )}

        {/* Google Sites-style visual drop zone indicators (Left / Right side-by-side & Top / Bottom stack) */}
        {dropHintHere === 'LEFT' && (
          <div className="pointer-events-none absolute inset-y-0 -left-2 w-1.5 rounded-full bg-sky-500 shadow-[0_0_12px_rgba(14,165,233,0.8)] z-40" />
        )}
        {dropHintHere === 'RIGHT' && (
          <div className="pointer-events-none absolute inset-y-0 -right-2 w-1.5 rounded-full bg-sky-500 shadow-[0_0_12px_rgba(14,165,233,0.8)] z-40" />
        )}
        {dropHintHere === 'BEFORE' && (
          <div className="pointer-events-none absolute inset-x-0 -top-2 h-1.5 rounded-full bg-sky-500 shadow-[0_0_12px_rgba(14,165,233,0.8)] z-40" />
        )}
        {dropHintHere === 'AFTER' && (
          <div className="pointer-events-none absolute inset-x-0 -bottom-2 h-1.5 rounded-full bg-sky-500 shadow-[0_0_12px_rgba(14,165,233,0.8)] z-40" />
        )}

        {/* Unified Floating Action Bar for Inner Element */}
        {editable && (
          <div
            onClick={e => e.stopPropagation()}
            className={`absolute -top-9 right-1 z-30 items-center gap-0.5 rounded-xl bg-velaza-900 text-white px-1.5 py-1 shadow-xl border border-white/15 text-[10px] ${
              isSelected ? 'flex' : 'hidden group-hover/inner:flex'
            }`}
          >
            <span
              draggable={block.snapToGrid !== false}
              onPointerDown={e => {
                if (block.snapToGrid === false) {
                  startFreeOffsetDrag(e, effOffX, effOffY, false, (nx, ny) =>
                    onUpdateInnerBlock?.(
                      sectionId,
                      block.id,
                      isMobileViewport
                        ? { mobileOffsetX: nx, mobileOffsetY: ny }
                        : { offsetX: nx, offsetY: ny }
                    )
                  );
                }
              }}
              onDragStart={e => {
                if (block.snapToGrid === false) {
                  e.preventDefault();
                  return;
                }
                e.stopPropagation();
                setActiveGridGuide(true);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData(
                  'application/x-church-inner',
                  JSON.stringify({ sectionId, innerId: block.id })
                );
              }}
              onDragEnd={() => {
                setActiveGridGuide(false);
                setInnerDropHint(null);
              }}
              className="p-1 rounded hover:bg-white/15 cursor-grab active:cursor-grabbing text-white/80"
              title={
                block.snapToGrid === false
                  ? 'Drag freely anywhere on canvas'
                  : 'Drag to reorder or drop left/right beside another element'
              }
            >
              <GripVertical className="w-3 h-3" />
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateInnerBlock?.(sectionId, block.id, {
                  align: block.align === 'RIGHT' ? 'CENTER' : 'LEFT',
                  widthPct: (block.widthPct || 100) === 100 ? 75 : block.widthPct,
                })
              }
              className="p-1 rounded hover:bg-white/15"
              title="Align / Move Left"
            >
              <ArrowLeft className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateInnerBlock?.(sectionId, block.id, {
                  align: block.align === 'LEFT' || !block.align ? 'CENTER' : 'RIGHT',
                  widthPct: (block.widthPct || 100) === 100 ? 75 : block.widthPct,
                })
              }
              className="p-1 rounded hover:bg-white/15"
              title="Align / Move Right"
            >
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onPointerDown={e =>
                startFreeOffsetDrag(
                  e,
                  effOffX,
                  effOffY,
                  block.snapToGrid !== false,
                  (nx, ny) =>
                    onUpdateInnerBlock?.(
                      sectionId,
                      block.id,
                      isMobileViewport
                        ? { mobileOffsetX: nx, mobileOffsetY: ny }
                        : { offsetX: nx, offsetY: ny }
                    )
                )
              }
              className="p-1 rounded hover:bg-white/15 cursor-move"
              title="Drag freely anywhere"
            >
              <Move className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateInnerBlock?.(sectionId, block.id, { zIndex: (block.zIndex ?? 1) + 1 })
              }
              className="p-1 rounded hover:bg-white/15"
              title="Bring Forward"
            >
              <BringToFront className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateInnerBlock?.(sectionId, block.id, {
                  zIndex: Math.max(0, (block.zIndex ?? 1) - 1),
                })
              }
              className="p-1 rounded hover:bg-white/15"
              title="Send Back"
            >
              <SendToBack className="w-3 h-3" />
            </button>
            {onDuplicateInnerBlock && (
              <button
                type="button"
                onClick={() => onDuplicateInnerBlock(sectionId, block.id)}
                className="p-1 rounded hover:bg-white/15"
                title="Duplicate element"
              >
                <Copy className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onDeleteInnerBlock?.(sectionId, block.id)}
              className="p-1 rounded hover:bg-rose-500/30 text-rose-300"
              title="Delete element"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* 4-Side Interactive Resize Handles when selected (Right, Left, Bottom, Top) */}
        {isSelected && (
          <>
            <div
              onPointerDown={e =>
                startWidthResize(
                  e,
                  effWidth,
                  block.snapToGrid !== false,
                  (e.currentTarget.parentElement?.parentElement as HTMLElement) || null,
                  nextPct =>
                    onUpdateInnerBlock?.(
                      sectionId,
                      block.id,
                      isMobileViewport ? { mobileWidthPct: nextPct } : { widthPct: nextPct }
                    ),
                  1,
                  effOffX
                )
              }
              title="Drag right edge to resize width"
              className="absolute top-1/2 -right-2 -translate-y-1/2 w-3 h-8 rounded-full bg-teal-500 hover:bg-teal-400 border-2 border-white shadow-md cursor-ew-resize z-30"
            />
            <div
              onPointerDown={e =>
                startWidthResize(
                  e,
                  effWidth,
                  block.snapToGrid !== false,
                  (e.currentTarget.parentElement?.parentElement as HTMLElement) || null,
                  (nextPct, nextOffsetX) =>
                    onUpdateInnerBlock?.(
                      sectionId,
                      block.id,
                      isMobileViewport
                        ? {
                            mobileWidthPct: nextPct,
                            ...(nextOffsetX !== undefined ? { mobileOffsetX: nextOffsetX } : {}),
                          }
                        : {
                            widthPct: nextPct,
                            ...(nextOffsetX !== undefined ? { offsetX: nextOffsetX } : {}),
                          }
                    ),
                  -1,
                  effOffX
                )
              }
              title="Drag left edge to resize width"
              className="absolute top-1/2 -left-2 -translate-y-1/2 w-3 h-8 rounded-full bg-teal-500 hover:bg-teal-400 border-2 border-white shadow-md cursor-ew-resize z-30"
            />
            <div
              onPointerDown={e =>
                startHeightResize(
                  e,
                  block.heightPx || (e.currentTarget.parentElement?.getBoundingClientRect().height ?? 180),
                  block.snapToGrid !== false,
                  nextPx => onUpdateInnerBlock?.(sectionId, block.id, { heightPx: nextPx }),
                  1,
                  effOffY
                )
              }
              title="Drag bottom edge to resize height"
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-3 w-8 rounded-full bg-teal-500 hover:bg-teal-400 border-2 border-white shadow-md cursor-ns-resize z-30"
            />
            <div
              onPointerDown={e =>
                startHeightResize(
                  e,
                  block.heightPx || (e.currentTarget.parentElement?.getBoundingClientRect().height ?? 180),
                  block.snapToGrid !== false,
                  (nextPx, nextOffsetY) =>
                    onUpdateInnerBlock?.(sectionId, block.id, {
                      heightPx: nextPx,
                      ...(nextOffsetY !== undefined
                        ? isMobileViewport
                          ? { mobileOffsetY: nextOffsetY }
                          : { offsetY: nextOffsetY }
                        : {}),
                    }),
                  -1,
                  effOffY
                )
              }
              title="Drag top edge to resize height"
              className="absolute -top-2 left-1/2 -translate-x-1/2 h-3 w-8 rounded-full bg-teal-500 hover:bg-teal-400 border-2 border-white shadow-md cursor-ns-resize z-30"
            />
          </>
        )}

        {block.type === 'TEXT' && (
          <p
            contentEditable={editable}
            suppressContentEditableWarning
            onBlur={e =>
              editable &&
              onUpdateInnerBlock?.(sectionId, block.id, {
                text: e.currentTarget.textContent || '',
              })
            }
            className="outline-none"
            style={{
              fontFamily: themeTokens.bodyFont,
              fontSize: `${themeTokens.bodySizePx}px`,
              lineHeight: themeTokens.bodyLineHeight,
              textAlign: block.align ? (block.align.toLowerCase() as 'left' | 'center' | 'right') : undefined,
            }}
          >
            {block.text}
          </p>
        )}

        {block.type === 'BUTTON' && (
          <div
            className={`flex ${
              block.align === 'CENTER'
                ? 'justify-center'
                : block.align === 'RIGHT'
                ? 'justify-end'
                : 'justify-start'
            }`}
          >
            <button
              type="button"
              onClick={() => !editable && navigateTarget(block.buttonUrl)}
              style={{
                ...getButtonStyle(block.buttonType, block.buttonSize, block.buttonShape),
                ...(block.buttonBgColor ? { backgroundColor: block.buttonBgColor, borderColor: block.buttonBgColor } : {}),
                ...(block.buttonTextColor ? { color: block.buttonTextColor } : {}),
              }}
              className="inline-flex items-center gap-2 transition-transform hover:-translate-y-0.5"
            >
              <span
                contentEditable={editable}
                suppressContentEditableWarning
                onBlur={e =>
                  editable &&
                  onUpdateInnerBlock?.(sectionId, block.id, {
                    buttonLabel: e.currentTarget.textContent || 'Button',
                  })
                }
                className="outline-none"
              >
                {block.buttonLabel || 'Learn More'}
              </span>
            </button>
          </div>
        )}

        {block.type === 'SEPARATOR' && (
          <hr className="border-t border-slate-200/90 my-3" />
        )}

        {block.type === 'IMAGE' && (
          <div
            className={`rounded-xl overflow-hidden ${
              block.transparentBg !== false ? 'bg-transparent' : 'border border-slate-200/80 bg-slate-100'
            }`}
            style={{ height: block.heightPx ? `${block.heightPx}px` : undefined }}
          >
            {block.imageUrl ? (
              <img
                src={block.imageUrl}
                alt={block.title || 'Church image'}
                onClick={e => {
                  if (editable) return;
                  e.stopPropagation();
                  setLightboxImage({ url: block.imageUrl!, alt: block.title });
                }}
                className={`${
                  block.heightPx
                    ? 'w-full h-full object-cover'
                    : block.imageFit === 'ORIGINAL'
                    ? 'w-auto h-auto max-w-full mx-auto'
                    : block.imageFit === 'CONTAIN'
                    ? 'w-full max-h-[420px] object-contain'
                    : 'w-full max-h-80 object-cover'
                } ${editable ? 'cursor-pointer' : 'cursor-zoom-in'} transition-transform duration-300 hover:scale-[1.02]`}
              />
            ) : (
              <div className="h-44 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs border border-dashed border-slate-300 rounded-xl">
                <ImageIcon className="w-6 h-6" />
                <span>{editable ? 'Select to upload or paste an image URL' : block.title || 'Image'}</span>
              </div>
            )}
          </div>
        )}

        {block.type === 'VIDEO' && (
          <div
            className="rounded-xl overflow-hidden bg-slate-900"
            style={{
              height: block.heightPx ? `${block.heightPx}px` : undefined,
              aspectRatio: block.heightPx ? undefined : '16 / 9',
            }}
          >
            {extractYouTubeEmbedUrl(block.videoUrl) ? (
              <iframe
                src={extractYouTubeEmbedUrl(block.videoUrl)!}
                title={block.title || 'Video'}
                className="w-full h-full border-0"
                allowFullScreen
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs gap-2 p-6">
                <Video className="w-5 h-5" />
                <span>Add a YouTube or video URL in Style panel</span>
              </div>
            )}
          </div>
        )}

        {/* FULLY EDITABLE FAQ ACCORDION INNER BLOCK */}
        {block.type === 'ACCORDION' && (
          <div className="rounded-xl border border-slate-200/80 bg-white/95 text-slate-900 overflow-hidden shadow-xs">
            {(block.title || editable) && (
              <div className="px-4 py-2.5 border-b border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-2">
                <div
                  contentEditable={editable}
                  suppressContentEditableWarning
                  onClick={e => editable && e.stopPropagation()}
                  onBlur={e =>
                    editable &&
                    onUpdateInnerBlock?.(sectionId, block.id, {
                      title: e.currentTarget.textContent || 'Frequently Asked Questions',
                    })
                  }
                  className="text-sm font-bold outline-none"
                  style={{ fontFamily: themeTokens.headingFont }}
                >
                  {block.title || 'Frequently Asked Questions'}
                </div>
                {editable && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      const nextId = `faq-${Date.now()}`;
                      const nextItems = [
                        ...(block.items || []),
                        {
                          id: nextId,
                          title: 'New Question',
                          detail: 'Click here to write your answer.',
                        },
                      ];
                      onUpdateInnerBlock?.(sectionId, block.id, { items: nextItems });
                      setOpenAccordionIds(prev => ({ ...prev, [nextId]: true }));
                    }}
                    className="px-2 py-1 rounded-lg bg-teal-600 text-white text-[10px] font-bold inline-flex items-center gap-1 hover:bg-teal-700"
                  >
                    <Plus className="w-3 h-3" /> Add Q&A
                  </button>
                )}
              </div>
            )}
            <div className="divide-y divide-slate-200/80">
              {(block.items || []).map(item => {
                const open = editable ? openAccordionIds[item.id] ?? true : Boolean(openAccordionIds[item.id]);
                return (
                  <div key={item.id}>
                    <div className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left text-sm font-semibold text-slate-900">
                      <span
                        contentEditable={editable}
                        suppressContentEditableWarning
                        onClick={e => {
                          if (editable) e.stopPropagation();
                          else setOpenAccordionIds(prev => ({ ...prev, [item.id]: !open }));
                        }}
                        onBlur={e => {
                          if (!editable) return;
                          const nextItems = (block.items || []).map(it =>
                            it.id === item.id
                              ? { ...it, title: e.currentTarget.textContent || it.title }
                              : it
                          );
                          onUpdateInnerBlock?.(sectionId, block.id, { items: nextItems });
                        }}
                        className="flex-1 outline-none cursor-text"
                      >
                        {item.title}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {editable && (block.items || []).length > 1 && (
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              onUpdateInnerBlock?.(sectionId, block.id, {
                                items: (block.items || []).filter(it => it.id !== item.id),
                              });
                            }}
                            className="p-1 rounded text-rose-500 hover:bg-rose-50"
                            title="Delete question"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setOpenAccordionIds(prev => ({ ...prev, [item.id]: !open }));
                          }}
                          className="p-1 rounded hover:bg-slate-100"
                        >
                          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    {open && (
                      <div
                        contentEditable={editable}
                        suppressContentEditableWarning
                        onClick={e => editable && e.stopPropagation()}
                        onBlur={e => {
                          if (!editable) return;
                          const nextItems = (block.items || []).map(it =>
                            it.id === item.id
                              ? { ...it, detail: e.currentTarget.textContent || '' }
                              : it
                          );
                          onUpdateInnerBlock?.(sectionId, block.id, { items: nextItems });
                        }}
                        className="px-4 pb-3.5 text-sm text-slate-600 outline-none leading-relaxed"
                      >
                        {item.detail}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {block.type === 'ALERT' && (
          <div
            className="rounded-xl px-4 py-3.5 border text-sm"
            style={{
              backgroundColor:
                block.alertTone === 'SUCCESS'
                  ? '#ECFDF5'
                  : block.alertTone === 'WARM'
                  ? '#FFFBEB'
                  : softSurface,
              borderColor: `${accentColor}35`,
              color: inkColor,
            }}
          >
            <div
              contentEditable={editable}
              suppressContentEditableWarning
              onClick={e => editable && e.stopPropagation()}
              onBlur={e =>
                editable &&
                onUpdateInnerBlock?.(sectionId, block.id, { title: e.currentTarget.textContent || '' })
              }
              className="font-semibold outline-none"
            >
              {block.title || 'Announcement'}
            </div>
            <div
              contentEditable={editable}
              suppressContentEditableWarning
              onClick={e => editable && e.stopPropagation()}
              onBlur={e =>
                editable &&
                onUpdateInnerBlock?.(sectionId, block.id, { text: e.currentTarget.textContent || '' })
              }
              className="opacity-85 mt-0.5 outline-none"
            >
              {block.text}
            </div>
          </div>
        )}

        {block.type === 'ICON_LIST' && (
          <div className="space-y-2.5">
            {(block.items || []).map(item => (
              <div key={item.id} className="flex items-start gap-2.5">
                <span
                  className="mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  <Check className="w-3 h-3" />
                </span>
                <div className="flex-1 min-w-0">
                  <div
                    contentEditable={editable}
                    suppressContentEditableWarning
                    onClick={e => editable && e.stopPropagation()}
                    onBlur={e => {
                      if (!editable) return;
                      onUpdateInnerBlock?.(sectionId, block.id, {
                        items: (block.items || []).map(it =>
                          it.id === item.id ? { ...it, title: e.currentTarget.textContent || '' } : it
                        ),
                      });
                    }}
                    className="text-sm font-semibold outline-none"
                  >
                    {item.title}
                  </div>
                  <div
                    contentEditable={editable}
                    suppressContentEditableWarning
                    onClick={e => editable && e.stopPropagation()}
                    onBlur={e => {
                      if (!editable) return;
                      onUpdateInnerBlock?.(sectionId, block.id, {
                        items: (block.items || []).map(it =>
                          it.id === item.id ? { ...it, detail: e.currentTarget.textContent || '' } : it
                        ),
                      });
                    }}
                    className="text-xs opacity-75 outline-none"
                  >
                    {item.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {block.type === 'CARD' && (
          <div
            className="rounded-2xl border border-slate-200/80 p-5 bg-white text-slate-900 space-y-2"
            style={{
              boxShadow: getShadowCss('SMALL', themeTokens),
              minHeight: block.heightPx ? `${block.heightPx}px` : undefined,
            }}
          >
            <h4
              contentEditable={editable}
              suppressContentEditableWarning
              onClick={e => editable && e.stopPropagation()}
              onBlur={e =>
                editable &&
                onUpdateInnerBlock?.(sectionId, block.id, { title: e.currentTarget.textContent || '' })
              }
              className="text-base font-bold outline-none"
              style={{ fontFamily: themeTokens.headingFont }}
            >
              {block.title || 'Featured Card'}
            </h4>
            <p
              contentEditable={editable}
              suppressContentEditableWarning
              onClick={e => editable && e.stopPropagation()}
              onBlur={e =>
                editable &&
                onUpdateInnerBlock?.(sectionId, block.id, { text: e.currentTarget.textContent || '' })
              }
              className="text-sm opacity-80 outline-none"
            >
              {block.text}
            </p>
            {block.buttonLabel && (
              <button
                type="button"
                onClick={() => !editable && navigateTarget(block.buttonUrl)}
                style={getButtonStyle('PRIMARY', 'SM')}
                className="mt-1"
              >
                {block.buttonLabel}
              </button>
            )}
          </div>
        )}

        {block.type === 'BLOCKQUOTE' && (
          <blockquote
            className="rounded-2xl p-5 border border-slate-200/80 text-slate-900"
            style={{ backgroundColor: softSurface }}
          >
            <p
              contentEditable={editable}
              suppressContentEditableWarning
              onClick={e => editable && e.stopPropagation()}
              onBlur={e =>
                editable &&
                onUpdateInnerBlock?.(sectionId, block.id, { text: e.currentTarget.textContent || '' })
              }
              className="text-lg italic outline-none"
              style={{ fontFamily: themeTokens.headingFont }}
            >
              {block.text || votd.text}
            </p>
            <footer
              contentEditable={editable}
              suppressContentEditableWarning
              onClick={e => editable && e.stopPropagation()}
              onBlur={e =>
                editable &&
                onUpdateInnerBlock?.(sectionId, block.id, { title: e.currentTarget.textContent || '' })
              }
              className="text-xs font-semibold opacity-70 mt-2 outline-none"
            >
              {block.title || votd.reference}
            </footer>
          </blockquote>
        )}

        {block.type === 'PROGRESS_BAR' && (
          <div className="space-y-2 p-4 rounded-xl border border-slate-200/80 bg-white text-slate-900">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span
                contentEditable={editable}
                suppressContentEditableWarning
                onClick={e => editable && e.stopPropagation()}
                onBlur={e =>
                  editable &&
                  onUpdateInnerBlock?.(sectionId, block.id, {
                    progressLabel: e.currentTarget.textContent || '',
                  })
                }
                className="outline-none"
              >
                {block.progressLabel || 'Ministry Campaign'}
              </span>
              <span className="tabular-nums">
                {Math.min(
                  100,
                  Math.round(
                    ((block.progressCurrent || 0) / Math.max(1, block.progressGoal || 100)) * 100
                  )
                )}
                %
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((block.progressCurrent || 0) / Math.max(1, block.progressGoal || 100)) * 100
                    )
                  )}%`,
                  backgroundColor: accentColor,
                }}
              />
            </div>
          </div>
        )}

        {block.type === 'COUNTER' && (
          <div className="p-5 rounded-xl border border-slate-200/80 bg-white text-slate-900 text-center">
            <div
              contentEditable={editable}
              suppressContentEditableWarning
              onClick={e => editable && e.stopPropagation()}
              onBlur={e =>
                editable &&
                onUpdateInnerBlock?.(sectionId, block.id, {
                  counterValue: e.currentTarget.textContent || '',
                })
              }
              className="text-3xl font-bold tabular-nums outline-none"
              style={{ color: accentColor, fontFamily: themeTokens.headingFont }}
            >
              {block.counterValue || '450+'}
            </div>
            <div
              contentEditable={editable}
              suppressContentEditableWarning
              onClick={e => editable && e.stopPropagation()}
              onBlur={e =>
                editable &&
                onUpdateInnerBlock?.(sectionId, block.id, {
                  counterLabel: e.currentTarget.textContent || '',
                })
              }
              className="text-xs font-medium opacity-75 mt-1 outline-none"
            >
              {block.counterLabel || 'Families Served'}
            </div>
          </div>
        )}

        {block.type === 'COUNTDOWN' && (() => {
          const targetTs = new Date(block.countdownDate || Date.now() + 3 * 86400000).getTime();
          const diff = Math.max(0, targetTs - Date.now());
          const days = Math.floor(diff / 86400000);
          const hrs = Math.floor((diff % 86400000) / 3600000);
          const mins = Math.floor((diff % 3600000) / 60000);
          return (
            <div className="p-5 rounded-xl border border-slate-200/80 bg-white text-slate-900 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide opacity-65">
                  Countdown
                </div>
                <div
                  contentEditable={editable}
                  suppressContentEditableWarning
                  onClick={e => editable && e.stopPropagation()}
                  onBlur={e =>
                    editable &&
                    onUpdateInnerBlock?.(sectionId, block.id, {
                      countdownTitle: e.currentTarget.textContent || '',
                    })
                  }
                  className="text-base font-bold mt-0.5 outline-none"
                >
                  {block.countdownTitle || 'Upcoming Sunday'}
                </div>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                {[
                  { v: days, l: 'Days' },
                  { v: hrs, l: 'Hours' },
                  { v: mins, l: 'Min' },
                ].map(u => (
                  <div
                    key={u.l}
                    className="px-3 py-2 rounded-lg text-center min-w-[58px]"
                    style={{ backgroundColor: softSurface }}
                  >
                    <div className="text-lg font-bold">{u.v}</div>
                    <div className="text-[10px] opacity-70">{u.l}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {block.type === 'MAP' && (
          <div
            className="rounded-xl overflow-hidden border border-slate-200/80 relative"
            style={{ height: `${block.heightPx || 240}px` }}
          >
            <iframe
              title="Campus Map"
              src={buildGoogleMapsEmbedUrl(block.mapAddress || normalized.locationAddress)}
              className={`w-full h-full border-0 ${editable ? 'pointer-events-none' : ''}`}
              loading="lazy"
            />
          </div>
        )}

        {block.type === 'DONATION_INLINE' && (
          <div className="p-4 rounded-xl border border-slate-200/80 bg-white text-slate-900 flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-semibold mr-2">{block.title || 'Quick Give'}</span>
            {['25', '50', '100', '250'].map(amt => (
              <button
                key={amt}
                type="button"
                onClick={() => {
                  setGiveAmount(amt);
                  onQuickGive(Number(amt), giveFundId || funds[0]?.id || '', giveDonor || 'Website Visitor');
                  flashVisitorMsg(`Thank you for your ${currencySymbol}${amt} gift`);
                }}
                style={getButtonStyle('OUTLINE', 'SM')}
                className="tabular-nums"
              >
                {currencySymbol}
                {amt}
              </button>
            ))}
          </div>
        )}

        {block.type === 'APPOINTMENT_BTN' && (
          <div className="p-4 rounded-xl border border-slate-200/80 bg-white text-slate-900 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold">{block.buttonLabel || 'Pastoral Appointment'}</div>
              <div className="text-xs opacity-75">{block.text}</div>
            </div>
            <button
              type="button"
              onClick={() => flashVisitorMsg('Appointment request sent to pastoral team')}
              style={getButtonStyle('PRIMARY', 'SM')}
            >
              Request Time
            </button>
          </div>
        )}

        {block.type === 'SHARE' && (
          <div className="flex items-center gap-3 text-xs font-medium">
            <Share2 className="w-4 h-4" />
            <span>{block.title || 'Share this page'}</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                flashVisitorMsg('Page link copied');
              }}
              className="underline"
            >
              Copy Link
            </button>
          </div>
        )}

        {block.type === 'SOCIAL_MEDIA' && (() => {
          const links = (block.socialLinks || DEFAULT_SOCIAL_NETWORKS || []).filter(s => !s.hidden);
          const layout = block.socialLayout || 'DISK';
          const sizePx = block.socialSizePx || 38;
          const useBrand = block.socialUseBrandColor !== false;
          return (
            <div
              className={`flex flex-wrap items-center gap-2 ${
                block.align === 'CENTER'
                  ? 'justify-center'
                  : block.align === 'RIGHT'
                  ? 'justify-end'
                  : 'justify-start'
              }`}
            >
              {links.map(s => {
                const meta = getSocialPlatformMeta(s.platform);
                const col = useBrand ? meta.brandColor : block.socialBgColor || accentColor;
                const isOutline = layout === 'OUTLINE';
                const isPlain = layout === 'PLAIN';
                return (
                  <a
                    key={s.platform}
                    href={editable ? undefined : s.url}
                    onClick={e => editable && e.preventDefault()}
                    target="_blank"
                    rel="noreferrer"
                    title={meta.label}
                    className="inline-flex items-center justify-center transition-transform hover:-translate-y-0.5"
                    style={{
                      width: layout === 'PILL' ? undefined : `${sizePx}px`,
                      height: `${sizePx}px`,
                      padding: layout === 'PILL' ? '0 14px' : undefined,
                      borderRadius:
                        layout === 'DISK' || layout === 'PILL' ? '999px' : layout === 'SQUARE' ? '8px' : '10px',
                      backgroundColor: isOutline || isPlain ? 'transparent' : col,
                      color: isOutline || isPlain ? col : '#FFFFFF',
                      border: isOutline ? `1.5px solid ${col}` : 'none',
                    }}
                  >
                    <SocialBrandIcon platform={s.platform} size={Math.round(sizePx * 0.44)} />
                  </a>
                );
              })}
            </div>
          );
        })()}

        {block.type === 'FORM' && (
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!formName.trim()) return;
              flashVisitorMsg(`Thank you, ${formName}! Our team will reach out shortly.`);
              setFormName('');
              setFormEmail('');
              setFormMessage('');
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-4 rounded-xl border border-slate-200/80 bg-white text-slate-900"
          >
            <input
              value={formName}
              onChange={e => setFormName(e.target.value)}
              placeholder="Your name"
              className="h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900"
            />
            <input
              value={formEmail}
              onChange={e => setFormEmail(e.target.value)}
              placeholder="Email address"
              className="h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900"
            />
            <button type="submit" style={getButtonStyle('PRIMARY', 'SM')}>
              Submit
            </button>
          </form>
        )}

        {block.type === 'EMBED_CODE' && (
          <div
            className="rounded-xl border border-slate-200/80 p-4 bg-white text-slate-900 text-sm"
            dangerouslySetInnerHTML={{ __html: block.embedHtml || '' }}
          />
        )}
      </div>
    );
  };

  // Render a single website section
  const renderSection = (sec: PortalWebsiteSection, idx: number, total: number) => {
    const cfg = sec.config || {};
    if (!editable) {
      if (isMobileViewport && cfg.hideMobile) return null;
      if (isTabletViewport && cfg.hideTablet) return null;
      if (!isMobileViewport && !isTabletViewport && cfg.hideDesktop) return null;
    }

    // Audience Visibility Filtering (ALL / GUEST / MEMBER)
    const sectionAudience = cfg.audience || 'ALL';
    if (previewAudience !== 'ALL' && sectionAudience !== 'ALL' && sectionAudience !== previewAudience) {
      return null;
    }

    const isSelected =
      editable &&
      selectedTarget?.kind === 'SECTION' &&
      selectedTarget.sectionId === sec.id &&
      !selectedTarget.innerId;

    const heroUsesBackdropPhoto =
      sec.type === 'HERO' &&
      (!cfg.heroLayout ||
        cfg.heroLayout === 'CENTER_OVERLAY' ||
        cfg.heroLayout === 'FULL_CINEMA' ||
        cfg.heroLayout === 'PARALLAX_COVER' ||
        cfg.heroLayout === 'GLASS_CARD');

    const sectionBg =
      cfg.backgroundColor ||
      (sec.type === 'HERO' && heroUsesBackdropPhoto
        ? primaryColor
        : idx % 2 === 1
        ? softSurface
        : pageSurface);
    const heroPhotoBg =
      cfg.backgroundImageUrl ||
      (heroUsesBackdropPhoto ? cfg.imageUrl || normalized.heroBannerUrl : undefined);
    const sectionIsDark = isDarkHex(sectionBg) || (heroUsesBackdropPhoto && Boolean(heroPhotoBg));

    const minHeightStyle = cfg.heightPx
      ? `${cfg.heightPx}px`
      : cfg.heightMode === '100'
      ? isMobileViewport
        ? '500px'
        : '680px'
      : cfg.heightMode === '75'
      ? isMobileViewport
        ? '380px'
        : '520px'
      : cfg.heightMode === '50'
      ? isMobileViewport
        ? '280px'
        : '380px'
      : undefined;

    const alignItemsClass =
      cfg.verticalAlign === 'TOP'
        ? 'items-start'
        : cfg.verticalAlign === 'BOTTOM'
        ? 'items-end'
        : cfg.verticalAlign === 'STRETCH'
        ? 'items-stretch'
        : 'items-center';

    const colStyle: React.CSSProperties = {
      backgroundColor: cfg.columnBg || (sectionIsDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF'),
      borderWidth: `${cfg.columnBorderPx ?? 1}px`,
      borderStyle: 'solid',
      borderColor: sectionIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)',
      borderRadius: `${cfg.columnRadiusPx ?? 16}px`,
      boxShadow: getShadowCss(cfg.columnShadow || 'NONE', themeTokens),
      paddingTop: cfg.columnPaddingY !== undefined ? `${cfg.columnPaddingY}px` : undefined,
      paddingBottom: cfg.columnPaddingY !== undefined ? `${cfg.columnPaddingY}px` : undefined,
      paddingLeft: cfg.columnPaddingX !== undefined ? `${cfg.columnPaddingX}px` : undefined,
      paddingRight: cfg.columnPaddingX !== undefined ? `${cfg.columnPaddingX}px` : undefined,
    };

    const imgShapeClass =
      cfg.imageShape === 'CIRCLE'
        ? 'rounded-full aspect-square'
        : cfg.imageShape === 'OVAL'
        ? 'rounded-[48%]'
        : cfg.imageShape === 'RECT'
        ? 'rounded-none'
        : cfg.imageShape === 'FRAMED'
        ? 'rounded-xl p-2 bg-white border border-slate-200 shadow-sm'
        : 'rounded-2xl';

    const handleHeadingKeyUp = (e: React.KeyboardEvent<HTMLElement>) => {
      if (!editable) return;
      const text = e.currentTarget.textContent || '';
      const slashIdx = text.lastIndexOf('/');
      if (slashIdx >= 0 && text.length - slashIdx <= 14) {
        setSlashTarget({ sectionId: sec.id, filter: text.slice(slashIdx + 1).toLowerCase() });
      } else if (slashTarget?.sectionId === sec.id) {
        setSlashTarget(null);
      }
    };

    const effectiveShapePresetId = resolveEffectiveShapePresetId(cfg.shapePresetId, cfg.shapeType);
    const odooSecAnimClass = getOdooAnimClass(cfg.animTrigger, cfg.animEffect, cfg.animFrom);
    const revealClass =
      odooSecAnimClass ||
      (cfg.entranceAnimation === 'FADE_UP'
        ? 'wb-reveal-fade-up'
        : cfg.entranceAnimation === 'FADE_IN'
        ? 'wb-reveal-fade-in'
        : cfg.entranceAnimation === 'SLIDE_LEFT'
        ? 'wb-reveal-slide-left'
        : cfg.entranceAnimation === 'ZOOM_SOFT'
        ? 'wb-reveal-zoom-soft'
        : cfg.entranceAnimation === 'BLUR_IN'
        ? 'wb-reveal-blur-in'
        : '');

    const heroFontPx = isMobileViewport
      ? Math.max(28, themeTokens.headingSizePx - 14)
      : themeTokens.headingSizePx;
    const secHeadingPx = Math.max(22, Math.round(themeTokens.headingSizePx * 0.65));

    const isHeaderOverHero =
      idx === 0 &&
      (headerConfig.position === 'OVER_CONTENT' ||
        headerConfig.position === 'FROSTED_GLASS' ||
        headerConfig.template === 'FLOATING') &&
      headerConfig.position !== 'HIDDEN' &&
      themeTokens.showHeader;

    const highlightRing = (fld: 'title' | 'subtitle' | 'body') =>
      editable && isSelected && highlightedTextField === fld
        ? 'ring-2 ring-amber-400 bg-amber-400/10 rounded-lg px-1.5 -mx-1.5'
        : '';

    const primaryBtnStyle: React.CSSProperties = {
      ...getButtonStyle(cfg.buttonType || 'PRIMARY', cfg.buttonSize || 'MD', cfg.buttonShape || 'DEFAULT'),
      ...(cfg.buttonBgColor ? { backgroundColor: cfg.buttonBgColor, borderColor: cfg.buttonBgColor } : {}),
      ...(cfg.buttonTextColor ? { color: cfg.buttonTextColor } : {}),
    };

    const secondaryBtnStyle: React.CSSProperties = {
      ...(cfg.secondaryButtonBgColor
        ? { backgroundColor: cfg.secondaryButtonBgColor, borderColor: cfg.secondaryButtonBgColor }
        : { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.35)' }),
      color: cfg.secondaryButtonTextColor || '#FFFFFF',
      borderRadius:
        cfg.buttonShape === 'PILL'
          ? '999px'
          : cfg.buttonShape === 'SQUARE'
          ? '2px'
          : `${themeTokens.buttonRadiusPx}px`,
    };

    return (
      <section
        key={`${sec.id}-${animationReplayKey}`}
        id={cfg.anchorId || sec.id}
        onClick={e => {
          if (!editable) return;
          e.stopPropagation();
          onSelectTarget?.({ kind: 'SECTION', sectionId: sec.id });
          if (editingText && editingText.sectionId !== sec.id) {
            setEditingText(null);
            onActiveTextFieldChange?.(null);
          }
        }}
        onDragOver={e => {
          if (!editable) return;
          e.preventDefault();
          setDragOverSectionId(sec.id);
        }}
        onDragLeave={() => {
          if (dragOverSectionId === sec.id) setDragOverSectionId(null);
        }}
        onDrop={e => {
          if (!editable) return;
          const innerPresetRaw = e.dataTransfer.getData('application/x-cfb-inner-preset');
          if (innerPresetRaw) {
            try {
              const parsed = JSON.parse(innerPresetRaw) as {
                innerType: PortalInnerBlockType;
                patch?: Partial<PortalInnerBlock>;
              };
              if (parsed?.innerType) {
                e.preventDefault();
                e.stopPropagation();
                clearAllDragIndicators();
                if (onDropInnerWithPreset) {
                  onDropInnerWithPreset(sec.id, parsed.innerType, parsed.patch);
                } else {
                  onDropNewInnerBlock?.(sec.id, parsed.innerType);
                }
                return;
              }
            } catch {}
          }
          const raw = e.dataTransfer.getData('application/x-church-wb') || e.dataTransfer.getData('text/plain');
          if (raw) {
            try {
              const payload = JSON.parse(raw);
              if (payload.kind === 'NEW_INNER' && payload.innerType) {
                e.preventDefault();
                e.stopPropagation();
                clearAllDragIndicators();
                onDropNewInnerBlock?.(sec.id, payload.innerType as PortalInnerBlockType);
                return;
              }
            } catch {}
          }
          handleDropAt(e, idx + 1);
        }}
        className={`relative transition-all ${cfg.shapeAllowOverflow ? 'overflow-visible' : 'overflow-hidden'} ${revealClass} ${
          editable ? 'cursor-pointer group/sec' : ''
        } ${
          dragOverSectionId === sec.id
            ? 'ring-2 ring-inset ring-sky-500 bg-sky-500/5 z-20'
            : isSelected
            ? 'ring-2 ring-inset ring-teal-500 z-10'
            : editable
            ? 'hover:ring-1 hover:ring-inset hover:ring-teal-400/70'
            : ''
        } ${
          editable &&
          ((isMobileViewport && cfg.hideMobile) ||
            (isTabletViewport && cfg.hideTablet) ||
            (!isMobileViewport && !isTabletViewport && cfg.hideDesktop))
            ? 'opacity-45'
            : ''
        }`}
        style={{
          backgroundColor: sectionBg,
          color: cfg.textColor || (sectionIsDark ? '#FFFFFF' : inkColor),
          minHeight: minHeightStyle,
          zIndex: cfg.zIndex ?? undefined,
          backgroundImage: heroPhotoBg
            ? `linear-gradient(to bottom, rgba(15,23,42,0.52), rgba(15,23,42,0.72)), url(${heroPhotoBg})`
            : undefined,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Snap-to-Grid Guide Lines Overlay while resizing/positioning or dragging blocks */}
        {editable && (activeGridGuide || dropZoneIdx !== null || Boolean(draggingBlockType || draggingInnerType)) && (
          <div className="pointer-events-none absolute inset-0 z-20 grid grid-cols-12 gap-2 px-5 sm:px-8 opacity-45">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-full border-x border-dashed border-teal-400/75 bg-teal-400/[0.05]" />
            ))}
          </div>
        )}
        {/* Live Dimension HUD Badge during Resize/Drag */}
        {editable && isSelected && resizeHud && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-50 px-3 py-1 rounded-full bg-velaza-900/95 text-white text-[11px] font-bold shadow-xl border border-teal-400/50">
            {resizeHud}
          </div>
        )}

        {/* Floating On-Canvas Action Bar (Move Left/Right, Drag, Z-Order, Reorder, Duplicate, Delete) */}
        {editable && (
          <div
            onClick={e => e.stopPropagation()}
            className={`absolute ${isHeaderOverHero ? 'top-20' : 'top-3'} right-3 z-30 flex items-center gap-0.5 rounded-xl bg-velaza-900/95 text-white px-2 py-1 shadow-xl border border-white/15 transition-opacity ${
              isSelected ? 'opacity-100' : 'opacity-0 group-hover/sec:opacity-100'
            }`}
          >
            <span
              draggable
              onDragStart={e => {
                e.stopPropagation();
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData(
                  'application/x-church-wb',
                  JSON.stringify({ kind: 'MOVE_SECTION', sectionId: sec.id })
                );
              }}
              className="p-1 rounded-md hover:bg-white/15 cursor-grab active:cursor-grabbing text-white/75"
              title="Drag to reorder section"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </span>
            <span className="text-[10px] font-semibold px-1 text-white/80 hidden sm:inline">
              {sec.type.replace('_', ' ')}
            </span>
            <button
              type="button"
              onClick={() =>
                onInlineUpdateSection?.(sec.id, {}, { offsetX: Math.max(-160, (cfg.offsetX || 0) - 24) })
              }
              className="p-1 rounded-md hover:bg-white/15"
              title="Move content left"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onInlineUpdateSection?.(sec.id, {}, { offsetX: Math.min(160, (cfg.offsetX || 0) + 24) })
              }
              className="p-1 rounded-md hover:bg-white/15"
              title="Move content right"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onMoveSection?.(sec.id, -1)}
              className="p-1 rounded-md hover:bg-white/15 disabled:opacity-30"
              title="Move section up"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={idx === total - 1}
              onClick={() => onMoveSection?.(sec.id, 1)}
              className="p-1 rounded-md hover:bg-white/15 disabled:opacity-30"
              title="Move section down"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onInlineUpdateSection?.(sec.id, {}, { zIndex: (cfg.zIndex ?? 1) + 1 })
              }
              className="p-1 rounded-md hover:bg-white/15"
              title="Bring Forward"
            >
              <BringToFront className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onInlineUpdateSection?.(sec.id, {}, { zIndex: Math.max(0, (cfg.zIndex ?? 1) - 1) })
              }
              className="p-1 rounded-md hover:bg-white/15"
              title="Send Back"
            >
              <SendToBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSlashTarget({ sectionId: sec.id, filter: '' })}
              className="p-1 rounded-md hover:bg-white/15"
              title="Insert inner element (/)"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicateSection?.(sec.id)}
              className="p-1 rounded-md hover:bg-white/15"
              title="Duplicate section"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteSection?.(sec.id)}
              className="p-1 rounded-md hover:bg-rose-500/30 text-rose-300"
              title="Delete section"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Section Content Bounding Container with Spatial Width Resize Handle */}
        <div
          style={{
            width: cfg.widthPct && cfg.widthPct < 100 ? `${cfg.widthPct}%` : undefined,
            transform:
              cfg.offsetX || cfg.offsetY
                ? `translate(${cfg.offsetX || 0}px, ${cfg.offsetY || 0}px)`
                : undefined,
          }}
          className={`relative z-10 px-5 sm:px-8 ${
            sec.type === 'HERO'
              ? isHeaderOverHero
                ? 'pt-28 pb-16 sm:pt-36 sm:pb-24'
                : 'py-16 sm:py-24'
              : sec.type === 'MARQUEE'
              ? 'py-5'
              : 'py-12 sm:py-16'
          } ${getWidthClass(cfg.contentWidth)} flex flex-col justify-center ${
            minHeightStyle ? 'h-full' : ''
          }`}
        >
          {/* 4-Side Resize Handles on Selected Section (Left/Right Width + Top/Bottom Height) */}
          {isSelected && (
            <>
              <div
                onPointerDown={e =>
                  startWidthResize(
                    e,
                    cfg.widthPct || 100,
                    cfg.snapToGrid !== false,
                    (e.currentTarget.parentElement?.parentElement as HTMLElement) || null,
                    (nextPct, nextOffsetX) =>
                      onInlineUpdateSection?.(sec.id, {}, {
                        widthPct: nextPct,
                        ...(nextOffsetX !== undefined ? { offsetX: nextOffsetX } : {}),
                      }),
                    -1,
                    cfg.offsetX || 0
                  )
                }
                title="Drag left edge to resize section width"
                className="hidden sm:block absolute top-1/2 left-1 -translate-y-1/2 w-2.5 h-10 rounded-full bg-teal-500 hover:bg-teal-400 border-2 border-white shadow-md cursor-ew-resize z-30"
              />
              <div
                onPointerDown={e =>
                  startWidthResize(
                    e,
                    cfg.widthPct || 100,
                    cfg.snapToGrid !== false,
                    (e.currentTarget.parentElement?.parentElement as HTMLElement) || null,
                    nextPct => onInlineUpdateSection?.(sec.id, {}, { widthPct: nextPct }),
                    1,
                    cfg.offsetX || 0
                  )
                }
                title="Drag right edge to resize section width"
                className="hidden sm:block absolute top-1/2 right-1 -translate-y-1/2 w-2.5 h-10 rounded-full bg-teal-500 hover:bg-teal-400 border-2 border-white shadow-md cursor-ew-resize z-30"
              />
              <div
                onPointerDown={e =>
                  startHeightResize(
                    e,
                    cfg.heightPx || (e.currentTarget.closest('section')?.getBoundingClientRect().height || 360),
                    cfg.snapToGrid !== false,
                    (nextPx, nextOffsetY) =>
                      onInlineUpdateSection?.(sec.id, {}, {
                        heightPx: Math.max(160, Math.min(1100, nextPx)),
                        ...(nextOffsetY !== undefined ? { offsetY: nextOffsetY } : {}),
                      }),
                    -1,
                    cfg.offsetY || 0
                  )
                }
                title="Drag top edge to resize section height"
                className="hidden sm:block absolute top-1 left-1/2 -translate-x-1/2 h-2.5 w-12 rounded-full bg-teal-500 hover:bg-teal-400 border-2 border-white shadow-md cursor-ns-resize z-30"
              />
              <div
                onPointerDown={e =>
                  startHeightResize(
                    e,
                    cfg.heightPx || (e.currentTarget.closest('section')?.getBoundingClientRect().height || 360),
                    cfg.snapToGrid !== false,
                    nextPx => onInlineUpdateSection?.(sec.id, {}, { heightPx: Math.max(160, Math.min(1100, nextPx)) }),
                    1,
                    cfg.offsetY || 0
                  )
                }
                title="Drag bottom edge to resize section height"
                className="hidden sm:block absolute bottom-1 left-1/2 -translate-x-1/2 h-2.5 w-12 rounded-full bg-teal-500 hover:bg-teal-400 border-2 border-white shadow-md cursor-ns-resize z-30"
              />
            </>
          )}

          {/* Audience Restriction Indicator in Studio Edit Mode */}
          {editable && sectionAudience !== 'ALL' && (
            <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold opacity-75">
              <span>Visible to: {sectionAudience === 'MEMBER' ? 'Signed-in Members Only' : 'Guests Only'}</span>
            </div>
          )}

          {/* HERO (10 Layout Variants) */}
          {sec.type === 'HERO' && (
            <div className="w-full space-y-5">
              <HeroVariantView
                sec={sec}
                editable={editable}
                isMobileViewport={isMobileViewport}
                sectionIsDark={sectionIsDark}
                primaryColor={primaryColor}
                accentColor={accentColor}
                inkColor={inkColor}
                themeTokens={themeTokens}
                colStyle={colStyle}
                primaryBtnStyle={primaryBtnStyle}
                secondaryBtnStyle={secondaryBtnStyle}
                heroFontPx={heroFontPx}
                secHeadingPx={secHeadingPx}
                heroPhotoBg={heroPhotoBg}
                sectionBg={sectionBg}
                serviceTimes={normalized.serviceTimes}
                locationAddress={normalized.locationAddress}
                navigateTarget={navigateTarget}
                onInlineUpdateSection={onInlineUpdateSection}
                flashVisitorMsg={flashVisitorMsg}
                renderTitleNode={() => (
                  <div ref={editingText?.sectionId === sec.id && editingText?.field === 'title' ? activeTextContainerRef : undefined}>
                    {renderFloatingTextToolbar(sec, 'title', heroFontPx)}
                    <h1
                      contentEditable={editable && editingText?.sectionId === sec.id && editingText?.field === 'title'}
                      suppressContentEditableWarning
                      onDoubleClick={e => {
                        e.stopPropagation();
                        activateTextEditor(sec.id, 'title');
                      }}
                      onKeyUp={handleHeadingKeyUp}
                      onBlur={e =>
                        editable &&
                        onInlineUpdateSection?.(sec.id, {
                          title: e.currentTarget.textContent || sec.title,
                        })
                      }
                      title={editable ? 'Double-click to edit text' : undefined}
                      className={`outline-none text-balance rounded-lg transition-shadow ${highlightRing('title')} ${
                        editable && editingText?.sectionId === sec.id && editingText?.field === 'title'
                          ? 'ring-2 ring-teal-400 px-1.5 -mx-1.5 cursor-text'
                          : editable
                          ? 'hover:ring-1 hover:ring-white/40 px-1 -mx-1'
                          : ''
                      }`}
                      style={resolveTextStyle(
                        {
                          fontFamily: themeTokens.headingFont,
                          fontSize: `${heroFontPx}px`,
                          fontWeight: themeTokens.headingWeight,
                          lineHeight: themeTokens.headingLineHeight,
                        },
                        cfg.titleStyle
                      )}
                    >
                      {sec.title || normalized.heroTitle}
                    </h1>
                  </div>
                )}
                renderSubtitleNode={() => (
                  <div ref={editingText?.sectionId === sec.id && editingText?.field === 'subtitle' ? activeTextContainerRef : undefined}>
                    {renderFloatingTextToolbar(sec, 'subtitle', themeTokens.bodySizePx + 1)}
                    <p
                      contentEditable={editable && editingText?.sectionId === sec.id && editingText?.field === 'subtitle'}
                      suppressContentEditableWarning
                      onDoubleClick={e => {
                        e.stopPropagation();
                        activateTextEditor(sec.id, 'subtitle');
                      }}
                      onKeyUp={handleHeadingKeyUp}
                      onBlur={e =>
                        editable &&
                        onInlineUpdateSection?.(sec.id, {
                          subtitle: e.currentTarget.textContent || '',
                        })
                      }
                      title={editable ? 'Double-click to edit subtitle' : undefined}
                      className={`outline-none opacity-90 max-w-2xl rounded-lg transition-shadow ${highlightRing('subtitle')} ${
                        editable && editingText?.sectionId === sec.id && editingText?.field === 'subtitle'
                          ? 'ring-2 ring-teal-400 px-1.5 -mx-1.5 cursor-text'
                          : editable
                          ? 'hover:ring-1 hover:ring-white/40 px-1 -mx-1'
                          : ''
                      }`}
                      style={resolveTextStyle(
                        {
                          fontFamily: themeTokens.bodyFont,
                          fontSize: `${themeTokens.bodySizePx + 1}px`,
                          lineHeight: themeTokens.bodyLineHeight,
                        },
                        cfg.subtitleStyle
                      )}
                    >
                      {sec.subtitle || normalized.heroSubtitle}
                    </p>
                  </div>
                )}
              />

              {/* Customizable Scroll-to-Explore Indicator */}
              {cfg.scrollDownButton && (
                <div
                  style={{
                    transform:
                      cfg.scrollDownOffsetX || cfg.scrollDownOffsetY
                        ? `translate(${cfg.scrollDownOffsetX || 0}px, ${cfg.scrollDownOffsetY || 0}px)`
                        : undefined,
                  }}
                  className={`pt-6 flex ${
                    cfg.scrollDownAlign === 'LEFT'
                      ? 'justify-start'
                      : cfg.scrollDownAlign === 'RIGHT'
                      ? 'justify-end'
                      : 'justify-center'
                  }`}
                >
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      if (editable) {
                        onSelectTarget?.({ kind: 'SECTION', sectionId: sec.id });
                        return;
                      }
                      const nextSec = e.currentTarget.closest('section')?.nextElementSibling;
                      nextSec?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    style={{ color: cfg.scrollDownColor || undefined }}
                    title={editable ? 'Click to edit Scroll Button settings in the left inspector' : undefined}
                    className={`inline-flex items-center gap-2 text-xs uppercase tracking-widest opacity-85 hover:opacity-100 transition-opacity ${
                      editable ? 'cursor-pointer ring-1 ring-white/30 hover:ring-teal-400 rounded-full px-2 py-1' : ''
                    }`}
                  >
                    {(cfg.scrollDownStyle === 'CHEVRON_CIRCLE' || cfg.scrollDownStyle === 'CIRCLE_ARROW') ? (
                      <span className="w-9 h-9 rounded-full border border-current/45 flex items-center justify-center animate-bounce">
                        <ChevronDown className="w-4 h-4" />
                      </span>
                    ) : cfg.scrollDownStyle === 'MOUSE' ? (
                      <span className="w-5 h-8 rounded-full border-2 border-current/60 flex justify-center pt-1.5">
                        <span className="w-1 h-2 rounded-full bg-current animate-bounce" />
                      </span>
                    ) : cfg.scrollDownStyle === 'MINIMAL_LINE' || cfg.scrollDownStyle === 'MINIMAL_ARROW' || cfg.scrollDownStyle === 'CHEVRON' ? (
                      <span className="flex flex-col items-center gap-1">
                        <span className="text-[10px]">{cfg.scrollDownLabel || 'Explore'}</span>
                        <span className="w-px h-7 bg-current/60" />
                      </span>
                    ) : cfg.scrollDownStyle === 'PILL_EXPLORE' || cfg.scrollDownStyle === 'GLASS_PILL' ? (
                      <span className="px-3.5 py-1.5 rounded-full border border-current/35 bg-white/10 backdrop-blur-md inline-flex items-center gap-1.5">
                        <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
                        <span>{cfg.scrollDownLabel || 'Scroll to explore'}</span>
                      </span>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4 animate-bounce" />
                        <span>{cfg.scrollDownLabel || 'Scroll to explore'}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STANDARD SECTION HEADER (Non-Hero, Non-Marquee) */}
          {sec.type !== 'HERO' && sec.type !== 'MARQUEE' && (
            <div className="mb-7 max-w-2xl">
              <div ref={editingText?.sectionId === sec.id && editingText?.field === 'title' ? activeTextContainerRef : undefined}>
                {renderFloatingTextToolbar(sec, 'title', secHeadingPx)}
                <h2
                  contentEditable={editable && editingText?.sectionId === sec.id && editingText?.field === 'title'}
                  suppressContentEditableWarning
                  onDoubleClick={e => {
                    e.stopPropagation();
                    activateTextEditor(sec.id, 'title');
                  }}
                  onKeyUp={handleHeadingKeyUp}
                  onBlur={e =>
                    editable &&
                    onInlineUpdateSection?.(sec.id, {
                      title: e.currentTarget.textContent || sec.title,
                    })
                  }
                  title={editable ? 'Double-click to edit heading' : undefined}
                  className={`outline-none text-balance rounded-lg transition-shadow ${highlightRing('title')} ${
                    editable && editingText?.sectionId === sec.id && editingText?.field === 'title'
                      ? 'ring-2 ring-teal-500 px-1.5 -mx-1.5 cursor-text'
                      : editable
                      ? 'hover:ring-1 hover:ring-teal-400/50 px-1 -mx-1'
                      : ''
                  }`}
                  style={resolveTextStyle(
                    {
                      fontFamily: themeTokens.headingFont,
                      fontSize: `${secHeadingPx}px`,
                      fontWeight: themeTokens.headingWeight,
                      lineHeight: 1.2,
                      marginBottom: `${themeTokens.headingMarginBottomPx}px`,
                    },
                    cfg.titleStyle
                  )}
                >
                  {sec.title}
                </h2>
              </div>
              {(sec.subtitle || editable) && (
                <div ref={editingText?.sectionId === sec.id && editingText?.field === 'subtitle' ? activeTextContainerRef : undefined}>
                  {renderFloatingTextToolbar(sec, 'subtitle', themeTokens.bodySizePx)}
                  <p
                    contentEditable={editable && editingText?.sectionId === sec.id && editingText?.field === 'subtitle'}
                    suppressContentEditableWarning
                    onDoubleClick={e => {
                      e.stopPropagation();
                      activateTextEditor(sec.id, 'subtitle');
                    }}
                    onKeyUp={handleHeadingKeyUp}
                    onBlur={e =>
                      editable &&
                      onInlineUpdateSection?.(sec.id, {
                        subtitle: e.currentTarget.textContent || '',
                      })
                    }
                    title={editable ? 'Double-click to edit subtitle' : undefined}
                    className={`outline-none opacity-75 rounded-lg transition-shadow ${highlightRing('subtitle')} ${
                      editable && editingText?.sectionId === sec.id && editingText?.field === 'subtitle'
                        ? 'ring-2 ring-teal-500 px-1.5 -mx-1.5 cursor-text'
                        : editable
                        ? 'hover:ring-1 hover:ring-teal-400/50 px-1 -mx-1'
                        : ''
                    }`}
                    style={resolveTextStyle(
                      {
                        fontFamily: themeTokens.bodyFont,
                        fontSize: `${themeTokens.bodySizePx}px`,
                        lineHeight: themeTokens.bodyLineHeight,
                      },
                      cfg.subtitleStyle
                    )}
                  >
                    {sec.subtitle || (editable ? 'Double-click to edit subtitle...' : '')}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* COLUMNS */}
          {sec.type === 'COLUMNS' && (
            <div
              className={`grid gap-5 ${alignItemsClass} ${
                isMobileViewport
                  ? 'grid-cols-1'
                  : (cfg.columnCount || 3) === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : (cfg.columnCount || 3) === 4
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                  : 'grid-cols-1 md:grid-cols-3'
              }`}
            >
              {(cfg.columnsData || [
                { id: 'c1', title: 'Sunday Services', body: 'Join us for worship and scripture teaching.' },
                { id: 'c2', title: 'Community Groups', body: 'Meet weekly with neighbors in small groups.' },
                { id: 'c3', title: 'Serve & Outreach', body: 'Make a difference in our local city.' },
              ]).map(col => (
                <div key={col.id} style={colStyle} className="p-6 flex flex-col justify-between gap-3">
                  <div>
                    <h3
                      className="text-lg font-bold mb-2"
                      style={{ fontFamily: themeTokens.headingFont }}
                    >
                      {col.title}
                    </h3>
                    <p className="text-sm opacity-80 leading-relaxed">{col.body}</p>
                  </div>
                  {col.buttonLabel && (
                    <div>
                      <button
                        type="button"
                        onClick={() => !editable && navigateTarget(col.buttonUrl)}
                        style={getButtonStyle('OUTLINE', 'SM')}
                      >
                        {col.buttonLabel}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TEXT & IMAGE */}
          {(sec.type === 'TEXT_IMAGE' || sec.type === 'CONTAINER') && (
            <div
              className={`grid gap-8 ${alignItemsClass} ${
                isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              <div
                ref={editingText?.sectionId === sec.id && editingText?.field === 'body' ? activeTextContainerRef : undefined}
                className="space-y-4"
              >
                {renderFloatingTextToolbar(sec, 'body', themeTokens.bodySizePx)}
                <p
                  contentEditable={editable && editingText?.sectionId === sec.id && editingText?.field === 'body'}
                  suppressContentEditableWarning
                  onDoubleClick={e => {
                    e.stopPropagation();
                    activateTextEditor(sec.id, 'body');
                  }}
                  onKeyUp={handleHeadingKeyUp}
                  onBlur={e =>
                    editable &&
                    onInlineUpdateSection?.(sec.id, {}, { bodyText: e.currentTarget.textContent || '' })
                  }
                  title={editable ? 'Double-click to edit body text' : undefined}
                  className={`outline-none opacity-85 rounded-lg transition-shadow ${highlightRing('body')} ${
                    editable && editingText?.sectionId === sec.id && editingText?.field === 'body'
                      ? 'ring-2 ring-teal-500 p-1.5 -m-1.5 cursor-text'
                      : editable
                      ? 'hover:ring-1 hover:ring-teal-400/50 p-1 -m-1'
                      : ''
                  }`}
                  style={resolveTextStyle(
                    {
                      fontFamily: themeTokens.bodyFont,
                      fontSize: `${themeTokens.bodySizePx}px`,
                      lineHeight: themeTokens.bodyLineHeight,
                    },
                    cfg.bodyStyle
                  )}
                >
                  {cfg.bodyText ||
                    'Welcome to our church family. We gather each week to grow in faith, care for our city, and share hope together.'}
                </p>
                {cfg.buttonLabel && (
                  <button
                    type="button"
                    onClick={() => !editable && navigateTarget(cfg.url)}
                    style={primaryBtnStyle}
                    className="transition-transform hover:-translate-y-0.5"
                  >
                    {cfg.buttonLabel}
                  </button>
                )}
              </div>
              <div
                style={{ padding: `${cfg.imagePaddingPx || 0}px` }}
                className={`flex justify-center items-center ${cfg.transparentBg !== false ? 'bg-transparent' : ''}`}
              >
                {cfg.imageUrl ? (
                  <img
                    src={cfg.imageUrl}
                    alt={cfg.imageAlt || sec.title}
                    title={cfg.imageTooltip}
                    onClick={() => {
                      if (editable) return;
                      if (cfg.imageLightbox) {
                        setLightboxImage({ url: cfg.imageUrl!, alt: cfg.imageAlt || sec.title });
                      }
                    }}
                    className={`${imgShapeClass} ${
                      cfg.imageFit === 'ORIGINAL'
                        ? 'max-w-full h-auto object-contain'
                        : cfg.imageFit === 'CONTAIN'
                        ? 'w-full max-h-80 object-contain'
                        : 'w-full max-h-80 object-cover'
                    } ${cfg.transparentBg !== false ? 'bg-transparent' : 'bg-white/90'} ${
                      cfg.imageHoverPop ? 'transition-transform duration-500 hover:scale-[1.03]' : ''
                    } ${!editable && cfg.imageLightbox ? 'cursor-zoom-in' : ''}`}
                    style={{
                      width: cfg.imageFit === 'ORIGINAL' ? 'auto' : cfg.imageSizePct ? `${cfg.imageSizePct}%` : '100%',
                      filter: getImageFilterCss(cfg.imageFilter),
                      ...getImageShapeClipStyle(cfg.imageShapePresetId, cfg.imageShape),
                    }}
                  />
                ) : (
                  <div
                    className={`w-full h-64 ${imgShapeClass} flex flex-col items-center justify-center gap-2 border border-dashed border-slate-300/80`}
                    style={{
                      backgroundColor: softSurface,
                      ...getImageShapeClipStyle(cfg.imageShapePresetId, cfg.imageShape),
                    }}
                  >
                    <ImageIcon className="w-7 h-7 opacity-40" />
                    <span className="text-xs opacity-60">
                      {editable ? 'Select section → Image Style → Replace photo' : churchName}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PEOPLE / LEADERSHIP (5 Layout Variants + Editable People Items) */}
          {sec.type === 'PEOPLE' && (
            <PeopleVariantView
              sec={{
                ...sec,
                config: {
                  ...cfg,
                  peopleItems:
                    cfg.peopleItems && cfg.peopleItems.length > 0
                      ? cfg.peopleItems
                      : leaders.length > 0
                      ? leaders.map(m => {
                          const resolved = getMemberResolvedTitles(m);
                          const memberPhoto =
                            (m as { photoUrl?: string; avatarUrl?: string }).photoUrl ||
                            (m as { avatarUrl?: string }).avatarUrl;
                          return {
                            id: m.id,
                            name: m.name,
                            role: resolved.primaryTitle || m.churchTitle || 'Ministry Leader',
                            bio: m.notes || 'Serving our church family with care and devotion.',
                            photoUrl: memberPhoto,
                            email: m.email,
                          };
                        })
                      : undefined,
                },
              }}
              editable={editable}
              isMobileViewport={isMobileViewport}
              sectionIsDark={sectionIsDark}
              primaryColor={primaryColor}
              accentColor={accentColor}
              inkColor={inkColor}
              themeTokens={themeTokens}
              colStyle={colStyle}
              primaryBtnStyle={primaryBtnStyle}
              secondaryBtnStyle={secondaryBtnStyle}
              heroFontPx={heroFontPx}
              secHeadingPx={secHeadingPx}
              navigateTarget={navigateTarget}
              onInlineUpdateSection={onInlineUpdateSection}
            />
          )}

          {/* SERVICE TIMES */}
          {sec.type === 'SERVICE_TIMES' && (
            <div className={`grid gap-5 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
              <div style={colStyle} className="p-6 flex items-start gap-4">
                <Clock className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accentColor }} />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider opacity-60">
                    Weekly Schedule
                  </div>
                  <div className="text-base font-bold mt-1">{normalized.serviceTimes}</div>
                </div>
              </div>
              <div style={colStyle} className="p-6 flex items-start gap-4">
                <MapPin className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accentColor }} />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider opacity-60">
                    Campus Location
                  </div>
                  <div className="text-base font-bold mt-1">{normalized.locationAddress}</div>
                </div>
              </div>
            </div>
          )}

          {/* VERSE OF THE DAY */}
          {sec.type === 'VERSE_OF_DAY' && (
            <div style={colStyle} className="p-5 sm:p-9 space-y-4 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider opacity-60">
                <span>
                  Verse of the Day · {votd.language || 'English'} ({votd.version})
                  {votd.secondaryText && votd.secondaryVersion
                    ? ` & ${votd.secondaryLanguage || 'Secondary'} (${votd.secondaryVersion})`
                    : ''}
                </span>
                <span>{votd.reference}</span>
              </div>
              {votd.secondaryText ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-8">
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-55">
                      {votd.language || 'English'} · {votd.version}
                    </div>
                    <blockquote
                      className="text-lg sm:text-xl leading-relaxed break-words"
                      style={{ fontFamily: themeTokens.headingFont }}
                    >
                      “{votd.text}”
                    </blockquote>
                  </div>
                  <div className="space-y-1.5 lg:border-l lg:border-current/15 lg:pl-8">
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-55">
                      {votd.secondaryLanguage || 'Secondary'} · {votd.secondaryVersion}
                    </div>
                    <blockquote
                      className="text-lg sm:text-xl leading-relaxed break-words"
                      style={{ fontFamily: themeTokens.headingFont }}
                    >
                      “{votd.secondaryText}”
                    </blockquote>
                  </div>
                </div>
              ) : (
                <blockquote
                  className="text-lg sm:text-2xl leading-relaxed break-words"
                  style={{ fontFamily: themeTokens.headingFont }}
                >
                  “{votd.text}”
                </blockquote>
              )}
              <div className="text-xs sm:text-sm font-semibold opacity-75">— {votd.reference}</div>
            </div>
          )}

          {/* SERMONS & LIVE STREAMING (4 Layout Variants + 5 Media Formats) */}
          {(sec.type === 'SERMONS' || sec.type === 'LIVE_STREAMING') && (
            <SermonsVariantView
              sec={sec}
              editable={editable}
              isMobileViewport={isMobileViewport}
              sectionIsDark={sectionIsDark}
              primaryColor={primaryColor}
              accentColor={accentColor}
              inkColor={inkColor}
              themeTokens={themeTokens}
              colStyle={colStyle}
              primaryBtnStyle={primaryBtnStyle}
              secondaryBtnStyle={secondaryBtnStyle}
              heroFontPx={heroFontPx}
              secHeadingPx={secHeadingPx}
              sermons={
                sec.type === 'LIVE_STREAMING'
                  ? sermons.filter(s => s.isLiveStream || s.mediaKind === 'LIVESTREAM').length > 0
                    ? sermons.filter(s => s.isLiveStream || s.mediaKind === 'LIVESTREAM')
                    : sermons.slice(0, 2)
                  : sermons
              }
              livestreamUrl={normalized.livestreamUrl}
              isLiveNow={normalized.isLiveNow}
              navigateTarget={navigateTarget}
              onSelectPage={onSelectPage}
              flashVisitorMsg={flashVisitorMsg}
            />
          )}

          {/* EVENTS & CALENDAR (6 Layout Variants + Editable Event Overrides) */}
          {(sec.type === 'EVENTS' || sec.type === 'CALENDAR') && (
            <EventsVariantView
              sec={sec}
              editable={editable}
              isMobileViewport={isMobileViewport}
              sectionIsDark={sectionIsDark}
              primaryColor={primaryColor}
              accentColor={accentColor}
              inkColor={inkColor}
              themeTokens={themeTokens}
              colStyle={colStyle}
              primaryBtnStyle={primaryBtnStyle}
              secondaryBtnStyle={secondaryBtnStyle}
              heroFontPx={heroFontPx}
              secHeadingPx={secHeadingPx}
              events={events.filter(e => !e.isArchived)}
              navigateTarget={navigateTarget}
              flashVisitorMsg={flashVisitorMsg}
            />
          )}

          {/* GIVING / DONATE */}
          {sec.type === 'GIVING' && (
            <div style={colStyle} className="p-6 sm:p-8 max-w-xl space-y-4">
              <div className="flex flex-wrap gap-2">
                {(cfg.donatePresets && cfg.donatePresets.length > 0
                  ? cfg.donatePresets.map(String)
                  : ['25', '50', '100', '250', '500']
                ).map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setGiveAmount(amt)}
                    style={getButtonStyle(giveAmount === amt ? 'PRIMARY' : 'OUTLINE', 'SM')}
                    className="tabular-nums"
                  >
                    {currencySymbol}
                    {amt}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={giveAmount}
                  onChange={e => setGiveAmount(e.target.value)}
                  placeholder="Custom amount"
                  className="h-10 px-3 text-sm text-slate-900 border"
                  style={{
                    borderRadius: `${themeTokens.inputRadiusPx}px`,
                    borderWidth: `${themeTokens.inputBorderPx}px`,
                    backgroundColor: themeTokens.inputBg,
                  }}
                />
                <select
                  value={giveFundId}
                  onChange={e => setGiveFundId(e.target.value)}
                  className="h-10 px-3 text-sm text-slate-900 border"
                  style={{
                    borderRadius: `${themeTokens.inputRadiusPx}px`,
                    borderWidth: `${themeTokens.inputBorderPx}px`,
                    backgroundColor: themeTokens.inputBg,
                  }}
                >
                  {funds.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={giveDonor}
                onChange={e => setGiveDonor(e.target.value)}
                placeholder="Your full name"
                className="w-full h-10 px-3 text-sm text-slate-900 border"
                style={{
                  borderRadius: `${themeTokens.inputRadiusPx}px`,
                  borderWidth: `${themeTokens.inputBorderPx}px`,
                  backgroundColor: themeTokens.inputBg,
                }}
              />
              {cfg.allowRecurringGift !== false && (
                <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={giveRecurring}
                    onChange={e => setGiveRecurring(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 accent-teal-700"
                  />
                  <span>Make this a recurring monthly tithe / offering</span>
                </label>
              )}
              <button
                type="button"
                onClick={() => {
                  const num = Number(giveAmount);
                  if (!num || num <= 0) return;
                  const donorLabel = `${giveDonor.trim() || 'Online Giver'}${giveRecurring ? ' (Monthly)' : ''}`;
                  onQuickGive(num, giveFundId || funds[0]?.id || '', donorLabel);
                  flashVisitorMsg(
                    `Thank you for your ${giveRecurring ? 'monthly ' : ''}gift of ${currencySymbol}${num}`
                  );
                  setGiveDonor('');
                }}
                style={getButtonStyle('PRIMARY', 'MD')}
                className="inline-flex items-center gap-2"
              >
                <Heart className="w-4 h-4" />
                <span>
                  Donate {currencySymbol}
                  {giveAmount || '0'} {giveRecurring ? 'Monthly' : 'Now'}
                </span>
              </button>
            </div>
          )}

          {/* CHURCH PRAYER BOX & PRAYER WALL (5 Layout Variants) */}
          {sec.type === 'PRAYER' && (
            <div className="space-y-6">
              <PrayerVariantView
                sec={sec}
                editable={editable}
                isMobileViewport={isMobileViewport}
                sectionIsDark={sectionIsDark}
                primaryColor={primaryColor}
                accentColor={accentColor}
                inkColor={inkColor}
                themeTokens={themeTokens}
                colStyle={colStyle}
                primaryBtnStyle={primaryBtnStyle}
                secondaryBtnStyle={secondaryBtnStyle}
                heroFontPx={heroFontPx}
                secHeadingPx={secHeadingPx}
                navigateTarget={navigateTarget}
                onQuickPray={onQuickPray}
                flashVisitorMsg={flashVisitorMsg}
              />
              {prayerRequests.length > 0 && (
                <div className={`grid gap-3 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                  {prayerRequests.slice(0, 4).map(req => (
                    <div key={req.id} style={colStyle} className="p-4">
                      <div className="text-sm font-bold">{req.title || 'Prayer Request'}</div>
                      <div className="text-xs opacity-80 mt-1 whitespace-pre-line">{req.requestText}</div>
                      <div className="text-[11px] opacity-60 mt-1.5">
                        {req.requesterName} · {formatAppDate(req.createdAt)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* BLOGS & ARTICLES */}
          {(sec.type === 'BLOGS' || sec.type === 'ARTICLES') && (
            <div className={`grid gap-5 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
              {(sec.type === 'BLOGS'
                ? blogs.filter(b => b.published).map(b => ({
                    id: b.id,
                    title: b.title,
                    meta: `${b.category} · ${formatAppDate(b.publishedAt)}`,
                    summary: b.excerpt,
                    body: b.content,
                    image: b.coverImageUrl,
                  }))
                : articles.filter(a => a.published).map(a => ({
                    id: a.id,
                    title: a.title,
                    meta: `${a.category} · ${formatAppDate(a.publishedAt)}`,
                    summary: a.summary,
                    body: a.body,
                    image: a.coverImageUrl,
                  }))
              ).map(item => (
                <article
                  key={item.id}
                  style={colStyle}
                  className="overflow-hidden flex flex-col justify-between"
                >
                  {item.image && (
                    <img src={item.image} alt={item.title} className="w-full h-40 object-cover" />
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-xs opacity-65">{item.meta}</div>
                      <h3 className="text-base font-bold mt-1" style={{ fontFamily: themeTokens.headingFont }}>
                        {item.title}
                      </h3>
                      <p className="text-sm opacity-80 mt-1.5 line-clamp-3">{item.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReaderItem(item)}
                      className="text-xs font-semibold text-left hover:underline"
                      style={{ color: accentColor }}
                    >
                      Read More →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* PASTORAL APPOINTMENTS */}
          {sec.type === 'APPOINTMENTS' && (
            <div style={colStyle} className="p-6 max-w-xl space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={apptName}
                  onChange={e => setApptName(e.target.value)}
                  placeholder="Your name"
                  className="h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                />
                <input
                  type="date"
                  value={apptDate}
                  onChange={e => setApptDate(e.target.value)}
                  className="h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                />
              </div>
              <select
                value={apptTopic}
                onChange={e => setApptTopic(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
              >
                <option>Pastoral Counseling</option>
                <option>Baptism & Membership</option>
                <option>Pre-Marital Preparation</option>
                <option>Hospital or Home Prayer Visit</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  flashVisitorMsg(`Appointment requested for ${apptDate} (${apptTopic})`);
                  setApptName('');
                }}
                style={getButtonStyle('PRIMARY', 'MD')}
              >
                Request Pastoral Appointment
              </button>
            </div>
          )}

          {/* CONNECTED CHURCH FORM */}
          {sec.type === 'FORM' && (() => {
            const linked = forms.find(f => f.id === cfg.linkedFormId);
            return (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (!formName.trim()) return;
                  flashVisitorMsg(`Submitted ${linked?.title || 'Connect Form'}. Thank you!`);
                  setFormName('');
                  setFormEmail('');
                  setFormMessage('');
                }}
                style={colStyle}
                className="p-6 max-w-xl space-y-3"
              >
                {linked && (
                  <div className="text-xs font-semibold opacity-70">{linked.title}</div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="Full name"
                    className="h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                  />
                  <input
                    value={formEmail}
                    onChange={e => setFormEmail(e.target.value)}
                    placeholder="Email address"
                    className="h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                  />
                </div>
                <textarea
                  rows={3}
                  value={formMessage}
                  onChange={e => setFormMessage(e.target.value)}
                  placeholder="Message or questions"
                  className="w-full p-3 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                />
                <button type="submit" style={getButtonStyle('PRIMARY', 'MD')}>
                  Submit Form
                </button>
              </form>
            );
          })()}

          {/* GOOGLE MAPS + INTERACTIVE DIRECTIONS ACCORDION */}
          {sec.type === 'GOOGLE_MAPS' && (() => {
            const directions = cfg.transportDirections && cfg.transportDirections.length > 0
              ? cfg.transportDirections
              : DEFAULT_TRANSPORT_DIRECTIONS;
            return (
              <div className="space-y-5">
                <div
                  className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm"
                  style={{ height: `${cfg.mapHeightPx || 340}px` }}
                >
                  <iframe
                    title="Church Campus Map"
                    src={buildGoogleMapsEmbedUrl(cfg.mapAddress || normalized.locationAddress)}
                    className="w-full h-full border-0"
                    loading="lazy"
                  />
                </div>
                <div className="space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider opacity-65">
                    Directions & Getting Here
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {directions.map(dir => {
                      const accKey = `dir-${sec.id}-${dir.id}`;
                      const isOpen = openAccordionIds[accKey] ?? dir.id === directions[0]?.id;
                      const ModeIcon =
                        dir.mode === 'TRAIN' ? TrainFront : dir.mode === 'BUS' ? Bus : Car;
                      return (
                        <div key={dir.id} style={colStyle} className="overflow-hidden">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setOpenAccordionIds(prev => ({ ...prev, [accKey]: !isOpen }));
                            }}
                            className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left"
                          >
                            <span className="flex items-center gap-2.5 font-bold text-sm">
                              <span
                                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                                style={{ backgroundColor: `${accentColor}1A`, color: accentColor }}
                              >
                                <ModeIcon className="w-4 h-4" />
                              </span>
                              <span>{dir.title}</span>
                            </span>
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4 opacity-55 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 opacity-55 shrink-0" />
                            )}
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-4 text-xs opacity-80 leading-relaxed border-t border-current/10 pt-3">
                              {dir.detail}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* PHOTO / GALLERY */}
          {sec.type === 'PHOTO' && (
            cfg.photoLayout === 'CIRCULAR_ARC' ? (
              <div className="w-full h-[380px] sm:h-[480px] relative rounded-2xl overflow-hidden">
                <CircularGallery
                  items={
                    cfg.circularGallery?.items && cfg.circularGallery.items.length > 0
                      ? cfg.circularGallery.items
                      : cfg.galleryUrls && cfg.galleryUrls.length > 0
                      ? cfg.galleryUrls.map((url, idx) => ({
                          image: url,
                          text:
                            DEFAULT_CHURCH_CIRCULAR_ITEMS[idx % DEFAULT_CHURCH_CIRCULAR_ITEMS.length]?.text ||
                            `Ministry Moment ${idx + 1}`,
                          description:
                            DEFAULT_CHURCH_CIRCULAR_ITEMS[idx % DEFAULT_CHURCH_CIRCULAR_ITEMS.length]?.description ||
                            '',
                        }))
                      : DEFAULT_CHURCH_CIRCULAR_ITEMS
                  }
                  bend={cfg.circularGallery?.bend ?? 2.6}
                  borderRadius={cfg.circularGallery?.borderRadius ?? 0.06}
                  fadeEdges={cfg.circularGallery?.fadeEdges ?? 0.2}
                  autoScroll={cfg.circularGallery?.autoScroll ?? 0.35}
                  grayscale={Boolean(cfg.circularGallery?.grayscale)}
                  showTitles={cfg.circularGallery?.showTitles !== false}
                  openOnClick={editable ? false : cfg.circularGallery?.openOnClick !== false}
                  textColor={inkColor}
                />
              </div>
            ) : (
              <div
                className={`flex ${
                  cfg.imageAlign === 'LEFT'
                    ? 'justify-start'
                    : cfg.imageAlign === 'RIGHT'
                    ? 'justify-end'
                    : 'justify-center'
                } ${cfg.transparentBg !== false ? 'bg-transparent' : ''}`}
                style={{ padding: `${cfg.imagePaddingPx || 0}px` }}
              >
                {cfg.imageUrl ? (
                  <img
                    src={cfg.imageUrl}
                    alt={cfg.imageAlt || sec.title}
                    title={cfg.imageTooltip}
                    onClick={() => {
                      if (editable) return;
                      if (cfg.imageLightbox) {
                        setLightboxImage({ url: cfg.imageUrl!, alt: cfg.imageAlt || sec.title });
                      }
                    }}
                    className={`${imgShapeClass} ${
                      cfg.imageFit === 'ORIGINAL'
                        ? 'max-w-full h-auto object-contain'
                        : cfg.imageFit === 'CONTAIN'
                        ? 'max-h-[440px] object-contain'
                        : 'max-h-[440px] object-cover'
                    } ${cfg.transparentBg !== false ? 'bg-transparent' : 'bg-white/90'} ${
                      cfg.imageHoverPop ? 'transition-transform duration-500 hover:scale-[1.03]' : ''
                    } ${!editable && cfg.imageLightbox ? 'cursor-zoom-in' : ''}`}
                    style={{
                      width: cfg.imageFit === 'ORIGINAL' ? 'auto' : `${cfg.imageSizePct || 100}%`,
                      filter: getImageFilterCss(cfg.imageFilter),
                      ...getImageShapeClipStyle(cfg.imageShapePresetId, cfg.imageShape),
                    }}
                  />
                ) : (
                  <div
                    className={`w-full h-64 ${imgShapeClass} flex flex-col items-center justify-center gap-2 border border-dashed border-slate-300`}
                    style={{
                      backgroundColor: softSurface,
                      ...getImageShapeClipStyle(cfg.imageShapePresetId, cfg.imageShape),
                    }}
                  >
                    <ImageIcon className="w-8 h-8 opacity-40" />
                    <span className="text-xs opacity-60">
                      {editable ? 'Click section and use Style → Image → Replace' : 'Church Photo'}
                    </span>
                  </div>
                )}
              </div>
            )
          )}

          {/* VIDEO */}
          {sec.type === 'VIDEO' && (
            <div className="aspect-video rounded-2xl overflow-hidden bg-slate-900 max-w-4xl">
              {extractYouTubeEmbedUrl(cfg.videoUrl) ? (
                <iframe
                  src={extractYouTubeEmbedUrl(cfg.videoUrl)!}
                  title={sec.title}
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/60 text-sm">
                  Paste a YouTube link in the Style panel
                </div>
              )}
            </div>
          )}

          {/* MEDIA LIBRARY */}
          {sec.type === 'MEDIA' && (
            <div className={`grid gap-4 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
              {mediaItems.slice(0, 6).map(m => (
                <a
                  key={m.id}
                  href={m.url}
                  target="_blank"
                  rel="noreferrer"
                  style={colStyle}
                  className="p-4 flex items-center justify-between gap-3 hover:opacity-85"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{m.title}</div>
                    <div className="text-xs opacity-65 mt-0.5">{m.category.replace('_', ' ')}</div>
                  </div>
                  <ExternalLink className="w-4 h-4 shrink-0 opacity-60" />
                </a>
              ))}
            </div>
          )}

          {/* SOCIAL LINKS (Real SVG Brand Icons) */}
          {sec.type === 'SOCIAL_LINKS' && (() => {
            const socialAnimClass =
              cfg.socialAnimTrigger && cfg.socialAnimTrigger !== 'NONE' && cfg.socialAnimEffect
                ? cfg.socialAnimEffect === 'SLIDE' || cfg.socialAnimEffect === 'SLIDE_UP'
                  ? 'wb-reveal-slide-left'
                  : cfg.socialAnimEffect === 'ZOOM'
                  ? 'wb-reveal-zoom-soft'
                  : 'wb-reveal-fade-up'
                : '';
            const titlePos = cfg.socialTitlePosition || 'TOP';
            return (
              <div
                key={`soc-${sec.id}-${animationReplayKey}`}
                className={`flex ${
                  titlePos === 'LEFT' ? 'flex-col sm:flex-row sm:items-center gap-4' : 'flex-col gap-3'
                } ${socialAnimClass}`}
              >
                {titlePos === 'LEFT' && sec.title && (
                  <span className="text-sm font-bold shrink-0">{sec.title}</span>
                )}
                <div
                  className={`flex flex-wrap gap-3 ${
                    cfg.socialAlign === 'CENTER'
                      ? 'justify-center'
                      : cfg.socialAlign === 'RIGHT'
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >
                  {(cfg.socialLinks || DEFAULT_SOCIAL_NETWORKS || [])
                    .filter(s => !s.hidden)
                    .map(s => {
                      const meta = getSocialPlatformMeta(s.platform);
                      const useBrand = cfg.socialBrandColors !== false && cfg.socialUseBrandColor !== false;
                      const color = useBrand ? meta.brandColor : cfg.socialBgColor || accentColor;
                      const sizePx = cfg.socialSizePx || 42;
                      const layout = cfg.socialLayout || 'DISK';
                      const isDisk = layout === 'DISK';
                      const isSquare = layout === 'SQUARE';
                      const isPill = layout === 'PILL';
                      const isOutline = layout === 'OUTLINE';
                      const isPlain = layout === 'PLAIN';
                      const isTextOnly = layout === 'TEXT_ONLY';
                      const iconOnly = isDisk || isSquare;
                      return (
                        <a
                          key={`${s.platform}-${s.url}`}
                          href={editable ? undefined : s.url}
                          onClick={e => {
                            e.stopPropagation();
                            if (editable) e.preventDefault();
                          }}
                          target="_blank"
                          rel="noreferrer"
                          title={meta.label}
                          className="inline-flex items-center justify-center gap-2 font-semibold text-xs transition-transform hover:-translate-y-0.5"
                          style={{
                            width: iconOnly ? `${sizePx}px` : undefined,
                            height: isTextOnly ? 'auto' : `${sizePx}px`,
                            padding: isTextOnly
                              ? '4px 8px'
                              : iconOnly
                              ? '0'
                              : isPill
                              ? '0 16px'
                              : '0 12px',
                            borderRadius:
                              isDisk || isPill ? '999px' : isSquare ? '10px' : isOutline ? '10px' : '8px',
                            backgroundColor:
                              isOutline || isPlain || isTextOnly ? 'transparent' : color,
                            color: isOutline || isPlain || isTextOnly ? (sectionIsDark ? '#FFFFFF' : color) : '#FFFFFF',
                            border: isOutline ? `1.5px solid ${color}` : 'none',
                            textDecoration: isTextOnly ? 'underline' : 'none',
                          }}
                        >
                          {!isTextOnly && (
                            <SocialBrandIcon
                              platform={s.platform}
                              size={Math.max(15, Math.round(sizePx * 0.45))}
                            />
                          )}
                          {(!iconOnly || isTextOnly) && <span>{meta.label}</span>}
                        </a>
                      );
                    })}
                </div>
              </div>
            );
          })()}

          {/* TEXT / HTML, FAQ ACCORDION & LINK */}
          {(sec.type === 'TEXT_HTML' || sec.type === 'LINK') && (
            <div
              ref={editingText?.sectionId === sec.id && editingText?.field === 'body' ? activeTextContainerRef : undefined}
              className={`space-y-4 ${cfg.layoutMode === 'SPLIT' ? 'grid grid-cols-1 md:grid-cols-2 gap-8 items-start' : 'max-w-3xl'}`}
            >
              <div className="space-y-4">
                {renderFloatingTextToolbar(sec, 'body', themeTokens.bodySizePx)}
                <div
                  contentEditable={editable && editingText?.sectionId === sec.id && editingText?.field === 'body'}
                  suppressContentEditableWarning
                  onDoubleClick={e => {
                    e.stopPropagation();
                    activateTextEditor(sec.id, 'body');
                  }}
                  onKeyUp={handleHeadingKeyUp}
                  onBlur={e =>
                    editable &&
                    onInlineUpdateSection?.(sec.id, {}, { bodyText: e.currentTarget.textContent || '' })
                  }
                  title={editable ? 'Double-click to edit text' : undefined}
                  className={`outline-none whitespace-pre-line rounded-lg transition-shadow ${highlightRing('body')} ${
                    editable && editingText?.sectionId === sec.id && editingText?.field === 'body'
                      ? 'ring-2 ring-teal-500 p-1.5 -m-1.5 cursor-text'
                      : editable
                      ? 'hover:ring-1 hover:ring-teal-400/50 p-1 -m-1'
                      : ''
                  }`}
                  style={resolveTextStyle(
                    {
                      fontFamily: themeTokens.bodyFont,
                      fontSize: `${themeTokens.bodySizePx}px`,
                      lineHeight: themeTokens.bodyLineHeight,
                    },
                    cfg.bodyStyle
                  )}
                >
                  {cfg.bodyText || cfg.htmlContent || 'Double-click to edit text or type "/" to insert church blocks.'}
                </div>
                {cfg.buttonLabel && (
                  <button
                    type="button"
                    onClick={() => !editable && navigateTarget(cfg.url)}
                    style={primaryBtnStyle}
                    className="transition-transform hover:-translate-y-0.5"
                  >
                    {cfg.buttonLabel}
                  </button>
                )}
              </div>
              {cfg.faqItems && cfg.faqItems.length > 0 && (
                <FaqAccordionView
                  sec={sec}
                  editable={editable}
                  colStyle={colStyle}
                  accentColor={accentColor}
                  onInlineUpdateSection={onInlineUpdateSection}
                />
              )}
            </div>
          )}

          {/* MARQUEE SCROLLING BANNER (4 Styles + Direction + Pause on Hover) */}
          {sec.type === 'MARQUEE' && (
            <MarqueeVariantView sec={sec} accentColor={accentColor} themeTokens={themeTokens} />
          )}

          {/* INTERACTIVE CAROUSEL / SLIDE DECK */}
          {sec.type === 'CAROUSEL' && (() => {
            const slides =
              cfg.carouselSlides && cfg.carouselSlides.length > 0
                ? cfg.carouselSlides
                : [
                    {
                      id: 's1',
                      title: 'Gather With Us This Sunday',
                      caption: 'Warm hospitality, inspiring worship, and Scripture for the whole family.',
                      ctaLabel: 'Plan Your Visit',
                      ctaUrl: 'events',
                    },
                    {
                      id: 's2',
                      title: 'Find Your Small Group',
                      caption: 'Build lifelong friendships across neighborhoods every week.',
                      ctaLabel: 'Explore Groups',
                      ctaUrl: 'contact',
                    },
                  ];
            const activeIdx = (carouselIndices[sec.id] || 0) % slides.length;
            const slide = slides[activeIdx];
            return (
              <div className="relative rounded-3xl overflow-hidden shadow-xl border border-current/10">
                <div
                  className="relative min-h-[320px] sm:min-h-[390px] flex items-end p-6 sm:p-10 text-white"
                  style={{
                    backgroundImage: slide.imageUrl
                      ? `linear-gradient(to top, rgba(15,23,42,0.85), rgba(15,23,42,0.2)), url(${slide.imageUrl})`
                      : `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <div className="max-w-xl space-y-3 relative z-10">
                    <h3
                      className="text-2xl sm:text-3xl font-bold leading-tight"
                      style={{ fontFamily: themeTokens.headingFont }}
                    >
                      {slide.title}
                    </h3>
                    <p className="text-sm sm:text-base text-white/85 leading-relaxed">{slide.caption}</p>
                    {slide.ctaLabel && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          if (!editable) navigateTarget(slide.ctaUrl || 'events');
                        }}
                        style={primaryBtnStyle}
                        className="mt-1"
                      >
                        {slide.ctaLabel}
                      </button>
                    )}
                  </div>

                  {slides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setCarouselIndices(prev => ({
                            ...prev,
                            [sec.id]: (activeIdx - 1 + slides.length) % slides.length,
                          }));
                        }}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 text-white backdrop-blur-md flex items-center justify-center"
                        title="Previous slide"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setCarouselIndices(prev => ({
                            ...prev,
                            [sec.id]: (activeIdx + 1) % slides.length,
                          }));
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 text-white backdrop-blur-md flex items-center justify-center"
                        title="Next slide"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <div className="absolute bottom-4 right-5 flex items-center gap-1.5">
                        {slides.map((sl, i) => (
                          <button
                            key={sl.id}
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setCarouselIndices(prev => ({ ...prev, [sec.id]: i }));
                            }}
                            className={`h-2 rounded-full transition-all ${
                              i === activeIdx ? 'w-6 bg-white' : 'w-2 bg-white/45'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {/* IMPACT STATS BENTO GRID */}
          {sec.type === 'STATS_BENTO' && (() => {
            const stats =
              cfg.statsItems && cfg.statsItems.length > 0
                ? cfg.statsItems
                : [
                    { id: 'st1', value: '1,400+', label: 'Weekly Worshippers', description: 'Gathering across services and online' },
                    { id: 'st2', value: '42', label: 'Neighborhood Groups', description: 'Sharing meals, prayer, and Scripture' },
                    { id: 'st3', value: '18,500', label: 'Community Meals Served', description: 'Partnering with local city shelters' },
                  ];
            return (
              <div className={`grid gap-4 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
                {stats.map((st, idx) => (
                  <div
                    key={st.id}
                    style={{
                      ...colStyle,
                      backgroundColor: idx === 0 ? primaryColor : colStyle.backgroundColor,
                      color: idx === 0 ? '#FFFFFF' : undefined,
                    }}
                    className={`p-6 sm:p-7 flex flex-col justify-between gap-4 ${
                      idx === 0 && !isMobileViewport && stats.length >= 4 ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div
                      className="text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight"
                      style={{
                        fontFamily: themeTokens.headingFont,
                        color: idx === 0 ? '#FFFFFF' : accentColor,
                      }}
                    >
                      {st.value}
                    </div>
                    <div>
                      <div className="text-base font-bold">{st.label}</div>
                      {st.description && (
                        <p className="text-xs opacity-75 mt-1 leading-relaxed">{st.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* CONTACT US SECTION */}
          {sec.type === 'CONTACT' && (
            <div className={`grid gap-6 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'}`}>
              <div style={colStyle} className="md:col-span-5 p-6 space-y-4">
                <div className="text-sm font-bold" style={{ fontFamily: themeTokens.headingFont }}>
                  Connect With {churchName}
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentColor }} />
                    <div>
                      <div className="font-semibold">Campus Address</div>
                      <div className="opacity-75 mt-0.5">{normalized.locationAddress}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentColor }} />
                    <div>
                      <div className="font-semibold">Service Times</div>
                      <div className="opacity-75 mt-0.5">{normalized.serviceTimes}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentColor }} />
                    <div>
                      <div className="font-semibold">Office Phone</div>
                      <div className="opacity-75 mt-0.5">{footerConfig.contactPhone || headerConfig.phoneNumber || '(555) 234-8900'}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 shrink-0 mt-0.5" style={{ color: accentColor }} />
                    <div>
                      <div className="font-semibold">Email</div>
                      <div className="opacity-75 mt-0.5">{footerConfig.contactEmail || 'hello@churchcommunity.org'}</div>
                    </div>
                  </div>
                </div>
              </div>
              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (!formName.trim()) return;
                  flashVisitorMsg('Message sent to the church office. We will reply shortly!');
                  setFormName('');
                  setFormEmail('');
                  setFormMessage('');
                }}
                style={colStyle}
                className="md:col-span-7 p-6 space-y-3"
              >
                <div className="text-sm font-bold" style={{ fontFamily: themeTokens.headingFont }}>
                  Send Us a Message
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="Full name"
                    className="h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                  />
                  <input
                    value={formEmail}
                    onChange={e => setFormEmail(e.target.value)}
                    placeholder="Email address"
                    className="h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                  />
                </div>
                <textarea
                  rows={4}
                  value={formMessage}
                  onChange={e => setFormMessage(e.target.value)}
                  placeholder="How can our pastors or ministry team serve you?"
                  className="w-full p-3 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                />
                <button type="submit" style={primaryBtnStyle} className="inline-flex items-center gap-2">
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Message</span>
                </button>
              </form>
            </div>
          )}

          {/* INNER CONTENT BLOCKS (Supports Google Sites-Style Side-by-Side Row Grouping) */}
          {(cfg.innerBlocks || []).length > 0 && (() => {
            const grouped: Array<{ rowGroup?: string; items: PortalInnerBlock[] }> = [];
            for (const ib of cfg.innerBlocks || []) {
              const prev = grouped[grouped.length - 1];
              if (ib.rowGroup && prev && prev.rowGroup === ib.rowGroup) {
                prev.items.push(ib);
              } else {
                grouped.push({ rowGroup: ib.rowGroup, items: [ib] });
              }
            }
            return (
              <div className="mt-6 space-y-4">
                {grouped.map((grp, gi) =>
                  grp.items.length > 1 ? (
                    <div
                      key={grp.rowGroup || `row-${gi}`}
                      className={`grid gap-4 items-start ${
                        isMobileViewport
                          ? 'grid-cols-1'
                          : grp.items.length === 2
                          ? 'grid-cols-1 md:grid-cols-2'
                          : grp.items.length === 3
                          ? 'grid-cols-1 md:grid-cols-3'
                          : 'grid-cols-1 md:grid-cols-4'
                      }`}
                    >
                      {grp.items.map(ib => renderInnerBlock(sec.id, ib, true))}
                    </div>
                  ) : (
                    <React.Fragment key={grp.items[0].id}>
                      {renderInnerBlock(sec.id, grp.items[0], false)}
                    </React.Fragment>
                  )
                )}
              </div>
            );
          })()}

          {/* INLINE SLASH COMMAND TRIGGER & PALETTE */}
          {editable && slashTarget?.sectionId === sec.id && (
            <div
              onClick={e => e.stopPropagation()}
              className="mt-4 max-w-md rounded-2xl bg-white dark:bg-neutral-900 text-slate-900 dark:text-white border border-slate-200 dark:border-neutral-700 shadow-2xl p-3 space-y-2 z-40"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 px-1">
                <span>Insert Church Element (/{slashTarget.filter})</span>
                <button type="button" onClick={() => setSlashTarget(null)}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1 max-h-56 overflow-y-auto">
                {WEBSITE_INNER_TILES.filter(
                  t =>
                    !slashTarget.filter ||
                    t.label.toLowerCase().includes(slashTarget.filter) ||
                    t.slashKey.includes(slashTarget.filter)
                ).map(tile => (
                  <button
                    key={tile.type}
                    type="button"
                    onClick={() => {
                      const nextInner = tile.createDefault(normalized.locationAddress);
                      onInsertInnerBlock?.(sec.id, nextInner);
                      setSlashTarget(null);
                    }}
                    className="flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-neutral-800 text-left text-xs font-medium"
                  >
                    <span>{tile.label}</span>
                    <span className="text-[10px] text-slate-400">/{tile.slashKey}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {ANIMATED_SHAPE_PRESETS.some(p => p.id === cfg.shapePresetId) ? (
          <div
            className={`pointer-events-none absolute inset-0 z-[1] ${
              cfg.shapeAllowOverflow ? 'overflow-visible' : 'overflow-hidden'
            }`}
          >
            <AnimatedShapeBackdrop
              presetId={cfg.shapePresetId}
              color={cfg.shapeColor || primaryColor}
              secondaryColor={cfg.shapeSecondaryColor || accentColor}
              opacity={cfg.shapeOpacity ?? 0.65}
              scale={
                cfg.shapeScale !== undefined
                  ? cfg.shapeScale <= 3
                    ? Math.round(cfg.shapeScale * 100)
                    : cfg.shapeScale
                  : 100
              }
              speed={cfg.shapeMotionSpeed || 'CALM'}
              paused={Boolean(cfg.shapePaused)}
            />
          </div>
        ) : (
          <SectionShapeLayer
            presetId={effectiveShapePresetId}
            primaryColor={cfg.shapeColor || pageSurface}
            secondaryColor={cfg.shapeSecondaryColor || accentColor}
            opacity={cfg.shapeOpacity ?? 1}
            position={cfg.shapePosition}
            motionSpeed={cfg.shapeMotionSpeed === 'FAST' ? 'MEDIUM' : cfg.shapeMotionSpeed || 'CALM'}
            flipX={cfg.shapeFlipX}
            flipY={cfg.shapeFlipY}
          />
        )}
      </section>
    );
  };

  // Dedicated secondary pages (Sermons, Bible, Events, Giving, Prayer, Blogs, Articles, Media, Contact)
  const renderDedicatedPage = () => {
    const subStyle = normalized.subPageStyles?.[activePage];
    const isSubSelected =
      editable && selectedTarget?.kind === 'SUBPAGE' && selectedTarget.pageKey === activePage;

    if (activePage === 'bible') {
      return (
        <WebsiteBibleReader
          themeTokens={themeTokens}
          subPageStyle={subStyle}
          initialLang={votd.language}
          initialVersion={votd.version}
          initialSecondaryLang={votd.secondaryLanguage}
          initialSecondaryVersion={votd.secondaryVersion}
          defaultParallel={Boolean(votd.secondaryLanguage && votd.secondaryVersion)}
          churchName={churchName}
          editable={editable}
          isSelected={isSubSelected}
          onSelectSubPage={() => onSelectTarget?.({ kind: 'SUBPAGE', pageKey: 'bible' })}
          onFeedback={flashVisitorMsg}
        />
      );
    }

    const pageToType: Record<Exclude<WebsitePageKey, 'home' | 'bible'>, PortalWebsiteSection['type']> = {
      sermons: 'SERMONS',
      events: 'EVENTS',
      giving: 'GIVING',
      prayer: 'PRAYER',
      blogs: 'BLOGS',
      articles: 'ARTICLES',
      media: 'MEDIA',
      contact: 'CONTACT',
      profile: 'PEOPLE',
      settings: 'CONTACT',
      notifications: 'CONTACT',
    };

    const synthetic: PortalWebsiteSection = {
      id: `page-${activePage}`,
      type: pageToType[activePage as Exclude<WebsitePageKey, 'home' | 'bible'>],
      title: subStyle?.heroTitle || PAGE_TITLES[activePage],
      subtitle: subStyle?.heroSubtitle || `${churchName} — ${PAGE_TITLES[activePage]}`,
      enabled: true,
      order: 0,
      config: {
        contentWidth: 'REGULAR',
        backgroundColor: subStyle?.backgroundColor || pageSurface,
        columnRadiusPx: subStyle?.cardRadiusPx ?? 16,
      },
    };

    const mapSynthetic: PortalWebsiteSection | null =
      activePage === 'contact'
        ? {
            id: 'page-contact-map',
            type: 'GOOGLE_MAPS',
            title: 'Find Our Campus',
            subtitle: normalized.locationAddress,
            enabled: true,
            order: 1,
            config: {
              contentWidth: 'REGULAR',
              backgroundColor: subStyle?.backgroundColor || softSurface,
              mapAddress: normalized.locationAddress,
              mapHeightPx: 360,
              transportDirections: DEFAULT_TRANSPORT_DIRECTIONS,
            },
          }
        : null;

    return (
      <div
        onClick={e => {
          if (!editable) return;
          e.stopPropagation();
          onSelectTarget?.({ kind: 'SUBPAGE', pageKey: activePage });
        }}
        style={{ backgroundColor: subStyle?.backgroundColor || pageSurface }}
        className={`relative transition-all ${
          editable
            ? isSubSelected
              ? 'ring-2 ring-inset ring-teal-500'
              : 'hover:ring-1 hover:ring-inset hover:ring-teal-400/70 cursor-pointer'
            : ''
        }`}
      >
        {editable && (
          <div className="sticky top-2 right-3 z-20 flex justify-end px-4 pt-2 pointer-events-none">
            <span className="px-2.5 py-1 rounded-full bg-teal-600 text-white text-[10px] font-semibold shadow pointer-events-auto">
              {PAGE_TITLES[activePage]} Page · Click to style in left panel
            </span>
          </div>
        )}
        {subStyle?.showHeroBanner !== false && (
          <div
            className="px-5 sm:px-8 pt-10 pb-6 border-b border-current/10"
            style={{
              background: `linear-gradient(135deg, ${subStyle?.accentColor || primaryColor}14, transparent)`,
            }}
          >
            <div className="max-w-6xl mx-auto">
              <div
                className="text-[11px] font-bold uppercase tracking-[0.18em] mb-1.5"
                style={{ color: subStyle?.accentColor || accentColor }}
              >
                {churchName}
              </div>
              <h1
                className="text-3xl sm:text-4xl font-bold tracking-tight"
                style={{ fontFamily: themeTokens.headingFont }}
              >
                {subStyle?.heroTitle || PAGE_TITLES[activePage]}
              </h1>
              <p className="text-sm opacity-75 mt-2 max-w-2xl">
                {subStyle?.heroSubtitle ||
                  `Explore ${PAGE_TITLES[activePage].toLowerCase()} and connect with our church community.`}
              </p>
            </div>
          </div>
        )}
        {renderSection(synthetic, 0, mapSynthetic ? 2 : 1)}
        {mapSynthetic && renderSection(mapSynthetic, 1, 2)}
      </div>
    );
  };

  const activeHomeSections = useMemo(
    () =>
      [...normalized.sections]
        .filter(s => s.enabled)
        .sort((a, b) => a.order - b.order),
    [normalized.sections]
  );

  const pageShellClass =
    themeTokens.pageLayout === 'BOXED'
      ? 'max-w-6xl mx-auto shadow-xl my-4 rounded-2xl overflow-hidden border border-slate-200/80'
      : themeTokens.pageLayout === 'FRAMED'
      ? 'max-w-7xl mx-auto border-8 border-slate-100 shadow-lg my-4'
      : 'w-full';

  return (
    <div
      ref={canvasTopRef}
      className="min-h-full w-full"
      style={{
        backgroundColor: themeTokens.pageLayout === 'FULL' ? pageSurface : softSurface,
        color: inkColor,
        fontFamily: themeTokens.bodyFont,
      }}
    >
      <div className={`relative ${pageShellClass}`} style={{ backgroundColor: pageSurface }}>
        {/* GLOBAL HEADER (9 Templates + Scroll Effects + Position Modes + Announcement Bar) */}
        {themeTokens.showHeader && (() => {
          const headerPos = headerConfig.position || 'REGULAR';
          if (headerPos === 'HIDDEN') {
            return editable ? (
              <div
                onClick={e => {
                  e.stopPropagation();
                  onSelectTarget?.({ kind: 'HEADER' });
                }}
                className="px-4 py-1.5 bg-slate-100 border-b border-dashed border-slate-300 text-center text-[11px] font-semibold text-slate-600 cursor-pointer hover:bg-slate-200"
              >
                Header is Hidden — Click here to restore or customize in Header Style
              </div>
            ) : null;
          }

          const tpl = headerConfig.template || 'STANDARD';
          const isFrostedGlass = headerPos === 'FROSTED_GLASS';
          const isOver = (headerPos === 'OVER_CONTENT' || isFrostedGlass) && activePage === 'home';
          const scrollEff = headerConfig.scrollEffect || 'STANDARD';
          const isStickyEff =
            isFrostedGlass ||
            scrollEff === 'STICKY' ||
            scrollEff === 'FIXED' ||
            scrollEff === 'FLOATING' ||
            scrollEff === 'DISAPPEAR' ||
            scrollEff === 'FADE_OUT';
          const hideOnScroll = scrollEff === 'DISAPPEAR' && scrollState.hidden && !editable;
          const fadeOnScroll = scrollEff === 'FADE_OUT' && scrollState.y > 60 && !editable;

          const effectiveLogo = headerConfig.customLogoUrl || churchLogo;
          const effectiveTitle = headerConfig.customTitle || churchName;
          const disclaimerPos = headerConfig.disclaimerPosition || 'TOP_OF_HEADER';

          const headerCtaStyle: React.CSSProperties = {
            ...getButtonStyle('PRIMARY', 'SM'),
            ...(headerConfig.ctaBgColor ? { backgroundColor: headerConfig.ctaBgColor, borderColor: 'transparent' } : {}),
            ...(headerConfig.ctaTextColor ? { color: headerConfig.ctaTextColor } : {}),
          };

          const isFloatingPill = tpl === 'FLOATING';
          const isBorderedGrid = tpl === 'BORDERED_GRID';
          const isSplit = tpl === 'SPLIT';
          const isCentered = tpl === 'CENTERED' || tpl === 'STACKED_CENTER';
          const isUtilityBar = tpl === 'UTILITY_BAR';
          const isTwoRowBold = tpl === 'TWO_ROW_BOLD';
          const isMinimalDrawer = tpl === 'MINIMAL' || tpl === 'MINIMAL_DRAWER';

          const computedBg = isFrostedGlass
            ? headerIsDark
              ? 'rgba(15, 23, 42, 0.56)'
              : 'rgba(255, 255, 255, 0.68)'
            : isOver && scrollState.y < 40
            ? isFloatingPill
              ? 'rgba(15, 23, 42, 0.45)'
              : 'transparent'
            : headerConfig.background;
          const computedText = isFrostedGlass
            ? headerIsDark
              ? '#FFFFFF'
              : inkColor
            : isOver && scrollState.y < 40
            ? '#FFFFFF'
            : headerIsDark
            ? '#FFFFFF'
            : inkColor;

          const renderAnnouncementBar = () => {
            if (!headerConfig.showDisclaimer || !headerConfig.disclaimerText) return null;
            return (
              <div
                className="text-center text-xs py-1.5 px-4 font-medium"
                style={{
                  backgroundColor: headerConfig.disclaimerBg || accentColor,
                  color: headerConfig.disclaimerTextColor || '#FFFFFF',
                }}
              >
                {headerConfig.disclaimerText}
              </div>
            );
          };

          const effectiveMenuItems: PortalHeaderMenuItem[] =
            Array.isArray(headerConfig.menuItems) && headerConfig.menuItems.length > 0
              ? headerConfig.menuItems.filter(item => {
                  if (item.hidden) return false;
                  const t = item.target as WebsitePageKey | undefined;
                  if (t && t in PAGE_TITLES && t !== 'home') {
                    if (t === 'contact') return enabledPages.contact !== false;
                    return enabledPages[t] !== false;
                  }
                  return true;
                })
              : [
                  ...visibleNavPages.map(page => ({
                    id: `page-${page}`,
                    label: PAGE_TITLES[page],
                    target: page,
                  })),
                  ...(headerConfig.customLinks || []).map(link => ({
                    id: link.id,
                    label: link.label,
                    target: link.target,
                  })),
                ];

          const adaptiveMaxLinks =
            headerWidth < 680 ? 2 : headerWidth < 840 ? 3 : headerWidth < 1020 ? 4 : headerWidth < 1200 ? 5 : 6;
          const activeMegaItem = openMegaMenuId
            ? effectiveMenuItems.find(item => item.id === openMegaMenuId && item.isMegaMenu)
            : null;

          const handleMenuItemClick = (item: PortalHeaderMenuItem, e: React.MouseEvent) => {
            e.stopPropagation();
            if (item.isMegaMenu) {
              setMoreMenuOpen(false);
              setOpenMegaMenuId(prev => (prev === item.id ? null : item.id));
              return;
            }
            setOpenMegaMenuId(null);
            setMoreMenuOpen(false);
            if (item.target in PAGE_TITLES) {
              onSelectPage(item.target as WebsitePageKey);
            } else {
              navigateTarget(item.target);
            }
          };

          const renderMenuItems = (items: PortalHeaderMenuItem[]) => (
            <>
              {items.map(item => {
                const active = item.target === activePage || openMegaMenuId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={e => handleMenuItemClick(item, e)}
                    className={`inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap transition-colors ${
                      headerConfig.linkStyle === 'PILL' && active
                        ? 'px-3 py-1 rounded-full'
                        : headerConfig.linkStyle === 'UNDERLINE' && active
                        ? 'underline underline-offset-4'
                        : active
                        ? 'font-bold'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={
                      headerConfig.linkStyle === 'PILL' && active
                        ? { backgroundColor: `${accentColor}22`, color: isOver && scrollState.y < 40 ? '#FFFFFF' : accentColor }
                        : active
                        ? { color: isOver && scrollState.y < 40 ? '#FFFFFF' : accentColor }
                        : undefined
                    }
                  >
                    <span>{item.label}</span>
                    {item.isMegaMenu && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${openMegaMenuId === item.id ? 'rotate-180' : ''}`}
                      />
                    )}
                  </button>
                );
              })}
            </>
          );

          const renderMegaMenuPanel = (item: PortalHeaderMenuItem) => {
            const tpl: PortalMegaMenuTemplateId = item.megaMenuTemplate || 'MINISTRIES_GRID';
            return (
              <div
                onClick={e => e.stopPropagation()}
                className="absolute inset-x-4 sm:inset-x-8 top-full mt-2 z-50 max-w-5xl mx-auto rounded-2xl bg-white text-velaza-900 border border-velaza-200 shadow-2xl p-5 sm:p-6 animate-fade-in"
              >
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-velaza-100">
                  <div>
                    <div className="text-sm font-bold text-velaza-900">{item.label}</div>
                    <div className="text-[11px] text-velaza-500">
                      {item.megaMenuSubtitle || `Explore ${churchName} ministries, media, and gatherings`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenMegaMenuId(null)}
                    className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-700 hover:bg-velaza-100"
                    title="Close menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {tpl === 'MINISTRIES_GRID' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      {
                        title: 'Worship & Play',
                        desc: 'Watch Sunday messages, worship sessions, and livestreams.',
                        target: 'sermons' as WebsitePageKey,
                        icon: Play,
                      },
                      {
                        title: 'Community & Events',
                        desc: `${events.length} upcoming gatherings, youth nights, and outreach.`,
                        target: 'events' as WebsitePageKey,
                        icon: Calendar,
                      },
                      {
                        title: 'Prayer & Care',
                        desc: 'Share a prayer request or connect with our pastoral team.',
                        target: 'prayer' as WebsitePageKey,
                        icon: Heart,
                      },
                      {
                        title: 'Bible & Study',
                        desc: 'Read Scripture together with daily devotionals and plans.',
                        target: 'bible' as WebsitePageKey,
                        icon: BookOpen,
                      },
                      {
                        title: 'Generosity & Giving',
                        desc: 'Support local missions, campus care, and global outreach.',
                        target: 'giving' as WebsitePageKey,
                        icon: Sparkles,
                      },
                      {
                        title: 'Plan a Visit',
                        desc: normalized.serviceTimes,
                        target: 'contact' as WebsitePageKey,
                        icon: Compass,
                      },
                    ].map(card => {
                      const Icon = card.icon;
                      return (
                        <button
                          key={card.title}
                          type="button"
                          onClick={() => {
                            onSelectPage(card.target);
                            setOpenMegaMenuId(null);
                          }}
                          className="p-3.5 rounded-xl border border-velaza-100 hover:border-velaza-300 hover:bg-velaza-50/70 text-left transition-all group"
                        >
                          <div className="flex items-center gap-2.5 mb-1">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                              style={{ backgroundColor: primaryColor }}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            <span className="text-xs font-bold text-velaza-900 group-hover:underline">
                              {card.title}
                            </span>
                          </div>
                          <p className="text-[11px] text-velaza-500 leading-relaxed pl-10">{card.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {tpl === 'VISIT_CAMPUS' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
                    <div className="space-y-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-velaza-500">
                        Service Times
                      </div>
                      <div className="text-sm font-bold text-velaza-900">{normalized.serviceTimes}</div>
                      <div className="text-xs text-velaza-600 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: accentColor }} />
                        <span>{normalized.locationAddress}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPage('contact');
                          setOpenMegaMenuId(null);
                        }}
                        className="mt-2 px-4 py-2 rounded-xl text-xs font-semibold text-white"
                        style={{ backgroundColor: primaryColor }}
                      >
                        Plan Your Visit
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-velaza-500">
                        Helpful Links
                      </div>
                      {(['events', 'prayer', 'giving', 'contact'] as WebsitePageKey[]).map(pk => (
                        <button
                          key={pk}
                          type="button"
                          onClick={() => {
                            onSelectPage(pk);
                            setOpenMegaMenuId(null);
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-velaza-700 hover:bg-velaza-50 flex items-center justify-between"
                        >
                          <span>{PAGE_TITLES[pk]}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-velaza-400" />
                        </button>
                      ))}
                    </div>
                    <div className="h-40 rounded-xl overflow-hidden border border-velaza-200 bg-velaza-50">
                      <iframe
                        title="Campus Map Preview"
                        src={buildGoogleMapsEmbedUrl(normalized.locationAddress)}
                        className="w-full h-full border-0"
                        loading="lazy"
                      />
                    </div>
                  </div>
                )}

                {tpl === 'MEDIA_PLAY' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-velaza-500">
                        Play & Resources
                      </div>
                      {(['sermons', 'media', 'blogs', 'bible'] as WebsitePageKey[]).map(pk => (
                        <button
                          key={pk}
                          type="button"
                          onClick={() => {
                            onSelectPage(pk);
                            setOpenMegaMenuId(null);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl border border-velaza-100 hover:bg-velaza-50 text-xs font-semibold text-velaza-800 flex items-center justify-between"
                        >
                          <span>{PAGE_TITLES[pk]}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-velaza-400" />
                        </button>
                      ))}
                    </div>
                    <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {sermons.slice(0, 2).map(s => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            onSelectPage('sermons');
                            setOpenMegaMenuId(null);
                          }}
                          className="rounded-xl overflow-hidden border border-velaza-200 hover:shadow-md transition-all text-left bg-velaza-50/60"
                        >
                          <div className="aspect-video bg-velaza-900 relative overflow-hidden">
                            {s.thumbnailUrl ? (
                              <img src={s.thumbnailUrl} alt={s.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-white/70">
                                <Play className="w-8 h-8" />
                              </div>
                            )}
                          </div>
                          <div className="p-3">
                            <div className="text-xs font-bold text-velaza-900 truncate">{s.title}</div>
                            <div className="text-[11px] text-velaza-500 truncate mt-0.5">{s.speaker}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {tpl === 'QUICK_LINKS_CARD' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="md:col-span-2 grid grid-cols-2 gap-2">
                      {visibleNavPages.slice(0, 8).map(pk => (
                        <button
                          key={pk}
                          type="button"
                          onClick={() => {
                            onSelectPage(pk);
                            setOpenMegaMenuId(null);
                          }}
                          className="px-3 py-2.5 rounded-xl border border-velaza-100 hover:bg-velaza-50 text-left text-xs font-semibold text-velaza-800 flex items-center justify-between"
                        >
                          <span>{PAGE_TITLES[pk]}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-velaza-400" />
                        </button>
                      ))}
                    </div>
                    <div
                      className="rounded-2xl p-4 text-white flex flex-col justify-between gap-3"
                      style={{
                        background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                      }}
                    >
                      <div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                          <Users className="w-3 h-3" /> Welcome Home
                        </span>
                        <div className="text-sm font-bold mt-2">New to {churchName}?</div>
                        <p className="text-[11px] opacity-90 mt-1 leading-relaxed">
                          Join us this Sunday — {normalized.serviceTimes}.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPage('events');
                          setOpenMegaMenuId(null);
                        }}
                        className="w-full py-2 rounded-xl bg-white text-velaza-900 text-xs font-bold hover:opacity-95"
                      >
                        Explore Gatherings
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          };

          return (
            <>
              <div
                onClick={e => {
                  if (!editable) return;
                  e.stopPropagation();
                  onSelectTarget?.({ kind: 'HEADER' });
                }}
                className={`transition-all duration-300 ${
                  isOver
                    ? 'absolute inset-x-0 top-0 z-30'
                    : isStickyEff
                    ? 'sticky top-0 z-30'
                    : 'relative z-30'
                } ${isFloatingPill ? 'px-4 pt-3' : ''} ${
                  hideOnScroll ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0'
                } ${fadeOnScroll ? 'opacity-85 backdrop-blur-md' : ''} ${
                  editable
                    ? selectedTarget?.kind === 'HEADER'
                      ? 'ring-2 ring-inset ring-teal-500'
                      : 'hover:ring-1 hover:ring-inset hover:ring-teal-400/70 cursor-pointer'
                    : ''
                }`}
              >
                {editable && selectedTarget?.kind === 'HEADER' && onOpenEditMenu && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      onOpenEditMenu();
                    }}
                    className="absolute right-3 -bottom-8 z-40 px-2.5 py-1 rounded-lg bg-white text-velaza-900 border border-velaza-200 shadow-lg text-[11px] font-semibold hover:bg-velaza-50 inline-flex items-center gap-1.5"
                  >
                    <Menu className="w-3.5 h-3.5 text-teal-600" />
                    Edit Menu & Mega Menus
                  </button>
                )}

                {disclaimerPos === 'TOP_OF_HEADER' && renderAnnouncementBar()}

                {isUtilityBar && (
                  <div
                    className="px-5 sm:px-8 py-1.5 text-[11px] border-b border-current/10 flex flex-wrap items-center justify-between gap-2"
                    style={{ backgroundColor: primaryColor, color: '#FFFFFF' }}
                  >
                    <span className="opacity-90">{normalized.serviceTimes}</span>
                    <div className="flex items-center gap-3">
                      {headerConfig.phoneNumber && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {headerConfig.phoneNumber}
                        </span>
                      )}
                      <span className="opacity-85 hidden sm:inline">{normalized.locationAddress}</span>
                    </div>
                  </div>
                )}

                <header
                  ref={headerRef}
                  style={{
                    backgroundColor: computedBg,
                    color: computedText,
                    borderBottomWidth: isFloatingPill ? undefined : `${headerConfig.borderPx}px`,
                    borderWidth: isFloatingPill || isBorderedGrid ? `${Math.max(1, headerConfig.borderPx)}px` : undefined,
                    borderStyle: 'solid',
                    borderColor: isOver || headerIsDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.1)',
                    borderRadius: isFloatingPill ? `${Math.max(20, headerConfig.radiusPx)}px` : `${headerConfig.radiusPx}px`,
                    boxShadow: getShadowCss(headerConfig.shadow, themeTokens),
                    backdropFilter: isFrostedGlass
                      ? 'blur(18px) saturate(1.4)'
                      : isFloatingPill || isOver
                      ? 'blur(14px)'
                      : undefined,
                    WebkitBackdropFilter: isFrostedGlass
                      ? 'blur(18px) saturate(1.4)'
                      : isFloatingPill || isOver
                      ? 'blur(14px)'
                      : undefined,
                  }}
                  className={`${
                    isFloatingPill
                      ? 'max-w-5xl mx-auto px-5 py-2.5'
                      : fadeOnScroll
                      ? 'px-5 sm:px-8 py-2'
                      : 'px-5 sm:px-8 py-3.5'
                  } transition-all relative`}
                >
                  <div
                    className={`${getWidthClass(headerConfig.contentWidth)} flex items-center ${
                      isCentered && !isMobileViewport
                        ? 'flex-col gap-3'
                        : isTwoRowBold && !isMobileViewport
                        ? 'flex-col gap-3'
                        : 'justify-between gap-4'
                    }`}
                  >
                    {/* Top row or main flex */}
                    <div className={`flex items-center justify-between gap-4 ${isCentered || isTwoRowBold ? 'w-full' : 'shrink-0'}`}>
                      {/* Split left nav */}
                      {isSplit && !isMobileViewport && (
                        <nav className="hidden md:flex items-center gap-4">
                          {renderMenuItems(effectiveMenuItems.slice(0, 3))}
                        </nav>
                      )}

                      {/* Brand Zone */}
                      <div
                        onClick={e => {
                          if (editable) return;
                          e.stopPropagation();
                          onSelectPage('home');
                        }}
                        className={`flex items-center gap-2.5 shrink-0 ${
                          isCentered ? 'mx-auto' : ''
                        } ${!editable ? 'cursor-pointer' : ''}`}
                      >
                        {headerConfig.showLogo && effectiveLogo && (
                          <img
                            src={effectiveLogo}
                            alt={effectiveTitle}
                            className="w-8 h-8 rounded-lg object-contain bg-transparent"
                          />
                        )}
                        {headerConfig.showTitle && (
                          <span
                            contentEditable={editable}
                            suppressContentEditableWarning
                            onClick={e => editable && e.stopPropagation()}
                            onBlur={e =>
                              editable &&
                              onUpdateHeader?.({ customTitle: e.currentTarget.textContent || churchName })
                            }
                            className={`text-base font-bold tracking-tight whitespace-nowrap outline-none ${
                              editable ? 'hover:ring-1 hover:ring-teal-400 rounded px-1 -mx-1' : ''
                            }`}
                            style={{ fontFamily: themeTokens.headingFont }}
                          >
                            {effectiveTitle}
                          </span>
                        )}
                      </div>

                      {/* Two-Row Bold right actions on top row */}
                      {isTwoRowBold && !isMobileViewport && (
                        <div className="flex items-center gap-2.5">
                          {headerConfig.showPhone && (
                            <span className="text-xs font-semibold inline-flex items-center gap-1 opacity-85">
                              <Phone className="w-3.5 h-3.5" />
                              {headerConfig.phoneNumber || '(555) 234-8900'}
                            </span>
                          )}
                          {headerConfig.showCta && (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                navigateTarget(headerConfig.ctaUrl || 'events');
                              }}
                              style={headerCtaStyle}
                              className="whitespace-nowrap"
                            >
                              {headerConfig.ctaLabel || 'Plan a Visit'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Desktop Nav Links (Adaptive Width + Overflow More Dropdown + Mega Menus) */}
                    {!isMobileViewport && !isMinimalDrawer && !isSplit && (() => {
                      const primaryLinks = effectiveMenuItems.slice(0, adaptiveMaxLinks);
                      const overflowLinks = effectiveMenuItems.slice(adaptiveMaxLinks);
                      return (
                        <nav
                          className={`hidden md:flex items-center gap-4 min-w-0 ${
                            isTwoRowBold
                              ? 'w-full pt-2.5 border-t border-current/10 justify-center'
                              : isBorderedGrid
                              ? 'flex-1 justify-center divide-x divide-current/15 [&>button]:px-3'
                              : `flex-1 ${
                                  headerConfig.desktopMenuAlign === 'LEFT'
                                    ? 'justify-start'
                                    : headerConfig.desktopMenuAlign === 'RIGHT'
                                    ? 'justify-end'
                                    : 'justify-center'
                                }`
                          }`}
                        >
                          {renderMenuItems(primaryLinks)}
                          {overflowLinks.length > 0 && (
                            <div className="relative">
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  setOpenMegaMenuId(null);
                                  setMoreMenuOpen(prev => !prev);
                                }}
                                className="inline-flex items-center gap-1 text-sm font-medium whitespace-nowrap opacity-80 hover:opacity-100"
                              >
                                <span>More</span>
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`} />
                              </button>
                              {moreMenuOpen && (
                                <div
                                  onClick={e => e.stopPropagation()}
                                  className="absolute right-0 top-full mt-2 w-48 rounded-xl bg-white text-velaza-900 border border-velaza-200 shadow-xl py-1.5 z-50"
                                >
                                  {overflowLinks.map(item => (
                                    <button
                                      key={item.id}
                                      type="button"
                                      onClick={e => handleMenuItemClick(item, e)}
                                      className={`w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-velaza-50 flex items-center justify-between ${
                                        activePage === item.target ? 'font-bold text-teal-600' : ''
                                      }`}
                                    >
                                      <span>{item.label}</span>
                                      {item.isMegaMenu && <ChevronRight className="w-3 h-3 text-velaza-400" />}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </nav>
                      );
                    })()}

                    {/* Split right nav */}
                    {isSplit && !isMobileViewport && (
                      <nav className="hidden md:flex items-center gap-4">
                        {renderMenuItems(effectiveMenuItems.slice(3, 6))}
                      </nav>
                    )}

                    {/* Right Actions */}
                    {(!isTwoRowBold || isMobileViewport) && (
                      <div className="flex items-center gap-2 shrink-0">
                        {headerConfig.showPhone && !isMobileViewport && (
                          <span className="hidden xl:inline-flex items-center gap-1.5 text-xs font-semibold opacity-85 mr-1">
                            <Phone className="w-3.5 h-3.5" />
                            <span>{headerConfig.phoneNumber || '(555) 234-8900'}</span>
                          </span>
                        )}
                        {headerConfig.showSocial && !isMobileViewport && (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                setHeaderSocialOpen(prev => !prev);
                              }}
                              className="p-2 rounded-lg hover:bg-black/5 inline-flex items-center gap-1"
                              title="Church social channels"
                            >
                              <Share2 className="w-4 h-4" />
                            </button>
                            {headerSocialOpen && (
                              <div
                                onClick={e => e.stopPropagation()}
                                className="absolute right-0 top-full mt-2 w-52 rounded-xl bg-white dark:bg-neutral-900 text-slate-900 dark:text-white border border-slate-200 dark:border-neutral-700 shadow-xl p-2 space-y-1 z-50"
                              >
                                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Connect With Us
                                </div>
                                {(footerConfig.socialLinks || DEFAULT_SOCIAL_NETWORKS || [])
                                  .filter(s => !s.hidden)
                                  .map(s => {
                                    const meta = getSocialPlatformMeta(s.platform);
                                    return (
                                      <a
                                        key={`${s.platform}-${s.url}`}
                                        href={editable ? undefined : s.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={e => {
                                          if (editable) e.preventDefault();
                                          setHeaderSocialOpen(false);
                                        }}
                                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 text-xs font-semibold"
                                      >
                                        <span
                                          className="w-6 h-6 rounded-full flex items-center justify-center text-white shrink-0"
                                          style={{ backgroundColor: meta.brandColor }}
                                        >
                                          <SocialBrandIcon platform={s.platform} size={13} />
                                        </span>
                                        <span className="truncate">{meta.label}</span>
                                      </a>
                                    );
                                  })}
                              </div>
                            )}
                          </div>
                        )}
                        {headerConfig.showSearch && !isMobileViewport && (
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setSearchOpen(prev => !prev);
                            }}
                            className="p-2 rounded-lg hover:bg-black/5"
                            title="Search site"
                          >
                            <Search className="w-4 h-4" />
                          </button>
                        )}
                        {headerConfig.showSignIn && !isMobileViewport && (
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setMemberSignedIn(prev => !prev);
                              flashVisitorMsg(memberSignedIn ? 'Signed out of member portal' : 'Signed in as Church Member');
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-current/20 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-current/5 whitespace-nowrap"
                          >
                            {memberSignedIn ? <LogOut className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
                            <span>{memberSignedIn ? 'Member' : 'Sign In'}</span>
                          </button>
                        )}
                        {headerConfig.showCta && !isMobileViewport && (
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              navigateTarget(headerConfig.ctaUrl || 'events');
                            }}
                            style={headerCtaStyle}
                            className="whitespace-nowrap transition-transform hover:-translate-y-0.5"
                          >
                            {headerConfig.ctaLabel || 'Plan a Visit'}
                          </button>
                        )}
                        {(isMobileViewport || isMinimalDrawer || visibleNavPages.length > 7) && (
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setMobileMenuOpen(prev => !prev);
                            }}
                            className={`p-2 rounded-lg hover:bg-black/5 ${
                              isMinimalDrawer ? 'inline-flex' : 'md:hidden'
                            }`}
                            style={{ display: isMobileViewport || isMinimalDrawer ? 'inline-flex' : undefined }}
                            title="Open menu"
                          >
                            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {searchOpen && (
                    <div className="mt-3 max-w-md mx-auto">
                      <input
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Search sermons, events, blogs..."
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-900 bg-white"
                      />
                    </div>
                  )}

                  {/* Mobile / Minimal Slide Drawer (LEFT / RIGHT / TOP) */}
                  {mobileMenuOpen && (
                    <div
                      className={`mt-3 pt-3 border-t border-current/15 flex flex-col gap-1.5 animate-fade-in ${
                        headerConfig.mobileDrawerSide === 'LEFT'
                          ? 'items-start text-left'
                          : headerConfig.mobileDrawerSide === 'TOP'
                          ? 'items-center text-center py-4'
                          : 'items-end text-right'
                      }`}
                    >
                      {effectiveMenuItems.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            if (item.target in PAGE_TITLES) {
                              onSelectPage(item.target as WebsitePageKey);
                            } else {
                              navigateTarget(item.target);
                            }
                            setMobileMenuOpen(false);
                          }}
                          className={`px-3 py-1.5 text-sm font-medium ${
                            activePage === item.target ? 'font-bold' : 'opacity-80'
                          }`}
                          style={activePage === item.target ? { color: accentColor } : undefined}
                        >
                          {item.label}
                        </button>
                      ))}
                      {headerConfig.showCta && (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            navigateTarget(headerConfig.ctaUrl || 'events');
                            setMobileMenuOpen(false);
                          }}
                          style={headerCtaStyle}
                          className="mt-2"
                        >
                          {headerConfig.ctaLabel || 'Plan a Visit'}
                        </button>
                      )}
                    </div>
                  )}

                  {activeMegaItem && !isMobileViewport && renderMegaMenuPanel(activeMegaItem)}
                </header>

                {disclaimerPos === 'BOTTOM_OF_HEADER' && renderAnnouncementBar()}
              </div>

              {/* Fixed Bottom Screen Overlay Announcement Bar */}
              {headerConfig.showDisclaimer &&
                headerConfig.disclaimerText &&
                disclaimerPos === 'BOTTOM_OVERLAY' &&
                !disclaimerDismissed && (
                  <div
                    className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-[180] max-w-2xl px-4 py-2.5 rounded-2xl shadow-2xl flex items-center justify-between gap-3 text-xs font-semibold"
                    style={{
                      backgroundColor: headerConfig.disclaimerBg || primaryColor,
                      color: headerConfig.disclaimerTextColor || '#FFFFFF',
                    }}
                  >
                    <span>{headerConfig.disclaimerText}</span>
                    <button
                      type="button"
                      onClick={() => setDisclaimerDismissed(true)}
                      className="p-1 rounded-lg hover:bg-white/15 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
            </>
          );
        })()}

        {/* PAGE BODY */}
        <main className="min-h-[420px]">
          {activePage === 'home' ? (
            activeHomeSections.length === 0 ? (
              <div
                onDragOver={e => {
                  if (!editable) return;
                  e.preventDefault();
                  setDropZoneIdx(0);
                }}
                onDragLeave={() => setDropZoneIdx(null)}
                onDrop={e => editable && handleDropAt(e, 0)}
                className={`py-24 text-center space-y-2 text-slate-500 transition-colors ${
                  dropZoneIdx === 0 ? 'bg-teal-50/70 ring-2 ring-inset ring-teal-500' : ''
                }`}
              >
                <Layers className="w-8 h-8 mx-auto opacity-40" />
                <div className="text-sm font-semibold">Your page is empty</div>
                <div className="text-xs">Drag or click any church block from the left toolbar to start building.</div>
              </div>
            ) : (
              <div>
                {(() => {
                  const draggedMeta = draggingBlockType
                    ? CHURCH_SECTION_22_CATALOG.find(c => c.type === draggingBlockType)
                    : null;
                  const renderLiveDropPreview = (labelFallback: string) => (
                    <div className="w-full max-w-2xl mx-4 rounded-2xl border-2 border-dashed border-teal-500 bg-white/95 dark:bg-neutral-900/95 shadow-2xl px-4 py-3 flex items-center justify-between gap-4 animate-pulse">
                      <div className="flex items-center gap-3 min-w-0">
                        {draggedMeta ? (
                          <span
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                            style={{ backgroundColor: draggedMeta.accent }}
                          >
                            <draggedMeta.icon className="w-4 h-4" />
                          </span>
                        ) : (
                          <span className="w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center text-white shrink-0">
                            <Layers className="w-4 h-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {draggedMeta ? `Live Preview · ${draggedMeta.label}` : labelFallback}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-neutral-400 truncate">
                            {draggedMeta?.shortDesc || 'Release mouse button to place this section right here'}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-teal-600 text-white text-[10px] font-bold shrink-0">
                        Drop Here
                      </span>
                    </div>
                  );

                  return (
                    <>
                      {activeHomeSections.map((sec, idx) => (
                        <React.Fragment key={sec.id}>
                          {editable && (
                            <div
                              onDragOver={e => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDropZoneIdx(idx);
                              }}
                              onDragLeave={() => {
                                if (dropZoneIdx === idx) setDropZoneIdx(null);
                              }}
                              onDrop={e => handleDropAt(e, idx)}
                              className={`relative transition-all flex items-center justify-center ${
                                dropZoneIdx === idx
                                  ? 'py-4 bg-teal-500/10 border-y-2 border-dashed border-teal-500 z-30'
                                  : draggingBlockType
                                  ? 'h-5 -my-1.5 z-20 hover:bg-teal-500/10'
                                  : 'h-2 -my-1 z-20'
                              }`}
                            >
                              {dropZoneIdx === idx && renderLiveDropPreview('Drop section here')}
                            </div>
                          )}
                          {renderSection(sec, idx, activeHomeSections.length)}
                        </React.Fragment>
                      ))}
                      {editable && (
                        <div
                          onDragOver={e => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDropZoneIdx(activeHomeSections.length);
                          }}
                          onDragLeave={() => {
                            if (dropZoneIdx === activeHomeSections.length) setDropZoneIdx(null);
                          }}
                          onDrop={e => handleDropAt(e, activeHomeSections.length)}
                          className={`transition-all flex items-center justify-center ${
                            dropZoneIdx === activeHomeSections.length
                              ? 'py-5 bg-teal-500/10 border-y-2 border-dashed border-teal-500'
                              : 'h-12 border-t border-dashed border-slate-200/70 text-[11px] text-slate-400 hover:bg-slate-50/70'
                          }`}
                        >
                          {dropZoneIdx === activeHomeSections.length ? (
                            renderLiveDropPreview('Drop section at bottom')
                          ) : (
                            <span>Drag any of the 22 church sections from the left toolbar and release here</span>
                          )}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )
          ) : (
            renderDedicatedPage()
          )}
        </main>

        {/* GLOBAL FOOTER (8 Templates + Direct Editable Text + Social Media Block) */}
        {!isFooterHiddenOnCurrentPage && (() => {
          const ftpl = footerConfig.template || 'MULTI_COLUMN';
          const isRoundedCard = ftpl === 'ROUNDED_CONTAINER' || ftpl === 'ROUNDED_CARD';
          const isBento = ftpl === 'BENTO_CARDS';
          const isDiagonal = ftpl === 'DIAGONAL_SPLIT';
          const isEditorial = ftpl === 'EDITORIAL_CARDS' || ftpl === 'EDITORIAL_GRID';
          const isCenteredOrMin = ftpl === 'CENTERED' || ftpl === 'MINIMAL';

          const footerSocials = (footerConfig.socialLinks || DEFAULT_SOCIAL_NETWORKS || []).filter(s => !s.hidden);
          const footerLogoUrl = footerConfig.customLogoUrl || churchLogo;
          const renderFooterBrandLogo = (centered = false) => {
            if (footerConfig.showLogo === false) return null;
            if (footerLogoUrl) {
              return (
                <img
                  src={footerLogoUrl}
                  alt={churchName}
                  className={`w-10 h-10 rounded-xl object-contain bg-transparent ${centered ? 'mx-auto' : ''}`}
                />
              );
            }
            return (
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-sm ${
                  centered ? 'mx-auto' : ''
                }`}
                style={{ backgroundColor: accentColor }}
              >
                {(churchName || 'C').charAt(0).toUpperCase()}
              </div>
            );
          };

          const renderFooterSocials = () => {
            if (footerSocials.length === 0) return null;
            const layout = footerConfig.socialLayout || 'DISK';
            const sizePx = footerConfig.socialSizePx || 36;
            const useBrand = footerConfig.socialBrandColors !== false && footerConfig.socialUseBrandColor !== false;
            return (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {footerSocials.map(s => {
                  const meta = getSocialPlatformMeta(s.platform);
                  const color = useBrand ? meta.brandColor : footerConfig.socialBgColor || accentColor;
                  const isOutline = layout === 'OUTLINE';
                  const isPlain = layout === 'PLAIN';
                  const isTextOnly = layout === 'TEXT_ONLY';
                  const iconOnly = layout === 'DISK' || layout === 'SQUARE';
                  return (
                    <a
                      key={`${s.platform}-${s.url}`}
                      href={editable ? undefined : s.url}
                      onClick={e => {
                        e.stopPropagation();
                        if (editable) e.preventDefault();
                      }}
                      target="_blank"
                      rel="noreferrer"
                      title={meta.label}
                      className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold transition-transform hover:-translate-y-0.5"
                      style={{
                        width: iconOnly ? `${sizePx}px` : undefined,
                        height: isTextOnly ? 'auto' : `${sizePx}px`,
                        padding: isTextOnly ? '2px 6px' : iconOnly ? '0' : '0 12px',
                        borderRadius: layout === 'DISK' || layout === 'PILL' ? '999px' : layout === 'SQUARE' ? '8px' : '8px',
                        backgroundColor: isOutline || isPlain || isTextOnly ? 'transparent' : color,
                        color: isOutline || isPlain || isTextOnly ? (footerIsDark ? '#FFFFFF' : color) : '#FFFFFF',
                        border: isOutline ? `1.5px solid ${color}` : 'none',
                        textDecoration: isTextOnly ? 'underline' : 'none',
                      }}
                    >
                      {!isTextOnly && (
                        <SocialBrandIcon platform={s.platform} size={Math.max(14, Math.round(sizePx * 0.46))} />
                      )}
                      {(!iconOnly || isTextOnly) && <span>{meta.label}</span>}
                    </a>
                  );
                })}
              </div>
            );
          };

          const aboutTitle = footerConfig.aboutTitle || churchName;
          const aboutText = footerConfig.aboutText || normalized.tagline;
          const contactAddress = footerConfig.contactAddress || normalized.locationAddress;
          const contactPhone = footerConfig.contactPhone || headerConfig.phoneNumber || '(555) 234-8900';
          const contactEmail = footerConfig.contactEmail || 'hello@churchcommunity.org';

          return (
            <div className={isRoundedCard ? 'px-4 sm:px-8 py-6 bg-velaza-50/60' : ''}>
              <footer
                onClick={e => {
                  if (!editable) return;
                  e.stopPropagation();
                  onSelectTarget?.({ kind: 'FOOTER' });
                }}
                style={{
                  backgroundColor: footerConfig.background,
                  backgroundImage: isDiagonal
                    ? `linear-gradient(124deg, ${footerConfig.background} 0%, ${footerConfig.background} 57%, ${primaryColor} 57.3%, ${primaryColor} 100%)`
                    : undefined,
                  color: footerIsDark || isDiagonal ? '#F8FAFC' : inkColor,
                  borderTopWidth: isRoundedCard ? undefined : `${footerConfig.borderPx}px`,
                  borderWidth: isRoundedCard ? `${Math.max(1, footerConfig.borderPx)}px` : undefined,
                  borderStyle: 'solid',
                  borderColor: footerIsDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.1)',
                  borderRadius: isRoundedCard ? `${Math.max(28, footerConfig.radiusPx)}px` : `${footerConfig.radiusPx}px`,
                  boxShadow: isRoundedCard
                    ? '0 20px 50px -15px rgba(15,23,42,0.18)'
                    : getShadowCss(footerConfig.shadow, themeTokens),
                }}
                className={`px-5 sm:px-8 ${isDiagonal ? 'py-12' : 'py-10'} transition-all ${
                  isRoundedCard ? 'max-w-6xl mx-auto' : ''
                } ${
                  editable
                    ? selectedTarget?.kind === 'FOOTER'
                      ? 'ring-2 ring-inset ring-teal-500'
                      : 'hover:ring-1 hover:ring-inset hover:ring-teal-400/70 cursor-pointer'
                    : ''
                }`}
              >
                <div className={`${getWidthClass(footerConfig.contentWidth)} space-y-8`}>
                  {isCenteredOrMin ? (
                    <div className="text-center space-y-4">
                      {renderFooterBrandLogo(true)}
                      <div
                        contentEditable={editable}
                        suppressContentEditableWarning
                        onClick={e => editable && e.stopPropagation()}
                        onBlur={e => editable && onUpdateFooter?.({ aboutTitle: e.currentTarget.textContent || churchName })}
                        className="text-xl font-bold outline-none"
                        style={{ fontFamily: themeTokens.headingFont }}
                      >
                        {aboutTitle}
                      </div>
                      <p
                        contentEditable={editable}
                        suppressContentEditableWarning
                        onClick={e => editable && e.stopPropagation()}
                        onBlur={e => editable && onUpdateFooter?.({ aboutText: e.currentTarget.textContent || '' })}
                        className="text-xs opacity-75 max-w-md mx-auto outline-none"
                      >
                        {aboutText}
                      </p>
                      <div className="flex flex-wrap justify-center gap-4 text-xs font-medium">
                        {visibleNavPages.slice(0, 7).map(p => (
                          <button
                            key={p}
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              onSelectPage(p);
                            }}
                            className="opacity-75 hover:opacity-100"
                          >
                            {PAGE_TITLES[p]}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-center">{renderFooterSocials()}</div>
                    </div>
                  ) : isDiagonal ? (
                    <div className={`grid gap-8 items-center ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'}`}>
                      <div className="md:col-span-7 space-y-3 pr-2">
                        {renderFooterBrandLogo(false)}
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ aboutTitle: e.currentTarget.textContent || churchName })}
                          className="text-2xl font-bold outline-none"
                          style={{ fontFamily: themeTokens.headingFont }}
                        >
                          {aboutTitle}
                        </div>
                        <p
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ aboutText: e.currentTarget.textContent || '' })}
                          className="text-xs opacity-80 leading-relaxed max-w-md outline-none"
                        >
                          {aboutText}
                        </p>
                        <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium">
                          {visibleNavPages.slice(0, 6).map(p => (
                            <button
                              key={p}
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                onSelectPage(p);
                              }}
                              className="opacity-80 hover:opacity-100 underline-offset-4 hover:underline"
                            >
                              {PAGE_TITLES[p]}
                            </button>
                          ))}
                        </div>
                        {renderFooterSocials()}
                      </div>
                      <div className="md:col-span-5 p-5 rounded-2xl bg-black/15 backdrop-blur-sm border border-white/15 space-y-2.5 text-white">
                        <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                          Visit & Connect
                        </div>
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ contactAddress: e.currentTarget.textContent || '' })}
                          className="text-xs font-medium outline-none"
                        >
                          {contactAddress}
                        </div>
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ contactPhone: e.currentTarget.textContent || '' })}
                          className="text-xs opacity-85 outline-none"
                        >
                          {contactPhone}
                        </div>
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ contactEmail: e.currentTarget.textContent || '' })}
                          className="text-xs opacity-85 outline-none"
                        >
                          {contactEmail}
                        </div>
                        <div className="text-[11px] opacity-75 pt-1 border-t border-white/15">
                          {normalized.serviceTimes}
                        </div>
                      </div>
                    </div>
                  ) : isBento || isEditorial ? (
                    <div className={`grid gap-4 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
                      <div className="p-5 rounded-2xl border border-current/12 bg-current/[0.04] space-y-2.5">
                        {renderFooterBrandLogo(false)}
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ aboutTitle: e.currentTarget.textContent || churchName })}
                          className="text-lg font-bold outline-none"
                          style={{ fontFamily: themeTokens.headingFont }}
                        >
                          {aboutTitle}
                        </div>
                        <p
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ aboutText: e.currentTarget.textContent || '' })}
                          className="text-xs opacity-75 leading-relaxed outline-none"
                        >
                          {aboutText}
                        </p>
                        {renderFooterSocials()}
                      </div>
                      <div className="p-5 rounded-2xl border border-current/12 bg-current/[0.04] space-y-2.5">
                        <div className="text-xs font-semibold uppercase tracking-wider opacity-60">Quick Links</div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          {visibleNavPages.map(p => (
                            <button
                              key={p}
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                onSelectPage(p);
                              }}
                              className="text-left opacity-80 hover:opacity-100"
                            >
                              {PAGE_TITLES[p]}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="p-5 rounded-2xl border border-current/12 bg-current/[0.04] space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wider opacity-60">Visit & Contact</div>
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ contactAddress: e.currentTarget.textContent || '' })}
                          className="text-xs opacity-85 outline-none"
                        >
                          {contactAddress}
                        </div>
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ contactPhone: e.currentTarget.textContent || '' })}
                          className="text-xs opacity-75 outline-none"
                        >
                          {contactPhone}
                        </div>
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ contactEmail: e.currentTarget.textContent || '' })}
                          className="text-xs opacity-75 outline-none"
                        >
                          {contactEmail}
                        </div>
                        <div className="text-[11px] opacity-65 pt-1">{normalized.serviceTimes}</div>
                      </div>
                    </div>
                  ) : (
                    <div className={`grid gap-8 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
                      <div className="space-y-2.5">
                        {renderFooterBrandLogo(false)}
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ aboutTitle: e.currentTarget.textContent || churchName })}
                          className="text-lg font-bold outline-none"
                          style={{ fontFamily: themeTokens.headingFont }}
                        >
                          {aboutTitle}
                        </div>
                        <p
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ aboutText: e.currentTarget.textContent || '' })}
                          className="text-xs opacity-75 leading-relaxed outline-none"
                        >
                          {aboutText}
                        </p>
                        <div className="text-xs opacity-75">{normalized.serviceTimes}</div>
                        {renderFooterSocials()}
                      </div>
                      <div className="space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wider opacity-60">
                          Explore
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-xs">
                          {visibleNavPages.map(p => (
                            <button
                              key={p}
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                onSelectPage(p);
                              }}
                              className="text-left opacity-75 hover:opacity-100"
                            >
                              {PAGE_TITLES[p]}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wider opacity-60">
                          Visit Us
                        </div>
                        <div
                          contentEditable={editable}
                          suppressContentEditableWarning
                          onClick={e => editable && e.stopPropagation()}
                          onBlur={e => editable && onUpdateFooter?.({ contactAddress: e.currentTarget.textContent || '' })}
                          className="text-xs opacity-80 outline-none"
                        >
                          {contactAddress}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs opacity-75">
                          <span
                            contentEditable={editable}
                            suppressContentEditableWarning
                            onClick={e => editable && e.stopPropagation()}
                            onBlur={e => editable && onUpdateFooter?.({ contactPhone: e.currentTarget.textContent || '' })}
                            className="outline-none"
                          >
                            {contactPhone}
                          </span>
                          <span>·</span>
                          <span
                            contentEditable={editable}
                            suppressContentEditableWarning
                            onClick={e => editable && e.stopPropagation()}
                            onBlur={e => editable && onUpdateFooter?.({ contactEmail: e.currentTarget.textContent || '' })}
                            className="outline-none"
                          >
                            {contactEmail}
                          </span>
                        </div>
                        {ftpl === 'CONTACT_MAP' && (
                          <div className="h-28 rounded-xl overflow-hidden border border-slate-200/50 mt-2">
                            <iframe
                              title="Footer Map"
                              src={buildGoogleMapsEmbedUrl(contactAddress)}
                              className="w-full h-full border-0"
                              loading="lazy"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="pt-5 border-t border-current/10 flex flex-wrap items-center justify-between gap-3 text-xs opacity-70">
                    <div
                      contentEditable={editable && footerConfig.showCopyright}
                      suppressContentEditableWarning
                      onClick={e => editable && e.stopPropagation()}
                      onBlur={e => editable && onUpdateFooter?.({ copyrightText: e.currentTarget.textContent || '' })}
                      className="outline-none"
                    >
                      {footerConfig.showCopyright &&
                        (footerConfig.copyrightText || `© ${new Date().getFullYear()} ${churchName}. All rights reserved.`)}
                    </div>
                    {footerConfig.showScrollTop && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          canvasTopRef.current?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 font-semibold hover:opacity-100"
                      >
                        <ArrowUp className="w-3.5 h-3.5" /> Back to Top
                      </button>
                    )}
                  </div>
                </div>
              </footer>
            </div>
          );
        })()}
      </div>

      {/* SERMON VIDEO PLAYER MODAL */}
      {activeSermonVideo && (
        <div
          onClick={() => setActiveSermonVideo(null)}
          className="fixed inset-0 z-[205] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-3xl rounded-2xl overflow-hidden bg-slate-950 text-white shadow-2xl border border-white/10"
          >
            <div className="px-5 py-3.5 flex items-center justify-between border-b border-white/10">
              <div className="min-w-0">
                <div className="text-[11px] text-white/60">
                  {activeSermonVideo.series || 'Sunday Message'} · {activeSermonVideo.speaker}
                </div>
                <div className="text-sm font-bold truncate">{activeSermonVideo.title}</div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSermonVideo(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              {extractYouTubeEmbedUrl(activeSermonVideo.youtubeLiveUrl || activeSermonVideo.videoUrl) ? (
                <iframe
                  src={extractYouTubeEmbedUrl(activeSermonVideo.youtubeLiveUrl || activeSermonVideo.videoUrl)!}
                  title={activeSermonVideo.title}
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/70 p-6 text-center">
                  <Play className="w-10 h-10 opacity-70" />
                  <div className="text-sm font-semibold">{activeSermonVideo.title}</div>
                  <div className="text-xs opacity-70">Add a YouTube or Vimeo link to this sermon to stream directly.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX MODAL */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[200] bg-black/85 flex items-center justify-center p-6"
        >
          <img
            src={lightboxImage.url}
            alt={lightboxImage.alt || 'Preview'}
            className="max-w-full max-h-[85vh] rounded-xl object-contain"
          />
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* BLOG / ARTICLE READER MODAL */}
      {readerItem && (
        <div
          onClick={() => setReaderItem(null)}
          className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white text-slate-900 p-6 sm:p-8 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">{readerItem.meta}</div>
                <h2 className="text-2xl font-bold mt-1" style={{ fontFamily: themeTokens.headingFont }}>
                  {readerItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReaderItem(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {readerItem.image && (
              <img src={readerItem.image} alt={readerItem.title} className="w-full h-56 object-cover rounded-xl" />
            )}
            <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {readerItem.body}
            </div>
          </div>
        </div>
      )}

      {/* VISITOR ACTION FEEDBACK */}
      {visitorFeedback && (
        <div className="fixed bottom-5 right-5 z-[210] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl">
          {visitorFeedback}
        </div>
      )}
    </div>
  );
};

export const StandalonePublicWebsite: React.FC<
  Omit<WebsiteCanvasRendererProps, 'activePage' | 'onSelectPage' | 'editable' | 'standalonePublicSite'>
> = props => {
  const [page, setPage] = useState<WebsitePageKey>('home');
  return (
    <WebsiteCanvasRenderer
      {...props}
      activePage={page}
      onSelectPage={setPage}
      editable={false}
      standalonePublicSite={true}
    />
  );
};
