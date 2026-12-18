import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Upload,
  Check,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Globe,
  Palette,
  LayoutTemplate,
  Video,
  BookOpen,
  Calendar,
  Heart,
  FileText,
  Mail,
  DollarSign,
  Home,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import {
  PortalFooterConfig,
  PortalHeaderConfig,
  PortalSiteConfig,
  PortalWebsiteSection,
} from '../types';
import {
  CHURCH_STOCK_PHOTOS,
  DEFAULT_FOOTER_CONFIG,
  DEFAULT_HEADER_CONFIG,
  DEFAULT_THEME_TOKENS,
} from '../utils/websiteBuilderTemplates';

interface NewWebsiteAssistantModalProps {
  open: boolean;
  churchName: string;
  churchAddress: string;
  churchLogoUrl?: string;
  currentConfig: PortalSiteConfig;
  onClose: () => void;
  onComplete: (newConfig: PortalSiteConfig, updatedChurchName?: string) => void;
}

interface PaletteSuggestion {
  id: string;
  name: string;
  tone: string;
  primary: string;
  accent: string;
  surface: string;
  ink: string;
  muted: string;
}

const DEFAULT_TONE_PALETTES: PaletteSuggestion[] = [
  {
    id: 'warm_editorial',
    name: 'Warm Sanctuary',
    tone: 'Editorial & Inviting',
    primary: '#0f4c45',
    accent: '#c27832',
    surface: '#faf8f5',
    ink: '#16211e',
    muted: '#ede7dd',
  },
  {
    id: 'crisp_modern',
    name: 'Crisp Light Studio',
    tone: 'Clean & Contemporary',
    primary: '#1d4ed8',
    accent: '#0ea5e9',
    surface: '#ffffff',
    ink: '#0f172a',
    muted: '#f1f5f9',
  },
  {
    id: 'botanical_grace',
    name: 'Olive & Linen',
    tone: 'Calm & Organic',
    primary: '#3f5e46',
    accent: '#b4824f',
    surface: '#f7f7f2',
    ink: '#1f2922',
    muted: '#e7eadf',
  },
  {
    id: 'harbor_slate',
    name: 'Harbor Indigo',
    tone: 'Bold & Structured',
    primary: '#312e81',
    accent: '#d97706',
    surface: '#f8fafc',
    ink: '#111827',
    muted: '#e2e8f0',
  },
];

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map(x => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const parse = (h: string) => {
    const clean = h.replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(r1 * (1 - w) + r2 * w, g1 * (1 - w) + g2 * w, b1 * (1 - w) + b2 * w);
}

function buildPalettesFromLogoColors(primaryHex: string, secondaryHex: string): PaletteSuggestion[] {
  const deepPrimary = mixHex(primaryHex, '#0f172a', 0.28);
  const softSurface = mixHex(primaryHex, '#ffffff', 0.94);
  const warmSurface = mixHex(secondaryHex, '#fffcf7', 0.92);
  const subtleMuted = mixHex(primaryHex, '#f1f5f9', 0.85);
  return [
    {
      id: 'logo_crisp',
      name: 'Logo Crisp Light',
      tone: 'Bright & Airy',
      primary: primaryHex,
      accent: secondaryHex,
      surface: '#ffffff',
      ink: '#0f172a',
      muted: subtleMuted,
    },
    {
      id: 'logo_editorial',
      name: 'Logo Warm Editorial',
      tone: 'Soft & Welcoming',
      primary: deepPrimary,
      accent: secondaryHex,
      surface: warmSurface,
      ink: '#1c1917',
      muted: mixHex(secondaryHex, '#f5f5f4', 0.84),
    },
    {
      id: 'logo_tinted',
      name: 'Logo Soft Tinted',
      tone: 'Cohesive Brand Wash',
      primary: primaryHex,
      accent: mixHex(secondaryHex, '#b45309', 0.25),
      surface: softSurface,
      ink: '#111827',
      muted: mixHex(primaryHex, '#e2e8f0', 0.78),
    },
    {
      id: 'logo_bold',
      name: 'Logo Bold Accent',
      tone: 'High Contrast Focus',
      primary: secondaryHex,
      accent: primaryHex,
      surface: '#fafafa',
      ink: '#18181b',
      muted: '#f4f4f5',
    },
  ];
}

function extractLogoColors(dataUrl: string): Promise<[string, string]> {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const size = 48;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(['#0f4c45', '#c27832']);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const buckets = new Map<string, { r: number; g: number; b: number; count: number; sat: number }>();

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 140) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Skip near-white and near-black background pixels
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const lum = (max + min) / 2;
          if (lum > 238 || lum < 20) continue;
          const sat = max === 0 ? 0 : (max - min) / max;
          const key = `${Math.round(r / 32)}-${Math.round(g / 32)}-${Math.round(b / 32)}`;
          const existing = buckets.get(key);
          if (existing) {
            existing.r += r;
            existing.g += g;
            existing.b += b;
            existing.count += 1;
            existing.sat = Math.max(existing.sat, sat);
          } else {
            buckets.set(key, { r, g, b, count: 1, sat });
          }
        }

        const sorted = Array.from(buckets.values()).sort(
          (a, b) => b.count * (0.4 + b.sat) - a.count * (0.4 + a.sat)
        );
        if (sorted.length === 0) {
          resolve(['#0f4c45', '#c27832']);
          return;
        }
        const first = sorted[0];
        const primary = rgbToHex(first.r / first.count, first.g / first.count, first.b / first.count);
        const second =
          sorted.find(c => {
            const dr = c.r / c.count - first.r / first.count;
            const dg = c.g / c.count - first.g / first.count;
            const db = c.b / c.count - first.b / first.count;
            return Math.sqrt(dr * dr + dg * dg + db * db) > 65;
          }) || sorted[Math.min(1, sorted.length - 1)];
        const secondary =
          second === first
            ? mixHex(primary, '#d97706', 0.55)
            : rgbToHex(second.r / second.count, second.g / second.count, second.b / second.count);
        resolve([primary, secondary]);
      } catch {
        resolve(['#0f4c45', '#c27832']);
      }
    };
    img.onerror = () => resolve(['#0f4c45', '#c27832']);
    img.src = dataUrl;
  });
}

const HERO_STYLES: Array<{
  id: NonNullable<PortalWebsiteSection['config']>['heroLayout'];
  label: string;
  desc: string;
}> = [
  { id: 'FULL_CINEMA', label: 'Full Cinema', desc: 'Edge-to-edge welcome photo with crisp centered headline' },
  { id: 'SPLIT_RIGHT', label: 'Split Editorial', desc: 'Clean welcome copy on the left, sanctuary photo on the right' },
  { id: 'GLASS_CARD', label: 'Frosted Card', desc: 'Translucent glass panel centered over a warm church backdrop' },
  { id: 'MINIMAL_TYPE', label: 'Minimal Light', desc: 'Bright typographic hero with generous whitespace' },
  { id: 'MOSAIC_GRID', label: 'Photo Mosaic', desc: 'Editorial intro paired with a 4-photo community collage' },
];

const PLAY_STYLES: Array<{
  id: NonNullable<PortalWebsiteSection['config']>['sermonsLayout'];
  label: string;
  desc: string;
}> = [
  { id: 'CINEMA_FEATURE', label: 'Featured Player', desc: 'Large latest message player with quick archive below' },
  { id: 'THREE_UP_GRID', label: '3-Column Grid', desc: 'Clean media cards for videos, audio, and live streams' },
  { id: 'SPLIT_PLAYER', label: 'Split Highlight', desc: 'Media player paired with series details and notes' },
  { id: 'SERIES_LIST', label: 'Series List', desc: 'Structured episode list with speaker and scripture info' },
];

const HEADER_STYLES: Array<{
  id: PortalHeaderConfig['template'];
  label: string;
  desc: string;
}> = [
  { id: 'STANDARD', label: 'Classic Left Logo', desc: 'Logo left, links center-right, CTA button on far right' },
  { id: 'CENTERED', label: 'Centered Brand', desc: 'Navigation split gracefully around your centered logo' },
  { id: 'FLOATING', label: 'Floating Capsule', desc: 'Rounded floating bar with subtle elevation' },
  { id: 'TWO_ROW_BOLD', label: 'Two-Row Utility', desc: 'Service times strip above a clean main navigation bar' },
];

const FOOTER_STYLES: Array<{
  id: PortalFooterConfig['template'];
  label: string;
  desc: string;
}> = [
  { id: 'MULTI_COLUMN', label: 'Multi-Column', desc: 'Church info, quick links, contact details, and socials' },
  { id: 'DIAGONAL_SPLIT', label: 'Diagonal Split', desc: 'Modern two-tone angled footer with bold contrast' },
  { id: 'ROUNDED_CARD', label: 'Rounded Floating Box', desc: 'Elevated rounded card framed neatly above the bottom edge' },
  { id: 'CENTERED', label: 'Minimal Centered', desc: 'Simple centered church crest, links, and copyright' },
];

export const NewWebsiteAssistantModal: React.FC<NewWebsiteAssistantModalProps> = ({
  open,
  churchName,
  churchAddress,
  churchLogoUrl,
  currentConfig,
  onClose,
  onComplete,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [step, setStep] = useState<number>(0);

  // Step 1: Logo & Palette
  const [logoUrl, setLogoUrl] = useState<string>(churchLogoUrl || currentConfig.headerConfig?.customLogoUrl || '');
  const [palettes, setPalettes] = useState<PaletteSuggestion[]>(DEFAULT_TONE_PALETTES);
  const [selectedPaletteId, setSelectedPaletteId] = useState<string>(DEFAULT_TONE_PALETTES[0].id);
  const [extractedFromLogo, setExtractedFromLogo] = useState(false);

  // Step 2: Identity & Address
  const [websiteName, setWebsiteName] = useState<string>(churchName || 'Grace Fellowship Church');
  const [websiteId, setWebsiteId] = useState<string>(
    currentConfig.subdomain ||
      (churchName || 'grace-church')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
  );
  const [customDomain, setCustomDomain] = useState<string>(currentConfig.customDomain || '');
  const [serviceTimes, setServiceTimes] = useState<string>(
    currentConfig.serviceTimes || 'Sundays at 9:00 AM & 11:00 AM'
  );

  // Step 3: Core Pages & Home Sections
  const [selectedPages, setSelectedPages] = useState<Record<string, boolean>>({
    home: true,
    sermons: true,
    bible: true,
    events: true,
    giving: true,
    prayer: true,
    blogs: true,
    contact: true,
  });

  // Step 4: Hero Buttons & Copy Length
  const [buttonCount, setButtonCount] = useState<1 | 2>(2);
  const [primaryBtnLabel, setPrimaryBtnLabel] = useState<string>('Plan a Visit');
  const [secondaryBtnLabel, setSecondaryBtnLabel] = useState<string>('Watch Latest');
  const [copyLength, setCopyLength] = useState<'SHORT' | 'MEDIUM' | 'RICH'>('MEDIUM');

  // Step 5: Style Picker
  const [heroLayout, setHeroLayout] = useState<NonNullable<PortalWebsiteSection['config']>['heroLayout']>('SPLIT_RIGHT');
  const [playLayout, setPlayLayout] = useState<NonNullable<PortalWebsiteSection['config']>['sermonsLayout']>('THREE_UP_GRID');
  const [headerTemplate, setHeaderTemplate] = useState<PortalHeaderConfig['template']>('STANDARD');
  const [footerTemplate, setFooterTemplate] = useState<PortalFooterConfig['template']>('MULTI_COLUMN');

  if (!open) return null;

  const activePalette = palettes.find(p => p.id === selectedPaletteId) || palettes[0];

  const heroCopyByLength: Record<'SHORT' | 'MEDIUM' | 'RICH', { title: string; subtitle: string }> = {
    SHORT: {
      title: `Welcome to ${websiteName || 'Our Church'}`,
      subtitle: 'Love God. Love people. Join us this Sunday.',
    },
    MEDIUM: {
      title: `A Place to Belong at ${websiteName || 'Our Church'}`,
      subtitle: `We are a welcoming community discovering hope, purpose, and authentic fellowship together. Gather with us ${serviceTimes}.`,
    },
    RICH: {
      title: `Finding Hope, Faith & Community at ${websiteName || 'Our Church'}`,
      subtitle: `Whether you are exploring faith for the first time or looking for a church home for your family, there is a seat saved for you. Join us in worship ${serviceTimes}, explore teaching in Play, and connect with groups across our city.`,
    },
  };

  const heroCopy = heroCopyByLength[copyLength];

  const handleLogoUpload = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      setLogoUrl(dataUrl);
      const [primaryHex, secondaryHex] = await extractLogoColors(dataUrl);
      const generated = buildPalettesFromLogoColors(primaryHex, secondaryHex);
      setPalettes(generated);
      setSelectedPaletteId(generated[0].id);
      setExtractedFromLogo(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateWebsite = () => {
    const nowId = Date.now().toString(36);
    const sections: PortalWebsiteSection[] = [];
    let order = 0;

    sections.push({
      id: `sec-hero-${nowId}`,
      type: 'HERO',
      title: heroCopy.title,
      subtitle: heroCopy.subtitle,
      enabled: true,
      order: order++,
      config: {
        heroLayout,
        heightMode: heroLayout === 'FULL_CINEMA' ? '100' : '75',
        buttonLabel: primaryBtnLabel.trim() || 'Plan a Visit',
        url: '#contact',
        secondaryButtonLabel: buttonCount === 2 ? secondaryBtnLabel.trim() || 'Watch Latest' : '',
        secondaryButtonUrl: buttonCount === 2 ? '#sermons' : '',
        backgroundImageUrl:
          heroLayout === 'MINIMAL_TYPE' ? '' : CHURCH_STOCK_PHOTOS.worship,
        imageUrl: CHURCH_STOCK_PHOTOS.sanctuary,
        backgroundColor: activePalette.surface,
        textColor: heroLayout === 'FULL_CINEMA' || heroLayout === 'GLASS_CARD' ? '#ffffff' : activePalette.ink,
        accentColor: activePalette.accent,
        scrollDownButton: heroLayout === 'FULL_CINEMA',
        scrollDownAlign: 'CENTER',
        scrollDownStyle: 'CHEVRON_CIRCLE',
      },
    });

    sections.push({
      id: `sec-times-${nowId}`,
      type: 'SERVICE_TIMES',
      title: 'Join Us This Weekend',
      subtitle: serviceTimes,
      enabled: true,
      order: order++,
      config: {
        backgroundColor: '#ffffff',
        textColor: activePalette.ink,
        accentColor: activePalette.primary,
      },
    });

    if (selectedPages.sermons) {
      sections.push({
        id: `sec-play-${nowId}`,
        type: 'SERMONS',
        title: 'Latest from Play',
        subtitle: 'Watch weekend messages, worship moments, and live streams.',
        enabled: true,
        order: order++,
        config: {
          sermonsLayout: playLayout,
          backgroundColor: activePalette.surface,
          textColor: activePalette.ink,
          accentColor: activePalette.accent,
        },
      });
    }

    if (selectedPages.events) {
      sections.push({
        id: `sec-events-${nowId}`,
        type: 'EVENTS',
        title: 'Upcoming Gatherings',
        subtitle: 'Find community groups, worship nights, and outreach opportunities.',
        enabled: true,
        order: order++,
        config: {
          eventsLayout: 'CLEAN_GRID',
          backgroundColor: '#ffffff',
          textColor: activePalette.ink,
          accentColor: activePalette.primary,
        },
      });
    }

    if (selectedPages.prayer) {
      sections.push({
        id: `sec-prayer-${nowId}`,
        type: 'PRAYER',
        title: 'How Can We Pray for You?',
        subtitle: 'Our pastoral team prays over every request shared with us each week.',
        enabled: true,
        order: order++,
        config: {
          prayerLayout: 'SPLIT_PHOTO',
          splitPhotoUrl: CHURCH_STOCK_PHOTOS.fellowship,
          backgroundColor: activePalette.surface,
          textColor: activePalette.ink,
          accentColor: activePalette.primary,
        },
      });
    }

    if (selectedPages.giving) {
      sections.push({
        id: `sec-giving-${nowId}`,
        type: 'GIVING',
        title: 'Generosity Changes Lives',
        subtitle: 'Partner with our mission to serve families and bless our city.',
        enabled: true,
        order: order++,
        config: {
          backgroundColor: '#ffffff',
          textColor: activePalette.ink,
          accentColor: activePalette.accent,
          donatePresets: [25, 50, 100, 250],
          allowRecurringGift: true,
        },
      });
    }

    if (selectedPages.blogs) {
      sections.push({
        id: `sec-blogs-${nowId}`,
        type: 'BLOGS',
        title: 'Stories & Devotionals',
        subtitle: 'Encouragement, testimonies, and reflections from our church family.',
        enabled: true,
        order: order++,
        config: {
          backgroundColor: activePalette.surface,
          textColor: activePalette.ink,
          accentColor: activePalette.primary,
        },
      });
    }

    if (selectedPages.contact) {
      sections.push({
        id: `sec-contact-${nowId}`,
        type: 'CONTACT',
        title: 'Plan Your Visit',
        subtitle: churchAddress || 'We would love to welcome you in person this Sunday.',
        enabled: true,
        order: order++,
        config: {
          mapAddress: churchAddress,
          backgroundColor: '#ffffff',
          textColor: activePalette.ink,
          accentColor: activePalette.primary,
        },
      });
    }

    const nextConfig: PortalSiteConfig = {
      ...currentConfig,
      heroTitle: heroCopy.title,
      heroSubtitle: heroCopy.subtitle,
      heroCtaText: primaryBtnLabel.trim() || 'Plan a Visit',
      primaryColor: activePalette.primary,
      accentColor: activePalette.accent,
      serviceTimes: serviceTimes.trim() || currentConfig.serviceTimes,
      subdomain: websiteId.trim() || currentConfig.subdomain,
      customDomain: customDomain.trim(),
      enabledWebsitePages: {
        ...(currentConfig.enabledWebsitePages || currentConfig.enabledAppTabs),
        home: true,
        sermons: Boolean(selectedPages.sermons),
        bible: Boolean(selectedPages.bible),
        events: Boolean(selectedPages.events),
        giving: Boolean(selectedPages.giving),
        prayer: Boolean(selectedPages.prayer),
        blogs: Boolean(selectedPages.blogs),
        contact: Boolean(selectedPages.contact),
      },
      themeTokens: {
        ...(currentConfig.themeTokens || DEFAULT_THEME_TOKENS),
        palette: [
          activePalette.primary,
          activePalette.accent,
          activePalette.surface,
          activePalette.ink,
          activePalette.muted,
        ],
      },
      headerConfig: {
        ...(currentConfig.headerConfig || DEFAULT_HEADER_CONFIG),
        template: headerTemplate,
        background: '#ffffff',
        showLogo: true,
        showTitle: true,
        customLogoUrl: logoUrl || currentConfig.headerConfig?.customLogoUrl,
        customTitle: websiteName.trim() || churchName,
        ctaLabel: primaryBtnLabel.trim() || 'Plan a Visit',
        ctaBgColor: activePalette.primary,
        ctaTextColor: '#ffffff',
      },
      footerConfig: {
        ...(currentConfig.footerConfig || DEFAULT_FOOTER_CONFIG),
        template: footerTemplate,
        background: footerTemplate === 'ROUNDED_CARD' ? activePalette.surface : activePalette.ink,
        showLogo: true,
        customLogoUrl: logoUrl || currentConfig.footerConfig?.customLogoUrl,
        aboutTitle: websiteName.trim() || churchName,
        copyrightText: `© ${new Date().getFullYear()} ${websiteName.trim() || churchName}. All rights reserved.`,
      },
      sections,
    };

    onComplete(nextConfig, websiteName.trim() || undefined);
  };

  const STEPS = [
    { id: 0, label: 'Logo & Colors', prompt: 'Start with your church logo or choose a color tone. I will theme your whole site from it.' },
    { id: 1, label: 'Name & Domain', prompt: 'What should we call your website? You can also add a website ID or your own domain.' },
    { id: 2, label: 'Pages & Features', prompt: 'Which pages matter most for your church? Pick what visitors should see first.' },
    { id: 3, label: 'Welcome Hero', prompt: 'How should your opening banner invite visitors? Choose 1 or 2 buttons and copy length.' },
    { id: 4, label: 'Choose Styles', prompt: 'Which visual style feels right for your Hero, Play media, Header, and Footer?' },
  ];

  const currentStepMeta = STEPS[step];

  const PAGE_OPTIONS = [
    { key: 'home', label: 'Home Page', desc: 'Main welcome page', icon: Home, locked: true },
    { key: 'sermons', label: 'Play (Media & Live)', desc: 'Videos, audio, photos & YouTube Live', icon: Video },
    { key: 'bible', label: 'Bible Reader', desc: 'Scripture & reading plans', icon: BookOpen },
    { key: 'events', label: 'Events & Calendar', desc: 'Gatherings & RSVPs', icon: Calendar },
    { key: 'giving', label: 'Online Giving', desc: 'Tithes & offerings', icon: DollarSign },
    { key: 'prayer', label: 'Prayer Wall', desc: 'Confidential prayer requests', icon: Heart },
    { key: 'blogs', label: 'Blogs & Stories', desc: 'Pastoral notes & updates', icon: FileText },
    { key: 'contact', label: 'Visit & Contact', desc: 'Location map & contact form', icon: Mail },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[270] bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      onMouseDown={onClose}
    >
      <div
        onMouseDown={e => e.stopPropagation()}
        className="w-full max-w-6xl h-[90vh] max-h-[820px] rounded-2xl border border-velaza-200 bg-white shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-velaza-200 bg-velaza-50/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-velaza-800 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-velaza-900 tracking-tight truncate">
                New Website Guided Assistant
              </h2>
              <p className="text-[11px] text-velaza-500 truncate">
                Step {step + 1} of {STEPS.length} — {currentStepMeta.label}
              </p>
            </div>
          </div>

          {/* Step progress pills */}
          <div className="hidden md:flex items-center gap-1.5">
            {STEPS.map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  step === s.id
                    ? 'bg-velaza-800 text-white'
                    : s.id < step
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-white border border-velaza-200 text-velaza-600 hover:bg-velaza-50'
                }`}
              >
                {s.id + 1}. {s.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close website assistant"
            className="w-8 h-8 rounded-lg border border-velaza-200 bg-white text-velaza-600 hover:bg-velaza-100 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main 2-Column Workspace: Left Conversational Questions + Right Live Mini Preview */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Conversational Assistant */}
          <div className="lg:col-span-7 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-velaza-200">
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 custom-scrollbar">
              {/* Assistant prompt bubble */}
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-velaza-100 text-velaza-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="rounded-2xl rounded-tl-sm bg-velaza-50 border border-velaza-200/80 px-4 py-3 text-sm text-velaza-800 leading-relaxed font-medium">
                  {currentStepMeta.prompt}
                </div>
              </div>

              {/* STEP 0: Logo & Palette */}
              {step === 0 && (
                <div className="space-y-5 pl-11">
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 mb-2">
                      Church Logo (optional — we extract your brand colors automatically)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) handleLogoUpload(f);
                      }}
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-11 px-4 rounded-xl border-2 border-dashed border-velaza-300 bg-velaza-50/60 hover:bg-velaza-100/70 text-xs font-bold text-velaza-800 inline-flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-velaza-600" />
                        {logoUrl ? 'Change Logo Image' : 'Upload Church Logo'}
                      </button>
                      {logoUrl && (
                        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-velaza-200 bg-white">
                          <img src={logoUrl} alt="Church logo" className="w-8 h-8 rounded-lg object-contain bg-velaza-50" />
                          <div className="text-[11px]">
                            <p className="font-bold text-velaza-900">Logo Ready</p>
                            <p className="text-emerald-600 font-semibold">
                              {extractedFromLogo ? '4 matching themes generated' : 'Using current logo'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setLogoUrl('');
                              setPalettes(DEFAULT_TONE_PALETTES);
                              setSelectedPaletteId(DEFAULT_TONE_PALETTES[0].id);
                              setExtractedFromLogo(false);
                            }}
                            className="text-velaza-400 hover:text-rose-600 p-1 cursor-pointer"
                            title="Remove logo"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-velaza-700 flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-velaza-600" />
                        {extractedFromLogo ? 'Themes Generated From Your Logo' : 'Choose a Website Color Tone'}
                      </label>
                      {extractedFromLogo && (
                        <button
                          type="button"
                          onClick={() => {
                            setPalettes(DEFAULT_TONE_PALETTES);
                            setSelectedPaletteId(DEFAULT_TONE_PALETTES[0].id);
                            setExtractedFromLogo(false);
                          }}
                          className="text-[11px] font-semibold text-velaza-500 hover:text-velaza-800 cursor-pointer"
                        >
                          Use curated tones instead
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {palettes.map(pal => {
                        const isSelected = pal.id === selectedPaletteId;
                        return (
                          <button
                            key={pal.id}
                            type="button"
                            onClick={() => setSelectedPaletteId(pal.id)}
                            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-velaza-800 bg-velaza-50/70 ring-2 ring-velaza-800/15'
                                : 'border-velaza-200 bg-white hover:border-velaza-400'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-2.5">
                              <div>
                                <p className="text-xs font-extrabold text-velaza-900">{pal.name}</p>
                                <p className="text-[11px] text-velaza-500">{pal.tone}</p>
                              </div>
                              {isSelected && (
                                <span className="w-5 h-5 rounded-full bg-velaza-800 text-white flex items-center justify-center shrink-0">
                                  <Check className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              {[pal.primary, pal.accent, pal.surface, pal.muted, pal.ink].map((hex, i) => (
                                <span
                                  key={i}
                                  className="h-5 flex-1 rounded-md border border-black/10"
                                  style={{ backgroundColor: hex }}
                                  title={hex}
                                />
                              ))}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 1: Identity & Domain */}
              {step === 1 && (
                <div className="space-y-4 pl-11">
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 mb-1.5">
                      Website / Church Name
                    </label>
                    <input
                      type="text"
                      value={websiteName}
                      onChange={e => setWebsiteName(e.target.value)}
                      placeholder="e.g. Grace Community Church"
                      className="w-full h-10 px-3.5 rounded-xl border border-velaza-200 bg-white text-sm font-semibold text-velaza-900 outline-none focus:border-velaza-700"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-velaza-700 mb-1.5">
                        Website ID / Free Subdomain <span className="text-velaza-400 font-normal">(optional)</span>
                      </label>
                      <div className="flex items-center rounded-xl border border-velaza-200 bg-white overflow-hidden focus-within:border-velaza-700">
                        <input
                          type="text"
                          value={websiteId}
                          onChange={e => setWebsiteId(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                          placeholder="grace-church"
                          className="flex-1 h-10 px-3 text-xs font-semibold text-velaza-900 outline-none min-w-0"
                        />
                        <span className="px-2.5 text-[11px] font-mono text-velaza-400 bg-velaza-50 h-10 flex items-center border-l border-velaza-200">
                          .church
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-velaza-700 mb-1.5">
                        Custom Domain <span className="text-velaza-400 font-normal">(optional)</span>
                      </label>
                      <div className="relative">
                        <Globe className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={customDomain}
                          onChange={e => setCustomDomain(e.target.value)}
                          placeholder="www.yourchurch.org"
                          className="w-full h-10 pl-8 pr-3 rounded-xl border border-velaza-200 bg-white text-xs font-semibold text-velaza-900 outline-none focus:border-velaza-700"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 mb-1.5">
                      Weekly Service Times
                    </label>
                    <input
                      type="text"
                      value={serviceTimes}
                      onChange={e => setServiceTimes(e.target.value)}
                      placeholder="Sundays at 9:00 AM & 11:00 AM"
                      className="w-full h-10 px-3.5 rounded-xl border border-velaza-200 bg-white text-xs font-semibold text-velaza-900 outline-none focus:border-velaza-700"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: Pages & Features */}
              {step === 2 && (
                <div className="pl-11">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {PAGE_OPTIONS.map(opt => {
                      const Icon = opt.icon;
                      const active = Boolean(selectedPages[opt.key]);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          disabled={opt.locked}
                          onClick={() =>
                            setSelectedPages(prev => ({ ...prev, [opt.key]: !prev[opt.key] }))
                          }
                          className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                            opt.locked ? 'cursor-default' : 'cursor-pointer'
                          } ${
                            active
                              ? 'border-velaza-800 bg-velaza-50/70'
                              : 'border-velaza-200 bg-white hover:border-velaza-300 opacity-75'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              active ? 'bg-velaza-800 text-white' : 'bg-velaza-100 text-velaza-600'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-velaza-900">{opt.label}</span>
                              {active && <CheckCircle2 className="w-4 h-4 text-velaza-800 shrink-0" />}
                            </div>
                            <p className="text-[11px] text-velaza-500 mt-0.5">{opt.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 3: Welcome Hero Buttons & Copy Length */}
              {step === 3 && (
                <div className="space-y-5 pl-11">
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 mb-2">
                      How many action buttons in your Hero banner?
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {([1, 2] as const).map(cnt => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setButtonCount(cnt)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            buttonCount === cnt
                              ? 'border-velaza-800 bg-velaza-50/70'
                              : 'border-velaza-200 bg-white hover:border-velaza-400'
                          }`}
                        >
                          <p className="text-xs font-extrabold text-velaza-900">
                            {cnt === 1 ? 'Single Primary Button' : 'Two Buttons (Primary + Secondary)'}
                          </p>
                          <p className="text-[11px] text-velaza-500 mt-0.5">
                            {cnt === 1 ? 'Focused single call-to-action' : 'e.g. Plan a Visit + Watch Latest'}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-velaza-700 mb-1.5">
                        Primary Button Text
                      </label>
                      <input
                        type="text"
                        value={primaryBtnLabel}
                        onChange={e => setPrimaryBtnLabel(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-velaza-200 bg-white text-xs font-semibold text-velaza-900 outline-none focus:border-velaza-700"
                      />
                    </div>
                    {buttonCount === 2 && (
                      <div>
                        <label className="block text-xs font-bold text-velaza-700 mb-1.5">
                          Secondary Button Text
                        </label>
                        <input
                          type="text"
                          value={secondaryBtnLabel}
                          onChange={e => setSecondaryBtnLabel(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-velaza-200 bg-white text-xs font-semibold text-velaza-900 outline-none focus:border-velaza-700"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-velaza-700 mb-2">
                      How much welcome text should appear on the Hero?
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'SHORT', label: 'Short', desc: '1 crisp line' },
                          { id: 'MEDIUM', label: 'Balanced', desc: '2 warm sentences' },
                          { id: 'RICH', label: 'Detailed', desc: 'Full welcome intro' },
                        ] as const
                      ).map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCopyLength(opt.id)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            copyLength === opt.id
                              ? 'border-velaza-800 bg-velaza-50/70'
                              : 'border-velaza-200 bg-white hover:border-velaza-400'
                          }`}
                        >
                          <p className="text-xs font-extrabold text-velaza-900">{opt.label}</p>
                          <p className="text-[11px] text-velaza-500 mt-0.5">{opt.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: Visual Style Chooser */}
              {step === 4 && (
                <div className="space-y-5 pl-11">
                  {/* Hero Style */}
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 mb-2 flex items-center gap-1.5">
                      <LayoutTemplate className="w-3.5 h-3.5" /> Intro / Hero Style
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {HERO_STYLES.map(st => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setHeroLayout(st.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            heroLayout === st.id
                              ? 'border-velaza-800 bg-velaza-50/80'
                              : 'border-velaza-200 bg-white hover:border-velaza-400'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-velaza-900">{st.label}</span>
                            {heroLayout === st.id && <Check className="w-3.5 h-3.5 text-velaza-800" />}
                          </div>
                          <p className="text-[11px] text-velaza-500 mt-0.5">{st.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Play Style */}
                  {selectedPages.sermons && (
                    <div>
                      <label className="block text-xs font-bold text-velaza-700 mb-2 flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5" /> Play (Media & Sermons) Style
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {PLAY_STYLES.map(st => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setPlayLayout(st.id)}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              playLayout === st.id
                                ? 'border-velaza-800 bg-velaza-50/80'
                                : 'border-velaza-200 bg-white hover:border-velaza-400'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-velaza-900">{st.label}</span>
                              {playLayout === st.id && <Check className="w-3.5 h-3.5 text-velaza-800" />}
                            </div>
                            <p className="text-[11px] text-velaza-500 mt-0.5">{st.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Header & Footer Styles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-velaza-700 mb-2 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5" /> Header Style
                      </label>
                      <div className="space-y-1.5">
                        {HEADER_STYLES.map(st => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setHeaderTemplate(st.id)}
                            className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              headerTemplate === st.id
                                ? 'border-velaza-800 bg-velaza-50/80'
                                : 'border-velaza-200 bg-white hover:border-velaza-400'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-velaza-900">{st.label}</span>
                              {headerTemplate === st.id && <Check className="w-3.5 h-3.5 text-velaza-800" />}
                            </div>
                            <p className="text-[10px] text-velaza-500 mt-0.5">{st.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-velaza-700 mb-2 flex items-center gap-1.5">
                        <LayoutTemplate className="w-3.5 h-3.5" /> Footer Style
                      </label>
                      <div className="space-y-1.5">
                        {FOOTER_STYLES.map(st => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setFooterTemplate(st.id)}
                            className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              footerTemplate === st.id
                                ? 'border-velaza-800 bg-velaza-50/80'
                                : 'border-velaza-200 bg-white hover:border-velaza-400'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-velaza-900">{st.label}</span>
                              {footerTemplate === st.id && <Check className="w-3.5 h-3.5 text-velaza-800" />}
                            </div>
                            <p className="text-[10px] text-velaza-500 mt-0.5">{st.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Navigation Bar */}
            <div className="px-5 py-3.5 border-t border-velaza-200 bg-velaza-50/60 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => (step > 0 ? setStep(s => s - 1) : onClose())}
                className="h-9 px-3.5 rounded-xl border border-velaza-200 bg-white text-xs font-bold text-velaza-700 hover:bg-velaza-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                {step > 0 ? 'Back' : 'Cancel'}
              </button>

              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(s => s + 1)}
                  className="h-9 px-5 rounded-xl bg-velaza-800 hover:bg-velaza-900 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  Continue
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCreateWebsite}
                  className="h-9 px-5 rounded-xl bg-velaza-800 hover:bg-velaza-900 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Create Website &amp; Open Editor
                </button>
              )}
            </div>
          </div>

          {/* Right Live Mini-Preview */}
          <div className="lg:col-span-5 bg-velaza-50/70 p-4 sm:p-5 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-2.5 shrink-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-500">
                Live Website Preview
              </span>
              <span className="text-[11px] font-mono text-velaza-500 truncate max-w-[190px]">
                {customDomain || `${websiteId || 'your-church'}.church`}
              </span>
            </div>

            <div
              className="flex-1 rounded-2xl border border-velaza-200 shadow-lg overflow-hidden flex flex-col"
              style={{ backgroundColor: activePalette.surface }}
            >
              {/* Browser bar */}
              <div className="h-7 px-3 bg-white border-b border-velaza-200/80 flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-full bg-rose-300" />
                <span className="w-2 h-2 rounded-full bg-amber-300" />
                <span className="w-2 h-2 rounded-full bg-emerald-300" />
                <div className="ml-2 flex-1 h-4 rounded bg-velaza-50 px-2 flex items-center text-[9px] text-velaza-400 font-mono truncate">
                  https://{customDomain || `${websiteId || 'church'}.church`}
                </div>
              </div>

              {/* Scrollable Mini-Site */}
              <div className="flex-1 overflow-y-auto custom-scrollbar">
                {/* Preview Header */}
                <div
                  className={`px-3.5 py-2.5 bg-white border-b border-black/5 flex items-center justify-between gap-2 ${
                    headerTemplate === 'FLOATING' ? 'mx-2.5 mt-2 rounded-full shadow-sm border' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {logoUrl ? (
                      <img src={logoUrl} alt="" className="w-5 h-5 rounded object-contain shrink-0" />
                    ) : (
                      <span
                        className="w-5 h-5 rounded flex items-center justify-center text-[9px] font-black text-white shrink-0"
                        style={{ backgroundColor: activePalette.primary }}
                      >
                        {(websiteName || 'C').charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="text-[10px] font-extrabold truncate" style={{ color: activePalette.ink }}>
                      {websiteName || 'Your Church'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[8px] font-semibold text-slate-500">
                    <span>Home</span>
                    {selectedPages.sermons && <span>Play</span>}
                    {selectedPages.events && <span>Events</span>}
                    {selectedPages.giving && <span>Give</span>}
                    <span
                      className="px-2 py-0.5 rounded text-white font-bold"
                      style={{ backgroundColor: activePalette.primary }}
                    >
                      {primaryBtnLabel || 'Visit'}
                    </span>
                  </div>
                </div>

                {/* Preview Hero */}
                <div
                  className={`relative overflow-hidden ${
                    heroLayout === 'FULL_CINEMA' || heroLayout === 'GLASS_CARD'
                      ? 'min-h-[165px] flex items-center justify-center text-center p-4'
                      : 'p-4'
                  }`}
                  style={{
                    backgroundColor:
                      heroLayout === 'MINIMAL_TYPE' ? activePalette.surface : activePalette.muted,
                  }}
                >
                  {(heroLayout === 'FULL_CINEMA' || heroLayout === 'GLASS_CARD') && (
                    <>
                      <img
                        src={CHURCH_STOCK_PHOTOS.worship}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/45" />
                    </>
                  )}

                  {heroLayout === 'SPLIT_RIGHT' || heroLayout === 'MOSAIC_GRID' ? (
                    <div className="grid grid-cols-12 gap-3 items-center">
                      <div className="col-span-7 space-y-1.5">
                        <h3
                          className="text-xs font-extrabold leading-snug"
                          style={{ color: activePalette.ink }}
                        >
                          {heroCopy.title}
                        </h3>
                        <p className="text-[9px] leading-relaxed text-slate-600 line-clamp-3">
                          {heroCopy.subtitle}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span
                            className="px-2.5 py-1 rounded-md text-[8px] font-bold text-white"
                            style={{ backgroundColor: activePalette.primary }}
                          >
                            {primaryBtnLabel || 'Plan a Visit'}
                          </span>
                          {buttonCount === 2 && (
                            <span
                              className="px-2.5 py-1 rounded-md text-[8px] font-bold border"
                              style={{ borderColor: activePalette.primary, color: activePalette.primary }}
                            >
                              {secondaryBtnLabel || 'Watch Latest'}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="col-span-5">
                        {heroLayout === 'MOSAIC_GRID' ? (
                          <div className="grid grid-cols-2 gap-1">
                            <img src={CHURCH_STOCK_PHOTOS.worship} alt="" className="h-12 w-full object-cover rounded" />
                            <img src={CHURCH_STOCK_PHOTOS.fellowship} alt="" className="h-12 w-full object-cover rounded" />
                            <img src={CHURCH_STOCK_PHOTOS.bible} alt="" className="h-12 w-full object-cover rounded" />
                            <img src={CHURCH_STOCK_PHOTOS.doors} alt="" className="h-12 w-full object-cover rounded" />
                          </div>
                        ) : (
                          <img
                            src={CHURCH_STOCK_PHOTOS.sanctuary}
                            alt=""
                            className="w-full h-28 object-cover rounded-xl shadow-sm"
                          />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`relative z-10 max-w-[260px] mx-auto space-y-1.5 ${
                        heroLayout === 'GLASS_CARD'
                          ? 'bg-white/80 backdrop-blur-md p-3.5 rounded-xl border border-white/60 shadow-md text-slate-900'
                          : heroLayout === 'FULL_CINEMA'
                          ? 'text-white'
                          : 'text-center'
                      }`}
                    >
                      <h3
                        className="text-xs font-extrabold leading-snug"
                        style={heroLayout === 'MINIMAL_TYPE' ? { color: activePalette.ink } : undefined}
                      >
                        {heroCopy.title}
                      </h3>
                      <p
                        className={`text-[9px] leading-relaxed line-clamp-3 ${
                          heroLayout === 'FULL_CINEMA' ? 'text-white/85' : 'text-slate-600'
                        }`}
                      >
                        {heroCopy.subtitle}
                      </p>
                      <div className="flex justify-center gap-1.5 pt-1">
                        <span
                          className="px-2.5 py-1 rounded-md text-[8px] font-bold text-white"
                          style={{ backgroundColor: activePalette.accent }}
                        >
                          {primaryBtnLabel || 'Plan a Visit'}
                        </span>
                        {buttonCount === 2 && (
                          <span
                            className={`px-2.5 py-1 rounded-md text-[8px] font-bold border ${
                              heroLayout === 'FULL_CINEMA'
                                ? 'border-white/50 text-white'
                                : 'border-slate-300 text-slate-700'
                            }`}
                          >
                            {secondaryBtnLabel || 'Watch Latest'}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Preview Play Section */}
                {selectedPages.sermons && (
                  <div className="p-3.5 bg-white border-t border-black/5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold" style={{ color: activePalette.ink }}>
                        Latest from Play
                      </span>
                      <span className="text-[8px] font-bold" style={{ color: activePalette.primary }}>
                        {PLAY_STYLES.find(s => s.id === playLayout)?.label}
                      </span>
                    </div>
                    <div className={`grid ${playLayout === 'CINEMA_FEATURE' ? 'grid-cols-1' : 'grid-cols-3'} gap-1.5`}>
                      {(playLayout === 'CINEMA_FEATURE'
                        ? [CHURCH_STOCK_PHOTOS.worship]
                        : [CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.bible, CHURCH_STOCK_PHOTOS.fellowship]
                      ).map((src, i) => (
                        <div key={i} className="rounded-lg overflow-hidden border border-black/5">
                          <img
                            src={src}
                            alt=""
                            className={`w-full object-cover ${playLayout === 'CINEMA_FEATURE' ? 'h-20' : 'h-12'}`}
                          />
                          <div className="p-1.5 bg-white">
                            <div className="h-1.5 w-3/4 rounded bg-slate-700/70" />
                            <div className="h-1 w-1/2 rounded bg-slate-300 mt-1" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preview Selected Sections Strip */}
                <div className="px-3.5 py-2.5 border-t border-black/5 flex flex-wrap gap-1.5" style={{ backgroundColor: activePalette.surface }}>
                  {PAGE_OPTIONS.filter(p => selectedPages[p.key] && p.key !== 'home').map(p => (
                    <span
                      key={p.key}
                      className="px-2 py-0.5 rounded-md text-[8px] font-bold bg-white border border-black/10"
                      style={{ color: activePalette.ink }}
                    >
                      {p.label}
                    </span>
                  ))}
                </div>

                {/* Preview Footer */}
                <div className="p-3" style={{ backgroundColor: activePalette.surface }}>
                  <div
                    className={`p-3 text-white ${
                      footerTemplate === 'ROUNDED_CARD' ? 'rounded-2xl shadow-md' : 'rounded-lg'
                    }`}
                    style={{
                      background:
                        footerTemplate === 'DIAGONAL_SPLIT'
                          ? `linear-gradient(125deg, ${activePalette.ink} 58%, ${activePalette.primary} 58.3%)`
                          : activePalette.ink,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {logoUrl && <img src={logoUrl} alt="" className="w-4 h-4 rounded object-contain bg-white/10" />}
                        <span className="text-[9px] font-bold">{websiteName || 'Your Church'}</span>
                      </div>
                      <span className="text-[8px] text-white/70">
                        {FOOTER_STYLES.find(f => f.id === footerTemplate)?.label}
                      </span>
                    </div>
                    <p className="text-[8px] text-white/60 mt-1.5">{serviceTimes}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
