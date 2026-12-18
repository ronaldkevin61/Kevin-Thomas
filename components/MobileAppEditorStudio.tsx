import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bell,
  Bold,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ClipboardList,
  Code2,
  DollarSign,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  GripVertical,
  HandHeart,
  Headphones,
  Home,
  Image as ImageIcon,
  Italic,
  Layers,
  LayoutGrid,
  Link2,
  MapPin,
  Maximize2,
  Palette,
  Play,
  Plus,
  Radio,
  Search,
  Settings,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Type,
  Underline,
  Upload,
  User,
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
  PortalCustomAppPage,
  PortalMediaItem,
  PortalMemberProfileEditRequest,
  PortalPageToggles,
  PortalSermon,
  PortalSiteConfig,
  PortalWebsiteSection,
  PrayerRequestItem,
} from '../types';
import { MobileAppScreenKey, PortalLivePreview } from './PortalLivePreview';
import {
  APP_NAV_TAB_CATALOG,
  AppStyleAndDockPanel,
  PushSchedulerAndApprovalsPanel,
  getOrderedAppTabKeys,
} from './PortalAppStudioControls';
import { StandardToggleSwitch } from './StandardUIControls';

export const MOBILE_APP_STYLE_PACKS: Array<{
  id: NonNullable<PortalSiteConfig['appStylePack']>;
  label: string;
  tagline: string;
  previewBg: string;
  previewCard: string;
  previewAccent: string;
  defaults: Partial<PortalSiteConfig>;
}> = [
  {
    id: 'LIQUID_GLASS',
    label: 'iOS Liquid Glass',
    tagline: 'Translucent frosted layers & floating dock',
    previewBg: 'linear-gradient(135deg, #e0f2fe 0%, #f0fdfa 100%)',
    previewCard: 'rgba(255,255,255,0.72)',
    previewAccent: '#1F3B34',
    defaults: {
      appStylePack: 'LIQUID_GLASS',
      appDockStyle: 'FLOATING_GLASS',
      appGlassMode: 'LIQUID_GLASS',
      appSurfaceStyle: 'LIQUID_GLASS',
      appHeroButtonStyle: 'LIQUID_GLASS',
    },
  },
  {
    id: 'WARM_EDITORIAL',
    label: 'Warm Editorial Cards',
    tagline: 'Soft ivory paper, serif display & warm shadows',
    previewBg: 'linear-gradient(135deg, #faf5ef 0%, #f3ebe0 100%)',
    previewCard: '#ffffff',
    previewAccent: '#b45309',
    defaults: {
      appStylePack: 'WARM_EDITORIAL',
      appDockStyle: 'CLASSIC_BAR',
      appGlassMode: 'FROSTED',
      appSurfaceStyle: 'TONAL_M3',
      appHeroButtonStyle: 'SOLID',
      appBibleStyle: 'EDITORIAL_SERIF',
    },
  },
  {
    id: 'DARK_SANCTUARY',
    label: 'Bold Dark Sanctuary',
    tagline: 'Obsidian depth with radiant accent glow',
    previewBg: 'linear-gradient(135deg, #090d16 0%, #172033 100%)',
    previewCard: '#1e293b',
    previewAccent: '#34d399',
    defaults: {
      appStylePack: 'DARK_SANCTUARY',
      appDockStyle: 'FLOATING_GLASS',
      appGlassMode: 'LIQUID_GLASS',
      appSurfaceStyle: 'LIQUID_GLASS',
      appHeroButtonStyle: 'SOLID',
      appBibleStyle: 'NIGHT_STUDY',
    },
  },
  {
    id: 'M3_EXPRESSIVE',
    label: 'Material 3 Expressive',
    tagline: 'Soft tonal containers & rounded pill dock',
    previewBg: 'linear-gradient(135deg, #ecfdf5 0%, #f4f1e8 100%)',
    previewCard: '#f1f5f9',
    previewAccent: '#059669',
    defaults: {
      appStylePack: 'M3_EXPRESSIVE',
      appDockStyle: 'MINIMAL_DOCK',
      appGlassMode: 'FROSTED',
      appSurfaceStyle: 'TONAL_M3',
      appHeroButtonStyle: 'M3_TONAL',
    },
  },
  {
    id: 'CRISP_MINIMAL',
    label: 'Crisp Minimalist',
    tagline: 'Clean gallery white with fine hairline depth',
    previewBg: '#ffffff',
    previewCard: '#f8fafc',
    previewAccent: '#152924',
    defaults: {
      appStylePack: 'CRISP_MINIMAL',
      appDockStyle: 'CLASSIC_BAR',
      appGlassMode: 'NONE',
      appSurfaceStyle: 'CRISP_FLAT',
      appHeroButtonStyle: 'OUTLINE_PILL',
    },
  },
];

interface AppCardCatalogItem {
  id: string;
  type: PortalBlockType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  defaultTitle: string;
  defaultSubtitle: string;
  defaultConfig?: PortalWebsiteSection['config'];
}

const APP_CARD_CATALOG: AppCardCatalogItem[] = [
  {
    id: 'container',
    type: 'CONTAINER',
    label: 'Container',
    icon: LayoutGrid,
    defaultTitle: 'Church Update',
    defaultSubtitle: 'Custom announcement card',
    defaultConfig: { bodyText: 'Share important announcements, Sunday notes, or ministry updates here.', buttonLabel: 'Learn More', audience: 'ALL' },
  },
  {
    id: 'link',
    type: 'LINK',
    label: 'Link',
    icon: Link2,
    defaultTitle: 'Quick Link',
    defaultSubtitle: 'Direct tap shortcut',
    defaultConfig: { buttonLabel: 'Open Link', url: 'https://', audience: 'ALL' },
  },
  {
    id: 'video',
    type: 'VIDEO',
    label: 'Video',
    icon: Video,
    defaultTitle: 'Featured Video',
    defaultSubtitle: 'Watch church highlights',
    defaultConfig: { videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', audience: 'ALL' },
  },
  {
    id: 'audio',
    type: 'AUDIO',
    label: 'Audio',
    icon: Headphones,
    defaultTitle: 'Podcast & Worship',
    defaultSubtitle: 'Listen on the go',
    defaultConfig: { audioUrl: '', audience: 'ALL' },
  },
  {
    id: 'photos',
    type: 'PHOTO',
    label: 'Photos',
    icon: ImageIcon,
    defaultTitle: 'Photo Highlight',
    defaultSubtitle: 'Campus visual spotlight',
    defaultConfig: { imageUrl: '', audience: 'ALL' },
  },
  {
    id: 'media',
    type: 'SERMONS',
    label: 'Media',
    icon: Play,
    defaultTitle: 'Latest Media',
    defaultSubtitle: 'Stream recent sermons & worship',
    defaultConfig: { audience: 'ALL' },
  },
  {
    id: 'form',
    type: 'FORM',
    label: 'Form',
    icon: ClipboardList,
    defaultTitle: 'Connect Form',
    defaultSubtitle: 'Plan a visit or sign up',
    defaultConfig: { audience: 'ALL' },
  },
  {
    id: 'event',
    type: 'EVENTS',
    label: 'Event',
    icon: Calendar,
    defaultTitle: 'Featured Event',
    defaultSubtitle: 'RSVP in one tap',
    defaultConfig: { audience: 'ALL' },
  },
  {
    id: 'upcoming_events',
    type: 'EVENTS',
    label: 'Upcoming Events',
    icon: Calendar,
    defaultTitle: 'Upcoming Events',
    defaultSubtitle: 'This week at church',
    defaultConfig: { audience: 'ALL' },
  },
  {
    id: 'calendar',
    type: 'CALENDAR',
    label: 'Calendar',
    icon: Calendar,
    defaultTitle: 'Church Calendar',
    defaultSubtitle: 'Browse monthly schedule',
    defaultConfig: { audience: 'ALL' },
  },
  {
    id: 'article',
    type: 'ARTICLES',
    label: 'Article',
    icon: Layers,
    defaultTitle: 'Featured Article',
    defaultSubtitle: 'Discipleship & study guide',
    defaultConfig: { audience: 'ALL' },
  },
  {
    id: 'blog',
    type: 'BLOGS',
    label: 'Blog',
    icon: FileText,
    defaultTitle: 'Pastoral Blog',
    defaultSubtitle: 'Devotionals & church stories',
    defaultConfig: { audience: 'ALL' },
  },
  {
    id: 'donate',
    type: 'GIVING',
    label: 'Donate Button',
    icon: DollarSign,
    defaultTitle: 'Give Online',
    defaultSubtitle: 'Fast & secure tithes and offerings',
    defaultConfig: { buttonLabel: 'Give Now', audience: 'ALL' },
  },
  {
    id: 'map',
    type: 'GOOGLE_MAPS',
    label: 'Google Map',
    icon: MapPin,
    defaultTitle: 'Find Our Campus',
    defaultSubtitle: 'Directions & parking',
    defaultConfig: { mapAddress: '', audience: 'ALL' },
  },
  {
    id: 'social',
    type: 'SOCIAL_LINKS',
    label: 'Social Media Links',
    icon: Share2,
    defaultTitle: 'Social Media Links',
    defaultSubtitle: 'Follow us online',
    defaultConfig: {
      audience: 'ALL',
      socialLinks: [
        { platform: 'facebook', url: '' },
        { platform: 'instagram', url: '' },
        { platform: 'twitter', url: '' },
        { platform: 'tiktok', url: '' },
        { platform: 'spotify', url: '' },
        { platform: 'youtube', url: '' },
        { platform: 'soundcloud', url: '' },
        { platform: 'website', url: '' },
        { platform: 'zoom', url: '' },
      ],
    },
  },
  {
    id: 'livestream',
    type: 'LIVE_STREAMING',
    label: 'Live Streaming',
    icon: Radio,
    defaultTitle: 'Sunday Service Live',
    defaultSubtitle: 'Tap to worship live',
    defaultConfig: { audience: 'ALL' },
  },
  {
    id: 'text_html',
    type: 'TEXT_HTML',
    label: 'Text/HTML',
    icon: Type,
    defaultTitle: 'Welcome to Our Church',
    defaultSubtitle: '',
    defaultConfig: {
      audience: 'ALL',
      bodyText:
        'Welcome to our official church app. We are glad you are here and hope this app helps you feel at home whether you are visiting or are already part of our community.',
      htmlContent:
        'Welcome to our official church app. We are glad you are here and hope this app helps you feel at home whether you are visiting or are already part of our community.',
      backgroundColor: '#1F3B34',
      textColor: '#FFFFFF',
    },
  },
  {
    id: 'votd',
    type: 'VERSE_OF_DAY',
    label: 'Verse of the Day',
    icon: BookOpen,
    defaultTitle: 'Verse of the Day',
    defaultSubtitle: 'Automatic daily scripture',
    defaultConfig: { audience: 'ALL' },
  },
  {
    id: 'prayer',
    type: 'PRAYER',
    label: 'Prayer Wall',
    icon: HandHeart,
    defaultTitle: 'Prayer Wall',
    defaultSubtitle: 'Share & pray together',
    defaultConfig: { audience: 'ALL' },
  },
];

const SOCIAL_FIELDS: Array<{ platform: string; label: string; placeholder: string }> = [
  { platform: 'facebook', label: 'Facebook Link', placeholder: 'https://www.facebook.com/...' },
  { platform: 'instagram', label: 'Instagram Link', placeholder: 'https://www.instagram.com/...' },
  { platform: 'twitter', label: 'Twitter Link', placeholder: 'https://x.com/...' },
  { platform: 'tiktok', label: 'TikTok Link', placeholder: 'https://www.tiktok.com/@...' },
  { platform: 'spotify', label: 'Spotify Link', placeholder: 'https://open.spotify.com/...' },
  { platform: 'youtube', label: 'Youtube Link', placeholder: 'https://www.youtube.com/...' },
  { platform: 'soundcloud', label: 'SoundCloud Link', placeholder: 'https://soundcloud.com/...' },
  { platform: 'website', label: 'Website Link', placeholder: 'https://www.yourchurch.org/' },
  { platform: 'zoom', label: 'Zoom Link', placeholder: 'https://zoom.us/j/...' },
];

const TAB_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  home: Home,
  sermons: Play,
  bible: BookOpen,
  events: Calendar,
  giving: DollarSign,
  prayer: HandHeart,
  notifications: Bell,
  profile: User,
  settings: Settings,
  blogs: FileText,
  articles: Layers,
  media: FolderOpen,
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export interface MobileAppEditorStudioProps {
  isOpen: boolean;
  onClose: () => void;
  siteConfig: PortalSiteConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<PortalSiteConfig>>;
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
  activeMobileTab: MobileAppScreenKey;
  onSelectMobileTab: (tab: MobileAppScreenKey) => void;
  onQuickGive: (amount: number, fundId: string, donorName: string) => void;
  onQuickPray: (requesterName: string, title: string, details: string) => void;
  onSubmitProfileEditRequest: (
    req: Omit<PortalMemberProfileEditRequest, 'id' | 'submittedAt' | 'status'>
  ) => void;
  onApproveMemberEdit: (req: PortalMemberProfileEditRequest) => void;
  showToast: (msg: string) => void;
}

export const MobileAppEditorStudio: React.FC<MobileAppEditorStudioProps> = ({
  isOpen,
  onClose,
  siteConfig,
  setSiteConfig,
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
  activeMobileTab,
  onSelectMobileTab,
  onQuickGive,
  onQuickPray,
  onSubmitProfileEditRequest,
  onApproveMemberEdit,
  showToast,
}) => {
  // Active page selection: 'home' | custom page id
  const [selectedPageId, setSelectedPageId] = useState<string>('home');
  const [previewRole, setPreviewRole] = useState<'GUEST' | 'MEMBER'>('GUEST');
  const [cardSearch, setCardSearch] = useState('');

  // Responsive mobile/tablet pane switcher
  const [mobilePane, setMobilePane] = useState<'CARDS' | 'EDIT' | 'PREVIEW'>('EDIT');
  const [tabletLeftPane, setTabletLeftPane] = useState<'CARDS' | 'EDIT'>('EDIT');

  // Resizable 3-column desktop widths (px)
  const [leftWidth, setLeftWidth] = useState<number>(280);
  const [rightWidth, setRightWidth] = useState<number>(372);
  const resizingRef = useRef<'LEFT' | 'RIGHT' | null>(null);
  const resizeStartXRef = useRef<number>(0);
  const resizeStartValRef = useRef<number>(0);

  // Card editor draft state (Left pane switches cleanly into Card Editor when editing a card)
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardDraft, setCardDraft] = useState<PortalWebsiteSection | null>(null);
  const [textUndoStack, setTextUndoStack] = useState<string[]>([]);
  const [textRedoStack, setTextRedoStack] = useState<string[]>([]);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);

  // Drag & drop state
  const [dragBlockId, setDragBlockId] = useState<string | null>(null);
  const [draggingCatalogId, setDraggingCatalogId] = useState<string | null>(null);
  const [dropIndicator, setDropIndicator] = useState<{ id: string; pos: 'BEFORE' | 'AFTER' } | null>(
    null
  );

  // Modals: Add/Edit Page, Menu Setup, Settings, Fullscreen Preview
  const [pageModalMode, setPageModalMode] = useState<'ADD' | 'EDIT' | null>(null);
  const [pageForm, setPageForm] = useState<{
    id: string;
    title: string;
    bannerUrl: string;
    visibility: 'GUEST' | 'MEMBER' | 'BOTH';
    backgroundColor: string;
    marginPx: number;
  }>({
    id: '',
    title: '',
    bannerUrl: '',
    visibility: 'BOTH',
    backgroundColor: '#F4F1E8',
    marginPx: 8,
  });

  const [isMenuSetupOpen, setIsMenuSetupOpen] = useState(false);
  const [menuDraftOrder, setMenuDraftOrder] = useState<Array<keyof PortalPageToggles>>([]);
  const [menuDraftEnabled, setMenuDraftEnabled] = useState<PortalPageToggles>(
    siteConfig.enabledAppTabs
  );
  const [menuDraftVisibility, setMenuDraftVisibility] = useState<
    Partial<Record<keyof PortalPageToggles, 'ALL' | 'GUEST' | 'MEMBER'>>
  >(siteConfig.appTabVisibility || {});
  const [menuDraftLabels, setMenuDraftLabels] = useState<Record<string, string>>(
    siteConfig.appTabLabels || {}
  );
  const [menuDraftCustomPages, setMenuDraftCustomPages] = useState<PortalCustomAppPage[]>(
    siteConfig.appCustomPages || []
  );
  const [renamingTabKey, setRenamingTabKey] = useState<string | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'STYLE_PACKS' | 'DOCK' | 'PUSH'>('STYLE_PACKS');

  const [isFullScreenOpen, setIsFullScreenOpen] = useState(false);
  const [fullScreenDevice, setFullScreenDevice] = useState<'MOBILE' | 'TABLET'>('MOBILE');

  // Pointer resize listeners
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!resizingRef.current) return;
      const dx = e.clientX - resizeStartXRef.current;
      if (resizingRef.current === 'LEFT') {
        const next = Math.max(240, Math.min(380, resizeStartValRef.current + dx));
        setLeftWidth(next);
      } else if (resizingRef.current === 'RIGHT') {
        const next = Math.max(336, Math.min(440, resizeStartValRef.current - dx));
        setRightWidth(next);
      }
    };
    const onUp = () => {
      resizingRef.current = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const startResize = (which: 'LEFT' | 'RIGHT', e: React.PointerEvent) => {
    e.preventDefault();
    resizingRef.current = which;
    resizeStartXRef.current = e.clientX;
    resizeStartValRef.current = which === 'LEFT' ? leftWidth : rightWidth;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const customPages = useMemo(() => siteConfig.appCustomPages || [], [siteConfig.appCustomPages]);
  const activeCustomPage = useMemo(
    () => (selectedPageId === 'home' ? null : customPages.find(p => p.id === selectedPageId) || null),
    [customPages, selectedPageId]
  );

  // Cards for currently selected page (Home reads siteConfig.appSections; custom page reads its own sections)
  const activeCards = useMemo(() => {
    const src = activeCustomPage
      ? activeCustomPage.sections || []
      : Array.isArray(siteConfig.appSections)
      ? siteConfig.appSections
      : [];
    return [...src].sort((a, b) => a.order - b.order);
  }, [activeCustomPage, siteConfig.appSections]);

  const filteredCatalog = useMemo(() => {
    const q = cardSearch.trim().toLowerCase();
    if (!q) return APP_CARD_CATALOG;
    return APP_CARD_CATALOG.filter(c => c.label.toLowerCase().includes(q));
  }, [cardSearch]);

  const pendingApprovals = (siteConfig.memberProfileEditRequests || []).filter(
    r => r.status === 'PENDING'
  ).length;

  if (!isOpen) return null;

  const commitCards = (nextList: PortalWebsiteSection[]) => {
    const reindexed = nextList.map((b, i) => ({ ...b, order: i + 1 }));
    if (activeCustomPage) {
      setSiteConfig(prev => ({
        ...prev,
        appCustomPages: (prev.appCustomPages || []).map(p =>
          p.id === activeCustomPage.id ? { ...p, sections: reindexed } : p
        ),
      }));
    } else {
      setSiteConfig(prev => ({ ...prev, appSections: reindexed }));
    }
  };

  const openCardEditor = (card: PortalWebsiteSection) => {
    setEditingCardId(card.id);
    setCardDraft(JSON.parse(JSON.stringify(card)));
    setTextUndoStack([]);
    setTextRedoStack([]);
    setMobilePane('CARDS');
    setTabletLeftPane('CARDS');
  };

  const closeCardEditor = () => {
    setEditingCardId(null);
    setCardDraft(null);
  };

  const saveCardDraft = () => {
    if (!cardDraft) return;
    const next = activeCards.map(c => (c.id === cardDraft.id ? cardDraft : c));
    commitCards(next);
    showToast(`Saved "${cardDraft.title || 'Card'}"`);
    closeCardEditor();
  };

  const addCardFromCatalog = (catalogId: string, insertAtIndex?: number) => {
    const item = APP_CARD_CATALOG.find(c => c.id === catalogId) || APP_CARD_CATALOG[0];
    const clonedCfg: NonNullable<PortalWebsiteSection['config']> = item.defaultConfig
      ? JSON.parse(JSON.stringify(item.defaultConfig))
      : { audience: 'ALL' };
    if (item.type === 'GOOGLE_MAPS' && !clonedCfg.mapAddress) {
      clonedCfg.mapAddress = siteConfig.locationAddress;
    }
    const newCard: PortalWebsiteSection = {
      id: `app-card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: item.type,
      title: item.defaultTitle,
      subtitle: item.defaultSubtitle,
      enabled: true,
      order: activeCards.length + 1,
      config: clonedCfg,
    };
    const next = [...activeCards];
    if (typeof insertAtIndex === 'number' && insertAtIndex >= 0 && insertAtIndex <= next.length) {
      next.splice(insertAtIndex, 0, newCard);
    } else {
      next.push(newCard);
    }
    commitCards(next);
    if (!activeCustomPage) onSelectMobileTab('home');
    openCardEditor(newCard);
    showToast(`Added "${item.label}" card`);
  };

  const reorderCards = (sourceId: string, targetId: string, pos: 'BEFORE' | 'AFTER') => {
    if (sourceId === targetId) return;
    const list = [...activeCards];
    const fromIdx = list.findIndex(c => c.id === sourceId);
    if (fromIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    const toIdx = list.findIndex(c => c.id === targetId);
    if (toIdx < 0) return;
    list.splice(pos === 'AFTER' ? toIdx + 1 : toIdx, 0, moved);
    commitCards(list);
  };

  const moveCardOffset = (id: string, delta: -1 | 1) => {
    const idx = activeCards.findIndex(c => c.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= activeCards.length) return;
    const list = [...activeCards];
    const [moved] = list.splice(idx, 1);
    list.splice(target, 0, moved);
    commitCards(list);
  };

  const deleteCard = (id: string) => {
    commitCards(activeCards.filter(c => c.id !== id));
    if (editingCardId === id) closeCardEditor();
    showToast('Card deleted');
  };

  const openAddPageModal = () => {
    setPageForm({
      id: '',
      title: '',
      bannerUrl: '',
      visibility: 'BOTH',
      backgroundColor: '#F4F1E8',
      marginPx: 8,
    });
    setPageModalMode('ADD');
  };

  const openEditCurrentPageModal = () => {
    if (activeCustomPage) {
      setPageForm({
        id: activeCustomPage.id,
        title: activeCustomPage.title,
        bannerUrl: activeCustomPage.bannerUrl || '',
        visibility: activeCustomPage.visibility || 'BOTH',
        backgroundColor: activeCustomPage.backgroundColor || '#F4F1E8',
        marginPx: activeCustomPage.marginPx ?? 8,
      });
      setPageModalMode('EDIT');
    } else {
      // Edit Home page quick banner/title settings via Add/Edit modal in EDIT mode for home
      setPageForm({
        id: 'home',
        title: siteConfig.heroTitle || `${churchName} Home`,
        bannerUrl: siteConfig.heroBannerUrl || '',
        visibility: 'BOTH',
        backgroundColor: '#F4F1E8',
        marginPx: 8,
      });
      setPageModalMode('EDIT');
    }
  };

  const savePageModal = () => {
    const cleanTitle = pageForm.title.trim();
    if (!cleanTitle) return;
    if (pageModalMode === 'EDIT' && pageForm.id === 'home') {
      setSiteConfig(prev => ({
        ...prev,
        heroTitle: cleanTitle,
        heroBannerUrl: pageForm.bannerUrl || prev.heroBannerUrl,
      }));
      setPageModalMode(null);
      showToast('Home Page settings updated');
      return;
    }
    if (pageModalMode === 'EDIT' && pageForm.id) {
      setSiteConfig(prev => ({
        ...prev,
        appCustomPages: (prev.appCustomPages || []).map(p =>
          p.id === pageForm.id
            ? {
                ...p,
                title: cleanTitle,
                bannerUrl: pageForm.bannerUrl || undefined,
                visibility: pageForm.visibility,
                backgroundColor: pageForm.backgroundColor,
                marginPx: pageForm.marginPx,
              }
            : p
        ),
      }));
      setPageModalMode(null);
      showToast(`Updated "${cleanTitle}"`);
      return;
    }
    const newPage: PortalCustomAppPage = {
      id: `app-page-${Date.now()}`,
      title: cleanTitle,
      bannerUrl: pageForm.bannerUrl || undefined,
      visibility: pageForm.visibility,
      backgroundColor: pageForm.backgroundColor,
      marginPx: pageForm.marginPx,
      enabled: true,
      sections: [
        {
          id: `app-card-${Date.now()}`,
          type: 'TEXT_HTML',
          title: cleanTitle,
          enabled: true,
          order: 1,
          config: {
            audience:
              pageForm.visibility === 'GUEST'
                ? 'GUEST'
                : pageForm.visibility === 'MEMBER'
                ? 'MEMBER'
                : 'ALL',
            bodyText: `Welcome to ${cleanTitle}. Add cards from the left panel to customize this screen.`,
            htmlContent: `Welcome to ${cleanTitle}. Add cards from the left panel to customize this screen.`,
            backgroundColor: '#1F3B34',
            textColor: '#FFFFFF',
          },
        },
      ],
    };
    setSiteConfig(prev => ({
      ...prev,
      appCustomPages: [...(prev.appCustomPages || []), newPage],
    }));
    setSelectedPageId(newPage.id);
    closeCardEditor();
    setPageModalMode(null);
    showToast(`Created page "${cleanTitle}"`);
  };

  const openMenuSetupModal = () => {
    setMenuDraftOrder(getOrderedAppTabKeys(siteConfig));
    setMenuDraftEnabled({ ...siteConfig.enabledAppTabs });
    setMenuDraftVisibility({ ...(siteConfig.appTabVisibility || {}) });
    setMenuDraftLabels({ ...(siteConfig.appTabLabels || {}) });
    setMenuDraftCustomPages(JSON.parse(JSON.stringify(siteConfig.appCustomPages || [])));
    setRenamingTabKey(null);
    setIsMenuSetupOpen(true);
  };

  const saveMenuSetupModal = () => {
    setSiteConfig(prev => ({
      ...prev,
      appTabsOrder: menuDraftOrder,
      enabledAppTabs: menuDraftEnabled,
      appTabVisibility: menuDraftVisibility,
      appTabLabels: menuDraftLabels,
      appCustomPages: menuDraftCustomPages,
    }));
    setIsMenuSetupOpen(false);
    showToast('App menu pages saved');
  };

  const applyTextFormat = (prefix: string, suffix: string = prefix) => {
    if (!cardDraft) return;
    const current = cardDraft.config?.htmlContent ?? cardDraft.config?.bodyText ?? '';
    const el = textAreaRef.current;
    setTextUndoStack(prev => [...prev.slice(-19), current]);
    setTextRedoStack([]);
    let next = current;
    if (el && el.selectionStart !== el.selectionEnd) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      next =
        current.slice(0, start) +
        prefix +
        current.slice(start, end) +
        suffix +
        current.slice(end);
    } else {
      next = `${current}${current ? '\n' : ''}${prefix}Text${suffix}`;
    }
    setCardDraft({
      ...cardDraft,
      config: { ...(cardDraft.config || {}), bodyText: next, htmlContent: next },
    });
  };

  const getTabDisplayLabel = (key: keyof PortalPageToggles) => {
    if (menuDraftLabels[key]?.trim()) return menuDraftLabels[key].trim();
    const found = APP_NAV_TAB_CATALOG.find(t => t.key === key);
    return found?.label || key;
  };

  const isTabEnabledInDraft = (key: keyof PortalPageToggles) => {
    if (key === 'home') return true;
    if (key === 'profile' || key === 'settings' || key === 'notifications') {
      return menuDraftEnabled[key] !== false;
    }
    return Boolean(menuDraftEnabled[key]);
  };

  const toggleTabRoleCheckbox = (
    key: keyof PortalPageToggles,
    role: 'MEMBER' | 'GUEST'
  ) => {
    if (key === 'home') return;
    const current = menuDraftVisibility[key] || (key === 'profile' ? 'MEMBER' : 'ALL');
    let hasMember = current === 'ALL' || current === 'MEMBER';
    let hasGuest = current === 'ALL' || current === 'GUEST';
    if (role === 'MEMBER') hasMember = !hasMember;
    if (role === 'GUEST') hasGuest = !hasGuest;
    if (!hasMember && !hasGuest) {
      // Keep at least one checked
      if (role === 'MEMBER') hasGuest = true;
      else hasMember = true;
    }
    const nextVis: 'ALL' | 'GUEST' | 'MEMBER' =
      hasMember && hasGuest ? 'ALL' : hasMember ? 'MEMBER' : 'GUEST';
    setMenuDraftVisibility(prev => ({ ...prev, [key]: nextVis }));
  };

  const getCardLabel = (type: PortalBlockType) =>
    APP_CARD_CATALOG.find(c => c.type === type)?.label || type;

  // Render live visual miniature card inside the center dashed Edit canvas
  const renderCenterEditableCard = (card: PortalWebsiteSection, idx: number) => {
    const isSelected = editingCardId === card.id;
    const cfg = card.config || {};
    const audience = cfg.audience || 'ALL';
    const isDropBefore = dropIndicator?.id === card.id && dropIndicator.pos === 'BEFORE';
    const isDropAfter = dropIndicator?.id === card.id && dropIndicator.pos === 'AFTER';

    return (
      <div
        key={card.id}
        draggable
        onDragStart={e => {
          setDragBlockId(card.id);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', card.id);
        }}
        onDragOver={e => {
          e.preventDefault();
          const rect = e.currentTarget.getBoundingClientRect();
          const pos = e.clientY - rect.top > rect.height / 2 ? 'AFTER' : 'BEFORE';
          setDropIndicator({ id: card.id, pos });
        }}
        onDrop={e => {
          e.preventDefault();
          e.stopPropagation();
          const pos = dropIndicator?.pos || 'AFTER';
          if (draggingCatalogId) {
            const insertIdx = pos === 'AFTER' ? idx + 1 : idx;
            addCardFromCatalog(draggingCatalogId, insertIdx);
          } else if (dragBlockId) {
            reorderCards(dragBlockId, card.id, pos);
          }
          setDragBlockId(null);
          setDraggingCatalogId(null);
          setDropIndicator(null);
        }}
        onDragEnd={() => {
          setDragBlockId(null);
          setDraggingCatalogId(null);
          setDropIndicator(null);
        }}
        className="relative group"
      >
        {isDropBefore && (
          <div className="h-1 rounded-full bg-velaza-700 dark:bg-brand-400 mb-2 transition-all" />
        )}

        <div
          onClick={() => openCardEditor(card)}
          className={`relative rounded-2xl transition-all cursor-pointer select-none ${
            isSelected
              ? 'ring-2 ring-velaza-800 dark:ring-brand-400 shadow-md'
              : 'hover:ring-2 hover:ring-velaza-400/60 dark:hover:ring-neutral-600 shadow-xs'
          } ${!card.enabled ? 'opacity-50' : ''}`}
        >
          {/* Floating quick action bar on hover/selection */}
          <div
            onClick={e => e.stopPropagation()}
            className={`absolute -top-2.5 right-3 z-20 flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-sm transition-opacity ${
              isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <span
              className="p-1 text-velaza-400 dark:text-neutral-500 cursor-grab active:cursor-grabbing"
              title="Drag to reorder"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </span>
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => moveCardOffset(card.id, -1)}
              className="p-1 rounded hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-600 dark:text-neutral-300 disabled:opacity-30 cursor-pointer"
              title="Move up"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={idx === activeCards.length - 1}
              onClick={() => moveCardOffset(card.id, 1)}
              className="p-1 rounded hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-600 dark:text-neutral-300 disabled:opacity-30 cursor-pointer"
              title="Move down"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                commitCards(
                  activeCards.map(c => (c.id === card.id ? { ...c, enabled: !c.enabled } : c))
                );
              }}
              className="p-1 rounded hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-600 dark:text-neutral-300 cursor-pointer"
              title={card.enabled ? 'Hide card' : 'Show card'}
            >
              {card.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => deleteCard(card.id)}
              className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 cursor-pointer"
              title="Delete card"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>

          {/* Card body preview */}
          {card.type === 'TEXT_HTML' ? (
            <div
              className="rounded-2xl p-5 space-y-2 border border-black/10"
              style={{
                backgroundColor: cfg.backgroundColor || '#1F3B34',
                color: cfg.textColor || '#FFFFFF',
              }}
            >
              <div className="text-base font-bold leading-snug">{card.title}</div>
              <div className="text-xs leading-relaxed whitespace-pre-line opacity-95">
                {cfg.htmlContent || cfg.bodyText || 'Tap to write your welcome message or HTML content.'}
              </div>
              {audience !== 'ALL' && (
                <div className="pt-1 text-[10px] font-bold uppercase tracking-wider opacity-75">
                  Visible to {audience === 'GUEST' ? 'Guests only' : 'Members only'}
                </div>
              )}
            </div>
          ) : card.type === 'VERSE_OF_DAY' ? (
            <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-velaza-900 dark:text-white">
                  <BookOpen className="w-4 h-4 text-velaza-700 dark:text-brand-400" />
                  <span>{card.title || 'Verse of the Day'}</span>
                </div>
                <span className="w-7 h-7 rounded-full bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 flex items-center justify-center">
                  <Share2 className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="text-sm font-serif text-velaza-900 dark:text-white leading-relaxed">
                “{votd.text}”
              </div>
              <div className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400">
                {votd.reference} • {votd.version}
              </div>
            </div>
          ) : card.type === 'EVENTS' ? (
            <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-velaza-900 dark:text-white">
                  {card.title || 'Upcoming Events'}
                </div>
                <span className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400">
                  View All
                </span>
              </div>
              <div className="space-y-2">
                {(events.filter(e => !e.isArchived).slice(0, 2)).map(ev => (
                  <div
                    key={ev.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/60 dark:border-neutral-800"
                  >
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-700 flex flex-col items-center justify-center shrink-0">
                      <span className="text-[9px] font-bold uppercase text-velaza-500">
                        {ev.date?.slice(5, 7) || 'EVT'}
                      </span>
                      <span className="text-sm font-black text-velaza-900 dark:text-white leading-none">
                        {ev.date?.slice(8, 10) || '15'}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                        {ev.title}
                      </div>
                      <div className="text-[10px] text-velaza-500 dark:text-neutral-400 truncate">
                        {ev.startTime || '10:00 AM'} {ev.location ? `• ${ev.location}` : ''}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 text-[10px] font-bold shrink-0">
                      Register
                    </span>
                  </div>
                ))}
                {events.filter(e => !e.isArchived).length === 0 && (
                  <div className="text-xs text-velaza-500 dark:text-neutral-400 py-2">
                    Upcoming church events appear here automatically.
                  </div>
                )}
              </div>
            </div>
          ) : card.type === 'SOCIAL_LINKS' ? (
            <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-velaza-900 dark:text-white">
                  {card.title || 'Social Media Links'}
                </div>
                <span className="text-[10px] font-semibold text-velaza-500 dark:text-neutral-400">
                  {(cfg.socialLinks || []).filter(s => s.url?.trim() && !s.hidden).length} active
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(cfg.socialLinks || [])
                  .filter(s => s.url?.trim() && !s.hidden)
                  .map((s, i) => (
                    <span
                      key={`${s.platform}-${i}`}
                      className="px-2.5 py-1 rounded-lg bg-velaza-100/80 dark:bg-neutral-800 text-[10px] font-bold capitalize text-velaza-800 dark:text-neutral-200"
                    >
                      {s.platform}
                    </span>
                  ))}
                {(cfg.socialLinks || []).filter(s => s.url?.trim() && !s.hidden).length === 0 && (
                  <span className="text-[11px] text-velaza-500 dark:text-neutral-400">
                    Click to configure Facebook, Instagram, YouTube, Website, and Zoom links.
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-velaza-100/90 dark:bg-neutral-800 text-velaza-800 dark:text-velaza-100 flex items-center justify-center shrink-0">
                  {(() => {
                    const Icon =
                      APP_CARD_CATALOG.find(c => c.type === card.type)?.icon || LayoutGrid;
                    return <Icon className="w-4 h-4" />;
                  })()}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                    {card.title}
                  </div>
                  <div className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                    {card.subtitle || getCardLabel(card.type)}
                    {audience !== 'ALL' ? ` · ${audience === 'GUEST' ? 'Guests' : 'Members'}` : ''}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-velaza-400 dark:text-neutral-500 shrink-0">
                {getCardLabel(card.type)}
              </span>
            </div>
          )}
        </div>

        {isDropAfter && (
          <div className="h-1 rounded-full bg-velaza-700 dark:bg-brand-400 mt-2 transition-all" />
        )}
      </div>
    );
  };

  // Left Column Card Editor (replaces Add Cards cleanly when a card is selected, matching screenshots 4 & 5)
  const renderCardEditorPanel = () => {
    if (!cardDraft) return null;
    const cfg = cardDraft.config || {};
    const audience = cfg.audience || 'ALL';
    const patchCfg = (patch: Partial<NonNullable<PortalWebsiteSection['config']>>) => {
      setCardDraft(prev => (prev ? { ...prev, config: { ...(prev.config || {}), ...patch } } : prev));
    };

    const getSocialUrl = (platform: string) => {
      const list = cfg.socialLinks || [];
      return list.find(s => s.platform.toLowerCase() === platform.toLowerCase())?.url || '';
    };

    const setSocialUrl = (platform: string, url: string) => {
      const list = [...(cfg.socialLinks || [])];
      const idx = list.findIndex(s => s.platform.toLowerCase() === platform.toLowerCase());
      if (idx >= 0) {
        list[idx] = { ...list[idx], url, hidden: !url.trim() };
      } else {
        list.push({ platform, url, hidden: !url.trim() });
      }
      patchCfg({ socialLinks: list });
    };

    const CardIcon = APP_CARD_CATALOG.find(c => c.type === cardDraft.type)?.icon || LayoutGrid;

    return (
      <div className="flex flex-col h-full min-h-0">
        {/* Card Editor Header */}
        <div className="px-4 py-3 border-b border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-neutral-900">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={closeCardEditor}
              className="p-1 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-600 dark:text-neutral-300 cursor-pointer"
              title="Back to Add Cards"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <CardIcon className="w-4 h-4 text-velaza-700 dark:text-brand-400 shrink-0" />
            <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
              {getCardLabel(cardDraft.type)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => deleteCard(cardDraft.id)}
            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            title="Delete Card"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Card Editor Scrollable Fields */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {/* SOCIAL MEDIA LINKS EDITOR (Screenshot 4 workflow) */}
          {cardDraft.type === 'SOCIAL_LINKS' ? (
            <div className="space-y-3.5">
              {SOCIAL_FIELDS.map(field => (
                <div key={field.platform} className="space-y-1">
                  <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                    {field.label}
                  </label>
                  <input
                    value={getSocialUrl(field.platform)}
                    onChange={e => setSocialUrl(field.platform, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800 dark:focus:border-brand-400"
                  />
                </div>
              ))}
            </div>
          ) : cardDraft.type === 'TEXT_HTML' ? (
            /* TEXT / HTML EDITOR (Screenshot 5 workflow) */
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                  Card Heading
                </label>
                <input
                  value={cardDraft.title}
                  onChange={e => setCardDraft({ ...cardDraft, title: e.target.value })}
                  placeholder="Welcome to our church"
                  className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                />
              </div>

              <div className="rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 overflow-hidden">
                {/* Rich Formatting Toolbar */}
                <div className="px-2 py-1.5 border-b border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/60 dark:bg-neutral-900 flex flex-wrap items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => applyTextFormat('**', '**')}
                    className="w-7 h-7 rounded-md hover:bg-velaza-200/70 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200 flex items-center justify-center cursor-pointer"
                    title="Bold"
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTextFormat('_', '_')}
                    className="w-7 h-7 rounded-md hover:bg-velaza-200/70 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200 flex items-center justify-center cursor-pointer"
                    title="Italic"
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTextFormat('<u>', '</u>')}
                    className="w-7 h-7 rounded-md hover:bg-velaza-200/70 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200 flex items-center justify-center cursor-pointer"
                    title="Underline"
                  >
                    <Underline className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-px h-4 bg-velaza-200 dark:bg-neutral-700 mx-1" />
                  {([
                    { id: 'LEFT', icon: AlignLeft },
                    { id: 'CENTER', icon: AlignCenter },
                    { id: 'RIGHT', icon: AlignRight },
                  ] as const).map(al => {
                    const Icon = al.icon;
                    const active = (cfg.cardAlign || 'LEFT') === al.id;
                    return (
                      <button
                        key={al.id}
                        type="button"
                        onClick={() => patchCfg({ cardAlign: al.id })}
                        className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                          active
                            ? 'bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900'
                            : 'hover:bg-velaza-200/70 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                        }`}
                        title={`Align ${al.id.toLowerCase()}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                  <span className="w-px h-4 bg-velaza-200 dark:bg-neutral-700 mx-1" />
                  <button
                    type="button"
                    onClick={() => applyTextFormat('[Link](https://', ')')}
                    className="w-7 h-7 rounded-md hover:bg-velaza-200/70 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200 flex items-center justify-center cursor-pointer"
                    title="Insert Link"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTextFormat('<div>', '</div>')}
                    className="w-7 h-7 rounded-md hover:bg-velaza-200/70 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200 flex items-center justify-center cursor-pointer"
                    title="Insert HTML tag"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                  </button>
                  {textUndoStack.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const prevVal = textUndoStack[textUndoStack.length - 1];
                        const cur = cfg.htmlContent ?? cfg.bodyText ?? '';
                        setTextRedoStack(r => [...r, cur]);
                        setTextUndoStack(u => u.slice(0, -1));
                        patchCfg({ bodyText: prevVal, htmlContent: prevVal });
                      }}
                      className="ml-auto px-1.5 h-6 rounded text-[10px] font-semibold text-velaza-600 dark:text-neutral-300 hover:bg-velaza-200/60 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      Undo
                    </button>
                  )}
                  {textRedoStack.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextVal = textRedoStack[textRedoStack.length - 1];
                        const cur = cfg.htmlContent ?? cfg.bodyText ?? '';
                        setTextUndoStack(u => [...u, cur]);
                        setTextRedoStack(r => r.slice(0, -1));
                        patchCfg({ bodyText: nextVal, htmlContent: nextVal });
                      }}
                      className="px-1.5 h-6 rounded text-[10px] font-semibold text-velaza-600 dark:text-neutral-300 hover:bg-velaza-200/60 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      Redo
                    </button>
                  )}
                </div>

                <textarea
                  ref={textAreaRef}
                  rows={7}
                  value={cfg.htmlContent ?? cfg.bodyText ?? ''}
                  onChange={e => patchCfg({ bodyText: e.target.value, htmlContent: e.target.value })}
                  placeholder="Write welcome notes, announcements, or HTML..."
                  className="w-full p-3 bg-transparent text-xs text-velaza-900 dark:text-white leading-relaxed outline-none resize-y"
                />
              </div>
            </div>
          ) : (
            /* GENERAL CARD EDITOR */
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                  Title
                </label>
                <input
                  value={cardDraft.title}
                  onChange={e => setCardDraft({ ...cardDraft, title: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                  Subtitle
                </label>
                <input
                  value={cardDraft.subtitle || ''}
                  onChange={e => setCardDraft({ ...cardDraft, subtitle: e.target.value })}
                  placeholder="Optional short description"
                  className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                />
              </div>

              {(cardDraft.type === 'CONTAINER' || cardDraft.type === 'HERO') && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                    Body Text
                  </label>
                  <textarea
                    rows={3}
                    value={cfg.bodyText || ''}
                    onChange={e => patchCfg({ bodyText: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                  />
                </div>
              )}

              {(cardDraft.type === 'LINK' || cardDraft.type === 'CONTAINER' || cardDraft.type === 'GIVING') && (
                <div className="grid grid-cols-1 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                      Button Label
                    </label>
                    <input
                      value={cfg.buttonLabel || ''}
                      onChange={e => patchCfg({ buttonLabel: e.target.value })}
                      placeholder="Open"
                      className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                    />
                  </div>
                  {cardDraft.type !== 'GIVING' && (
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                        Target URL
                      </label>
                      <input
                        value={cfg.url || ''}
                        onChange={e => patchCfg({ url: e.target.value })}
                        placeholder="https://..."
                        className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                      />
                    </div>
                  )}
                </div>
              )}

              {(cardDraft.type === 'VIDEO' || cardDraft.type === 'LIVE_STREAMING') && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                    YouTube / Video URL
                  </label>
                  <input
                    value={cfg.videoUrl || ''}
                    onChange={e => patchCfg({ videoUrl: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                  />
                </div>
              )}

              {cardDraft.type === 'AUDIO' && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                    Audio / Podcast URL
                  </label>
                  <input
                    value={cfg.audioUrl || ''}
                    onChange={e => patchCfg({ audioUrl: e.target.value })}
                    placeholder="https://.../audio.mp3"
                    className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                  />
                </div>
              )}

              {cardDraft.type === 'PHOTO' && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                    Photo Image
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={cfg.imageUrl || ''}
                      onChange={e => patchCfg({ imageUrl: e.target.value })}
                      placeholder="https://..."
                      className="flex-1 h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                    />
                    <label className="h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-velaza-700 dark:text-neutral-200 inline-flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async e => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const dataUrl = await readFileAsDataUrl(f);
                          patchCfg({ imageUrl: dataUrl });
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {cardDraft.type === 'GOOGLE_MAPS' && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                    Campus Address
                  </label>
                  <input
                    value={cfg.mapAddress || ''}
                    onChange={e => patchCfg({ mapAddress: e.target.value })}
                    placeholder={siteConfig.locationAddress}
                    className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                  />
                </div>
              )}

              {cardDraft.type === 'FORM' && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                    Linked Church Form
                  </label>
                  <select
                    value={cfg.linkedFormId || ''}
                    onChange={e => patchCfg({ linkedFormId: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none"
                  >
                    <option value="">General Connect Form</option>
                    {forms.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Card Alignment */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                  Card Alignment
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {([
                    { id: 'LEFT', label: 'Left', icon: AlignLeft },
                    { id: 'CENTER', label: 'Center', icon: AlignCenter },
                    { id: 'RIGHT', label: 'Right', icon: AlignRight },
                  ] as const).map(al => {
                    const Icon = al.icon;
                    const active = (cfg.cardAlign || 'LEFT') === al.id;
                    return (
                      <button
                        key={al.id}
                        type="button"
                        onClick={() => patchCfg({ cardAlign: al.id })}
                        className={`h-8 rounded-lg text-[11px] font-semibold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                          active
                            ? 'bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 border-transparent'
                            : 'border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{al.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* DISPLAY CONFIGURATION (Matches Screenshot 5 cleanly in Classic design) */}
          <div className="rounded-xl border border-velaza-200/90 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/60 p-3.5 space-y-3.5">
            <div className="text-xs font-bold text-velaza-900 dark:text-white">
              Display Configuration
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-velaza-800 dark:text-neutral-200">
                Visible
              </span>
              <StandardToggleSwitch
                checked={cardDraft.enabled}
                onChange={checked => setCardDraft({ ...cardDraft, enabled: checked })}
                size="sm"
                ariaLabel="Toggle card visibility"
              />
            </div>

            {/* Guest | Member | Both Radio */}
            <div className="flex items-center gap-4 flex-wrap">
              {([
                { id: 'GUEST', label: 'Guest' },
                { id: 'MEMBER', label: 'Member' },
                { id: 'ALL', label: 'Both' },
              ] as const).map(opt => {
                const selected = audience === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => patchCfg({ audience: opt.id })}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-velaza-800 dark:text-neutral-200 cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                        selected
                          ? 'border-velaza-800 dark:border-brand-400'
                          : 'border-velaza-400 dark:border-neutral-600'
                      }`}
                    >
                      {selected && (
                        <span className="w-2 h-2 rounded-full bg-velaza-800 dark:bg-brand-400" />
                      )}
                    </span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Background Color & Text Color */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center gap-3">
                <label className="relative w-9 h-9 rounded-lg border border-velaza-300 dark:border-neutral-700 shadow-2xs shrink-0 overflow-hidden cursor-pointer">
                  <input
                    type="color"
                    value={cfg.backgroundColor || '#1F3B34'}
                    onChange={e => patchCfg({ backgroundColor: e.target.value })}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <span
                    className="block w-full h-full"
                    style={{ backgroundColor: cfg.backgroundColor || '#1F3B34' }}
                  />
                </label>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                    Background Color
                  </div>
                  <input
                    value={cfg.backgroundColor || ''}
                    onChange={e => patchCfg({ backgroundColor: e.target.value })}
                    placeholder="#1F3B34"
                    className="w-full h-7 bg-transparent border-b border-velaza-300 dark:border-neutral-700 text-xs font-mono text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <label className="relative w-9 h-9 rounded-lg border border-velaza-300 dark:border-neutral-700 shadow-2xs shrink-0 overflow-hidden cursor-pointer">
                  <input
                    type="color"
                    value={cfg.textColor || '#FFFFFF'}
                    onChange={e => patchCfg({ textColor: e.target.value })}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <span
                    className="block w-full h-full"
                    style={{ backgroundColor: cfg.textColor || '#FFFFFF' }}
                  />
                </label>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                    Text Color
                  </div>
                  <input
                    value={cfg.textColor || ''}
                    onChange={e => patchCfg({ textColor: e.target.value })}
                    placeholder="#FFFFFF"
                    className="w-full h-7 bg-transparent border-b border-velaza-300 dark:border-neutral-700 text-xs font-mono text-velaza-900 dark:text-white outline-none focus:border-velaza-800"
                  />
                </div>
              </div>
            </div>

            {/* Publish Date & Expiry Date */}
            <div className="grid grid-cols-1 gap-2.5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-velaza-700 dark:text-neutral-300 shrink-0">
                  Publish Date
                </label>
                <input
                  type="date"
                  value={cfg.publishDate || ''}
                  onChange={e => patchCfg({ publishDate: e.target.value })}
                  className="h-8 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[11px] text-velaza-900 dark:text-white outline-none"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-velaza-700 dark:text-neutral-300 shrink-0">
                  Expiry Date
                </label>
                <input
                  type="date"
                  value={cfg.expiryDate || ''}
                  onChange={e => patchCfg({ expiryDate: e.target.value })}
                  className="h-8 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[11px] text-velaza-900 dark:text-white outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Cancel / Save Footer */}
        <div className="px-4 py-3 border-t border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={closeCardEditor}
            className="h-9 px-3.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
          <button
            type="button"
            onClick={saveCardDraft}
            className="h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[220] bg-velaza-50 dark:bg-black text-velaza-900 dark:text-white flex flex-col overflow-hidden"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* TOP BUILDER BAR (ChMeetings Workflow in Classic Velaza Design) */}
      <div className="min-h-[56px] px-3 sm:px-4 py-2 bg-white dark:bg-neutral-900 border-b border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-2 sm:gap-3 shrink-0">
        {/* Left: Close + Builder */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Mobile App Builder"
            className="w-8 h-8 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-200 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold text-velaza-900 dark:text-white tracking-tight">
            Builder
          </span>
        </div>

        {/* Center: Edit Page Pencil + Page Selector Dropdown + Add Page */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 justify-center max-w-xl">
          <button
            type="button"
            onClick={openEditCurrentPageModal}
            title="Edit Page Settings"
            className="w-8 h-8 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-velaza-700 dark:text-neutral-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>

          <select
            value={selectedPageId}
            onChange={e => {
              setSelectedPageId(e.target.value);
              closeCardEditor();
              if (e.target.value === 'home') onSelectMobileTab('home');
            }}
            aria-label="Select App Page"
            className="h-8 min-w-[150px] sm:min-w-[210px] max-w-[260px] px-2.5 rounded-lg border-b-2 border-velaza-300 dark:border-neutral-700 bg-transparent text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white outline-none focus:border-velaza-800 dark:focus:border-brand-400 cursor-pointer truncate"
          >
            <option value="home" className="bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white">
              Home Page (Default Page)
            </option>
            {customPages.map(p => (
              <option
                key={p.id}
                value={p.id}
                className="bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white"
              >
                {p.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openAddPageModal}
            className="h-8 px-2.5 sm:px-3 rounded-lg border border-velaza-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-xs font-semibold text-velaza-800 dark:text-neutral-100 inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add Page</span>
          </button>
        </div>

        {/* Right: Menu Setup + Settings + Fullscreen + Done */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={openMenuSetupModal}
            className="h-8 px-2.5 sm:px-3 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-xs font-semibold text-velaza-800 dark:text-neutral-100 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-velaza-700 dark:text-brand-400" />
            <span className="hidden md:inline">Menu Setup</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="h-8 px-2.5 sm:px-3 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-xs font-semibold text-velaza-800 dark:text-neutral-100 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Settings className="w-3.5 h-3.5 text-velaza-700 dark:text-brand-400" />
            <span className="hidden md:inline">Settings</span>
            {pendingApprovals > 0 && (
              <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                ({pendingApprovals})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsFullScreenOpen(true)}
            title="Fullscreen Phone & Tablet Preview"
            className="h-8 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-xs font-semibold text-velaza-700 dark:text-neutral-200 inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Preview</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-lg bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Done</span>
          </button>
        </div>
      </div>

      {/* MOBILE (<md) 3-TAB BAR */}
      <div className="md:hidden px-3 py-2 bg-white dark:bg-neutral-900 border-b border-velaza-200/80 dark:border-neutral-800 shrink-0">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-velaza-100/90 dark:bg-neutral-800">
          {([
            { id: 'CARDS', label: editingCardId ? 'Edit Card' : 'Add Cards' },
            { id: 'EDIT', label: 'Canvas' },
            { id: 'PREVIEW', label: 'Preview' },
          ] as const).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobilePane(tab.id)}
              className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer transition-all ${
                mobilePane === tab.id
                  ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                  : 'text-velaza-600 dark:text-neutral-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TABLET (md..lg-1) 2-PANE SWITCHER */}
      <div className="hidden md:flex lg:hidden items-center justify-between px-4 py-2 bg-white dark:bg-neutral-900 border-b border-velaza-200/80 dark:border-neutral-800 shrink-0">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-velaza-100/90 dark:bg-neutral-800">
          <button
            type="button"
            onClick={() => setTabletLeftPane('CARDS')}
            className={`h-8 px-3 rounded-lg text-xs font-bold cursor-pointer ${
              tabletLeftPane === 'CARDS'
                ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                : 'text-velaza-600 dark:text-neutral-400'
            }`}
          >
            {editingCardId ? 'Card Settings' : 'Add Cards'}
          </button>
          <button
            type="button"
            onClick={() => setTabletLeftPane('EDIT')}
            className={`h-8 px-3 rounded-lg text-xs font-bold cursor-pointer ${
              tabletLeftPane === 'EDIT'
                ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                : 'text-velaza-600 dark:text-neutral-400'
            }`}
          >
            Edit Canvas
          </button>
        </div>
        <span className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400">
          Live Phone Preview active on right
        </span>
      </div>

      {/* MAIN 3-COLUMN RESIZABLE WORKSPACE */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT COLUMN: Add Cards OR Card Editor */}
        <div
          className={`${mobilePane === 'CARDS' ? 'flex' : 'hidden'} ${
            tabletLeftPane === 'CARDS' ? 'md:flex' : 'md:hidden'
          } lg:flex flex-col min-h-0 bg-white dark:bg-neutral-900 border-r border-velaza-200/80 dark:border-neutral-800 shrink-0 w-full md:w-1/2 lg:w-auto`}
          style={{
            flexBasis: undefined,
            width: typeof window !== 'undefined' && window.innerWidth >= 1024 ? `${leftWidth}px` : undefined,
          }}
        >
          {cardDraft ? (
            renderCardEditorPanel()
          ) : (
            <>
              <div className="px-4 pt-3.5 pb-2.5 border-b border-velaza-200/70 dark:border-neutral-800 space-y-2.5 shrink-0">
                <div>
                  <div className="text-xs font-bold text-velaza-900 dark:text-white">Add Cards</div>
                  <div className="text-[11px] text-velaza-500 dark:text-neutral-400">
                    Drag cards to the Edit section or click to add.
                  </div>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={cardSearch}
                    onChange={e => setCardSearch(e.target.value)}
                    placeholder="Search"
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700 dark:focus:border-brand-400"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-2 divide-y divide-velaza-100 dark:divide-neutral-800/80 custom-scrollbar">
                {filteredCatalog.map(item => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={e => {
                      setDraggingCatalogId(item.id);
                      e.dataTransfer.effectAllowed = 'copy';
                      e.dataTransfer.setData('text/plain', item.id);
                    }}
                    onDragEnd={() => {
                      setDraggingCatalogId(null);
                      setDropIndicator(null);
                    }}
                    onClick={() => addCardFromCatalog(item.id)}
                    className="py-2.5 px-2 flex items-center justify-between gap-2 rounded-lg hover:bg-velaza-50 dark:hover:bg-neutral-800/80 transition-colors cursor-grab active:cursor-grabbing group select-none"
                  >
                    <span className="text-xs font-medium text-velaza-800 dark:text-neutral-200 group-hover:text-velaza-950 dark:group-hover:text-white truncate">
                      {item.label}
                    </span>
                    <GripVertical className="w-4 h-4 text-velaza-400 dark:text-neutral-500 group-hover:text-velaza-700 dark:group-hover:text-brand-400 shrink-0" />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* DESKTOP RESIZE HANDLE 1 */}
        <div
          onPointerDown={e => startResize('LEFT', e)}
          className="hidden lg:flex w-1.5 cursor-col-resize bg-velaza-100/80 dark:bg-neutral-900 hover:bg-velaza-300 dark:hover:bg-neutral-700 items-center justify-center shrink-0 transition-colors"
          title="Drag to resize panel"
        >
          <div className="w-0.5 h-8 rounded-full bg-velaza-300 dark:bg-neutral-700" />
        </div>

        {/* CENTER COLUMN: Edit Canvas with Dashed Border */}
        <div
          className={`${mobilePane === 'EDIT' ? 'flex' : 'hidden'} ${
            tabletLeftPane === 'EDIT' ? 'md:flex' : 'md:hidden'
          } lg:flex flex-1 min-w-0 flex-col min-h-0 bg-velaza-50/70 dark:bg-neutral-950 overflow-hidden`}
        >
          <div className="px-4 pt-3.5 pb-2.5 shrink-0">
            <div className="text-xs font-bold text-velaza-900 dark:text-white">Edit</div>
            <div className="text-[11px] text-velaza-500 dark:text-neutral-400">
              Move cards around by holding and dragging up or down. Click a card to edit or delete it.
            </div>
          </div>

          <div
            className="flex-1 overflow-y-auto px-4 pb-6 custom-scrollbar"
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              if (draggingCatalogId) {
                addCardFromCatalog(draggingCatalogId);
              }
              setDraggingCatalogId(null);
              setDragBlockId(null);
              setDropIndicator(null);
            }}
          >
            <div className="min-h-full rounded-2xl border-2 border-dashed border-velaza-300 dark:border-neutral-700 bg-velaza-100/40 dark:bg-neutral-900/40 p-4 sm:p-5">
              <div className="max-w-md mx-auto space-y-3.5">
                {activeCards.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <LayoutGrid className="w-7 h-7 mx-auto text-velaza-400 dark:text-neutral-600" />
                    <div className="text-xs font-bold text-velaza-700 dark:text-neutral-300">
                      This page has no cards yet
                    </div>
                    <div className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Drag any card from Add Cards on the left or click a card to insert it here.
                    </div>
                  </div>
                ) : (
                  activeCards.map((card, idx) => renderCenterEditableCard(card, idx))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* DESKTOP RESIZE HANDLE 2 */}
        <div
          onPointerDown={e => startResize('RIGHT', e)}
          className="hidden lg:flex w-1.5 cursor-col-resize bg-velaza-100/80 dark:bg-neutral-900 hover:bg-velaza-300 dark:hover:bg-neutral-700 items-center justify-center shrink-0 transition-colors"
          title="Drag to resize preview"
        >
          <div className="w-0.5 h-8 rounded-full bg-velaza-300 dark:bg-neutral-700" />
        </div>

        {/* RIGHT COLUMN: Live Phone Preview + Guest | Member Toggle */}
        <div
          className={`${
            mobilePane === 'PREVIEW' ? 'flex' : 'hidden'
          } md:flex flex-col min-h-0 bg-velaza-50 dark:bg-neutral-950 border-l border-velaza-200/80 dark:border-neutral-800 shrink-0 w-full md:w-1/2 lg:w-auto overflow-hidden`}
          style={{
            width: typeof window !== 'undefined' && window.innerWidth >= 1024 ? `${rightWidth}px` : undefined,
          }}
        >
          <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="text-xs font-bold text-velaza-900 dark:text-white">Preview</div>
              <div className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                This is what your page will look like
              </div>
            </div>

            {/* Guest | Member Segmented Toggle */}
            <div className="inline-flex items-center p-0.5 rounded-lg bg-velaza-200/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 shrink-0">
              {(['GUEST', 'MEMBER'] as const).map(role => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setPreviewRole(role)}
                  className={`h-7 px-2.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    previewRole === role
                      ? 'bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 shadow-xs'
                      : 'text-velaza-700 dark:text-neutral-300 hover:text-velaza-950 dark:hover:text-white'
                  }`}
                >
                  {role === 'GUEST' ? 'Guest' : 'Member'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-5 flex justify-center items-start custom-scrollbar">
            <PortalLivePreview
              siteConfig={siteConfig}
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
              previewDevice="MOBILE"
              activeMobileTab={activeMobileTab}
              onSelectMobileTab={onSelectMobileTab}
              votd={votd}
              onQuickGive={onQuickGive}
              onQuickPray={onQuickPray}
              onSubmitProfileEditRequest={onSubmitProfileEditRequest}
              previewRoleOverride={previewRole}
              onPreviewRoleChange={setPreviewRole}
              activeCustomPage={activeCustomPage}
            />
          </div>
        </div>
      </div>

      {/* ADD / EDIT PAGE MODAL (Matches Screenshot 2 in Classic Theme) */}
      {pageModalMode &&
        createPortal(
          <div className="fixed inset-0 z-[260] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
              <div className="px-5 py-4 border-b border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between">
                <h2 className="text-base font-bold text-velaza-900 dark:text-white">
                  {pageModalMode === 'ADD' ? 'Add Page' : 'Edit Page'}
                </h2>
                <button
                  type="button"
                  onClick={() => setPageModalMode(null)}
                  className="p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500 dark:text-neutral-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                {/* Banner Image Upload (800 x 250px) */}
                <label className="block rounded-xl border border-dashed border-velaza-300 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-950 hover:bg-velaza-100/50 dark:hover:bg-neutral-900 transition-colors cursor-pointer overflow-hidden">
                  {pageForm.bannerUrl ? (
                    <div className="relative h-28 w-full">
                      <img
                        src={pageForm.bannerUrl}
                        alt="Page banner"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[10px] font-semibold">
                        Change Image
                      </span>
                    </div>
                  ) : (
                    <div className="py-6 flex flex-col items-center justify-center gap-1 text-center">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-velaza-800 dark:text-brand-400">
                        <ImageIcon className="w-4 h-4" />
                        <span>Add Image</span>
                      </div>
                      <div className="text-[11px] text-velaza-500 dark:text-neutral-400">
                        Recommended size: 800 × 250px
                      </div>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async e => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await readFileAsDataUrl(f);
                      setPageForm(prev => ({ ...prev, bannerUrl: url }));
                    }}
                  />
                </label>

                {/* Title * + 0/200 counter */}
                <div className="rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-950/60 p-4 space-y-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-velaza-900 dark:text-white">
                      Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={pageForm.title}
                      maxLength={200}
                      onChange={e => setPageForm(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Start typing..."
                      className="w-full h-9 bg-transparent border-b border-velaza-300 dark:border-neutral-700 text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-800 dark:focus:border-brand-400"
                    />
                    <div className="text-right text-[10px] text-velaza-400 dark:text-neutral-500 tabular-nums">
                      {pageForm.title.length}/200
                    </div>
                  </div>

                  {/* Visibility Radio */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-velaza-900 dark:text-white">
                      Visibility
                    </div>
                    <div className="flex items-center gap-5">
                      {(['GUEST', 'MEMBER', 'BOTH'] as const).map(vis => {
                        const selected = pageForm.visibility === vis;
                        return (
                          <button
                            key={vis}
                            type="button"
                            onClick={() => setPageForm(prev => ({ ...prev, visibility: vis }))}
                            className="inline-flex items-center gap-2 text-xs font-medium text-velaza-800 dark:text-neutral-200 cursor-pointer"
                          >
                            <span
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                selected
                                  ? 'border-velaza-800 dark:border-brand-400'
                                  : 'border-velaza-400 dark:border-neutral-600'
                              }`}
                            >
                              {selected && (
                                <span className="w-2 h-2 rounded-full bg-velaza-800 dark:bg-brand-400" />
                              )}
                            </span>
                            <span>
                              {vis === 'GUEST' ? 'Guest' : vis === 'MEMBER' ? 'Member' : 'Both'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Styles: Background Color + Margin Slider + Mini Wireframe Preview */}
                  <div className="pt-2 border-t border-velaza-200/70 dark:border-neutral-800 space-y-3">
                    <div className="text-xs font-bold text-velaza-900 dark:text-white">Styles</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">
                            Background Color
                          </div>
                          <div className="flex items-center gap-2.5">
                            <label className="relative w-10 h-10 rounded-lg border border-velaza-300 dark:border-neutral-700 overflow-hidden shrink-0 cursor-pointer">
                              <input
                                type="color"
                                value={pageForm.backgroundColor}
                                onChange={e =>
                                  setPageForm(prev => ({
                                    ...prev,
                                    backgroundColor: e.target.value,
                                  }))
                                }
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                              <span
                                className="block w-full h-full"
                                style={{ backgroundColor: pageForm.backgroundColor }}
                              />
                            </label>
                            <div className="flex-1 min-w-0">
                              <div className="text-[10px] font-semibold text-velaza-500 dark:text-neutral-400">
                                Hex Color
                              </div>
                              <input
                                value={pageForm.backgroundColor}
                                onChange={e =>
                                  setPageForm(prev => ({
                                    ...prev,
                                    backgroundColor: e.target.value,
                                  }))
                                }
                                className="w-full h-7 bg-transparent border-b border-velaza-300 dark:border-neutral-700 text-xs font-mono text-velaza-900 dark:text-white outline-none"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200 tabular-nums">
                            Margin ({pageForm.marginPx})
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={24}
                            value={pageForm.marginPx}
                            onChange={e =>
                              setPageForm(prev => ({
                                ...prev,
                                marginPx: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-neutral-900 dark:accent-white cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Mini Wireframe Preview */}
                      <div className="space-y-1.5">
                        <div className="text-center text-[11px] font-semibold text-velaza-500 dark:text-neutral-400">
                          Preview
                        </div>
                        <div
                          className="rounded-xl border border-velaza-300 dark:border-neutral-700 overflow-hidden space-y-2 transition-all"
                          style={{
                            backgroundColor: pageForm.backgroundColor,
                            padding: `${Math.max(4, Math.round(pageForm.marginPx * 0.7))}px`,
                          }}
                        >
                          <div className="h-9 rounded-lg bg-black/15 flex items-center justify-center">
                            <ImageIcon className="w-4 h-4 text-black/45" />
                          </div>
                          <div className="h-9 rounded-lg bg-white/85 border border-black/10 flex items-center justify-center">
                            <Video className="w-4 h-4 text-black/45" />
                          </div>
                          <div className="h-9 rounded-lg bg-black/15 flex items-center justify-center">
                            <Radio className="w-4 h-4 text-black/45" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPageModalMode(null)}
                  className="h-9 px-4 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!pageForm.title.trim()}
                  onClick={savePageModal}
                  className="h-9 px-5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* MENU PAGES (MENU SETUP) MODAL (Matches Screenshot 3 in Classic Theme) */}
      {isMenuSetupOpen &&
        createPortal(
          <div className="fixed inset-0 z-[260] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="px-6 py-4 border-b border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between">
                <h2 className="text-base font-bold text-velaza-900 dark:text-white">Menu Pages</h2>
                <button
                  type="button"
                  onClick={() => setIsMenuSetupOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500 dark:text-neutral-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-5 bg-velaza-50/40 dark:bg-neutral-950/60 custom-scrollbar">
                {/* LEFT: Hidden Pages */}
                <div className="md:col-span-4 space-y-2">
                  <div>
                    <div className="text-xs font-bold text-velaza-900 dark:text-white">
                      Hidden Pages
                    </div>
                    <div className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Pages hidden from the app.
                    </div>
                  </div>

                  <div className="rounded-xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 space-y-2 min-h-[260px]">
                    {menuDraftOrder
                      .filter(k => !isTabEnabledInDraft(k))
                      .map(key => {
                        const Icon = TAB_ICON_MAP[key] || Layers;
                        return (
                          <div
                            key={key}
                            className="px-3 py-2.5 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-950 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <GripVertical className="w-3.5 h-3.5 text-velaza-400 shrink-0" />
                              <Icon className="w-3.5 h-3.5 text-velaza-700 dark:text-neutral-300 shrink-0" />
                              <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                                {getTabDisplayLabel(key)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setMenuDraftEnabled(prev => ({ ...prev, [key]: true }))
                              }
                              className="px-2 py-1 rounded-lg bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 text-[10px] font-bold cursor-pointer shrink-0"
                            >
                              Show
                            </button>
                          </div>
                        );
                      })}

                    {/* Hidden Custom Pages */}
                    {menuDraftCustomPages
                      .filter(p => !p.enabled)
                      .map(page => (
                        <div
                          key={page.id}
                          className="px-3 py-2.5 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-950 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <GripVertical className="w-3.5 h-3.5 text-velaza-400 shrink-0" />
                            <FileText className="w-3.5 h-3.5 text-velaza-700 dark:text-neutral-300 shrink-0" />
                            <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                              {page.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setMenuDraftCustomPages(prev =>
                                  prev.map(p => (p.id === page.id ? { ...p, enabled: true } : p))
                                )
                              }
                              className="px-2 py-1 rounded-lg bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 text-[10px] font-bold cursor-pointer"
                            >
                              Show
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setMenuDraftCustomPages(prev => prev.filter(p => p.id !== page.id))
                              }
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              title="Delete custom page"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}

                    {menuDraftOrder.filter(k => !isTabEnabledInDraft(k)).length === 0 &&
                      menuDraftCustomPages.filter(p => !p.enabled).length === 0 && (
                        <div className="py-10 text-center text-[11px] text-velaza-400 dark:text-neutral-500">
                          All pages are currently visible in the app.
                        </div>
                      )}
                  </div>
                </div>

                {/* RIGHT: Visible Pages */}
                <div className="md:col-span-8 space-y-2">
                  <div>
                    <div className="text-xs font-bold text-velaza-900 dark:text-white">
                      Visible Pages
                    </div>
                    <div className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Arrange pages for the mobile app. The first 4 appear in the bottom menu; the rest are in the menu.
                    </div>
                  </div>

                  <div className="rounded-xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 space-y-2">
                    {menuDraftOrder
                      .filter(k => isTabEnabledInDraft(k))
                      .map((key, idx, visibleArr) => {
                        const Icon = TAB_ICON_MAP[key] || Layers;
                        const vis = menuDraftVisibility[key] || (key === 'profile' ? 'MEMBER' : 'ALL');
                        const isMember = vis === 'ALL' || vis === 'MEMBER';
                        const isGuest = vis === 'ALL' || vis === 'GUEST';
                        const isHome = key === 'home';

                        const moveVisible = (delta: -1 | 1) => {
                          const targetKey = visibleArr[idx + delta];
                          if (!targetKey || isHome || targetKey === 'home') return;
                          const next = [...menuDraftOrder];
                          const fromIdx = next.indexOf(key);
                          const toIdx = next.indexOf(targetKey);
                          if (fromIdx < 0 || toIdx < 0) return;
                          const [moved] = next.splice(fromIdx, 1);
                          next.splice(toIdx, 0, moved);
                          setMenuDraftOrder(next);
                        };

                        return (
                          <div
                            key={key}
                            className="px-3 py-2.5 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-950/60 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {!isHome ? (
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={idx <= 1}
                                    onClick={() => moveVisible(-1)}
                                    className="p-1 rounded hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500 disabled:opacity-25 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === visibleArr.length - 1}
                                    onClick={() => moveVisible(1)}
                                    className="p-1 rounded hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500 disabled:opacity-25 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <span className="w-11 shrink-0 text-[9px] font-bold uppercase text-velaza-400 text-center">
                                  Pin
                                </span>
                              )}

                              <Icon className="w-4 h-4 text-velaza-700 dark:text-brand-400 shrink-0" />
                              {renamingTabKey === key ? (
                                <input
                                  autoFocus
                                  value={menuDraftLabels[key] ?? getTabDisplayLabel(key)}
                                  onChange={e =>
                                    setMenuDraftLabels(prev => ({
                                      ...prev,
                                      [key]: e.target.value,
                                    }))
                                  }
                                  onBlur={() => setRenamingTabKey(null)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') setRenamingTabKey(null);
                                  }}
                                  className="h-7 px-2 rounded-md border border-velaza-400 dark:border-neutral-600 bg-velaza-50 dark:bg-neutral-900 text-xs font-semibold text-velaza-900 dark:text-white outline-none w-32"
                                />
                              ) : (
                                <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                  {getTabDisplayLabel(key)}
                                </span>
                              )}
                              {idx < 4 && (
                                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 shrink-0">
                                  Dock #{idx + 1}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 ml-auto shrink-0">
                              <span className="text-[11px] text-velaza-500 dark:text-neutral-400 hidden sm:inline">
                                Visibility:
                              </span>
                              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-velaza-800 dark:text-neutral-200 cursor-pointer">
                                <input
                                  type="checkbox"
                                  disabled={isHome}
                                  checked={isMember}
                                  onChange={() => toggleTabRoleCheckbox(key, 'MEMBER')}
                                  className="accent-velaza-800 dark:accent-brand-400 rounded cursor-pointer"
                                />
                                <span>Member</span>
                              </label>
                              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-velaza-800 dark:text-neutral-200 cursor-pointer">
                                <input
                                  type="checkbox"
                                  disabled={isHome}
                                  checked={isGuest}
                                  onChange={() => toggleTabRoleCheckbox(key, 'GUEST')}
                                  className="accent-velaza-800 dark:accent-brand-400 rounded cursor-pointer"
                                />
                                <span>Guest</span>
                              </label>
                              {!isHome && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setRenamingTabKey(key)}
                                    className="p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-600 dark:text-neutral-300 cursor-pointer"
                                    title="Rename tab label"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setMenuDraftEnabled(prev => ({ ...prev, [key]: false }))
                                    }
                                    className="p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500 dark:text-neutral-400 cursor-pointer"
                                    title="Hide page from app"
                                  >
                                    <EyeOff className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}

                    {/* Visible Custom Pages */}
                    {menuDraftCustomPages
                      .filter(p => p.enabled)
                      .map(page => (
                        <div
                          key={page.id}
                          className="px-3 py-2.5 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-950/60 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 text-velaza-700 dark:text-brand-400 shrink-0" />
                            <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                              {page.title}
                            </span>
                            <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-400">
                              Custom
                            </span>
                          </div>
                          <div className="flex items-center gap-2 ml-auto shrink-0">
                            <span className="text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                              {page.visibility === 'BOTH'
                                ? 'Member & Guest'
                                : page.visibility === 'MEMBER'
                                ? 'Member'
                                : 'Guest'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setMenuDraftCustomPages(prev =>
                                  prev.map(p => (p.id === page.id ? { ...p, enabled: false } : p))
                                )
                              }
                              className="p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500 cursor-pointer"
                              title="Hide custom page"
                            >
                              <EyeOff className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setMenuDraftCustomPages(prev => prev.filter(p => p.id !== page.id))
                              }
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              title="Delete custom page"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              <div className="px-6 py-3.5 border-t border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsMenuSetupOpen(false)}
                  className="h-9 px-4 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveMenuSetupModal}
                  className="h-9 px-5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-bold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* SETTINGS MODAL (Style Packs, Dock & UI, Push & Approvals) */}
      {isSettingsOpen &&
        createPortal(
          <div className="fixed inset-0 z-[260] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
              <div className="px-5 py-4 border-b border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between">
                <h2 className="text-base font-bold text-velaza-900 dark:text-white">
                  App Settings
                </h2>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500 dark:text-neutral-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 pt-3 pb-2 border-b border-velaza-200/70 dark:border-neutral-800">
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-velaza-100/90 dark:bg-neutral-800">
                  {([
                    { id: 'STYLE_PACKS', label: 'Style Packs', icon: Palette },
                    { id: 'DOCK', label: 'Dock & UI', icon: SlidersHorizontal },
                    { id: 'PUSH', label: 'Push & Approvals', icon: Bell },
                  ] as const).map(tab => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSettingsTab(tab.id)}
                        className={`h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                          settingsTab === tab.id
                            ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                            : 'text-velaza-600 dark:text-neutral-400'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
                {settingsTab === 'STYLE_PACKS' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {MOBILE_APP_STYLE_PACKS.map(pack => {
                      const active = (siteConfig.appStylePack || 'LIQUID_GLASS') === pack.id;
                      return (
                        <button
                          key={pack.id}
                          type="button"
                          onClick={() => {
                            setSiteConfig(prev => ({ ...prev, ...pack.defaults }));
                            showToast(`Applied "${pack.label}" style pack`);
                          }}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                            active
                              ? 'border-velaza-800 dark:border-brand-400 bg-velaza-50 dark:bg-neutral-800 ring-1 ring-velaza-800/20'
                              : 'border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-velaza-400'
                          }`}
                        >
                          <span
                            className="w-10 h-10 rounded-xl border border-black/10 flex items-center justify-center shrink-0"
                            style={{ background: pack.previewBg }}
                          >
                            <span
                              className="w-4 h-4 rounded-full"
                              style={{ backgroundColor: pack.previewAccent }}
                            />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                              {pack.label}
                            </div>
                            <div className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                              {pack.tagline}
                            </div>
                          </div>
                          {active && <Check className="w-4 h-4 text-velaza-800 dark:text-brand-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {settingsTab === 'DOCK' && (
                  <AppStyleAndDockPanel siteConfig={siteConfig} setSiteConfig={setSiteConfig} />
                )}

                {settingsTab === 'PUSH' && (
                  <PushSchedulerAndApprovalsPanel
                    siteConfig={siteConfig}
                    setSiteConfig={setSiteConfig}
                    onApproveMemberEdit={onApproveMemberEdit}
                    showToast={showToast}
                  />
                )}
              </div>

              <div className="px-5 py-3 border-t border-velaza-200/80 dark:border-neutral-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* FULLSCREEN PREVIEW MODAL (Phone | Tablet Switcher lives strictly here) */}
      {isFullScreenOpen &&
        createPortal(
          <div className="fixed inset-0 z-[270] bg-neutral-950/92 backdrop-blur-sm flex flex-col">
            <div className="h-14 px-5 border-b border-white/10 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Smartphone className="w-4 h-4" />
                <span>{churchName} — App Preview</span>
              </div>

              <div className="flex items-center gap-2.5">
                {/* Phone | Tablet Switcher */}
                <div className="inline-flex items-center p-0.5 rounded-lg bg-white/10 border border-white/15">
                  <button
                    type="button"
                    onClick={() => setFullScreenDevice('MOBILE')}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      fullScreenDevice === 'MOBILE'
                        ? 'bg-white text-neutral-900'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Phone</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFullScreenDevice('TABLET')}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      fullScreenDevice === 'TABLET'
                        ? 'bg-white text-neutral-900'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                    <span>Tablet</span>
                  </button>
                </div>

                {/* Guest | Member Switcher */}
                <div className="hidden sm:inline-flex items-center p-0.5 rounded-lg bg-white/10 border border-white/15">
                  {(['GUEST', 'MEMBER'] as const).map(role => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setPreviewRole(role)}
                      className={`h-7 px-2.5 rounded-md text-[11px] font-bold cursor-pointer ${
                        previewRole === role
                          ? 'bg-white text-neutral-900'
                          : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {role === 'GUEST' ? 'Guest' : 'Member'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsFullScreenOpen(false)}
                  className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex justify-center items-start">
              <PortalLivePreview
                siteConfig={siteConfig}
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
                previewDevice={fullScreenDevice}
                activeMobileTab={activeMobileTab}
                onSelectMobileTab={onSelectMobileTab}
                votd={votd}
                onQuickGive={onQuickGive}
                onQuickPray={onQuickPray}
                onSubmitProfileEditRequest={onSubmitProfileEditRequest}
                isFullScreen={true}
                onToggleFullScreen={() => setIsFullScreenOpen(false)}
                previewRoleOverride={previewRole}
                onPreviewRoleChange={setPreviewRole}
                activeCustomPage={activeCustomPage}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
