import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Globe,
  Smartphone,
  Video,
  FolderOpen,
  FileText,
  BookOpen,
  Heart,
  DollarSign,
  Server,
  Play,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  Copy,
  Maximize2,
  Radio,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
  Search,
  Calendar,
  MapPin,
  Clock,
  Upload,
  Bell,
  Star,
  Eye,
  EyeOff,
  LayoutGrid,
  CheckCircle2,
  Send,
  Link2,
  Headphones,
  Image as ImageIcon,
  Rss,
  Share2,
  Code2,
  ClipboardList,
  ChevronRight,
  RefreshCw,
  LogOut,
  File,
  ExternalLink,
  Monitor,
  Palette,
  Sliders,
  Layers,
  Tablet,
  MoreVertical,
  Pin,
} from 'lucide-react';
import {
  AppSettings,
  ChurchEvent,
  ChurchFormItem,
  Fund,
  Member,
  PortalArticle,
  PortalBlockType,
  PortalBlogPost,
  PortalDriveFolder,
  PortalMediaItem,
  PortalMemberProfileEditRequest,
  PortalPageToggles,
  PortalSermon,
  PortalSiteConfig,
  PortalStudioTabType,
  PortalWebsiteSection,
  PortalWebsiteTemplateId,
  PrayerRequestItem,
  Transaction,
  TransactionType,
} from '../types';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { formatAppDate } from '../constants';
import {
  PortalLivePreview,
  MobileAppScreenKey,
  APP_BIBLE_LANGUAGE_VERSIONS,
  getAutomaticDailyVotd,
  extractYouTubeEmbedUrl,
  buildGoogleMapsEmbedUrl,
} from './PortalLivePreview';
import {
  GoogleDriveItem,
  disconnectGoogleDrive,
  extractDriveFolderIdFromUrl,
  getDriveAccessToken,
  getDriveConnectedEmail,
  initDriveAuth,
  listGoogleDriveItems,
  signInWithGoogleDrive,
} from '../services/googleDriveService';
import { WebsiteEditorStudio } from './WebsiteEditorStudio';
import {
  WebsiteCanvasRenderer,
  WebsitePageKey,
  WebsiteSelectionTarget,
} from './WebsiteCanvasRenderer';
import { TemplatePreviewDropdown } from './TemplatePreviewDropdown';
import {
  CHURCH_WEBSITE_TEMPLATES,
  ChurchWebsiteTemplatePreset,
  normalizeWebsiteSiteConfig,
} from '../utils/websiteBuilderTemplates';
import {
  AppStyleAndDockPanel,
  AppTabsOrderAndGatingPanel,
  PushSchedulerAndApprovalsPanel,
} from './PortalAppStudioControls';
import {
  MobileAppEditorStudio,
  MOBILE_APP_STYLE_PACKS,
} from './MobileAppEditorStudio';
import { NewWebsiteAssistantModal } from './NewWebsiteAssistantModal';
import { usePageHelp } from './PageHelpGuide';
import { StandardToggleSwitch } from './StandardUIControls';

export interface PortalStudioManagerProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  members: Member[];
  onUpdateMember?: (member: Member) => void;
  events: ChurchEvent[];
  forms?: ChurchFormItem[];
  funds: Fund[];
  transactions: Transaction[];
  prayerRequests: PrayerRequestItem[];
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onAddPrayerRequest: (req: PrayerRequestItem) => void;
  onUpdatePrayerRequest?: (req: PrayerRequestItem) => void;
  currencySymbol: string;
  initialTab?: PortalStudioTabType;
  onTabChange?: (tab: PortalStudioTabType) => void;
}

export const PORTAL_CONFIG_STORAGE_KEY = 'cfb_portal_site_config_v1';
export const PORTAL_SERMONS_STORAGE_KEY = 'cfb_portal_sermons_v1';
export const PORTAL_MEDIA_STORAGE_KEY = 'cfb_portal_media_v1';
export const PORTAL_BLOGS_STORAGE_KEY = 'cfb_portal_blogs_v1';
export const PORTAL_ARTICLES_STORAGE_KEY = 'cfb_portal_articles_v1';

interface BlockLibraryItem {
  type: PortalBlockType;
  label: string;
  defaultTitle: string;
  defaultSubtitle?: string;
  icon: React.ElementType;
  defaultConfig?: PortalWebsiteSection['config'];
}

const DEFAULT_SOCIAL_LINKS: NonNullable<PortalWebsiteSection['config']>['socialLinks'] = [
  { platform: 'youtube', url: 'https://youtube.com', hidden: false },
  { platform: 'instagram', url: 'https://instagram.com', hidden: false },
  { platform: 'facebook', url: 'https://facebook.com', hidden: false },
  { platform: 'x', url: 'https://x.com', hidden: false },
  { platform: 'whatsapp', url: 'https://whatsapp.com', hidden: false },
  { platform: 'website', url: 'https://church.org', hidden: false },
];

const BLOCK_LIBRARY: BlockLibraryItem[] = [
  { type: 'HERO', label: 'Hero Banner', defaultTitle: 'Welcome Home This Sunday', defaultSubtitle: 'Join us in person or online', icon: Sparkles },
  { type: 'CONTAINER', label: 'Container', defaultTitle: 'Featured Ministry', defaultSubtitle: 'Highlight announcements or calls to action', icon: LayoutGrid, defaultConfig: { bodyText: 'Welcome to our church community. Connect with a small group or volunteer team this week.', buttonLabel: 'Learn More', url: '#' } },
  { type: 'LINK', label: 'Link Card', defaultTitle: 'Plan Your Visit', defaultSubtitle: 'Directions, parking & kids check-in', icon: Link2, defaultConfig: { buttonLabel: 'Open Link', url: 'https://church.org' } },
  { type: 'VIDEO', label: 'Video', defaultTitle: 'Featured Video', icon: Video, defaultConfig: { videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' } },
  { type: 'AUDIO', label: 'Audio', defaultTitle: 'Worship & Podcast', icon: Headphones, defaultConfig: { audioUrl: '' } },
  { type: 'PHOTO', label: 'Photo', defaultTitle: 'Church Gallery', icon: ImageIcon, defaultConfig: { imageUrl: '' } },
  { type: 'MEDIA', label: 'Drive', defaultTitle: 'Drive', icon: FolderOpen },
  { type: 'FORM', label: 'Form', defaultTitle: 'Connect Form', icon: ClipboardList, defaultConfig: { linkedFormId: '' } },
  { type: 'EVENTS', label: 'Events', defaultTitle: 'Upcoming Events', icon: Calendar },
  { type: 'CALENDAR', label: 'Calendar', defaultTitle: 'Church Calendar', icon: Calendar },
  { type: 'BLOGS', label: 'Blogs', defaultTitle: 'Pastoral Blog', icon: FileText },
  { type: 'GIVING', label: 'Online Giving', defaultTitle: 'Tithes & Offerings', icon: DollarSign },
  { type: 'GOOGLE_MAPS', label: 'Google Maps', defaultTitle: 'Find Our Campus', icon: MapPin, defaultConfig: { mapAddress: '' } },
  { type: 'SOCIAL_LINKS', label: 'Social Links', defaultTitle: 'Follow Us', icon: Share2, defaultConfig: { socialLinks: DEFAULT_SOCIAL_LINKS } },
  { type: 'LIVE_STREAMING', label: 'Live Streaming', defaultTitle: 'Watch Live', icon: Radio },
  { type: 'VERSE_OF_DAY', label: 'Verse of the Day', defaultTitle: 'Verse of the Day', icon: BookOpen },
  { type: 'RSS_FEED', label: 'RSS Feed', defaultTitle: 'Church Feed', icon: Rss, defaultConfig: { rssUrl: '', rssItems: [{ title: 'Sunday Worship Bulletin', link: '#', date: new Date().toISOString().slice(0, 10) }] } },
  { type: 'TEXT_HTML', label: 'Text / HTML', defaultTitle: 'Custom Content', icon: Code2, defaultConfig: { bodyText: 'Share ministry updates, service notes, or announcements here.' } },
  { type: 'SERVICE_TIMES', label: 'Service Times', defaultTitle: 'Service Times', icon: Clock },
  { type: 'SERMONS', label: 'Media', defaultTitle: 'Latest Media', icon: Play },
  { type: 'PRAYER', label: 'Prayer Wall', defaultTitle: 'Prayer Wall', icon: Heart },
];

const WEBSITE_TEMPLATES: Array<{
  id: PortalWebsiteTemplateId;
  name: string;
  primary: string;
  accent: string;
  fontStyle: PortalSiteConfig['fontStyle'];
  swatchClass: string;
}> = [
  { id: 'modern', name: 'Modern Editorial', primary: '#1E293B', accent: '#0F766E', fontStyle: 'SANS', swatchClass: 'from-slate-800 to-teal-700' },
  { id: 'warm', name: 'Warm Community', primary: '#78350F', accent: '#D97706', fontStyle: 'SERIF', swatchClass: 'from-amber-900 to-amber-500' },
  { id: 'contemporary', name: 'Bold Contemporary', primary: '#111827', accent: '#4F46E5', fontStyle: 'SANS', swatchClass: 'from-neutral-900 to-indigo-600' },
  { id: 'classic', name: 'Classic Parish', primary: '#292524', accent: '#B45309', fontStyle: 'EDITORIAL', swatchClass: 'from-stone-800 to-amber-700' },
];

const PAGE_LABELS: Array<{ key: keyof PortalPageToggles; label: string }> = [
  { key: 'home', label: 'Home' },
  { key: 'sermons', label: 'Media' },
  { key: 'bible', label: 'Bible' },
  { key: 'events', label: 'Events' },
  { key: 'giving', label: 'Giving' },
  { key: 'prayer', label: 'Prayer' },
  { key: 'blogs', label: 'Blogs' },
  { key: 'media', label: 'Drive' },
];

const TAB_TITLES: Record<PortalStudioTabType, string> = {
  WEBSITE: 'Website Builder',
  MOBILE_APP: 'App Builder',
  SERMONS: 'Media',
  MEDIA: 'Drive',
  BLOGS: 'Blogs',
  ARTICLES: 'Articles',
  BIBLE: 'Bible',
  EVENTS: 'Events',
  PRAYER: 'Prayer Wall',
  GIVING: 'Online Giving',
  DOMAIN: 'Domain & SSL',
};

const DEFAULT_PAGE_TOGGLES: PortalPageToggles = {
  home: true,
  sermons: true,
  bible: true,
  giving: true,
  events: true,
  prayer: true,
  blogs: true,
  articles: true,
  media: true,
};

function createDefaultWebsiteSections(address: string): PortalWebsiteSection[] {
  return [
    { id: 'web-hero', type: 'HERO', title: 'Welcome Home', subtitle: 'Worship, fellowship & community', enabled: true, order: 0 },
    { id: 'web-times', type: 'SERVICE_TIMES', title: 'Service Times', enabled: true, order: 1 },
    { id: 'web-votd', type: 'VERSE_OF_DAY', title: 'Verse of the Day', enabled: true, order: 2 },
    { id: 'web-sermons', type: 'SERMONS', title: 'Latest Media', enabled: true, order: 3 },
    { id: 'web-events', type: 'EVENTS', title: 'Upcoming Events', enabled: true, order: 4 },
    { id: 'web-giving', type: 'GIVING', title: 'Online Giving', enabled: true, order: 5 },
    { id: 'web-maps', type: 'GOOGLE_MAPS', title: 'Visit Our Campus', enabled: true, order: 6, config: { mapAddress: address } },
    { id: 'web-social', type: 'SOCIAL_LINKS', title: 'Connect With Us', enabled: true, order: 7, config: { socialLinks: DEFAULT_SOCIAL_LINKS } },
  ];
}

function createDefaultAppSections(): PortalWebsiteSection[] {
  return [
    { id: 'app-votd', type: 'VERSE_OF_DAY', title: 'Daily Verse', enabled: true, order: 0 },
    { id: 'app-live', type: 'LIVE_STREAMING', title: 'Sunday Livestream', enabled: true, order: 1 },
    { id: 'app-sermons', type: 'SERMONS', title: 'Recent Messages', enabled: true, order: 2 },
    { id: 'app-events', type: 'EVENTS', title: 'This Week', enabled: true, order: 3 },
    { id: 'app-giving', type: 'GIVING', title: 'Quick Give', enabled: true, order: 4 },
    { id: 'app-prayer', type: 'PRAYER', title: 'Prayer Wall', enabled: true, order: 5 },
  ];
}

export function buildDefaultSiteConfig(settings: AppSettings): PortalSiteConfig {
  const churchSlug = (settings.churchName || 'grace-fellowship')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'my-church';
  const defaultAddress =
    settings.churchAddress ||
    [settings.addressLine, settings.city, settings.state, settings.country].filter(Boolean).join(', ') ||
    '124 Sanctuary Way, Springfield';

  return {
    tagline: 'A Place to Belong & Grow',
    heroTitle: `Welcome to ${settings.churchName || 'Our Church'}`,
    heroSubtitle: 'Join us this Sunday for worship, scripture, and genuine community.',
    heroCtaText: 'Plan Your Visit',
    primaryColor: '#1E293B',
    accentColor: '#0F766E',
    fontStyle: 'SANS',
    websiteTemplate: 'modern',
    livestreamUrl: 'https://www.youtube.com/watch?v=live_stream',
    isLiveNow: false,
    serviceTimes: 'Sundays at 9:00 AM & 11:00 AM • Wednesdays at 7:00 PM',
    locationAddress: defaultAddress,
    customDomain: '',
    subdomain: churchSlug,
    sslEnabled: true,
    published: true,
    googleDriveFolderUrl: '',
    linkedDriveFolders: [],
    featuredEventIds: [],
    rsvpEnabledOverrides: {},
    memberDirectoryVisible: true,
    pushNotificationsLog: [],
    enabledAppTabs: { ...DEFAULT_PAGE_TOGGLES },
    enabledWebsitePages: { ...DEFAULT_PAGE_TOGGLES },
    sections: createDefaultWebsiteSections(defaultAddress),
    appSections: createDefaultAppSections(),
  };
}

export function buildDefaultSermons(settings: AppSettings): PortalSermon[] {
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'sermon-1',
      title: 'Walking in Unshakeable Peace',
      speaker: settings.administratorName || 'Senior Pastor',
      series: 'Anchored in Grace',
      date: today,
      scripture: 'Philippians 4:6-7',
      videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
      youtubeLiveUrl: '',
      isLiveStream: false,
      duration: '42 min',
      notes: '1. Bring every concern to God in prayer.\n2. Cultivate gratitude daily.\n3. Rest in the peace that surpasses understanding.',
      featured: true,
    },
    {
      id: 'sermon-2',
      title: 'The Heart of Generous Community',
      speaker: settings.administratorName || 'Senior Pastor',
      series: 'Living Sent',
      date: today,
      scripture: 'Acts 2:42-47',
      videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
      duration: '38 min',
      notes: 'Early church rhythms of teaching, fellowship, breaking bread, and prayer.',
      featured: false,
    },
  ];
}

export function buildDefaultMedia(): PortalMediaItem[] {
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'media-1',
      title: 'Sunday Worship Highlights',
      category: 'VIDEO',
      sourceType: 'DIRECT_URL',
      url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
      dateAdded: today,
    },
    {
      id: 'media-2',
      title: 'Weekly Study Guide (PDF)',
      category: 'DOCUMENT',
      sourceType: 'DIRECT_URL',
      url: 'https://church.org/study-guide.pdf',
      dateAdded: today,
    },
  ];
}

export function buildDefaultBlogs(settings: AppSettings): PortalBlogPost[] {
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'blog-1',
      title: 'Preparing Our Hearts for a Season of Renewal',
      author: settings.administratorName || 'Pastoral Team',
      category: 'Pastoral Letter',
      publishedAt: today,
      excerpt: 'How simple daily rhythms of scripture and prayer draw our whole church closer together.',
      content: 'As we step into a fresh month together, let us carve out quiet moments each morning for scripture and gratitude.\n\nSmall groups meet across the city this week—whether you are new or have walked with us for years, there is a seat at the table for you.',
      tags: ['Renewal', 'Prayer', 'Community'],
      readTimeMinutes: 3,
      featured: true,
      published: true,
    },
  ];
}

export function buildDefaultArticles(settings: AppSettings): PortalArticle[] {
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'article-1',
      title: 'New Believers Foundations Guide',
      author: settings.administratorName || 'Discipleship Ministry',
      category: 'Discipleship',
      publishedAt: today,
      summary: 'A practical four-step guide to reading the Bible, prayer, baptism, and joining a church family.',
      body: 'Starting a life of faith is a journey walked together in community.\n\n1. Start reading the Gospel of John one chapter a day.\n2. Pray honestly in your own words.\n3. Connect with a mentor or Sunday class.\n4. Serve alongside others using your unique gifts.',
      featured: true,
      published: true,
    },
  ];
}

function safeParseJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadStoredPortalSnapshot(settings: AppSettings) {
  const defaultCfg = buildDefaultSiteConfig(settings);
  const storedCfg = safeParseJson<Partial<PortalSiteConfig>>(PORTAL_CONFIG_STORAGE_KEY, {});
  const siteConfig: PortalSiteConfig = {
    ...defaultCfg,
    ...storedCfg,
    enabledAppTabs: { ...DEFAULT_PAGE_TOGGLES, ...(storedCfg.enabledAppTabs || {}) },
    enabledWebsitePages: {
      ...DEFAULT_PAGE_TOGGLES,
      ...(storedCfg.enabledWebsitePages || storedCfg.enabledAppTabs || {}),
    },
    sections:
      Array.isArray(storedCfg.sections) && storedCfg.sections.length > 0
        ? storedCfg.sections
        : defaultCfg.sections,
    appSections: Array.isArray(storedCfg.appSections)
      ? storedCfg.appSections
      : defaultCfg.appSections,
    linkedDriveFolders: Array.isArray(storedCfg.linkedDriveFolders)
      ? storedCfg.linkedDriveFolders
      : [],
  };

  const sermons = safeParseJson<PortalSermon[]>(
    PORTAL_SERMONS_STORAGE_KEY,
    buildDefaultSermons(settings)
  );
  const mediaItems = safeParseJson<PortalMediaItem[]>(
    PORTAL_MEDIA_STORAGE_KEY,
    buildDefaultMedia()
  );
  const blogs = safeParseJson<PortalBlogPost[]>(
    PORTAL_BLOGS_STORAGE_KEY,
    buildDefaultBlogs(settings)
  );
  const articles = safeParseJson<PortalArticle[]>(
    PORTAL_ARTICLES_STORAGE_KEY,
    buildDefaultArticles(settings)
  );
  const effectiveLang = settings.defaultBiblePrimaryLang || settings.bibleLanguage || 'English';
  const effectiveVersion = settings.defaultBibleVersionCode || settings.bibleVersion || 'KJV';
  const votd = getAutomaticDailyVotd(
    effectiveLang,
    effectiveVersion,
    settings.secondaryBibleLanguage,
    settings.secondaryBibleVersion
  );

  return { siteConfig, sermons, mediaItems, blogs, articles, votd };
}

function getLiveWebsiteUrl(): string {
  if (typeof window === 'undefined') return '?liveSite=1';
  return `${window.location.origin}${window.location.pathname}?liveSite=1`;
}

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const PortalStudioManager: React.FC<PortalStudioManagerProps> = ({
  settings,
  onUpdateSettings,
  members,
  onUpdateMember,
  events,
  forms = [],
  funds,
  transactions,
  prayerRequests,
  onAddTransaction,
  onAddPrayerRequest,
  onUpdatePrayerRequest,
  currencySymbol,
  initialTab = 'WEBSITE',
  onTabChange,
}) => {
  const [activeTab, setActiveTab] = useState<PortalStudioTabType>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const snapshot = useMemo(() => loadStoredPortalSnapshot(settings), []);
  const [siteConfig, setSiteConfig] = useState<PortalSiteConfig>(snapshot.siteConfig);
  const [sermons, setSermons] = useState<PortalSermon[]>(snapshot.sermons);
  const [mediaItems, setMediaItems] = useState<PortalMediaItem[]>(snapshot.mediaItems);
  const [blogs, setBlogs] = useState<PortalBlogPost[]>(snapshot.blogs);
  const [articles, setArticles] = useState<PortalArticle[]>(snapshot.articles);

  useEffect(() => {
    try {
      localStorage.setItem(PORTAL_CONFIG_STORAGE_KEY, JSON.stringify(siteConfig));
    } catch {}
  }, [siteConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(PORTAL_SERMONS_STORAGE_KEY, JSON.stringify(sermons));
    } catch {}
  }, [sermons]);

  useEffect(() => {
    try {
      localStorage.setItem(PORTAL_MEDIA_STORAGE_KEY, JSON.stringify(mediaItems));
    } catch {}
  }, [mediaItems]);

  useEffect(() => {
    try {
      localStorage.setItem(PORTAL_BLOGS_STORAGE_KEY, JSON.stringify(blogs));
    } catch {}
  }, [blogs]);

  useEffect(() => {
    try {
      localStorage.setItem(PORTAL_ARTICLES_STORAGE_KEY, JSON.stringify(articles));
    } catch {}
  }, [articles]);

  // Mobile & Tablet header portal sync so < xl strictly shows ONE heading
  const { mobileHeaderPortalEl, setHasPortaledMobileActions } = usePageHelp();
  const [isMobileHeader, setIsMobileHeader] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1279px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 1279px)');
    const sync = () => setIsMobileHeader(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const active = Boolean(isMobileHeader && mobileHeaderPortalEl);
    setHasPortaledMobileActions(active);
    return () => setHasPortaledMobileActions(false);
  }, [isMobileHeader, mobileHeaderPortalEl, setHasPortaledMobileActions]);

  // Shared preview & toast state
  const [activeMobileTab, setActiveMobileTab] = useState<MobileAppScreenKey>('home');
  const [fullScreenDevice, setFullScreenDevice] = useState<'DESKTOP' | 'MOBILE' | 'TABLET' | null>(null);
  const [isWebsiteEditorOpen, setIsWebsiteEditorOpen] = useState(false);
  const [isNewWebsiteAssistantOpen, setIsNewWebsiteAssistantOpen] = useState(false);
  const [isPageOptionsOpen, setIsPageOptionsOpen] = useState(false);
  const [quickYoutubeUrl, setQuickYoutubeUrl] = useState('');
  const [quickYoutubeTitle, setQuickYoutubeTitle] = useState('');
  const [quickYoutubeLivePriority, setQuickYoutubeLivePriority] = useState(true);
  const [isAppEditorOpen, setIsAppEditorOpen] = useState(false);
  const [editorLaunchTab, setEditorLaunchTab] = useState<'BLOCKS' | 'STYLE' | 'THEME'>('BLOCKS');
  const [editorLaunchTarget, setEditorLaunchTarget] = useState<WebsiteSelectionTarget>(null);
  const [overviewPreviewDevice, setOverviewPreviewDevice] = useState<'DESKTOP' | 'TABLET' | 'MOBILE'>('DESKTOP');
  const [overviewPreviewPage, setOverviewPreviewPage] = useState<WebsitePageKey>('home');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    onConfirm: () => void;
  } | null>(null);

  const normalizedWebsiteConfig = useMemo(
    () => normalizeWebsiteSiteConfig(siteConfig),
    [siteConfig]
  );

  const activeWebsiteTemplate = useMemo(
    () =>
      CHURCH_WEBSITE_TEMPLATES.find(t => t.id === normalizedWebsiteConfig.websiteTemplate) ||
      CHURCH_WEBSITE_TEMPLATES[0],
    [normalizedWebsiteConfig.websiteTemplate]
  );

  const openWebsiteEditor = useCallback(
    (tab: 'BLOCKS' | 'STYLE' | 'THEME' = 'BLOCKS', target: WebsiteSelectionTarget = null) => {
      setEditorLaunchTab(tab);
      setEditorLaunchTarget(target);
      setIsWebsiteEditorOpen(true);
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(prev => (prev === msg ? null : prev)), 2600);
  }, []);

  const handleApplyOverviewTemplate = useCallback(
    (tpl: ChurchWebsiteTemplatePreset) => {
      setSiteConfig(prev => ({
        ...prev,
        websiteTemplate: tpl.id,
        primaryColor: tpl.palette[0],
        accentColor: tpl.palette[1],
        fontStyle: tpl.fontStyle,
        themeTokens: { ...tpl.themeTokens },
        headerConfig: { ...tpl.headerConfig },
        footerConfig: { ...tpl.footerConfig },
        sections: tpl.buildSections(settings.churchName, prev.locationAddress),
      }));
      setOverviewPreviewPage('home');
      showToast(`Applied ${tpl.name} template`);
    },
    [settings.churchName, showToast]
  );

  const handleCopyLiveUrl = useCallback(() => {
    const url = getLiveWebsiteUrl();
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('Live website URL copied');
  }, [showToast]);

  // Builder selection state (independent per surface)
  const [selectedWebBlockId, setSelectedWebBlockId] = useState<string | null>(null);
  const [selectedAppBlockId, setSelectedAppBlockId] = useState<string | null>(null);
  const [webBuilderPane, setWebBuilderPane] = useState<'BLOCKS' | 'TEMPLATES' | 'BRAND' | 'PAGES'>('BLOCKS');
  const [appBuilderPane, setAppBuilderPane] = useState<'BLOCKS' | 'TABS' | 'STYLE' | 'PUSH'>('BLOCKS');

  const handleSubmitProfileEditRequest = useCallback(
    (req: Omit<PortalMemberProfileEditRequest, 'id' | 'submittedAt' | 'status'>) => {
      const entry: PortalMemberProfileEditRequest = {
        ...req,
        id: `prof-req-${Date.now()}`,
        submittedAt: new Date().toLocaleString(),
        status: 'PENDING',
      };
      setSiteConfig(prev => ({
        ...prev,
        memberProfileEditRequests: [entry, ...(prev.memberProfileEditRequests || [])],
      }));
      showToast(`Profile edit request queued for ${req.memberName}`);
    },
    [showToast]
  );

  const handleApproveMemberEdit = useCallback(
    (req: PortalMemberProfileEditRequest) => {
      if (!onUpdateMember) return;
      const target = members.find(m => m.id === req.memberId) || members[0];
      if (!target) return;
      onUpdateMember({
        ...target,
        name: req.memberName || target.name,
        email: req.email ?? target.email,
        mobile: req.mobile ?? target.mobile,
        address: req.address ?? target.address,
        notes: req.bio ? `${target.notes ? `${target.notes}\n` : ''}${req.bio}` : target.notes,
      });
    },
    [members, onUpdateMember]
  );

  // Sermons / Media CRUD state
  const [sermonSearch, setSermonSearch] = useState('');
  const [isSermonSearchOpen, setIsSermonSearchOpen] = useState(false);
  const [sermonKindFilter, setSermonKindFilter] = useState<
    'ALL' | 'VIDEO' | 'LIVESTREAM' | 'AUDIO' | 'PHOTO' | 'INSTAGRAM'
  >('ALL');
  const [editingSermon, setEditingSermon] = useState<PortalSermon | null>(null);
  const [isSermonModalOpen, setIsSermonModalOpen] = useState(false);

  // Drive & Cloud Files state
  const [driveConnected, setDriveConnected] = useState<boolean>(Boolean(getDriveAccessToken()));
  const [driveEmail, setDriveEmail] = useState<string>(
    getDriveConnectedEmail() || settings.googleDriveConnectedEmail || ''
  );
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveItems, setDriveItems] = useState<GoogleDriveItem[]>([]);
  const [driveSearch, setDriveSearch] = useState('');
  const [driveBreadcrumbs, setDriveBreadcrumbs] = useState<Array<{ id: string; name: string }>>([
    { id: '', name: 'My Drive' },
  ]);
  const [manualDriveUrl, setManualDriveUrl] = useState('');
  const [manualDriveName, setManualDriveName] = useState('');
  const [mediaFilter, setMediaFilter] = useState<'ALL' | PortalMediaItem['category']>('ALL');
  const [mediaSearch, setMediaSearch] = useState('');
  const [isMediaSearchOpen, setIsMediaSearchOpen] = useState(false);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [newMediaItem, setNewMediaItem] = useState<Partial<PortalMediaItem>>({
    title: '',
    category: 'VIDEO',
    sourceType: 'DIRECT_URL',
    url: '',
  });

  // Blogs CRUD state
  const [blogSearch, setBlogSearch] = useState('');
  const [isBlogSearchOpen, setIsBlogSearchOpen] = useState(false);
  const [openBlogMenuId, setOpenBlogMenuId] = useState<string | null>(null);
  const [editingBlog, setEditingBlog] = useState<PortalBlogPost | null>(null);
  const [isBlogModalOpen, setIsBlogModalOpen] = useState(false);
  const [blogTagsInput, setBlogTagsInput] = useState('');

  // Articles CRUD state
  const [articleSearch, setArticleSearch] = useState('');
  const [editingArticle, setEditingArticle] = useState<PortalArticle | null>(null);
  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);

  // Prayer composer & filter state
  const [newPrayerName, setNewPrayerName] = useState('');
  const [newPrayerTitle, setNewPrayerTitle] = useState('');
  const [newPrayerDetails, setNewPrayerDetails] = useState('');
  const [prayerStatusFilter, setPrayerStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ANSWERED'>('ALL');

  // Automatic Daily Verse of the Day synced to church settings (including Dual Translation)
  const effectiveBibleLang =
    settings.defaultBiblePrimaryLang || settings.bibleLanguage || 'English';
  const effectiveBibleVersion =
    settings.defaultBibleVersionCode || settings.bibleVersion || 'KJV';
  const dualTranslationEnabled = Boolean(
    settings.secondaryBibleLanguage && settings.secondaryBibleVersion
  );
  const dailyVotd = useMemo(
    () =>
      getAutomaticDailyVotd(
        effectiveBibleLang,
        effectiveBibleVersion,
        settings.secondaryBibleLanguage,
        settings.secondaryBibleVersion
      ),
    [
      effectiveBibleLang,
      effectiveBibleVersion,
      settings.secondaryBibleLanguage,
      settings.secondaryBibleVersion,
    ]
  );

  // Google Drive Auth observer
  useEffect(() => {
    const unsub = initDriveAuth(
      (user, _token) => {
        setDriveConnected(true);
        setDriveEmail(user.email || '');
      },
      () => {
        setDriveConnected(false);
      }
    );
    return () => unsub();
  }, []);

  const fetchDriveFolder = useCallback(async (folderId?: string, query?: string) => {
    if (!getDriveAccessToken()) {
      setDriveConnected(false);
      return;
    }
    setDriveLoading(true);
    setDriveError(null);
    try {
      const items = await listGoogleDriveItems({
        folderId: folderId || undefined,
        searchQuery: query || undefined,
        pageSize: 60,
      });
      setDriveItems(items);
    } catch (err: any) {
      if (err?.message === 'NEEDS_AUTH') {
        setDriveConnected(false);
        setDriveItems([]);
        setDriveError('Sign in with Google to browse your Drive.');
      } else {
        setDriveError(err?.message || 'Unable to load Google Drive files.');
      }
    } finally {
      setDriveLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'MEDIA' && driveConnected) {
      const currentCrumb = driveBreadcrumbs[driveBreadcrumbs.length - 1];
      fetchDriveFolder(currentCrumb?.id, driveSearch);
    }
  }, [activeTab, driveConnected, driveBreadcrumbs, fetchDriveFolder]);

  const handleSignInDrive = async () => {
    setDriveLoading(true);
    setDriveError(null);
    try {
      const res = await signInWithGoogleDrive();
      setDriveConnected(true);
      setDriveEmail(res.email);
      if (res.email && res.email !== settings.googleDriveConnectedEmail) {
        onUpdateSettings({ ...settings, googleDriveConnectedEmail: res.email });
      }
      setDriveBreadcrumbs([{ id: '', name: 'My Drive' }]);
      await fetchDriveFolder('', '');
      showToast('Google Drive connected');
    } catch (err: any) {
      setDriveError(err?.message || 'Google sign-in was cancelled.');
    } finally {
      setDriveLoading(false);
    }
  };

  const handleDisconnectDrive = () => {
    disconnectGoogleDrive();
    setDriveConnected(false);
    setDriveItems([]);
    setDriveBreadcrumbs([{ id: '', name: 'My Drive' }]);
    showToast('Google Drive disconnected');
  };

  const handleLinkDriveFolder = (folderId: string, name: string, folderUrl: string) => {
    const existing = siteConfig.linkedDriveFolders || [];
    if (existing.some(f => f.folderId === folderId)) {
      showToast('Folder already linked');
      return;
    }
    const nextFolder: PortalDriveFolder = {
      id: `drv-${Date.now()}`,
      name: name || 'Church Drive Folder',
      folderId,
      folderUrl,
      addedAt: new Date().toISOString().slice(0, 10),
    };
    setSiteConfig(prev => ({
      ...prev,
      googleDriveFolderUrl: folderUrl,
      linkedDriveFolders: [nextFolder, ...(prev.linkedDriveFolders || [])],
    }));
    showToast('Drive folder linked');
  };

  const handleQuickGive = (amount: number, fundId: string, donorName: string) => {
    const selectedFund = funds.find(f => f.id === fundId) || funds[0];
    onAddTransaction({
      date: new Date().toISOString().slice(0, 10),
      amount,
      type: TransactionType.INCOME,
      category: selectedFund?.name || 'Online Giving',
      fundId: selectedFund?.id || '',
      description: `Portal Giving — ${donorName}`,
      paymentMethod: 'Online',
      memberId: '',
    });
    showToast(`Recorded ${currencySymbol}${amount} gift`);
  };

  const handleQuickPray = (requesterName: string, title: string, details: string) => {
    const today = new Date().toISOString().slice(0, 10);
    const next: PrayerRequestItem = {
      id: `pray-${Date.now()}`,
      requesterName,
      title,
      requestText: details,
      categories: ['Portal'],
      date: today,
      status: 'ACTIVE',
      isConfidential: false,
      createdAt: today,
    };
    onAddPrayerRequest(next);
    showToast('Prayer request added');
  };

  // Independent section helpers (Website vs App)
  const getSectionsForSurface = (surface: 'WEB' | 'APP'): PortalWebsiteSection[] =>
    surface === 'WEB' ? siteConfig.sections : siteConfig.appSections || [];

  const updateSectionsForSurface = (
    surface: 'WEB' | 'APP',
    updater: (list: PortalWebsiteSection[]) => PortalWebsiteSection[]
  ) => {
    setSiteConfig(prev => {
      if (surface === 'WEB') {
        return { ...prev, sections: updater(prev.sections).map((s, idx) => ({ ...s, order: idx })) };
      }
      const currentApp = prev.appSections ?? createDefaultAppSections();
      return {
        ...prev,
        appSections: updater(currentApp).map((s, idx) => ({ ...s, order: idx })),
      };
    });
  };

  const addBlockToSurface = (surface: 'WEB' | 'APP', libItem: BlockLibraryItem) => {
    const newId = `${surface.toLowerCase()}-${libItem.type.toLowerCase()}-${Date.now()}`;
    const config: NonNullable<PortalWebsiteSection['config']> = libItem.defaultConfig
      ? JSON.parse(JSON.stringify(libItem.defaultConfig))
      : {};
    if (libItem.type === 'GOOGLE_MAPS' && !config.mapAddress) {
      config.mapAddress = siteConfig.locationAddress;
    }
    if (libItem.type === 'FORM' && !config.linkedFormId && forms[0]) {
      config.linkedFormId = forms[0].id;
    }
    const nextBlock: PortalWebsiteSection = {
      id: newId,
      type: libItem.type,
      title: libItem.defaultTitle,
      subtitle: libItem.defaultSubtitle,
      enabled: true,
      order: getSectionsForSurface(surface).length,
      config,
    };
    updateSectionsForSurface(surface, list => [...list, nextBlock]);
    if (surface === 'WEB') setSelectedWebBlockId(newId);
    else setSelectedAppBlockId(newId);
    showToast(`Added ${libItem.label}`);
  };

  const moveBlock = (surface: 'WEB' | 'APP', id: string, dir: -1 | 1) => {
    updateSectionsForSurface(surface, list => {
      const sorted = [...list].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex(s => s.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= sorted.length) return sorted;
      const copy = [...sorted];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const toggleBlock = (surface: 'WEB' | 'APP', id: string) => {
    updateSectionsForSurface(surface, list =>
      list.map(s => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const updateBlock = (
    surface: 'WEB' | 'APP',
    id: string,
    patch: Partial<PortalWebsiteSection>
  ) => {
    updateSectionsForSurface(surface, list =>
      list.map(s => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const updateBlockConfig = (
    surface: 'WEB' | 'APP',
    id: string,
    cfgPatch: Partial<NonNullable<PortalWebsiteSection['config']>>
  ) => {
    updateSectionsForSurface(surface, list =>
      list.map(s => (s.id === id ? { ...s, config: { ...(s.config || {}), ...cfgPatch } } : s))
    );
  };

  const requestDeleteBlock = (surface: 'WEB' | 'APP', block: PortalWebsiteSection) => {
    setConfirmDelete({
      title: `Delete "${block.title}" block?`,
      onConfirm: () => {
        updateSectionsForSurface(surface, list => list.filter(s => s.id !== block.id));
        if (surface === 'WEB' && selectedWebBlockId === block.id) setSelectedWebBlockId(null);
        if (surface === 'APP' && selectedAppBlockId === block.id) setSelectedAppBlockId(null);
        showToast('Block removed');
      },
    });
  };

  // Block Inspector panel shared cleanly between Website Builder & App Builder
  const renderBlockInspector = (surface: 'WEB' | 'APP', block: PortalWebsiteSection) => {
    const cfg = block.config || {};
    const socialList = cfg.socialLinks || DEFAULT_SOCIAL_LINKS;

    return (
      <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-velaza-100 dark:border-neutral-800">
          <div className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
            Edit {BLOCK_LIBRARY.find(b => b.type === block.type)?.label || block.type}
          </div>
          <button
            type="button"
            onClick={() =>
              surface === 'WEB' ? setSelectedWebBlockId(null) : setSelectedAppBlockId(null)
            }
            className="p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500 dark:text-neutral-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
              Heading
            </label>
            <input
              value={block.title}
              onChange={e => updateBlock(surface, block.id, { title: e.target.value })}
              className="w-full h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700 dark:focus:border-neutral-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
              Subtitle
            </label>
            <input
              value={block.subtitle || ''}
              onChange={e => updateBlock(surface, block.id, { subtitle: e.target.value })}
              placeholder="Optional subtitle"
              className="w-full h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700 dark:focus:border-neutral-500"
            />
          </div>

          {(block.type === 'CONTAINER' || block.type === 'TEXT_HTML') && (
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400 mb-1">
                {block.type === 'TEXT_HTML' ? 'Text / HTML Content' : 'Body Copy'}
              </label>
              <textarea
                rows={4}
                value={block.type === 'TEXT_HTML' ? cfg.htmlContent ?? cfg.bodyText ?? '' : cfg.bodyText || ''}
                onChange={e =>
                  updateBlockConfig(
                    surface,
                    block.id,
                    block.type === 'TEXT_HTML'
                      ? { htmlContent: e.target.value, bodyText: e.target.value }
                      : { bodyText: e.target.value }
                  )
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          {(block.type === 'LINK' || block.type === 'CONTAINER') && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400 mb-1">
                  Button Label
                </label>
                <input
                  value={cfg.buttonLabel || ''}
                  onChange={e => updateBlockConfig(surface, block.id, { buttonLabel: e.target.value })}
                  placeholder="Open"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400 mb-1">
                  Target URL
                </label>
                <input
                  value={cfg.url || ''}
                  onChange={e => updateBlockConfig(surface, block.id, { url: e.target.value })}
                  placeholder="https://..."
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}

          {(block.type === 'VIDEO' || block.type === 'LIVE_STREAMING') && (
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400 mb-1">
                YouTube / Video URL
              </label>
              <input
                value={cfg.videoUrl || ''}
                onChange={e => updateBlockConfig(surface, block.id, { videoUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          {block.type === 'AUDIO' && (
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400 mb-1">
                Audio Stream / MP3 URL
              </label>
              <input
                value={cfg.audioUrl || ''}
                onChange={e => updateBlockConfig(surface, block.id, { audioUrl: e.target.value })}
                placeholder="https://.../sermon.mp3"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}

          {block.type === 'PHOTO' && (
            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400">
                Image URL or Upload
              </label>
              <div className="flex gap-2">
                <input
                  value={cfg.imageUrl || ''}
                  onChange={e => updateBlockConfig(surface, block.id, { imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
                />
                <label className="h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-medium text-slate-700 dark:text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async e => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await readImageAsDataUrl(f);
                      updateBlockConfig(surface, block.id, { imageUrl: url });
                    }}
                  />
                </label>
              </div>
            </div>
          )}

          {block.type === 'FORM' && (
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400 mb-1">
                Connected Church Form
              </label>
              <CustomSelect
                value={cfg.linkedFormId || ''}
                onChange={val => updateBlockConfig(surface, block.id, { linkedFormId: val })}
                placeholder="Select form"
                options={[
                  { value: '', label: 'General Connect Form' },
                  ...forms.map(f => ({ value: f.id, label: f.title })),
                ]}
              />
            </div>
          )}

          {block.type === 'GOOGLE_MAPS' && (
            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400">
                Campus Address
              </label>
              <input
                value={cfg.mapAddress ?? siteConfig.locationAddress}
                onChange={e => updateBlockConfig(surface, block.id, { mapAddress: e.target.value })}
                placeholder="124 Sanctuary Way, City"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-800 h-32">
                <iframe
                  title="Map Preview"
                  src={buildGoogleMapsEmbedUrl(cfg.mapAddress || siteConfig.locationAddress)}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
            </div>
          )}

          {block.type === 'SOCIAL_LINKS' && (
            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400">
                Social Channels
              </label>
              {socialList.map((item, idx) => (
                <div key={item.platform} className="flex items-center gap-2">
                  <span className="w-20 text-[11px] font-medium capitalize text-slate-700 dark:text-neutral-300">
                    {item.platform === 'x' ? 'X' : item.platform}
                  </span>
                  <input
                    value={item.url}
                    onChange={e => {
                      const next = socialList.map((s, i) =>
                        i === idx ? { ...s, url: e.target.value } : s
                      );
                      updateBlockConfig(surface, block.id, { socialLinks: next });
                    }}
                    className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = socialList.map((s, i) =>
                        i === idx ? { ...s, hidden: !s.hidden } : s
                      );
                      updateBlockConfig(surface, block.id, { socialLinks: next });
                    }}
                    title={item.hidden ? 'Show' : 'Hide'}
                    className={`h-8 w-8 rounded-lg border flex items-center justify-center ${
                      item.hidden
                        ? 'border-slate-200 dark:border-neutral-800 text-slate-400 bg-slate-100 dark:bg-neutral-900'
                        : 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                    }`}
                  >
                    {item.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              ))}
            </div>
          )}

          {block.type === 'RSS_FEED' && (
            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-neutral-400">
                RSS Feed URL
              </label>
              <input
                value={cfg.rssUrl || ''}
                onChange={e => updateBlockConfig(surface, block.id, { rssUrl: e.target.value })}
                placeholder="https://church.org/feed.xml"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
            </div>
          )}
        </div>
      </div>
    );
  };

  // Shared block list & library renderer for Website Builder and App Builder
  const renderBlockManager = (surface: 'WEB' | 'APP') => {
    const sections = [...getSectionsForSurface(surface)].sort((a, b) => a.order - b.order);
    const selectedId = surface === 'WEB' ? selectedWebBlockId : selectedAppBlockId;
    const setSelectedId = surface === 'WEB' ? setSelectedWebBlockId : setSelectedAppBlockId;
    const selectedBlock = sections.find(s => s.id === selectedId) || null;

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-2.5 shadow-2xs">
          <div className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
            Active Blocks (<span className="tabular-nums">{sections.length}</span>)
          </div>
          <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
            {sections.map((sec, idx) => {
              const Icon = BLOCK_LIBRARY.find(b => b.type === sec.type)?.icon || LayoutGrid;
              const isSelected = selectedId === sec.id;
              return (
                <div
                  key={sec.id}
                  onClick={() => setSelectedId(isSelected ? null : sec.id)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-velaza-800 dark:border-velaza-200 bg-velaza-50 dark:bg-neutral-800'
                      : 'border-velaza-200/80 dark:border-neutral-800 hover:bg-velaza-50/70 dark:hover:bg-neutral-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4 text-velaza-500 dark:text-neutral-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                      {sec.title}
                    </div>
                    <div className="text-[10px] text-velaza-400 dark:text-neutral-500 uppercase tracking-wide">
                      {BLOCK_LIBRARY.find(b => b.type === sec.type)?.label || sec.type}
                    </div>
                  </div>
                  <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveBlock(surface, sec.id, -1)}
                      className="h-8 w-8 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-700 disabled:opacity-30 text-velaza-600 dark:text-neutral-300 inline-flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => moveBlock(surface, sec.id, 1)}
                      className="h-8 w-8 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-700 disabled:opacity-30 text-velaza-600 dark:text-neutral-300 inline-flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBlock(surface, sec.id)}
                      className={`h-8 w-8 rounded-lg inline-flex items-center justify-center cursor-pointer ${
                        sec.enabled
                          ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                          : 'text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-700'
                      }`}
                    >
                      {sec.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDeleteBlock(surface, sec)}
                      className="h-8 w-8 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {selectedBlock && renderBlockInspector(surface, selectedBlock)}

        <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-2.5 shadow-2xs">
          <div className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
            Add Block
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {BLOCK_LIBRARY.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => addBlockToSurface(surface, item)}
                  className="flex items-center gap-2 px-2.5 py-2.5 min-h-[40px] rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950 hover:border-velaza-400 dark:hover:border-neutral-600 text-left transition-colors cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 text-velaza-600 dark:text-neutral-300 shrink-0" />
                  <span className="text-[11px] font-semibold text-velaza-800 dark:text-neutral-200 truncate">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // Filtered lists
  const filteredSermons = useMemo(() => {
    const q = sermonSearch.trim().toLowerCase();
    const list = sermons.filter(s => {
      const resolvedKind =
        s.mediaKind ||
        (s.isLiveStream
          ? 'LIVESTREAM'
          : s.instagramUrl
          ? 'INSTAGRAM'
          : s.audioUrl
          ? 'AUDIO'
          : s.photoUrl
          ? 'PHOTO'
          : 'VIDEO');
      if (sermonKindFilter !== 'ALL' && resolvedKind !== sermonKindFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.speaker.toLowerCase().includes(q) ||
        s.series.toLowerCase().includes(q) ||
        s.scripture.toLowerCase().includes(q) ||
        resolvedKind.toLowerCase().includes(q)
      );
    });
    // Pin Live / Priority items to the top
    return [...list].sort((a, b) => {
      const scoreA = (a.priority ? 4 : 0) + (a.isLiveStream ? 2 : 0) + (a.featured ? 1 : 0);
      const scoreB = (b.priority ? 4 : 0) + (b.isLiveStream ? 2 : 0) + (b.featured ? 1 : 0);
      return scoreB - scoreA;
    });
  }, [sermons, sermonSearch, sermonKindFilter]);

  const filteredMedia = useMemo(() => {
    const q = mediaSearch.trim().toLowerCase();
    return mediaItems.filter(item => {
      if (mediaFilter !== 'ALL' && item.category !== mediaFilter) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [mediaItems, mediaFilter, mediaSearch]);

  const filteredBlogs = useMemo(() => {
    const q = blogSearch.trim().toLowerCase();
    if (!q) return blogs;
    return blogs.filter(
      b =>
        b.title.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q)
    );
  }, [blogs, blogSearch]);

  const filteredArticles = useMemo(() => {
    const q = articleSearch.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      a =>
        a.title.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.author.toLowerCase().includes(q)
    );
  }, [articles, articleSearch]);

  const givingTotal = useMemo(
    () =>
      transactions
        .filter(t => t.type === TransactionType.INCOME)
        .reduce((acc, t) => acc + (Number(t.amount) || 0), 0),
    [transactions]
  );

  // Sync tab selection up if needed
  const handleSelectTab = (tab: PortalStudioTabType) => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  // Action buttons + Universal 3-Dot Page Options Menu (shared between Desktop header and Mobile/Tablet Portaled header)
  const renderHeaderActionControls = (compact: boolean) => (
    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
      {!compact && (activeTab === 'WEBSITE' || activeTab === 'DOMAIN') && (
        <button
          type="button"
          onClick={handleCopyLiveUrl}
          className="h-9 px-3.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>Copy Live URL</span>
        </button>
      )}
      {activeTab === 'WEBSITE' && (
        <>
          <button
            type="button"
            onClick={() => setIsNewWebsiteAssistantOpen(true)}
            className={`${
              compact ? 'h-9 px-2.5 sm:px-3.5' : 'h-9 px-3.5'
            } rounded-xl border border-velaza-300 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-900 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer`}
          >
            <Sparkles className="w-3.5 h-3.5 text-velaza-700 dark:text-velaza-200" />
            <span>{compact ? 'New Site' : 'New Website'}</span>
          </button>
          <button
            type="button"
            onClick={() => openWebsiteEditor('BLOCKS', null)}
            className="hidden md:inline-flex h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Open Editor</span>
          </button>
        </>
      )}
      {activeTab === 'MOBILE_APP' && (
        <>
          <button
            type="button"
            onClick={() => setIsAppEditorOpen(true)}
            className={`${
              compact ? 'h-9 px-3' : 'h-9 px-4'
            } rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{compact ? 'App Editor' : 'Open App Editor'}</span>
          </button>
          {!compact && (
            <button
              type="button"
              onClick={() => setFullScreenDevice('MOBILE')}
              className="h-9 px-3.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-800 dark:text-white text-xs font-semibold hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Fullscreen Preview</span>
            </button>
          )}
        </>
      )}
      {activeTab === 'SERMONS' && (
        <button
          type="button"
          onClick={() => {
            setEditingSermon({
              id: '',
              title: '',
              speaker: settings.administratorName || '',
              series: '',
              date: new Date().toISOString().slice(0, 10),
              scripture: '',
              mediaKind: 'VIDEO',
              videoUrl: '',
              youtubeLiveUrl: '',
              isLiveStream: false,
              priority: false,
              duration: '40 min',
              notes: '',
              featured: false,
            });
            setIsSermonModalOpen(true);
          }}
          className="h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Media</span>
        </button>
      )}
      {activeTab === 'MEDIA' && (
        <button
          type="button"
          onClick={() => {
            setNewMediaItem({
              title: '',
              category: 'VIDEO',
              sourceType: 'DIRECT_URL',
              url: '',
            });
            setIsMediaModalOpen(true);
          }}
          className="h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add File</span>
        </button>
      )}
      {activeTab === 'BLOGS' && (
        <button
          type="button"
          onClick={() => {
            setEditingBlog({
              id: '',
              title: '',
              author: settings.administratorName || '',
              category: 'Pastoral Letter',
              publishedAt: new Date().toISOString().slice(0, 10),
              excerpt: '',
              content: '',
              coverImageUrl: '',
              tags: [],
              readTimeMinutes: 3,
              featured: false,
              published: true,
            });
            setBlogTagsInput('');
            setIsBlogModalOpen(true);
          }}
          className="h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Post</span>
        </button>
      )}

      {/* Universal 3-Dot Page Options Menu across every Portal page */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsPageOptionsOpen(prev => !prev)}
          aria-label="Page Options"
          title="Page Options"
          className="h-9 w-9 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors cursor-pointer"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {isPageOptionsOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsPageOptionsOpen(false)}
            />
            <div className="absolute right-0 mt-1.5 w-60 rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl z-50 p-1.5 space-y-0.5 animate-fade-in">
              <div className="px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-velaza-400 dark:text-neutral-500">
                Page Options — {TAB_TITLES[activeTab]}
              </div>

              {(() => {
                const pageKeyMap: Partial<Record<PortalStudioTabType, keyof PortalPageToggles>> = {
                  SERMONS: 'sermons',
                  MEDIA: 'media',
                  BLOGS: 'blogs',
                  BIBLE: 'bible',
                  EVENTS: 'events',
                  PRAYER: 'prayer',
                  GIVING: 'giving',
                };
                const mappedKey = pageKeyMap[activeTab];
                if (!mappedKey) return null;
                const webEnabled = Boolean(
                  (siteConfig.enabledWebsitePages || siteConfig.enabledAppTabs)[mappedKey]
                );
                const appEnabled = Boolean(siteConfig.enabledAppTabs[mappedKey]);
                return (
                  <>
                    <div className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2">
                        {webEnabled ? <Eye className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500" />}
                        <span>Show on Website</span>
                      </span>
                      <StandardToggleSwitch
                        checked={webEnabled}
                        onChange={next => {
                          setSiteConfig(prev => ({
                            ...prev,
                            enabledWebsitePages: {
                              ...(prev.enabledWebsitePages || prev.enabledAppTabs),
                              [mappedKey]: next,
                            },
                          }));
                          showToast(
                            `${TAB_TITLES[activeTab]} ${next ? 'enabled' : 'hidden'} on Website`
                          );
                        }}
                        size="sm"
                        ariaLabel="Show on Website"
                      />
                    </div>
                    <div className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2">
                        <Smartphone className="w-3.5 h-3.5 text-velaza-600 dark:text-neutral-400" />
                        <span>Show in Mobile App</span>
                      </span>
                      <StandardToggleSwitch
                        checked={appEnabled}
                        onChange={next => {
                          setSiteConfig(prev => ({
                            ...prev,
                            enabledAppTabs: {
                              ...prev.enabledAppTabs,
                              [mappedKey]: next,
                            },
                          }));
                          showToast(
                            `${TAB_TITLES[activeTab]} ${next ? 'enabled' : 'hidden'} in Mobile App`
                          );
                        }}
                        size="sm"
                        ariaLabel="Show in Mobile App"
                      />
                    </div>
                    <div className="my-1 border-t border-velaza-100 dark:border-neutral-800" />
                  </>
                );
              })()}

              <button
                type="button"
                onClick={() => {
                  setIsPageOptionsOpen(false);
                  handleCopyLiveUrl();
                }}
                className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                <span>Copy Live Portal URL</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPageOptionsOpen(false);
                  setFullScreenDevice(activeTab === 'MOBILE_APP' ? 'MOBILE' : 'DESKTOP');
                }}
                className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                <span>Open Fullscreen Preview</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPageOptionsOpen(false);
                  setSiteConfig(prev => ({ ...prev, published: !prev.published }));
                  showToast(siteConfig.published ? 'Portal set to Draft mode' : 'Portal published live');
                }}
                className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                  <span>Portal Live Status</span>
                </span>
                <span className={`text-[10px] font-bold ${siteConfig.published ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                  {siteConfig.published ? 'LIVE' : 'DRAFT'}
                </span>
              </button>

              {activeTab === 'WEBSITE' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPageOptionsOpen(false);
                    setIsNewWebsiteAssistantOpen(true);
                  }}
                  className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-velaza-600 dark:text-neutral-400" />
                  <span>Start New Website Setup</span>
                </button>
              )}

              {activeTab !== 'DOMAIN' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPageOptionsOpen(false);
                    handleSelectTab('DOMAIN');
                  }}
                  className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                >
                  <Server className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                  <span>Domain &amp; Page Settings</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );

  // Clean single-line header bar (strictly ONE heading on mobile via App.tsx sticky header + portaled actions)
  return (
    <div className="space-y-4 sm:space-y-5 pb-10">
      {/* Portal compact action controls + 3-dot Page Options menu into App.tsx's single mobile/tablet header */}
      {isMobileHeader && mobileHeaderPortalEl && createPortal(renderHeaderActionControls(true), mobileHeaderPortalEl)}

      {/* Desktop Single-Line Header Bar (hidden on < xl so mobile & tablet strictly show ONE heading) */}
      <div className="hidden xl:flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-velaza-900 dark:text-white">
          {TAB_TITLES[activeTab]}
        </h1>

        {renderHeaderActionControls(false)}
      </div>

      {/* WEBSITE BUILDER — Mobile Full-Screen Live Preview + Desktop Overview Hub */}
      {activeTab === 'WEBSITE' && (
        <>
          {/* MOBILE VIEW: Clean Use Desktop to Edit Banner + Borderless Full-Screen Live Preview */}
          <div className="md:hidden -mx-4 sm:-mx-6 space-y-0">
            <div className="px-4 pb-3">
              <div className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md px-3.5 py-2.5 flex items-center gap-3 shadow-2xs">
                <div className="w-9 h-9 rounded-xl bg-velaza-900/10 dark:bg-white/10 text-velaza-800 dark:text-velaza-100 flex items-center justify-center shrink-0">
                  <Monitor className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-velaza-900 dark:text-white leading-tight">
                    Use Desktop to Edit Website
                  </div>
                  <div className="text-[11px] text-velaza-600 dark:text-neutral-400 leading-snug mt-0.5">
                    Preview live pages here. Open on tablet or desktop for full drag-and-drop editing.
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Page Switcher Strip */}
            <div className="px-4 py-2 border-y border-velaza-200/70 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-md flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {PAGE_LABELS.filter(
                p => (normalizedWebsiteConfig.enabledWebsitePages || normalizedWebsiteConfig.enabledAppTabs)[p.key]
              ).map(p => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setOverviewPreviewPage(p.key)}
                  className={`px-3 min-h-[36px] rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    overviewPreviewPage === p.key
                      ? 'bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 shadow-xs'
                      : 'text-velaza-600 dark:text-neutral-400 hover:bg-velaza-100/70 dark:hover:bg-neutral-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Borderless Full-Screen Live Site Canvas */}
            <div className="w-full min-h-[75dvh] bg-white dark:bg-neutral-950 overflow-x-hidden">
              <WebsiteCanvasRenderer
                siteConfig={normalizedWebsiteConfig}
                churchName={settings.churchName}
                churchLogo={settings.logoUrl}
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
                votd={dailyVotd}
                activePage={overviewPreviewPage}
                onSelectPage={setOverviewPreviewPage}
                viewport="MOBILE"
                editable={false}
                onQuickGive={handleQuickGive}
                onQuickPray={handleQuickPray}
              />
            </div>
          </div>

          {/* TABLET & DESKTOP VIEW: Full-Width Clean Website Simulator + Desktop / Tablet / Mobile */}
          <div className="hidden md:block">
            <div className="rounded-2xl overflow-hidden shadow-sm border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900">
              {/* Browser Simulator Chrome */}
              <div className="px-4 py-3 border-b border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/90 dark:bg-neutral-950/70 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <div className="px-3 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 text-[11px] font-mono text-velaza-600 dark:text-neutral-300 truncate max-w-[320px]">
                    https://{siteConfig.customDomain || `${siteConfig.subdomain || 'church'}.sanctuary.site`}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-velaza-200/60 dark:bg-neutral-800">
                    <button
                      type="button"
                      onClick={() => setOverviewPreviewDevice('DESKTOP')}
                      className={`h-8 px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                        overviewPreviewDevice === 'DESKTOP'
                          ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                          : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-neutral-200'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOverviewPreviewDevice('TABLET')}
                      className={`h-8 px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                        overviewPreviewDevice === 'TABLET'
                          ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                          : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-neutral-200'
                      }`}
                    >
                      <Tablet className="w-3.5 h-3.5" />
                      <span>Tablet</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOverviewPreviewDevice('MOBILE')}
                      className={`h-8 px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                        overviewPreviewDevice === 'MOBILE'
                          ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                          : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-neutral-200'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Mobile</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Large Interactive Live Site Simulator */}
              <div className="bg-velaza-100/70 dark:bg-neutral-950 p-4 sm:p-6 flex justify-center">
                <div
                  className={`${
                    overviewPreviewDevice === 'MOBILE'
                      ? 'w-[390px] max-w-full rounded-[32px] border-[6px] border-neutral-900 dark:border-neutral-700 shadow-2xl'
                      : overviewPreviewDevice === 'TABLET'
                      ? 'w-[780px] max-w-full rounded-[24px] border-[5px] border-neutral-800 dark:border-neutral-700 shadow-xl'
                      : 'w-full rounded-xl border border-velaza-200/80 dark:border-neutral-800 shadow-sm'
                  } h-[720px] overflow-y-auto bg-white transition-all duration-300`}
                >
                  <WebsiteCanvasRenderer
                    siteConfig={normalizedWebsiteConfig}
                    churchName={settings.churchName}
                    churchLogo={settings.logoUrl}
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
                    votd={dailyVotd}
                    activePage={overviewPreviewPage}
                    onSelectPage={setOverviewPreviewPage}
                    viewport={overviewPreviewDevice}
                    editable={false}
                    onQuickGive={handleQuickGive}
                    onQuickPray={handleQuickPray}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Full-Screen Visual Editor Studio (Opens Only When Clicking Open Editor) */}
          {isWebsiteEditorOpen && (
            <WebsiteEditorStudio
              siteConfig={siteConfig}
              onSaveConfig={next => setSiteConfig(next)}
              onExit={() => setIsWebsiteEditorOpen(false)}
              onCopyLiveUrl={handleCopyLiveUrl}
              churchName={settings.churchName}
              churchLogo={settings.logoUrl}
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
              votd={dailyVotd}
              onQuickGive={handleQuickGive}
              onQuickPray={handleQuickPray}
              initialLeftTab={editorLaunchTab}
              initialTarget={editorLaunchTarget}
              initialPage={overviewPreviewPage}
            />
          )}
        </>
      )}

      {/* APP BUILDER (ChMeetings-Inspired Launch Hub + Responsive Mobile/Tablet/Desktop Simulator) */}
      {activeTab === 'MOBILE_APP' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            <div className="lg:col-span-6 space-y-4 min-w-0">
              {/* Primary Full-Screen Mobile App Studio Launcher */}
              <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 space-y-4 shadow-2xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-bold text-velaza-900 dark:text-white">
                      Member Mobile App Studio
                    </div>
                    <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                      Organize app screens, align cards Left / Center / Right, manage tabs, and schedule push alerts across phone and tablet.
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-velaza-100 flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAppEditorOpen(true)}
                  className="w-full min-h-[44px] rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                  <span>Open Full-Screen App Editor</span>
                </button>

                {/* Compact Style Pack Picker (5 Built-In Style Packs) */}
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    Visual Style Pack
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MOBILE_APP_STYLE_PACKS.map(pack => {
                      const active = (siteConfig.appStylePack || 'LIQUID_GLASS') === pack.id;
                      return (
                        <button
                          key={pack.id}
                          type="button"
                          onClick={() =>
                            setSiteConfig(prev => ({
                              ...prev,
                              appStylePack: pack.id,
                              ...pack.defaults,
                            }))
                          }
                          title={pack.tagline}
                          className={`px-2.5 py-1.5 rounded-xl border text-left transition-all inline-flex items-center gap-2 cursor-pointer ${
                            active
                              ? 'border-velaza-800 dark:border-velaza-200 bg-velaza-50 dark:bg-neutral-800 ring-1 ring-velaza-800/20 dark:ring-velaza-200/20'
                              : 'border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-400 dark:hover:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950/50'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-md shrink-0 border border-black/10 flex items-center justify-center"
                            style={{ background: pack.previewBg }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: pack.previewAccent }}
                            />
                          </span>
                          <span className="text-[11px] font-bold text-velaza-900 dark:text-white whitespace-nowrap">
                            {pack.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Quick Inline Controls for Fast Edits Without Leaving Tab */}
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-velaza-100/80 dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800">
                {(['BLOCKS', 'TABS', 'STYLE', 'PUSH'] as const).map(pane => (
                  <button
                    key={pane}
                    type="button"
                    onClick={() => setAppBuilderPane(pane)}
                    className={`min-h-[38px] rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                      appBuilderPane === pane
                        ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-sm'
                        : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-neutral-200'
                    }`}
                  >
                    {pane === 'BLOCKS'
                      ? 'Blocks'
                      : pane === 'TABS'
                        ? 'Tabs'
                        : pane === 'STYLE'
                          ? 'Dock'
                          : 'Alerts'}
                  </button>
                ))}
              </div>

              {appBuilderPane === 'BLOCKS' && renderBlockManager('APP')}

              {appBuilderPane === 'TABS' && (
                <AppTabsOrderAndGatingPanel
                  siteConfig={siteConfig}
                  setSiteConfig={setSiteConfig}
                />
              )}

              {appBuilderPane === 'STYLE' && (
                <AppStyleAndDockPanel
                  siteConfig={siteConfig}
                  setSiteConfig={setSiteConfig}
                />
              )}

              {appBuilderPane === 'PUSH' && (
                <PushSchedulerAndApprovalsPanel
                  siteConfig={siteConfig}
                  setSiteConfig={setSiteConfig}
                  onApproveMemberEdit={handleApproveMemberEdit}
                  showToast={showToast}
                />
              )}
            </div>

            <div className="lg:col-span-6 flex flex-col items-center gap-3 min-w-0 lg:sticky lg:top-6">
              <div className="w-full flex justify-center">
                <PortalLivePreview
                  siteConfig={siteConfig}
                  churchName={settings.churchName}
                  churchLogo={settings.logoUrl}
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
                  onSelectMobileTab={setActiveMobileTab}
                  votd={dailyVotd}
                  onQuickGive={handleQuickGive}
                  onQuickPray={handleQuickPray}
                  onSubmitProfileEditRequest={handleSubmitProfileEditRequest}
                  onToggleFullScreen={() => setFullScreenDevice('MOBILE')}
                />
              </div>
            </div>
          </div>

          {isAppEditorOpen &&
            createPortal(
              <MobileAppEditorStudio
                isOpen={isAppEditorOpen}
                onClose={() => setIsAppEditorOpen(false)}
                siteConfig={siteConfig}
                setSiteConfig={setSiteConfig}
                churchName={settings.churchName}
                churchLogo={settings.logoUrl}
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
                votd={dailyVotd}
                activeMobileTab={activeMobileTab}
                onSelectMobileTab={setActiveMobileTab}
                onQuickGive={handleQuickGive}
                onQuickPray={handleQuickPray}
                onSubmitProfileEditRequest={handleSubmitProfileEditRequest}
                onApproveMemberEdit={handleApproveMemberEdit}
                showToast={showToast}
              />,
              document.body
            )}
        </>
      )}

      {/* MEDIA TAB (Audio, Video, Photos, Images, YouTube Live & Priority Pinning) */}
      {activeTab === 'SERMONS' && (
        <div className="space-y-4">
          {/* Format Filter Chips + Icon-Triggered Expandable Search + Live Now Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
              {([
                { id: 'ALL', label: 'All Media' },
                { id: 'VIDEO', label: 'Video' },
                { id: 'LIVESTREAM', label: 'Live' },
                { id: 'AUDIO', label: 'Audio' },
                { id: 'PHOTO', label: 'Photos' },
                { id: 'INSTAGRAM', label: 'Instagram' },
              ] as const).map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSermonKindFilter(f.id)}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                    sermonKindFilter === f.id
                      ? 'bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 border-transparent shadow-xs'
                      : 'border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              {isSermonSearchOpen || sermonSearch ? (
                <div className="relative w-56 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    autoFocus
                    value={sermonSearch}
                    onChange={e => setSermonSearch(e.target.value)}
                    placeholder="Search media, speakers, series..."
                    className="w-full h-9 pl-8 pr-8 rounded-xl border border-velaza-200/90 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700 dark:focus:border-neutral-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSermonSearch('');
                      setIsSermonSearchOpen(false);
                    }}
                    aria-label="Close media search"
                    className="w-6 h-6 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-400 hover:text-velaza-700 dark:hover:text-neutral-200 flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsSermonSearchOpen(true)}
                  title="Search Media"
                  aria-label="Search Media"
                  className="h-9 w-9 rounded-xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}

              <div className="inline-flex items-center gap-2.5 px-3 h-9 rounded-xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-velaza-800 dark:text-neutral-200 shrink-0">
                <Radio className={`w-3.5 h-3.5 ${siteConfig.isLiveNow ? 'text-rose-500' : 'text-velaza-400 dark:text-neutral-500'}`} />
                <span>Live Now</span>
                <StandardToggleSwitch
                  checked={Boolean(siteConfig.isLiveNow)}
                  onChange={checked => setSiteConfig(prev => ({ ...prev, isLiveNow: checked }))}
                  size="sm"
                  ariaLabel="Toggle Live Now"
                />
              </div>
            </div>
          </div>

          {/* Quick YouTube Link & Mark as Live / Priority Bar */}
          <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5 flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5 shadow-2xs">
            <div className="flex items-center gap-2 shrink-0 text-xs font-bold text-velaza-900 dark:text-white">
              <div className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <Radio className="w-3.5 h-3.5" />
              </div>
              <span>Quick YouTube / Live Link</span>
            </div>
            <input
              value={quickYoutubeUrl}
              onChange={e => setQuickYoutubeUrl(e.target.value)}
              placeholder="Paste YouTube video or YouTube Live URL..."
              className="flex-1 h-10 lg:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700 dark:focus:border-neutral-500"
            />
            <input
              value={quickYoutubeTitle}
              onChange={e => setQuickYoutubeTitle(e.target.value)}
              placeholder="Title (optional)"
              className="lg:w-48 h-10 lg:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700 dark:focus:border-neutral-500"
            />
            <div className="inline-flex items-center justify-between sm:justify-start gap-2 px-3 h-10 lg:h-9 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-950 text-[11px] font-bold text-velaza-800 dark:text-neutral-200 shrink-0">
              <span>Live &amp; Priority</span>
              <StandardToggleSwitch
                checked={quickYoutubeLivePriority}
                onChange={setQuickYoutubeLivePriority}
                size="sm"
                ariaLabel="Mark Live and Pin Priority"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const url = quickYoutubeUrl.trim();
                if (!url) {
                  showToast('Paste a YouTube URL first');
                  return;
                }
                const nextItem: PortalSermon = {
                  id: `media-yt-${Date.now()}`,
                  title:
                    quickYoutubeTitle.trim() ||
                    (quickYoutubeLivePriority ? 'Sunday Live Worship Stream' : 'Featured YouTube Message'),
                  speaker: settings.administratorName || settings.churchName || 'Church Team',
                  series: quickYoutubeLivePriority ? 'Live Broadcast' : 'Media',
                  date: new Date().toISOString().slice(0, 10),
                  scripture: '',
                  mediaKind: quickYoutubeLivePriority ? 'LIVESTREAM' : 'VIDEO',
                  videoUrl: url,
                  youtubeLiveUrl: quickYoutubeLivePriority ? url : undefined,
                  isLiveStream: quickYoutubeLivePriority,
                  priority: quickYoutubeLivePriority,
                  featured: quickYoutubeLivePriority,
                };
                setSermons(prev => [nextItem, ...prev]);
                if (quickYoutubeLivePriority) {
                  setSiteConfig(prev => ({ ...prev, isLiveNow: true, livestreamUrl: url }));
                }
                setQuickYoutubeUrl('');
                setQuickYoutubeTitle('');
                showToast(
                  quickYoutubeLivePriority
                    ? 'YouTube Live added and pinned as priority'
                    : 'YouTube video added to Media'
                );
              }}
              className="h-10 lg:h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-bold shrink-0 cursor-pointer transition-colors"
            >
              Add Link
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSermons.map(sermon => {
              const kind =
                sermon.mediaKind ||
                (sermon.isLiveStream
                  ? 'LIVESTREAM'
                  : sermon.instagramUrl
                  ? 'INSTAGRAM'
                  : sermon.audioUrl
                  ? 'AUDIO'
                  : sermon.photoUrl
                  ? 'PHOTO'
                  : 'VIDEO');
              const embedUrl = extractYouTubeEmbedUrl(
                (kind === 'LIVESTREAM' || sermon.isLiveStream) && sermon.youtubeLiveUrl
                  ? sermon.youtubeLiveUrl
                  : sermon.videoUrl
              );
              return (
                <div
                  key={sermon.id}
                  className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden flex flex-col shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className="aspect-video bg-neutral-900 relative overflow-hidden">
                    {kind === 'PHOTO' && sermon.photoUrl ? (
                      <img
                        src={sermon.photoUrl}
                        alt={sermon.title}
                        className="w-full h-full object-cover"
                      />
                    ) : kind === 'AUDIO' ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-br from-velaza-800 to-neutral-950 text-white">
                        <Headphones className="w-7 h-7 text-velaza-200" />
                        {sermon.audioUrl ? (
                          <audio controls src={sermon.audioUrl} className="w-full h-8" />
                        ) : (
                          <span className="text-[11px] text-velaza-200">Audio Podcast Message</span>
                        )}
                      </div>
                    ) : kind === 'INSTAGRAM' ? (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-br from-fuchsia-600 via-rose-500 to-amber-500 text-white text-center">
                        <Share2 className="w-6 h-6" />
                        <span className="text-xs font-bold">Instagram Reel / Post</span>
                        {sermon.instagramUrl && (
                          <a
                            href={sermon.instagramUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] underline opacity-90 truncate max-w-full"
                          >
                            Open on Instagram
                          </a>
                        )}
                      </div>
                    ) : embedUrl ? (
                      <iframe
                        src={embedUrl}
                        title={sermon.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-velaza-400">
                        <Video className="w-8 h-8" />
                      </div>
                    )}
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/65 text-white text-[9px] font-bold uppercase tracking-wider">
                      {kind}
                    </span>
                    {(sermon.isLiveStream || kind === 'LIVESTREAM') && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                        <Radio className="w-3 h-3" /> Live
                      </span>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-velaza-500 dark:text-neutral-400">
                        <span className="truncate">{sermon.series || 'Media'}</span>
                        <span className="tabular-nums shrink-0">{formatAppDate(sermon.date, settings.dateFormat)}</span>
                      </div>
                      <h3 className="text-sm font-bold text-velaza-900 dark:text-white mt-1">
                        {sermon.title}
                      </h3>
                      <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                        {sermon.speaker} {sermon.scripture ? `• ${sermon.scripture}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-velaza-100 dark:border-neutral-800">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setSermons(prev =>
                              prev.map(s =>
                                s.id === sermon.id ? { ...s, priority: !s.priority } : s
                              )
                            )
                          }
                          className={`min-h-[32px] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            sermon.priority ? 'text-rose-600 dark:text-rose-400' : 'text-velaza-400 hover:text-velaza-700 dark:hover:text-neutral-200'
                          }`}
                          title="Pin as Priority at top of Media"
                        >
                          <Pin className={`w-3.5 h-3.5 ${sermon.priority ? 'fill-rose-500' : ''}`} />
                          <span>{sermon.priority ? 'Priority' : 'Pin'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSermons(prev =>
                              prev.map(s =>
                                s.id === sermon.id ? { ...s, featured: !s.featured } : s
                              )
                            )
                          }
                          className={`min-h-[32px] text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                            sermon.featured ? 'text-amber-600 dark:text-amber-400' : 'text-velaza-400 hover:text-velaza-600 dark:hover:text-neutral-200'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${sermon.featured ? 'fill-amber-500' : ''}`} />
                          <span>Featured</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSermon(sermon);
                            setIsSermonModalOpen(true);
                          }}
                          className="h-8 w-8 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-600 dark:text-neutral-300 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              title: `Delete "${sermon.title}"?`,
                              onConfirm: () => {
                                setSermons(prev => prev.filter(s => s.id !== sermon.id));
                                showToast('Media item deleted');
                              },
                            })
                          }
                          className="h-8 w-8 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DRIVE TAB (Real Google Drive Sign-In + Folder Browser + Drive Files) */}
      {activeTab === 'MEDIA' && (
        <div className="space-y-5">
          {/* Cloud Drive Connection & Browser */}
          <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 flex items-center justify-center shrink-0">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-velaza-900 dark:text-white">Drive &amp; Cloud Sync</div>
                  {driveConnected && driveEmail && (
                    <div className="text-xs text-emerald-600 dark:text-emerald-400">{driveEmail}</div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!driveConnected ? (
                  <button
                    type="button"
                    disabled={driveLoading}
                    onClick={handleSignInDrive}
                    className="h-10 px-4 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-300 dark:border-neutral-700 shadow-2xs hover:bg-velaza-50 dark:hover:bg-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white inline-flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    <span>{driveLoading ? 'Connecting...' : 'Sign in with Google'}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const cur = driveBreadcrumbs[driveBreadcrumbs.length - 1];
                        fetchDriveFolder(cur?.id, driveSearch);
                      }}
                      className="h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${driveLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnectDrive}
                      className="h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Disconnect</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {driveError && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                {driveError}
              </div>
            )}

            {driveConnected && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-xs flex-wrap">
                    {driveBreadcrumbs.map((crumb, idx) => (
                      <React.Fragment key={`${crumb.id}-${idx}`}>
                        {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-velaza-400" />}
                        <button
                          type="button"
                          onClick={() => setDriveBreadcrumbs(prev => prev.slice(0, idx + 1))}
                          className={`px-2 py-1 rounded-lg font-semibold cursor-pointer ${
                            idx === driveBreadcrumbs.length - 1
                              ? 'bg-velaza-100 dark:bg-neutral-800 text-velaza-900 dark:text-white'
                              : 'text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-neutral-200'
                          }`}
                        >
                          {crumb.name}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={driveSearch}
                      onChange={e => setDriveSearch(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          const cur = driveBreadcrumbs[driveBreadcrumbs.length - 1];
                          fetchDriveFolder(cur?.id, driveSearch);
                        }
                      }}
                      placeholder="Search cloud drive..."
                      className="w-full h-9 pl-8 pr-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                    />
                  </div>
                </div>

                {driveLoading ? (
                  <div className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">Loading cloud folders...</div>
                ) : driveItems.length === 0 ? (
                  <div className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">No files in this folder.</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                    {driveItems.map(item => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-2 hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (item.isFolder) {
                              setDriveBreadcrumbs(prev => [...prev, { id: item.id, name: item.name }]);
                            }
                          }}
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          {item.isFolder ? (
                            <FolderOpen className="w-4 h-4 text-amber-500 shrink-0" />
                          ) : (
                            <File className="w-4 h-4 text-velaza-400 dark:text-neutral-500 shrink-0" />
                          )}
                          <span className="text-xs font-medium text-velaza-800 dark:text-neutral-200 truncate">
                            {item.name}
                          </span>
                        </button>
                        {item.isFolder ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleLinkDriveFolder(
                                item.id,
                                item.name,
                                item.webViewLink || `https://drive.google.com/drive/folders/${item.id}`
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 text-[10px] font-bold shrink-0 cursor-pointer"
                          >
                            Link
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const category: PortalMediaItem['category'] = item.mimeType.startsWith('video/')
                                ? 'VIDEO'
                                : item.mimeType.startsWith('audio/')
                                ? 'AUDIO'
                                : item.mimeType.startsWith('image/')
                                ? 'PHOTO_GALLERY'
                                : 'DOCUMENT';
                              const next: PortalMediaItem = {
                                id: `media-drv-${Date.now()}`,
                                title: item.name,
                                category,
                                sourceType: 'GOOGLE_DRIVE',
                                url: item.webViewLink || `https://drive.google.com/file/d/${item.id}/view`,
                                thumbnailUrl: item.thumbnailLink,
                                dateAdded: new Date().toISOString().slice(0, 10),
                              };
                              setMediaItems(prev => [next, ...prev]);
                              showToast('Added to Drive');
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 text-[10px] font-semibold text-velaza-700 dark:text-neutral-200 shrink-0 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Manual Folder Link Fallback + Linked Folders */}
            <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={manualDriveName}
                  onChange={e => setManualDriveName(e.target.value)}
                  placeholder="Folder label"
                  className="h-10 sm:h-9 w-full sm:w-44 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                />
                <input
                  value={manualDriveUrl}
                  onChange={e => setManualDriveUrl(e.target.value)}
                  placeholder="Paste cloud folder link"
                  className="flex-1 h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    const folderId = extractDriveFolderIdFromUrl(manualDriveUrl);
                    if (!folderId) {
                      showToast('Enter a valid Drive folder URL');
                      return;
                    }
                    handleLinkDriveFolder(
                      folderId,
                      manualDriveName.trim() || 'Drive Folder',
                      manualDriveUrl.trim()
                    );
                    setManualDriveName('');
                    setManualDriveUrl('');
                  }}
                  className="h-10 sm:h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold shrink-0 cursor-pointer transition-colors"
                >
                  Link Folder
                </button>
              </div>

              {(siteConfig.linkedDriveFolders || []).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {(siteConfig.linkedDriveFolders || []).map(folder => (
                    <div
                      key={folder.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-950 text-xs"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
                      <a
                        href={folder.folderUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-velaza-800 dark:text-neutral-200 hover:underline inline-flex items-center gap-1"
                      >
                        {folder.name}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          setSiteConfig(prev => ({
                            ...prev,
                            linkedDriveFolders: (prev.linkedDriveFolders || []).filter(
                              f => f.id !== folder.id
                            ),
                          }))
                        }
                        className="text-velaza-400 hover:text-rose-500 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Drive Files Library */}
          <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="text-sm font-bold text-velaza-900 dark:text-white">
                Drive Files (<span className="tabular-nums">{filteredMedia.length}</span>)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isMediaSearchOpen || mediaSearch ? (
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      autoFocus
                      value={mediaSearch}
                      onChange={e => setMediaSearch(e.target.value)}
                      placeholder="Search Drive files..."
                      className="w-full h-9 pl-8 pr-8 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setMediaSearch('');
                        setIsMediaSearchOpen(false);
                      }}
                      aria-label="Close file search"
                      className="w-6 h-6 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-400 hover:text-velaza-700 flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsMediaSearchOpen(true)}
                    title="Search Drive Files"
                    aria-label="Search Drive Files"
                    className="h-9 w-9 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                )}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                  {(['ALL', 'VIDEO', 'AUDIO', 'PHOTO_GALLERY', 'DOCUMENT'] as const).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setMediaFilter(cat)}
                      className={`h-9 px-3 rounded-xl text-[11px] font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                        mediaFilter === cat
                          ? 'bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 border-transparent'
                          : 'border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {cat === 'ALL'
                        ? 'All'
                        : cat === 'PHOTO_GALLERY'
                        ? 'Photos'
                        : cat.charAt(0) + cat.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredMedia.map(item => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/30 dark:bg-neutral-950/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-velaza-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                      {item.category.replace('_', ' ')} • {formatAppDate(item.dateAdded, settings.dateFormat)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="h-8 w-8 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-600 dark:text-neutral-300 inline-flex items-center justify-center"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          title: `Delete "${item.title}"?`,
                          onConfirm: () => {
                            setMediaItems(prev => prev.filter(m => m.id !== item.id));
                            showToast('File removed');
                          },
                        })
                      }
                      className="h-8 w-8 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BLOGS TAB */}
      {activeTab === 'BLOGS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2.5">
            <div className="text-xs font-semibold text-velaza-500 dark:text-neutral-400 tabular-nums">
              {filteredBlogs.length} {filteredBlogs.length === 1 ? 'post' : 'posts'}
            </div>
            {isBlogSearchOpen || blogSearch ? (
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  autoFocus
                  value={blogSearch}
                  onChange={e => setBlogSearch(e.target.value)}
                  placeholder="Search blog posts..."
                  className="w-full h-9 pl-8 pr-8 rounded-xl border border-velaza-200/90 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    setBlogSearch('');
                    setIsBlogSearchOpen(false);
                  }}
                  aria-label="Close blog search"
                  className="w-6 h-6 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-400 hover:text-velaza-700 flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsBlogSearchOpen(true)}
                title="Search Blog Posts"
                aria-label="Search Blog Posts"
                className="h-9 w-9 rounded-xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBlogs.map(post => {
              const menuOpen = openBlogMenuId === post.id;
              return (
                <div
                  key={post.id}
                  onClick={() => {
                    setEditingBlog(post);
                    setBlogTagsInput((post.tags || []).join(', '));
                    setIsBlogModalOpen(true);
                  }}
                  className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-visible flex flex-col shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  {post.coverImageUrl && (
                    <img
                      src={post.coverImageUrl}
                      alt={post.title}
                      className="w-full h-36 object-cover rounded-t-2xl"
                    />
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-velaza-500 dark:text-neutral-400">
                        <span className="truncate font-semibold">{post.category}</span>
                        <div
                          className="flex items-center gap-1.5 shrink-0"
                          onClick={e => e.stopPropagation()}
                        >
                          <span
                            className={
                              post.published
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-amber-600 dark:text-amber-400 font-semibold'
                            }
                          >
                            {post.published ? 'Published' : 'Draft'}
                          </span>
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setOpenBlogMenuId(menuOpen ? null : post.id)}
                              aria-label="Blog post options"
                              className="w-7 h-7 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500 dark:text-neutral-400 flex items-center justify-center cursor-pointer"
                            >
                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>
                            {menuOpen && (
                              <>
                                <div
                                  className="fixed inset-0 z-30"
                                  onClick={() => setOpenBlogMenuId(null)}
                                />
                                <div className="absolute right-0 mt-1 w-44 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl z-40 p-1 space-y-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenBlogMenuId(null);
                                      setEditingBlog(post);
                                      setBlogTagsInput((post.tags || []).join(', '));
                                      setIsBlogModalOpen(true);
                                    }}
                                    className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Edit Post</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenBlogMenuId(null);
                                      setBlogs(prev =>
                                        prev.map(b =>
                                          b.id === post.id ? { ...b, published: !b.published } : b
                                        )
                                      );
                                      showToast(post.published ? 'Moved to Draft' : 'Post published');
                                    }}
                                    className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                                  >
                                    {post.published ? (
                                      <EyeOff className="w-3.5 h-3.5" />
                                    ) : (
                                      <Eye className="w-3.5 h-3.5" />
                                    )}
                                    <span>{post.published ? 'Unpublish' : 'Publish Now'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenBlogMenuId(null);
                                      setConfirmDelete({
                                        title: `Delete "${post.title}"?`,
                                        onConfirm: () => {
                                          setBlogs(prev => prev.filter(b => b.id !== post.id));
                                          showToast('Post deleted');
                                        },
                                      });
                                    }}
                                    className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete Post</span>
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <h3 className="text-sm font-bold text-velaza-900 dark:text-white mt-1.5">
                        {post.title}
                      </h3>
                      <p className="text-xs text-velaza-600 dark:text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 text-[11px] text-velaza-400 dark:text-neutral-500 tabular-nums">
                      <span className="truncate">
                        {post.author} • {formatAppDate(post.publishedAt, settings.dateFormat)}
                      </span>
                      {post.readTimeMinutes && (
                        <span className="shrink-0">{post.readTimeMinutes} min</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BIBLE TAB (Dual-Translation Automatic Daily Verse + Primary & Secondary Translations) */}
      {activeTab === 'BIBLE' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                Automatic Daily Verse
              </span>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {dailyVotd.language} • {dailyVotd.version}
                {dailyVotd.secondaryLanguage && dailyVotd.secondaryVersion
                  ? `  +  ${dailyVotd.secondaryLanguage} • ${dailyVotd.secondaryVersion}`
                  : ''}
              </span>
            </div>

            {dailyVotd.secondaryText ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 space-y-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    {dailyVotd.language} ({dailyVotd.version})
                  </div>
                  <blockquote className="text-base sm:text-lg font-serif text-velaza-900 dark:text-white leading-relaxed">
                    “{dailyVotd.text}”
                  </blockquote>
                </div>
                <div className="p-4 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 space-y-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    {dailyVotd.secondaryLanguage} ({dailyVotd.secondaryVersion})
                  </div>
                  <blockquote className="text-base sm:text-lg font-serif text-velaza-900 dark:text-white leading-relaxed">
                    “{dailyVotd.secondaryText}”
                  </blockquote>
                </div>
              </div>
            ) : (
              <blockquote className="text-lg sm:text-xl font-serif text-velaza-900 dark:text-white leading-relaxed">
                “{dailyVotd.text}”
              </blockquote>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="text-sm font-semibold text-velaza-700 dark:text-neutral-300">
                — {dailyVotd.reference}
              </div>
              <span className="text-[11px] text-velaza-500 dark:text-neutral-400">
                Synced live to Website &amp; Member App
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="text-sm font-bold text-velaza-900 dark:text-white">
              Bible Translations
            </div>

            {/* Primary Translation */}
            <div className="space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                Primary Default Translation
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-velaza-600 dark:text-neutral-400 mb-1">
                    Language
                  </label>
                  <CustomSelect
                    value={effectiveBibleLang}
                    onChange={lang => {
                      const versions =
                        APP_BIBLE_LANGUAGE_VERSIONS[lang] || APP_BIBLE_LANGUAGE_VERSIONS.English;
                      onUpdateSettings({
                        ...settings,
                        defaultBiblePrimaryLang: lang,
                        bibleLanguage: lang,
                        defaultBibleVersionCode: versions[0].code,
                        bibleVersion: versions[0].code,
                      });
                      showToast(`Primary Bible set to ${lang} (${versions[0].code})`);
                    }}
                    options={Object.keys(APP_BIBLE_LANGUAGE_VERSIONS).map(lang => ({
                      value: lang,
                      label: lang,
                    }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-velaza-600 dark:text-neutral-400 mb-1">
                    Version
                  </label>
                  <CustomSelect
                    value={effectiveBibleVersion}
                    onChange={ver => {
                      onUpdateSettings({
                        ...settings,
                        defaultBibleVersionCode: ver,
                        bibleVersion: ver,
                      });
                      showToast(`Primary Bible version set to ${ver}`);
                    }}
                    options={(
                      APP_BIBLE_LANGUAGE_VERSIONS[effectiveBibleLang] ||
                      APP_BIBLE_LANGUAGE_VERSIONS.English
                    ).map(v => ({ value: v.code, label: v.label }))}
                  />
                </div>
              </div>
            </div>

            {/* Dual Translation Toggle + Secondary Language / Version */}
            <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-velaza-900 dark:text-white">
                    Dual Translation Mode
                  </div>
                  <div className="text-[11px] text-velaza-500 dark:text-neutral-400">
                    Side-by-side on desktop, stacked on mobile
                  </div>
                </div>
                <StandardToggleSwitch
                  checked={dualTranslationEnabled}
                  onChange={checked => {
                    if (checked) {
                      const defaultSecLang = effectiveBibleLang === 'Tamil' ? 'English' : 'Tamil';
                      const defaultSecVer =
                        (APP_BIBLE_LANGUAGE_VERSIONS[defaultSecLang] ||
                          APP_BIBLE_LANGUAGE_VERSIONS.English)[0].code;
                      onUpdateSettings({
                        ...settings,
                        secondaryBibleLanguage: defaultSecLang,
                        secondaryBibleVersion: defaultSecVer,
                      });
                      showToast(`Dual translation enabled (${effectiveBibleLang} + ${defaultSecLang})`);
                    } else {
                      onUpdateSettings({
                        ...settings,
                        secondaryBibleLanguage: undefined,
                        secondaryBibleVersion: undefined,
                      });
                      showToast('Dual translation disabled');
                    }
                  }}
                  size="sm"
                  ariaLabel="Enable Dual Translation"
                />
              </div>

              {dualTranslationEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-velaza-600 dark:text-neutral-400 mb-1">
                      Second Language
                    </label>
                    <CustomSelect
                      value={settings.secondaryBibleLanguage || 'Tamil'}
                      onChange={lang => {
                        const versions =
                          APP_BIBLE_LANGUAGE_VERSIONS[lang] || APP_BIBLE_LANGUAGE_VERSIONS.English;
                        onUpdateSettings({
                          ...settings,
                          secondaryBibleLanguage: lang,
                          secondaryBibleVersion: versions[0].code,
                        });
                        showToast(`Second translation set to ${lang}`);
                      }}
                      options={Object.keys(APP_BIBLE_LANGUAGE_VERSIONS).map(lang => ({
                        value: lang,
                        label: lang,
                      }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-velaza-600 dark:text-neutral-400 mb-1">
                      Second Version
                    </label>
                    <CustomSelect
                      value={settings.secondaryBibleVersion || 'TA-OV'}
                      onChange={ver => {
                        onUpdateSettings({
                          ...settings,
                          secondaryBibleVersion: ver,
                        });
                        showToast(`Second Bible version set to ${ver}`);
                      }}
                      options={(
                        APP_BIBLE_LANGUAGE_VERSIONS[settings.secondaryBibleLanguage || 'Tamil'] ||
                        APP_BIBLE_LANGUAGE_VERSIONS.English
                      ).map(v => ({ value: v.code, label: v.label }))}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* EVENTS TAB (Redesigned with Date Tile + StandardToggleSwitch Controls) */}
      {activeTab === 'EVENTS' && (
        <div className="space-y-3">
          {events.filter(e => !e.isArchived).length === 0 ? (
            <div className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-10 text-center text-xs text-velaza-500 dark:text-neutral-400">
              No upcoming events found.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {events
                .filter(e => !e.isArchived)
                .map(ev => {
                  const isFeatured = (siteConfig.featuredEventIds || []).includes(ev.id);
                  const rsvpEnabled = siteConfig.rsvpEnabledOverrides?.[ev.id] ?? true;
                  const evDate = ev.date ? new Date(`${ev.date}T12:00:00`) : null;
                  const monthShort =
                    evDate && !Number.isNaN(evDate.getTime())
                      ? evDate.toLocaleDateString('en-US', { month: 'short' })
                      : 'EVT';
                  const dayNum =
                    evDate && !Number.isNaN(evDate.getTime())
                      ? String(evDate.getDate()).padStart(2, '0')
                      : '--';

                  return (
                    <div
                      key={ev.id}
                      className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs hover:shadow-md transition-all"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-velaza-100/90 dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-700 flex flex-col items-center justify-center shrink-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-400 leading-none">
                            {monthShort}
                          </span>
                          <span className="text-base font-black text-velaza-900 dark:text-white leading-tight tabular-nums">
                            {dayNum}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                            {ev.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-velaza-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                            <span>{formatAppDate(ev.date, settings.dateFormat)}</span>
                            {ev.startTime && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {ev.startTime}
                              </span>
                            )}
                            {ev.location && (
                              <span className="inline-flex items-center gap-1 truncate">
                                <MapPin className="w-3 h-3 shrink-0" />
                                {ev.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-5 sm:gap-6 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-velaza-100 dark:border-neutral-800">
                        <div className="inline-flex items-center gap-2">
                          <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                            Featured
                          </span>
                          <StandardToggleSwitch
                            checked={isFeatured}
                            onChange={checked =>
                              setSiteConfig(prev => {
                                const cur = prev.featuredEventIds || [];
                                return {
                                  ...prev,
                                  featuredEventIds: checked
                                    ? Array.from(new Set([...cur, ev.id]))
                                    : cur.filter(id => id !== ev.id),
                                };
                              })
                            }
                            size="sm"
                            ariaLabel={`Feature ${ev.title}`}
                          />
                        </div>

                        <div className="inline-flex items-center gap-2">
                          <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                            Online RSVP
                          </span>
                          <StandardToggleSwitch
                            checked={rsvpEnabled}
                            onChange={checked =>
                              setSiteConfig(prev => ({
                                ...prev,
                                rsvpEnabledOverrides: {
                                  ...(prev.rsvpEnabledOverrides || {}),
                                  [ev.id]: checked,
                                },
                              }))
                            }
                            size="sm"
                            ariaLabel={`Enable RSVP for ${ev.title}`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* PRAYER WALL TAB (Redesigned with Status Filter Tabs + StandardToggleSwitch) */}
      {activeTab === 'PRAYER' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-3 shadow-xs lg:sticky lg:top-6">
            <div className="flex items-center gap-2 text-sm font-bold text-velaza-900 dark:text-white">
              <Heart className="w-4 h-4 text-velaza-700 dark:text-brand-400" />
              <span>Post Prayer Request</span>
            </div>
            <input
              value={newPrayerName}
              onChange={e => setNewPrayerName(e.target.value)}
              placeholder="Requester name"
              className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
            />
            <input
              value={newPrayerTitle}
              onChange={e => setNewPrayerTitle(e.target.value)}
              placeholder="Request title"
              className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
            />
            <textarea
              rows={4}
              value={newPrayerDetails}
              onChange={e => setNewPrayerDetails(e.target.value)}
              placeholder="Share prayer request details..."
              className="w-full p-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
            />
            <button
              type="button"
              onClick={() => {
                if (!newPrayerTitle.trim()) return;
                handleQuickPray(
                  newPrayerName.trim() || 'Church Member',
                  newPrayerTitle.trim(),
                  newPrayerDetails.trim()
                );
                setNewPrayerName('');
                setNewPrayerTitle('');
                setNewPrayerDetails('');
              }}
              className="w-full h-10 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Publish Request</span>
            </button>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {/* Filter Tabs */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-velaza-100/80 dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800">
              {([
                { id: 'ALL', label: 'All', count: prayerRequests.length },
                {
                  id: 'ACTIVE',
                  label: 'Active',
                  count: prayerRequests.filter(r => r.status !== 'ANSWERED').length,
                },
                {
                  id: 'ANSWERED',
                  label: 'Answered',
                  count: prayerRequests.filter(r => r.status === 'ANSWERED').length,
                },
              ] as const).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPrayerStatusFilter(tab.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    prayerStatusFilter === tab.id
                      ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-xs'
                      : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[10px] opacity-70 tabular-nums">({tab.count})</span>
                </button>
              ))}
            </div>

            {(() => {
              const visiblePrayers = prayerRequests.filter(req => {
                if (prayerStatusFilter === 'ACTIVE') return req.status !== 'ANSWERED';
                if (prayerStatusFilter === 'ANSWERED') return req.status === 'ANSWERED';
                return true;
              });
              if (visiblePrayers.length === 0) {
                return (
                  <div className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-10 text-center text-xs text-velaza-500 dark:text-neutral-400">
                    No {prayerStatusFilter === 'ALL' ? '' : `${prayerStatusFilter.toLowerCase()} `}prayer requests yet.
                  </div>
                );
              }
              return visiblePrayers.map(req => {
                const answered = req.status === 'ANSWERED';
                return (
                  <div
                    key={req.id}
                    className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3.5 shadow-xs hover:shadow-md transition-all"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="text-sm font-bold text-velaza-900 dark:text-white">
                          {req.title || 'Prayer Request'}
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            answered
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-velaza-500 dark:text-neutral-400'
                          }`}
                        >
                          {answered ? 'Answered' : 'Praying'}
                        </span>
                      </div>
                      <div className="text-xs text-velaza-600 dark:text-neutral-300 leading-relaxed">
                        {req.requestText || ''}
                      </div>
                      <div className="text-[11px] text-velaza-400 dark:text-neutral-500 pt-1 tabular-nums">
                        {req.requesterName} • {formatAppDate(req.createdAt, settings.dateFormat)}
                      </div>
                    </div>
                    {onUpdatePrayerRequest && (
                      <div className="inline-flex items-center gap-2 shrink-0 self-start pt-1">
                        <span className="text-xs font-semibold text-velaza-600 dark:text-neutral-300">
                          Answered
                        </span>
                        <StandardToggleSwitch
                          checked={answered}
                          onChange={checked =>
                            onUpdatePrayerRequest({
                              ...req,
                              status: checked ? 'ANSWERED' : 'ACTIVE',
                            })
                          }
                          size="sm"
                          ariaLabel={`Mark "${req.title}" answered`}
                        />
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* ONLINE GIVING TAB */}
      {activeTab === 'GIVING' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-2xs">
            <div className="text-xs font-semibold text-velaza-500 dark:text-neutral-400">Total Giving Recorded</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-1">
              {currencySymbol}
              {givingTotal.toLocaleString()}
            </div>
          </div>
          <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-2xs">
            <div className="text-xs font-semibold text-velaza-500 dark:text-neutral-400">Active Funds</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-1">{funds.length}</div>
          </div>
          <div className="rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 flex items-center justify-between shadow-2xs">
            <div>
              <div className="text-xs font-semibold text-velaza-500 dark:text-neutral-400">Portal Giving Status</div>
              <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">Active on Website &amp; App</div>
            </div>
            <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
          </div>
          <div className="md:col-span-3 rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-2.5 shadow-2xs">
            <div className="text-sm font-bold text-velaza-900 dark:text-white">Connected Funds</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {funds.map(f => (
                <div
                  key={f.id}
                  className="p-3.5 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-950/40 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">{f.name}</span>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">Enabled</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DOMAIN & SSL TAB */}
      {activeTab === 'DOMAIN' && (
        <div className="max-w-2xl rounded-2xl border border-velaza-200/90 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                SSL Certificate Active
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">HTTPS</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-velaza-500 dark:text-neutral-400 mb-1">Live Website URL</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                readOnly
                value={getLiveWebsiteUrl()}
                className="flex-1 h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs font-mono text-velaza-700 dark:text-neutral-200"
              />
              <button
                type="button"
                onClick={handleCopyLiveUrl}
                className="h-10 sm:h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-velaza-500 dark:text-neutral-400 mb-1">Subdomain</label>
              <input
                value={siteConfig.subdomain}
                onChange={e => setSiteConfig(prev => ({ ...prev, subdomain: e.target.value }))}
                className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-velaza-500 dark:text-neutral-400 mb-1">Custom Domain</label>
              <input
                value={siteConfig.customDomain}
                onChange={e => setSiteConfig(prev => ({ ...prev, customDomain: e.target.value }))}
                placeholder="www.yourchurch.org"
                className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
              />
            </div>
          </div>
        </div>
      )}

      {/* MEDIA ITEM MODAL (Sidebar-safe on desktop, Light & Dark Velaza tokens) */}
      {isSermonModalOpen && editingSermon &&
        createPortal(
          <div className="fixed inset-0 xl:left-72 z-[90] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-5 space-y-3 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-velaza-900 dark:text-white">
                  {editingSermon.id ? 'Edit Media Item' : 'Add Media'}
                </h2>
                <button type="button" onClick={() => setIsSermonModalOpen(false)} className="cursor-pointer p-1 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800">
                  <X className="w-4 h-4 text-velaza-500 dark:text-neutral-400" />
                </button>
              </div>
              <input
                value={editingSermon.title}
                onChange={e => setEditingSermon({ ...editingSermon, title: e.target.value })}
                placeholder="Media / message title"
                className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  value={editingSermon.speaker}
                  onChange={e => setEditingSermon({ ...editingSermon, speaker: e.target.value })}
                  placeholder="Speaker"
                  className="h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                />
                <input
                  value={editingSermon.series}
                  onChange={e => setEditingSermon({ ...editingSermon, series: e.target.value })}
                  placeholder="Series"
                  className="h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <CustomDatePicker
                  value={editingSermon.date}
                  onChange={date => setEditingSermon({ ...editingSermon, date })}
                />
                <input
                  value={editingSermon.scripture}
                  onChange={e => setEditingSermon({ ...editingSermon, scripture: e.target.value })}
                  placeholder="Scripture (e.g. John 3:16)"
                  className="h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Media Format
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                  {([
                    { id: 'VIDEO', label: 'Video' },
                    { id: 'LIVESTREAM', label: 'Live' },
                    { id: 'INSTAGRAM', label: 'Instagram' },
                    { id: 'AUDIO', label: 'Audio' },
                    { id: 'PHOTO', label: 'Photo' },
                  ] as const).map(fmt => {
                    const active =
                      (editingSermon.mediaKind || (editingSermon.isLiveStream ? 'LIVESTREAM' : 'VIDEO')) ===
                      fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() =>
                          setEditingSermon({
                            ...editingSermon,
                            mediaKind: fmt.id,
                            isLiveStream: fmt.id === 'LIVESTREAM',
                          })
                        }
                        className={`h-8 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 border-transparent'
                            : 'border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              {((editingSermon.mediaKind || 'VIDEO') === 'VIDEO' ||
                editingSermon.mediaKind === 'LIVESTREAM') && (
                <input
                  value={editingSermon.videoUrl || ''}
                  onChange={e => setEditingSermon({ ...editingSermon, videoUrl: e.target.value })}
                  placeholder="YouTube / Vimeo Video URL"
                  className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                />
              )}
              {(editingSermon.mediaKind === 'LIVESTREAM' || editingSermon.isLiveStream) && (
                <input
                  value={editingSermon.youtubeLiveUrl || ''}
                  onChange={e =>
                    setEditingSermon({
                      ...editingSermon,
                      youtubeLiveUrl: e.target.value,
                      isLiveStream: true,
                    })
                  }
                  placeholder="YouTube Live Stream URL"
                  className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                />
              )}
              {editingSermon.mediaKind === 'INSTAGRAM' && (
                <input
                  value={editingSermon.instagramUrl || ''}
                  onChange={e => setEditingSermon({ ...editingSermon, instagramUrl: e.target.value })}
                  placeholder="Instagram Reel or Post URL (https://instagram.com/reel/...)"
                  className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                />
              )}
              {editingSermon.mediaKind === 'AUDIO' && (
                <input
                  value={editingSermon.audioUrl || ''}
                  onChange={e => setEditingSermon({ ...editingSermon, audioUrl: e.target.value })}
                  placeholder="Direct MP3 / Podcast Audio URL"
                  className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                />
              )}
              {editingSermon.mediaKind === 'PHOTO' && (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      value={editingSermon.photoUrl || ''}
                      onChange={e => setEditingSermon({ ...editingSermon, photoUrl: e.target.value })}
                      placeholder="Photo / Graphic Image URL"
                      className="flex-1 h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                    />
                    <label className="h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-velaza-700 dark:text-neutral-200 inline-flex items-center gap-1 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async e => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const dataUrl = await readImageAsDataUrl(file);
                          setEditingSermon({ ...editingSermon, photoUrl: dataUrl });
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-velaza-700 dark:text-neutral-300">
                  <span>Live Badge</span>
                  <StandardToggleSwitch
                    checked={Boolean(editingSermon.isLiveStream)}
                    onChange={checked =>
                      setEditingSermon({
                        ...editingSermon,
                        isLiveStream: checked,
                        mediaKind: checked ? 'LIVESTREAM' : editingSermon.mediaKind || 'VIDEO',
                      })
                    }
                    size="sm"
                    ariaLabel="Toggle Live Badge"
                  />
                </div>
                <div className="inline-flex items-center gap-2 text-xs font-medium text-velaza-700 dark:text-neutral-300">
                  <span>Pin as Priority</span>
                  <StandardToggleSwitch
                    checked={Boolean(editingSermon.priority)}
                    onChange={checked =>
                      setEditingSermon({
                        ...editingSermon,
                        priority: checked,
                      })
                    }
                    size="sm"
                    ariaLabel="Toggle Pin as Priority"
                  />
                </div>
                <input
                  value={editingSermon.duration || ''}
                  onChange={e => setEditingSermon({ ...editingSermon, duration: e.target.value })}
                  placeholder="Duration (e.g. 42 min)"
                  className="flex-1 min-w-[140px] h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                />
              </div>
              <textarea
                rows={4}
                value={editingSermon.notes || ''}
                onChange={e => setEditingSermon({ ...editingSermon, notes: e.target.value })}
                placeholder="Description or notes"
                className="w-full p-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSermonModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-700 dark:text-neutral-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!editingSermon.title.trim()) return;
                    if (editingSermon.id) {
                      setSermons(prev =>
                        prev.map(s => (s.id === editingSermon.id ? editingSermon : s))
                      );
                    } else {
                      setSermons(prev => [
                        { ...editingSermon, id: `sermon-${Date.now()}` },
                        ...prev,
                      ]);
                    }
                    setIsSermonModalOpen(false);
                    showToast('Saved to Media');
                  }}
                  className="h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold cursor-pointer"
                >
                  Save Media
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* DRIVE FILE MODAL */}
      {isMediaModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-5 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-velaza-900 dark:text-white">Add File to Drive</h2>
                <button type="button" onClick={() => setIsMediaModalOpen(false)} className="cursor-pointer p-1 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800">
                  <X className="w-4 h-4 text-velaza-500 dark:text-neutral-400" />
                </button>
              </div>
              <input
                value={newMediaItem.title || ''}
                onChange={e => setNewMediaItem(prev => ({ ...prev, title: e.target.value }))}
                placeholder="File title"
                className="w-full h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
              />
              <CustomSelect
                value={newMediaItem.category || 'VIDEO'}
                onChange={val =>
                  setNewMediaItem(prev => ({
                    ...prev,
                    category: val as PortalMediaItem['category'],
                  }))
                }
                options={[
                  { value: 'VIDEO', label: 'Video' },
                  { value: 'AUDIO', label: 'Audio' },
                  { value: 'PHOTO_GALLERY', label: 'Photo' },
                  { value: 'LIVESTREAM', label: 'Livestream' },
                  { value: 'DOCUMENT', label: 'Document' },
                ]}
              />
              <div className="flex gap-2">
                <input
                  value={newMediaItem.url || ''}
                  onChange={e => setNewMediaItem(prev => ({ ...prev, url: e.target.value }))}
                  placeholder="File or Media URL"
                  className="flex-1 h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
                />
                <label className="h-10 sm:h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-medium text-velaza-700 dark:text-neutral-200 inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    className="hidden"
                    onChange={async e => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const dataUrl = await readImageAsDataUrl(f);
                      setNewMediaItem(prev => ({
                        ...prev,
                        title: prev.title || f.name,
                        sourceType: 'LOCAL_UPLOAD',
                        url: dataUrl,
                      }));
                    }}
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsMediaModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-700 dark:text-neutral-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!newMediaItem.title?.trim() || !newMediaItem.url?.trim()) return;
                    setMediaItems(prev => [
                      {
                        id: `media-${Date.now()}`,
                        title: newMediaItem.title!.trim(),
                        category: (newMediaItem.category || 'VIDEO') as PortalMediaItem['category'],
                        sourceType: newMediaItem.sourceType || 'DIRECT_URL',
                        url: newMediaItem.url!.trim(),
                        dateAdded: new Date().toISOString().slice(0, 10),
                      },
                      ...prev,
                    ]);
                    setIsMediaModalOpen(false);
                    showToast('Added to Drive');
                  }}
                  className="h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-semibold cursor-pointer"
                >
                  Save File
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* FULL-SCREEN WORKSPACE BLOG EDITOR — Keeps left sidebar & mobile menu accessible */}
      {isBlogModalOpen && editingBlog &&
        createPortal(
          <div className="fixed inset-x-0 bottom-0 top-14 xl:top-0 xl:left-72 z-[45] bg-[var(--app-bg)] dark:bg-neutral-950 flex flex-col overflow-hidden">
            {/* Sticky Top Bar */}
            <div className="px-4 sm:px-6 h-14 bg-white dark:bg-neutral-900 border-b border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsBlogModalOpen(false)}
                  className="h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Back to Blogs</span>
                </button>
                <h2 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white truncate">
                  {editingBlog.id ? 'Edit Blog Post' : 'New Blog Post'}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!editingBlog.title.trim()) {
                      showToast('Add a post title first');
                      return;
                    }
                    const words = editingBlog.content.trim().split(/\s+/).filter(Boolean).length;
                    const finalPost: PortalBlogPost = {
                      ...editingBlog,
                      id: editingBlog.id || `blog-${Date.now()}`,
                      tags: blogTagsInput
                        .split(',')
                        .map(t => t.trim())
                        .filter(Boolean),
                      readTimeMinutes: Math.max(1, Math.ceil(words / 200)),
                    };
                    setBlogs(prev =>
                      editingBlog.id
                        ? prev.map(b => (b.id === finalPost.id ? finalPost : b))
                        : [finalPost, ...prev]
                    );
                    setIsBlogModalOpen(false);
                    showToast('Blog post saved');
                  }}
                  className="h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Post</span>
                </button>
              </div>
            </div>

            {/* Full-Screen 2-Column Writing Workspace */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Main Writing Canvas */}
                <div className="lg:col-span-8 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 sm:p-6 space-y-4 shadow-xs">
                  {editingBlog.coverImageUrl && (
                    <img
                      src={editingBlog.coverImageUrl}
                      alt={editingBlog.title || 'Cover preview'}
                      className="w-full h-52 object-cover rounded-xl border border-velaza-200/60 dark:border-neutral-800"
                    />
                  )}
                  <input
                    value={editingBlog.title}
                    onChange={e => setEditingBlog({ ...editingBlog, title: e.target.value })}
                    placeholder="Enter your post headline..."
                    className="w-full text-xl sm:text-2xl font-bold bg-transparent text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-600 outline-none border-b border-velaza-100 dark:border-neutral-800 pb-3"
                  />
                  <input
                    value={editingBlog.excerpt}
                    onChange={e => setEditingBlog({ ...editingBlog, excerpt: e.target.value })}
                    placeholder="Short summary or subtitle shown on cards..."
                    className="w-full h-10 px-3.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                  />
                  <textarea
                    rows={16}
                    value={editingBlog.content}
                    onChange={e => setEditingBlog({ ...editingBlog, content: e.target.value })}
                    placeholder="Write your devotional, pastoral letter, or church story..."
                    className="w-full p-4 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/30 dark:bg-neutral-950 text-sm leading-relaxed text-velaza-900 dark:text-white outline-none focus:border-velaza-700 resize-y min-h-[320px]"
                  />
                </div>

                {/* Right Sidebar: Publishing & Metadata */}
                <div className="lg:col-span-4 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-4 shadow-xs">
                  <div className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    Post Settings
                  </div>

                  <div className="space-y-2.5 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-velaza-800 dark:text-neutral-200">
                        Published
                      </span>
                      <StandardToggleSwitch
                        checked={editingBlog.published}
                        onChange={checked => setEditingBlog({ ...editingBlog, published: checked })}
                        size="sm"
                        ariaLabel="Toggle Published"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-velaza-800 dark:text-neutral-200">
                        Featured Post
                      </span>
                      <StandardToggleSwitch
                        checked={Boolean(editingBlog.featured)}
                        onChange={checked => setEditingBlog({ ...editingBlog, featured: checked })}
                        size="sm"
                        ariaLabel="Toggle Featured Post"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
                        Category
                      </label>
                      <input
                        value={editingBlog.category}
                        onChange={e => setEditingBlog({ ...editingBlog, category: e.target.value })}
                        placeholder="Pastoral Letter"
                        className="w-full h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
                        Author
                      </label>
                      <input
                        value={editingBlog.author}
                        onChange={e => setEditingBlog({ ...editingBlog, author: e.target.value })}
                        placeholder="Author name"
                        className="w-full h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
                        Publish Date
                      </label>
                      <CustomDatePicker
                        value={editingBlog.publishedAt}
                        onChange={publishedAt => setEditingBlog({ ...editingBlog, publishedAt })}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
                        Cover Image
                      </label>
                      <div className="flex gap-2">
                        <input
                          value={editingBlog.coverImageUrl || ''}
                          onChange={e =>
                            setEditingBlog({ ...editingBlog, coverImageUrl: e.target.value })
                          }
                          placeholder="Cover image URL"
                          className="flex-1 h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                        />
                        <label className="h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-medium text-velaza-700 dark:text-neutral-200 inline-flex items-center gap-1 cursor-pointer hover:bg-velaza-50 dark:hover:bg-neutral-800 shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async e => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await readImageAsDataUrl(f);
                              setEditingBlog({ ...editingBlog, coverImageUrl: url });
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
                        Tags (comma separated)
                      </label>
                      <input
                        value={blogTagsInput}
                        onChange={e => setBlogTagsInput(e.target.value)}
                        placeholder="Renewal, Prayer, Community"
                        className="w-full h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ARTICLE MODAL */}
      {isArticleModalOpen && editingArticle &&
        createPortal(
          <div className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 p-5 space-y-3 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingArticle.id ? 'Edit Article' : 'New Article'}
                </h2>
                <button type="button" onClick={() => setIsArticleModalOpen(false)}>
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>
              <input
                value={editingArticle.title}
                onChange={e => setEditingArticle({ ...editingArticle, title: e.target.value })}
                placeholder="Article title"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={editingArticle.category}
                  onChange={e => setEditingArticle({ ...editingArticle, category: e.target.value })}
                  placeholder="Category"
                  className="h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
                />
                <input
                  value={editingArticle.author}
                  onChange={e => setEditingArticle({ ...editingArticle, author: e.target.value })}
                  placeholder="Author"
                  className="h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
                />
                <CustomDatePicker
                  value={editingArticle.publishedAt}
                  onChange={publishedAt => setEditingArticle({ ...editingArticle, publishedAt })}
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={editingArticle.coverImageUrl || ''}
                  onChange={e =>
                    setEditingArticle({ ...editingArticle, coverImageUrl: e.target.value })
                  }
                  placeholder="Cover image URL"
                  className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
                />
                <label className="h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async e => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await readImageAsDataUrl(f);
                      setEditingArticle({ ...editingArticle, coverImageUrl: url });
                    }}
                  />
                </label>
              </div>
              <input
                value={editingArticle.summary}
                onChange={e => setEditingArticle({ ...editingArticle, summary: e.target.value })}
                placeholder="Summary"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
              <textarea
                rows={6}
                value={editingArticle.body}
                onChange={e => setEditingArticle({ ...editingArticle, body: e.target.value })}
                placeholder="Article body..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-950 text-xs text-slate-900 dark:text-white"
              />
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={editingArticle.published}
                    onChange={e =>
                      setEditingArticle({ ...editingArticle, published: e.target.checked })
                    }
                  />
                  <span>Published</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(editingArticle.featured)}
                    onChange={e =>
                      setEditingArticle({ ...editingArticle, featured: e.target.checked })
                    }
                  />
                  <span>Featured</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsArticleModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!editingArticle.title.trim()) return;
                    const finalArt: PortalArticle = {
                      ...editingArticle,
                      id: editingArticle.id || `article-${Date.now()}`,
                    };
                    setArticles(prev =>
                      editingArticle.id
                        ? prev.map(a => (a.id === finalArt.id ? finalArt : a))
                        : [finalArt, ...prev]
                    );
                    setIsArticleModalOpen(false);
                    showToast('Article saved');
                  }}
                  className="h-9 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                >
                  Save Article
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* FULLSCREEN PREVIEW MODAL */}
      {fullScreenDevice &&
        createPortal(
          <div className="fixed inset-0 z-[130] bg-slate-950/90 backdrop-blur-sm flex flex-col">
            <div className="h-14 px-5 border-b border-white/10 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {fullScreenDevice === 'DESKTOP' ? (
                  <>
                    <Globe className="w-4 h-4" />
                    <span>Live Church Website</span>
                  </>
                ) : (
                  <>
                    <Smartphone className="w-4 h-4" />
                    <span>Live Member App</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                {fullScreenDevice !== 'DESKTOP' && (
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
                )}
                {fullScreenDevice === 'DESKTOP' && (
                  <button
                    type="button"
                    onClick={handleCopyLiveUrl}
                    className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Live Website URL</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFullScreenDevice(null)}
                  className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto flex justify-center p-0 sm:p-6">
              <div
                className={
                  fullScreenDevice === 'DESKTOP'
                    ? 'w-full max-w-6xl'
                    : 'w-full sm:w-auto h-full sm:h-auto flex justify-center'
                }
              >
                <PortalLivePreview
                  siteConfig={siteConfig}
                  churchName={settings.churchName}
                  churchLogo={settings.logoUrl}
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
                  onSelectMobileTab={setActiveMobileTab}
                  votd={dailyVotd}
                  onQuickGive={handleQuickGive}
                  onQuickPray={handleQuickPray}
                  onSubmitProfileEditRequest={handleSubmitProfileEditRequest}
                  isFullScreen={true}
                  onToggleFullScreen={() => setFullScreenDevice(null)}
                  onCopyLiveUrl={handleCopyLiveUrl}
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* CONFIRM DELETE MODAL */}
      {confirmDelete &&
        createPortal(
          <div className="fixed inset-0 z-[140] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-2xl">
              <div className="text-sm font-bold text-velaza-900 dark:text-white">
                {confirmDelete.title}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="h-9 px-4 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-700 dark:text-neutral-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const fn = confirmDelete.onConfirm;
                    setConfirmDelete(null);
                    fn();
                  }}
                  className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* NEW WEBSITE CONVERSATIONAL GUIDED ASSISTANT */}
      <NewWebsiteAssistantModal
        open={isNewWebsiteAssistantOpen}
        churchName={settings.churchName}
        churchAddress={siteConfig.locationAddress}
        churchLogoUrl={settings.logoUrl}
        currentConfig={normalizedWebsiteConfig}
        onClose={() => setIsNewWebsiteAssistantOpen(false)}
        onComplete={(newConfig, updatedName) => {
          setSiteConfig(newConfig);
          if (updatedName && updatedName !== settings.churchName) {
            onUpdateSettings({ ...settings, churchName: updatedName });
          }
          setIsNewWebsiteAssistantOpen(false);
          showToast('New website created! Opening editor...');
          openWebsiteEditor('BLOCKS', null);
        }}
      />

      {/* TOAST */}
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-5 right-5 z-[150] px-4 py-2.5 rounded-xl bg-velaza-900 dark:bg-velaza-100 text-white dark:text-velaza-900 text-xs font-semibold shadow-lg">
          {toastMsg}
        </div>
      )}
    </div>
  );
};
