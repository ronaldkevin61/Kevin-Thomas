import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Member,
  SundaySchoolClass,
  SundaySchoolGradeLevel,
  SundaySchoolHomeworkItem,
  SundaySchoolAttendanceSession,
  SundaySchoolStudentBadge,
  SundaySchoolAcademicConfig,
  SundaySchoolAcademicTerm,
  SundaySchoolCustomBadgeTypeConfig,
  SundaySchoolExamRecord,
  SundaySchoolExamStudentScore,
  SundaySchoolArchivedAcademicYear,
  SundaySchoolLessonPrepItem,
  ChurchGroupItem,
  CommunicationDraftPayload,
  CommunicationAttachment,
  ChurchEventItem,
  resolveMemberContact,
  isMemberUnder18,
} from '../types';
import {
  GraduationCap,
  Users,
  BookOpen,
  Calendar,
  Award,
  Cake,
  Plus,
  Check,
  X,
  Search,
  Phone,
  Mail,
  MessageCircle,
  MessageSquare,
  Clock,
  MapPin,
  ShieldCheck,
  Trash2,
  Edit3,
  CheckCircle2,
  UserPlus,
  Star,
  Flame,
  Heart,
  Trophy,
  KeyRound,
  ArrowLeft,
  Paperclip,
  Send,
  CalendarCheck,
  AlertCircle,
  Archive,
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Share2,
  ClipboardCheck,
  FileCheck2,
  Sparkles,
  Lock,
  Unlock,
  ArrowUpDown,
  Download,
  Eye,
  MoreVertical,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  formatAppDate,
  formatPhoneWithDialCode,
  getMemberInitials,
  getMemberAvatarColor,
} from '../constants';
import { CustomSelect, SelectOption } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomTimePicker } from './CustomTimePicker';
import ActionMenu from './ActionMenu';
import { ComposerAttachmentsBar } from './ComposerAttachmentsBar';
import { ConfirmArchiveRestoreModal, PageTopActions } from './BulkActionSystem';
import {
  MobileDetailBottomSheet,
  MobileDetailTriggerButton,
} from './StandardUIControls';
import { loadRoomsResourcesFromStorage } from './RoomsResourcesManager';

const isUnder18Member = isMemberUnder18;
const getMemberAge = (dobStr?: string): number | null => {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  if (isNaN(dob.getTime())) return null;
  const diffMs = Date.now() - dob.getTime();
  const age = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365.25));
  return age >= 0 && age < 130 ? age : null;
};
const getClassStudentIds = (cls?: SundaySchoolClass | null): string[] =>
  cls?.studentIds || cls?.studentMemberIds || [];
const getClassGrade = (cls?: SundaySchoolClass | null): SundaySchoolGradeLevel =>
  cls?.gradeLevel || cls?.gradeKey || 'BEGINNER';

// Parse "Ages 3 - 5" into [3, 5]
function parseAgeRangeTuple(raw?: string): [number, number] {
  if (!raw) return [3, 5];
  const nums = raw.match(/\d+/g);
  if (nums && nums.length >= 2) {
    const start = Math.max(0, Math.min(25, parseInt(nums[0], 10)));
    const end = Math.max(start, Math.min(25, parseInt(nums[1], 10)));
    return [start, end];
  }
  if (nums && nums.length === 1) {
    const val = Math.max(0, Math.min(25, parseInt(nums[0], 10)));
    return [val, Math.min(25, val + 2)];
  }
  return [3, 5];
}

// ============================================================================
// STRAIGHT-LINE TWO-DOT AGE RANGE SLIDER COMPONENT
// ============================================================================
interface DualAgeRangeSliderProps {
  min?: number;
  max?: number;
  startAge: number;
  endAge: number;
  onChange: (start: number, end: number) => void;
  label?: string;
}

const DualAgeRangeSlider: React.FC<DualAgeRangeSliderProps> = ({
  min = 0,
  max = 25,
  startAge,
  endAge,
  onChange,
  label,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [draggingThumb, setDraggingThumb] = useState<'START' | 'END' | null>(
    null
  );

  const safeStart = Math.max(min, Math.min(max, startAge));
  const safeEnd = Math.max(safeStart, Math.min(max, endAge));
  const startPct = ((safeStart - min) / (max - min)) * 100;
  const endPct = ((safeEnd - min) / (max - min)) * 100;

  const updateFromClientX = (
    clientX: number,
    thumb: 'START' | 'END'
  ) => {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const value = Math.round(min + ratio * (max - min));
    if (thumb === 'START') {
      onChange(Math.min(value, safeEnd), safeEnd);
    } else {
      onChange(safeStart, Math.max(value, safeStart));
    }
  };

  useEffect(() => {
    if (!draggingThumb) return;
    const handleMouseMove = (e: MouseEvent) => {
      updateFromClientX(e.clientX, draggingThumb);
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        updateFromClientX(e.touches[0].clientX, draggingThumb);
      }
    };
    const handleUp = () => setDraggingThumb(null);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchend', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchend', handleUp);
    };
  }, [draggingThumb, safeStart, safeEnd]);

  return (
    <div className="space-y-2.5 select-none">
      <div className="flex items-center justify-between gap-2">
        {label && (
          <span className="text-xs font-bold text-velaza-700 dark:text-neutral-300">
            {label}
          </span>
        )}
        <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 text-xs font-mono font-bold">
          Ages {safeStart} – {safeEnd} yrs
        </span>
      </div>

      {/* Straight Line with Two Interactive Dots */}
      <div className="pt-2 pb-1 px-2">
        <div
          ref={trackRef}
          onClick={e => {
            if (!trackRef.current) return;
            const rect = trackRef.current.getBoundingClientRect();
            const ratio = Math.max(
              0,
              Math.min(1, (e.clientX - rect.left) / rect.width)
            );
            const clickedAge = Math.round(min + ratio * (max - min));
            const distStart = Math.abs(clickedAge - safeStart);
            const distEnd = Math.abs(clickedAge - safeEnd);
            if (distStart <= distEnd) {
              onChange(Math.min(clickedAge, safeEnd), safeEnd);
            } else {
              onChange(safeStart, Math.max(clickedAge, safeStart));
            }
          }}
          className="relative h-2 w-full rounded-full bg-velaza-200 dark:bg-neutral-800 cursor-pointer"
        >
          {/* Active Straight Line Segment Between Two Dots */}
          <div
            className="absolute top-0 bottom-0 rounded-full bg-velaza-800 dark:bg-emerald-500"
            style={{
              left: `${startPct}%`,
              width: `${Math.max(0, endPct - startPct)}%`,
            }}
          />

          {/* Starting Age Dot */}
          <button
            type="button"
            onMouseDown={e => {
              e.stopPropagation();
              setDraggingThumb('START');
            }}
            onTouchStart={e => {
              e.stopPropagation();
              setDraggingThumb('START');
            }}
            style={{ left: `${startPct}%` }}
            title={`Starting Age: ${safeStart}`}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white dark:bg-neutral-900 border-[3px] border-velaza-800 dark:border-emerald-400 shadow-md hover:scale-110 transition-transform cursor-grab active:cursor-grabbing z-10"
          />

          {/* Ending Age Dot */}
          <button
            type="button"
            onMouseDown={e => {
              e.stopPropagation();
              setDraggingThumb('END');
            }}
            onTouchStart={e => {
              e.stopPropagation();
              setDraggingThumb('END');
            }}
            style={{ left: `${endPct}%` }}
            title={`Ending Age: ${safeEnd}`}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white dark:bg-neutral-900 border-[3px] border-velaza-800 dark:border-emerald-400 shadow-md hover:scale-110 transition-transform cursor-grab active:cursor-grabbing z-10"
          />
        </div>

        {/* Scale Ticks */}
        <div className="flex items-center justify-between text-[10px] font-mono font-bold text-velaza-400 dark:text-neutral-500 mt-2">
          <span>{min} yrs</span>
          <span>5 yrs</span>
          <span>10 yrs</span>
          <span>15 yrs</span>
          <span>20 yrs</span>
          <span>{max} yrs</span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 66 PROTESTANT / PENTECOSTAL BIBLE BOOKS WITH EXACT CHAPTER COUNTS
// ============================================================================
export const PROTESTANT_66_BIBLE_BOOKS: {
  name: string;
  testament: 'OT' | 'NT';
  chapters: number;
}[] = [
  // Old Testament (39 Books)
  { name: 'Genesis', testament: 'OT', chapters: 50 },
  { name: 'Exodus', testament: 'OT', chapters: 40 },
  { name: 'Leviticus', testament: 'OT', chapters: 27 },
  { name: 'Numbers', testament: 'OT', chapters: 36 },
  { name: 'Deuteronomy', testament: 'OT', chapters: 34 },
  { name: 'Joshua', testament: 'OT', chapters: 24 },
  { name: 'Judges', testament: 'OT', chapters: 21 },
  { name: 'Ruth', testament: 'OT', chapters: 4 },
  { name: '1 Samuel', testament: 'OT', chapters: 31 },
  { name: '2 Samuel', testament: 'OT', chapters: 24 },
  { name: '1 Kings', testament: 'OT', chapters: 22 },
  { name: '2 Kings', testament: 'OT', chapters: 25 },
  { name: '1 Chronicles', testament: 'OT', chapters: 29 },
  { name: '2 Chronicles', testament: 'OT', chapters: 36 },
  { name: 'Ezra', testament: 'OT', chapters: 10 },
  { name: 'Nehemiah', testament: 'OT', chapters: 13 },
  { name: 'Esther', testament: 'OT', chapters: 10 },
  { name: 'Job', testament: 'OT', chapters: 42 },
  { name: 'Psalms', testament: 'OT', chapters: 150 },
  { name: 'Proverbs', testament: 'OT', chapters: 31 },
  { name: 'Ecclesiastes', testament: 'OT', chapters: 12 },
  { name: 'Song of Solomon', testament: 'OT', chapters: 8 },
  { name: 'Isaiah', testament: 'OT', chapters: 66 },
  { name: 'Jeremiah', testament: 'OT', chapters: 52 },
  { name: 'Lamentations', testament: 'OT', chapters: 5 },
  { name: 'Ezekiel', testament: 'OT', chapters: 48 },
  { name: 'Daniel', testament: 'OT', chapters: 12 },
  { name: 'Hosea', testament: 'OT', chapters: 14 },
  { name: 'Joel', testament: 'OT', chapters: 3 },
  { name: 'Amos', testament: 'OT', chapters: 9 },
  { name: 'Obadiah', testament: 'OT', chapters: 1 },
  { name: 'Jonah', testament: 'OT', chapters: 4 },
  { name: 'Micah', testament: 'OT', chapters: 7 },
  { name: 'Nahum', testament: 'OT', chapters: 3 },
  { name: 'Habakkuk', testament: 'OT', chapters: 3 },
  { name: 'Zephaniah', testament: 'OT', chapters: 3 },
  { name: 'Haggai', testament: 'OT', chapters: 2 },
  { name: 'Zechariah', testament: 'OT', chapters: 14 },
  { name: 'Malachi', testament: 'OT', chapters: 4 },
  // New Testament (27 Books)
  { name: 'Matthew', testament: 'NT', chapters: 28 },
  { name: 'Mark', testament: 'NT', chapters: 16 },
  { name: 'Luke', testament: 'NT', chapters: 24 },
  { name: 'John', testament: 'NT', chapters: 21 },
  { name: 'Acts', testament: 'NT', chapters: 28 },
  { name: 'Romans', testament: 'NT', chapters: 16 },
  { name: '1 Corinthians', testament: 'NT', chapters: 16 },
  { name: '2 Corinthians', testament: 'NT', chapters: 13 },
  { name: 'Galatians', testament: 'NT', chapters: 6 },
  { name: 'Ephesians', testament: 'NT', chapters: 6 },
  { name: 'Philippians', testament: 'NT', chapters: 4 },
  { name: 'Colossians', testament: 'NT', chapters: 4 },
  { name: '1 Thessalonians', testament: 'NT', chapters: 5 },
  { name: '2 Thessalonians', testament: 'NT', chapters: 3 },
  { name: '1 Timothy', testament: 'NT', chapters: 6 },
  { name: '2 Timothy', testament: 'NT', chapters: 4 },
  { name: 'Titus', testament: 'NT', chapters: 3 },
  { name: 'Philemon', testament: 'NT', chapters: 1 },
  { name: 'Hebrews', testament: 'NT', chapters: 13 },
  { name: 'James', testament: 'NT', chapters: 5 },
  { name: '1 Peter', testament: 'NT', chapters: 5 },
  { name: '2 Peter', testament: 'NT', chapters: 3 },
  { name: '1 John', testament: 'NT', chapters: 5 },
  { name: '2 John', testament: 'NT', chapters: 1 },
  { name: '3 John', testament: 'NT', chapters: 1 },
  { name: 'Jude', testament: 'NT', chapters: 1 },
  { name: 'Revelation', testament: 'NT', chapters: 22 },
];

const TAMIL_BIBLE_BOOK_NAMES: Record<string, string> = {
  Genesis: 'ஆதியாகமம்',
  Exodus: 'யாத்திராகமம்',
  Leviticus: 'லேவியராகமம்',
  Numbers: 'எண்ணாகமம்',
  Deuteronomy: 'உபாகமம்',
  Joshua: 'யோசுவா',
  Judges: 'நியாயாதிபதிகள்',
  Ruth: 'ரூத்',
  '1 Samuel': '1 சாமுவேல்',
  '2 Samuel': '2 சாமுவேல்',
  '1 Kings': '1 இராஜாக்கள்',
  '2 Kings': '2 இராஜாக்கள்',
  '1 Chronicles': '1 நாளாகமம்',
  '2 Chronicles': '2 நாளாகமம்',
  Ezra: 'எஸ்றா',
  Nehemiah: 'நெகேமியா',
  Esther: 'எஸ்தர்',
  Job: 'யோபு',
  Psalms: 'சங்கீதம்',
  Psalm: 'சங்கீதம்',
  Proverbs: 'நீதிமொழிகள்',
  Ecclesiastes: 'பிரசங்கி',
  'Song of Solomon': 'உன்னதப்பாட்டு',
  Isaiah: 'ஏசாயா',
  Jeremiah: 'எரேமியா',
  Lamentations: 'புலம்பல்',
  Ezekiel: 'எசேக்கியேல்',
  Daniel: 'தானியேல்',
  Hosea: 'ஓசியா',
  Joel: 'யோவேல்',
  Amos: 'ஆமோஸ்',
  Obadiah: 'ஒபதியா',
  Jonah: 'யோனா',
  Micah: 'மீகா',
  Nahum: 'நாகூம்',
  Habakkuk: 'ஆபகூக்',
  Zephaniah: 'செப்பனியா',
  Haggai: 'ஆகாய்',
  Zechariah: 'சகரியா',
  Malachi: 'மல்கியா',
  Matthew: 'மத்தேயு',
  Mark: 'மாற்கு',
  Luke: 'லூக்கா',
  John: 'யோவான்',
  Acts: 'அப்போஸ்தலர்',
  Romans: 'ரோமர்',
  '1 Corinthians': '1 கொரிந்தியர்',
  '2 Corinthians': '2 கொரிந்தியர்',
  Galatians: 'கலாத்தியர்',
  Ephesians: 'எபேசியர்',
  Philippians: 'பிலிப்பியர்',
  Colossians: 'கொலோசெயர்',
  '1 Thessalonians': '1 தெசலோனிக்கேயர்',
  '2 Thessalonians': '2 தெசலோனிக்கேயர்',
  '1 Timothy': '1 தீமோத்தேயு',
  '2 Timothy': '2 தீமோத்தேயு',
  Titus: 'தீத்து',
  Philemon: 'பிலேமோன்',
  Hebrews: 'எபிரெயர்',
  James: 'யாக்கோபு',
  '1 Peter': '1 பேதுரு',
  '2 Peter': '2 பேதுரு',
  '1 John': '1 யோவான்',
  '2 John': '2 யோவான்',
  '3 John': '3 யோவான்',
  Jude: 'யூதா',
  Revelation: 'வெளிப்படுத்தின விசேஷம்',
};

function hasTamilScript(text?: string): boolean {
  return Boolean(text && /[\u0B80-\u0BFF]/.test(text));
}

function localizeScriptureRef(
  refStr?: string,
  targetLang?: string,
  verseTextSample?: string
): string {
  if (!refStr) return '';
  const isTamil =
    (targetLang && targetLang.toUpperCase().includes('TA')) ||
    hasTamilScript(verseTextSample);
  if (isTamil) {
    return refStr
      .split(';')
      .map(part => {
        const trimmed = part.trim();
        for (const [enBook, taBook] of Object.entries(TAMIL_BIBLE_BOOK_NAMES)) {
          const regex = new RegExp(`^${enBook}\\b`, 'i');
          if (regex.test(trimmed)) {
            return trimmed.replace(regex, taBook);
          }
        }
        return trimmed;
      })
      .join('; ');
  }
  // Convert Tamil book back to English if English block
  return refStr
    .split(';')
    .map(part => {
      const trimmed = part.trim();
      for (const [enBook, taBook] of Object.entries(TAMIL_BIBLE_BOOK_NAMES)) {
        if (trimmed.startsWith(taBook)) {
          return trimmed.replace(taBook, enBook);
        }
      }
      return trimmed;
    })
    .join('; ');
}

type BiblePrimaryLang =
  | 'TAMIL'
  | 'ENGLISH'
  | 'MALAYALAM'
  | 'HINDI'
  | 'TELUGU'
  | 'KANNADA'
  | 'MARATHI'
  | 'GUJARATI'
  | 'PUNJABI'
  | 'BENGALI'
  | 'ODIA'
  | 'ASSAMESE'
  | 'URDU'
  | 'SANSKRIT'
  | 'KONKANI'
  | 'MANIPURI'
  | 'BODO'
  | 'DOGRI'
  | 'MAITHILI'
  | 'SANTALI'
  | 'KASHMIRI'
  | 'NEPALI'
  | 'SINDHI'
  | 'FRENCH'
  | 'SPANISH'
  | 'PORTUGUESE'
  | 'GERMAN'
  | 'ITALIAN'
  | 'RUSSIAN'
  | 'ARABIC'
  | 'CHINESE'
  | 'KOREAN'
  | 'JAPANESE'
  | 'SWAHILI'
  | 'TAGALOG'
  | 'INDONESIAN'
  | 'DUTCH'
  | string;

const BIBLE_PRIMARY_LANGUAGES: { value: BiblePrimaryLang; label: string }[] = [
  { value: 'TAMIL', label: 'Tamil (தமிழ்)' },
  { value: 'ENGLISH', label: 'English' },
  { value: 'HINDI', label: 'Hindi (हिन्दी)' },
  { value: 'TELUGU', label: 'Telugu (తెలుగు)' },
  { value: 'MALAYALAM', label: 'Malayalam (മലയാളം)' },
  { value: 'KANNADA', label: 'Kannada (ಕನ್ನಡ)' },
  { value: 'MARATHI', label: 'Marathi (मराठी)' },
  { value: 'GUJARATI', label: 'Gujarati (ગુજરાતી)' },
  { value: 'BENGALI', label: 'Bengali (বাংলা)' },
  { value: 'PUNJABI', label: 'Punjabi (ਪੰਜਾਬੀ)' },
  { value: 'ODIA', label: 'Odia (ଓଡ଼ିଆ)' },
  { value: 'ASSAMESE', label: 'Assamese (অসমীয়া)' },
  { value: 'URDU', label: 'Urdu (اردو)' },
  { value: 'SANSKRIT', label: 'Sanskrit (संस्कृतम्)' },
  { value: 'KONKANI', label: 'Konkani (कोंकणी)' },
  { value: 'MANIPURI', label: 'Manipuri (মৈতৈলোন্)' },
  { value: 'BODO', label: 'Bodo (बर’)' },
  { value: 'DOGRI', label: 'Dogri (डोगरी)' },
  { value: 'MAITHILI', label: 'Maithili (मैथिली)' },
  { value: 'SANTALI', label: 'Santali (ᱥᱟᱱᱛᱟᱲᱤ)' },
  { value: 'KASHMIRI', label: 'Kashmiri (कॉशुर)' },
  { value: 'NEPALI', label: 'Nepali (नेपाली)' },
  { value: 'SINDHI', label: 'Sindhi (सिन्धी)' },
  { value: 'FRENCH', label: 'French (Français)' },
  { value: 'SPANISH', label: 'Spanish (Español)' },
  { value: 'PORTUGUESE', label: 'Portuguese (Português)' },
  { value: 'GERMAN', label: 'German (Deutsch)' },
  { value: 'ITALIAN', label: 'Italian (Italiano)' },
  { value: 'RUSSIAN', label: 'Russian (Русский)' },
  { value: 'ARABIC', label: 'Arabic (العربية)' },
  { value: 'CHINESE', label: 'Chinese (中文)' },
  { value: 'KOREAN', label: 'Korean (한국어)' },
  { value: 'JAPANESE', label: 'Japanese (日本語)' },
  { value: 'SWAHILI', label: 'Swahili (Kiswahili)' },
  { value: 'TAGALOG', label: 'Tagalog / Filipino' },
  { value: 'INDONESIAN', label: 'Indonesian (Bahasa Indonesia)' },
  { value: 'DUTCH', label: 'Dutch (Nederlands)' },
];

const BIBLE_VERSIONS_BY_LANG: Record<
  string,
  { value: string; label: string; langKey: BibleLangKey }[]
> = {
  TAMIL: [
    { value: 'TA_BSI_OV', label: 'BSI Tamil Old Version (பரிசுத்த வேதாகமம் - OV)', langKey: 'TAMIL' },
    { value: 'TAMIL_BSI', label: 'Tamil BSI Revised Version (திருத்திய பதிப்பு)', langKey: 'TAMIL' },
    { value: 'TA_IRV', label: 'Tamil Indian Revised Version (IRV Protestant)', langKey: 'TAMIL' },
    { value: 'TAMIL_CONTEMPORARY', label: 'Tamil Contemporary Version (TCV)', langKey: 'TAMIL' },
    { value: 'TA_ERV', label: 'Tamil Easy-to-Read Version (ERV)', langKey: 'TAMIL' },
    { value: 'TAMIL_CATHOLIC', label: 'Tiruviviliam Common Tamil (திருவிவிலியம்)', langKey: 'TAMIL' },
    { value: 'TAMIL_SL', label: 'Sri Lanka Tamil Bible (இலங்கை தமிழ்)', langKey: 'TAMIL' },
  ],
  ENGLISH: [
    { value: 'EN_KJV', label: 'King James Version (KJV)', langKey: 'EN_KJV' },
    { value: 'KJV', label: 'King James Version (KJV Classic)', langKey: 'EN_KJV' },
    { value: 'EN_NKJV', label: 'New King James Version (NKJV)', langKey: 'EN_NKJV' },
    { value: 'NKJV', label: 'New King James Version (NKJV Standard)', langKey: 'EN_NKJV' },
    { value: 'EN_NIV', label: 'New International Version (NIV)', langKey: 'EN_NIV' },
    { value: 'NIV', label: 'New International Version (NIV 2011)', langKey: 'EN_NIV' },
    { value: 'EN_ESV', label: 'English Standard Version (ESV)', langKey: 'EN_NKJV' },
    { value: 'EN_NLT', label: 'New Living Translation (NLT)', langKey: 'EN_NIV' },
    { value: 'NASB', label: 'New American Standard Bible (NASB)', langKey: 'EN_NKJV' },
    { value: 'AMP', label: 'Amplified Bible (AMP)', langKey: 'EN_NIV' },
    { value: 'CSB', label: 'Christian Standard Bible (CSB)', langKey: 'EN_NIV' },
    { value: 'WEB', label: 'World English Bible (WEB - FreeShow)', langKey: 'EN_KJV' },
    { value: 'BSB', label: 'Berean Standard Bible (BSB)', langKey: 'EN_NKJV' },
  ],
  MALAYALAM: [
    { value: 'ML_BSI', label: 'BSI Malayalam Satyavedapusthakam (സത്യവേദപുസ്തകം OV)', langKey: 'MALAYALAM' },
    { value: 'ML_IRV', label: 'Malayalam Indian Revised Version (IRV)', langKey: 'MALAYALAM' },
    { value: 'MALAYALAM_CL', label: 'Malayalam Common Language (നൂതന പരിഭാഷ)', langKey: 'MALAYALAM' },
    { value: 'MALAYALAM_ERV', label: 'Malayalam Easy-to-Read (ERV)', langKey: 'MALAYALAM' },
  ],
  HINDI: [
    { value: 'HI_BSI', label: 'BSI Hindi Pavitra Bible (पवित्र बाइबिल OV)', langKey: 'HINDI' },
    { value: 'HI_IRV', label: 'Hindi Indian Revised Version (IRV)', langKey: 'HINDI' },
    { value: 'HINDI_ERV', label: 'Hindi Easy-to-Read (सरल हिन्दी बाइबिल)', langKey: 'HINDI' },
    { value: 'HINDI_CONTEMPORARY', label: 'Hindi Contemporary Version (SHB)', langKey: 'HINDI' },
  ],
  TELUGU: [
    { value: 'TE_BSI', label: 'BSI Telugu Parishuddha Grandhamu (పరిశుద్ధ గ్రంథము OV)', langKey: 'TELUGU' },
    { value: 'TE_IRV', label: 'Telugu Indian Revised Version (IRV)', langKey: 'TELUGU' },
    { value: 'TELUGU_ERV', label: 'Telugu Easy-to-Read Version (ERV)', langKey: 'TELUGU' },
  ],
  KANNADA: [
    { value: 'KN_BSI', label: 'BSI Kannada Satyavedavu (ಸತ್ಯವೇದವು OV)', langKey: 'KANNADA' },
    { value: 'KN_IRV', label: 'Kannada Indian Revised Version (IRV)', langKey: 'KANNADA' },
    { value: 'KANNADA_ERV', label: 'Kannada Easy-to-Read (ERV)', langKey: 'KANNADA' },
  ],
  MARATHI: [
    { value: 'MR_BSI', label: 'BSI Marathi Pavitra Shastra (पवित्र शास्त्र)', langKey: 'MARATHI' },
    { value: 'MARATHI_IRV', label: 'Marathi Indian Revised Version (IRV)', langKey: 'MARATHI' },
    { value: 'MARATHI_ERV', label: 'Marathi Easy-to-Read (ERV)', langKey: 'MARATHI' },
  ],
  GUJARATI: [
    { value: 'GU_BSI', label: 'BSI Gujarati Pavitra Bible (પવિત્ર બાઇબલ)', langKey: 'GUJARATI' },
    { value: 'GUJARATI_IRV', label: 'Gujarati Indian Revised Version (IRV)', langKey: 'GUJARATI' },
  ],
  PUNJABI: [
    { value: 'PA_BSI', label: 'BSI Punjabi Pavitra Bible (ਪਵਿੱਤਰ ਬਾਈਬਲ)', langKey: 'PUNJABI' },
    { value: 'PUNJABI_IRV', label: 'Punjabi Indian Revised Version (IRV)', langKey: 'PUNJABI' },
  ],
  BENGALI: [
    { value: 'BN_BSI', label: 'BSI Bengali Pabitra Bible (পবিত্র বাইবেল)', langKey: 'BENGALI' },
    { value: 'BENGALI_IRV', label: 'Bengali Indian Revised Version (IRV)', langKey: 'BENGALI' },
  ],
  ODIA: [
    { value: 'OR_BSI', label: 'BSI Odia Pabitra Bible (ପବିତ୍ର ବାଇବଲ)', langKey: 'ODIA' },
    { value: 'ODIA_IRV', label: 'Odia Indian Revised Version (IRV)', langKey: 'ODIA' },
  ],
  ASSAMESE: [
    { value: 'ASSAMESE_BSI', label: 'Assamese BSI (পবিত্ৰ বাইবেল)', langKey: 'BENGALI' },
    { value: 'ASSAMESE_IRV', label: 'Assamese Indian Revised Version (IRV)', langKey: 'BENGALI' },
  ],
  URDU: [
    { value: 'URDU_BSI', label: 'Urdu Geo Version (کتاب مقدس)', langKey: 'HINDI' },
    { value: 'URDU_ERV', label: 'Urdu Easy-to-Read Version (ERV)', langKey: 'HINDI' },
  ],
  SANSKRIT: [{ value: 'SANSKRIT_BSI', label: 'Sanskrit BSI (सत्यवेदः)', langKey: 'HINDI' }],
  KONKANI: [{ value: 'KONKANI_BSI', label: 'Konkani BSI (पवित्र पुस्तकाचो)', langKey: 'MARATHI' }],
  MANIPURI: [{ value: 'MANIPURI_BSI', label: 'Manipuri BSI (অশেংবা লাইরিক)', langKey: 'BENGALI' }],
  BODO: [{ value: 'BODO_BSI', label: 'Bodo BSI (गोथार बाइबेल)', langKey: 'HINDI' }],
  DOGRI: [{ value: 'DOGRI_BSI', label: 'Dogri BSI (पवित्तर बाइबल)', langKey: 'HINDI' }],
  MAITHILI: [{ value: 'MAITHILI_BSI', label: 'Maithili BSI (पवित्र बाइबिल)', langKey: 'HINDI' }],
  SANTALI: [{ value: 'SANTALI_BSI', label: 'Santali BSI Roman & Ol Chiki', langKey: 'HINDI' }],
  KASHMIRI: [{ value: 'KASHMIRI_BSI', label: 'Kashmiri BSI (किताब-ए-मुक़द्दस)', langKey: 'HINDI' }],
  NEPALI: [
    { value: 'NEPALI_BSI', label: 'Nepali BSI (पवित्र बाइबल)', langKey: 'HINDI' },
    { value: 'NEPALI_ERV', label: 'Nepali Easy-to-Read (ERV)', langKey: 'HINDI' },
  ],
  SINDHI: [{ value: 'SINDHI_BSI', label: 'Sindhi BSI (پوتر بائيبل)', langKey: 'HINDI' }],
  FRENCH: [
    { value: 'FRENCH_LSG', label: 'Louis Segond 1910 (LSG)', langKey: 'EN_KJV' },
    { value: 'FRENCH_BDS', label: 'La Bible du Semeur (BDS)', langKey: 'EN_NIV' },
    { value: 'FRENCH_PDV', label: 'Parole de Vie (PDV)', langKey: 'EN_NIV' },
  ],
  SPANISH: [
    { value: 'SPANISH_RVR60', label: 'Reina-Valera 1960 (RVR1960)', langKey: 'EN_KJV' },
    { value: 'SPANISH_NVI', label: 'Nueva Versión Internacional (NVI)', langKey: 'EN_NIV' },
    { value: 'SPANISH_DHH', label: 'Dios Habla Hoy (DHH)', langKey: 'EN_NIV' },
  ],
  PORTUGUESE: [
    { value: 'PORT_ARA', label: 'Almeida Revista e Atualizada (ARA)', langKey: 'EN_KJV' },
    { value: 'PORT_NVI', label: 'Nova Versão Internacional (NVI-PT)', langKey: 'EN_NIV' },
  ],
  GERMAN: [
    { value: 'GERMAN_LUT', label: 'Lutherbibel 2017 (LUT)', langKey: 'EN_KJV' },
    { value: 'GERMAN_ELB', label: 'Elberfelder Bibel (ELB)', langKey: 'EN_NKJV' },
  ],
  ITALIAN: [{ value: 'ITALIAN_NR', label: 'Nuova Riveduta 2006 (NR06)', langKey: 'EN_KJV' }],
  RUSSIAN: [{ value: 'RUSSIAN_SYN', label: 'Russian Synodal Translation (RST)', langKey: 'EN_KJV' }],
  ARABIC: [{ value: 'ARABIC_SVD', label: 'Smith & Van Dyke (الكتاب المقدس)', langKey: 'EN_KJV' }],
  CHINESE: [{ value: 'CHINESE_CUV', label: 'Chinese Union Version (和合本 CUV)', langKey: 'EN_KJV' }],
  KOREAN: [{ value: 'KOREAN_KRV', label: 'Korean Revised Version (개역개정 NKRV)', langKey: 'EN_KJV' }],
  JAPANESE: [{ value: 'JAPANESE_JLB', label: 'Japanese Living Bible (リビングバイブル)', langKey: 'EN_NIV' }],
  SWAHILI: [{ value: 'SWAHILI_SUV', label: 'Swahili Union Version (SUV)', langKey: 'EN_KJV' }],
  TAGALOG: [{ value: 'TAGALOG_ADB', label: 'Ang Dating Biblia (ADB 1905)', langKey: 'EN_KJV' }],
  INDONESIAN: [{ value: 'INDO_TB', label: 'Terjemahan Baru (TB)', langKey: 'EN_KJV' }],
  DUTCH: [{ value: 'DUTCH_NBV', label: 'Nieuwe Bijbelvertaling (NBV21)', langKey: 'EN_NIV' }],
};

interface SundaySchoolManagerProps {
  members: Member[];
  classes?: SundaySchoolClass[];
  homeworkItems?: SundaySchoolHomeworkItem[];
  attendanceSessions?: SundaySchoolAttendanceSession[];
  badges?: SundaySchoolStudentBadge[];
  academicConfig?: SundaySchoolAcademicConfig;
  customBadgeTypes?: SundaySchoolCustomBadgeTypeConfig[];
  examRecords?: SundaySchoolExamRecord[];
  archivedYears?: SundaySchoolArchivedAcademicYear[];
  lessonPreps?: SundaySchoolLessonPrepItem[];
  prepCategories?: Array<{ id: string; label: string; defaultRole?: 'TEACHER' | 'MENTOR' | 'VOLUNTEER' }>;
  customGroups?: ChurchGroupItem[];
  churchEvents?: ChurchEventItem[];
  onSaveChurchEvents?: (events: ChurchEventItem[]) => void;
  onSaveSundaySchoolData: (payload: {
    sundaySchoolClasses: SundaySchoolClass[];
    sundaySchoolHomework: SundaySchoolHomeworkItem[];
    sundaySchoolAttendance: SundaySchoolAttendanceSession[];
    sundaySchoolBadges: SundaySchoolStudentBadge[];
    sundaySchoolAcademicConfig?: SundaySchoolAcademicConfig;
    sundaySchoolCustomBadgeTypes?: SundaySchoolCustomBadgeTypeConfig[];
    sundaySchoolExamRecords?: SundaySchoolExamRecord[];
    sundaySchoolArchivedYears?: SundaySchoolArchivedAcademicYear[];
    sundaySchoolLessonPreps?: SundaySchoolLessonPrepItem[];
    sundaySchoolPrepCategories?: Array<{ id: string; label: string; defaultRole?: 'TEACHER' | 'MENTOR' | 'VOLUNTEER' }>;
    customGroups?: ChurchGroupItem[];
  }) => void;
  onAddMember?: (
    member: Omit<Member, 'id'>
  ) => Promise<Member | undefined> | void;
  onUpdateMember?: (member: Member) => void;
  onOpenCommunicationDraft?: (draft: CommunicationDraftPayload) => void;
  onOpenAddMemberFromSundaySchool?: (classId: string) => void;
  onOpenMemberProfile?: (memberId: string) => void;
  initialOpenEnrollForClassId?: string | null;
  onClearInitialOpenEnroll?: () => void;
  currentUserName?: string;
  defaultBiblePrimaryLang?: string;
  defaultBibleVersionCode?: string;
  defaultSecondaryBibleEnabled?: boolean;
  defaultSecondaryBibleLang?: string;
  defaultSecondaryBibleVersionCode?: string;
}

const GRADE_META: Record<
  SundaySchoolGradeLevel,
  { label: string; defaultAges: string; badgeClass: string; accent: string }
> = {
  BEGINNER: {
    label: 'Beginner Class',
    defaultAges: 'Ages 3 - 5',
    badgeClass:
      'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-800',
    accent: 'from-pink-500 to-rose-500',
  },
  PRIMARY: {
    label: 'Primary Class',
    defaultAges: 'Ages 6 - 8',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    accent: 'from-amber-500 to-orange-500',
  },
  JUNIOR: {
    label: 'Junior Class',
    defaultAges: 'Ages 9 - 12',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    accent: 'from-emerald-500 to-teal-600',
  },
  INTERMEDIATE: {
    label: 'Intermediate Class',
    defaultAges: 'Ages 11 - 13',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    accent: 'from-sky-500 to-blue-600',
  },
  SENIOR: {
    label: 'Senior Class',
    defaultAges: 'Ages 13 - 15',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    accent: 'from-indigo-500 to-violet-600',
  },
  TEEN: {
    label: 'Teen Class',
    defaultAges: 'Ages 13 - 17',
    badgeClass:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    accent: 'from-purple-500 to-fuchsia-600',
  },
  YOUTH: {
    label: 'Youth Class',
    defaultAges: 'Ages 15 - 17',
    badgeClass:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    accent: 'from-teal-500 to-cyan-600',
  },
  CUSTOM: {
    label: 'Custom Class',
    defaultAges: 'Ages 3 - 17',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    accent: 'from-rose-500 to-red-600',
  },
};

const DISTINCT_CLASS_THEMES = [
  {
    badgeClass:
      'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-800',
    accent: 'from-pink-500 to-rose-500',
  },
  {
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    accent: 'from-amber-500 to-orange-500',
  },
  {
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    accent: 'from-emerald-500 to-green-600',
  },
  {
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    accent: 'from-sky-500 to-blue-600',
  },
  {
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    accent: 'from-indigo-500 to-violet-600',
  },
  {
    badgeClass:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    accent: 'from-purple-500 to-fuchsia-600',
  },
  {
    badgeClass:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    accent: 'from-teal-500 to-cyan-600',
  },
  {
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    accent: 'from-rose-500 to-red-600',
  },
  {
    badgeClass:
      'bg-lime-50 text-lime-700 border-lime-200 dark:bg-lime-950/60 dark:text-lime-300 dark:border-lime-800',
    accent: 'from-lime-500 to-emerald-600',
  },
  {
    badgeClass:
      'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
    accent: 'from-cyan-500 to-blue-500',
  },
];

function getDistinctClassColorMeta(
  cls: SundaySchoolClass | undefined | null,
  allClasses: SundaySchoolClass[]
) {
  if (!cls) return GRADE_META.BEGINNER;
  const idx = allClasses.findIndex(c => c.id === cls.id);
  const grade = getClassGrade(cls);
  const baseMeta = GRADE_META[grade] || GRADE_META.BEGINNER;
  // Check if an earlier class in the list already uses the same grade
  const duplicateEarlier =
    idx > 0 &&
    allClasses.slice(0, idx).some(other => getClassGrade(other) === grade);
  if (duplicateEarlier || grade === 'CUSTOM') {
    const theme = DISTINCT_CLASS_THEMES[idx % DISTINCT_CLASS_THEMES.length];
    return {
      ...baseMeta,
      badgeClass: theme.badgeClass,
      accent: theme.accent,
    };
  }
  return baseMeta;
}

const AGE_RANGE_PRESETS: SelectOption[] = [
  { value: 'Ages 3 - 5', label: 'Ages 3 – 5 (Beginner)' },
  { value: 'Ages 6 - 8', label: 'Ages 6 – 8 (Primary)' },
  { value: 'Ages 9 - 12', label: 'Ages 9 – 12 (Junior)' },
  { value: 'Ages 11 - 13', label: 'Ages 11 – 13 (Intermediate)' },
  { value: 'Ages 13 - 15', label: 'Ages 13 – 15 (Senior)' },
  { value: 'Ages 13 - 17', label: 'Ages 13 – 17 (Teen & Youth)' },
  { value: 'Ages 3 - 17', label: 'Ages 3 – 17 (All Under 18)' },
  { value: 'CUSTOM_TYPED', label: 'Custom Age Range (Slider / Type)' },
];

const BUILTIN_BADGE_PRESETS: Array<{
  type: SundaySchoolStudentBadge['badgeType'];
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}> = [
  {
    type: 'MEMORY_VERSE_STAR',
    title: 'Memory Verse Champion',
    icon: Star,
    color:
      'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  {
    type: 'FAITHFUL_ATTENDANCE',
    title: '100% Faithful Attendance Prize',
    icon: Flame,
    color:
      'text-orange-600 bg-orange-50 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
  },
  {
    type: 'HOMEWORK_HERO',
    title: 'Homework Hero',
    icon: Trophy,
    color:
      'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
  {
    type: 'KINDNESS_HELPER',
    title: 'Kindness & Helper Award',
    icon: Heart,
    color:
      'text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  },
  {
    type: 'BIBLE_SCHOLAR',
    title: 'Bible Quiz & Exam Scholar',
    icon: Award,
    color:
      'text-indigo-600 bg-indigo-50 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  },
  {
    type: 'EXAM_WINNER',
    title: 'Term / Annual Exam Prize',
    icon: Trophy,
    color:
      'text-purple-600 bg-purple-50 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
  },
];

type BibleLangKey =
  | 'EN_KJV'
  | 'EN_NKJV'
  | 'EN_NIV'
  | 'TAMIL'
  | 'MALAYALAM'
  | 'HINDI'
  | 'TELUGU'
  | 'KANNADA'
  | 'PUNJABI'
  | 'GUJARATI'
  | 'MARATHI'
  | 'BENGALI'
  | 'ODIA';

interface BibleVerseEntry {
  book: string;
  chapter: number;
  verse: string;
  reference: string;
  translations: Partial<Record<BibleLangKey, string>> & { EN_KJV: string };
}

const BIBLE_VERSE_LIBRARY: BibleVerseEntry[] = [
  {
    book: 'Psalms',
    chapter: 23,
    verse: '1',
    reference: 'Psalms 23:1',
    translations: {
      EN_KJV: 'The LORD is my shepherd; I shall not want.',
      EN_NKJV: 'The LORD is my shepherd; I shall not want.',
      EN_NIV: 'The LORD is my shepherd, I lack nothing.',
      TAMIL: 'கர்த்தர் என் மேய்ப்பராயிருக்கிறார்; நான் தாழ்ச்சியடையேன்.',
      MALAYALAM:
        'യഹോവ എന്റെ ഇടയൻ ആകുന്നു; എനിക്കു ഒന്നിന്നും കുറവുണ്ടാകയില്ല.',
      HINDI: 'यहोवा मेरा चरवाहा है, मुझे कुछ घटी न होगी।',
      TELUGU: 'యెహోవా నా కాపరి, నాకు లేమి కలుగదు.',
      KANNADA: 'ಯೆಹೋವನು ನನ್ನ ಕುರುಬನು; ನನಗೆ ಕೊರತೆಯೇ ಇಲ್ಲ.',
      MARATHI: 'परमेश्वर माझा मेंढपाळ आहे; मला काही कमी पडणार नाही.',
      GUJARATI: 'યહોવા મારા પાળક છે; મને કશી ખોટ પડશે નહિ.',
      PUNJABI: 'ਯਹੋਵਾਹ ਮੇਰਾ ਅਯਾਲੀ ਹੈ, ਮੈਨੂੰ ਕਿਸੇ ਚੀਜ਼ ਦੀ ਥੁੜ ਨਹੀਂ ਹੋਵੇਗੀ।',
      BENGALI: 'সদাপ্রভু আমার মেষপালক; আমার কিছুতেই অভাব হইবে না।',
      ODIA: 'ସଦାପ୍ରଭୁ ମୋହର ମେଷପାଳକ; ମୋହର କିଛି ଅଭାବ ହେବ ନାହିଁ।',
    },
  },
  {
    book: 'Psalms',
    chapter: 119,
    verse: '105',
    reference: 'Psalms 119:105',
    translations: {
      EN_KJV: 'Thy word is a lamp unto my feet, and a light unto my path.',
      EN_NKJV: 'Your word is a lamp to my feet And a light to my path.',
      EN_NIV: 'Your word is a lamp for my feet, a light on my path.',
      TAMIL:
        'உம்முடைய வசனம் என் கால்களுக்குத் தீபமும், என் பாதைக்கு வெளிச்சமுமாயிருக்கிறது.',
      MALAYALAM:
        'നിന്റെ വചനം എന്റെ കാലിന്നു ദീപവും എന്റെ പാതെക്കു പ്രകാശവും ആകുന്നു.',
      HINDI: 'तेरा वचन मेरे पांव के लिये दीपक, और मेरे मार्ग के लिये उजियाला है।',
      TELUGU: 'నీ వాక్యము నా పాదములకు దీపమును నా త్రోవకు వెలుగునై యున్నది.',
      KANNADA: 'ನಿನ್ನ ವಾಕ್ಯವು ನನ್ನ ಕಾಲಿಗೆ ದೀಪವೂ ನನ್ನ ದಾರಿಗೆ ಬೆಳಕೂ ಆಗಿದೆ.',
      MARATHI:
        'तुझे वचन माझ्या पावलांकरिता दिव्यासारखे व माझ्या मार्गावर प्रकाशासारखे आहे.',
      GUJARATI:
        'તમારું વચન મારા પગોને માટે દીવો છે, અને મારા માર્ગને માટે અજવાળું છે.',
      PUNJABI: 'ਤੇਰਾ ਬਚਨ ਮੇਰੇ ਪੈਰਾਂ ਲਈ ਦੀਵਾ, ਅਤੇ ਮੇਰੇ ਰਾਹ ਲਈ ਚਾਨਣ ਹੈ।',
      BENGALI: 'তোমার বাক্য আমার চরণের প্রদীপ, আমার পথের আলোক।',
      ODIA: 'ତୁମ୍ଭର ବାକ୍ୟ ମୋ’ ଚରଣ ପାଇଁ ପ୍ରଦୀପ ଓ ମୋ’ ପଥ ପାଇଁ ଆଲୋକ ଅଟେ।',
    },
  },
  {
    book: 'John',
    chapter: 3,
    verse: '16',
    reference: 'John 3:16',
    translations: {
      EN_KJV:
        'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
      EN_NKJV:
        'For God so loved the world that He gave His only begotten Son, that whoever believes in Him should not perish but have everlasting life.',
      EN_NIV:
        'For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.',
      TAMIL:
        'தேவன், தம்முடைய ஒரேபேறான குமாரனை விசுவாசிக்கிறவன் எவனோ அவன் கெட்டுப்போகாமல் நித்தியஜீவனை அடையும்படிக்கு, அவரைத் தந்தருளி, இவ்வளவாய் உலகத்தில் அன்புகூர்ந்தார்.',
      MALAYALAM:
        'തന്റെ ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവനും നശിച്ചുപോകാതെ നിത്യജീവൻ പ്രാപിക്കേണ്ടതിന്നു ദൈവം അവനെ നല്കുവാൻ തക്കവണ്ണം ലോകത്തെ സ്നേഹിച്ചു.',
      HINDI:
        'क्योंकि परमेश्वर ने जगत से ऐसा प्रेम रखा कि उस ने अपना एकलौता पुत्र दे दिया, ताकि जो कोई उस पर विश्वास करे, वह नाश न हो, परन्तु अनन्त जीवन पाए।',
      TELUGU:
        'దేవుడు లోకమును ఎంతో ప్రేమించెను. కాగా ఆయన తన అద్వితీయకుమారునిగా పుట్టిన వానియందు విశ్వాసముంచు ప్రతివాడును నశింపక నిత్యజీవము పొందునట్లు ఆయనను అనుగ్రహించెను.',
      KANNADA:
        'ದೇವರು ಲೋಕದ ಮೇಲೆ ಎಷ್ಟೋ ಪ್ರೀತಿಯನ್ನಿಟ್ಟು ತನ್ನ ಒಬ್ಬನೇ ಮಗನನ್ನು ಕೊಟ್ಟನು; ಆತನನ್ನು ನಂಬುವ ಪ್ರತಿಯೊಬ್ಬನು ನಾಶವಾಗದೆ ನಿತ್ಯಜೀವವನ್ನು ಪಡೆಯಬೇಕೆಂದು ಆತನನ್ನು ಕೊಟ್ಟನು.',
      MARATHI:
        'कारण देवाने जगावर एवढी प्रीती केली की, त्याने आपला एकुलता एक पुत्र दिला, अशासाठी की, जो कोणी त्याच्यावर विश्वास ठेवतो त्याचा नाश होऊ नये तर त्याला सार्वकालिक जीवन मिळावे.',
      GUJARATI:
        'કેમ કે દેવે જગત પર એવો પ્રેમ કર્યો કે તેમણે પોતાનો એકનોએક દીકરો આપ્યો, જેથી જે કોઈ તેના પર વિશ્વાસ કરે તેનો નાશ ન થાય, પણ તે અનંતજીવન પામે.',
      PUNJABI:
        'ਕਿਉਂਕਿ ਪਰਮੇਸ਼ੁਰ ਨੇ ਜਗਤ ਨੂੰ ਅਜਿਹਾ ਪਿਆਰ ਕੀਤਾ ਜੋ ਉਹ ਨੇ ਆਪਣਾ ਇਕਲੌਤਾ ਪੁੱਤਰ ਬਖ਼ਸ਼ ਦਿੱਤਾ, ਤਾਂ ਜੋ ਹਰੇਕ ਜੋ ਉਹ ਦੇ ਉੱਤੇ ਨਿਹਚਾ ਕਰੇ ਨਾਸ ਨਾ ਹੋਵੇ ਪਰ ਸਦੀਪਕ ਜੀਵਨ ਪਾਵੇ।',
      BENGALI:
        'কারণ ঈশ্বর জগৎকে এমন প্রেম করিলেন যে, আপনার একজাত পুত্রকে দান করিলেন, যেন, যে কেহ তাঁহাতে বিশ্বাস করে, সে বিনষ্ট না হয়, কিন্তু অনন্ত জীবন পায়।',
      ODIA:
        'କାରଣ ঈଶ୍ୱର ଜଗତକୁ ଏପରି ପ୍ରେମ କଲେ ଯେ, ସେ ଆପଣା ଅଦ୍ୱିତୀୟ ପୁତ୍ରଙ୍କୁ ଦାନ କଲେ, ଯେପରି ଯେ କେହି ତାହାଙ୍କଠାରେ ବିଶ୍ୱାସ କରେ, ସେ ବିନଷ୍ଟ ନ ହୋଇ ଅନନ୍ତ ଜୀବନ ପାଏ।',
    },
  },
  {
    book: 'Proverbs',
    chapter: 3,
    verse: '5',
    reference: 'Proverbs 3:5',
    translations: {
      EN_KJV:
        'Trust in the LORD with all thine heart; and lean not unto thine own understanding.',
      EN_NKJV:
        'Trust in the LORD with all your heart, And lean not on your own understanding;',
      EN_NIV:
        'Trust in the LORD with all your heart and lean not on your own understanding;',
      TAMIL:
        'உன் சுயபுத்தியின்மேல் சாயாமல், உன் முழு இருதயத்தோடும் கர்த்தரில் நம்பிக்கையாயிருந்து,',
      MALAYALAM:
        'പൂർണ്ണഹൃദയത്തോടെ യഹോവയിൽ ആശ്രയിക്ക; സ്വന്തവിവേകത്തിൽ ഊന്നരുതു.',
      HINDI:
        'तू अपनी समझ का सहारा न लेना, वरन सम्पूर्ण मन से यहोवा पर भरोसा रखना।',
      TELUGU:
        'నీ స్వబుద్ధిని ఆధారము చేసుకొనక నీ పూర్ణహృదయముతో యెహోవాయందు నమ్మకముంచుము.',
      KANNADA:
        'ಸ್ವಬುದ್ಧಿಯನ್ನೇ ಆಧಾರಮಾಡಿಕೊಳ್ಳದೆ ಪೂರ್ಣಮನಸ್ಸಿನಿಂದ ಯೆಹೋವನಲ್ಲಿ ಭರವಸವಿಡು;',
    },
  },
  {
    book: 'Philippians',
    chapter: 4,
    verse: '13',
    reference: 'Philippians 4:13',
    translations: {
      EN_KJV: 'I can do all things through Christ which strengtheneth me.',
      EN_NKJV: 'I can do all things through Christ who strengthens me.',
      EN_NIV: 'I can do all this through him who gives me strength.',
      TAMIL:
        'என்னைப் பெலப்படுத்துகிற கிறிஸ்துவினாலே எல்லாவற்றையுஞ்செய்ய எனக்குப் பெலனுண்டு.',
      MALAYALAM: 'എന്നെ ശക്തനാക്കുന്നവനിലൂടെ സകലവും ചെയ്‌വാൻ എനിക്കു ശക്തിയുണ്ടു.',
      HINDI: 'जो मुझे सामर्थ देता है उस में मैं सब कुछ कर सकता हूं।',
      TELUGU: 'నన్ను బలపరచువానియందే నేను సమస్తమును చేయగలను.',
      KANNADA: 'ನನ್ನನ್ನು ಬಲಪಡಿಸುವಾತನಲ್ಲಿ ನಾನು ಎಲ್ಲವನ್ನೂ ಮಾಡಬಲ್ಲೆನು.',
      MARATHI: 'जो मला सामर्थ्य देतो त्याच्याद्वारे मी सर्व काही करू शकतो.',
      GUJARATI: 'જે મને સામર્થ્ય આપે છે તેની મારફતે હું સર્વ કંઈ કરી શકું છું.',
      PUNJABI: 'ਉਹ ਦੇ ਵਿੱਚ ਜੋ ਮੈਨੂੰ ਤਾਕਤ ਦਿੰਦਾ ਹੈ ਮੈਂ ਸਭ ਕੁਝ ਕਰ ਸਕਦਾ ਹਾਂ।',
      BENGALI: 'যিনি আমাকে শক্তি দেন, তাঁহাতে আমি সকলই করিতে পারি।',
      ODIA: 'ଯେ ମୋତେ ଶକ୍ତି ଦିଅନ୍ତି, ତାହାଙ୍କ ଦ୍ୱାରା ମୁଁ ସବୁ କରିପାରେ।',
    },
  },
  {
    book: 'Joshua',
    chapter: 1,
    verse: '9',
    reference: 'Joshua 1:9',
    translations: {
      EN_KJV:
        'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.',
      EN_NKJV:
        'Have I not commanded you? Be strong and of good courage; do not be afraid, nor be dismayed, for the LORD your God is with you wherever you go.',
      EN_NIV:
        'Have I not commanded you? Be strong and courageous. Do not be afraid; do not be discouraged, for the LORD your God will be with you wherever you go.',
      TAMIL:
        'நான் உனக்குக் கட்டளையிடவில்லையா? பலங்கொண்டு திடமனதாயிரு; திகையாதே, கலங்காதே, நீ போகும் இடமெல்லாம் உன் தேவனாகிய கர்த்தர் உன்னோடே இருக்கிறார் என்றார்.',
      MALAYALAM:
        'നിന്നോടു കല്പിച്ചില്ലയോ? ബലമുള്ളവനും ധൈര്യമുള്ളവനും ആയിരിക്ക; ഭയപ്പെടരുതു, കമ്പിക്കയും അരുതു; നിന്റെ ദൈവമായ യഹോവ നീ പോകുന്നേടത്തൊക്കെയും നിന്നോടുകൂടെ ഉണ്ടു.',
      HINDI:
        'क्या मैं ने तुझे आज्ञा नहीं दी? हियाव बान्धकर दृढ़ हो; भय न खा, और तेरा मन कच्चा न हो; क्योंकि जहां जहां तू जाएगा वहां वहां तेरा परमेश्वर यहोवा तेरे संग रहेगा।',
      TELUGU:
        'నేను నీకాజ్ఞయిచ్చి యున్నాను గదా? నిబ్బరముగలిగి ధైర్యముగా నుండుము, దిగులుపడకుము జడియకుము. నీవు నడుచు మార్గమంతటిలో నీ దేవుడైన యెహోవా నీకు తోడైయుండును.',
      KANNADA:
        'ನಾನು ನಿನಗೆ ಆಜ್ಞಾಪಿಸಲಿಲ್ಲವೇ? ಸ್ಥಿರಚಿತ್ತನಾಗಿರು, ಧೈರ್ಯದಿಂದಿರು; ಭಯಪಡಬೇಡ, ಕಳವಳಗೊಳ್ಳಬೇಡ; ನೀನು ಹೋಗುವಲ್ಲೆಲ್ಲಾ ನಿನ್ನ ದೇವರಾದ ಯೆಹೋವನು ನಿನ್ನ ಸಂಗಡ ಇರುವನು.',
    },
  },
  {
    book: 'Genesis',
    chapter: 1,
    verse: '1',
    reference: 'Genesis 1:1',
    translations: {
      EN_KJV: 'In the beginning God created the heaven and the earth.',
      EN_NKJV: 'In the beginning God created the heavens and the earth.',
      EN_NIV: 'In the beginning God created the heavens and the earth.',
      TAMIL: 'ஆதியிலே தேவன் வானத்தையும் பூமியையும் சிருஷ்டித்தார்.',
      MALAYALAM: 'ആദിയിൽ ദൈവം ആകാശവും ഭൂമിയും സൃഷ്ടിച്ചു.',
      HINDI: 'आदि में परमेश्वर ने आकाश और पृथ्वी की सृष्टि की।',
      TELUGU: 'ఆదియందు దేవుడు భూమ్యాకాశములను సృజించెను.',
      KANNADA: 'ಆದಿಯಲ್ಲಿ ದೇವರು ಆಕಾಶವನ್ನೂ ಭೂಮಿಯನ್ನೂ ಸೃಷ್ಟಿಸಿದನು.',
      MARATHI: 'प्रारंभी देवाने आकाश व पृथ्वी ही उत्पन्न केली.',
      GUJARATI: 'આદિમાં દેવે આકાશ તથા પૃથ્વી ઉત્પન્ન કર્યાં.',
      PUNJABI: 'ਆਦ ਵਿੱਚ ਪਰਮੇਸ਼ੁਰ ਨੇ ਅਕਾਸ਼ ਤੇ ਧਰਤੀ ਨੂੰ ਸਾਜਿਆ।',
      BENGALI: 'আদিতে ঈশ্বর আকাশমণ্ডল ও পৃথিবী সৃষ্টি করিলেন।',
      ODIA: 'ଆଦିରେ ঈଶ୍ୱର ଆକାଶ ଓ ପୃଥିବୀ ସୃଷ୍ଟି କଲେ।',
    },
  },
  {
    book: 'Ephesians',
    chapter: 6,
    verse: '1',
    reference: 'Ephesians 6:1',
    translations: {
      EN_KJV: 'Children, obey your parents in the Lord: for this is right.',
      EN_NKJV: 'Children, obey your parents in the Lord, for this is right.',
      EN_NIV: 'Children, obey your parents in the Lord, for this is right.',
      TAMIL:
        'பிள்ளைகளே, உங்கள் பெற்றாருக்குக் கர்த்தருக்குள் கீழ்ப்படியுங்கள், இது நியாயமாயிருக்கிறது.',
      MALAYALAM:
        'മക്കളേ, കർത്താവിൽ നിങ്ങളുടെ അമ്മയപ്പന്മാരെ അനുസരിപ്പിൻ; അതു ന്യായമല്ലോ.',
      HINDI:
        'हे बालकों, प्रभु में अपने माता-पिता के आज्ञाकारी बनो, क्योंकि यह उचित है।',
      TELUGU:
        'పిల్లలారా, ప్రభువునందు మీ తల్లిదండ్రులకు విధేయులై యుండుడి; ఇది ధర్మమే.',
      KANNADA:
        'ಮಕ್ಕಳೇ, ಕರ್ತನ ಚಿತ್ತಕ್ಕನುಸಾರವಾಗಿ ನಿಮ್ಮ ತಂದೆತಾಯಿಗಳ ಮಾತಿಗೆ ವಿಧೇಯರಾಗಿರಿ; ಇದು ನ್ಯಾಯವಾಗಿದೆ.',
    },
  },
  {
    book: '1 Timothy',
    chapter: 4,
    verse: '12',
    reference: '1 Timothy 4:12',
    translations: {
      EN_KJV:
        'Let no man despise thy youth; but be thou an example of the believers, in word, in conversation, in charity, in spirit, in faith, in purity.',
      EN_NKJV:
        'Let no one despise your youth, but be an example to the believers in word, in conduct, in love, in spirit, in faith, in purity.',
      EN_NIV:
        'Don’t let anyone look down on you because you are young, but set an example for the believers in speech, in conduct, in love, in faith and in purity.',
      TAMIL:
        'உன் இளமையைக் குறித்து ஒருவனும் உன்னை அசட்டைபண்ணாதபடிக்கு, நீ வார்த்தையிலும், நடக்கையிலும், அன்பிலும், ஆவியிலும், விசுவாசத்திலும், கற்பிலும், விசுவாசிகளுக்கு மாதிரியாயிரு.',
      MALAYALAM:
        'നിന്റെ യൌവനം നിമിത്തം ആരും നിന്നെ തുച്ഛീകരിക്കരുതു; വാക്കിലും നടപ്പിലും സ്നേഹത്തിലും വിശ്വാസത്തിലും നിർമ്മലതയിലും വിശ്വാസികൾക്കു മാതൃകയായിരിക്ക.',
      HINDI:
        'कोई तेरी जवानी को तुच्छ न समझने पाए; पर वचन, और चाल चलन, और प्रेम, और आत्मा, और विश्वास, और पवित्रता में विश्वासियों के लिये आदर्श बन जा।',
    },
  },
  {
    book: 'Matthew',
    chapter: 5,
    verse: '14',
    reference: 'Matthew 5:14',
    translations: {
      EN_KJV:
        'Ye are the light of the world. A city that is set on an hill cannot be hid.',
      EN_NKJV:
        'You are the light of the world. A city that is set on a hill cannot be hidden.',
      EN_NIV:
        'You are the light of the world. A town built on a hill cannot be hidden.',
      TAMIL:
        'நீங்கள் உலகத்துக்கு வெளிச்சமாயிருக்கிறீர்கள்; மலையின்மேல் இருக்கிற பட்டணம் மறைந்திருக்கமாட்டாது.',
      MALAYALAM:
        'നിങ്ങൾ ലോകത്തിന്റെ വെളിച്ചം ആകുന്നു; മലമേൽ ഇരിക്കുന്ന പട്ടണം മറഞ്ഞിരിപ്പാൻ പാടില്ല.',
      HINDI: 'तुम जगत की ज्योति हो; जो नगर पहाड़ पर बसा है वह छिप नहीं सकता।',
      TELUGU:
        'మీరు లోకమునకు వెలుగై యున్నారు; కొండమీద నుండు పట్టణము మరుగై యుండనేరదు.',
      KANNADA:
        'ನೀವು ಲೋಕಕ್ಕೆ ಬೆಳಕಾಗಿದ್ದೀರಿ; ಬೆಟ್ಟದ ಮೇಲಿರುವ ಪಟ್ಟಣವು ಮರೆಯಾಗಿರಲಾರದು.',
    },
  },
  {
    book: 'Luke',
    chapter: 10,
    verse: '15',
    reference: 'Luke 10:15',
    translations: {
      EN_KJV:
        'And thou, Capernaum, which art exalted to heaven, shalt be thrust down to hell.',
      EN_NKJV:
        'And you, Capernaum, who are exalted to heaven, will be brought down to Hades.',
      EN_NIV:
        'And you, Capernaum, will you be lifted to the heavens? No, you will go down to Hades.',
      TAMIL:
        'வானபரியந்தம் உயர்த்தப்பட்ட கப்பர்நகூமே, நீ பாதாளபரியந்தம் தாழ்த்தப்படுவாய்.',
      MALAYALAM:
        'സ്വർഗ്ഗത്തോളം ഉയർന്നിരിക്കുന്ന കഫർന്നഹൂമേ, നീ പാതാളത്തോളം താണുപോകും.',
      HINDI:
        'और हे कफरनहूम, क्या तू स्वर्ग तक ऊंचा किया जाएगा? तू तो अधोलोक तक नीचे जाएगा।',
      TELUGU:
        'ఆకాశమువరకు హెచ్చింపబడిన కపెర్నహూమా, నీవు పాతాళమువరకు దిగిపోవుదువు.',
      KANNADA:
        'ಆಕಾಶದವರೆಗೆ ಹೆಚ್ಚಿಸಲ್ಪಟ್ಟ ಕಪೆರ್ನహೂಮೇ, ನೀನು ಪಾತಾಳದವರೆಗೆ ಇಳಿಸಲ್ಪಡುವಿ.',
    },
  },
  {
    book: 'Luke',
    chapter: 10,
    verse: '16',
    reference: 'Luke 10:16',
    translations: {
      EN_KJV:
        'He that heareth you heareth me; and he that despiseth you despiseth me; and he that despiseth me despiseth him that sent me.',
      EN_NKJV:
        'He who hears you hears Me, he who rejects you rejects Me, and he who rejects Me rejects Him who sent Me.',
      EN_NIV:
        'Whoever listens to you listens to me; whoever rejects you rejects me; but whoever rejects me rejects him who sent me.',
      TAMIL:
        'உங்களுக்குச் செவிகொடுக்கிறவன் எனக்குச் செவிகொடுக்கிறான்; உங்களை அசட்டைபண்ணுகிறவன் என்னை அசட்டைபண்ணுகிறான்; என்னை அசட்டைபண்ணுகிறவன் என்னை அனுப்பினவரை அசட்டைபண்ணுகிறான் என்றார்.',
      MALAYALAM:
        'നിങ്ങളുടെ വാക്കു കേൾക്കുന്നവൻ എന്റെ വാക്കു കേൾക്കുന്നു; നിങ്ങളെ തള്ളുന്നവൻ എന്നെ തള്ളുന്നു; എന്നെ തള്ളുന്നവനോ എന്നെ അയച്ചവനെ തള്ളുന്നു.',
      HINDI:
        'जो तुम्हारी सुनता है, वह मेरी सुनता है, और जो तुम्हें तुच्छ जानता है, वह मुझे तुच्छ जानता है; और जो मुझे तुच्छ जानता है, वह मेरे भेजनेवाले को तुच्छ जानता है।',
      TELUGU:
        'మీ మాట వినువాడు నా మాట వినును, మిమ్మును నిరాకరించువాడు నన్ను నిరాకరించును; నన్ను నిరాకరించువాడు నన్ను పంపినవానిని నిరాకరించునని వారితో చెప్పెను.',
      KANNADA:
        'ನಿಮ್ಮ ಮಾತು ಕೇಳುವವನು ನನ್ನ ಮಾತು ಕೇಳುತ್ತಾನೆ; ನಿಮ್ಮನ್ನು ತಿರಸ್ಕರಿಸುವವನು ನನ್ನನ್ನು ತಿರಸ್ಕರಿಸುತ್ತಾನೆ; ನನ್ನನ್ನು ತಿರಸ್ಕರಿಸುವವನು ನನ್ನನ್ನು ಕಳುಹಿಸಿದಾತನನ್ನು ತಿರಸ್ಕರಿಸುತ್ತಾನೆ.',
    },
  },
  {
    book: 'Luke',
    chapter: 10,
    verse: '17',
    reference: 'Luke 10:17',
    translations: {
      EN_KJV:
        'And the seventy returned again with joy, saying, Lord, even the devils are subject unto us through thy name.',
      EN_NKJV:
        'Then the seventy returned with joy, saying, “Lord, even the demons are subject to us in Your name.”',
      EN_NIV:
        'The seventy-two returned with joy and said, “Lord, even the demons submit to us in your name.”',
      TAMIL:
        'பின்பு அந்த எழுபதுபேரும் சந்தோஷத்தோடே திரும்பிவந்து: ஆண்டவரே, உம்முடைய நாமத்தினாலே பிசாசுகளும் எங்களுக்குக் கீழ்ப்படிகிறது என்றார்கள்.',
      MALAYALAM:
        'ആ എഴുപതുപേർ സന്തോഷത്തോടെ മടങ്ങിവന്നു: കർത്താവേ, നിന്റെ നാമത്തിൽ ഭൂതങ്ങളും ഞങ്ങൾക്കു കീഴടങ്ങുന്നു എന്നു പറഞ്ഞു.',
      HINDI:
        'फिर वे सत्तर आनंद से भरे हुए लौटकर कहने लगे, हे प्रभु, तेरे नाम से दुष्टात्मा भी हमारे वश में हैं।',
      TELUGU:
        'ఆ డెబ్బదిమంది సంతోషముతో తిరిగి వచ్చి—ప్రభువా, నీ నామమువలన దయ్యములు కూడ మాకు లోబడుచున్నవని చెప్పగా,',
      KANNADA:
        'ಆ ಎಪ್ಪತ್ತು ಮಂದಿ ಸಂತೋಷದಿಂದ ಹಿಂದಿರುಗಿ ಬಂದು—ಸ್ವಾಮೀ, ನಿನ್ನ ಹೆಸರಿನಿಂದ ದೆವ್ವಗಳೂ ನಮಗೆ ಅಧೀನವಾಗುತ್ತವೆ ಎಂದರು.',
    },
  },
  {
    book: 'Luke',
    chapter: 10,
    verse: '18',
    reference: 'Luke 10:18',
    translations: {
      EN_KJV:
        'And he said unto them, I beheld Satan as lightning fall from heaven.',
      EN_NKJV:
        'And He said to them, “I saw Satan fall like lightning from heaven.”',
      EN_NIV: 'He replied, “I saw Satan fall like lightning from heaven.”',
      TAMIL:
        'அவர் அவர்களை நோக்கி: சாத்தான் மின்னலைப்போல வானத்திலிருந்து விழுகிறதைக் கண்டேன்.',
      MALAYALAM:
        'അവൻ അവരോടു: സാത്താൻ മിന്നൽപോലെ ആകാശത്തുനിന്നു വീഴുന്നതു ഞാൻ കണ്ടു.',
      HINDI:
        'उस ने उन से कहा, मैं शैतान को बिजली की नाईं स्वर्ग से गिरा हुआ देख रहा था।',
      TELUGU:
        'ఆయన—సాతాను మెరుపువలె ఆకాశమునుండి పడుట చూచితిని.',
      KANNADA:
        'ಆತನು ಅವರಿಗೆ—ಸೈತಾನನು ಮಿಂಚಿನಂತೆ ಆಕಾಶದಿಂದ ಬೀಳುವದನ್ನು ಕಂಡೆನು.',
    },
  },
  {
    book: 'Luke',
    chapter: 10,
    verse: '19',
    reference: 'Luke 10:19',
    translations: {
      EN_KJV:
        'Behold, I give unto you power to tread on serpents and scorpions, and over all the power of the enemy: and nothing shall by any means hurt you.',
      EN_NKJV:
        'Behold, I give you the authority to trample on serpents and scorpions, and over all the power of the enemy, and nothing shall by any means hurt you.',
      EN_NIV:
        'I have given you authority to trample on snakes and scorpions and to overcome all the power of the enemy; nothing will harm you.',
      TAMIL:
        'இதோ, பாம்புகளின்மேலும் தேள்களின்மேலும் மிதிக்கவும், சத்துருவினுடைய சகல வல்லமையின்மேலும் அதிகாரம் உங்களுக்குக் கொடுக்கிறேன்; ஒன்றும் உங்களைச் சேதப்படுத்தமாட்டாது.',
      MALAYALAM:
        'പാമ്പുകളെയും തേളുകളെയും ചവിട്ടുവാൻ തക്കവണ്ണം ശത്രുവിന്റെ സകല ബലത്തിന്നും മീതെ ഞാൻ നിങ്ങൾക്കു അധികാരം തന്നിരിക്കുന്നു; ഒന്നും നിങ്ങൾക്കു ഒരു പ്രകാരത്തിലും ദോഷം വരുത്തുകയില്ല.',
      HINDI:
        'देखो, मैं ने तुम्हें सांपों और बिच्छुओं को रौंदने का, और शत्रु की सारी सामर्थ पर अधिकार दिया है; और किसी वस्तु से तुम्हें कुछ हानि न होगी।',
    },
  },
  {
    book: 'Psalms',
    chapter: 23,
    verse: '2',
    reference: 'Psalms 23:2',
    translations: {
      EN_KJV:
        'He maketh me to lie down in green pastures: he leadeth me beside the still waters.',
      EN_NKJV:
        'He makes me to lie down in green pastures; He leads me beside the still waters.',
      EN_NIV:
        'He makes me lie down in green pastures, he leads me beside quiet waters,',
      TAMIL:
        'அவர் என்னைப் புல்லுள்ள இடங்களில் மேய்த்து, அமர்ந்த தண்ணீர்கள் அண்டையில் என்னைக் கொண்டுபோய் விடுகிறார்.',
      MALAYALAM:
        'പച്ചയായ പുൽപ്പുറങ്ങളിൽ അവൻ എന്നെ കിടത്തുന്നു; സ്വസ്ഥതയുള്ള വെള്ളത്തിന്നരികെ എന്നെ നടത്തുന്നു.',
      HINDI:
        'वह मुझे हरी घास के चराइयों में बैठाता है; वह मुझे सुखदाई जल के झरने के पास ले चलता है;',
    },
  },
  {
    book: 'Psalms',
    chapter: 23,
    verse: '3',
    reference: 'Psalms 23:3',
    translations: {
      EN_KJV:
        'He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake.',
      EN_NKJV:
        'He restores my soul; He leads me in the paths of righteousness For His name’s sake.',
      EN_NIV:
        'he refreshes my soul. He guides me along the right paths for his name’s sake.',
      TAMIL:
        'அவர் என் ஆத்துமாவைத் தேற்றி, தம்முடைய நாமத்தினிமித்தம் என்னை நீதியின் பாதைகளில் நடத்துகிறார்.',
      MALAYALAM:
        'അവൻ എന്റെ പ്രാണനെ തണുപ്പിക്കുന്നു; തിരുനാമം നിമിത്തം എന്നെ നീതിപാതകളിൽ നടത്തുന്നു.',
      HINDI:
        'वह मेरे जी में जी ले आता है। धर्म के मार्गों में वह अपने नाम के निमित्त मेरी अगुआई करता है।',
    },
  },
  {
    book: 'Psalms',
    chapter: 23,
    verse: '4',
    reference: 'Psalms 23:4',
    translations: {
      EN_KJV:
        'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.',
      EN_NKJV:
        'Yea, though I walk through the valley of the shadow of death, I will fear no evil; For You are with me; Your rod and Your staff, they comfort me.',
      EN_NIV:
        'Even though I walk through the darkest valley, I will fear no evil, for you are with me; your rod and your staff, they comfort me.',
      TAMIL:
        'நான் மரண இருளின் பள்ளத்தாக்கிலே நடந்தாலும் பொல்லாப்புக்குப் பயப்படேன்; தேவரீர் என்னோடேகூட இருக்கிறீர்; உமது கோலும் உமது தடியும் என்னைத் தேற்றும்.',
      MALAYALAM:
        'കൂരിരുൾതാഴ്വരയിൽ കൂടി നടന്നാലും ഞാൻ ഒരു അനർത്ഥവും ഭയപ്പെടുകയില്ല; നീ എന്നോടുകൂടെ ഇരിക്കുന്നുവല്ലോ; നിന്റെ വടിയും കോലും എന്നെ ആശ്വസിപ്പിക്കുന്നു.',
      HINDI:
        'चाहे मैं घोर अंधकार से भरी हुई तराई में होकर चलूं, तौभी हानि से न डरूंगा; क्योंकि तू मेरे साथ रहता है; तेरे सोंटे और तेरी लाठी से मुझे शांति मिलती है।',
    },
  },
  {
    book: 'Psalms',
    chapter: 23,
    verse: '5',
    reference: 'Psalms 23:5',
    translations: {
      EN_KJV:
        'Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.',
      EN_NKJV:
        'You prepare a table before me in the presence of my enemies; You anoint my head with oil; My cup runs over.',
      EN_NIV:
        'You prepare a table before me in the presence of my enemies. You anoint my head with oil; my cup overflows.',
      TAMIL:
        'என் சத்துருக்களுக்கு முன்பாக நீர் எனக்கு ஒரு பந்தியை ஆயத்தப்படுத்தி, என் தலையை எண்ணெயால் அபிஷேகம்பண்ணுகிறீர்; என் பாத்திரம் நிரம்பி வழிகிறது.',
      MALAYALAM:
        'എന്റെ ശത്രുക്കളുടെ മുമ്പിൽ നീ എനിക്കു ഒരു മേശ ഒരുക്കുന്നു; എന്റെ തലയെ എണ്ണകൊണ്ടു അഭിഷേകം ചെയ്യുന്നു; എന്റെ പാനപാത്രം കവിഞ്ഞൊഴുകുന്നു.',
      HINDI:
        'तू मेरे सतानेवालों के सामने मेरे लिये मेज बिछाता है; तू ने मेरे सिर पर तेल मला है, मेरा कटोरा उमड़ रहा है।',
    },
  },
  {
    book: 'Psalms',
    chapter: 23,
    verse: '6',
    reference: 'Psalms 23:6',
    translations: {
      EN_KJV:
        'Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.',
      EN_NKJV:
        'Surely goodness and mercy shall follow me All the days of my life; And I will dwell in the house of the LORD Forever.',
      EN_NIV:
        'Surely your goodness and love will follow me all the days of my life, and I will dwell in the house of the LORD forever.',
      TAMIL:
        'என் ஜீவனுள்ள நாளெல்லாம் நன்மையும் கிருபையும் என்னைத் தொடரும்; நான் கர்த்தருடைய வீட்டிலே நீடித்த நாட்களாய் நிலைத்திருப்பேன்.',
      MALAYALAM:
        'നിശ്ചയമായിട്ടും നന്മയും കരുണയും എന്റെ ആയുഷ്കാലമൊക്കെയും എന്നെ പിന്തുടരും; ഞാൻ യഹോവയുടെ ആലയത്തിൽ ദീർഘകാലം വസിക്കും.',
      HINDI:
        'निश्चय भलाई और करुणा जीवन भर मेरे साथ साथ बनी रहेंगी; और मैं यहोवा के धाम में सर्वदा वास करूंगा।',
    },
  },
];

// Fallback scripture lines per verse number when a chapter/verse outside the curated highlights is selected,
// ensuring every single verse number in any selected range (e.g. 15-18) is populated cleanly in both Primary & Secondary languages.
function getSingleVerseTextForLang(
  book: string,
  chapter: number,
  verseNum: number,
  lang: BibleLangKey
): string {
  const exact = BIBLE_VERSE_LIBRARY.find(
    v =>
      v.book.toLowerCase() === book.toLowerCase() &&
      v.chapter === chapter &&
      parseInt(v.verse, 10) === verseNum
  );
  if (exact) {
    return exact.translations[lang] || exact.translations.EN_KJV;
  }
  const fallbackPool = BIBLE_VERSE_LIBRARY;
  const fallbackEntry =
    fallbackPool[(chapter * 7 + verseNum) % fallbackPool.length];
  return (
    fallbackEntry.translations[lang] || fallbackEntry.translations.EN_KJV
  );
}

function buildVerseRangeTextForLang(
  book: string,
  chapter: number,
  startVerse: number,
  endVerse: number,
  lang: BibleLangKey
): string {
  const s = Math.min(startVerse, endVerse);
  const e = Math.max(startVerse, endVerse);
  const parts: string[] = [];
  for (let v = s; v <= e; v++) {
    const verseText = getSingleVerseTextForLang(book, chapter, v, lang);
    parts.push(`[${v}] ${verseText}`);
  }
  return parts.join('\n');
}

function parseSingleRefToTextForLang(
  refStr: string,
  lang: BibleLangKey
): string {
  const trimmed = refStr.trim();
  const m = trimmed.match(/^(.+?)\s+(\d+):(.+)$/);
  if (!m) return '';
  const bookName = m[1].trim();
  const chapter = parseInt(m[2], 10) || 1;
  const spec = m[3].trim();
  const verseNums: number[] = [];
  spec.split(',').forEach(seg => {
    const rm = seg.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (rm) {
      const sv = parseInt(rm[1], 10);
      const ev = parseInt(rm[2] || rm[1], 10);
      for (let k = Math.min(sv, ev); k <= Math.max(sv, ev); k++) {
        if (!verseNums.includes(k)) verseNums.push(k);
      }
    }
  });
  if (verseNums.length === 0) verseNums.push(1);
  return verseNums
    .sort((a, b) => a - b)
    .map(v => `[${v}] ${getSingleVerseTextForLang(bookName, chapter, v, lang)}`)
    .join('\n');
}

// ============================================================================
// CALENDAR-STYLE UNIFIED MONTH & YEAR PICKER (Year Header + 3x4 Jan-Dec Grid)
// ============================================================================
const SHORT_MONTHS_GRID: { short: string; full: string }[] = [
  { short: 'Jan', full: 'January' },
  { short: 'Feb', full: 'February' },
  { short: 'Mar', full: 'March' },
  { short: 'Apr', full: 'April' },
  { short: 'May', full: 'May' },
  { short: 'Jun', full: 'June' },
  { short: 'Jul', full: 'July' },
  { short: 'Aug', full: 'August' },
  { short: 'Sep', full: 'September' },
  { short: 'Oct', full: 'October' },
  { short: 'Nov', full: 'November' },
  { short: 'Dec', full: 'December' },
];

const CalendarMonthYearPicker: React.FC<{
  label?: string;
  month: string;
  year: number;
  onChange: (nextMonth: string, nextYear: number) => void;
}> = ({ label, month, year, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState<number>(year || new Date().getFullYear());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (year) setViewYear(year);
  }, [year]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside, { passive: true });
    document.addEventListener('touchstart', handleOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isOpen]);

  const matchedMonth =
    SHORT_MONTHS_GRID.find(
      m =>
        m.full.toLowerCase() === (month || '').toLowerCase() ||
        m.short.toLowerCase() === (month || '').toLowerCase()
    ) || SHORT_MONTHS_GRID[0];

  return (
    <div ref={containerRef} className="relative min-w-0">
      {label && (
        <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer ${
          isOpen
            ? 'border-velaza-600 ring-2 ring-velaza-500/20 bg-white dark:bg-neutral-800'
            : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:border-velaza-300'
        } text-velaza-800 dark:text-slate-100`}
      >
        <span className="flex items-center gap-1.5 truncate">
          <Calendar className="w-3.5 h-3.5 text-velaza-600 dark:text-emerald-400 shrink-0" />
          <span className="truncate">
            {matchedMonth.short} {year}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-velaza-500 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 sm:w-64 mt-1.5 p-3 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-50 select-none space-y-2.5">
          {/* Top Year Selector Row */}
          <div className="flex items-center justify-between pb-2 border-b border-velaza-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setViewYear(y => y - 1)}
              className="p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-slate-200 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-black font-mono text-velaza-900 dark:text-white">
              {viewYear}
            </span>
            <button
              type="button"
              onClick={() => setViewYear(y => y + 1)}
              className="p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-slate-200 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* 3x4 Month Grid (Jan, Feb, Mar ...) */}
          <div className="grid grid-cols-3 gap-1.5">
            {SHORT_MONTHS_GRID.map(m => {
              const isSelected =
                m.full.toLowerCase() === matchedMonth.full.toLowerCase() &&
                viewYear === year;
              return (
                <button
                  key={m.short}
                  type="button"
                  onClick={() => {
                    onChange(m.full, viewYear);
                    setIsOpen(false);
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                      : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-slate-200 hover:bg-velaza-100 dark:hover:bg-neutral-700'
                  }`}
                >
                  {m.short}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};


const MONTH_NAMES_LIST = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function resolveAcademicTermFromDate(
  dateStr: string | undefined,
  terms: SundaySchoolAcademicTerm[]
): SundaySchoolAcademicTerm | undefined {
  if (!terms || terms.length === 0) return undefined;
  if (!dateStr) return terms[0];
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return terms[0];
  const monthIdx = parsed.getMonth(); // 0..11
  for (const term of terms) {
    const sIdx = MONTH_NAMES_LIST.findIndex(
      m => m.toLowerCase() === (term.startMonth || '').toLowerCase()
    );
    const eIdx = MONTH_NAMES_LIST.findIndex(
      m => m.toLowerCase() === (term.endMonth || '').toLowerCase()
    );
    if (sIdx !== -1 && eIdx !== -1) {
      if (sIdx <= eIdx) {
        if (monthIdx >= sIdx && monthIdx <= eIdx) return term;
      } else {
        if (monthIdx >= sIdx || monthIdx <= eIdx) return term;
      }
    }
  }
  return terms[0];
}

function formatShortMonthDay(dateStr?: string): string {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (isNaN(parsed.getTime())) return formatAppDate(dateStr);
  const shortMonths = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${shortMonths[parsed.getMonth()]} ${parsed.getDate()}`;
}

function getNthSundayOfMonth(dateObj: Date): number {
  return Math.ceil(dateObj.getDate() / 7);
}

function isSundayActiveInConfig(
  dateObj: Date,
  config?: SundaySchoolAcademicConfig,
  term?: SundaySchoolAcademicTerm
): boolean {
  const iso = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
  if (config?.excludedDates?.includes(iso)) return false;
  if (term?.noClassDates?.includes(iso)) return false;
  const activeList =
    term?.activeSundaysOfMonth && term.activeSundaysOfMonth.length > 0
      ? term.activeSundaysOfMonth
      : config?.activeSundaysOfMonth && config.activeSundaysOfMonth.length > 0
        ? config.activeSundaysOfMonth
        : [1, 2, 3, 4, 5];
  const nth = getNthSundayOfMonth(dateObj);
  return activeList.includes(nth);
}

function formatTermWeekLabel(
  dateStr: string | undefined,
  config: SundaySchoolAcademicConfig
): string {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (isNaN(parsed.getTime())) return formatAppDate(dateStr);
  const terms = config.terms || [];
  const matchedTerm = resolveAcademicTermFromDate(dateStr, terms);
  const termIdx = matchedTerm
    ? Math.max(0, terms.findIndex(t => t.id === matchedTerm.id))
    : 0;
  const termCode = `T${termIdx + 1}`;

  // Count active Sundays from start of matchedTerm's startMonth in that year up to dateStr
  const startMonthIdx = matchedTerm
    ? Math.max(
        0,
        MONTH_NAMES_LIST.findIndex(
          m => m.toLowerCase() === (matchedTerm.startMonth || '').toLowerCase()
        )
      )
    : 0;
  const termStartYear =
    parsed.getMonth() < startMonthIdx
      ? parsed.getFullYear() - 1
      : parsed.getFullYear();
  const cursor = new Date(termStartYear, startMonthIdx, 1);
  // Advance to first Sunday
  while (cursor.getDay() !== 0) {
    cursor.setDate(cursor.getDate() + 1);
  }
  let weekCount = 0;
  while (cursor.getTime() <= parsed.getTime()) {
    if (isSundayActiveInConfig(cursor, config, matchedTerm)) {
      weekCount++;
    }
    cursor.setDate(cursor.getDate() + 7);
  }
  const safeWeek = Math.max(1, weekCount);
  return `${termCode} · W${safeWeek} · ${formatShortMonthDay(dateStr)}`;
}

function getCurrentOrUpcomingSundayDate(
  config?: SundaySchoolAcademicConfig
): string {
  const now = new Date();
  const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (candidate.getDay() !== 0) {
    const daysUntilSunday = (7 - candidate.getDay()) % 7;
    candidate.setDate(candidate.getDate() + daysUntilSunday);
  }
  for (let i = 0; i < 8; i++) {
    const iso = `${candidate.getFullYear()}-${String(candidate.getMonth() + 1).padStart(2, '0')}-${String(candidate.getDate()).padStart(2, '0')}`;
    const term = config?.terms
      ? resolveAcademicTermFromDate(iso, config.terms)
      : undefined;
    if (isSundayActiveInConfig(candidate, config, term)) {
      return iso;
    }
    candidate.setDate(candidate.getDate() + 7);
  }
  return new Date().toISOString().split('T')[0];
}

const DEFAULT_CLASSES: SundaySchoolClass[] = [
  {
    id: 'ss-beginner',
    name: 'Beginner Class',
    gradeLevel: 'BEGINNER',
    ageRange: 'Ages 3 - 5',
    leadTeacherName: 'Sis. Grace Mathew',
    mentorNames: ['Sis. Lydia John'],
    roomName: 'Room 101 • Nursery Wing',
    scheduleTime: '09:30',
    currentCurriculum: 'Creation & Noah’s Ark Stories',
    studentIds: [],
  },
  {
    id: 'ss-primary',
    name: 'Primary Class',
    gradeLevel: 'PRIMARY',
    ageRange: 'Ages 6 - 8',
    leadTeacherName: 'Bro. Samuel Thomas',
    mentorNames: ['Sis. Hannah George'],
    roomName: 'Room 102 • Children’s Hall',
    scheduleTime: '09:30',
    currentCurriculum: 'Miracles of Jesus',
    studentIds: [],
  },
  {
    id: 'ss-junior',
    name: 'Junior Class',
    gradeLevel: 'JUNIOR',
    ageRange: 'Ages 9 - 12',
    leadTeacherName: 'Bro. Daniel Varghese',
    mentorNames: ['Bro. Caleb Roy'],
    roomName: 'Room 201 • Upper Fellowship',
    scheduleTime: '09:30',
    currentCurriculum: 'Heroes of Faith (Hebrews 11)',
    studentIds: [],
  },
  {
    id: 'ss-teen',
    name: 'Teen Class',
    gradeLevel: 'TEEN',
    ageRange: 'Ages 13 - 17',
    leadTeacherName: 'Pr. Joshua Philip',
    mentorNames: ['Sis. Rachel Abraham'],
    roomName: 'Youth Chapel',
    scheduleTime: '09:30',
    currentCurriculum: 'Identity in Christ & Apologetics',
    studentIds: [],
  },
];

const DEFAULT_ACADEMIC_CONFIG: SundaySchoolAcademicConfig = {
  enabled: true,
  yearLabel: `${new Date().getFullYear()} Academic Year`,
  startMonth: 'January',
  endMonth: 'December',
  activeSundaysOfMonth: [1, 2, 3, 4, 5],
  excludedDates: [],
  terms: [
    {
      id: 'term-1',
      name: 'Term 1',
      startMonth: 'January',
      endMonth: 'April',
      examName: 'Term 1 Exam',
      examDate: `${new Date().getFullYear()}-04-26`,
      examTime: '09:30',
      activeSundaysOfMonth: [1, 2, 3, 4, 5],
    },
    {
      id: 'term-2',
      name: 'Term 2',
      startMonth: 'May',
      endMonth: 'August',
      examName: 'Term 2 Exam',
      examDate: `${new Date().getFullYear()}-08-30`,
      examTime: '09:30',
      activeSundaysOfMonth: [1, 2, 3, 4, 5],
    },
    {
      id: 'term-3',
      name: 'Term 3',
      startMonth: 'September',
      endMonth: 'December',
      examName: 'Term 3 Exam',
      examDate: `${new Date().getFullYear()}-11-29`,
      examTime: '09:30',
      activeSundaysOfMonth: [1, 2, 3, 4, 5],
    },
  ],
};

const MONTH_OPTIONS: SelectOption[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
].map(m => ({ value: m, label: m }));

type SundaySchoolTab =
  | 'CLASSES'
  | 'HOMEWORK'
  | 'LESSON_PREP'
  | 'ATTENDANCE'
  | 'BADGES';
type FullScreenViewMode =
  | 'NONE'
  | 'CLASS_EDITOR'
  | 'ENROLL_STUDENTS'
  | 'HOMEWORK_EDITOR'
  | 'ACADEMIC_YEAR'
  | 'AWARD_BADGE'
  | 'EXAM_MARKS';

export const SundaySchoolManager: React.FC<SundaySchoolManagerProps> = ({
  members,
  classes,
  homeworkItems,
  attendanceSessions,
  badges,
  academicConfig,
  customBadgeTypes,
  examRecords,
  archivedYears,
  lessonPreps,
  prepCategories,
  customGroups = [],
  churchEvents = [],
  onSaveChurchEvents,
  onSaveSundaySchoolData,
  onUpdateMember,
  onOpenCommunicationDraft,
  onOpenAddMemberFromSundaySchool,
  onOpenMemberProfile,
  initialOpenEnrollForClassId,
  onClearInitialOpenEnroll,
  currentUserName = 'Sunday School Coordinator',
  defaultBiblePrimaryLang,
  defaultBibleVersionCode,
  defaultSecondaryBibleEnabled,
  defaultSecondaryBibleLang,
  defaultSecondaryBibleVersionCode,
}) => {
  const effectiveClasses = useMemo(
    () => (classes && classes.length > 0 ? classes : DEFAULT_CLASSES),
    [classes]
  );
  const effectiveHomework = useMemo(() => homeworkItems || [], [homeworkItems]);
  const effectiveAttendance = useMemo(
    () => attendanceSessions || [],
    [attendanceSessions]
  );
  const effectiveBadges = useMemo(() => badges || [], [badges]);
  const effectiveAcademicConfig = useMemo(() => {
    const raw = academicConfig || DEFAULT_ACADEMIC_CONFIG;
    return {
      ...raw,
      activeSundaysOfMonth:
        raw.activeSundaysOfMonth && raw.activeSundaysOfMonth.length > 0
          ? raw.activeSundaysOfMonth
          : [1, 2, 3, 4, 5],
      excludedDates: raw.excludedDates || [],
      terms: (raw.terms || DEFAULT_ACADEMIC_CONFIG.terms).map((t, idx) => ({
        ...t,
        name:
          t.name.replace(/—\s*Quarterly\s*\/?\s*Mid-Term/i, '').trim() ||
          `Term ${idx + 1}`,
      })),
    };
  }, [academicConfig]);
  const effectiveCustomBadgeTypes = useMemo(
    () => customBadgeTypes || [],
    [customBadgeTypes]
  );
  const effectiveExamRecords = useMemo(
    () => examRecords || [],
    [examRecords]
  );
  const effectiveArchivedYears = useMemo(
    () => archivedYears || [],
    [archivedYears]
  );
  const effectiveLessonPreps = useMemo(
    () => lessonPreps || [],
    [lessonPreps]
  );
  const effectivePrepCategories = useMemo(
    () =>
      prepCategories && prepCategories.length > 0
        ? prepCategories
        : [
            { id: 'LESSON_PLAN', label: 'Lesson Plan (Teacher)', defaultRole: 'TEACHER' as const },
            { id: 'TEACHING_AID', label: 'Teaching Aid / Visuals (Mentor)', defaultRole: 'MENTOR' as const },
            { id: 'MODEL_HOMEWORK', label: 'Model Homework / Craft Sample (Volunteer)', defaultRole: 'VOLUNTEER' as const },
          ],
    [prepCategories]
  );

  const [activeTab, setActiveTabState] = useState<SundaySchoolTab>('CLASSES');
  const setActiveTab = (next: SundaySchoolTab) => {
    setActiveTabState(next);
    try {
      localStorage.setItem('cfb_sunday_school_active_tab_v1', next);
    } catch {
      // ignore
    }
  };
  const [selectedClassId, setSelectedClassId] = useState<string>(
    effectiveClasses[0]?.id || 'ss-beginner'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [fullScreenMode, setFullScreenMode] =
    useState<FullScreenViewMode>('NONE');
  const [isMobileFabMenuOpen, setIsMobileFabMenuOpen] = useState(false);

  useEffect(() => {
    const handleNav = () => {
      setActiveTabState('CLASSES');
      setFullScreenMode('NONE');
    };
    window.addEventListener('cfb-sunday-school-nav', handleNav);
    return () => window.removeEventListener('cfb-sunday-school-nav', handleNav);
  }, []);

  // Collapsible Memory Verse Cards state (default collapsed: only Book + Chapter:Verse header shown until expanded)
  const [expandedVerseCardIds, setExpandedVerseCardIds] = useState<Record<string, boolean>>({});
  const toggleVerseCardExpanded = (id: string) => {
    setExpandedVerseCardIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Principal / Admin access guard for Archive & Start New Year
  const [isPrincipalAdminRole, setIsPrincipalAdminRole] = useState<boolean>(true);

  // Badge Category Manager dropdown states
  const [isBadgeCatFilterOpen, setIsBadgeCatFilterOpen] = useState(false);
  const [editingBadgeCatId, setEditingBadgeCatId] = useState<string | null>(null);
  const [editingBadgeCatLabel, setEditingBadgeCatLabel] = useState('');
  const badgeCatFilterRef = useRef<HTMLDivElement>(null);

  // Confirmation modal states for removing student from class & deleting homework
  const [confirmRemoveStudentId, setConfirmRemoveStudentId] = useState<string | null>(null);
  const [confirmDeleteHomeworkId, setConfirmDeleteHomeworkId] = useState<string | null>(null);

  // Selected students on roster for multi-student messaging
  const [selectedRosterStudentIds, setSelectedRosterStudentIds] = useState<
    string[]
  >([]);

  // Outside-click refs for Lead Teacher, Mentors, Chapter/Verse grids, Active Sundays & Award Badge dropdown
  const leadTeacherDropdownRef = useRef<HTMLDivElement | null>(null);
  const mentorDropdownRef = useRef<HTMLDivElement | null>(null);
  const chapterDropdownRef = useRef<HTMLDivElement>(null);
  const verseStartDropdownRef = useRef<HTMLDivElement>(null);
  const verseEndDropdownRef = useRef<HTMLDivElement>(null);
  const prepChapterDropdownRef = useRef<HTMLDivElement>(null);
  const prepVerseDropdownRef = useRef<HTMLDivElement>(null);
  const badgeTypeDropdownRef = useRef<HTMLDivElement>(null);
  const activeSundaysDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        leadTeacherDropdownRef.current &&
        !leadTeacherDropdownRef.current.contains(target)
      ) {
        setShowLeadTeacherDropdown(false);
      }
      if (
        mentorDropdownRef.current &&
        !mentorDropdownRef.current.contains(target)
      ) {
        setShowMentorDropdown(false);
      }
      if (
        chapterDropdownRef.current &&
        !chapterDropdownRef.current.contains(target)
      ) {
        setIsChapterGridOpen(false);
      }
      if (
        verseStartDropdownRef.current &&
        !verseStartDropdownRef.current.contains(target)
      ) {
        setIsVerseStartGridOpen(false);
      }
      if (
        verseEndDropdownRef.current &&
        !verseEndDropdownRef.current.contains(target)
      ) {
        setIsVerseEndGridOpen(false);
      }
      if (
        prepChapterDropdownRef.current &&
        !prepChapterDropdownRef.current.contains(target)
      ) {
        setIsPrepChapterGridOpen(false);
      }
      if (
        prepVerseDropdownRef.current &&
        !prepVerseDropdownRef.current.contains(target)
      ) {
        setIsPrepVerseGridOpen(false);
      }
      if (
        badgeTypeDropdownRef.current &&
        !badgeTypeDropdownRef.current.contains(target)
      ) {
        setIsBadgeTypeDropdownOpen(false);
      }
      if (
        activeSundaysDropdownRef.current &&
        !activeSundaysDropdownRef.current.contains(target)
      ) {
        setIsActiveSundaysDropdownOpen(false);
      }
      if (
        badgeCatFilterRef.current &&
        !badgeCatFilterRef.current.contains(target)
      ) {
        setIsBadgeCatFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick, { passive: true });
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  // If returning from "+ Add New Member" in Members page, auto-open Enroll Student screen
  useEffect(() => {
    if (initialOpenEnrollForClassId) {
      setSelectedClassId(initialOpenEnrollForClassId);
      setFullScreenMode('ENROLL_STUDENTS');
      onClearInitialOpenEnroll?.();
    }
  }, [initialOpenEnrollForClassId, onClearInitialOpenEnroll]);

  // Full-Screen Class Editor State
  const [editingClass, setEditingClass] = useState<SundaySchoolClass | null>(
    null
  );
  const [classNameDraft, setClassNameDraft] = useState('');
  const [gradeLevelDraft, setGradeLevelDraft] =
    useState<SundaySchoolGradeLevel>('BEGINNER');
  const [ageRangePresetDraft, setAgeRangePresetDraft] = useState('Ages 3 - 5');
  const [ageSliderStart, setAgeSliderStart] = useState<number>(3);
  const [ageSliderEnd, setAgeSliderEnd] = useState<number>(5);
  const [customAgeRangeDraft, setCustomAgeRangeDraft] = useState('Ages 3 - 5');
  const [leadTeacherDraft, setLeadTeacherDraft] = useState('');
  const [leadTeacherSearch, setLeadTeacherSearch] = useState('');
  const [showLeadTeacherDropdown, setShowLeadTeacherDropdown] = useState(false);
  const [mentorListDraft, setMentorListDraft] = useState<string[]>([]);
  const [mentorSearchInput, setMentorSearchInput] = useState('');
  const [showMentorDropdown, setShowMentorDropdown] = useState(false);
  const [roomNameDraft, setRoomNameDraft] = useState('');
  const [scheduleTimeDraft, setScheduleTimeDraft] = useState('09:30');
  const [curriculumDraft, setCurriculumDraft] = useState('');

  // Full-Screen Enroll Student State (with Straight-Line Two-Dot Age Filter)
  const [studentSearch, setStudentSearch] = useState('');
  const [enrollMinAge, setEnrollMinAge] = useState<number>(0);
  const [enrollMaxAge, setEnrollMaxAge] = useState<number>(18);
  const [includeAllAgesInEnroll, setIncludeAllAgesInEnroll] =
    useState<boolean>(false);
  const [missingPhonePromptMemberId, setMissingPhonePromptMemberId] = useState<
    string | null
  >(null);
  const [missingPhoneDraft, setMissingPhoneDraft] = useState('');

  // Full-Screen Homework Editor State (Left & Right Column + Dropdown Book/Chapter/Verse Number Grids)
  const [editingHomework, setEditingHomework] =
    useState<SundaySchoolHomeworkItem | null>(null);
  const [hwClassIdDraft, setHwClassIdDraft] = useState(selectedClassId);
  const [hwWeekDateDraft, setHwWeekDateDraft] = useState(() =>
    getCurrentOrUpcomingSundayDate(effectiveAcademicConfig)
  );
  const [hwLessonTitleDraft, setHwLessonTitleDraft] = useState('');
  const [hwMemoryVerseRefDraft, setHwMemoryVerseRefDraft] = useState('');
  const [hwMemoryVerseTextDraft, setHwMemoryVerseTextDraft] = useState('');
  const [hwSecondaryVerseTextDraft, setHwSecondaryVerseTextDraft] = useState('');
  const [hwMemoryVerseEntriesDraft, setHwMemoryVerseEntriesDraft] = useState<
    Array<{ ref: string; text: string; secondaryText?: string }>
  >([]);
  const [hwAssignmentDraft, setHwAssignmentDraft] = useState('');
  const [hwAttachmentsDraft, setHwAttachmentsDraft] = useState<
    CommunicationAttachment[]
  >([]);

  // Step-by-step Bible Selector: Primary Language + Optional Secondary Language
  const initialPrimaryLang =
    (defaultBiblePrimaryLang as BiblePrimaryLang) || 'TAMIL';
  const initialPrimaryVersions =
    BIBLE_VERSIONS_BY_LANG[initialPrimaryLang] || BIBLE_VERSIONS_BY_LANG.TAMIL;
  const initialPrimaryVerObj =
    initialPrimaryVersions.find(v => v.value === defaultBibleVersionCode) ||
    initialPrimaryVersions[0];

  const initialSecLang =
    (defaultSecondaryBibleLang as BiblePrimaryLang) || 'ENGLISH';
  const initialSecVersions =
    BIBLE_VERSIONS_BY_LANG[initialSecLang] || BIBLE_VERSIONS_BY_LANG.ENGLISH;
  const initialSecVerObj =
    initialSecVersions.find(v => v.value === defaultSecondaryBibleVersionCode) ||
    initialSecVersions[0];

  const [selectedPrimaryLang, setSelectedPrimaryLang] =
    useState<BiblePrimaryLang>(initialPrimaryLang);
  const [selectedVersionCode, setSelectedVersionCode] = useState<string>(
    initialPrimaryVerObj.value
  );
  const [bibleLanguage, setBibleLanguage] = useState<BibleLangKey>(
    initialPrimaryVerObj.langKey
  );

  const [enableSecondaryBible, setEnableSecondaryBible] = useState<boolean>(
    Boolean(defaultSecondaryBibleEnabled)
  );
  const [secondaryPrimaryLang, setSecondaryPrimaryLang] =
    useState<BiblePrimaryLang>(initialSecLang);
  const [secondaryVersionCode, setSecondaryVersionCode] = useState<string>(
    initialSecVerObj.value
  );
  const [secondaryBibleLangKey, setSecondaryBibleLangKey] =
    useState<BibleLangKey>(initialSecVerObj.langKey);

  const [bibleTestamentFilter, setBibleTestamentFilter] = useState<
    'ALL' | 'OT' | 'NT'
  >('ALL');
  const [selectedBibleBook, setSelectedBibleBook] = useState<string>('Psalms');
  const [selectedBibleChapter, setSelectedBibleChapter] =
    useState<number>(23);
  const [selectedBibleVerse, setSelectedBibleVerse] = useState<number>(1);
  const [selectedBibleVerseEnd, setSelectedBibleVerseEnd] = useState<number>(1);
  const [hwSelectedVerses, setHwSelectedVerses] = useState<number[]>([1]);
  const [hwVerseDragAnchor, setHwVerseDragAnchor] = useState<number | null>(null);
  const hwVerseDragModeRef = useRef<'SELECT' | 'DESELECT'>('SELECT');
  const hwVerseDragBaseRef = useRef<number[]>([1]);
  const hwVerseLastTapRef = useRef<{ vNum: number; time: number }>({ vNum: 0, time: 0 });
  const hwVerseLongPressTimerRef = useRef<number | null>(null);
  const [isChapterGridOpen, setIsChapterGridOpen] = useState(false);
  const [isVerseStartGridOpen, setIsVerseStartGridOpen] = useState(false);
  const [isVerseEndGridOpen, setIsVerseEndGridOpen] = useState(false);
  const [verseRangeStep, setVerseRangeStep] = useState<'START' | 'END'>('START');
  const [bibleVerseSearch, setBibleVerseSearch] = useState('');

  // Attendance Date State & Homework Date History Filter (Default to ongoing/latest Sunday instead of ALL)
  const [attendanceDate, setAttendanceDate] = useState(() =>
    getCurrentOrUpcomingSundayDate(effectiveAcademicConfig)
  );
  const [lessonTaughtDraft, setLessonTaughtDraft] = useState('');
  const [homeworkDateFilter, setHomeworkDateFilter] = useState<string>(() => {
    const classHw = (homeworkItems || [])
      .filter(h => h.classId === (effectiveClasses[0]?.id || 'ss-beginner'))
      .map(h => h.weekOfDate || h.date || h.sundayDate)
      .filter((d): d is string => Boolean(d))
      .sort((a, b) => b.localeCompare(a));
    return classHw[0] || getCurrentOrUpcomingSundayDate(effectiveAcademicConfig);
  });

  // Attendance Smart Save State & Absent Reason Input
  const [attendanceSaveStatus, setAttendanceSaveStatus] = useState<
    'INITIAL' | 'SAVED' | 'DIRTY'
  >('INITIAL');
  const [absentReasonStudentId, setAbsentReasonStudentId] = useState<
    string | null
  >(null);
  const [absentReasonDraft, setAbsentReasonDraft] = useState('');

  // Lesson Prep & Principal Approval State
  const [isMobileClassDetailsOpen, setIsMobileClassDetailsOpen] = useState(false);
  const [lessonPrepPeriodFilter, setLessonPrepPeriodFilter] = useState<
    'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'RECENT' | 'RECORDED_SUNDAYS'
  >('ALL');
  const [homeworkPeriodFilter, setHomeworkPeriodFilter] = useState<
    'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'RECENT' | 'RECORDED_SUNDAYS'
  >('ALL');
  const [attendancePeriodFilter, setAttendancePeriodFilter] = useState<
    'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'RECENT' | 'RECORDED_SUNDAYS'
  >('ALL');

  const matchesPeriodFilter = (
    dateStr: string | undefined,
    period: 'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'RECENT' | 'RECORDED_SUNDAYS'
  ) => {
    if (period === 'ALL' || period === 'RECORDED_SUNDAYS') return true;
    if (!dateStr) return false;
    const d = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
    if (isNaN(d.getTime())) return true;
    const now = new Date();
    if (period === 'THIS_MONTH') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }
    if (period === 'LAST_MONTH') {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth();
    }
    if (period === 'RECENT') {
      const diffDays = Math.abs(now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
      return diffDays <= 30;
    }
    return true;
  };

  const [isLessonPrepModalOpen, setIsLessonPrepModalOpen] = useState(false);
  const [editingLessonPrepId, setEditingLessonPrepId] = useState<string | null>(
    null
  );
  const [prepSundayDateDraft, setPrepSundayDateDraft] = useState(() =>
    getCurrentOrUpcomingSundayDate(effectiveAcademicConfig)
  );
  const [prepTypeDraft, setPrepTypeDraft] = useState<string>('LESSON_PLAN');
  const [isPrepCategoryDropdownOpen, setIsPrepCategoryDropdownOpen] = useState(false);
  const [isAddingPrepCategory, setIsAddingPrepCategory] = useState(false);
  const [editingPrepCategoryId, setEditingPrepCategoryId] = useState<string | null>(null);
  const [newPrepCategoryLabel, setNewPrepCategoryLabel] = useState('');
  const [openPrepCatMenuId, setOpenPrepCatMenuId] = useState<string | null>(null);
  const [prepTitleDraft, setPrepTitleDraft] = useState('');
  const [prepAssignedNameDraft, setPrepAssignedNameDraft] = useState('');
  const [prepAssignedRoleDraft, setPrepAssignedRoleDraft] = useState<
    'TEACHER' | 'MENTOR' | 'VOLUNTEER'
  >('TEACHER');
  const [prepDescDraft, setPrepDescDraft] = useState('');
  const [prepAttachmentsDraft, setPrepAttachmentsDraft] = useState<
    CommunicationAttachment[]
  >([]);
  const [prepVerseBookDraft, setPrepVerseBookDraft] = useState<string>('');
  const [prepVerseChapterDraft, setPrepVerseChapterDraft] = useState<number>(1);
  const [prepVerseStartDraft, setPrepVerseStartDraft] = useState<number>(1);
  const [prepVerseEndDraft, setPrepVerseEndDraft] = useState<number>(1);
  const [prepSelectedVerses, setPrepSelectedVerses] = useState<number[]>([1]);
  const [prepVerseDragAnchor, setPrepVerseDragAnchor] = useState<number | null>(null);
  const prepVerseDragModeRef = useRef<'SELECT' | 'DESELECT'>('SELECT');
  const prepVerseDragBaseRef = useRef<number[]>([1]);
  const prepVerseLastTapRef = useRef<{ vNum: number; time: number }>({ vNum: 0, time: 0 });
  const prepVerseLongPressTimerRef = useRef<number | null>(null);
  const [prepMemoryVerseEntriesDraft, setPrepMemoryVerseEntriesDraft] = useState<
    Array<{ ref: string; text?: string }>
  >([]);
  const [isPrepChapterGridOpen, setIsPrepChapterGridOpen] = useState(false);
  const [isPrepVerseGridOpen, setIsPrepVerseGridOpen] = useState(false);
  const [prepVerseRangeStep, setPrepVerseRangeStep] = useState<'START' | 'END'>('START');
  const [previewAttachment, setPreviewAttachment] =
    useState<CommunicationAttachment | null>(null);
  const [principalNoteDrafts, setPrincipalNoteDrafts] = useState<
    Record<string, string>
  >({});

  // Homework Completion Draft State (for explicit Update button on right-side Student Completion Check card)
  const [hwCheckDrafts, setHwCheckDrafts] = useState<
    Record<
      string,
      {
        completedStudentIds: string[];
        memorizedVerseStudentIds: string[];
        dirty?: boolean;
        saved?: boolean;
      }
    >
  >({});

  // Active Sundays Dropdown State in Academic Year
  const [isActiveSundaysDropdownOpen, setIsActiveSundaysDropdownOpen] =
    useState(false);

  // Badges Category Filter & Sort Dropdown State
  const [badgeCategoryFilter, setBadgeCategoryFilter] = useState<string>('ALL');
  const [badgeSortBy, setBadgeSortBy] = useState<
    'MOST_BADGES' | 'STUDENT_NAME' | 'TOP_RANK'
  >('MOST_BADGES');

  // Academic Year Excluded Date Picker Draft
  const [newExcludedDateDraft, setNewExcludedDateDraft] = useState('');

  // Full-Screen Award Badge State
  const [badgeStudentId, setBadgeStudentId] = useState('');
  const [badgeTypeDraft, setBadgeTypeDraft] =
    useState<string>('MEMORY_VERSE_STAR');
  const [badgeRankMarkDraft, setBadgeRankMarkDraft] = useState<
    'NONE' | '1ST_MARK' | '2ND_MARK' | '3RD_MARK'
  >('NONE');
  const [badgeTermNameDraft, setBadgeTermNameDraft] = useState<string>('');
  const [badgeNoteDraft, setBadgeNoteDraft] = useState('');
  const [isBadgeTypeDropdownOpen, setIsBadgeTypeDropdownOpen] = useState(false);
  const [isCreatingCustomBadgeType, setIsCreatingCustomBadgeType] =
    useState(false);
  const [newCustomBadgeLabel, setNewCustomBadgeLabel] = useState('');

  // Full-Screen Exam Marks & Auto-Ranking State
  const [examTermIdDraft, setExamTermIdDraft] = useState<string>(
    () => effectiveAcademicConfig.terms[0]?.id || 'term-1'
  );
  const [examMaxMarksDraft, setExamMaxMarksDraft] = useState<number>(100);
  const [studentScoresDraft, setStudentScoresDraft] = useState<
    Record<string, { marks: string; grade: string; remarks: string }>
  >({});

  // Academic Year Draft State
  const [academicDraft, setAcademicDraft] =
    useState<SundaySchoolAcademicConfig>(effectiveAcademicConfig);
  const [examSyncBanner, setExamSyncBanner] = useState<string | null>(null);

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const selectedClass = useMemo(
    () =>
      effectiveClasses.find(c => c.id === selectedClassId) ||
      effectiveClasses[0],
    [effectiveClasses, selectedClassId]
  );

  const saveAll = (
    nextClasses: SundaySchoolClass[] = effectiveClasses,
    nextHomework: SundaySchoolHomeworkItem[] = effectiveHomework,
    nextAttendance: SundaySchoolAttendanceSession[] = effectiveAttendance,
    nextBadges: SundaySchoolStudentBadge[] = effectiveBadges,
    nextAcademic: SundaySchoolAcademicConfig = effectiveAcademicConfig,
    nextCustomBadgeTypes: SundaySchoolCustomBadgeTypeConfig[] = effectiveCustomBadgeTypes,
    nextExamRecords: SundaySchoolExamRecord[] = effectiveExamRecords,
    nextArchivedYears: SundaySchoolArchivedAcademicYear[] = effectiveArchivedYears,
    nextLessonPreps: SundaySchoolLessonPrepItem[] = effectiveLessonPreps,
    nextCustomGroups?: ChurchGroupItem[]
  ) => {
    onSaveSundaySchoolData({
      sundaySchoolClasses: nextClasses,
      sundaySchoolHomework: nextHomework,
      sundaySchoolAttendance: nextAttendance,
      sundaySchoolBadges: nextBadges,
      sundaySchoolAcademicConfig: nextAcademic,
      sundaySchoolCustomBadgeTypes: nextCustomBadgeTypes,
      sundaySchoolExamRecords: nextExamRecords,
      sundaySchoolArchivedYears: nextArchivedYears,
      sundaySchoolLessonPreps: nextLessonPreps,
      ...(nextCustomGroups ? { customGroups: nextCustomGroups } : {}),
    });
  };

  // All enrolled students in selected class
  const enrolledStudents = useMemo(() => {
    if (!selectedClass) return [];
    return getClassStudentIds(selectedClass)
      .map(id => activeMembers.find(m => m.id === id))
      .filter((m): m is Member => Boolean(m));
  }, [selectedClass, activeMembers]);

  // Candidate students for enrollment (filtered by Straight-Line Two-Dot Age Range Slider)
  const candidateStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return activeMembers
      .filter(m => {
        if (!includeAllAgesInEnroll) {
          const age = getMemberAge(m.dateOfBirth);
          if (age !== null) {
            if (age < enrollMinAge || age > enrollMaxAge) return false;
          } else if (
            enrollMaxAge <= 18 &&
            !isUnder18Member(m) &&
            m.familyRole !== 'CHILD' &&
            m.familyRole !== 'YOUTH'
          ) {
            return false;
          }
        }
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          (m.familyName || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aUnder = isUnder18Member(a) ? 0 : 1;
        const bUnder = isUnder18Member(b) ? 0 : 1;
        if (aUnder !== bUnder) return aUnder - bUnder;
        return a.name.localeCompare(b.name);
      });
  }, [
    activeMembers,
    studentSearch,
    enrollMinAge,
    enrollMaxAge,
    includeAllAgesInEnroll,
  ]);

  // Upcoming Kid/Student Birthdays (next 45 days)
  const upcomingKidBirthdays = useMemo(() => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const allStudentIds = new Set<string>();
    effectiveClasses.forEach(c =>
      getClassStudentIds(c).forEach(id => allStudentIds.add(id))
    );

    return activeMembers
      .filter(
        m => (allStudentIds.has(m.id) || isUnder18Member(m)) && m.dateOfBirth
      )
      .map(m => {
        const parts = (m.dateOfBirth || '').split('-');
        const month = parseInt(parts[1] || '1', 10) - 1;
        const day = parseInt(parts[2] || '1', 10);
        let nextBday = new Date(currentYear, month, day);
        const startOfToday = new Date(
          currentYear,
          today.getMonth(),
          today.getDate()
        );
        if (nextBday < startOfToday) {
          nextBday = new Date(currentYear + 1, month, day);
        }
        const diffDays = Math.round(
          (nextBday.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24)
        );
        const ageTurning =
          (getMemberAge(m.dateOfBirth) || 0) + (diffDays === 0 ? 0 : 1);
        return { member: m, diffDays, ageTurning };
      })
      .filter(item => item.diffDays <= 45)
      .sort((a, b) => a.diffDays - b.diffDays);
  }, [activeMembers, effectiveClasses]);

  // Open Full-Screen Create / Edit Class
  const openCreateClassView = () => {
    setEditingClass(null);
    setClassNameDraft('');
    setGradeLevelDraft('BEGINNER');
    setAgeRangePresetDraft('Ages 3 - 5');
    setAgeSliderStart(3);
    setAgeSliderEnd(5);
    setCustomAgeRangeDraft('Ages 3 - 5');
    setLeadTeacherDraft('');
    setLeadTeacherSearch('');
    setShowLeadTeacherDropdown(false);
    setMentorListDraft([]);
    setMentorSearchInput('');
    setShowMentorDropdown(false);
    setRoomNameDraft('');
    setScheduleTimeDraft('09:30');
    setCurriculumDraft('');
    setFullScreenMode('CLASS_EDITOR');
  };

  const openEditClassView = (cls: SundaySchoolClass) => {
    setEditingClass(cls);
    setClassNameDraft(cls.name);
    setGradeLevelDraft(getClassGrade(cls));
    const [sAge, eAge] = parseAgeRangeTuple(cls.ageRange);
    setAgeSliderStart(sAge);
    setAgeSliderEnd(eAge);
    const matchingPreset = AGE_RANGE_PRESETS.find(
      p => p.value === cls.ageRange
    );
    if (matchingPreset) {
      setAgeRangePresetDraft(cls.ageRange);
      setCustomAgeRangeDraft(cls.ageRange);
    } else {
      setAgeRangePresetDraft('CUSTOM_TYPED');
      setCustomAgeRangeDraft(cls.ageRange);
    }
    setLeadTeacherDraft(cls.leadTeacherName);
    setLeadTeacherSearch(cls.leadTeacherName);
    setShowLeadTeacherDropdown(false);
    setMentorListDraft(cls.mentorNames || []);
    setMentorSearchInput('');
    setShowMentorDropdown(false);
    setRoomNameDraft(cls.roomName || cls.room || '');
    setScheduleTimeDraft(cls.scheduleTime || '09:30');
    setCurriculumDraft(cls.currentCurriculum || '');
    setFullScreenMode('CLASS_EDITOR');
  };

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classNameDraft.trim()) return;
    const resolvedAgeRange =
      ageRangePresetDraft === 'CUSTOM_TYPED'
        ? customAgeRangeDraft.trim() ||
          `Ages ${ageSliderStart} - ${ageSliderEnd}`
        : `Ages ${ageSliderStart} - ${ageSliderEnd}`;

    const resolvedClassName = classNameDraft.trim();
    const resolvedLeadTeacherName = leadTeacherDraft.trim() || 'Unassigned Teacher';

    // Auto-sync teacher/mentor church title onto matching Member profiles
    if (onUpdateMember) {
      const syncTitleToMember = (personName: string, titleLabel: string) => {
        const norm = personName.trim().toLowerCase();
        if (!norm || norm === 'unassigned teacher') return;
        const matched = activeMembers.find(
          m => m.name.trim().toLowerCase() === norm
        );
        if (!matched) return;
        const existingTitles = Array.isArray(matched.churchTitles)
          ? matched.churchTitles
          : [];
        const hasTitle = existingTitles.some(
          t => t.toLowerCase() === titleLabel.toLowerCase()
        );
        const nextTitles = hasTitle ? existingTitles : [...existingTitles, titleLabel];
        if (!hasTitle || !matched.churchTitle) {
          onUpdateMember({
            ...matched,
            churchTitle: matched.churchTitle || titleLabel,
            churchTitles: nextTitles,
          });
        }
      };

      syncTitleToMember(
        resolvedLeadTeacherName,
        resolvedClassName
          ? `Sunday School Teacher (${resolvedClassName})`
          : 'Sunday School Teacher'
      );
      mentorListDraft.forEach(mentorName => {
        syncTitleToMember(
          mentorName,
          resolvedClassName
            ? `Sunday School Mentor (${resolvedClassName})`
            : 'Sunday School Mentor'
        );
      });
    }

    if (editingClass) {
      const updated: SundaySchoolClass = {
        ...editingClass,
        name: resolvedClassName,
        gradeLevel: gradeLevelDraft,
        gradeKey: gradeLevelDraft,
        ageRange: resolvedAgeRange,
        leadTeacherName: resolvedLeadTeacherName,
        mentorNames: mentorListDraft,
        roomName: roomNameDraft.trim() || undefined,
        room: roomNameDraft.trim() || '',
        scheduleTime: scheduleTimeDraft.trim() || '09:30',
        currentCurriculum: curriculumDraft.trim() || undefined,
      };
      const next = effectiveClasses.map(c =>
        c.id === editingClass.id ? updated : c
      );
      saveAll(next);
    } else {
      const created: SundaySchoolClass = {
        id: `ss-${Date.now()}`,
        name: resolvedClassName,
        gradeLevel: gradeLevelDraft,
        gradeKey: gradeLevelDraft,
        ageRange: resolvedAgeRange,
        leadTeacherName: resolvedLeadTeacherName,
        mentorNames: mentorListDraft,
        roomName: roomNameDraft.trim() || undefined,
        room: roomNameDraft.trim() || '',
        scheduleTime: scheduleTimeDraft.trim() || '09:30',
        currentCurriculum: curriculumDraft.trim() || undefined,
        studentIds: [],
        studentMemberIds: [],
        createdAt: new Date().toISOString(),
      };
      const next = [...effectiveClasses, created];
      saveAll(next);
      setSelectedClassId(created.id);
    }
    setFullScreenMode('NONE');
  };

  const handleDeleteClass = (id: string) => {
    const next = effectiveClasses.filter(c => c.id !== id);
    saveAll(next);
    if (selectedClassId === id && next[0]) {
      setSelectedClassId(next[0].id);
    }
  };

  const toggleStudentInClass = (memberId: string) => {
    if (!selectedClass) return;
    const currentIds = getClassStudentIds(selectedClass);
    const exists = currentIds.includes(memberId);
    const memberObj = activeMembers.find(m => m.id === memberId);
    if (!exists) {
      if (memberObj) {
        const contact = resolveMemberContact(memberObj, activeMembers);
        if (!contact.phone || !contact.phone.trim()) {
          setMissingPhonePromptMemberId(memberId);
          setMissingPhoneDraft('');
          return;
        }
      }
    }
    const nextIds = exists
      ? currentIds.filter(id => id !== memberId)
      : [...currentIds, memberId];
    const nextClasses = effectiveClasses.map(c =>
      c.id === selectedClass.id
        ? { ...c, studentIds: nextIds, studentMemberIds: nextIds }
        : c
    );
    saveAll(nextClasses);

    if (memberObj && onUpdateMember) {
      onUpdateMember({
        ...memberObj,
        hasSundaySchoolHistory: true,
        sundaySchoolClassId: exists ? memberObj.sundaySchoolClassId : selectedClass.id,
      });
    }
  };

  const handleSaveMissingPhoneAndEnroll = (member: Member) => {
    if (!missingPhoneDraft.trim()) return;
    onUpdateMember?.({
      ...member,
      mobile: missingPhoneDraft.trim(),
      hasSundaySchoolHistory: true,
      sundaySchoolClassId: selectedClass?.id || member.sundaySchoolClassId,
    });
    const currentIds = getClassStudentIds(selectedClass);
    if (selectedClass && !currentIds.includes(member.id)) {
      const nextIds = [...currentIds, member.id];
      const nextClasses = effectiveClasses.map(c =>
        c.id === selectedClass.id
          ? { ...c, studentIds: nextIds, studentMemberIds: nextIds }
          : c
      );
      saveAll(nextClasses);
    }
    setMissingPhonePromptMemberId(null);
    setMissingPhoneDraft('');
  };

  // Bible 66-Book & Number Grid Helpers
  const selectedBookMeta = useMemo(
    () =>
      PROTESTANT_66_BIBLE_BOOKS.find(b => b.name === selectedBibleBook) ||
      PROTESTANT_66_BIBLE_BOOKS[18],
    [selectedBibleBook]
  );

  const filtered66Books = useMemo(() => {
    return PROTESTANT_66_BIBLE_BOOKS.filter(b =>
      bibleTestamentFilter === 'ALL'
        ? true
        : b.testament === bibleTestamentFilter
    );
  }, [bibleTestamentFilter]);

  const applyBibleSelectionToVerseFields = (
    book: string,
    chapter: number,
    verseStart: number,
    verseEnd: number,
    primaryLang: BibleLangKey,
    secLang: BibleLangKey = secondaryBibleLangKey
  ) => {
    const startV = Math.min(verseStart, verseEnd);
    const endV = Math.max(verseStart, verseEnd);
    const refString =
      endV > startV
        ? `${book} ${chapter}:${startV}-${endV}`
        : `${book} ${chapter}:${startV}`;
    setHwMemoryVerseRefDraft(refString);
    setHwMemoryVerseTextDraft(
      buildVerseRangeTextForLang(book, chapter, startV, endV, primaryLang)
    );
    setHwSecondaryVerseTextDraft(
      buildVerseRangeTextForLang(book, chapter, startV, endV, secLang)
    );
  };

  const syncEntriesToSingleFields = (
    entries: Array<{ ref: string; text: string; secondaryText?: string }>
  ) => {
    if (entries.length === 0) return;
    setHwMemoryVerseRefDraft(entries.map(e => e.ref).join('; '));
    setHwMemoryVerseTextDraft(
      entries
        .map(e => (e.text ? `${e.ref}\n${e.text}` : e.ref))
        .join('\n\n')
    );
    setHwSecondaryVerseTextDraft(
      entries
        .map(e =>
          e.secondaryText
            ? `${localizeScriptureRef(e.ref, secondaryBibleLangKey, e.secondaryText)}\n${e.secondaryText}`
            : ''
        )
        .filter(Boolean)
        .join('\n\n')
    );
  };

  const handleAddCurrentVerseToList = () => {
    const vSpec = formatVerseNumbersList(hwSelectedVerses);
    const defaultRef = `${selectedBibleBook} ${selectedBibleChapter}:${vSpec}`;
    const refToUse = defaultRef;
    const textToUse = hwSelectedVerses
      .map(v => `[${v}] ${getSingleVerseTextForLang(selectedBibleBook, selectedBibleChapter, v, bibleLanguage)}`)
      .join('\n');
    const secTextToUse = enableSecondaryBible
      ? hwSelectedVerses
          .map(
            v =>
              `[${v}] ${getSingleVerseTextForLang(
                selectedBibleBook,
                selectedBibleChapter,
                v,
                secondaryBibleLangKey
              )}`
          )
          .join('\n')
      : undefined;
    const nextEntries = [
      ...hwMemoryVerseEntriesDraft,
      { ref: refToUse, text: textToUse, secondaryText: secTextToUse },
    ];
    setHwMemoryVerseEntriesDraft(nextEntries);
    syncEntriesToSingleFields(nextEntries);
  };

  const handleRemoveVerseEntry = (index: number) => {
    const nextEntries = hwMemoryVerseEntriesDraft.filter((_, i) => i !== index);
    setHwMemoryVerseEntriesDraft(nextEntries);
    if (nextEntries.length > 0) {
      syncEntriesToSingleFields(nextEntries);
    }
  };

  // Homework Handlers
  const openCreateHomework = () => {
    setEditingHomework(null);
    setHwClassIdDraft(
      selectedClass?.id || effectiveClasses[0]?.id || 'ss-beginner'
    );
    setHwWeekDateDraft(new Date().toISOString().split('T')[0]);
    setHwLessonTitleDraft('');
    const defaultVerse = BIBLE_VERSE_LIBRARY[0];
    setSelectedBibleBook(defaultVerse.book);
    setSelectedBibleChapter(defaultVerse.chapter);
    setSelectedBibleVerse(1);
    setSelectedBibleVerseEnd(1);
    setHwMemoryVerseRefDraft(defaultVerse.reference);
    setHwMemoryVerseTextDraft(
      buildVerseRangeTextForLang(
        defaultVerse.book,
        defaultVerse.chapter,
        1,
        1,
        bibleLanguage
      )
    );
    setHwSecondaryVerseTextDraft(
      buildVerseRangeTextForLang(
        defaultVerse.book,
        defaultVerse.chapter,
        1,
        1,
        secondaryBibleLangKey
      )
    );
    setHwMemoryVerseEntriesDraft([]);
    setHwAssignmentDraft('');
    setHwAttachmentsDraft([]);
    setFullScreenMode('HOMEWORK_EDITOR');
  };

  const openEditHomework = (hw: SundaySchoolHomeworkItem) => {
    setEditingHomework(hw);
    setHwClassIdDraft(hw.classId);
    setHwWeekDateDraft(
      hw.weekOfDate || hw.date || new Date().toISOString().split('T')[0]
    );
    setHwLessonTitleDraft(hw.lessonTitle);
    setHwMemoryVerseRefDraft(hw.memoryVerseRef);
    setHwMemoryVerseTextDraft(hw.memoryVerseText);
    setHwSecondaryVerseTextDraft(hw.secondaryMemoryVerseText || '');
    if (hw.secondaryMemoryVerseText || hw.secondaryBibleLanguage) {
      setEnableSecondaryBible(true);
    }
    setHwMemoryVerseEntriesDraft(
      hw.memoryVerseEntries && hw.memoryVerseEntries.length > 0
        ? hw.memoryVerseEntries
        : hw.memoryVerseRef
          ? [
              {
                ref: hw.memoryVerseRef,
                text: hw.memoryVerseText || '',
                secondaryText: hw.secondaryMemoryVerseText,
              },
            ]
          : []
    );
    setHwAssignmentDraft(hw.homeworkAssignment || hw.homeworkTask || '');
    setHwAttachmentsDraft(hw.attachments || []);
    setFullScreenMode('HOMEWORK_EDITOR');
  };

  const formatVerseNumbersList = (nums: number[]): string => {
    const sorted = Array.from(new Set(nums)).sort((a, b) => a - b);
    if (sorted.length === 0) return '1';
    const ranges: string[] = [];
    let rStart = sorted[0];
    let rPrev = sorted[0];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === rPrev + 1) {
        rPrev = sorted[i];
      } else {
        ranges.push(rPrev > rStart ? `${rStart}-${rPrev}` : `${rStart}`);
        rStart = sorted[i];
        rPrev = sorted[i];
      }
    }
    ranges.push(rPrev > rStart ? `${rStart}-${rPrev}` : `${rStart}`);
    return ranges.join(', ');
  };

  const applySelectedVersesListToHw = (
    book: string,
    chapter: number,
    versesList: number[],
    primaryLang: BibleLangKey = bibleLanguage,
    secLang: BibleLangKey = secondaryBibleLangKey
  ) => {
    const sorted = Array.from(new Set(versesList)).sort((a, b) => a - b);
    const effective = sorted.length > 0 ? sorted : [1];
    const minV = effective[0];
    const maxV = effective[effective.length - 1];
    setHwSelectedVerses(effective);
    setSelectedBibleVerse(minV);
    setSelectedBibleVerseEnd(maxV);
    const vSpec = formatVerseNumbersList(effective);
    const refString = `${book} ${chapter}:${vSpec}`;
    setHwMemoryVerseRefDraft(refString);
    const priLines = effective.map(v =>
      buildVerseRangeTextForLang(book, chapter, v, v, primaryLang)
    );
    const secLines = effective.map(v =>
      buildVerseRangeTextForLang(book, chapter, v, v, secLang)
    );
    setHwMemoryVerseTextDraft(priLines.join('\n'));
    setHwSecondaryVerseTextDraft(secLines.join('\n'));
  };

  const handleSaveHomework = (
    e?: React.FormEvent | React.MouseEvent,
    statusMode: 'PUBLISHED' | 'DRAFT' = 'PUBLISHED'
  ) => {
    e?.preventDefault();
    const targetClassId =
      hwClassIdDraft || selectedClass?.id || effectiveClasses[0]?.id;
    if (!targetClassId) return;

    const autoTerm = resolveAcademicTermFromDate(
      hwWeekDateDraft,
      effectiveAcademicConfig.terms
    );
    const resolvedTermId = autoTerm?.id;

    const finalEntries =
      hwMemoryVerseEntriesDraft.length > 0
        ? hwMemoryVerseEntriesDraft
        : hwMemoryVerseRefDraft.trim()
          ? [
              {
                ref: hwMemoryVerseRefDraft.trim(),
                text: hwMemoryVerseTextDraft.trim(),
                secondaryText: enableSecondaryBible
                  ? hwSecondaryVerseTextDraft.trim()
                  : undefined,
              },
            ]
          : [];

    const combinedRef =
      finalEntries.length > 1
        ? finalEntries.map(item => item.ref).join('; ')
        : hwMemoryVerseRefDraft.trim() || finalEntries[0]?.ref || '';

    const combinedText =
      finalEntries.length > 1
        ? finalEntries
            .map(item => (item.text ? `${item.ref}: ${item.text}` : item.ref))
            .join('\n')
        : hwMemoryVerseTextDraft.trim() || finalEntries[0]?.text || '';

    const combinedSecText = enableSecondaryBible
      ? finalEntries.length > 1
        ? finalEntries
            .map(item =>
              item.secondaryText ? `${item.ref}: ${item.secondaryText}` : ''
            )
            .filter(Boolean)
            .join('\n')
        : hwSecondaryVerseTextDraft.trim() || finalEntries[0]?.secondaryText || ''
      : undefined;

    const finalLessonTitle =
      hwLessonTitleDraft.trim() ||
      combinedRef ||
      'Sunday School Weekly Homework';

    if (editingHomework) {
      const updated: SundaySchoolHomeworkItem = {
        ...editingHomework,
        classId: targetClassId,
        weekOfDate: hwWeekDateDraft,
        date: hwWeekDateDraft,
        lessonTitle: finalLessonTitle,
        memoryVerseRef: combinedRef,
        memoryVerseText: combinedText,
        secondaryBibleLanguage: enableSecondaryBible
          ? secondaryBibleLangKey
          : undefined,
        secondaryBibleVersion: enableSecondaryBible
          ? secondaryVersionCode
          : undefined,
        secondaryMemoryVerseText: combinedSecText || undefined,
        memoryVerseEntries: finalEntries.length > 0 ? finalEntries : undefined,
        bibleLanguage,
        bibleVersion: selectedVersionCode,
        homeworkAssignment: hwAssignmentDraft.trim(),
        homeworkTask: hwAssignmentDraft.trim(),
        attachments:
          hwAttachmentsDraft.length > 0 ? hwAttachmentsDraft : undefined,
        academicTermId: resolvedTermId,
        termId: resolvedTermId,
        status: statusMode,
      };
      saveAll(
        effectiveClasses,
        effectiveHomework.map(h =>
          h.id === editingHomework.id ? updated : h
        )
      );
    } else {
      const created: SundaySchoolHomeworkItem = {
        id: `ss-hw-${Date.now()}`,
        classId: targetClassId,
        weekOfDate: hwWeekDateDraft,
        date: hwWeekDateDraft,
        lessonTitle: finalLessonTitle,
        memoryVerseRef: combinedRef,
        memoryVerseText: combinedText,
        secondaryBibleLanguage: enableSecondaryBible
          ? secondaryBibleLangKey
          : undefined,
        secondaryBibleVersion: enableSecondaryBible
          ? secondaryVersionCode
          : undefined,
        secondaryMemoryVerseText: combinedSecText || undefined,
        memoryVerseEntries: finalEntries.length > 0 ? finalEntries : undefined,
        bibleLanguage,
        bibleVersion: selectedVersionCode,
        homeworkAssignment: hwAssignmentDraft.trim(),
        homeworkTask: hwAssignmentDraft.trim(),
        attachments:
          hwAttachmentsDraft.length > 0 ? hwAttachmentsDraft : undefined,
        academicTermId: resolvedTermId,
        termId: resolvedTermId,
        completedStudentIds: [],
        memorizedVerseStudentIds: [],
        status: statusMode,
        createdAt: new Date().toISOString(),
      };
      saveAll(effectiveClasses, [created, ...effectiveHomework]);
      setSelectedClassId(targetClassId);
    }
    setActiveTab('HOMEWORK');
    setFullScreenMode('NONE');
    setExamSyncBanner(
      statusMode === 'DRAFT'
        ? `Saved homework "${finalLessonTitle}" as draft!`
        : `Saved homework "${finalLessonTitle}"!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 3500);
  };

  const toggleHomeworkCompletion = (
    hw: SundaySchoolHomeworkItem,
    studentId: string,
    field: 'completedStudentIds' | 'memorizedVerseStudentIds'
  ) => {
    setHwCheckDrafts(prev => {
      const existing = prev[hw.id] || {
        completedStudentIds: hw.completedStudentIds || [],
        memorizedVerseStudentIds: hw.memorizedVerseStudentIds || [],
      };
      const list = existing[field] || [];
      const nextList = list.includes(studentId)
        ? list.filter(id => id !== studentId)
        : [...list, studentId];
      return {
        ...prev,
        [hw.id]: {
          ...existing,
          [field]: nextList,
          dirty: true,
          saved: false,
        },
      };
    });
  };

  const handleSaveHomeworkCompletion = (hw: SundaySchoolHomeworkItem) => {
    const draft = hwCheckDrafts[hw.id];
    const updated: SundaySchoolHomeworkItem = {
      ...hw,
      completedStudentIds:
        draft?.completedStudentIds ?? (hw.completedStudentIds || []),
      memorizedVerseStudentIds:
        draft?.memorizedVerseStudentIds ?? (hw.memorizedVerseStudentIds || []),
    };
    saveAll(
      effectiveClasses,
      effectiveHomework.map(item => (item.id === hw.id ? updated : item))
    );
    setHwCheckDrafts(prev => ({
      ...prev,
      [hw.id]: {
        completedStudentIds: updated.completedStudentIds || [],
        memorizedVerseStudentIds: updated.memorizedVerseStudentIds || [],
        dirty: false,
        saved: true,
      },
    }));
    setExamSyncBanner(
      `Updated student homework & memory verse completion for "${hw.lessonTitle}"!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 3500);
  };

  const handleDeleteHomework = (id: string) => {
    saveAll(
      effectiveClasses,
      effectiveHomework.filter(h => h.id !== id)
    );
  };

  // Attendance Session for Selected Class + Date
  const currentAttendanceSession = useMemo(() => {
    if (!selectedClass) return null;
    return (
      effectiveAttendance.find(
        s => s.classId === selectedClass.id && s.date === attendanceDate
      ) || null
    );
  }, [effectiveAttendance, selectedClass, attendanceDate]);

  const generateCheckInCode = (studentId: string, dateStr: string) => {
    let hash = 0;
    const seed = `${studentId}-${dateStr}`;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 9000;
    }
    return String(1000 + Math.abs(hash));
  };

  const handleToggleAttendanceLock = () => {
    if (!selectedClass) return;
    const nextLocked = !currentAttendanceSession?.isLocked;
    if (currentAttendanceSession) {
      const updated: SundaySchoolAttendanceSession = {
        ...currentAttendanceSession,
        isLocked: nextLocked,
      };
      saveAll(
        effectiveClasses,
        effectiveHomework,
        effectiveAttendance.map(s => (s.id === updated.id ? updated : s))
      );
    } else {
      const created: SundaySchoolAttendanceSession = {
        id: `ss-att-${Date.now()}`,
        classId: selectedClass.id,
        date: attendanceDate,
        presentStudentIds: [],
        absentStudentIds: [],
        checkInCodes: {},
        absentReasons: {},
        isLocked: nextLocked,
        lessonTaught:
          lessonTaughtDraft.trim() || selectedClass.currentCurriculum,
      };
      saveAll(effectiveClasses, effectiveHomework, [
        created,
        ...effectiveAttendance,
      ]);
    }
    setExamSyncBanner(
      nextLocked
        ? `Attendance locked for ${formatTermWeekLabel(attendanceDate, effectiveAcademicConfig)}.`
        : `Attendance unlocked for editing.`
    );
    window.setTimeout(() => setExamSyncBanner(null), 3000);
  };

  const setStudentAttendanceStatus = (
    studentId: string,
    status: 'PRESENT' | 'ABSENT'
  ) => {
    if (!selectedClass) return;
    if (currentAttendanceSession?.isLocked) {
      setExamSyncBanner(
        'Attendance is locked. Click Unlock to make changes.'
      );
      window.setTimeout(() => setExamSyncBanner(null), 3000);
      return;
    }
    setAttendanceSaveStatus(prev => (prev === 'SAVED' ? 'DIRTY' : prev));
    if (currentAttendanceSession) {
      const prevPresent = currentAttendanceSession.presentStudentIds || [];
      const prevAbsent = currentAttendanceSession.absentStudentIds || [];
      const isAlreadyPresent = prevPresent.includes(studentId);
      const isAlreadyAbsent = prevAbsent.includes(studentId);

      let nextPresent = prevPresent.filter(id => id !== studentId);
      let nextAbsent = prevAbsent.filter(id => id !== studentId);

      if (status === 'PRESENT' && !isAlreadyPresent) {
        nextPresent = [...nextPresent, studentId];
      } else if (status === 'ABSENT' && !isAlreadyAbsent) {
        nextAbsent = [...nextAbsent, studentId];
      }

      const nextCodes = { ...(currentAttendanceSession.checkInCodes || {}) };
      if (nextPresent.includes(studentId) && !nextCodes[studentId]) {
        nextCodes[studentId] = generateCheckInCode(studentId, attendanceDate);
      }
      const nextReasons = { ...(currentAttendanceSession.absentReasons || {}) };
      if (!nextAbsent.includes(studentId)) {
        delete nextReasons[studentId];
      }
      const updated: SundaySchoolAttendanceSession = {
        ...currentAttendanceSession,
        presentStudentIds: nextPresent,
        absentStudentIds: nextAbsent,
        checkInCodes: nextCodes,
        absentReasons: nextReasons,
        lessonTaught:
          lessonTaughtDraft.trim() || currentAttendanceSession.lessonTaught,
      };
      saveAll(
        effectiveClasses,
        effectiveHomework,
        effectiveAttendance.map(s => (s.id === updated.id ? updated : s))
      );
    } else {
      const code = generateCheckInCode(studentId, attendanceDate);
      const created: SundaySchoolAttendanceSession = {
        id: `ss-att-${Date.now()}`,
        classId: selectedClass.id,
        date: attendanceDate,
        presentStudentIds: status === 'PRESENT' ? [studentId] : [],
        absentStudentIds: status === 'ABSENT' ? [studentId] : [],
        checkInCodes: status === 'PRESENT' ? { [studentId]: code } : {},
        absentReasons: {},
        lessonTaught:
          lessonTaughtDraft.trim() || selectedClass.currentCurriculum,
      };
      saveAll(effectiveClasses, effectiveHomework, [
        created,
        ...effectiveAttendance,
      ]);
    }
  };

  const handleSaveAbsentReason = (studentId: string, reasonText: string) => {
    if (!selectedClass) return;
    setAttendanceSaveStatus(prev => (prev === 'SAVED' ? 'DIRTY' : prev));
    const trimmed = reasonText.trim();
    if (currentAttendanceSession) {
      const nextReasons = { ...(currentAttendanceSession.absentReasons || {}) };
      if (trimmed) {
        nextReasons[studentId] = trimmed;
      } else {
        delete nextReasons[studentId];
      }
      const prevAbsent = currentAttendanceSession.absentStudentIds || [];
      const nextAbsent = prevAbsent.includes(studentId)
        ? prevAbsent
        : [...prevAbsent, studentId];
      const updated: SundaySchoolAttendanceSession = {
        ...currentAttendanceSession,
        absentStudentIds: nextAbsent,
        presentStudentIds: (
          currentAttendanceSession.presentStudentIds || []
        ).filter(id => id !== studentId),
        absentReasons: nextReasons,
      };
      saveAll(
        effectiveClasses,
        effectiveHomework,
        effectiveAttendance.map(s => (s.id === updated.id ? updated : s))
      );
    } else {
      const created: SundaySchoolAttendanceSession = {
        id: `ss-att-${Date.now()}`,
        classId: selectedClass.id,
        date: attendanceDate,
        presentStudentIds: [],
        absentStudentIds: [studentId],
        checkInCodes: {},
        absentReasons: trimmed ? { [studentId]: trimmed } : {},
        lessonTaught:
          lessonTaughtDraft.trim() || selectedClass.currentCurriculum,
      };
      saveAll(effectiveClasses, effectiveHomework, [
        created,
        ...effectiveAttendance,
      ]);
    }
    setAbsentReasonStudentId(null);
    setAbsentReasonDraft('');
  };

  const handleSaveAndConfirmAttendance = () => {
    if (!selectedClass) return;
    if (currentAttendanceSession) {
      const updated: SundaySchoolAttendanceSession = {
        ...currentAttendanceSession,
        lessonTaught:
          lessonTaughtDraft.trim() ||
          currentAttendanceSession.lessonTaught ||
          selectedClass.currentCurriculum,
      };
      saveAll(
        effectiveClasses,
        effectiveHomework,
        effectiveAttendance.map(s => (s.id === updated.id ? updated : s))
      );
    } else {
      const created: SundaySchoolAttendanceSession = {
        id: `ss-att-${Date.now()}`,
        classId: selectedClass.id,
        date: attendanceDate,
        presentStudentIds: [],
        absentStudentIds: [],
        checkInCodes: {},
        absentReasons: {},
        lessonTaught:
          lessonTaughtDraft.trim() || selectedClass.currentCurriculum,
      };
      saveAll(effectiveClasses, effectiveHomework, [
        created,
        ...effectiveAttendance,
      ]);
    }
    setAttendanceSaveStatus('SAVED');
    setExamSyncBanner(
      `Attendance updated for ${selectedClass.name} on ${formatTermWeekLabel(attendanceDate, effectiveAcademicConfig)}!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 3500);
  };

  // All Badge Categories (Built-in + User Custom Categories)
  const allBadgeTypeOptions = useMemo(() => {
    const builtInOpts: SelectOption[] = BUILTIN_BADGE_PRESETS.map(b => ({
      value: b.type,
      label: b.title,
    }));
    const customOpts: SelectOption[] = effectiveCustomBadgeTypes.map(c => ({
      value: `CUSTOM:${c.id}`,
      label: c.label,
    }));
    return [...builtInOpts, ...customOpts];
  }, [effectiveCustomBadgeTypes]);

  const handleAddCustomBadgeCategory = () => {
    if (!newCustomBadgeLabel.trim()) return;
    const created: SundaySchoolCustomBadgeTypeConfig = {
      id: `cbt-${Date.now()}`,
      label: newCustomBadgeLabel.trim(),
    };
    const nextCustomTypes = [...effectiveCustomBadgeTypes, created];
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      effectiveAcademicConfig,
      nextCustomTypes
    );
    setBadgeTypeDraft(`CUSTOM:${created.id}`);
    setNewCustomBadgeLabel('');
    setIsCreatingCustomBadgeType(false);
  };

  const handleRenameCustomBadgeCategory = (customId: string, nextLabel: string) => {
    const trimmed = nextLabel.trim();
    if (!trimmed) return;
    const exists = effectiveCustomBadgeTypes.some(c => c.id === customId);
    const nextCustomTypes = exists
      ? effectiveCustomBadgeTypes.map(c =>
          c.id === customId ? { ...c, label: trimmed } : c
        )
      : [...effectiveCustomBadgeTypes, { id: customId, label: trimmed }];
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      effectiveAcademicConfig,
      nextCustomTypes
    );
    setEditingBadgeCatId(null);
    setEditingBadgeCatLabel('');
  };

  const handleDeleteCustomBadgeCategory = (customId: string) => {
    const nextCustomTypes = effectiveCustomBadgeTypes.filter(
      c => c.id !== customId
    );
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      effectiveAcademicConfig,
      nextCustomTypes
    );
    if (badgeTypeDraft === `CUSTOM:${customId}` || badgeTypeDraft === customId) {
      setBadgeTypeDraft('MEMORY_VERSE_STAR');
    }
    if (badgeCategoryFilter === `CUSTOM:${customId}` || badgeCategoryFilter === customId) {
      setBadgeCategoryFilter('ALL');
    }
  };

  // Award Student Badge
  const handleAwardBadge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!badgeStudentId) return;
    const builtInPreset = BUILTIN_BADGE_PRESETS.find(
      b => b.type === badgeTypeDraft
    );
    const customId = badgeTypeDraft.startsWith('CUSTOM:')
      ? badgeTypeDraft.replace('CUSTOM:', '')
      : null;
    const customCategory = customId
      ? effectiveCustomBadgeTypes.find(c => c.id === customId)
      : null;

    const baseTitle = customCategory
      ? customCategory.label
      : builtInPreset?.title || 'Sunday School Badge';

    const rankLabel =
      badgeRankMarkDraft === '1ST_MARK'
        ? '1st Place'
        : badgeRankMarkDraft === '2ND_MARK'
          ? '2nd Place'
          : badgeRankMarkDraft === '3RD_MARK'
            ? '3rd Place'
            : '';

    const fullTitle = rankLabel ? `${baseTitle} (${rankLabel})` : baseTitle;

    const created: SundaySchoolStudentBadge = {
      id: `ss-badge-${Date.now()}`,
      studentId: badgeStudentId,
      classId: selectedClass?.id,
      badgeType: customCategory
        ? 'CUSTOM_AWARD'
        : (badgeTypeDraft as SundaySchoolStudentBadge['badgeType']),
      customBadgeCategory: customCategory?.label,
      rankMark: badgeRankMarkDraft !== 'NONE' ? badgeRankMarkDraft : undefined,
      academicYear: effectiveAcademicConfig.yearLabel,
      termName: badgeTermNameDraft || undefined,
      title: fullTitle,
      awardedDate: new Date().toISOString().split('T')[0],
      awardedBy: currentUserName,
      note: badgeNoteDraft.trim() || undefined,
      isPermanentRecord: true,
    };

    const nextBadges = [created, ...effectiveBadges];
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      nextBadges
    );

    const targetMember = members.find(m => m.id === badgeStudentId);
    if (targetMember && onUpdateMember) {
      const existingAwards = targetMember.sundaySchoolAwards || [];
      onUpdateMember({
        ...targetMember,
        sundaySchoolAwards: [created, ...existingAwards],
      });
    }

    setFullScreenMode('NONE');
    setBadgeNoteDraft('');
    setBadgeRankMarkDraft('NONE');
  };

  const handleDeleteBadge = (badge: SundaySchoolStudentBadge) => {
    const nextBadges = effectiveBadges.filter(b => b.id !== badge.id);
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      nextBadges
    );
    const targetMember = members.find(m => m.id === badge.studentId);
    if (targetMember && onUpdateMember && targetMember.sundaySchoolAwards) {
      onUpdateMember({
        ...targetMember,
        sundaySchoolAwards: targetMember.sundaySchoolAwards.filter(
          a => a.id !== badge.id
        ),
      });
    }
  };

  // Open Exam Marks Sheet & Pre-load existing marks for selected class + term
  const openExamMarksView = (termId?: string) => {
    const targetTermId =
      termId || effectiveAcademicConfig.terms[0]?.id || 'term-1';
    setExamTermIdDraft(targetTermId);
    const existingRecord = effectiveExamRecords.find(
      r =>
        r.classId === selectedClass?.id &&
        r.termId === targetTermId &&
        r.academicYear ===
          (effectiveAcademicConfig.yearLabel ||
            `${new Date().getFullYear()} Academic Year`)
    );
    setExamMaxMarksDraft(existingRecord?.maxMarks || 100);
    const initialMap: Record<
      string,
      { marks: string; grade: string; remarks: string }
    > = {};
    enrolledStudents.forEach(st => {
      const foundScore = existingRecord?.scores.find(
        sc => sc.studentId === st.id
      );
      initialMap[st.id] = {
        marks:
          foundScore && foundScore.marks !== undefined
            ? String(foundScore.marks)
            : '',
        grade: foundScore?.grade || '',
        remarks: foundScore?.remarks || '',
      };
    });
    setStudentScoresDraft(initialMap);
    setFullScreenMode('EXAM_MARKS');
  };

  const computeLetterGradeFromMarks = (
    marksNum: number,
    maxMarksNum: number
  ): string => {
    const pct = maxMarksNum > 0 ? (marksNum / maxMarksNum) * 100 : 0;
    if (pct >= 90) return 'A+';
    if (pct >= 80) return 'A';
    if (pct >= 70) return 'B';
    if (pct >= 60) return 'C';
    return 'D';
  };

  // Save Marks & Auto-Calculate 1st, 2nd, 3rd Ranks + Award Term Prizes
  const handleSaveExamMarksAndAutoRank = (
    e?: React.FormEvent | React.MouseEvent
  ) => {
    e?.preventDefault();
    const targetClass = selectedClass || effectiveClasses[0];
    if (!targetClass) return;
    const isOverallAnnual = examTermIdDraft === 'OVERALL_ANNUAL';
    const termObj = effectiveAcademicConfig.terms.find(
      t => t.id === examTermIdDraft
    );
    const termDisplayName = isOverallAnnual
      ? 'Overall Annual Exam'
      : termObj?.name || 'Term Exam';
    const examTitle = isOverallAnnual
      ? 'Overall Annual Prize & Ranking'
      : termObj?.examName || `${termDisplayName} Exam`;
    const yearLabel =
      effectiveAcademicConfig.yearLabel ||
      `${new Date().getFullYear()} Academic Year`;

    const studentsToScore =
      enrolledStudents.length > 0
        ? enrolledStudents
        : activeMembers.filter(m =>
            getClassStudentIds(targetClass).includes(m.id)
          );

    // Build scored students list
    const rawScored: SundaySchoolExamStudentScore[] = studentsToScore
      .map(st => {
        const draft = studentScoresDraft[st.id];
        const parsedMarks = parseFloat(draft?.marks || '');
        if (isNaN(parsedMarks)) return null;
        const autoGrade =
          draft?.grade?.trim() ||
          computeLetterGradeFromMarks(parsedMarks, examMaxMarksDraft);
        return {
          studentId: st.id,
          marks: parsedMarks,
          maxMarks: examMaxMarksDraft,
          grade: autoGrade,
          rank: 'NONE' as const,
          remarks: draft?.remarks?.trim() || undefined,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    // Sort descending by marks to assign 1st, 2nd, 3rd
    const uniqueSortedScores = Array.from(
      new Set(rawScored.map(s => s.marks ?? 0))
    ).sort((a, b) => b - a);

    const rankedScores: SundaySchoolExamStudentScore[] = rawScored.map(sc => {
      const rankIdx = uniqueSortedScores.indexOf(sc.marks || 0);
      const assignedRank: '1ST_MARK' | '2ND_MARK' | '3RD_MARK' | 'NONE' =
        rankIdx === 0
          ? '1ST_MARK'
          : rankIdx === 1
            ? '2ND_MARK'
            : rankIdx === 2
              ? '3RD_MARK'
              : 'NONE';
      return {
        ...sc,
        rank: assignedRank,
      };
    });

    const newRecord: SundaySchoolExamRecord = {
      id: `ss-examrec-${targetClass.id}-${examTermIdDraft}-${yearLabel}`,
      academicYear: yearLabel,
      termId: examTermIdDraft,
      termName: termDisplayName,
      examName: examTitle,
      examDate: termObj?.examDate || new Date().toISOString().slice(0, 10),
      classId: targetClass.id,
      className: targetClass.name,
      maxMarks: examMaxMarksDraft,
      scores: rankedScores,
      updatedAt: new Date().toISOString(),
    };

    const nextExamRecords = [
      newRecord,
      ...effectiveExamRecords.filter(
        r =>
          !(
            r.classId === targetClass.id &&
            r.termId === examTermIdDraft &&
            r.academicYear === yearLabel
          )
      ),
    ];

    // Automatically create badges for 1st, 2nd, and 3rd rank winners
    const newlyAwardedBadges: SundaySchoolStudentBadge[] = [];
    rankedScores
      .filter(sc => sc.rank && sc.rank !== 'NONE')
      .forEach((sc, idx) => {
        const placeLabel =
          sc.rank === '1ST_MARK' || sc.rank === 1
            ? '1st Place'
            : sc.rank === '2ND_MARK' || sc.rank === 2
              ? '2nd Place'
              : '3rd Place';
        const rankMarkVal: '1ST_MARK' | '2ND_MARK' | '3RD_MARK' =
          sc.rank === '1ST_MARK' || sc.rank === 1
            ? '1ST_MARK'
            : sc.rank === '2ND_MARK' || sc.rank === 2
              ? '2ND_MARK'
              : '3RD_MARK';
        const badge: SundaySchoolStudentBadge = {
          id: `ss-badge-${Date.now()}-${idx}-${sc.studentId}`,
          studentId: sc.studentId,
          classId: targetClass.id,
          badgeType: 'EXAM_WINNER',
          rankMark: rankMarkVal,
          academicYear: yearLabel,
          termName: termDisplayName,
          title: `${termDisplayName} — ${placeLabel} (${sc.marks ?? sc.marksObtained ?? 0}/${examMaxMarksDraft})`,
          awardedDate: new Date().toISOString().slice(0, 10),
          awardedBy: currentUserName,
          note: `Grade: ${sc.grade || 'A'}${sc.remarks ? ` • ${sc.remarks}` : ''}`,
          isPermanentRecord: true,
        };
        newlyAwardedBadges.push(badge);

        const targetMember = members.find(m => m.id === sc.studentId);
        if (targetMember && onUpdateMember) {
          const existing = targetMember.sundaySchoolAwards || [];
          onUpdateMember({
            ...targetMember,
            hasSundaySchoolHistory: true,
            sundaySchoolAwards: [badge, ...existing],
          });
        }
      });

    const nextBadges = [...newlyAwardedBadges, ...effectiveBadges];
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      nextBadges,
      effectiveAcademicConfig,
      effectiveCustomBadgeTypes,
      nextExamRecords,
      effectiveArchivedYears
    );

    setActiveTab('BADGES');
    setExamSyncBanner(
      `Saved ${termDisplayName} marks for ${rankedScores.length} student(s) and awarded ${newlyAwardedBadges.length} rank prize(s) (1st, 2nd, 3rd)!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 4000);
    setFullScreenMode('NONE');
  };

  // Auto-Award Academic Attendance Prizes (1st, 2nd, 3rd highest attendance in class)
  const handleAwardAttendancePrizes = () => {
    if (!selectedClass || enrolledStudents.length === 0) return;
    const classSessions = effectiveAttendance.filter(
      s => s.classId === selectedClass.id
    );
    if (classSessions.length === 0) {
      setExamSyncBanner(
        'Record attendance sessions first to calculate attendance prizes.'
      );
      window.setTimeout(() => setExamSyncBanner(null), 3500);
      return;
    }

    const counts = enrolledStudents
      .map(st => {
        const attended = classSessions.filter(s =>
          s.presentStudentIds.includes(st.id)
        ).length;
        return { student: st, attended, total: classSessions.length };
      })
      .filter(x => x.attended > 0)
      .sort((a, b) => b.attended - a.attended);

    const uniqueCounts = Array.from(new Set(counts.map(c => c.attended))).sort(
      (a, b) => b - a
    );
    const yearLabel =
      effectiveAcademicConfig.yearLabel ||
      `${new Date().getFullYear()} Academic Year`;

    const attendanceBadges: SundaySchoolStudentBadge[] = [];
    counts.forEach((item, idx) => {
      const rankIdx = uniqueCounts.indexOf(item.attended);
      if (rankIdx > 2) return;
      const rankMark: SundaySchoolStudentBadge['rankMark'] =
        rankIdx === 0
          ? '1ST_MARK'
          : rankIdx === 1
            ? '2ND_MARK'
            : '3RD_MARK';
      const placeLabel =
        rankIdx === 0 ? '1st Place' : rankIdx === 1 ? '2nd Place' : '3rd Place';
      const badge: SundaySchoolStudentBadge = {
        id: `ss-attprize-${Date.now()}-${idx}-${item.student.id}`,
        studentId: item.student.id,
        classId: selectedClass.id,
        badgeType: 'FAITHFUL_ATTENDANCE',
        rankMark,
        academicYear: yearLabel,
        termName: 'Annual Attendance Prize',
        title: `Academic Attendance Prize — ${placeLabel} (${item.attended}/${item.total} Sundays)`,
        awardedDate: new Date().toISOString().slice(0, 10),
        awardedBy: currentUserName,
        isPermanentRecord: true,
      };
      attendanceBadges.push(badge);
    });

    // Deduplicate: replace previous auto-awarded Annual Attendance Prize badges for this class & academic year
    const cleanedExistingBadges = effectiveBadges.filter(
      b =>
        !(
          b.classId === selectedClass.id &&
          b.academicYear === yearLabel &&
          (b.termName === 'Annual Attendance Prize' ||
            b.id.startsWith('ss-attprize-'))
        )
    );

    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      [...attendanceBadges, ...cleanedExistingBadges]
    );
    setExamSyncBanner(
      `Updated ${attendanceBadges.length} Academic Attendance Rank(s) for ${selectedClass.name}!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 4000);
  };

  // Auto-Award Homework & Memory Verse Prizes (1st, 2nd, 3rd highest completion in class)
  const handleAwardHomeworkVersePrizes = () => {
    if (!selectedClass || enrolledStudents.length === 0) return;
    const classHw = effectiveHomework.filter(
      h => h.classId === selectedClass.id
    );
    if (classHw.length === 0) {
      setExamSyncBanner(
        'Assign and check off homework/memory verses first to calculate prizes.'
      );
      window.setTimeout(() => setExamSyncBanner(null), 3500);
      return;
    }

    const scores = enrolledStudents
      .map(st => {
        const hwDone = classHw.filter(h =>
          (h.completedStudentIds || []).includes(st.id)
        ).length;
        const verseDone = classHw.filter(h =>
          (h.memorizedVerseStudentIds || []).includes(st.id)
        ).length;
        return {
          student: st,
          hwDone,
          verseDone,
          combined: hwDone + verseDone,
        };
      })
      .filter(x => x.combined > 0)
      .sort((a, b) => b.combined - a.combined);

    if (scores.length === 0) {
      setExamSyncBanner(
        'Mark at least one student’s Homework or Memory Verse as completed first.'
      );
      window.setTimeout(() => setExamSyncBanner(null), 3500);
      return;
    }

    const uniqueTotals = Array.from(new Set(scores.map(s => s.combined))).sort(
      (a, b) => b - a
    );
    const yearLabel =
      effectiveAcademicConfig.yearLabel ||
      `${new Date().getFullYear()} Academic Year`;

    const newBadges: SundaySchoolStudentBadge[] = [];
    scores.forEach((item, idx) => {
      const rankIdx = uniqueTotals.indexOf(item.combined);
      if (rankIdx > 2) return;
      const rankMark: SundaySchoolStudentBadge['rankMark'] =
        rankIdx === 0
          ? '1ST_MARK'
          : rankIdx === 1
            ? '2ND_MARK'
            : '3RD_MARK';
      const placeLabel =
        rankIdx === 0 ? '1st Place' : rankIdx === 1 ? '2nd Place' : '3rd Place';
      const badge: SundaySchoolStudentBadge = {
        id: `ss-hwprize-${Date.now()}-${idx}-${item.student.id}`,
        studentId: item.student.id,
        classId: selectedClass.id,
        badgeType:
          item.verseDone >= item.hwDone ? 'MEMORY_VERSE_STAR' : 'HOMEWORK_HERO',
        rankMark,
        academicYear: yearLabel,
        termName: 'Homework & Memory Verse Prize',
        title: `Homework & Memory Verse — ${placeLabel} (${item.hwDone} HW, ${item.verseDone} Verses)`,
        awardedDate: new Date().toISOString().slice(0, 10),
        awardedBy: currentUserName,
        isPermanentRecord: true,
      };
      newBadges.push(badge);
    });

    // Deduplicate: replace previous auto-awarded Homework & Memory Verse Prize badges for this class & year
    const cleanedExistingBadges = effectiveBadges.filter(
      b =>
        !(
          b.classId === selectedClass.id &&
          b.academicYear === yearLabel &&
          (b.termName === 'Homework & Memory Verse Prize' ||
            b.id.startsWith('ss-hwprize-'))
        )
    );

    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      [...newBadges, ...cleanedExistingBadges]
    );
    setExamSyncBanner(
      `Updated ${newBadges.length} Homework & Memory Verse Rank(s) (1st, 2nd, 3rd) for ${selectedClass.name}!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 4000);
  };

  const getDefaultPreparedByForRole = (
    role: 'TEACHER' | 'MENTOR' | 'VOLUNTEER'
  ): string => {
    if (!selectedClass) return currentUserName;
    if (role === 'TEACHER') {
      return selectedClass.leadTeacherName || currentUserName;
    }
    if (role === 'MENTOR') {
      return (
        selectedClass.mentorNames?.[0] ||
        selectedClass.leadTeacherName ||
        currentUserName
      );
    }
    return (
      selectedClass.mentorNames?.[1] ||
      selectedClass.mentorNames?.[0] ||
      selectedClass.leadTeacherName ||
      currentUserName
    );
  };

  // Lesson Prep & Principal Approval Handlers
  const openCreateLessonPrep = () => {
    setEditingLessonPrepId(null);
    setPrepSundayDateDraft(
      getCurrentOrUpcomingSundayDate(effectiveAcademicConfig)
    );
    setPrepTypeDraft('LESSON_PLAN');
    setPrepTitleDraft('');
    setPrepAssignedRoleDraft('TEACHER');
    setPrepAssignedNameDraft(getDefaultPreparedByForRole('TEACHER'));
    setPrepDescDraft('');
    setPrepAttachmentsDraft([]);
    setPrepVerseBookDraft('');
    setPrepVerseChapterDraft(1);
    setPrepVerseStartDraft(1);
    setPrepVerseEndDraft(1);
    setPrepSelectedVerses([1]);
    setPrepMemoryVerseEntriesDraft([]);
    setIsLessonPrepModalOpen(true);
  };

  const openEditLessonPrep = (item: SundaySchoolLessonPrepItem) => {
    setEditingLessonPrepId(item.id);
    setPrepSundayDateDraft(item.sundayDate);
    setPrepTypeDraft(item.prepType);
    setPrepTitleDraft(item.lessonTitle || item.title || '');
    setPrepAssignedNameDraft(
      item.assignedToName || item.assignedMemberName || currentUserName
    );
    setPrepAssignedRoleDraft(
      ((item.assignedRole || 'TEACHER').toUpperCase() as
        | 'TEACHER'
        | 'MENTOR'
        | 'VOLUNTEER')
    );
    setPrepDescDraft(item.description || item.notes || '');
    setPrepAttachmentsDraft(item.attachments || []);
    setPrepMemoryVerseEntriesDraft(
      item.memoryVerseEntries && item.memoryVerseEntries.length > 0
        ? item.memoryVerseEntries
        : item.memoryVerseRef
          ? item.memoryVerseRef
              .split(';')
              .map(s => s.trim())
              .filter(Boolean)
              .map(ref => ({ ref }))
          : []
    );
    if (item.memoryVerseRef) {
      const firstRef = item.memoryVerseRef.split(';')[0].trim();
      const m = firstRef.match(/^(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/);
      if (m) {
        setPrepVerseBookDraft(m[1]);
        setPrepVerseChapterDraft(parseInt(m[2], 10) || 1);
        const sV = parseInt(m[3], 10) || 1;
        const eV = parseInt(m[4] || m[3], 10) || sV;
        setPrepVerseStartDraft(sV);
        setPrepVerseEndDraft(eV);
        const rangeArr: number[] = [];
        for (let k = sV; k <= eV; k++) rangeArr.push(k);
        setPrepSelectedVerses(rangeArr);
      } else {
        setPrepVerseBookDraft('Psalms');
        setPrepSelectedVerses([1]);
      }
    } else {
      setPrepVerseBookDraft('');
      setPrepSelectedVerses([1]);
    }
    setIsLessonPrepModalOpen(true);
  };

  const handleAddPrepVerseEntry = () => {
    if (!prepVerseBookDraft) return;
    const vSpec = formatVerseNumbersList(prepSelectedVerses);
    const refStr = `${prepVerseBookDraft} ${prepVerseChapterDraft}:${vSpec}`;
    if (prepMemoryVerseEntriesDraft.some(e => e.ref === refStr)) return;
    setPrepMemoryVerseEntriesDraft(prev => [...prev, { ref: refStr }]);
  };

  const handleSaveLessonPrep = (
    e: React.FormEvent | React.MouseEvent,
    statusMode: 'PENDING' | 'DRAFT' = 'PENDING'
  ) => {
    e.preventDefault();
    if (!selectedClass || !prepTitleDraft.trim()) return;
    const currentSingleRef = prepVerseBookDraft
      ? `${prepVerseBookDraft} ${prepVerseChapterDraft}:${formatVerseNumbersList(prepSelectedVerses)}`
      : undefined;

    const finalPrepEntries =
      prepMemoryVerseEntriesDraft.length > 0
        ? currentSingleRef &&
          !prepMemoryVerseEntriesDraft.some(it => it.ref === currentSingleRef)
          ? [...prepMemoryVerseEntriesDraft, { ref: currentSingleRef }]
          : prepMemoryVerseEntriesDraft
        : currentSingleRef
          ? [{ ref: currentSingleRef }]
          : [];

    const computedVerseRef =
      finalPrepEntries.length > 0
        ? finalPrepEntries.map(it => it.ref).join('; ')
        : undefined;

    if (editingLessonPrepId) {
      const nextPreps = effectiveLessonPreps.map(item =>
        item.id === editingLessonPrepId
          ? {
              ...item,
              classId: selectedClass.id,
              sundayDate: prepSundayDateDraft,
              prepType: prepTypeDraft as any,
              lessonTitle: prepTitleDraft.trim(),
              assignedToName:
                prepAssignedNameDraft.trim() || currentUserName,
              assignedRole: prepAssignedRoleDraft,
              memoryVerseRef: computedVerseRef,
              memoryVerseEntries:
                finalPrepEntries.length > 0 ? finalPrepEntries : undefined,
              description: prepDescDraft.trim() || undefined,
              attachments:
                prepAttachmentsDraft.length > 0
                  ? prepAttachmentsDraft
                  : undefined,
              status: statusMode,
            }
          : item
      );
      saveAll(
        effectiveClasses,
        effectiveHomework,
        effectiveAttendance,
        effectiveBadges,
        effectiveAcademicConfig,
        effectiveCustomBadgeTypes,
        effectiveExamRecords,
        effectiveArchivedYears,
        nextPreps
      );
    } else {
      const created: SundaySchoolLessonPrepItem = {
        id: `ss-prep-${Date.now()}`,
        classId: selectedClass.id,
        sundayDate: prepSundayDateDraft,
        prepType: prepTypeDraft as any,
        lessonTitle: prepTitleDraft.trim(),
        assignedToName:
          prepAssignedNameDraft.trim() || currentUserName,
        assignedRole: prepAssignedRoleDraft,
        memoryVerseRef: computedVerseRef,
        memoryVerseEntries:
          finalPrepEntries.length > 0 ? finalPrepEntries : undefined,
        description: prepDescDraft.trim() || undefined,
        attachments:
          prepAttachmentsDraft.length > 0 ? prepAttachmentsDraft : undefined,
        status: statusMode,
        createdAt: new Date().toISOString(),
      };
      saveAll(
        effectiveClasses,
        effectiveHomework,
        effectiveAttendance,
        effectiveBadges,
        effectiveAcademicConfig,
        effectiveCustomBadgeTypes,
        effectiveExamRecords,
        effectiveArchivedYears,
        [created, ...effectiveLessonPreps]
      );
    }
    setIsLessonPrepModalOpen(false);
    setExamSyncBanner(
      statusMode === 'DRAFT'
        ? `Saved "${prepTitleDraft.trim()}" as draft!`
        : `Submitted by ${prepAssignedNameDraft || currentUserName} for Principal review!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 4000);
  };

  const handleUpdateLessonPrepStatus = (
    prepId: string,
    status: 'PENDING' | 'APPROVED' | 'REVISION_NEEDED'
  ) => {
    const noteText = (principalNoteDrafts[prepId] || '').trim();
    const targetPrep = effectiveLessonPreps.find(p => p.id === prepId);
    const nextPreps = effectiveLessonPreps.map(item =>
      item.id === prepId
        ? {
            ...item,
            status,
            principalNotes: noteText || item.principalNotes,
            approvedBy:
              status === 'APPROVED' ? currentUserName : item.approvedBy,
            approvedAt:
              status === 'APPROVED'
                ? new Date().toISOString()
                : item.approvedAt,
          }
        : item
    );
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      effectiveAcademicConfig,
      effectiveCustomBadgeTypes,
      effectiveExamRecords,
      effectiveArchivedYears,
      nextPreps
    );
    setExamSyncBanner(
      status === 'APPROVED'
        ? `Notification sent to ${targetPrep?.assignedToName || 'Teacher'}: "${targetPrep?.lessonTitle || 'Lesson Prep'}" Approved by Principal! Click "Make into Homework" to publish.`
        : status === 'REVISION_NEEDED'
          ? `Notification sent to ${targetPrep?.assignedToName || 'Teacher'}: Revision requested by Principal.`
          : 'Moved back to Pending Review.'
    );
    window.setTimeout(() => setExamSyncBanner(null), 4000);
  };

  // Convert Approved Lesson Prep directly into a Homework Item (Preserving Multi-Book Verse Entries & Exact Verse Numbers)
  const handleMakeLessonPrepIntoHomework = (prep: SundaySchoolLessonPrepItem) => {
    const targetClassId = prep.classId || selectedClass?.id || effectiveClasses[0]?.id;
    if (!targetClassId) return;
    const refStr = prep.memoryVerseRef || '';
    const refParts =
      prep.memoryVerseEntries && prep.memoryVerseEntries.length > 0
        ? prep.memoryVerseEntries.map(e => e.ref)
        : refStr
            .split(';')
            .map(s => s.trim())
            .filter(Boolean);

    const builtEntries = refParts.map(r => {
      const priText = parseSingleRefToTextForLang(r, bibleLanguage);
      const secText = enableSecondaryBible
        ? parseSingleRefToTextForLang(r, secondaryBibleLangKey)
        : undefined;
      return { ref: r, text: priText, secondaryText: secText };
    });

    const primaryText =
      builtEntries.length > 1
        ? builtEntries.map(e => `${e.ref}\n${e.text}`).join('\n\n')
        : builtEntries[0]?.text || '';
    const secondaryText = enableSecondaryBible
      ? builtEntries.length > 1
        ? builtEntries
            .map(e =>
              e.secondaryText
                ? `${localizeScriptureRef(e.ref, secondaryBibleLangKey, e.secondaryText)}\n${e.secondaryText}`
                : ''
            )
            .filter(Boolean)
            .join('\n\n')
        : builtEntries[0]?.secondaryText || ''
      : '';

    const autoTerm = resolveAcademicTermFromDate(
      prep.sundayDate,
      effectiveAcademicConfig.terms
    );
    const createdHw: SundaySchoolHomeworkItem = {
      id: `ss-hw-from-prep-${Date.now()}`,
      classId: targetClassId,
      weekOfDate: prep.sundayDate,
      date: prep.sundayDate,
      lessonTitle: prep.lessonTitle || prep.title || 'Sunday Lesson Homework',
      memoryVerseRef: refStr,
      memoryVerseText: primaryText,
      secondaryBibleLanguage: enableSecondaryBible
        ? secondaryBibleLangKey
        : undefined,
      secondaryBibleVersion: enableSecondaryBible
        ? secondaryVersionCode
        : undefined,
      secondaryMemoryVerseText: secondaryText || undefined,
      memoryVerseEntries: builtEntries.length > 0 ? builtEntries : undefined,
      bibleLanguage,
      bibleVersion: selectedVersionCode,
      homeworkAssignment: prep.description || prep.notes || '',
      homeworkTask: prep.description || prep.notes || '',
      attachments: prep.attachments,
      academicTermId: autoTerm?.id,
      termId: autoTerm?.id,
      completedStudentIds: [],
      memorizedVerseStudentIds: [],
      createdAt: new Date().toISOString(),
    };

    const nextPreps = effectiveLessonPreps.map(item =>
      item.id === prep.id ? { ...item, convertedHomeworkId: createdHw.id } : item
    );

    saveAll(
      effectiveClasses,
      [createdHw, ...effectiveHomework],
      effectiveAttendance,
      effectiveBadges,
      effectiveAcademicConfig,
      effectiveCustomBadgeTypes,
      effectiveExamRecords,
      effectiveArchivedYears,
      nextPreps
    );
    setHomeworkDateFilter(prep.sundayDate);
    setActiveTab('HOMEWORK');
    setExamSyncBanner(
      `Converted approved Lesson Prep "${createdHw.lessonTitle}" into Homework for ${formatTermWeekLabel(prep.sundayDate, effectiveAcademicConfig)}!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 4000);
  };

  const handleDeleteLessonPrep = (prepId: string) => {
    const nextPreps = effectiveLessonPreps.filter(p => p.id !== prepId);
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      effectiveAcademicConfig,
      effectiveCustomBadgeTypes,
      effectiveExamRecords,
      effectiveArchivedYears,
      nextPreps
    );
  };

  // Auto-Sync Sunday School Teachers, Mentors & Volunteers Group + Open Group Chat
  const handleOpenTeachersGroupChat = () => {
    const teacherNames = new Set<string>();
    effectiveClasses.forEach(cls => {
      if (cls.leadTeacherName) teacherNames.add(cls.leadTeacherName.trim());
      (cls.mentorNames || []).forEach(m => {
        if (m.trim()) teacherNames.add(m.trim());
      });
    });
    effectiveLessonPreps.forEach(prep => {
      if (prep.assignedToName?.trim()) {
        teacherNames.add(prep.assignedToName.trim());
      }
    });

    const teacherMemberIds = activeMembers
      .filter(m =>
        Array.from(teacherNames).some(
          tName =>
            tName.toLowerCase() === m.name.toLowerCase() ||
            m.name.toLowerCase().includes(tName.replace(/^(Bro\.|Sis\.|Pr\.)\s*/i, '').toLowerCase())
        )
      )
      .map(m => m.id);

    const groupId = 'group-sunday-school-teachers';
    const existingGroup = customGroups.find(
      g =>
        g.id === groupId ||
        g.name.toLowerCase() === 'sunday school teachers & mentors'
    );
    const syncedGroup: ChurchGroupItem = existingGroup
      ? {
          ...existingGroup,
          memberIds: Array.from(
            new Set([...(existingGroup.memberIds || []), ...teacherMemberIds])
          ),
          leaderName:
            selectedClass?.leadTeacherName ||
            existingGroup.leaderName ||
            currentUserName,
        }
      : {
          id: groupId,
          name: 'Sunday School Teachers & Mentors',
          category: 'Ministry Group',
          leaderName: selectedClass?.leadTeacherName || currentUserName,
          schedule: 'Sundays • 09:00 AM',
          location: 'Sunday School Office',
          description:
            'Auto-synced group for all Sunday School Lead Teachers, Mentors, Volunteers & Principal.',
          memberIds: teacherMemberIds,
          createdAt: new Date().toISOString(),
        };

    const nextGroups = existingGroup
      ? customGroups.map(g => (g.id === existingGroup.id ? syncedGroup : g))
      : [syncedGroup, ...customGroups];

    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      effectiveAcademicConfig,
      effectiveCustomBadgeTypes,
      effectiveExamRecords,
      effectiveArchivedYears,
      effectiveLessonPreps,
      nextGroups
    );

    if (onOpenCommunicationDraft) {
      onOpenCommunicationDraft({
        channel: 'CHAT',
        recipientIds:
          teacherMemberIds.length > 0
            ? teacherMemberIds
            : activeMembers.slice(0, 3).map(m => m.id),
        recipientName: 'Sunday School Teachers & Mentors',
        subject: 'Sunday School Lesson Prep & Teachers Chat',
        body: `Hello Teachers, Mentors & Volunteers! Please upload this coming Sunday’s Lesson Plan and Model Homework for Principal approval.`,
        sourceLabel: 'Sunday School Teachers & Mentors Group',
        returnToView: 'SUNDAY_SCHOOL',
      });
    }
  };

  // Academic Year & Calendar Exam Sync (Syncs under category: 'Sunday School')
  const handleSaveAcademicYearAndSyncExams = (e: React.FormEvent) => {
    e.preventDefault();
    const syncedTerms: SundaySchoolAcademicTerm[] = [...academicDraft.terms];
    let updatedEvents = [...churchEvents];
    let syncedCount = 0;

    syncedTerms.forEach((term, idx) => {
      if (term.examDate && (term.examName || term.name)) {
        const eventId =
          term.syncedCalendarEventId ||
          `ss_exam_${term.id}_${Date.now()}_${idx}`;
        const examTitle = term.examName || `${term.name} Exam`;
        const examEvent: ChurchEventItem = {
          id: eventId,
          title: `Sunday School: ${examTitle} (${academicDraft.yearLabel || ''})`,
          category: 'Sunday School',
          date: term.examDate,
          startTime: term.examTime || '09:30 AM',
          endTime: '11:30 AM',
          location: 'Sunday School Classrooms',
          description: `${term.name} (${term.startMonth || ''} – ${term.endMonth || ''}) • ${academicDraft.yearLabel || ''}`,
          recurrence: 'NONE',
          attendees: [],
          volunteers: [],
          createdAt: new Date().toISOString(),
        };
        const existsIdx = updatedEvents.findIndex(ev => ev.id === eventId);
        if (existsIdx >= 0) {
          updatedEvents[existsIdx] = examEvent;
        } else {
          updatedEvents = [examEvent, ...updatedEvents];
        }
        syncedTerms[idx] = { ...term, syncedCalendarEventId: eventId };
        syncedCount++;
      }
    });

    const nextConfig: SundaySchoolAcademicConfig = {
      ...academicDraft,
      terms: syncedTerms,
    };

    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      nextConfig
    );
    if (onSaveChurchEvents && syncedCount > 0) {
      onSaveChurchEvents(updatedEvents);
    }
    setExamSyncBanner(
      `Saved ${nextConfig.yearLabel || 'Academic Year'} & synced ${syncedCount} exam(s) to Calendar under Sunday School.`
    );
    window.setTimeout(() => setExamSyncBanner(null), 4000);
    setFullScreenMode('NONE');
  };

  // Archive Current Academic Year & Start Next Academic Year (Preserves Multi-Year History)
  const handleArchiveAndStartNextYear = () => {
    const currentYearLabel =
      academicDraft.yearLabel ||
      `${new Date().getFullYear()} Academic Year`;
    const nextYearNum = new Date().getFullYear() + 1;
    const archivedSnapshot: SundaySchoolArchivedAcademicYear = {
      id: `ss-arch-${Date.now()}`,
      yearLabel: currentYearLabel,
      startMonth: academicDraft.startMonth || 'January',
      endMonth: academicDraft.endMonth || 'December',
      archivedAt: new Date().toISOString(),
      terms: academicDraft.terms,
      examRecords: effectiveExamRecords.filter(
        r => r.academicYear === currentYearLabel
      ),
      badges: effectiveBadges.filter(b => b.academicYear === currentYearLabel),
      attendanceSessions: effectiveAttendance,
      classesSnapshot: effectiveClasses,
    };

    const nextAcademic: SundaySchoolAcademicConfig = {
      ...academicDraft,
      yearLabel: `${nextYearNum} Academic Year`,
      terms: academicDraft.terms.map((t, i) => ({
        ...t,
        id: `term-${i + 1}-${nextYearNum}`,
        syncedCalendarEventId: undefined,
      })),
    };

    setAcademicDraft(nextAcademic);
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      nextAcademic,
      effectiveCustomBadgeTypes,
      effectiveExamRecords,
      [archivedSnapshot, ...effectiveArchivedYears]
    );
    setExamSyncBanner(
      `Archived "${currentYearLabel}" permanently and initialized "${nextYearNum} Academic Year"!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 4000);
  };

  const handleRestoreArchivedYear = (arch: SundaySchoolArchivedAcademicYear) => {
    const restoredAcademic: SundaySchoolAcademicConfig = {
      ...academicDraft,
      yearLabel: arch.yearLabel || arch.academicYear || academicDraft.yearLabel,
      startMonth: arch.startMonth || academicDraft.startMonth,
      endMonth: arch.endMonth || academicDraft.endMonth,
      terms: arch.terms && arch.terms.length > 0 ? arch.terms : academicDraft.terms,
    };
    const remainingArchived = effectiveArchivedYears.filter(a => a.id !== arch.id);
    setAcademicDraft(restoredAcademic);
    saveAll(
      arch.classesSnapshot && arch.classesSnapshot.length > 0
        ? arch.classesSnapshot
        : effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      restoredAcademic,
      effectiveCustomBadgeTypes,
      effectiveExamRecords,
      remainingArchived
    );
    setExamSyncBanner(
      `Restored "${arch.yearLabel || arch.academicYear}" as the active Academic Year!`
    );
    window.setTimeout(() => setExamSyncBanner(null), 3500);
  };

  const handleDeleteArchivedYear = (archId: string) => {
    const remainingArchived = effectiveArchivedYears.filter(a => a.id !== archId);
    saveAll(
      effectiveClasses,
      effectiveHomework,
      effectiveAttendance,
      effectiveBadges,
      effectiveAcademicConfig,
      effectiveCustomBadgeTypes,
      effectiveExamRecords,
      remainingArchived
    );
    setExamSyncBanner('Archived academic year record deleted.');
    window.setTimeout(() => setExamSyncBanner(null), 3500);
  };

  const classHomeworkList = useMemo(
    () =>
      effectiveHomework
        .filter(h => h.classId === selectedClass?.id)
        .sort((a, b) =>
          (b.weekOfDate || b.date || '').localeCompare(
            a.weekOfDate || a.date || ''
          )
        ),
    [effectiveHomework, selectedClass]
  );

  const homeworkHistoryDates = useMemo(() => {
    const dates = new Set<string>();
    classHomeworkList.forEach(h => {
      const d = h.weekOfDate || h.date || h.sundayDate;
      if (d) dates.add(d);
    });
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }, [classHomeworkList]);

  const filteredClassHomeworkList = useMemo(() => {
    if (homeworkDateFilter === 'ALL') return classHomeworkList;
    const exactMatches = classHomeworkList.filter(
      h => (h.weekOfDate || h.date || h.sundayDate) === homeworkDateFilter
    );
    return exactMatches;
  }, [classHomeworkList, homeworkDateFilter]);

  const attendanceHistoryDates = useMemo(() => {
    if (!selectedClass) return [];
    const dates = new Set<string>();
    effectiveAttendance
      .filter(s => s.classId === selectedClass.id)
      .forEach(s => {
        if (s.date) dates.add(s.date);
      });
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }, [effectiveAttendance, selectedClass]);

  // Open Communication Hub filtered to 1 or multiple students
  const openCommunicationForStudents = (
    studentIds: string[],
    customSubject?: string,
    customBody?: string,
    channel: 'WHATSAPP' | 'SMS' | 'EMAIL' = 'WHATSAPP',
    attachments?: CommunicationAttachment[]
  ) => {
    const fallbackStudentIds =
      studentIds.length > 0
        ? studentIds
        : enrolledStudents.map(st => st.id).length > 0
          ? enrolledStudents.map(st => st.id)
          : activeMembers.slice(0, 1).map(m => m.id);
    if (!onOpenCommunicationDraft || fallbackStudentIds.length === 0) return;
    const firstMember = activeMembers.find(m => m.id === fallbackStudentIds[0]);
    const contact = firstMember
      ? resolveMemberContact(firstMember, activeMembers)
      : null;

    onOpenCommunicationDraft({
      channel,
      recipientId: fallbackStudentIds[0],
      recipientIds: fallbackStudentIds,
      recipientName:
        fallbackStudentIds.length === 1
          ? firstMember?.name || 'Student'
          : `${fallbackStudentIds.length} Sunday School Students`,
      subject:
        customSubject ||
        `Sunday School Update — ${selectedClass?.name || 'Sunday School'}`,
      body:
        customBody ||
        (fallbackStudentIds.length === 1 && firstMember
          ? `Hello ${
              contact?.viaParentPhone
                ? `${contact.parentName} (Parent of ${firstMember.name})`
                : firstMember.name
            },\n\nWarm greetings from ${
              selectedClass?.name || 'Sunday School'
            }! `
          : `Dear Parents & Students,\n\nWarm greetings from ${
              selectedClass?.name || 'Sunday School'
            }! `),
      attachments:
        attachments && attachments.length > 0 ? attachments : undefined,
      sourceLabel: `Sunday School • ${selectedClass?.name || 'Class'}`,
      returnToView: 'SUNDAY_SCHOOL',
    });
  };

  // Share Homework via Communication Hub (WhatsApp / SMS / Email) with Attachments before Memory Verse
  const handleShareHomework = (
    hw: SundaySchoolHomeworkItem,
    channel: 'WHATSAPP' | 'SMS' | 'EMAIL' = 'WHATSAPP'
  ) => {
    const classObj =
      effectiveClasses.find(c => c.id === hw.classId) || selectedClass;
    const studentIds = classObj ? getClassStudentIds(classObj) : [];
    const termWeekStr = formatTermWeekLabel(
      hw.weekOfDate || hw.date || '',
      effectiveAcademicConfig
    );
    const lines: string[] = [
      `📖 *${classObj?.name || 'Sunday School'} — Homework (${termWeekStr})*`,
      `Lesson: ${hw.lessonTitle}`,
    ];
    const act = hw.homeworkAssignment || hw.homeworkTask;
    if (act) {
      lines.push(`\n📝 *Homework Activities:*\n${act}`);
    }
    if (hw.attachments && hw.attachments.length > 0) {
      lines.push(
        `\n📎 *Attached Worksheet / Files (${hw.attachments.length}):*\n` +
          hw.attachments.map(a => `• ${a.name}`).join('\n')
      );
    }
    if (hw.memoryVerseRef || hw.memoryVerseText) {
      const primaryHeader = localizeScriptureRef(
        hw.memoryVerseRef,
        hw.bibleLanguage,
        hw.memoryVerseText
      );
      lines.push(
        `\n✨ *Memory Verse (${primaryHeader || 'Scripture'}):*\n${hw.memoryVerseText || ''}`
      );
    }
    if (hw.secondaryMemoryVerseText) {
      const secHeader = localizeScriptureRef(
        hw.memoryVerseRef,
        hw.secondaryBibleLanguage || 'EN',
        hw.secondaryMemoryVerseText
      );
      lines.push(
        `\n*${secHeader || hw.memoryVerseRef || ''}:*\n${hw.secondaryMemoryVerseText}`
      );
    }
    openCommunicationForStudents(
      studentIds,
      `Sunday School Homework: ${hw.lessonTitle} (${termWeekStr})`,
      lines.join('\n'),
      channel,
      hw.attachments
    );
  };

  // ============================================================================
  // FULL-SCREEN VIEW 1: CREATE / EDIT CLASS (With Dual-Dot Straight-Line Age Slider & Floating Dropdowns)
  // ============================================================================
  if (fullScreenMode === 'CLASS_EDITOR') {
    return (
      <div className="space-y-3 sm:space-y-4 pb-24">
        {/* Outside Back Button */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFullScreenMode('NONE')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-bold text-velaza-800 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Sunday School</span>
          </button>
        </div>

        <form
          onSubmit={handleSaveClass}
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 shadow-xs space-y-5"
        >
          <h2 className="text-lg sm:text-xl font-black text-velaza-900 dark:text-white">
            {editingClass ? 'Edit Class' : 'Create New Class'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Class Name *
              </label>
              <input
                type="text"
                required
                value={classNameDraft}
                onChange={e => setClassNameDraft(e.target.value)}
                placeholder="e.g. Beginner Class"
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
              />
            </div>

            <div>
              <CustomSelect
                label="Grade Preset"
                value={gradeLevelDraft}
                onChange={val => {
                  const lvl = val as SundaySchoolGradeLevel;
                  setGradeLevelDraft(lvl);
                  const presetStr = GRADE_META[lvl].defaultAges;
                  setAgeRangePresetDraft(presetStr);
                  const [s, e] = parseAgeRangeTuple(presetStr);
                  setAgeSliderStart(s);
                  setAgeSliderEnd(e);
                  setCustomAgeRangeDraft(presetStr);
                }}
                options={(
                  Object.keys(GRADE_META) as SundaySchoolGradeLevel[]
                ).map(lvl => ({
                  value: lvl,
                  label: `${GRADE_META[lvl].label} (${GRADE_META[lvl].defaultAges})`,
                }))}
              />
            </div>
          </div>

          {/* Age Range: Straight-Line Two-Dot Slider + Preset/Custom Option */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center p-4 rounded-2xl bg-velaza-50/60 dark:bg-neutral-950/60 border border-velaza-200/80 dark:border-neutral-800">
            <div className="lg:col-span-7">
              <DualAgeRangeSlider
                label="Age Range (Drag Two Dots on Line)"
                min={0}
                max={25}
                startAge={ageSliderStart}
                endAge={ageSliderEnd}
                onChange={(s, e) => {
                  setAgeSliderStart(s);
                  setAgeSliderEnd(e);
                  const nextStr = `Ages ${s} - ${e}`;
                  setCustomAgeRangeDraft(nextStr);
                  const matchingPreset = AGE_RANGE_PRESETS.find(
                    p => p.value === nextStr
                  );
                  setAgeRangePresetDraft(
                    matchingPreset ? nextStr : 'CUSTOM_TYPED'
                  );
                }}
              />
            </div>

            <div className="lg:col-span-5 space-y-2">
              <CustomSelect
                label="Preset or Custom Age Range"
                value={ageRangePresetDraft}
                onChange={val => {
                  setAgeRangePresetDraft(val);
                  if (val !== 'CUSTOM_TYPED') {
                    const [s, e] = parseAgeRangeTuple(val);
                    setAgeSliderStart(s);
                    setAgeSliderEnd(e);
                    setCustomAgeRangeDraft(val);
                  }
                }}
                options={AGE_RANGE_PRESETS}
              />
              {ageRangePresetDraft === 'CUSTOM_TYPED' && (
                <input
                  type="text"
                  value={customAgeRangeDraft}
                  onChange={e => {
                    setCustomAgeRangeDraft(e.target.value);
                    const [s, end] = parseAgeRangeTuple(e.target.value);
                    setAgeSliderStart(s);
                    setAgeSliderEnd(end);
                  }}
                  placeholder="e.g. Ages 4 - 7"
                  className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold text-velaza-900 dark:text-white"
                />
              )}
            </div>
          </div>

          {/* Lead Teacher & Mentors / Assistants */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Lead Teacher */}
            <div ref={leadTeacherDropdownRef} className="relative">
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Lead Teacher *
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={leadTeacherSearch}
                  onFocus={() => setShowLeadTeacherDropdown(true)}
                  onChange={e => {
                    setLeadTeacherSearch(e.target.value);
                    setLeadTeacherDraft(e.target.value);
                    setShowLeadTeacherDropdown(true);
                  }}
                  placeholder="Select or search Lead Teacher..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white"
                />
              </div>
              {showLeadTeacherDropdown && (
                <div className="absolute left-0 right-0 top-full mt-1 max-h-52 overflow-y-auto rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-2xl divide-y divide-velaza-100 dark:divide-neutral-800 z-50">
                  {activeMembers
                    .filter(m =>
                      m.name
                        .toLowerCase()
                        .includes(leadTeacherSearch.trim().toLowerCase())
                    )
                    .slice(0, 12)
                    .map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setLeadTeacherDraft(m.name);
                          setLeadTeacherSearch(m.name);
                          setShowLeadTeacherDropdown(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-emerald-50 dark:hover:bg-neutral-800 flex items-center justify-between text-xs cursor-pointer"
                      >
                        <span className="font-bold text-velaza-900 dark:text-white">
                          {m.name}
                        </span>
                        <span className="text-[11px] text-velaza-500">
                          {m.familyName || 'Member'}
                        </span>
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* Mentors & Assistants */}
            <div ref={mentorDropdownRef} className="relative space-y-2">
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300">
                Mentors &amp; Assistants
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={mentorSearchInput}
                    onFocus={() => setShowMentorDropdown(true)}
                    onChange={e => {
                      setMentorSearchInput(e.target.value);
                      setShowMentorDropdown(true);
                    }}
                    placeholder="Select or search Mentor / Assistant..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const clean = mentorSearchInput.trim();
                    if (!clean) return;
                    if (!mentorListDraft.includes(clean)) {
                      setMentorListDraft(prev => [...prev, clean]);
                    }
                    setMentorSearchInput('');
                    setShowMentorDropdown(false);
                  }}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white shrink-0 cursor-pointer"
                  title="Add Mentor"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {showMentorDropdown && (
                <div className="absolute left-0 right-0 top-[68px] max-h-52 overflow-y-auto rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-2xl divide-y divide-velaza-100 dark:divide-neutral-800 z-50">
                  {activeMembers
                    .filter(
                      m =>
                        m.name
                          .toLowerCase()
                          .includes(mentorSearchInput.trim().toLowerCase()) &&
                        !mentorListDraft.includes(m.name)
                    )
                    .slice(0, 10)
                    .map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setMentorListDraft(prev => [...prev, m.name]);
                          setMentorSearchInput('');
                          setShowMentorDropdown(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-emerald-50 dark:hover:bg-neutral-800 flex items-center justify-between text-xs cursor-pointer"
                      >
                        <span className="font-bold text-velaza-900 dark:text-white">
                          {m.name}
                        </span>
                        <span className="text-emerald-600 font-bold">+ Add</span>
                      </button>
                    ))}
                </div>
              )}

              {mentorListDraft.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {mentorListDraft.map((mentorName, idx) => (
                    <span
                      key={`${mentorName}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                    >
                      <span>{mentorName}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setMentorListDraft(prev =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-velaza-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Schedule Time, Room & Optional Curriculum */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <CustomTimePicker
                label="Class Time"
                value={scheduleTimeDraft}
                onChange={setScheduleTimeDraft}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Location / Classroom (Rooms &amp; Resources)
              </label>
              <div className="space-y-1.5">
                <CustomSelect
                  value={
                    loadRoomsResourcesFromStorage().some(
                      r => r.name === roomNameDraft
                    )
                      ? roomNameDraft
                      : '__CUSTOM__'
                  }
                  onChange={val => {
                    if (val !== '__CUSTOM__') {
                      setRoomNameDraft(val);
                    }
                  }}
                  options={[
                    ...loadRoomsResourcesFromStorage()
                      .filter(r => !r.isArchived)
                      .map(r => ({
                        value: r.name,
                        label: `${r.name}${r.floorOrWing ? ` (${r.floorOrWing})` : ''}`,
                      })),
                    { value: '__CUSTOM__', label: 'Custom Room / Hall Name...' },
                  ]}
                />
                <input
                  type="text"
                  value={roomNameDraft}
                  onChange={e => setRoomNameDraft(e.target.value)}
                  placeholder="Or type custom room (e.g. Room 102 • Children’s Hall)"
                  className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Current Bible Curriculum / Theme (Optional)
              </label>
              <input
                type="text"
                value={curriculumDraft}
                onChange={e => setCurriculumDraft(e.target.value)}
                placeholder="Optional curriculum or theme"
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-velaza-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setFullScreenMode('NONE')}
              className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              {editingClass ? 'Save Changes' : 'Create Class'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // FULL-SCREEN VIEW 2: ENROLL STUDENTS (Back Button on Left, Compact Top-Right Actions, Single-Line Mobile Rows)
  // ============================================================================
  if (fullScreenMode === 'ENROLL_STUDENTS' && selectedClass) {
    return (
      <div className="space-y-3 sm:space-y-4 pb-24">
        {/* Clean Unboxed Top Bar: Back Button on Left + Class Title + Compact Top-Right Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setFullScreenMode('NONE')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-800 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back</span>
            </button>
            <h2 className="text-base sm:text-xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
              {selectedClass.name}
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 text-xs font-mono font-bold shrink-0">
              {getClassStudentIds(selectedClass).length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenAddMemberFromSundaySchool && (
              <button
                type="button"
                onClick={() =>
                  onOpenAddMemberFromSundaySchool(selectedClass.id)
                }
                title="Add New Member"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Add New Member</span>
                <span className="sm:hidden">New</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setFullScreenMode('NONE')}
              title="Done"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-white dark:text-neutral-900 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>Done</span>
            </button>
          </div>
        </div>

        {/* Search & Straight-Line Two-Dot Age Range Filter */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5 relative">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentSearch}
                onChange={e => setStudentSearch(e.target.value)}
                placeholder="Search members by name or family..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white"
              />
            </div>

            <div className="lg:col-span-5">
              <DualAgeRangeSlider
                label="Filter by Age Range"
                min={0}
                max={25}
                startAge={enrollMinAge}
                endAge={enrollMaxAge}
                onChange={(s, e) => {
                  setIncludeAllAgesInEnroll(false);
                  setEnrollMinAge(s);
                  setEnrollMaxAge(e);
                }}
              />
            </div>

            <div className="lg:col-span-2 flex justify-end">
              <button
                type="button"
                onClick={() => setIncludeAllAgesInEnroll(prev => !prev)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  includeAllAgesInEnroll
                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                    : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                }`}
              >
                {includeAllAgesInEnroll ? 'Showing All Ages' : 'Show All Ages'}
              </button>
            </div>
          </div>

          {/* Missing Phone Inline Prompt */}
          {missingPhonePromptMemberId &&
            (() => {
              const target = activeMembers.find(
                m => m.id === missingPhonePromptMemberId
              );
              if (!target) return null;
              return (
                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                        Phone Number Required to Enroll {target.name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <input
                      type="tel"
                      value={missingPhoneDraft}
                      onChange={e => setMissingPhoneDraft(e.target.value)}
                      placeholder="Enter phone number..."
                      className="flex-1 sm:w-48 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveMissingPhoneAndEnroll(target)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Save &amp; Enroll
                    </button>
                    <button
                      type="button"
                      onClick={() => setMissingPhonePromptMemberId(null)}
                      className="p-2 rounded-lg text-amber-700 hover:bg-amber-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })()}

          {/* Candidate List — Single Horizontal Row on Both Mobile & Desktop */}
          <div className="divide-y divide-velaza-100 dark:divide-neutral-800 border border-velaza-200 dark:border-neutral-800 rounded-xl overflow-hidden">
            {candidateStudents.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-bold text-velaza-800 dark:text-neutral-200">
                  No matching members found in this age range
                </p>
              </div>
            ) : (
              candidateStudents.map(m => {
                const isSelected = getClassStudentIds(selectedClass).includes(
                  m.id
                );
                const age = getMemberAge(m.dateOfBirth);
                const contact = resolveMemberContact(m, activeMembers);
                const hasPhone = Boolean(contact.phone && contact.phone.trim());

                return (
                  <div
                    key={m.id}
                    onClick={() => toggleStudentInClass(m.id)}
                    className={`w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'hover:bg-velaza-50 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                          isSelected
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-velaza-300 dark:border-neutral-600 bg-white dark:bg-neutral-900'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </div>
                      <div
                        className={`w-8 h-8 rounded-full border font-bold text-[11px] flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                          m.name
                        )}`}
                      >
                        {getMemberInitials(m.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                            {m.name}
                          </span>
                          {age !== null && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                              {age} yrs
                            </span>
                          )}
                          {m.familyName && (
                            <span className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                              • {m.familyName} Family
                            </span>
                          )}
                        </div>
                        {!hasPhone && (
                          <div className="text-[11px] text-rose-600 dark:text-rose-400 font-bold mt-0.5">
                            Phone Required (Tap to add)
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                        }`}
                      >
                        {isSelected ? 'Enrolled' : 'Select'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // FULL-SCREEN VIEW 3: ADD / EDIT HOMEWORK (Auto-Reflected Academic Term, Complete Multi-Verse Range Text, Dual-Language Support)
  // ============================================================================
  if (fullScreenMode === 'HOMEWORK_EDITOR') {
    const classSelectOptions: SelectOption[] = effectiveClasses.map(c => ({
      value: c.id,
      label: c.name,
    }));

    const autoDetectedTerm = resolveAcademicTermFromDate(
      hwWeekDateDraft,
      effectiveAcademicConfig.terms
    );

    const availableVersions =
      BIBLE_VERSIONS_BY_LANG[selectedPrimaryLang] ||
      BIBLE_VERSIONS_BY_LANG.ENGLISH;
    const secondaryAvailableVersions =
      BIBLE_VERSIONS_BY_LANG[secondaryPrimaryLang] ||
      BIBLE_VERSIONS_BY_LANG.ENGLISH;

    const chapterNumbers = Array.from(
      { length: selectedBookMeta.chapters },
      (_, i) => i + 1
    );
    const verseNumbers = Array.from({ length: 40 }, (_, i) => i + 1);

    return (
      <div className="space-y-3 sm:space-y-4 pb-24">
        {/* Outside Back to Homework Button */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFullScreenMode('NONE')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-bold text-velaza-800 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Homework</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={e => handleSaveHomework(e, 'DRAFT')}
              className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-xs font-bold shadow-2xs cursor-pointer"
            >
              Draft
            </button>
            <button
              type="button"
              onClick={e => handleSaveHomework(e, 'PUBLISHED')}
              className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              {editingHomework ? 'Save Changes' : 'Save Homework'}
            </button>
          </div>
        </div>

        {/* Segregated Left & Right Columns */}
        <form
          onSubmit={handleSaveHomework}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
        >
          {/* LEFT COLUMN: Lesson Details, Homework Activity & Compact Upload */}
          <div className="lg:col-span-5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-xs">
            <h2 className="text-base sm:text-lg font-black text-velaza-900 dark:text-white">
              {editingHomework ? 'Edit Homework' : 'Add Homework'}
            </h2>

            <CustomSelect
              label="Sunday School Class *"
              value={hwClassIdDraft}
              onChange={setHwClassIdDraft}
              options={classSelectOptions}
            />

            <div className="space-y-2">
              <CustomDatePicker
                label="Sunday Date *"
                value={hwWeekDateDraft}
                onChange={setHwWeekDateDraft}
              />
              {autoDetectedTerm && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    Auto Term: {autoDetectedTerm.name} (
                    {autoDetectedTerm.startMonth} – {autoDetectedTerm.endMonth})
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Lesson Title *
              </label>
              <input
                type="text"
                required
                value={hwLessonTitleDraft}
                onChange={e => setHwLessonTitleDraft(e.target.value)}
                placeholder="e.g. David & Goliath"
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Homework Activities
              </label>
              <textarea
                rows={4}
                value={hwAssignmentDraft}
                onChange={e => setHwAssignmentDraft(e.target.value)}
                placeholder="Enter homework activities or worksheet instructions..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white"
              />
            </div>

            <div className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/50 border border-velaza-200/80 dark:border-neutral-800">
              <div className="text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Attachments (Photo / PDF)
              </div>
              <ComposerAttachmentsBar
                attachments={hwAttachmentsDraft}
                onChange={setHwAttachmentsDraft}
              />
            </div>
          </div>

          {/* RIGHT COLUMN: Step-by-Step 66-Book Protestant Bible Selector (Primary + Optional Secondary Language) */}
          <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-black text-velaza-900 dark:text-white">
                Bible Memory Verse
              </h3>

              {/* Optional Secondary Language Toggle */}
              <button
                type="button"
                onClick={() => {
                  const nextEnabled = !enableSecondaryBible;
                  setEnableSecondaryBible(nextEnabled);
                  if (nextEnabled) {
                    applyBibleSelectionToVerseFields(
                      selectedBibleBook,
                      selectedBibleChapter,
                      selectedBibleVerse,
                      selectedBibleVerseEnd,
                      bibleLanguage,
                      secondaryBibleLangKey
                    );
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  enableSecondaryBible
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                }`}
              >
                {enableSecondaryBible
                  ? '✓ Secondary Language On'
                  : '+ Add Secondary Language'}
              </button>
            </div>

            {/* Step 1 & 2: Primary Language & Bible Version */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <CustomSelect
                label="1. Primary Language"
                value={selectedPrimaryLang}
                onChange={val => {
                  const nextPrimary = val as BiblePrimaryLang;
                  setSelectedPrimaryLang(nextPrimary);
                  const versions =
                    BIBLE_VERSIONS_BY_LANG[nextPrimary] ||
                    BIBLE_VERSIONS_BY_LANG.ENGLISH;
                  const firstVer = versions[0];
                  setSelectedVersionCode(firstVer.value);
                  setBibleLanguage(firstVer.langKey);
                  applyBibleSelectionToVerseFields(
                    selectedBibleBook,
                    selectedBibleChapter,
                    selectedBibleVerse,
                    selectedBibleVerseEnd,
                    firstVer.langKey,
                    secondaryBibleLangKey
                  );
                }}
                options={BIBLE_PRIMARY_LANGUAGES}
              />

              <CustomSelect
                label="2. Primary Bible Version"
                value={selectedVersionCode}
                onChange={val => {
                  setSelectedVersionCode(val);
                  const found = availableVersions.find(v => v.value === val);
                  if (found) {
                    setBibleLanguage(found.langKey);
                    applyBibleSelectionToVerseFields(
                      selectedBibleBook,
                      selectedBibleChapter,
                      selectedBibleVerse,
                      selectedBibleVerseEnd,
                      found.langKey,
                      secondaryBibleLangKey
                    );
                  }
                }}
                options={availableVersions.map(v => ({
                  value: v.value,
                  label: v.label,
                }))}
              />
            </div>

            {/* Secondary Language & Bible Version (When Enabled) */}
            {enableSecondaryBible && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/70">
                <CustomSelect
                  label="Secondary Language"
                  value={secondaryPrimaryLang}
                  onChange={val => {
                    const nextSec = val as BiblePrimaryLang;
                    setSecondaryPrimaryLang(nextSec);
                    const versions =
                      BIBLE_VERSIONS_BY_LANG[nextSec] ||
                      BIBLE_VERSIONS_BY_LANG.ENGLISH;
                    const firstVer = versions[0];
                    setSecondaryVersionCode(firstVer.value);
                    setSecondaryBibleLangKey(firstVer.langKey);
                    applyBibleSelectionToVerseFields(
                      selectedBibleBook,
                      selectedBibleChapter,
                      selectedBibleVerse,
                      selectedBibleVerseEnd,
                      bibleLanguage,
                      firstVer.langKey
                    );
                  }}
                  options={BIBLE_PRIMARY_LANGUAGES}
                />

                <CustomSelect
                  label="Secondary Bible Version"
                  value={secondaryVersionCode}
                  onChange={val => {
                    setSecondaryVersionCode(val);
                    const found = secondaryAvailableVersions.find(
                      v => v.value === val
                    );
                    if (found) {
                      setSecondaryBibleLangKey(found.langKey);
                      applyBibleSelectionToVerseFields(
                        selectedBibleBook,
                        selectedBibleChapter,
                        selectedBibleVerse,
                        selectedBibleVerseEnd,
                        bibleLanguage,
                        found.langKey
                      );
                    }
                  }}
                  options={secondaryAvailableVersions.map(v => ({
                    value: v.value,
                    label: v.label,
                  }))}
                />
              </div>
            )}

            {/* Search Verse Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bibleVerseSearch}
                onChange={e => {
                  const q = e.target.value;
                  setBibleVerseSearch(q);
                  const found = BIBLE_VERSE_LIBRARY.find(
                    v =>
                      v.reference.toLowerCase().includes(q.toLowerCase()) ||
                      Object.values(v.translations).some(t =>
                        (t || '').toLowerCase().includes(q.toLowerCase())
                      )
                  );
                  if (found && q.trim().length > 2) {
                    setSelectedBibleBook(found.book);
                    setSelectedBibleChapter(found.chapter);
                    setHwMemoryVerseRefDraft(found.reference);
                    setHwMemoryVerseTextDraft(
                      found.translations[bibleLanguage] ||
                        found.translations.EN_KJV
                    );
                    setHwSecondaryVerseTextDraft(
                      found.translations[secondaryBibleLangKey] ||
                        found.translations.EN_KJV
                    );
                  }
                }}
                placeholder="Search verse by reference or keyword..."
                className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs sm:text-sm text-velaza-900 dark:text-white"
              />
            </div>

            {/* Step 3: Select Book Dropdown (66 Protestant Books) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-velaza-700 dark:text-neutral-300">
                  3. Select Book (66 Books)
                </span>
                <div className="inline-flex rounded-lg bg-velaza-100 dark:bg-neutral-800 p-0.5">
                  {(
                    [
                      { id: 'ALL', label: 'All 66' },
                      { id: 'OT', label: 'Old Testament (39)' },
                      { id: 'NT', label: 'New Testament (27)' },
                    ] as const
                  ).map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBibleTestamentFilter(t.id)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                        bibleTestamentFilter === t.id
                          ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                          : 'text-velaza-600 dark:text-neutral-400'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <CustomSelect
                value={selectedBibleBook}
                onChange={bookName => {
                  setSelectedBibleBook(bookName);
                  setSelectedBibleChapter(1);
                  setSelectedBibleVerse(1);
                  setSelectedBibleVerseEnd(1);
                  applyBibleSelectionToVerseFields(
                    bookName,
                    1,
                    1,
                    1,
                    bibleLanguage,
                    secondaryBibleLangKey
                  );
                }}
                options={filtered66Books.map(b => ({
                  value: b.name,
                  label: `${b.name} (${b.chapters} ch)`,
                }))}
              />
            </div>

            {/* Step 4 & 5: Dropdowns containing Clickable Number Box Grids for Chapter and Unified Verse (Tap Start then Tap End) */}
            <div className="grid grid-cols-2 gap-3">
              {/* Chapter Number Grid Dropdown */}
              <div ref={chapterDropdownRef} className="relative">
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  4. Select Chapter
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsChapterGridOpen(prev => !prev);
                    setIsVerseStartGridOpen(false);
                    setIsVerseEndGridOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span>Chapter {selectedBibleChapter}</span>
                  <ChevronDown className="w-4 h-4 text-velaza-400 shrink-0" />
                </button>
                {isChapterGridOpen && (
                  <div className="absolute left-0 right-0 sm:w-72 top-full mt-1.5 p-2.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-50">
                    <div className="text-[11px] font-bold text-velaza-500 dark:text-neutral-400 mb-2">
                      {selectedBibleBook} — Choose Chapter (1–{selectedBookMeta.chapters})
                    </div>
                    <div className="grid grid-cols-6 gap-1.5 max-h-48 overflow-y-auto pr-1">
                      {chapterNumbers.map(chNum => {
                        const isSelected = selectedBibleChapter === chNum;
                        return (
                          <button
                            key={chNum}
                            type="button"
                            onClick={() => {
                              setSelectedBibleChapter(chNum);
                              setSelectedBibleVerse(1);
                              setSelectedBibleVerseEnd(1);
                              setVerseRangeStep('START');
                              applyBibleSelectionToVerseFields(
                                selectedBibleBook,
                                chNum,
                                1,
                                1,
                                bibleLanguage,
                                secondaryBibleLangKey
                              );
                              setIsChapterGridOpen(false);
                            }}
                            className={`h-8 rounded-lg text-xs font-mono font-bold flex items-center justify-center transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 hover:border-emerald-500'
                            }`}
                          >
                            {chNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Unified Verse Number Grid Dropdown (Single-Tap Toggle + Double-Click/Long-Press Drag Range) */}
              <div ref={verseStartDropdownRef} className="relative">
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  5. Verse (Tap Single or Hold/Double-Tap &amp; Drag Range)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsVerseStartGridOpen(prev => !prev);
                    setIsChapterGridOpen(false);
                    setIsVerseEndGridOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span>
                    {hwSelectedVerses.length > 1
                      ? `Verses ${formatVerseNumbersList(hwSelectedVerses)}`
                      : `Verse ${hwSelectedVerses[0] || selectedBibleVerse}`}
                  </span>
                  <ChevronDown className="w-4 h-4 text-velaza-400 shrink-0" />
                </button>
                {isVerseStartGridOpen && (
                  <div
                    onPointerUp={() => setHwVerseDragAnchor(null)}
                    onPointerLeave={() => setHwVerseDragAnchor(null)}
                    className="absolute right-0 left-0 sm:left-auto sm:w-80 h-60 top-full mt-1.5 p-2.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-50 flex flex-col justify-between select-none"
                  >
                    <div className="flex items-center justify-between gap-2 h-7 shrink-0">
                      <span className="text-[11px] font-bold text-velaza-600 dark:text-neutral-300 truncate">
                        {hwVerseDragAnchor !== null
                          ? `${hwVerseDragModeRef.current === 'DESELECT' ? 'Deselecting' : 'Selecting'} from v.${hwVerseDragAnchor}...`
                          : 'Tap verse or hold/drag range'}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof navigator !== 'undefined' && navigator.vibrate) {
                              navigator.vibrate(10);
                            }
                            setHwVerseDragAnchor(null);
                            applySelectedVersesListToHw(
                              selectedBibleBook,
                              selectedBibleChapter,
                              [1],
                              bibleLanguage,
                              secondaryBibleLangKey
                            );
                          }}
                          title="Reset selected verses"
                          className="w-6 h-6 rounded-full bg-velaza-100 hover:bg-velaza-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-velaza-700 dark:text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setHwVerseDragAnchor(null);
                            setIsVerseStartGridOpen(false);
                          }}
                          className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5 flex-1 overflow-y-auto pr-1 touch-none">
                      {verseNumbers.map(vNum => {
                        const isSelected = hwSelectedVerses.includes(vNum);
                        const applyHwDragRange = (anchor: number, current: number) => {
                          const s = Math.min(anchor, current);
                          const end = Math.max(anchor, current);
                          const range: number[] = [];
                          for (let k = s; k <= end; k++) range.push(k);
                          const base = hwVerseDragBaseRef.current;
                          let next: number[];
                          if (hwVerseDragModeRef.current === 'DESELECT') {
                            const remaining = base.filter(x => !range.includes(x));
                            next = remaining.length > 0 ? remaining : [current];
                          } else {
                            next = Array.from(new Set([...base, ...range])).sort((a, b) => a - b);
                          }
                          if (
                            next.length !== hwSelectedVerses.length ||
                            next.some((val, i) => val !== hwSelectedVerses[i])
                          ) {
                            if (typeof navigator !== 'undefined' && navigator.vibrate) {
                              navigator.vibrate(6);
                            }
                            applySelectedVersesListToHw(
                              selectedBibleBook,
                              selectedBibleChapter,
                              next,
                              bibleLanguage,
                              secondaryBibleLangKey
                            );
                          }
                        };

                        return (
                          <button
                            key={vNum}
                            type="button"
                            data-hw-verse-num={vNum}
                            onPointerDown={e => {
                              const now = Date.now();
                              const isDoubleTap =
                                hwVerseLastTapRef.current.vNum === vNum &&
                                now - hwVerseLastTapRef.current.time < 380;
                              hwVerseLastTapRef.current = { vNum, time: now };

                              const startDragAt = (anchorV: number) => {
                                const alreadyInSelection =
                                  hwSelectedVerses.includes(anchorV) &&
                                  hwSelectedVerses.length > 1;
                                hwVerseDragModeRef.current = alreadyInSelection
                                  ? 'DESELECT'
                                  : 'SELECT';
                                hwVerseDragBaseRef.current = alreadyInSelection
                                  ? [...hwSelectedVerses]
                                  : hwSelectedVerses.length === 1 && hwSelectedVerses[0] === 1 && anchorV !== 1
                                  ? []
                                  : [...hwSelectedVerses];
                                setHwVerseDragAnchor(anchorV);
                                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                  navigator.vibrate(10);
                                }
                              };

                              if (isDoubleTap) {
                                startDragAt(vNum);
                                return;
                              }

                              if (hwVerseLongPressTimerRef.current) {
                                window.clearTimeout(hwVerseLongPressTimerRef.current);
                              }
                              hwVerseLongPressTimerRef.current = window.setTimeout(() => {
                                startDragAt(vNum);
                              }, 200);

                              try {
                                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                  e.currentTarget.releasePointerCapture(e.pointerId);
                                }
                              } catch {
                                // ignore
                              }
                            }}
                            onPointerEnter={() => {
                              if (hwVerseDragAnchor !== null) {
                                applyHwDragRange(hwVerseDragAnchor, vNum);
                              }
                            }}
                            onPointerMove={e => {
                              if (hwVerseDragAnchor !== null) {
                                const el = document.elementFromPoint(e.clientX, e.clientY);
                                const btn = el?.closest('[data-hw-verse-num]') as HTMLElement | null;
                                const targetV = Number(btn?.getAttribute('data-hw-verse-num'));
                                if (targetV && !isNaN(targetV)) {
                                  applyHwDragRange(hwVerseDragAnchor, targetV);
                                }
                              }
                            }}
                            onPointerUp={() => {
                              if (hwVerseLongPressTimerRef.current) {
                                window.clearTimeout(hwVerseLongPressTimerRef.current);
                                hwVerseLongPressTimerRef.current = null;
                              }
                              if (hwVerseDragAnchor !== null) {
                                setHwVerseDragAnchor(null);
                                return;
                              }
                              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                navigator.vibrate(6);
                              }
                              const exists = hwSelectedVerses.includes(vNum);
                              const nextList = exists
                                ? hwSelectedVerses.length > 1
                                  ? hwSelectedVerses.filter(x => x !== vNum)
                                  : [vNum]
                                : [...hwSelectedVerses, vNum];
                              applySelectedVersesListToHw(
                                selectedBibleBook,
                                selectedBibleChapter,
                                nextList,
                                bibleLanguage,
                                secondaryBibleLangKey
                              );
                            }}
                            className={`h-8 rounded-lg text-xs font-mono font-bold flex items-center justify-center transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 hover:border-emerald-500'
                            }`}
                          >
                            {vNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Selected Verse Text + Add Multiple Verses Button (No Raw Reference Input Box) */}
            <div className="space-y-3 pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-velaza-700 dark:text-neutral-300">
                    Selected Passage:
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold">
                    {hwMemoryVerseRefDraft || `${selectedBibleBook} ${selectedBibleChapter}:${formatVerseNumbersList(hwSelectedVerses)}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddCurrentVerseToList}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Another Verse</span>
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-velaza-600 dark:text-neutral-400 mb-1">
                    Primary Memory Verse Text ({selectedVersionCode}) — Each verse on a separate line
                  </label>
                  <textarea
                    rows={Math.max(
                      5,
                      Math.min(
                        12,
                        (hwMemoryVerseTextDraft || '').split('\n').length +
                          Math.ceil((hwMemoryVerseTextDraft || '').length / 75)
                      )
                    )}
                    value={hwMemoryVerseTextDraft}
                    onChange={e => setHwMemoryVerseTextDraft(e.target.value)}
                    placeholder="Primary memory verse text (verses 16, 17, 18 on separate lines)..."
                    className="w-full min-h-[120px] px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-sm leading-relaxed text-velaza-900 dark:text-white resize-y"
                  />
                </div>
                {enableSecondaryBible && (
                  <div>
                    <label className="block text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                      Secondary Memory Verse Text ({secondaryVersionCode}) — Each verse on a separate line
                    </label>
                    <textarea
                      rows={Math.max(
                        5,
                        Math.min(
                          12,
                          (hwSecondaryVerseTextDraft || '').split('\n').length +
                            Math.ceil(
                              (hwSecondaryVerseTextDraft || '').length / 75
                            )
                        )
                      )}
                      value={hwSecondaryVerseTextDraft}
                      onChange={e => setHwSecondaryVerseTextDraft(e.target.value)}
                      placeholder="Secondary language memory verse text (each verse on a new line)..."
                      className="w-full min-h-[120px] px-3.5 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/20 text-sm leading-relaxed text-velaza-900 dark:text-white resize-y"
                    />
                  </div>
                )}
              </div>

              {/* Multiple Added Memory Verses List */}
              {hwMemoryVerseEntriesDraft.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    Added Memory Verses ({hwMemoryVerseEntriesDraft.length})
                  </div>
                  <div className="space-y-1.5">
                    {hwMemoryVerseEntriesDraft.map((entry, idx) => (
                      <div
                        key={`${entry.ref}-${idx}`}
                        className="p-2.5 rounded-xl bg-velaza-50/80 dark:bg-neutral-800/70 border border-velaza-200 dark:border-neutral-700 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <span className="text-xs font-bold text-velaza-900 dark:text-white">
                            {idx + 1}. {entry.ref}
                          </span>
                          {entry.text && (
                            <p className="text-xs text-velaza-600 dark:text-neutral-300 whitespace-pre-line">
                              {entry.text}
                            </p>
                          )}
                          {entry.secondaryText && (
                            <p className="text-xs text-emerald-700 dark:text-emerald-300 whitespace-pre-line">
                              {entry.secondaryText}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveVerseEntry(idx)}
                          className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 cursor-pointer"
                          title="Remove verse"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // FULL-SCREEN VIEW 4: ACADEMIC YEAR & EXAMS (Outside Back Button, Top-Right Archive & Save, Up to 12 Terms)
  // ============================================================================
  if (fullScreenMode === 'ACADEMIC_YEAR') {
    return (
      <div className="space-y-3 sm:space-y-4 pb-24">
        {/* Outside Back Button + Top-Right Principal/Admin Role Switch, Archive & Save Buttons */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setFullScreenMode('NONE')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-bold text-velaza-800 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPrincipalAdminRole(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                isPrincipalAdminRole
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-velaza-100 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-slate-400'
              }`}
              title="Toggle Principal/Admin vs Teacher view"
            >
              {isPrincipalAdminRole ? 'Role: Principal / Admin' : 'Role: Teacher'}
            </button>
            {isPrincipalAdminRole && (
              <button
                type="button"
                onClick={handleArchiveAndStartNextYear}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 cursor-pointer"
                title="Archive & Start New Year (Principal / Admin only)"
              >
                <Archive className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="hidden sm:inline">Archive &amp; Start New Year</span>
                <span className="sm:hidden">Archive</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveAcademicYearAndSyncExams}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <CalendarCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Save</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveAcademicYearAndSyncExams}
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-black text-velaza-900 dark:text-white">
              Academic Year &amp; Exams
            </h2>

            {academicDraft.terms.length < 12 && (
              <button
                type="button"
                onClick={() => {
                  const nextNum = academicDraft.terms.length + 1;
                  if (nextNum > 12) return;
                  setAcademicDraft(prev => ({
                    ...prev,
                    terms: [
                      ...prev.terms,
                      {
                        id: `term-${nextNum}-${Date.now()}`,
                        name: `Term ${nextNum}`,
                        startMonth: 'January',
                        endMonth: 'March',
                        examName: `Term ${nextNum} Exam`,
                        examDate: new Date().toISOString().slice(0, 10),
                        examTime: '09:30',
                      },
                    ],
                  }));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Term ({academicDraft.terms.length}/12)</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Academic Year Title
              </label>
              <input
                type="text"
                value={academicDraft.yearLabel || ''}
                onChange={e =>
                  setAcademicDraft(prev => ({
                    ...prev,
                    yearLabel: e.target.value,
                  }))
                }
                placeholder="e.g. 2026 – 2027 Academic Year"
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-sm font-bold text-velaza-900 dark:text-white"
              />
            </div>
            <CalendarMonthYearPicker
              label="Starts (Month & Year)"
              month={academicDraft.startMonth || 'June'}
              year={Number(academicDraft.startYear) || new Date().getFullYear()}
              onChange={(m, y) =>
                setAcademicDraft(prev => ({
                  ...prev,
                  startMonth: m,
                  startYear: y,
                }))
              }
            />
            <CalendarMonthYearPicker
              label="Ends (Month & Year)"
              month={academicDraft.endMonth || 'May'}
              year={Number(academicDraft.endYear) || new Date().getFullYear() + 1}
              onChange={(m, y) =>
                setAcademicDraft(prev => ({
                  ...prev,
                  endMonth: m,
                  endYear: y,
                }))
              }
            />
          </div>

          {/* Sunday School Monthly Schedule: Compact Dropdown + Top-Right Holiday Exclusion + Explicit Done Button */}
          <div className="p-4 rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-800/40 space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              {/* Compact Active Sundays Dropdown with Outside-Click Ref & Done Button */}
              <div ref={activeSundaysDropdownRef} className="relative">
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Sunday School Schedule (Active Sundays)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsActiveSundaysDropdownOpen(prev => !prev)}
                    className="h-9 px-3.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-900 dark:text-white inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      {(academicDraft.activeSundaysOfMonth || [1, 2, 3, 4, 5])
                        .length === 5
                        ? 'All Sundays (1st – 5th)'
                        : (academicDraft.activeSundaysOfMonth || [1, 2, 3, 4, 5])
                            .map(n => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`)
                            .join(', ') + ' Sundays'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-velaza-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsActiveSundaysDropdownOpen(false);
                      saveAll(
                        effectiveClasses,
                        effectiveHomework,
                        effectiveAttendance,
                        effectiveBadges,
                        academicDraft,
                        effectiveCustomBadgeTypes,
                        effectiveExamRecords,
                        effectiveArchivedYears
                      );
                      setExamSyncBanner('Sunday School Schedule updated!');
                      window.setTimeout(() => setExamSyncBanner(null), 3000);
                    }}
                    className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Done</span>
                  </button>
                </div>
                {isActiveSundaysDropdownOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-60 p-2 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-50 space-y-1">
                    {[
                      { nth: 1, label: '1st Sunday' },
                      { nth: 2, label: '2nd Sunday' },
                      { nth: 3, label: '3rd Sunday' },
                      { nth: 4, label: '4th Sunday' },
                      { nth: 5, label: '5th Sunday' },
                    ].map(({ nth, label }) => {
                      const currentList = academicDraft.activeSundaysOfMonth || [
                        1, 2, 3, 4, 5,
                      ];
                      const isSelected = currentList.includes(nth);
                      return (
                        <button
                          key={nth}
                          type="button"
                          onClick={() => {
                            const nextList = isSelected
                              ? currentList.filter(x => x !== nth)
                              : [...currentList, nth].sort((a, b) => a - b);
                            if (nextList.length === 0) return;
                            setAcademicDraft(prev => ({
                              ...prev,
                              activeSundaysOfMonth: nextList,
                            }));
                          }}
                          className={`w-full px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'text-velaza-600 dark:text-neutral-400 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <span>{label}</span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                        </button>
                      );
                    })}
                    <div className="pt-1.5 border-t border-velaza-100 dark:border-neutral-800 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setIsActiveSundaysDropdownOpen(false)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Right-Side Excluded / Holiday Sunday Picker */}
              <div className="flex flex-wrap items-end gap-2">
                <div className="w-44">
                  <CustomDatePicker
                    label="Excluded Holiday Sunday"
                    value={newExcludedDateDraft}
                    onChange={val => setNewExcludedDateDraft(val)}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newExcludedDateDraft) return;
                    const existing = academicDraft.excludedDates || [];
                    if (!existing.includes(newExcludedDateDraft)) {
                      setAcademicDraft(prev => ({
                        ...prev,
                        excludedDates: [...existing, newExcludedDateDraft].sort(),
                      }));
                    }
                    setNewExcludedDateDraft('');
                  }}
                  className="h-9 px-3 rounded-xl bg-velaza-800 dark:bg-neutral-700 text-white text-xs font-bold cursor-pointer"
                >
                  + Exclude Date
                </button>
              </div>
            </div>

            {(academicDraft.excludedDates || []).length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-velaza-200/70 dark:border-neutral-700/70">
                {(academicDraft.excludedDates || []).map(d => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300"
                  >
                    <span>No Class: {formatShortMonthDay(d)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAcademicDraft(prev => ({
                          ...prev,
                          excludedDates: (prev.excludedDates || []).filter(
                            x => x !== d
                          ),
                        }))
                      }
                      className="hover:text-rose-900 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {academicDraft.terms.map((term, index) => (
              <div
                key={term.id}
                className="p-4 rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-800/40 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                    Term {index + 1} (T{index + 1})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openExamMarksView(term.id)}
                      className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Enter Marks
                    </button>
                    {academicDraft.terms.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAcademicDraft(prev => ({
                            ...prev,
                            terms: prev.terms.filter((_, i) => i !== index),
                          }))
                        }
                        className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        title="Delete Term"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-velaza-600 dark:text-neutral-300 mb-1">
                    Term Name
                  </label>
                  <input
                    type="text"
                    value={term.name}
                    onChange={e => {
                      const val = e.target.value;
                      setAcademicDraft(prev => ({
                        ...prev,
                        terms: prev.terms.map((t, i) =>
                          i === index ? { ...t, name: val } : t
                        ),
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <CalendarMonthYearPicker
                    label="Starts (Month & Year)"
                    month={term.startMonth || 'June'}
                    year={
                      Number(
                        term.startYear ||
                          academicDraft.startYear ||
                          new Date().getFullYear()
                      )
                    }
                    onChange={(m, y) =>
                      setAcademicDraft(prev => ({
                        ...prev,
                        terms: prev.terms.map((t, i) =>
                          i === index ? { ...t, startMonth: m, startYear: y } : t
                        ),
                      }))
                    }
                  />
                  <CalendarMonthYearPicker
                    label="Ends (Month & Year)"
                    month={term.endMonth || 'September'}
                    year={
                      Number(
                        term.endYear ||
                          academicDraft.startYear ||
                          new Date().getFullYear()
                      )
                    }
                    onChange={(m, y) =>
                      setAcademicDraft(prev => ({
                        ...prev,
                        terms: prev.terms.map((t, i) =>
                          i === index ? { ...t, endMonth: m, endYear: y } : t
                        ),
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-velaza-600 dark:text-neutral-300 mb-1">
                    Term Exam Title
                  </label>
                  <input
                    type="text"
                    value={term.examName || ''}
                    onChange={e => {
                      const val = e.target.value;
                      setAcademicDraft(prev => ({
                        ...prev,
                        terms: prev.terms.map((t, i) =>
                          i === index ? { ...t, examName: val } : t
                        ),
                      }));
                    }}
                    placeholder={`Term ${index + 1} Exam`}
                    className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <CustomDatePicker
                    label="Exam Date"
                    value={term.examDate || ''}
                    onChange={val =>
                      setAcademicDraft(prev => ({
                        ...prev,
                        terms: prev.terms.map((t, i) =>
                          i === index ? { ...t, examDate: val } : t
                        ),
                      }))
                    }
                  />
                  <CustomTimePicker
                    label="Exam Time"
                    value={term.examTime || '09:30'}
                    onChange={val =>
                      setAcademicDraft(prev => ({
                        ...prev,
                        terms: prev.terms.map((t, i) =>
                          i === index ? { ...t, examTime: val } : t
                        ),
                      }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Multi-Year Archived Academic Years with 3-Dot Restore / Undo & Delete */}
          {effectiveArchivedYears.length > 0 && (
            <div className="pt-4 border-t border-velaza-100 dark:border-neutral-800 space-y-2.5">
              <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                Archived Academic Years ({effectiveArchivedYears.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {effectiveArchivedYears.map(arch => (
                  <div
                    key={arch.id}
                    className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                        {arch.yearLabel || arch.academicYear}
                      </p>
                      <p className="text-[11px] text-velaza-500">
                        {(arch.terms || []).length} Terms • {(arch.badges || []).length} Prizes
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                        Preserved
                      </span>
                      <ActionMenu
                        items={[
                          {
                            label: 'Restore / Undo Archive',
                            icon: RotateCcw,
                            onClick: () => handleRestoreArchivedYear(arch),
                          },
                          {
                            label: 'Delete Archived Year',
                            icon: Trash2,
                            variant: 'danger' as const,
                            onClick: () => handleDeleteArchivedYear(arch.id),
                          },
                        ]}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>
    );
  }

  // ============================================================================
  // FULL-SCREEN VIEW 5: AWARD BADGE (Custom Award Types & + Add Custom Award Inside Bottom of Dropdown)
  // ============================================================================
  if (fullScreenMode === 'AWARD_BADGE') {
    const selectedBadgeOptionLabel =
      allBadgeTypeOptions.find(o => o.value === badgeTypeDraft)?.label ||
      'Select Badge or Award Type';

    return (
      <div className="space-y-3 sm:space-y-4 pb-24">
        {/* Outside Back Button */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFullScreenMode('NONE')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-bold text-velaza-800 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Badges</span>
          </button>
        </div>

        <form
          onSubmit={handleAwardBadge}
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 shadow-xs space-y-5"
        >
          <h2 className="text-lg sm:text-xl font-black text-velaza-900 dark:text-white">
            Award Badge
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CustomSelect
              label="Select Student *"
              value={badgeStudentId}
              onChange={setBadgeStudentId}
              options={(enrolledStudents.length > 0
                ? enrolledStudents
                : activeMembers.filter(m => isUnder18Member(m))
              ).map(st => ({
                value: st.id,
                label: st.name,
              }))}
            />

            {/* Badge or Award Type Dropdown with Custom Items Delete Icon & + Add Custom Award at Bottom */}
            <div ref={badgeTypeDropdownRef} className="relative">
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Badge or Award Type *
              </label>
              <button
                type="button"
                onClick={() => setIsBadgeTypeDropdownOpen(prev => !prev)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="truncate">{selectedBadgeOptionLabel}</span>
                <ChevronDown
                  className={`w-4 h-4 text-velaza-400 shrink-0 transition-transform ${
                    isBadgeTypeDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isBadgeTypeDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl overflow-hidden z-50">
                  <div className="max-h-60 overflow-y-auto divide-y divide-velaza-100 dark:divide-neutral-800">
                    {BUILTIN_BADGE_PRESETS.map(b => {
                      const isSel = badgeTypeDraft === b.type;
                      return (
                        <button
                          key={b.type}
                          type="button"
                          onClick={() => {
                            setBadgeTypeDraft(b.type);
                            setIsBadgeTypeDropdownOpen(false);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                            isSel
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : 'text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <span>{b.title}</span>
                          {isSel && (
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}

                    {effectiveCustomBadgeTypes.map(cbt => {
                      const optVal = `CUSTOM:${cbt.id}`;
                      const isSel = badgeTypeDraft === optVal;
                      return (
                        <div
                          key={cbt.id}
                          className={`w-full px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold transition-colors ${
                            isSel
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : 'text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setBadgeTypeDraft(optVal);
                              setIsBadgeTypeDropdownOpen(false);
                            }}
                            className="flex-1 text-left py-0.5 truncate cursor-pointer"
                          >
                            {cbt.label}
                          </button>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              handleDeleteCustomBadgeCategory(
                                cbt.id || cbt.type || cbt.label
                              );
                            }}
                            title="Delete custom award type"
                            className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom of Dropdown: + Add Custom Award Type */}
                  <div className="p-2.5 bg-velaza-50/90 dark:bg-neutral-800/90 border-t border-velaza-200 dark:border-neutral-700">
                    {!isCreatingCustomBadgeType ? (
                      <button
                        type="button"
                        onClick={() => setIsCreatingCustomBadgeType(true)}
                        className="w-full px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Add Custom Award Type</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newCustomBadgeLabel}
                          onChange={e => setNewCustomBadgeLabel(e.target.value)}
                          placeholder="Custom award name..."
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomBadgeCategory}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCreatingCustomBadgeType(false);
                            setNewCustomBadgeLabel('');
                          }}
                          className="p-1.5 rounded-lg text-velaza-500 hover:bg-velaza-200 dark:hover:bg-neutral-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CustomSelect
              label="Prize / Rank (Optional)"
              value={badgeRankMarkDraft}
              onChange={val =>
                setBadgeRankMarkDraft(
                  val as 'NONE' | '1ST_MARK' | '2ND_MARK' | '3RD_MARK'
                )
              }
              options={[
                { value: 'NONE', label: 'Standard Badge' },
                { value: '1ST_MARK', label: '🥇 1st Place' },
                { value: '2ND_MARK', label: '🥈 2nd Place' },
                { value: '3RD_MARK', label: '🥉 3rd Place' },
              ]}
            />
            <CustomSelect
              label="Academic Term"
              value={badgeTermNameDraft || effectiveAcademicConfig.terms[0]?.name || 'Term 1'}
              onChange={setBadgeTermNameDraft}
              options={[
                ...effectiveAcademicConfig.terms.map(t => ({
                  value: t.name,
                  label: `${t.name} (${effectiveAcademicConfig.yearLabel || '2026-2027'})`,
                })),
                {
                  value: 'Overall Annual Prize',
                  label: `Overall Annual Prize (${effectiveAcademicConfig.yearLabel || '2026-2027'})`,
                },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
              Note (Optional)
            </label>
            <input
              type="text"
              value={badgeNoteDraft}
              onChange={e => setBadgeNoteDraft(e.target.value)}
              placeholder="Optional note or score..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-velaza-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setFullScreenMode('NONE')}
              className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              Award Badge
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // FULL-SCREEN VIEW 6: ENTER EXAM MARKS (Clean Unboxed Layout, Top-Right Save Marks, Live Auto-Grade)
  // ============================================================================
  if (fullScreenMode === 'EXAM_MARKS') {
    return (
      <div className="space-y-3 sm:space-y-4 pb-24">
        {/* Top Bar: Back Button on Left + Save Marks Button on Top-Right */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFullScreenMode('NONE')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-bold text-velaza-800 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={handleSaveExamMarksAndAutoRank}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Save Marks</span>
          </button>
        </div>

        {/* Clean Unboxed Controls & Student List */}
        <form onSubmit={handleSaveExamMarksAndAutoRank} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <CustomSelect
                label={`Select Term or Overall Annual (${selectedClass?.name || 'Class'})`}
                value={examTermIdDraft}
                onChange={val => openExamMarksView(val)}
                options={[
                  ...effectiveAcademicConfig.terms.map(t => ({
                    value: t.id,
                    label: `${t.name}${t.examName ? ` (${t.examName})` : ''}`,
                  })),
                  {
                    value: 'OVERALL_ANNUAL',
                    label: 'Overall Annual Exam / Year-End Prize',
                  },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Maximum Marks
              </label>
              <input
                type="number"
                min={10}
                max={1000}
                value={examMaxMarksDraft}
                onChange={e => {
                  const nextMax = Math.max(
                    1,
                    parseInt(e.target.value, 10) || 100
                  );
                  setExamMaxMarksDraft(nextMax);
                  setStudentScoresDraft(prev => {
                    const updated: typeof prev = {};
                    Object.entries(prev).forEach(([stId, row]) => {
                      const num = parseFloat(row.marks || '');
                      updated[stId] = {
                        ...row,
                        grade: !isNaN(num)
                          ? computeLetterGradeFromMarks(num, nextMax)
                          : row.grade,
                      };
                    });
                    return updated;
                  });
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold text-velaza-900 dark:text-white"
              />
            </div>
          </div>

          {enrolledStudents.length === 0 ? (
            <div className="py-8 text-center text-xs text-velaza-500">
              No students enrolled in {selectedClass?.name} yet.
            </div>
          ) : (
            <div className="divide-y divide-velaza-100 dark:divide-neutral-800 border border-velaza-200 dark:border-neutral-800 rounded-2xl overflow-hidden bg-white dark:bg-neutral-900">
              {enrolledStudents.map(st => {
                const rowDraft = studentScoresDraft[st.id] || {
                  marks: '',
                  grade: '',
                  remarks: '',
                };
                return (
                  <div
                    key={st.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                        {st.name}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:w-96">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={examMaxMarksDraft}
                        value={rowDraft.marks}
                        onChange={e => {
                          const rawMarks = e.target.value;
                          const parsed = parseFloat(rawMarks);
                          const liveGrade = !isNaN(parsed)
                            ? computeLetterGradeFromMarks(
                                parsed,
                                examMaxMarksDraft
                              )
                            : '';
                          setStudentScoresDraft(prev => ({
                            ...prev,
                            [st.id]: {
                              ...rowDraft,
                              marks: rawMarks,
                              grade: liveGrade,
                            },
                          }));
                        }}
                        placeholder={`Marks / ${examMaxMarksDraft}`}
                        className="px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs font-mono font-bold text-velaza-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={rowDraft.grade}
                        onChange={e =>
                          setStudentScoresDraft(prev => ({
                            ...prev,
                            [st.id]: {
                              ...rowDraft,
                              grade: e.target.value,
                            },
                          }))
                        }
                        placeholder="Auto Grade"
                        className="px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                      />
                      <input
                        type="text"
                        value={rowDraft.remarks}
                        onChange={e =>
                          setStudentScoresDraft(prev => ({
                            ...prev,
                            [st.id]: {
                              ...rowDraft,
                              remarks: e.target.value,
                            },
                          }))
                        }
                        placeholder="Note"
                        className="px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </form>
      </div>
    );
  }

  // ============================================================================
  // MAIN SUNDAY SCHOOL PAGE VIEW
  // ============================================================================
  const selectedClassGradeMeta = getDistinctClassColorMeta(
    selectedClass,
    effectiveClasses
  );

  return (
    <div className="space-y-3 sm:space-y-4 pb-24">

      {/* Top Header Bar: Contextual Actions Only (New Class, Enroll Student, Academic Year) */}
      <div className="flex items-center justify-between gap-2">
        <div className="hidden xl:flex items-center gap-2 min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            Sunday School
          </h2>
          <span className="px-2 py-0.5 bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 text-xs font-semibold rounded-full border border-velaza-200 dark:border-neutral-700 font-mono shrink-0">
            {effectiveClasses.length}
          </span>
        </div>

        <PageTopActions includeThreeDotMenu>
          <button
            type="button"
            onClick={() => openCreateClassView()}
            title="New Class"
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-2xs cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>New Class</span>
          </button>
          <button
            type="button"
            onClick={() => setFullScreenMode('ENROLL_STUDENTS')}
            title="Enroll Student"
            className="h-9 px-2.5 sm:px-3 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Enroll Student</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAcademicDraft(effectiveAcademicConfig);
              setFullScreenMode('ACADEMIC_YEAR');
            }}
            title="Academic Year & Exams"
            className="h-9 px-2.5 sm:px-3 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline">Academic Year</span>
          </button>
        </PageTopActions>
      </div>

      {/* Main Tabs: Mobile Single-Line Smooth Expandable Icon+Name Bar & Desktop 5-Column Sliding Bar */}
      <div className="flex sm:hidden items-center gap-1 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'CLASSES', label: 'Classes & Roster', icon: Users },
            { id: 'LESSON_PREP', label: 'Lesson Prep', icon: ClipboardCheck },
            { id: 'HOMEWORK', label: 'Homework', icon: BookOpen },
            { id: 'ATTENDANCE', label: 'Attendance', icon: ShieldCheck },
            { id: 'BADGES', label: 'Badges', icon: Award },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              title={tab.label}
              className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer shrink-0 ${
                active
                  ? 'px-3 bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs flex-1 min-w-fit'
                  : 'w-9 text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 transition-transform duration-300" />
              <span
                className={`whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active ? 'max-w-[140px] opacity-100 ml-1.5' : 'max-w-0 opacity-0 ml-0'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative hidden sm:grid sm:grid-cols-5 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full gap-1 overflow-hidden">
        {(
          [
            { id: 'CLASSES', label: 'Classes & Roster', icon: Users },
            { id: 'LESSON_PREP', label: 'Lesson Prep', icon: ClipboardCheck },
            { id: 'HOMEWORK', label: 'Homework', icon: BookOpen },
            { id: 'ATTENDANCE', label: 'Attendance', icon: ShieldCheck },
            { id: 'BADGES', label: 'Badges', icon: Award },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 px-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                active
                  ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs scale-[1.01]'
                  : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Recessed Class Switcher Strip (Beginner Class, Primary Class, Junior Class, Teen Class) — Centered on Mobile/Tablet */}
      <div className="flex flex-wrap items-center justify-center lg:justify-between gap-2">
        <div className="grid grid-cols-2 sm:inline-flex sm:flex-wrap items-center justify-center gap-1.5 p-1.5 bg-velaza-100/90 dark:bg-neutral-800/90 rounded-xl border border-velaza-200/60 dark:border-neutral-700/60 w-full sm:w-auto max-w-full">
          {effectiveClasses.map(cls => {
            const isSelected = cls.id === selectedClass?.id;
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => {
                  setSelectedClassId(cls.id);
                  setSelectedRosterStudentIds([]);
                  setAttendanceSaveStatus('INITIAL');
                  const clsHw = effectiveHomework
                    .filter(h => h.classId === cls.id)
                    .map(h => h.weekOfDate || h.date || h.sundayDate)
                    .filter((d): d is string => Boolean(d))
                    .sort((a, b) => b.localeCompare(a));
                  setHomeworkDateFilter(
                    clsHw[0] ||
                      getCurrentOrUpcomingSundayDate(effectiveAcademicConfig)
                  );
                }}
                className={`inline-flex items-center justify-center text-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                  isSelected
                    ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs ring-1 ring-emerald-500/40 scale-[1.01]'
                    : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                }`}
              >
                <span className="truncate max-w-[150px] text-center">{cls.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Prominent Color-Coded Active Class Indicator Banner (Hidden on CLASSES tab where Right Class Details Card & Mobile Bottom Sheet live) */}
      {selectedClass && activeTab !== 'CLASSES' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 overflow-hidden shadow-xs transition-all duration-300">
          <div
            className={`h-1.5 w-full bg-gradient-to-r ${selectedClassGradeMeta.accent}`}
          />
          <div className="p-4 sm:p-5 flex flex-row items-start justify-between gap-3 text-left">
            <div className="space-y-2 sm:space-y-1.5 min-w-0 flex flex-col items-start w-full">
              <div className="flex flex-wrap items-center justify-start gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black uppercase tracking-wider border ${selectedClassGradeMeta.badgeClass}`}
                >
                  Active Class: {selectedClass.name}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-brand-500/15 text-brand-800 dark:text-brand-300 text-xs font-bold border border-brand-500/30">
                  {selectedClass.ageRange}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 text-xs font-bold tabular-nums">
                  {enrolledStudents.length} Student
                  {enrolledStudents.length === 1 ? '' : 's'}
                </span>
                {(selectedClass.roomName || selectedClass.room) && (
                  <span className="inline-flex items-center gap-1 text-xs text-velaza-500 dark:text-neutral-400">
                    <MapPin className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                    {selectedClass.roomName || selectedClass.room}
                  </span>
                )}
                {selectedClass.scheduleTime && (
                  <span className="inline-flex items-center gap-1 text-xs text-velaza-500 dark:text-neutral-400">
                    <Clock className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                    {selectedClass.scheduleTime}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-start gap-x-4 gap-y-1 text-xs text-velaza-600 dark:text-neutral-300 text-left">
                <span>
                  <strong className="text-velaza-900 dark:text-white">
                    Lead Teacher:
                  </strong>{' '}
                  {selectedClass.leadTeacherName}
                </span>
                {selectedClass.mentorNames.length > 0 && (
                  <span>
                    <strong className="text-velaza-900 dark:text-white">
                      Mentors:
                    </strong>{' '}
                    {selectedClass.mentorNames.join(', ')}
                  </span>
                )}
                {selectedClass.currentCurriculum && (
                  <span>
                    <strong className="text-velaza-900 dark:text-white">
                      Theme:
                    </strong>{' '}
                    {selectedClass.currentCurriculum}
                  </span>
                )}
              </div>
            </div>

            <div className="shrink-0">
              <ActionMenu
                items={[
                  {
                    label: 'Edit Class',
                    icon: Edit3,
                    onClick: () => openEditClassView(selectedClass),
                  },
                  {
                    label: 'Enroll Students',
                    icon: UserPlus,
                    onClick: () => setFullScreenMode('ENROLL_STUDENTS'),
                  },
                  ...(effectiveClasses.length > 1
                    ? [
                        {
                          label: 'Delete Class',
                          icon: Trash2,
                          variant: 'danger' as const,
                          onClick: () => handleDeleteClass(selectedClass.id),
                        },
                      ]
                    : []),
                ]}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: TWO-COLUMN CLASSES & ROSTER (Left: Student Roster | Right: Class Details Card; Mobile: Bottom Sheet) */}
      {activeTab === 'CLASSES' && selectedClass && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search students in this class..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-800/60 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none"
              />
            </div>

            <MobileDetailTriggerButton
              onClick={() => setIsMobileClassDetailsOpen(true)}
              label="Details"
            />

            {/* Enroll Student Button Directly Next to Search Box (Icon on mobile, Icon + Label on Desktop) */}
            <button
              type="button"
              onClick={() => setFullScreenMode('ENROLL_STUDENTS')}
              title={`Enroll Student in ${selectedClass.name}`}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Enroll Student</span>
            </button>

            {selectedRosterStudentIds.length > 0 && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    openCommunicationForStudents(selectedRosterStudentIds)
                  }
                  title="Message Selected Students"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>Message ({selectedRosterStudentIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRosterStudentIds([])}
                  title="Clear Selection"
                  className="w-9 h-9 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 hover:text-rose-600 inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {enrolledStudents.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-velaza-200 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-800/20">
              <GraduationCap className="w-10 h-10 text-emerald-600 mx-auto mb-2 opacity-80" />
              <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                No students enrolled in {selectedClass.name} yet
              </h4>
              <button
                type="button"
                onClick={() => setFullScreenMode('ENROLL_STUDENTS')}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Enroll Students</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {enrolledStudents
                .filter(st => {
                  const q = searchQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    st.name.toLowerCase().includes(q) ||
                    (st.familyName || '').toLowerCase().includes(q)
                  );
                })
                .map(student => {
                  const age = getMemberAge(student.dateOfBirth);
                  const contact = resolveMemberContact(student, activeMembers);
                  const studentBadges = effectiveBadges.filter(
                    b => b.studentId === student.id
                  );
                  const isChecked = selectedRosterStudentIds.includes(
                    student.id
                  );

                  return (
                    <div
                      key={student.id}
                      onClick={() => onOpenMemberProfile?.(student.id)}
                      className="py-3 px-2 rounded-xl hover:bg-velaza-50/70 dark:hover:bg-neutral-800/40 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onClick={e => e.stopPropagation()}
                          onChange={() =>
                            setSelectedRosterStudentIds(prev =>
                              prev.includes(student.id)
                                ? prev.filter(id => id !== student.id)
                                : [...prev, student.id]
                            )
                          }
                          className="w-4 h-4 rounded border-velaza-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                        />
                        <div
                          className={`w-9 h-9 rounded-full border font-bold text-xs flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                            student.name
                          )}`}
                        >
                          {getMemberInitials(student.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-nowrap">
                            <span className="text-sm font-bold text-velaza-900 dark:text-white hover:underline truncate">
                              {student.name}
                            </span>
                            {age !== null && (
                              <span className="px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 text-[10px] font-bold shrink-0">
                                Age {age}
                              </span>
                            )}
                            {student.familyName && (
                              <span className="text-xs text-velaza-500 dark:text-neutral-400 truncate hidden sm:inline">
                                • {student.familyName} Family
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className="shrink-0"
                        onClick={e => e.stopPropagation()}
                      >
                        <ActionMenu
                          items={[
                            ...(onOpenMemberProfile
                              ? [
                                  {
                                    label: 'Open Student Profile',
                                    icon: Users,
                                    onClick: () =>
                                      onOpenMemberProfile(student.id),
                                  },
                                ]
                              : []),
                            {
                              label: 'Send Message',
                              icon: Send,
                              onClick: () =>
                                openCommunicationForStudents([student.id]),
                            },
                            {
                              label: 'WhatsApp Message',
                              icon: MessageCircle,
                              onClick: () =>
                                openCommunicationForStudents(
                                  [student.id],
                                  undefined,
                                  undefined,
                                  'WHATSAPP'
                                ),
                            },
                            ...(contact.phone
                              ? [
                                  {
                                    label: `Call ${
                                      contact.viaParentPhone
                                        ? contact.parentName || 'Parent'
                                        : student.name
                                    }`,
                                    icon: Phone,
                                    onClick: () => {
                                      window.location.href = `tel:${formatPhoneWithDialCode(
                                        contact.phone
                                      )}`;
                                    },
                                  },
                                  {
                                    label: 'Send SMS',
                                    icon: MessageSquare,
                                    onClick: () => {
                                      window.location.href = `sms:${formatPhoneWithDialCode(
                                        contact.phone
                                      )}`;
                                    },
                                  },
                                ]
                              : []),
                            {
                              label: 'Award Badge',
                              icon: Award,
                              onClick: () => {
                                setBadgeStudentId(student.id);
                                setFullScreenMode('AWARD_BADGE');
                              },
                            },
                            {
                              label: 'Remove from Class',
                              icon: Trash2,
                              variant: 'danger' as const,
                              onClick: () =>
                                setConfirmRemoveStudentId(student.id),
                            },
                          ]}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Right Column: Class Details Card (Desktop) */}
        <aside className="hidden lg:block lg:col-span-4 space-y-4">
          <div className="cfb-hover-card bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 overflow-hidden">
            <div className={`h-1.5 w-full bg-gradient-to-r ${selectedClassGradeMeta.accent}`} />
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-velaza-100 dark:border-neutral-800">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Class Details
                </h3>
                <ActionMenu
                  items={[
                    {
                      label: 'Edit Class',
                      icon: Edit3,
                      onClick: () => openEditClassView(selectedClass),
                    },
                    {
                      label: 'Enroll Students',
                      icon: UserPlus,
                      onClick: () => setFullScreenMode('ENROLL_STUDENTS'),
                    },
                    ...(effectiveClasses.length > 1
                      ? [
                          {
                            label: 'Delete Class',
                            icon: Trash2,
                            variant: 'danger' as const,
                            onClick: () => handleDeleteClass(selectedClass.id),
                          },
                        ]
                      : []),
                  ]}
                />
              </div>

              <dl className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Class</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white text-right">{selectedClass.name}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Age Range</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white text-right">{selectedClass.ageRange}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Students</dt>
                  <dd className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{enrolledStudents.length}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Lead Teacher</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white text-right">{selectedClass.leadTeacherName}</dd>
                </div>
                {selectedClass.mentorNames.length > 0 && (
                  <div className="py-2 flex items-center justify-between gap-3">
                    <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Mentors</dt>
                    <dd className="font-semibold text-velaza-800 dark:text-neutral-200 text-right">{selectedClass.mentorNames.join(', ')}</dd>
                  </div>
                )}
                {(selectedClass.roomName || selectedClass.room) && (
                  <div className="py-2 flex items-center justify-between gap-3">
                    <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Classroom</dt>
                    <dd className="font-semibold text-velaza-800 dark:text-neutral-200 text-right">{selectedClass.roomName || selectedClass.room}</dd>
                  </div>
                )}
                {selectedClass.scheduleTime && (
                  <div className="py-2 flex items-center justify-between gap-3">
                    <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Schedule</dt>
                    <dd className="font-semibold text-velaza-800 dark:text-neutral-200 text-right tabular-nums">{selectedClass.scheduleTime}</dd>
                  </div>
                )}
                {selectedClass.currentCurriculum && (
                  <div className="py-2 flex items-center justify-between gap-3">
                    <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Theme</dt>
                    <dd className="font-semibold text-velaza-800 dark:text-neutral-200 text-right">{selectedClass.currentCurriculum}</dd>
                  </div>
                )}
              </dl>

              <button
                type="button"
                onClick={() => openEditClassView(selectedClass)}
                className="w-full h-9 rounded-xl bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Edit Class Info</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Slide-Up Bottom Sheet for Class Details */}
        <MobileDetailBottomSheet
          isOpen={isMobileClassDetailsOpen}
          onClose={() => setIsMobileClassDetailsOpen(false)}
          title={selectedClass.name}
          subtitle={`${selectedClass.ageRange} · ${enrolledStudents.length} student${enrolledStudents.length === 1 ? '' : 's'}`}
          icon={<GraduationCap className="w-4 h-4" />}
        >
          <div className="space-y-4">
            <dl className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Lead Teacher</dt>
                <dd className="font-bold text-velaza-900 dark:text-white">{selectedClass.leadTeacherName}</dd>
              </div>
              {selectedClass.mentorNames.length > 0 && (
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Mentors</dt>
                  <dd className="font-semibold text-velaza-800 dark:text-neutral-200 text-right">{selectedClass.mentorNames.join(', ')}</dd>
                </div>
              )}
              {(selectedClass.roomName || selectedClass.room) && (
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Classroom</dt>
                  <dd className="font-semibold text-velaza-800 dark:text-neutral-200">{selectedClass.roomName || selectedClass.room}</dd>
                </div>
              )}
              {selectedClass.scheduleTime && (
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Schedule</dt>
                  <dd className="font-semibold text-velaza-800 dark:text-neutral-200 tabular-nums">{selectedClass.scheduleTime}</dd>
                </div>
              )}
              {selectedClass.currentCurriculum && (
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Theme</dt>
                  <dd className="font-semibold text-velaza-800 dark:text-neutral-200 text-right">{selectedClass.currentCurriculum}</dd>
                </div>
              )}
            </dl>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsMobileClassDetailsOpen(false);
                  openEditClassView(selectedClass);
                }}
                className="h-10 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Class</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileClassDetailsOpen(false);
                  setFullScreenMode('ENROLL_STUDENTS');
                }}
                className="h-10 rounded-xl border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                <span>Enroll</span>
              </button>
            </div>
          </div>
        </MobileDetailBottomSheet>
        </div>
      )}

      {/* TAB 3: HOMEWORK (Term-Filtered Sunday Schedule, Mobile Dropdown, Separate Right-Side Student Completion Check Card with Update Button) */}
      {activeTab === 'HOMEWORK' && selectedClass && (
        <div className="space-y-4">
          {/* Homework Sunday Date & Term/Week History Bar (Mobile Dropdown Right Next to Date, Desktop Tag Strip) */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-3.5 sm:p-4 shadow-xs space-y-3">
            {(() => {
              const activeTermForFilter =
                homeworkDateFilter !== 'ALL'
                  ? resolveAcademicTermFromDate(
                      homeworkDateFilter,
                      effectiveAcademicConfig.terms
                    )
                  : resolveAcademicTermFromDate(
                      new Date().toISOString().slice(0, 10),
                      effectiveAcademicConfig.terms
                    );
              const termFilteredDates = activeTermForFilter
                ? homeworkHistoryDates.filter(d => {
                    const t = resolveAcademicTermFromDate(
                      d,
                      effectiveAcademicConfig.terms
                    );
                    return !t || t.id === activeTermForFilter.id;
                  })
                : homeworkHistoryDates;
              const displayDates =
                termFilteredDates.length > 0
                  ? termFilteredDates
                  : homeworkHistoryDates;

              return (
                <>
                  <div className="flex items-end justify-between gap-2 flex-nowrap">
                    <div className="flex items-end gap-1.5 sm:gap-2.5 min-w-0 flex-1">
                      <div className="w-32 sm:w-52 shrink-0">
                        <CustomDatePicker
                          label="Sunday School Date"
                          value={
                            homeworkDateFilter === 'ALL'
                              ? homeworkHistoryDates[0] ||
                                getCurrentOrUpcomingSundayDate(
                                  effectiveAcademicConfig
                                )
                              : homeworkDateFilter
                          }
                          onChange={d => setHomeworkDateFilter(d)}
                        />
                      </div>

                      {/* Mobile Schedule Dropdown Right Next to Sunday School Date */}
                      <div className="sm:hidden flex-1 min-w-0">
                        <CustomSelect
                          label="Schedule"
                          value={homeworkDateFilter}
                          onChange={val => setHomeworkDateFilter(val)}
                          options={[
                            ...displayDates.map(d => ({
                              value: d,
                              label: formatTermWeekLabel(
                                d,
                                effectiveAcademicConfig
                              ),
                            })),
                            {
                              value: 'ALL',
                              label: `All Sundays (${classHomeworkList.length})`,
                            },
                          ]}
                        />
                      </div>

                      {/* Desktop Active Week Pill */}
                      {homeworkDateFilter !== 'ALL' && (
                        <span className="hidden sm:inline-flex h-9 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold items-center gap-1 truncate min-w-0">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">
                            {formatTermWeekLabel(
                              homeworkDateFilter,
                              effectiveAcademicConfig
                            )}
                          </span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-end gap-2 shrink-0">
                      <div className="w-36 sm:w-44">
                        <CustomSelect
                          label="Period"
                          value={homeworkPeriodFilter}
                          onChange={val => {
                            const next = val as 'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'RECENT' | 'RECORDED_SUNDAYS';
                            setHomeworkPeriodFilter(next);
                            if (next !== 'ALL') setHomeworkDateFilter('ALL');
                          }}
                          options={[
                            { value: 'ALL', label: 'All Periods' },
                            { value: 'THIS_MONTH', label: 'This Month' },
                            { value: 'LAST_MONTH', label: 'Last Month' },
                            { value: 'RECENT', label: 'Recent (30 Days)' },
                            { value: 'RECORDED_SUNDAYS', label: 'Recorded Sundays' },
                          ]}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={openCreateHomework}
                        className="h-9 inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-[11px] sm:text-xs font-bold shadow-xs cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        <span className="hidden sm:inline">Add Homework</span>
                        <span className="sm:hidden">Add</span>
                      </button>
                    </div>
                  </div>

                  {/* Desktop Term-Filtered Sunday Schedule Pills */}
                  <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto pb-1">
                    <span className="text-[11px] font-bold text-velaza-500 dark:text-neutral-400 shrink-0 mr-1">
                      {activeTermForFilter
                        ? `${activeTermForFilter.name} Schedule:`
                        : 'Sunday Schedule:'}
                    </span>
                    {displayDates.map(d => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setHomeworkDateFilter(d)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                          homeworkDateFilter === d
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100'
                        }`}
                      >
                        {formatTermWeekLabel(d, effectiveAcademicConfig)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setHomeworkDateFilter('ALL')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                        homeworkDateFilter === 'ALL'
                          ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                          : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100'
                      }`}
                    >
                      All Sundays ({classHomeworkList.length})
                    </button>
                  </div>
                </>
              );
            })()}
          </div>

          {filteredClassHomeworkList.filter(hw =>
            matchesPeriodFilter(hw.weekOfDate || hw.date || hw.sundayDate, homeworkPeriodFilter)
          ).length === 0 ? (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-8 text-center">
              <BookOpen className="w-10 h-10 text-emerald-600 mx-auto mb-2 opacity-80" />
              <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                {homeworkDateFilter === 'ALL'
                  ? 'No homework assigned for this period'
                  : `No homework recorded for ${formatTermWeekLabel(homeworkDateFilter, effectiveAcademicConfig)}`}
              </h4>
              <div className="mt-3 flex items-center justify-center gap-2">
                {(homeworkDateFilter !== 'ALL' || homeworkPeriodFilter !== 'ALL') &&
                  classHomeworkList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setHomeworkPeriodFilter('ALL');
                        setHomeworkDateFilter(
                          homeworkHistoryDates[0] || 'ALL'
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-200 cursor-pointer"
                    >
                      View Latest Sunday (
                      {homeworkHistoryDates[0]
                        ? formatTermWeekLabel(
                            homeworkHistoryDates[0],
                            effectiveAcademicConfig
                          )
                        : 'All'}
                      )
                    </button>
                  )}
                <button
                  type="button"
                  onClick={openCreateHomework}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Homework</span>
                </button>
              </div>
            </div>
          ) : (
            filteredClassHomeworkList
              .filter(hw =>
                matchesPeriodFilter(hw.weekOfDate || hw.date || hw.sundayDate, homeworkPeriodFilter)
              )
              .map(hw => {
              const hwDate = hw.weekOfDate || hw.date || '';
              const termWeekBadge = formatTermWeekLabel(
                hwDate,
                effectiveAcademicConfig
              );
              const activityText = hw.homeworkAssignment || hw.homeworkTask;
              const primaryHeaderRef = localizeScriptureRef(
                hw.memoryVerseRef,
                hw.bibleLanguage,
                hw.memoryVerseText
              );
              const secondaryHeaderRef = localizeScriptureRef(
                hw.memoryVerseRef,
                hw.secondaryBibleLanguage || 'EN',
                hw.secondaryMemoryVerseText
              );

              const draftCheck = hwCheckDrafts[hw.id];
              const effectiveCompletedIds =
                draftCheck?.completedStudentIds ??
                (hw.completedStudentIds || []);
              const effectiveVerseIds =
                draftCheck?.memorizedVerseStudentIds ??
                (hw.memorizedVerseStudentIds || []);

              const completedCount = enrolledStudents.filter(
                st =>
                  effectiveCompletedIds.includes(st.id) ||
                  effectiveVerseIds.includes(st.id)
              ).length;

              return (
                <div
                  key={hw.id}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
                >
                  {/* SEPARATE LEFT CARD: Homework Lesson Details, Activities, Verses & Attachments */}
                  <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3.5 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-[11px] font-bold">
                            {termWeekBadge}
                          </span>
                          {hw.memoryVerseRef && (
                            <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-bold">
                              {localizeScriptureRef(hw.memoryVerseRef, 'EN')}
                            </span>
                          )}
                        </div>
                        <h4 className="text-base sm:text-lg font-black text-velaza-900 dark:text-white">
                          {hw.lessonTitle}
                        </h4>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleShareHomework(hw, 'WHATSAPP')}
                          title="Share Homework with Attachments via Communication Hub"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">
                            Share Homework
                          </span>
                          <span className="sm:hidden">Share</span>
                        </button>
                        <ActionMenu
                          items={[
                            {
                              label: 'Share via WhatsApp',
                              icon: MessageCircle,
                              onClick: () =>
                                handleShareHomework(hw, 'WHATSAPP'),
                            },
                            {
                              label: 'Share as SMS',
                              icon: MessageSquare,
                              onClick: () => handleShareHomework(hw, 'SMS'),
                            },
                            {
                              label: 'Share via Email',
                              icon: Mail,
                              onClick: () => handleShareHomework(hw, 'EMAIL'),
                            },
                            {
                              label: 'Edit Homework',
                              icon: Edit3,
                              onClick: () => openEditHomework(hw),
                            },
                            {
                              label: 'Delete Homework',
                              icon: Trash2,
                              variant: 'danger' as const,
                              onClick: () =>
                                setConfirmDeleteHomeworkId(hw.id),
                            },
                          ]}
                        />
                      </div>
                    </div>

                    {/* Homework Activities */}
                    {activityText && (
                      <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/50 border border-velaza-200/70 dark:border-neutral-800">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                          Homework Activities
                        </div>
                        <p className="text-xs sm:text-sm text-velaza-800 dark:text-neutral-200 whitespace-pre-line">
                          {activityText}
                        </p>
                      </div>
                    )}

                    {/* Collapsible Bible Memory Verse Card — Collapsed by Default (Book + Chapter:Verse Header), Stacked Primary & Secondary Containers */}
                    {(hw.memoryVerseRef || (hw.memoryVerseEntries && hw.memoryVerseEntries.length > 0)) && (() => {
                      const entriesList =
                        hw.memoryVerseEntries && hw.memoryVerseEntries.length > 0
                          ? hw.memoryVerseEntries
                          : (hw.memoryVerseRef || '')
                              .split(';')
                              .map(s => s.trim())
                              .filter(Boolean)
                              .map(r => ({
                                ref: r,
                                text:
                                  (hw.memoryVerseRef || '').includes(';')
                                    ? parseSingleRefToTextForLang(r, (hw.bibleLanguage as BibleLangKey) || bibleLanguage)
                                    : hw.memoryVerseText || parseSingleRefToTextForLang(r, (hw.bibleLanguage as BibleLangKey) || bibleLanguage),
                                secondaryText:
                                  (hw.memoryVerseRef || '').includes(';')
                                    ? parseSingleRefToTextForLang(r, (hw.secondaryBibleLanguage as BibleLangKey) || secondaryBibleLangKey)
                                    : hw.secondaryMemoryVerseText,
                              }));
                      const isExpanded = Boolean(expandedVerseCardIds[`hw-${hw.id}`]);
                      const summaryRefs = entriesList
                        .map(e => localizeScriptureRef(e.ref, 'EN'))
                        .join(' ; ');

                      return (
                        <div className="rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-800/40 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => toggleVerseCardExpanded(`hw-${hw.id}`)}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-velaza-100/60 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                              <span className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                                Memory Verse: {summaryRefs}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-slate-200 shrink-0">
                              <span>{isExpanded ? 'Hide Verse' : 'Show Verse'}</span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="p-3.5 pt-2 space-y-3 border-t border-velaza-200/70 dark:border-neutral-800">
                              {entriesList.map((entry, idx) => {
                                const entryPriText =
                                  entry.text ||
                                  parseSingleRefToTextForLang(
                                    entry.ref,
                                    (hw.bibleLanguage as BibleLangKey) || bibleLanguage
                                  );
                                const entrySecText =
                                  entry.secondaryText ||
                                  (hw.secondaryMemoryVerseText
                                    ? parseSingleRefToTextForLang(
                                        entry.ref,
                                        (hw.secondaryBibleLanguage as BibleLangKey) ||
                                          secondaryBibleLangKey
                                      )
                                    : '');
                                const entryPriHeader = localizeScriptureRef(
                                  entry.ref,
                                  hw.bibleLanguage,
                                  entryPriText
                                );
                                const entrySecHeader = localizeScriptureRef(
                                  entry.ref,
                                  hw.secondaryBibleLanguage || 'EN',
                                  entrySecText
                                );
                                return (
                                  <div
                                    key={`${entry.ref}-${idx}`}
                                    className="space-y-2"
                                  >
                                    {/* Primary Language Container */}
                                    {entryPriText && (
                                      <blockquote className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border-l-4 border-emerald-500 border border-velaza-200/70 dark:border-neutral-800 space-y-1.5">
                                        <div className="font-bold text-velaza-900 dark:text-white text-xs sm:text-sm">
                                          {entryPriHeader}
                                        </div>
                                        <p className="whitespace-pre-line text-velaza-800 dark:text-neutral-200 text-xs sm:text-sm leading-relaxed">
                                          {entryPriText}
                                        </p>
                                      </blockquote>
                                    )}
                                    {/* Stacked Secondary Language Container Directly Below Primary */}
                                    {entrySecText && (
                                      <blockquote className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border-l-4 border-teal-500 border border-emerald-200/70 dark:border-emerald-800/60 space-y-1.5">
                                        <div className="font-bold text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm">
                                          {entrySecHeader}
                                        </div>
                                        <p className="whitespace-pre-line text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm leading-relaxed">
                                          {entrySecText}
                                        </p>
                                      </blockquote>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Attached Photos & PDFs */}
                    {hw.attachments && hw.attachments.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <div className="text-[11px] font-bold text-velaza-600 dark:text-neutral-400 flex items-center gap-1.5">
                          <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                          <span>
                            Attached Worksheets &amp; Photos (
                            {hw.attachments.length})
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {hw.attachments
                            .filter(
                              att =>
                                att.mimeType?.startsWith('image/') ||
                                att.dataUrl?.startsWith('data:image/') ||
                                /\.(png|jpe?g|gif|webp)$/i.test(
                                  att.name || ''
                                )
                            )
                            .map(att => (
                              <button
                                key={att.id}
                                type="button"
                                onClick={() => setPreviewAttachment(att)}
                                className="block text-left rounded-xl overflow-hidden border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:border-emerald-500 transition-colors cursor-pointer"
                              >
                                <img
                                  src={att.dataUrl}
                                  alt={att.name}
                                  className="w-full max-h-48 object-cover"
                                />
                                <div className="px-3 py-1.5 text-[11px] font-bold text-velaza-700 dark:text-neutral-300 truncate flex items-center justify-between gap-1.5">
                                  <span className="inline-flex items-center gap-1.5 truncate">
                                    <Eye className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    <span className="truncate">{att.name}</span>
                                  </span>
                                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 shrink-0">
                                    Preview
                                  </span>
                                </div>
                              </button>
                            ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {hw.attachments
                            .filter(
                              att =>
                                !(
                                  att.mimeType?.startsWith('image/') ||
                                  att.dataUrl?.startsWith('data:image/') ||
                                  /\.(png|jpe?g|gif|webp)$/i.test(
                                    att.name || ''
                                  )
                                )
                            )
                            .map(att => (
                              <button
                                key={att.id}
                                type="button"
                                onClick={() => setPreviewAttachment(att)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{att.name}</span>
                              </button>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* SEPARATE RIGHT-SIDE CARD: Student Completion Check with Explicit Update Button */}
                  <div className="lg:col-span-5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h5 className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white">
                          Student Completion Check
                        </h5>
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-[11px] font-mono font-bold shrink-0">
                          {completedCount}/{enrolledStudents.length}
                        </span>
                      </div>

                      {enrolledStudents.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleSaveHomeworkCompletion(hw)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white text-xs font-bold shadow-2xs transition-all cursor-pointer shrink-0 ${
                            draftCheck?.dirty
                              ? 'bg-rose-600 hover:bg-rose-700 animate-pulse'
                              : draftCheck?.saved
                                ? 'bg-emerald-600 hover:bg-emerald-700'
                                : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {draftCheck?.dirty
                              ? 'Update'
                              : draftCheck?.saved
                                ? 'Updated'
                                : 'Update'}
                          </span>
                        </button>
                      )}
                    </div>

                    {enrolledStudents.length === 0 ? (
                      <div className="py-6 text-center text-xs text-velaza-500">
                        Enroll students in {selectedClass.name} to check off
                        their weekly homework and memory verse.
                      </div>
                    ) : (
                      <div className="divide-y divide-velaza-200/70 dark:divide-neutral-800 max-h-80 overflow-y-auto pr-1">
                        {enrolledStudents.map(st => {
                          const didHw = effectiveCompletedIds.includes(st.id);
                          const didVerse = effectiveVerseIds.includes(st.id);
                          return (
                            <div
                              key={st.id}
                              className="py-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div
                                  className={`w-7 h-7 rounded-full border font-bold text-[10px] flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                                    st.name
                                  )}`}
                                >
                                  {getMemberInitials(st.name)}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onOpenMemberProfile?.(st.id)}
                                  className="text-xs font-bold text-velaza-900 dark:text-white hover:underline truncate cursor-pointer"
                                >
                                  {st.name}
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleHomeworkCompletion(
                                      hw,
                                      st.id,
                                      'completedStudentIds'
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                                    didHw
                                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                      : 'bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-400 border-velaza-200 dark:border-neutral-700 hover:border-emerald-500'
                                  }`}
                                >
                                  {didHw && <Check className="w-3 h-3" />}
                                  <span>Homework</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleHomeworkCompletion(
                                      hw,
                                      st.id,
                                      'memorizedVerseStudentIds'
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                                    didVerse
                                      ? 'bg-amber-500 text-white border-amber-500 shadow-2xs'
                                      : 'bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-400 border-velaza-200 dark:border-neutral-700 hover:border-amber-500'
                                  }`}
                                >
                                  {didVerse && <Star className="w-3 h-3" />}
                                  <span>Verse</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: LESSON PREP & PRINCIPAL APPROVAL (Before Homework, Default Signed-in User, Member Dropdown, Compact Verse Ref, Make into Homework) */}
      {activeTab === 'LESSON_PREP' && selectedClass && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-600" />
              <span>
                Lesson Plan, Teaching Aid &amp; Model Homework Prep
              </span>
            </h3>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-40">
                <CustomSelect
                  value={lessonPrepPeriodFilter}
                  onChange={val =>
                    setLessonPrepPeriodFilter(
                      val as 'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'RECENT' | 'RECORDED_SUNDAYS'
                    )
                  }
                  options={[
                    { value: 'ALL', label: 'All Periods' },
                    { value: 'THIS_MONTH', label: 'This Month' },
                    { value: 'LAST_MONTH', label: 'Last Month' },
                    { value: 'RECENT', label: 'Recent (30 Days)' },
                    { value: 'RECORDED_SUNDAYS', label: 'Recorded Sundays' },
                  ]}
                />
              </div>
              <button
                type="button"
                onClick={openCreateLessonPrep}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Submit Lesson / Model Prep</span>
              </button>
            </div>
          </div>

          {/* Modal / Drawer for Creating or Editing Lesson Prep */}
          {isLessonPrepModalOpen && (
            <form
              onSubmit={handleSaveLessonPrep}
              className="bg-white dark:bg-neutral-900 rounded-2xl border-2 border-emerald-500/40 p-5 shadow-md space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white">
                  {editingLessonPrepId
                    ? 'Edit Lesson / Model Homework Prep'
                    : `New Sunday Prep (${selectedClass.name})`}
                </h4>
                <button
                  type="button"
                  onClick={() => setIsLessonPrepModalOpen(false)}
                  className="p-1.5 rounded-lg text-velaza-500 hover:bg-velaza-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <CustomDatePicker
                  label="Upcoming Sunday Date *"
                  value={prepSundayDateDraft}
                  onChange={setPrepSundayDateDraft}
                />

                {/* Prep Category Dropdown with + Add New Category & 3-Dot Edit/Delete */}
                <div className="relative">
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                    Prep Category *
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsPrepCategoryDropdownOpen(prev => !prev)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="truncate">
                      {effectivePrepCategories.find(c => c.id === prepTypeDraft)?.label ||
                        prepTypeDraft}
                    </span>
                    <ChevronDown className="w-4 h-4 text-velaza-400 shrink-0" />
                  </button>

                  {isPrepCategoryDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 p-2 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-50 space-y-1.5">
                      <div className="max-h-52 overflow-y-auto space-y-1">
                        {effectivePrepCategories.map(cat => {
                          const isSelected = prepTypeDraft === cat.id;
                          const isMenuOpen = openPrepCatMenuId === cat.id;
                          return (
                            <div
                              key={cat.id}
                              className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl text-xs ${
                                isSelected
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-bold'
                                  : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setPrepTypeDraft(cat.id);
                                  const autoRole =
                                    cat.defaultRole ||
                                    (cat.id === 'MODEL_HOMEWORK'
                                      ? 'VOLUNTEER'
                                      : cat.id === 'TEACHING_AID'
                                      ? 'MENTOR'
                                      : 'TEACHER');
                                  setPrepAssignedRoleDraft(autoRole);
                                  setPrepAssignedNameDraft(
                                    getDefaultPreparedByForRole(autoRole)
                                  );
                                  setIsPrepCategoryDropdownOpen(false);
                                }}
                                className="flex-1 text-left truncate py-0.5 cursor-pointer"
                              >
                                {cat.label}
                              </button>

                              <div className="relative shrink-0">
                                <button
                                  type="button"
                                  onClick={e => {
                                    e.stopPropagation();
                                    setOpenPrepCatMenuId(
                                      isMenuOpen ? null : cat.id
                                    );
                                  }}
                                  className="p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-700 cursor-pointer"
                                  title="Category options"
                                >
                                  <MoreVertical className="w-3.5 h-3.5" />
                                </button>
                                {isMenuOpen && (
                                  <div className="absolute right-0 top-full mt-1 w-28 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 shadow-lg py-1 z-50">
                                    <button
                                      type="button"
                                      onClick={e => {
                                        e.stopPropagation();
                                        setEditingPrepCategoryId(cat.id);
                                        setNewPrepCategoryLabel(cat.label);
                                        setIsAddingPrepCategory(true);
                                        setOpenPrepCatMenuId(null);
                                      }}
                                      className="w-full px-3 py-1.5 text-left text-[11px] font-semibold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-700 flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      Edit
                                    </button>
                                    {effectivePrepCategories.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={e => {
                                          e.stopPropagation();
                                          const nextCats =
                                            effectivePrepCategories.filter(
                                              c => c.id !== cat.id
                                            );
                                          onSaveSundaySchoolData({
                                            sundaySchoolClasses: effectiveClasses,
                                            sundaySchoolHomework: effectiveHomework,
                                            sundaySchoolAttendance: effectiveAttendance,
                                            sundaySchoolBadges: effectiveBadges,
                                            sundaySchoolAcademicConfig:
                                              effectiveAcademicConfig,
                                            sundaySchoolCustomBadgeTypes:
                                              effectiveCustomBadgeTypes,
                                            sundaySchoolExamRecords:
                                              effectiveExamRecords,
                                            sundaySchoolArchivedYears:
                                              effectiveArchivedYears,
                                            sundaySchoolLessonPreps:
                                              effectiveLessonPreps,
                                            sundaySchoolPrepCategories: nextCats,
                                          });
                                          if (prepTypeDraft === cat.id && nextCats[0]) {
                                            setPrepTypeDraft(nextCats[0].id);
                                          }
                                          setOpenPrepCatMenuId(null);
                                        }}
                                        className="w-full px-3 py-1.5 text-left text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1.5 cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {isAddingPrepCategory ? (
                        <div className="pt-1.5 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
                          <input
                            type="text"
                            value={newPrepCategoryLabel}
                            onChange={e => setNewPrepCategoryLabel(e.target.value)}
                            placeholder="Category name..."
                            className="w-full px-2.5 py-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingPrepCategory(false);
                                setEditingPrepCategoryId(null);
                                setNewPrepCategoryLabel('');
                              }}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-velaza-500 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = newPrepCategoryLabel.trim();
                                if (!trimmed) return;
                                let nextCats = [...effectivePrepCategories];
                                if (editingPrepCategoryId) {
                                  nextCats = nextCats.map(c =>
                                    c.id === editingPrepCategoryId
                                      ? { ...c, label: trimmed }
                                      : c
                                  );
                                } else {
                                  const newId = `CUSTOM_${Date.now()}`;
                                  nextCats.push({
                                    id: newId,
                                    label: trimmed,
                                    defaultRole: 'TEACHER',
                                  });
                                  setPrepTypeDraft(newId);
                                }
                                onSaveSundaySchoolData({
                                  sundaySchoolClasses: effectiveClasses,
                                  sundaySchoolHomework: effectiveHomework,
                                  sundaySchoolAttendance: effectiveAttendance,
                                  sundaySchoolBadges: effectiveBadges,
                                  sundaySchoolAcademicConfig: effectiveAcademicConfig,
                                  sundaySchoolCustomBadgeTypes: effectiveCustomBadgeTypes,
                                  sundaySchoolExamRecords: effectiveExamRecords,
                                  sundaySchoolArchivedYears: effectiveArchivedYears,
                                  sundaySchoolLessonPreps: effectiveLessonPreps,
                                  sundaySchoolPrepCategories: nextCats,
                                });
                                setIsAddingPrepCategory(false);
                                setEditingPrepCategoryId(null);
                                setNewPrepCategoryLabel('');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPrepCategoryId(null);
                            setNewPrepCategoryLabel('');
                            setIsAddingPrepCategory(true);
                          }}
                          className="w-full pt-1.5 border-t border-velaza-100 dark:border-neutral-800 px-2.5 py-1.5 text-left text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+ Add New Category</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                    Assigned Role
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-velaza-100 dark:bg-neutral-800">
                    {(
                      [
                        { value: 'TEACHER', label: 'Teacher' },
                        { value: 'MENTOR', label: 'Literature' },
                        { value: 'VOLUNTEER', label: 'Volunteer' },
                      ] as const
                    ).map(rOpt => {
                      const isSel = prepAssignedRoleDraft === rOpt.value;
                      return (
                        <button
                          key={rOpt.value}
                          type="button"
                          onClick={() => {
                            setPrepAssignedRoleDraft(rOpt.value);
                            setPrepAssignedNameDraft(getDefaultPreparedByForRole(rOpt.value));
                          }}
                          className={`py-2 px-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap truncate transition-all cursor-pointer ${
                            isSel
                              ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                              : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                          }`}
                        >
                          {rOpt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                    Lesson or Craft Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={prepTitleDraft}
                    onChange={e => setPrepTitleDraft(e.target.value)}
                    placeholder="e.g. Noah’s Ark Folding Craft & Lesson Plan"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white"
                  />
                </div>
                <CustomSelect
                  label="Prepared By"
                  value={prepAssignedNameDraft || currentUserName}
                  onChange={val => setPrepAssignedNameDraft(val)}
                  options={Array.from(
                    new Set([
                      selectedClass.leadTeacherName,
                      ...(selectedClass.mentorNames || []),
                      currentUserName,
                      ...activeMembers.map(m => m.name),
                    ].filter(Boolean))
                  ).map(name => ({
                    value: name,
                    label:
                      name === selectedClass.leadTeacherName
                        ? `${name} (Lead Teacher)`
                        : (selectedClass.mentorNames || []).includes(name)
                        ? `${name} (Mentor)`
                        : name,
                  }))}
                />
              </div>

              {/* Memory Verse Selector (Multi-Verse + Single-Tap Toggle & Double-Tap/Hold Drag Range) */}
              <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/50 border border-velaza-200/80 dark:border-neutral-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-velaza-700 dark:text-neutral-300">
                      Memory Verse
                    </span>
                    {prepVerseBookDraft && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold">
                        {`${prepVerseBookDraft} ${prepVerseChapterDraft}:${formatVerseNumbersList(prepSelectedVerses)}`}
                      </span>
                    )}
                  </div>
                  {prepVerseBookDraft && (
                    <button
                      type="button"
                      onClick={handleAddPrepVerseEntry}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Verse</span>
                    </button>
                  )}
                </div>

                {prepMemoryVerseEntriesDraft.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {prepMemoryVerseEntriesDraft.map((entry, idx) => (
                      <span
                        key={`${entry.ref}-${idx}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-300"
                      >
                        <span>{entry.ref}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPrepMemoryVerseEntriesDraft(prev =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-rose-500 hover:text-rose-700 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <CustomSelect
                    label="Book"
                    value={prepVerseBookDraft}
                    onChange={val => {
                      setPrepVerseBookDraft(val);
                      setPrepVerseChapterDraft(1);
                      setPrepVerseStartDraft(1);
                      setPrepVerseEndDraft(1);
                      setPrepSelectedVerses([1]);
                    }}
                    options={[
                      { value: '', label: 'None / Optional' },
                      ...PROTESTANT_66_BIBLE_BOOKS.map(b => ({
                        value: b.name,
                        label: b.name,
                      })),
                    ]}
                  />

                  {/* Chapter Number Grid Popover */}
                  <div ref={prepChapterDropdownRef} className="relative">
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                      Chapter
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPrepChapterGridOpen(prev => !prev);
                        setIsPrepVerseGridOpen(false);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span>Chapter {prepVerseChapterDraft}</span>
                      <ChevronDown className="w-4 h-4 text-velaza-400 shrink-0" />
                    </button>
                    {isPrepChapterGridOpen && (
                      <div className="absolute left-0 right-0 sm:w-72 top-full mt-1.5 p-2.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-50">
                        <div className="text-[11px] font-bold text-velaza-500 dark:text-neutral-400 mb-2">
                          {prepVerseBookDraft || 'Bible'} — Choose Chapter
                        </div>
                        <div className="grid grid-cols-6 gap-1.5 max-h-48 overflow-y-auto pr-1">
                          {Array.from(
                            {
                              length:
                                PROTESTANT_66_BIBLE_BOOKS.find(
                                  b => b.name === prepVerseBookDraft
                                )?.chapters || 50,
                            },
                            (_, i) => i + 1
                          ).map(chNum => {
                            const isSelected = prepVerseChapterDraft === chNum;
                            return (
                              <button
                                key={chNum}
                                type="button"
                                onClick={() => {
                                  setPrepVerseChapterDraft(chNum);
                                  setPrepVerseStartDraft(1);
                                  setPrepVerseEndDraft(1);
                                  setPrepSelectedVerses([1]);
                                  setIsPrepChapterGridOpen(false);
                                }}
                                className={`h-8 rounded-lg text-xs font-mono font-bold flex items-center justify-center transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                    : 'bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 hover:border-emerald-500'
                                }`}
                              >
                                {chNum}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Unified Verse Number Grid Popover (Single-Tap Toggle + Double-Tap/Hold Drag Range) */}
                  <div ref={prepVerseDropdownRef} className="relative">
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                      Verse (Tap or Drag Range)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPrepVerseGridOpen(prev => !prev);
                        setIsPrepChapterGridOpen(false);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span>
                        {prepSelectedVerses.length > 1
                          ? `Verses ${formatVerseNumbersList(prepSelectedVerses)}`
                          : `Verse ${prepSelectedVerses[0] || 1}`}
                      </span>
                      <ChevronDown className="w-4 h-4 text-velaza-400 shrink-0" />
                    </button>
                    {isPrepVerseGridOpen && (
                      <div
                        onPointerUp={() => setPrepVerseDragAnchor(null)}
                        onPointerLeave={() => setPrepVerseDragAnchor(null)}
                        className="absolute right-0 left-0 sm:left-auto sm:w-80 h-60 top-full mt-1.5 p-2.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-50 flex flex-col justify-between select-none"
                      >
                        <div className="flex items-center justify-between gap-2 h-7 shrink-0">
                          <span className="text-[11px] font-bold text-velaza-600 dark:text-neutral-300 truncate">
                            {prepVerseDragAnchor !== null
                              ? `${prepVerseDragModeRef.current === 'DESELECT' ? 'Deselecting' : 'Selecting'} from v.${prepVerseDragAnchor}...`
                              : 'Tap verses or hold/drag range'}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                  navigator.vibrate(10);
                                }
                                setPrepVerseDragAnchor(null);
                                setPrepSelectedVerses([1]);
                                setPrepVerseStartDraft(1);
                                setPrepVerseEndDraft(1);
                              }}
                              title="Reset selected verses"
                              className="w-6 h-6 rounded-full bg-velaza-100 hover:bg-velaza-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-velaza-700 dark:text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPrepVerseDragAnchor(null);
                                setIsPrepVerseGridOpen(false);
                              }}
                              className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[10px] font-bold cursor-pointer shrink-0"
                            >
                              Done
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-6 gap-1.5 flex-1 overflow-y-auto pr-1 touch-none">
                          {Array.from({ length: 60 }, (_, i) => i + 1).map(
                            vNum => {
                              const isSelected = prepSelectedVerses.includes(vNum);
                              const applyPrepDragRange = (anchor: number, current: number) => {
                                const s = Math.min(anchor, current);
                                const end = Math.max(anchor, current);
                                const range: number[] = [];
                                for (let k = s; k <= end; k++) range.push(k);
                                const base = prepVerseDragBaseRef.current;
                                let next: number[];
                                if (prepVerseDragModeRef.current === 'DESELECT') {
                                  const remaining = base.filter(x => !range.includes(x));
                                  next = remaining.length > 0 ? remaining : [current];
                                } else {
                                  next = Array.from(new Set([...base, ...range])).sort((a, b) => a - b);
                                }
                                if (
                                  next.length !== prepSelectedVerses.length ||
                                  next.some((val, i) => val !== prepSelectedVerses[i])
                                ) {
                                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                    navigator.vibrate(6);
                                  }
                                  setPrepSelectedVerses(next);
                                  setPrepVerseStartDraft(next[0] || 1);
                                  setPrepVerseEndDraft(next[next.length - 1] || 1);
                                }
                              };

                              return (
                                <button
                                  key={vNum}
                                  type="button"
                                  data-prep-verse-num={vNum}
                                  onPointerDown={e => {
                                    const now = Date.now();
                                    const isDoubleTap =
                                      prepVerseLastTapRef.current.vNum === vNum &&
                                      now - prepVerseLastTapRef.current.time < 380;
                                    prepVerseLastTapRef.current = { vNum, time: now };

                                    const startPrepDragAt = (anchorV: number) => {
                                      const alreadyInSelection =
                                        prepSelectedVerses.includes(anchorV) &&
                                        prepSelectedVerses.length > 1;
                                      prepVerseDragModeRef.current = alreadyInSelection
                                        ? 'DESELECT'
                                        : 'SELECT';
                                      prepVerseDragBaseRef.current = alreadyInSelection
                                        ? [...prepSelectedVerses]
                                        : prepSelectedVerses.length === 1 &&
                                          prepSelectedVerses[0] === 1 &&
                                          anchorV !== 1
                                        ? []
                                        : [...prepSelectedVerses];
                                      setPrepVerseDragAnchor(anchorV);
                                      if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                        navigator.vibrate(10);
                                      }
                                    };

                                    if (isDoubleTap) {
                                      startPrepDragAt(vNum);
                                      return;
                                    }

                                    if (prepVerseLongPressTimerRef.current) {
                                      window.clearTimeout(prepVerseLongPressTimerRef.current);
                                    }
                                    prepVerseLongPressTimerRef.current = window.setTimeout(() => {
                                      startPrepDragAt(vNum);
                                    }, 200);

                                    try {
                                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                        e.currentTarget.releasePointerCapture(e.pointerId);
                                      }
                                    } catch {
                                      // ignore
                                    }
                                  }}
                                  onPointerEnter={() => {
                                    if (prepVerseDragAnchor !== null) {
                                      applyPrepDragRange(prepVerseDragAnchor, vNum);
                                    }
                                  }}
                                  onPointerMove={e => {
                                    if (prepVerseDragAnchor !== null) {
                                      const el = document.elementFromPoint(e.clientX, e.clientY);
                                      const btn = el?.closest('[data-prep-verse-num]') as HTMLElement | null;
                                      const targetV = Number(btn?.getAttribute('data-prep-verse-num'));
                                      if (targetV && !isNaN(targetV)) {
                                        applyPrepDragRange(prepVerseDragAnchor, targetV);
                                      }
                                    }
                                  }}
                                  onPointerUp={() => {
                                    if (prepVerseLongPressTimerRef.current) {
                                      window.clearTimeout(prepVerseLongPressTimerRef.current);
                                      prepVerseLongPressTimerRef.current = null;
                                    }
                                    if (prepVerseDragAnchor !== null) {
                                      setPrepVerseDragAnchor(null);
                                      return;
                                    }
                                    if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                      navigator.vibrate(6);
                                    }
                                    const exists = prepSelectedVerses.includes(vNum);
                                    const nextList = exists
                                      ? prepSelectedVerses.length > 1
                                        ? prepSelectedVerses.filter(x => x !== vNum)
                                        : [vNum]
                                      : [...prepSelectedVerses, vNum].sort((a, b) => a - b);
                                    setPrepSelectedVerses(nextList);
                                    setPrepVerseStartDraft(nextList[0] || 1);
                                    setPrepVerseEndDraft(nextList[nextList.length - 1] || 1);
                                  }}
                                  className={`h-8 rounded-lg text-xs font-mono font-bold flex items-center justify-center transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                      : 'bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 hover:border-emerald-500'
                                  }`}
                                >
                                  {vNum}
                                </button>
                              );
                            }
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                  Lesson Outline / Model Homework Instructions
                </label>
                <textarea
                  rows={3}
                  value={prepDescDraft}
                  onChange={e => setPrepDescDraft(e.target.value)}
                  placeholder="Describe the lesson flow, memory verse activity, or model craft steps to show children on Sunday..."
                  className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs sm:text-sm text-velaza-900 dark:text-white"
                />
              </div>

              <div className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/50 border border-velaza-200/80 dark:border-neutral-800">
                <div className="text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Upload Model Homework Photo / Lesson Plan PDF
                </div>
                <ComposerAttachmentsBar
                  attachments={prepAttachmentsDraft}
                  onChange={setPrepAttachmentsDraft}
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLessonPrepModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={e => handleSaveLessonPrep(e, 'DRAFT')}
                  className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 text-xs font-bold text-velaza-800 dark:text-neutral-200 cursor-pointer"
                >
                  Draft
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  Submit for Principal Review
                </button>
              </div>
            </form>
          )}

          {/* List of Lesson Prep Submissions for Selected Class */}
          {effectiveLessonPreps.filter(
            p =>
              p.classId === selectedClass.id &&
              matchesPeriodFilter(p.sundayDate, lessonPrepPeriodFilter)
          ).length === 0 ? (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-8 text-center">
              <FileCheck2 className="w-10 h-10 text-emerald-600 mx-auto mb-2 opacity-80" />
              <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                No Lesson Plans or Model Homework found for{' '}
                {selectedClass.name} in this period
              </h4>
              <button
                type="button"
                onClick={openCreateLessonPrep}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Submit Lesson / Model Prep</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {effectiveLessonPreps
                .filter(
                  p =>
                    p.classId === selectedClass.id &&
                    matchesPeriodFilter(p.sundayDate, lessonPrepPeriodFilter)
                )
                .map(prep => {
                  const isDraftPrep = prep.status === 'DRAFT';
                  const statusBadge =
                    prep.status === 'APPROVED'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800'
                      : prep.status === 'REVISION_NEEDED'
                        ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800'
                        : isDraftPrep
                          ? 'bg-amber-100 text-amber-900 border-amber-400 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-700'
                          : 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800';
                  const typeLabel =
                    effectivePrepCategories.find(c => c.id === prep.prepType)?.label ||
                    (prep.prepType === 'MODEL_HOMEWORK'
                      ? 'Model Homework / Craft'
                      : prep.prepType === 'TEACHING_AID'
                        ? 'Teaching Aid'
                        : 'Lesson Plan');
                  const prepVerseRefs =
                    prep.memoryVerseEntries && prep.memoryVerseEntries.length > 0
                      ? prep.memoryVerseEntries.map(e => e.ref)
                      : (prep.memoryVerseRef || '')
                          .split(';')
                          .map(s => s.trim())
                          .filter(Boolean);

                  return (
                    <div
                      key={prep.id}
                      className={`rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 ${
                        isDraftPrep
                          ? 'bg-amber-50/35 dark:bg-neutral-900 border-2 border-dashed border-amber-400/80 dark:border-amber-700/70'
                          : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800'
                      }`}
                    >
                      <div className="space-y-2.5">
                        {/* Top Header Row: Badges + Title on Left, 3-Dot Menu in Top-Right Corner */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                                {formatTermWeekLabel(
                                  prep.sundayDate,
                                  effectiveAcademicConfig
                                )}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                                {typeLabel}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${statusBadge}`}
                              >
                                {prep.status === 'APPROVED'
                                  ? '✓ Approved by Principal'
                                  : prep.status === 'REVISION_NEEDED'
                                    ? 'Revision Needed'
                                    : isDraftPrep
                                      ? 'Saved Draft (Not Submitted)'
                                      : 'Pending Principal Review'}
                              </span>
                            </div>
                            <h4 className="text-base font-black text-velaza-900 dark:text-white">
                              {prep.lessonTitle}
                            </h4>
                            <p className="text-xs text-velaza-500 dark:text-neutral-400">
                              Prepared by{' '}
                              <strong className="text-velaza-800 dark:text-neutral-200">
                                {prep.assignedToName}
                              </strong>{' '}
                              ({prep.assignedRole})
                              {prep.approvedBy && prep.status === 'APPROVED'
                                ? ` • Verified by ${prep.approvedBy}`
                                : ''}
                            </p>
                          </div>

                          {/* Top-Right Corner 3-Dot Menu */}
                          <div className="shrink-0">
                            <ActionMenu
                              items={[
                                {
                                  label: isDraftPrep ? 'Edit Draft' : 'Edit Submission',
                                  icon: Edit3,
                                  onClick: () => openEditLessonPrep(prep),
                                },
                                {
                                  label: 'Delete Submission',
                                  icon: Trash2,
                                  variant: 'danger' as const,
                                  onClick: () => handleDeleteLessonPrep(prep.id),
                                },
                              ]}
                            />
                          </div>
                        </div>

                        {/* Collapsible Multi-Book Memory Verses — Collapsed by Default (Book + Chapter:Verse Header), Stacked Primary & Secondary Containers */}
                        {prepVerseRefs.length > 0 && (() => {
                          const isExpanded = Boolean(expandedVerseCardIds[`prep-${prep.id}`]);
                          return (
                            <div className="rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-800/40 overflow-hidden mt-1">
                              <button
                                type="button"
                                onClick={() => toggleVerseCardExpanded(`prep-${prep.id}`)}
                                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-velaza-100/60 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                              >
                                <div className="flex items-center gap-2 flex-wrap min-w-0">
                                  <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                  <span className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                                    Memory Verse: {prepVerseRefs.join(' ; ')}
                                  </span>
                                </div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-slate-200 shrink-0">
                                  <span>{isExpanded ? 'Hide Verse' : 'Show Verse'}</span>
                                  <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform ${
                                      isExpanded ? 'rotate-180' : ''
                                    }`}
                                  />
                                </span>
                              </button>

                              {isExpanded && (
                                <div className="p-3.5 pt-2 space-y-2.5 border-t border-velaza-200/70 dark:border-neutral-800">
                                  {prepVerseRefs.map((vRef, vIdx) => {
                                    const priLines = parseSingleRefToTextForLang(vRef, bibleLanguage);
                                    const secLines = enableSecondaryBible
                                      ? parseSingleRefToTextForLang(vRef, secondaryBibleLangKey)
                                      : '';
                                    return (
                                      <div
                                        key={`${vRef}-${vIdx}`}
                                        className="space-y-2"
                                      >
                                        {/* Primary Language Container */}
                                        {priLines && (
                                          <blockquote className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border-l-4 border-emerald-500 border border-velaza-200/70 dark:border-neutral-800 space-y-1.5">
                                            <div className="font-bold text-velaza-900 dark:text-white text-xs sm:text-sm">
                                              {localizeScriptureRef(vRef, bibleLanguage, priLines)}
                                            </div>
                                            <p className="text-xs sm:text-sm text-velaza-800 dark:text-neutral-200 whitespace-pre-line leading-relaxed">
                                              {priLines}
                                            </p>
                                          </blockquote>
                                        )}
                                        {/* Stacked Secondary Language Container Directly Below Primary */}
                                        {secLines && (
                                          <blockquote className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border-l-4 border-teal-500 border border-emerald-200/70 dark:border-emerald-800/60 space-y-1.5">
                                            <div className="font-bold text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm">
                                              {vRef}
                                            </div>
                                            <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 whitespace-pre-line leading-relaxed">
                                              {secLines}
                                            </p>
                                          </blockquote>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Principal Review Action Buttons — ONLY shown when submitted (NOT for Drafts) */}
                        {!isDraftPrep && (
                          <div className="flex items-center justify-end gap-1.5 flex-nowrap whitespace-nowrap overflow-x-auto no-scrollbar pt-1">
                            {prep.status === 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleMakeLessonPrepIntoHomework(prep)
                                }
                                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                              >
                                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {prep.convertedHomeworkId
                                    ? 'Update'
                                    : 'Make Homework'}
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateLessonPrepStatus(prep.id, 'APPROVED')
                              }
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1 shrink-0 whitespace-nowrap ${
                                prep.status === 'APPROVED'
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateLessonPrepStatus(
                                  prep.id,
                                  'REVISION_NEEDED'
                                )
                              }
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                                prep.status === 'REVISION_NEEDED'
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                              }`}
                            >
                              Revision Needed
                            </button>
                          </div>
                        )}
                      </div>

                      {prep.description && (
                        <p className="text-xs sm:text-sm text-velaza-800 dark:text-neutral-200 whitespace-pre-line bg-velaza-50/70 dark:bg-neutral-800/50 p-3 rounded-xl border border-velaza-200/70 dark:border-neutral-800">
                          {prep.description}
                        </p>
                      )}

                      {prep.attachments && prep.attachments.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {prep.attachments.map(att => (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() => setPreviewAttachment(att)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 hover:border-emerald-500 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{att.name}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Bottom Footer: Draft Actions (Bottom-Right Edit Draft) OR Principal Review Notes */}
                      {isDraftPrep ? (
                        <div className="pt-2.5 border-t border-amber-200/70 dark:border-neutral-800 flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                            Saved as Draft — not yet sent to Principal Review
                          </span>
                          <div className="flex items-center gap-2 ml-auto">
                            <button
                              type="button"
                              onClick={() => openEditLessonPrep(prep)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-velaza-800 dark:bg-neutral-800 hover:bg-velaza-900 text-white text-xs font-bold cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit Draft</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateLessonPrepStatus(prep.id, 'PENDING')
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Submit for Principal Review</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center gap-2">
                          <input
                            type="text"
                            value={
                              principalNoteDrafts[prep.id] ??
                              prep.principalNotes ??
                              ''
                            }
                            onChange={e =>
                              setPrincipalNoteDrafts(prev => ({
                                ...prev,
                                [prep.id]: e.target.value,
                              }))
                            }
                            placeholder="Principal / Head of Sunday School verification note..."
                            className="flex-1 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateLessonPrepStatus(
                                prep.id,
                                (prep.approvalStatus ||
                                  (prep.status === 'APPROVED'
                                    ? 'APPROVED'
                                    : prep.status === 'REVISION_NEEDED' ||
                                      prep.status === 'REVISION_REQUESTED'
                                    ? 'REVISION_NEEDED'
                                    : 'PENDING')) as
                                  | 'PENDING'
                                  | 'APPROVED'
                                  | 'REVISION_NEEDED'
                              )
                            }
                            className="px-3 py-1.5 rounded-xl bg-velaza-100 hover:bg-velaza-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200 cursor-pointer shrink-0"
                          >
                            Save Note
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ATTENDANCE (Summary Bar, Lock/Unlock Button, Smart Update Button & Inline + Add Reason Next to Present/Absent) */}
      {activeTab === 'ATTENDANCE' && selectedClass && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="space-y-3">
            {/* Top Row: Sunday School Date on Left + Live Summary Counts + Lock Icon & Update Button on Right (Single Row on Mobile) */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
              <div className="flex items-end gap-2">
                <div className="w-40 sm:w-52 shrink-0">
                  <CustomDatePicker
                    label="Sunday School Date"
                    value={attendanceDate}
                    onChange={d => {
                      setAttendanceDate(d);
                      setAttendanceSaveStatus('INITIAL');
                    }}
                  />
                </div>
                <span className="h-9 px-2.5 sm:px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 truncate">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0 hidden sm:inline" />
                  <span className="truncate">
                    {formatTermWeekLabel(
                      attendanceDate,
                      effectiveAcademicConfig
                    )}
                  </span>
                </span>
              </div>

              {/* Single-Line Summary Icons + Lock Icon + Right-Aligned Update Button */}
              <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 flex-nowrap">
                <div className="flex items-center gap-1.5 shrink-0">
                  <div
                    title="Total Students"
                    className="h-9 px-2.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Users className="w-3.5 h-3.5 text-velaza-500 shrink-0" />
                    <span className="hidden sm:inline">Total:</span>
                    <span className="font-mono font-black">
                      {enrolledStudents.length}
                    </span>
                  </div>
                  <div
                    title="Present Students"
                    className="h-9 px-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="hidden sm:inline">Present:</span>
                    <span className="font-mono font-black">
                      {
                        enrolledStudents.filter(st =>
                          (
                            currentAttendanceSession?.presentStudentIds || []
                          ).includes(st.id)
                        ).length
                      }
                    </span>
                  </div>
                  <div
                    title="Absent Students"
                    className="h-9 px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span className="hidden sm:inline">Absent:</span>
                    <span className="font-mono font-black">
                      {
                        enrolledStudents.filter(st =>
                          (
                            currentAttendanceSession?.absentStudentIds || []
                          ).includes(st.id)
                        ).length
                      }
                    </span>
                  </div>
                </div>

                {enrolledStudents.length > 0 && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleToggleAttendanceLock}
                      title={
                        currentAttendanceSession?.isLocked
                          ? 'Unlock Attendance'
                          : 'Lock Attendance'
                      }
                      className={`h-9 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                        currentAttendanceSession?.isLocked
                          ? 'bg-amber-500 text-white border-amber-500 shadow-2xs'
                          : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:bg-velaza-100'
                      }`}
                    >
                      {currentAttendanceSession?.isLocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span className="hidden sm:inline">Locked</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5 shrink-0" />
                          <span className="hidden sm:inline">Lock</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveAndConfirmAttendance}
                      title="Save and Confirm Attendance"
                      className={`h-9 inline-flex items-center gap-1.5 px-3 sm:px-4 rounded-xl text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                        attendanceSaveStatus === 'DIRTY'
                          ? 'bg-rose-600 hover:bg-rose-700 animate-pulse'
                          : attendanceSaveStatus === 'SAVED'
                            ? 'bg-emerald-600 hover:bg-emerald-700'
                            : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                      <span>
                        {attendanceSaveStatus === 'DIRTY'
                          ? 'Update'
                          : attendanceSaveStatus === 'SAVED'
                            ? 'Updated'
                            : 'Update'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-2.5">
              <div className="w-44">
                <CustomSelect
                  label="Filter Period"
                  value={attendancePeriodFilter}
                  onChange={val => {
                    const next = val as 'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'RECENT' | 'RECORDED_SUNDAYS';
                    setAttendancePeriodFilter(next);
                    const matching = attendanceHistoryDates.filter(d => matchesPeriodFilter(d, next));
                    if (matching.length > 0 && !matching.includes(attendanceDate)) {
                      setAttendanceDate(matching[0]);
                      setAttendanceSaveStatus('INITIAL');
                    }
                  }}
                  options={[
                    { value: 'ALL', label: 'All Periods' },
                    { value: 'THIS_MONTH', label: 'This Month' },
                    { value: 'LAST_MONTH', label: 'Last Month' },
                    { value: 'RECENT', label: 'Recent (30 Days)' },
                    { value: 'RECORDED_SUNDAYS', label: 'Recorded Sundays' },
                  ]}
                />
              </div>

              {(() => {
                const filteredAttendanceDates = attendanceHistoryDates.filter(d =>
                  matchesPeriodFilter(d, attendancePeriodFilter)
                );
                if (filteredAttendanceDates.length === 0) return null;
                return (
                  <div className="flex-1 min-w-0">
                    <div className="sm:hidden">
                      <CustomSelect
                        label="Recorded Sundays"
                        value={
                          filteredAttendanceDates.includes(attendanceDate)
                            ? attendanceDate
                            : filteredAttendanceDates[0]
                        }
                        onChange={d => {
                          setAttendanceDate(d);
                          setAttendanceSaveStatus('INITIAL');
                        }}
                        options={filteredAttendanceDates.map(d => ({
                          value: d,
                          label: formatTermWeekLabel(d, effectiveAcademicConfig),
                        }))}
                      />
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto pb-1">
                      <span className="text-[11px] font-bold text-velaza-500 dark:text-neutral-400 shrink-0 mr-1">
                        Recorded Sundays:
                      </span>
                      {filteredAttendanceDates.map(d => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            setAttendanceDate(d);
                            setAttendanceSaveStatus('INITIAL');
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                            attendanceDate === d
                              ? 'bg-emerald-600 text-white'
                              : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100'
                          }`}
                        >
                          {formatTermWeekLabel(d, effectiveAcademicConfig)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Second Row: Full-Width Expandable Lesson Taught Today Box */}
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-neutral-400 mb-1">
                Lesson Taught Today
              </label>
              <textarea
                rows={2}
                value={lessonTaughtDraft}
                onChange={e => {
                  setLessonTaughtDraft(e.target.value);
                  setAttendanceSaveStatus(prev =>
                    prev === 'SAVED' ? 'DIRTY' : prev
                  );
                }}
                placeholder={
                  selectedClass.currentCurriculum ||
                  'Enter lesson topic or teaching summary...'
                }
                className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs sm:text-sm text-velaza-900 dark:text-white resize-y"
              />
            </div>

            {/* Inline Absent Reason Editor Box (Shows Student Name Pill + Presets) */}
            {absentReasonStudentId &&
              (() => {
                const targetSt = enrolledStudents.find(
                  s => s.id === absentReasonStudentId
                );
                if (!targetSt) return null;
                return (
                  <div className="p-3.5 rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-rose-900 dark:text-rose-200">
                          Absent Reason for
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs font-bold">
                          {targetSt.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAbsentReasonStudentId(null);
                          setAbsentReasonDraft('');
                        }}
                        className="p-1 rounded-lg text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        'Sick / Unwell',
                        'Out of Town / Travelling',
                        'Family Function',
                        'School Exam Prep',
                      ].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAbsentReasonDraft(preset)}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-800 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={absentReasonDraft}
                        onChange={e => setAbsentReasonDraft(e.target.value)}
                        placeholder={`Type absent reason for ${targetSt.name}...`}
                        className="flex-1 px-3 py-2 rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveAbsentReason(targetSt.id, absentReasonDraft)
                        }
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shrink-0"
                      >
                        Save Reason
                      </button>
                    </div>
                  </div>
                );
              })()}
          </div>

          {enrolledStudents.length === 0 ? (
            <div className="py-8 text-center text-xs text-velaza-500">
              Enroll students in {selectedClass.name} first to record Sunday
              School attendance.
            </div>
          ) : (
            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {enrolledStudents.map(student => {
                const isPresent =
                  currentAttendanceSession?.presentStudentIds.includes(
                    student.id
                  ) || false;
                const isAbsent =
                  currentAttendanceSession?.absentStudentIds?.includes(
                    student.id
                  ) || false;
                const savedReason =
                  currentAttendanceSession?.absentReasons?.[student.id] || '';
                const securityCode =
                  currentAttendanceSession?.checkInCodes?.[student.id] ||
                  generateCheckInCode(student.id, attendanceDate);
                const contact = resolveMemberContact(student, activeMembers);

                return (
                  <div
                    key={student.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-full border font-bold text-xs flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                          student.name
                        )}`}
                      >
                        {getMemberInitials(student.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                            {student.name}
                          </span>
                          {isPresent && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                              Present
                            </span>
                          )}
                          {isAbsent && !isPresent && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold">
                              Absent
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                          {contact.viaParentPhone
                            ? `Parent Pick-Up: ${contact.parentName}`
                            : 'Parent Check-In'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isPresent && (
                        <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-mono font-bold">
                          <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                          #{securityCode}
                        </span>
                      )}

                      {/* Inline + Add Reason Button Right Next to Present / Absent */}
                      {isAbsent && !isPresent && (
                        <button
                          type="button"
                          onClick={() => {
                            setAbsentReasonStudentId(student.id);
                            setAbsentReasonDraft(savedReason);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-100/80 hover:bg-rose-200 dark:bg-rose-950/80 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 text-[11px] font-bold cursor-pointer"
                        >
                          {savedReason
                            ? `Reason: ${savedReason}`
                            : '+ Add Reason'}
                        </button>
                      )}

                      {/* Green Tick (Present) Button */}
                      <button
                        type="button"
                        onClick={() =>
                          setStudentAttendanceStatus(student.id, 'PRESENT')
                        }
                        disabled={currentAttendanceSession?.isLocked}
                        title="Mark Present"
                        className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all ${
                          currentAttendanceSession?.isLocked
                            ? 'opacity-50 cursor-not-allowed'
                            : 'cursor-pointer'
                        } ${
                          isPresent
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                            : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </button>

                      {/* Red Cross (Absent) Button */}
                      <button
                        type="button"
                        onClick={() =>
                          setStudentAttendanceStatus(student.id, 'ABSENT')
                        }
                        disabled={currentAttendanceSession?.isLocked}
                        title="Mark Absent"
                        className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all ${
                          currentAttendanceSession?.isLocked
                            ? 'opacity-50 cursor-not-allowed'
                            : 'cursor-pointer'
                        } ${
                          isAbsent && !isPresent
                            ? 'bg-rose-600 border-rose-600 text-white shadow-xs'
                            : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 hover:bg-rose-100'
                        }`}
                      >
                        <X className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: BADGES, EXAM MARKS & PRIZES MATRIX (No Subtitles, Deduplicated Auto-Rank, Icon Legend & Compact Icons) */}
      {activeTab === 'BADGES' && (
        <div className="space-y-5">
          {/* Top Action & Filter Bar */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="truncate">
                  Badges &amp; Exam Prizes ({selectedClass?.name})
                </span>
              </h3>

              {/* Mobile Top-Right 3-Dot Menu for Award Badge, Auto Attendance, Auto Homework, and Exam Marks */}
              <div className="sm:hidden shrink-0">
                <ActionMenu
                  items={[
                    {
                      label: 'Award Badge',
                      icon: Award,
                      onClick: () => {
                        setBadgeStudentId(
                          enrolledStudents[0]?.id || activeMembers[0]?.id || ''
                        );
                        setFullScreenMode('AWARD_BADGE');
                      },
                    },
                    {
                      label: 'Auto Attendance Prizes',
                      icon: Trophy,
                      onClick: handleAwardAttendancePrizes,
                    },
                    {
                      label: 'Auto Homework & Verse Prizes',
                      icon: Sparkles,
                      onClick: handleAwardHomeworkVersePrizes,
                    },
                    {
                      label: 'Exam Marks & Ranks',
                      icon: Calculator,
                      onClick: () => openExamMarksView(),
                    },
                  ]}
                />
              </div>

              {/* Desktop Action Buttons */}
              <div className="hidden sm:flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setBadgeStudentId(
                      enrolledStudents[0]?.id || activeMembers[0]?.id || ''
                    );
                    setFullScreenMode('AWARD_BADGE');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Award Badge</span>
                </button>
                <button
                  type="button"
                  onClick={handleAwardAttendancePrizes}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-600" />
                  <span>Auto Attendance</span>
                </button>
                <button
                  type="button"
                  onClick={handleAwardHomeworkVersePrizes}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Auto Homework</span>
                </button>
                <button
                  type="button"
                  onClick={() => openExamMarksView()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-200 text-xs font-bold cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Exam Marks</span>
                </button>
              </div>
            </div>

            {/* Compact Icon Legend + Filter & Mobile Sort Icon */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-velaza-600 dark:text-neutral-300">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  🥇 1st
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-neutral-700">
                  🥈 2nd
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
                  🥉 3rd
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="w-3 h-3" /> Attendance
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                  <BookOpen className="w-3 h-3" /> Homework/Verse
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                  <Trophy className="w-3 h-3" /> Exam Prize
                </span>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                {/* Interactive Badges Category Filter + 3-Dot Edit/Delete + Add Category */}
                <div ref={badgeCatFilterRef} className="relative flex-1 sm:w-64">
                  <button
                    type="button"
                    onClick={() => setIsBadgeCatFilterOpen(prev => !prev)}
                    className="w-full h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-bold text-velaza-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="truncate">
                      {badgeCategoryFilter === 'ALL'
                        ? 'All Categories'
                        : allBadgeTypeOptions.find(o => o.value === badgeCategoryFilter)?.label ||
                          badgeCategoryFilter}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-velaza-400 shrink-0 transition-transform ${
                        isBadgeCatFilterOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isBadgeCatFilterOpen && (
                    <div className="absolute right-0 left-0 sm:left-auto sm:w-72 mt-1.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl p-2 space-y-1.5 z-50">
                      <div className="max-h-60 overflow-y-auto space-y-1 pr-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setBadgeCategoryFilter('ALL');
                            setIsBadgeCatFilterOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                            badgeCategoryFilter === 'ALL'
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                              : 'text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <span>All Categories</span>
                          {badgeCategoryFilter === 'ALL' && <Check className="w-3.5 h-3.5" />}
                        </button>

                        {allBadgeTypeOptions.map(opt => {
                          const isSel = badgeCategoryFilter === opt.value;
                          const rawId = opt.value.startsWith('CUSTOM:')
                            ? opt.value.replace('CUSTOM:', '')
                            : opt.value;
                          const isEditingThis = editingBadgeCatId === rawId;

                          if (isEditingThis) {
                            return (
                              <div
                                key={opt.value}
                                className="flex items-center gap-1.5 p-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700"
                              >
                                <input
                                  type="text"
                                  value={editingBadgeCatLabel}
                                  onChange={e => setEditingBadgeCatLabel(e.target.value)}
                                  className="flex-1 min-w-0 px-2 py-1 text-xs rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white outline-none"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRenameCustomBadgeCategory(rawId, editingBadgeCatLabel)
                                  }
                                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingBadgeCatId(null)}
                                  className="p-1 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={opt.value}
                              className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl ${
                                isSel
                                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                  : 'text-velaza-800 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setBadgeCategoryFilter(opt.value);
                                  setIsBadgeCatFilterOpen(false);
                                }}
                                className="flex-1 text-left text-xs font-bold truncate py-0.5 cursor-pointer"
                              >
                                {opt.label}
                              </button>
                              <ActionMenu
                                buttonClassName={
                                  isSel
                                    ? '!text-white/90 hover:!bg-white/15 !min-w-[26px] !min-h-[26px] !p-1'
                                    : '!min-w-[26px] !min-h-[26px] !p-1'
                                }
                                items={[
                                  {
                                    label: 'Edit Category',
                                    icon: Edit3,
                                    onClick: () => {
                                      setEditingBadgeCatId(rawId);
                                      setEditingBadgeCatLabel(opt.label);
                                    },
                                  },
                                  {
                                    label: 'Delete Category',
                                    icon: Trash2,
                                    variant: 'danger' as const,
                                    onClick: () => handleDeleteCustomBadgeCategory(rawId),
                                  },
                                ]}
                              />
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={newCustomBadgeLabel}
                            onChange={e => setNewCustomBadgeLabel(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddCustomBadgeCategory();
                              }
                            }}
                            placeholder="New award category..."
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleAddCustomBadgeCategory}
                            className="px-2.5 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="hidden sm:block sm:w-48">
                  <CustomSelect
                    value={badgeSortBy}
                    onChange={val =>
                      setBadgeSortBy(
                        val as 'MOST_BADGES' | 'STUDENT_NAME' | 'TOP_RANK'
                      )
                    }
                    options={[
                      { value: 'MOST_BADGES', label: 'Sort: Most Badges' },
                      { value: 'TOP_RANK', label: 'Sort: Top Rank (1-3)' },
                      { value: 'STUDENT_NAME', label: 'Sort: Name (A–Z)' },
                    ]}
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setBadgeSortBy(prev =>
                      prev === 'MOST_BADGES'
                        ? 'TOP_RANK'
                        : prev === 'TOP_RANK'
                          ? 'STUDENT_NAME'
                          : 'MOST_BADGES'
                    )
                  }
                  title={`Sort (${badgeSortBy})`}
                  className="sm:hidden h-9 w-9 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Student Left / Compact Icon Badges Right Matrix */}
            {(() => {
              const classSessions = effectiveAttendance.filter(
                s => s.classId === selectedClass?.id
              );
              const classHw = effectiveHomework.filter(
                h => h.classId === selectedClass?.id
              );

              const attCounts = enrolledStudents.map(st =>
                classSessions.filter(s => s.presentStudentIds.includes(st.id))
                  .length
              );
              const uniqueAttTotals = Array.from(
                new Set(attCounts.filter(c => c > 0))
              ).sort((a, b) => b - a);

              const hwVerseCounts = enrolledStudents.map(
                st =>
                  classHw.filter(h =>
                    (h.completedStudentIds || []).includes(st.id)
                  ).length +
                  classHw.filter(h =>
                    (h.memorizedVerseStudentIds || []).includes(st.id)
                  ).length
              );
              const uniqueHwTotals = Array.from(
                new Set(hwVerseCounts.filter(c => c > 0))
              ).sort((a, b) => b - a);

              const rows = enrolledStudents.map(st => {
                const stBadges = effectiveBadges.filter(b => {
                  if (b.studentId !== st.id) return false;
                  if (badgeCategoryFilter === 'ALL') return true;
                  if (badgeCategoryFilter.startsWith('CUSTOM:')) {
                    const customId = badgeCategoryFilter.replace('CUSTOM:', '');
                    const customObj = effectiveCustomBadgeTypes.find(
                      c => c.id === customId
                    );
                    return (
                      b.badgeType === 'CUSTOM_AWARD' &&
                      b.customBadgeCategory === customObj?.label
                    );
                  }
                  return b.badgeType === badgeCategoryFilter;
                });

                const attCount = classSessions.filter(s =>
                  s.presentStudentIds.includes(st.id)
                ).length;
                const attRankIdx =
                  attCount > 0 ? uniqueAttTotals.indexOf(attCount) : -1;

                const hwDone = classHw.filter(h =>
                  (h.completedStudentIds || []).includes(st.id)
                ).length;
                const verseDone = classHw.filter(h =>
                  (h.memorizedVerseStudentIds || []).includes(st.id)
                ).length;
                const hwTotal = hwDone + verseDone;
                const hwRankIdx =
                  hwTotal > 0 ? uniqueHwTotals.indexOf(hwTotal) : -1;

                const bestRankScore = Math.min(
                  stBadges.some(b => b.rankMark === '1ST_MARK') ||
                    attRankIdx === 0 ||
                    hwRankIdx === 0
                    ? 1
                    : 99,
                  stBadges.some(b => b.rankMark === '2ND_MARK') ||
                    attRankIdx === 1 ||
                    hwRankIdx === 1
                    ? 2
                    : 99,
                  stBadges.some(b => b.rankMark === '3RD_MARK') ||
                    attRankIdx === 2 ||
                    hwRankIdx === 2
                    ? 3
                    : 99
                );

                return {
                  student: st,
                  badges: stBadges,
                  attCount,
                  attRankIdx,
                  hwDone,
                  verseDone,
                  hwRankIdx,
                  bestRankScore,
                };
              });

              const sortedRows = [...rows].sort((a, b) => {
                if (badgeSortBy === 'STUDENT_NAME') {
                  return a.student.name.localeCompare(b.student.name);
                }
                if (badgeSortBy === 'TOP_RANK') {
                  if (a.bestRankScore !== b.bestRankScore) {
                    return a.bestRankScore - b.bestRankScore;
                  }
                  return b.badges.length - a.badges.length;
                }
                if (b.badges.length !== a.badges.length) {
                  return b.badges.length - a.badges.length;
                }
                return a.bestRankScore - b.bestRankScore;
              });

              if (sortedRows.length === 0) {
                return (
                  <div className="py-8 text-center text-xs text-velaza-500">
                    No students enrolled in {selectedClass?.name} yet.
                  </div>
                );
              }

              return (
                <div className="divide-y divide-velaza-100 dark:divide-neutral-800 border border-velaza-200 dark:border-neutral-800 rounded-2xl overflow-hidden">
                  {sortedRows.map(
                    ({
                      student,
                      badges: stBadges,
                      attCount,
                      attRankIdx,
                      hwDone,
                      verseDone,
                      hwRankIdx,
                    }) => (
                      <div
                        key={student.id}
                        className="p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-velaza-50/50 dark:hover:bg-neutral-800/40 transition-colors"
                      >
                        {/* Left Column: Student Info + Compact Icon Medals */}
                        <div className="flex items-center gap-3 min-w-0 md:w-5/12">
                          <div
                            className={`w-9 h-9 rounded-full border font-bold text-xs flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                              student.name
                            )}`}
                          >
                            {getMemberInitials(student.name)}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenMemberProfile?.(student.id)
                                }
                                className="text-sm font-bold text-velaza-900 dark:text-white hover:underline cursor-pointer truncate"
                              >
                                {student.name}
                              </button>
                              {attRankIdx >= 0 && attRankIdx <= 2 && (
                                <span
                                  title={`Attendance Rank #${attRankIdx + 1} (${attCount} Sundays)`}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold"
                                >
                                  <span>
                                    {attRankIdx === 0
                                      ? '🥇'
                                      : attRankIdx === 1
                                        ? '🥈'
                                        : '🥉'}
                                  </span>
                                  <ShieldCheck className="w-3 h-3" />
                                  <span>{attCount}</span>
                                </span>
                              )}
                              {hwRankIdx >= 0 && hwRankIdx <= 2 && (
                                <span
                                  title={`Homework & Verse Rank #${hwRankIdx + 1} (${hwDone + verseDone})`}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 text-[10px] font-bold"
                                >
                                  <span>
                                    {hwRankIdx === 0
                                      ? '🥇'
                                      : hwRankIdx === 1
                                        ? '🥈'
                                        : '🥉'}
                                  </span>
                                  <BookOpen className="w-3 h-3" />
                                  <span>{hwDone + verseDone}</span>
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-velaza-500 dark:text-neutral-400">
                              Att: {attCount}/{classSessions.length} • HW: {hwDone} • Verses: {verseDone}
                            </div>
                          </div>
                        </div>

                        {/* Right Column: Compact Icon Badges & Prizes */}
                        <div className="md:w-7/12 flex flex-wrap items-center md:justify-end gap-1.5">
                          {stBadges.map(b => {
                            const isAtt =
                              b.badgeType === 'FAITHFUL_ATTENDANCE';
                            const isHw =
                              b.badgeType === 'HOMEWORK_HERO' ||
                              b.badgeType === 'MEMORY_VERSE_STAR';
                            const isExam = b.badgeType === 'EXAM_WINNER';
                            const medalStr =
                              b.rankMark === '1ST_MARK'
                                ? '🥇'
                                : b.rankMark === '2ND_MARK'
                                  ? '🥈'
                                  : b.rankMark === '3RD_MARK'
                                    ? '🥉'
                                    : '';
                            return (
                              <div
                                key={b.id}
                                title={b.title}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50/70 dark:bg-neutral-800 border border-amber-200/80 dark:border-neutral-700 text-xs font-bold text-velaza-900 dark:text-white"
                              >
                                {medalStr ? (
                                  <span>{medalStr}</span>
                                ) : isAtt ? (
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                ) : isHw ? (
                                  <BookOpen className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                ) : isExam ? (
                                  <Trophy className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                ) : (
                                  <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                )}
                                <span className="max-w-[160px] truncate">
                                  {b.customBadgeCategory ||
                                    b.termName ||
                                    b.title.split('—')[0].trim()}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBadge(b)}
                                  className="text-velaza-400 hover:text-rose-600 ml-0.5 cursor-pointer"
                                  title="Remove badge"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => {
                              setBadgeStudentId(student.id);
                              setFullScreenMode('AWARD_BADGE');
                            }}
                            className="px-2.5 py-1 rounded-xl border border-dashed border-velaza-300 dark:border-neutral-700 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-neutral-800 cursor-pointer"
                          >
                            + Award
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              );
            })()}
          </div>

          {/* Upcoming Student Birthdays */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
            <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white flex items-center gap-2">
              <Cake className="w-4 h-4 text-pink-500" />
              <span>Upcoming Student Birthdays</span>
            </h3>

            {upcomingKidBirthdays.length === 0 ? (
              <div className="py-6 text-center text-xs text-velaza-500">
                No upcoming student birthdays in the next 45 days.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {upcomingKidBirthdays.map(
                  ({ member, diffDays, ageTurning }) => {
                    const contact = resolveMemberContact(
                      member,
                      activeMembers
                    );
                    return (
                      <div
                        key={member.id}
                        className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-800/40 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 flex items-center justify-center shrink-0">
                            <Cake className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                              {member.name} • Turning {ageTurning}
                            </div>
                            <div className="text-[11px] text-velaza-500 dark:text-neutral-400">
                              {diffDays === 0
                                ? '🎂 Today!'
                                : `In ${diffDays} day${
                                    diffDays > 1 ? 's' : ''
                                  }`}{' '}
                              • {formatAppDate(member.dateOfBirth)}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            openCommunicationForStudents(
                              [member.id],
                              `Happy Birthday ${member.name}!`,
                              `Happy ${ageTurning}th Birthday to ${member.name}! (${
                                contact.viaParentPhone
                                  ? `Care of ${contact.parentName}`
                                  : ''
                              })\n\nWe are excited to celebrate ${
                                member.name
                              } this Sunday in Sunday School! May God bless you richly.`
                            )
                          }
                          className="px-3 py-1.5 rounded-xl bg-pink-50 text-pink-700 hover:bg-pink-100 dark:bg-pink-950/60 dark:text-pink-300 text-xs font-bold shrink-0 cursor-pointer"
                        >
                          Send Greeting
                        </button>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Check-In Kiosk moved to standalone Events -> Check-In Kiosk view */}

      {/* CONFIRMATION MODAL: REMOVE STUDENT FROM CLASS */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(confirmRemoveStudentId)}
        mode="DELETE"
        itemLabel="this student from the class roster (their Sunday School history in their member profile will still be preserved)"
        onConfirm={() => {
          if (confirmRemoveStudentId) {
            toggleStudentInClass(confirmRemoveStudentId);
            setConfirmRemoveStudentId(null);
          }
        }}
        onCancel={() => setConfirmRemoveStudentId(null)}
      />

      {/* CONFIRMATION MODAL: DELETE HOMEWORK */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(confirmDeleteHomeworkId)}
        mode="DELETE"
        itemLabel="this homework assignment"
        onConfirm={() => {
          if (confirmDeleteHomeworkId) {
            handleDeleteHomework(confirmDeleteHomeworkId);
            setConfirmDeleteHomeworkId(null);
          }
        }}
        onCancel={() => setConfirmDeleteHomeworkId(null)}
      />

      {/* FULL-SCREEN ATTACHMENT / PHOTO PREVIEW MODAL (WITH DOWNLOAD BUTTON INSIDE) */}
      {previewAttachment && (
        <div
          onClick={() => setPreviewAttachment(null)}
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-4xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Paperclip className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white truncate">
                  {previewAttachment.name}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewAttachment.dataUrl}
                  download={previewAttachment.name}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(null)}
                  className="p-1.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-200 cursor-pointer"
                  title="Close Preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-velaza-50/70 dark:bg-neutral-950 p-4 flex items-center justify-center min-h-[280px]">
              {previewAttachment.mimeType?.startsWith('image/') ||
              previewAttachment.dataUrl?.startsWith('data:image/') ||
              /\.(png|jpe?g|gif|webp|svg)$/i.test(
                previewAttachment.name || ''
              ) ? (
                <img
                  src={previewAttachment.dataUrl}
                  alt={previewAttachment.name}
                  className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-md"
                />
              ) : previewAttachment.mimeType === 'application/pdf' ||
                /\.pdf$/i.test(previewAttachment.name || '') ? (
                <iframe
                  title={previewAttachment.name}
                  src={previewAttachment.dataUrl}
                  className="w-full h-[72vh] rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white"
                />
              ) : (
                <div className="text-center space-y-3 py-12">
                  <FileCheck2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <p className="text-sm font-bold text-velaza-900 dark:text-white">
                    {previewAttachment.name}
                  </p>
                  <a
                    href={previewAttachment.dataUrl}
                    download={previewAttachment.name}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download File</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE-ONLY BOTTOM-RIGHT FLOATING + BUTTON WITH SMOOTH SPRING ANIMATION */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="sm:hidden fixed bottom-20 right-4 z-40">
            <AnimatePresence>
              {isMobileFabMenuOpen && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="fixed inset-0 bg-black/30 backdrop-blur-[1px] z-40"
                    onClick={() => setIsMobileFabMenuOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 12 }}
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 28,
                    }}
                    className="absolute bottom-16 right-0 w-60 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl p-2 space-y-1 z-50 origin-bottom-right"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileFabMenuOpen(false);
                        openCreateClassView();
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-xs font-bold text-velaza-900 dark:text-white cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-emerald-600" />
                      <span>New Class</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileFabMenuOpen(false);
                        setFullScreenMode('ENROLL_STUDENTS');
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-xs font-bold text-velaza-900 dark:text-white cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 text-emerald-600" />
                      <span>Enroll Students</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileFabMenuOpen(false);
                        openCreateHomework();
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-xs font-bold text-velaza-900 dark:text-white cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-emerald-600" />
                      <span>Add Homework</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileFabMenuOpen(false);
                        setActiveTab('LESSON_PREP');
                        openCreateLessonPrep();
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-xs font-bold text-velaza-900 dark:text-white cursor-pointer"
                    >
                      <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                      <span>Submit Lesson Prep</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileFabMenuOpen(false);
                        setBadgeStudentId(
                          enrolledStudents[0]?.id || activeMembers[0]?.id || ''
                        );
                        setFullScreenMode('AWARD_BADGE');
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-xs font-bold text-velaza-900 dark:text-white cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-amber-500" />
                      <span>Award Badge</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileFabMenuOpen(false);
                        openExamMarksView();
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-xs font-bold text-velaza-900 dark:text-white cursor-pointer"
                    >
                      <Calculator className="w-4 h-4 text-emerald-600" />
                      <span>Enter Exam Marks</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileFabMenuOpen(false);
                        setAcademicDraft(effectiveAcademicConfig);
                        setFullScreenMode('ACADEMIC_YEAR');
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-2.5 text-xs font-bold text-velaza-900 dark:text-white cursor-pointer"
                    >
                      <Calendar className="w-4 h-4 text-indigo-500" />
                      <span>Academic Year &amp; Exams</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={() => setIsMobileFabMenuOpen(prev => !prev)}
              aria-label="Sunday School Quick Actions"
              title="New Class / Homework / Award Badge"
              className="w-14 h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 border-2 border-white dark:border-neutral-900 shadow-xl transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Plus
                className={`w-6 h-6 transition-transform duration-200 ${
                  isMobileFabMenuOpen ? 'rotate-45' : ''
                }`}
              />
            </button>
          </div>,
          document.body
        )}

      {/* BOTTOM FLOATING NOTIFICATION PILL */}
      <AnimatePresence>
        {examSyncBanner && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-velaza-900/95 dark:bg-emerald-600/95 text-white text-xs font-bold shadow-2xl border border-white/15 flex items-center gap-2.5 max-w-[92vw] sm:max-w-lg backdrop-blur-xl"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-white shrink-0" />
            <span className="truncate">{examSyncBanner}</span>
            <button
              type="button"
              onClick={() => setExamSyncBanner(null)}
              className="p-0.5 rounded-full hover:bg-white/15 text-white/80 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SundaySchoolManager;
