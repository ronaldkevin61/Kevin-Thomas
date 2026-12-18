import {
  PortalBlockType,
  PortalFooterConfig,
  PortalHeaderConfig,
  PortalInnerBlock,
  PortalInnerBlockType,
  PortalSiteConfig,
  PortalThemeTokens,
  PortalWebsiteSection,
  PortalWebsiteTemplateId,
} from '../types';

import worshipHeroImg from '../src/assets/images/church_hero_worship_1795438309499.jpg';
import sanctuaryHeroImg from '../src/assets/images/church_hero_sanctuary_1795438303864.jpg';
import fellowshipImg from '../src/assets/images/church_community_fellowship_1795438291051.jpg';
import bibleStudyImg from '../src/assets/images/church_bible_study_1795438328702.jpg';
import architectureDoorsImg from '../src/assets/images/church_architecture_doors_1795438270876.jpg';

export const CHURCH_STOCK_PHOTOS = {
  worship: worshipHeroImg,
  sanctuary: sanctuaryHeroImg,
  fellowship: fellowshipImg,
  bible: bibleStudyImg,
  doors: architectureDoorsImg,
} as const;

export const DEFAULT_STREAM_HERO_IMAGES: string[] = [
  worshipHeroImg,
  fellowshipImg,
  sanctuaryHeroImg,
  bibleStudyImg,
  architectureDoorsImg,
  worshipHeroImg,
];

export interface ChurchWebsiteTemplatePreset {
  id: PortalWebsiteTemplateId;
  name: string;
  category: 'Worship' | 'Editorial' | 'Modern' | 'Warm' | 'Classic';
  tagline: string;
  heroPhoto: string;
  accentFeatureLabel: string;
  previewGradient: string;
  palette: [string, string, string, string, string];
  fontStyle: PortalSiteConfig['fontStyle'];
  themeTokens: PortalThemeTokens;
  headerConfig: PortalHeaderConfig;
  footerConfig: PortalFooterConfig;
  buildSections: (churchName: string, address: string) => PortalWebsiteSection[];
}

export const WEBSITE_PAGE_LINK_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'home', label: 'Home Page' },
  { value: 'sermons', label: 'Sermons & Messages' },
  { value: 'bible', label: 'Bible Reader' },
  { value: 'events', label: 'Upcoming Events' },
  { value: 'giving', label: 'Give / Donate' },
  { value: 'prayer', label: 'Prayer Requests' },
  { value: 'blogs', label: 'Church Blog' },
  { value: 'contact', label: 'Contact Us' },
];

export const HEADER_TEMPLATE_OPTIONS: Array<{
  id: PortalHeaderConfig['template'];
  name: string;
  description: string;
}> = [
  { id: 'STANDARD', name: 'Standard Clean', description: 'Logo left, links center, CTA right' },
  { id: 'CENTERED', name: 'Centered Logo', description: 'Centered emblem with balanced nav' },
  { id: 'FLOATING', name: 'Floating Pill Bar', description: 'Adapts & floats over hero section' },
  { id: 'BORDERED_GRID', name: 'Bordered Grid', description: 'Architectural cells with crisp dividers' },
  { id: 'SPLIT', name: 'Split Balance', description: 'Logo left, stacked links & action cluster' },
  { id: 'STACKED_CENTER', name: 'Stacked Center', description: 'Centered brand over navigation bar' },
  { id: 'UTILITY_BAR', name: 'Utility + Nav Bar', description: 'Top phone/times bar above main nav' },
  { id: 'TWO_ROW_BOLD', name: 'Two-Row Editorial', description: 'Bold brand row plus secondary link strip' },
  { id: 'MINIMAL', name: 'Minimal Drawer', description: 'Clean brand + slide-out full-screen menu' },
];

export const HEADER_SCROLL_EFFECT_OPTIONS: Array<{
  id: PortalHeaderConfig['scrollEffect'];
  name: string;
  hint: string;
}> = [
  { id: 'STANDARD', name: 'Standard', hint: 'Scrolls naturally with page' },
  { id: 'FIXED', name: 'Fixed / Sticky', hint: 'Stays pinned smoothly at top' },
  { id: 'DISAPPEAR', name: 'Disappear', hint: 'Hides on scroll down, returns on scroll up' },
  { id: 'FADE_OUT', name: 'Fade Out', hint: 'Softly fades & compacts while scrolling' },
];

export const FOOTER_TEMPLATE_OPTIONS: Array<{
  id: PortalFooterConfig['template'];
  name: string;
  description: string;
}> = [
  { id: 'MULTI_COLUMN', name: 'Multi-Column Directory', description: 'Structured columns with links & socials' },
  { id: 'BENTO_CARDS', name: 'Bento Cards', description: 'Modern rounded cards for Church, About & Social' },
  { id: 'DIAGONAL_SPLIT', name: 'Diagonal Split', description: 'Editorial angled accent with contact block' },
  { id: 'CENTERED', name: 'Centered Minimal', description: 'Centered logo, links & social row' },
  { id: 'ROUNDED_CONTAINER', name: 'Rounded Floating Box', description: 'Inset rounded sanctuary container' },
  { id: 'MINIMAL', name: 'Single Slim Bar', description: 'Logo, quick links & social icons in one row' },
  { id: 'CONTACT_MAP', name: 'Campus & Contact', description: 'Address, phone, hours & quick connect' },
  { id: 'EDITORIAL_CARDS', name: 'Editorial Showcase', description: '3-column highlights + brand signature' },
];

export const WEBSITE_FONT_OPTIONS: Array<{
  value: string;
  label: string;
  category: 'Modern Sans' | 'Editorial Serif' | 'Condensed' | 'Warm Script';
  fontFamily: string;
}> = [
  { value: '"Plus Jakarta Sans", sans-serif', label: 'Plus Jakarta Sans', category: 'Modern Sans', fontFamily: '"Plus Jakarta Sans", sans-serif' },
  { value: '"DM Sans", sans-serif', label: 'DM Sans', category: 'Modern Sans', fontFamily: '"DM Sans", sans-serif' },
  { value: '"Manrope", sans-serif', label: 'Manrope', category: 'Modern Sans', fontFamily: '"Manrope", sans-serif' },
  { value: '"Outfit", sans-serif', label: 'Outfit', category: 'Modern Sans', fontFamily: '"Outfit", sans-serif' },
  { value: '"Bricolage Grotesque", sans-serif', label: 'Bricolage Grotesque', category: 'Modern Sans', fontFamily: '"Bricolage Grotesque", sans-serif' },
  { value: '"Urbanist", sans-serif', label: 'Urbanist', category: 'Modern Sans', fontFamily: '"Urbanist", sans-serif' },
  { value: '"Archivo", sans-serif', label: 'Archivo', category: 'Condensed', fontFamily: '"Archivo", sans-serif' },
  { value: '"Oswald", sans-serif', label: 'Oswald Display', category: 'Condensed', fontFamily: '"Oswald", sans-serif' },
  { value: '"Playfair Display", Georgia, serif', label: 'Playfair Display', category: 'Editorial Serif', fontFamily: '"Playfair Display", Georgia, serif' },
  { value: '"Fraunces", Georgia, serif', label: 'Fraunces Soft Serif', category: 'Editorial Serif', fontFamily: '"Fraunces", Georgia, serif' },
  { value: '"Cormorant Garamond", Georgia, serif', label: 'Cormorant Garamond', category: 'Editorial Serif', fontFamily: '"Cormorant Garamond", Georgia, serif' },
  { value: '"Cinzel", Georgia, serif', label: 'Cinzel Sanctuary', category: 'Editorial Serif', fontFamily: '"Cinzel", Georgia, serif' },
  { value: '"Lora", Georgia, serif', label: 'Lora Editorial', category: 'Editorial Serif', fontFamily: '"Lora", Georgia, serif' },
  { value: '"Merriweather", Georgia, serif', label: 'Merriweather', category: 'Editorial Serif', fontFamily: '"Merriweather", Georgia, serif' },
  { value: 'Georgia, serif', label: 'Classic Georgia', category: 'Editorial Serif', fontFamily: 'Georgia, serif' },
  { value: '"Caveat", cursive', label: 'Caveat Handwritten', category: 'Warm Script', fontFamily: '"Caveat", cursive' },
  { value: '"Great Vibes", cursive', label: 'Great Vibes Script', category: 'Warm Script', fontFamily: '"Great Vibes", cursive' },
];

export const CURATED_CHURCH_PALETTES: Array<{
  name: string;
  swatches: [string, string, string, string, string];
}> = [
  { name: 'Forest & Beige', swatches: ['#1B3B2B', '#5A7866', '#F4F1E8', '#FFFFFF', '#18241E'] },
  { name: 'Warm Alabaster', swatches: ['#2E241F', '#9A6F52', '#F7F3ED', '#FFFFFF', '#231B17'] },
  { name: 'Nordic Stone', swatches: ['#1F2D3A', '#4D6B82', '#F3F6F9', '#FFFFFF', '#16202A'] },
  { name: 'Quiet Olive', swatches: ['#3A4733', '#7A8C6E', '#F6F5EE', '#FFFFFF', '#262E22'] },
  { name: 'Charcoal & Sand', swatches: ['#1C1C1E', '#A68A64', '#F5F4F0', '#FFFFFF', '#141416'] },
  { name: 'Cinema Midnight', swatches: ['#0B0D10', '#D4A853', '#16181D', '#0B0D10', '#FAFAFA'] },
  { name: 'City Terracotta', swatches: ['#18181B', '#E85D3F', '#FDF6F3', '#FFFFFF', '#18181B'] },
  { name: 'Harbor Mist', swatches: ['#1E3A5F', '#2A7B88', '#F4F8FA', '#FFFFFF', '#13243B'] },
  { name: 'Heritage Walnut', swatches: ['#3D2B1F', '#B4693E', '#FAF6F0', '#FFFFFF', '#241912'] },
  { name: 'Glass Slate', swatches: ['#0F172A', '#0D9488', '#F8FAFC', '#FFFFFF', '#0F172A'] },
];

export const DEFAULT_SOCIAL_NETWORKS: NonNullable<PortalWebsiteSection['config']>['socialLinks'] = [
  { platform: 'youtube', url: 'https://youtube.com', hidden: false },
  { platform: 'instagram', url: 'https://instagram.com', hidden: false },
  { platform: 'facebook', url: 'https://facebook.com', hidden: false },
  { platform: 'x', url: 'https://x.com', hidden: false },
  { platform: 'whatsapp', url: 'https://whatsapp.com', hidden: false },
  { platform: 'website', url: 'https://church.org', hidden: false },
];

export function defaultRadiusForHeaderTemplate(template: PortalHeaderConfig['template']): number {
  return template === 'FLOATING' ? 999 : 0;
}

export const DEFAULT_HEADER_CONFIG: PortalHeaderConfig = {
  template: 'FLOATING',
  position: 'REGULAR',
  background: '#FFFFFF',
  contentWidth: 'REGULAR',
  scrollEffect: 'FIXED',
  showDisclaimer: false,
  disclaimerText: 'Join us every Sunday at 9:00 AM & 11:00 AM — All are welcome',
  disclaimerPosition: 'TOP_OF_HEADER',
  disclaimerBg: '#1B3B2B',
  disclaimerTextColor: '#FFFFFF',
  borderPx: 1,
  radiusPx: 999,
  shadow: 'SMALL',
  desktopMenuAlign: 'CENTER',
  mobileDrawerSide: 'RIGHT',
  linkStyle: 'DEFAULT',
  showLogo: true,
  showTitle: true,
  showPhone: false,
  phoneNumber: '+1 (555) 234-5678',
  showSocial: false,
  showSearch: false,
  showSignIn: true,
  showCta: true,
  ctaLabel: 'Give Online',
  ctaUrl: 'giving',
  customLinks: [],
};

export const DEFAULT_FOOTER_CONFIG: PortalFooterConfig = {
  template: 'BENTO_CARDS',
  background: '#F7F5F0',
  contentWidth: 'REGULAR',
  showScrollTop: true,
  showCopyright: true,
  copyrightText: '',
  aboutHeading: 'About Us',
  aboutText:
    'We are a welcoming church family devoted to worship, Scripture, prayer, and serving our neighborhood with grace.',
  contactHeading: 'Contact Us',
  contactEmail: 'hello@ourchurch.org',
  contactPhone: '+1 (555) 234-5678',
  columns: [
    {
      id: 'fc-1',
      title: 'Church',
      links: [
        { label: 'Home', url: 'home' },
        { label: 'Sermons', url: 'sermons' },
        { label: 'Events', url: 'events' },
        { label: 'Contact Us', url: 'contact' },
      ],
    },
    {
      id: 'fc-2',
      title: 'Connect',
      links: [
        { label: 'Bible Reader', url: 'bible' },
        { label: 'Prayer Box', url: 'prayer' },
        { label: 'Giving & Support', url: 'giving' },
        { label: 'Church Blog', url: 'blogs' },
      ],
    },
  ],
  socialHeading: 'Follow Us',
  socialLayout: 'DISK',
  socialSizePx: 38,
  socialUseBrandColor: false,
  socialLinks: DEFAULT_SOCIAL_NETWORKS,
  hiddenOnPages: [],
  borderPx: 1,
  radiusPx: 18,
  shadow: 'NONE',
};

export const DEFAULT_THEME_TOKENS: PortalThemeTokens = {
  palette: ['#1B3B2B', '#5A7866', '#F4F1E8', '#FFFFFF', '#18241E'],
  pageLayout: 'FULL',
  headingFont: '"Plus Jakarta Sans", sans-serif',
  headingSizePx: 46,
  headingWeight: '700',
  headingLineHeight: 1.12,
  headingMarginBottomPx: 14,
  bodyFont: '"DM Sans", sans-serif',
  bodySizePx: 16,
  bodyWeight: '400',
  bodyLineHeight: 1.62,
  bodyMarginBottomPx: 16,
  buttonPrimaryStyle: 'FILL',
  buttonSecondaryStyle: 'OUTLINE',
  buttonFont: '"Plus Jakarta Sans", sans-serif',
  buttonPaddingY: 11,
  buttonPaddingX: 22,
  buttonFontSizePx: 14,
  buttonRadiusPx: 12,
  buttonHoverEffect: 'LIFT',
  linkStyle: 'HOVER_UNDERLINE',
  inputPaddingY: 10,
  inputPaddingX: 14,
  inputFontSizePx: 14,
  inputBorderPx: 1,
  inputRadiusPx: 12,
  inputBg: '#FFFFFF',
  shadowSmall: 2,
  shadowNormal: 8,
  shadowLarge: 18,
  showHeader: true,
  iconStyle: 'OUTLINED',
  headCode: '',
  bodyCode: '',
};

const CHURCH_DONATE_DEFAULT_CONFIG: Partial<NonNullable<PortalWebsiteSection['config']>> = {
  donatePresets: [25, 50, 100, 250],
  allowRecurringGift: true,
  contentWidth: 'REGULAR',
  entranceAnimation: 'FADE_UP',
};

const CHURCH_PRAYER_DEFAULT_CONFIG: Partial<NonNullable<PortalWebsiteSection['config']>> = {
  prayerShowConfidentialCheckbox: true,
  prayerShowAnonymousCheckbox: true,
  prayerShowFollowUpCheckbox: true,
  contentWidth: 'REGULAR',
  entranceAnimation: 'FADE_UP',
};

export const DEFAULT_TRANSPORT_DIRECTIONS = [
  { id: 'tr-1', mode: 'TRAIN' as const, title: 'By Train / Metro', detail: 'Central Station is an 8-minute walk from our main sanctuary entrance.' },
  { id: 'tr-2', mode: 'CAR' as const, title: 'By Car & Parking', detail: 'Complimentary visitor parking is available right behind the main atrium.' },
  { id: 'tr-3', mode: 'BUS' as const, title: 'By Bus / Shuttle', detail: 'Routes 14 & 22 stop directly across the street every 15 minutes on Sundays.' },
];

export const CHURCH_WEBSITE_TEMPLATES: ChurchWebsiteTemplatePreset[] = [
  // 1. CINEMATIC WORSHIP (Dark cinema hero, sermon carousel, glowing play CTA)
  {
    id: 'cinematic_worship',
    name: 'Cinematic Worship',
    category: 'Worship',
    tagline: 'Full-bleed dark worship stage, streaming sermon carousel & warm gold accents',
    heroPhoto: CHURCH_STOCK_PHOTOS.worship,
    accentFeatureLabel: 'Dark Cinema & Streaming',
    previewGradient: 'from-zinc-950 via-neutral-900 to-amber-900/80',
    palette: ['#0B0D10', '#D4A853', '#16181D', '#0B0D10', '#FAFAFA'],
    fontStyle: 'SANS',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#0B0D10', '#D4A853', '#16181D', '#0B0D10', '#FAFAFA'],
      headingFont: '"Archivo", sans-serif',
      bodyFont: '"Manrope", sans-serif',
      headingSizePx: 54,
      buttonRadiusPx: 999,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'FLOATING',
      position: 'OVER_CONTENT',
      background: 'rgba(18, 19, 23, 0.78)',
      radiusPx: 999,
      showSignIn: true,
      ctaLabel: 'Watch Live',
      ctaUrl: 'sermons',
    },
    footerConfig: {
      ...DEFAULT_FOOTER_CONFIG,
      template: 'MULTI_COLUMN',
      background: '#0F1115',
    },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `Encounter Hope at ${churchName}`,
        subtitle: 'Gather in worship, experience authentic community, and step into the purpose God designed for your life.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'FULL_CINEMA',
          imageUrl: CHURCH_STOCK_PHOTOS.worship,
          buttonLabel: 'Watch Latest Message',
          url: 'sermons',
          secondaryButtonLabel: 'Plan Your Visit',
          secondaryButtonUrl: 'events',
          heightMode: '100',
          scrollDownButton: true,
          scrollDownAlign: 'CENTER',
          scrollDownStyle: 'GLASS_PILL',
          shapeCategory: 'ANIMATED_CONTAINERS',
          shapePresetId: 'anim-breathing-halo',
          shapeColor: '#D4A853',
          shapeSecondaryColor: '#FDE68A',
          shapePosition: 'BACKGROUND',
          shapeMotionSpeed: 'CALM',
          entranceAnimation: 'FADE_UP',
        },
      },
      {
        id: 'sec-marquee',
        type: 'MARQUEE',
        title: 'Worship Ribbon',
        enabled: true,
        order: 1,
        config: {
          backgroundColor: '#121418',
          marqueeWords: ['SUNDAY WORSHIP 9AM & 11AM', 'LIVE STREAMING', 'KIDS & YOUTH', 'SMALL GROUPS', 'LOVE GOD · LOVE PEOPLE'],
          marqueeSpeedSec: 26,
          marqueeDirection: 'LEFT',
          marqueePauseOnHover: true,
          marqueeStyle: 'BOLD_BAR',
        },
      },
      {
        id: 'sec-sermons',
        type: 'SERMONS',
        title: 'Latest Sermon Series',
        subtitle: 'Stream recent Sunday messages and worship nights on demand',
        enabled: true,
        order: 2,
        config: { backgroundColor: '#0B0D10', sermonsLayout: 'CINEMA_FEATURE', entranceAnimation: 'FADE_UP' },
      },
      {
        id: 'sec-carousel',
        type: 'CAROUSEL',
        title: 'Life Around Our House',
        subtitle: 'Moments of worship, fellowship, and outreach every week',
        enabled: true,
        order: 3,
        config: {
          backgroundColor: '#14161B',
          carouselSlides: [
            { id: 's1', imageUrl: CHURCH_STOCK_PHOTOS.worship, title: 'Sunday Worship Nights', caption: 'Acoustic & full-band worship gatherings every first Friday' },
            { id: 's2', imageUrl: CHURCH_STOCK_PHOTOS.fellowship, title: 'Atrium Community Coffee', caption: 'Stay after service for meaningful conversations and new friends' },
            { id: 's3', imageUrl: CHURCH_STOCK_PHOTOS.bible, title: 'Midweek Scripture Tables', caption: 'Dive deeper into God’s Word together in neighborhood homes' },
          ],
        },
      },
      {
        id: 'sec-giving',
        type: 'GIVING',
        title: 'Generosity Changes Lives',
        subtitle: 'Partner with our local ministry, next-generation outreach, and city care',
        enabled: true,
        order: 4,
        config: { ...CHURCH_DONATE_DEFAULT_CONFIG, backgroundColor: '#0E1014' },
      },
      {
        id: 'sec-maps',
        type: 'GOOGLE_MAPS',
        title: 'Join Us This Sunday',
        subtitle: address,
        enabled: true,
        order: 5,
        config: { mapAddress: address, mapHeightPx: 320, backgroundColor: '#0B0D10', transportDirections: DEFAULT_TRANSPORT_DIRECTIONS },
      },
    ],
  },

  // 2. SANCTUARY EDITORIAL (Warm stone-linen, serif headlines, sunlit sanctuary)
  {
    id: 'sanctuary',
    name: 'Sanctuary Editorial',
    category: 'Editorial',
    tagline: 'Sunlit sanctuary warmth with Playfair editorial serif & serene announcement strip',
    heroPhoto: CHURCH_STOCK_PHOTOS.sanctuary,
    accentFeatureLabel: 'Editorial Serif & Calm',
    previewGradient: 'from-stone-800 via-stone-700 to-emerald-900',
    palette: ['#1B3B2B', '#5A7866', '#F4F1E8', '#FFFFFF', '#18241E'],
    fontStyle: 'EDITORIAL',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#1B3B2B', '#5A7866', '#F4F1E8', '#FFFFFF', '#18241E'],
      headingFont: '"Playfair Display", Georgia, serif',
      bodyFont: '"DM Sans", sans-serif',
      headingSizePx: 50,
      buttonRadiusPx: 999,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'CENTERED',
      position: 'REGULAR',
      background: '#FFFFFF',
      radiusPx: 0,
      showDisclaimer: true,
      disclaimerText: 'Join us every Sunday at 9:00 AM & 11:00 AM — Kids Ministry open at both services',
      disclaimerPosition: 'TOP_OF_HEADER',
      disclaimerBg: '#1B3B2B',
      disclaimerTextColor: '#F4F1E8',
      ctaLabel: 'Give Online',
      ctaUrl: 'giving',
    },
    footerConfig: { ...DEFAULT_FOOTER_CONFIG, template: 'CENTERED', background: '#F4F1E8', showLogo: true },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `Welcome Home to ${churchName}`,
        subtitle: 'A quiet sanctuary of Scripture, worship, and genuine fellowship rooted in grace.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'SPLIT_RIGHT',
          imageUrl: CHURCH_STOCK_PHOTOS.sanctuary,
          buttonLabel: 'Plan Your Visit',
          url: 'events',
          secondaryButtonLabel: 'Give Online',
          secondaryButtonUrl: 'giving',
          heightMode: '75',
          scrollDownButton: true,
          scrollDownAlign: 'LEFT',
          scrollDownStyle: 'CHEVRON_CIRCLE',
          entranceAnimation: 'FADE_UP',
        },
      },
      {
        id: 'sec-times',
        type: 'SERVICE_TIMES',
        title: 'Gather With Us This Sunday',
        subtitle: 'In-person worship, family classes, and online stream',
        enabled: true,
        order: 1,
        config: { contentWidth: 'REGULAR', columnRadiusPx: 16, entranceAnimation: 'FADE_UP' },
      },
      {
        id: 'sec-story',
        type: 'TEXT_IMAGE',
        title: 'Rooted in Scripture, Present in Our City',
        subtitle: 'Our Story & Rhythm',
        enabled: true,
        order: 2,
        config: {
          imageUrl: CHURCH_STOCK_PHOTOS.bible,
          imageAlign: 'LEFT',
          imageShape: 'OVAL',
          bodyText: 'Every week we gather around open Bibles, honest prayer, and shared tables. Whether you are exploring faith for the first time or looking for a church family, there is room for you here.',
          buttonLabel: 'Explore the Bible',
          url: 'bible',
          layoutMode: 'SPLIT',
          imageHoverPop: true,
          entranceAnimation: 'FADE_UP',
        },
      },
      {
        id: 'sec-prayer',
        type: 'PRAYER',
        title: 'Church Prayer Box',
        subtitle: 'Share your prayer needs — our pastors pray over every request by name',
        enabled: true,
        order: 3,
        config: { ...CHURCH_PRAYER_DEFAULT_CONFIG, prayerLayout: 'SPLIT_PHOTO', imageUrl: CHURCH_STOCK_PHOTOS.sanctuary, backgroundColor: '#F4F1E8' },
      },
      {
        id: 'sec-giving',
        type: 'GIVING',
        title: 'Tithes & Generous Giving',
        subtitle: 'Support local families, youth mentorship, and Sunday worship',
        enabled: true,
        order: 4,
        config: { ...CHURCH_DONATE_DEFAULT_CONFIG },
      },
      {
        id: 'sec-maps',
        type: 'GOOGLE_MAPS',
        title: 'Visit Our Campus',
        subtitle: address,
        enabled: true,
        order: 5,
        config: { mapAddress: address, mapHeightPx: 320, transportDirections: DEFAULT_TRANSPORT_DIRECTIONS },
      },
    ],
  },

  // 3. GLASS HOUSE MODERN (Frosted glass floating pill nav, translucent CTAs, 3D Glass Prism)
  {
    id: 'glass_house',
    name: 'Glass House Modern',
    category: 'Modern',
    tagline: 'Floating frosted glass header over hero, 3D prism shapes & soft photo hover pop',
    heroPhoto: CHURCH_STOCK_PHOTOS.fellowship,
    accentFeatureLabel: 'Liquid Glass & Floating Bar',
    previewGradient: 'from-slate-900 via-teal-900 to-slate-800',
    palette: ['#0F172A', '#0D9488', '#F1F5F9', '#FFFFFF', '#0F172A'],
    fontStyle: 'SANS',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#0F172A', '#0D9488', '#F1F5F9', '#FFFFFF', '#0F172A'],
      headingFont: '"Outfit", sans-serif',
      bodyFont: '"Plus Jakarta Sans", sans-serif',
      headingSizePx: 48,
      buttonRadiusPx: 999,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'FLOATING',
      position: 'FROSTED_GLASS',
      background: 'rgba(255, 255, 255, 0.72)',
      radiusPx: 999,
      shadow: 'NORMAL',
      showSearch: true,
      showSignIn: true,
      ctaLabel: 'Connect With Us',
      ctaUrl: 'contact',
    },
    footerConfig: { ...DEFAULT_FOOTER_CONFIG, template: 'ROUNDED_CONTAINER', background: '#F1F5F9', showLogo: true },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `${churchName} — A Place to Belong`,
        subtitle: 'Experience translucent simplicity, joyful hospitality, and modern gatherings for every generation.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'GLASS_CARD',
          surfaceStyle: 'LIQUID_GLASS',
          imageUrl: CHURCH_STOCK_PHOTOS.fellowship,
          buttonLabel: 'Discover Sunday',
          url: 'events',
          secondaryButtonLabel: 'Connect With Us',
          secondaryButtonUrl: 'contact',
          heightMode: '100',
          scrollDownButton: true,
          scrollDownAlign: 'CENTER',
          scrollDownStyle: 'GLASS_PILL',
          shapeCategory: 'ANIMATED_CONTAINERS',
          shapePresetId: 'anim-3d-glass-prism',
          shapeColor: '#0D9488',
          shapeSecondaryColor: '#38BDF8',
          shapePosition: 'BACKGROUND',
          shapeMotionSpeed: 'CALM',
          entranceAnimation: 'FADE_UP',
        },
      },
      {
        id: 'sec-cols',
        type: 'COLUMNS',
        title: 'Next Steps Together',
        subtitle: 'Simple, welcoming rhythms to meet people and grow in faith',
        enabled: true,
        order: 1,
        config: {
          columnCount: 3,
          columnRadiusPx: 20,
          columnBorderPx: 1,
          surfaceStyle: 'LIQUID_GLASS',
          verticalAlign: 'STRETCH',
          entranceAnimation: 'FADE_UP',
          columnsData: [
            { id: 'c1', title: 'Sunday Gatherings', body: 'Join us at 9:00 AM or 11:00 AM with vibrant worship and safe Kids check-in.', imageUrl: CHURCH_STOCK_PHOTOS.worship, buttonLabel: 'Plan Visit', buttonUrl: 'events' },
            { id: 'c2', title: 'Home Circles', body: 'Share meals, honest conversation, and Scripture across neighborhoods.', imageUrl: CHURCH_STOCK_PHOTOS.fellowship, buttonLabel: 'Find a Circle', buttonUrl: 'contact' },
            { id: 'c3', title: 'Serve Teams', body: 'Use your creative, hospitality, and care gifts to bless our city.', imageUrl: CHURCH_STOCK_PHOTOS.bible, buttonLabel: 'Join a Team', buttonUrl: 'prayer' },
          ],
        },
      },
      {
        id: 'sec-events',
        type: 'EVENTS',
        title: 'Upcoming Gatherings',
        subtitle: 'Workshops, worship nights, and family community events',
        enabled: true,
        order: 2,
        config: { backgroundColor: '#F8FAFC', eventsLayout: 'OVERLAY_CARDS', columnCount: 3, entranceAnimation: 'FADE_UP' },
      },
      {
        id: 'sec-sermons',
        type: 'SERMONS',
        title: 'Recent Messages',
        enabled: true,
        order: 3,
        config: { sermonsLayout: 'THREE_UP_GRID', entranceAnimation: 'FADE_UP' },
      },
      {
        id: 'sec-contact',
        type: 'CONTACT',
        title: 'We’d Love to Meet You',
        subtitle: 'Send a note to our pastoral and welcome team',
        enabled: true,
        order: 4,
        config: { backgroundColor: '#F1F5F9' },
      },
    ],
  },

  // 4. CITY PULSE KINETIC (Bold color blocks, marquee ribbon, right-to-left full drawer, carousel)
  {
    id: 'city_pulse',
    name: 'City Pulse Kinetic',
    category: 'Modern',
    tagline: 'Expressive kinetic marquee, interactive photo carousel & right-to-left drawer menu',
    heroPhoto: CHURCH_STOCK_PHOTOS.worship,
    accentFeatureLabel: 'Marquee & Kinetic Bento',
    previewGradient: 'from-neutral-900 via-orange-700 to-rose-600',
    palette: ['#18181B', '#E85D3F', '#FDF6F3', '#FFFFFF', '#18181B'],
    fontStyle: 'SANS',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#18181B', '#E85D3F', '#FDF6F3', '#FFFFFF', '#18181B'],
      headingFont: '"Bricolage Grotesque", sans-serif',
      bodyFont: '"Plus Jakarta Sans", sans-serif',
      headingSizePx: 54,
      buttonRadiusPx: 14,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'MINIMAL',
      position: 'REGULAR',
      background: 'rgba(255, 255, 255, 0.96)',
      radiusPx: 0,
      mobileDrawerSide: 'RIGHT',
      showPhone: true,
      showSocial: true,
      ctaLabel: 'Contact Us',
      ctaUrl: 'contact',
    },
    footerConfig: { ...DEFAULT_FOOTER_CONFIG, template: 'BENTO_CARDS', background: '#FDF6F3', showLogo: true },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `${churchName} — Alive in the City`,
        subtitle: 'Bold faith, warm hospitality, and practical love reaching every neighborhood.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'MOSAIC_GRID',
          imageUrl: CHURCH_STOCK_PHOTOS.worship,
          galleryUrls: [CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.fellowship, CHURCH_STOCK_PHOTOS.doors],
          buttonLabel: 'Plan Your Sunday',
          url: 'events',
          secondaryButtonLabel: 'Watch Sermons',
          secondaryButtonUrl: 'sermons',
          heightMode: '75',
          scrollDownButton: true,
          scrollDownAlign: 'LEFT',
          scrollDownStyle: 'MINIMAL_ARROW',
          entranceAnimation: 'FADE_UP',
        },
      },
      {
        id: 'sec-marquee',
        type: 'MARQUEE',
        title: 'Kinetic Statement',
        enabled: true,
        order: 1,
        config: {
          backgroundColor: '#E85D3F',
          marqueeWords: ['EVERYONE IS WELCOME', 'SUNDAY 9:30 AM & 11:15 AM', 'CITY OUTREACH', 'NEXTGEN YOUTH', 'PRAYER & HEALING'],
          marqueeSpeedSec: 22,
          marqueeDirection: 'LEFT',
          marqueePauseOnHover: true,
          marqueeStyle: 'BOLD_BAR',
        },
      },
      {
        id: 'sec-stats',
        type: 'STATS_BENTO',
        title: 'Explore Our Impact',
        subtitle: 'See how our church family is loving and serving our city together.',
        enabled: true,
        order: 2,
        config: {
          backgroundColor: '#E85D3F',
          buttonLabel: 'Get Involved',
          url: 'contact',
          statsItems: [
            { id: 'st1', value: '12k', label: 'Meals Shared', description: 'Weekly neighborhood pantry and hot family meals served.', tone: 'LIGHT' },
            { id: 'st2', value: '45%', label: 'Young Families', description: 'Thriving kids, youth, and young adult circles across our city.', tone: 'DARK' },
            { id: 'st3', value: '8+', label: 'Neighborhood Groups', description: 'Midweek homes open for prayer, Scripture, and friendship.', tone: 'ACCENT', spanFull: true },
          ],
        },
      },
      {
        id: 'sec-carousel',
        type: 'CAROUSEL',
        title: 'Stories in Motion',
        subtitle: 'Swipe through recent Sundays, baptisms, and city serve days',
        enabled: true,
        order: 3,
        config: {
          carouselSlides: [
            { id: 'c1', imageUrl: CHURCH_STOCK_PHOTOS.fellowship, title: 'Welcome Home Sundays', caption: 'Warm coffee, live worship, and real friendships every week' },
            { id: 'c2', imageUrl: CHURCH_STOCK_PHOTOS.sanctuary, title: 'Sanctuary Worship', caption: 'A space built for peace, prayer, and joyful praise' },
            { id: 'c3', imageUrl: CHURCH_STOCK_PHOTOS.doors, title: 'Open Doors All Week', caption: 'Midweek prayer, youth nights, and local care initiatives' },
          ],
        },
      },
      {
        id: 'sec-maps',
        type: 'GOOGLE_MAPS',
        title: 'Find Us Downtown',
        subtitle: address,
        enabled: true,
        order: 4,
        config: { mapAddress: address, mapHeightPx: 320, transportDirections: DEFAULT_TRANSPORT_DIRECTIONS },
      },
    ],
  },

  // 5. GRACE COLLECTIVE (Layered photography, warm Fraunces editorial, depth orbs)
  {
    id: 'grace_collective',
    name: 'Grace Collective',
    category: 'Warm',
    tagline: 'Layered editorial photography, warm espresso & alabaster palette with depth orbs',
    heroPhoto: CHURCH_STOCK_PHOTOS.doors,
    accentFeatureLabel: 'Layered Photography',
    previewGradient: 'from-stone-900 via-amber-900 to-stone-700',
    palette: ['#2E241F', '#9A6F52', '#F7F3ED', '#FFFFFF', '#231B17'],
    fontStyle: 'SERIF',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#2E241F', '#9A6F52', '#F7F3ED', '#FFFFFF', '#231B17'],
      headingFont: '"Fraunces", Georgia, serif',
      bodyFont: '"Manrope", sans-serif',
      headingSizePx: 48,
      buttonRadiusPx: 12,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'SPLIT',
      background: '#FAF8F5',
      radiusPx: 0,
      ctaLabel: 'Donate Now',
      ctaUrl: 'giving',
    },
    footerConfig: { ...DEFAULT_FOOTER_CONFIG, template: 'DIAGONAL_SPLIT', background: '#F7F3ED', showLogo: true },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `Open Doors, Open Hearts at ${churchName}`,
        subtitle: 'Walk in as a neighbor, stay as family — rooted in Scripture and generous hospitality.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'EDITORIAL_FRAME',
          imageUrl: CHURCH_STOCK_PHOTOS.doors,
          buttonLabel: 'Visit This Sunday',
          url: 'events',
          secondaryButtonLabel: 'Give Online',
          secondaryButtonUrl: 'giving',
          heightMode: '75',
          entranceAnimation: 'FADE_UP',
        },
      },
      {
        id: 'sec-textimg',
        type: 'TEXT_IMAGE',
        title: 'A Table for Every Story',
        subtitle: 'Hospitality & Belonging',
        enabled: true,
        order: 1,
        config: {
          imageUrl: CHURCH_STOCK_PHOTOS.fellowship,
          bodyText: 'We believe church is more than an hour on Sunday morning. It is shared meals, answered prayers, and walking beside one another through every season of life.',
          buttonLabel: 'Read Our Blog',
          url: 'blogs',
          layoutMode: 'SPLIT',
          imageHoverPop: true,
        },
      },
      {
        id: 'sec-people',
        type: 'PEOPLE',
        title: 'Meet Our Pastors & Team',
        subtitle: 'Servant leaders walking alongside our congregation',
        enabled: true,
        order: 2,
        config: {
          backgroundColor: '#F7F3ED',
          peopleLayout: 'ARCH_PORTRAIT',
          columnCount: 3,
          peopleItems: [
            { id: 'gc-p1', name: 'Pastor David Thomas', role: 'Senior Pastor', bio: 'Preaching grace-filled Scripture and caring for families.', photoUrl: CHURCH_STOCK_PHOTOS.sanctuary },
            { id: 'gc-p2', name: 'Grace Matthews', role: 'Worship Director', bio: 'Leading vibrant acoustic & choir worship each Sunday.', photoUrl: CHURCH_STOCK_PHOTOS.worship },
            { id: 'gc-p3', name: 'Hannah Joseph', role: 'Community Lead', bio: 'Hosting open tables, neighborhood circles, and care teams.', photoUrl: CHURCH_STOCK_PHOTOS.fellowship },
          ],
        },
      },
      {
        id: 'sec-prayer',
        type: 'PRAYER',
        title: 'How Can We Pray With You?',
        enabled: true,
        order: 3,
        config: { ...CHURCH_PRAYER_DEFAULT_CONFIG, prayerLayout: 'FLOATING_GLASS' },
      },
      {
        id: 'sec-maps',
        type: 'GOOGLE_MAPS',
        title: 'Directions & Sunday Parking',
        subtitle: address,
        enabled: true,
        order: 4,
        config: { mapAddress: address, mapHeightPx: 300, backgroundColor: '#F7F3ED', transportDirections: DEFAULT_TRANSPORT_DIRECTIONS },
      },
    ],
  },

  // 6. HARBOR & LIGHT (Architectural neutral slate, bordered grid header, calm whitespace)
  {
    id: 'harbor_light',
    name: 'Harbor & Light',
    category: 'Editorial',
    tagline: 'Architectural Nordic stone & slate aesthetic with bordered grid navigation',
    heroPhoto: CHURCH_STOCK_PHOTOS.sanctuary,
    accentFeatureLabel: 'Architectural Grid',
    previewGradient: 'from-slate-800 via-slate-700 to-sky-900',
    palette: ['#1F2D3A', '#4D6B82', '#F3F6F9', '#FFFFFF', '#16202A'],
    fontStyle: 'SANS',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#1F2D3A', '#4D6B82', '#F3F6F9', '#FFFFFF', '#16202A'],
      headingFont: '"Manrope", sans-serif',
      bodyFont: '"DM Sans", sans-serif',
      headingSizePx: 46,
      buttonRadiusPx: 8,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'BORDERED_GRID',
      background: '#FFFFFF',
      borderPx: 1,
      radiusPx: 0,
      ctaLabel: 'Plan Visit',
      ctaUrl: 'events',
    },
    footerConfig: { ...DEFAULT_FOOTER_CONFIG, template: 'EDITORIAL_CARDS', background: '#F3F6F9' },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `${churchName} — Light for the Journey`,
        subtitle: 'Biblical teaching, unhurried worship, and thoughtful community for seekers and believers.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'SPLIT_LEFT',
          imageUrl: CHURCH_STOCK_PHOTOS.sanctuary,
          buttonLabel: 'Explore Sermons',
          url: 'sermons',
          secondaryButtonLabel: 'Read Scripture',
          secondaryButtonUrl: 'bible',
          heightMode: '75',
          entranceAnimation: 'FADE_UP',
        },
      },
      {
        id: 'sec-times',
        type: 'SERVICE_TIMES',
        title: 'Sunday Worship & Classes',
        enabled: true,
        order: 1,
        config: { contentWidth: 'REGULAR' },
      },
      {
        id: 'sec-sermons',
        type: 'SERMONS',
        title: 'Teaching Archive',
        subtitle: 'Verse-by-verse messages and study guides',
        enabled: true,
        order: 2,
        config: { backgroundColor: '#F3F6F9', sermonsLayout: 'SPLIT_PLAYER' },
      },
      {
        id: 'sec-giving',
        type: 'GIVING',
        title: 'Support Our Ministry',
        enabled: true,
        order: 3,
        config: { ...CHURCH_DONATE_DEFAULT_CONFIG },
      },
      {
        id: 'sec-contact',
        type: 'CONTACT',
        title: 'Connect With Our Pastors',
        subtitle: address,
        enabled: true,
        order: 4,
        config: { backgroundColor: '#F3F6F9' },
      },
    ],
  },

  // 7. CORNERSTONE HERITAGE (Classic serif, utility bar header, structured campus focus)
  {
    id: 'cornerstone',
    name: 'Cornerstone Heritage',
    category: 'Classic',
    tagline: 'Timeless parish typography with utility service bar & arched sanctuary framing',
    heroPhoto: CHURCH_STOCK_PHOTOS.doors,
    accentFeatureLabel: 'Classic Parish Serif',
    previewGradient: 'from-slate-900 via-blue-950 to-amber-800',
    palette: ['#1E3A5F', '#B4693E', '#FAF6F0', '#FFFFFF', '#1F2937'],
    fontStyle: 'SERIF',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#1E3A5F', '#B4693E', '#FAF6F0', '#FFFFFF', '#1F2937'],
      headingFont: '"Cormorant Garamond", Georgia, serif',
      bodyFont: '"Lora", Georgia, serif',
      headingSizePx: 54,
      buttonRadiusPx: 6,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'UTILITY_BAR',
      background: '#FFFFFF',
      radiusPx: 0,
      showPhone: true,
      showSocial: true,
      ctaLabel: 'Give Online',
      ctaUrl: 'giving',
    },
    footerConfig: { ...DEFAULT_FOOTER_CONFIG, template: 'CONTACT_MAP', background: '#FAF6F0', showLogo: true },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `${churchName}`,
        subtitle: 'Faithful to the Gospel, steadfast in prayer, and welcoming every generation since day one.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'PARALLAX_COVER',
          imageUrl: CHURCH_STOCK_PHOTOS.doors,
          buttonLabel: 'Sunday Service Times',
          url: 'events',
          secondaryButtonLabel: 'Give & Support',
          secondaryButtonUrl: 'giving',
          heightMode: '75',
          shapeCategory: 'CONTAINERS',
          shapePresetId: 'cont-sanctuary-arch',
          shapeColor: '#FAF6F0',
          shapeSecondaryColor: '#B4693E',
          shapePosition: 'BACKGROUND',
        },
      },
      {
        id: 'sec-verse',
        type: 'VERSE_OF_DAY',
        title: 'Weekly Scripture Focus',
        enabled: true,
        order: 1,
        config: { backgroundColor: '#FAF6F0' },
      },
      {
        id: 'sec-times',
        type: 'SERVICE_TIMES',
        title: 'Worship Schedule',
        enabled: true,
        order: 2,
      },
      {
        id: 'sec-blogs',
        type: 'BLOGS',
        title: 'Pastoral Letters & Devotionals',
        enabled: true,
        order: 3,
        config: { backgroundColor: '#FAF6F0' },
      },
      {
        id: 'sec-maps',
        type: 'GOOGLE_MAPS',
        title: 'Visit Our Sanctuary',
        subtitle: address,
        enabled: true,
        order: 4,
        config: { mapAddress: address, mapHeightPx: 300, transportDirections: DEFAULT_TRANSPORT_DIRECTIONS },
      },
    ],
  },

  // 8. NEXTGEN CREATIVE (High contrast, bento stats, bold cards, two-row editorial header)
  {
    id: 'nextgen_creative',
    name: 'NextGen Creative',
    category: 'Worship',
    tagline: 'High-contrast modern editorial with impact bento tiles & vibrant community stream',
    heroPhoto: CHURCH_STOCK_PHOTOS.worship,
    accentFeatureLabel: 'High-Contrast & Youth',
    previewGradient: 'from-neutral-950 via-neutral-800 to-stone-700',
    palette: ['#1C1C1E', '#A68A64', '#F5F4F0', '#FFFFFF', '#141416'],
    fontStyle: 'SANS',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#1C1C1E', '#A68A64', '#F5F4F0', '#FFFFFF', '#141416'],
      headingFont: '"Oswald", sans-serif',
      bodyFont: '"DM Sans", sans-serif',
      headingSizePx: 54,
      buttonRadiusPx: 10,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'TWO_ROW_BOLD',
      background: '#FFFFFF',
      radiusPx: 0,
      showSocial: true,
      showSignIn: true,
      ctaLabel: 'Join Sunday',
      ctaUrl: 'events',
    },
    footerConfig: { ...DEFAULT_FOOTER_CONFIG, template: 'MULTI_COLUMN', background: '#141416', showLogo: true },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `BUILT FOR THIS GENERATION — ${churchName}`,
        subtitle: 'Passionate worship, real conversations, and a welcoming home for students, young adults, and families.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'CAROUSEL_HERO',
          imageUrl: CHURCH_STOCK_PHOTOS.worship,
          galleryUrls: [CHURCH_STOCK_PHOTOS.worship, CHURCH_STOCK_PHOTOS.fellowship, CHURCH_STOCK_PHOTOS.sanctuary],
          buttonLabel: 'Watch Live',
          url: 'sermons',
          secondaryButtonLabel: 'Explore Events',
          secondaryButtonUrl: 'events',
          heightMode: '75',
        },
      },
      {
        id: 'sec-stats',
        type: 'STATS_BENTO',
        title: 'Growing Together',
        subtitle: 'Every number represents a real life discovering grace and purpose.',
        enabled: true,
        order: 1,
        config: {
          backgroundColor: '#1C1C1E',
          buttonLabel: 'Join a Group',
          url: 'contact',
          statsItems: [
            { id: 'ng1', value: '3', label: 'Sunday Gatherings', description: '9:00 AM, 10:45 AM & 5:30 PM Evening Worship.', tone: 'LIGHT' },
            { id: 'ng2', value: '240+', label: 'Youth & Students', description: 'Friday nights packed with worship, games, and mentors.', tone: 'DARK' },
            { id: 'ng3', value: '100%', label: 'Welcome As You Are', description: 'No matter your story, you have a seat in this house.', tone: 'ACCENT', spanFull: true },
          ],
        },
      },
      {
        id: 'sec-events',
        type: 'EVENTS',
        title: 'What’s Happening Next',
        enabled: true,
        order: 2,
        config: { eventsLayout: 'FEATURED_BANNER' },
      },
      {
        id: 'sec-sermons',
        type: 'SERMONS',
        title: 'Recent Messages',
        enabled: true,
        order: 3,
        config: { backgroundColor: '#F5F4F0', sermonsLayout: 'THREE_UP_GRID' },
      },
      {
        id: 'sec-maps',
        type: 'GOOGLE_MAPS',
        title: 'Campus & Directions',
        subtitle: address,
        enabled: true,
        order: 4,
        config: { mapAddress: address, mapHeightPx: 300, transportDirections: DEFAULT_TRANSPORT_DIRECTIONS },
      },
    ],
  },

  // 9. STILL WATERS MINIMAL (Quiet linen & olive, gallery minimalism, Bible & prayer emphasis)
  {
    id: 'still_waters',
    name: 'Still Waters Minimal',
    category: 'Editorial',
    tagline: 'Quiet linen & olive palette with spacious gallery rhythm and Scripture focus',
    heroPhoto: CHURCH_STOCK_PHOTOS.bible,
    accentFeatureLabel: 'Serene Minimalism',
    previewGradient: 'from-stone-700 via-olive-800 to-stone-600',
    palette: ['#3A4733', '#7A8C6E', '#F6F5EE', '#FFFFFF', '#262E22'],
    fontStyle: 'EDITORIAL',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#3A4733', '#7A8C6E', '#F6F5EE', '#FFFFFF', '#262E22'],
      headingFont: '"Lora", Georgia, serif',
      bodyFont: '"DM Sans", sans-serif',
      headingSizePx: 44,
      buttonRadiusPx: 999,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'STACKED_CENTER',
      background: '#FFFFFF',
      borderPx: 1,
      radiusPx: 0,
      ctaLabel: 'Prayer Box',
      ctaUrl: 'prayer',
    },
    footerConfig: { ...DEFAULT_FOOTER_CONFIG, template: 'MINIMAL', background: '#F6F5EE' },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `Peace & Presence at ${churchName}`,
        subtitle: 'Slow down, open the Scriptures, and find rest for your soul in community.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'MINIMAL_TYPE',
          imageUrl: CHURCH_STOCK_PHOTOS.bible,
          buttonLabel: 'Open Bible Reader',
          url: 'bible',
          secondaryButtonLabel: 'Share a Prayer',
          secondaryButtonUrl: 'prayer',
          heightMode: 'AUTO',
        },
      },
      {
        id: 'sec-verse',
        type: 'VERSE_OF_DAY',
        title: 'Daily Meditation',
        enabled: true,
        order: 1,
        config: { backgroundColor: '#F6F5EE' },
      },
      {
        id: 'sec-faq',
        type: 'TEXT_HTML',
        title: 'First-Time Visitor Questions',
        subtitle: 'Simple answers before you join us this Sunday',
        enabled: true,
        order: 2,
        config: {
          layoutMode: 'SPLIT',
          faqItems: [
            { id: 'sw-f1', question: 'What time are Sunday gatherings?', answer: 'We worship together at 9:00 AM and 11:00 AM in the Main Sanctuary.' },
            { id: 'sw-f2', question: 'What is available for kids?', answer: 'Safe, joyful Sunday School classes are open for ages 1–12 during both services.' },
            { id: 'sw-f3', question: 'How can I meet a pastor?', answer: 'Say hello after worship or book a coffee conversation right through our website.' },
          ],
        },
      },
      {
        id: 'sec-prayer',
        type: 'PRAYER',
        title: 'Quiet Prayer Wall',
        enabled: true,
        order: 3,
        config: { ...CHURCH_PRAYER_DEFAULT_CONFIG, prayerLayout: 'MINIMAL_WALL', backgroundColor: '#F6F5EE' },
      },
      {
        id: 'sec-maps',
        type: 'GOOGLE_MAPS',
        title: 'Find Our Sanctuary',
        subtitle: address,
        enabled: true,
        order: 4,
        config: { mapAddress: address, mapHeightPx: 280, transportDirections: DEFAULT_TRANSPORT_DIRECTIONS },
      },
    ],
  },

  // 10. GLOBAL OUTREACH (Bento impact stats, campus map + transport accordion, outreach giving)
  {
    id: 'global_outreach',
    name: 'Global Outreach',
    category: 'Warm',
    tagline: 'Mission-driven bento stats, campus transit directions & generous outreach cards',
    heroPhoto: CHURCH_STOCK_PHOTOS.fellowship,
    accentFeatureLabel: 'Outreach & Bento Stats',
    previewGradient: 'from-orange-700 via-amber-700 to-stone-800',
    palette: ['#18181B', '#E85D3F', '#FFF6F2', '#FFFFFF', '#18181B'],
    fontStyle: 'SANS',
    themeTokens: {
      ...DEFAULT_THEME_TOKENS,
      palette: ['#18181B', '#E85D3F', '#FFF6F2', '#FFFFFF', '#18181B'],
      headingFont: '"Plus Jakarta Sans", sans-serif',
      bodyFont: '"DM Sans", sans-serif',
      headingSizePx: 48,
      buttonRadiusPx: 14,
    },
    headerConfig: {
      ...DEFAULT_HEADER_CONFIG,
      template: 'FLOATING',
      position: 'REGULAR',
      background: '#FFFFFF',
      radiusPx: 999,
      showPhone: true,
      showSocial: true,
      showSearch: true,
      showSignIn: true,
      ctaLabel: 'Contact Us',
      ctaUrl: 'contact',
    },
    footerConfig: { ...DEFAULT_FOOTER_CONFIG, template: 'BENTO_CARDS', background: '#FFF6F2' },
    buildSections: (churchName, address) => [
      {
        id: 'sec-hero',
        type: 'HERO',
        title: `${churchName} — Serving Near & Far`,
        subtitle: 'Equipping everyday people to bring practical compassion, hope, and the Gospel to our city and beyond.',
        enabled: true,
        order: 0,
        config: {
          heroLayout: 'CENTER_OVERLAY',
          imageUrl: CHURCH_STOCK_PHOTOS.fellowship,
          buttonLabel: 'Explore Outreach',
          url: 'events',
          secondaryButtonLabel: 'Give to Missions',
          secondaryButtonUrl: 'giving',
          heightMode: '75',
          scrollDownButton: true,
          scrollDownAlign: 'CENTER',
          scrollDownStyle: 'CHEVRON_CIRCLE',
        },
      },
      {
        id: 'sec-stats',
        type: 'STATS_BENTO',
        title: 'Explore Our Key Statistics',
        subtitle: 'An in-depth look at the lives touched through worship, outreach, and generous community.',
        enabled: true,
        order: 1,
        config: {
          backgroundColor: '#E85D3F',
          buttonLabel: 'Learn More',
          url: 'giving',
          statsItems: [
            { id: 'go1', value: '12k', label: 'Church Services & Care', description: 'Meaningful worship, pastoral care, and food pantry visits this year.', tone: 'LIGHT' },
            { id: 'go2', value: '45%', label: 'New Families Welcomed', description: 'Growing outreach welcoming new believers into vibrant small groups.', tone: 'DARK' },
            { id: 'go3', value: '8+', label: 'Global & Local Missions', description: 'Active community centers, youth scholarships, and clean-water partners.', tone: 'ACCENT', spanFull: true },
          ],
        },
      },
      {
        id: 'sec-giving',
        type: 'GIVING',
        title: 'Partner With Global Missions',
        subtitle: '100% of outreach gifts go directly toward local families and mission partners',
        enabled: true,
        order: 2,
        config: { ...CHURCH_DONATE_DEFAULT_CONFIG, backgroundColor: '#FFF6F2' },
      },
      {
        id: 'sec-maps',
        type: 'GOOGLE_MAPS',
        title: 'Plan Your Visit & Directions',
        subtitle: address,
        enabled: true,
        order: 3,
        config: { mapAddress: address, mapHeightPx: 340, transportDirections: DEFAULT_TRANSPORT_DIRECTIONS },
      },
      {
        id: 'sec-contact',
        type: 'CONTACT',
        title: 'Reach Out to Our Team',
        subtitle: 'Questions about volunteering, missions, or Sunday visits? Write to us.',
        enabled: true,
        order: 4,
        config: { backgroundColor: '#FFF6F2' },
      },
    ],
  },
];

// Backward-compatible map for previously saved template IDs
const LEGACY_WEBSITE_TEMPLATE_MAP: Record<string, PortalWebsiteTemplateId> = {
  modern: 'glass_house',
  warm: 'grace_collective',
  minimal: 'still_waters',
  citylight: 'city_pulse',
  heritage: 'cornerstone',
  olive_chapel: 'still_waters',
  harbor_hope: 'harbor_light',
  cathedral_stone: 'sanctuary',
  youth_pulse: 'nextgen_creative',
  harvest_family: 'global_outreach',
  revival_night: 'cinematic_worship',
};

export function resolveWebsiteTemplate(id?: string): ChurchWebsiteTemplatePreset {
  if (!id) return CHURCH_WEBSITE_TEMPLATES[1];
  const direct = CHURCH_WEBSITE_TEMPLATES.find(t => t.id === id);
  if (direct) return direct;
  const mappedId = LEGACY_WEBSITE_TEMPLATE_MAP[id];
  if (mappedId) {
    const mapped = CHURCH_WEBSITE_TEMPLATES.find(t => t.id === mappedId);
    if (mapped) return mapped;
  }
  return CHURCH_WEBSITE_TEMPLATES[1];
}

export interface WebsiteSectionTile {
  type: PortalBlockType;
  label: string;
  category: 'STRUCTURE' | 'CHURCH' | 'COMMUNITY';
  defaultTitle: string;
  defaultSubtitle?: string;
  defaultConfig?: PortalWebsiteSection['config'];
}

export const WEBSITE_SECTION_TILES: WebsiteSectionTile[] = [
  { type: 'HERO', label: 'Intro Hero', category: 'STRUCTURE', defaultTitle: 'Welcome Home This Sunday', defaultSubtitle: 'Worship, scripture, and genuine community', defaultConfig: { imageUrl: CHURCH_STOCK_PHOTOS.sanctuary, buttonLabel: 'Plan a Visit', url: 'events', secondaryButtonLabel: 'Donate', secondaryButtonUrl: 'giving', heightMode: '75', scrollDownButton: true, scrollDownAlign: 'CENTER', scrollDownStyle: 'CHEVRON_CIRCLE', entranceAnimation: 'FADE_UP' } },
  { type: 'STATS_BENTO', label: 'Stats Bento', category: 'STRUCTURE', defaultTitle: 'Explore Our Key Statistics', defaultSubtitle: 'The numbers behind our church mission and community care.', defaultConfig: { backgroundColor: '#E85D3F', buttonLabel: 'Learn More', url: 'giving', statsItems: [{ id: 's1', value: '12k', label: 'Church Services', description: 'Meaningful worship and community gatherings every year.', tone: 'LIGHT' }, { id: 's2', value: '45%', label: 'New Families', description: 'Growing fellowship of newcomers finding a church home.', tone: 'DARK' }, { id: 's3', value: '8+', label: 'Ministry Groups', description: 'Active small groups, youth nights, and local care teams.', tone: 'ACCENT', spanFull: true }] } },
  { type: 'CAROUSEL', label: 'Photo Carousel', category: 'STRUCTURE', defaultTitle: 'Church Moments', defaultSubtitle: 'Swipe through highlights from Sunday worship and fellowship', defaultConfig: { carouselSlides: [{ id: 'cs1', imageUrl: CHURCH_STOCK_PHOTOS.worship, title: 'Sunday Worship', caption: 'Vibrant worship every Sunday morning' }, { id: 'cs2', imageUrl: CHURCH_STOCK_PHOTOS.fellowship, title: 'Community Coffee', caption: 'Stay and connect after service' }, { id: 'cs3', imageUrl: CHURCH_STOCK_PHOTOS.bible, title: 'Scripture Study', caption: 'Midweek Bible circles in neighborhood homes' }] } },
  { type: 'MARQUEE', label: 'Marquee Strip', category: 'STRUCTURE', defaultTitle: 'Scrolling Statement', defaultConfig: { marqueeWords: ['SUNDAY WORSHIP 9AM & 11AM', 'ALL ARE WELCOME', 'KIDS & YOUTH', 'SMALL GROUPS', 'LOVE GOD · LOVE PEOPLE'], marqueeSpeedSec: 24 } },
  { type: 'GIVING', label: 'Donate / Giving', category: 'CHURCH', defaultTitle: 'Tithes & Offerings', defaultSubtitle: 'Simple, faithful giving connected directly to church funds', defaultConfig: { ...CHURCH_DONATE_DEFAULT_CONFIG } },
  { type: 'PRAYER', label: 'Prayer Box', category: 'CHURCH', defaultTitle: 'Church Prayer Box', defaultSubtitle: 'Submit a confidential or community prayer request', defaultConfig: { ...CHURCH_PRAYER_DEFAULT_CONFIG } },
  { type: 'COLUMNS', label: 'Columns', category: 'STRUCTURE', defaultTitle: 'Our Core Ministries', defaultSubtitle: 'Find your place to grow and serve', defaultConfig: { columnCount: 3, columnRadiusPx: 14, columnBorderPx: 1, entranceAnimation: 'FADE_UP', columnsData: [{ id: 'c1', title: 'Kids & Youth', body: 'Safe, joyful biblical teaching for every age group every Sunday.' }, { id: 'c2', title: 'Small Groups', body: 'Midweek fellowship and scripture study in homes across our city.' }, { id: 'c3', title: 'Local Outreach', body: 'Serving our neighbors with food drives, mentoring, and care.' }] } },
  { type: 'TEXT_IMAGE', label: 'Text & Image', category: 'STRUCTURE', defaultTitle: 'Who We Are', defaultSubtitle: 'Our mission and values', defaultConfig: { imageUrl: CHURCH_STOCK_PHOTOS.fellowship, bodyText: 'We exist to love God, love people, and serve our community with grace. Every Sunday is designed to be welcoming for both longtime believers and first-time guests.', buttonLabel: 'Learn More', url: 'blogs', layoutMode: 'SPLIT', imageHoverPop: true, entranceAnimation: 'FADE_UP' } },
  { type: 'SERMONS', label: 'Sermons', category: 'CHURCH', defaultTitle: 'Latest Sermons', defaultSubtitle: 'Watch or listen to recent Sunday messages', defaultConfig: { entranceAnimation: 'FADE_UP' } },
  { type: 'LIVE_STREAMING', label: 'Live Stream', category: 'CHURCH', defaultTitle: 'Watch Sunday Live', defaultSubtitle: 'Join our sanctuary livestream from anywhere' },
  { type: 'EVENTS', label: 'Events', category: 'CHURCH', defaultTitle: 'Upcoming Events', defaultSubtitle: 'Gatherings, classes, and outreach nights', defaultConfig: { entranceAnimation: 'FADE_UP' } },
  { type: 'SERVICE_TIMES', label: 'Service Times', category: 'CHURCH', defaultTitle: 'Service Times & Campus', defaultConfig: { entranceAnimation: 'FADE_UP' } },
  { type: 'PEOPLE', label: 'People & Staff', category: 'CHURCH', defaultTitle: 'Meet Our Leadership', defaultSubtitle: 'Pastors, elders, and ministry leaders', defaultConfig: { columnCount: 3 } },
  { type: 'PHOTO', label: 'Shape Image', category: 'STRUCTURE', defaultTitle: 'Church Moments', defaultSubtitle: 'Highlights from worship and community life', defaultConfig: { imageUrl: CHURCH_STOCK_PHOTOS.sanctuary, imageFit: 'CONTAIN', imageShape: 'ROUNDED', imageHoverPop: true, imageLightbox: false } },
  { type: 'TEXT_HTML', label: 'Text Block', category: 'STRUCTURE', defaultTitle: 'Community Announcement', defaultConfig: { bodyText: 'Share a pastoral welcome, ministry highlight, or weekly bulletin note here.' } },
  { type: 'CONTACT', label: 'Contact Us', category: 'COMMUNITY', defaultTitle: 'Contact Us', defaultSubtitle: 'We’d love to hear from you — send our team a message' },
  { type: 'FORM', label: 'Forms', category: 'COMMUNITY', defaultTitle: 'Connect With Us', defaultSubtitle: 'Fill out a church form or visitor card' },
  { type: 'APPOINTMENTS', label: 'Appointments', category: 'CHURCH', defaultTitle: 'Pastoral Appointments', defaultSubtitle: 'Request a meeting, counseling, or home visit' },
  { type: 'VERSE_OF_DAY', label: 'Verse of Day', category: 'CHURCH', defaultTitle: 'Daily Scripture' },
  { type: 'GOOGLE_MAPS', label: 'Campus Map', category: 'COMMUNITY', defaultTitle: 'Find Us This Sunday', defaultConfig: { mapHeightPx: 320, transportDirections: DEFAULT_TRANSPORT_DIRECTIONS } },
  { type: 'BLOGS', label: 'Blogs', category: 'COMMUNITY', defaultTitle: 'Pastoral Blog', defaultSubtitle: 'Weekly devotionals and church stories' },
  { type: 'SOCIAL_LINKS', label: 'Social', category: 'COMMUNITY', defaultTitle: 'Follow Our Church', defaultConfig: { socialLinks: DEFAULT_SOCIAL_NETWORKS, socialLayout: 'DISK', socialAlign: 'CENTER', socialSizePx: 40, socialUseBrandColor: true } },
];

export interface InnerElementTile {
  type: PortalInnerBlockType;
  label: string;
  slashKey: string;
  createDefault: (address?: string) => PortalInnerBlock;
}

export const WEBSITE_INNER_TILES: InnerElementTile[] = [
  { type: 'TEXT', label: 'Text', slashKey: 'text', createDefault: () => ({ id: `in-${Date.now()}`, type: 'TEXT', text: 'Write your paragraph or announcement here. Double-click to edit.', widthPct: 100, snapToGrid: true }) },
  { type: 'BUTTON', label: 'Button', slashKey: 'button', createDefault: () => ({ id: `in-${Date.now()}`, type: 'BUTTON', buttonLabel: 'Donate Now', buttonUrl: 'giving', buttonType: 'PRIMARY', buttonSize: 'MD', buttonShape: 'DEFAULT', snapToGrid: true }) },
  { type: 'DONATION_INLINE', label: 'Donate Box', slashKey: 'donate', createDefault: () => ({ id: `in-${Date.now()}`, type: 'DONATION_INLINE', title: 'Quick Tithe & Offering', snapToGrid: true }) },
  { type: 'SEPARATOR', label: 'Separator', slashKey: 'divider', createDefault: () => ({ id: `in-${Date.now()}`, type: 'SEPARATOR', snapToGrid: true }) },
  { type: 'IMAGE', label: 'Image', slashKey: 'image', createDefault: () => ({ id: `in-${Date.now()}`, type: 'IMAGE', title: 'Church Photo', imageUrl: CHURCH_STOCK_PHOTOS.fellowship, imageFit: 'CONTAIN', transparentBg: true, snapToGrid: true }) },
  { type: 'VIDEO', label: 'Video', slashKey: 'video', createDefault: () => ({ id: `in-${Date.now()}`, type: 'VIDEO', title: 'Featured Video', videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', snapToGrid: true }) },
  { type: 'ACCORDION', label: 'FAQ', slashKey: 'accordion', createDefault: () => ({ id: `in-${Date.now()}`, type: 'ACCORDION', title: 'Frequently Asked Questions', items: [{ id: 'a1', title: 'What should I wear on Sunday?', detail: 'Come as you are — casual or formal, everyone is welcome.' }, { id: 'a2', title: 'Is kids ministry available?', detail: 'Yes! Safe check-in is open 20 minutes before every service.' }], snapToGrid: true }) },
  { type: 'ALERT', label: 'Notice', slashKey: 'alert', createDefault: () => ({ id: `in-${Date.now()}`, type: 'ALERT', title: 'Sunday Notice', text: 'Midweek prayer night starts at 7:00 PM in the Main Sanctuary.', alertTone: 'INFO', snapToGrid: true }) },
  { type: 'ICON_LIST', label: 'Icon List', slashKey: 'list', createDefault: () => ({ id: `in-${Date.now()}`, type: 'ICON_LIST', items: [{ id: 'i1', title: 'Free Visitor Parking', detail: 'Reserved spots near the main entrance' }, { id: 'i2', title: 'Kids Check-In Kiosk', detail: 'Secure parent pickup tags for ages 1–12' }], snapToGrid: true }) },
  { type: 'CARD', label: 'Card', slashKey: 'card', createDefault: () => ({ id: `in-${Date.now()}`, type: 'CARD', title: 'New Here?', text: 'Stop by our Welcome Desk after service for coffee and a gift bag.', buttonLabel: 'Plan Visit', buttonUrl: 'events', snapToGrid: true }) },
  { type: 'BLOCKQUOTE', label: 'Scripture', slashKey: 'verse', createDefault: () => ({ id: `in-${Date.now()}`, type: 'BLOCKQUOTE', title: 'Psalms 23:1', text: 'The Lord is my shepherd; I shall not want.', snapToGrid: true }) },
  { type: 'PROGRESS_BAR', label: 'Giving Goal', slashKey: 'progress', createDefault: () => ({ id: `in-${Date.now()}`, type: 'PROGRESS_BAR', progressLabel: 'Sanctuary Outreach Fund', progressCurrent: 68, progressGoal: 100, snapToGrid: true }) },
  { type: 'COUNTER', label: 'Impact Stat', slashKey: 'counter', createDefault: () => ({ id: `in-${Date.now()}`, type: 'COUNTER', counterValue: '450+', counterLabel: 'Families Served This Year', snapToGrid: true }) },
  { type: 'FORM', label: 'Connect Form', slashKey: 'form', createDefault: () => ({ id: `in-${Date.now()}`, type: 'FORM', title: 'Quick Connect Form', snapToGrid: true }) },
  { type: 'COUNTDOWN', label: 'Countdown', slashKey: 'countdown', createDefault: () => ({ id: `in-${Date.now()}`, type: 'COUNTDOWN', countdownTitle: 'Next Sunday Service', countdownDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10), snapToGrid: true }) },
  { type: 'MAP', label: 'Map', slashKey: 'map', createDefault: (addr) => ({ id: `in-${Date.now()}`, type: 'MAP', mapAddress: addr || '124 Sanctuary Way', snapToGrid: true }) },
  { type: 'APPOINTMENT_BTN', label: 'Appointment', slashKey: 'appointment', createDefault: () => ({ id: `in-${Date.now()}`, type: 'APPOINTMENT_BTN', buttonLabel: 'Book Pastoral Meeting', text: 'Meet with a pastor for prayer, counseling, or baptism.', snapToGrid: true }) },
  { type: 'SHARE', label: 'Share', slashKey: 'share', createDefault: () => ({ id: `in-${Date.now()}`, type: 'SHARE', title: 'Invite a Friend', snapToGrid: true }) },
  { type: 'SOCIAL_MEDIA', label: 'Social Links', slashKey: 'social', createDefault: () => ({ id: `in-${Date.now()}`, type: 'SOCIAL_MEDIA', title: 'Connect Online', snapToGrid: true }) },
  { type: 'EMBED_CODE', label: 'Embed HTML', slashKey: 'embed', createDefault: () => ({ id: `in-${Date.now()}`, type: 'EMBED_CODE', title: 'Custom Embed', embedHtml: '<p style="font-size:14px;">Custom church announcement or embed widget.</p>', snapToGrid: true }) },
];

export function normalizeWebsiteSiteConfig(
  cfg: PortalSiteConfig
): PortalSiteConfig & {
  headerConfig: PortalHeaderConfig;
  footerConfig: PortalFooterConfig;
  themeTokens: PortalThemeTokens;
} {
  const tpl = resolveWebsiteTemplate(cfg.websiteTemplate);

  const mergedTheme: PortalThemeTokens = {
    ...DEFAULT_THEME_TOKENS,
    ...tpl.themeTokens,
    ...(cfg.themeTokens || {}),
    palette: (cfg.themeTokens?.palette || [
      cfg.primaryColor || tpl.palette[0],
      cfg.accentColor || tpl.palette[1],
      tpl.palette[2],
      tpl.palette[3],
      tpl.palette[4],
    ]) as [string, string, string, string, string],
  };

  const mergedHeader: PortalHeaderConfig = {
    ...DEFAULT_HEADER_CONFIG,
    ...tpl.headerConfig,
    ...(cfg.headerConfig || {}),
  };

  const mergedFooter: PortalFooterConfig = {
    ...DEFAULT_FOOTER_CONFIG,
    ...tpl.footerConfig,
    ...(cfg.footerConfig || {}),
  };

  return {
    ...cfg,
    websiteTemplate: tpl.id,
    headerConfig: mergedHeader,
    footerConfig: mergedFooter,
    themeTokens: mergedTheme,
  };
}
