import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Plus,
  Printer,
  Upload,
  Check,
  Search,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  RotateCcw,
  UserPlus,
  Users,
  BookOpen,
  Sparkles,
  Maximize2,
  Minimize2,
  Edit3,
  Eye,
  EyeOff,
  Sliders,
  LayoutTemplate,
  ZoomIn,
  ZoomOut,
  Link2,
  FileText,
  Type,
  Image as ImageIcon,
  Layers,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Lock,
  Unlock,
  Copy,
  Share2,
  Download,
  Move,
  RotateCw,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Send,
  GripVertical,
  Undo2,
  Redo2,
  Settings,
  Filter as FilterIcon,
  ClipboardPaste,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  Maximize,
  ChevronsUp,
  ChevronsDown,
  MoveHorizontal,
  Contrast,
  MoreVertical,
  Save,
  FlipHorizontal2,
  FlipVertical2,
  AlertCircle,
} from 'lucide-react';
import {
  Member,
  AppSettings,
  CertificateBrandingConfig,
  CertificateCategoryType,
  ChurchCertificateTemplate,
  IssuedCertificateRecord,
} from '../types';
import { getMemberResolvedTitles } from '../utils/memberTitles';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { PageTopActions } from './BulkActionSystem';
import { VariableInsertDropdown } from './EmailDesignerBuilder';
import ActionMenu from './ActionMenu';
import { formatAppDate, triggerHaptic } from '../constants';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { jsPDF } from 'jspdf';

if (typeof window !== 'undefined' && pdfjsLib?.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

interface CertificatesManagerProps {
  members: Member[];
  settings?: AppSettings;
  churchName: string;
  churchLogo?: string;
  initialMemberId?: string | null;
  initialCategory?: CertificateCategoryType;
  returnToMemberName?: string | null;
  onReturnToMemberProfile?: () => void;
  bibleLanguage?: string;
  bibleVersion?: string;
  defaultBiblePrimaryLang?: string;
  defaultBibleVersionCode?: string;
  defaultSecondaryBibleEnabled?: boolean;
  defaultSecondaryBibleLang?: string;
  defaultSecondaryBibleVersionCode?: string;
}

const BRANDING_STORAGE_KEY = 'cfb_certificate_branding_v1';
const TEMPLATES_STORAGE_KEY = 'cfb_certificate_templates_v2';
const CERT_CATEGORIES_STORAGE_KEY = 'cfb_certificate_custom_categories_v1';
const ISSUED_CERTIFICATES_STORAGE_KEY = 'cfb_issued_certificates_v1';
const SIGNATORY_ROLES_STORAGE_KEY = 'cfb_certificate_signatory_roles_v1';

export interface NamedLogoAsset {
  id: string;
  label: string;
  dataUrl: string;
}

export interface MemberLinkedSignature {
  id: string;
  memberId?: string;
  memberName: string;
  role: string;
  imageDataUrl: string;
}

export interface ExtendedCertificateBranding extends CertificateBrandingConfig {
  secondSignatoryName?: string;
  secondSignatoryTitle?: string;
  secondSignatureDataUrl?: string;
  uploadedLogos?: NamedLogoAsset[];
  memberSignatures?: MemberLinkedSignature[];
  churchNames?: string[];
  churchPhones?: string[];
  churchAddresses?: string[];
  primarySignatoryMemberId?: string;
  secondSignatoryMemberId?: string;
}

export interface ExtendedCertificateTemplate extends ChurchCertificateTemplate {
  introLine?: string;
  borderPresetId?: string;
  showCertNumber?: boolean;
  showDob?: boolean;
  showBaptismDate?: boolean;
  showEventDate?: boolean;
  showParents?: boolean;
  showSecondSignature?: boolean;
  customLogoDataUrl?: string;
  customSignatureDataUrl?: string;
  customSecondSignatureDataUrl?: string;
  customBackgroundUrl?: string;
  naturalWidth?: number;
  naturalHeight?: number;
}

interface RecipientQueueItem {
  id: string;
  memberId?: string;
  name: string;
  dob?: string;
  baptismDate?: string;
  parentsNames?: string;
  certificateNumber: string;
  isCustomNonMember?: boolean;
}

type CertificateBlockId =
  | 'CHURCH_LOGO'
  | 'CHURCH_HEADER'
  | 'CHURCH_ADDRESS'
  | 'CHURCH_PHONE'
  | 'SUBTITLE'
  | 'CERTIFIES_LINE'
  | 'RECIPIENT_NAME'
  | 'BODY_TEXT'
  | 'SCRIPTURE'
  | 'DATE_ISSUED'
  | 'SECOND_SIGNATURE'
  | 'FOOTER_SIGNATURES';

const ALL_CERTIFICATE_BLOCK_IDS: CertificateBlockId[] = [
  'CHURCH_LOGO',
  'CHURCH_HEADER',
  'CHURCH_ADDRESS',
  'CHURCH_PHONE',
  'SUBTITLE',
  'CERTIFIES_LINE',
  'RECIPIENT_NAME',
  'BODY_TEXT',
  'SCRIPTURE',
  'DATE_ISSUED',
  'SECOND_SIGNATURE',
  'FOOTER_SIGNATURES',
];

type TextCaseMode = 'DEFAULT' | 'UPPERCASE' | 'LOWERCASE' | 'TITLE_CASE';

interface BlockStyleState {
  x: number;
  y: number;
  boxWidth?: number;
  boxHeight?: number;
  baseHeight?: number;
  fontSize: number;
  fontFamily?: string;
  color?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  textCase?: TextCaseMode;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  letterSpacing?: number;
  lineHeight?: number;
  opacity?: number;
  rotation?: number;
  scale?: number;
  zIndex?: number;
  locked?: boolean;
  hidden?: boolean;
  groupId?: string;
  // Media / Image element formatting properties (Canva-style)
  mediaFilter?: 'none' | 'grayscale' | 'warm' | 'cool' | 'crisp' | 'sepia' | 'vivid';
  strokeStyle?: 'none' | 'solid' | 'dashed' | 'dotted';
  strokeWidth?: number;
  strokeColor?: string;
  borderRadius?: number;
  shadow?: 'none' | 'soft' | 'elevated';
  flipH?: boolean;
  flipV?: boolean;
  objectFit?: 'contain' | 'cover';
}

const MEDIA_FILTER_CSS: Record<string, string> = {
  none: 'none',
  grayscale: 'grayscale(100%)',
  warm: 'sepia(28%) saturate(125%) brightness(102%)',
  cool: 'hue-rotate(15deg) saturate(110%) contrast(104%)',
  crisp: 'contrast(120%) saturate(112%)',
  sepia: 'sepia(78%) contrast(104%)',
  vivid: 'saturate(155%) contrast(108%)',
};

const MEDIA_FILTER_OPTIONS: Array<{
  value: NonNullable<BlockStyleState['mediaFilter']>;
  label: string;
}> = [
  { value: 'none', label: 'Original' },
  { value: 'crisp', label: 'Crisp' },
  { value: 'warm', label: 'Warm' },
  { value: 'cool', label: 'Cool' },
  { value: 'vivid', label: 'Vivid' },
  { value: 'sepia', label: 'Sepia' },
  { value: 'grayscale', label: 'B&W' },
];

const BLOCK_TO_EDIT_PANEL: Record<
  CertificateBlockId,
  | 'TEMPLATE'
  | 'RECIPIENT'
  | 'TEXT_STYLE'
  | 'WORDING'
  | 'BRANDING'
  | 'BACKGROUND'
  | 'CANVA'
  | 'SETTINGS'
> = {
  CHURCH_LOGO: 'BRANDING',
  CHURCH_HEADER: 'BRANDING',
  CHURCH_ADDRESS: 'BRANDING',
  CHURCH_PHONE: 'BRANDING',
  SUBTITLE: 'WORDING',
  CERTIFIES_LINE: 'WORDING',
  RECIPIENT_NAME: 'RECIPIENT',
  BODY_TEXT: 'WORDING',
  SCRIPTURE: 'WORDING',
  DATE_ISSUED: 'RECIPIENT',
  SECOND_SIGNATURE: 'RECIPIENT',
  FOOTER_SIGNATURES: 'RECIPIENT',
};

const BLOCK_LABELS: Record<CertificateBlockId, string> = {
  CHURCH_LOGO: 'Logo',
  CHURCH_HEADER: 'Church Name',
  CHURCH_ADDRESS: 'Church Address',
  CHURCH_PHONE: 'Church Phone Number',
  SUBTITLE: 'Certificate Subtitle',
  CERTIFIES_LINE: 'Introductory Line',
  RECIPIENT_NAME: 'Recipient Name',
  BODY_TEXT: 'Certificate Wording',
  SCRIPTURE: 'Bible Verse Quote',
  DATE_ISSUED: 'Date Issued & Cert #',
  SECOND_SIGNATURE: 'Second Signatory',
  FOOTER_SIGNATURES: 'Primary Pastor Signature',
};

const DEFAULT_BLOCK_STYLES: Record<CertificateBlockId, BlockStyleState> = {
  CHURCH_LOGO: {
    x: 0,
    y: 0,
    fontSize: 48,
    textAlign: 'center',
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 12,
  },
  CHURCH_HEADER: {
    x: 0,
    y: 0,
    fontSize: 24,
    fontFamily: "'Cinzel', 'Georgia', 'Times New Roman', serif",
    textAlign: 'center',
    textCase: 'UPPERCASE',
    bold: true,
    letterSpacing: 2,
    lineHeight: 1.25,
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 11,
  },
  CHURCH_ADDRESS: {
    x: 0,
    y: 0,
    fontSize: 11,
    fontFamily: "'Georgia', 'Times New Roman', serif",
    textAlign: 'center',
    textCase: 'DEFAULT',
    letterSpacing: 0.4,
    lineHeight: 1.35,
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 10,
  },
  CHURCH_PHONE: {
    x: 0,
    y: 0,
    fontSize: 11,
    fontFamily: "'Georgia', 'Times New Roman', serif",
    textAlign: 'center',
    textCase: 'DEFAULT',
    letterSpacing: 0.4,
    lineHeight: 1.35,
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 9,
  },
  SUBTITLE: {
    x: 0,
    y: 0,
    fontSize: 14,
    fontFamily: "'Georgia', 'Times New Roman', serif",
    textAlign: 'center',
    textCase: 'UPPERCASE',
    bold: true,
    letterSpacing: 3,
    lineHeight: 1.3,
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 8,
  },
  CERTIFIES_LINE: {
    x: 0,
    y: 0,
    fontSize: 14,
    fontFamily: "'Palatino Linotype', 'Book Antiqua', serif",
    textAlign: 'center',
    textCase: 'DEFAULT',
    italic: true,
    letterSpacing: 0.3,
    lineHeight: 1.4,
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 7,
  },
  RECIPIENT_NAME: {
    x: 0,
    y: 0,
    fontSize: 36,
    fontFamily: "'Palatino Linotype', 'Georgia', serif",
    textAlign: 'center',
    textCase: 'DEFAULT',
    bold: true,
    italic: true,
    letterSpacing: 0.5,
    lineHeight: 1.2,
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 6,
  },
  BODY_TEXT: {
    x: 0,
    y: 0,
    fontSize: 16,
    fontFamily: "'Georgia', 'Times New Roman', serif",
    textAlign: 'center',
    textCase: 'DEFAULT',
    letterSpacing: 0.2,
    lineHeight: 1.65,
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 5,
  },
  SCRIPTURE: {
    x: 0,
    y: 0,
    fontSize: 12,
    fontFamily: "'Palatino Linotype', 'Georgia', serif",
    textAlign: 'center',
    textCase: 'DEFAULT',
    italic: true,
    letterSpacing: 0.2,
    lineHeight: 1.5,
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 4,
  },
  DATE_ISSUED: {
    x: 0,
    y: 0,
    fontSize: 12,
    fontFamily: "'Georgia', 'Times New Roman', serif",
    textAlign: 'center',
    textCase: 'DEFAULT',
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 3,
  },
  SECOND_SIGNATURE: {
    x: 0,
    y: 0,
    fontSize: 12,
    fontFamily: "'Georgia', 'Times New Roman', serif",
    textAlign: 'center',
    textCase: 'DEFAULT',
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 2,
  },
  FOOTER_SIGNATURES: {
    x: 0,
    y: 0,
    fontSize: 12,
    fontFamily: "'Georgia', 'Times New Roman', serif",
    textAlign: 'center',
    textCase: 'DEFAULT',
    opacity: 100,
    rotation: 0,
    scale: 1,
    zIndex: 1,
  },
};

const PRINT_SIZE_OPTIONS = [
  {
    value: 'A4_LANDSCAPE',
    label: 'A4 Landscape — 29.7 × 21 cm (Standard)',
    widthPx: 980,
    heightPx: 693,
    aspectRatio: '29.7 / 21',
    previewScaleClass: 'max-w-full',
    pageCss: 'A4 landscape',
  },
  {
    value: 'A4_PORTRAIT',
    label: 'A4 Portrait — 21 × 29.7 cm (Vertical)',
    widthPx: 693,
    heightPx: 980,
    aspectRatio: '21 / 29.7',
    previewScaleClass: 'max-w-[540px] mx-auto',
    pageCss: 'A4 portrait',
  },
  {
    value: 'LETTER_LANDSCAPE',
    label: 'US Letter Landscape — 27.9 × 21.6 cm',
    widthPx: 960,
    heightPx: 743,
    aspectRatio: '27.9 / 21.6',
    previewScaleClass: 'max-w-[94%] mx-auto',
    pageCss: 'letter landscape',
  },
  {
    value: 'A5_LANDSCAPE',
    label: 'Compact A5 Landscape — 21 × 15 cm',
    widthPx: 794,
    heightPx: 567,
    aspectRatio: '21 / 15',
    previewScaleClass: 'max-w-[82%] mx-auto',
    pageCss: 'A5 landscape',
  },
  {
    value: 'AUTO_IMAGE',
    label: 'Auto-Match Uploaded Image Dimensions (1:1)',
    widthPx: 980,
    heightPx: 693,
    aspectRatio: '29.7 / 21',
    previewScaleClass: 'max-w-full',
    pageCss: 'A4 landscape',
  },
  {
    value: 'CUSTOM',
    label: 'Custom Paper Dimensions (px / in / cm)',
    widthPx: 980,
    heightPx: 693,
    aspectRatio: '29.7 / 21',
    previewScaleClass: 'max-w-full',
    pageCss: '29.7cm 21cm',
  },
];

const BORDER_DESIGN_PRESETS = [
  {
    id: 'CLASSIC_DOUBLE_GOLD',
    label: '1. Sanctuary Double Gold & Filigree',
    borderStyle: '8px double #B45309',
    innerBorder: '1.5px solid #D97706',
    bgColor: '#FFFDF9',
    bgGradient: 'linear-gradient(135deg, #FFFDF9 0%, #FAF3E0 100%)',
    accent: '#92400E',
    cornerColor: '#B45309',
  },
  {
    id: 'EMERALD_SANCTUARY',
    label: '2. Cathedral Emerald & Gold Crest',
    borderStyle: '8px double #065F46',
    innerBorder: '1.5px solid #059669',
    bgColor: '#F8FDFB',
    bgGradient: 'linear-gradient(135deg, #F8FDFB 0%, #ECFDF5 100%)',
    accent: '#065F46',
    cornerColor: '#065F46',
  },
  {
    id: 'ROYAL_CATHEDRAL_NAVY',
    label: '3. Royal Navy & Silver Heritage',
    borderStyle: '8px double #1E3A8A',
    innerBorder: '1.5px solid #3B82F6',
    bgColor: '#F8FAFC',
    bgGradient: 'linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%)',
    accent: '#1E3A8A',
    cornerColor: '#1E3A8A',
  },
  {
    id: 'CRIMSON_COVENANT',
    label: '4. Covenant Crimson & Rose Gold',
    borderStyle: '8px double #881337',
    innerBorder: '1.5px solid #E11D48',
    bgColor: '#FFFBFD',
    bgGradient: 'linear-gradient(135deg, #FFFBFD 0%, #FFF1F2 100%)',
    accent: '#881337',
    cornerColor: '#9F1239',
  },
  {
    id: 'ORNATE_VINTAGE_PARCHMENT',
    label: '5. Imperial Parchment & Bronze',
    borderStyle: '10px ridge #78350F',
    innerBorder: '1.5px solid #B45309',
    bgColor: '#FFFBEB',
    bgGradient: 'radial-gradient(circle, #FFFDF5 0%, #FEF3C7 100%)',
    accent: '#78350F',
    cornerColor: '#78350F',
  },
  {
    id: 'MINIMAL_ARCHITECTURAL',
    label: '6. Modern Architectural Onyx Frame',
    borderStyle: '4px solid #1C1917',
    innerBorder: '1px solid #A8A29E',
    bgColor: '#FFFFFF',
    bgGradient: 'none',
    accent: '#1C1917',
    cornerColor: '#1C1917',
  },
  {
    id: 'BOTANICAL_OLIVE_GOLD',
    label: '7. Sacred Olive & Warm Alabaster',
    borderStyle: '8px double #3F6212',
    innerBorder: '1.5px solid #65A30D',
    bgColor: '#FCFDF9',
    bgGradient: 'linear-gradient(135deg, #FCFDF9 0%, #F7FEE7 100%)',
    accent: '#3F6212',
    cornerColor: '#3F6212',
  },
  {
    id: 'WARM_IVORY_HERITAGE',
    label: '8. Warm Ivory & Classical Stone',
    borderStyle: '8px double #44403C',
    innerBorder: '1.5px solid #A8A29E',
    bgColor: '#FAF8F5',
    bgGradient: 'linear-gradient(135deg, #FAF8F5 0%, #F5F5F4 100%)',
    accent: '#292524',
    cornerColor: '#57534E',
  },
];

const FONT_FAMILY_OPTIONS = [
  { value: "'Georgia', 'Times New Roman', serif", label: 'Georgia Classic Serif' },
  { value: "'Palatino Linotype', 'Book Antiqua', serif", label: 'Palatino Formal Serif' },
  { value: "'Cormorant Garamond', 'Garamond', 'Georgia', serif", label: 'Garamond Regal Serif' },
  { value: "'Cinzel', 'Trajan Pro', 'Georgia', serif", label: 'Cinzel Engraved Roman' },
  { value: "'Playfair Display', 'Georgia', serif", label: 'Playfair Ceremonial' },
  { value: "'Baskerville', 'Libre Baskerville', serif", label: 'Baskerville Editorial' },
  { value: "'Didot', 'Bodoni MT', 'Georgia', serif", label: 'Bodoni High-Contrast Serif' },
  { value: "'Cambria', 'Charter', serif", label: 'Cambria Sanctuary Serif' },
  { value: "'Times New Roman', 'Times', serif", label: 'Times Traditional Roman' },
  { value: "'Merriweather', 'Georgia', serif", label: 'Merriweather Warm Serif' },
  { value: "'Lora', 'Georgia', serif", label: 'Lora Calligraphic Serif' },
  { value: "'Brush Script MT', 'Segoe Script', cursive", label: 'Brush Calligraphic Script' },
  { value: "'Great Vibes', 'Edwardian Script ITC', cursive", label: 'Royal Edwardian Script' },
  { value: "'Alex Brush', 'Snell Roundhand', cursive", label: 'Snell Ceremonial Script' },
  { value: "'Dancing Script', 'Lucida Handwriting', cursive", label: 'Lucida Flowing Script' },
  { value: "system-ui, -apple-system, sans-serif", label: 'Inter Clean Modern Sans' },
  { value: "'Trebuchet MS', 'Montserrat', sans-serif", label: 'Montserrat Geometric Sans' },
  { value: "'Optima', 'Candara', sans-serif", label: 'Optima Humanist Sans' },
  { value: "'Futura', 'Century Gothic', sans-serif", label: 'Futura Architectural Sans' },
  { value: "'Gill Sans', 'Calibri', sans-serif", label: 'Gill Classical Sans' },
  { value: "'Verdana', 'Tahoma', sans-serif", label: 'Verdana Wide Display' },
  { value: "'Courier New', monospace", label: 'Archival Typewriter Mono' },
];

const FONT_SIZE_OPTIONS = [10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 42, 48, 56, 64].map(sz => ({
  value: String(sz),
  label: `${sz} px`,
}));

const TEXT_COLOR_OPTIONS = [
  { value: '#111827', label: 'Sanctuary Charcoal' },
  { value: '#065F46', label: 'Cathedral Emerald' },
  { value: '#1E3A8A', label: 'Royal Navy' },
  { value: '#881337', label: 'Covenant Crimson' },
  { value: '#92400E', label: 'Imperial Gold' },
  { value: '#44403C', label: 'Warm Stone' },
  { value: '#000000', label: 'Pure Ink Black' },
];

const CANVA_PRESET_COLORS = [
  '#000000',
  '#111827',
  '#44403C',
  '#57534E',
  '#78716C',
  '#FFFFFF',
  '#065F46',
  '#059669',
  '#10B981',
  '#1E3A8A',
  '#2563EB',
  '#0E7490',
  '#881337',
  '#BE123C',
  '#92400E',
  '#B45309',
  '#D97706',
  '#581C87',
];

const TEXT_ALIGN_OPTIONS = [
  { value: 'left', label: 'Align Left' },
  { value: 'center', label: 'Align Center' },
  { value: 'right', label: 'Align Right' },
  { value: 'justify', label: 'Justify' },
];

const TEXT_CASE_OPTIONS = [
  { value: 'DEFAULT', label: 'Normal Case' },
  { value: 'UPPERCASE', label: 'UPPERCASE' },
  { value: 'LOWERCASE', label: 'lowercase' },
  { value: 'TITLE_CASE', label: 'Title Case' },
];

const BIBLE_VERSE_PRESETS = [
  {
    value: 'MATTHEW_28_19',
    book: 'Matthew',
    chapter: '28',
    verseNum: '19',
    label: 'Matthew 28:19 — Great Commission (Baptism)',
    verse:
      '“Therefore go and make disciples of all nations, baptizing them in the name of the Father and of the Son and of the Holy Spirit.” — Matthew 28:19',
  },
  {
    value: 'MATTHEW_19_14',
    book: 'Matthew',
    chapter: '19',
    verseNum: '14',
    label: 'Matthew 19:14 — Let the Little Children Come (Sunday School)',
    verse:
      '“Let the little children come to me, and do not hinder them, for the kingdom of heaven belongs to such as these.” — Matthew 19:14',
  },
  {
    value: 'MATTHEW_19_6',
    book: 'Matthew',
    chapter: '19',
    verseNum: '6',
    label: 'Matthew 19:6 — United in Covenant (Marriage)',
    verse:
      '“So they are no longer two, but one flesh. Therefore what God has joined together, let no one separate.” — Matthew 19:6',
  },
  {
    value: 'SAMUEL_1_27',
    book: '1 Samuel',
    chapter: '1',
    verseNum: '27',
    label: '1 Samuel 1:27 — For This Child I Prayed (Child Dedication)',
    verse:
      '“For this child I prayed, and the Lord has granted me my petition which I asked of Him.” — 1 Samuel 1:27',
  },
  {
    value: 'NUMBERS_6_24',
    book: 'Numbers',
    chapter: '6',
    verseNum: '24-25',
    label: 'Numbers 6:24–25 — The Priestly Blessing',
    verse:
      '“The Lord bless you and keep you; the Lord make His face shine upon you and be gracious to you.” — Numbers 6:24–25',
  },
  {
    value: 'PROVERBS_22_6',
    book: 'Proverbs',
    chapter: '22',
    verseNum: '6',
    label: 'Proverbs 22:6 — Train Up a Child',
    verse:
      '“Train up a child in the way he should go, and when he is old he will not depart from it.” — Proverbs 22:6',
  },
  {
    value: 'PSALM_127_3',
    book: 'Psalms',
    chapter: '127',
    verseNum: '3',
    label: 'Psalm 127:3 — Children Are a Heritage from the Lord',
    verse:
      '“Behold, children are a heritage from the Lord, the fruit of the womb is a reward.” — Psalm 127:3',
  },
  {
    value: 'COLOSSIANS_3_14',
    book: 'Colossians',
    chapter: '3',
    verseNum: '14',
    label: 'Colossians 3:14 — Put on Love in Perfect Unity',
    verse:
      '“And over all these virtues put on love, which binds them all together in perfect unity.” — Colossians 3:14',
  },
];

export const ALL_66_BIBLE_BOOKS: Array<{ name: string; chapters: number }> = [
  { name: 'Genesis', chapters: 50 },
  { name: 'Exodus', chapters: 40 },
  { name: 'Leviticus', chapters: 27 },
  { name: 'Numbers', chapters: 36 },
  { name: 'Deuteronomy', chapters: 34 },
  { name: 'Joshua', chapters: 24 },
  { name: 'Judges', chapters: 21 },
  { name: 'Ruth', chapters: 4 },
  { name: '1 Samuel', chapters: 31 },
  { name: '2 Samuel', chapters: 24 },
  { name: '1 Kings', chapters: 22 },
  { name: '2 Kings', chapters: 25 },
  { name: '1 Chronicles', chapters: 29 },
  { name: '2 Chronicles', chapters: 36 },
  { name: 'Ezra', chapters: 10 },
  { name: 'Nehemiah', chapters: 13 },
  { name: 'Esther', chapters: 10 },
  { name: 'Job', chapters: 42 },
  { name: 'Psalms', chapters: 150 },
  { name: 'Proverbs', chapters: 31 },
  { name: 'Ecclesiastes', chapters: 12 },
  { name: 'Song of Solomon', chapters: 8 },
  { name: 'Isaiah', chapters: 66 },
  { name: 'Jeremiah', chapters: 52 },
  { name: 'Lamentations', chapters: 5 },
  { name: 'Ezekiel', chapters: 48 },
  { name: 'Daniel', chapters: 12 },
  { name: 'Hosea', chapters: 14 },
  { name: 'Joel', chapters: 3 },
  { name: 'Amos', chapters: 9 },
  { name: 'Obadiah', chapters: 1 },
  { name: 'Jonah', chapters: 4 },
  { name: 'Micah', chapters: 7 },
  { name: 'Nahum', chapters: 3 },
  { name: 'Habakkuk', chapters: 3 },
  { name: 'Zephaniah', chapters: 3 },
  { name: 'Haggai', chapters: 2 },
  { name: 'Zechariah', chapters: 14 },
  { name: 'Malachi', chapters: 4 },
  { name: 'Matthew', chapters: 28 },
  { name: 'Mark', chapters: 16 },
  { name: 'Luke', chapters: 24 },
  { name: 'John', chapters: 21 },
  { name: 'Acts', chapters: 28 },
  { name: 'Romans', chapters: 16 },
  { name: '1 Corinthians', chapters: 16 },
  { name: '2 Corinthians', chapters: 13 },
  { name: 'Galatians', chapters: 6 },
  { name: 'Ephesians', chapters: 6 },
  { name: 'Philippians', chapters: 4 },
  { name: 'Colossians', chapters: 4 },
  { name: '1 Thessalonians', chapters: 5 },
  { name: '2 Thessalonians', chapters: 3 },
  { name: '1 Timothy', chapters: 6 },
  { name: '2 Timothy', chapters: 4 },
  { name: 'Titus', chapters: 3 },
  { name: 'Philemon', chapters: 1 },
  { name: 'Hebrews', chapters: 13 },
  { name: 'James', chapters: 5 },
  { name: '1 Peter', chapters: 5 },
  { name: '2 Peter', chapters: 3 },
  { name: '1 John', chapters: 5 },
  { name: '2 John', chapters: 1 },
  { name: '3 John', chapters: 1 },
  { name: 'Jude', chapters: 1 },
  { name: 'Revelation', chapters: 22 },
];

const CURATED_BIBLE_VERSES: Record<
  string,
  Record<string, Record<string, string>>
> = {
  Genesis: {
    '1': {
      '1': 'In the beginning God created the heavens and the earth.',
      '27': 'So God created man in His own image; in the image of God He created him; male and female He created them.',
    },
    '12': {
      '2': 'I will make you a great nation; I will bless you and make your name great; and you shall be a blessing.',
    },
  },
  Numbers: {
    '6': {
      '24': 'The Lord bless you and keep you;',
      '25': 'The Lord make His face shine upon you, and be gracious to you;',
      '26': 'The Lord lift up His countenance upon you, and give you peace.',
    },
  },
  Deuteronomy: {
    '6': {
      '5': 'You shall love the Lord your God with all your heart, with all your soul, and with all your strength.',
    },
    '31': {
      '6': 'Be strong and of good courage, do not fear nor be afraid of them; for the Lord your God, He is the One who goes with you.',
    },
  },
  Joshua: {
    '1': {
      '9': 'Be strong and of good courage; do not be afraid, nor be dismayed, for the Lord your God is with you wherever you go.',
    },
    '24': {
      '15': 'But as for me and my house, we will serve the Lord.',
    },
  },
  Ruth: {
    '1': {
      '16': 'Entreat me not to leave you, or to turn back from following after you; for wherever you go, I will go; and wherever you lodge, I will lodge; your people shall be my people, and your God, my God.',
    },
  },
  '1 Samuel': {
    '1': {
      '27': 'For this child I prayed, and the Lord has granted me my petition which I asked of Him.',
      '28': 'Therefore I also have lent him to the Lord; as long as he lives he shall be lent to the Lord.',
    },
  },
  Psalms: {
    '23': {
      '1': 'The Lord is my shepherd; I shall not want.',
      '6': 'Surely goodness and mercy shall follow me all the days of my life; and I will dwell in the house of the Lord forever.',
    },
    '91': {
      '1': 'He who dwells in the secret place of the Most High shall abide under the shadow of the Almighty.',
      '11': 'For He shall give His angels charge over you, to keep you in all your ways.',
    },
    '121': {
      '1': 'I will lift up my eyes to the hills—from whence comes my help?',
      '2': 'My help comes from the Lord, who made heaven and earth.',
      '8': 'The Lord shall preserve your going out and your coming in from this time forth, and even forevermore.',
    },
    '127': {
      '3': 'Behold, children are a heritage from the Lord, the fruit of the womb is a reward.',
    },
  },
  Proverbs: {
    '3': {
      '5': 'Trust in the Lord with all your heart, and lean not on your own understanding;',
      '6': 'In all your ways acknowledge Him, and He shall direct your paths.',
    },
    '22': {
      '6': 'Train up a child in the way he should go, and when he is old he will not depart from it.',
    },
  },
  Isaiah: {
    '40': {
      '31': 'But those who wait on the Lord shall renew their strength; they shall mount up with wings like eagles, they shall run and not be weary, they shall walk and not faint.',
    },
    '41': {
      '10': 'Fear not, for I am with you; be not dismayed, for I am your God. I will strengthen you, yes, I will help you, I will uphold you with My righteous right hand.',
    },
  },
  Jeremiah: {
    '29': {
      '11': 'For I know the thoughts that I think toward you, says the Lord, thoughts of peace and not of evil, to give you a future and a hope.',
    },
  },
  Matthew: {
    '5': {
      '14': 'You are the light of the world. A city that is set on a hill cannot be hidden.',
      '16': 'Let your light so shine before men, that they may see your good works and glorify your Father in heaven.',
    },
    '19': {
      '6': 'So they are no longer two, but one flesh. Therefore what God has joined together, let no one separate.',
      '14': 'Let the little children come to me, and do not hinder them, for the kingdom of heaven belongs to such as these.',
    },
    '28': {
      '19': 'Therefore go and make disciples of all nations, baptizing them in the name of the Father and of the Son and of the Holy Spirit.',
      '20': 'Teaching them to observe all things that I have commanded you; and lo, I am with you always, even to the end of the age.',
    },
  },
  John: {
    '3': {
      '16': 'For God so loved the world that He gave His only begotten Son, that whoever believes in Him should not perish but have everlasting life.',
    },
    '14': {
      '6': 'Jesus said to him, I am the way, the truth, and the life. No one comes to the Father except through Me.',
      '27': 'Peace I leave with you, My peace I give to you; not as the world gives do I give to you.',
    },
  },
  Acts: {
    '2': {
      '38': 'Repent, and let every one of you be baptized in the name of Jesus Christ for the remission of sins; and you shall receive the gift of the Holy Spirit.',
    },
  },
  Romans: {
    '6': {
      '4': 'Therefore we were buried with Him through baptism into death, that just as Christ was raised from the dead by the glory of the Father, even so we also should walk in newness of life.',
    },
    '8': {
      '28': 'And we know that all things work together for good to those who love God, to those who are the called according to His purpose.',
    },
  },
  '1 Corinthians': {
    '13': {
      '4': 'Love suffers long and is kind; love does not envy; love does not parade itself, is not puffed up;',
      '13': 'And now abide faith, hope, love, these three; but the greatest of these is love.',
    },
  },
  Ephesians: {
    '2': {
      '8': 'For by grace you have been saved through faith, and that not of yourselves; it is the gift of God.',
    },
  },
  Philippians: {
    '4': {
      '13': 'I can do all things through Christ who strengthens me.',
      '19': 'And my God shall supply all your need according to His riches in glory by Christ Jesus.',
    },
  },
  Colossians: {
    '3': {
      '14': 'And over all these virtues put on love, which binds them all together in perfect unity.',
      '17': 'And whatever you do in word or deed, do all in the name of the Lord Jesus, giving thanks to God the Father through Him.',
    },
  },
  '2 Timothy': {
    '1': {
      '7': 'For God has not given us a spirit of fear, but of power and of love and of a sound mind.',
    },
    '4': {
      '7': 'I have fought the good fight, I have finished the race, I have kept the faith.',
    },
  },
  Hebrews: {
    '11': {
      '1': 'Now faith is the substance of things hoped for, the evidence of things not seen.',
    },
    '13': {
      '8': 'Jesus Christ is the same yesterday, today, and forever.',
    },
  },
  '1 Peter': {
    '4': {
      '10': 'As each one has received a gift, minister it to one another, as good stewards of the manifold grace of God.',
    },
  },
  '1 John': {
    '4': {
      '19': 'We love Him because He first loved us.',
    },
  },
  Revelation: {
    '21': {
      '5': 'Then He who sat on the throne said, Behold, I make all things new.',
    },
  },
};

export function getBibleBookChapterCount(bookName: string): number {
  return ALL_66_BIBLE_BOOKS.find(b => b.name === bookName)?.chapters || 10;
}

export function getBibleVerseText(book: string, chapter: string, verse: string): string {
  const exact = CURATED_BIBLE_VERSES[book]?.[chapter]?.[verse];
  if (exact) return exact;
  const bookFirstCh = Object.keys(CURATED_BIBLE_VERSES[book] || {})[0];
  const bookFirstVs = bookFirstCh
    ? Object.values(CURATED_BIBLE_VERSES[book]?.[bookFirstCh] || {})[0]
    : undefined;
  if (bookFirstVs) return bookFirstVs;
  return `The grace of the Lord Jesus Christ, and the love of God, and the communion of the Holy Spirit be with you all.`;
}

const DEFAULT_TEMPLATES: ExtendedCertificateTemplate[] = [
  {
    id: 'tpl_baptism_classic',
    name: 'Baptism Certificate',
    category: 'BAPTISM',
    accentColor: '#065F46',
    borderPresetId: 'EMERALD_SANCTUARY',
    headerSubtitle: 'SACRAMENT OF HOLY BAPTISM',
    introLine: 'This certifies that',
    bodyTemplate:
      'born on {{dob}}, was baptized in the name of the Father, and of the Son, and of the Holy Spirit on {{baptismDate}} at {{churchName}}.',
    scriptureQuote: BIBLE_VERSE_PRESETS[0].verse,
    showLogo: true,
    showChurchAddress: true,
    showSignature: true,
    showCertNumber: true,
    showDob: true,
    showBaptismDate: true,
    showEventDate: false,
    showParents: true,
    showSecondSignature: false,
    isBuiltIn: true,
  },
  {
    id: 'tpl_sunday_school_mark',
    name: 'Sunday School Certificate',
    category: 'SUNDAY_SCHOOL',
    accentColor: '#1E3A8A',
    borderPresetId: 'ROYAL_CATHEDRAL_NAVY',
    headerSubtitle: 'SUNDAY SCHOOL CERTIFICATE OF EXCELLENCE',
    introLine: 'Proudly presented to',
    bodyTemplate:
      'in recognition of achieving First Mark, outstanding scripture memory, and faithful attendance in Sunday School on {{eventDate}} at {{churchName}}.',
    scriptureQuote: BIBLE_VERSE_PRESETS[1].verse,
    showLogo: true,
    showChurchAddress: true,
    showSignature: true,
    showCertNumber: true,
    showDob: false,
    showBaptismDate: false,
    showEventDate: true,
    showParents: false,
    showSecondSignature: true,
    isBuiltIn: true,
  },
  {
    id: 'tpl_marriage_covenant',
    name: 'Holy Matrimony Certificate',
    category: 'MARRIAGE',
    accentColor: '#881337',
    borderPresetId: 'CRIMSON_COVENANT',
    headerSubtitle: 'CERTIFICATE OF HOLY MATRIMONY',
    introLine: 'This certifies that',
    bodyTemplate:
      'were united in the sacred covenant of Holy Matrimony according to the ordinance of God on {{eventDate}} at {{churchName}}.',
    scriptureQuote: BIBLE_VERSE_PRESETS[2].verse,
    showLogo: true,
    showChurchAddress: true,
    showSignature: true,
    showCertNumber: true,
    showDob: false,
    showBaptismDate: false,
    showEventDate: true,
    showParents: true,
    showSecondSignature: false,
    isBuiltIn: true,
  },
  {
    id: 'tpl_child_dedication',
    name: 'Child Dedication Certificate',
    category: 'CHILD_DEDICATION',
    accentColor: '#92400E',
    borderPresetId: 'CLASSIC_DOUBLE_GOLD',
    headerSubtitle: 'CERTIFICATE OF CHILD DEDICATION',
    introLine: 'This certifies that',
    bodyTemplate:
      'child of {{parentsNames}}, born on {{dob}}, was dedicated to the Lord in prayer and thanksgiving on {{eventDate}} at {{churchName}}.',
    scriptureQuote: BIBLE_VERSE_PRESETS[3].verse,
    showLogo: true,
    showChurchAddress: true,
    showSignature: true,
    showCertNumber: true,
    showDob: true,
    showBaptismDate: false,
    showEventDate: true,
    showParents: true,
    showSecondSignature: false,
    isBuiltIn: true,
  },
  {
    id: 'tpl_membership_confirmation',
    name: 'Church Membership & Confirmation',
    category: 'CUSTOM',
    accentColor: '#065F46',
    borderPresetId: 'BOTANICAL_OLIVE_GOLD',
    headerSubtitle: 'COVENANT OF CHURCH MEMBERSHIP',
    introLine: 'This certifies that',
    bodyTemplate:
      'has publicly confessed faith in the Lord Jesus Christ and been welcomed into full covenant fellowship and membership on {{eventDate}} at {{churchName}}.',
    scriptureQuote: BIBLE_VERSE_PRESETS[7].verse,
    showLogo: true,
    showChurchAddress: true,
    showSignature: true,
    showCertNumber: true,
    showDob: false,
    showBaptismDate: false,
    showEventDate: true,
    showParents: false,
    showSecondSignature: false,
    isBuiltIn: true,
  },
  {
    id: 'tpl_volunteer_appreciation',
    name: 'Ministry Volunteer Appreciation',
    category: 'CUSTOM',
    accentColor: '#78350F',
    borderPresetId: 'ORNATE_VINTAGE_PARCHMENT',
    headerSubtitle: 'CERTIFICATE OF MINISTRY APPRECIATION',
    introLine: 'Gratefully presented to',
    bodyTemplate:
      'in heartfelt recognition of steadfast dedication, servant leadership, and faithful ministry unto the congregation on {{eventDate}} at {{churchName}}.',
    scriptureQuote: BIBLE_VERSE_PRESETS[4].verse,
    showLogo: true,
    showChurchAddress: true,
    showSignature: true,
    showCertNumber: true,
    showDob: false,
    showBaptismDate: false,
    showEventDate: true,
    showParents: false,
    showSecondSignature: true,
    isBuiltIn: true,
  },
  {
    id: 'tpl_discipleship_graduation',
    name: 'Bible Study & Discipleship Completion',
    category: 'CUSTOM',
    accentColor: '#1E3A8A',
    borderPresetId: 'ROYAL_CATHEDRAL_NAVY',
    headerSubtitle: 'CERTIFICATE OF DISCIPLESHIP COMPLETION',
    introLine: 'This certifies that',
    bodyTemplate:
      'has successfully completed the Foundations of Faith & Biblical Discipleship Course with diligence and spiritual growth on {{eventDate}} at {{churchName}}.',
    scriptureQuote: BIBLE_VERSE_PRESETS[5].verse,
    showLogo: true,
    showChurchAddress: true,
    showSignature: true,
    showCertNumber: true,
    showDob: false,
    showBaptismDate: false,
    showEventDate: true,
    showParents: false,
    showSecondSignature: true,
    isBuiltIn: true,
  },
  {
    id: 'tpl_leadership_commissioning',
    name: 'Leadership Ordination & Commissioning',
    category: 'CUSTOM',
    accentColor: '#1C1917',
    borderPresetId: 'MINIMAL_ARCHITECTURAL',
    headerSubtitle: 'CERTIFICATE OF COMMISSIONING',
    introLine: 'Be it known that',
    bodyTemplate:
      'having been called of God and examined by the Elders, was set apart by prayer and the laying on of hands for gospel ministry on {{eventDate}} at {{churchName}}.',
    scriptureQuote: BIBLE_VERSE_PRESETS[0].verse,
    showLogo: true,
    showChurchAddress: true,
    showSignature: true,
    showCertNumber: true,
    showDob: false,
    showBaptismDate: false,
    showEventDate: true,
    showParents: false,
    showSecondSignature: true,
    isBuiltIn: true,
  },
];

function applyTextCase(text: string, mode?: TextCaseMode): string {
  if (!text) return '';
  if (mode === 'UPPERCASE') return text.toUpperCase();
  if (mode === 'LOWERCASE') return text.toLowerCase();
  if (mode === 'TITLE_CASE') {
    return text.replace(
      /\w\S*/g,
      txt => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase()
    );
  }
  return text;
}

export function loadIssuedCertificatesFromStorage(): IssuedCertificateRecord[] {
  try {
    const raw = localStorage.getItem(ISSUED_CERTIFICATES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function convertSignatureToTransparentPng(
  file: File,
  callback: (transparentDataUrl: string) => void
) {
  const reader = new FileReader();
  reader.onload = () => {
    const src = typeof reader.result === 'string' ? reader.result : '';
    if (!src) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width || 400;
      canvas.height = img.height || 160;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        callback(src);
        return;
      }
      ctx.drawImage(img, 0, 0);
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          if (r > 232 && g > 232 && b > 232) {
            data[i + 3] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);
        callback(canvas.toDataURL('image/png'));
      } catch {
        callback(src);
      }
    };
    img.src = src;
  };
  reader.readAsDataURL(file);
}

export const CertificatesManager: React.FC<CertificatesManagerProps> = ({
  members,
  settings,
  churchName,
  churchLogo,
  initialMemberId,
  initialCategory,
  returnToMemberName,
  onReturnToMemberProfile,
  bibleLanguage = 'English',
  bibleVersion = 'KJV',
  defaultBiblePrimaryLang,
  defaultBibleVersionCode,
}) => {
  const effectiveBibleLanguage = defaultBiblePrimaryLang || bibleLanguage || 'English';
  const effectiveBibleVersion = defaultBibleVersionCode || bibleVersion || 'KJV';

  const [activeTab, setActiveTab] = useState<'BUILDER' | 'ISSUED' | 'BRANDING'>(
    'BUILDER'
  );
  const [historyViewMode, setHistoryViewMode] = useState<'LIST' | 'CARDS'>(
    'LIST'
  );

  // Church Branding Config (with Multi-Logo, Member-Linked Signatures & Multi-Identity lists)
  const [branding, setBranding] = useState<ExtendedCertificateBranding>(() => {
    const defaultChurchName = churchName || 'Grace Fellowship Church';
    const defaultAddress = '124 Sanctuary Way, Cathedral District';
    const defaultPhone = '98450 12345';
    try {
      const raw = localStorage.getItem(BRANDING_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const resolvedName = parsed.churchName || defaultChurchName;
          const resolvedAddr = parsed.churchAddress || defaultAddress;
          const resolvedPhone = (parsed.churchPhone || defaultPhone).replace(
            /^\+91\s*/,
            ''
          );
          const resolvedLogo = parsed.logoDataUrl || churchLogo || '';
          return {
            churchName: resolvedName,
            churchAddress: resolvedAddr,
            churchPhone: resolvedPhone,
            churchEmail: parsed.churchEmail || 'office@gracefellowship.org',
            logoDataUrl: resolvedLogo,
            pastorName: parsed.pastorName || 'Rev. Dr. Samuel Thomas',
            pastorTitle: parsed.pastorTitle || 'Senior Pastor',
            registrarName: parsed.registrarName || 'Sister Hannah Grace',
            registrarTitle:
              parsed.registrarTitle || 'Sunday School Coordinator / Teacher',
            signatureDataUrl: parsed.signatureDataUrl || '',
            secondSignatoryName:
              parsed.secondSignatoryName || 'Sister Hannah Grace',
            secondSignatoryTitle:
              parsed.secondSignatoryTitle || 'Sunday School Teacher / Coordinator',
            secondSignatureDataUrl: parsed.secondSignatureDataUrl || '',
            uploadedLogos: Array.isArray(parsed.uploadedLogos)
              ? parsed.uploadedLogos
              : resolvedLogo
                ? [{ id: 'logo_default', label: 'Primary Church Crest', dataUrl: resolvedLogo }]
                : [],
            memberSignatures: Array.isArray(parsed.memberSignatures)
              ? parsed.memberSignatures
              : [],
            churchNames:
              Array.isArray(parsed.churchNames) && parsed.churchNames.length > 0
                ? parsed.churchNames
                : [resolvedName],
            churchPhones:
              Array.isArray(parsed.churchPhones) && parsed.churchPhones.length > 0
                ? parsed.churchPhones
                : [resolvedPhone],
            churchAddresses:
              Array.isArray(parsed.churchAddresses) && parsed.churchAddresses.length > 0
                ? parsed.churchAddresses
                : [resolvedAddr],
            primarySignatoryMemberId: parsed.primarySignatoryMemberId || '',
            secondSignatoryMemberId: parsed.secondSignatoryMemberId || '',
          };
        }
      }
    } catch {
      // ignore
    }
    return {
      churchName: defaultChurchName,
      churchAddress: defaultAddress,
      churchPhone: defaultPhone,
      churchEmail: 'office@gracefellowship.org',
      logoDataUrl: churchLogo || '',
      pastorName: 'Rev. Dr. Samuel Thomas',
      pastorTitle: 'Senior Pastor',
      registrarName: 'Sister Hannah Grace',
      registrarTitle: 'Sunday School Coordinator / Teacher',
      signatureDataUrl: '',
      secondSignatoryName: 'Sister Hannah Grace',
      secondSignatoryTitle: 'Sunday School Teacher / Coordinator',
      secondSignatureDataUrl: '',
      uploadedLogos: churchLogo
        ? [{ id: 'logo_default', label: 'Primary Church Crest', dataUrl: churchLogo }]
        : [],
      memberSignatures: [],
      churchNames: [defaultChurchName],
      churchPhones: [defaultPhone],
      churchAddresses: [defaultAddress],
      primarySignatoryMemberId: '',
      secondSignatoryMemberId: '',
    };
  });

  const saveBranding = (next: ExtendedCertificateBranding) => {
    setBranding(next);
    try {
      localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Templates State (Merge built-in templates so new built-ins always appear)
  const [templates, setTemplates] = useState<ExtendedCertificateTemplate[]>(
    () => {
      try {
        const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const existingIds = new Set(parsed.map((t: any) => t.id));
            const missingBuiltIns = DEFAULT_TEMPLATES.filter(
              t => !existingIds.has(t.id)
            );
            return [...parsed, ...missingBuiltIns];
          }
        }
      } catch {
        // ignore
      }
      return DEFAULT_TEMPLATES;
    }
  );

  const saveTemplates = (next: ExtendedCertificateTemplate[]) => {
    setTemplates(next);
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Custom Certificate Categories State
  const [customCertCategories, setCustomCertCategories] = useState<
    Array<{ value: string; label: string }>
  >(() => {
    try {
      const raw = localStorage.getItem(CERT_CATEGORIES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      { value: 'BAPTISM', label: 'Baptism' },
      { value: 'SUNDAY_SCHOOL', label: 'Sunday School' },
      { value: 'MARRIAGE', label: 'Holy Matrimony' },
      { value: 'CHILD_DEDICATION', label: 'Child Dedication' },
      { value: 'CUSTOM', label: 'Ministry & Appreciation' },
    ];
  });

  const saveCustomCertCategories = (
    next: Array<{ value: string; label: string }>
  ) => {
    setCustomCertCategories(next);
    try {
      localStorage.setItem(CERT_CATEGORIES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Issued Certificates History
  const [issuedList, setIssuedList] = useState<IssuedCertificateRecord[]>(() =>
    loadIssuedCertificatesFromStorage()
  );

  const saveIssuedList = (next: IssuedCertificateRecord[]) => {
    setIssuedList(next);
    try {
      localStorage.setItem(
        ISSUED_CERTIFICATES_STORAGE_KEY,
        JSON.stringify(next)
      );
    } catch {
      // ignore
    }
  };

  const generateNextCertNumber = (offset = 0) => {
    const year = new Date().getFullYear();
    const baseSeq = 1001 + issuedList.length + offset;
    return `CERT-${year}-${baseSeq}`;
  };

  // Active Builder State
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    DEFAULT_TEMPLATES[0].id
  );
  const [borderDesignId, setBorderDesignId] = useState<string>(
    BORDER_DESIGN_PRESETS[1].id
  );
  const [printSize, setPrintSize] = useState<string>('A4_LANDSCAPE');
  const [customPaperWidth, setCustomPaperWidth] = useState<number>(29.7);
  const [customPaperHeight, setCustomPaperHeight] = useState<number>(21);
  const [customPaperUnit, setCustomPaperUnit] = useState<'px' | 'in' | 'cm'>('cm');
  const [uploadedImageDims, setUploadedImageDims] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [canvaMultiChoices, setCanvaMultiChoices] = useState<Array<{
    id: string;
    title: string;
    subtitle: string;
    previewUrl: string;
    width: number;
    height: number;
  }> | null>(null);
  const [isFullScreenPreviewOpen, setIsFullScreenPreviewOpen] =
    useState<boolean>(false);

  // Multi-Recipient Queue
  const [recipientsQueue, setRecipientsQueue] = useState<RecipientQueueItem[]>(
    () => [
      {
        id: 'rec_initial',
        name: 'Hannah Grace Mathew',
        dob: '2014-05-12',
        baptismDate: new Date().toISOString().slice(0, 10),
        parentsNames: '',
        certificateNumber: `CERT-${new Date().getFullYear()}-1001`,
      },
    ]
  );
  const [activeRecipientIndex, setActiveRecipientIndex] = useState<number>(0);
  const [memberDropdownValue, setMemberDropdownValue] = useState<string>(
    initialMemberId || ''
  );
  const [customNewPersonName, setCustomNewPersonName] = useState<string>('');
  const [isAddingCustomPerson, setIsAddingCustomPerson] =
    useState<boolean>(false);

  // Separate Dates
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [dob, setDob] = useState<string>('2014-05-12');
  const [baptismDate, setBaptismDate] = useState<string>(todayIso);
  const [eventDate, setEventDate] = useState<string>(todayIso);
  const [issuedDate, setIssuedDate] = useState<string>(todayIso);

  const [parentsNames, setParentsNames] = useState<string>('');
  const [officiatingPastor, setOfficiatingPastor] = useState<string>(
    branding.pastorName || 'Rev. Dr. Samuel Thomas'
  );
  const [showSecondSignature, setShowSecondSignature] =
    useState<boolean>(false);
  const [secondSignatoryName, setSecondSignatoryName] = useState<string>(
    branding.secondSignatoryName || 'Sister Hannah Grace'
  );
  const [secondSignatoryTitle, setSecondSignatoryTitle] = useState<string>(
    branding.secondSignatoryTitle || 'Sunday School Teacher / Coordinator'
  );

  // Constant & Dynamic Text lines editable directly on preview
  const [headerSubtitleText, setHeaderSubtitleText] = useState<string>(
    DEFAULT_TEMPLATES[0].headerSubtitle || 'SACRAMENT OF HOLY BAPTISM'
  );
  const [certifiesIntroLine, setCertifiesIntroLine] = useState<string>(
    'This certifies that'
  );
  const [customBodyOverride, setCustomBodyOverride] = useState<string>(
    DEFAULT_TEMPLATES[0].bodyTemplate
  );
  const [selectedVersePreset, setSelectedVersePreset] =
    useState<string>('MATTHEW_28_19');
  const [customScriptureOverride, setCustomScriptureOverride] =
    useState<string>(DEFAULT_TEMPLATES[0].scriptureQuote || '');

  // Bible Book / Chapter / Verse Picker State
  const [showBiblePicker, setShowBiblePicker] = useState<boolean>(false);
  const [selectedBibleBook, setSelectedBibleBook] = useState<string>('Matthew');
  const [selectedBibleChapter, setSelectedBibleChapter] =
    useState<string>('28');
  const [selectedBibleVerse, setSelectedBibleVerse] = useState<string>('19');

  // Canva Background & Header visibility
  const [canvaBackgroundUrl, setCanvaBackgroundUrl] = useState<string>('');
  const [showHeaderOnCanva, setShowHeaderOnCanva] = useState<boolean>(false);

  // Full-Screen Create / Edit Template Workspace State
  const [isTemplateCreatorOpen, setIsTemplateCreatorOpen] =
    useState<boolean>(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null
  );
  const [tplFormName, setTplFormName] = useState<string>('');
  const [tplFormCategory, setTplFormCategory] = useState<string>('BAPTISM');
  const [tplFormSubtitle, setTplFormSubtitle] = useState<string>(
    'CERTIFICATE OF RECOGNITION'
  );
  const [tplFormIntroLine, setTplFormIntroLine] = useState<string>(
    'This certifies that'
  );
  const [tplFormBody, setTplFormBody] = useState<string>(
    DEFAULT_TEMPLATES[0].bodyTemplate
  );
  const [tplFormScripture, setTplFormScripture] = useState<string>(
    BIBLE_VERSE_PRESETS[0].verse
  );
  const [tplFormBorderId, setTplFormBorderId] = useState<string>(
    BORDER_DESIGN_PRESETS[0].id
  );
  const [tplFormCanvaBg, setTplFormCanvaBg] = useState<string>('');
  const [tplFormShowCertNum, setTplFormShowCertNum] = useState<boolean>(true);
  const [tplFormShowDob, setTplFormShowDob] = useState<boolean>(true);
  const [tplFormShowBaptismDate, setTplFormShowBaptismDate] =
    useState<boolean>(true);
  const [tplFormShowEventDate, setTplFormShowEventDate] =
    useState<boolean>(false);
  const [tplFormShowParents, setTplFormShowParents] = useState<boolean>(true);
  const [tplFormShowSecondSig, setTplFormShowSecondSig] =
    useState<boolean>(false);
  const [tplFormCustomLogo, setTplFormCustomLogo] = useState<string>('');
  const [tplFormCustomSig, setTplFormCustomSig] = useState<string>('');
  const [newCategoryInput, setNewCategoryInput] = useState<string>('');
  const [isAddingCategory, setIsAddingCategory] = useState<boolean>(false);

  // Interactive Canvas Block Selection, Dragging, Alignment Guides & Inline Editing
  const [selectedBlockId, setSelectedBlockId] =
    useState<CertificateBlockId | null>('RECIPIENT_NAME');
  const [selectedBlockIds, setSelectedBlockIds] = useState<CertificateBlockId[]>([
    'RECIPIENT_NAME',
  ]);
  const [editingInlineBlockId, setEditingInlineBlockId] =
    useState<CertificateBlockId | null>(null);
  const [blockStyles, setBlockStyles] =
    useState<Record<CertificateBlockId, BlockStyleState>>(DEFAULT_BLOCK_STYLES);
  const [historyPast, setHistoryPast] = useState<
    Array<Record<CertificateBlockId, BlockStyleState>>
  >([]);
  const [historyFuture, setHistoryFuture] = useState<
    Array<Record<CertificateBlockId, BlockStyleState>>
  >([]);
  const [copiedBlockStyle, setCopiedBlockStyle] =
    useState<Partial<BlockStyleState> | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    blockId: CertificateBlockId | null;
  } | null>(null);
  const [layerOrder, setLayerOrder] = useState<CertificateBlockId[]>(
    ALL_CERTIFICATE_BLOCK_IDS
  );
  const [draggingLayerId, setDraggingLayerId] =
    useState<CertificateBlockId | null>(null);
  const layerDragAllowedRef = useRef<CertificateBlockId | null>(null);

  const [activeAlignmentGuides, setActiveAlignmentGuides] = useState<{
    verticalCenter: boolean;
    horizontalCenter: boolean;
    alignedBlockLabel?: string;
  }>({ verticalCenter: false, horizontalCenter: false });

  // Custom Uploaded Fonts State
  const [customFonts, setCustomFonts] = useState<
    Array<{ value: string; label: string }>
  >([]);

  // Signatory Role Presets State
  const [signatoryRoles, setSignatoryRoles] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SIGNATORY_ROLES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      'Senior Pastor',
      'Associate Pastor',
      'Sunday School Superintendent',
      'Sunday School Teacher',
      'Youth Director',
      'Church Secretary / Registrar',
      'Elder / Deacon',
    ];
  });

  const saveSignatoryRoles = (next: string[]) => {
    setSignatoryRoles(next);
    try {
      localStorage.setItem(SIGNATORY_ROLES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const [newRoleInput, setNewRoleInput] = useState('');
  const [isAddingRolePreset, setIsAddingRolePreset] = useState(false);
  const [editingRoleTarget, setEditingRoleTarget] = useState<string | null>(null);
  const [editingRoleValue, setEditingRoleValue] = useState('');
  const [showPrimaryRolePresets, setShowPrimaryRolePresets] = useState(false);
  const [showSecondRolePresets, setShowSecondRolePresets] = useState(false);
  const [primarySigMemberSearch, setPrimarySigMemberSearch] = useState('');
  const [secondSigMemberSearch, setSecondSigMemberSearch] = useState('');
  const [isPrimaryMemberPickerOpen, setIsPrimaryMemberPickerOpen] = useState(false);
  const [isSecondMemberPickerOpen, setIsSecondMemberPickerOpen] = useState(false);

  // Multi-Identity / Multi-Logo / Member-Linked Signature Creation Inputs
  const [newChurchNameInput, setNewChurchNameInput] = useState('');
  const [newChurchPhoneInput, setNewChurchPhoneInput] = useState('');
  const [newChurchAddressInput, setNewChurchAddressInput] = useState('');
  const [newLogoLabel, setNewLogoLabel] = useState('');
  const [newSigMemberId, setNewSigMemberId] = useState('');
  const [newSigCustomName, setNewSigCustomName] = useState('');
  const [newSigRole, setNewSigRole] = useState('Senior Pastor');

  // Category Edit/Delete State in Template Workspace
  const [editingCategoryKey, setEditingCategoryKey] = useState<string | null>(null);
  const [editingCategoryLabel, setEditingCategoryLabel] = useState('');
  const [bibleTestamentTab, setBibleTestamentTab] = useState<'OT' | 'NT'>('NT');

  // Searchable Multi-Select Member Dropdown & Compact Filter + Clear Queue Guard
  const [isMemberMultiDropdownOpen, setIsMemberMultiDropdownOpen] =
    useState(false);
  const [memberMultiSearch, setMemberMultiSearch] = useState('');
  const [recipientGroupFilter, setRecipientGroupFilter] = useState<string>('ALL');
  const [isRecipientFilterOpen, setIsRecipientFilterOpen] = useState(false);
  const [confirmClearRecipientsQueue, setConfirmClearRecipientsQueue] =
    useState(false);

  // Mutually Exclusive Right-Side Panels ('NONE' | 'POSITION_LAYERS' | 'SHARE_EXPORT')
  const [activeRightPanel, setActiveRightPanel] = useState<
    'NONE' | 'POSITION_LAYERS' | 'SHARE_EXPORT'
  >('NONE');
  const isPositionDrawerOpen = activeRightPanel === 'POSITION_LAYERS';
  const isShareModalOpen = activeRightPanel === 'SHARE_EXPORT';
  const setIsPositionDrawerOpen = (
    val: boolean | ((prev: boolean) => boolean)
  ) => {
    setActiveRightPanel(prev => {
      const nextBool =
        typeof val === 'function' ? val(prev === 'POSITION_LAYERS') : val;
      return nextBool ? 'POSITION_LAYERS' : 'NONE';
    });
  };
  const setIsShareModalOpen = (val: boolean | ((prev: boolean) => boolean)) => {
    setActiveRightPanel(prev => {
      const nextBool =
        typeof val === 'function' ? val(prev === 'SHARE_EXPORT') : val;
      return nextBool ? 'SHARE_EXPORT' : 'NONE';
    });
  };
  const [isPositionAccordionOpen, setIsPositionAccordionOpen] = useState(false);
  const [isSizePopoverOpen, setIsSizePopoverOpen] = useState(false);
  const [isColorPopoverOpen, setIsColorPopoverOpen] = useState(false);
  const [isSpacingPopoverOpen, setIsSpacingPopoverOpen] = useState(false);
  const [isOpacityPopoverOpen, setIsOpacityPopoverOpen] = useState(false);
  const [isMediaFilterPopoverOpen, setIsMediaFilterPopoverOpen] = useState(false);
  const [isMediaBorderPopoverOpen, setIsMediaBorderPopoverOpen] = useState(false);
  const [isMobileEditorMenuOpen, setIsMobileEditorMenuOpen] = useState(false);
  const [isConfirmUpdateTemplateOpen, setIsConfirmUpdateTemplateOpen] = useState(false);
  const [isMobileTextStyleOpen, setIsMobileTextStyleOpen] = useState(false);
  const [isMobileAlignOpen, setIsMobileAlignOpen] = useState(false);
  const shareDrawerBodyRef = useRef<HTMLDivElement | null>(null);
  const [showRulerGuides, setShowRulerGuides] = useState(false);
  const [customSavedColors, setCustomSavedColors] = useState<string[]>([
    '#065F46',
    '#92400E',
    '#1E3A8A',
    '#881337',
  ]);
  const [hexColorDraft, setHexColorDraft] = useState('#111827');
  const [toolbarPopoverPos, setToolbarPopoverPos] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const [isIssuedSearchOpen, setIsIssuedSearchOpen] = useState(false);

  // Logo Edit / Delete & Signatory Role Dropdown Edit / Delete States
  const [editingLogoId, setEditingLogoId] = useState<string | null>(null);
  const [editingLogoLabel, setEditingLogoLabel] = useState('');
  const [confirmDeleteLogoId, setConfirmDeleteLogoId] = useState<string | null>(null);
  const [isSigRoleDropdownOpen, setIsSigRoleDropdownOpen] = useState(false);
  const [isAddingInlineSigRole, setIsAddingInlineSigRole] = useState(false);
  const [inlineNewSigRoleInput, setInlineNewSigRoleInput] = useState('');
  const [confirmDeleteRoleName, setConfirmDeleteRoleName] = useState<string | null>(null);
  const [confirmDeleteSigId, setConfirmDeleteSigId] = useState<string | null>(null);
  const logoReplaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingLogoId, setReplacingLogoId] = useState<string | null>(null);

  // Smooth Pointer-Driven 6-Dot Layer Reordering
  const [pointerDraggingLayerId, setPointerDraggingLayerId] =
    useState<CertificateBlockId | null>(null);
  const [pointerOverLayerId, setPointerOverLayerId] =
    useState<CertificateBlockId | null>(null);
  const pointerLayerOrderRef = useRef<CertificateBlockId[]>(ALL_CERTIFICATE_BLOCK_IDS);
  useEffect(() => {
    pointerLayerOrderRef.current = layerOrder;
  }, [layerOrder]);

  useEffect(() => {
    if (!pointerDraggingLayerId) return;
    const handlePointerMove = (e: PointerEvent) => {
      const hitEl = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest('[data-layer-row-id]') as HTMLElement | null;
      const targetId = hitEl?.getAttribute('data-layer-row-id') as CertificateBlockId | null;
      if (!targetId) return;
      setPointerOverLayerId(targetId);
      if (targetId === pointerDraggingLayerId) return;
      setLayerOrder(prev => {
        const fromIdx = prev.indexOf(pointerDraggingLayerId);
        const toIdx = prev.indexOf(targetId);
        if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        pointerLayerOrderRef.current = next;
        return next;
      });
    };
    const handlePointerUp = () => {
      const committed = pointerLayerOrderRef.current;
      pushHistorySnapshot(blockStyles);
      setBlockStyles(prev => {
        const next = { ...prev };
        committed.forEach((lid, idx) => {
          next[lid] = {
            ...prev[lid],
            zIndex: 50 - idx * 2,
          };
        });
        return next;
      });
      setPointerDraggingLayerId(null);
      setPointerOverLayerId(null);
      setDraggingLayerId(null);
      layerDragAllowedRef.current = null;
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [pointerDraggingLayerId, blockStyles]);

  const [downloadFormat, setDownloadFormat] = useState<'PDF' | 'PNG' | 'JPG'>(
    'PDF'
  );
  const [pdfSubMode, setPdfSubMode] = useState<'PRINT' | 'DIGITAL'>('PRINT');
  const [downloadColorProfile, setDownloadColorProfile] = useState<
    'RGB' | 'CMYK'
  >('CMYK');
  const [cropMarksBleed, setCropMarksBleed] = useState(true);
  const [flattenPdf, setFlattenPdf] = useState(false);
  const [includeNotes, setIncludeNotes] = useState(false);
  const [transparentBg, setTransparentBg] = useState(false);
  const [highQualityMode, setHighQualityMode] = useState(true);
  const [exportImageQuality, setExportImageQuality] = useState<number>(92);
  const [shareAccessEmail, setShareAccessEmail] = useState('');
  const [isShareMemberDropdownOpen, setIsShareMemberDropdownOpen] = useState(false);
  const [shareNewRole, setShareNewRole] = useState<
    'Editor' | 'Viewer' | 'Comment'
  >('Editor');
  const [shareLinkAccess, setShareLinkAccess] = useState<
    'ANYONE_LINK' | 'ADDED_ONLY'
  >('ADDED_ONLY');
  const [exportPageMode, setExportPageMode] = useState<
    'ALL' | 'CURRENT' | 'CUSTOM'
  >('ALL');
  const [selectedExportRecipientIds, setSelectedExportRecipientIds] = useState<
    string[]
  >([]);
  const [isExportingFile, setIsExportingFile] = useState(false);
  const [isRenderingPdfPages, setIsRenderingPdfPages] = useState(false);
  const [shareAccessList, setShareAccessList] = useState<
    Array<{ name: string; role: string }>
  >([
    { name: 'Rev. Dr. Samuel Thomas (Owner)', role: 'Editor' },
    { name: 'Sister Hannah Grace', role: 'Comment' },
  ]);

  // Drag-and-Drop Background State & Multi-Page Active Selection
  const [isDragOverBg, setIsDragOverBg] = useState(false);
  const [selectedCanvaPageId, setSelectedCanvaPageId] = useState<string>('');
  const [loadedMultiPages, setLoadedMultiPages] = useState<
    Array<{
      id: string;
      title: string;
      subtitle: string;
      previewUrl: string;
      width: number;
      height: number;
    }>
  >([]);
  const [smartDetectedArtworkHeader, setSmartDetectedArtworkHeader] =
    useState(false);

  const dragRef = useRef<{
    blockId: CertificateBlockId;
    mode:
      | 'MOVE'
      | 'ROTATE'
      | 'RESIZE_NW'
      | 'RESIZE_NE'
      | 'RESIZE_SW'
      | 'RESIZE_SE'
      | 'RESIZE_N'
      | 'RESIZE_S'
      | 'RESIZE_E'
      | 'RESIZE_W';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origFontSize: number;
    origRotation: number;
    origBoxWidth: number;
    origBoxHeight: number;
    origBaseHeight: number;
    snapshotPushed?: boolean;
  } | null>(null);

  const canvasStageRef = useRef<HTMLDivElement | null>(null);
  const canvasWheelStageRef = useRef<HTMLDivElement | null>(null);
  const marqueeRef = useRef<{ startX: number; startY: number } | null>(null);
  const [marqueeRect, setMarqueeRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchIssuedQuery, setSearchIssuedQuery] = useState('');
  const [mobileStudioTab, setMobileStudioTab] = useState<
    | 'TEMPLATE'
    | 'RECIPIENT'
    | 'TEXT_STYLE'
    | 'WORDING'
    | 'BRANDING'
    | 'BACKGROUND'
    | 'CANVA'
    | 'SETTINGS'
  >('TEMPLATE');
  const [isMobileSheetCollapsed, setIsMobileSheetCollapsed] =
    useState<boolean>(false);

  // Full-Screen Canvas Zoom & Pinch-to-Zoom + Artwork Layout State
  const [canvasZoom, setCanvasZoom] = useState<number>(100);
  const [canvaAutoLayoutPreset, setCanvaAutoLayoutPreset] = useState<
    'FULL_OVERLAY' | 'CENTER_BLANK' | 'NAME_ONLY'
  >('CENTER_BLANK');
  const [canvaImportedFileName, setCanvaImportedFileName] =
    useState<string>('');
  const pinchStartRef = useRef<{ dist: number; startZoom: number } | null>(
    null
  );

  // Safe active block fallback for side-panel controls
  const activeBlockId: CertificateBlockId = selectedBlockId || 'RECIPIENT_NAME';

  // Push Undo snapshot helper
  const pushHistorySnapshot = (
    snapshot: Record<CertificateBlockId, BlockStyleState>
  ) => {
    setHistoryPast(prev => [...prev.slice(-39), snapshot]);
    setHistoryFuture([]);
  };

  const handleUndo = () => {
    setHistoryPast(prev => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setHistoryFuture(fut => [blockStyles, ...fut.slice(0, 39)]);
      setBlockStyles(previous);
      showToast('Undid last change');
      return prev.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setHistoryFuture(prev => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      setHistoryPast(past => [...past.slice(-39), blockStyles]);
      setBlockStyles(next);
      showToast('Redid change');
      return prev.slice(1);
    });
  };

  const allFontOptions = useMemo(
    () =>
      [...customFonts, ...FONT_FAMILY_OPTIONS].map(f => ({
        ...f,
        fontFamily: f.value,
      })),
    [customFonts]
  );

  // Non-passive Ctrl/Cmd + Mouse Wheel smooth zoom on the Certificate Studio stage
  useEffect(() => {
    if (!isFullScreenPreviewOpen) return;
    const el = canvasWheelStageRef.current;
    if (!el) return;
    const handleWheelZoom = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 6 : -6;
        setCanvasZoom(prev => Math.max(35, Math.min(250, prev + delta)));
      }
    };
    el.addEventListener('wheel', handleWheelZoom, { passive: false });
    return () => el.removeEventListener('wheel', handleWheelZoom);
  }, [isFullScreenPreviewOpen]);


  const isPureMediaBlock = activeBlockId === 'CHURCH_LOGO';
  const hasMediaImageControls =
    activeBlockId === 'CHURCH_LOGO' ||
    activeBlockId === 'FOOTER_SIGNATURES' ||
    activeBlockId === 'SECOND_SIGNATURE';

  const handleUploadCustomFont = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const cleanName = file.name.replace(/\.(ttf|otf|woff2|woff)$/i, '');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (reader.result && typeof FontFace !== 'undefined') {
          const fontFace = new FontFace(cleanName, reader.result as ArrayBuffer);
          await fontFace.load();
          (document.fonts as any).add(fontFace);
        }
      } catch {
        // Fallback if FontFace fails
      }
      const fontVal = `'${cleanName}', Georgia, serif`;
      setCustomFonts(prev => [
        { value: fontVal, label: `${cleanName} (Uploaded)` },
        ...prev.filter(f => f.label !== `${cleanName} (Uploaded)`),
      ]);
      updateSelectedBlockStyle({ fontFamily: fontVal });
      showToast(`Custom font "${cleanName}" loaded and applied!`);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleCanvasTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = {
        dist: Math.hypot(dx, dy),
        startZoom: canvasZoom,
      };
    }
  };

  const handleCanvasTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchStartRef.current.dist > 10) {
        const ratio = dist / pinchStartRef.current.dist;
        const nextZoom = Math.min(
          180,
          Math.max(55, Math.round(pinchStartRef.current.startZoom * ratio))
        );
        setCanvasZoom(nextZoom);
      }
    }
  };

  const handleCanvasTouchEnd = () => {
    pinchStartRef.current = null;
  };

  const applyCanvaAutoLayout = (
    preset: 'FULL_OVERLAY' | 'CENTER_BLANK' | 'NAME_ONLY'
  ) => {
    setCanvaAutoLayoutPreset(preset);
    if (preset === 'FULL_OVERLAY') {
      setShowHeaderOnCanva(true);
      setSmartDetectedArtworkHeader(false);
      setBlockStyles(DEFAULT_BLOCK_STYLES);
    } else if (preset === 'CENTER_BLANK') {
      setShowHeaderOnCanva(false);
      setSmartDetectedArtworkHeader(true);
      setBlockStyles({
        ...DEFAULT_BLOCK_STYLES,
        CHURCH_LOGO: { ...DEFAULT_BLOCK_STYLES.CHURCH_LOGO, hidden: true },
        CHURCH_HEADER: { ...DEFAULT_BLOCK_STYLES.CHURCH_HEADER, hidden: true },
        CHURCH_ADDRESS: { ...DEFAULT_BLOCK_STYLES.CHURCH_ADDRESS, hidden: true },
        CHURCH_PHONE: { ...DEFAULT_BLOCK_STYLES.CHURCH_PHONE, hidden: true },
        SUBTITLE: { ...DEFAULT_BLOCK_STYLES.SUBTITLE, y: 12, fontSize: 14 },
        CERTIFIES_LINE: {
          ...DEFAULT_BLOCK_STYLES.CERTIFIES_LINE,
          y: 16,
          fontSize: 14,
        },
        RECIPIENT_NAME: {
          ...DEFAULT_BLOCK_STYLES.RECIPIENT_NAME,
          y: 20,
          fontSize: 38,
        },
        BODY_TEXT: { ...DEFAULT_BLOCK_STYLES.BODY_TEXT, y: 22, fontSize: 15 },
        SCRIPTURE: { ...DEFAULT_BLOCK_STYLES.SCRIPTURE, y: 18, fontSize: 12 },
      });
    } else if (preset === 'NAME_ONLY') {
      setShowHeaderOnCanva(false);
      setSmartDetectedArtworkHeader(true);
      setBlockStyles({
        ...DEFAULT_BLOCK_STYLES,
        CHURCH_LOGO: { ...DEFAULT_BLOCK_STYLES.CHURCH_LOGO, hidden: true },
        CHURCH_HEADER: { ...DEFAULT_BLOCK_STYLES.CHURCH_HEADER, hidden: true },
        CHURCH_ADDRESS: { ...DEFAULT_BLOCK_STYLES.CHURCH_ADDRESS, hidden: true },
        CHURCH_PHONE: { ...DEFAULT_BLOCK_STYLES.CHURCH_PHONE, hidden: true },
        SUBTITLE: { ...DEFAULT_BLOCK_STYLES.SUBTITLE, hidden: true },
        CERTIFIES_LINE: { ...DEFAULT_BLOCK_STYLES.CERTIFIES_LINE, hidden: true },
        SCRIPTURE: { ...DEFAULT_BLOCK_STYLES.SCRIPTURE, hidden: true },
        RECIPIENT_NAME: {
          ...DEFAULT_BLOCK_STYLES.RECIPIENT_NAME,
          y: 8,
          fontSize: 42,
        },
        BODY_TEXT: { ...DEFAULT_BLOCK_STYLES.BODY_TEXT, y: 14, fontSize: 14 },
      });
    }
  };

  // Clipboard image paste inside full-screen editor (Ctrl/Cmd+V pasted PNG/JPG from Canva or screenshot)
  useEffect(() => {
    if (!isFullScreenPreviewOpen) return;
    const handlePasteImage = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            processUploadedBackgroundFile(file);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', handlePasteImage);
    return () => window.removeEventListener('paste', handlePasteImage);
  }, [isFullScreenPreviewOpen]);

  // Real Pixel-Band Smart Background Analysis:
  // Inspects the top 22% header zone vs center 46% body zone to detect embedded certificate titles/headers
  const analyzeArtworkHeaderDensity = (
    dataUrl: string
  ): Promise<'CENTER_BLANK' | 'FULL_OVERLAY'> => {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        try {
          const w = 240;
          const h = 170;
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          if (!ctx) return resolve('CENTER_BLANK');
          ctx.drawImage(img, 0, 0, w, h);

          // Sample inside the horizontal margin (x: 20%..80%) so border frames don't trigger false positives
          const xStart = Math.round(w * 0.22);
          const xEnd = Math.round(w * 0.78);
          const topStart = Math.round(h * 0.1);
          const topEnd = Math.round(h * 0.3);
          const midStart = Math.round(h * 0.42);
          const midEnd = Math.round(h * 0.65);

          const measureInkVariance = (y1: number, y2: number) => {
            const imgData = ctx.getImageData(
              xStart,
              y1,
              xEnd - xStart,
              Math.max(1, y2 - y1)
            ).data;
            let edgeTransitions = 0;
            let darkPixels = 0;
            const total = imgData.length / 4;
            for (let i = 0; i < imgData.length; i += 4) {
              const lum =
                0.299 * imgData[i] +
                0.587 * imgData[i + 1] +
                0.114 * imgData[i + 2];
              if (lum < 185) darkPixels++;
              if (i >= 4) {
                const prevLum =
                  0.299 * imgData[i - 4] +
                  0.587 * imgData[i - 3] +
                  0.114 * imgData[i - 2];
                if (Math.abs(lum - prevLum) > 28) edgeTransitions++;
              }
            }
            return {
              inkRatio: darkPixels / Math.max(1, total),
              edgeRatio: edgeTransitions / Math.max(1, total),
            };
          };

          const topStats = measureInkVariance(topStart, topEnd);
          const midStats = measureInkVariance(midStart, midEnd);
          const hasEmbeddedHeader =
            topStats.edgeRatio > 0.045 ||
            (topStats.inkRatio > 0.08 && topStats.inkRatio > midStats.inkRatio * 1.35);

          resolve(hasEmbeddedHeader ? 'CENTER_BLANK' : 'FULL_OVERLAY');
        } catch {
          resolve('CENTER_BLANK');
        }
      };
      img.onerror = () => resolve('CENTER_BLANK');
      img.src = dataUrl;
    });
  };

  const applyResolvedCanvaDesign = async (
    choice: {
      id?: string;
      title: string;
      previewUrl: string;
      width: number;
      height: number;
    },
    layoutPreset?: 'FULL_OVERLAY' | 'CENTER_BLANK' | 'NAME_ONLY'
  ) => {
    setCanvaBackgroundUrl(choice.previewUrl);
    setUploadedImageDims({ width: choice.width, height: choice.height });
    setPrintSize('AUTO_IMAGE');
    const resolvedPreset =
      layoutPreset || (await analyzeArtworkHeaderDensity(choice.previewUrl));
    applyCanvaAutoLayout(resolvedPreset);
    setCanvaImportedFileName(choice.title);
    if (choice.id) setSelectedCanvaPageId(choice.id);
    setCanvaMultiChoices(null);
    showToast(
      resolvedPreset === 'CENTER_BLANK'
        ? `Applied "${choice.title}" — embedded artwork header detected & church header auto-hidden.`
        : `Applied "${choice.title}" — clean border frame detected, all certificate blocks visible.`
    );
  };

  const processUploadedBackgroundFile = async (file: File) => {
    setCanvaImportedFileName(file.name);
    if (
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf')
    ) {
      setIsRenderingPdfPages(true);
      try {
        const buffer = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: buffer });
        const pdfDoc = await loadingTask.promise;
        const pageCount = Math.min(pdfDoc.numPages, 15);
        const renderedPages: Array<{
          id: string;
          title: string;
          subtitle: string;
          previewUrl: string;
          width: number;
          height: number;
        }> = [];

        for (let p = 1; p <= pageCount; p++) {
          const page = await pdfDoc.getPage(p);
          const baseViewport = page.getViewport({ scale: 1 });
          const targetScale = Math.min(2.0, Math.max(1.2, 1400 / Math.max(baseViewport.width, 600)));
          const viewport = page.getViewport({ scale: targetScale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
            renderedPages.push({
              id: `pdf_real_p${p}`,
              title: `${file.name.replace(/\.pdf$/i, '')} — Page ${p}`,
              subtitle: `${Math.round(viewport.width)} × ${Math.round(viewport.height)} px • ${viewport.width >= viewport.height ? 'Landscape' : 'Portrait'} PDF`,
              previewUrl: canvas.toDataURL('image/png'),
              width: Math.round(viewport.width),
              height: Math.round(viewport.height),
            });
          }
        }

        if (renderedPages.length > 0) {
          setLoadedMultiPages(renderedPages);
          setSelectedCanvaPageId(renderedPages[0].id);
          if (renderedPages.length === 1) {
            await applyResolvedCanvaDesign(renderedPages[0]);
          } else {
            setCanvaMultiChoices(renderedPages);
            showToast(`Rendered all ${renderedPages.length} pages from "${file.name}"!`);
          }
          setIsRenderingPdfPages(false);
          return;
        }
      } catch (err) {
        console.error('PDF.js render fallback:', err);
        showToast('Could not parse PDF stream — try exporting page as PNG or JPG.');
      } finally {
        setIsRenderingPdfPages(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        const img = new Image();
        img.onload = async () => {
          const dims = {
            width: img.naturalWidth || 1400,
            height: img.naturalHeight || 990,
          };
          setCanvaBackgroundUrl(dataUrl);
          setUploadedImageDims(dims);
          setPrintSize('AUTO_IMAGE');
          const detectedLayout = await analyzeArtworkHeaderDensity(dataUrl);
          applyCanvaAutoLayout(detectedLayout);
          showToast(
            detectedLayout === 'CENTER_BLANK'
              ? 'Artwork analyzed: embedded header detected & redundant church header auto-hidden.'
              : 'Clean border frame detected: all certificate fields kept visible & aligned.'
          );
        };
        img.src = dataUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCanvaFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processUploadedBackgroundFile(file);
  };

  // Clipboard paste button handler for Canva / artwork import tab
  const handlePasteArtworkFromClipboard = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && 'read' in navigator.clipboard) {
        const clipItems = await (navigator.clipboard as any).read();
        for (const clipItem of clipItems) {
          const imgType = clipItem.types.find((t: string) => t.startsWith('image/'));
          if (imgType) {
            const blob = await clipItem.getType(imgType);
            const file = new File([blob], 'pasted-artwork.png', { type: imgType });
            processUploadedBackgroundFile(file);
            return;
          }
        }
      }
      showToast('Press Ctrl+V (or Cmd+V) anywhere in the editor after copying an image, or upload a PNG/JPG/PDF file.');
    } catch {
      showToast('Press Ctrl+V (or Cmd+V) anywhere in the editor to paste an image, or choose a PNG/JPG/PDF file.');
    }
  };

  const selectedTemplate = useMemo(
    () =>
      templates.find(t => t.id === selectedTemplateId) || DEFAULT_TEMPLATES[0],
    [templates, selectedTemplateId]
  );

  const activeBorderPreset = useMemo(
    () =>
      BORDER_DESIGN_PRESETS.find(b => b.id === borderDesignId) ||
      BORDER_DESIGN_PRESETS[0],
    [borderDesignId]
  );

  // Compute exact changes between current studio state and saved template
  const pendingTemplateChanges = useMemo(() => {
    const changes: { field: string; before: string; after: string }[] = [];
    if ((selectedTemplate.headerSubtitle || '') !== headerSubtitleText) {
      changes.push({
        field: 'Header Subtitle',
        before: selectedTemplate.headerSubtitle || '(default)',
        after: headerSubtitleText || '(empty)',
      });
    }
    if ((selectedTemplate.introLine || '') !== certifiesIntroLine) {
      changes.push({
        field: 'Introductory Line',
        before: selectedTemplate.introLine || '(default)',
        after: certifiesIntroLine || '(empty)',
      });
    }
    if ((selectedTemplate.bodyTemplate || '') !== customBodyOverride) {
      changes.push({
        field: 'Certificate Wording',
        before: (selectedTemplate.bodyTemplate || '').slice(0, 48) + '…',
        after: (customBodyOverride || '').slice(0, 48) + '…',
      });
    }
    if ((selectedTemplate.scriptureQuote || '') !== customScriptureOverride) {
      changes.push({
        field: 'Scripture Verse',
        before: selectedTemplate.scriptureQuote ? 'Updated verse' : 'None',
        after: customScriptureOverride ? customScriptureOverride.slice(0, 48) + '…' : 'None',
      });
    }
    if ((selectedTemplate.borderPresetId || '') !== borderDesignId) {
      const oldPreset = BORDER_DESIGN_PRESETS.find(b => b.id === selectedTemplate.borderPresetId)?.label || 'Default';
      changes.push({
        field: 'Ornamental Frame',
        before: oldPreset,
        after: activeBorderPreset.label,
      });
    }
    if (Boolean(selectedTemplate.showSecondSignature) !== Boolean(showSecondSignature)) {
      changes.push({
        field: 'Second Signature',
        before: selectedTemplate.showSecondSignature ? 'Enabled' : 'Disabled',
        after: showSecondSignature ? 'Enabled' : 'Disabled',
      });
    }
    if (canvaBackgroundUrl && canvaBackgroundUrl !== selectedTemplate.customBackgroundUrl) {
      changes.push({
        field: 'Custom Background',
        before: selectedTemplate.customBackgroundUrl ? 'Previous Artwork' : 'None',
        after: 'Updated Artwork',
      });
    }
    return changes;
  }, [
    selectedTemplate,
    headerSubtitleText,
    certifiesIntroLine,
    customBodyOverride,
    customScriptureOverride,
    borderDesignId,
    activeBorderPreset,
    showSecondSignature,
    canvaBackgroundUrl,
  ]);

  // Open Confirmation Modal before updating active template
  const handleUpdateActiveTemplate = () => {
    setIsConfirmUpdateTemplateOpen(true);
  };

  const executeConfirmUpdateTemplate = () => {
    const updatedTemplates = templates.map(tpl =>
      tpl.id === selectedTemplate.id
        ? {
            ...tpl,
            headerSubtitle: headerSubtitleText,
            introLine: certifiesIntroLine,
            bodyTemplate: customBodyOverride,
            scriptureQuote: customScriptureOverride,
            borderPresetId: borderDesignId,
            accentColor: activeBorderPreset.accent,
            customBackgroundUrl: canvaBackgroundUrl || tpl.customBackgroundUrl,
            showSecondSignature,
          }
        : tpl
    );
    saveTemplates(updatedTemplates);
    setIsConfirmUpdateTemplateOpen(false);
    triggerHaptic(10);
    showToast(`Updated "${selectedTemplate.name}" template`);
  };

  const activePrintSize = useMemo(() => {
    const base =
      PRINT_SIZE_OPTIONS.find(p => p.value === printSize) ||
      PRINT_SIZE_OPTIONS[0];
    if (printSize === 'CUSTOM') {
      const safeW = Math.max(
        customPaperUnit === 'px' ? 200 : 5,
        Number(customPaperWidth) || 29.7
      );
      const safeH = Math.max(
        customPaperUnit === 'px' ? 200 : 5,
        Number(customPaperHeight) || 21
      );
      const ratio = safeW / safeH;
      const targetWidth = ratio >= 1 ? 980 : Math.round(980 * ratio);
      const targetHeight = ratio >= 1 ? Math.round(980 / ratio) : 980;
      const cssUnit = customPaperUnit;
      return {
        ...base,
        label: `Custom — ${safeW} × ${safeH} ${customPaperUnit}`,
        widthPx: targetWidth,
        heightPx: targetHeight,
        aspectRatio: `${safeW} / ${safeH}`,
        pageCss: `${safeW}${cssUnit} ${safeH}${cssUnit}`,
      };
    }
    if (printSize === 'AUTO_IMAGE' && uploadedImageDims) {
      const ratio = uploadedImageDims.width / uploadedImageDims.height;
      const targetWidth = ratio >= 1 ? 980 : Math.round(980 * ratio);
      const targetHeight = ratio >= 1 ? Math.round(980 / ratio) : 980;
      return {
        ...base,
        widthPx: targetWidth,
        heightPx: targetHeight,
        aspectRatio: `${uploadedImageDims.width} / ${uploadedImageDims.height}`,
        pageCss: ratio >= 1 ? 'A4 landscape' : 'A4 portrait',
      };
    }
    return base;
  }, [
    printSize,
    uploadedImageDims,
    customPaperWidth,
    customPaperHeight,
    customPaperUnit,
  ]);

  const isBaptismCategory = selectedTemplate.category === 'BAPTISM';
  const isSundaySchoolCategory = selectedTemplate.category === 'SUNDAY_SCHOOL';

  // Effective field visibility based on template config and category defaults
  const showCertNumberField = selectedTemplate.showCertNumber ?? true;
  const showDobField =
    selectedTemplate.showDob !== undefined
      ? selectedTemplate.showDob
      : !isSundaySchoolCategory && selectedTemplate.category !== 'MARRIAGE';
  const showBaptismDateField =
    selectedTemplate.showBaptismDate !== undefined
      ? selectedTemplate.showBaptismDate
      : isBaptismCategory;
  const showEventDateField =
    selectedTemplate.showEventDate !== undefined
      ? selectedTemplate.showEventDate
      : !isBaptismCategory;
  const showParentsField =
    selectedTemplate.showParents !== undefined
      ? selectedTemplate.showParents
      : !isSundaySchoolCategory;

  // Sync template defaults when template changes
  useEffect(() => {
    setHeaderSubtitleText(selectedTemplate.headerSubtitle || '');
    setCertifiesIntroLine(
      selectedTemplate.introLine ||
        (selectedTemplate.category === 'SUNDAY_SCHOOL'
          ? 'Proudly presented to'
          : 'This certifies that')
    );
    setCustomBodyOverride(selectedTemplate.bodyTemplate);
    setCustomScriptureOverride(selectedTemplate.scriptureQuote || '');
    setCanvaBackgroundUrl(selectedTemplate.canvaBackgroundDataUrl || '');

    if (selectedTemplate.naturalWidth && selectedTemplate.naturalHeight) {
      setUploadedImageDims({
        width: selectedTemplate.naturalWidth,
        height: selectedTemplate.naturalHeight,
      });
    }

    if (selectedTemplate.borderPresetId) {
      setBorderDesignId(selectedTemplate.borderPresetId);
    } else if (selectedTemplate.category === 'SUNDAY_SCHOOL') {
      setBorderDesignId('ROYAL_CATHEDRAL_NAVY');
    } else if (selectedTemplate.category === 'MARRIAGE') {
      setBorderDesignId('CRIMSON_COVENANT');
    } else if (selectedTemplate.category === 'BAPTISM') {
      setBorderDesignId('EMERALD_SANCTUARY');
    } else {
      setBorderDesignId('CLASSIC_DOUBLE_GOLD');
    }

    // Hide Second Signature by default on all templates EXCEPT Sunday School Certificate
    setShowSecondSignature(
      selectedTemplate.showSecondSignature !== undefined
        ? selectedTemplate.showSecondSignature
        : selectedTemplate.category === 'SUNDAY_SCHOOL'
    );
  }, [selectedTemplate]);

  useEffect(() => {
    if (initialCategory) {
      const match = templates.find(t => t.category === initialCategory);
      if (match) setSelectedTemplateId(match.id);
    }
  }, [initialCategory, templates]);

  const resolveMemberParents = (m: Member): string => {
    if (!m.familyName && !m.householdId) return '';
    const parents = members.filter(
      other =>
        other.id !== m.id &&
        ((m.familyName && other.familyName === m.familyName) ||
          (m.householdId && other.householdId === m.householdId)) &&
        (other.familyRole === 'HEAD' ||
          other.familyRole === 'SPOUSE' ||
          (other.familyRole as string) === 'Head' ||
          (other.familyRole as string) === 'Spouse')
    );
    return parents.map(p => p.name).join(' & ');
  };

  useEffect(() => {
    if (!initialMemberId) return;
    const m = members.find(mem => mem.id === initialMemberId);
    if (!m) return;
    const resolvedParents = resolveMemberParents(m);
    const item: RecipientQueueItem = {
      id: `rec_${m.id}`,
      memberId: m.id,
      name: m.name,
      dob: m.dateOfBirth || m.dob || '',
      baptismDate: m.baptismDate || todayIso,
      parentsNames: resolvedParents,
      certificateNumber: generateNextCertNumber(0),
    };
    setRecipientsQueue([item]);
    setActiveRecipientIndex(0);
    if (item.dob) setDob(item.dob);
    if (item.baptismDate) setBaptismDate(item.baptismDate);
    setParentsNames(resolvedParents);
  }, [initialMemberId, members]);

  const currentRecipient =
    recipientsQueue[activeRecipientIndex] ||
    recipientsQueue[0] || {
      id: 'fallback',
      name: 'Recipient Name',
      certificateNumber: generateNextCertNumber(0),
    };

  const handleSelectRecipientIndex = (idx: number) => {
    const target = recipientsQueue[idx];
    if (!target) return;
    setActiveRecipientIndex(idx);
    if (target.dob) setDob(target.dob);
    if (target.baptismDate) setBaptismDate(target.baptismDate);
    if (target.parentsNames !== undefined) setParentsNames(target.parentsNames);
  };

  const updateCurrentRecipient = (patch: Partial<RecipientQueueItem>) => {
    setRecipientsQueue(prev =>
      prev.map((item, idx) =>
        idx === activeRecipientIndex ? { ...item, ...patch } : item
      )
    );
  };

  const handleToggleMemberInRecipients = (memberId: string) => {
    if (!memberId) return;
    const m = members.find(mem => mem.id === memberId);
    if (!m) return;

    const existingIdx = recipientsQueue.findIndex(r => r.memberId === m.id);
    if (existingIdx >= 0) {
      if (recipientsQueue.length > 1) {
        const next = recipientsQueue.filter((_, i) => i !== existingIdx);
        setRecipientsQueue(next);
        setActiveRecipientIndex(
          Math.max(0, Math.min(activeRecipientIndex, next.length - 1))
        );
      } else {
        handleSelectRecipientIndex(existingIdx);
      }
      return;
    }

    const resolvedParents = resolveMemberParents(m);
    const isReplacingInitialPlaceholder =
      recipientsQueue.length === 1 &&
      recipientsQueue[0].id === 'rec_initial' &&
      !recipientsQueue[0].memberId;

    const newEntry: RecipientQueueItem = {
      id: `rec_${m.id}_${Date.now()}`,
      memberId: m.id,
      name: m.name,
      dob: m.dateOfBirth || m.dob || dob,
      baptismDate: m.baptismDate || baptismDate,
      parentsNames: resolvedParents,
      certificateNumber: generateNextCertNumber(
        isReplacingInitialPlaceholder ? 0 : recipientsQueue.length
      ),
    };

    if (isReplacingInitialPlaceholder) {
      setRecipientsQueue([newEntry]);
      setActiveRecipientIndex(0);
    } else {
      const next = [...recipientsQueue, newEntry];
      setRecipientsQueue(next);
      setActiveRecipientIndex(next.length - 1);
    }

    if (newEntry.dob) setDob(newEntry.dob);
    if (newEntry.baptismDate) setBaptismDate(newEntry.baptismDate);
    setParentsNames(resolvedParents);
  };

  const handleAddMemberToRecipients = (memberId: string) => {
    setMemberDropdownValue(memberId);
    handleToggleMemberInRecipients(memberId);
  };

  // Distinct Groups / Sunday School classes from members for filtering
  const availableMemberGroups = useMemo(() => {
    const set = new Set<string>();
    members.forEach(m => {
      if (m.ministryGroup) set.add(m.ministryGroup);
      if (Array.isArray(m.groups)) m.groups.forEach(g => g && set.add(g));
    });
    ['Sunday School — Primary', 'Sunday School — Junior', 'Sunday School — Senior', 'Youth Fellowship', 'Choir & Worship'].forEach(
      g => set.add(g)
    );
    return Array.from(set);
  }, [members]);

  const filteredDirectoryMembers = useMemo(() => {
    return members.filter(m => {
      if (m.isArchived) return false;
      if (recipientGroupFilter !== 'ALL') {
        const matchesDept = m.ministryGroup === recipientGroupFilter;
        const matchesGrp =
          Array.isArray(m.groups) && m.groups.includes(recipientGroupFilter);
        const matchesSundaySchool =
          recipientGroupFilter.startsWith('Sunday School') &&
          (m.familyRole === 'CHILD' ||
            (m.familyRole as string) === 'Child' ||
            matchesDept ||
            matchesGrp);
        if (!matchesDept && !matchesGrp && !matchesSundaySchool) return false;
      }
      if (memberMultiSearch.trim()) {
        const q = memberMultiSearch.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          (m.envelopeNumber || '').toLowerCase().includes(q) ||
          (m.phone || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [members, recipientGroupFilter, memberMultiSearch]);

  const handleAddCustomNonMember = () => {
    if (!customNewPersonName.trim()) return;
    const isReplacingInitialPlaceholder =
      recipientsQueue.length === 1 &&
      recipientsQueue[0].id === 'rec_initial' &&
      !recipientsQueue[0].memberId;

    const newEntry: RecipientQueueItem = {
      id: `rec_custom_${Date.now()}`,
      name: customNewPersonName.trim(),
      dob,
      baptismDate,
      parentsNames,
      certificateNumber: generateNextCertNumber(
        isReplacingInitialPlaceholder ? 0 : recipientsQueue.length
      ),
      isCustomNonMember: true,
    };

    if (isReplacingInitialPlaceholder) {
      setRecipientsQueue([newEntry]);
      setActiveRecipientIndex(0);
    } else {
      const next = [...recipientsQueue, newEntry];
      setRecipientsQueue(next);
      setActiveRecipientIndex(next.length - 1);
    }
    setCustomNewPersonName('');
    setIsAddingCustomPerson(false);
  };

  const handleRemoveRecipientFromQueue = (idx: number) => {
    if (recipientsQueue.length <= 1) return;
    const next = recipientsQueue.filter((_, i) => i !== idx);
    setRecipientsQueue(next);
    setActiveRecipientIndex(
      Math.max(0, Math.min(activeRecipientIndex, next.length - 1))
    );
  };

  // Dragging, 8-Point Resizing, and Rotating handlers with Canva-style Shift/Alt/Ctrl smart snapping
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragRef.current) return;
      const {
        blockId,
        mode,
        startX,
        startY,
        origX,
        origY,
        origFontSize,
        origRotation,
        origBoxWidth,
        origBoxHeight,
        origBaseHeight,
      } = dragRef.current;

      const scaleFactor = Math.max(0.4, canvasZoom / 100);
      const dx = (e.clientX - startX) / scaleFactor;
      const dy = (e.clientY - startY) / scaleFactor;

      if (!dragRef.current.snapshotPushed && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
        dragRef.current.snapshotPushed = true;
        pushHistorySnapshot(blockStyles);
      }

      // 4 Corner Proportional Resize Handles (NW, NE, SW, SE) — anchors opposite edge cleanly
      if (
        mode === 'RESIZE_NW' ||
        mode === 'RESIZE_NE' ||
        mode === 'RESIZE_SW' ||
        mode === 'RESIZE_SE'
      ) {
        const signX = mode === 'RESIZE_NW' || mode === 'RESIZE_SW' ? -1 : 1;
        const signY = mode === 'RESIZE_NW' || mode === 'RESIZE_NE' ? -1 : 1;
        const delta = Math.round((dx * signX + dy * signY) / 4.5);
        const maxSz = blockId === 'CHURCH_LOGO' ? 140 : 96;
        const nextSize = Math.max(8, Math.min(maxSz, origFontSize + delta));
        setBlockStyles(prev => ({
          ...prev,
          [blockId]: {
            ...prev[blockId],
            fontSize: nextSize,
            baseHeight: prev[blockId]?.baseHeight || origBaseHeight,
          },
        }));
        return;
      }

      // 4 Independent Center-Edge Bounding Box Resize Handles (E, W, N, S) — opposite edge stays anchored & zero sibling shift
      const isFooterBlock =
        blockId === 'DATE_ISSUED' ||
        blockId === 'SECOND_SIGNATURE' ||
        blockId === 'FOOTER_SIGNATURES';

      if (mode === 'RESIZE_E') {
        const nextW = Math.max(96, Math.min(880, Math.round(origBoxWidth + dx)));
        const appliedDw = nextW - origBoxWidth;
        const nextX = isFooterBlock ? origX : Math.round(origX + appliedDw / 2);
        setBlockStyles(prev => ({
          ...prev,
          [blockId]: {
            ...prev[blockId],
            boxWidth: nextW,
            x: nextX,
          },
        }));
        return;
      }
      if (mode === 'RESIZE_W') {
        const nextW = Math.max(96, Math.min(880, Math.round(origBoxWidth - dx)));
        const appliedDw = nextW - origBoxWidth;
        const nextX = isFooterBlock
          ? Math.round(origX - appliedDw)
          : Math.round(origX - appliedDw / 2);
        setBlockStyles(prev => ({
          ...prev,
          [blockId]: {
            ...prev[blockId],
            boxWidth: nextW,
            x: nextX,
          },
        }));
        return;
      }
      if (mode === 'RESIZE_S') {
        const nextH = Math.max(24, Math.min(360, Math.round(origBoxHeight + dy)));
        const appliedDh = nextH - origBoxHeight;
        const nextY = isFooterBlock ? Math.round(origY + appliedDh) : origY;
        setBlockStyles(prev => ({
          ...prev,
          [blockId]: {
            ...prev[blockId],
            boxHeight: nextH,
            baseHeight: prev[blockId]?.baseHeight || origBaseHeight,
            y: nextY,
          },
        }));
        return;
      }
      if (mode === 'RESIZE_N') {
        const nextH = Math.max(24, Math.min(360, Math.round(origBoxHeight - dy)));
        const appliedDh = nextH - origBoxHeight;
        const nextY = isFooterBlock ? origY : Math.round(origY - appliedDh);
        setBlockStyles(prev => ({
          ...prev,
          [blockId]: {
            ...prev[blockId],
            boxHeight: nextH,
            baseHeight: prev[blockId]?.baseHeight || origBaseHeight,
            y: nextY,
          },
        }));
        return;
      }

      if (mode === 'ROTATE') {
        let nextRot = Math.round((origRotation + dx * 0.6) % 360);
        if (e.shiftKey) {
          nextRot = Math.round(nextRot / 15) * 15;
        }
        setBlockStyles(prev => ({
          ...prev,
          [blockId]: {
            ...prev[blockId],
            rotation: nextRot,
          },
        }));
        return;
      }

      let nextX = Math.round(origX + dx);
      let nextY = Math.round(origY + dy);

      const isModifierSnap = e.shiftKey || e.ctrlKey || e.altKey || e.metaKey;
      const snapThreshold = isModifierSnap ? 16 : 7;
      let verticalCenter = false;
      let horizontalCenter = false;
      let alignedBlockLabel: string | undefined;

      // Shift locks axis when dragging with strong directional movement
      if (e.shiftKey && Math.abs(dx) > 12 && Math.abs(dy) < 10) {
        nextY = origY;
        horizontalCenter = true;
      } else if (e.shiftKey && Math.abs(dy) > 12 && Math.abs(dx) < 10) {
        nextX = origX;
        verticalCenter = true;
      }

      if (Math.abs(nextX) <= snapThreshold) {
        nextX = 0;
        verticalCenter = true;
      }
      if (Math.abs(nextY) <= snapThreshold) {
        nextY = 0;
        horizontalCenter = true;
      }

      // Snap to sibling elements
      (Object.keys(blockStyles) as CertificateBlockId[]).forEach(otherId => {
        if (otherId === blockId) return;
        const other = blockStyles[otherId];
        if (other && !other.hidden && Math.abs(nextX - other.x) <= (isModifierSnap ? 10 : 5) && nextX !== 0) {
          nextX = other.x;
          verticalCenter = true;
          alignedBlockLabel = BLOCK_LABELS[otherId];
        }
      });

      // Show guide indicators immediately when holding Shift/Alt/Ctrl
      if (isModifierSnap && !verticalCenter && !horizontalCenter) {
        verticalCenter = Math.abs(nextX) <= 24;
        horizontalCenter = Math.abs(nextY) <= 24;
      }

      setActiveAlignmentGuides({
        verticalCenter,
        horizontalCenter,
        alignedBlockLabel,
      });

      const actualDx = nextX - origX;
      const actualDy = nextY - origY;

      const activeGroupId = blockStyles[blockId]?.groupId;
      const targetIds =
        selectedBlockIds.includes(blockId) && selectedBlockIds.length > 1
          ? selectedBlockIds
          : activeGroupId
            ? (Object.keys(blockStyles) as CertificateBlockId[]).filter(
                k => blockStyles[k]?.groupId === activeGroupId
              )
            : [blockId];

      setBlockStyles(prev => {
        const next = { ...prev };
        targetIds.forEach(id => {
          if (id === blockId) {
            next[id] = { ...prev[id], x: nextX, y: nextY };
          } else {
            next[id] = {
              ...prev[id],
              x: prev[id].x + (actualDx - (prev[blockId].x - origX)),
              y: prev[id].y + (actualDy - (prev[blockId].y - origY)),
            };
          }
        });
        return next;
      });
    };

    const handleMouseUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setActiveAlignmentGuides({
          verticalCenter: false,
          horizontalCenter: false,
        });
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!dragRef.current || !e.touches[0]) return;
      const touch = e.touches[0];
      const dx = touch.clientX - dragRef.current.startX;
      const dy = touch.clientY - dragRef.current.startY;
      const { blockId, origX, origY } = dragRef.current;

      let nextX = Math.round(origX + dx);
      let nextY = Math.round(origY + dy);

      let verticalCenter = false;
      let horizontalCenter = false;
      if (Math.abs(nextX) <= 7) {
        nextX = 0;
        verticalCenter = true;
      }
      if (Math.abs(nextY) <= 7) {
        nextY = 0;
        horizontalCenter = true;
      }

      setActiveAlignmentGuides({
        verticalCenter,
        horizontalCenter,
      });

      setBlockStyles(prev => ({
        ...prev,
        [blockId]: {
          ...prev[blockId],
          x: nextX,
          y: nextY,
        },
      }));
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [blockStyles, selectedBlockIds, canvasZoom]);

  const handleCopyBlockStyle = (targetId?: CertificateBlockId | null) => {
    const id = targetId || selectedBlockId;
    if (!id) return;
    const st = blockStyles[id] || DEFAULT_BLOCK_STYLES[id];
    setCopiedBlockStyle({
      fontSize: st.fontSize,
      fontFamily: st.fontFamily,
      color: st.color,
      textAlign: st.textAlign,
      textCase: st.textCase,
      bold: st.bold,
      italic: st.italic,
      underline: st.underline,
      strikethrough: st.strikethrough,
      letterSpacing: st.letterSpacing,
      lineHeight: st.lineHeight,
      opacity: st.opacity,
      rotation: st.rotation,
    });
    showToast(`Copied style of ${BLOCK_LABELS[id]}`);
  };

  const handlePasteBlockStyle = (targetId?: CertificateBlockId | null) => {
    const id = targetId || selectedBlockId;
    if (!id || !copiedBlockStyle) {
      showToast('Copy an element first (Ctrl+C)');
      return;
    }
    pushHistorySnapshot(blockStyles);
    setBlockStyles(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        ...copiedBlockStyle,
      },
    }));
    showToast(`Pasted style onto ${BLOCK_LABELS[id]}`);
  };

  const handleDuplicateBlockOffset = (targetId?: CertificateBlockId | null) => {
    const id = targetId || selectedBlockId;
    if (!id) return;
    const st = blockStyles[id] || DEFAULT_BLOCK_STYLES[id];
    handleCopyBlockStyle(id);
    pushHistorySnapshot(blockStyles);
    setBlockStyles(prev => ({
      ...prev,
      [id]: {
        ...st,
        x: st.x + 14,
        y: st.y + 14,
        hidden: false,
      },
    }));
    showToast(`Duplicated style & nudged ${BLOCK_LABELS[id]}`);
  };

  const handleHideOrDeleteBlock = (targetId?: CertificateBlockId | null) => {
    const targets = targetId
      ? [targetId]
      : selectedBlockIds.length > 0
        ? selectedBlockIds
        : selectedBlockId
          ? [selectedBlockId]
          : [];
    const unlocked = targets.filter(id => !blockStyles[id]?.locked);
    if (unlocked.length === 0) return;
    pushHistorySnapshot(blockStyles);
    setBlockStyles(prev => {
      const next = { ...prev };
      unlocked.forEach(id => {
        next[id] = { ...prev[id], hidden: true };
      });
      return next;
    });
    showToast(`Hidden ${unlocked.length} element(s) — restore anytime in Layers`);
  };

  // Click-and-Drag Marquee Selection + Canva Keyboard Shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+V, Ctrl+D, Ctrl+G, Delete, Escape)
  useEffect(() => {
    const handleMarqueeMove = (e: MouseEvent) => {
      if (!marqueeRef.current || !canvasStageRef.current) return;
      const stageBox = canvasStageRef.current.getBoundingClientRect();
      const curX = Math.max(0, Math.min(stageBox.width, e.clientX - stageBox.left));
      const curY = Math.max(0, Math.min(stageBox.height, e.clientY - stageBox.top));
      const left = Math.min(marqueeRef.current.startX, curX);
      const top = Math.min(marqueeRef.current.startY, curY);
      const width = Math.abs(curX - marqueeRef.current.startX);
      const height = Math.abs(curY - marqueeRef.current.startY);
      setMarqueeRect({ left, top, width, height });
    };

    const handleMarqueeUp = () => {
      if (!marqueeRef.current) return;
      if (canvasStageRef.current && marqueeRect && marqueeRect.width > 8 && marqueeRect.height > 8) {
        const stageBox = canvasStageRef.current.getBoundingClientRect();
        const selLeft = stageBox.left + marqueeRect.left;
        const selRight = selLeft + marqueeRect.width;
        const selTop = stageBox.top + marqueeRect.top;
        const selBottom = selTop + marqueeRect.height;
        const hits: CertificateBlockId[] = [];
        canvasStageRef.current.querySelectorAll<HTMLElement>('[data-cert-block]').forEach(el => {
          if (el.style.visibility === 'hidden') return;
          const r = el.getBoundingClientRect();
          const overlaps =
            r.left < selRight && r.right > selLeft && r.top < selBottom && r.bottom > selTop;
          const id = el.getAttribute('data-cert-block') as CertificateBlockId | null;
          if (overlaps && id) hits.push(id);
        });
        if (hits.length > 0) {
          setSelectedBlockIds(hits);
          setSelectedBlockId(hits[0]);
        }
      }
      marqueeRef.current = null;
      setMarqueeRect(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isFullScreenPreviewOpen || editingInlineBlockId) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const activeId = selectedBlockId;

      if (mod && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (mod && (key === 'y' || (key === 'z' && e.shiftKey))) {
        e.preventDefault();
        handleRedo();
      } else if (mod && key === 'c') {
        if (activeId) {
          e.preventDefault();
          handleCopyBlockStyle(activeId);
        }
      } else if (mod && key === 'v') {
        if (copiedBlockStyle && activeId) {
          e.preventDefault();
          handlePasteBlockStyle(activeId);
        }
      } else if (mod && key === 'd') {
        if (activeId) {
          e.preventDefault();
          handleDuplicateBlockOffset(activeId);
        }
      } else if (mod && key === 'b') {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({ bold: !blockStyles[activeId]?.bold });
        }
      } else if (mod && key === 'i') {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({ italic: !blockStyles[activeId]?.italic });
        }
      } else if (mod && key === 'u') {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({
            underline: !blockStyles[activeId]?.underline,
          });
        }
      } else if (mod && e.shiftKey && key === 'l') {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({ textAlign: 'left' });
        }
      } else if (mod && e.shiftKey && key === 'c') {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({ textAlign: 'center' });
        }
      } else if (mod && e.shiftKey && key === 'r') {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({ textAlign: 'right' });
        }
      } else if (mod && e.shiftKey && (e.key === '>' || e.key === '.')) {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({
            fontSize: Math.min(96, (blockStyles[activeId]?.fontSize || 16) + 2),
          });
        }
      } else if (mod && e.shiftKey && (e.key === '<' || e.key === ',')) {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({
            fontSize: Math.max(8, (blockStyles[activeId]?.fontSize || 16) - 2),
          });
        }
      } else if (!mod && e.shiftKey && key === 'r') {
        e.preventDefault();
        setShowRulerGuides(prev => !prev);
      } else if (mod && key === 'l') {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({ locked: !blockStyles[activeId]?.locked });
        }
      } else if (mod && key === 'g') {
        e.preventDefault();
        if (selectedBlockIds.length >= 2 || (activeId && blockStyles[activeId]?.groupId)) {
          handleGroupSelectedBlocks();
        }
      } else if (mod && key === ']') {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({
            zIndex: (blockStyles[activeId]?.zIndex || 10) + 5,
          });
        }
      } else if (mod && key === '[') {
        if (activeId) {
          e.preventDefault();
          updateSelectedBlockStyle({
            zIndex: Math.max(1, (blockStyles[activeId]?.zIndex || 10) - 5),
          });
        }
      } else if (mod && (key === '=' || key === '+')) {
        e.preventDefault();
        setCanvasZoom(z => Math.min(250, z + 10));
      } else if (mod && key === '-') {
        e.preventDefault();
        setCanvasZoom(z => Math.max(35, z - 10));
      } else if (mod && key === '0') {
        e.preventDefault();
        setCanvasZoom(100);
      } else if (
        (e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight') &&
        activeId &&
        !blockStyles[activeId]?.locked
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dxNudge =
          e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dyNudge =
          e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const targets =
          selectedBlockIds.length > 1 ? selectedBlockIds : [activeId];
        pushHistorySnapshot(blockStyles);
        setBlockStyles(prev => {
          const next = { ...prev };
          targets.forEach(id => {
            if (!prev[id]?.locked) {
              next[id] = {
                ...prev[id],
                x: (prev[id]?.x || 0) + dxNudge,
                y: (prev[id]?.y || 0) + dyNudge,
              };
            }
          });
          return next;
        });
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedBlockIds.length > 0 || activeId) {
          e.preventDefault();
          handleHideOrDeleteBlock();
        }
      } else if (e.key === 'Escape') {
        setEditingInlineBlockId(null);
        setContextMenu(null);
        setIsColorPopoverOpen(false);
        setIsSpacingPopoverOpen(false);
        setIsOpacityPopoverOpen(false);
        setIsMediaFilterPopoverOpen(false);
        setIsMediaBorderPopoverOpen(false);
        setIsSizePopoverOpen(false);
        setSelectedBlockId(null);
        setSelectedBlockIds([]);
      }
    };

    window.addEventListener('mousemove', handleMarqueeMove);
    window.addEventListener('mouseup', handleMarqueeUp);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousemove', handleMarqueeMove);
      window.removeEventListener('mouseup', handleMarqueeUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    isFullScreenPreviewOpen,
    editingInlineBlockId,
    marqueeRect,
    selectedBlockId,
    selectedBlockIds,
    blockStyles,
    copiedBlockStyle,
    historyPast,
    historyFuture,
  ]);

  const startBlockDrag = (
    e: React.MouseEvent,
    blockId: CertificateBlockId,
    mode:
      | 'MOVE'
      | 'ROTATE'
      | 'RESIZE_NW'
      | 'RESIZE_NE'
      | 'RESIZE_SW'
      | 'RESIZE_SE'
      | 'RESIZE_N'
      | 'RESIZE_S'
      | 'RESIZE_E'
      | 'RESIZE_W' = 'MOVE'
  ) => {
    if (!isFullScreenPreviewOpen) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    setContextMenu(null);
    if (editingInlineBlockId === blockId) return;
    const current = blockStyles[blockId] || DEFAULT_BLOCK_STYLES[blockId];
    triggerHaptic(6);

    if (e.shiftKey && mode === 'MOVE') {
      setSelectedBlockIds(prev =>
        prev.includes(blockId)
          ? prev.length > 1
            ? prev.filter(id => id !== blockId)
            : prev
          : [...prev, blockId]
      );
      setSelectedBlockId(blockId);
    } else {
      setSelectedBlockId(blockId);
      if (!selectedBlockIds.includes(blockId)) {
        setSelectedBlockIds([blockId]);
      }
    }

    if (current.locked) return;

    const blockEl = (e.currentTarget as HTMLElement)?.closest('[data-cert-block]') as HTMLElement | null;
    const measuredW = blockEl ? blockEl.offsetWidth : 340;
    const measuredH = blockEl ? blockEl.offsetHeight : 48;

    dragRef.current = {
      blockId,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: current.x,
      origY: current.y,
      origFontSize: current.fontSize || 16,
      origRotation: current.rotation || 0,
      origBoxWidth: current.boxWidth || measuredW,
      origBoxHeight: current.boxHeight || measuredH,
      origBaseHeight: current.baseHeight || measuredH,
      snapshotPushed: false,
    };
  };

  const startBlockTouchDrag = (
    e: React.TouchEvent,
    blockId: CertificateBlockId
  ) => {
    if (!isFullScreenPreviewOpen) return;
    if (editingInlineBlockId === blockId || !e.touches[0]) return;
    const current = blockStyles[blockId] || DEFAULT_BLOCK_STYLES[blockId];
    triggerHaptic(6);
    setSelectedBlockId(blockId);
    setSelectedBlockIds([blockId]);
    if (current.locked) return;
    const touch = e.touches[0];
    dragRef.current = {
      blockId,
      mode: 'MOVE',
      startX: touch.clientX,
      startY: touch.clientY,
      origX: current.x,
      origY: current.y,
      origFontSize: current.fontSize || 16,
      origRotation: current.rotation || 0,
      origBoxWidth: current.boxWidth || 340,
      origBoxHeight: current.boxHeight || 48,
      origBaseHeight: current.baseHeight || 48,
      snapshotPushed: false,
    };
  };

  const updateSelectedBlockStyle = (
    patch: Partial<BlockStyleState>,
    skipHistory = false
  ) => {
    if (!skipHistory) {
      pushHistorySnapshot(blockStyles);
    }
    setBlockStyles(prev => {
      const next = { ...prev };
      const targets =
        selectedBlockIds.length > 1
          ? selectedBlockIds
          : [selectedBlockId || 'RECIPIENT_NAME'];
      targets.forEach(id => {
        next[id] = {
          ...prev[id],
          ...patch,
        };
      });
      return next;
    });
  };

  // Ctrl+Click helper: resets specific property keys of the selected block(s) to default
  const resetBlockPropsToDefault = (
    keys: Array<keyof BlockStyleState>,
    label: string
  ) => {
    pushHistorySnapshot(blockStyles);
    setBlockStyles(prev => {
      const next = { ...prev };
      const targets =
        selectedBlockIds.length > 1
          ? selectedBlockIds
          : [selectedBlockId || 'RECIPIENT_NAME'];
      targets.forEach(id => {
        const def = DEFAULT_BLOCK_STYLES[id];
        const updated = { ...prev[id] };
        keys.forEach(k => {
          (updated as any)[k] = def[k];
        });
        next[id] = updated;
      });
      return next;
    });
    showToast(`Reset ${label} to default`);
  };

  // Returns the true rendered color of any block so the color picker always reflects the exact active color
  const getEffectiveBlockColor = (blockId: CertificateBlockId): string => {
    const custom = blockStyles[blockId]?.color;
    if (custom) return custom;
    switch (blockId) {
      case 'CHURCH_HEADER':
        return activeBorderPreset.accent;
      case 'CHURCH_ADDRESS':
      case 'CHURCH_PHONE':
      case 'CERTIFIES_LINE':
      case 'SCRIPTURE':
        return '#57534E';
      case 'SUBTITLE':
      case 'DATE_ISSUED':
        return '#44403C';
      case 'RECIPIENT_NAME':
        return '#111827';
      case 'BODY_TEXT':
        return '#292524';
      case 'SECOND_SIGNATURE':
      case 'FOOTER_SIGNATURES':
        return '#1C1917';
      default:
        return activeBorderPreset.accent;
    }
  };

  // Live layer text / image preview helper for Canvas Layers list
  const getLayerPreviewMeta = (
    id: CertificateBlockId
  ): { text: string; thumbUrl?: string } => {
    const effectiveLogo =
      selectedTemplate.customLogoDataUrl || branding.logoDataUrl;
    const effectivePrimarySig =
      selectedTemplate.customSignatureDataUrl || branding.signatureDataUrl;
    switch (id) {
      case 'CHURCH_LOGO':
        return { text: 'Church Logo', thumbUrl: effectiveLogo || undefined };
      case 'CHURCH_HEADER':
        return { text: branding.churchName || 'Church Name' };
      case 'CHURCH_ADDRESS':
        return { text: branding.churchAddress || 'Church Address' };
      case 'CHURCH_PHONE':
        return { text: branding.churchPhone || 'Church Phone' };
      case 'SUBTITLE':
        return { text: headerSubtitleText || 'Certificate Subtitle' };
      case 'CERTIFIES_LINE':
        return { text: certifiesIntroLine || 'This certifies that' };
      case 'RECIPIENT_NAME':
        return { text: currentRecipient.name || 'Recipient Name' };
      case 'BODY_TEXT':
        return { text: resolvedBodyText || 'Certificate Wording' };
      case 'SCRIPTURE':
        return { text: customScriptureOverride || 'Scripture Quote' };
      case 'DATE_ISSUED':
        return {
          text: `${formatAppDate(issuedDate)}${showCertNumberField ? ` · ${currentRecipient.certificateNumber}` : ''}`,
        };
      case 'SECOND_SIGNATURE':
        return {
          text: secondSignatoryName || 'Secondary Signature',
          thumbUrl: branding.secondSignatureDataUrl || undefined,
        };
      case 'FOOTER_SIGNATURES':
        return {
          text: officiatingPastor || branding.pastorName || 'Primary Signature',
          thumbUrl: effectivePrimarySig || undefined,
        };
    }
  };

  const handleGroupSelectedBlocks = () => {
    if (selectedBlockIds.length < 2) return;
    pushHistorySnapshot(blockStyles);
    const existingGroup = blockStyles[activeBlockId]?.groupId;
    const nextGroupId = existingGroup ? undefined : `grp_${Date.now()}`;
    setBlockStyles(prev => {
      const next = { ...prev };
      selectedBlockIds.forEach(id => {
        next[id] = { ...prev[id], groupId: nextGroupId };
      });
      return next;
    });
    showToast(
      nextGroupId
        ? `Grouped ${selectedBlockIds.length} canvas elements`
        : 'Ungrouped selected elements'
    );
  };

  const resetCanvasLayout = () => {
    pushHistorySnapshot(blockStyles);
    setBlockStyles(DEFAULT_BLOCK_STYLES);
    setLayerOrder(ALL_CERTIFICATE_BLOCK_IDS);
    setSmartDetectedArtworkHeader(false);
    showToast('Certificate canvas layout and typography reset to defaults');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 3200);
  };

  const resolveBodyForRecipient = (rec: RecipientQueueItem) => {
    const raw = customBodyOverride || selectedTemplate.bodyTemplate;
    return raw
      .replace(/\{\{memberName\}\}/g, rec.name || 'Recipient Name')
      .replace(/\{name\}/gi, rec.name || 'Recipient Name')
      .replace(
        /\{\{dob\}\}/g,
        rec.dob || dob ? formatAppDate(rec.dob || dob) : '______________'
      )
      .replace(
        /\{\{baptismDate\}\}/g,
        rec.baptismDate || baptismDate
          ? formatAppDate(rec.baptismDate || baptismDate)
          : '______________'
      )
      .replace(
        /\{\{eventDate\}\}/g,
        eventDate ? formatAppDate(eventDate) : '______________'
      )
      .replace(
        /\{\{issuedDate\}\}/g,
        issuedDate ? formatAppDate(issuedDate) : '______________'
      )
      .replace(
        /\{\{parentsNames\}\}/g,
        (rec.parentsNames ?? parentsNames) || '______________________'
      )
      .replace(
        /\{\{certificateNumber\}\}/g,
        rec.certificateNumber || currentRecipient.certificateNumber
      )
      .replace(
        /\{\{churchName\}\}/g,
        branding.churchName || churchName || 'Grace Fellowship Church'
      )
      .replace(
        /\{ChurchName\}/gi,
        branding.churchName || churchName || 'Grace Fellowship Church'
      );
  };

  const resolvedBodyText = useMemo(
    () => resolveBodyForRecipient(currentRecipient),
    [
      currentRecipient,
      customBodyOverride,
      selectedTemplate.bodyTemplate,
      dob,
      baptismDate,
      eventDate,
      issuedDate,
      parentsNames,
      branding.churchName,
      churchName,
    ]
  );

  const handleImageUploadWithDimensions = (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (
      dataUrl: string,
      dims?: { width: number; height: number }
    ) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        const img = new Image();
        img.onload = () => {
          onLoaded(dataUrl, {
            width: img.naturalWidth || 980,
            height: img.naturalHeight || 693,
          });
        };
        img.onerror = () => onLoaded(dataUrl);
        img.src = dataUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  const openFullScreenTemplateCreator = (
    tplToEdit?: ExtendedCertificateTemplate
  ) => {
    if (tplToEdit) {
      setEditingTemplateId(tplToEdit.id);
      setTplFormName(tplToEdit.name);
      setTplFormCategory(tplToEdit.category);
      setTplFormSubtitle(
        tplToEdit.headerSubtitle || 'CERTIFICATE OF RECOGNITION'
      );
      setTplFormIntroLine(tplToEdit.introLine || 'This certifies that');
      setTplFormBody(tplToEdit.bodyTemplate);
      setTplFormScripture(tplToEdit.scriptureQuote || '');
      setTplFormBorderId(
        tplToEdit.borderPresetId || BORDER_DESIGN_PRESETS[0].id
      );
      setTplFormCanvaBg(tplToEdit.canvaBackgroundDataUrl || '');
      setTplFormShowCertNum(tplToEdit.showCertNumber ?? true);
      setTplFormShowDob(
        tplToEdit.showDob ??
          (tplToEdit.category !== 'SUNDAY_SCHOOL' &&
            tplToEdit.category !== 'MARRIAGE')
      );
      setTplFormShowBaptismDate(
        tplToEdit.showBaptismDate ?? tplToEdit.category === 'BAPTISM'
      );
      setTplFormShowEventDate(
        tplToEdit.showEventDate ?? tplToEdit.category !== 'BAPTISM'
      );
      setTplFormShowParents(
        tplToEdit.showParents ?? tplToEdit.category !== 'SUNDAY_SCHOOL'
      );
      setTplFormShowSecondSig(
        tplToEdit.showSecondSignature ?? tplToEdit.category === 'SUNDAY_SCHOOL'
      );
      setTplFormCustomLogo(tplToEdit.customLogoDataUrl || '');
      setTplFormCustomSig(tplToEdit.customSignatureDataUrl || '');
    } else {
      setEditingTemplateId(null);
      setTplFormName('');
      setTplFormCategory('CUSTOM');
      setTplFormSubtitle('CERTIFICATE OF APPRECIATION');
      setTplFormIntroLine('This certifies that');
      setTplFormBody(
        'in recognition of faithful service, dedication, and commitment on {{eventDate}} at {{churchName}}.'
      );
      setTplFormScripture(BIBLE_VERSE_PRESETS[4].verse);
      setTplFormBorderId(BORDER_DESIGN_PRESETS[0].id);
      setTplFormCanvaBg('');
      setTplFormShowCertNum(true);
      setTplFormShowDob(false);
      setTplFormShowBaptismDate(false);
      setTplFormShowEventDate(true);
      setTplFormShowParents(false);
      setTplFormShowSecondSig(false);
      setTplFormCustomLogo('');
      setTplFormCustomSig('');
    }
    // Keep isFullScreenPreviewOpen intact so Back/Save returns directly to the Editor
    setIsTemplateCreatorOpen(true);
  };

  const handleSaveTemplateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplFormName.trim()) return;
    const chosenBorder =
      BORDER_DESIGN_PRESETS.find(b => b.id === tplFormBorderId) ||
      BORDER_DESIGN_PRESETS[0];

    const savedTpl: ExtendedCertificateTemplate = {
      id: editingTemplateId || `tpl_custom_${Date.now()}`,
      name: tplFormName.trim(),
      category: tplFormCategory as CertificateCategoryType,
      accentColor: chosenBorder.accent,
      borderPresetId: tplFormBorderId,
      headerSubtitle: tplFormSubtitle.trim() || 'CERTIFICATE OF RECOGNITION',
      introLine: tplFormIntroLine.trim() || 'This certifies that',
      bodyTemplate: tplFormBody,
      scriptureQuote: tplFormScripture,
      canvaBackgroundDataUrl: tplFormCanvaBg || undefined,
      showLogo: true,
      showChurchAddress: true,
      showSignature: true,
      showCertNumber: tplFormShowCertNum,
      showDob: tplFormShowDob,
      showBaptismDate: tplFormShowBaptismDate,
      showEventDate: tplFormShowEventDate,
      showParents: tplFormShowParents,
      showSecondSignature: tplFormShowSecondSig,
      customLogoDataUrl: tplFormCustomLogo || undefined,
      customSignatureDataUrl: tplFormCustomSig || undefined,
      naturalWidth: uploadedImageDims?.width,
      naturalHeight: uploadedImageDims?.height,
      isBuiltIn: false,
    };

    if (editingTemplateId) {
      const next = templates.map(t =>
        t.id === editingTemplateId ? savedTpl : t
      );
      saveTemplates(next);
      setSelectedTemplateId(savedTpl.id);
      showToast(`Updated template "${savedTpl.name}"`);
    } else {
      saveTemplates([savedTpl, ...templates]);
      setSelectedTemplateId(savedTpl.id);
      showToast(`Created template "${savedTpl.name}"`);
    }
    setIsTemplateCreatorOpen(false);
  };

  const handleDeleteTemplate = (tplId: string) => {
    if (templates.length <= 1) return;
    const next = templates.filter(t => t.id !== tplId);
    saveTemplates(next);
    if (selectedTemplateId === tplId) {
      setSelectedTemplateId(next[0].id);
    }
    showToast('Template removed');
  };

  const handleIssueAndPrintAll = () => {
    const nowIso = new Date().toISOString();
    const newRecords: IssuedCertificateRecord[] = recipientsQueue.map(
      (rec, idx) => ({
        id: `cert_${Date.now()}_${idx}`,
        certificateNumber: rec.certificateNumber,
        templateId: selectedTemplate.id,
        category: selectedTemplate.category,
        memberId: rec.isCustomNonMember ? undefined : rec.memberId,
        recipientName: rec.name || 'Recipient',
        dateOfBirth: showDobField ? rec.dob || dob || undefined : undefined,
        eventDate: isBaptismCategory
          ? rec.baptismDate || baptismDate
          : eventDate,
        parentsNames: showParentsField
          ? (rec.parentsNames ?? parentsNames) || undefined
          : undefined,
        officiatingPastor: officiatingPastor || branding.pastorName,
        customCitation: resolveBodyForRecipient(rec),
        issuedAt: nowIso,
      })
    );

    saveIssuedList([...newRecords, ...issuedList]);
    showToast(
      newRecords.length === 1
        ? `Issued Certificate ${newRecords[0].certificateNumber} for ${newRecords[0].recipientName}`
        : `Issued ${newRecords.length} certificates with unique numbers!`
    );
    handlePrintCertificatesBatch(newRecords);
  };

  // Print using a hidden iframe to comply with environment constraints (no window.open)
  const handlePrintCertificatesBatch = (records: IssuedCertificateRecord[]) => {
    const effectiveLogo =
      selectedTemplate.customLogoDataUrl || branding.logoDataUrl;
    const effectivePrimarySig =
      selectedTemplate.customSignatureDataUrl || branding.signatureDataUrl;

    const getCssForBlock = (id: CertificateBlockId, fallbackColor: string) => {
      const st = blockStyles[id] || DEFAULT_BLOCK_STYLES[id];
      const dec: string[] = [];
      if (st.underline) dec.push('underline');
      if (st.strikethrough) dec.push('line-through');
      return [
        `transform: translate(${st.x}px, ${st.y}px) rotate(${st.rotation || 0}deg) scale(${st.scale || 1})`,
        `color: ${st.color || fallbackColor}`,
        `font-size: ${st.fontSize}px`,
        `text-align: ${st.textAlign || 'center'}`,
        `font-family: ${st.fontFamily || DEFAULT_BLOCK_STYLES[id].fontFamily}`,
        st.bold !== undefined ? `font-weight: ${st.bold ? 800 : 400}` : '',
        st.italic !== undefined
          ? `font-style: ${st.italic ? 'italic' : 'normal'}`
          : '',
        dec.length > 0 ? `text-decoration: ${dec.join(' ')}` : '',
        st.letterSpacing !== undefined
          ? `letter-spacing: ${st.letterSpacing}px`
          : '',
        st.lineHeight !== undefined ? `line-height: ${st.lineHeight}` : '',
        st.opacity !== undefined ? `opacity: ${st.opacity / 100}` : '',
      ]
        .filter(Boolean)
        .join(';');
    };

    const pagesHtml = records
      .map(rec => {
        const hasCanva = Boolean(canvaBackgroundUrl);
        return `
      <div class="cert-page">
        <div class="cert-frame">
          <div class="cert-overlay">
            ${
              !hasCanva || showHeaderOnCanva
                ? `
            <div>
              ${
                effectiveLogo && !blockStyles.CHURCH_LOGO?.hidden
                  ? `<div style="${getCssForBlock('CHURCH_LOGO', '#1C1917')}"><img src="${effectiveLogo}" style="height:${blockStyles.CHURCH_LOGO?.fontSize || 48}px;object-fit:contain;margin:0 auto 4px;" /></div>`
                  : ''
              }
              ${
                !blockStyles.CHURCH_HEADER?.hidden
                  ? `<div class="church-title" style="${getCssForBlock('CHURCH_HEADER', activeBorderPreset.accent)}">${applyTextCase(branding.churchName, blockStyles.CHURCH_HEADER.textCase)}</div>`
                  : ''
              }
              ${
                !blockStyles.CHURCH_ADDRESS?.hidden
                  ? `<div class="church-sub" style="${getCssForBlock('CHURCH_ADDRESS', '#57534E')}">${applyTextCase(branding.churchAddress, blockStyles.CHURCH_ADDRESS.textCase)}</div>`
                  : ''
              }
              ${
                branding.churchPhone && !blockStyles.CHURCH_PHONE?.hidden
                  ? `<div class="church-sub" style="${getCssForBlock('CHURCH_PHONE', '#57534E')}">${applyTextCase(branding.churchPhone, blockStyles.CHURCH_PHONE.textCase)}</div>`
                  : ''
              }
            </div>`
                : '<div></div>'
            }

            <div>
              ${
                !blockStyles.SUBTITLE?.hidden
                  ? `<div class="cert-subtitle" style="${getCssForBlock('SUBTITLE', '#44403C')}">${applyTextCase(headerSubtitleText, blockStyles.SUBTITLE.textCase)}</div>`
                  : ''
              }
              ${
                !blockStyles.CERTIFIES_LINE?.hidden
                  ? `<div class="cert-intro" style="${getCssForBlock('CERTIFIES_LINE', '#57534E')}">${applyTextCase(certifiesIntroLine, blockStyles.CERTIFIES_LINE.textCase)}</div>`
                  : ''
              }
              ${
                !blockStyles.RECIPIENT_NAME?.hidden
                  ? `<div class="recipient-name" style="${getCssForBlock('RECIPIENT_NAME', '#111827')}">${applyTextCase(rec.recipientName, blockStyles.RECIPIENT_NAME.textCase)}</div>`
                  : ''
              }
              ${
                !blockStyles.BODY_TEXT?.hidden
                  ? `<div class="cert-body" style="${getCssForBlock('BODY_TEXT', '#292524')}">${applyTextCase(rec.customCitation || '', blockStyles.BODY_TEXT.textCase)}</div>`
                  : ''
              }
              ${
                customScriptureOverride && !blockStyles.SCRIPTURE?.hidden
                  ? `<div class="scripture" style="${getCssForBlock('SCRIPTURE', '#57534E')}">${applyTextCase(customScriptureOverride, blockStyles.SCRIPTURE.textCase)}</div>`
                  : ''
              }
            </div>

            <div class="footer-row">
              ${
                !blockStyles.DATE_ISSUED?.hidden
                  ? `
              <div class="sig-col" style="${getCssForBlock('DATE_ISSUED', '#44403C')}">
                <div style="font-weight:700;margin-bottom:6px;">
                  ${formatAppDate(issuedDate)}
                </div>
                <div class="sig-line">Date Issued</div>
                ${
                  showCertNumberField
                    ? `<div class="sig-role">Cert No: ${rec.certificateNumber}</div>`
                    : ''
                }
              </div>`
                  : '<div></div>'
              }

              ${
                showSecondSignature && !blockStyles.SECOND_SIGNATURE?.hidden
                  ? `
              <div class="sig-col" style="${getCssForBlock('SECOND_SIGNATURE', '#1C1917')}">
                ${
                  branding.secondSignatureDataUrl
                    ? `<img src="${branding.secondSignatureDataUrl}" style="height:42px;object-fit:contain;margin:0 auto 4px;background:transparent;" />`
                    : `<div style="font-style:italic;font-size:18px;color:${activeBorderPreset.accent};margin-bottom:4px;">${secondSignatoryName}</div>`
                }
                <div class="sig-line">${secondSignatoryName}</div>
                <div class="sig-role">${secondSignatoryTitle}</div>
              </div>`
                  : ''
              }

              ${
                !blockStyles.FOOTER_SIGNATURES?.hidden
                  ? `
              <div class="sig-col" style="${getCssForBlock('FOOTER_SIGNATURES', '#1C1917')}">
                ${
                  effectivePrimarySig
                    ? `<img src="${effectivePrimarySig}" style="height:42px;object-fit:contain;margin:0 auto 4px;background:transparent;" />`
                    : `<div style="font-style:italic;font-size:19px;color:${activeBorderPreset.accent};margin-bottom:4px;">${
                        rec.officiatingPastor || officiatingPastor
                      }</div>`
                }
                <div class="sig-line">${
                  rec.officiatingPastor || officiatingPastor
                }</div>
                <div class="sig-role">${branding.pastorTitle}</div>
              </div>`
                  : '<div></div>'
              }
            </div>
          </div>
        </div>
      </div>`;
      })
      .join('');

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Certificates Print</title>
  <style>
    @page { size: ${activePrintSize.pageCss}; margin: 0; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background-color: #FAF8F5;
      color: #1C1917;
    }
    .cert-page {
      page-break-after: always;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 16px;
    }
    .cert-frame {
      width: ${activePrintSize.widthPx}px;
      height: ${activePrintSize.heightPx}px;
      background-color: ${
        transparentBg
          ? 'transparent'
          : canvaBackgroundUrl
            ? '#FFFFFF'
            : activeBorderPreset.bgColor
      };
      background-image: ${
        transparentBg
          ? 'none'
          : canvaBackgroundUrl
            ? `url('${canvaBackgroundUrl}')`
            : activeBorderPreset.bgGradient
      };
      background-size: 100% 100%;
      background-position: center;
      background-repeat: no-repeat;
      border: ${
        canvaBackgroundUrl || transparentBg
          ? 'none'
          : activeBorderPreset.borderStyle
      };
      outline: ${
        canvaBackgroundUrl || transparentBg
          ? 'none'
          : activeBorderPreset.innerBorder
      };
      outline-offset: -16px;
      padding: 44px 56px;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
      overflow: hidden;
    }
    .cert-overlay {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
    }
    .church-title {
      font-weight: 800;
      letter-spacing: 0.06em;
      margin: 2px 0;
    }
    .church-sub {
      font-size: 12px;
      color: #57534E;
    }
    .cert-subtitle {
      font-weight: 800;
      letter-spacing: 0.2em;
      margin-bottom: 8px;
    }
    .cert-intro {
      font-style: italic;
      margin-bottom: 4px;
    }
    .recipient-name {
      font-weight: 700;
      font-style: italic;
      margin: 8px 0 12px;
      border-bottom: 2px solid #D6D3D1;
      display: inline-block;
      padding: 0 32px 6px;
    }
    .cert-body {
      line-height: 1.65;
      max-width: 760px;
      margin: 0 auto;
    }
    .scripture {
      font-style: italic;
      max-width: 680px;
      margin: 14px auto 0;
    }
    .footer-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      margin-top: 24px;
      padding-top: 12px;
    }
    .sig-col {
      width: 220px;
      text-align: center;
    }
    .sig-line {
      border-top: 1.5px solid #44403C;
      padding-top: 6px;
      font-size: 13px;
      font-weight: 700;
      color: #1C1917;
    }
    .sig-role {
      font-size: 11px;
      color: #78716C;
    }
  </style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      window.setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        window.setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1500);
      }, 300);
    }
  };

  const loadImageSafe = (src: string): Promise<HTMLImageElement | null> =>
    new Promise(resolve => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const renderCertificateToExportCanvas = async (
    rec: RecipientQueueItem,
    opts: { transparent: boolean; highDpi: boolean; includeBleedMarks: boolean }
  ): Promise<HTMLCanvasElement> => {
    const scale = opts.highDpi ? 2 : 1.35;
    const bleed = opts.includeBleedMarks ? 36 : 0;
    const baseW = activePrintSize.widthPx || 980;
    const baseH = activePrintSize.heightPx || 693;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round((baseW + bleed * 2) * scale);
    canvas.height = Math.round((baseH + bleed * 2) * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);

    if (!opts.transparent) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, baseW + bleed * 2, baseH + bleed * 2);
    }

    ctx.save();
    ctx.translate(bleed, bleed);

    // Background Artwork or Built-In Ornamental Frame
    if (!opts.transparent) {
      if (canvaBackgroundUrl) {
        const bgImg = await loadImageSafe(canvaBackgroundUrl);
        if (bgImg) {
          ctx.drawImage(bgImg, 0, 0, baseW, baseH);
        }
      } else {
        ctx.fillStyle = activeBorderPreset.bgColor || '#FFFDF9';
        ctx.fillRect(0, 0, baseW, baseH);
        ctx.strokeStyle = activeBorderPreset.accent || '#B45309';
        ctx.lineWidth = 8;
        ctx.strokeRect(18, 18, baseW - 36, baseH - 36);
        ctx.strokeStyle = activeBorderPreset.cornerColor || '#D97706';
        ctx.lineWidth = 2;
        ctx.strokeRect(32, 32, baseW - 64, baseH - 64);
      }
    }

    const drawStyledBlockText = (
      text: string,
      blockId: CertificateBlockId,
      defaultY: number,
      defaultColor: string,
      defaultFontSize: number,
      maxWidth: number,
      defaultX = baseW / 2
    ) => {
      const st = blockStyles[blockId] || DEFAULT_BLOCK_STYLES[blockId];
      if (!text || st.hidden) return;
      ctx.save();
      const x = defaultX + (st.x || 0);
      const y = defaultY + (st.y || 0);
      ctx.translate(x, y);
      if (st.rotation) ctx.rotate((st.rotation * Math.PI) / 180);
      ctx.globalAlpha = st.opacity !== undefined ? st.opacity / 100 : 1;
      const weight = st.bold ? '800' : '600';
      const italic = st.italic ? 'italic ' : '';
      const fSize = st.fontSize || defaultFontSize;
      const family = st.fontFamily || 'Georgia, serif';
      ctx.font = `${italic}${weight} ${fSize}px ${family}`;
      ctx.fillStyle = st.color || defaultColor;
      ctx.textAlign = (st.textAlign as CanvasTextAlign) || 'center';
      ctx.textBaseline = 'middle';

      const formatted = applyTextCase(text, st.textCase);
      const words = formatted.split(/\s+/);
      const lines: string[] = [];
      let line = '';
      words.forEach(w => {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = w;
        } else {
          line = test;
        }
      });
      if (line) lines.push(line);

      const lh = fSize * (st.lineHeight || 1.38);
      const startY = -((lines.length - 1) * lh) / 2;
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 0, startY + idx * lh);
      });
      ctx.restore();
    };

    const effectiveLogo = selectedTemplate.customLogoDataUrl || branding.logoDataUrl;
    if ((!canvaBackgroundUrl || showHeaderOnCanva) && effectiveLogo && !blockStyles.CHURCH_LOGO?.hidden) {
      const logoImg = await loadImageSafe(effectiveLogo);
      if (logoImg) {
        const st = blockStyles.CHURCH_LOGO || DEFAULT_BLOCK_STYLES.CHURCH_LOGO;
        const h = st.fontSize || 48;
        const w = (logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight)) * h;
        ctx.save();
        ctx.translate(baseW / 2 + (st.x || 0), 82 + (st.y || 0));
        if (st.rotation) ctx.rotate((st.rotation * Math.PI) / 180);
        ctx.drawImage(logoImg, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    }

    if (!canvaBackgroundUrl || showHeaderOnCanva) {
      drawStyledBlockText(branding.churchName, 'CHURCH_HEADER', 128, activeBorderPreset.accent, 22, baseW - 140);
      drawStyledBlockText(branding.churchAddress, 'CHURCH_ADDRESS', 156, '#57534E', 12, baseW - 160);
      drawStyledBlockText(branding.churchPhone || '', 'CHURCH_PHONE', 176, '#57534E', 11, baseW - 160);
    }

    drawStyledBlockText(headerSubtitleText, 'SUBTITLE', baseH * 0.34, '#44403C', 16, baseW - 160);
    drawStyledBlockText(certifiesIntroLine, 'CERTIFIES_LINE', baseH * 0.41, '#57534E', 14, baseW - 160);
    drawStyledBlockText(rec.name || 'Recipient Name', 'RECIPIENT_NAME', baseH * 0.50, '#111827', 38, baseW - 120);
    drawStyledBlockText(resolveBodyForRecipient(rec), 'BODY_TEXT', baseH * 0.62, '#292524', 15, baseW - 180);
    if (customScriptureOverride) {
      drawStyledBlockText(customScriptureOverride, 'SCRIPTURE', baseH * 0.72, '#57534E', 13, baseW - 200);
    }

    // Footer: Date, Optional Second Sig, Primary Pastor Sig
    const footerY = baseH - 96;
    if (!blockStyles.DATE_ISSUED?.hidden) {
      drawStyledBlockText(formatAppDate(issuedDate), 'DATE_ISSUED', footerY - 12, '#44403C', 13, 180, 155);
      ctx.strokeStyle = '#78716C';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(85, footerY + 4);
      ctx.lineTo(225, footerY + 4);
      ctx.stroke();
      ctx.fillStyle = '#44403C';
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Date Issued', 155, footerY + 18);
      if (showCertNumberField) {
        ctx.fillStyle = '#78716C';
        ctx.font = '600 10px monospace';
        ctx.fillText(rec.certificateNumber, 155, footerY + 34);
      }
    }

    if (showSecondSignature && !blockStyles.SECOND_SIGNATURE?.hidden) {
      if (branding.secondSignatureDataUrl) {
        const sig2 = await loadImageSafe(branding.secondSignatureDataUrl);
        if (sig2) {
          const sh = 36;
          const sw = (sig2.naturalWidth / Math.max(1, sig2.naturalHeight)) * sh;
          ctx.drawImage(sig2, baseW / 2 - sw / 2, footerY - 40, sw, sh);
        }
      }
      ctx.strokeStyle = '#78716C';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(baseW / 2 - 75, footerY + 4);
      ctx.lineTo(baseW / 2 + 75, footerY + 4);
      ctx.stroke();
      drawStyledBlockText(secondSignatoryName, 'SECOND_SIGNATURE', footerY + 18, '#1C1917', 12, 170, baseW / 2);
      ctx.fillStyle = '#78716C';
      ctx.font = '500 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(secondSignatoryTitle, baseW / 2, footerY + 34);
    }

    if (!blockStyles.FOOTER_SIGNATURES?.hidden) {
      const effectiveSig = selectedTemplate.customSignatureDataUrl || branding.signatureDataUrl;
      if (effectiveSig) {
        const sig1 = await loadImageSafe(effectiveSig);
        if (sig1) {
          const sh = 36;
          const sw = (sig1.naturalWidth / Math.max(1, sig1.naturalHeight)) * sh;
          ctx.drawImage(sig1, baseW - 165 - sw / 2, footerY - 40, sw, sh);
        }
      }
      ctx.strokeStyle = '#78716C';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(baseW - 240, footerY + 4);
      ctx.lineTo(baseW - 90, footerY + 4);
      ctx.stroke();
      drawStyledBlockText(
        officiatingPastor || branding.pastorName || 'Senior Pastor',
        'FOOTER_SIGNATURES',
        footerY + 18,
        '#1C1917',
        12,
        175,
        baseW - 165
      );
      ctx.fillStyle = '#78716C';
      ctx.font = '500 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(branding.pastorTitle || 'Senior Pastor', baseW - 165, footerY + 34);
    }

    ctx.restore();

    // 3mm Crop Marks & Bleed Guides
    if (opts.includeBleedMarks && bleed > 0) {
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1;
      const mark = 16;
      const gap = 6;
      const corners = [
        [bleed, bleed, -1, -1],
        [bleed + baseW, bleed, 1, -1],
        [bleed, bleed + baseH, -1, 1],
        [bleed + baseW, bleed + baseH, 1, 1],
      ];
      corners.forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx * gap, cy);
        ctx.lineTo(cx + dx * (gap + mark), cy);
        ctx.moveTo(cx, cy + dy * gap);
        ctx.lineTo(cx, cy + dy * (gap + mark));
        ctx.stroke();
      });
    }

    return canvas;
  };

  const resolveSelectedExportRecipients = (): RecipientQueueItem[] => {
    if (exportPageMode === 'CURRENT') {
      return [currentRecipient];
    }
    if (exportPageMode === 'CUSTOM') {
      const result = recipientsQueue.filter(r =>
        selectedExportRecipientIds.includes(r.id)
      );
      return result.length > 0 ? result : [currentRecipient];
    }
    return recipientsQueue;
  };

  const handleDirectCertificateExport = async () => {
    setIsExportingFile(true);
    try {
      const targetRecipients = resolveSelectedExportRecipients();
      const safeFileBase = `${selectedTemplate.name.replace(/[^a-z0-9]+/gi, '_')}_${targetRecipients.length === 1 ? targetRecipients[0].name.replace(/[^a-z0-9]+/gi, '_') : `${targetRecipients.length}_Recipients`}`;

      if (downloadFormat === 'PNG' || downloadFormat === 'JPG') {
        const mime = downloadFormat === 'PNG' ? 'image/png' : 'image/jpeg';
        const ext = downloadFormat === 'PNG' ? 'png' : 'jpg';
        const clampedQuality = Math.max(50, Math.min(100, exportImageQuality));
        const canvas = await renderCertificateToExportCanvas(targetRecipients[0], {
          transparent: downloadFormat === 'PNG' && transparentBg,
          highDpi: highQualityMode || clampedQuality >= 85,
          includeBleedMarks: false,
        });
        const dataUrl = canvas.toDataURL(mime, clampedQuality / 100);
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `${safeFileBase}.${ext}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast(`Downloaded ${safeFileBase}.${ext} (${clampedQuality}% quality)`);
      } else {
        const isPrintPdf = pdfSubMode === 'PRINT';
        const effectiveProfile = isPrintPdf ? downloadColorProfile : 'RGB';
        const effectiveBleed = isPrintPdf && cropMarksBleed;
        const firstCanvas = await renderCertificateToExportCanvas(targetRecipients[0], {
          transparent: false,
          highDpi: isPrintPdf ? true : highQualityMode,
          includeBleedMarks: effectiveBleed,
        });
        const isLandscape = firstCanvas.width >= firstCanvas.height;
        const pdf = new jsPDF({
          orientation: isLandscape ? 'landscape' : 'portrait',
          unit: 'pt',
          format: [firstCanvas.width * 0.5, firstCanvas.height * 0.5],
          compress: !isPrintPdf,
        });
        const pw = pdf.internal.pageSize.getWidth();
        const ph = pdf.internal.pageSize.getHeight();
        const imgFormat = isPrintPdf ? 'PNG' : 'JPEG';
        const mime = imgFormat === 'JPEG' ? 'image/jpeg' : 'image/png';

        for (let i = 0; i < targetRecipients.length; i++) {
          if (i > 0) pdf.addPage([pw, ph], isLandscape ? 'landscape' : 'portrait');
          const c =
            i === 0
              ? firstCanvas
              : await renderCertificateToExportCanvas(targetRecipients[i], {
                  transparent: false,
                  highDpi: isPrintPdf ? true : highQualityMode,
                  includeBleedMarks: effectiveBleed,
                });
          pdf.addImage(
            c.toDataURL(mime, isPrintPdf ? 0.96 : 0.84),
            imgFormat,
            0,
            0,
            pw,
            ph
          );
        }

        if (includeNotes) {
          pdf.addPage('a4', 'portrait');
          pdf.setFontSize(14);
          pdf.text(`${branding.churchName} — Certificate Issuance Log`, 40, 50);
          pdf.setFontSize(10);
          pdf.text(
            `Template: ${selectedTemplate.name} · PDF ${isPrintPdf ? 'Print' : 'Digital'} (${effectiveProfile}) · Issued: ${formatAppDate(issuedDate)}`,
            40,
            72
          );
          targetRecipients.forEach((rec, idx) => {
            pdf.text(
              `${idx + 1}. ${rec.certificateNumber} — ${rec.name} (${formatAppDate(issuedDate)})`,
              40,
              102 + idx * 18
            );
          });
        }

        pdf.save(`${safeFileBase}.pdf`);
        showToast(
          `Exported ${targetRecipients.length} certificate(s) as ${safeFileBase}.pdf (${effectiveProfile}${effectiveBleed ? ' + 3mm Bleed' : ''})`
        );
      }

      const newIssued: IssuedCertificateRecord[] = targetRecipients.map((rec, idx) => ({
        id: `cert_${Date.now()}_${idx}`,
        certificateNumber: rec.certificateNumber,
        templateId: selectedTemplate.id,
        category: selectedTemplate.category,
        memberId: rec.memberId,
        recipientName: rec.name,
        eventDate: isBaptismCategory ? rec.baptismDate || baptismDate : eventDate,
        issuedDate,
        officiatingPastor: officiatingPastor || branding.pastorName || 'Senior Pastor',
        scriptureText: customScriptureOverride,
        bodyText: resolveBodyForRecipient(rec),
        createdAt: new Date().toISOString(),
      }));
      saveIssuedList([...newIssued, ...issuedList]);
      setIsShareModalOpen(false);
    } catch (err) {
      console.error('Certificate export error:', err);
      showToast('Export failed — falling back to print dialog');
      handleIssueAndPrintAll();
    } finally {
      setIsExportingFile(false);
    }
  };

  // Helper for direct inner text typography styling so Bold, Italic, Spacing, Line Height & Color NEVER get overridden by static Tailwind classes
  const getBlockTextStyle = (
    blockId: CertificateBlockId,
    fallbackColor: string,
    defaults?: {
      bold?: boolean;
      italic?: boolean;
      letterSpacing?: number;
      lineHeight?: number;
    }
  ): React.CSSProperties => {
    const st = blockStyles[blockId] || DEFAULT_BLOCK_STYLES[blockId];
    const dec: string[] = [];
    if (st.underline) dec.push('underline');
    if (st.strikethrough) dec.push('line-through');
    const isBold = st.bold !== undefined ? st.bold : defaults?.bold;
    const isItalic = st.italic !== undefined ? st.italic : defaults?.italic;
    const ls =
      st.letterSpacing !== undefined ? st.letterSpacing : defaults?.letterSpacing;
    const lh =
      st.lineHeight !== undefined ? st.lineHeight : defaults?.lineHeight;

    return {
      color: st.color || fallbackColor,
      fontSize: `${st.fontSize || DEFAULT_BLOCK_STYLES[blockId].fontSize}px`,
      fontFamily: st.fontFamily || DEFAULT_BLOCK_STYLES[blockId].fontFamily,
      fontWeight: isBold ? 800 : 400,
      fontStyle: isItalic ? 'italic' : 'normal',
      textDecoration: dec.length > 0 ? dec.join(' ') : 'none',
      letterSpacing: ls !== undefined ? `${ls}px` : undefined,
      lineHeight: lh !== undefined ? lh : undefined,
      textAlign: st.textAlign || 'center',
    };
  };

  // Helper to compute inline React style + 8-point Canva corner/edge resize & rotate handles for each block
  const getBlockContainerProps = (
    blockId: CertificateBlockId,
    isFullScreen: boolean
  ) => {
    const st = blockStyles[blockId] || DEFAULT_BLOCK_STYLES[blockId];
    const isSelected =
      isFullScreen &&
      !st.hidden &&
      (selectedBlockId === blockId || selectedBlockIds.includes(blockId));
    const dec: string[] = [];
    if (st.underline) dec.push('underline');
    if (st.strikethrough) dec.push('line-through');

    const isFooterBlock =
      blockId === 'DATE_ISSUED' ||
      blockId === 'SECOND_SIGNATURE' ||
      blockId === 'FOOTER_SIGNATURES';
    const heightDeltaCompensation =
      st.boxHeight && st.baseHeight ? st.baseHeight - st.boxHeight : undefined;

    const style: React.CSSProperties = {
      transform: `translate(${st.x}px, ${st.y}px) rotate(${st.rotation || 0}deg) scale(${st.scale || 1})`,
      width: st.boxWidth ? `${st.boxWidth}px` : undefined,
      maxWidth: st.boxWidth ? `${st.boxWidth}px` : undefined,
      height: st.boxHeight ? `${st.boxHeight}px` : undefined,
      display: st.boxHeight ? 'flex' : undefined,
      flexDirection: st.boxHeight ? 'column' : undefined,
      justifyContent: st.boxHeight ? 'center' : undefined,
      marginBottom:
        !isFooterBlock && heightDeltaCompensation !== undefined
          ? `${heightDeltaCompensation}px`
          : undefined,
      marginTop:
        isFooterBlock && heightDeltaCompensation !== undefined
          ? `${heightDeltaCompensation}px`
          : undefined,
      textAlign: st.textAlign || 'center',
      fontFamily: st.fontFamily || DEFAULT_BLOCK_STYLES[blockId].fontFamily,
      fontWeight: st.bold ? 800 : st.bold === false ? 400 : undefined,
      fontStyle: st.italic ? 'italic' : st.italic === false ? 'normal' : undefined,
      textDecoration: dec.length > 0 ? dec.join(' ') : undefined,
      letterSpacing:
        st.letterSpacing !== undefined ? `${st.letterSpacing}px` : undefined,
      lineHeight: st.lineHeight !== undefined ? st.lineHeight : undefined,
      opacity: st.hidden ? 0 : st.opacity !== undefined ? st.opacity / 100 : 1,
      visibility: st.hidden ? 'hidden' : 'visible',
      pointerEvents: st.hidden || !isFullScreen ? 'none' : undefined,
      zIndex: st.zIndex || 10,
    };

    const handles =
      isFullScreen && isSelected && editingInlineBlockId !== blockId ? (
        <>
          {/* 4 Corner Proportional Resize Handles (NW, NE, SW, SE) */}
          <span
            onMouseDown={e => startBlockDrag(e, blockId, 'RESIZE_NW')}
            title="Drag corner to resize"
            className="absolute -top-1.5 -left-1.5 w-3 h-3 rounded-full bg-white border-2 border-emerald-600 shadow-sm cursor-nwse-resize z-30"
          />
          <span
            onMouseDown={e => startBlockDrag(e, blockId, 'RESIZE_NE')}
            title="Drag corner to resize"
            className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-white border-2 border-emerald-600 shadow-sm cursor-nesw-resize z-30"
          />
          <span
            onMouseDown={e => startBlockDrag(e, blockId, 'RESIZE_SW')}
            title="Drag corner to resize"
            className="absolute -bottom-1.5 -left-1.5 w-3 h-3 rounded-full bg-white border-2 border-emerald-600 shadow-sm cursor-nesw-resize z-30"
          />
          <span
            onMouseDown={e => startBlockDrag(e, blockId, 'RESIZE_SE')}
            title="Drag corner to resize"
            className="absolute -bottom-1.5 -right-1.5 w-3 h-3 rounded-full bg-emerald-600 border-2 border-white shadow-sm cursor-nwse-resize z-30"
          />

          {/* 4 Center-Edge Bounding Box Resize Handles (Top, Bottom, Left, Right) */}
          <span
            onMouseDown={e => startBlockDrag(e, blockId, 'RESIZE_N')}
            title="Drag top edge to resize height"
            className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-1.5 rounded-full bg-white border border-emerald-600 shadow-xs cursor-ns-resize z-30"
          />
          <span
            onMouseDown={e => startBlockDrag(e, blockId, 'RESIZE_S')}
            title="Drag bottom edge to resize height"
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-1.5 rounded-full bg-white border border-emerald-600 shadow-xs cursor-ns-resize z-30"
          />
          <span
            onMouseDown={e => startBlockDrag(e, blockId, 'RESIZE_W')}
            title="Drag left edge to resize width"
            className="absolute top-1/2 -left-1 -translate-y-1/2 w-1.5 h-6 rounded-full bg-white border border-emerald-600 shadow-xs cursor-ew-resize z-30"
          />
          <span
            onMouseDown={e => startBlockDrag(e, blockId, 'RESIZE_E')}
            title="Drag right edge to resize width"
            className="absolute top-1/2 -right-1 -translate-y-1/2 w-1.5 h-6 rounded-full bg-white border border-emerald-600 shadow-xs cursor-ew-resize z-30"
          />

          {/* Top-Right Icon-Only Lock / Group Indicator */}
          {st.locked && (
            <span
              title="Locked"
              className="pointer-events-none absolute -top-5 right-1 w-4 h-4 rounded bg-amber-600 text-white flex items-center justify-center z-30 shadow-xs"
            >
              <Lock className="w-2.5 h-2.5" />
            </span>
          )}
          {!st.locked && st.groupId && (
            <span
              title="Grouped"
              className="pointer-events-none absolute -top-5 right-1 px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[8px] font-bold uppercase z-30"
            >
              Grouped
            </span>
          )}

          {/* Bottom Rotate Handle */}
          <span
            onMouseDown={e => startBlockDrag(e, blockId, 'ROTATE')}
            title="Drag to rotate (Hold Shift for 15° snap)"
            className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-4.5 h-4.5 rounded-full bg-white border border-emerald-600 text-emerald-700 flex items-center justify-center shadow-sm cursor-ew-resize z-30"
          >
            <RotateCw className="w-2.5 h-2.5" />
          </span>
        </>
      ) : null;

    const className = isFullScreen
      ? `relative cursor-pointer rounded-xl p-1 transition-shadow mx-auto ${
          isSelected
            ? 'ring-2 ring-emerald-500/90 bg-emerald-500/5'
            : 'hover:ring-1 hover:ring-stone-300/80'
        }`
      : 'relative rounded-xl p-1 mx-auto';

    const onContextMenu = isFullScreen
      ? (e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          setSelectedBlockId(blockId);
          setSelectedBlockIds([blockId]);
          setContextMenu({ x: e.clientX, y: e.clientY, blockId });
        }
      : undefined;

    return { st, isSelected, style, handles, className, onContextMenu };
  };

  // Reusable Certificate Canvas Renderer (Read-only on main screen; full interactive Canva studio when isFullScreen=true; zero shift on hide/show)
  const renderCertificateCanvas = (isFullScreen = false) => {
    const effectiveLogo =
      selectedTemplate.customLogoDataUrl || branding.logoDataUrl;
    const effectivePrimarySig =
      selectedTemplate.customSignatureDataUrl || branding.signatureDataUrl;

    const logoProps = getBlockContainerProps('CHURCH_LOGO', isFullScreen);
    const headerProps = getBlockContainerProps('CHURCH_HEADER', isFullScreen);
    const addrProps = getBlockContainerProps('CHURCH_ADDRESS', isFullScreen);
    const phoneProps = getBlockContainerProps('CHURCH_PHONE', isFullScreen);
    const subtitleProps = getBlockContainerProps('SUBTITLE', isFullScreen);
    const introProps = getBlockContainerProps('CERTIFIES_LINE', isFullScreen);
    const recNameProps = getBlockContainerProps('RECIPIENT_NAME', isFullScreen);
    const bodyProps = getBlockContainerProps('BODY_TEXT', isFullScreen);
    const scriptureProps = getBlockContainerProps('SCRIPTURE', isFullScreen);
    const dateProps = getBlockContainerProps('DATE_ISSUED', isFullScreen);
    const secondSigProps = getBlockContainerProps(
      'SECOND_SIGNATURE',
      isFullScreen
    );
    const primarySigProps = getBlockContainerProps(
      'FOOTER_SIGNATURES',
      isFullScreen
    );

    return (
      <div
        onTouchStart={isFullScreen ? handleCanvasTouchStart : undefined}
        onTouchMove={isFullScreen ? handleCanvasTouchMove : undefined}
        onTouchEnd={isFullScreen ? handleCanvasTouchEnd : undefined}
        style={
          isFullScreen && canvasZoom !== 100
            ? {
                transform: `scale(${canvasZoom / 100})`,
                transformOrigin: 'center center',
              }
            : undefined
        }
        className={`w-full transition-transform duration-200 ${
          isFullScreen ? 'max-w-5xl mx-auto' : activePrintSize.previewScaleClass
        }`}
      >
        {/* Smart Background Analysis Banner when redundant header blocks were auto-hidden */}
        {isFullScreen && canvaBackgroundUrl && smartDetectedArtworkHeader && (
          <div
            onClick={e => e.stopPropagation()}
            className="mb-2 px-3 py-1.5 rounded-xl bg-amber-50/95 dark:bg-amber-950/70 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-[11px]"
          >
            <span className="font-bold text-amber-900 dark:text-amber-200">
              Smart Background Layout: Redundant Church Header blocks hidden so they don&apos;t overlap your uploaded artwork.
            </span>
            <button
              type="button"
              onClick={() => applyCanvaAutoLayout('FULL_OVERLAY')}
              className="px-2.5 py-0.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
            >
              Show All Header Blocks
            </button>
          </div>
        )}

        <div
          ref={isFullScreen ? canvasStageRef : undefined}
          onMouseDown={e => {
            if (!isFullScreen || e.button !== 0) return;
            if ((e.target as HTMLElement)?.closest('[data-cert-block]')) return;
            setContextMenu(null);
            setIsColorPopoverOpen(false);
            setIsSpacingPopoverOpen(false);
            setIsOpacityPopoverOpen(false);
            setIsSizePopoverOpen(false);
            const stageEl = canvasStageRef.current;
            if (!stageEl) return;
            const rect = stageEl.getBoundingClientRect();
            marqueeRef.current = {
              startX: e.clientX - rect.left,
              startY: e.clientY - rect.top,
            };
          }}
          onContextMenu={
            isFullScreen
              ? e => {
                  if ((e.target as HTMLElement)?.closest('[data-cert-block]')) return;
                  e.preventDefault();
                  setContextMenu({ x: e.clientX, y: e.clientY, blockId: null });
                }
              : undefined
          }
          onClick={e => {
            if (!isFullScreen) return;
            setContextMenu(null);
            setIsColorPopoverOpen(false);
            setIsSpacingPopoverOpen(false);
            setIsOpacityPopoverOpen(false);
            setIsSizePopoverOpen(false);
            if (!(e.target as HTMLElement)?.closest('[data-cert-block]')) {
              setEditingInlineBlockId(null);
              setSelectedBlockId(null);
              setSelectedBlockIds([]);
            }
            if (
              !isMobileSheetCollapsed &&
              typeof window !== 'undefined' &&
              window.innerWidth < 1024
            ) {
              setIsMobileSheetCollapsed(true);
            }
          }}
          className="w-full rounded-2xl p-6 sm:p-10 shadow-md flex flex-col justify-between relative overflow-hidden select-none transition-all duration-300 max-sm:[zoom:0.54]"
          style={{
            aspectRatio: activePrintSize.aspectRatio,
            minHeight:
              printSize === 'A4_PORTRAIT'
                ? 'clamp(520px, 68vw, 620px)'
                : printSize === 'A5_LANDSCAPE'
                  ? 'clamp(340px, 48vw, 380px)'
                  : 'clamp(400px, 54vw, 460px)',
            backgroundColor: transparentBg
              ? 'transparent'
              : canvaBackgroundUrl
                ? '#FFFFFF'
                : activeBorderPreset.bgColor,
            backgroundImage: transparentBg
              ? 'none'
              : canvaBackgroundUrl
                ? `url(${canvaBackgroundUrl})`
                : activeBorderPreset.bgGradient,
            border:
              canvaBackgroundUrl || transparentBg
                ? '1px solid #E7E5E4'
                : activeBorderPreset.borderStyle,
            outline:
              canvaBackgroundUrl || transparentBg
                ? 'none'
                : activeBorderPreset.innerBorder,
            outlineOffset: '-14px',
            backgroundSize: '100% 100%',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
          }}
        >
          {/* Ornamental Ecclesiastical Corner Accents when using Built-in Borders */}
          {!canvaBackgroundUrl && !transparentBg && (
            <>
              <div
                className="pointer-events-none absolute top-3.5 left-3.5 sm:top-5 sm:left-5 w-5 h-5 sm:w-7 sm:h-7 border-t-2 border-l-2"
                style={{ borderColor: activeBorderPreset.cornerColor }}
              />
              <div
                className="pointer-events-none absolute top-3.5 right-3.5 sm:top-5 sm:right-5 w-5 h-5 sm:w-7 sm:h-7 border-t-2 border-r-2"
                style={{ borderColor: activeBorderPreset.cornerColor }}
              />
              <div
                className="pointer-events-none absolute bottom-3.5 left-3.5 sm:bottom-5 sm:left-5 w-5 h-5 sm:w-7 sm:h-7 border-b-2 border-l-2"
                style={{ borderColor: activeBorderPreset.cornerColor }}
              />
              <div
                className="pointer-events-none absolute bottom-3.5 right-3.5 sm:bottom-5 sm:right-5 w-5 h-5 sm:w-7 sm:h-7 border-b-2 border-r-2"
                style={{ borderColor: activeBorderPreset.cornerColor }}
              />
            </>
          )}

          {/* Canva / Photoshop Alignment Snap Guide Lines */}
          {isFullScreen && activeAlignmentGuides.verticalCenter && (
            <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-px border-l border-dashed border-fuchsia-500 z-30">
              <span className="absolute top-2 left-1.5 px-1.5 py-0.5 rounded bg-fuchsia-600 text-white text-[9px] font-bold whitespace-nowrap">
                {activeAlignmentGuides.alignedBlockLabel
                  ? `Aligned with ${activeAlignmentGuides.alignedBlockLabel}`
                  : 'Center X'}
              </span>
            </div>
          )}
          {isFullScreen && activeAlignmentGuides.horizontalCenter && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px border-t border-dashed border-fuchsia-500 z-30">
              <span className="absolute left-2 -top-4 px-1.5 py-0.5 rounded bg-fuchsia-600 text-white text-[9px] font-bold">
                Center Y
              </span>
            </div>
          )}

          {/* Persistent Canvas Center Guides when toggled via Shift+R */}
          {isFullScreen && showRulerGuides && (
            <>
              <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-px border-l border-dashed border-emerald-500/45 z-20" />
              <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px border-t border-dashed border-emerald-500/45 z-20" />
              <div className="pointer-events-none absolute inset-8 border border-dashed border-emerald-500/25 rounded-lg z-20" />
            </>
          )}

          {/* Click-and-Drag Multi-Select Marquee Box */}
          {isFullScreen && marqueeRect && marqueeRect.width > 4 && marqueeRect.height > 4 && (
            <div
              className="pointer-events-none absolute border-2 border-dashed border-emerald-500 bg-emerald-500/12 rounded-md z-40"
              style={{
                left: `${marqueeRect.left}px`,
                top: `${marqueeRect.top}px`,
                width: `${marqueeRect.width}px`,
                height: `${marqueeRect.height}px`,
              }}
            />
          )}

          <div className="relative z-10 flex flex-col justify-between h-full min-h-[230px] sm:min-h-[380px]">
            {/* TOP HEADER REGION: 4 Separate Blocks (Keep mounted with visibility:hidden so hiding any element NEVER shifts others) */}
            <div
              className="space-y-0.5"
              style={{
                visibility:
                  !canvaBackgroundUrl || showHeaderOnCanva ? 'visible' : 'hidden',
                pointerEvents:
                  !canvaBackgroundUrl || showHeaderOnCanva ? undefined : 'none',
              }}
            >
              {/* BLOCK 1: CHURCH_LOGO */}
              {effectiveLogo && (
                <div
                  data-cert-block="CHURCH_LOGO"
                  onMouseDown={isFullScreen ? e => startBlockDrag(e, 'CHURCH_LOGO') : undefined}
                  onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'CHURCH_LOGO') : undefined}
                  onContextMenu={logoProps.onContextMenu}
                  style={logoProps.style}
                  className={`${logoProps.className} inline-block`}
                >
                  {logoProps.handles}
                  <img
                    src={effectiveLogo}
                    alt="Church Logo"
                    style={{
                      height: `${logoProps.st.fontSize || 48}px`,
                      filter:
                        MEDIA_FILTER_CSS[logoProps.st.mediaFilter || 'none'] ||
                        'none',
                      border:
                        logoProps.st.strokeStyle &&
                        logoProps.st.strokeStyle !== 'none' &&
                        (logoProps.st.strokeWidth || 0) > 0
                          ? `${logoProps.st.strokeWidth || 2}px ${logoProps.st.strokeStyle} ${logoProps.st.strokeColor || '#065F46'}`
                          : undefined,
                      borderRadius:
                        logoProps.st.borderRadius !== undefined
                          ? `${logoProps.st.borderRadius}px`
                          : undefined,
                      boxShadow:
                        logoProps.st.shadow === 'soft'
                          ? '0 6px 18px rgba(0,0,0,0.16)'
                          : logoProps.st.shadow === 'elevated'
                            ? '0 14px 30px rgba(0,0,0,0.28)'
                            : undefined,
                      transform:
                        logoProps.st.flipH || logoProps.st.flipV
                          ? `scale(${logoProps.st.flipH ? -1 : 1}, ${logoProps.st.flipV ? -1 : 1})`
                          : undefined,
                      objectFit: logoProps.st.objectFit || 'contain',
                    }}
                    className="mx-auto pointer-events-none transition-all"
                  />
                </div>
              )}

              {/* BLOCK 2: CHURCH_HEADER (Church Name) */}
              <div
                data-cert-block="CHURCH_HEADER"
                onMouseDown={isFullScreen ? e => startBlockDrag(e, 'CHURCH_HEADER') : undefined}
                onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'CHURCH_HEADER') : undefined}
                onContextMenu={headerProps.onContextMenu}
                onDoubleClick={
                  isFullScreen
                    ? e => {
                        e.stopPropagation();
                        setEditingInlineBlockId('CHURCH_HEADER');
                      }
                    : undefined
                }
                style={headerProps.style}
                className={headerProps.className}
              >
                {headerProps.handles}
                {isFullScreen && editingInlineBlockId === 'CHURCH_HEADER' ? (
                  <input
                    type="text"
                    autoFocus
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => e.stopPropagation()}
                    value={branding.churchName}
                    onChange={e =>
                      saveBranding({
                        ...branding,
                        churchName: e.target.value,
                      })
                    }
                    onBlur={() => setEditingInlineBlockId(null)}
                    onKeyDown={e =>
                      e.key === 'Enter' && setEditingInlineBlockId(null)
                    }
                    className="text-center font-black tracking-widest bg-white/95 border border-emerald-500 rounded-lg px-3 py-1 text-stone-900 w-full max-w-md mx-auto select-text"
                  />
                ) : (
                  <h3
                    style={getBlockTextStyle(
                      'CHURCH_HEADER',
                      activeBorderPreset.accent,
                      { bold: true, letterSpacing: 1.5 }
                    )}
                  >
                    {applyTextCase(branding.churchName, headerProps.st.textCase)}
                  </h3>
                )}
              </div>

              {/* BLOCK 3: CHURCH_ADDRESS */}
              <div
                data-cert-block="CHURCH_ADDRESS"
                onMouseDown={isFullScreen ? e => startBlockDrag(e, 'CHURCH_ADDRESS') : undefined}
                onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'CHURCH_ADDRESS') : undefined}
                onContextMenu={addrProps.onContextMenu}
                onDoubleClick={
                  isFullScreen
                    ? e => {
                        e.stopPropagation();
                        setEditingInlineBlockId('CHURCH_ADDRESS');
                      }
                    : undefined
                }
                style={addrProps.style}
                className={addrProps.className}
              >
                {addrProps.handles}
                {isFullScreen && editingInlineBlockId === 'CHURCH_ADDRESS' ? (
                  <input
                    type="text"
                    autoFocus
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => e.stopPropagation()}
                    value={branding.churchAddress}
                    onChange={e =>
                      saveBranding({
                        ...branding,
                        churchAddress: e.target.value,
                      })
                    }
                    onBlur={() => setEditingInlineBlockId(null)}
                    onKeyDown={e =>
                      e.key === 'Enter' && setEditingInlineBlockId(null)
                    }
                    className="text-center bg-white/95 border border-emerald-500 rounded-lg px-2.5 py-0.5 text-xs text-stone-900 w-full max-w-md mx-auto select-text"
                  />
                ) : (
                  <p style={getBlockTextStyle('CHURCH_ADDRESS', '#57534E')}>
                    {applyTextCase(branding.churchAddress, addrProps.st.textCase)}
                  </p>
                )}
              </div>

              {/* BLOCK 4: CHURCH_PHONE */}
              {branding.churchPhone && (
                <div
                  data-cert-block="CHURCH_PHONE"
                  onMouseDown={isFullScreen ? e => startBlockDrag(e, 'CHURCH_PHONE') : undefined}
                  onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'CHURCH_PHONE') : undefined}
                  onContextMenu={phoneProps.onContextMenu}
                  onDoubleClick={
                    isFullScreen
                      ? e => {
                          e.stopPropagation();
                          setEditingInlineBlockId('CHURCH_PHONE');
                        }
                      : undefined
                  }
                  style={phoneProps.style}
                  className={phoneProps.className}
                >
                  {phoneProps.handles}
                  {isFullScreen && editingInlineBlockId === 'CHURCH_PHONE' ? (
                    <input
                      type="text"
                      autoFocus
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      value={branding.churchPhone}
                      onChange={e =>
                        saveBranding({
                          ...branding,
                          churchPhone: e.target.value,
                        })
                      }
                      onBlur={() => setEditingInlineBlockId(null)}
                      onKeyDown={e =>
                        e.key === 'Enter' && setEditingInlineBlockId(null)
                      }
                      className="text-center bg-white/95 border border-emerald-500 rounded-lg px-2.5 py-0.5 text-xs text-stone-900 w-48 mx-auto select-text"
                    />
                  ) : (
                    <p style={getBlockTextStyle('CHURCH_PHONE', '#57534E')}>
                      {applyTextCase(branding.churchPhone, phoneProps.st.textCase)}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* CENTER BLOCKS: Subtitle, Intro Line, Recipient Name, Wording, Scripture (Zero shift on hide/show or resize) */}
            <div className="my-3 space-y-2">
              {/* BLOCK 5: SUBTITLE */}
              <div
                data-cert-block="SUBTITLE"
                onMouseDown={isFullScreen ? e => startBlockDrag(e, 'SUBTITLE') : undefined}
                onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'SUBTITLE') : undefined}
                onContextMenu={subtitleProps.onContextMenu}
                onDoubleClick={
                  isFullScreen
                    ? e => {
                        e.stopPropagation();
                        setEditingInlineBlockId('SUBTITLE');
                      }
                    : undefined
                }
                style={subtitleProps.style}
                className={subtitleProps.className}
              >
                {subtitleProps.handles}
                {isFullScreen && editingInlineBlockId === 'SUBTITLE' ? (
                  <input
                    type="text"
                    autoFocus
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => e.stopPropagation()}
                    value={headerSubtitleText}
                    onChange={e => setHeaderSubtitleText(e.target.value)}
                    onBlur={() => setEditingInlineBlockId(null)}
                    onKeyDown={e =>
                      e.key === 'Enter' && setEditingInlineBlockId(null)
                    }
                    className="text-center font-black tracking-[0.18em] bg-white border border-emerald-500 rounded-lg px-3 py-1 text-xs sm:text-sm text-stone-900 w-full max-w-md mx-auto select-text"
                  />
                ) : (
                  <p
                    style={getBlockTextStyle('SUBTITLE', '#44403C', {
                      bold: true,
                      letterSpacing: 2.5,
                    })}
                  >
                    {applyTextCase(headerSubtitleText, subtitleProps.st.textCase)}
                  </p>
                )}
              </div>

              {/* BLOCK 6: CERTIFIES_LINE */}
              <div
                data-cert-block="CERTIFIES_LINE"
                onMouseDown={isFullScreen ? e => startBlockDrag(e, 'CERTIFIES_LINE') : undefined}
                onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'CERTIFIES_LINE') : undefined}
                onContextMenu={introProps.onContextMenu}
                onDoubleClick={
                  isFullScreen
                    ? e => {
                        e.stopPropagation();
                        setEditingInlineBlockId('CERTIFIES_LINE');
                      }
                    : undefined
                }
                style={introProps.style}
                className={introProps.className}
              >
                {introProps.handles}
                {isFullScreen && editingInlineBlockId === 'CERTIFIES_LINE' ? (
                  <input
                    type="text"
                    autoFocus
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => e.stopPropagation()}
                    value={certifiesIntroLine}
                    onChange={e => setCertifiesIntroLine(e.target.value)}
                    onBlur={() => setEditingInlineBlockId(null)}
                    onKeyDown={e =>
                      e.key === 'Enter' && setEditingInlineBlockId(null)
                    }
                    className="text-center italic bg-white border border-emerald-500 rounded-lg px-3 py-0.5 text-xs sm:text-sm text-stone-800 select-text"
                  />
                ) : (
                  <p
                    style={getBlockTextStyle('CERTIFIES_LINE', '#57534E', {
                      italic: true,
                    })}
                  >
                    {applyTextCase(certifiesIntroLine, introProps.st.textCase)}
                  </p>
                )}
              </div>

              {/* BLOCK 7: RECIPIENT_NAME */}
              <div
                data-cert-block="RECIPIENT_NAME"
                onMouseDown={isFullScreen ? e => startBlockDrag(e, 'RECIPIENT_NAME') : undefined}
                onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'RECIPIENT_NAME') : undefined}
                onContextMenu={recNameProps.onContextMenu}
                onDoubleClick={
                  isFullScreen
                    ? e => {
                        e.stopPropagation();
                        setEditingInlineBlockId('RECIPIENT_NAME');
                      }
                    : undefined
                }
                style={recNameProps.style}
                className={recNameProps.className}
              >
                {recNameProps.handles}
                <div className="inline-block border-b-2 border-stone-400 px-6 pb-1">
                  {isFullScreen && editingInlineBlockId === 'RECIPIENT_NAME' ? (
                    <input
                      type="text"
                      autoFocus
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      value={currentRecipient.name}
                      onChange={e =>
                        updateCurrentRecipient({ name: e.target.value })
                      }
                      onBlur={() => setEditingInlineBlockId(null)}
                      onKeyDown={e =>
                        e.key === 'Enter' && setEditingInlineBlockId(null)
                      }
                      className="text-center italic font-bold bg-white border border-emerald-500 rounded-lg px-3 py-1 text-2xl text-stone-900 select-text"
                    />
                  ) : (
                    <span
                      style={getBlockTextStyle('RECIPIENT_NAME', '#111827', {
                        bold: true,
                        italic: true,
                      })}
                    >
                      {applyTextCase(
                        currentRecipient.name || 'Recipient Full Name',
                        recNameProps.st.textCase
                      )}
                    </span>
                  )}
                </div>
              </div>

              {/* BLOCK 8: BODY_TEXT */}
              <div
                data-cert-block="BODY_TEXT"
                onMouseDown={isFullScreen ? e => startBlockDrag(e, 'BODY_TEXT') : undefined}
                onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'BODY_TEXT') : undefined}
                onContextMenu={bodyProps.onContextMenu}
                onDoubleClick={
                  isFullScreen
                    ? e => {
                        e.stopPropagation();
                        setEditingInlineBlockId('BODY_TEXT');
                      }
                    : undefined
                }
                style={bodyProps.style}
                className={`${bodyProps.className} ${bodyProps.st.boxWidth ? '' : 'max-w-xl'}`}
              >
                {bodyProps.handles}
                {isFullScreen && editingInlineBlockId === 'BODY_TEXT' ? (
                  <textarea
                    rows={2}
                    autoFocus
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => e.stopPropagation()}
                    value={customBodyOverride}
                    onChange={e => setCustomBodyOverride(e.target.value)}
                    onBlur={() => setEditingInlineBlockId(null)}
                    className="w-full text-center bg-white border border-emerald-500 rounded-lg p-2 text-xs sm:text-sm text-stone-900 select-text"
                  />
                ) : (
                  <p
                    style={getBlockTextStyle('BODY_TEXT', '#292524', {
                      lineHeight: 1.6,
                    })}
                  >
                    {applyTextCase(resolvedBodyText, bodyProps.st.textCase)}
                  </p>
                )}
              </div>

              {/* BLOCK 9: SCRIPTURE */}
              {customScriptureOverride && (
                <div
                  data-cert-block="SCRIPTURE"
                  onMouseDown={isFullScreen ? e => startBlockDrag(e, 'SCRIPTURE') : undefined}
                  onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'SCRIPTURE') : undefined}
                  onContextMenu={scriptureProps.onContextMenu}
                  onDoubleClick={
                    isFullScreen
                      ? e => {
                          e.stopPropagation();
                          setEditingInlineBlockId('SCRIPTURE');
                        }
                      : undefined
                  }
                  style={scriptureProps.style}
                  className={`${scriptureProps.className} ${scriptureProps.st.boxWidth ? '' : 'max-w-lg'}`}
                >
                  {scriptureProps.handles}
                  {isFullScreen && editingInlineBlockId === 'SCRIPTURE' ? (
                    <textarea
                      rows={2}
                      autoFocus
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      value={customScriptureOverride}
                      onChange={e =>
                        setCustomScriptureOverride(e.target.value)
                      }
                      onBlur={() => setEditingInlineBlockId(null)}
                      className="w-full text-center italic bg-white border border-emerald-500 rounded-lg p-1.5 text-xs text-stone-800 select-text"
                    />
                  ) : (
                    <p
                      style={getBlockTextStyle('SCRIPTURE', '#57534E', {
                        italic: true,
                        lineHeight: 1.5,
                      })}
                    >
                      {applyTextCase(
                        customScriptureOverride,
                        scriptureProps.st.textCase
                      )}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* FOOTER REGION: 3 Independently Selectable & Movable Blocks (Always mounted to guarantee zero shift) */}
            <div className="pt-3 flex items-end justify-between gap-3 text-stone-800">
              {/* BLOCK 10: DATE_ISSUED */}
              <div
                data-cert-block="DATE_ISSUED"
                onMouseDown={isFullScreen ? e => startBlockDrag(e, 'DATE_ISSUED') : undefined}
                onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'DATE_ISSUED') : undefined}
                onContextMenu={dateProps.onContextMenu}
                onDoubleClick={
                  isFullScreen
                    ? e => {
                        e.stopPropagation();
                        setEditingInlineBlockId('DATE_ISSUED');
                      }
                    : undefined
                }
                style={dateProps.style}
                className={`${dateProps.className} !mx-0 text-center w-36 sm:w-44`}
              >
                {dateProps.handles}
                {isFullScreen && editingInlineBlockId === 'DATE_ISSUED' ? (
                  <input
                    type="date"
                    autoFocus
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => e.stopPropagation()}
                    value={issuedDate}
                    onChange={e => setIssuedDate(e.target.value)}
                    onBlur={() => setEditingInlineBlockId(null)}
                    className="text-center bg-white border border-emerald-500 rounded px-1.5 py-0.5 text-xs font-bold mb-1 select-text"
                  />
                ) : (
                  <p
                    className="mb-1"
                    style={getBlockTextStyle('DATE_ISSUED', '#44403C', {
                      bold: true,
                    })}
                  >
                    {formatAppDate(issuedDate)}
                  </p>
                )}
                <div className="border-t border-stone-500 pt-1 text-[11px] font-bold">
                  Date Issued
                </div>
                {showCertNumberField && (
                  <p className="text-[10px] text-stone-500 font-mono">
                    {currentRecipient.certificateNumber}
                  </p>
                )}
              </div>

              {/* BLOCK 11: SECOND_SIGNATURE */}
              {showSecondSignature && (
                <div
                  data-cert-block="SECOND_SIGNATURE"
                  onMouseDown={isFullScreen ? e => startBlockDrag(e, 'SECOND_SIGNATURE') : undefined}
                  onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'SECOND_SIGNATURE') : undefined}
                  onContextMenu={secondSigProps.onContextMenu}
                  onDoubleClick={
                    isFullScreen
                      ? e => {
                          e.stopPropagation();
                          setEditingInlineBlockId('SECOND_SIGNATURE');
                        }
                      : undefined
                  }
                  style={secondSigProps.style}
                  className={`${secondSigProps.className} !mx-0 text-center w-36 sm:w-44`}
                >
                  {secondSigProps.handles}
                  {branding.secondSignatureDataUrl ? (
                    <img
                      src={branding.secondSignatureDataUrl}
                      alt="Secondary Signature"
                      className="h-9 object-contain mx-auto mb-1 bg-transparent pointer-events-none"
                    />
                  ) : (
                    <p
                      className="font-serif italic text-base mb-1"
                      style={{ color: activeBorderPreset.accent }}
                    >
                      {secondSignatoryName}
                    </p>
                  )}
                  {isFullScreen && editingInlineBlockId === 'SECOND_SIGNATURE' ? (
                    <input
                      type="text"
                      autoFocus
                      onMouseDown={e => e.stopPropagation()}
                      onClick={e => e.stopPropagation()}
                      value={secondSignatoryName}
                      onChange={e => setSecondSignatoryName(e.target.value)}
                      onBlur={() => setEditingInlineBlockId(null)}
                      onKeyDown={e =>
                        e.key === 'Enter' && setEditingInlineBlockId(null)
                      }
                      className="text-center bg-white border border-emerald-500 rounded px-1.5 py-0.5 text-xs font-bold w-full select-text"
                    />
                  ) : (
                    <div
                      className="border-t border-stone-500 pt-1"
                      style={getBlockTextStyle('SECOND_SIGNATURE', '#1C1917', {
                        bold: true,
                      })}
                    >
                      {applyTextCase(
                        secondSignatoryName,
                        secondSigProps.st.textCase
                      )}
                    </div>
                  )}
                  <p className="text-[10px] text-stone-500">
                    {secondSignatoryTitle}
                  </p>
                </div>
              )}

              {/* BLOCK 12: FOOTER_SIGNATURES (Primary Signature) */}
              <div
                data-cert-block="FOOTER_SIGNATURES"
                onMouseDown={isFullScreen ? e => startBlockDrag(e, 'FOOTER_SIGNATURES') : undefined}
                onTouchStart={isFullScreen ? e => startBlockTouchDrag(e, 'FOOTER_SIGNATURES') : undefined}
                onContextMenu={primarySigProps.onContextMenu}
                onDoubleClick={
                  isFullScreen
                    ? e => {
                        e.stopPropagation();
                        setEditingInlineBlockId('FOOTER_SIGNATURES');
                      }
                    : undefined
                }
                style={primarySigProps.style}
                className={`${primarySigProps.className} !mx-0 text-center w-40 sm:w-48`}
              >
                {primarySigProps.handles}
                {effectivePrimarySig ? (
                  <img
                    src={effectivePrimarySig}
                    alt="Primary Signature"
                    className="h-9 object-contain mx-auto mb-1 bg-transparent pointer-events-none"
                  />
                ) : (
                  <p
                    className="font-serif italic text-base mb-1"
                    style={{ color: activeBorderPreset.accent }}
                  >
                    {officiatingPastor || branding.pastorName}
                  </p>
                )}
                {isFullScreen && editingInlineBlockId === 'FOOTER_SIGNATURES' ? (
                  <input
                    type="text"
                    autoFocus
                    onMouseDown={e => e.stopPropagation()}
                    onClick={e => e.stopPropagation()}
                    value={officiatingPastor}
                    onChange={e => setOfficiatingPastor(e.target.value)}
                    onBlur={() => setEditingInlineBlockId(null)}
                    onKeyDown={e =>
                      e.key === 'Enter' && setEditingInlineBlockId(null)
                    }
                    className="text-center bg-white border border-emerald-500 rounded px-1.5 py-0.5 text-xs font-bold w-full select-text"
                  />
                ) : (
                  <div
                    className="border-t border-stone-500 pt-1"
                    style={getBlockTextStyle('FOOTER_SIGNATURES', '#1C1917', {
                      bold: true,
                    })}
                  >
                    {applyTextCase(
                      officiatingPastor || branding.pastorName || 'Senior Pastor',
                      primarySigProps.st.textCase
                    )}
                  </div>
                )}
                <p className="text-[10px] text-stone-500">
                  {branding.pastorTitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 pb-24">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[300] px-4 py-2.5 rounded-2xl bg-velaza-900 dark:bg-emerald-600 text-white text-xs font-bold shadow-xl flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP HEADER ROW */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {returnToMemberName && onReturnToMemberProfile && (
            <button
              type="button"
              onClick={onReturnToMemberProfile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Back to {returnToMemberName}&apos;s Profile</span>
            </button>
          )}
          <h2 className="hidden lg:block text-xl sm:text-2xl font-extrabold text-velaza-900 dark:text-white tracking-tight">
            Certificates
          </h2>
        </div>

        <PageTopActions
          viewMode={historyViewMode}
          onViewModeChange={m => setHistoryViewMode(m as 'LIST' | 'CARDS')}
        >
          {activeTab === 'ISSUED' && (
            <button
              type="button"
              onClick={() => setIsIssuedSearchOpen(prev => !prev)}
              title="Search Issued Certificates"
              aria-label="Search Issued Certificates"
              data-mobile-label="Search"
              className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                isIssuedSearchOpen || searchIssuedQuery
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => openFullScreenTemplateCreator()}
            title="Create Template"
            aria-label="Create Template"
            data-mobile-label="Create Template"
            className="w-9 h-9 sm:w-auto sm:px-3 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center justify-center gap-1.5 text-xs font-bold transition-colors shrink-0 cursor-pointer"
          >
            <LayoutTemplate className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="hidden sm:inline">Create Template</span>
          </button>

          <button
            type="button"
            onClick={handleIssueAndPrintAll}
            data-mobile-label={
              recipientsQueue.length > 1
                ? `Issue & Print (${recipientsQueue.length})`
                : 'Issue & Print'
            }
            className="inline-flex items-center gap-1.5 h-9 px-3 sm:px-4 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>
              Issue &amp; Print{' '}
              {recipientsQueue.length > 1
                ? `(${recipientsQueue.length})`
                : ''}
            </span>
          </button>
        </PageTopActions>
      </div>

      {/* EXPANDABLE FULL-WIDTH TOP SEARCH BAR (ISSUED HISTORY ONLY) */}
      {activeTab === 'ISSUED' && isIssuedSearchOpen && (
        <div className="relative w-full animate-fade-in">
          <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={searchIssuedQuery}
            onChange={e => setSearchIssuedQuery(e.target.value)}
            placeholder="Search issued certificates by recipient name, certificate #, or category..."
            className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white shadow-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <button
            type="button"
            onClick={() => {
              if (searchIssuedQuery) {
                setSearchIssuedQuery('');
              } else {
                setIsIssuedSearchOpen(false);
              }
            }}
            aria-label="Clear or close search"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-velaza-400 hover:text-velaza-800 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STANDARD RECESSED 3-TAB SWITCHER */}
      <div className="w-full grid grid-cols-3 p-1 rounded-xl bg-velaza-100 dark:bg-neutral-800 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('BUILDER')}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
            activeTab === 'BUILDER'
              ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
              : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
          }`}
        >
          <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="truncate">Certificate Builder</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ISSUED')}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
            activeTab === 'ISSUED'
              ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
              : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
          }`}
        >
          <span className="truncate">Issued History</span>
          <span className="px-1.5 py-0.2 rounded-md text-[10px] font-mono bg-velaza-100/80 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 shrink-0">
            {issuedList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('BRANDING')}
          className={`w-full flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
            activeTab === 'BRANDING'
              ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
              : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
          }`}
        >
          <span className="truncate">Church Logo &amp; Signature</span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: CLEAN CERTIFICATE PREVIEW + SELECTED RECIPIENTS BAR + EDITOR  */}
      {/* ==================================================================== */}
      {activeTab === 'BUILDER' && (
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 sm:p-5 shadow-xs space-y-4">
          {/* Quick Top Action Bar: Selected Recipients Queue Switcher ONLY + Print + Open Editor */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-velaza-100 dark:border-neutral-800 pb-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
              <div className="w-full sm:w-72">
                <CustomSelect
                  value={String(activeRecipientIndex)}
                  onChange={val =>
                    handleSelectRecipientIndex(parseInt(val, 10) || 0)
                  }
                  options={recipientsQueue.map((r, idx) => ({
                    value: String(idx),
                    label: `Selected Recipient (${idx + 1}/${recipientsQueue.length}): ${r.name}`,
                  }))}
                />
              </div>

              {recipientsQueue.length > 1 && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700">
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectRecipientIndex(
                        (activeRecipientIndex - 1 + recipientsQueue.length) %
                          recipientsQueue.length
                      )
                    }
                    className="p-1 rounded-lg hover:bg-velaza-200/70 dark:hover:bg-neutral-700 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-extrabold text-velaza-900 dark:text-white tabular-nums">
                    {activeRecipientIndex + 1} / {recipientsQueue.length}:{' '}
                    {currentRecipient.name}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectRecipientIndex(
                        (activeRecipientIndex + 1) % recipientsQueue.length
                      )
                    }
                    className="p-1 rounded-lg hover:bg-velaza-200/70 dark:hover:bg-neutral-700 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleIssueAndPrintAll}
                className="h-9 px-3.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>
                  Print / Save PDF
                  {recipientsQueue.length > 1
                    ? ` (${recipientsQueue.length})`
                    : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullScreenPreviewOpen(true)}
                className="h-9 px-3.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 border border-velaza-200 dark:border-neutral-700 text-xs font-extrabold text-velaza-900 dark:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Open Editor</span>
              </button>
            </div>
          </div>

          {/* LIVE CERTIFICATE PREVIEW STAGE */}
          <div className="max-w-4xl mx-auto">
            {renderCertificateCanvas(false)}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: ISSUED CERTIFICATES HISTORY                                   */}
      {/* ==================================================================== */}
      {activeTab === 'ISSUED' && (
        <div
          className={
            historyViewMode === 'CARDS' && issuedList.length > 0
              ? 'space-y-3.5'
              : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4'
          }
        >
          <div className="flex items-center justify-between gap-3 px-0.5">
            <h3 className="text-sm font-black text-velaza-900 dark:text-white">
              Issued Certificates ({issuedList.length})
            </h3>
            {searchIssuedQuery && (
              <span className="text-xs font-semibold text-velaza-500 dark:text-neutral-400">
                Filtering by &ldquo;{searchIssuedQuery}&rdquo;
              </span>
            )}
          </div>

          {issuedList.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Award className="w-8 h-8 text-velaza-400 mx-auto" />
              <p className="text-sm font-bold text-velaza-800 dark:text-slate-200">
                No certificates issued yet
              </p>
            </div>
          ) : historyViewMode === 'CARDS' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {issuedList
                .filter(item => {
                  const q = searchIssuedQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    item.recipientName.toLowerCase().includes(q) ||
                    item.certificateNumber.toLowerCase().includes(q) ||
                    item.category.toLowerCase().includes(q)
                  );
                })
                .map(item => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block font-mono text-[11px] font-bold text-velaza-600 dark:text-emerald-400">
                            {item.certificateNumber}
                          </span>
                          <p className="text-base font-extrabold text-velaza-900 dark:text-white truncate mt-0.5">
                            {item.recipientName}
                          </p>
                        </div>
                        <div className="shrink-0 -mr-1 -mt-1">
                          <ActionMenu
                            items={[
                              {
                                label: 'Print Certificate',
                                icon: <Printer className="w-3.5 h-3.5" />,
                                onClick: () => handlePrintCertificatesBatch([item]),
                              },
                              {
                                label: 'Delete Record',
                                icon: <Trash2 className="w-3.5 h-3.5" />,
                                variant: 'danger',
                                onClick: () =>
                                  saveIssuedList(
                                    issuedList.filter(x => x.id !== item.id)
                                  ),
                              },
                            ]}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-velaza-700 dark:text-emerald-400">
                          {item.category.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800 text-xs text-velaza-500 dark:text-neutral-400">
                        <span className="font-semibold tabular-nums">
                          {formatAppDate(item.eventDate)}
                        </span>
                        <span className="truncate max-w-[60%] text-right font-medium">
                          {item.officiatingPastor || branding.pastorName}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-velaza-100 dark:border-neutral-800 text-[10px] font-black uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                    <th className="py-2.5 px-3">Cert #</th>
                    <th className="py-2.5 px-3">Recipient</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Signatory</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                  {issuedList
                    .filter(item => {
                      const q = searchIssuedQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        item.recipientName.toLowerCase().includes(q) ||
                        item.certificateNumber.toLowerCase().includes(q) ||
                        item.category.toLowerCase().includes(q)
                      );
                    })
                    .map(item => (
                      <tr
                        key={item.id}
                        className="hover:bg-velaza-50/60 dark:hover:bg-neutral-800/40"
                      >
                        <td className="py-2.5 px-3 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {item.certificateNumber}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-velaza-900 dark:text-white">
                          {item.recipientName}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-[10px] font-bold">
                            {item.category.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-velaza-600 dark:text-slate-300">
                          {formatAppDate(item.eventDate)}
                        </td>
                        <td className="py-2.5 px-3 text-velaza-600 dark:text-slate-300">
                          {item.officiatingPastor || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handlePrintCertificatesBatch([item])}
                              className="px-2.5 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Print</span>
                            </button>
                            <ActionMenu
                              items={[
                                {
                                  label: 'Delete Record',
                                  icon: <Trash2 className="w-3.5 h-3.5" />,
                                  variant: 'danger',
                                  onClick: () =>
                                    saveIssuedList(
                                      issuedList.filter(x => x.id !== item.id)
                                    ),
                                },
                              ]}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: CHURCH DETAILS, LOGO & MEMBER-LINKED SIGNATURES               */}
      {/* ==================================================================== */}
      {activeTab === 'BRANDING' && (
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 sm:p-6 shadow-xs space-y-4 sm:space-y-6 max-w-5xl">
          {/* Hidden file input for replacing an existing logo image */}
          <input
            ref={logoReplaceFileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => {
              const targetLogoId = replacingLogoId;
              if (!targetLogoId) return;
              handleImageUploadWithDimensions(e, url => {
                const targetLogo = (branding.uploadedLogos || []).find(
                  l => l.id === targetLogoId
                );
                const nextLogos = (branding.uploadedLogos || []).map(l =>
                  l.id === targetLogoId ? { ...l, dataUrl: url } : l
                );
                saveBranding({
                  ...branding,
                  uploadedLogos: nextLogos,
                  logoDataUrl:
                    targetLogo && branding.logoDataUrl === targetLogo.dataUrl
                      ? url
                      : branding.logoDataUrl,
                });
                setReplacingLogoId(null);
                showToast('Updated logo image');
              });
              e.target.value = '';
            }}
          />

          <div className="border-b border-velaza-100 dark:border-neutral-800 pb-2.5">
            <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white">
              Church Details &amp; Signatures
            </h3>
          </div>

          {/* Flat, Unboxed Church Identity Fields (Single input + single Save action per field) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5">
            {/* Church Name */}
            <div className="space-y-2">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-600 dark:text-neutral-400">
                Church Name
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={branding.churchName}
                  onChange={e =>
                    saveBranding({ ...branding, churchName: e.target.value })
                  }
                  placeholder="Enter church or branch name..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = branding.churchName.trim();
                    if (!clean) return;
                    const next = Array.from(
                      new Set([...(branding.churchNames || []), clean])
                    );
                    saveBranding({
                      ...branding,
                      churchName: clean,
                      churchNames: next,
                    });
                    showToast(`Saved "${clean}"`);
                  }}
                  title="Save to quick list"
                  className="h-9 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  Save
                </button>
              </div>
              {(branding.churchNames || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(branding.churchNames || []).map((name, idx) => (
                    <span
                      key={`cname-${idx}`}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border ${
                        branding.churchName === name
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => saveBranding({ ...branding, churchName: name })}
                        className="truncate max-w-[150px] cursor-pointer"
                      >
                        {name}
                      </button>
                      {(branding.churchNames || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            saveBranding({
                              ...branding,
                              churchNames: (branding.churchNames || []).filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Church Phone */}
            <div className="space-y-2">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-600 dark:text-neutral-400">
                Phone Number
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={branding.churchPhone}
                  onChange={e =>
                    saveBranding({ ...branding, churchPhone: e.target.value })
                  }
                  placeholder="Enter phone number..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = branding.churchPhone.trim();
                    if (!clean) return;
                    const next = Array.from(
                      new Set([...(branding.churchPhones || []), clean])
                    );
                    saveBranding({
                      ...branding,
                      churchPhone: clean,
                      churchPhones: next,
                    });
                    showToast(`Saved "${clean}"`);
                  }}
                  title="Save to quick list"
                  className="h-9 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  Save
                </button>
              </div>
              {(branding.churchPhones || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(branding.churchPhones || []).map((ph, idx) => (
                    <span
                      key={`cph-${idx}`}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border ${
                        branding.churchPhone === ph
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => saveBranding({ ...branding, churchPhone: ph })}
                        className="truncate max-w-[150px] cursor-pointer"
                      >
                        {ph}
                      </button>
                      {(branding.churchPhones || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            saveBranding({
                              ...branding,
                              churchPhones: (branding.churchPhones || []).filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Church Address */}
            <div className="space-y-2">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-600 dark:text-neutral-400">
                Address
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={branding.churchAddress}
                  onChange={e =>
                    saveBranding({ ...branding, churchAddress: e.target.value })
                  }
                  placeholder="Enter church address..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = branding.churchAddress.trim();
                    if (!clean) return;
                    const next = Array.from(
                      new Set([...(branding.churchAddresses || []), clean])
                    );
                    saveBranding({
                      ...branding,
                      churchAddress: clean,
                      churchAddresses: next,
                    });
                    showToast('Saved address');
                  }}
                  title="Save to quick list"
                  className="h-9 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  Save
                </button>
              </div>
              {(branding.churchAddresses || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(branding.churchAddresses || []).map((addr, idx) => (
                    <span
                      key={`caddr-${idx}`}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold border ${
                        branding.churchAddress === addr
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          saveBranding({ ...branding, churchAddress: addr })
                        }
                        className="truncate max-w-[150px] cursor-pointer"
                      >
                        {addr}
                      </button>
                      {(branding.churchAddresses || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            saveBranding({
                              ...branding,
                              churchAddresses: (
                                branding.churchAddresses || []
                              ).filter((_, i) => i !== idx),
                            })
                          }
                          className="opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Logo + Member-Linked Signatures (Flat clean dividers — no nested card boxes) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 pt-3.5 sm:pt-5 border-t border-velaza-100 dark:border-neutral-800">
            {/* Logo */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-black text-velaza-900 dark:text-white">
                  Logo
                </p>
                <span className="text-xs font-semibold text-velaza-500 tabular-nums">
                  {(branding.uploadedLogos || []).length}
                </span>
              </div>

              {(branding.uploadedLogos || []).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(branding.uploadedLogos || []).map(logo => {
                    const isActive = branding.logoDataUrl === logo.dataUrl;
                    const isEditingThis = editingLogoId === logo.id;
                    return (
                      <div
                        key={logo.id}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                          isActive
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 ring-1 ring-emerald-500/40'
                            : 'bg-velaza-50/40 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            saveBranding({ ...branding, logoDataUrl: logo.dataUrl })
                          }
                          className="w-full flex flex-col items-center gap-2 py-1 cursor-pointer"
                        >
                          <div className="w-full h-16 rounded-lg bg-white dark:bg-neutral-900/90 border border-velaza-100 dark:border-neutral-800 flex items-center justify-center p-1.5">
                            <img
                              src={logo.dataUrl}
                              alt={logo.label}
                              className="max-h-full max-w-full object-contain"
                            />
                          </div>
                          {!isEditingThis && (
                            <span className="text-[11px] font-bold text-velaza-900 dark:text-white truncate max-w-full">
                              {logo.label}
                            </span>
                          )}
                        </button>

                        {isEditingThis && (
                          <div className="w-full flex items-center gap-1">
                            <input
                              type="text"
                              autoFocus
                              value={editingLogoLabel}
                              onChange={e => setEditingLogoLabel(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  const clean = editingLogoLabel.trim();
                                  if (clean) {
                                    saveBranding({
                                      ...branding,
                                      uploadedLogos: (
                                        branding.uploadedLogos || []
                                      ).map(l =>
                                        l.id === logo.id
                                          ? { ...l, label: clean }
                                          : l
                                      ),
                                    });
                                  }
                                  setEditingLogoId(null);
                                } else if (e.key === 'Escape') {
                                  setEditingLogoId(null);
                                }
                              }}
                              className="flex-1 min-w-0 px-2 py-0.5 rounded-md bg-white dark:bg-neutral-900 border border-emerald-500 text-[11px] font-bold text-velaza-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const clean = editingLogoLabel.trim();
                                if (clean) {
                                  saveBranding({
                                    ...branding,
                                    uploadedLogos: (
                                      branding.uploadedLogos || []
                                    ).map(l =>
                                      l.id === logo.id
                                        ? { ...l, label: clean }
                                        : l
                                    ),
                                  });
                                }
                                setEditingLogoId(null);
                              }}
                              className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                              title="Save label"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        <div className="w-full flex items-center justify-between gap-1 pt-1.5 border-t border-velaza-100 dark:border-neutral-800">
                          <button
                            type="button"
                            onClick={() =>
                              saveBranding({
                                ...branding,
                                logoDataUrl: isActive ? '' : logo.dataUrl,
                              })
                            }
                            className={`text-[10px] font-extrabold cursor-pointer ${
                              isActive
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-velaza-500 hover:text-velaza-900 dark:hover:text-white'
                            }`}
                          >
                            {isActive ? 'Active' : 'Use'}
                          </button>
                          <div className="shrink-0">
                            <ActionMenu
                              items={[
                                {
                                  label: 'Edit Label',
                                  icon: Edit3,
                                  onClick: () => {
                                    setEditingLogoId(logo.id);
                                    setEditingLogoLabel(logo.label);
                                  },
                                },
                                {
                                  label: 'Replace Image',
                                  icon: Upload,
                                  onClick: () => {
                                    setReplacingLogoId(logo.id);
                                    setTimeout(() => {
                                      logoReplaceFileInputRef.current?.click();
                                    }, 0);
                                  },
                                },
                                {
                                  label: 'Delete Logo',
                                  icon: Trash2,
                                  variant: 'danger',
                                  skipConfirm: true,
                                  onClick: () => setConfirmDeleteLogoId(logo.id),
                                },
                              ]}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newLogoLabel}
                  onChange={e => setNewLogoLabel(e.target.value)}
                  placeholder="Logo label..."
                  className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs"
                />
                <label className="h-9 px-3.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e =>
                      handleImageUploadWithDimensions(e, url => {
                        const label =
                          newLogoLabel.trim() ||
                          `Logo ${(branding.uploadedLogos || []).length + 1}`;
                        const nextLogo: NamedLogoAsset = {
                          id: `logo_${Date.now()}`,
                          label,
                          dataUrl: url,
                        };
                        saveBranding({
                          ...branding,
                          logoDataUrl: url,
                          uploadedLogos: [
                            ...(branding.uploadedLogos || []),
                            nextLogo,
                          ],
                        });
                        setNewLogoLabel('');
                        showToast(`Uploaded "${label}"`);
                      })
                    }
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Member-Linked Signatures */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-black text-velaza-900 dark:text-white">
                  Member-Linked Signatures
                </p>
                <span className="text-xs font-semibold text-velaza-500 tabular-nums">
                  {(branding.memberSignatures || []).length}
                </span>
              </div>

              {(branding.memberSignatures || []).length > 0 && (
                <div className="space-y-2 max-h-52 overflow-y-auto custom-scrollbar">
                  {(branding.memberSignatures || []).map(sig => (
                    <div
                      key={sig.id}
                      className="p-2.5 rounded-xl bg-velaza-50/40 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={sig.imageDataUrl}
                          alt={sig.memberName}
                          className="h-9 w-16 object-contain rounded bg-white dark:bg-neutral-900 px-1 border border-velaza-200 dark:border-neutral-800 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                            {sig.memberName}
                          </p>
                          <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                            {sig.role}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setOfficiatingPastor(sig.memberName);
                            saveBranding({
                              ...branding,
                              pastorName: sig.memberName,
                              pastorTitle: sig.role,
                              signatureDataUrl: sig.imageDataUrl,
                              primarySignatoryMemberId: sig.memberId || '',
                            });
                            showToast(
                              `Applied ${sig.memberName} as Primary Signature`
                            );
                          }}
                          className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                        >
                          Primary
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowSecondSignature(true);
                            setSecondSignatoryName(sig.memberName);
                            setSecondSignatoryTitle(sig.role);
                            saveBranding({
                              ...branding,
                              secondSignatoryName: sig.memberName,
                              secondSignatoryTitle: sig.role,
                              secondSignatureDataUrl: sig.imageDataUrl,
                              secondSignatoryMemberId: sig.memberId || '',
                            });
                            showToast(
                              `Applied ${sig.memberName} as Secondary Signature`
                            );
                          }}
                          className="px-2 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[10px] font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                        >
                          2nd
                        </button>
                        <ActionMenu
                          items={[
                            {
                              label: 'Delete',
                              icon: <Trash2 className="w-3.5 h-3.5" />,
                              variant: 'danger',
                              onClick: () => setConfirmDeleteSigId(sig.id),
                            },
                          ]}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Member-Linked Signature with Auto-Resolved Member Titles & Inline Role Dropdown (+ Add, 3-dot Edit/Delete) */}
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <CustomSelect
                    value={newSigMemberId}
                    onChange={val => {
                      setNewSigMemberId(val);
                      const m = members.find(mem => mem.id === val);
                      if (m) {
                        setNewSigCustomName(m.name);
                        const { primaryTitle } = getMemberResolvedTitles(m, settings);
                        if (primaryTitle) {
                          setNewSigRole(primaryTitle);
                        }
                      }
                    }}
                    options={[
                      { value: '', label: 'Select Church Member...' },
                      ...members
                        .filter(m => !m.isArchived)
                        .map(m => {
                          const { primaryTitle } = getMemberResolvedTitles(m, settings);
                          return {
                            value: m.id,
                            label: primaryTitle
                              ? `${m.name} · ${primaryTitle}`
                              : m.name,
                          };
                        }),
                    ]}
                  />

                  {/* Signatory Role Dropdown with Inline + Add & 3-Dot Edit / Delete */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSigRoleDropdownOpen(prev => !prev);
                        setIsAddingInlineSigRole(false);
                        setEditingRoleTarget(null);
                      }}
                      className="w-full h-10 px-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs font-bold text-velaza-900 dark:text-white cursor-pointer hover:border-velaza-300 dark:hover:border-neutral-700"
                    >
                      <span className="truncate">
                        {newSigRole || 'Select Role / Title'}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-velaza-400 shrink-0 transition-transform ${
                          isSigRoleDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isSigRoleDropdownOpen && (
                      <div className="absolute right-0 left-0 top-full mt-1.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-2 z-50 space-y-1.5">
                        {/* Auto-detected titles from selected member */}
                        {(() => {
                          const linkedMember = members.find(
                            m => m.id === newSigMemberId
                          );
                          const memberTitles = linkedMember
                            ? getMemberResolvedTitles(linkedMember, settings).allTitles
                            : [];
                          if (memberTitles.length === 0) return null;
                          return (
                            <div className="pb-1.5 border-b border-velaza-100 dark:border-neutral-800 space-y-1">
                              <span className="block px-2 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                Member&apos;s Ministry Title
                              </span>
                              {memberTitles.map(title => (
                                <button
                                  key={`mtitle-${title}`}
                                  type="button"
                                  onClick={() => {
                                    setNewSigRole(title);
                                    setIsSigRoleDropdownOpen(false);
                                  }}
                                  className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold flex items-center justify-between cursor-pointer ${
                                    newSigRole === title
                                      ? 'bg-emerald-600 text-white'
                                      : 'hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-900 dark:text-white'
                                  }`}
                                >
                                  <span className="truncate">{title}</span>
                                  {newSigRole === title && (
                                    <Check className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                </button>
                              ))}
                            </div>
                          );
                        })()}

                        {/* Saved Signatory Role List with 3-Dot Edit/Delete */}
                        <div className="max-h-48 overflow-y-auto custom-scrollbar space-y-0.5">
                          {signatoryRoles.map(role => (
                            <div
                              key={`dd-role-${role}`}
                              className={`px-2 py-1 rounded-lg flex items-center justify-between gap-1 text-xs font-bold ${
                                newSigRole === role
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                                  : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                              }`}
                            >
                              {editingRoleTarget === role ? (
                                <div className="flex items-center gap-1 flex-1">
                                  <input
                                    type="text"
                                    autoFocus
                                    value={editingRoleValue}
                                    onChange={e =>
                                      setEditingRoleValue(e.target.value)
                                    }
                                    onKeyDown={e => {
                                      if (e.key === 'Enter') {
                                        const clean = editingRoleValue.trim();
                                        if (clean) {
                                          saveSignatoryRoles(
                                            signatoryRoles.map(r =>
                                              r === role ? clean : r
                                            )
                                          );
                                          if (newSigRole === role)
                                            setNewSigRole(clean);
                                          if (branding.pastorTitle === role) {
                                            saveBranding({
                                              ...branding,
                                              pastorTitle: clean,
                                            });
                                          }
                                        }
                                        setEditingRoleTarget(null);
                                      } else if (e.key === 'Escape') {
                                        setEditingRoleTarget(null);
                                      }
                                    }}
                                    className="flex-1 min-w-0 px-2 py-0.5 rounded bg-white dark:bg-neutral-950 border border-emerald-500 text-xs text-velaza-900 dark:text-white"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const clean = editingRoleValue.trim();
                                      if (clean) {
                                        saveSignatoryRoles(
                                          signatoryRoles.map(r =>
                                            r === role ? clean : r
                                          )
                                        );
                                        if (newSigRole === role)
                                          setNewSigRole(clean);
                                        if (branding.pastorTitle === role) {
                                          saveBranding({
                                            ...branding,
                                            pastorTitle: clean,
                                          });
                                        }
                                      }
                                      setEditingRoleTarget(null);
                                    }}
                                    className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNewSigRole(role);
                                      setIsSigRoleDropdownOpen(false);
                                    }}
                                    className="flex-1 text-left truncate py-0.5 cursor-pointer"
                                  >
                                    {role}
                                  </button>
                                  <ActionMenu
                                    items={[
                                      {
                                        label: 'Edit',
                                        icon: <Edit3 className="w-3.5 h-3.5" />,
                                        onClick: () => {
                                          setEditingRoleTarget(role);
                                          setEditingRoleValue(role);
                                        },
                                      },
                                      {
                                        label: 'Delete',
                                        icon: <Trash2 className="w-3.5 h-3.5" />,
                                        variant: 'danger',
                                        onClick: () =>
                                          setConfirmDeleteRoleName(role),
                                      },
                                    ]}
                                  />
                                </>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Inline + Add Role Action Inside Dropdown */}
                        <div className="pt-1.5 border-t border-velaza-100 dark:border-neutral-800">
                          {isAddingInlineSigRole ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                autoFocus
                                value={inlineNewSigRoleInput}
                                onChange={e =>
                                  setInlineNewSigRoleInput(e.target.value)
                                }
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    const clean = inlineNewSigRoleInput.trim();
                                    if (clean) {
                                      if (!signatoryRoles.includes(clean)) {
                                        saveSignatoryRoles([
                                          ...signatoryRoles,
                                          clean,
                                        ]);
                                      }
                                      setNewSigRole(clean);
                                      setInlineNewSigRoleInput('');
                                      setIsAddingInlineSigRole(false);
                                      setIsSigRoleDropdownOpen(false);
                                    }
                                  } else if (e.key === 'Escape') {
                                    setIsAddingInlineSigRole(false);
                                  }
                                }}
                                placeholder="New role title..."
                                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-700 text-xs text-velaza-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const clean = inlineNewSigRoleInput.trim();
                                  if (!clean) return;
                                  if (!signatoryRoles.includes(clean)) {
                                    saveSignatoryRoles([
                                      ...signatoryRoles,
                                      clean,
                                    ]);
                                  }
                                  setNewSigRole(clean);
                                  setInlineNewSigRoleInput('');
                                  setIsAddingInlineSigRole(false);
                                  setIsSigRoleDropdownOpen(false);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                              >
                                Add
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setIsAddingInlineSigRole(true)}
                              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add New Role</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick member church title chips when selected member has multiple titles */}
                {(() => {
                  const linkedMember = members.find(m => m.id === newSigMemberId);
                  const memberTitles = linkedMember
                    ? getMemberResolvedTitles(linkedMember, settings).allTitles
                    : [];
                  if (memberTitles.length === 0) return null;
                  return (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-semibold text-velaza-500 dark:text-neutral-400">
                        Profile Title:
                      </span>
                      {memberTitles.map(t => (
                        <button
                          key={`chip-${t}`}
                          type="button"
                          onClick={() => setNewSigRole(t)}
                          className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                            newSigRole === t
                              ? 'bg-emerald-600 text-white'
                              : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-200 dark:hover:bg-neutral-700'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  );
                })()}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newSigCustomName}
                    onChange={e => setNewSigCustomName(e.target.value)}
                    placeholder="Or type signatory name..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs"
                  />
                  <label className="h-9 px-3.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload PNG</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        convertSignatureToTransparentPng(
                          file,
                          transparentUrl => {
                            const linkedMember = members.find(
                              m => m.id === newSigMemberId
                            );
                            const resolvedName =
                              newSigCustomName.trim() ||
                              linkedMember?.name ||
                              'Signatory';
                            const entry: MemberLinkedSignature = {
                              id: `sig_${Date.now()}`,
                              memberId: linkedMember?.id,
                              memberName: resolvedName,
                              role: newSigRole || 'Senior Pastor',
                              imageDataUrl: transparentUrl,
                            };
                            saveBranding({
                              ...branding,
                              memberSignatures: [
                                entry,
                                ...(branding.memberSignatures || []),
                              ],
                            });
                            setNewSigMemberId('');
                            setNewSigCustomName('');
                            showToast(
                              `Saved signature for ${resolvedName}`
                            );
                          }
                        );
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TRUE FULL-SCREEN CANVA-STYLE CERTIFICATE STUDIO WORKSPACE */}
      {isFullScreenPreviewOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => {
              setContextMenu(null);
              setIsSizePopoverOpen(false);
              setIsColorPopoverOpen(false);
              setIsSpacingPopoverOpen(false);
              setIsOpacityPopoverOpen(false);
              setIsMediaFilterPopoverOpen(false);
              setIsMediaBorderPopoverOpen(false);
              setIsRecipientFilterOpen(false);
              setIsShareMemberDropdownOpen(false);
              setIsMobileEditorMenuOpen(false);
              setIsMobileTextStyleOpen(false);
              setIsMobileAlignOpen(false);
            }}
            className="fixed inset-0 z-[220] bg-velaza-50 dark:bg-neutral-950 flex flex-col overflow-hidden animate-fade-in"
          >
            {/* Compact Full-Screen Top Header (Desktop Full Bar | Mobile Clean Bar + Top-Right 3-Dot Menu) */}
            <div className="px-2.5 sm:px-5 py-2 glass-bar border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0 shadow-2xs z-30">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-velaza-800/12 dark:bg-emerald-500/15 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs sm:text-sm font-black text-velaza-900 dark:text-white truncate">
                    {selectedTemplate.name}
                  </span>
                  <span className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 truncate">
                    {currentRecipient.name}
                    {selectedBlockId ? ` · ${BLOCK_LABELS[selectedBlockId]}` : ' · Canvas Ready'}
                    {selectedBlockIds.length > 1
                      ? ` (+${selectedBlockIds.length - 1})`
                      : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Desktop Interactive Canvas Zoom Controls (Hidden on Mobile — inside 3-dot menu) */}
                <div className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-1 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700">
                  <button
                    type="button"
                    onClick={() => setCanvasZoom(z => Math.max(55, z - 10))}
                    title="Zoom Out"
                    className="p-1 rounded-lg hover:bg-velaza-200/70 dark:hover:bg-neutral-700 text-velaza-700 dark:text-neutral-200 cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvasZoom(100)}
                    title="Reset Zoom to 100%"
                    className="px-1.5 text-[11px] font-extrabold text-velaza-900 dark:text-white tabular-nums cursor-pointer"
                  >
                    {canvasZoom}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvasZoom(z => Math.min(180, z + 10))}
                    title="Zoom In"
                    className="p-1 rounded-lg hover:bg-velaza-200/70 dark:hover:bg-neutral-700 text-velaza-700 dark:text-neutral-200 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Desktop Recipient Page Switcher (Hidden on Mobile — inside 3-dot menu) */}
                {recipientsQueue.length > 1 && (
                  <div className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700">
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectRecipientIndex(
                          (activeRecipientIndex - 1 + recipientsQueue.length) %
                            recipientsQueue.length
                        )
                      }
                      className="p-1 rounded-lg hover:bg-velaza-200/70 dark:hover:bg-neutral-700 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] font-extrabold text-velaza-900 dark:text-white tabular-nums">
                      {activeRecipientIndex + 1}/{recipientsQueue.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectRecipientIndex(
                          (activeRecipientIndex + 1) % recipientsQueue.length
                        )
                      }
                      className="p-1 rounded-lg hover:bg-velaza-200/70 dark:hover:bg-neutral-700 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Desktop "Canvas Size" Button + Floating Popover (On mobile, triggered from 3-dot menu too) */}
                <div className="relative" onClick={e => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setIsSizePopoverOpen(prev => !prev)}
                    title="Canvas Size & Dimensions"
                    className={`hidden sm:inline-flex h-9 px-3 rounded-xl border text-xs font-extrabold items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSizePopoverOpen
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                        : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-velaza-900 dark:text-white'
                    }`}
                  >
                    <Maximize className="w-3.5 h-3.5 shrink-0" />
                    <span>Canvas Size</span>
                  </button>
                  {isSizePopoverOpen && (
                    <div className="fixed sm:absolute right-3 sm:right-0 top-14 sm:top-full sm:mt-2 w-[calc(100vw-24px)] max-w-[300px] sm:w-72 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-3.5 space-y-3 z-[340]">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black uppercase tracking-wider text-velaza-700 dark:text-neutral-200">
                          Canvas Size
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsSizePopoverOpen(false)}
                          className="p-1 rounded-lg text-velaza-400 hover:text-velaza-800 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-1 max-h-44 overflow-y-auto custom-scrollbar">
                        {PRINT_SIZE_OPTIONS.filter(p => p.value !== 'CUSTOM').map(p => (
                          <button
                            key={p.value}
                            type="button"
                            onClick={() => {
                              setPrintSize(p.value);
                              setIsSizePopoverOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                              printSize === p.value
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-800 dark:text-neutral-200 hover:bg-velaza-100 dark:hover:bg-neutral-800'
                            }`}
                          >
                            <span className="truncate">{p.label}</span>
                            {printSize === p.value && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
                        <span className="block text-[10px] font-black uppercase tracking-wider text-velaza-700 dark:text-emerald-400">
                          Custom Dimensions
                        </span>
                        <div className="grid grid-cols-3 gap-2 items-end">
                          <div>
                            <span className="block text-[9px] font-bold text-velaza-500 mb-1">Width</span>
                            <input
                              type="number"
                              min={1}
                              step="any"
                              value={customPaperWidth}
                              onChange={e => {
                                setCustomPaperWidth(Math.max(1, parseFloat(e.target.value) || 1));
                                setPrintSize('CUSTOM');
                              }}
                              className="w-full h-9 px-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-700 text-xs font-bold tabular-nums text-velaza-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <span className="block text-[9px] font-bold text-velaza-500 mb-1">Height</span>
                            <input
                              type="number"
                              min={1}
                              step="any"
                              value={customPaperHeight}
                              onChange={e => {
                                setCustomPaperHeight(Math.max(1, parseFloat(e.target.value) || 1));
                                setPrintSize('CUSTOM');
                              }}
                              className="w-full h-9 px-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-700 text-xs font-bold tabular-nums text-velaza-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <span className="block text-[9px] font-bold text-velaza-500 mb-1">Unit</span>
                            <CustomSelect
                              value={customPaperUnit}
                              onChange={val => {
                                setCustomPaperUnit(val as 'px' | 'in' | 'cm');
                                setPrintSize('CUSTOM');
                              }}
                              buttonClassName="!h-9 !py-0 !px-2.5"
                              options={[
                                { value: 'cm', label: 'cm' },
                                { value: 'in', label: 'in' },
                                { value: 'px', label: 'px' },
                              ]}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Desktop Update Active Template Button (Hidden on Mobile — inside 3-dot menu) */}
                <button
                  type="button"
                  onClick={handleUpdateActiveTemplate}
                  title={`Save current wording, frame & layout into "${selectedTemplate.name}"`}
                  className="hidden sm:inline-flex h-9 px-3 rounded-xl border border-velaza-300/70 dark:border-emerald-500/40 bg-velaza-50 dark:bg-emerald-950/50 hover:bg-velaza-100 dark:hover:bg-emerald-950 text-velaza-800 dark:text-emerald-300 text-xs font-extrabold items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Save className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">Update Template</span>
                </button>

                {/* Single Unified Share & Download Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileEditorMenuOpen(false);
                    setIsShareModalOpen(prev => !prev);
                    setTimeout(() => {
                      shareDrawerBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }, 40);
                  }}
                  title="Share & Download Certificate"
                  aria-label="Share & Download Certificate"
                  className={`h-9 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isShareModalOpen
                      ? 'bg-emerald-700 text-white'
                      : 'bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Share &amp; Download</span>
                </button>

                {/* Desktop Print Button (On mobile, also inside 3-dot menu & Download drawer) */}
                <button
                  type="button"
                  onClick={handleIssueAndPrintAll}
                  title="Issue & Print Certificate"
                  aria-label="Issue & Print Certificate"
                  className="hidden sm:inline-flex h-9 px-3 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-900 dark:text-white text-xs font-bold items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Printer className="w-4 h-4 shrink-0" />
                  <span className="hidden md:inline">Print</span>
                </button>

                {/* MOBILE ONLY (< 640px): Top-Right Three-Dot (⋮) Editor Menu */}
                <div className="relative sm:hidden" onClick={e => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSizePopoverOpen(false);
                      setIsMobileEditorMenuOpen(prev => !prev);
                    }}
                    title="Editor Options"
                    aria-label="Editor Options"
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                      isMobileEditorMenuOpen
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                        : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-slate-200'
                    }`}
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {isMobileEditorMenuOpen && (
                    <div className="fixed right-2.5 top-14 w-64 rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-2xl border border-velaza-200 dark:border-neutral-800 shadow-2xl p-3 space-y-2.5 z-[350] animate-fade-in">
                      {/* Page / Recipient Switcher */}
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-velaza-100 dark:border-neutral-800">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-velaza-500">
                          Page
                        </span>
                        <div className="inline-flex items-center gap-1 bg-velaza-50 dark:bg-neutral-800 rounded-lg px-1.5 py-0.5 border border-velaza-200 dark:border-neutral-700">
                          <button
                            type="button"
                            disabled={recipientsQueue.length <= 1}
                            onClick={() =>
                              handleSelectRecipientIndex(
                                (activeRecipientIndex - 1 + recipientsQueue.length) %
                                  recipientsQueue.length
                              )
                            }
                            className="p-1 rounded disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-extrabold tabular-nums text-velaza-900 dark:text-white px-1">
                            {activeRecipientIndex + 1}/{recipientsQueue.length}
                          </span>
                          <button
                            type="button"
                            disabled={recipientsQueue.length <= 1}
                            onClick={() =>
                              handleSelectRecipientIndex(
                                (activeRecipientIndex + 1) % recipientsQueue.length
                              )
                            }
                            className="p-1 rounded disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Zoom Controls */}
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-velaza-100 dark:border-neutral-800">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-velaza-500">
                          Zoom
                        </span>
                        <div className="inline-flex items-center gap-0.5 bg-velaza-50 dark:bg-neutral-800 rounded-lg p-0.5 border border-velaza-200 dark:border-neutral-700">
                          <button
                            type="button"
                            onClick={() => setCanvasZoom(z => Math.max(55, z - 10))}
                            className="p-1.5 rounded-md hover:bg-velaza-200/70 dark:hover:bg-neutral-700 cursor-pointer"
                          >
                            <ZoomOut className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCanvasZoom(100)}
                            className="px-2 text-xs font-extrabold tabular-nums text-velaza-900 dark:text-white cursor-pointer"
                          >
                            {canvasZoom}%
                          </button>
                          <button
                            type="button"
                            onClick={() => setCanvasZoom(z => Math.min(180, z + 10))}
                            className="p-1.5 rounded-md hover:bg-velaza-200/70 dark:hover:bg-neutral-700 cursor-pointer"
                          >
                            <ZoomIn className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Mobile Quick Menu Actions */}
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsMobileEditorMenuOpen(false);
                            setIsSizePopoverOpen(true);
                          }}
                          className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold text-velaza-900 dark:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center gap-2.5 cursor-pointer"
                        >
                          <Maximize className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
                          <span>Canvas Size</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleUpdateActiveTemplate();
                            setIsMobileEditorMenuOpen(false);
                          }}
                          className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold text-velaza-900 dark:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center gap-2.5 cursor-pointer"
                        >
                          <Save className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
                          <span>Save / Update Template</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileStudioTab('TEMPLATE');
                            setIsMobileSheetCollapsed(false);
                            setIsMobileEditorMenuOpen(false);
                          }}
                          className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold text-velaza-900 dark:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center gap-2.5 cursor-pointer"
                        >
                          <LayoutTemplate className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
                          <span>Templates</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsMobileEditorMenuOpen(false);
                            handleIssueAndPrintAll();
                          }}
                          className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold text-velaza-900 dark:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center gap-2.5 cursor-pointer"
                        >
                          <Printer className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
                          <span>Print Certificate</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsFullScreenPreviewOpen(false)}
                  title="Exit Editor"
                  aria-label="Exit Editor"
                  className="w-9 h-9 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-800 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Main Studio Body: Desktop (Left Rail + Panel | Center | Right Drawer) | Mobile (Center Canvas Top | Smooth Tool Sheet Middle | Canva Scrollable Bar Bottom) */}
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
              {/* DESKTOP LEFT VERTICAL ICON DOCK (>= 1024px) — Clean Unboxed Canva-Style Items */}
              <div className="hidden lg:flex lg:order-1 flex-col items-center py-3 px-1.5 gap-1 w-[82px] bg-white dark:bg-neutral-900 border-r border-velaza-200 dark:border-neutral-800 shrink-0 z-20 overflow-y-auto no-scrollbar">
                {(
                  [
                    { id: 'TEMPLATE', label: 'Templates', icon: LayoutTemplate },
                    { id: 'RECIPIENT', label: 'Recipient', icon: Users },
                    { id: 'TEXT_STYLE', label: 'Text', icon: Type },
                    { id: 'WORDING', label: 'Wording', icon: BookOpen },
                    { id: 'BRANDING', label: 'Logo & Sig', icon: Award },
                    { id: 'BACKGROUND', label: 'BG', icon: ImageIcon },
                    { id: 'CANVA', label: 'Canva', icon: Sparkles },
                    { id: 'SETTINGS', label: 'Settings', icon: Settings },
                  ] as const
                ).map(tab => {
                  const Icon = tab.icon;
                  const active =
                    mobileStudioTab === tab.id && !isMobileSheetCollapsed;
                  return (
                    <button
                      key={`desk-dock-${tab.id}`}
                      type="button"
                      onClick={() => {
                        if (
                          mobileStudioTab === tab.id &&
                          !isMobileSheetCollapsed
                        ) {
                          setIsMobileSheetCollapsed(true);
                        } else {
                          setMobileStudioTab(tab.id);
                          setIsMobileSheetCollapsed(false);
                        }
                      }}
                      className={`w-full py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'text-velaza-900 dark:text-emerald-400 bg-velaza-100/80 dark:bg-emerald-950/40'
                          : 'text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800/60'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span className="truncate max-w-full leading-none">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* UNIFIED COMPLETE TOOL PANEL (Desktop Left Column >= 1024px | Mobile Smooth Bottom Sheet < 1024px — 100% Parity, NEVER Covers Top Canvas) */}
              <div
                onClick={e => e.stopPropagation()}
                className={`order-2 lg:order-2 flex flex-col bg-white dark:bg-neutral-900 border-t lg:border-t-0 lg:border-r border-velaza-200 dark:border-neutral-800 overflow-y-auto custom-scrollbar shrink-0 z-10 transition-all duration-200 ease-out ${
                  isMobileSheetCollapsed
                    ? 'max-h-0 opacity-0 py-0 px-3.5 border-t-0 overflow-hidden pointer-events-none lg:hidden'
                    : 'max-h-[40dvh] lg:max-h-none opacity-100 w-full lg:w-80 xl:w-96 px-3.5 py-2.5 lg:p-4 space-y-2.5 lg:space-y-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] lg:shadow-lg'
                }`}
              >
                <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-2 shrink-0">
                  <span className="text-xs font-black uppercase tracking-wider text-velaza-700 dark:text-emerald-400">
                    {mobileStudioTab === 'TEMPLATE'
                      ? 'Templates & Frame'
                      : mobileStudioTab === 'RECIPIENT'
                        ? 'Recipients & Signatories'
                        : mobileStudioTab === 'TEXT_STYLE'
                          ? 'Typography'
                          : mobileStudioTab === 'WORDING'
                            ? 'Wording & 66-Book Bible'
                            : mobileStudioTab === 'BRANDING'
                              ? 'Logo & Signatures'
                              : mobileStudioTab === 'BACKGROUND'
                                ? 'Background & PDF Artwork'
                                : mobileStudioTab === 'CANVA'
                                  ? 'Canva Import & Layout'
                                  : 'Editor Settings & Fonts'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsMobileSheetCollapsed(true)}
                    title="Hide Panel"
                    className="p-1 rounded-lg text-velaza-400 hover:text-velaza-800 dark:hover:text-white cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4 lg:hidden" />
                    <ChevronLeft className="w-4 h-4 hidden lg:block" />
                  </button>
                </div>

                  {/* TAB 1: TEMPLATES (Canva 2x2 Visual Thumbnail Cards + Fixed Single Plus Icon) */}
                  {mobileStudioTab === 'TEMPLATE' && (
                    <div className="space-y-3.5">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-[10px] font-bold uppercase text-velaza-500">
                            Templates ({templates.length})
                          </label>
                          <button
                            type="button"
                            onClick={() => openFullScreenTemplateCreator()}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>New Template</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          {templates.map(t => {
                            const preset =
                              BORDER_DESIGN_PRESETS.find(
                                b => b.id === t.borderPresetId
                              ) || BORDER_DESIGN_PRESETS[0];
                            const bgUrl = t.canvaBackgroundDataUrl || t.backgroundDataUrl;
                            const isSel = selectedTemplateId === t.id;
                            return (
                              <div
                                key={t.id}
                                className={`group rounded-xl border overflow-hidden transition-all ${
                                  isSel
                                    ? 'border-emerald-600 ring-2 ring-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20'
                                    : 'border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950 hover:border-velaza-300 dark:hover:border-neutral-700'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setSelectedTemplateId(t.id)}
                                  className="w-full p-2 text-left cursor-pointer block"
                                >
                                  <div
                                    className="w-full aspect-[1.41/1] rounded-lg p-1.5 flex flex-col items-center justify-between text-center relative overflow-hidden"
                                    style={{
                                      backgroundImage: bgUrl
                                        ? `url('${bgUrl}')`
                                        : preset.bgGradient,
                                      backgroundSize: 'cover',
                                      backgroundPosition: 'center',
                                      border: bgUrl
                                        ? '1px solid rgba(0,0,0,0.08)'
                                        : `2px solid ${preset.accent}`,
                                    }}
                                  >
                                    {/* Accurate Miniature Double Ornamental Frame & Corner Flourishes */}
                                    {!bgUrl && (
                                      <div
                                        className="absolute inset-1 rounded-[4px] pointer-events-none"
                                        style={{
                                          border: `1px solid ${preset.cornerColor || preset.accent}`,
                                          opacity: 0.65,
                                        }}
                                      />
                                    )}
                                    <div className="relative z-10 w-full flex flex-col items-center pt-1 px-1">
                                      <span
                                        className="w-2.5 h-2.5 rounded-full mb-0.5 flex items-center justify-center"
                                        style={{ backgroundColor: preset.accent }}
                                      >
                                        <span className="w-1 h-1 rounded-full bg-white/90" />
                                      </span>
                                      <span
                                        className="text-[5.5px] font-black uppercase tracking-[0.14em] truncate max-w-full"
                                        style={{ color: preset.accent }}
                                      >
                                        {t.headerSubtitle || t.subtitleText || 'CERTIFICATE'}
                                      </span>
                                      <span className="text-[4.5px] text-velaza-600 truncate max-w-[90%] mt-0.5">
                                        {t.introLine || 'This certifies that'}
                                      </span>
                                    </div>
                                    <div className="relative z-10 w-full flex flex-col items-center px-1.5">
                                      <span className="text-[8.5px] font-serif font-bold italic text-velaza-950 truncate max-w-full leading-none">
                                        {currentRecipient.name}
                                      </span>
                                      <span
                                        className="w-10 h-[1px] my-0.5 opacity-60"
                                        style={{ backgroundColor: preset.accent }}
                                      />
                                      <span className="w-14 h-[2px] rounded-full bg-velaza-900/20" />
                                      <span className="w-11 h-[2px] rounded-full bg-velaza-900/15 mt-0.5" />
                                    </div>
                                    <div className="relative z-10 w-full flex items-center justify-between px-2 pb-0.5 opacity-70">
                                      <span className="w-5 h-[1px] bg-velaza-700" />
                                      <span
                                        className="w-2 h-2 rounded-full border"
                                        style={{ borderColor: preset.accent }}
                                      />
                                      <span className="w-5 h-[1px] bg-velaza-700" />
                                    </div>
                                    {isSel && (
                                      <span className="absolute top-1 right-1 z-20 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow">
                                        <Check className="w-2.5 h-2.5" />
                                      </span>
                                    )}
                                  </div>
                                </button>
                                <div className="px-2 pb-2 flex items-center justify-between gap-1">
                                  <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-velaza-900 dark:text-white truncate">
                                      {t.name}
                                    </p>
                                    <p className="text-[9px] text-velaza-500 dark:text-neutral-400 tabular-nums truncate">
                                      {printSize === 'CUSTOM'
                                        ? `${customPaperWidth} × ${customPaperHeight} ${customPaperUnit}`
                                        : '29.7 × 21 cm'}
                                    </p>
                                  </div>
                                  <ActionMenu
                                    items={[
                                      {
                                        label: 'Edit Template',
                                        icon: <Edit3 className="w-3.5 h-3.5" />,
                                        onClick: () =>
                                          openFullScreenTemplateCreator(t),
                                      },
                                      {
                                        label: 'Duplicate Template',
                                        icon: <Copy className="w-3.5 h-3.5" />,
                                        onClick: () => {
                                          const copy: ExtendedCertificateTemplate = {
                                            ...t,
                                            id: `tpl_copy_${Date.now()}`,
                                            name: `${t.name} (Copy)`,
                                            isBuiltIn: false,
                                          };
                                          saveTemplates([copy, ...templates]);
                                          setSelectedTemplateId(copy.id);
                                          showToast(
                                            `Duplicated template "${t.name}"`
                                          );
                                        },
                                      },
                                      ...(templates.length > 1
                                        ? [
                                            {
                                              label: 'Delete Template',
                                              icon: (
                                                <Trash2 className="w-3.5 h-3.5" />
                                              ),
                                              variant: 'danger' as const,
                                              onClick: () =>
                                                handleDeleteTemplate(t.id),
                                            },
                                          ]
                                        : []),
                                    ]}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1.5">
                          Ornamental Frame &amp; Border
                        </label>
                        <CustomSelect
                          value={borderDesignId}
                          onChange={setBorderDesignId}
                          options={BORDER_DESIGN_PRESETS.map(b => ({
                            value: b.id,
                            label: b.label,
                          }))}
                        />
                      </div>
                    </div>
                  )}

                  {/* TAB 2: RECIPIENT (Compact Search + Icon Filter + Light-Green Queue + Member-Linked Signatures) */}
                  {mobileStudioTab === 'RECIPIENT' && (
                    <div className="space-y-3.5">
                      {/* Compact Search + Adjacent Filter Icon Button */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold uppercase text-velaza-500">
                            Find Recipients ({filteredDirectoryMembers.length})
                          </label>
                          <button
                            type="button"
                            onClick={() => setIsAddingCustomPerson(p => !p)}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" />
                            <span>Custom Name</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 relative">
                          <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={memberMultiSearch}
                              onFocus={() => setIsMemberMultiDropdownOpen(true)}
                              onChange={e => {
                                setMemberMultiSearch(e.target.value);
                                setIsMemberMultiDropdownOpen(true);
                              }}
                              placeholder="Search name..."
                              className="w-full pl-8 pr-2.5 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setIsRecipientFilterOpen(prev => !prev);
                            }}
                            title={`Filter: ${recipientGroupFilter === 'ALL' ? 'All Members' : recipientGroupFilter}`}
                            aria-label="Filter Recipients"
                            className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              recipientGroupFilter !== 'ALL' || isRecipientFilterOpen
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100'
                            }`}
                          >
                            <FilterIcon className="w-3.5 h-3.5" />
                          </button>

                          {isRecipientFilterOpen && (
                            <div
                              onClick={e => e.stopPropagation()}
                              className="absolute right-0 top-full mt-1.5 w-60 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-2 z-[340] max-h-60 overflow-y-auto custom-scrollbar space-y-1"
                            >
                              <span className="block px-2 py-1 text-[10px] font-black uppercase tracking-wider text-velaza-500">
                                Filter Audience
                              </span>
                              {[
                                { value: 'ALL', label: 'All Church Members' },
                                { value: 'ALL_SUNDAY_SCHOOL', label: 'All Sunday School Classes' },
                                ...availableMemberGroups.map(g => ({ value: g, label: g })),
                              ].map(opt => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => {
                                    setRecipientGroupFilter(opt.value);
                                    setIsRecipientFilterOpen(false);
                                    setIsMemberMultiDropdownOpen(true);
                                  }}
                                  className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold flex items-center justify-between cursor-pointer ${
                                    recipientGroupFilter === opt.value
                                      ? 'bg-emerald-600 text-white'
                                      : 'hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                                  }`}
                                >
                                  <span className="truncate">{opt.label}</span>
                                  {recipientGroupFilter === opt.value && (
                                    <Check className="w-3 h-3 shrink-0" />
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {recipientGroupFilter !== 'ALL' && (
                          <div className="flex items-center justify-between text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            <span className="truncate">
                              Active Filter:{' '}
                              {recipientGroupFilter === 'ALL_SUNDAY_SCHOOL'
                                ? 'All Sunday School'
                                : recipientGroupFilter}
                            </span>
                            <button
                              type="button"
                              onClick={() => setRecipientGroupFilter('ALL')}
                              className="underline cursor-pointer shrink-0"
                            >
                              Clear Filter
                            </button>
                          </div>
                        )}

                        {isMemberMultiDropdownOpen && (
                          <div className="p-2 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-950 space-y-1.5">
                            <div className="flex items-center justify-between px-1">
                              <span className="text-[10px] font-bold text-velaza-500">
                                Click to toggle selection
                              </span>
                              <div className="flex items-center gap-2">
                                {recipientsQueue.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRecipientsQueue([recipientsQueue[0]]);
                                      setActiveRecipientIndex(0);
                                    }}
                                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                                  >
                                    Deselect All
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setIsMemberMultiDropdownOpen(false)}
                                  className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                                >
                                  Done
                                </button>
                              </div>
                            </div>
                            <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-1">
                              {filteredDirectoryMembers.map(m => {
                                const isSelected = recipientsQueue.some(
                                  r => r.memberId === m.id
                                );
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() =>
                                      handleToggleMemberInRecipients(m.id)
                                    }
                                    className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-emerald-600 text-white'
                                        : 'hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                                    }`}
                                  >
                                    <span className="truncate">
                                      {m.name}
                                      {m.envelopeNumber
                                        ? ` (#${m.envelopeNumber})`
                                        : ''}
                                    </span>
                                    <span
                                      className={`w-4 h-4 rounded flex items-center justify-center border text-[10px] shrink-0 ${
                                        isSelected
                                          ? 'bg-white text-emerald-700 border-white'
                                          : 'border-velaza-300 dark:border-neutral-700'
                                      }`}
                                    >
                                      {isSelected ? '✓' : ''}
                                    </span>
                                  </button>
                                );
                              })}
                              {filteredDirectoryMembers.length === 0 && (
                                <p className="text-[11px] text-velaza-500 text-center py-3">
                                  No matching church members found.
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {isAddingCustomPerson && (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={customNewPersonName}
                              onChange={e =>
                                setCustomNewPersonName(e.target.value)
                              }
                              placeholder="Non-member recipient name..."
                              className="flex-1 px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={handleAddCustomNonMember}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                            >
                              Add
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Light-Green Selected Recipients Queue Card with Inline "Are you sure?" Clear All */}
                      <div className="p-3 rounded-xl bg-emerald-50/75 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/60 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                            Selected Recipients ({recipientsQueue.length})
                          </span>
                          {recipientsQueue.length > 1 && (
                            confirmClearRecipientsQueue ? (
                              <div className="inline-flex items-center gap-1.5">
                                <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300">
                                  Are you sure?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRecipientsQueue([recipientsQueue[0]]);
                                    setActiveRecipientIndex(0);
                                    setConfirmClearRecipientsQueue(false);
                                    showToast('Cleared extra recipients');
                                  }}
                                  className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Yes, Clear
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmClearRecipientsQueue(false)}
                                  className="px-1.5 py-0.5 rounded-md bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-700 dark:text-neutral-200 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmClearRecipientsQueue(true)}
                                className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                              >
                                Clear All
                              </button>
                            )
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {recipientsQueue.map((rec, idx) => (
                            <div
                              key={rec.id}
                              className={`group inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg text-[11px] font-bold border transition-colors ${
                                idx === activeRecipientIndex
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-white dark:bg-neutral-900 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800/60'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectRecipientIndex(idx)}
                                className="truncate max-w-[125px] cursor-pointer"
                              >
                                {idx + 1}. {rec.name}
                              </button>
                              {recipientsQueue.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveRecipientFromQueue(idx)
                                  }
                                  className="p-0.5 rounded opacity-60 group-hover:opacity-100 hover:bg-black/15 cursor-pointer"
                                  title="Remove recipient"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                          Active Recipient Full Name
                        </label>
                        <input
                          type="text"
                          value={currentRecipient.name}
                          onChange={e =>
                            updateCurrentRecipient({ name: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                        />
                      </div>

                      {showCertNumberField && (
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                            Certificate Number
                          </label>
                          <input
                            type="text"
                            value={currentRecipient.certificateNumber}
                            onChange={e =>
                              updateCurrentRecipient({
                                certificateNumber: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-mono font-bold text-velaza-900 dark:text-white"
                          />
                        </div>
                      )}

                      {/* Primary Signature (Member-Linked + Auto-Matched Signature + Collapsible Role Presets) */}
                      <div className="p-3 rounded-xl bg-velaza-50/80 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-black uppercase tracking-wider text-velaza-700 dark:text-neutral-200">
                            Primary Signature
                          </label>
                          <button
                            type="button"
                            onClick={() => setIsPrimaryMemberPickerOpen(p => !p)}
                            className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            {isPrimaryMemberPickerOpen ? 'Hide Members' : 'Pick Member'}
                          </button>
                        </div>

                        {isPrimaryMemberPickerOpen && (
                          <div className="p-2 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 space-y-1.5">
                            <input
                              type="text"
                              value={primarySigMemberSearch}
                              onChange={e => setPrimarySigMemberSearch(e.target.value)}
                              placeholder="Search member for primary signature..."
                              className="w-full px-2 py-1 rounded-md bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs"
                            />
                            <div className="max-h-28 overflow-y-auto custom-scrollbar space-y-1">
                              {members
                                .filter(
                                  m =>
                                    !m.isArchived &&
                                    m.name
                                      .toLowerCase()
                                      .includes(primarySigMemberSearch.toLowerCase())
                                )
                                .slice(0, 20)
                                .map(m => {
                                  const matchedSig = (branding.memberSignatures || []).find(
                                    s => s.memberId === m.id
                                  );
                                  const { primaryTitle } = getMemberResolvedTitles(m, settings);
                                  const autoTitle =
                                    matchedSig?.role ||
                                    primaryTitle ||
                                    branding.pastorTitle;
                                  return (
                                    <button
                                      key={`psig-${m.id}`}
                                      type="button"
                                      onClick={() => {
                                        setOfficiatingPastor(m.name);
                                        saveBranding({
                                          ...branding,
                                          pastorName: m.name,
                                          pastorTitle: autoTitle,
                                          primarySignatoryMemberId: m.id,
                                          ...(matchedSig
                                            ? {
                                                signatureDataUrl:
                                                  matchedSig.imageDataUrl,
                                              }
                                            : {}),
                                        });
                                        setIsPrimaryMemberPickerOpen(false);
                                        showToast(
                                          matchedSig
                                            ? `Linked ${m.name} & auto-loaded saved signature`
                                            : `Selected ${m.name} as Primary Signature`
                                        );
                                      }}
                                      className="w-full px-2 py-1 rounded text-left text-xs font-bold hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center justify-between gap-2 cursor-pointer"
                                    >
                                      <span className="truncate">
                                        {m.name}
                                        {primaryTitle ? (
                                          <span className="font-normal text-velaza-500 dark:text-neutral-400">
                                            {' '}
                                            · {primaryTitle}
                                          </span>
                                        ) : null}
                                      </span>
                                      {matchedSig && (
                                        <span className="text-[9px] font-extrabold text-emerald-700 dark:text-emerald-400 shrink-0">
                                          Sig Ready
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                            </div>
                          </div>
                        )}

                        <input
                          type="text"
                          value={officiatingPastor}
                          onChange={e => setOfficiatingPastor(e.target.value)}
                          placeholder="Signatory name (e.g., Rev. Dr. Samuel Thomas)"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                        />

                        <input
                          type="text"
                          value={branding.pastorTitle}
                          onChange={e =>
                            saveBranding({
                              ...branding,
                              pastorTitle: e.target.value,
                            })
                          }
                          placeholder="Role / Title (e.g., Senior Pastor)"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-800 dark:text-neutral-200"
                        />

                        {/* Collapsible Role Presets Accordion */}
                        <div className="border-t border-velaza-200/70 dark:border-neutral-800 pt-1.5">
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setShowPrimaryRolePresets(v => !v)}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                            >
                              {showPrimaryRolePresets ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                              <span>Role Presets ({signatoryRoles.length})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowPrimaryRolePresets(true);
                                setIsAddingRolePreset(p => !p);
                              }}
                              className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              + Add Role
                            </button>
                          </div>

                          {showPrimaryRolePresets && (
                            <div className="mt-1.5 space-y-1.5">
                              {isAddingRolePreset && (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={newRoleInput}
                                    onChange={e => setNewRoleInput(e.target.value)}
                                    placeholder="New role title..."
                                    className="flex-1 px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const clean = newRoleInput.trim();
                                      if (!clean) return;
                                      if (!signatoryRoles.includes(clean)) {
                                        saveSignatoryRoles([clean, ...signatoryRoles]);
                                      }
                                      saveBranding({ ...branding, pastorTitle: clean });
                                      setNewRoleInput('');
                                      setIsAddingRolePreset(false);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                                  >
                                    Save
                                  </button>
                                </div>
                              )}
                              <div className="max-h-28 overflow-y-auto custom-scrollbar space-y-1">
                                {signatoryRoles.map(role => (
                                  <div
                                    key={role}
                                    className={`px-2 py-1 rounded-lg border flex items-center justify-between gap-1 text-[11px] font-bold ${
                                      branding.pastorTitle === role
                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                        : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300'
                                    }`}
                                  >
                                    {editingRoleTarget === role ? (
                                      <div className="flex items-center gap-1 flex-1">
                                        <input
                                          type="text"
                                          value={editingRoleValue}
                                          onChange={e => setEditingRoleValue(e.target.value)}
                                          className="flex-1 px-1.5 py-0.5 rounded bg-velaza-50 dark:bg-neutral-950 text-velaza-900 dark:text-white text-xs"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const clean = editingRoleValue.trim();
                                            if (clean) {
                                              saveSignatoryRoles(
                                                signatoryRoles.map(r => (r === role ? clean : r))
                                              );
                                              if (branding.pastorTitle === role) {
                                                saveBranding({ ...branding, pastorTitle: clean });
                                              }
                                            }
                                            setEditingRoleTarget(null);
                                          }}
                                          className="px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[10px] cursor-pointer"
                                        >
                                          Save
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            saveBranding({ ...branding, pastorTitle: role })
                                          }
                                          className="flex-1 text-left truncate cursor-pointer"
                                        >
                                          {role}
                                        </button>
                                        <ActionMenu
                                          items={[
                                            {
                                              label: 'Apply to Primary',
                                              icon: <Check className="w-3.5 h-3.5" />,
                                              onClick: () =>
                                                saveBranding({ ...branding, pastorTitle: role }),
                                            },
                                            {
                                              label: 'Apply to Secondary',
                                              icon: <Users className="w-3.5 h-3.5" />,
                                              onClick: () => {
                                                setShowSecondSignature(true);
                                                setSecondSignatoryTitle(role);
                                                saveBranding({
                                                  ...branding,
                                                  secondSignatoryTitle: role,
                                                });
                                              },
                                            },
                                            {
                                              label: 'Edit Role',
                                              icon: <Edit3 className="w-3.5 h-3.5" />,
                                              onClick: () => {
                                                setEditingRoleTarget(role);
                                                setEditingRoleValue(role);
                                              },
                                            },
                                            {
                                              label: 'Delete Role',
                                              icon: <Trash2 className="w-3.5 h-3.5" />,
                                              variant: 'danger',
                                              onClick: () =>
                                                saveSignatoryRoles(
                                                  signatoryRoles.filter(r => r !== role)
                                                ),
                                            },
                                          ]}
                                        />
                                      </>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-velaza-200/70 dark:border-neutral-800">
                          <label className="px-2.5 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                            <Upload className="w-3 h-3" />
                            <span>Upload Signature</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={e => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                convertSignatureToTransparentPng(file, transparentUrl => {
                                  saveBranding({
                                    ...branding,
                                    signatureDataUrl: transparentUrl,
                                  });
                                  showToast('Primary signature uploaded!');
                                });
                              }}
                              className="hidden"
                            />
                          </label>
                          {branding.signatureDataUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                saveBranding({ ...branding, signatureDataUrl: '' })
                              }
                              className="text-[11px] font-bold text-rose-600 cursor-pointer"
                            >
                              Clear Sig
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Secondary Signature (Member-Linked + Auto-Matched Signature + Role Presets) */}
                      <div className="p-3 rounded-xl bg-velaza-50/80 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setShowSecondSignature(prev => !prev)}
                            className="flex items-center gap-2 text-xs font-bold text-velaza-800 dark:text-neutral-200 cursor-pointer"
                          >
                            <span>Secondary Signature</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                showSecondSignature
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-velaza-200 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-400'
                              }`}
                            >
                              {showSecondSignature ? 'Shown' : 'Hidden'}
                            </span>
                          </button>
                          {showSecondSignature && (
                            <button
                              type="button"
                              onClick={() => setIsSecondMemberPickerOpen(p => !p)}
                              className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              {isSecondMemberPickerOpen ? 'Hide Members' : 'Pick Member'}
                            </button>
                          )}
                        </div>
                        {showSecondSignature && (
                          <div className="space-y-2 pt-1">
                            {isSecondMemberPickerOpen && (
                              <div className="p-2 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 space-y-1.5">
                                <input
                                  type="text"
                                  value={secondSigMemberSearch}
                                  onChange={e => setSecondSigMemberSearch(e.target.value)}
                                  placeholder="Search member for secondary signature..."
                                  className="w-full px-2 py-1 rounded-md bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs"
                                />
                                <div className="max-h-28 overflow-y-auto custom-scrollbar space-y-1">
                                  {members
                                    .filter(
                                      m =>
                                        !m.isArchived &&
                                        m.name
                                          .toLowerCase()
                                          .includes(secondSigMemberSearch.toLowerCase())
                                    )
                                    .slice(0, 20)
                                    .map(m => {
                                      const matchedSig = (branding.memberSignatures || []).find(
                                        s => s.memberId === m.id
                                      );
                                      return (
                                        <button
                                          key={`ssig-${m.id}`}
                                          type="button"
                                          onClick={() => {
                                            setSecondSignatoryName(m.name);
                                            if (matchedSig?.role) {
                                              setSecondSignatoryTitle(matchedSig.role);
                                            }
                                            saveBranding({
                                              ...branding,
                                              secondSignatoryName: m.name,
                                              secondSignatoryMemberId: m.id,
                                              ...(matchedSig
                                                ? {
                                                    secondSignatureDataUrl: matchedSig.imageDataUrl,
                                                    secondSignatoryTitle:
                                                      matchedSig.role || secondSignatoryTitle,
                                                  }
                                                : {}),
                                            });
                                            setIsSecondMemberPickerOpen(false);
                                            showToast(
                                              matchedSig
                                                ? `Linked ${m.name} & loaded saved signature`
                                                : `Selected ${m.name} as Secondary Signature`
                                            );
                                          }}
                                          className="w-full px-2 py-1 rounded text-left text-xs font-bold hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                                        >
                                          <span className="truncate">{m.name}</span>
                                          {matchedSig && (
                                            <span className="text-[9px] font-extrabold text-emerald-700 dark:text-emerald-400 shrink-0">
                                              Sig Ready
                                            </span>
                                          )}
                                        </button>
                                      );
                                    })}
                                </div>
                              </div>
                            )}

                            <input
                              type="text"
                              value={secondSignatoryName}
                              onChange={e => setSecondSignatoryName(e.target.value)}
                              placeholder="Secondary signatory name..."
                              className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                            />
                            <input
                              type="text"
                              value={secondSignatoryTitle}
                              onChange={e => setSecondSignatoryTitle(e.target.value)}
                              placeholder="Secondary role / title..."
                              className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-700 dark:text-neutral-300"
                            />
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() => setShowSecondRolePresets(v => !v)}
                                className="inline-flex items-center gap-1 text-[10px] font-bold text-velaza-600 dark:text-neutral-400 cursor-pointer"
                              >
                                {showSecondRolePresets ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                                <span>Role Presets</span>
                              </button>
                              <label className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer">
                                Upload 2nd Sig
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={e => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    convertSignatureToTransparentPng(file, url => {
                                      saveBranding({
                                        ...branding,
                                        secondSignatureDataUrl: url,
                                      });
                                      showToast('Secondary signature uploaded!');
                                    });
                                  }}
                                  className="hidden"
                                />
                              </label>
                            </div>
                            {showSecondRolePresets && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {signatoryRoles.map(role => (
                                  <button
                                    key={`sec-role-${role}`}
                                    type="button"
                                    onClick={() => {
                                      setSecondSignatoryTitle(role);
                                      saveBranding({
                                        ...branding,
                                        secondSignatoryTitle: role,
                                      });
                                    }}
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                                      secondSignatoryTitle === role
                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                        : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300'
                                    }`}
                                  >
                                    {role}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        {showDobField && (
                          <CustomDatePicker
                            label="Date of Birth"
                            value={dob}
                            onChange={val => {
                              setDob(val);
                              updateCurrentRecipient({ dob: val });
                            }}
                          />
                        )}
                        {showBaptismDateField && (
                          <CustomDatePicker
                            label="Baptism Date"
                            value={baptismDate}
                            onChange={val => {
                              setBaptismDate(val);
                              updateCurrentRecipient({ baptismDate: val });
                            }}
                          />
                        )}
                        {showEventDateField && (
                          <CustomDatePicker
                            label="Event Date"
                            value={eventDate}
                            onChange={setEventDate}
                          />
                        )}
                        <CustomDatePicker
                          label="Issued Date"
                          value={issuedDate}
                          onChange={setIssuedDate}
                        />
                      </div>
                      {showParentsField && (
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                            Parents / Family Names
                          </label>
                          <input
                            type="text"
                            value={parentsNames}
                            onChange={e => {
                              setParentsNames(e.target.value);
                              updateCurrentRecipient({
                                parentsNames: e.target.value,
                              });
                            }}
                            placeholder="Optional parent names..."
                            className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: TYPOGRAPHY & ELEMENT STYLING */}
                  {mobileStudioTab === 'TEXT_STYLE' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-velaza-600 dark:text-slate-300">
                          Click canvas element · Ctrl+Click resets
                        </span>
                        <button
                          type="button"
                          onClick={resetCanvasLayout}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[11px] font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset All</span>
                        </button>
                      </div>

                      <div className="divide-y divide-velaza-100 dark:divide-neutral-800 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-950/50 px-3">
                        <div className="py-2.5 grid grid-cols-12 items-center gap-2">
                          <label className="col-span-4 text-[11px] font-bold text-velaza-700 dark:text-neutral-300">
                            Font
                          </label>
                          <div className="col-span-8">
                            <CustomSelect
                              value={
                                blockStyles[activeBlockId]?.fontFamily ||
                                DEFAULT_BLOCK_STYLES[activeBlockId].fontFamily ||
                                allFontOptions[0].value
                              }
                              onChange={val =>
                                updateSelectedBlockStyle({ fontFamily: val })
                              }
                              options={allFontOptions}
                            />
                          </div>
                        </div>

                        <div className="py-2.5 grid grid-cols-12 items-center gap-2">
                          <label className="col-span-4 text-[11px] font-bold text-velaza-700 dark:text-neutral-300">
                            Size
                          </label>
                          <div className="col-span-8">
                            <CustomSelect
                              value={String(
                                blockStyles[activeBlockId]?.fontSize ||
                                  DEFAULT_BLOCK_STYLES[activeBlockId].fontSize
                              )}
                              onChange={val =>
                                updateSelectedBlockStyle({
                                  fontSize: parseInt(val, 10) || 16,
                                })
                              }
                              options={FONT_SIZE_OPTIONS}
                            />
                          </div>
                        </div>

                        <div className="py-2.5 grid grid-cols-12 items-center gap-2">
                          <label className="col-span-4 text-[11px] font-bold text-velaza-700 dark:text-neutral-300">
                            Color
                          </label>
                          <div className="col-span-8">
                            <CustomSelect
                              value={getEffectiveBlockColor(activeBlockId)}
                              onChange={val =>
                                updateSelectedBlockStyle({ color: val })
                              }
                              options={TEXT_COLOR_OPTIONS}
                            />
                          </div>
                        </div>

                        {/* Letter Spacing Left-Label / Right-Control Black Slider */}
                        <div className="py-2.5 grid grid-cols-12 items-center gap-2">
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['letterSpacing'], 'letter spacing');
                              }
                            }}
                            title="Ctrl+Click to reset"
                            className="col-span-4 text-left text-[11px] font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                          >
                            Letter Spacing
                          </button>
                          <div className="col-span-8 flex items-center gap-2">
                            <input
                              type="range"
                              min={-2}
                              max={16}
                              step={0.5}
                              value={blockStyles[activeBlockId]?.letterSpacing ?? 0}
                              onChange={e =>
                                updateSelectedBlockStyle(
                                  { letterSpacing: parseFloat(e.target.value) },
                                  true
                                )
                              }
                              className="flex-1 accent-neutral-950 dark:accent-white cursor-pointer h-1.5 rounded-full bg-velaza-200 dark:bg-neutral-700"
                            />
                            <span className="w-10 text-right text-[11px] font-mono font-bold text-velaza-900 dark:text-white tabular-nums shrink-0">
                              {(blockStyles[activeBlockId]?.letterSpacing ?? 0).toFixed(1)}
                            </span>
                          </div>
                        </div>

                        {/* Line Height Left-Label / Right-Control Black Slider */}
                        <div className="py-2.5 grid grid-cols-12 items-center gap-2">
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['lineHeight'], 'line height');
                              }
                            }}
                            title="Ctrl+Click to reset"
                            className="col-span-4 text-left text-[11px] font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                          >
                            Line Spacing
                          </button>
                          <div className="col-span-8 flex items-center gap-2">
                            <input
                              type="range"
                              min={0.8}
                              max={2.6}
                              step={0.05}
                              value={blockStyles[activeBlockId]?.lineHeight ?? 1.4}
                              onChange={e =>
                                updateSelectedBlockStyle(
                                  { lineHeight: parseFloat(e.target.value) },
                                  true
                                )
                              }
                              className="flex-1 accent-neutral-950 dark:accent-white cursor-pointer h-1.5 rounded-full bg-velaza-200 dark:bg-neutral-700"
                            />
                            <span className="w-10 text-right text-[11px] font-mono font-bold text-velaza-900 dark:text-white tabular-nums shrink-0">
                              {(blockStyles[activeBlockId]?.lineHeight ?? 1.4).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        {/* Opacity Left-Label / Right-Control Black Slider */}
                        <div className="py-2.5 grid grid-cols-12 items-center gap-2">
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['opacity'], 'opacity');
                              }
                            }}
                            title="Ctrl+Click to reset"
                            className="col-span-4 text-left text-[11px] font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                          >
                            Opacity
                          </button>
                          <div className="col-span-8 flex items-center gap-2">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={1}
                              value={blockStyles[activeBlockId]?.opacity ?? 100}
                              onChange={e =>
                                updateSelectedBlockStyle(
                                  { opacity: parseInt(e.target.value, 10) },
                                  true
                                )
                              }
                              className="flex-1 accent-neutral-950 dark:accent-white cursor-pointer h-1.5 rounded-full bg-velaza-200 dark:bg-neutral-700"
                            />
                            <span className="w-10 text-right text-[11px] font-mono font-bold text-velaza-900 dark:text-white tabular-nums shrink-0">
                              {blockStyles[activeBlockId]?.opacity ?? 100}%
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                        Upload custom fonts in the{' '}
                        <button
                          type="button"
                          onClick={() => setMobileStudioTab('SETTINGS')}
                          className="font-bold text-emerald-700 dark:text-emerald-400 underline cursor-pointer"
                        >
                          Settings
                        </button>{' '}
                        tab.
                      </p>
                    </div>
                  )}

                  {/* TAB 4: WORDING & 66-BOOK OT/NT BIBLE PICKER */}
                  {mobileStudioTab === 'WORDING' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                            Header Subtitle
                          </label>
                          <input
                            type="text"
                            value={headerSubtitleText}
                            onChange={e =>
                              setHeaderSubtitleText(e.target.value)
                            }
                            className="w-full px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                            Introductory Line
                          </label>
                          <input
                            type="text"
                            value={certifiesIntroLine}
                            onChange={e =>
                              setCertifiesIntroLine(e.target.value)
                            }
                            className="w-full px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold uppercase text-velaza-500">
                            Certificate Wording
                          </label>
                          <VariableInsertDropdown
                            onInsert={(token: string) =>
                              setCustomBodyOverride(prev => `${prev} ${token}`)
                            }
                            builtInVariables={[
                              { label: 'Member Name', token: '{{memberName}}' },
                              { label: 'Date of Birth', token: '{{dob}}' },
                              { label: 'Baptism Date', token: '{{baptismDate}}' },
                              { label: 'Event Date', token: '{{eventDate}}' },
                              { label: 'Issued Date', token: '{{issuedDate}}' },
                              { label: 'Parents Names', token: '{{parentsNames}}' },
                              { label: 'Church Name', token: '{{churchName}}' },
                            ]}
                          />
                        </div>
                        <textarea
                          rows={3}
                          value={customBodyOverride}
                          onChange={e => setCustomBodyOverride(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="block text-[10px] font-bold uppercase text-velaza-500">
                            Scripture ({effectiveBibleLanguage} · {effectiveBibleVersion})
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowBiblePicker(prev => !prev)}
                            className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            {showBiblePicker
                              ? 'Quick Presets'
                              : 'Browse 66 Books (OT / NT)'}
                          </button>
                        </div>
                        {showBiblePicker ? (
                          <div className="p-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                            {/* Old Testament / New Testament Switch */}
                            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-velaza-200/70 dark:bg-neutral-900">
                              <button
                                type="button"
                                onClick={() => {
                                  setBibleTestamentTab('OT');
                                  const firstOt = ALL_66_BIBLE_BOOKS[0].name;
                                  if (ALL_66_BIBLE_BOOKS.findIndex(b => b.name === selectedBibleBook) >= 39) {
                                    setSelectedBibleBook(firstOt);
                                    setSelectedBibleChapter('1');
                                    setSelectedBibleVerse('1');
                                  }
                                }}
                                className={`py-1 rounded-md text-[10px] font-extrabold transition-colors cursor-pointer ${
                                  bibleTestamentTab === 'OT'
                                    ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-2xs'
                                    : 'text-velaza-600 dark:text-neutral-400'
                                }`}
                              >
                                Old Testament (39)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setBibleTestamentTab('NT');
                                  const firstNt = ALL_66_BIBLE_BOOKS[39].name;
                                  if (ALL_66_BIBLE_BOOKS.findIndex(b => b.name === selectedBibleBook) < 39) {
                                    setSelectedBibleBook(firstNt);
                                    setSelectedBibleChapter('1');
                                    setSelectedBibleVerse('1');
                                  }
                                }}
                                className={`py-1 rounded-md text-[10px] font-extrabold transition-colors cursor-pointer ${
                                  bibleTestamentTab === 'NT'
                                    ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-2xs'
                                    : 'text-velaza-600 dark:text-neutral-400'
                                }`}
                              >
                                New Testament (27)
                              </button>
                            </div>

                            <div>
                              <span className="block text-[9px] font-bold uppercase text-velaza-500 mb-1">
                                {bibleTestamentTab === 'OT' ? 'Old Testament Book' : 'New Testament Book'}
                              </span>
                              <CustomSelect
                                value={selectedBibleBook}
                                onChange={bk => {
                                  setSelectedBibleBook(bk);
                                  setSelectedBibleChapter('1');
                                  setSelectedBibleVerse('1');
                                }}
                                options={(bibleTestamentTab === 'OT'
                                  ? ALL_66_BIBLE_BOOKS.slice(0, 39)
                                  : ALL_66_BIBLE_BOOKS.slice(39)
                                ).map(b => ({
                                  value: b.name,
                                  label: `${b.name} (${b.chapters})`,
                                }))}
                              />
                            </div>

                            <div>
                              <span className="block text-[9px] font-bold uppercase text-velaza-500 mb-1">
                                Chapter ({selectedBibleChapter})
                              </span>
                              <div className="grid grid-cols-7 gap-1 max-h-24 overflow-y-auto custom-scrollbar p-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800">
                                {Array.from(
                                  { length: getBibleBookChapterCount(selectedBibleBook) },
                                  (_, i) => String(i + 1)
                                ).map(chNum => (
                                  <button
                                    key={`ch-${chNum}`}
                                    type="button"
                                    onClick={() => {
                                      setSelectedBibleChapter(chNum);
                                      setSelectedBibleVerse('1');
                                    }}
                                    className={`h-6 rounded text-[10px] font-extrabold tabular-nums transition-colors cursor-pointer ${
                                      selectedBibleChapter === chNum
                                        ? 'bg-emerald-600 text-white'
                                        : 'hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                                    }`}
                                  >
                                    {chNum}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <span className="block text-[9px] font-bold uppercase text-velaza-500 mb-1">
                                Verse ({selectedBibleVerse})
                              </span>
                              <div className="grid grid-cols-7 gap-1 max-h-24 overflow-y-auto custom-scrollbar p-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800">
                                {Array.from({ length: 35 }, (_, i) => String(i + 1)).map(vsNum => (
                                  <button
                                    key={`vs-${vsNum}`}
                                    type="button"
                                    onClick={() => {
                                      setSelectedBibleVerse(vsNum);
                                      const vText = getBibleVerseText(
                                        selectedBibleBook,
                                        selectedBibleChapter,
                                        vsNum
                                      );
                                      setCustomScriptureOverride(
                                        `“${vText}” — ${selectedBibleBook} ${selectedBibleChapter}:${vsNum} (${effectiveBibleVersion})`
                                      );
                                    }}
                                    className={`h-6 rounded text-[10px] font-extrabold tabular-nums transition-colors cursor-pointer ${
                                      selectedBibleVerse === vsNum
                                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                        : 'hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                                    }`}
                                  >
                                    {vsNum}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <CustomSelect
                            value={selectedVersePreset}
                            onChange={val => {
                              setSelectedVersePreset(val);
                              const found = BIBLE_VERSE_PRESETS.find(v => v.value === val);
                              if (found) setCustomScriptureOverride(found.verse);
                            }}
                            options={BIBLE_VERSE_PRESETS.map(v => ({
                              value: v.value,
                              label: v.label,
                            }))}
                          />
                        )}
                        <textarea
                          rows={3}
                          value={customScriptureOverride}
                          onChange={e => setCustomScriptureOverride(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs italic text-velaza-900 dark:text-white"
                        />
                      </div>
                    </div>
                  )}

                  {/* TAB 5: CHURCH LOGO, MULTI-IDENTITY & SIGNATURES */}
                  {mobileStudioTab === 'BRANDING' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                          Church Name
                        </label>
                        {(branding.churchNames || []).length > 1 && (
                          <div className="flex flex-wrap gap-1 mb-1.5">
                            {(branding.churchNames || []).map(nm => (
                              <button
                                key={`ed-cname-${nm}`}
                                type="button"
                                onClick={() => saveBranding({ ...branding, churchName: nm })}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                                  branding.churchName === nm
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300'
                                }`}
                              >
                                {nm}
                              </button>
                            ))}
                          </div>
                        )}
                        <input
                          type="text"
                          value={branding.churchName}
                          onChange={e =>
                            saveBranding({ ...branding, churchName: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                          Church Address
                        </label>
                        {(branding.churchAddresses || []).length > 1 && (
                          <div className="flex flex-wrap gap-1 mb-1.5">
                            {(branding.churchAddresses || []).map(addr => (
                              <button
                                key={`ed-caddr-${addr}`}
                                type="button"
                                onClick={() => saveBranding({ ...branding, churchAddress: addr })}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border truncate max-w-full cursor-pointer ${
                                  branding.churchAddress === addr
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300'
                                }`}
                              >
                                {addr}
                              </button>
                            ))}
                          </div>
                        )}
                        <input
                          type="text"
                          value={branding.churchAddress}
                          onChange={e =>
                            saveBranding({ ...branding, churchAddress: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                          Church Phone
                        </label>
                        {(branding.churchPhones || []).length > 1 && (
                          <div className="flex flex-wrap gap-1 mb-1.5">
                            {(branding.churchPhones || []).map(ph => (
                              <button
                                key={`ed-cph-${ph}`}
                                type="button"
                                onClick={() => saveBranding({ ...branding, churchPhone: ph })}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                                  branding.churchPhone === ph
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300'
                                }`}
                              >
                                {ph}
                              </button>
                            ))}
                          </div>
                        )}
                        <input
                          type="text"
                          value={branding.churchPhone}
                          onChange={e =>
                            saveBranding({ ...branding, churchPhone: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                        />
                      </div>

                      {/* Logo Picker & Upload (Clean unobstructed preview + inline actions beside Hide) */}
                      <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-velaza-900 dark:text-white">
                            Logo ({(branding.uploadedLogos || []).length})
                          </span>
                          {(() => {
                            const activeLogoObj = (branding.uploadedLogos || []).find(
                              l => l.dataUrl === branding.logoDataUrl
                            );
                            return (
                              <div className="flex items-center gap-1">
                                {branding.logoDataUrl && (
                                  <button
                                    type="button"
                                    onClick={() => saveBranding({ ...branding, logoDataUrl: '' })}
                                    className="px-2 py-0.5 rounded-md text-[10px] font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                  >
                                    Hide
                                  </button>
                                )}
                                {activeLogoObj && (
                                  <ActionMenu
                                    items={[
                                      {
                                        label: 'Edit Logo Label',
                                        icon: Edit3,
                                        onClick: () => {
                                          setEditingLogoId(activeLogoObj.id);
                                          setEditingLogoLabel(activeLogoObj.label);
                                        },
                                      },
                                      {
                                        label: 'Replace Logo Image',
                                        icon: Upload,
                                        onClick: () => {
                                          setReplacingLogoId(activeLogoObj.id);
                                          setTimeout(() => {
                                            logoReplaceFileInputRef.current?.click();
                                          }, 0);
                                        },
                                      },
                                      {
                                        label: 'Delete Logo',
                                        icon: Trash2,
                                        variant: 'danger',
                                        skipConfirm: true,
                                        onClick: () => setConfirmDeleteLogoId(activeLogoObj.id),
                                      },
                                    ]}
                                  />
                                )}
                              </div>
                            );
                          })()}
                        </div>
                        {(branding.uploadedLogos || []).length > 0 && (
                          <div className="grid grid-cols-3 gap-2">
                            {(branding.uploadedLogos || []).map(logo => {
                              const isActiveLogo = branding.logoDataUrl === logo.dataUrl;
                              const isEditingLabel = editingLogoId === logo.id;
                              return (
                                <div
                                  key={logo.id}
                                  className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                                    isActiveLogo
                                      ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 ring-1 ring-emerald-500/30'
                                      : 'border-velaza-200 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-950 hover:border-velaza-300'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      saveBranding({ ...branding, logoDataUrl: logo.dataUrl })
                                    }
                                    className="w-full flex flex-col items-center gap-1 cursor-pointer"
                                  >
                                    <div className="w-full h-11 rounded-lg bg-white dark:bg-neutral-900 flex items-center justify-center p-1">
                                      <img
                                        src={logo.dataUrl}
                                        alt={logo.label}
                                        className="max-h-full max-w-full object-contain"
                                      />
                                    </div>
                                    {!isEditingLabel && (
                                      <span className="text-[9px] font-bold truncate max-w-full text-velaza-800 dark:text-neutral-200">
                                        {logo.label}
                                      </span>
                                    )}
                                  </button>
                                  {isEditingLabel && (
                                    <input
                                      type="text"
                                      autoFocus
                                      value={editingLogoLabel}
                                      onChange={e => setEditingLogoLabel(e.target.value)}
                                      onBlur={() => {
                                        const clean = editingLogoLabel.trim();
                                        if (clean) {
                                          saveBranding({
                                            ...branding,
                                            uploadedLogos: (branding.uploadedLogos || []).map(l =>
                                              l.id === logo.id ? { ...l, label: clean } : l
                                            ),
                                          });
                                        }
                                        setEditingLogoId(null);
                                      }}
                                      onKeyDown={e => {
                                        if (e.key === 'Enter' || e.key === 'Escape') {
                                          (e.target as HTMLInputElement).blur();
                                        }
                                      }}
                                      className="w-full px-1.5 py-0.5 rounded bg-white dark:bg-neutral-900 border border-emerald-500 text-[9px] font-bold"
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                        <label className="w-full py-2 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Logo</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={e =>
                              handleImageUploadWithDimensions(e, url => {
                                const newLogo = {
                                  id: `logo_${Date.now()}`,
                                  label: `Logo ${(branding.uploadedLogos || []).length + 1}`,
                                  dataUrl: url,
                                };
                                saveBranding({
                                  ...branding,
                                  logoDataUrl: url,
                                  uploadedLogos: [
                                    newLogo,
                                    ...(branding.uploadedLogos || []),
                                  ],
                                });
                              })
                            }
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Saved Member Signatures Quick Apply */}
                      {(branding.memberSignatures || []).length > 0 && (
                        <div className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2">
                          <span className="block text-[10px] font-black uppercase tracking-wider text-velaza-500">
                            Saved Member Signatures
                          </span>
                          <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                            {(branding.memberSignatures || []).map(sig => (
                              <div
                                key={sig.id}
                                className="p-2 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <img
                                    src={sig.imageDataUrl}
                                    alt={sig.memberName}
                                    className="h-6 w-12 object-contain shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-velaza-900 dark:text-white truncate">
                                      {sig.memberName}
                                    </p>
                                    <p className="text-[9px] text-velaza-500 truncate">
                                      {sig.role}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOfficiatingPastor(sig.memberName);
                                      saveBranding({
                                        ...branding,
                                        pastorName: sig.memberName,
                                        pastorTitle: sig.role || branding.pastorTitle,
                                        signatureDataUrl: sig.imageDataUrl,
                                      });
                                      showToast(`Applied ${sig.memberName} to Primary`);
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold cursor-pointer"
                                  >
                                    1st
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowSecondSignature(true);
                                      setSecondSignatoryName(sig.memberName);
                                      setSecondSignatoryTitle(sig.role || secondSignatoryTitle);
                                      saveBranding({
                                        ...branding,
                                        secondSignatoryName: sig.memberName,
                                        secondSignatoryTitle: sig.role || secondSignatoryTitle,
                                        secondSignatureDataUrl: sig.imageDataUrl,
                                      });
                                      showToast(`Applied ${sig.memberName} to Secondary`);
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-velaza-800 dark:bg-neutral-700 text-white text-[9px] font-bold cursor-pointer"
                                  >
                                    2nd
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 6: BACKGROUND & MULTI-PAGE PDF ARTWORK (Canvas Size moved to Top-Right "Size" button) */}
                  {mobileStudioTab === 'BACKGROUND' && (
                    <div className="space-y-3">
                      <div className="p-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-bold uppercase text-velaza-500">
                            Active Canvas Size
                          </span>
                          <span className="text-xs font-extrabold text-velaza-900 dark:text-white truncate block">
                            {printSize === 'CUSTOM'
                              ? `${customPaperWidth} × ${customPaperHeight} ${customPaperUnit}`
                              : PRINT_SIZE_OPTIONS.find(p => p.value === printSize)?.label || 'A4 Landscape'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setIsSizePopoverOpen(true);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer shrink-0"
                        >
                          Change Size
                        </button>
                      </div>

                      {/* Drag and Drop File Upload Zone */}
                      <div
                        onDragOver={e => {
                          e.preventDefault();
                          setIsDragOverBg(true);
                        }}
                        onDragLeave={() => setIsDragOverBg(false)}
                        onDrop={e => {
                          e.preventDefault();
                          setIsDragOverBg(false);
                          const file = e.dataTransfer.files?.[0];
                          if (file) processUploadedBackgroundFile(file);
                        }}
                        className={`p-4 rounded-2xl border-2 border-dashed text-center space-y-2 transition-colors ${
                          isDragOverBg
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : 'border-velaza-300 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-950'
                        }`}
                      >
                        <Upload className="w-6 h-6 text-emerald-600 mx-auto" />
                        <p className="text-xs font-extrabold text-velaza-900 dark:text-white">
                          {isRenderingPdfPages
                            ? 'Rendering PDF pages with PDF.js...'
                            : 'Drop / Paste Certificate Artwork or PDF'}
                        </p>
                        <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                          {isRenderingPdfPages
                            ? 'Rasterizing every page at high resolution and analyzing header layout'
                            : 'Supports PNG, JPG, and multi-page PDF templates'}
                        </p>
                        <label
                          className={`w-full px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                            isRenderingPdfPages ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {isRenderingPdfPages ? 'Rendering PDF...' : 'Choose Artwork File'}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,image/*"
                            disabled={isRenderingPdfPages}
                            onChange={handleCanvaFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {loadedMultiPages.length > 1 && (
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                            Switch PDF Page ({loadedMultiPages.length} Pages)
                          </label>
                          <CustomSelect
                            value={selectedCanvaPageId || loadedMultiPages[0].id}
                            onChange={pageId => {
                              const found = loadedMultiPages.find(p => p.id === pageId);
                              if (found) applyResolvedCanvaDesign(found, 'CENTER_BLANK');
                            }}
                            options={loadedMultiPages.map((p, idx) => ({
                              value: p.id,
                              label: `Page ${idx + 1}: ${p.title}`,
                            }))}
                          />
                        </div>
                      )}

                      {canvaBackgroundUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setCanvaBackgroundUrl('');
                            setCanvaImportedFileName('');
                            setSmartDetectedArtworkHeader(false);
                            if (printSize === 'AUTO_IMAGE') setPrintSize('A4_LANDSCAPE');
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-xs font-bold cursor-pointer"
                        >
                          Remove Custom Background
                        </button>
                      )}
                    </div>
                  )}

                  {/* TAB 7: GUIDED CANVA EXPORT (PDF / PNG / JPG) & CLIPBOARD PASTE + AUTO-LAYOUT */}
                  {mobileStudioTab === 'CANVA' && (
                    <div className="space-y-3.5">
                      <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                        <p className="text-xs font-extrabold text-velaza-900 dark:text-white flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Import High-Resolution Canva Design</span>
                        </p>
                        <p className="text-[11px] leading-relaxed text-velaza-600 dark:text-neutral-400">
                          In Canva, click <strong className="text-velaza-900 dark:text-white">Share → Download → PDF Print or PNG</strong>, then upload or paste your artwork directly below for crisp 300 DPI fidelity.
                        </p>
                        <div className="grid grid-cols-1 gap-2">
                          <label
                            className={`w-full px-3 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                              isRenderingPdfPages ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {isRenderingPdfPages
                                ? 'Rendering PDF Pages...'
                                : 'Upload Canva PDF / PNG / JPG'}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,image/*"
                              disabled={isRenderingPdfPages}
                              onChange={handleCanvaFileUpload}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={handlePasteArtworkFromClipboard}
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <ClipboardPaste className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Paste Image from Clipboard (Ctrl+V)</span>
                          </button>
                        </div>
                        {canvaImportedFileName && (
                          <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 truncate">
                            Loaded: {canvaImportedFileName}
                          </p>
                        )}
                      </div>

                      {loadedMultiPages.length > 1 && (
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-1">
                            Select Page from Multi-Page PDF ({loadedMultiPages.length})
                          </label>
                          <CustomSelect
                            value={selectedCanvaPageId || loadedMultiPages[0].id}
                            onChange={pageId => {
                              const found = loadedMultiPages.find(p => p.id === pageId);
                              if (found) applyResolvedCanvaDesign(found, 'CENTER_BLANK');
                            }}
                            options={loadedMultiPages.map((p, idx) => ({
                              value: p.id,
                              label: `Page ${idx + 1}: ${p.title}`,
                            }))}
                          />
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold uppercase text-velaza-500">
                          Auto-Text Layout Over Design
                        </label>
                        <div className="grid grid-cols-1 gap-1.5">
                          {(
                            [
                              {
                                id: 'CENTER_BLANK',
                                label: 'Smart Center Blank Area (Auto-Hide Header)',
                              },
                              {
                                id: 'NAME_ONLY',
                                label: 'Minimal Overlay (Recipient & Signatures)',
                              },
                              {
                                id: 'FULL_OVERLAY',
                                label: 'Full Certificate Text + Church Header',
                              },
                            ] as const
                          ).map(preset => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => applyCanvaAutoLayout(preset.id)}
                              className={`w-full px-3 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between border transition-all cursor-pointer ${
                                canvaAutoLayoutPreset === preset.id
                                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                                  : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300'
                              }`}
                            >
                              <span>{preset.label}</span>
                              {canvaAutoLayoutPreset === preset.id && (
                                <Check className="w-3.5 h-3.5 shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        {canvaBackgroundUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setCanvaBackgroundUrl('');
                              setCanvaImportedFileName('');
                              if (printSize === 'AUTO_IMAGE') setPrintSize('A4_LANDSCAPE');
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-300 text-[11px] font-bold cursor-pointer"
                          >
                            Remove Design
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={resetCanvasLayout}
                          className="flex-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset Layout</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 8: DEDICATED EDITOR SETTINGS (Upload Custom Fonts + Bible Sync + Shortcuts) */}
                  {mobileStudioTab === 'SETTINGS' && (
                    <div className="space-y-4">
                      <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-velaza-900 dark:text-white">
                            Custom Fonts Library
                          </span>
                          <span className="text-[10px] font-bold text-velaza-500 tabular-nums">
                            {customFonts.length} uploaded
                          </span>
                        </div>
                        <p className="text-[11px] text-velaza-600 dark:text-neutral-400">
                          Upload TrueType (.ttf), OpenType (.otf), or WOFF (.woff / .woff2) fonts for your church certificates.
                        </p>
                        <label className="w-full py-2 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Custom Font</span>
                          <input
                            type="file"
                            accept=".ttf,.otf,.woff,.woff2"
                            onChange={handleUploadCustomFont}
                            className="hidden"
                          />
                        </label>
                        {customFonts.length > 0 && (
                          <div className="space-y-1 pt-1">
                            {customFonts.map(f => (
                              <div
                                key={f.value}
                                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 flex items-center justify-between text-xs"
                              >
                                <span className="font-bold truncate" style={{ fontFamily: f.value }}>
                                  {f.label}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateSelectedBlockStyle({ fontFamily: f.value })}
                                  className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer shrink-0"
                                >
                                  Apply
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-1">
                        <span className="block text-[10px] font-black uppercase tracking-wider text-velaza-500">
                          Synced Bible Translation
                        </span>
                        <p className="text-xs font-bold text-velaza-900 dark:text-white">
                          {effectiveBibleLanguage} · {effectiveBibleVersion}
                        </p>
                        <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                          Automatically synced with Settings → Bible Preferences.
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-1.5">
                        <span className="block text-[10px] font-black uppercase tracking-wider text-velaza-500">
                          Studio Shortcuts
                        </span>
                        <div className="grid grid-cols-2 gap-y-1 text-[11px] text-velaza-700 dark:text-neutral-300">
                          <span className="font-mono font-bold">Arrows / Shift+↑↓</span>
                          <span>Nudge 1px / 10px</span>
                          <span className="font-mono font-bold">Ctrl+B / I / U</span>
                          <span>Bold / Italic / Underline</span>
                          <span className="font-mono font-bold">Ctrl+Shift+L/C/R</span>
                          <span>Align Left / Center / Right</span>
                          <span className="font-mono font-bold">Ctrl+Shift+&gt; / &lt;</span>
                          <span>Font Size +/- 2px</span>
                          <span className="font-mono font-bold">Shift+R</span>
                          <span>Toggle Canvas Guides</span>
                          <span className="font-mono font-bold">Ctrl+Z / Ctrl+Y</span>
                          <span>Undo / Redo</span>
                          <span className="font-mono font-bold">Ctrl+C / Ctrl+V</span>
                          <span>Copy / Paste Style</span>
                          <span className="font-mono font-bold">Ctrl+D / Del</span>
                          <span>Duplicate / Hide</span>
                          <span className="font-mono font-bold">Ctrl+G / Ctrl+L</span>
                          <span>Group / Lock</span>
                          <span className="font-mono font-bold">Ctrl+] / Ctrl+[</span>
                          <span>Forward / Backward</span>
                          <span className="font-mono font-bold">Ctrl+Scroll / + / -</span>
                          <span>Smooth Zoom In / Out</span>
                          <span className="font-mono font-bold">Ctrl+0 / Esc</span>
                          <span>Reset Zoom / Deselect</span>
                        </div>
                      </div>
                    </div>
                  )}
              </div>

              {/* CENTER WORKSPACE COLUMN: CENTERED FORMATTING BAR (STRICTLY ABOVE CANVAS ONLY) + CANVAS STAGE */}
              <div className="order-1 lg:order-3 flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
                {/* Canva-Grade Centered Floating Formatting Toolbar — Strictly Over Center Canvas */}
                <div
                  onClick={e => e.stopPropagation()}
                  className="px-3 py-2 flex items-center justify-center shrink-0 z-20"
                >
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-white/95 dark:bg-neutral-900/95 border border-velaza-200 dark:border-neutral-800 shadow-sm max-w-full overflow-x-auto no-scrollbar">
                    {/* Contextual Left-Side Edit Button (Opens Matching Left Editor Panel) */}
                    <button
                      type="button"
                      onClick={() => {
                        const targetPanel = BLOCK_TO_EDIT_PANEL[activeBlockId] || 'WORDING';
                        setMobileStudioTab(targetPanel);
                        setIsMobileSheetCollapsed(false);
                        setIsColorPopoverOpen(false);
                        setIsSpacingPopoverOpen(false);
                        setIsOpacityPopoverOpen(false);
                      }}
                      title={`Edit ${BLOCK_LABELS[activeBlockId]}`}
                      className="h-8 px-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-500/40 hover:bg-emerald-100 dark:hover:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5 shrink-0" />
                      <span>Edit</span>
                    </button>

                    {/* Undo & Redo Buttons */}
                    <div className="inline-flex items-center gap-0.5 px-1.5 border-x border-velaza-200 dark:border-neutral-800 shrink-0">
                      <button
                        type="button"
                        onClick={handleUndo}
                        disabled={historyPast.length === 0}
                        title="Undo (Ctrl+Z)"
                        aria-label="Undo"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-velaza-700 dark:text-neutral-200 hover:bg-velaza-100 dark:hover:bg-neutral-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRedo}
                        disabled={historyFuture.length === 0}
                        title="Redo (Ctrl+Y)"
                        aria-label="Redo"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-velaza-700 dark:text-neutral-200 hover:bg-velaza-100 dark:hover:bg-neutral-800 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Redo2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* ELEMENT-AWARE TOOLBAR CONTROLS: MEDIA vs TEXT */}
                    {isPureMediaBlock ? (
                      <>
                        {/* Logo / Photo Size px Dropdown */}
                        <div className="w-24 shrink-0">
                          <CustomSelect
                            value={String(blockStyles[activeBlockId]?.fontSize || 48)}
                            onChange={val =>
                              updateSelectedBlockStyle({
                                fontSize: Math.max(20, Math.min(180, parseInt(val, 10) || 48)),
                              })
                            }
                            buttonClassName="!h-8 !py-0 !px-2 !text-xs font-mono"
                            options={[
                              { value: '24', label: '24 px' },
                              { value: '32', label: '32 px' },
                              { value: '40', label: '40 px' },
                              { value: '48', label: '48 px' },
                              { value: '56', label: '56 px' },
                              { value: '64', label: '64 px' },
                              { value: '72', label: '72 px' },
                              { value: '88', label: '88 px' },
                              { value: '104', label: '104 px' },
                              { value: '120', label: '120 px' },
                              { value: '144', label: '144 px' },
                              { value: '168', label: '168 px' },
                            ]}
                          />
                        </div>

                        {/* Filter Button (Portal Popover) */}
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setToolbarPopoverPos({
                              top: rect.bottom + 8,
                              left: Math.max(
                                16,
                                Math.min(window.innerWidth - 280, rect.left)
                              ),
                            });
                            setIsMediaBorderPopoverOpen(false);
                            setIsOpacityPopoverOpen(false);
                            setIsColorPopoverOpen(false);
                            setIsSpacingPopoverOpen(false);
                            setIsMediaFilterPopoverOpen(prev => !prev);
                          }}
                          title="Image Filter"
                          className={`h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0 ${
                            isMediaFilterPopoverOpen ||
                            (blockStyles[activeBlockId]?.mediaFilter &&
                              blockStyles[activeBlockId]?.mediaFilter !== 'none')
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Filter</span>
                        </button>

                        {/* Border / Corner / Shadow Button (Portal Popover) */}
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setToolbarPopoverPos({
                              top: rect.bottom + 8,
                              left: Math.max(
                                16,
                                Math.min(window.innerWidth - 288, rect.left)
                              ),
                            });
                            setIsMediaFilterPopoverOpen(false);
                            setIsOpacityPopoverOpen(false);
                            setIsColorPopoverOpen(false);
                            setIsSpacingPopoverOpen(false);
                            setIsMediaBorderPopoverOpen(prev => !prev);
                          }}
                          title="Stroke, Corner Radius & Shadow"
                          className={`h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0 ${
                            isMediaBorderPopoverOpen ||
                            (blockStyles[activeBlockId]?.strokeStyle &&
                              blockStyles[activeBlockId]?.strokeStyle !== 'none') ||
                            (blockStyles[activeBlockId]?.borderRadius || 0) > 0
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                          }`}
                        >
                          <Sliders className="w-3.5 h-3.5 shrink-0" />
                          <span>Stroke &amp; Corners</span>
                        </button>

                        {/* Flip H / Flip V */}
                        <div className="inline-flex items-center rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 h-8 p-0.5 gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedBlockStyle({
                                flipH: !blockStyles[activeBlockId]?.flipH,
                              })
                            }
                            title="Flip Horizontal"
                            className={`w-7 h-full rounded flex items-center justify-center cursor-pointer ${
                              blockStyles[activeBlockId]?.flipH
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'text-velaza-700 dark:text-neutral-200 hover:bg-velaza-200/60'
                            }`}
                          >
                            <FlipHorizontal2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedBlockStyle({
                                flipV: !blockStyles[activeBlockId]?.flipV,
                              })
                            }
                            title="Flip Vertical"
                            className={`w-7 h-full rounded flex items-center justify-center cursor-pointer ${
                              blockStyles[activeBlockId]?.flipV
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'text-velaza-700 dark:text-neutral-200 hover:bg-velaza-200/60'
                            }`}
                          >
                            <FlipVertical2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Object Fit Toggle */}
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedBlockStyle({
                              objectFit:
                                blockStyles[activeBlockId]?.objectFit === 'cover'
                                  ? 'contain'
                                  : 'cover',
                            })
                          }
                          title="Toggle Contain / Cover Fit"
                          className="h-8 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-neutral-200 cursor-pointer shrink-0"
                        >
                          {blockStyles[activeBlockId]?.objectFit === 'cover'
                            ? 'Cover'
                            : 'Contain'}
                        </button>
                      </>
                    ) : (
                      <>
                        {/* Floating Font Family Dropdown with Live Typeface Previews */}
                        <div className="w-36 sm:w-44 shrink-0">
                          <CustomSelect
                            value={
                              blockStyles[activeBlockId]?.fontFamily ||
                              DEFAULT_BLOCK_STYLES[activeBlockId].fontFamily ||
                              allFontOptions[0].value
                            }
                            onChange={val =>
                              updateSelectedBlockStyle({ fontFamily: val })
                            }
                            options={allFontOptions}
                          />
                        </div>

                        {/* Font Size Stepper (Ctrl+Click resets size) */}
                        <div className="inline-flex items-center rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 h-8 shrink-0">
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['fontSize'], 'font size');
                                return;
                              }
                              updateSelectedBlockStyle({
                                fontSize: Math.max(
                                  8,
                                  (blockStyles[activeBlockId]?.fontSize || 16) - 1
                                ),
                              });
                            }}
                            title="Decrease Size (Ctrl+Click to reset)"
                            className="px-2 h-full text-xs font-extrabold hover:bg-velaza-200/60 dark:hover:bg-neutral-700 cursor-pointer"
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['fontSize'], 'font size');
                              }
                            }}
                            title="Font Size (Ctrl+Click to reset)"
                            className="px-2 text-xs font-mono font-bold text-velaza-900 dark:text-white tabular-nums cursor-pointer"
                          >
                            {blockStyles[activeBlockId]?.fontSize ||
                              DEFAULT_BLOCK_STYLES[activeBlockId].fontSize}
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['fontSize'], 'font size');
                                return;
                              }
                              updateSelectedBlockStyle({
                                fontSize: Math.min(
                                  96,
                                  (blockStyles[activeBlockId]?.fontSize || 16) + 1
                                ),
                              });
                            }}
                            title="Increase Size (Ctrl+Click to reset)"
                            className="px-2 h-full text-xs font-extrabold hover:bg-velaza-200/60 dark:hover:bg-neutral-700 cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        {/* App Store-Style Font Color Button (Portal Popover) */}
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            if (e.ctrlKey || e.metaKey) {
                              resetBlockPropsToDefault(['color'], 'text color');
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHexColorDraft(getEffectiveBlockColor(activeBlockId));
                            setToolbarPopoverPos({
                              top: rect.bottom + 8,
                              left: Math.max(
                                16,
                                Math.min(
                                  window.innerWidth - 296,
                                  rect.left + rect.width / 2 - 140
                                )
                              ),
                            });
                            setIsSpacingPopoverOpen(false);
                            setIsOpacityPopoverOpen(false);
                            setIsMediaFilterPopoverOpen(false);
                            setIsMediaBorderPopoverOpen(false);
                            setIsColorPopoverOpen(prev => !prev);
                          }}
                          title="Text Color (Ctrl+Click to reset)"
                          className={`h-8 px-2 rounded-lg border inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                            isColorPopoverOpen
                              ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50'
                              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700'
                          }`}
                        >
                          <span className="text-xs font-black text-velaza-900 dark:text-white leading-none">
                            A
                          </span>
                          <span
                            className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                            style={{
                              backgroundColor: getEffectiveBlockColor(activeBlockId),
                            }}
                          />
                        </button>

                        {/* MOBILE ONLY (< sm): Single Icon-Only Button for Bold/Italic/Underline/Strikethrough */}
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setToolbarPopoverPos({
                              top: rect.bottom + 8,
                              left: Math.max(
                                12,
                                Math.min(window.innerWidth - 172, rect.left - 32)
                              ),
                            });
                            setIsColorPopoverOpen(false);
                            setIsSpacingPopoverOpen(false);
                            setIsOpacityPopoverOpen(false);
                            setIsMediaFilterPopoverOpen(false);
                            setIsMediaBorderPopoverOpen(false);
                            setIsMobileAlignOpen(false);
                            setIsMobileTextStyleOpen(prev => !prev);
                          }}
                          title="Text Style"
                          aria-label="Text Style"
                          className={`sm:hidden h-8 w-8 rounded-lg border inline-flex items-center justify-center cursor-pointer shrink-0 ${
                            isMobileTextStyleOpen ||
                            blockStyles[activeBlockId]?.bold ||
                            blockStyles[activeBlockId]?.italic ||
                            blockStyles[activeBlockId]?.underline ||
                            blockStyles[activeBlockId]?.strikethrough
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                          }`}
                        >
                          <Bold className="w-3.5 h-3.5" />
                        </button>

                        {/* DESKTOP (>= sm): Inline Bold / Italic / Underline / Strikethrough */}
                        <div className="hidden sm:inline-flex items-center rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 h-8 p-0.5 gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['bold'], 'bold');
                                return;
                              }
                              updateSelectedBlockStyle({
                                bold: !blockStyles[activeBlockId]?.bold,
                              });
                            }}
                            title="Bold (Ctrl+B · Ctrl+Click to reset)"
                            className={`w-7 h-full rounded flex items-center justify-center cursor-pointer ${
                              blockStyles[activeBlockId]?.bold
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'text-velaza-700 dark:text-neutral-200 hover:bg-velaza-200/60'
                            }`}
                          >
                            <Bold className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['italic'], 'italic');
                                return;
                              }
                              updateSelectedBlockStyle({
                                italic: !blockStyles[activeBlockId]?.italic,
                              });
                            }}
                            title="Italic (Ctrl+I · Ctrl+Click to reset)"
                            className={`w-7 h-full rounded flex items-center justify-center cursor-pointer ${
                              blockStyles[activeBlockId]?.italic
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'text-velaza-700 dark:text-neutral-200 hover:bg-velaza-200/60'
                            }`}
                          >
                            <Italic className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['underline'], 'underline');
                                return;
                              }
                              updateSelectedBlockStyle({
                                underline: !blockStyles[activeBlockId]?.underline,
                              });
                            }}
                            title="Underline (Ctrl+U · Ctrl+Click to reset)"
                            className={`w-7 h-full rounded flex items-center justify-center cursor-pointer ${
                              blockStyles[activeBlockId]?.underline
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'text-velaza-700 dark:text-neutral-200 hover:bg-velaza-200/60'
                            }`}
                          >
                            <Underline className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              if (e.ctrlKey || e.metaKey) {
                                resetBlockPropsToDefault(['strikethrough'], 'strikethrough');
                                return;
                              }
                              updateSelectedBlockStyle({
                                strikethrough: !blockStyles[activeBlockId]?.strikethrough,
                              });
                            }}
                            title="Strikethrough (Ctrl+Click to reset)"
                            className={`w-7 h-full rounded flex items-center justify-center cursor-pointer ${
                              blockStyles[activeBlockId]?.strikethrough
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'text-velaza-700 dark:text-neutral-200 hover:bg-velaza-200/60'
                            }`}
                          >
                            <Strikethrough className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* MOBILE ONLY (< sm): Single Alignment Button -> Opens Horizontal Single-Row Strip */}
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setToolbarPopoverPos({
                              top: rect.bottom + 8,
                              left: Math.max(
                                12,
                                Math.min(window.innerWidth - 172, rect.left - 32)
                              ),
                            });
                            setIsColorPopoverOpen(false);
                            setIsSpacingPopoverOpen(false);
                            setIsOpacityPopoverOpen(false);
                            setIsMediaFilterPopoverOpen(false);
                            setIsMediaBorderPopoverOpen(false);
                            setIsMobileTextStyleOpen(false);
                            setIsMobileAlignOpen(prev => !prev);
                          }}
                          title="Text Alignment"
                          aria-label="Text Alignment"
                          className={`sm:hidden h-8 w-8 rounded-lg border inline-flex items-center justify-center cursor-pointer shrink-0 ${
                            isMobileAlignOpen
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                          }`}
                        >
                          {(blockStyles[activeBlockId]?.textAlign || 'center') === 'left' ? (
                            <AlignLeft className="w-3.5 h-3.5" />
                          ) : (blockStyles[activeBlockId]?.textAlign || 'center') === 'right' ? (
                            <AlignRight className="w-3.5 h-3.5" />
                          ) : (blockStyles[activeBlockId]?.textAlign || 'center') === 'justify' ? (
                            <AlignJustify className="w-3.5 h-3.5" />
                          ) : (
                            <AlignCenter className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* DESKTOP (>= sm): Canva-Style Full 4-Button Text Alignment Bar */}
                        <div className="hidden sm:inline-flex items-center rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 h-8 p-0.5 gap-0.5 shrink-0">
                          {(
                            [
                              { val: 'left', Icon: AlignLeft, label: 'Align Left (Ctrl+Shift+L)' },
                              { val: 'center', Icon: AlignCenter, label: 'Align Center (Ctrl+Shift+C)' },
                              { val: 'right', Icon: AlignRight, label: 'Align Right (Ctrl+Shift+R)' },
                              { val: 'justify', Icon: AlignJustify, label: 'Justify' },
                            ] as const
                          ).map(({ val, Icon, label }) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => updateSelectedBlockStyle({ textAlign: val })}
                              title={label}
                              className={`w-7 h-full rounded flex items-center justify-center cursor-pointer ${
                                (blockStyles[activeBlockId]?.textAlign || 'center') === val
                                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                  : 'text-velaza-700 dark:text-neutral-200 hover:bg-velaza-200/60'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          ))}
                        </div>

                        {/* Letter Case Cycle aA */}
                        <button
                          type="button"
                          onClick={e => {
                            if (e.ctrlKey || e.metaKey) {
                              resetBlockPropsToDefault(['textCase'], 'letter case');
                              return;
                            }
                            const order: TextCaseMode[] = [
                              'DEFAULT',
                              'UPPERCASE',
                              'TITLE_CASE',
                              'LOWERCASE',
                            ];
                            const curr = blockStyles[activeBlockId]?.textCase || 'DEFAULT';
                            const next = order[(order.indexOf(curr) + 1) % order.length];
                            updateSelectedBlockStyle({ textCase: next });
                          }}
                          title="Letter Case (Ctrl+Click to reset)"
                          className="h-8 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 text-velaza-800 dark:text-neutral-200 text-xs font-extrabold cursor-pointer shrink-0"
                        >
                          aA
                        </button>

                        {/* Spacing Dropdown (Letter Spacing + Line Height Sliders) */}
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            if (e.ctrlKey || e.metaKey) {
                              resetBlockPropsToDefault(
                                ['letterSpacing', 'lineHeight'],
                                'spacing'
                              );
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            setToolbarPopoverPos({
                              top: rect.bottom + 8,
                              left: Math.max(
                                16,
                                Math.min(
                                  window.innerWidth - 280,
                                  rect.left + rect.width / 2 - 132
                                )
                              ),
                            });
                            setIsColorPopoverOpen(false);
                            setIsOpacityPopoverOpen(false);
                            setIsMediaFilterPopoverOpen(false);
                            setIsMediaBorderPopoverOpen(false);
                            setIsSpacingPopoverOpen(prev => !prev);
                          }}
                          title="Spacing (Letter Spacing & Line Height · Ctrl+Click to reset)"
                          className={`h-8 px-2 rounded-lg border inline-flex items-center gap-1 text-xs font-bold cursor-pointer shrink-0 ${
                            isSpacingPopoverOpen
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-800 dark:text-neutral-200'
                          }`}
                        >
                          <MoveHorizontal className="w-3.5 h-3.5 shrink-0" />
                          <span className="hidden xl:inline">Spacing</span>
                        </button>
                      </>
                    )}

                    {/* Opacity Dropdown (0–100% Slider — Applies to Text & Media) */}
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        if (e.ctrlKey || e.metaKey) {
                          resetBlockPropsToDefault(['opacity'], 'opacity');
                          return;
                        }
                        const rect = e.currentTarget.getBoundingClientRect();
                        setToolbarPopoverPos({
                          top: rect.bottom + 8,
                          left: Math.max(
                            16,
                            Math.min(
                              window.innerWidth - 264,
                              rect.left + rect.width / 2 - 124
                            )
                          ),
                        });
                        setIsColorPopoverOpen(false);
                        setIsSpacingPopoverOpen(false);
                        setIsMediaFilterPopoverOpen(false);
                        setIsMediaBorderPopoverOpen(false);
                        setIsOpacityPopoverOpen(prev => !prev);
                      }}
                      title="Opacity (Ctrl+Click to reset)"
                      className={`h-8 px-2 rounded-lg border inline-flex items-center gap-1 text-xs font-bold cursor-pointer shrink-0 ${
                        isOpacityPopoverOpen
                          ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                          : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-800 dark:text-neutral-200'
                      }`}
                    >
                      <Contrast className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden xl:inline tabular-nums">
                        {blockStyles[activeBlockId]?.opacity ?? 100}%
                      </span>
                    </button>

                    {/* Group / Ungroup when multiple blocks selected */}
                    {selectedBlockIds.length > 1 && (
                      <button
                        type="button"
                        onClick={handleGroupSelectedBlocks}
                        className="h-8 px-2.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        {blockStyles[activeBlockId]?.groupId
                          ? 'Ungroup'
                          : `Group (${selectedBlockIds.length})`}
                      </button>
                    )}

                    {/* Icon-Only Lock / Unlock Element */}
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedBlockStyle({
                          locked: !blockStyles[activeBlockId]?.locked,
                        })
                      }
                      title={
                        blockStyles[activeBlockId]?.locked
                          ? 'Unlock (Ctrl+L)'
                          : 'Lock (Ctrl+L)'
                      }
                      aria-label={
                        blockStyles[activeBlockId]?.locked ? 'Unlock' : 'Lock'
                      }
                      className={`h-8 w-8 rounded-lg border inline-flex items-center justify-center cursor-pointer shrink-0 ${
                        blockStyles[activeBlockId]?.locked
                          ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                          : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200'
                      }`}
                    >
                      {blockStyles[activeBlockId]?.locked ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {/* Icon-Only Position & Layers Toggle Button */}
                    <button
                      type="button"
                      onClick={() => setIsPositionDrawerOpen(prev => !prev)}
                      title="Position & Layers"
                      aria-label="Position & Layers"
                      className={`h-8 w-8 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        isPositionDrawerOpen
                          ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                          : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100'
                      }`}
                    >
                      <Layers className="w-4 h-4" />
                    </button>
                  </div>

                  {/* PORTAL POPOVER 0A: MOBILE ICON-ONLY TEXT STYLE (B / I / U / S — No Words) */}
                  {isMobileTextStyleOpen &&
                    toolbarPopoverPos &&
                    typeof document !== 'undefined' &&
                    createPortal(
                      <div
                        onClick={e => e.stopPropagation()}
                        style={{
                          position: 'fixed',
                          top: `${toolbarPopoverPos.top}px`,
                          left: `${toolbarPopoverPos.left}px`,
                        }}
                        className="inline-flex flex-row items-center gap-1 p-1.5 rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-2xl border border-velaza-200 dark:border-neutral-800 shadow-2xl z-[380] animate-fade-in"
                      >
                        {(
                          [
                            { key: 'bold', Icon: Bold, label: 'Bold' },
                            { key: 'italic', Icon: Italic, label: 'Italic' },
                            { key: 'underline', Icon: Underline, label: 'Underline' },
                            { key: 'strikethrough', Icon: Strikethrough, label: 'Strikethrough' },
                          ] as const
                        ).map(({ key, Icon, label }) => (
                          <button
                            key={key}
                            type="button"
                            aria-label={label}
                            onClick={() =>
                              updateSelectedBlockStyle({
                                [key]: !blockStyles[activeBlockId]?.[key],
                              })
                            }
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                              blockStyles[activeBlockId]?.[key]
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-xs'
                                : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200 hover:bg-velaza-100'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </button>
                        ))}
                      </div>,
                      document.body
                    )}

                  {/* PORTAL POPOVER 0B: MOBILE HORIZONTAL SINGLE-ROW ALIGNMENT STRIP */}
                  {isMobileAlignOpen &&
                    toolbarPopoverPos &&
                    typeof document !== 'undefined' &&
                    createPortal(
                      <div
                        onClick={e => e.stopPropagation()}
                        style={{
                          position: 'fixed',
                          top: `${toolbarPopoverPos.top}px`,
                          left: `${toolbarPopoverPos.left}px`,
                        }}
                        className="inline-flex flex-row items-center gap-1 p-1.5 rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-2xl border border-velaza-200 dark:border-neutral-800 shadow-2xl z-[380] animate-fade-in"
                      >
                        {(
                          [
                            { val: 'left', Icon: AlignLeft, label: 'Align Left' },
                            { val: 'center', Icon: AlignCenter, label: 'Align Center' },
                            { val: 'right', Icon: AlignRight, label: 'Align Right' },
                            { val: 'justify', Icon: AlignJustify, label: 'Justify' },
                          ] as const
                        ).map(({ val, Icon, label }) => (
                          <button
                            key={val}
                            type="button"
                            aria-label={label}
                            onClick={() => {
                              updateSelectedBlockStyle({ textAlign: val });
                              setIsMobileAlignOpen(false);
                            }}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                              (blockStyles[activeBlockId]?.textAlign || 'center') === val
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-xs'
                                : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200 hover:bg-velaza-100'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </button>
                        ))}
                      </div>,
                      document.body
                    )}

                  {/* PORTAL POPOVER 1: APP STORE-STYLE COLOR PICKER */}
                  {isColorPopoverOpen &&
                    toolbarPopoverPos &&
                    typeof document !== 'undefined' &&
                    createPortal(
                      <div
                        onClick={e => e.stopPropagation()}
                        style={{
                          position: 'fixed',
                          top: `${toolbarPopoverPos.top}px`,
                          left: `${toolbarPopoverPos.left}px`,
                        }}
                        className="w-72 rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-2xl border border-velaza-200 dark:border-neutral-800 shadow-2xl p-4 space-y-3.5 z-[380] animate-fade-in"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-velaza-900 dark:text-white tracking-tight">
                            Color
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              resetBlockPropsToDefault(['color'], 'text color');
                              setIsColorPopoverOpen(false);
                            }}
                            className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Reset
                          </button>
                        </div>

                        {/* Spectrum Preview + Hex Input */}
                        <div className="flex items-center gap-2">
                          <label
                            title="Open Full Color Spectrum"
                            className="relative w-10 h-10 rounded-xl border border-black/15 shadow-inner shrink-0 cursor-pointer overflow-hidden"
                            style={{
                              backgroundColor: getEffectiveBlockColor(activeBlockId),
                            }}
                          >
                            <input
                              type="color"
                              value={getEffectiveBlockColor(activeBlockId)}
                              onChange={e => {
                                setHexColorDraft(e.target.value);
                                updateSelectedBlockStyle({ color: e.target.value });
                              }}
                              className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                            />
                          </label>
                          <div className="flex-1 min-w-0">
                            <span className="block text-[9px] font-bold uppercase tracking-wider text-velaza-400 mb-0.5">
                              Hex Code
                            </span>
                            <input
                              type="text"
                              value={hexColorDraft}
                              onChange={e => {
                                const val = e.target.value;
                                setHexColorDraft(val);
                                if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                                  updateSelectedBlockStyle({ color: val });
                                }
                              }}
                              placeholder="#111827"
                              className="w-full h-7 px-2 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-mono font-bold text-velaza-900 dark:text-white uppercase"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const currentHex = getEffectiveBlockColor(activeBlockId);
                              setCustomSavedColors(prev =>
                                prev.includes(currentHex)
                                  ? prev
                                  : [currentHex, ...prev.slice(0, 7)]
                              );
                            }}
                            title="Save to Document Palette"
                            className="h-7 px-2 rounded-lg bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-[10px] font-bold text-velaza-800 dark:text-neutral-200 self-end cursor-pointer"
                          >
                            Save
                          </button>
                        </div>

                        {/* Curated Swatch Grid */}
                        <div className="space-y-1.5">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400">
                            Palette
                          </span>
                          <div className="grid grid-cols-6 gap-2">
                            {CANVA_PRESET_COLORS.map(hex => {
                              const activeCol =
                                getEffectiveBlockColor(activeBlockId).toLowerCase() ===
                                hex.toLowerCase();
                              return (
                                <button
                                  key={hex}
                                  type="button"
                                  title={hex}
                                  onClick={() => {
                                    setHexColorDraft(hex);
                                    updateSelectedBlockStyle({ color: hex });
                                  }}
                                  className={`w-8 h-8 rounded-xl border transition-transform hover:scale-105 cursor-pointer ${
                                    activeCol
                                      ? 'ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-neutral-900 border-black/30'
                                      : 'border-black/15'
                                  }`}
                                  style={{ backgroundColor: hex }}
                                />
                              );
                            })}
                          </div>
                        </div>

                        {/* Saved Document Colors */}
                        {customSavedColors.length > 0 && (
                          <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 space-y-1.5">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400">
                              Saved Colors
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {customSavedColors.map(hex => (
                                <button
                                  key={`saved-${hex}`}
                                  type="button"
                                  title={hex}
                                  onClick={() => {
                                    setHexColorDraft(hex);
                                    updateSelectedBlockStyle({ color: hex });
                                  }}
                                  className="w-6 h-6 rounded-full border border-black/20 hover:scale-110 transition-transform cursor-pointer"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>,
                      document.body
                    )}

                  {/* PORTAL POPOVER 1B: MEDIA FILTER PRESETS */}
                  {isMediaFilterPopoverOpen &&
                    toolbarPopoverPos &&
                    typeof document !== 'undefined' &&
                    createPortal(
                      <div
                        onClick={e => e.stopPropagation()}
                        style={{
                          position: 'fixed',
                          top: `${toolbarPopoverPos.top}px`,
                          left: `${toolbarPopoverPos.left}px`,
                        }}
                        className="w-64 rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-2xl border border-velaza-200 dark:border-neutral-800 shadow-2xl p-3.5 space-y-2.5 z-[380] animate-fade-in"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-velaza-500">
                            Image Filter
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedBlockStyle({ mediaFilter: 'none' })
                            }
                            className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Reset
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {MEDIA_FILTER_OPTIONS.map(opt => {
                            const active =
                              (blockStyles[activeBlockId]?.mediaFilter || 'none') ===
                              opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  updateSelectedBlockStyle({ mediaFilter: opt.value })
                                }
                                className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                                    : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-800 dark:text-neutral-200 hover:border-velaza-300'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>,
                      document.body
                    )}

                  {/* PORTAL POPOVER 1C: MEDIA STROKE, CORNERS & SHADOW */}
                  {isMediaBorderPopoverOpen &&
                    toolbarPopoverPos &&
                    typeof document !== 'undefined' &&
                    createPortal(
                      <div
                        onClick={e => e.stopPropagation()}
                        style={{
                          position: 'fixed',
                          top: `${toolbarPopoverPos.top}px`,
                          left: `${toolbarPopoverPos.left}px`,
                        }}
                        className="w-72 rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-2xl border border-velaza-200 dark:border-neutral-800 shadow-2xl p-3.5 space-y-3 z-[380] animate-fade-in"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-velaza-500">
                            Stroke, Corners &amp; Shadow
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedBlockStyle({
                                strokeStyle: 'none',
                                strokeWidth: 0,
                                borderRadius: 0,
                                shadow: 'none',
                              })
                            }
                            className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Reset
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500">
                            Stroke Style
                          </span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {(['none', 'solid', 'dashed', 'dotted'] as const).map(st => (
                              <button
                                key={st}
                                type="button"
                                title={`Stroke: ${st}`}
                                onClick={() =>
                                  updateSelectedBlockStyle({
                                    strokeStyle: st,
                                    strokeWidth:
                                      st === 'none'
                                        ? 0
                                        : blockStyles[activeBlockId]?.strokeWidth || 2,
                                  })
                                }
                                className={`h-9 rounded-lg flex flex-col items-center justify-center gap-1 border cursor-pointer transition-colors ${
                                  (blockStyles[activeBlockId]?.strokeStyle || 'none') === st
                                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white'
                                    : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300'
                                }`}
                              >
                                {st === 'none' ? (
                                  <svg width="20" height="14" viewBox="0 0 20 14" fill="none">
                                    <circle cx="10" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" />
                                    <line x1="6.5" y1="10.5" x2="13.5" y2="3.5" stroke="currentColor" strokeWidth="1.5" />
                                  </svg>
                                ) : st === 'solid' ? (
                                  <svg width="24" height="14" viewBox="0 0 24 14" fill="none">
                                    <line x1="2" y1="7" x2="22" y2="7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                                  </svg>
                                ) : st === 'dashed' ? (
                                  <svg width="24" height="14" viewBox="0 0 24 14" fill="none">
                                    <line x1="2" y1="7" x2="22" y2="7" stroke="currentColor" strokeWidth="2.2" strokeDasharray="4 3" strokeLinecap="round" />
                                  </svg>
                                ) : (
                                  <svg width="24" height="14" viewBox="0 0 24 14" fill="none">
                                    <line x1="2" y1="7" x2="22" y2="7" stroke="currentColor" strokeWidth="2.4" strokeDasharray="0.5 4" strokeLinecap="round" />
                                  </svg>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>

                        {(blockStyles[activeBlockId]?.strokeStyle || 'none') !== 'none' && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-500">
                                Stroke Weight
                              </span>
                              <span className="text-[11px] font-mono font-bold tabular-nums">
                                {blockStyles[activeBlockId]?.strokeWidth || 2}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={1}
                              max={12}
                              value={blockStyles[activeBlockId]?.strokeWidth || 2}
                              onChange={e =>
                                updateSelectedBlockStyle(
                                  { strokeWidth: parseInt(e.target.value, 10) },
                                  true
                                )
                              }
                              className="w-full accent-neutral-950 dark:accent-white cursor-pointer h-1.5 rounded-full"
                            />
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-500">
                                Stroke Color
                              </span>
                              <input
                                type="color"
                                value={blockStyles[activeBlockId]?.strokeColor || '#065F46'}
                                onChange={e =>
                                  updateSelectedBlockStyle({ strokeColor: e.target.value })
                                }
                                className="w-7 h-6 rounded border border-velaza-200 cursor-pointer"
                              />
                            </div>
                          </div>
                        )}

                        <div className="space-y-1.5 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-velaza-500">
                              <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                                <path d="M3 13V7C3 4.79086 4.79086 3 7 3H13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                              </svg>
                              <span>Corner Radius</span>
                            </span>
                            <span className="text-[11px] font-mono font-bold tabular-nums">
                              {blockStyles[activeBlockId]?.borderRadius || 0}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={48}
                            value={blockStyles[activeBlockId]?.borderRadius || 0}
                            onChange={e =>
                              updateSelectedBlockStyle(
                                { borderRadius: parseInt(e.target.value, 10) },
                                true
                              )
                            }
                            className="w-full accent-neutral-950 dark:accent-white cursor-pointer h-1.5 rounded-full"
                          />
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-velaza-500">
                            <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                              <rect x="2" y="2" width="8.5" height="8.5" rx="2" stroke="currentColor" strokeWidth="1.5" />
                              <path d="M6 12.5H11.5C12.0523 12.5 12.5 12.0523 12.5 11.5V6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
                            </svg>
                            <span>Drop Shadow</span>
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(['none', 'soft', 'elevated'] as const).map(sh => (
                              <button
                                key={sh}
                                type="button"
                                onClick={() => updateSelectedBlockStyle({ shadow: sh })}
                                className={`py-1.5 rounded-lg text-[10px] font-bold capitalize border cursor-pointer flex items-center justify-center gap-1.5 ${
                                  (blockStyles[activeBlockId]?.shadow || 'none') === sh
                                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white'
                                    : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300'
                                }`}
                              >
                                <span
                                  className={`w-3 h-3 rounded-[3px] border border-current ${
                                    sh === 'soft'
                                      ? 'shadow-[2px_2px_0_rgba(0,0,0,0.25)]'
                                      : sh === 'elevated'
                                        ? 'shadow-[3px_3px_0_rgba(0,0,0,0.45)]'
                                        : ''
                                  }`}
                                />
                                <span>{sh}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>,
                      document.body
                    )}

                  {/* PORTAL POPOVER 2: SPACING (LETTER SPACING + LINE HEIGHT BLACK SLIDERS) */}
                  {isSpacingPopoverOpen &&
                    toolbarPopoverPos &&
                    typeof document !== 'undefined' &&
                    createPortal(
                      <div
                        onClick={e => e.stopPropagation()}
                        style={{
                          position: 'fixed',
                          top: `${toolbarPopoverPos.top}px`,
                          left: `${toolbarPopoverPos.left}px`,
                        }}
                        className="w-64 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-3.5 space-y-3.5 z-[380] animate-fade-in"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-wider text-velaza-500">
                              Letter Spacing
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono font-bold text-velaza-900 dark:text-white tabular-nums">
                                {(blockStyles[activeBlockId]?.letterSpacing ?? 0).toFixed(1)}px
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  resetBlockPropsToDefault(
                                    ['letterSpacing'],
                                    'letter spacing'
                                  )
                                }
                                className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={-2}
                            max={16}
                            step={0.5}
                            value={blockStyles[activeBlockId]?.letterSpacing ?? 0}
                            onChange={e =>
                              updateSelectedBlockStyle(
                                { letterSpacing: parseFloat(e.target.value) },
                                true
                              )
                            }
                            className="w-full accent-neutral-950 dark:accent-white cursor-pointer h-1.5 rounded-full"
                          />
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase tracking-wider text-velaza-500">
                              Line Spacing
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono font-bold text-velaza-900 dark:text-white tabular-nums">
                                {(blockStyles[activeBlockId]?.lineHeight ?? 1.4).toFixed(2)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  resetBlockPropsToDefault(
                                    ['lineHeight'],
                                    'line spacing'
                                  )
                                }
                                className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={0.8}
                            max={2.6}
                            step={0.05}
                            value={blockStyles[activeBlockId]?.lineHeight ?? 1.4}
                            onChange={e =>
                              updateSelectedBlockStyle(
                                { lineHeight: parseFloat(e.target.value) },
                                true
                              )
                            }
                            className="w-full accent-neutral-950 dark:accent-white cursor-pointer h-1.5 rounded-full"
                          />
                        </div>
                      </div>,
                      document.body
                    )}

                  {/* PORTAL POPOVER 3: OPACITY BLACK SLIDER */}
                  {isOpacityPopoverOpen &&
                    toolbarPopoverPos &&
                    typeof document !== 'undefined' &&
                    createPortal(
                      <div
                        onClick={e => e.stopPropagation()}
                        style={{
                          position: 'fixed',
                          top: `${toolbarPopoverPos.top}px`,
                          left: `${toolbarPopoverPos.left}px`,
                        }}
                        className="w-60 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-3.5 space-y-2 z-[380] animate-fade-in"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-velaza-500">
                            Opacity
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono font-bold text-velaza-900 dark:text-white tabular-nums">
                              {blockStyles[activeBlockId]?.opacity ?? 100}%
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                resetBlockPropsToDefault(['opacity'], 'opacity')
                              }
                              className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={blockStyles[activeBlockId]?.opacity ?? 100}
                          onChange={e =>
                            updateSelectedBlockStyle(
                              { opacity: parseInt(e.target.value, 10) },
                              true
                            )
                          }
                          className="w-full accent-neutral-950 dark:accent-white cursor-pointer h-1.5 rounded-full"
                        />
                      </div>,
                      document.body
                    )}

                  {/* PORTAL CONFIRMATION MODAL: UPDATE TEMPLATE SHOWING EXACT CHANGES */}
                  {isConfirmUpdateTemplateOpen &&
                    typeof document !== 'undefined' &&
                    createPortal(
                      <div
                        onClick={() => setIsConfirmUpdateTemplateOpen(false)}
                        className="fixed inset-0 z-[450] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
                      >
                        <div
                          onClick={e => e.stopPropagation()}
                          className="w-full max-w-md bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-5 space-y-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                                CONFIRM TEMPLATE UPDATE
                              </p>
                              <h3 className="text-base font-extrabold text-velaza-900 dark:text-white mt-0.5">
                                Update &ldquo;{selectedTemplate.name}&rdquo;?
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsConfirmUpdateTemplateOpen(false)}
                              className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800 p-3.5 space-y-2.5 max-h-56 overflow-y-auto">
                            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                              CHANGES TO BE SAVED ({pendingTemplateChanges.length})
                            </p>
                            {pendingTemplateChanges.length === 0 ? (
                              <p className="text-xs text-velaza-600 dark:text-neutral-400">
                                Current canvas typography, frame, and layout properties will be re-saved to this template.
                              </p>
                            ) : (
                              <div className="divide-y divide-velaza-200/60 dark:divide-neutral-800">
                                {pendingTemplateChanges.map(ch => (
                                  <div
                                    key={ch.field}
                                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                                  >
                                    <span className="font-bold text-velaza-700 dark:text-neutral-300 shrink-0">
                                      {ch.field}
                                    </span>
                                    <span className="text-right text-velaza-900 dark:text-white font-semibold truncate">
                                      {ch.after}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setIsConfirmUpdateTemplateOpen(false)}
                              className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={executeConfirmUpdateTemplate}
                              className="px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Confirm &amp; Update</span>
                            </button>
                          </div>
                        </div>
                      </div>,
                      document.body
                    )}
                </div>

                {/* CENTER INTERACTIVE CERTIFICATE CANVAS STAGE (Ctrl+Wheel Smooth Zoom) */}
                <div
                  ref={canvasWheelStageRef}
                  onClick={() => {
                    setEditingInlineBlockId(null);
                    setSelectedBlockId(null);
                    setSelectedBlockIds([]);
                    if (
                      !isMobileSheetCollapsed &&
                      typeof window !== 'undefined' &&
                      window.innerWidth < 1024
                    ) {
                      setIsMobileSheetCollapsed(true);
                    }
                  }}
                  className="flex-1 overflow-auto px-3 pb-4 sm:px-6 sm:pb-6 flex items-center justify-center custom-scrollbar"
                >
                  <div
                    onClick={e => e.stopPropagation()}
                    className="w-full max-w-5xl my-auto"
                  >
                    {renderCertificateCanvas(true)}
                  </div>
                </div>
              </div>

              {/* RIGHT-SIDE MUTUALLY EXCLUSIVE PANEL A: POSITION & LAYERS */}
              {isPositionDrawerOpen && (
                <div
                  onClick={e => e.stopPropagation()}
                  className="fixed inset-x-3 top-14 bottom-16 sm:left-auto sm:w-80 lg:static lg:inset-auto lg:w-80 lg:order-4 rounded-2xl lg:rounded-none bg-white/95 dark:bg-neutral-900/95 backdrop-blur-2xl border lg:border-0 lg:border-l border-velaza-200 dark:border-neutral-800 p-4 overflow-y-auto custom-scrollbar space-y-3.5 shrink-0 z-[260] lg:z-20 shadow-2xl transition-all duration-200"
                >
                  <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-2.5">
                    <span className="text-xs font-black uppercase tracking-wider text-velaza-900 dark:text-white flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-emerald-600" />
                      <span>Position &amp; Layers</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPositionDrawerOpen(false)}
                      className="p-1 rounded-lg text-velaza-400 hover:text-velaza-800 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Borderless Collapsible Position Section (Collapsed by default, Smooth Expand) */}
                  <div className="border-b border-velaza-100 dark:border-neutral-800 pb-2">
                    <button
                      type="button"
                      onClick={() => setIsPositionAccordionOpen(v => !v)}
                      className="w-full py-1.5 flex items-center justify-between text-xs font-extrabold text-velaza-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Move className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Position</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-velaza-500 transition-transform duration-200 ${
                          isPositionAccordionOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isPositionAccordionOpen && (
                      <div className="pt-2.5 pb-1 space-y-3 animate-fade-in">
                        {/* Arrange Order (Canva Icon + Name) */}
                        <div className="space-y-1.5">
                          <span className="block text-[10px] font-bold uppercase text-velaza-500">
                            Arrange Order
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedBlockStyle({
                                  zIndex: (blockStyles[activeBlockId]?.zIndex || 10) + 5,
                                })
                              }
                              className="px-2 py-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-velaza-100 dark:hover:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">Forward</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedBlockStyle({
                                  zIndex: Math.max(
                                    1,
                                    (blockStyles[activeBlockId]?.zIndex || 10) - 5
                                  ),
                                })
                              }
                              className="px-2 py-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-velaza-100 dark:hover:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">Backward</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedBlockStyle({ zIndex: 90 })
                              }
                              className="px-2 py-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-velaza-100 dark:hover:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <ChevronsUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">To Front</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedBlockStyle({ zIndex: 2 })
                              }
                              className="px-2 py-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-velaza-100 dark:hover:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <ChevronsDown className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">To Back</span>
                            </button>
                          </div>
                        </div>

                        {/* Align to Page (Canva Icon + Name, Ctrl+Click Resets) */}
                        <div className="space-y-1.5">
                          <span className="block text-[10px] font-bold uppercase text-velaza-500">
                            Align to Page
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(
                              [
                                { label: 'Top', icon: AlignStartHorizontal, patch: { y: -60 }, resetKey: 'y' as const },
                                { label: 'Left', icon: AlignStartVertical, patch: { x: -140 }, resetKey: 'x' as const },
                                { label: 'Middle', icon: AlignCenterHorizontal, patch: { y: 0 }, resetKey: 'y' as const },
                                { label: 'Center', icon: AlignCenterVertical, patch: { x: 0 }, resetKey: 'x' as const },
                                { label: 'Bottom', icon: AlignEndHorizontal, patch: { y: 60 }, resetKey: 'y' as const },
                                { label: 'Right', icon: AlignEndVertical, patch: { x: 140 }, resetKey: 'x' as const },
                              ] as const
                            ).map(al => {
                              const AlIcon = al.icon;
                              return (
                                <button
                                  key={al.label}
                                  type="button"
                                  title={`${al.label} (Ctrl+Click to reset)`}
                                  onClick={e => {
                                    if (e.ctrlKey || e.metaKey) {
                                      resetBlockPropsToDefault([al.resetKey], al.label.toLowerCase());
                                      return;
                                    }
                                    updateSelectedBlockStyle(al.patch);
                                  }}
                                  className="px-2 py-1.5 rounded-lg bg-white dark:bg-neutral-900 hover:bg-velaza-100 dark:hover:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <AlIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>{al.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Transform Numeric Controls */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase text-velaza-500 truncate">
                              Transform ({BLOCK_LABELS[activeBlockId]})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                resetBlockPropsToDefault(
                                  ['x', 'y', 'rotation', 'boxWidth', 'boxHeight'],
                                  'transform'
                                )
                              }
                              className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            <div>
                              <span className="block text-[9px] font-bold text-velaza-500 mb-0.5">X</span>
                              <input
                                type="number"
                                value={blockStyles[activeBlockId]?.x || 0}
                                onChange={e =>
                                  updateSelectedBlockStyle({
                                    x: parseInt(e.target.value, 10) || 0,
                                  })
                                }
                                className="w-full px-2 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold tabular-nums"
                              />
                            </div>
                            <div>
                              <span className="block text-[9px] font-bold text-velaza-500 mb-0.5">Y</span>
                              <input
                                type="number"
                                value={blockStyles[activeBlockId]?.y || 0}
                                onChange={e =>
                                  updateSelectedBlockStyle({
                                    y: parseInt(e.target.value, 10) || 0,
                                  })
                                }
                                className="w-full px-2 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold tabular-nums"
                              />
                            </div>
                            <div>
                              <span className="block text-[9px] font-bold text-velaza-500 mb-0.5">Rotate °</span>
                              <input
                                type="number"
                                value={blockStyles[activeBlockId]?.rotation || 0}
                                onChange={e =>
                                  updateSelectedBlockStyle({
                                    rotation: parseInt(e.target.value, 10) || 0,
                                  })
                                }
                                className="w-full px-2 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold tabular-nums"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Canvas Layers (Open by Default — 6-dot Drag Handle Only, Live Text/Image Preview, Photoshop Eye Icon) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-velaza-500">
                        Canvas Layers ({layerOrder.length})
                      </span>
                      <span className="text-[9px] text-velaza-400">
                        Drag ⋮⋮ to reorder
                      </span>
                    </div>
                    <div className="space-y-1">
                      {layerOrder.map(id => {
                        const st = blockStyles[id] || DEFAULT_BLOCK_STYLES[id];
                        const isSel = selectedBlockId === id;
                        const isDraggingThis = pointerDraggingLayerId === id;
                        const isDropTarget =
                          pointerDraggingLayerId !== null &&
                          pointerOverLayerId === id &&
                          pointerDraggingLayerId !== id;
                        const preview = getLayerPreviewMeta(id);
                        return (
                          <div
                            key={`layer-${id}`}
                            data-layer-row-id={id}
                            className={`px-2 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-all duration-150 select-none ${
                              isDraggingThis
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/40 scale-[1.02] shadow-lg z-10'
                                : isDropTarget
                                  ? 'border-t-2 border-t-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 border-velaza-200 dark:border-neutral-800'
                                  : isSel
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                    : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-800 dark:text-neutral-200 hover:border-velaza-300 dark:hover:border-neutral-700'
                            } ${st.hidden ? 'opacity-55' : ''}`}
                          >
                            {/* 6-Dot Drag Handle — Smooth Pointer-Driven Reordering (Strictly From 6-Dot Handle Only) */}
                            <span
                              onPointerDown={e => {
                                e.preventDefault();
                                e.stopPropagation();
                                triggerHaptic(6);
                                setPointerDraggingLayerId(id);
                                setDraggingLayerId(id);
                              }}
                              title="Drag to reorder layer"
                              className="p-0.5 cursor-grab active:cursor-grabbing opacity-65 hover:opacity-100 shrink-0 touch-none"
                            >
                              <GripVertical className="w-3.5 h-3.5" />
                            </span>

                            {/* Live Layer Preview (Thumbnail for images, actual text for text blocks) */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBlockId(id);
                                setSelectedBlockIds([id]);
                              }}
                              className="flex-1 min-w-0 text-left flex items-center gap-1.5 cursor-pointer"
                            >
                              {preview.thumbUrl && (
                                <img
                                  src={preview.thumbUrl}
                                  alt={preview.text}
                                  className="h-5 w-7 object-contain rounded bg-white/80 p-0.5 shrink-0 border border-black/10"
                                />
                              )}
                              <span className="truncate text-[11px]">
                                {preview.text}
                              </span>
                            </button>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setBlockStyles(prev => ({
                                    ...prev,
                                    [id]: { ...prev[id], locked: !prev[id]?.locked },
                                  }))
                                }
                                title={st.locked ? 'Unlock Layer' : 'Lock Layer'}
                                className="p-1 rounded hover:bg-black/10 cursor-pointer"
                              >
                                {st.locked ? (
                                  <Lock className="w-3 h-3" />
                                ) : (
                                  <Unlock className="w-3 h-3 opacity-55" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  pushHistorySnapshot(blockStyles);
                                  setBlockStyles(prev => ({
                                    ...prev,
                                    [id]: { ...prev[id], hidden: !prev[id]?.hidden },
                                  }));
                                }}
                                title={st.hidden ? 'Show Layer' : 'Hide Layer'}
                                aria-label={st.hidden ? 'Show Layer' : 'Hide Layer'}
                                className="p-1 rounded hover:bg-black/10 cursor-pointer"
                              >
                                {st.hidden ? (
                                  <EyeOff className="w-3.5 h-3.5 opacity-60" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {/* Base Certificate Frame / Artwork Layer */}
                      <div className="px-2.5 py-1.5 rounded-xl border border-dashed border-velaza-300 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 flex items-center justify-between text-[11px] font-bold text-velaza-600 dark:text-neutral-400">
                        <span className="truncate">
                          {canvaBackgroundUrl
                            ? canvaImportedFileName || 'Custom Artwork'
                            : activeBorderPreset.label}
                        </span>
                        <span className="text-[9px] uppercase font-extrabold shrink-0">
                          Base
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* RIGHT-SIDE MUTUALLY EXCLUSIVE PANEL B: SHARE & DOWNLOAD SLIDE-OVER (Fixed Right/Full Drawer on Mobile — Never Clips Download) */}
              {isShareModalOpen && (
                <>
                  <div
                    onClick={() => setIsShareModalOpen(false)}
                    className="fixed inset-0 bg-black/30 backdrop-blur-[2px] z-[265] lg:hidden"
                  />
                  <div
                    onClick={e => e.stopPropagation()}
                    className="fixed inset-x-2.5 top-14 bottom-2.5 sm:left-auto sm:right-3 sm:w-96 lg:static lg:inset-auto lg:w-96 lg:order-4 rounded-2xl lg:rounded-none bg-white/95 dark:bg-neutral-900/95 backdrop-blur-2xl border lg:border-0 lg:border-l border-velaza-200 dark:border-neutral-800 flex flex-col shrink-0 z-[270] lg:z-20 shadow-2xl transition-all duration-200 overflow-hidden"
                  >
                  <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <Share2 className="w-4 h-4 text-velaza-700 dark:text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <h3 className="text-xs font-black uppercase tracking-wider text-velaza-900 dark:text-white truncate">
                          Share &amp; Download
                        </h3>
                        <p className="text-[10px] text-velaza-500 dark:text-neutral-400 truncate">
                          {recipientsQueue.length === 1
                            ? currentRecipient.name
                            : `${recipientsQueue.length} recipients queued`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsShareModalOpen(false)}
                      className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-800 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div
                    ref={shareDrawerBodyRef}
                    className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4"
                  >
                    {/* People With Access */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <label className="text-[10px] font-black uppercase tracking-wider text-velaza-500">
                          People With Access
                        </label>
                        <div className="inline-flex rounded-lg bg-velaza-100 dark:bg-neutral-800 p-0.5 text-[10px] font-bold">
                          <button
                            type="button"
                            onClick={() => setShareLinkAccess('ADDED_ONLY')}
                            className={`px-2 py-0.5 rounded-md cursor-pointer ${
                              shareLinkAccess === 'ADDED_ONLY'
                                ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                                : 'text-velaza-500'
                            }`}
                          >
                            Added
                          </button>
                          <button
                            type="button"
                            onClick={() => setShareLinkAccess('ANYONE_LINK')}
                            className={`px-2 py-0.5 rounded-md cursor-pointer ${
                              shareLinkAccess === 'ANYONE_LINK'
                                ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                                : 'text-velaza-500'
                            }`}
                          >
                            Link
                          </button>
                        </div>
                      </div>
                      <div className="relative">
                        <div className="flex items-center gap-1.5">
                          <div className="relative flex-1 min-w-0">
                            <input
                              type="text"
                              value={shareAccessEmail}
                              onFocus={() => setIsShareMemberDropdownOpen(true)}
                              onChange={e => {
                                setShareAccessEmail(e.target.value);
                                setIsShareMemberDropdownOpen(true);
                              }}
                              placeholder="Search member or email..."
                              className="w-full h-10 px-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                            />
                            {isShareMemberDropdownOpen && (
                              <div className="absolute left-0 right-0 top-full mt-1 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-xl max-h-44 overflow-y-auto custom-scrollbar z-40 p-1 space-y-0.5">
                                {(() => {
                                  const q = shareAccessEmail.trim().toLowerCase();
                                  const filtered = members
                                    .filter(m => !m.isArchived)
                                    .filter(
                                      m =>
                                        !q ||
                                        m.name.toLowerCase().includes(q) ||
                                        (m.email || '').toLowerCase().includes(q)
                                    )
                                    .slice(0, 8);
                                  if (filtered.length === 0) {
                                    return (
                                      <p className="px-2.5 py-2 text-[11px] text-velaza-400">
                                        Type any email address to add
                                      </p>
                                    );
                                  }
                                  return filtered.map(m => {
                                    const hasEmail = Boolean(m.email && m.email.trim());
                                    return (
                                      <button
                                        key={`share-mem-${m.id}`}
                                        type="button"
                                        onClick={() => {
                                          if (!hasEmail) {
                                            showToast(
                                              `${m.name} has no email address on file`
                                            );
                                            return;
                                          }
                                          setShareAccessEmail(`${m.name} (${m.email})`);
                                          setIsShareMemberDropdownOpen(false);
                                        }}
                                        className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                                          hasEmail
                                            ? 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-900 dark:text-white cursor-pointer'
                                            : 'opacity-70 bg-amber-50/40 dark:bg-amber-950/20 text-velaza-600 dark:text-neutral-400 cursor-not-allowed'
                                        }`}
                                      >
                                        <div className="min-w-0">
                                          <p className="font-bold truncate">{m.name}</p>
                                          <p className="text-[10px] text-velaza-400 truncate">
                                            {hasEmail ? m.email : 'No email address'}
                                          </p>
                                        </div>
                                        {!hasEmail && (
                                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-[9px] font-bold shrink-0">
                                            <AlertCircle className="w-2.5 h-2.5" />
                                            No email
                                          </span>
                                        )}
                                      </button>
                                    );
                                  });
                                })()}
                              </div>
                            )}
                          </div>
                          <div className="w-24 shrink-0">
                            <CustomSelect
                              value={shareNewRole}
                              onChange={v =>
                                setShareNewRole(v as 'Editor' | 'Viewer' | 'Comment')
                              }
                              buttonClassName="!h-10 !py-0"
                              options={[
                                { value: 'Editor', label: 'Editor' },
                                { value: 'Comment', label: 'Comment' },
                                { value: 'Viewer', label: 'Viewer' },
                              ]}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (!shareAccessEmail.trim()) return;
                              setShareAccessList(prev => [
                                ...prev,
                                { name: shareAccessEmail.trim(), role: shareNewRole },
                              ]);
                              showToast(`Added ${shareAccessEmail.trim()} (${shareNewRole})`);
                              setShareAccessEmail('');
                              setIsShareMemberDropdownOpen(false);
                            }}
                            className="h-10 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0 inline-flex items-center justify-center"
                          >
                            Add
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {shareAccessList.map((person, i) => (
                          <div
                            key={`access-${i}`}
                            className="px-2.5 py-1.5 rounded-xl bg-velaza-50/80 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-bold text-velaza-900 dark:text-white truncate">
                              {person.name}
                            </span>
                            <div className="w-24 shrink-0">
                              <CustomSelect
                                value={person.role === 'Can Comment' ? 'Comment' : person.role}
                                onChange={val =>
                                  setShareAccessList(prev =>
                                    prev.map((p, idx) =>
                                      idx === i ? { ...p, role: val } : p
                                    )
                                  )
                                }
                                options={[
                                  { value: 'Editor', label: 'Editor' },
                                  { value: 'Comment', label: 'Comment' },
                                  { value: 'Viewer', label: 'Viewer' },
                                ]}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* File Format (Simplified: PDF, PNG, JPG) */}
                    <div className="space-y-2.5 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-velaza-500 mb-1">
                          File Format
                        </label>
                        <CustomSelect
                          value={downloadFormat}
                          onChange={val => {
                            const nextFmt = val as 'PDF' | 'PNG' | 'JPG';
                            setDownloadFormat(nextFmt);
                            if (nextFmt === 'PDF') {
                              setDownloadColorProfile(
                                pdfSubMode === 'PRINT' ? 'CMYK' : 'RGB'
                              );
                            }
                          }}
                          options={[
                            { value: 'PDF', label: 'PDF' },
                            { value: 'PNG', label: 'PNG' },
                            { value: 'JPG', label: 'JPG' },
                          ]}
                        />
                      </div>

                      {/* PDF Sub-Mode Switch (Print | Digital) */}
                      {downloadFormat === 'PDF' && (
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-wider text-velaza-500 mb-1">
                            PDF Purpose
                          </label>
                          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-velaza-100 dark:bg-neutral-800">
                            <button
                              type="button"
                              onClick={() => {
                                setPdfSubMode('PRINT');
                                setDownloadColorProfile('CMYK');
                              }}
                              className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                pdfSubMode === 'PRINT'
                                  ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                                  : 'text-velaza-600 dark:text-neutral-400'
                              }`}
                            >
                              Print
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPdfSubMode('DIGITAL');
                                setDownloadColorProfile('RGB');
                              }}
                              className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                pdfSubMode === 'DIGITAL'
                                  ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                                  : 'text-velaza-600 dark:text-neutral-400'
                              }`}
                            >
                              Digital
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Color Profile — Shown ONLY for PDF */}
                      {downloadFormat === 'PDF' && (
                        <div>
                          <label className="block text-[10px] font-black uppercase tracking-wider text-velaza-500 mb-1">
                            Color Profile
                          </label>
                          <CustomSelect
                            value={pdfSubMode === 'DIGITAL' ? 'RGB' : downloadColorProfile}
                            onChange={val => setDownloadColorProfile(val as 'RGB' | 'CMYK')}
                            options={
                              pdfSubMode === 'PRINT'
                                ? [
                                    { value: 'CMYK', label: 'CMYK (Print Press)' },
                                    { value: 'RGB', label: 'RGB (Standard)' },
                                  ]
                                : [{ value: 'RGB', label: 'RGB (Digital Screens)' }]
                            }
                          />
                        </div>
                      )}
                    </div>

                    {/* Recipient / Page Selection */}
                    <div className="space-y-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                      <label className="block text-[10px] font-black uppercase tracking-wider text-velaza-500">
                        Recipients to Export ({recipientsQueue.length} added)
                      </label>
                      <CustomSelect
                        value={exportPageMode}
                        onChange={val => {
                          const mode = val as 'ALL' | 'CURRENT' | 'CUSTOM';
                          setExportPageMode(mode);
                          if (mode === 'CUSTOM' && selectedExportRecipientIds.length === 0) {
                            setSelectedExportRecipientIds(recipientsQueue.map(r => r.id));
                          }
                        }}
                        options={[
                          {
                            value: 'ALL',
                            label: `All Added Recipients (${recipientsQueue.length})`,
                          },
                          {
                            value: 'CURRENT',
                            label: `Current (${currentRecipient.name})`,
                          },
                          {
                            value: 'CUSTOM',
                            label: 'Select Specific Recipients',
                          },
                        ]}
                      />

                      {exportPageMode === 'CUSTOM' && (
                        <div className="p-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-1 max-h-36 overflow-y-auto custom-scrollbar">
                          {recipientsQueue.map(rec => {
                            const checked = selectedExportRecipientIds.includes(rec.id);
                            return (
                              <button
                                key={`exp-rec-${rec.id}`}
                                type="button"
                                onClick={() =>
                                  setSelectedExportRecipientIds(prev =>
                                    prev.includes(rec.id)
                                      ? prev.filter(id => id !== rec.id)
                                      : [...prev, rec.id]
                                  )
                                }
                                className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold flex items-center justify-between gap-2 cursor-pointer ${
                                  checked
                                    ? 'bg-emerald-600 text-white'
                                    : 'hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                                }`}
                              >
                                <span className="truncate">{rec.name}</span>
                                <span className="text-[10px] shrink-0">
                                  {checked ? '✓' : ''}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Strict Format-Relevant Export Options */}
                    <div className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                      <span className="block text-[10px] font-black uppercase tracking-wider text-velaza-500">
                        Export Options ({downloadFormat === 'PDF' ? `PDF ${pdfSubMode}` : downloadFormat})
                      </span>
                      {(downloadFormat === 'PDF' && pdfSubMode === 'PRINT'
                        ? [
                            {
                              label: 'Crop Marks & Bleed (3mm)',
                              checked: cropMarksBleed,
                              onToggle: () => setCropMarksBleed(v => !v),
                            },
                            {
                              label: 'Flatten PDF Layers',
                              checked: flattenPdf,
                              onToggle: () => setFlattenPdf(v => !v),
                            },
                            {
                              label: 'Include Registry Log',
                              checked: includeNotes,
                              onToggle: () => setIncludeNotes(v => !v),
                            },
                          ]
                        : downloadFormat === 'PDF' && pdfSubMode === 'DIGITAL'
                          ? [
                              {
                                label: 'Include Registry Log',
                                checked: includeNotes,
                                onToggle: () => setIncludeNotes(v => !v),
                              },
                            ]
                          : downloadFormat === 'PNG'
                            ? [
                                {
                                  label: 'Transparent Background',
                                  checked: transparentBg,
                                  onToggle: () => setTransparentBg(v => !v),
                                },
                                {
                                  label: 'High Quality 300 DPI',
                                  checked: highQualityMode,
                                  onToggle: () => setHighQualityMode(v => !v),
                                },
                              ]
                            : [
                                {
                                  label: 'High Quality 300 DPI',
                                  checked: highQualityMode,
                                  onToggle: () => setHighQualityMode(v => !v),
                                },
                              ]
                      ).map(sw => (
                        <div
                          key={sw.label}
                          className="flex items-center justify-between gap-3"
                        >
                          <span className="text-xs font-semibold text-velaza-800 dark:text-neutral-200">
                            {sw.label}
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={sw.checked}
                            onClick={sw.onToggle}
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                              sw.checked
                                ? 'bg-emerald-600'
                                : 'bg-stone-300 dark:bg-neutral-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                sw.checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
                              }`}
                            />
                          </button>
                        </div>
                      ))}
                      {(downloadFormat === 'PNG' || downloadFormat === 'JPG') && (
                        <div className="pt-2 border-t border-velaza-200/70 dark:border-neutral-800 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-velaza-800 dark:text-neutral-200">
                              Export Quality
                            </span>
                            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {exportImageQuality}%
                              {exportImageQuality >= 90
                                ? ' · Ultra HD'
                                : exportImageQuality >= 75
                                  ? ' · High'
                                  : ' · Standard'}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={50}
                            max={100}
                            step={1}
                            value={exportImageQuality}
                            onChange={e =>
                              setExportImageQuality(parseInt(e.target.value, 10))
                            }
                            className="w-full accent-emerald-600 cursor-pointer h-1.5 rounded-lg"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Responsive Footer: Link | WhatsApp | Print | Download — Always 100% Visible on Mobile & Desktop */}
                  <div className="px-3 py-2.5 border-t border-velaza-100 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-950/70 grid grid-cols-3 sm:flex sm:items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/certificates/${encodeURIComponent(currentRecipient.certificateNumber)}?access=${shareLinkAccess.toLowerCase()}`;
                        if (typeof navigator !== 'undefined' && navigator.clipboard) {
                          navigator.clipboard.writeText(shareUrl).catch(() => {});
                        }
                        showToast('Copied certificate link');
                      }}
                      title="Copy Share Link"
                      className="h-9 sm:h-8 px-2 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-800 dark:text-white inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5 text-velaza-700 dark:text-emerald-400 shrink-0" />
                      <span>Link</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const msg = `Grace and peace ${currentRecipient.name}! Your ${selectedTemplate.name} (${currentRecipient.certificateNumber}) from ${branding.churchName} is ready.`;
                        if (typeof navigator !== 'undefined' && navigator.clipboard) {
                          navigator.clipboard.writeText(msg).catch(() => {});
                        }
                        showToast('Copied WhatsApp message');
                      }}
                      title="Copy WhatsApp Message"
                      className="h-9 sm:h-8 px-2 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-800 dark:text-white inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 text-velaza-700 dark:text-emerald-400 shrink-0" />
                      <span>WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsShareModalOpen(false);
                        handleIssueAndPrintAll();
                      }}
                      className="h-9 sm:h-8 px-2 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 shrink-0" />
                      <span>Print</span>
                    </button>
                    <button
                      type="button"
                      disabled={isExportingFile}
                      onClick={handleDirectCertificateExport}
                      className="col-span-3 sm:col-span-1 sm:flex-1 h-10 sm:h-8 px-3 rounded-xl sm:rounded-lg bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs sm:text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>{isExportingFile ? 'Exporting...' : `Download ${downloadFormat}`}</span>
                    </button>
                  </div>
                </div>
                </>
              )}

              {/* MOBILE & TABLET (< 1024px) CANVA-STYLE UNBOXED HORIZONTALLY SCROLLABLE BOTTOM BAR */}
              <div className="lg:hidden order-3 shrink-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border-t border-velaza-200 dark:border-neutral-800 shadow-[0_-6px_20px_rgba(0,0,0,0.08)] z-20">
                <div className="px-2 py-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth">
                  {(
                    [
                      { id: 'TEMPLATE', label: 'Templates', icon: LayoutTemplate },
                      { id: 'RECIPIENT', label: 'Recipient', icon: Users },
                      { id: 'TEXT_STYLE', label: 'Text', icon: Type },
                      { id: 'WORDING', label: 'Wording', icon: BookOpen },
                      { id: 'BRANDING', label: 'Logo & Sig', icon: Award },
                      { id: 'BACKGROUND', label: 'Background', icon: ImageIcon },
                      { id: 'CANVA', label: 'Canva', icon: Sparkles },
                      { id: 'SETTINGS', label: 'Settings', icon: Settings },
                    ] as const
                  ).map(tab => {
                    const Icon = tab.icon;
                    const active =
                      mobileStudioTab === tab.id && !isMobileSheetCollapsed;
                    return (
                      <button
                        key={`fs-${tab.id}`}
                        type="button"
                        onClick={() => {
                          if (
                            mobileStudioTab === tab.id &&
                            !isMobileSheetCollapsed
                          ) {
                            setIsMobileSheetCollapsed(true);
                          } else {
                            setMobileStudioTab(tab.id);
                            setIsMobileSheetCollapsed(false);
                          }
                        }}
                        className={`relative min-w-[74px] py-2 px-3 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                          active
                            ? 'text-velaza-900 dark:text-emerald-400 bg-velaza-100/75 dark:bg-emerald-950/40'
                            : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px] shrink-0" />
                        <span className="whitespace-nowrap leading-none">{tab.label}</span>
                        {active && (
                          <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full bg-velaza-800 dark:bg-emerald-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* FLOATING RIGHT-CLICK CONTEXT MENU PORTAL (Copy, Duplicate, Paste, Reset, Hide/Delete) */}
            {contextMenu && (
              <div
                onClick={e => e.stopPropagation()}
                style={{
                  position: 'fixed',
                  left: Math.min(
                    contextMenu.x,
                    typeof window !== 'undefined' ? window.innerWidth - 210 : contextMenu.x
                  ),
                  top: Math.min(
                    contextMenu.y,
                    typeof window !== 'undefined' ? window.innerHeight - 220 : contextMenu.y
                  ),
                  zIndex: 350,
                }}
                className="w-48 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-1.5 space-y-0.5 text-xs font-bold text-velaza-800 dark:text-neutral-200"
              >
                <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-velaza-400 truncate border-b border-velaza-100 dark:border-neutral-800 mb-0.5">
                  {contextMenu.blockId ? BLOCK_LABELS[contextMenu.blockId] : 'Canvas'}
                </div>
                {contextMenu.blockId && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        handleCopyBlockStyle(contextMenu.blockId);
                        setContextMenu(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Copy className="w-3.5 h-3.5 text-velaza-500" />
                        <span>Copy Style</span>
                      </span>
                      <span className="text-[10px] text-velaza-400">Ctrl+C</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleDuplicateBlockOffset(contextMenu.blockId);
                        setContextMenu(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5 text-velaza-500" />
                        <span>Duplicate</span>
                      </span>
                      <span className="text-[10px] text-velaza-400">Ctrl+D</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handlePasteBlockStyle(contextMenu.blockId);
                        setContextMenu(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ClipboardPaste className="w-3.5 h-3.5 text-velaza-500" />
                        <span>Paste Style</span>
                      </span>
                      <span className="text-[10px] text-velaza-400">Ctrl+V</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBlockId(contextMenu.blockId);
                        setSelectedBlockIds(contextMenu.blockId ? [contextMenu.blockId] : []);
                        resetBlockPropsToDefault(['x', 'y', 'rotation'], 'position');
                        setContextMenu(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-velaza-500" />
                      <span>Reset Position</span>
                    </button>
                    <div className="my-0.5 border-t border-velaza-100 dark:border-neutral-800" />
                    <button
                      type="button"
                      onClick={() => {
                        handleHideOrDeleteBlock(contextMenu.blockId);
                        setContextMenu(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete / Hide</span>
                      </span>
                      <span className="text-[10px] opacity-70">Del</span>
                    </button>
                  </>
                )}
                {!contextMenu.blockId && (
                  <button
                    type="button"
                    onClick={() => {
                      handlePasteArtworkFromClipboard();
                      setContextMenu(null);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Paste Artwork</span>
                  </button>
                )}
              </div>
            )}
          </div>,
          document.body
        )}

      {/* 2-COLUMN FULL-SCREEN CREATE / EDIT TEMPLATE WORKSPACE (z-[250] — stays above Editor so Back/Save returns to Editor) */}
      {isTemplateCreatorOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[250] bg-velaza-50 dark:bg-neutral-950 flex flex-col animate-fade-in">
            {/* Top Workspace Header */}
            <div className="shrink-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border-b border-velaza-200 dark:border-neutral-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsTemplateCreatorOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{isFullScreenPreviewOpen ? 'Back to Editor' : 'Back'}</span>
                </button>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white truncate">
                    {editingTemplateId ? 'Edit Certificate Template' : 'Create Certificate Template'}
                  </h2>
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate hidden sm:block">
                    Configure wording, field switches, frame style, and reusable church artwork
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveTemplateWorkspace}
                className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{editingTemplateId ? 'Save Changes' : 'Create Template'}</span>
              </button>
            </div>

            {/* Two-Column Body */}
            <form
              onSubmit={handleSaveTemplateWorkspace}
              className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6"
            >
              <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* LEFT COLUMN: Wording, Variables, Bible Grid, & Field Switches */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 space-y-4 shadow-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-velaza-500 mb-1">
                          Template Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={tplFormName}
                          onChange={e => setTplFormName(e.target.value)}
                          placeholder="e.g. Easter Baptism Honor..."
                          className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[10px] font-black uppercase tracking-wider text-velaza-500">
                            Category
                          </label>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryKey(null);
                                setIsAddingCategory(prev => !prev);
                              }}
                              className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              {isAddingCategory ? 'Cancel' : '+ New'}
                            </button>
                            {!isAddingCategory && (
                              <ActionMenu
                                items={[
                                  {
                                    label: 'Edit Selected Category',
                                    icon: <Edit3 className="w-3.5 h-3.5" />,
                                    onClick: () => {
                                      const curr = customCertCategories.find(
                                        c => c.value === tplFormCategory
                                      );
                                      setEditingCategoryKey(tplFormCategory);
                                      setEditingCategoryLabel(curr?.label || tplFormCategory);
                                    },
                                  },
                                  ...(customCertCategories.length > 1
                                    ? [
                                        {
                                          label: 'Delete Selected Category',
                                          icon: <Trash2 className="w-3.5 h-3.5" />,
                                          variant: 'danger' as const,
                                          onClick: () => {
                                            const next = customCertCategories.filter(
                                              c => c.value !== tplFormCategory
                                            );
                                            saveCustomCertCategories(next);
                                            if (next[0]) setTplFormCategory(next[0].value);
                                            showToast('Category deleted');
                                          },
                                        },
                                      ]
                                    : []),
                                ]}
                              />
                            )}
                          </div>
                        </div>
                        {isAddingCategory ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={newCategoryInput}
                              onChange={e => setNewCategoryInput(e.target.value)}
                              placeholder="New category..."
                              className="flex-1 px-2.5 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newCategoryInput.trim()) return;
                                const key = newCategoryInput
                                  .trim()
                                  .toUpperCase()
                                  .replace(/[^A-Z0-9]+/g, '_');
                                const next = [
                                  ...customCertCategories,
                                  { value: key, label: newCategoryInput.trim() },
                                ];
                                saveCustomCertCategories(next);
                                setTplFormCategory(key);
                                setNewCategoryInput('');
                                setIsAddingCategory(false);
                              }}
                              className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Add
                            </button>
                          </div>
                        ) : editingCategoryKey ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingCategoryLabel}
                              onChange={e => setEditingCategoryLabel(e.target.value)}
                              placeholder="Rename category..."
                              className="flex-1 px-2.5 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const clean = editingCategoryLabel.trim();
                                if (clean) {
                                  saveCustomCertCategories(
                                    customCertCategories.map(c =>
                                      c.value === editingCategoryKey
                                        ? { ...c, label: clean }
                                        : c
                                    )
                                  );
                                  showToast(`Category renamed to "${clean}"`);
                                }
                                setEditingCategoryKey(null);
                              }}
                              className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCategoryKey(null)}
                              className="px-2 py-2 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-xs font-bold cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <CustomSelect
                            value={tplFormCategory}
                            onChange={setTplFormCategory}
                            options={customCertCategories}
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-velaza-500 mb-1">
                          Header Subtitle
                        </label>
                        <input
                          type="text"
                          value={tplFormSubtitle}
                          onChange={e => setTplFormSubtitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-velaza-500 mb-1">
                          Introductory Line
                        </label>
                        <input
                          type="text"
                          value={tplFormIntroLine}
                          onChange={e => setTplFormIntroLine(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-black uppercase tracking-wider text-velaza-500">
                          Certificate Citation &amp; Variables
                        </label>
                        <VariableInsertDropdown
                          onInsert={(token: string) =>
                            setTplFormBody(prev => `${prev} ${token}`)
                          }
                          builtInVariables={[
                            { label: 'Member Name', token: '{{memberName}}' },
                            { label: 'Date of Birth', token: '{{dob}}' },
                            { label: 'Baptism Date', token: '{{baptismDate}}' },
                            { label: 'Event Date', token: '{{eventDate}}' },
                            { label: 'Issued Date', token: '{{issuedDate}}' },
                            { label: 'Parents Names', token: '{{parentsNames}}' },
                            { label: 'Church Name', token: '{{churchName}}' },
                          ]}
                        />
                      </div>
                      <textarea
                        rows={4}
                        value={tplFormBody}
                        onChange={e => setTplFormBody(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black uppercase tracking-wider text-velaza-500">
                          Default Scripture ({effectiveBibleLanguage} · {effectiveBibleVersion})
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowBiblePicker(prev => !prev)}
                          className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          {showBiblePicker ? 'Hide 66-Book Picker' : 'Browse 66 Books (OT / NT)'}
                        </button>
                      </div>
                      {showBiblePicker && (
                        <div className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-velaza-200/70 dark:bg-neutral-900">
                            <button
                              type="button"
                              onClick={() => {
                                setBibleTestamentTab('OT');
                                if (ALL_66_BIBLE_BOOKS.findIndex(b => b.name === selectedBibleBook) >= 39) {
                                  setSelectedBibleBook(ALL_66_BIBLE_BOOKS[0].name);
                                  setSelectedBibleChapter('1');
                                  setSelectedBibleVerse('1');
                                }
                              }}
                              className={`py-1 rounded-md text-[10px] font-extrabold cursor-pointer ${
                                bibleTestamentTab === 'OT'
                                  ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-2xs'
                                  : 'text-velaza-600 dark:text-neutral-400'
                              }`}
                            >
                              Old Testament (39)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setBibleTestamentTab('NT');
                                if (ALL_66_BIBLE_BOOKS.findIndex(b => b.name === selectedBibleBook) < 39) {
                                  setSelectedBibleBook(ALL_66_BIBLE_BOOKS[39].name);
                                  setSelectedBibleChapter('1');
                                  setSelectedBibleVerse('1');
                                }
                              }}
                              className={`py-1 rounded-md text-[10px] font-extrabold cursor-pointer ${
                                bibleTestamentTab === 'NT'
                                  ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-2xs'
                                  : 'text-velaza-600 dark:text-neutral-400'
                              }`}
                            >
                              New Testament (27)
                            </button>
                          </div>
                          <CustomSelect
                            value={selectedBibleBook}
                            onChange={bk => {
                              setSelectedBibleBook(bk);
                              setSelectedBibleChapter('1');
                              setSelectedBibleVerse('1');
                            }}
                            options={(bibleTestamentTab === 'OT'
                              ? ALL_66_BIBLE_BOOKS.slice(0, 39)
                              : ALL_66_BIBLE_BOOKS.slice(39)
                            ).map(b => ({
                              value: b.name,
                              label: `${b.name} (${b.chapters})`,
                            }))}
                          />
                          <div className="grid grid-cols-8 sm:grid-cols-10 gap-1 max-h-20 overflow-y-auto custom-scrollbar p-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800">
                            {Array.from(
                              { length: getBibleBookChapterCount(selectedBibleBook) },
                              (_, i) => String(i + 1)
                            ).map(chNum => (
                              <button
                                key={`tpl-ch-${chNum}`}
                                type="button"
                                onClick={() => {
                                  setSelectedBibleChapter(chNum);
                                  setSelectedBibleVerse('1');
                                }}
                                className={`h-6 rounded text-[10px] font-extrabold tabular-nums cursor-pointer ${
                                  selectedBibleChapter === chNum
                                    ? 'bg-emerald-600 text-white'
                                    : 'hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                                }`}
                              >
                                {chNum}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-8 sm:grid-cols-10 gap-1 max-h-20 overflow-y-auto custom-scrollbar p-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800">
                            {Array.from({ length: 35 }, (_, i) => String(i + 1)).map(
                              vsNum => (
                                <button
                                  key={`tpl-vs-${vsNum}`}
                                  type="button"
                                  onClick={() => {
                                    setSelectedBibleVerse(vsNum);
                                    const vText = getBibleVerseText(
                                      selectedBibleBook,
                                      selectedBibleChapter,
                                      vsNum
                                    );
                                    setTplFormScripture(
                                      `“${vText}” — ${selectedBibleBook} ${selectedBibleChapter}:${vsNum} (${effectiveBibleVersion})`
                                    );
                                  }}
                                  className={`h-6 rounded text-[10px] font-extrabold tabular-nums cursor-pointer ${
                                    selectedBibleVerse === vsNum
                                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                      : 'hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                                  }`}
                                >
                                  {vsNum}
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      )}
                      <textarea
                        rows={2}
                        value={tplFormScripture}
                        onChange={e => setTplFormScripture(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs italic text-velaza-900 dark:text-white"
                      />
                    </div>

                    {/* Field Visibility Switches */}
                    <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2">
                      <span className="block text-[10px] font-black uppercase tracking-wider text-velaza-500">
                        Included Certificate Fields
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {(
                          [
                            {
                              label: 'Certificate #',
                              checked: tplFormShowCertNum,
                              toggle: () => setTplFormShowCertNum(v => !v),
                            },
                            {
                              label: 'Date of Birth',
                              checked: tplFormShowDob,
                              toggle: () => setTplFormShowDob(v => !v),
                            },
                            {
                              label: 'Baptism Date',
                              checked: tplFormShowBaptismDate,
                              toggle: () => setTplFormShowBaptismDate(v => !v),
                            },
                            {
                              label: 'Event Date',
                              checked: tplFormShowEventDate,
                              toggle: () => setTplFormShowEventDate(v => !v),
                            },
                            {
                              label: 'Parents Names',
                              checked: tplFormShowParents,
                              toggle: () => setTplFormShowParents(v => !v),
                            },
                            {
                              label: 'Second Signature',
                              checked: tplFormShowSecondSig,
                              toggle: () => setTplFormShowSecondSig(v => !v),
                            },
                          ] as const
                        ).map(item => (
                          <div
                            key={item.label}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200/70 dark:border-neutral-800"
                          >
                            <span className="text-xs font-bold text-velaza-800 dark:text-neutral-200">
                              {item.label}
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={item.checked}
                              onClick={item.toggle}
                              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                item.checked
                                  ? 'bg-emerald-600'
                                  : 'bg-stone-300 dark:bg-neutral-700'
                              }`}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                  item.checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
                                }`}
                              />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Border & Artwork Uploads + Live Preview */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 space-y-4 shadow-xs">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-velaza-500 mb-1">
                        Default Border &amp; Frame Style
                      </label>
                      <CustomSelect
                        value={tplFormBorderId}
                        onChange={setTplFormBorderId}
                        options={BORDER_DESIGN_PRESETS.map(b => ({
                          value: b.id,
                          label: b.label,
                        }))}
                      />
                    </div>

                    {/* Template Artwork / Canva Background Dropzone */}
                    <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-dashed border-velaza-300 dark:border-neutral-700 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-velaza-900 dark:text-white">
                          Custom Background Artwork (Optional)
                        </span>
                        {tplFormCanvaBg && (
                          <button
                            type="button"
                            onClick={() => setTplFormCanvaBg('')}
                            className="text-[11px] font-bold text-rose-600 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <label className="w-full py-2 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Template Background Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={e =>
                            handleImageUploadWithDimensions(e, url =>
                              setTplFormCanvaBg(url)
                            )
                          }
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Live Mini Preview */}
                    <div className="space-y-1.5">
                      <span className="block text-[10px] font-black uppercase tracking-wider text-velaza-500">
                        Live Template Preview
                      </span>
                      <div
                        className="rounded-2xl p-6 text-center min-h-[260px] flex flex-col justify-between shadow-inner overflow-hidden relative"
                        style={{
                          backgroundImage: tplFormCanvaBg
                            ? `url('${tplFormCanvaBg}')`
                            : (
                                BORDER_DESIGN_PRESETS.find(
                                  b => b.id === tplFormBorderId
                                ) || BORDER_DESIGN_PRESETS[0]
                              ).bgGradient,
                          backgroundSize: '100% 100%',
                          border: tplFormCanvaBg
                            ? 'none'
                            : (
                                BORDER_DESIGN_PRESETS.find(
                                  b => b.id === tplFormBorderId
                                ) || BORDER_DESIGN_PRESETS[0]
                              ).borderStyle,
                        }}
                      >
                        <div>
                          <p className="text-sm font-black tracking-wide text-velaza-900">
                            {branding.churchName}
                          </p>
                          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-velaza-700 mt-2">
                            {tplFormSubtitle || 'CERTIFICATE OF RECOGNITION'}
                          </p>
                        </div>
                        <div className="my-3 space-y-1.5">
                          <p className="text-xs italic text-velaza-600">
                            {tplFormIntroLine || 'This certifies that'}
                          </p>
                          <p className="text-xl font-serif font-bold italic text-velaza-900">
                            {currentRecipient.name}
                          </p>
                          <p className="text-[11px] text-velaza-700 max-w-md mx-auto leading-relaxed">
                            {tplFormBody}
                          </p>
                          {tplFormScripture && (
                            <p className="text-[10px] italic text-velaza-600 max-w-sm mx-auto">
                              {tplFormScripture}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-bold text-velaza-700 pt-2 border-t border-velaza-300/60">
                          <span>{officiatingPastor}</span>
                          {tplFormShowSecondSig && <span>{secondSignatoryName}</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* CANVA MULTI-DESIGN / MULTI-PAGE SELECTOR MODAL */}
      {canvaMultiChoices &&
        canvaMultiChoices.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[260] bg-black/50 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
              <div className="px-5 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-velaza-900 dark:text-white truncate">
                      Select Canva Certificate Design
                    </h3>
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                      Multiple pages or templates were found. Choose one to load onto your canvas.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCanvaMultiChoices(null)}
                  className="p-1.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-200 dark:hover:bg-neutral-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {canvaMultiChoices.map(choice => (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() =>
                      applyResolvedCanvaDesign(choice, 'FULL_OVERLAY')
                    }
                    className="group text-left rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-950 hover:border-emerald-500 hover:ring-2 hover:ring-emerald-500/20 overflow-hidden transition-all cursor-pointer flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full bg-white dark:bg-neutral-900 overflow-hidden border-b border-velaza-100 dark:border-neutral-800 p-2 flex items-center justify-center">
                      <img
                        src={choice.previewUrl}
                        alt={choice.title}
                        className="max-w-full max-h-full object-contain rounded-lg shadow-xs group-hover:scale-[1.02] transition-transform"
                      />
                    </div>
                    <div className="p-3 space-y-0.5">
                      <p className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                        {choice.title}
                      </p>
                      <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                        {choice.subtitle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
      {/* DELETE CONFIRMATION MODAL (LOGO / SIGNATORY ROLE / SIGNATURE) */}
      {(confirmDeleteLogoId || confirmDeleteRoleName || confirmDeleteSigId) &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[400] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-5 space-y-4">
              <div className="space-y-1">
                <h4 className="text-sm font-black text-velaza-900 dark:text-white">
                  Are you sure you want to delete?
                </h4>
                <p className="text-xs text-velaza-500 dark:text-neutral-400">
                  {confirmDeleteLogoId
                    ? 'This logo will be permanently removed from your saved logos.'
                    : confirmDeleteRoleName
                      ? `The signatory role "${confirmDeleteRoleName}" will be removed from the dropdown.`
                      : 'This member-linked signature will be permanently removed.'}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteLogoId(null);
                    setConfirmDeleteRoleName(null);
                    setConfirmDeleteSigId(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmDeleteLogoId) {
                      const target = (branding.uploadedLogos || []).find(
                        l => l.id === confirmDeleteLogoId
                      );
                      const nextLogos = (branding.uploadedLogos || []).filter(
                        l => l.id !== confirmDeleteLogoId
                      );
                      saveBranding({
                        ...branding,
                        uploadedLogos: nextLogos,
                        logoDataUrl:
                          target && branding.logoDataUrl === target.dataUrl
                            ? nextLogos[0]?.dataUrl || ''
                            : branding.logoDataUrl,
                      });
                      setConfirmDeleteLogoId(null);
                      showToast('Logo deleted');
                    } else if (confirmDeleteRoleName) {
                      const nextRoles = signatoryRoles.filter(
                        r => r !== confirmDeleteRoleName
                      );
                      saveSignatoryRoles(nextRoles);
                      if (newSigRole === confirmDeleteRoleName) {
                        setNewSigRole(nextRoles[0] || '');
                      }
                      setConfirmDeleteRoleName(null);
                      showToast('Role deleted');
                    } else if (confirmDeleteSigId) {
                      saveBranding({
                        ...branding,
                        memberSignatures: (
                          branding.memberSignatures || []
                        ).filter(s => s.id !== confirmDeleteSigId),
                      });
                      setConfirmDeleteSigId(null);
                      showToast('Signature deleted');
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default CertificatesManager;

