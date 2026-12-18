import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Bell,
  Bold,
  Bookmark,
  BringToFront,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Code2,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Globe,
  Grid3X3,
  GripVertical,
  Hash,
  HeartHandshake,
  HelpCircle,
  Image as ImageIcon,
  Italic,
  Layers,
  LayoutGrid,
  ListChecks,
  MapPin,
  Menu,
  Minus,
  Monitor,
  MousePointerClick,
  Move,
  Palette,
  Play,
  Plus,
  Quote,
  Redo2,
  RotateCcw,
  Save,
  SendToBack,
  Share2,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Tablet,
  Trash2,
  Type,
  Underline,
  Undo2,
  Upload,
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
  PortalSermon,
  PortalShapeCategory,
  PortalSiteConfig,
  PortalSubPageStyleConfig,
  PortalTextStyleOverride,
  PortalThemeTokens,
  PortalWebsiteSection,
  PrayerRequestItem,
} from '../types';
import { CustomSelect } from './CustomSelect';
import { TemplatePreviewDropdown } from './TemplatePreviewDropdown';
import {
  FooterTemplateVisualPicker,
  HeaderScrollEffectPicker,
  HeaderTemplateVisualPicker,
  PageLayoutAnimatedPicker,
  PalettePresetDropdown,
  StudioNumberScrubber,
  StudioPropertyRow,
} from './WebsiteBuilderPickers';
import {
  WebsiteCanvasRenderer,
  WebsitePageKey,
  WebsiteSelectionTarget,
} from './WebsiteCanvasRenderer';
import { WebsiteBlockGalleryModal } from './WebsiteBlockGalleryModal';
import {
  SectionAdvancedInspector,
  InnerBlockAdvancedInspector,
} from './WebsiteInspectorPanels';
import {
  CHURCH_SECTION_22_CATALOG,
  InnerElement15Preset,
  Section15PresetItem,
  SmoothColorPicker,
  WebsiteInnerElementGalleryModal,
  WebsiteSectionPresetsModal,
} from './WebsiteSectionPresetsModal';
import {
  BlockGalleryCategoryId,
} from '../utils/websiteBlockPresets';
import {
  ChurchWebsiteTemplatePreset,
  DEFAULT_SOCIAL_NETWORKS,
  DEFAULT_TRANSPORT_DIRECTIONS,
  WEBSITE_FONT_OPTIONS,
  WEBSITE_INNER_TILES,
  WEBSITE_PAGE_LINK_OPTIONS,
  WEBSITE_SECTION_TILES,
  WebsiteSectionTile,
  defaultRadiusForHeaderTemplate,
  normalizeWebsiteSiteConfig,
} from '../utils/websiteBuilderTemplates';
import {
  SHAPE_CATEGORIES,
  ShapePreviewThumb,
  WEBSITE_SHAPE_PRESETS,
  resolveEffectiveShapePresetId,
} from '../utils/websiteShapeLibrary';

export interface WebsiteEditorStudioProps {
  siteConfig: PortalSiteConfig;
  onSaveConfig: (next: PortalSiteConfig) => void;
  onExit: () => void;
  onCopyLiveUrl: () => void;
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
  onQuickGive: (amount: number, fundId: string, donorName: string) => void;
  onQuickPray: (requesterName: string, title: string, details: string) => void;
  initialLeftTab?: 'BLOCKS' | 'STYLE' | 'THEME';
  initialTarget?: WebsiteSelectionTarget;
  initialPage?: WebsitePageKey;
}

const PAGE_OPTIONS: Array<{ value: WebsitePageKey; label: string }> = [
  { value: 'home', label: 'Home' },
  { value: 'sermons', label: 'Media' },
  { value: 'bible', label: 'Bible' },
  { value: 'events', label: 'Events' },
  { value: 'giving', label: 'Giving' },
  { value: 'prayer', label: 'Prayer Wall' },
  { value: 'blogs', label: 'Blogs' },
  { value: 'articles', label: 'Articles' },
  { value: 'media', label: 'Drive' },
  { value: 'contact', label: 'Contact Us' },
];

const EXTRA_SOCIAL_PLATFORMS = [
  { platform: 'youtube', label: 'YouTube', url: 'https://youtube.com' },
  { platform: 'instagram', label: 'Instagram', url: 'https://instagram.com' },
  { platform: 'facebook', label: 'Facebook', url: 'https://facebook.com' },
  { platform: 'x', label: 'X / Twitter', url: 'https://x.com' },
  { platform: 'whatsapp', label: 'WhatsApp', url: 'https://whatsapp.com' },
  { platform: 'tiktok', label: 'TikTok', url: 'https://tiktok.com' },
  { platform: 'spotify', label: 'Spotify Podcast', url: 'https://spotify.com' },
  { platform: 'website', label: 'Website', url: 'https://church.org' },
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const InspectorAccordion: React.FC<{
  title: string;
  defaultOpen?: boolean;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, defaultOpen = true, actions, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-velaza-200/70 dark:border-neutral-800">
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-velaza-50/70 dark:bg-neutral-900/60">
        <button
          type="button"
          onClick={() => setOpen(prev => !prev)}
          className="flex items-center gap-1.5 text-xs font-semibold text-velaza-900 dark:text-neutral-200 flex-1 text-left"
        >
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
          )}
          <span>{title}</span>
        </button>
        {actions && <div className="flex items-center gap-1">{actions}</div>}
      </div>
      {open && <div className="p-3.5 space-y-3">{children}</div>}
    </div>
  );
};

/** Reusable Page Link selector + Custom URL input */
const PageLinkControl: React.FC<{
  value: string;
  onChange: (next: string) => void;
  label?: string;
}> = ({ value, onChange, label = 'Link Target' }) => {
  const isKnownPage = WEBSITE_PAGE_LINK_OPTIONS.some(o => o.value === value);
  const selectVal = isKnownPage ? value : '__custom__';
  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400">
        {label}
      </label>
      <CustomSelect
        value={selectVal}
        onChange={val => {
          if (val === '__custom__') {
            onChange(value.startsWith('http') ? value : 'https://');
          } else {
            onChange(val);
          }
        }}
        options={[
          ...WEBSITE_PAGE_LINK_OPTIONS,
          { value: '__custom__', label: 'Custom URL (https://...)' },
        ]}
      />
      {selectVal === '__custom__' && (
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="https://example.org"
          className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
        />
      )}
    </div>
  );
};

export const WebsiteEditorStudio: React.FC<WebsiteEditorStudioProps> = ({
  siteConfig,
  onSaveConfig,
  onExit,
  onCopyLiveUrl,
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
  onQuickGive,
  onQuickPray,
  initialLeftTab = 'BLOCKS',
  initialTarget = null,
  initialPage = 'home',
}) => {
  const initialNormalized = useMemo(() => normalizeWebsiteSiteConfig(siteConfig), [siteConfig]);
  const [draft, setDraft] = useState(initialNormalized);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialNormalized));
  const [past, setPast] = useState<typeof initialNormalized[]>([]);
  const [future, setFuture] = useState<typeof initialNormalized[]>([]);

  const [leftTab, setLeftTab] = useState<'BLOCKS' | 'STYLE' | 'THEME'>(initialLeftTab);
  const [activePage, setActivePage] = useState<WebsitePageKey>(initialPage);
  const [viewport, setViewport] = useState<'DESKTOP' | 'TABLET' | 'MOBILE'>('DESKTOP');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<WebsiteSelectionTarget>(initialTarget);
  const [activeShapeCategory, setActiveShapeCategory] = useState<PortalShapeCategory>('ANIMATED_CONTAINERS');
  const [activeTextField, setActiveTextField] = useState<'title' | 'subtitle' | 'body'>('title');
  const [highlightedTextField, setHighlightedTextField] = useState<'title' | 'subtitle' | 'body' | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [animationReplayKey, setAnimationReplayKey] = useState(0);
  const [showEditMenuModal, setShowEditMenuModal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [newMenuLinkLabel, setNewMenuLinkLabel] = useState('');
  const [newMenuLinkTarget, setNewMenuLinkTarget] = useState('');
  const [addSocialPlatform, setAddSocialPlatform] = useState('tiktok');
  const [blockGalleryOpen, setBlockGalleryOpen] = useState(false);
  const [blockGalleryCategory, setBlockGalleryCategory] = useState<BlockGalleryCategoryId>('INTRO');
  const [previewAudience, setPreviewAudience] = useState<'ALL' | 'GUEST' | 'MEMBER'>('ALL');
  const [draggingBlockType, setDraggingBlockType] = useState<PortalBlockType | null>(null);
  const [draggingInnerType, setDraggingInnerType] = useState<PortalInnerBlockType | null>(null);
  const [presetsModalState, setPresetsModalState] = useState<{
    open: boolean;
    type: PortalBlockType | null;
    mode: 'INSERT' | 'APPLY_TO_SELECTED';
  }>({ open: false, type: null, mode: 'INSERT' });
  const [innerGalleryState, setInnerGalleryState] = useState<{
    open: boolean;
    initialType: PortalInnerBlockType;
  }>({ open: false, initialType: 'TEXT' });

  const handleClearDragState = useCallback(() => {
    setDraggingBlockType(null);
    setDraggingInnerType(null);
  }, []);

  useEffect(() => {
    const clear = () => {
      setDraggingBlockType(null);
      setDraggingInnerType(null);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') clear();
    };
    window.addEventListener('dragend', clear, true);
    window.addEventListener('drop', clear, true);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('dragend', clear, true);
      window.removeEventListener('drop', clear, true);
      window.removeEventListener('keydown', onEsc);
    };
  }, []);

  const isDirty = useMemo(() => JSON.stringify(draft) !== savedSnapshot, [draft, savedSnapshot]);
  const accentHex = draft.themeTokens.palette[1] || '#2D4F40';

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? null : prev)), 2400);
  }, []);

  const flashTextHighlight = useCallback((fld: 'title' | 'subtitle' | 'body') => {
    setActiveTextField(fld);
    setHighlightedTextField(fld);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => setHighlightedTextField(null), 2600);
  }, []);

  const commitDraft = useCallback(
    (updater: (prev: typeof draft) => typeof draft) => {
      setDraft(prev => {
        const next = updater(prev);
        setPast(p => [...p.slice(-39), prev]);
        setFuture([]);
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setPast(p => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture(f => [draft, ...f.slice(0, 39)]);
      setDraft(previous);
      return p.slice(0, -1);
    });
  }, [draft]);

  const handleRedo = useCallback(() => {
    setFuture(f => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast(p => [...p.slice(-39), draft]);
      setDraft(next);
      return f.slice(1);
    });
  }, [draft]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPreviewMode) {
        setIsPreviewMode(false);
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if ((e.target as HTMLElement)?.isContentEditable) return;
        e.preventDefault();
        handleUndo();
      } else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
        if ((e.target as HTMLElement)?.isContentEditable) return;
        e.preventDefault();
        handleRedo();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        onSaveConfig(draft);
        setSavedSnapshot(JSON.stringify(draft));
        showToast('Website changes saved');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, draft, onSaveConfig, showToast, isPreviewMode]);

  const handleSave = () => {
    onSaveConfig(draft);
    setSavedSnapshot(JSON.stringify(draft));
    showToast('Website saved & published to Live URL');
  };

  const handleDiscard = () => {
    if (!isDirty) return;
    setConfirmDialog({
      title: 'Discard all unsaved website edits?',
      confirmLabel: 'Discard',
      onConfirm: () => {
        const restored = JSON.parse(savedSnapshot);
        setDraft(restored);
        setPast([]);
        setFuture([]);
        showToast('Changes discarded');
      },
    });
  };

  const handleRequestExit = () => {
    if (!isDirty) {
      onExit();
      return;
    }
    setConfirmDialog({
      title: 'Exit editor without saving recent changes?',
      confirmLabel: 'Exit Without Saving',
      onConfirm: () => onExit(),
    });
  };

  // Mutators
  const updateHeader = (patch: Partial<PortalHeaderConfig>) => {
    commitDraft(prev => ({
      ...prev,
      headerConfig: { ...prev.headerConfig, ...patch },
    }));
  };

  const updateFooter = (patch: Partial<PortalFooterConfig>) => {
    commitDraft(prev => ({
      ...prev,
      footerConfig: { ...prev.footerConfig, ...patch },
    }));
  };

  const updateSubPageStyle = (pageKey: WebsitePageKey, patch: Partial<PortalSubPageStyleConfig>) => {
    commitDraft(prev => ({
      ...prev,
      subPageStyles: {
        ...(prev.subPageStyles || {}),
        [pageKey]: {
          ...(prev.subPageStyles?.[pageKey] || {}),
          ...patch,
        },
      },
    }));
  };

  const updateTheme = (patch: Partial<PortalThemeTokens>) => {
    commitDraft(prev => ({
      ...prev,
      primaryColor: patch.palette ? patch.palette[0] : prev.primaryColor,
      accentColor: patch.palette ? patch.palette[1] : prev.accentColor,
      themeTokens: { ...prev.themeTokens, ...patch },
    }));
  };

  const updateSection = (
    sectionId: string,
    patch: Partial<PortalWebsiteSection>,
    cfgPatch?: Partial<NonNullable<PortalWebsiteSection['config']>>
  ) => {
    commitDraft(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === sectionId
          ? {
              ...s,
              ...patch,
              config: cfgPatch ? { ...(s.config || {}), ...cfgPatch } : s.config,
            }
          : s
      ),
    }));
  };

  const createSectionFromTile = (tile: WebsiteSectionTile, order: number): PortalWebsiteSection => {
    const id = `sec-${tile.type.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const config: NonNullable<PortalWebsiteSection['config']> = tile.defaultConfig
      ? JSON.parse(JSON.stringify(tile.defaultConfig))
      : {};
    if (tile.type === 'GOOGLE_MAPS' && !config.mapAddress) {
      config.mapAddress = draft.locationAddress;
      config.transportDirections = DEFAULT_TRANSPORT_DIRECTIONS;
    }
    if (tile.type === 'FORM' && forms[0] && !config.linkedFormId) {
      config.linkedFormId = forms[0].id;
    }
    return {
      id,
      type: tile.type,
      title: tile.defaultTitle,
      subtitle: tile.defaultSubtitle,
      enabled: true,
      order,
      config,
    };
  };

  const handleAddSection = (tile: WebsiteSectionTile, insertIndex?: number) => {
    const newSec = createSectionFromTile(tile, draft.sections.length);
    commitDraft(prev => {
      const sorted = [...prev.sections].sort((a, b) => a.order - b.order);
      if (typeof insertIndex === 'number' && insertIndex >= 0 && insertIndex <= sorted.length) {
        sorted.splice(insertIndex, 0, newSec);
      } else {
        sorted.push(newSec);
      }
      return {
        ...prev,
        sections: sorted.map((s, idx) => ({ ...s, order: idx })),
      };
    });
    setActivePage('home');
    setSelectedTarget({ kind: 'SECTION', sectionId: newSec.id });
    setLeftTab('STYLE');
    showToast(`Added ${tile.label}`);
  };

  const handleDropNewSection = (tileType: PortalBlockType, insertIndex: number) => {
    const tile = WEBSITE_SECTION_TILES.find(t => t.type === tileType);
    if (!tile) return;
    handleAddSection(tile, insertIndex);
  };

  const handleReorderSection = (sourceSectionId: string, targetIndex: number) => {
    commitDraft(prev => {
      const sorted = [...prev.sections].sort((a, b) => a.order - b.order);
      const fromIdx = sorted.findIndex(s => s.id === sourceSectionId);
      if (fromIdx < 0) return prev;
      const [moved] = sorted.splice(fromIdx, 1);
      const adjustedIdx = fromIdx < targetIndex ? Math.max(0, targetIndex - 1) : targetIndex;
      const clampedIdx = Math.max(0, Math.min(sorted.length, adjustedIdx));
      sorted.splice(clampedIdx, 0, moved);
      return { ...prev, sections: sorted.map((s, i) => ({ ...s, order: i })) };
    });
    showToast('Section moved');
  };

  const handleDropNewInnerBlock = (sectionId: string, innerType: PortalInnerBlockType) => {
    const tile = WEBSITE_INNER_TILES.find(t => t.type === innerType);
    if (!tile) return;
    handleInsertInnerBlock(sectionId, tile.createDefault(draft.locationAddress));
  };

  const handleDropSectionWithPreset = (
    blockType: PortalBlockType,
    insertIndex: number,
    patch?: Partial<NonNullable<PortalWebsiteSection['config']>>
  ) => {
    const tile = WEBSITE_SECTION_TILES.find(t => t.type === blockType);
    const newSec: PortalWebsiteSection = tile
      ? {
          ...createSectionFromTile(tile, insertIndex),
          config: { ...(tile.defaultConfig || {}), ...(patch || {}) },
        }
      : {
          id: `sec-${blockType.toLowerCase()}-${Date.now()}`,
          type: blockType,
          title: blockType.replace(/_/g, ' '),
          enabled: true,
          order: insertIndex,
          config: { ...(patch || {}) },
        };
    handleInsertPresetSection(newSec, insertIndex);
    setDraggingBlockType(null);
    showToast(`Added styled ${tile?.label || blockType} block`);
  };

  const handleDropInnerWithPreset = (
    sectionId: string,
    innerType: PortalInnerBlockType,
    patch?: Partial<PortalInnerBlock>
  ) => {
    const tile = WEBSITE_INNER_TILES.find(t => t.type === innerType);
    const base = tile
      ? tile.createDefault(draft.locationAddress)
      : {
          id: `inner-${innerType.toLowerCase()}-${Date.now()}`,
          type: innerType,
          content: 'Edit element content',
        };
    handleInsertInnerBlock(sectionId, { ...base, ...(patch || {}), id: `inner-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` });
    setDraggingInnerType(null);
    showToast(`Inserted styled ${tile?.label || innerType}`);
  };

  const applyTemplatePreset = (tpl: ChurchWebsiteTemplatePreset) => {
    commitDraft(prev => ({
      ...prev,
      websiteTemplate: tpl.id,
      primaryColor: tpl.palette[0],
      accentColor: tpl.palette[1],
      fontStyle: tpl.fontStyle,
      themeTokens: { ...tpl.themeTokens },
      headerConfig: { ...tpl.headerConfig },
      footerConfig: { ...tpl.footerConfig },
      sections: tpl.buildSections(churchName, prev.locationAddress),
    }));
    setActivePage('home');
    setAnimationReplayKey(k => k + 1);
    showToast(`Applied ${tpl.name} theme`);
  };

  const handleMoveSection = (sectionId: string, dir: -1 | 1) => {
    commitDraft(prev => {
      const sorted = [...prev.sections].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex(s => s.id === sectionId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= sorted.length) return prev;
      const [moved] = sorted.splice(idx, 1);
      sorted.splice(target, 0, moved);
      return { ...prev, sections: sorted.map((s, i) => ({ ...s, order: i })) };
    });
  };

  const handleDuplicateSection = (sectionId: string) => {
    const source = draft.sections.find(s => s.id === sectionId);
    if (!source) return;
    const copy: PortalWebsiteSection = {
      ...JSON.parse(JSON.stringify(source)),
      id: `sec-copy-${Date.now()}`,
      title: `${source.title} (Copy)`,
    };
    commitDraft(prev => {
      const sorted = [...prev.sections].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex(s => s.id === sectionId);
      sorted.splice(idx + 1, 0, copy);
      return { ...prev, sections: sorted.map((s, i) => ({ ...s, order: i })) };
    });
    setSelectedTarget({ kind: 'SECTION', sectionId: copy.id });
    showToast('Section duplicated');
  };

  const handleDeleteSection = (sectionId: string) => {
    const target = draft.sections.find(s => s.id === sectionId);
    if (!target) return;
    setConfirmDialog({
      title: `Delete "${target.title}" section?`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        commitDraft(prev => ({
          ...prev,
          sections: prev.sections
            .filter(s => s.id !== sectionId)
            .map((s, i) => ({ ...s, order: i })),
        }));
        if (selectedTarget?.kind === 'SECTION' && selectedTarget.sectionId === sectionId) {
          setSelectedTarget(null);
        }
        showToast('Section deleted');
      },
    });
  };

  const handleSaveCustomBlock = (sec: PortalWebsiteSection) => {
    const savedCopy: PortalWebsiteSection = {
      ...JSON.parse(JSON.stringify(sec)),
      id: `saved-${Date.now()}`,
    };
    commitDraft(prev => ({
      ...prev,
      savedCustomBlocks: [savedCopy, ...(prev.savedCustomBlocks || [])],
    }));
    showToast('Saved to Reusable Blocks');
  };

  const handleInsertInnerBlock = (sectionId: string, block: PortalInnerBlock) => {
    commitDraft(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === sectionId
          ? {
              ...s,
              config: {
                ...(s.config || {}),
                innerBlocks: [...(s.config?.innerBlocks || []), block],
              },
            }
          : s
      ),
    }));
    setSelectedTarget({ kind: 'SECTION', sectionId, innerId: block.id });
    setLeftTab('STYLE');
    showToast(`Inserted ${block.type.replace('_', ' ')}`);
  };

  const handleUpdateInnerBlock = (
    sectionId: string,
    innerId: string,
    patch: Partial<PortalInnerBlock>
  ) => {
    commitDraft(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === sectionId
          ? {
              ...s,
              config: {
                ...(s.config || {}),
                innerBlocks: (s.config?.innerBlocks || []).map(ib =>
                  ib.id === innerId ? { ...ib, ...patch } : ib
                ),
              },
            }
          : s
      ),
    }));
  };

  const handleDeleteInnerBlock = (sectionId: string, innerId: string) => {
    commitDraft(prev => ({
      ...prev,
      sections: prev.sections.map(s =>
        s.id === sectionId
          ? {
              ...s,
              config: {
                ...(s.config || {}),
                innerBlocks: (s.config?.innerBlocks || []).filter(ib => ib.id !== innerId),
              },
            }
          : s
      ),
    }));
    setSelectedTarget({ kind: 'SECTION', sectionId });
  };

  const handleInsertPresetSection = (presetSection: PortalWebsiteSection, insertIndex?: number) => {
    const newSec: PortalWebsiteSection = {
      ...JSON.parse(JSON.stringify(presetSection)),
      id: `sec-preset-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };
    commitDraft(prev => {
      const sorted = [...prev.sections].sort((a, b) => a.order - b.order);
      const idx =
        typeof insertIndex === 'number' && insertIndex >= 0 && insertIndex <= sorted.length
          ? insertIndex
          : sorted.length;
      sorted.splice(idx, 0, newSec);
      return {
        ...prev,
        sections: sorted.map((s, i) => ({ ...s, order: i })),
      };
    });
    setActivePage('home');
    setSelectedTarget({ kind: 'SECTION', sectionId: newSec.id });
    setLeftTab('STYLE');
    setBlockGalleryOpen(false);
    showToast(`Inserted "${newSec.title || newSec.type.replace('_', ' ')}"`);
  };

  const handleDuplicateInnerBlock = (sectionId: string, innerId: string) => {
    const cloneId = `ib-copy-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    commitDraft(prev => ({
      ...prev,
      sections: prev.sections.map(s => {
        if (s.id !== sectionId) return s;
        const list = [...(s.config?.innerBlocks || [])];
        const idx = list.findIndex(ib => ib.id === innerId);
        if (idx < 0) return s;
        const copy: PortalInnerBlock = {
          ...JSON.parse(JSON.stringify(list[idx])),
          id: cloneId,
        };
        list.splice(idx + 1, 0, copy);
        return { ...s, config: { ...(s.config || {}), innerBlocks: list } };
      }),
    }));
    setSelectedTarget({ kind: 'SECTION', sectionId, innerId: cloneId });
    showToast('Duplicated block');
  };

  const handleReorderInnerBlock = (
    sectionId: string,
    sourceInnerId: string,
    targetInnerId: string,
    placement: 'LEFT' | 'RIGHT' | 'BEFORE' | 'AFTER'
  ) => {
    if (sourceInnerId === targetInnerId) return;
    commitDraft(prev => ({
      ...prev,
      sections: prev.sections.map(s => {
        if (s.id !== sectionId) return s;
        const list = [...(s.config?.innerBlocks || [])];
        const srcIdx = list.findIndex(ib => ib.id === sourceInnerId);
        if (srcIdx < 0) return s;
        const [moved] = list.splice(srcIdx, 1);
        const tgtIdx = list.findIndex(ib => ib.id === targetInnerId);
        if (tgtIdx < 0) {
          list.push(moved);
          return { ...s, config: { ...(s.config || {}), innerBlocks: list } };
        }
        if (placement === 'LEFT' || placement === 'RIGHT') {
          const groupId = list[tgtIdx].rowGroup || `rg-${Date.now()}`;
          list[tgtIdx] = { ...list[tgtIdx], rowGroup: groupId };
          const updatedMoved: PortalInnerBlock = { ...moved, rowGroup: groupId };
          list.splice(placement === 'LEFT' ? tgtIdx : tgtIdx + 1, 0, updatedMoved);
        } else {
          const updatedMoved: PortalInnerBlock = { ...moved, rowGroup: undefined };
          list.splice(placement === 'BEFORE' ? tgtIdx : tgtIdx + 1, 0, updatedMoved);
        }
        return { ...s, config: { ...(s.config || {}), innerBlocks: list } };
      }),
    }));
    showToast(placement === 'LEFT' || placement === 'RIGHT' ? 'Placed side by side' : 'Reordered block');
  };

  const handleSelectTarget = (target: WebsiteSelectionTarget) => {
    setSelectedTarget(target);
    if (target) {
      setLeftTab('STYLE');
      if (target.kind === 'SECTION') {
        const sec = draft.sections.find(s => s.id === target.sectionId);
        if (sec?.config?.shapeCategory) {
          setActiveShapeCategory(sec.config.shapeCategory);
        }
      }
    }
  };

  const handlePageSwitch = (nextPage: WebsitePageKey) => {
    setActivePage(nextPage);
    if (nextPage !== 'home') {
      setSelectedTarget({ kind: 'SUBPAGE', pageKey: nextPage });
      setLeftTab('STYLE');
    } else if (selectedTarget?.kind === 'SUBPAGE') {
      setSelectedTarget(null);
    }
  };

  const selectedSection =
    selectedTarget?.kind === 'SECTION'
      ? draft.sections.find(s => s.id === selectedTarget.sectionId) || null
      : null;
  const selectedInnerBlock =
    selectedTarget?.kind === 'SECTION' && selectedTarget.innerId && selectedSection
      ? (selectedSection.config?.innerBlocks || []).find(ib => ib.id === selectedTarget.innerId) || null
      : null;

  const updateSectionTextStyle = (
    sectionId: string,
    field: 'title' | 'subtitle' | 'body',
    patch: Partial<PortalTextStyleOverride> | null
  ) => {
    const sec = draft.sections.find(s => s.id === sectionId);
    if (!sec) return;
    const styleKey = field === 'title' ? 'titleStyle' : field === 'subtitle' ? 'subtitleStyle' : 'bodyStyle';
    const current = (sec.config?.[styleKey] || {}) as PortalTextStyleOverride;
    updateSection(sectionId, {}, { [styleKey]: patch === null ? undefined : { ...current, ...patch } });
  };

  const viewportFrameWidth =
    viewport === 'MOBILE' ? 'max-w-[390px]' : viewport === 'TABLET' ? 'max-w-[820px]' : 'w-full';

  const pillActive = 'bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 border-transparent';
  const pillIdle =
    'border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 hover:border-velaza-400';

  return createPortal(
    <div className="fixed inset-0 z-[110] flex flex-col bg-velaza-50 dark:bg-neutral-950 text-velaza-900 dark:text-white">
      {/* FLOATING EXIT PREVIEW PILL (ONLY IN LIVE PREVIEW MODE) */}
      {isPreviewMode && (
        <div className="fixed top-4 right-4 z-[220] flex items-center gap-2 p-1.5 rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-velaza-200 dark:border-neutral-700 shadow-2xl">
          <div className="hidden sm:flex items-center gap-1 pr-1.5 border-r border-velaza-200 dark:border-neutral-800">
            {([
              { id: 'DESKTOP', icon: Monitor, label: 'Desktop' },
              { id: 'TABLET', icon: Tablet, label: 'Tablet' },
              { id: 'MOBILE', icon: Smartphone, label: 'Mobile' },
            ] as const).map(v => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewport(v.id)}
                  title={v.label}
                  className={`h-8 w-8 rounded-xl flex items-center justify-center transition-colors ${
                    viewport === v.id
                      ? 'bg-velaza-800 dark:bg-white text-white dark:text-neutral-900'
                      : 'text-velaza-600 dark:text-neutral-400 hover:bg-velaza-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setIsPreviewMode(false)}
            className="h-8 px-3.5 rounded-xl bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit Preview</span>
          </button>
        </div>
      )}

      {/* APP-THEMED SEGREGATED TOP STUDIO BAR */}
      {!isPreviewMode && (
        <div className="px-2.5 pt-2.5 pb-1.5 shrink-0">
          <header className="h-14 px-3 sm:px-4 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 shadow-sm flex items-center justify-between gap-2.5">
            {/* Left: Exit + Page Switcher + Pick a Theme + Undo/Redo */}
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={handleRequestExit}
                className="h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-velaza-900 dark:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exit</span>
              </button>

              <div className="w-32 sm:w-36 shrink-0">
                <CustomSelect
                  value={activePage}
                  onChange={val => handlePageSwitch(val as WebsitePageKey)}
                  options={PAGE_OPTIONS.filter(opt => {
                    const enabledPages = draft.enabledWebsitePages || draft.enabledAppTabs;
                    if (opt.value === 'home') return true;
                    if (opt.value === 'contact') return enabledPages.contact !== false;
                    return enabledPages[opt.value] !== false;
                  })}
                />
              </div>

              <div className="hidden lg:flex items-center gap-1.5 shrink-0">
                <TemplatePreviewDropdown
                  compact
                  value={draft.websiteTemplate || 'sanctuary'}
                  onSelect={applyTemplatePreset}
                  align="left"
                  triggerLabel="Pick a Theme"
                />
                <button
                  type="button"
                  onClick={() => setBlockGalleryOpen(true)}
                  className="h-9 px-3 rounded-xl bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-opacity"
                  title="Open 10-category visual block gallery"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Insert Block</span>
                </button>
              </div>

              <div className="hidden sm:flex items-center gap-1 pl-1.5 border-l border-velaza-200/80 dark:border-neutral-800">
                <button
                  type="button"
                  disabled={past.length === 0}
                  onClick={handleUndo}
                  title="Undo (Ctrl+Z)"
                  className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-velaza-100 dark:hover:bg-neutral-800 disabled:opacity-30 text-velaza-700 dark:text-neutral-300"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={future.length === 0}
                  onClick={handleRedo}
                  title="Redo (Ctrl+Shift+Z)"
                  className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-velaza-100 dark:hover:bg-neutral-800 disabled:opacity-30 text-velaza-700 dark:text-neutral-300"
                >
                  <Redo2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Center: Responsive Viewport Switch + Audience View As */}
            <div className="hidden md:flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800">
                {([
                  { id: 'DESKTOP', icon: Monitor, label: 'Desktop' },
                  { id: 'TABLET', icon: Tablet, label: 'Tablet' },
                  { id: 'MOBILE', icon: Smartphone, label: 'Mobile' },
                ] as const).map(v => {
                  const Icon = v.icon;
                  const active = viewport === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setViewport(v.id)}
                      title={v.label}
                      className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition-all ${
                        active
                          ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-xs'
                          : 'text-velaza-500 hover:text-velaza-800 dark:text-neutral-400 dark:hover:text-neutral-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">{v.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden xl:flex items-center gap-0.5 p-1 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800">
                {([
                  { id: 'ALL', label: 'All' },
                  { id: 'GUEST', label: 'Guest' },
                  { id: 'MEMBER', label: 'Member' },
                ] as const).map(aud => (
                  <button
                    key={aud.id}
                    type="button"
                    onClick={() => setPreviewAudience(aud.id)}
                    title={`Preview visibility as ${aud.label}`}
                    className={`h-7 px-2 rounded-lg text-[11px] font-semibold transition-all ${
                      previewAudience === aud.id
                        ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-xs'
                        : 'text-velaza-500 hover:text-velaza-800 dark:text-neutral-400'
                    }`}
                  >
                    {aud.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Live Preview + Copy URL + Discard + Save */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsPreviewMode(true);
                  setAnimationReplayKey(k => k + 1);
                }}
                className="h-9 px-3 rounded-xl border border-velaza-300 dark:border-neutral-700 bg-velaza-100/80 dark:bg-neutral-800 hover:bg-velaza-200/70 dark:hover:bg-neutral-700 text-velaza-900 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                title="Preview website live without editor controls"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>

              <button
                type="button"
                onClick={onCopyLiveUrl}
                className="h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap text-velaza-800 dark:text-neutral-200"
              >
                <Globe className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Live URL</span>
              </button>

              <button
                type="button"
                disabled={!isDirty}
                onClick={handleDiscard}
                className="h-9 px-2.5 sm:px-3 rounded-xl border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 disabled:opacity-40 whitespace-nowrap"
              >
                Discard
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="h-9 px-3.5 sm:px-4 rounded-xl bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold hover:opacity-90 inline-flex items-center gap-1.5 whitespace-nowrap shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isDirty ? 'Save' : 'Saved'}</span>
              </button>
            </div>
          </header>
        </div>
      )}

      {/* MAIN BODY: SEGREGATED LEFT RAIL + FLOATING LIVE CANVAS */}
      <div className={`flex-1 flex min-h-0 overflow-hidden ${isPreviewMode ? '' : 'px-2.5 pb-2.5 gap-2.5'}`}>
        {/* LEFT INSPECTOR SIDEBAR (Hidden in Live Preview Mode) */}
        {!isPreviewMode && (
          <aside className="w-[330px] shrink-0 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 shadow-sm flex flex-col min-h-0 overflow-hidden">
            {/* 3 Main Tabs: Blocks | Style | Theme */}
            <div className="grid grid-cols-3 p-1.5 gap-1 bg-velaza-50/80 dark:bg-neutral-950/60 border-b border-velaza-200/70 dark:border-neutral-800 shrink-0">
              {([
                { id: 'BLOCKS', label: 'Blocks', icon: Plus },
                { id: 'STYLE', label: 'Style', icon: Sliders },
                { id: 'THEME', label: 'Theme', icon: Palette },
              ] as const).map(tab => {
                const Icon = tab.icon;
                const active = leftTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLeftTab(tab.id)}
                    className={`h-9 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-xs border border-velaza-200/70 dark:border-neutral-700'
                        : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Inspector Scroll Container */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {/* TAB 1: BLOCKS */}
              {leftTab === 'BLOCKS' && (
                <div className="p-3.5 space-y-5">
                  {/* Single Top Button for Browse Block Gallery */}
                  <button
                    type="button"
                    onClick={() => setBlockGalleryOpen(true)}
                    className="w-full h-10 px-3 rounded-xl bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity shadow-sm"
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Browse Block Gallery</span>
                  </button>

                  {/* 22 Quick Blocks — Distinct Icons, Click = 15 Presets Modal, Drag = Live Drop Preview */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-velaza-700">
                        Blocks (22)
                      </span>
                      <span className="text-[10px] text-velaza-400">
                        Click: 15 presets · Drag: place
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {CHURCH_SECTION_22_CATALOG.map(item => {
                        const ItemIcon = item.icon;
                        const displayLabel =
                          item.type === 'SERMONS'
                            ? 'Media'
                            : item.type === 'MEDIA'
                            ? 'Drive'
                            : item.label;
                        return (
                          <button
                            key={item.type}
                            type="button"
                            draggable
                            onDragStart={e => {
                              const payload = JSON.stringify({
                                kind: 'NEW_SECTION',
                                tileType: item.type,
                              });
                              e.dataTransfer.setData('application/x-church-wb', payload);
                              e.dataTransfer.setData('text/plain', payload);
                              e.dataTransfer.effectAllowed = 'copy';
                              setDraggingBlockType(item.type);
                            }}
                            onDragEnd={() => setDraggingBlockType(null)}
                            onClick={() =>
                              setPresetsModalState({
                                open: true,
                                type: item.type,
                                mode: 'INSERT',
                              })
                            }
                            title={`Click to browse 15 layout presets for ${displayLabel}, or drag onto the canvas to place`}
                            className="p-2.5 rounded-xl border border-velaza-200/80 bg-velaza-50/40 hover:border-teal-400 hover:bg-white text-left transition-all group cursor-grab active:cursor-grabbing"
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <div
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform"
                                style={{ backgroundColor: item.accent }}
                              >
                                <ItemIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="flex items-center gap-0.5 text-[9px] font-bold text-velaza-400 group-hover:text-teal-600">
                                <span>15</span>
                                <GripVertical className="w-3 h-3" />
                              </div>
                            </div>
                            <div className="text-xs font-semibold text-velaza-900 truncate">
                              {displayLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {(draft.savedCustomBlocks || []).length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-velaza-200/70">
                      <div className="text-[11px] font-semibold text-velaza-600">
                        Saved Reusable Blocks
                      </div>
                      <div className="space-y-1.5">
                        {(draft.savedCustomBlocks || []).map(saved => (
                          <button
                            key={saved.id}
                            type="button"
                            onClick={() => {
                              const cloned: PortalWebsiteSection = {
                                ...JSON.parse(JSON.stringify(saved)),
                                id: `sec-reused-${Date.now()}`,
                                order: draft.sections.length,
                              };
                              commitDraft(prev => ({
                                ...prev,
                                sections: [...prev.sections, cloned].map((s, i) => ({ ...s, order: i })),
                              }));
                              setSelectedTarget({ kind: 'SECTION', sectionId: cloned.id });
                              showToast(`Inserted "${saved.title}"`);
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-velaza-200/80 flex items-center justify-between text-xs font-medium hover:bg-velaza-50"
                          >
                            <span className="truncate">{saved.title}</span>
                            <Plus className="w-3.5 h-3.5 shrink-0 text-velaza-500" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Inner Content Elements — 20 Elements × 15 Visual Styles (Click Gallery or Drag onto Section) */}
                  <div className="space-y-2 pt-2 border-t border-velaza-200/70">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-velaza-700">
                        Content Elements (20)
                      </span>
                      <button
                        type="button"
                        onClick={() => setInnerGalleryState({ open: true, initialType: 'TEXT' })}
                        className="text-[10px] font-bold text-teal-700 hover:text-teal-800 hover:underline cursor-pointer"
                      >
                        Browse 20×15 Styles
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {WEBSITE_INNER_TILES.map(tile => {
                        const innerIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
                          TEXT: Type,
                          BUTTON: MousePointerClick,
                          DONATION_INLINE: HeartHandshake,
                          SEPARATOR: Minus,
                          IMAGE: ImageIcon,
                          VIDEO: Video,
                          ACCORDION: HelpCircle,
                          ALERT: Bell,
                          ICON_LIST: ListChecks,
                          CARD: Square,
                          BLOCKQUOTE: Quote,
                          PROGRESS_BAR: BarChart3,
                          COUNTER: Hash,
                          FORM: ClipboardList,
                          COUNTDOWN: Clock,
                          MAP: MapPin,
                          APPOINTMENT_BTN: CalendarCheck,
                          SHARE: Share2,
                          SOCIAL_MEDIA: Globe,
                          EMBED_CODE: Code2,
                        };
                        const TileIcon = innerIconMap[tile.type] || Sparkles;
                        return (
                          <div
                            key={tile.type}
                            role="button"
                            tabIndex={0}
                            draggable
                            onClick={() => setInnerGalleryState({ open: true, initialType: tile.type })}
                            onKeyDown={e => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setInnerGalleryState({ open: true, initialType: tile.type });
                              }
                            }}
                            onDragStart={e => {
                              const payload = JSON.stringify({ kind: 'NEW_INNER', innerType: tile.type });
                              e.dataTransfer.setData('application/x-church-wb', payload);
                              e.dataTransfer.setData('text/plain', payload);
                              e.dataTransfer.effectAllowed = 'copy';
                              setDraggingInnerType(tile.type);
                            }}
                            onDragEnd={() => setDraggingInnerType(null)}
                            title={`Click for 15 visual styles of "${tile.label}", or drag onto any section`}
                            className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-velaza-200/80 bg-white hover:border-teal-400 text-[11px] font-medium text-velaza-800 cursor-grab active:cursor-grabbing transition-all group"
                          >
                            <span className="w-6 h-6 rounded-lg bg-velaza-100/80 text-teal-600 flex items-center justify-center shrink-0">
                              <TileIcon className="w-3.5 h-3.5" />
                            </span>
                            <span className="truncate flex-1">{tile.label}</span>
                            <GripVertical className="w-3 h-3 text-velaza-300 dark:text-neutral-600 shrink-0" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CONTEXTUAL STYLE INSPECTOR */}
              {leftTab === 'STYLE' && (
                <div>
                  {!selectedTarget && (
                    <div className="p-6 text-center space-y-3">
                      <Layers className="w-7 h-7 mx-auto text-velaza-300 dark:text-neutral-700" />
                      <div className="text-xs font-semibold text-velaza-800 dark:text-neutral-300">
                        Click any element on the canvas to style
                      </div>
                      <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setSelectedTarget({ kind: 'HEADER' })}
                          className="px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 text-xs font-semibold hover:bg-velaza-50 dark:hover:bg-neutral-800"
                        >
                          Edit Header
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedTarget({ kind: 'FOOTER' })}
                          className="px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 text-xs font-semibold hover:bg-velaza-50 dark:hover:bg-neutral-800"
                        >
                          Edit Footer
                        </button>
                        {activePage !== 'home' && (
                          <button
                            type="button"
                            onClick={() => setSelectedTarget({ kind: 'SUBPAGE', pageKey: activePage })}
                            className="px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold"
                          >
                            Style “{PAGE_OPTIONS.find(p => p.value === activePage)?.label}” Page
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SUB-PAGE STYLE INSPECTOR (Sermons, Bible, Events, Giving, Prayer, Blogs, Media, Contact) */}
                  {selectedTarget?.kind === 'SUBPAGE' && (() => {
                    const pk = selectedTarget.pageKey;
                    const pageLabel = PAGE_OPTIONS.find(p => p.value === pk)?.label || pk;
                    const st = draft.subPageStyles?.[pk] || {};
                    return (
                      <InspectorAccordion
                        title={`Page Style · ${pageLabel}`}
                        actions={
                          <button
                            type="button"
                            onClick={() => updateSubPageStyle(pk, {
                              heroTitle: undefined,
                              heroSubtitle: undefined,
                              backgroundColor: undefined,
                              accentColor: undefined,
                              cardRadiusPx: undefined,
                              showHeroBanner: true,
                            })}
                            className="text-[10px] font-semibold text-velaza-500 hover:text-velaza-800 inline-flex items-center gap-0.5"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset
                          </button>
                        }
                      >
                        <label className="flex items-center justify-between text-xs font-medium">
                          <span>Show Page Hero Banner</span>
                          <input
                            type="checkbox"
                            checked={st.showHeroBanner !== false}
                            onChange={e => updateSubPageStyle(pk, { showHeroBanner: e.target.checked })}
                          />
                        </label>
                        <div>
                          <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                            Page Heading
                          </label>
                          <input
                            value={st.heroTitle ?? pageLabel}
                            onChange={e => updateSubPageStyle(pk, { heroTitle: e.target.value })}
                            className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                            Page Subtitle
                          </label>
                          <textarea
                            rows={2}
                            value={st.heroSubtitle ?? ''}
                            onChange={e => updateSubPageStyle(pk, { heroSubtitle: e.target.value })}
                            placeholder={`Explore ${pageLabel.toLowerCase()} with ${churchName}`}
                            className="w-full p-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                              Page Surface
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={st.backgroundColor || draft.themeTokens.palette[3] || '#FFFFFF'}
                                onChange={e => updateSubPageStyle(pk, { backgroundColor: e.target.value })}
                                className="h-8 w-9 rounded-lg border border-velaza-200 cursor-pointer"
                              />
                              <span className="text-[10px] font-mono text-velaza-500">
                                {st.backgroundColor || 'Theme'}
                              </span>
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                              Page Accent
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={st.accentColor || accentHex}
                                onChange={e => updateSubPageStyle(pk, { accentColor: e.target.value })}
                                className="h-8 w-9 rounded-lg border border-velaza-200 cursor-pointer"
                              />
                              <span className="text-[10px] font-mono text-velaza-500">
                                {st.accentColor || 'Theme'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <StudioNumberScrubber
                          label="Card Corners"
                          value={st.cardRadiusPx ?? 16}
                          min={0}
                          max={36}
                          onChange={val => updateSubPageStyle(pk, { cardRadiusPx: val })}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                              Layout Mode
                            </label>
                            <CustomSelect
                              value={st.layoutMode || 'GRID'}
                              onChange={val =>
                                updateSubPageStyle(pk, {
                                  layoutMode: val as PortalSubPageStyleConfig['layoutMode'],
                                })
                              }
                              options={[
                                { value: 'GRID', label: 'Grid Cards' },
                                { value: 'LIST', label: 'Editorial List' },
                                { value: 'FEATURED', label: 'Featured Top' },
                              ]}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                              Columns
                            </label>
                            <div className="grid grid-cols-2 gap-1">
                              {([2, 3] as const).map(c => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => updateSubPageStyle(pk, { columns: c })}
                                  className={`h-8 rounded-xl text-xs font-semibold border ${
                                    (st.columns || 3) === c ? pillActive : pillIdle
                                  }`}
                                >
                                  {c} Col
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </InspectorAccordion>
                    );
                  })()}

                  {/* HEADER STYLE INSPECTOR (9 Visual Wireframe Templates + Scroll Effects + Position + Branding) */}
                  {selectedTarget?.kind === 'HEADER' && (
                    <>
                      <InspectorAccordion
                        title="Header Layout & Brand"
                        actions={
                          <button
                            type="button"
                            onClick={() => setShowEditMenuModal(true)}
                            className="px-2.5 py-1 rounded-lg bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 text-[11px] font-semibold"
                          >
                            Edit Menu
                          </button>
                        }
                      >
                        <div>
                          <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                            Header Template (9 Layouts)
                          </label>
                          <HeaderTemplateVisualPicker
                            value={draft.headerConfig.template}
                            accent={accentHex}
                            onChange={tpl =>
                              updateHeader({
                                template: tpl,
                                radiusPx: defaultRadiusForHeaderTemplate(tpl),
                              })
                            }
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                            Header Position
                          </label>
                          <div className="grid grid-cols-2 gap-1">
                            {([
                              { id: 'REGULAR', label: 'Regular' },
                              { id: 'OVER_CONTENT', label: 'Over Hero' },
                              { id: 'FROSTED_GLASS', label: 'Frosted Glass' },
                              { id: 'HIDDEN', label: 'Hidden' },
                            ] as const).map(p => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => updateHeader({ position: p.id })}
                                className={`h-8 rounded-xl text-[11px] font-semibold border transition-colors ${
                                  (draft.headerConfig.position || 'REGULAR') === p.id ? pillActive : pillIdle
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                            Scroll Effect
                          </label>
                          <HeaderScrollEffectPicker
                            value={draft.headerConfig.scrollEffect}
                            accent={accentHex}
                            onChange={eff => updateHeader({ scrollEffect: eff })}
                          />
                        </div>

                        {/* Brand Logo Swap & Title Rename */}
                        <div className="pt-2 border-t border-velaza-200/70 dark:border-neutral-800 space-y-2">
                          <div className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-400">
                            Church Logo & Title
                          </div>
                          <input
                            value={draft.headerConfig.customTitle ?? churchName}
                            onChange={e => updateHeader({ customTitle: e.target.value })}
                            placeholder="Church Display Name"
                            className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                          />
                          <div className="flex items-center gap-1.5">
                            <label className="flex-1 h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 hover:bg-velaza-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{draft.headerConfig.customLogoUrl ? 'Replace Logo' : 'Upload Custom Logo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async e => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  const url = await readFileAsDataUrl(f);
                                  updateHeader({ customLogoUrl: url, showLogo: true });
                                }}
                              />
                            </label>
                            {draft.headerConfig.customLogoUrl && (
                              <button
                                type="button"
                                onClick={() => updateHeader({ customLogoUrl: undefined })}
                                className="h-8 px-2 rounded-xl border border-rose-200 text-rose-600 text-[11px] font-semibold"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                              Background
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={draft.headerConfig.background}
                                onChange={e => updateHeader({ background: e.target.value })}
                                className="h-8 w-9 rounded-lg border border-velaza-200 cursor-pointer"
                              />
                              <input
                                value={draft.headerConfig.background}
                                onChange={e => updateHeader({ background: e.target.value })}
                                className="w-full h-8 px-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px] font-mono"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                              Shadow
                            </label>
                            <CustomSelect
                              value={draft.headerConfig.shadow}
                              onChange={val => updateHeader({ shadow: val as PortalHeaderConfig['shadow'] })}
                              options={[
                                { value: 'NONE', label: 'None' },
                                { value: 'SMALL', label: 'Small' },
                                { value: 'NORMAL', label: 'Normal' },
                                { value: 'LARGE', label: 'Large' },
                              ]}
                            />
                          </div>
                        </div>

                        <StudioNumberScrubber
                          label="Border Width"
                          value={draft.headerConfig.borderPx}
                          min={0}
                          max={6}
                          onChange={val => updateHeader({ borderPx: val })}
                        />
                        <StudioNumberScrubber
                          label="Corner Radius"
                          value={draft.headerConfig.radiusPx}
                          min={0}
                          max={48}
                          onChange={val => updateHeader({ radiusPx: val })}
                        />
                      </InspectorAccordion>

                      <InspectorAccordion title="Announcement / Disclaimer Bar" defaultOpen={Boolean(draft.headerConfig.showDisclaimer)}>
                        <label className="flex items-center justify-between text-xs font-medium">
                          <span>Show Announcement Bar</span>
                          <input
                            type="checkbox"
                            checked={Boolean(draft.headerConfig.showDisclaimer)}
                            onChange={e => updateHeader({ showDisclaimer: e.target.checked })}
                          />
                        </label>
                        {draft.headerConfig.showDisclaimer && (
                          <>
                            <input
                              value={draft.headerConfig.disclaimerText || ''}
                              onChange={e => updateHeader({ disclaimerText: e.target.value })}
                              placeholder="Sunday Worship at 9:00 AM & 11:00 AM"
                              className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                            />
                            <div>
                              <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                                Bar Position
                              </label>
                              <CustomSelect
                                value={draft.headerConfig.disclaimerPosition || 'TOP_OF_HEADER'}
                                onChange={val =>
                                  updateHeader({
                                    disclaimerPosition: val as PortalHeaderConfig['disclaimerPosition'],
                                  })
                                }
                                options={[
                                  { value: 'TOP_OF_HEADER', label: 'Top of Header' },
                                  { value: 'BOTTOM_OF_HEADER', label: 'Bottom of Header' },
                                  { value: 'BOTTOM_OVERLAY', label: 'Bottom Screen Overlay' },
                                ]}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-medium text-velaza-600 mb-1">Bar Color</label>
                                <input
                                  type="color"
                                  value={draft.headerConfig.disclaimerBg || accentHex}
                                  onChange={e => updateHeader({ disclaimerBg: e.target.value })}
                                  className="w-full h-8 rounded-lg border border-velaza-200 cursor-pointer"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-medium text-velaza-600 mb-1">Text Color</label>
                                <input
                                  type="color"
                                  value={draft.headerConfig.disclaimerTextColor || '#FFFFFF'}
                                  onChange={e => updateHeader({ disclaimerTextColor: e.target.value })}
                                  className="w-full h-8 rounded-lg border border-velaza-200 cursor-pointer"
                                />
                              </div>
                            </div>
                          </>
                        )}
                      </InspectorAccordion>

                      <InspectorAccordion title="Navigation, Actions & Mobile Menu">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                              Desktop Align
                            </label>
                            <CustomSelect
                              value={draft.headerConfig.desktopMenuAlign}
                              onChange={val => updateHeader({ desktopMenuAlign: val as PortalHeaderConfig['desktopMenuAlign'] })}
                              options={[
                                { value: 'LEFT', label: 'Left' },
                                { value: 'CENTER', label: 'Center' },
                                { value: 'RIGHT', label: 'Right' },
                              ]}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                              Mobile Slide
                            </label>
                            <CustomSelect
                              value={draft.headerConfig.mobileDrawerSide}
                              onChange={val => updateHeader({ mobileDrawerSide: val as PortalHeaderConfig['mobileDrawerSide'] })}
                              options={[
                                { value: 'LEFT', label: 'Slide Left' },
                                { value: 'RIGHT', label: 'Slide Right' },
                                { value: 'TOP', label: 'Drop Top' },
                              ]}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          {([
                            { k: 'showLogo', label: 'Logo' },
                            { k: 'showTitle', label: 'Church Name' },
                            { k: 'showSearch', label: 'Search' },
                            { k: 'showPhone', label: 'Phone' },
                            { k: 'showSocial', label: 'Social Icon' },
                            { k: 'showSignIn', label: 'Sign In' },
                            { k: 'showCta', label: 'Action Button' },
                          ] as const).map(item => (
                            <button
                              key={item.k}
                              type="button"
                              onClick={() => updateHeader({ [item.k]: !draft.headerConfig[item.k] })}
                              className={`h-8 px-2.5 rounded-xl text-[11px] font-semibold border flex items-center justify-between transition-colors ${
                                draft.headerConfig[item.k]
                                  ? 'border-velaza-700 dark:border-white bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white'
                                  : 'border-velaza-200 dark:border-neutral-800 opacity-55'
                              }`}
                            >
                              <span className="truncate">{item.label}</span>
                              {draft.headerConfig[item.k] ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          ))}
                        </div>

                        {draft.headerConfig.showPhone && (
                          <input
                            value={draft.headerConfig.phoneNumber || ''}
                            onChange={e => updateHeader({ phoneNumber: e.target.value })}
                            placeholder="(555) 234-8900"
                            className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                          />
                        )}

                        {draft.headerConfig.showCta && (
                          <div className="p-2.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-950/50 border border-velaza-200/70 dark:border-neutral-800 space-y-2">
                            <div className="text-[11px] font-semibold text-velaza-700 dark:text-neutral-300">
                              Header Action Button
                            </div>
                            <input
                              value={draft.headerConfig.ctaLabel}
                              onChange={e => updateHeader({ ctaLabel: e.target.value })}
                              placeholder="Plan a Visit"
                              className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                            />
                            <PageLinkControl
                              label="Button Destination"
                              value={draft.headerConfig.ctaUrl || 'events'}
                              onChange={val => updateHeader({ ctaUrl: val })}
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] text-velaza-500 mb-1">Button Color</label>
                                <input
                                  type="color"
                                  value={draft.headerConfig.ctaBgColor || accentHex}
                                  onChange={e => updateHeader({ ctaBgColor: e.target.value })}
                                  className="w-full h-7 rounded-lg border border-velaza-200 cursor-pointer"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-velaza-500 mb-1">Text Color</label>
                                <input
                                  type="color"
                                  value={draft.headerConfig.ctaTextColor || '#FFFFFF'}
                                  onChange={e => updateHeader({ ctaTextColor: e.target.value })}
                                  className="w-full h-7 rounded-lg border border-velaza-200 cursor-pointer"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </InspectorAccordion>
                    </>
                  )}

                  {/* FOOTER STYLE INSPECTOR (8 Visual Wireframes + Direct Editable Info + Social Media Block) */}
                  {selectedTarget?.kind === 'FOOTER' && (
                    <>
                      <InspectorAccordion title="Footer Layout & Details">
                        <div>
                          <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                            Footer Template (8 Layouts)
                          </label>
                          <FooterTemplateVisualPicker
                            value={draft.footerConfig.template}
                            accent={accentHex}
                            onChange={tpl => updateFooter({ template: tpl })}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                            Background
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={draft.footerConfig.background}
                              onChange={e => updateFooter({ background: e.target.value })}
                              className="h-8 w-10 rounded-lg border border-velaza-200 cursor-pointer"
                            />
                            <input
                              value={draft.footerConfig.background}
                              onChange={e => updateFooter({ background: e.target.value })}
                              className="flex-1 h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs font-mono"
                            />
                          </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-velaza-200/70 dark:border-neutral-800">
                          <label className="flex items-center justify-between text-xs font-medium">
                            <span>Show Church Logo in Footer</span>
                            <input
                              type="checkbox"
                              checked={draft.footerConfig.showLogo !== false}
                              onChange={e => updateFooter({ showLogo: e.target.checked })}
                            />
                          </label>
                          <div className="flex items-center gap-1.5">
                            <label className="flex-1 h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 hover:bg-velaza-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{draft.footerConfig.customLogoUrl ? 'Replace Footer Logo' : 'Upload Footer Logo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async e => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  const url = await readFileAsDataUrl(f);
                                  updateFooter({ customLogoUrl: url, showLogo: true });
                                }}
                              />
                            </label>
                            {draft.footerConfig.customLogoUrl && (
                              <button
                                type="button"
                                onClick={() => updateFooter({ customLogoUrl: undefined })}
                                className="h-8 px-2 rounded-xl border border-rose-200 text-rose-600 text-[11px] font-semibold"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <div className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-400 pt-1">
                            Editable Footer Content
                          </div>
                          <input
                            value={draft.footerConfig.aboutTitle ?? churchName}
                            onChange={e => updateFooter({ aboutTitle: e.target.value })}
                            placeholder="Church Title"
                            className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                          />
                          <textarea
                            rows={2}
                            value={draft.footerConfig.aboutText ?? draft.tagline}
                            onChange={e => updateFooter({ aboutText: e.target.value })}
                            placeholder="Short church mission statement"
                            className="w-full p-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                          />
                          <input
                            value={draft.footerConfig.contactAddress ?? draft.locationAddress}
                            onChange={e => updateFooter({ contactAddress: e.target.value })}
                            placeholder="Campus address"
                            className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              value={draft.footerConfig.contactPhone ?? ''}
                              onChange={e => updateFooter({ contactPhone: e.target.value })}
                              placeholder="Phone number"
                              className="h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                            />
                            <input
                              value={draft.footerConfig.contactEmail ?? ''}
                              onChange={e => updateFooter({ contactEmail: e.target.value })}
                              placeholder="Email address"
                              className="h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                            />
                          </div>
                          <input
                            value={draft.footerConfig.copyrightText ?? ''}
                            onChange={e => updateFooter({ copyrightText: e.target.value })}
                            placeholder={`© ${new Date().getFullYear()} ${churchName}`}
                            className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                          />
                        </div>

                        <div className="space-y-2 pt-2 border-t border-velaza-200/70 dark:border-neutral-800">
                          <label className="flex items-center justify-between text-xs font-medium">
                            <span>Scroll to Top Button</span>
                            <input
                              type="checkbox"
                              checked={draft.footerConfig.showScrollTop}
                              onChange={e => updateFooter({ showScrollTop: e.target.checked })}
                            />
                          </label>
                          <label className="flex items-center justify-between text-xs font-medium">
                            <span>Show Copyright</span>
                            <input
                              type="checkbox"
                              checked={draft.footerConfig.showCopyright}
                              onChange={e => updateFooter({ showCopyright: e.target.checked })}
                            />
                          </label>
                          <label className="flex items-center justify-between text-xs font-medium">
                            <span>Visible on “{activePage}” Page</span>
                            <input
                              type="checkbox"
                              checked={!(draft.footerConfig.hiddenOnPages || []).includes(activePage)}
                              onChange={e => {
                                const cur = draft.footerConfig.hiddenOnPages || [];
                                updateFooter({
                                  hiddenOnPages: e.target.checked
                                    ? cur.filter(p => p !== activePage)
                                    : [...cur, activePage],
                                });
                              }}
                            />
                          </label>
                        </div>
                      </InspectorAccordion>

                      <InspectorAccordion title="Footer Social Media Block" defaultOpen={false}>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 mb-1">Layout</label>
                            <CustomSelect
                              value={draft.footerConfig.socialLayout || 'DISK'}
                              onChange={val =>
                                updateFooter({
                                  socialLayout: val as PortalFooterConfig['socialLayout'],
                                })
                              }
                              options={[
                                { value: 'DISK', label: 'Disk' },
                                { value: 'SQUARE', label: 'Square' },
                                { value: 'PILL', label: 'Pill' },
                                { value: 'OUTLINE', label: 'Outline' },
                                { value: 'PLAIN', label: 'Plain' },
                                { value: 'TEXT_ONLY', label: 'Text Only' },
                              ]}
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 mb-1">Custom Color</label>
                            <input
                              type="color"
                              value={draft.footerConfig.socialBgColor || accentHex}
                              onChange={e => updateFooter({ socialBgColor: e.target.value, socialBrandColors: false })}
                              className="w-full h-8 rounded-lg border border-velaza-200 cursor-pointer"
                            />
                          </div>
                        </div>
                        <StudioNumberScrubber
                          label="Icon Size"
                          value={draft.footerConfig.socialSizePx || 34}
                          min={24}
                          max={52}
                          onChange={val => updateFooter({ socialSizePx: val })}
                        />
                        <label className="flex items-center justify-between text-xs font-medium">
                          <span>Use Official Brand Colors</span>
                          <input
                            type="checkbox"
                            checked={draft.footerConfig.socialBrandColors !== false}
                            onChange={e => updateFooter({ socialBrandColors: e.target.checked })}
                          />
                        </label>
                        <div className="space-y-1.5">
                          {(draft.footerConfig.socialLinks || DEFAULT_SOCIAL_NETWORKS || []).map((s, idx) => (
                            <div key={`${s.platform}-${idx}`} className="flex items-center gap-1.5">
                              <span className="w-16 text-[11px] capitalize font-semibold truncate">
                                {s.platform === 'x' ? 'X' : s.platform}
                              </span>
                              <input
                                value={s.url}
                                onChange={e => {
                                  const list = (draft.footerConfig.socialLinks || DEFAULT_SOCIAL_NETWORKS || []).map(
                                    (item, i) => (i === idx ? { ...item, url: e.target.value } : item)
                                  );
                                  updateFooter({ socialLinks: list });
                                }}
                                className="flex-1 h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const list = (draft.footerConfig.socialLinks || DEFAULT_SOCIAL_NETWORKS || []).map(
                                    (item, i) => (i === idx ? { ...item, hidden: !item.hidden } : item)
                                  );
                                  updateFooter({ socialLinks: list });
                                }}
                                className="p-1 rounded-md border border-velaza-200 dark:border-neutral-700"
                              >
                                {s.hidden ? <EyeOff className="w-3 h-3 opacity-45" /> : <Eye className="w-3 h-3 text-emerald-600" />}
                              </button>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-1.5 pt-1">
                          <div className="flex-1">
                            <CustomSelect
                              value={addSocialPlatform}
                              onChange={setAddSocialPlatform}
                              options={EXTRA_SOCIAL_PLATFORMS.map(p => ({ value: p.platform, label: p.label }))}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const found = EXTRA_SOCIAL_PLATFORMS.find(p => p.platform === addSocialPlatform);
                              if (!found) return;
                              const cur = draft.footerConfig.socialLinks || [...(DEFAULT_SOCIAL_NETWORKS || [])];
                              if (cur.some(x => x.platform === found.platform)) {
                                showToast(`${found.label} is already added`);
                                return;
                              }
                              updateFooter({
                                socialLinks: [...cur, { platform: found.platform, url: found.url, hidden: false }],
                              });
                            }}
                            className="h-9 px-3 rounded-xl bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold shrink-0"
                          >
                            + Add
                          </button>
                        </div>
                      </InspectorAccordion>
                    </>
                  )}

                  {/* SECTION & INNER BLOCK STYLE INSPECTOR */}
                  {selectedSection && (() => {
                    const cfg = selectedSection.config || {};
                    return (
                      <>
                        {/* Selected Inner Block Inspector */}
                        {selectedInnerBlock && (
                          <InspectorAccordion
                            title={`Inner: ${selectedInnerBlock.type.replace('_', ' ')}`}
                            actions={
                              <button
                                type="button"
                                onClick={() => handleDeleteInnerBlock(selectedSection.id, selectedInnerBlock.id)}
                                className="p-1 text-rose-500 hover:bg-rose-50 rounded-md"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            }
                          >
                            {/* Spatial Controls for Inner Block */}
                            <div className="p-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950/60 border border-velaza-200/70 dark:border-neutral-800 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-600">
                                  Position & Size
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                      snapToGrid: selectedInnerBlock.snapToGrid === false,
                                    })
                                  }
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 border ${
                                    selectedInnerBlock.snapToGrid !== false ? pillActive : pillIdle
                                  }`}
                                >
                                  {selectedInnerBlock.snapToGrid !== false ? (
                                    <>
                                      <Grid3X3 className="w-3 h-3" /> Snap Grid
                                    </>
                                  ) : (
                                    <>
                                      <Move className="w-3 h-3" /> Free Move
                                    </>
                                  )}
                                </button>
                              </div>
                              <StudioNumberScrubber
                                label="Width"
                                value={selectedInnerBlock.widthPct || 100}
                                min={25}
                                max={100}
                                unit="%"
                                onChange={val =>
                                  handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, { widthPct: val })
                                }
                              />
                              <div className="grid grid-cols-3 gap-1">
                                {(['LEFT', 'CENTER', 'RIGHT'] as const).map(al => (
                                  <button
                                    key={al}
                                    type="button"
                                    onClick={() =>
                                      handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, { align: al })
                                    }
                                    className={`h-7 rounded-lg text-[10px] font-semibold border ${
                                      (selectedInnerBlock.align || 'LEFT') === al ? pillActive : pillIdle
                                    }`}
                                  >
                                    {al.charAt(0) + al.slice(1).toLowerCase()}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {selectedInnerBlock.title !== undefined && (
                              <input
                                value={selectedInnerBlock.title || ''}
                                onChange={e =>
                                  handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                    title: e.target.value,
                                  })
                                }
                                placeholder="Title"
                                className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                              />
                            )}
                            {selectedInnerBlock.text !== undefined && (
                              <textarea
                                rows={3}
                                value={selectedInnerBlock.text || ''}
                                onChange={e =>
                                  handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                    text: e.target.value,
                                  })
                                }
                                placeholder="Text"
                                className="w-full p-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                              />
                            )}
                            {selectedInnerBlock.type === 'BUTTON' && (
                              <div className="space-y-2">
                                <input
                                  value={selectedInnerBlock.buttonLabel || ''}
                                  onChange={e =>
                                    handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                      buttonLabel: e.target.value,
                                    })
                                  }
                                  placeholder="Button label"
                                  className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                                />
                                <PageLinkControl
                                  label="Button Page / Link"
                                  value={selectedInnerBlock.buttonUrl || 'events'}
                                  onChange={val =>
                                    handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                      buttonUrl: val,
                                    })
                                  }
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] text-velaza-500 mb-1">Bg Color</label>
                                    <input
                                      type="color"
                                      value={selectedInnerBlock.buttonBgColor || accentHex}
                                      onChange={e =>
                                        handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                          buttonBgColor: e.target.value,
                                        })
                                      }
                                      className="w-full h-7 rounded-lg border border-velaza-200 cursor-pointer"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-velaza-500 mb-1">Text Color</label>
                                    <input
                                      type="color"
                                      value={selectedInnerBlock.buttonTextColor || '#FFFFFF'}
                                      onChange={e =>
                                        handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                          buttonTextColor: e.target.value,
                                        })
                                      }
                                      className="w-full h-7 rounded-lg border border-velaza-200 cursor-pointer"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                            {selectedInnerBlock.type === 'IMAGE' && (
                              <div className="space-y-2">
                                <div className="flex gap-1.5">
                                  <input
                                    value={selectedInnerBlock.imageUrl || ''}
                                    onChange={e =>
                                      handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                        imageUrl: e.target.value,
                                      })
                                    }
                                    placeholder="Image URL"
                                    className="flex-1 h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                                  />
                                  <label className="h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 inline-flex items-center cursor-pointer text-xs">
                                    <Upload className="w-3.5 h-3.5" />
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={async e => {
                                        const f = e.target.files?.[0];
                                        if (!f) return;
                                        const url = await readFileAsDataUrl(f);
                                        handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, { imageUrl: url });
                                      }}
                                    />
                                  </label>
                                </div>
                                <div className="grid grid-cols-3 gap-1">
                                  {(['COVER', 'CONTAIN', 'ORIGINAL'] as const).map(fit => (
                                    <button
                                      key={fit}
                                      type="button"
                                      onClick={() =>
                                        handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, { imageFit: fit })
                                      }
                                      className={`h-7 rounded-lg text-[10px] font-semibold border ${
                                        (selectedInnerBlock.imageFit || 'CONTAIN') === fit ? pillActive : pillIdle
                                      }`}
                                    >
                                      {fit.charAt(0) + fit.slice(1).toLowerCase()}
                                    </button>
                                  ))}
                                </div>
                                <label className="flex items-center justify-between text-xs font-medium">
                                  <span>Preserve Transparent PNG</span>
                                  <input
                                    type="checkbox"
                                    checked={selectedInnerBlock.transparentBg !== false}
                                    onChange={e =>
                                      handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                        transparentBg: e.target.checked,
                                      })
                                    }
                                  />
                                </label>
                              </div>
                            )}
                            {selectedInnerBlock.type === 'VIDEO' && (
                              <input
                                value={selectedInnerBlock.videoUrl || ''}
                                onChange={e =>
                                  handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                    videoUrl: e.target.value,
                                  })
                                }
                                placeholder="YouTube URL"
                                className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                              />
                            )}
                            {selectedInnerBlock.type === 'PROGRESS_BAR' && (
                              <div className="space-y-2">
                                <input
                                  value={selectedInnerBlock.progressLabel || ''}
                                  onChange={e =>
                                    handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                      progressLabel: e.target.value,
                                    })
                                  }
                                  placeholder="Campaign label"
                                  className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <StudioNumberScrubber
                                    label="Current"
                                    value={selectedInnerBlock.progressCurrent ?? 68}
                                    min={0}
                                    max={1000000}
                                    unit=""
                                    onChange={val =>
                                      handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                        progressCurrent: val,
                                      })
                                    }
                                  />
                                  <StudioNumberScrubber
                                    label="Goal"
                                    value={selectedInnerBlock.progressGoal ?? 100}
                                    min={1}
                                    max={1000000}
                                    unit=""
                                    onChange={val =>
                                      handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                        progressGoal: val,
                                      })
                                    }
                                  />
                                </div>
                              </div>
                            )}
                            {selectedInnerBlock.type === 'COUNTER' && (
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  value={selectedInnerBlock.counterValue || ''}
                                  onChange={e =>
                                    handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                      counterValue: e.target.value,
                                    })
                                  }
                                  placeholder="450+"
                                  className="h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                                />
                                <input
                                  value={selectedInnerBlock.counterLabel || ''}
                                  onChange={e =>
                                    handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                      counterLabel: e.target.value,
                                    })
                                  }
                                  placeholder="Label"
                                  className="h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                                />
                              </div>
                            )}
                            {selectedInnerBlock.type === 'COUNTDOWN' && (
                              <div className="space-y-2">
                                <input
                                  value={selectedInnerBlock.countdownTitle || ''}
                                  onChange={e =>
                                    handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                      countdownTitle: e.target.value,
                                    })
                                  }
                                  placeholder="Event name"
                                  className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                                />
                                <input
                                  type="date"
                                  value={selectedInnerBlock.countdownDate || ''}
                                  onChange={e =>
                                    handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                      countdownDate: e.target.value,
                                    })
                                  }
                                  className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                                />
                              </div>
                            )}
                            {selectedInnerBlock.type === 'MAP' && (
                              <input
                                value={selectedInnerBlock.mapAddress || ''}
                                onChange={e =>
                                  handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                    mapAddress: e.target.value,
                                  })
                                }
                                placeholder="Campus address"
                                className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                              />
                            )}
                            {selectedInnerBlock.type === 'EMBED_CODE' && (
                              <textarea
                                rows={4}
                                value={selectedInnerBlock.embedHtml || ''}
                                onChange={e =>
                                  handleUpdateInnerBlock(selectedSection.id, selectedInnerBlock.id, {
                                    embedHtml: e.target.value,
                                  })
                                }
                                className="w-full p-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs font-mono"
                              />
                            )}
                            <InnerBlockAdvancedInspector
                              sectionId={selectedSection.id}
                              block={selectedInnerBlock}
                              onUpdateInnerBlock={handleUpdateInnerBlock}
                              onReplayAnimation={() => setAnimationReplayKey(k => k + 1)}
                            />
                          </InspectorAccordion>
                        )}

                        {/* Section Layout, Spatial Positioning & Visibility */}
                        <InspectorAccordion
                          title={`Section · ${selectedSection.type.replace('_', ' ')}`}
                          actions={
                            <>
                              <button
                                type="button"
                                onClick={() => handleSaveCustomBlock(selectedSection)}
                                title="Save reusable block"
                                className="p-1 rounded-md hover:bg-velaza-200/70 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300"
                              >
                                <Bookmark className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateSection(selectedSection.id)}
                                title="Duplicate section"
                                className="p-1 rounded-md hover:bg-velaza-200/70 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSection(selectedSection.id)}
                                title="Delete section"
                                className="p-1 rounded-md hover:bg-rose-50 text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          }
                        >
                          <SectionAdvancedInspector
                            section={selectedSection}
                            onUpdateSection={updateSection}
                            onReplayAnimation={() => setAnimationReplayKey(k => k + 1)}
                            onOpenPresetsModal={type =>
                              setPresetsModalState({
                                open: true,
                                type,
                                mode: 'APPLY_TO_SELECTED',
                              })
                            }
                          />

                          <StudioPropertyRow label="Bg Photo">
                            <div className="flex items-center gap-1.5">
                              <input
                                value={cfg.backgroundImageUrl || ''}
                                onChange={e => updateSection(selectedSection.id, {}, { backgroundImageUrl: e.target.value })}
                                placeholder="Image URL..."
                                className="flex-1 min-w-0 h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px]"
                              />
                              <label
                                title="Upload background photo"
                                className="h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 inline-flex items-center cursor-pointer hover:bg-velaza-100 dark:hover:bg-neutral-800 shrink-0"
                              >
                                <Upload className="w-3 h-3" />
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async e => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    const url = await readFileAsDataUrl(f);
                                    updateSection(selectedSection.id, {}, { backgroundImageUrl: url });
                                  }}
                                />
                              </label>
                            </div>
                          </StudioPropertyRow>

                          {/* Spatial Positioning — Clean Left-Label / Right-Control Rows */}
                          <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
                            <StudioPropertyRow label="Grid Snap">
                              <button
                                type="button"
                                onClick={() =>
                                  updateSection(selectedSection.id, {}, { snapToGrid: cfg.snapToGrid === false })
                                }
                                className={`w-full h-7 px-2 rounded-lg text-[10px] font-semibold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                                  cfg.snapToGrid !== false ? pillActive : pillIdle
                                }`}
                              >
                                {cfg.snapToGrid !== false ? (
                                  <>
                                    <Grid3X3 className="w-3 h-3" /> Snap to Grid
                                  </>
                                ) : (
                                  <>
                                    <Move className="w-3 h-3" /> Unsnapped
                                  </>
                                )}
                              </button>
                            </StudioPropertyRow>
                            <StudioNumberScrubber
                              compact
                              label="Width"
                              value={cfg.widthPct || 100}
                              min={40}
                              max={100}
                              unit="%"
                              onChange={val => updateSection(selectedSection.id, {}, { widthPct: val })}
                            />
                            <StudioNumberScrubber
                              compact
                              label="Offset X"
                              value={cfg.offsetX || 0}
                              min={-180}
                              max={180}
                              step={4}
                              onChange={val => updateSection(selectedSection.id, {}, { offsetX: val })}
                            />
                            <StudioNumberScrubber
                              compact
                              label="Offset Y"
                              value={cfg.offsetY || 0}
                              min={-120}
                              max={120}
                              step={4}
                              onChange={val => updateSection(selectedSection.id, {}, { offsetY: val })}
                            />
                            <StudioPropertyRow label="Layer Order">
                              <div className="grid grid-cols-2 gap-1">
                                <button
                                  type="button"
                                  onClick={() => updateSection(selectedSection.id, {}, { zIndex: (cfg.zIndex ?? 1) + 1 })}
                                  className="h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 text-[10px] font-semibold hover:bg-velaza-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <BringToFront className="w-3 h-3 text-teal-600" />
                                  <span>Front</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSection(selectedSection.id, {}, { zIndex: Math.max(0, (cfg.zIndex ?? 1) - 1) })
                                  }
                                  className="h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 text-[10px] font-semibold hover:bg-velaza-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <SendToBack className="w-3 h-3 text-velaza-500" />
                                  <span>Back</span>
                                </button>
                              </div>
                            </StudioPropertyRow>
                          </div>

                          <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
                            <StudioPropertyRow label="Scroll Reveal">
                              <div className="flex items-center gap-1">
                                <div className="flex-1 min-w-0">
                                  <CustomSelect
                                    value={cfg.entranceAnimation || 'NONE'}
                                    onChange={val => {
                                      updateSection(selectedSection.id, {}, {
                                        entranceAnimation: val as NonNullable<PortalWebsiteSection['config']>['entranceAnimation'],
                                      });
                                      setAnimationReplayKey(k => k + 1);
                                    }}
                                    options={[
                                      { value: 'NONE', label: 'None' },
                                      { value: 'FADE_UP', label: 'Fade Up' },
                                      { value: 'FADE_IN', label: 'Fade In' },
                                      { value: 'SLIDE_LEFT', label: 'Slide In' },
                                      { value: 'ZOOM_SOFT', label: 'Zoom Soft' },
                                      { value: 'BLUR_IN', label: 'Blur Reveal' },
                                    ]}
                                  />
                                </div>
                                <button
                                  type="button"
                                  title="Replay animation"
                                  onClick={() => setAnimationReplayKey(k => k + 1)}
                                  className="h-7 w-7 shrink-0 rounded-lg border border-velaza-200 dark:border-neutral-700 inline-flex items-center justify-center hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                                >
                                  <Play className="w-3 h-3" />
                                </button>
                              </div>
                            </StudioPropertyRow>

                            <StudioPropertyRow label="Height">
                              <div className="grid grid-cols-3 gap-1">
                                {(['AUTO', '75', '100'] as const).map(h => (
                                  <button
                                    key={h}
                                    type="button"
                                    onClick={() => updateSection(selectedSection.id, {}, { heightMode: h })}
                                    className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                                      (cfg.heightMode || 'AUTO') === h ? pillActive : pillIdle
                                    }`}
                                  >
                                    {h === 'AUTO' ? 'Auto' : `${h}%`}
                                  </button>
                                ))}
                              </div>
                            </StudioPropertyRow>

                            <StudioPropertyRow label="Bounds">
                              <div className="grid grid-cols-3 gap-1">
                                {(['NARROW', 'REGULAR', 'FULL'] as const).map(w => (
                                  <button
                                    key={w}
                                    type="button"
                                    onClick={() => updateSection(selectedSection.id, {}, { contentWidth: w })}
                                    className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                                      (cfg.contentWidth || 'REGULAR') === w ? pillActive : pillIdle
                                    }`}
                                  >
                                    {w.charAt(0) + w.slice(1).toLowerCase()}
                                  </button>
                                ))}
                              </div>
                            </StudioPropertyRow>
                          </div>

                          {/* Hero Scroll-to-Explore Customization */}
                          {selectedSection.type === 'HERO' && (
                            <div className="p-2.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-950/60 border border-velaza-200/70 dark:border-neutral-800 space-y-2">
                              <label className="flex items-center justify-between text-xs font-semibold">
                                <span>Scroll-to-Explore Indicator</span>
                                <input
                                  type="checkbox"
                                  checked={Boolean(cfg.scrollDownButton)}
                                  onChange={e => updateSection(selectedSection.id, {}, { scrollDownButton: e.target.checked })}
                                />
                              </label>
                              {cfg.scrollDownButton && (
                                <>
                                  <div className="grid grid-cols-3 gap-1">
                                    {(['LEFT', 'CENTER', 'RIGHT'] as const).map(al => (
                                      <button
                                        key={al}
                                        type="button"
                                        onClick={() => updateSection(selectedSection.id, {}, { scrollDownAlign: al })}
                                        className={`h-7 rounded-lg text-[10px] font-semibold border ${
                                          (cfg.scrollDownAlign || 'CENTER') === al ? pillActive : pillIdle
                                        }`}
                                      >
                                        {al.charAt(0) + al.slice(1).toLowerCase()}
                                      </button>
                                    ))}
                                  </div>
                                  <CustomSelect
                                    value={cfg.scrollDownStyle || 'CHEVRON'}
                                    onChange={val =>
                                      updateSection(selectedSection.id, {}, {
                                        scrollDownStyle: val as NonNullable<PortalWebsiteSection['config']>['scrollDownStyle'],
                                      })
                                    }
                                    options={[
                                      { value: 'CHEVRON', label: 'Bouncing Chevron' },
                                      { value: 'CHEVRON_CIRCLE', label: 'Circle Arrow' },
                                      { value: 'MOUSE', label: 'Mouse Wheel' },
                                      { value: 'MINIMAL_LINE', label: 'Minimal Line' },
                                      { value: 'PILL_EXPLORE', label: 'Glass Explore Pill' },
                                    ]}
                                  />
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <StudioNumberScrubber
                                      label="Shift X"
                                      value={cfg.scrollDownOffsetX || 0}
                                      min={-120}
                                      max={120}
                                      onChange={val => updateSection(selectedSection.id, {}, { scrollDownOffsetX: val })}
                                    />
                                    <StudioNumberScrubber
                                      label="Shift Y"
                                      value={cfg.scrollDownOffsetY || 0}
                                      min={-60}
                                      max={60}
                                      onChange={val => updateSection(selectedSection.id, {}, { scrollDownOffsetY: val })}
                                    />
                                  </div>
                                </>
                              )}
                            </div>
                          )}

                          {/* Independent Desktop / Tablet / Mobile Visibility */}
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                              Device Visibility (Independent)
                            </label>
                            <div className="grid grid-cols-3 gap-1.5">
                              {([
                                { k: 'hideDesktop', label: 'Desktop' },
                                { k: 'hideTablet', label: 'Tablet' },
                                { k: 'hideMobile', label: 'Mobile' },
                              ] as const).map(dev => {
                                const hidden = Boolean(cfg[dev.k]);
                                return (
                                  <button
                                    key={dev.k}
                                    type="button"
                                    onClick={() => updateSection(selectedSection.id, {}, { [dev.k]: !hidden })}
                                    className={`h-8 px-2 rounded-xl text-[10px] font-semibold border flex items-center justify-between ${
                                      hidden
                                        ? 'border-amber-400 text-amber-800 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-300'
                                        : 'border-velaza-200 dark:border-neutral-800'
                                    }`}
                                  >
                                    <span>{dev.label}</span>
                                    {hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </InspectorAccordion>

                        {/* 3D & Modern Shape / Animated Container Library */}
                        {(() => {
                          const activePresetId = resolveEffectiveShapePresetId(cfg.shapePresetId, cfg.shapeType);
                          const activePresetObj = WEBSITE_SHAPE_PRESETS.find(p => p.id === activePresetId);
                          const shapesInCat = WEBSITE_SHAPE_PRESETS.filter(p => p.category === activeShapeCategory);
                          const primaryShapeColor = cfg.shapeColor || draft.themeTokens.palette[1] || '#2D4F40';
                          const secondaryShapeColor = cfg.shapeSecondaryColor || draft.themeTokens.palette[2] || '#CBD5E1';
                          return (
                            <InspectorAccordion
                              title="Shapes & 3D Animated Containers"
                              defaultOpen={Boolean(activePresetId)}
                              actions={
                                activePresetId ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSection(selectedSection.id, {}, {
                                        shapePresetId: undefined,
                                        shapeType: 'NONE',
                                      })
                                    }
                                    className="px-2 py-0.5 rounded-md text-[10px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                  >
                                    Clear
                                  </button>
                                ) : null
                              }
                            >
                              <div className="flex flex-wrap gap-1">
                                {SHAPE_CATEGORIES.map(cat => {
                                  const selected = activeShapeCategory === cat.id;
                                  return (
                                    <button
                                      key={cat.id}
                                      type="button"
                                      onClick={() => setActiveShapeCategory(cat.id)}
                                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                                        selected ? pillActive : pillIdle
                                      }`}
                                    >
                                      {cat.label}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="grid grid-cols-2 gap-1.5">
                                {shapesInCat.map(preset => {
                                  const isActive = activePresetId === preset.id;
                                  return (
                                    <button
                                      key={preset.id}
                                      type="button"
                                      onClick={() =>
                                        updateSection(selectedSection.id, {}, {
                                          shapeCategory: preset.category,
                                          shapePresetId: preset.id,
                                          shapeType: 'NONE',
                                          shapePosition: preset.defaultPosition,
                                          shapeColor: cfg.shapeColor || primaryShapeColor,
                                          shapeSecondaryColor: cfg.shapeSecondaryColor || secondaryShapeColor,
                                          shapeOpacity: cfg.shapeOpacity ?? (preset.defaultPosition === 'BACKGROUND' ? 0.45 : 0.9),
                                          shapeMotionSpeed: preset.animated ? (cfg.shapeMotionSpeed || 'CALM') : cfg.shapeMotionSpeed,
                                        })
                                      }
                                      className={`p-1.5 rounded-xl border text-left transition-all ${
                                        isActive
                                          ? 'border-velaza-800 dark:border-white ring-1 ring-velaza-800 dark:ring-white bg-velaza-50 dark:bg-neutral-800'
                                          : 'border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-400'
                                      }`}
                                    >
                                      <ShapePreviewThumb
                                        preset={preset}
                                        primaryColor={primaryShapeColor}
                                        secondaryColor={secondaryShapeColor}
                                      />
                                      <div className="mt-1 flex items-center justify-between gap-1">
                                        <span className="text-[10px] font-semibold truncate">{preset.name}</span>
                                        {preset.animated && (
                                          <span className="text-[9px] font-bold text-velaza-700 dark:text-emerald-400 shrink-0">
                                            Live
                                          </span>
                                        )}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>

                              {activePresetId && (
                                <div className="pt-2.5 border-t border-velaza-200/70 dark:border-neutral-800 space-y-2.5">
                                  <SmoothColorPicker
                                    label="Primary Color"
                                    value={primaryShapeColor}
                                    onChange={hex => updateSection(selectedSection.id, {}, { shapeColor: hex })}
                                  />
                                  <SmoothColorPicker
                                    label="Secondary Color"
                                    value={secondaryShapeColor}
                                    onChange={hex => updateSection(selectedSection.id, {}, { shapeSecondaryColor: hex })}
                                  />

                                  <StudioNumberScrubber
                                    compact
                                    label="Opacity"
                                    value={Math.round((cfg.shapeOpacity ?? 0.65) * 100)}
                                    min={10}
                                    max={100}
                                    unit="%"
                                    onChange={val => updateSection(selectedSection.id, {}, { shapeOpacity: val / 100 })}
                                  />

                                  <StudioPropertyRow label="Position">
                                    <div className="grid grid-cols-3 gap-1">
                                      {(['TOP', 'BOTTOM', 'BACKGROUND'] as const).map(pos => (
                                        <button
                                          key={pos}
                                          type="button"
                                          onClick={() => updateSection(selectedSection.id, {}, { shapePosition: pos })}
                                          className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                                            (cfg.shapePosition || activePresetObj?.defaultPosition || 'BOTTOM') === pos
                                              ? pillActive
                                              : pillIdle
                                          }`}
                                        >
                                          {pos === 'BACKGROUND' ? 'Backdrop' : pos === 'TOP' ? 'Top' : 'Bottom'}
                                        </button>
                                      ))}
                                    </div>
                                  </StudioPropertyRow>

                                  <StudioPropertyRow label="Orientation">
                                    <div className="grid grid-cols-2 gap-1">
                                      <button
                                        type="button"
                                        onClick={() => updateSection(selectedSection.id, {}, { shapeFlipX: !cfg.shapeFlipX })}
                                        className={`h-7 px-2 rounded-lg border text-[10px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                                          cfg.shapeFlipX ? pillActive : pillIdle
                                        }`}
                                      >
                                        <FlipHorizontal2 className="w-3 h-3" /> Flip H
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => updateSection(selectedSection.id, {}, { shapeFlipY: !cfg.shapeFlipY })}
                                        className={`h-7 px-2 rounded-lg border text-[10px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                                          cfg.shapeFlipY ? pillActive : pillIdle
                                        }`}
                                      >
                                        <FlipVertical2 className="w-3 h-3" /> Flip V
                                      </button>
                                    </div>
                                  </StudioPropertyRow>

                                  {activePresetObj?.animated && (
                                    <StudioPropertyRow label="Motion Speed">
                                      <div className="grid grid-cols-3 gap-1">
                                        {(['CALM', 'MEDIUM', 'OFF'] as const).map(spd => (
                                          <button
                                            key={spd}
                                            type="button"
                                            onClick={() => updateSection(selectedSection.id, {}, { shapeMotionSpeed: spd })}
                                            className={`h-7 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                                              (cfg.shapeMotionSpeed || 'CALM') === spd ? pillActive : pillIdle
                                            }`}
                                          >
                                            {spd.charAt(0) + spd.slice(1).toLowerCase()}
                                          </button>
                                        ))}
                                      </div>
                                    </StudioPropertyRow>
                                  )}
                                </div>
                              )}
                            </InspectorAccordion>
                          );
                        })()}

                        {/* Text & Font Colors (Live Canvas Highlight Sync!) */}
                        {(() => {
                          const styleKey =
                            activeTextField === 'title'
                              ? 'titleStyle'
                              : activeTextField === 'subtitle'
                              ? 'subtitleStyle'
                              : 'bodyStyle';
                          const curStyle = (cfg[styleKey] || {}) as PortalTextStyleOverride;
                          return (
                            <InspectorAccordion title="Text & Font Colors" defaultOpen={false}>
                              <StudioPropertyRow label="Target">
                                <div className="grid grid-cols-3 gap-1">
                                  {(['title', 'subtitle', 'body'] as const).map(fld => (
                                    <button
                                      key={fld}
                                      type="button"
                                      onClick={() => flashTextHighlight(fld)}
                                      className={`h-7 rounded-lg text-[10px] font-semibold border capitalize cursor-pointer ${
                                        activeTextField === fld ? pillActive : pillIdle
                                      }`}
                                    >
                                      {fld === 'title' ? 'Heading' : fld}
                                    </button>
                                  ))}
                                </div>
                              </StudioPropertyRow>

                              <StudioPropertyRow label="Font Family">
                                <CustomSelect
                                  value={curStyle.fontFamily || ''}
                                  onChange={val =>
                                    updateSectionTextStyle(selectedSection.id, activeTextField, {
                                      fontFamily: val || undefined,
                                    })
                                  }
                                  options={[{ value: '', label: 'Theme Default' }, ...WEBSITE_FONT_OPTIONS]}
                                />
                              </StudioPropertyRow>

                              <StudioNumberScrubber
                                compact
                                label="Font Size"
                                value={curStyle.fontSizePx || (activeTextField === 'title' ? 36 : 16)}
                                min={12}
                                max={84}
                                onChange={val =>
                                  updateSectionTextStyle(selectedSection.id, activeTextField, { fontSizePx: val })
                                }
                              />

                              <StudioPropertyRow label="Format">
                                <div className="grid grid-cols-3 gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSectionTextStyle(selectedSection.id, activeTextField, {
                                        fontWeight: curStyle.fontWeight === '800' ? '400' : '800',
                                      })
                                    }
                                    className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                                      curStyle.fontWeight === '800' ? pillActive : pillIdle
                                    }`}
                                  >
                                    <Bold className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSectionTextStyle(selectedSection.id, activeTextField, { italic: !curStyle.italic })
                                    }
                                    className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                                      curStyle.italic ? pillActive : pillIdle
                                    }`}
                                  >
                                    <Italic className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSectionTextStyle(selectedSection.id, activeTextField, {
                                        underline: !curStyle.underline,
                                      })
                                    }
                                    className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                                      curStyle.underline ? pillActive : pillIdle
                                    }`}
                                  >
                                    <Underline className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </StudioPropertyRow>

                              <StudioPropertyRow label="Alignment">
                                <div className="grid grid-cols-3 gap-1">
                                  {([
                                    { id: 'LEFT', icon: AlignLeft },
                                    { id: 'CENTER', icon: AlignCenter },
                                    { id: 'RIGHT', icon: AlignRight },
                                  ] as const).map(a => {
                                    const Icon = a.icon;
                                    return (
                                      <button
                                        key={a.id}
                                        type="button"
                                        onClick={() =>
                                          updateSectionTextStyle(selectedSection.id, activeTextField, { align: a.id })
                                        }
                                        className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                                          curStyle.align === a.id ? pillActive : pillIdle
                                        }`}
                                      >
                                        <Icon className="w-3.5 h-3.5" />
                                      </button>
                                    );
                                  })}
                                </div>
                              </StudioPropertyRow>

                              <SmoothColorPicker
                                label="Text Color"
                                value={curStyle.color || '#0F172A'}
                                swatches={[...draft.themeTokens.palette, '#FFFFFF', '#0F172A']}
                                allowClear
                                onClear={() => updateSectionTextStyle(selectedSection.id, activeTextField, null)}
                                onChange={hex =>
                                  updateSectionTextStyle(selectedSection.id, activeTextField, { color: hex })
                                }
                              />

                              <div className="text-[10px] text-velaza-500 flex items-center gap-1 pt-0.5">
                                <Type className="w-3 h-3 shrink-0" />
                                <span>Double-click text on canvas for inline formatting</span>
                              </div>
                            </InspectorAccordion>
                          );
                        })()}

                        {/* Column & Card Style Accordion */}
                        <InspectorAccordion title="Column & Card" defaultOpen={selectedSection.type === 'COLUMNS'}>
                          {selectedSection.type === 'COLUMNS' && (
                            <div className="space-y-2.5 pb-2 border-b border-velaza-200/70 dark:border-neutral-800">
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[11px] font-medium text-velaza-600 mb-1">Columns</label>
                                  <div className="grid grid-cols-4 gap-1">
                                    {([1, 2, 3, 4] as const).map(n => (
                                      <button
                                        key={n}
                                        type="button"
                                        onClick={() => updateSection(selectedSection.id, {}, { columnCount: n })}
                                        className={`h-7 rounded-lg text-[11px] font-semibold border ${
                                          (cfg.columnCount || 3) === n ? pillActive : pillIdle
                                        }`}
                                      >
                                        {n}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-velaza-600 mb-1">Vert. Align</label>
                                  <CustomSelect
                                    value={cfg.verticalAlign || 'STRETCH'}
                                    onChange={val =>
                                      updateSection(selectedSection.id, {}, {
                                        verticalAlign: val as NonNullable<PortalWebsiteSection['config']>['verticalAlign'],
                                      })
                                    }
                                    options={[
                                      { value: 'TOP', label: 'Top' },
                                      { value: 'CENTER', label: 'Middle' },
                                      { value: 'BOTTOM', label: 'Bottom' },
                                      { value: 'STRETCH', label: 'Stretch' },
                                    ]}
                                  />
                                </div>
                              </div>
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-medium text-velaza-600">Column Cards</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cur = cfg.columnsData || [];
                                      updateSection(selectedSection.id, {}, {
                                        columnsData: [
                                          ...cur,
                                          {
                                            id: `col-${Date.now()}`,
                                            title: `Ministry ${cur.length + 1}`,
                                            body: 'Short description for visitors.',
                                          },
                                        ],
                                      });
                                    }}
                                    className="text-[11px] font-semibold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-0.5 hover:underline"
                                  >
                                    <Plus className="w-3 h-3" /> Add Card
                                  </button>
                                </div>
                                {(cfg.columnsData || []).map((col, cIdx) => (
                                  <div key={col.id} className="p-2 rounded-xl border border-velaza-200 dark:border-neutral-800 space-y-1.5">
                                    <div className="flex items-center gap-1">
                                      <input
                                        value={col.title}
                                        onChange={e => {
                                          const next = (cfg.columnsData || []).map((c, i) =>
                                            i === cIdx ? { ...c, title: e.target.value } : c
                                          );
                                          updateSection(selectedSection.id, {}, { columnsData: next });
                                        }}
                                        placeholder="Card title"
                                        className="flex-1 h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs font-medium"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = (cfg.columnsData || []).filter((_, i) => i !== cIdx);
                                          updateSection(selectedSection.id, {}, { columnsData: next });
                                        }}
                                        className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={col.body}
                                      onChange={e => {
                                        const next = (cfg.columnsData || []).map((c, i) =>
                                          i === cIdx ? { ...c, body: e.target.value } : c
                                        );
                                        updateSection(selectedSection.id, {}, { columnsData: next });
                                      }}
                                      placeholder="Card summary"
                                      className="w-full p-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px]"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          <StudioNumberScrubber
                            label="Card Border"
                            value={cfg.columnBorderPx ?? 1}
                            min={0}
                            max={6}
                            onChange={val => updateSection(selectedSection.id, {}, { columnBorderPx: val })}
                          />
                          <StudioNumberScrubber
                            label="Card Corners"
                            value={cfg.columnRadiusPx ?? 14}
                            min={0}
                            max={40}
                            onChange={val => updateSection(selectedSection.id, {}, { columnRadiusPx: val })}
                          />
                          <div>
                            <label className="block text-[11px] font-medium text-velaza-600 mb-1">Card Shadow</label>
                            <CustomSelect
                              value={cfg.columnShadow || 'NONE'}
                              onChange={val =>
                                updateSection(selectedSection.id, {}, {
                                  columnShadow: val as NonNullable<PortalWebsiteSection['config']>['columnShadow'],
                                })
                              }
                              options={[
                                { value: 'NONE', label: 'None' },
                                { value: 'SMALL', label: 'Small' },
                                { value: 'NORMAL', label: 'Normal' },
                                { value: 'LARGE', label: 'Large' },
                              ]}
                            />
                          </div>
                        </InspectorAccordion>

                        {/* Button Style Accordion (Custom Colors + Page Link Dropdown) */}
                        {(selectedSection.type === 'HERO' ||
                          selectedSection.type === 'TEXT_IMAGE' ||
                          selectedSection.type === 'CONTAINER' ||
                          selectedSection.type === 'LINK') && (
                          <InspectorAccordion title="Buttons & Page Links" defaultOpen={selectedSection.type === 'LINK'}>
                            <div>
                              <label className="block text-[11px] font-medium text-velaza-600 mb-1">Primary Label</label>
                              <input
                                value={cfg.buttonLabel || ''}
                                onChange={e => updateSection(selectedSection.id, {}, { buttonLabel: e.target.value })}
                                placeholder="Plan a Visit"
                                className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                              />
                            </div>
                            <PageLinkControl
                              label="Primary Destination"
                              value={cfg.url || 'events'}
                              onChange={val => updateSection(selectedSection.id, {}, { url: val })}
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] text-velaza-500 mb-1">Button Color</label>
                                <input
                                  type="color"
                                  value={cfg.buttonBgColor || accentHex}
                                  onChange={e => updateSection(selectedSection.id, {}, { buttonBgColor: e.target.value })}
                                  className="w-full h-7 rounded-lg border border-velaza-200 cursor-pointer"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-velaza-500 mb-1">Text Color</label>
                                <input
                                  type="color"
                                  value={cfg.buttonTextColor || '#FFFFFF'}
                                  onChange={e => updateSection(selectedSection.id, {}, { buttonTextColor: e.target.value })}
                                  className="w-full h-7 rounded-lg border border-velaza-200 cursor-pointer"
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              <div>
                                <label className="block text-[10px] font-medium text-velaza-500 mb-1">Type</label>
                                <CustomSelect
                                  value={cfg.buttonType || 'PRIMARY'}
                                  onChange={val =>
                                    updateSection(selectedSection.id, {}, {
                                      buttonType: val as NonNullable<PortalWebsiteSection['config']>['buttonType'],
                                    })
                                  }
                                  options={[
                                    { value: 'PRIMARY', label: 'Primary' },
                                    { value: 'SECONDARY', label: 'Secondary' },
                                    { value: 'OUTLINE', label: 'Outline' },
                                    { value: 'LIQUID_GLASS', label: 'Liquid Glass' },
                                    { value: 'M3_ELEVATED', label: 'M3 Elevated' },
                                    { value: 'SOFT_TONAL', label: 'Soft Tonal' },
                                  ]}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-medium text-velaza-500 mb-1">Size</label>
                                <CustomSelect
                                  value={cfg.buttonSize || 'MD'}
                                  onChange={val =>
                                    updateSection(selectedSection.id, {}, {
                                      buttonSize: val as NonNullable<PortalWebsiteSection['config']>['buttonSize'],
                                    })
                                  }
                                  options={[
                                    { value: 'SM', label: 'Small' },
                                    { value: 'MD', label: 'Medium' },
                                    { value: 'LG', label: 'Large' },
                                  ]}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-medium text-velaza-500 mb-1">Shape</label>
                                <CustomSelect
                                  value={cfg.buttonShape || 'DEFAULT'}
                                  onChange={val =>
                                    updateSection(selectedSection.id, {}, {
                                      buttonShape: val as NonNullable<PortalWebsiteSection['config']>['buttonShape'],
                                    })
                                  }
                                  options={[
                                    { value: 'DEFAULT', label: 'Default' },
                                    { value: 'PILL', label: 'Pill' },
                                    { value: 'SQUARE', label: 'Square' },
                                  ]}
                                />
                              </div>
                            </div>

                            {selectedSection.type === 'HERO' && (
                              <div className="pt-2.5 border-t border-velaza-200/70 dark:border-neutral-800 space-y-2">
                                <div className="text-[11px] font-semibold text-velaza-700 dark:text-neutral-300">
                                  Secondary / Donate Button
                                </div>
                                <input
                                  value={cfg.secondaryButtonLabel ?? 'Donate / Give'}
                                  onChange={e =>
                                    updateSection(selectedSection.id, {}, { secondaryButtonLabel: e.target.value })
                                  }
                                  placeholder="Donate / Give"
                                  className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                                />
                                <PageLinkControl
                                  label="Secondary Destination"
                                  value={cfg.secondaryButtonUrl ?? 'giving'}
                                  onChange={val => updateSection(selectedSection.id, {}, { secondaryButtonUrl: val })}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] text-velaza-500 mb-1">Bg Color</label>
                                    <input
                                      type="color"
                                      value={cfg.secondaryButtonBgColor || '#FFFFFF'}
                                      onChange={e =>
                                        updateSection(selectedSection.id, {}, { secondaryButtonBgColor: e.target.value })
                                      }
                                      className="w-full h-7 rounded-lg border border-velaza-200 cursor-pointer"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-velaza-500 mb-1">Text Color</label>
                                    <input
                                      type="color"
                                      value={cfg.secondaryButtonTextColor || '#FFFFFF'}
                                      onChange={e =>
                                        updateSection(selectedSection.id, {}, { secondaryButtonTextColor: e.target.value })
                                      }
                                      className="w-full h-7 rounded-lg border border-velaza-200 cursor-pointer"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </InspectorAccordion>
                        )}

                        {/* Marquee Quick Editor */}
                        {selectedSection.type === 'MARQUEE' && (
                          <InspectorAccordion title="Marquee Banner">
                            <div>
                              <label className="block text-[11px] font-medium text-velaza-600 mb-1">
                                Scrolling Phrases (comma-separated)
                              </label>
                              <textarea
                                rows={3}
                                value={(cfg.marqueeWords || ['SUNDAY WORSHIP', 'COMMUNITY GROUPS', 'YOUTH & KIDS', 'LOCAL OUTREACH']).join(', ')}
                                onChange={e =>
                                  updateSection(selectedSection.id, {}, {
                                    marqueeWords: e.target.value
                                      .split(',')
                                      .map(s => s.trim())
                                      .filter(Boolean),
                                  })
                                }
                                className="w-full p-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                              />
                            </div>
                            <StudioNumberScrubber
                              label="Speed Duration"
                              value={cfg.marqueeSpeedSec || 24}
                              min={8}
                              max={60}
                              unit="s"
                              onChange={val => updateSection(selectedSection.id, {}, { marqueeSpeedSec: val })}
                            />
                          </InspectorAccordion>
                        )}

                        {/* Carousel Quick Editor */}
                        {selectedSection.type === 'CAROUSEL' && (
                          <InspectorAccordion
                            title="Carousel Slides"
                            actions={
                              <button
                                type="button"
                                onClick={() => {
                                  const cur = cfg.carouselSlides || [];
                                  updateSection(selectedSection.id, {}, {
                                    carouselSlides: [
                                      ...cur,
                                      {
                                        id: `sl-${Date.now()}`,
                                        title: `New Slide ${cur.length + 1}`,
                                        caption: 'Share a story or upcoming highlight.',
                                        ctaLabel: 'Learn More',
                                        ctaUrl: 'events',
                                      },
                                    ],
                                  });
                                }}
                                className="text-[11px] font-semibold text-velaza-800 dark:text-white inline-flex items-center gap-0.5"
                              >
                                <Plus className="w-3 h-3" /> Add
                              </button>
                            }
                          >
                            {(cfg.carouselSlides || []).map((sl, idx) => (
                              <div key={sl.id} className="p-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 space-y-1.5">
                                <div className="flex items-center gap-1">
                                  <input
                                    value={sl.title}
                                    onChange={e => {
                                      const next = (cfg.carouselSlides || []).map((s, i) =>
                                        i === idx ? { ...s, title: e.target.value } : s
                                      );
                                      updateSection(selectedSection.id, {}, { carouselSlides: next });
                                    }}
                                    className="flex-1 h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs font-semibold"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = (cfg.carouselSlides || []).filter((_, i) => i !== idx);
                                      updateSection(selectedSection.id, {}, { carouselSlides: next });
                                    }}
                                    className="p-1 text-rose-500"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                                <input
                                  value={sl.caption}
                                  onChange={e => {
                                    const next = (cfg.carouselSlides || []).map((s, i) =>
                                      i === idx ? { ...s, caption: e.target.value } : s
                                    );
                                    updateSection(selectedSection.id, {}, { carouselSlides: next });
                                  }}
                                  placeholder="Slide caption"
                                  className="w-full h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px]"
                                />
                              </div>
                            ))}
                          </InspectorAccordion>
                        )}

                        {/* Stats Bento Quick Editor */}
                        {selectedSection.type === 'STATS_BENTO' && (
                          <InspectorAccordion
                            title="Impact Stats"
                            actions={
                              <button
                                type="button"
                                onClick={() => {
                                  const cur = cfg.statsItems || [];
                                  updateSection(selectedSection.id, {}, {
                                    statsItems: [
                                      ...cur,
                                      { id: `st-${Date.now()}`, value: '250+', label: 'Volunteers', description: 'Serving weekly' },
                                    ],
                                  });
                                }}
                                className="text-[11px] font-semibold text-velaza-800 dark:text-white inline-flex items-center gap-0.5"
                              >
                                <Plus className="w-3 h-3" /> Add
                              </button>
                            }
                          >
                            {(cfg.statsItems || []).map((st, idx) => (
                              <div key={st.id} className="p-2 rounded-xl border border-velaza-200 dark:border-neutral-800 space-y-1.5">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    value={st.value}
                                    onChange={e => {
                                      const next = (cfg.statsItems || []).map((item, i) =>
                                        i === idx ? { ...item, value: e.target.value } : item
                                      );
                                      updateSection(selectedSection.id, {}, { statsItems: next });
                                    }}
                                    className="w-20 h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs font-bold"
                                  />
                                  <input
                                    value={st.label}
                                    onChange={e => {
                                      const next = (cfg.statsItems || []).map((item, i) =>
                                        i === idx ? { ...item, label: e.target.value } : item
                                      );
                                      updateSection(selectedSection.id, {}, { statsItems: next });
                                    }}
                                    className="flex-1 h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSection(selectedSection.id, {}, {
                                        statsItems: (cfg.statsItems || []).filter((_, i) => i !== idx),
                                      })
                                    }
                                    className="p-1 text-rose-500"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </InspectorAccordion>
                        )}

                        {/* Church Giving Options */}
                        {selectedSection.type === 'GIVING' && (
                          <InspectorAccordion title="Church Donate Options">
                            <div>
                              <label className="block text-[11px] font-medium text-velaza-600 mb-1">
                                Quick Gift Presets (comma-separated)
                              </label>
                              <input
                                value={(cfg.donatePresets || [25, 50, 100, 250]).join(', ')}
                                onChange={e => {
                                  const parsed = e.target.value
                                    .split(',')
                                    .map(s => Number(s.trim()))
                                    .filter(n => Number.isFinite(n) && n > 0);
                                  if (parsed.length > 0) {
                                    updateSection(selectedSection.id, {}, { donatePresets: parsed });
                                  }
                                }}
                                placeholder="25, 50, 100, 250"
                                className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs tabular-nums"
                              />
                            </div>
                            <label className="flex items-center justify-between text-xs font-medium">
                              <span>Recurring Monthly Tithe Checkbox</span>
                              <input
                                type="checkbox"
                                checked={cfg.allowRecurringGift !== false}
                                onChange={e =>
                                  updateSection(selectedSection.id, {}, { allowRecurringGift: e.target.checked })
                                }
                              />
                            </label>
                          </InspectorAccordion>
                        )}

                        {/* Church Prayer Box Checkboxes */}
                        {selectedSection.type === 'PRAYER' && (
                          <InspectorAccordion title="Prayer Box Checkboxes">
                            <label className="flex items-center justify-between text-xs font-medium">
                              <span>Confidential (Pastors only)</span>
                              <input
                                type="checkbox"
                                checked={cfg.prayerShowConfidentialCheckbox !== false}
                                onChange={e =>
                                  updateSection(selectedSection.id, {}, {
                                    prayerShowConfidentialCheckbox: e.target.checked,
                                  })
                                }
                              />
                            </label>
                            <label className="flex items-center justify-between text-xs font-medium">
                              <span>Share anonymously on Prayer Wall</span>
                              <input
                                type="checkbox"
                                checked={cfg.prayerShowAnonymousCheckbox !== false}
                                onChange={e =>
                                  updateSection(selectedSection.id, {}, {
                                    prayerShowAnonymousCheckbox: e.target.checked,
                                  })
                                }
                              />
                            </label>
                            <label className="flex items-center justify-between text-xs font-medium">
                              <span>Request pastoral follow-up</span>
                              <input
                                type="checkbox"
                                checked={cfg.prayerShowFollowUpCheckbox !== false}
                                onChange={e =>
                                  updateSection(selectedSection.id, {}, {
                                    prayerShowFollowUpCheckbox: e.target.checked,
                                  })
                                }
                              />
                            </label>
                          </InspectorAccordion>
                        )}

                        {/* Video / Livestream URL */}
                        {(selectedSection.type === 'VIDEO' || selectedSection.type === 'LIVE_STREAMING') && (
                          <InspectorAccordion title="Video & Stream Source">
                            <input
                              value={cfg.videoUrl ?? draft.livestreamUrl ?? ''}
                              onChange={e => updateSection(selectedSection.id, {}, { videoUrl: e.target.value })}
                              placeholder="YouTube or Vimeo URL"
                              className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                            />
                          </InspectorAccordion>
                        )}

                        {/* Image Style Accordion (Transparent PNG + Original/Contain/Cover + Hover Pop) */}
                        {(selectedSection.type === 'PHOTO' ||
                          selectedSection.type === 'TEXT_IMAGE' ||
                          selectedSection.type === 'CONTAINER') && (
                          <InspectorAccordion title="Image & Transparent PNG">
                            <div className="flex gap-1.5">
                              <input
                                value={cfg.imageUrl || ''}
                                onChange={e => updateSection(selectedSection.id, {}, { imageUrl: e.target.value })}
                                placeholder="Image URL"
                                className="flex-1 h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                              />
                              <label className="h-8 px-2.5 rounded-xl bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                                <Upload className="w-3.5 h-3.5" />
                                <span>Replace</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async e => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    const url = await readFileAsDataUrl(f);
                                    updateSection(selectedSection.id, {}, { imageUrl: url });
                                  }}
                                />
                              </label>
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-velaza-600 mb-1">Image Fit</label>
                              <div className="grid grid-cols-3 gap-1">
                                {(['COVER', 'CONTAIN', 'ORIGINAL'] as const).map(fit => (
                                  <button
                                    key={fit}
                                    type="button"
                                    onClick={() => updateSection(selectedSection.id, {}, { imageFit: fit })}
                                    className={`h-7 rounded-lg text-[10px] font-semibold border ${
                                      (cfg.imageFit || 'COVER') === fit ? pillActive : pillIdle
                                    }`}
                                  >
                                    {fit === 'CONTAIN' ? 'Contain' : fit === 'ORIGINAL' ? 'Original' : 'Cover'}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <StudioNumberScrubber
                              label="Display Width"
                              value={cfg.imageSizePct || 100}
                              min={30}
                              max={100}
                              unit="%"
                              onChange={val => updateSection(selectedSection.id, {}, { imageSizePct: val })}
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] font-medium text-velaza-600 mb-1">Filter</label>
                                <CustomSelect
                                  value={cfg.imageFilter || 'NONE'}
                                  onChange={val =>
                                    updateSection(selectedSection.id, {}, {
                                      imageFilter: val as NonNullable<PortalWebsiteSection['config']>['imageFilter'],
                                    })
                                  }
                                  options={[
                                    { value: 'NONE', label: 'None' },
                                    { value: 'WARM', label: 'Warm' },
                                    { value: 'BW', label: 'B&W' },
                                    { value: 'CRISP', label: 'Crisp' },
                                    { value: 'SOFT', label: 'Soft' },
                                  ]}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-medium text-velaza-600 mb-1">Frame Shape</label>
                                <CustomSelect
                                  value={cfg.imageShape || 'ROUNDED'}
                                  onChange={val =>
                                    updateSection(selectedSection.id, {}, {
                                      imageShape: val as NonNullable<PortalWebsiteSection['config']>['imageShape'],
                                      imageShapePresetId: undefined,
                                    })
                                  }
                                  options={[
                                    { value: 'RECT', label: 'Rectangle' },
                                    { value: 'ROUNDED', label: 'Rounded' },
                                    { value: 'CIRCLE', label: 'Circle' },
                                    { value: 'OVAL', label: 'Oval' },
                                    { value: 'FRAMED', label: 'Framed' },
                                  ]}
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-velaza-600 mb-1">
                                Custom Shape Mask
                              </label>
                              <div className="flex flex-wrap gap-1">
                                <button
                                  type="button"
                                  onClick={() => updateSection(selectedSection.id, {}, { imageShapePresetId: undefined })}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold border ${
                                    !cfg.imageShapePresetId ? pillActive : pillIdle
                                  }`}
                                >
                                  Standard
                                </button>
                                {WEBSITE_SHAPE_PRESETS.filter(p => p.imageClipPath).map(mask => (
                                  <button
                                    key={mask.id}
                                    type="button"
                                    onClick={() => updateSection(selectedSection.id, {}, { imageShapePresetId: mask.id })}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold border ${
                                      cfg.imageShapePresetId === mask.id ? pillActive : pillIdle
                                    }`}
                                  >
                                    {mask.name}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <label className="flex items-center justify-between text-xs font-medium">
                              <span>Preserve Transparent PNG</span>
                              <input
                                type="checkbox"
                                checked={cfg.transparentBg !== false}
                                onChange={e => updateSection(selectedSection.id, {}, { transparentBg: e.target.checked })}
                              />
                            </label>
                            <label className="flex items-center justify-between text-xs font-medium">
                              <span>Hover Zoom Pop Animation</span>
                              <input
                                type="checkbox"
                                checked={Boolean(cfg.imageHoverPop)}
                                onChange={e => updateSection(selectedSection.id, {}, { imageHoverPop: e.target.checked })}
                              />
                            </label>
                            <label className="flex items-center justify-between text-xs font-medium">
                              <span>Lightbox on Visitor Click</span>
                              <input
                                type="checkbox"
                                checked={Boolean(cfg.imageLightbox)}
                                onChange={e => updateSection(selectedSection.id, {}, { imageLightbox: e.target.checked })}
                              />
                            </label>
                          </InspectorAccordion>
                        )}

                        {/* Campus Map + Directions Accordion Editor */}
                        {selectedSection.type === 'GOOGLE_MAPS' && (
                          <InspectorAccordion title="Campus Map & Directions">
                            <input
                              value={cfg.mapAddress ?? draft.locationAddress}
                              onChange={e => updateSection(selectedSection.id, {}, { mapAddress: e.target.value })}
                              placeholder="Church street address"
                              className="w-full h-8 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs"
                            />
                            <StudioNumberScrubber
                              label="Map Height"
                              value={cfg.mapHeightPx || 340}
                              min={200}
                              max={620}
                              step={10}
                              onChange={val => updateSection(selectedSection.id, {}, { mapHeightPx: val })}
                            />
                            <div className="space-y-2 pt-2 border-t border-velaza-200/70 dark:border-neutral-800">
                              <div className="text-[11px] font-semibold text-velaza-600">
                                Getting Here Directions
                              </div>
                              {(cfg.transportDirections || DEFAULT_TRANSPORT_DIRECTIONS).map((dir, dIdx) => (
                                <div key={dir.id} className="p-2 rounded-xl border border-velaza-200 dark:border-neutral-800 space-y-1.5">
                                  <input
                                    value={dir.title}
                                    onChange={e => {
                                      const list = (cfg.transportDirections || DEFAULT_TRANSPORT_DIRECTIONS).map(
                                        (item, i) => (i === dIdx ? { ...item, title: e.target.value } : item)
                                      );
                                      updateSection(selectedSection.id, {}, { transportDirections: list });
                                    }}
                                    className="w-full h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-xs font-semibold"
                                  />
                                  <textarea
                                    rows={2}
                                    value={dir.detail}
                                    onChange={e => {
                                      const list = (cfg.transportDirections || DEFAULT_TRANSPORT_DIRECTIONS).map(
                                        (item, i) => (i === dIdx ? { ...item, detail: e.target.value } : item)
                                      );
                                      updateSection(selectedSection.id, {}, { transportDirections: list });
                                    }}
                                    className="w-full p-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px]"
                                  />
                                </div>
                              ))}
                            </div>
                          </InspectorAccordion>
                        )}

                        {selectedSection.type === 'FORM' && (
                          <InspectorAccordion title="Connected Church Form">
                            <CustomSelect
                              value={cfg.linkedFormId || ''}
                              onChange={val => updateSection(selectedSection.id, {}, { linkedFormId: val })}
                              options={[
                                { value: '', label: 'General Connect Form' },
                                ...forms.map(f => ({ value: f.id, label: f.title })),
                              ]}
                            />
                          </InspectorAccordion>
                        )}

                        {/* Full Social Media Manager for Social Links Section */}
                        {selectedSection.type === 'SOCIAL_LINKS' && (
                          <InspectorAccordion title="Social Media Block">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] font-medium text-velaza-600 mb-1">Layout</label>
                                <CustomSelect
                                  value={cfg.socialLayout || 'DISK'}
                                  onChange={val =>
                                    updateSection(selectedSection.id, {}, {
                                      socialLayout: val as NonNullable<PortalWebsiteSection['config']>['socialLayout'],
                                    })
                                  }
                                  options={[
                                    { value: 'DISK', label: 'Disk' },
                                    { value: 'SQUARE', label: 'Square' },
                                    { value: 'PILL', label: 'Pill' },
                                    { value: 'OUTLINE', label: 'Outline' },
                                    { value: 'PLAIN', label: 'Plain' },
                                    { value: 'TEXT_ONLY', label: 'Text Only' },
                                  ]}
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-medium text-velaza-600 mb-1">Align</label>
                                <CustomSelect
                                  value={cfg.socialAlign || 'CENTER'}
                                  onChange={val =>
                                    updateSection(selectedSection.id, {}, {
                                      socialAlign: val as NonNullable<PortalWebsiteSection['config']>['socialAlign'],
                                    })
                                  }
                                  options={[
                                    { value: 'LEFT', label: 'Left' },
                                    { value: 'CENTER', label: 'Center' },
                                    { value: 'RIGHT', label: 'Right' },
                                  ]}
                                />
                              </div>
                            </div>
                            <StudioNumberScrubber
                              label="Icon Size"
                              value={cfg.socialSizePx || 40}
                              min={28}
                              max={64}
                              onChange={val => updateSection(selectedSection.id, {}, { socialSizePx: val })}
                            />
                            <div className="flex items-center justify-between gap-2">
                              <label className="flex items-center gap-2 text-xs font-medium">
                                <input
                                  type="checkbox"
                                  checked={cfg.socialBrandColors !== false}
                                  onChange={e =>
                                    updateSection(selectedSection.id, {}, {
                                      socialBrandColors: e.target.checked,
                                      socialUseBrandColor: e.target.checked,
                                    })
                                  }
                                />
                                <span>Brand Colors</span>
                              </label>
                              <input
                                type="color"
                                value={cfg.socialBgColor || accentHex}
                                onChange={e =>
                                  updateSection(selectedSection.id, {}, {
                                    socialBgColor: e.target.value,
                                    socialBrandColors: false,
                                    socialUseBrandColor: false,
                                  })
                                }
                                title="Custom social color"
                                className="h-7 w-9 rounded-lg border border-velaza-200 cursor-pointer"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-medium text-velaza-500 mb-1">
                                  On-Scroll Trigger
                                </label>
                                <CustomSelect
                                  value={cfg.socialAnimTrigger || 'NONE'}
                                  onChange={val => {
                                    updateSection(selectedSection.id, {}, {
                                      socialAnimTrigger: val as NonNullable<PortalWebsiteSection['config']>['socialAnimTrigger'],
                                    });
                                    setAnimationReplayKey(k => k + 1);
                                  }}
                                  options={[
                                    { value: 'NONE', label: 'None' },
                                    { value: 'ON_APPEAR', label: 'On Appear' },
                                    { value: 'ON_SCROLL', label: 'On Scroll' },
                                  ]}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-medium text-velaza-500 mb-1">
                                  Anim Effect
                                </label>
                                <CustomSelect
                                  value={cfg.socialAnimEffect || 'FADE'}
                                  onChange={val => {
                                    updateSection(selectedSection.id, {}, {
                                      socialAnimEffect: val as NonNullable<PortalWebsiteSection['config']>['socialAnimEffect'],
                                    });
                                    setAnimationReplayKey(k => k + 1);
                                  }}
                                  options={[
                                    { value: 'FADE', label: 'Fade' },
                                    { value: 'SLIDE', label: 'Slide' },
                                    { value: 'ZOOM', label: 'Zoom' },
                                    { value: 'BOUNCE', label: 'Bounce' },
                                  ]}
                                />
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              {(cfg.socialLinks || DEFAULT_SOCIAL_NETWORKS || []).map((s, idx) => (
                                <div key={`${s.platform}-${idx}`} className="flex items-center gap-1.5">
                                  <span className="w-16 text-[11px] capitalize font-semibold truncate">
                                    {s.platform === 'x' ? 'X' : s.platform}
                                  </span>
                                  <input
                                    value={s.url}
                                    onChange={e => {
                                      const list = (cfg.socialLinks || DEFAULT_SOCIAL_NETWORKS || []).map((item, i) =>
                                        i === idx ? { ...item, url: e.target.value } : item
                                      );
                                      updateSection(selectedSection.id, {}, { socialLinks: list });
                                    }}
                                    className="flex-1 h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 text-[11px]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const list = (cfg.socialLinks || DEFAULT_SOCIAL_NETWORKS || []).map((item, i) =>
                                        i === idx ? { ...item, hidden: !item.hidden } : item
                                      );
                                      updateSection(selectedSection.id, {}, { socialLinks: list });
                                    }}
                                    className="p-1 rounded-md border border-velaza-200 dark:border-neutral-700"
                                  >
                                    {s.hidden ? <EyeOff className="w-3 h-3 opacity-45" /> : <Eye className="w-3 h-3 text-emerald-600" />}
                                  </button>
                                </div>
                              ))}
                            </div>
                            <div className="flex gap-1.5 pt-1">
                              <div className="flex-1">
                                <CustomSelect
                                  value={addSocialPlatform}
                                  onChange={setAddSocialPlatform}
                                  options={EXTRA_SOCIAL_PLATFORMS.map(p => ({ value: p.platform, label: p.label }))}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const found = EXTRA_SOCIAL_PLATFORMS.find(p => p.platform === addSocialPlatform);
                                  if (!found) return;
                                  const cur = cfg.socialLinks || [...(DEFAULT_SOCIAL_NETWORKS || [])];
                                  if (cur.some(x => x.platform === found.platform)) {
                                    showToast(`${found.label} is already added`);
                                    return;
                                  }
                                  updateSection(selectedSection.id, {}, {
                                    socialLinks: [...cur, { platform: found.platform, url: found.url, hidden: false }],
                                  });
                                }}
                                className="h-9 px-3 rounded-xl bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold shrink-0"
                              >
                                + Add
                              </button>
                            </div>
                          </InspectorAccordion>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}

              {/* TAB 3: GLOBAL THEME & 10 CURATED MODERN CHURCH TEMPLATES */}
              {leftTab === 'THEME' && (
                <div>
                  <InspectorAccordion title="Website Theme Gallery (10)">
                    <TemplatePreviewDropdown
                      value={draft.websiteTemplate || 'sanctuary'}
                      onSelect={applyTemplatePreset}
                      align="left"
                      triggerLabel="Pick a Theme"
                    />

                    <div>
                      <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1.5">
                        5-Color Website Palette
                      </label>
                      <div className="grid grid-cols-5 gap-1.5">
                        {draft.themeTokens.palette.map((hex, i) => (
                          <input
                            key={i}
                            type="color"
                            value={hex}
                            onChange={e => {
                              const next = [...draft.themeTokens.palette] as [string, string, string, string, string];
                              next[i] = e.target.value;
                              updateTheme({ palette: next });
                            }}
                            className="w-full h-8 rounded-lg border border-velaza-200 cursor-pointer"
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                        Palette Presets
                      </label>
                      <PalettePresetDropdown
                        palette={draft.themeTokens.palette}
                        onSelect={swatches => updateTheme({ palette: swatches })}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-velaza-600 dark:text-neutral-400 mb-1">
                        Page Layout
                      </label>
                      <PageLayoutAnimatedPicker
                        value={draft.themeTokens.pageLayout}
                        accent={accentHex}
                        onChange={val => updateTheme({ pageLayout: val })}
                      />
                    </div>
                  </InspectorAccordion>

                  <InspectorAccordion title="Headings Typography">
                    <div>
                      <label className="block text-[11px] font-medium text-velaza-600 mb-1">Font Family</label>
                      <CustomSelect
                        value={draft.themeTokens.headingFont}
                        onChange={val => updateTheme({ headingFont: val })}
                        options={WEBSITE_FONT_OPTIONS}
                      />
                    </div>
                    <StudioNumberScrubber
                      label="Heading Size"
                      value={draft.themeTokens.headingSizePx}
                      min={24}
                      max={72}
                      onChange={val => updateTheme({ headingSizePx: val })}
                    />
                    <StudioNumberScrubber
                      label="Line Height"
                      value={draft.themeTokens.headingLineHeight}
                      min={1}
                      max={2}
                      step={0.05}
                      unit=""
                      onChange={val => updateTheme({ headingLineHeight: Number(val.toFixed(2)) })}
                    />
                  </InspectorAccordion>

                  <InspectorAccordion title="Paragraph Typography" defaultOpen={false}>
                    <div>
                      <label className="block text-[11px] font-medium text-velaza-600 mb-1">Font Family</label>
                      <CustomSelect
                        value={draft.themeTokens.bodyFont}
                        onChange={val => updateTheme({ bodyFont: val })}
                        options={WEBSITE_FONT_OPTIONS}
                      />
                    </div>
                    <StudioNumberScrubber
                      label="Body Size"
                      value={draft.themeTokens.bodySizePx}
                      min={12}
                      max={22}
                      onChange={val => updateTheme({ bodySizePx: val })}
                    />
                    <StudioNumberScrubber
                      label="Line Height"
                      value={draft.themeTokens.bodyLineHeight}
                      min={1.2}
                      max={2.2}
                      step={0.05}
                      unit=""
                      onChange={val => updateTheme({ bodyLineHeight: Number(val.toFixed(2)) })}
                    />
                  </InspectorAccordion>

                  <InspectorAccordion title="Buttons, Links & Inputs" defaultOpen={false}>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-velaza-600 mb-1">Primary Style</label>
                        <CustomSelect
                          value={draft.themeTokens.buttonPrimaryStyle}
                          onChange={val => updateTheme({ buttonPrimaryStyle: val as PortalThemeTokens['buttonPrimaryStyle'] })}
                          options={[
                            { value: 'FILL', label: 'Fill' },
                            { value: 'OUTLINE', label: 'Outline' },
                            { value: 'SOFT', label: 'Soft' },
                          ]}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-velaza-600 mb-1">Secondary Style</label>
                        <CustomSelect
                          value={draft.themeTokens.buttonSecondaryStyle}
                          onChange={val => updateTheme({ buttonSecondaryStyle: val as PortalThemeTokens['buttonSecondaryStyle'] })}
                          options={[
                            { value: 'FILL', label: 'Fill' },
                            { value: 'OUTLINE', label: 'Outline' },
                            { value: 'SOFT', label: 'Soft' },
                          ]}
                        />
                      </div>
                    </div>
                    <StudioNumberScrubber
                      label="Button Vertical Pad"
                      value={draft.themeTokens.buttonPaddingY}
                      min={4}
                      max={24}
                      onChange={val => updateTheme({ buttonPaddingY: val })}
                    />
                    <StudioNumberScrubber
                      label="Button Horizontal Pad"
                      value={draft.themeTokens.buttonPaddingX}
                      min={8}
                      max={40}
                      onChange={val => updateTheme({ buttonPaddingX: val })}
                    />
                    <StudioNumberScrubber
                      label="Button Corners"
                      value={draft.themeTokens.buttonRadiusPx}
                      min={0}
                      max={48}
                      onChange={val => updateTheme({ buttonRadiusPx: val })}
                    />
                    <div>
                      <label className="block text-[11px] font-medium text-velaza-600 mb-1">Link Style</label>
                      <CustomSelect
                        value={draft.themeTokens.linkStyle}
                        onChange={val => updateTheme({ linkStyle: val as PortalThemeTokens['linkStyle'] })}
                        options={[
                          { value: 'HOVER_UNDERLINE', label: 'Underline on Hover' },
                          { value: 'ALWAYS_UNDERLINE', label: 'Always Underlined' },
                          { value: 'CLEAN', label: 'Clean (No Underline)' },
                        ]}
                      />
                    </div>
                    <StudioNumberScrubber
                      label="Input Radius"
                      value={draft.themeTokens.inputRadiusPx}
                      min={0}
                      max={30}
                      onChange={val => updateTheme({ inputRadiusPx: val })}
                    />
                    <StudioNumberScrubber
                      label="Input Border"
                      value={draft.themeTokens.inputBorderPx}
                      min={0}
                      max={4}
                      onChange={val => updateTheme({ inputBorderPx: val })}
                    />
                  </InspectorAccordion>

                  <InspectorAccordion title="Shadows & Icons" defaultOpen={false}>
                    <StudioNumberScrubber
                      label="Small Shadow"
                      value={draft.themeTokens.shadowSmall}
                      min={0}
                      max={12}
                      onChange={val => updateTheme({ shadowSmall: val })}
                    />
                    <StudioNumberScrubber
                      label="Normal Shadow"
                      value={draft.themeTokens.shadowNormal}
                      min={0}
                      max={24}
                      onChange={val => updateTheme({ shadowNormal: val })}
                    />
                    <StudioNumberScrubber
                      label="Large Shadow"
                      value={draft.themeTokens.shadowLarge}
                      min={0}
                      max={40}
                      onChange={val => updateTheme({ shadowLarge: val })}
                    />
                    <div>
                      <label className="block text-[11px] font-medium text-velaza-600 mb-1">Icon Style</label>
                      <div className="grid grid-cols-3 gap-1">
                        {(['OUTLINED', 'ROUNDED', 'SHARP'] as const).map(st => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateTheme({ iconStyle: st })}
                            className={`h-8 rounded-xl text-[11px] font-semibold border ${
                              draft.themeTokens.iconStyle === st ? pillActive : pillIdle
                            }`}
                          >
                            {st.charAt(0) + st.slice(1).toLowerCase()}
                          </button>
                        ))}
                      </div>
                    </div>
                  </InspectorAccordion>

                  <InspectorAccordion title="Advanced" defaultOpen={false}>
                    <label className="flex items-center justify-between text-xs font-medium">
                      <span>Show Global Header</span>
                      <input
                        type="checkbox"
                        checked={draft.themeTokens.showHeader}
                        onChange={e => updateTheme({ showHeader: e.target.checked })}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCodeModal(true)}
                      className="w-full h-8 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold hover:bg-velaza-50 dark:hover:bg-neutral-800"
                    >
                      Code Injection (&lt;head&gt; &amp; &lt;/body&gt;)
                    </button>
                  </InspectorAccordion>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* RIGHT FLOATING LIVE INTERACTIVE WEBSITE CANVAS */}
        <div
          onClick={() => !isPreviewMode && setSelectedTarget(null)}
          className={`flex-1 overflow-y-auto flex justify-center ${
            isPreviewMode
              ? 'bg-neutral-950/90 p-0'
              : 'rounded-2xl bg-velaza-100/70 dark:bg-neutral-900/70 border border-velaza-200/80 dark:border-neutral-800 p-0 sm:p-3'
          }`}
        >
          <div
            className={`${viewportFrameWidth} min-h-full bg-white shadow-xl transition-all duration-200 overflow-x-hidden ${
              isPreviewMode && viewport === 'DESKTOP'
                ? ''
                : 'rounded-2xl border border-velaza-200/80 dark:border-neutral-700'
            }`}
          >
            <WebsiteCanvasRenderer
              siteConfig={draft}
              churchName={churchName}
              churchLogo={churchLogo}
              sermons={sermons}
              mediaItems={mediaItems}
              blogs={blogs}
              articles={articles}
              forms={forms}
              events={events}
              funds={funds}
              prayerRequests={prayerRequests}
              members={members}
              currencySymbol={currencySymbol}
              votd={votd}
              activePage={activePage}
              onSelectPage={handlePageSwitch}
              viewport={viewport}
              previewAudience={previewAudience}
              editable={!isPreviewMode}
              animationReplayKey={animationReplayKey}
              highlightedTextField={highlightedTextField}
              selectedTarget={isPreviewMode ? null : selectedTarget}
              onSelectTarget={handleSelectTarget}
              onUpdateHeader={updateHeader}
              onUpdateFooter={updateFooter}
              onUpdateSubPageStyle={updateSubPageStyle}
              onInlineUpdateSection={updateSection}
              onMoveSection={handleMoveSection}
              onReorderSection={handleReorderSection}
              onDropNewSection={handleDropNewSection}
              onDropPresetSection={handleInsertPresetSection}
              onDropNewInnerBlock={handleDropNewInnerBlock}
              onDuplicateSection={handleDuplicateSection}
              onDeleteSection={handleDeleteSection}
              onInsertInnerBlock={handleInsertInnerBlock}
              onUpdateInnerBlock={handleUpdateInnerBlock}
              onReorderInnerBlock={handleReorderInnerBlock}
              onDuplicateInnerBlock={handleDuplicateInnerBlock}
              onDeleteInnerBlock={handleDeleteInnerBlock}
              onDropSectionWithPreset={handleDropSectionWithPreset}
              onDropInnerWithPreset={handleDropInnerWithPreset}
              onClearDragState={handleClearDragState}
              onOpenEditMenu={() => setShowEditMenuModal(true)}
              onOpenThemePanel={() => setLeftTab('THEME')}
              onActiveTextFieldChange={fld => {
                if (fld) setActiveTextField(fld);
              }}
              draggingBlockType={draggingBlockType}
              draggingInnerType={draggingInnerType}
              onQuickGive={onQuickGive}
              onQuickPray={onQuickPray}
            />
          </div>
        </div>
      </div>

      {/* 10-CATEGORY VISUAL BLOCK GALLERY MODAL */}
      <WebsiteBlockGalleryModal
        open={blockGalleryOpen}
        initialCategory={blockGalleryCategory}
        churchName={churchName}
        address={draft.locationAddress}
        palette={draft.themeTokens.palette}
        onClose={() => setBlockGalleryOpen(false)}
        onInsertSection={sec => handleInsertPresetSection(sec)}
      />

      {/* 15 LAYOUT PRESETS VISUAL MODAL FOR ALL 22 BLOCKS */}
      <WebsiteSectionPresetsModal
        isOpen={presetsModalState.open}
        sectionType={presetsModalState.type}
        mode={presetsModalState.mode}
        activePresetId={selectedSection?.config?.presetId}
        onClose={() => setPresetsModalState(prev => ({ ...prev, open: false }))}
        onStartDragPreset={t => setDraggingBlockType(t)}
        onSelectPreset={(targetType: PortalBlockType, preset: Section15PresetItem) => {
          if (presetsModalState.mode === 'APPLY_TO_SELECTED' && selectedSection) {
            updateSection(
              selectedSection.id,
              {
                title: selectedSection.title || preset.defaultTitle || preset.name,
                subtitle: selectedSection.subtitle || preset.defaultSubtitle,
              },
              {
                ...preset.patchConfig,
                presetId: preset.id,
              }
            );
            showToast(`Applied "${preset.name}" layout preset`);
          } else {
            const tile = WEBSITE_SECTION_TILES.find(t => t.type === targetType);
            const newSec: PortalWebsiteSection = {
              id: `sec-${targetType.toLowerCase()}-${Date.now()}`,
              type: targetType,
              title: preset.defaultTitle || tile?.defaultTitle || preset.name,
              subtitle: preset.defaultSubtitle || tile?.defaultSubtitle || '',
              enabled: true,
              order: draft.sections.length,
              config: {
                ...(tile?.defaultConfig || {}),
                ...preset.patchConfig,
                presetId: preset.id,
              },
            };
            handleInsertPresetSection(newSec);
            showToast(`Added "${preset.name}" block`);
          }
          setPresetsModalState(prev => ({ ...prev, open: false }));
        }}
      />

      {/* 20 INNER CONTENT ELEMENTS × 15 VISUAL STYLES MODAL */}
      <WebsiteInnerElementGalleryModal
        isOpen={innerGalleryState.open}
        initialType={innerGalleryState.initialType}
        onClose={() => setInnerGalleryState(prev => ({ ...prev, open: false }))}
        onStartDragElement={t => setDraggingInnerType(t)}
        onSelectElement={(type: PortalInnerBlockType, preset: InnerElement15Preset) => {
          const targetSecId =
            (selectedTarget?.kind === 'SECTION' ? selectedTarget.sectionId : null) ||
            draft.sections[0]?.id;
          if (!targetSecId) {
            showToast('Add a section block first, then insert elements');
            return;
          }
          handleDropInnerWithPreset(targetSecId, type, preset.patch);
          setInnerGalleryState(prev => ({ ...prev, open: false }));
        }}
      />

      {/* ODOO-STYLE MENU & MEGA MENU VISUAL EDITOR MODAL (CRISP LIGHT STUDIO) */}
      {showEditMenuModal && (() => {
        const enabledPages = draft.enabledWebsitePages || draft.enabledAppTabs;
        const currentMenuItems: PortalHeaderMenuItem[] =
          Array.isArray(draft.headerConfig.menuItems) && draft.headerConfig.menuItems.length > 0
            ? draft.headerConfig.menuItems
            : [
                ...PAGE_OPTIONS.filter(opt =>
                  opt.value === 'contact' ? enabledPages.contact !== false : Boolean(enabledPages[opt.value])
                ).map(opt => ({
                  id: `page-${opt.value}`,
                  label: opt.label,
                  target: opt.value,
                })),
                ...(draft.headerConfig.customLinks || []).map(l => ({
                  id: l.id,
                  label: l.label,
                  target: l.target,
                })),
              ];

        const saveMenuItems = (nextItems: PortalHeaderMenuItem[]) => {
          updateHeader({ menuItems: nextItems });
        };

        const updateItem = (id: string, patch: Partial<PortalHeaderMenuItem>) => {
          saveMenuItems(currentMenuItems.map(item => (item.id === id ? { ...item, ...patch } : item)));
        };

        const moveItem = (idx: number, dir: -1 | 1) => {
          const target = idx + dir;
          if (target < 0 || target >= currentMenuItems.length) return;
          const copy = [...currentMenuItems];
          const [moved] = copy.splice(idx, 1);
          copy.splice(target, 0, moved);
          saveMenuItems(copy);
        };

        const MEGA_TEMPLATES: Array<{
          id: PortalMegaMenuTemplateId;
          label: string;
          desc: string;
        }> = [
          { id: 'MINISTRIES_GRID', label: 'Ministries Grid', desc: '6-card ministry directory with icons' },
          { id: 'VISIT_CAMPUS', label: 'Visit & Campus Map', desc: 'Service times, quick links & live map' },
          { id: 'MEDIA_PLAY', label: 'Media & Play Showcase', desc: 'Recent Play videos + resource links' },
          { id: 'QUICK_LINKS_CARD', label: 'Quick Links + Feature', desc: '2-column links + welcome hero card' },
        ];

        return (
          <div
            onClick={() => setShowEditMenuModal(false)}
            className="fixed inset-0 z-[260] bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[88vh] rounded-2xl bg-white border border-velaza-200 shadow-2xl flex flex-col overflow-hidden text-velaza-900"
            >
              <div className="px-5 py-4 border-b border-velaza-200 bg-velaza-50/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-velaza-800 text-white flex items-center justify-center">
                    <Menu className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-velaza-900">
                      Header Menu & Mega Menu Editor
                    </h3>
                    <p className="text-[11px] text-velaza-500">
                      Add, reorder, hide, or turn any navigation item into a visual church Mega Menu
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditMenuModal(false)}
                  className="w-8 h-8 rounded-lg border border-velaza-200 bg-white hover:bg-velaza-100 flex items-center justify-center text-velaza-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                {/* Quick Add Menu Link or Mega Menu */}
                <div className="p-3.5 rounded-xl bg-velaza-50/80 border border-velaza-200/80 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-velaza-600">
                    Add New Header Item
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={newMenuLinkLabel}
                      onChange={e => setNewMenuLinkLabel(e.target.value)}
                      placeholder="Menu Title (e.g. Ministries, Visit)"
                      className="flex-1 min-w-[160px] h-9 px-3 rounded-xl border border-velaza-200 bg-white text-xs text-velaza-900 focus:outline-none focus:border-velaza-700"
                    />
                    <input
                      value={newMenuLinkTarget}
                      onChange={e => setNewMenuLinkTarget(e.target.value)}
                      placeholder="Page key (events), https://..., or mailto:..."
                      className="flex-1 min-w-[190px] h-9 px-3 rounded-xl border border-velaza-200 bg-white text-xs text-velaza-900 focus:outline-none focus:border-velaza-700"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newMenuLinkLabel.trim()) return;
                        const nextItem: PortalHeaderMenuItem = {
                          id: `menu-${Date.now()}`,
                          label: newMenuLinkLabel.trim(),
                          target: newMenuLinkTarget.trim() || 'home',
                        };
                        saveMenuItems([...currentMenuItems, nextItem]);
                        setNewMenuLinkLabel('');
                        setNewMenuLinkTarget('');
                      }}
                      className="h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Link
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextItem: PortalHeaderMenuItem = {
                          id: `mega-${Date.now()}`,
                          label: newMenuLinkLabel.trim() || 'Ministries',
                          target: newMenuLinkTarget.trim() || 'events',
                          isMegaMenu: true,
                          megaMenuTemplate: 'MINISTRIES_GRID',
                          megaMenuSubtitle: 'Discover ministries, community groups, and weekly gatherings',
                        };
                        saveMenuItems([...currentMenuItems, nextItem]);
                        setNewMenuLinkLabel('');
                        setNewMenuLinkTarget('');
                      }}
                      className="h-9 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" /> Add Mega Menu
                    </button>
                  </div>
                </div>

                {/* Editable Menu Items List */}
                <div className="space-y-2.5">
                  {currentMenuItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-xl border transition-all space-y-3 ${
                        item.hidden
                          ? 'border-velaza-200/70 bg-velaza-50/50 opacity-60'
                          : 'border-velaza-200 bg-white shadow-2xs'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveItem(idx, -1)}
                            className="p-1.5 rounded-lg border border-velaza-200 bg-velaza-50 hover:bg-velaza-100 disabled:opacity-35"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === currentMenuItems.length - 1}
                            onClick={() => moveItem(idx, 1)}
                            className="p-1.5 rounded-lg border border-velaza-200 bg-velaza-50 hover:bg-velaza-100 disabled:opacity-35"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <input
                          value={item.label}
                          onChange={e => updateItem(item.id, { label: e.target.value })}
                          placeholder="Label"
                          className="w-36 h-8 px-2.5 rounded-lg border border-velaza-200 bg-velaza-50/50 text-xs font-semibold text-velaza-900"
                        />
                        <input
                          value={item.target}
                          onChange={e => updateItem(item.id, { target: e.target.value })}
                          placeholder="Page / URL / mailto:"
                          className="flex-1 min-w-[140px] h-8 px-2.5 rounded-lg border border-velaza-200 bg-velaza-50/50 text-xs text-velaza-700"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            updateItem(item.id, {
                              isMegaMenu: !item.isMegaMenu,
                              megaMenuTemplate: item.megaMenuTemplate || 'MINISTRIES_GRID',
                            })
                          }
                          className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors inline-flex items-center gap-1 ${
                            item.isMegaMenu
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-white text-velaza-700 border-velaza-200 hover:bg-velaza-50'
                          }`}
                        >
                          <LayoutGrid className="w-3 h-3" />
                          Mega Menu
                        </button>

                        <button
                          type="button"
                          onClick={() => updateItem(item.id, { hidden: !item.hidden })}
                          className="p-1.5 rounded-lg border border-velaza-200 hover:bg-velaza-50 text-velaza-600"
                          title={item.hidden ? 'Show in header' : 'Hide from header'}
                        >
                          {item.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => saveMenuItems(currentMenuItems.filter(m => m.id !== item.id))}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                          title="Delete menu item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* 4 Visual Mega Menu Templates when Mega Menu is enabled */}
                      {item.isMegaMenu && (
                        <div className="pt-2.5 border-t border-velaza-100 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-velaza-700">
                              Select Mega Menu Layout Template (4 Visual Previews)
                            </span>
                            <input
                              value={item.megaMenuSubtitle || ''}
                              onChange={e => updateItem(item.id, { megaMenuSubtitle: e.target.value })}
                              placeholder="Optional Mega Menu subtitle..."
                              className="w-64 h-7 px-2.5 rounded-lg border border-velaza-200 bg-velaza-50/60 text-[11px] text-velaza-700"
                            />
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {MEGA_TEMPLATES.map(tpl => {
                              const selected = (item.megaMenuTemplate || 'MINISTRIES_GRID') === tpl.id;
                              return (
                                <button
                                  key={tpl.id}
                                  type="button"
                                  onClick={() => updateItem(item.id, { megaMenuTemplate: tpl.id })}
                                  className={`p-2 rounded-xl border text-left transition-all ${
                                    selected
                                      ? 'border-teal-600 bg-teal-50/50 ring-2 ring-teal-500/20'
                                      : 'border-velaza-200 bg-white hover:border-velaza-400'
                                  }`}
                                >
                                  {/* Mini Visual Wireframe Preview */}
                                  <div className="h-14 rounded-lg bg-velaza-50 border border-velaza-200/80 p-1.5 mb-1.5 overflow-hidden">
                                    {tpl.id === 'MINISTRIES_GRID' && (
                                      <div className="grid grid-cols-3 gap-1 h-full">
                                        {[0, 1, 2, 3, 4, 5].map(n => (
                                          <div key={n} className="rounded bg-white border border-velaza-200 flex items-center justify-center">
                                            <span className="w-2 h-2 rounded-full bg-teal-500/70" />
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    {tpl.id === 'VISIT_CAMPUS' && (
                                      <div className="grid grid-cols-3 gap-1 h-full">
                                        <div className="space-y-1 p-0.5">
                                          <div className="h-1.5 w-full rounded bg-velaza-700/70" />
                                          <div className="h-1 w-4/5 rounded bg-velaza-400" />
                                          <div className="h-2.5 w-8 rounded bg-teal-600 mt-1" />
                                        </div>
                                        <div className="space-y-1 p-0.5">
                                          <div className="h-1.5 rounded bg-velaza-300" />
                                          <div className="h-1.5 rounded bg-velaza-300" />
                                          <div className="h-1.5 rounded bg-velaza-300" />
                                        </div>
                                        <div className="rounded bg-emerald-100 border border-emerald-200 flex items-center justify-center">
                                          <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                                        </div>
                                      </div>
                                    )}
                                    {tpl.id === 'MEDIA_PLAY' && (
                                      <div className="grid grid-cols-3 gap-1 h-full">
                                        <div className="space-y-1">
                                          <div className="h-2 rounded bg-white border border-velaza-200" />
                                          <div className="h-2 rounded bg-white border border-velaza-200" />
                                          <div className="h-2 rounded bg-white border border-velaza-200" />
                                        </div>
                                        <div className="col-span-2 grid grid-cols-2 gap-1">
                                          <div className="rounded bg-slate-800 flex items-center justify-center">
                                            <Play className="w-2.5 h-2.5 text-white" />
                                          </div>
                                          <div className="rounded bg-slate-700 flex items-center justify-center">
                                            <Play className="w-2.5 h-2.5 text-white" />
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                    {tpl.id === 'QUICK_LINKS_CARD' && (
                                      <div className="grid grid-cols-3 gap-1 h-full">
                                        <div className="col-span-2 grid grid-cols-2 gap-1">
                                          {[0, 1, 2, 3].map(n => (
                                            <div key={n} className="rounded bg-white border border-velaza-200" />
                                          ))}
                                        </div>
                                        <div className="rounded bg-gradient-to-br from-velaza-800 to-teal-600 p-1 flex flex-col justify-end">
                                          <div className="h-1.5 w-full rounded bg-white/80" />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                  <div className="text-[11px] font-bold text-velaza-900 truncate">{tpl.label}</div>
                                  <div className="text-[10px] text-velaza-500 leading-tight line-clamp-2">{tpl.desc}</div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-velaza-200 bg-velaza-50/70 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => updateHeader({ menuItems: undefined })}
                  className="text-xs font-semibold text-velaza-600 hover:text-velaza-900 underline-offset-4 hover:underline"
                >
                  Reset to Default Pages
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditMenuModal(false)}
                  className="h-9 px-5 rounded-xl bg-velaza-800 hover:bg-velaza-900 text-white text-xs font-bold"
                >
                  Done Editing Menu
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* CODE INJECTION MODAL */}
      {showCodeModal && (
        <div
          onClick={() => setShowCodeModal(false)}
          className="fixed inset-0 z-[150] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Custom Code Injection</h3>
              <button type="button" onClick={() => setShowCodeModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-velaza-600 mb-1">&lt;head&gt; Code</label>
              <textarea
                rows={4}
                value={draft.themeTokens.headCode || ''}
                onChange={e => updateTheme({ headCode: e.target.value })}
                placeholder="<!-- Analytics or custom font links -->"
                className="w-full p-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-velaza-600 mb-1">&lt;/body&gt; Code</label>
              <textarea
                rows={4}
                value={draft.themeTokens.bodyCode || ''}
                onChange={e => updateTheme({ bodyCode: e.target.value })}
                placeholder="<!-- Custom scripts -->"
                className="w-full p-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs font-mono"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowCodeModal(false)}
                className="h-9 px-4 rounded-xl bg-velaza-800 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[160] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-2xl">
            <div className="text-sm font-bold">{confirmDialog.title}</div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="h-9 px-4 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
                className="h-9 px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STUDIO TOAST */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[220] px-4 py-2 rounded-xl bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold shadow-2xl">
          {toast}
        </div>
      )}
    </div>,
    document.body
  );
};
