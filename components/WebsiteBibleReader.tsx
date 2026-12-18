import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Pause,
  Play,
  Search,
  Share2,
  SlidersHorizontal,
  Square,
  StickyNote,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALL_66_BIBLE_BOOKS,
  getBibleBookChapterCount,
} from './CertificatesManager';
import {
  APP_BIBLE_LANGUAGE_VERSIONS,
  getTranslatedBibleVerseText,
} from './PortalLivePreview';
import { PortalSubPageStyleConfig, PortalThemeTokens } from '../types';
import { StandardToggleSwitch } from './StandardUIControls';

export interface WebsiteBibleReaderProps {
  themeTokens: PortalThemeTokens;
  subPageStyle?: PortalSubPageStyleConfig;
  initialLang?: string;
  initialVersion?: string;
  initialSecondaryLang?: string;
  initialSecondaryVersion?: string;
  defaultParallel?: boolean;
  churchName: string;
  editable?: boolean;
  isSelected?: boolean;
  onSelectSubPage?: () => void;
  onFeedback?: (msg: string) => void;
}

interface VerseAnnotation {
  highlight?: string;
  bookmarked?: boolean;
  note?: string;
}

const HIGHLIGHT_SWATCHES = [
  { id: 'gold', label: 'Gold', bg: 'rgba(250, 204, 21, 0.30)', dot: '#EAB308' },
  { id: 'sage', label: 'Sage', bg: 'rgba(110, 231, 183, 0.28)', dot: '#10B981' },
  { id: 'sky', label: 'Sky', bg: 'rgba(125, 211, 252, 0.30)', dot: '#0EA5E9' },
  { id: 'rose', label: 'Rose', bg: 'rgba(253, 164, 175, 0.30)', dot: '#F43F5E' },
  { id: 'lavender', label: 'Lavender', bg: 'rgba(196, 181, 253, 0.32)', dot: '#8B5CF6' },
];

const STORAGE_KEY = 'church_website_bible_annotations_v1';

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

export const WebsiteBibleReader: React.FC<WebsiteBibleReaderProps> = ({
  themeTokens,
  subPageStyle,
  initialLang = 'English',
  initialVersion = 'KJV',
  initialSecondaryLang,
  initialSecondaryVersion,
  defaultParallel = false,
  churchName,
  editable = false,
  isSelected = false,
  onSelectSubPage,
  onFeedback,
}) => {
  const [primaryColor, paletteAccent, softSurface, pageSurface, inkColor] = themeTokens.palette;
  const accentColor = subPageStyle?.accentColor || paletteAccent;
  const sectionBg = subPageStyle?.backgroundColor || pageSurface;
  const isDarkSurface = isDarkHex(sectionBg);

  const [bibleLang, setBibleLang] = useState(initialLang);
  const [bibleVersion, setBibleVersion] = useState(initialVersion);
  const [bibleBook, setBibleBook] = useState('Psalms');
  const [bibleChapter, setBibleChapter] = useState(23);

  // Parallel Dual-Translation Comparison Mode (side-by-side on desktop, stacked on mobile)
  const [parallelEnabled, setParallelEnabled] = useState(defaultParallel);
  const [secondaryLang, setSecondaryLang] = useState(initialSecondaryLang || 'Tamil');
  const [secondaryVersion, setSecondaryVersion] = useState(initialSecondaryVersion || 'TA-OV');

  useEffect(() => {
    if (initialLang) setBibleLang(initialLang);
    if (initialVersion) setBibleVersion(initialVersion);
  }, [initialLang, initialVersion]);

  useEffect(() => {
    if (initialSecondaryLang && initialSecondaryVersion) {
      setSecondaryLang(initialSecondaryLang);
      setSecondaryVersion(initialSecondaryVersion);
      setParallelEnabled(true);
    } else if (defaultParallel === false && !initialSecondaryLang) {
      setParallelEnabled(false);
    }
  }, [initialSecondaryLang, initialSecondaryVersion, defaultParallel]);

  // Popover controls
  const [showBookPicker, setShowBookPicker] = useState(false);
  const [bookSearch, setBookSearch] = useState('');
  const [bookTestament, setBookTestament] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [showDisplaySettings, setShowDisplaySettings] = useState(false);
  const [showBookmarksDrawer, setShowBookmarksDrawer] = useState(false);

  // Reader Typography & Display Settings
  const [fontSizePx, setFontSizePx] = useState(18);
  const [readerFont, setReaderFont] = useState<'SERIF' | 'SANS' | 'CLASSIC'>('SERIF');
  const [showVerseNumbers, setShowVerseNumbers] = useState(true);
  const [showSectionHeadings, setShowSectionHeadings] = useState(true);
  const [readerTheme, setReaderTheme] = useState<'SITE' | 'WARM' | 'NIGHT'>('SITE');

  // Audio Bible Playback
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioRate, setAudioRate] = useState(1);
  const [activeAudioVerse, setActiveAudioVerse] = useState<number | null>(null);
  const audioIdxRef = useRef<number>(0);

  // Verse Annotations (Highlights, Bookmarks, Notes)
  const [annotations, setAnnotations] = useState<Record<string, VerseAnnotation>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [selectedVerseNum, setSelectedVerseNum] = useState<number | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(annotations));
    } catch {}
  }, [annotations]);

  const chaptersCount = getBibleBookChapterCount(bibleBook);
  const verses = useMemo(() => {
    const count = bibleBook === 'Psalms' && bibleChapter === 23 ? 6 : 10;
    return Array.from({ length: count }, (_, idx) => {
      const num = idx + 1;
      const primaryText = getTranslatedBibleVerseText(
        bibleBook,
        String(bibleChapter),
        String(num),
        bibleLang,
        bibleVersion
      );
      const secondaryText = getTranslatedBibleVerseText(
        bibleBook,
        String(bibleChapter),
        String(num),
        secondaryLang,
        secondaryVersion
      );
      return { num, primaryText, secondaryText };
    });
  }, [bibleBook, bibleChapter, bibleVersion, bibleLang, secondaryVersion, secondaryLang]);

  const stopAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
    setActiveAudioVerse(null);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    stopAudio();
    setSelectedVerseNum(null);
  }, [bibleBook, bibleChapter, bibleVersion]);

  const playFromVerse = (startIdx: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onFeedback?.('Audio narration is unavailable in this browser');
      return;
    }
    window.speechSynthesis.cancel();
    audioIdxRef.current = startIdx;
    setIsPlayingAudio(true);

    const speakNext = (idx: number) => {
      if (idx >= verses.length) {
        setIsPlayingAudio(false);
        setActiveAudioVerse(null);
        return;
      }
      const v = verses[idx];
      setActiveAudioVerse(v.num);
      const utter = new SpeechSynthesisUtterance(`${v.primaryText}`);
      utter.rate = audioRate;
      utter.onend = () => speakNext(idx + 1);
      utter.onerror = () => {
        setIsPlayingAudio(false);
        setActiveAudioVerse(null);
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext(startIdx);
  };

  const toggleAudio = () => {
    if (isPlayingAudio) {
      stopAudio();
    } else {
      playFromVerse(0);
    }
  };

  const verseKey = (num: number) => `${bibleBook}|${bibleChapter}|${num}`;

  const updateAnnotation = (num: number, patch: Partial<VerseAnnotation>) => {
    const key = verseKey(num);
    setAnnotations(prev => ({
      ...prev,
      [key]: { ...(prev[key] || {}), ...patch },
    }));
  };

  const filteredBooks = useMemo(() => {
    return ALL_66_BIBLE_BOOKS.filter((b, idx) => {
      if (bookTestament === 'OT' && idx >= 39) return false;
      if (bookTestament === 'NT' && idx < 39) return false;
      if (bookSearch.trim() && !b.name.toLowerCase().includes(bookSearch.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [bookTestament, bookSearch]);

  const bookmarkedList = useMemo(() => {
    return Object.entries(annotations)
      .filter(([, ann]) => ann.bookmarked || ann.note)
      .map(([key, ann]) => {
        const [book, chap, v] = key.split('|');
        return { key, book, chap: Number(chap), verse: Number(v), ann };
      });
  }, [annotations]);

  const cardBg =
    readerTheme === 'NIGHT'
      ? '#111418'
      : readerTheme === 'WARM'
      ? '#FAF6EE'
      : isDarkSurface
      ? 'rgba(255,255,255,0.05)'
      : '#FFFFFF';
  const cardInk =
    readerTheme === 'NIGHT'
      ? '#F1F5F9'
      : readerTheme === 'WARM'
      ? '#29221C'
      : isDarkSurface
      ? '#F8FAFC'
      : inkColor;
  const controlBg =
    readerTheme === 'NIGHT' || isDarkSurface ? 'rgba(255,255,255,0.08)' : softSurface;
  const borderColor =
    readerTheme === 'NIGHT' || isDarkSurface
      ? 'rgba(255,255,255,0.14)'
      : 'rgba(15,23,42,0.10)';

  const readerFontFamily =
    readerFont === 'SERIF'
      ? '"Lora", Georgia, serif'
      : readerFont === 'CLASSIC'
      ? '"Cormorant Garamond", Georgia, serif'
      : themeTokens.bodyFont;

  const goPrevChapter = () => {
    if (bibleChapter > 1) {
      setBibleChapter(c => c - 1);
      return;
    }
    const idx = ALL_66_BIBLE_BOOKS.findIndex(b => b.name === bibleBook);
    if (idx > 0) {
      const prevBook = ALL_66_BIBLE_BOOKS[idx - 1].name;
      setBibleBook(prevBook);
      setBibleChapter(getBibleBookChapterCount(prevBook));
    }
  };

  const goNextChapter = () => {
    if (bibleChapter < chaptersCount) {
      setBibleChapter(c => c + 1);
      return;
    }
    const idx = ALL_66_BIBLE_BOOKS.findIndex(b => b.name === bibleBook);
    if (idx >= 0 && idx < ALL_66_BIBLE_BOOKS.length - 1) {
      setBibleBook(ALL_66_BIBLE_BOOKS[idx + 1].name);
      setBibleChapter(1);
    }
  };

  return (
    <section
      onClick={e => {
        if (!editable) return;
        e.stopPropagation();
        onSelectSubPage?.();
      }}
      style={{
        backgroundColor: sectionBg,
        color: subPageStyle?.textColor || (isDarkSurface ? '#FFFFFF' : inkColor),
      }}
      className={`px-4 sm:px-8 py-10 sm:py-14 transition-all ${
        editable
          ? isSelected
            ? 'ring-2 ring-inset ring-teal-500'
            : 'hover:ring-1 hover:ring-inset hover:ring-teal-400/70 cursor-pointer'
          : ''
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Optional Page Hero Header */}
        {subPageStyle?.showHeroBanner !== false && (
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <div
                className="text-[11px] font-bold uppercase tracking-widest opacity-70"
                style={{ color: accentColor }}
              >
                {churchName} · Scripture Study
              </div>
              <h1
                className="text-3xl sm:text-4xl font-bold tracking-tight"
                style={{ fontFamily: themeTokens.headingFont }}
              >
                {subPageStyle?.heroTitle || 'Holy Bible'}
              </h1>
              <p className="text-sm opacity-75">
                {subPageStyle?.heroSubtitle ||
                  'Read, listen, compare translations, highlight, and take notes.'}
              </p>
            </div>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setShowBookmarksDrawer(prev => !prev);
              }}
              style={{ backgroundColor: controlBg, borderColor }}
              className="h-9 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90"
            >
              <Bookmark className="w-3.5 h-3.5" style={{ color: accentColor }} />
              <span>Saved ({bookmarkedList.length})</span>
            </button>
          </div>
        )}

        {/* Sticky Bible.com-Inspired Top Reader Bar */}
        <div
          onClick={e => e.stopPropagation()}
          style={{
            backgroundColor: cardBg,
            color: cardInk,
            borderColor,
            borderRadius: `${subPageStyle?.cardRadiusPx ?? 18}px`,
          }}
          className="border shadow-sm px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 relative z-20"
        >
          {/* Left: Canonical Book & Chapter Picker + Translation Picker */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Book & Chapter Pill Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowBookPicker(prev => !prev);
                  setShowDisplaySettings(false);
                }}
                style={{ backgroundColor: controlBg, borderColor }}
                className="h-9 px-3.5 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:opacity-90"
              >
                <BookOpen className="w-4 h-4" style={{ color: accentColor }} />
                <span>
                  {bibleBook} {bibleChapter}
                </span>
                <ChevronDown className="w-3.5 h-3.5 opacity-60" />
              </button>

              {/* Canonical Book & Chapter Popover */}
              {showBookPicker && (
                <div
                  style={{ backgroundColor: cardBg, color: cardInk, borderColor }}
                  className="absolute left-0 top-full mt-2 w-[320px] sm:w-[440px] rounded-2xl border shadow-2xl p-3.5 z-40 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <div
                      style={{ backgroundColor: controlBg, borderColor }}
                      className="flex-1 h-9 px-2.5 rounded-xl border flex items-center gap-2"
                    >
                      <Search className="w-3.5 h-3.5 opacity-55" />
                      <input
                        value={bookSearch}
                        onChange={e => setBookSearch(e.target.value)}
                        placeholder="Search 66 books..."
                        className="w-full bg-transparent text-xs outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBookPicker(false)}
                      className="h-9 w-9 rounded-xl flex items-center justify-center hover:bg-black/5"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'ALL', label: 'All Books' },
                      { id: 'OT', label: 'Old Testament' },
                      { id: 'NT', label: 'New Testament' },
                    ] as const).map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setBookTestament(tab.id)}
                        style={
                          bookTestament === tab.id
                            ? { backgroundColor: accentColor, color: '#FFFFFF' }
                            : { backgroundColor: controlBg }
                        }
                        className="h-7 rounded-lg text-[11px] font-semibold transition-colors"
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-12 gap-3 max-h-64">
                    <div className="col-span-7 overflow-y-auto pr-1 space-y-0.5 max-h-60 custom-scrollbar">
                      {filteredBooks.map(b => {
                        const active = b.name === bibleBook;
                        return (
                          <button
                            key={b.name}
                            type="button"
                            onClick={() => {
                              setBibleBook(b.name);
                              setBibleChapter(1);
                            }}
                            style={
                              active
                                ? { backgroundColor: accentColor, color: '#FFFFFF' }
                                : undefined
                            }
                            className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                              active ? 'font-bold' : 'hover:bg-black/5'
                            }`}
                          >
                            <span className="truncate">{b.name}</span>
                            <span className="text-[10px] opacity-65 tabular-nums">{b.chapters}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="col-span-5 overflow-y-auto max-h-60 pl-2 border-l custom-scrollbar" style={{ borderColor }}>
                      <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5">
                        Chapter
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {Array.from({ length: chaptersCount }, (_, i) => i + 1).map(c => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              setBibleChapter(c);
                              setShowBookPicker(false);
                            }}
                            style={
                              bibleChapter === c
                                ? { backgroundColor: accentColor, color: '#FFFFFF' }
                                : { backgroundColor: controlBg }
                            }
                            className="h-7 rounded-lg text-[11px] font-semibold tabular-nums hover:opacity-85"
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Language + Primary Translation */}
            <select
              value={bibleLang}
              onChange={e => {
                const nextLang = e.target.value;
                setBibleLang(nextLang);
                const list =
                  APP_BIBLE_LANGUAGE_VERSIONS[nextLang] || APP_BIBLE_LANGUAGE_VERSIONS.English;
                setBibleVersion(list[0].code);
              }}
              style={{ backgroundColor: controlBg, color: cardInk, borderColor }}
              className="h-9 px-2.5 rounded-xl border text-xs font-semibold outline-none"
            >
              {Object.keys(APP_BIBLE_LANGUAGE_VERSIONS).map(lang => (
                <option key={lang} value={lang} className="text-slate-900">
                  {lang}
                </option>
              ))}
            </select>

            <select
              value={bibleVersion}
              onChange={e => setBibleVersion(e.target.value)}
              style={{ backgroundColor: controlBg, color: cardInk, borderColor }}
              className="h-9 px-2.5 rounded-xl border text-xs font-bold outline-none"
            >
              {(APP_BIBLE_LANGUAGE_VERSIONS[bibleLang] || APP_BIBLE_LANGUAGE_VERSIONS.English).map(
                v => (
                  <option key={v.code} value={v.code} className="text-slate-900">
                    {v.code}
                  </option>
                )
              )}
            </select>
          </div>

          {/* Right: Audio Bible + Parallel Compare + Font & Display Settings */}
          <div className="flex items-center gap-1.5">
            {/* Audio Controls */}
            <div
              style={{ backgroundColor: controlBg, borderColor }}
              className="h-9 rounded-xl border px-1.5 inline-flex items-center gap-1"
            >
              <button
                type="button"
                onClick={toggleAudio}
                style={isPlayingAudio ? { backgroundColor: accentColor, color: '#FFFFFF' } : undefined}
                className="h-7 px-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-85"
                title={isPlayingAudio ? 'Pause Audio Bible' : 'Listen to Chapter'}
              >
                {isPlayingAudio ? <Pause className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isPlayingAudio ? 'Listening' : 'Audio'}</span>
              </button>
              {isPlayingAudio && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setAudioRate(r => (r === 0.75 ? 1 : r === 1 ? 1.25 : r === 1.25 ? 1.5 : 0.75))
                    }
                    className="h-6 px-1.5 rounded text-[10px] font-bold tabular-nums hover:bg-black/5"
                    title="Playback speed"
                  >
                    {audioRate}x
                  </button>
                  <button
                    type="button"
                    onClick={stopAudio}
                    className="h-6 w-6 rounded flex items-center justify-center hover:bg-black/5"
                    title="Stop Audio"
                  >
                    <Square className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>

            {/* Parallel Side-by-Side Toggle */}
            <button
              type="button"
              onClick={() => setParallelEnabled(prev => !prev)}
              style={
                parallelEnabled
                  ? { backgroundColor: accentColor, color: '#FFFFFF', borderColor: accentColor }
                  : { backgroundColor: controlBg, borderColor }
              }
              className="h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
              title="Compare two translations side by side"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Parallel</span>
            </button>

            {/* Font & Display Settings Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowDisplaySettings(prev => !prev);
                  setShowBookPicker(false);
                }}
                style={{ backgroundColor: controlBg, borderColor }}
                className="h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
                title="Font & Display Settings"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Aa</span>
              </button>

              {showDisplaySettings && (
                <div
                  style={{ backgroundColor: cardBg, color: cardInk, borderColor }}
                  className="absolute right-0 top-full mt-2 w-72 rounded-2xl border shadow-2xl p-4 z-40 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Reader Display</span>
                    <button
                      type="button"
                      onClick={() => setShowDisplaySettings(false)}
                      className="p-1 rounded-lg hover:bg-black/5"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] opacity-75">
                      <span>Font Size</span>
                      <span className="font-mono tabular-nums">{fontSizePx}px</span>
                    </div>
                    <input
                      type="range"
                      min={14}
                      max={28}
                      value={fontSizePx}
                      onChange={e => setFontSizePx(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] opacity-75 block">Typeface</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: 'SERIF', label: 'Serif' },
                        { id: 'SANS', label: 'Sans' },
                        { id: 'CLASSIC', label: 'Classic' },
                      ] as const).map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setReaderFont(f.id)}
                          style={
                            readerFont === f.id
                              ? { backgroundColor: accentColor, color: '#FFFFFF' }
                              : { backgroundColor: controlBg }
                          }
                          className="h-8 rounded-lg text-xs font-semibold"
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] opacity-75 block">Reading Surface</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: 'SITE', label: 'Site' },
                        { id: 'WARM', label: 'Sepia' },
                        { id: 'NIGHT', label: 'Night' },
                      ] as const).map(t => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setReaderTheme(t.id)}
                          style={
                            readerTheme === t.id
                              ? { backgroundColor: accentColor, color: '#FFFFFF' }
                              : { backgroundColor: controlBg }
                          }
                          className="h-8 rounded-lg text-xs font-semibold"
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t" style={{ borderColor }}>
                    <div className="flex items-center justify-between text-xs">
                      <span>Show Verse Numbers</span>
                      <StandardToggleSwitch
                        checked={showVerseNumbers}
                        onChange={setShowVerseNumbers}
                        size="sm"
                        ariaLabel="Show Verse Numbers"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span>Show Chapter Headings</span>
                      <StandardToggleSwitch
                        checked={showSectionHeadings}
                        onChange={setShowSectionHeadings}
                        size="sm"
                        ariaLabel="Show Chapter Headings"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Parallel Translation Picker Strip */}
        {parallelEnabled && (
          <div
            onClick={e => e.stopPropagation()}
            style={{ backgroundColor: controlBg, borderColor }}
            className="rounded-xl border px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <span className="font-semibold opacity-80">Parallel Comparison Column:</span>
            <div className="flex items-center gap-2">
              <select
                value={secondaryLang}
                onChange={e => {
                  const nextLang = e.target.value;
                  setSecondaryLang(nextLang);
                  const list =
                    APP_BIBLE_LANGUAGE_VERSIONS[nextLang] || APP_BIBLE_LANGUAGE_VERSIONS.English;
                  setSecondaryVersion(list[0].code);
                }}
                style={{ backgroundColor: cardBg, color: cardInk, borderColor }}
                className="h-8 px-2.5 rounded-lg border text-xs font-semibold"
              >
                {Object.keys(APP_BIBLE_LANGUAGE_VERSIONS).map(lang => (
                  <option key={lang} value={lang} className="text-slate-900">
                    {lang}
                  </option>
                ))}
              </select>
              <select
                value={secondaryVersion}
                onChange={e => setSecondaryVersion(e.target.value)}
                style={{ backgroundColor: cardBg, color: cardInk, borderColor }}
                className="h-8 px-2.5 rounded-lg border text-xs font-bold"
              >
                {(APP_BIBLE_LANGUAGE_VERSIONS[secondaryLang] || APP_BIBLE_LANGUAGE_VERSIONS.English).map(
                  v => (
                    <option key={v.code} value={v.code} className="text-slate-900">
                      {v.label}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>
        )}

        {/* Saved Bookmarks & Notes Drawer */}
        {showBookmarksDrawer && (
          <div
            onClick={e => e.stopPropagation()}
            style={{ backgroundColor: cardBg, color: cardInk, borderColor }}
            className="rounded-2xl border p-4 space-y-2.5 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Saved Bookmarks & Study Notes</span>
              <button
                type="button"
                onClick={() => setShowBookmarksDrawer(false)}
                className="p-1 rounded hover:bg-black/5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {bookmarkedList.length === 0 ? (
              <div className="text-xs opacity-65 py-2">
                Click any verse while reading to highlight, bookmark, or add a personal note.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {bookmarkedList.map(item => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setBibleBook(item.book);
                      setBibleChapter(item.chap);
                      setSelectedVerseNum(item.verse);
                      setShowBookmarksDrawer(false);
                    }}
                    style={{ backgroundColor: controlBg, borderColor }}
                    className="p-2.5 rounded-xl border text-left space-y-1 hover:opacity-90"
                  >
                    <div className="text-xs font-bold" style={{ color: accentColor }}>
                      {item.book} {item.chap}:{item.verse}
                    </div>
                    {item.ann.note && <div className="text-[11px] opacity-80 line-clamp-2">{item.ann.note}</div>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Main Scripture Reading Card */}
        <div
          onClick={e => e.stopPropagation()}
          style={{
            backgroundColor: cardBg,
            color: cardInk,
            borderColor,
            borderRadius: `${subPageStyle?.cardRadiusPx ?? 20}px`,
          }}
          className="border shadow-sm p-6 sm:p-10 space-y-6"
        >
          {showSectionHeadings && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b" style={{ borderColor }}>
              <div>
                <h2
                  className="text-2xl sm:text-3xl font-bold"
                  style={{ fontFamily: themeTokens.headingFont }}
                >
                  {bibleBook} {bibleChapter}
                </h2>
                <div className="text-xs opacity-65 mt-0.5">
                  {bibleLang} · {bibleVersion}
                  {parallelEnabled ? `  |  ${secondaryLang} · ${secondaryVersion}` : ''} · Click any verse for highlights & notes
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goPrevChapter}
                  style={{ backgroundColor: controlBg, borderColor }}
                  className="h-8 w-8 rounded-lg border flex items-center justify-center hover:opacity-85"
                  title="Previous Chapter"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goNextChapter}
                  style={{ backgroundColor: controlBg, borderColor }}
                  className="h-8 w-8 rounded-lg border flex items-center justify-center hover:opacity-85"
                  title="Next Chapter"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Verses Stream (Single or Parallel Side-by-Side) */}
          <div className="space-y-3">
            {verses.map(v => {
              const ann = annotations[verseKey(v.num)] || {};
              const isVerseSelected = selectedVerseNum === v.num;
              const isSpoken = activeAudioVerse === v.num;
              const highlightObj = HIGHLIGHT_SWATCHES.find(h => h.id === ann.highlight);

              return (
                <div key={v.num} className="space-y-2">
                  <div
                    onClick={() => {
                      const next = isVerseSelected ? null : v.num;
                      setSelectedVerseNum(next);
                      setShowNoteInput(false);
                      setEditingNoteText(ann.note || '');
                    }}
                    style={{
                      backgroundColor: isSpoken
                        ? `${accentColor}22`
                        : highlightObj
                        ? highlightObj.bg
                        : undefined,
                      borderColor: isVerseSelected ? accentColor : 'transparent',
                      fontFamily: readerFontFamily,
                      fontSize: `${fontSizePx}px`,
                      lineHeight: 1.75,
                    }}
                    className={`rounded-xl px-3 py-2 border transition-all cursor-pointer ${
                      isVerseSelected ? 'shadow-sm' : 'hover:bg-black/[0.03]'
                    }`}
                  >
                    {parallelEnabled ? (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                        <div>
                          <div className="text-[10px] font-sans font-bold uppercase tracking-wider opacity-55 mb-0.5">
                            {bibleLang} · {bibleVersion}
                          </div>
                          {showVerseNumbers && (
                            <sup className="font-sans font-bold text-xs mr-1.5 opacity-60">{v.num}</sup>
                          )}
                          <span>{v.primaryText}</span>
                        </div>
                        <div className="pt-3 border-t lg:pt-0 lg:border-t-0 lg:border-l lg:pl-6" style={{ borderColor }}>
                          <div className="text-[10px] font-sans font-bold uppercase tracking-wider opacity-55 mb-0.5">
                            {secondaryLang} · {secondaryVersion}
                          </div>
                          {showVerseNumbers && (
                            <sup className="font-sans font-bold text-xs mr-1.5 opacity-60">{v.num}</sup>
                          )}
                          <span>{v.secondaryText}</span>
                        </div>
                      </div>
                    ) : (
                      <p>
                        {showVerseNumbers && (
                          <sup
                            className="font-sans font-bold text-xs mr-1.5 opacity-60"
                            style={isSpoken ? { color: accentColor, opacity: 1 } : undefined}
                          >
                            {v.num}
                          </sup>
                        )}
                        <span>{v.primaryText}</span>
                        {ann.bookmarked && (
                          <Bookmark
                            className="inline-block w-3.5 h-3.5 ml-1.5 align-middle"
                            style={{ color: accentColor, fill: accentColor }}
                          />
                        )}
                      </p>
                    )}

                    {ann.note && (
                      <div
                        className="mt-2 px-3 py-1.5 rounded-lg text-xs font-sans flex items-start gap-2"
                        style={{ backgroundColor: controlBg }}
                      >
                        <StickyNote className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: accentColor }} />
                        <span className="opacity-85">{ann.note}</span>
                      </div>
                    )}
                  </div>

                  {/* Interactive Verse Action Bar (Bible.com-inspired) */}
                  {isVerseSelected && (
                    <div
                      style={{
                        backgroundColor: primaryColor,
                        color: '#FFFFFF',
                      }}
                      className="rounded-xl px-3 py-2 shadow-lg flex flex-wrap items-center justify-between gap-2 text-xs font-sans animate-fade-in"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold mr-1">
                          {bibleBook} {bibleChapter}:{v.num}
                        </span>
                        {HIGHLIGHT_SWATCHES.map(sw => (
                          <button
                            key={sw.id}
                            type="button"
                            onClick={() =>
                              updateAnnotation(v.num, {
                                highlight: ann.highlight === sw.id ? undefined : sw.id,
                              })
                            }
                            style={{ backgroundColor: sw.dot }}
                            className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${
                              ann.highlight === sw.id ? 'border-white scale-110' : 'border-white/30'
                            }`}
                            title={`Highlight ${sw.label}`}
                          />
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            updateAnnotation(v.num, { bookmarked: !ann.bookmarked });
                            onFeedback?.(ann.bookmarked ? 'Bookmark removed' : 'Verse bookmarked');
                          }}
                          className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1 font-semibold ${
                            ann.bookmarked ? 'bg-white text-slate-900' : 'bg-white/12 hover:bg-white/20'
                          }`}
                        >
                          <Bookmark className="w-3 h-3" />
                          <span>{ann.bookmarked ? 'Saved' : 'Bookmark'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowNoteInput(prev => !prev);
                            setEditingNoteText(ann.note || '');
                          }}
                          className="h-7 px-2.5 rounded-lg bg-white/12 hover:bg-white/20 inline-flex items-center gap-1 font-semibold"
                        >
                          <StickyNote className="w-3 h-3" />
                          <span>Note</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => playFromVerse(v.num - 1)}
                          className="h-7 px-2.5 rounded-lg bg-white/12 hover:bg-white/20 inline-flex items-center gap-1 font-semibold"
                        >
                          <Play className="w-3 h-3" />
                          <span>Listen</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const quote = `"${v.primaryText}" — ${bibleBook} ${bibleChapter}:${v.num} (${bibleVersion})`;
                            navigator.clipboard?.writeText(quote).catch(() => {});
                            onFeedback?.('Verse copied to clipboard');
                          }}
                          className="h-7 px-2.5 rounded-lg bg-white/12 hover:bg-white/20 inline-flex items-center gap-1 font-semibold"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const quote = `"${v.primaryText}" — ${bibleBook} ${bibleChapter}:${v.num} (${bibleVersion})`;
                            if (navigator.share) {
                              navigator.share({ title: `${bibleBook} ${bibleChapter}:${v.num}`, text: quote }).catch(() => {});
                            } else {
                              navigator.clipboard?.writeText(quote).catch(() => {});
                              onFeedback?.('Shareable verse copied');
                            }
                          }}
                          className="h-7 px-2.5 rounded-lg bg-white/12 hover:bg-white/20 inline-flex items-center gap-1 font-semibold"
                        >
                          <Share2 className="w-3 h-3" />
                          <span>Share</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {isVerseSelected && showNoteInput && (
                    <div
                      style={{ backgroundColor: controlBg, borderColor }}
                      className="rounded-xl border p-3 flex flex-col sm:flex-row gap-2 font-sans"
                    >
                      <input
                        value={editingNoteText}
                        onChange={e => setEditingNoteText(e.target.value)}
                        placeholder={`Add your personal reflection on ${bibleBook} ${bibleChapter}:${v.num}...`}
                        className="flex-1 h-9 px-3 rounded-lg bg-white text-slate-900 border border-slate-200 text-xs outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateAnnotation(v.num, { note: editingNoteText.trim() || undefined });
                          setShowNoteInput(false);
                          onFeedback?.('Study note saved');
                        }}
                        style={{ backgroundColor: accentColor, color: '#FFFFFF' }}
                        className="h-9 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Save Note
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Bottom Chapter Navigation */}
          <div className="pt-5 border-t flex items-center justify-between" style={{ borderColor }}>
            <button
              type="button"
              onClick={goPrevChapter}
              style={{ backgroundColor: controlBg, borderColor }}
              className="h-9 px-4 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-85"
            >
              <ChevronLeft className="w-4 h-4" /> Previous Chapter
            </button>
            <span className="text-xs font-semibold opacity-65">
              {bibleBook} · Chapter {bibleChapter} of {chaptersCount}
            </span>
            <button
              type="button"
              onClick={goNextChapter}
              style={{ backgroundColor: accentColor, color: '#FFFFFF' }}
              className="h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90"
            >
              Next Chapter <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
