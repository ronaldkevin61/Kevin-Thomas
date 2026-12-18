import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Music,
  Plus,
  Search,
  Calendar,
  Clock,
  Users,
  ArrowLeft,
  Check,
  X,
  Trash2,
  Edit3,
  Copy,
  Download,
  Upload,
  CheckCircle2,
  GripVertical,
  Smartphone,
  ListMusic,
  Sparkles,
  ExternalLink,
  FileText,
  Paperclip,
  Link2,
  ChevronDown,
  ChevronUp,
  Eye,
  Wand2,
  Bookmark,
  Globe,
  CalendarOff,
  Award,
  FolderPlus,
} from 'lucide-react';
import {
  Member,
  ChurchTeam,
  ChurchEvent,
  ChurchEventVolunteer,
  ServicePlanItem,
  ServicePlanSlotItem,
  ServicePlanVolunteerSlot,
  TeamRoleDefinition,
  WorshipSongItem,
  WorshipSongSection,
  ComposerAttachment,
} from '../types';
import { PageTopActions } from './BulkActionSystem';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomTimePicker } from './CustomTimePicker';
import { CustomSelect } from './CustomSelect';
import ActionMenu from './ActionMenu';
import {
  DEFAULT_CHURCH_TEAMS,
  ROLE_SUGGESTIONS_BY_CATEGORY,
  ensureTeamRoleDefinitions,
} from './TeamsManager';
import {
  loadBlackoutDatesFromStorage,
  getMemberBlackoutConflict,
} from './BlackoutDatesManager';
import {
  formatAppDate as formatDateDisplay,
  formatAppTime,
  getMemberInitials,
  getMemberAvatarColor,
} from '../constants';

export const DEFAULT_WORSHIP_SONGS: WorshipSongItem[] = [
  {
    id: 'song_way_maker',
    title: 'Way Maker',
    artist: 'Sinach',
    defaultKey: 'G',
    bpm: 68,
    timeSignature: '4/4',
    language: 'English',
    ccliNumber: '7115744',
    tags: ['Worship', 'Faith', 'Miracles'],
    sections: [
      {
        id: 'wm_v1',
        label: 'Verse 1',
        lyrics:
          '[C]You are here, moving [G]in our midst\nI [D]worship You, I [Em]worship You\n[C]You are here, working [G]in this place\nI [D]worship You, I [Em]worship You',
      },
      {
        id: 'wm_ch',
        label: 'Chorus',
        lyrics:
          '[C]Way Maker, Miracle [G]Worker, Promise Keeper\n[D]Light in the darkness, my [Em]God, that is who You are',
      },
      {
        id: 'wm_br',
        label: 'Bridge',
        lyrics:
          '[C]Even when I don’t see it, You’re working\n[G]Even when I don’t feel it, You’re working\n[D]You never stop, You never stop [Em]working',
      },
    ],
  },
  {
    id: 'song_goodness_of_god',
    title: 'Goodness of God',
    artist: 'Bethel Music & Jenn Johnson',
    defaultKey: 'A',
    bpm: 63,
    timeSignature: '4/4',
    language: 'English',
    ccliNumber: '7117726',
    tags: ['Worship', 'Faithfulness', 'Testimony'],
    sections: [
      {
        id: 'gog_v1',
        label: 'Verse 1',
        lyrics:
          'I love You [A]Lord, oh Your [D]mercy never [A]fails me\nAll my [F#m]days, I’ve been [D]held in Your [E]hands\nFrom the moment that I [F#m]wake up, until I [D]lay my head\nI will [A]sing of the [E]goodness of [A]God',
      },
      {
        id: 'gog_ch',
        label: 'Chorus',
        lyrics:
          '[D]All my life You have been [A]faithful\n[D]All my life You have been [A]so, so [E]good\nWith every [D]breath that I am [A]able [F#m]\nI will [D]sing of the [E]goodness of [A]God',
      },
    ],
  },
  {
    id: 'song_10000_reasons',
    title: '10,000 Reasons (Bless the Lord)',
    artist: 'Matt Redman',
    defaultKey: 'G',
    bpm: 73,
    timeSignature: '4/4',
    language: 'English',
    ccliNumber: '6016351',
    tags: ['Praise', 'Thanksgiving', 'Opening'],
    sections: [
      {
        id: 'tr_ch',
        label: 'Chorus',
        lyrics:
          'Bless the [C]Lord, O my [G]soul, [D]O my [Em]soul\n[C]Worship His [G]holy [D]name\nSing like [C]never be[Em]fore, [C]O [D]my [Em]soul\nI’ll [C]worship Your [D]holy [G]name',
      },
      {
        id: 'tr_v1',
        label: 'Verse 1',
        lyrics:
          'The [C]sun comes [G]up, it’s a [D]new day [Em]dawning\n[C]It’s time to [G]sing Your [D]song a[Em]gain\nWhat[C]ever may [G]pass and what[D]ever lies be[Em]fore me\nLet me [C]be singing [G]when the [D]evening [G]comes',
      },
    ],
  },
  {
    id: 'song_how_great_is_our_god',
    title: 'How Great Is Our God',
    artist: 'Chris Tomlin',
    defaultKey: 'C',
    bpm: 78,
    timeSignature: '4/4',
    language: 'English',
    ccliNumber: '4348399',
    tags: ['Worship', 'Majesty', 'Congregational'],
    sections: [
      {
        id: 'hg_v1',
        label: 'Verse 1',
        lyrics:
          'The [C]splendor of the [Am]King, clothed in majes[F]ty\nLet all the earth re[G]joice, all the earth rejoice\nHe [C]wraps Himself in [Am]light, and darkness tries to [F]hide\nAnd trembles at His [G]voice, trembles at His voice',
      },
      {
        id: 'hg_ch',
        label: 'Chorus',
        lyrics:
          'How [C]great is our God, sing with me\nHow [Am]great is our God, and all will see\nHow [F]great, how [G]great is our [C]God',
      },
    ],
  },
  {
    id: 'song_build_my_life',
    title: 'Build My Life',
    artist: 'Pat Barrett',
    defaultKey: 'D',
    bpm: 70,
    timeSignature: '4/4',
    language: 'English',
    ccliNumber: '7070345',
    tags: ['Devotion', 'Surrender', 'Altar Call'],
    sections: [
      {
        id: 'bml_v1',
        label: 'Verse 1',
        lyrics:
          '[D]Worthy of every [G]song we could ever sing\n[D/F#]Worthy of all the [G]praise we could ever bring\n[D]Worthy of every [G]breath we could ever breathe\nWe live for [A]You',
      },
      {
        id: 'bml_ch',
        label: 'Chorus',
        lyrics:
          '[G]Holy, there is no one [Em]like You\nThere is none be[D]side You, open up my [Bm]eyes in wonder\n[G]Show me who You [Em]are and fill me\nWith Your heart and [D]lead me in Your love to [Bm]those around me',
      },
    ],
  },
  {
    id: 'song_what_a_beautiful_name',
    title: 'What A Beautiful Name',
    artist: 'Hillsong Worship',
    defaultKey: 'D',
    bpm: 68,
    timeSignature: '4/4',
    language: 'English',
    ccliNumber: '7068424',
    tags: ['Jesus', 'Communion', 'Worship'],
    sections: [
      {
        id: 'wbn_v1',
        label: 'Verse 1',
        lyrics:
          '[D]You were the Word at the beginning\nOne with [G]God the [Bm]Lord Most [A]High\n[Bm]Your hidden [A/C#]glory in cre[D]ation\nNow re[G]vealed in [Bm]You our [A]Christ',
      },
      {
        id: 'wbn_ch',
        label: 'Chorus',
        lyrics:
          'What a [D]beautiful Name it is, what a [A]beautiful Name it is\nThe [Bm]Name of [A]Jesus [G]Christ my King\nWhat a [D/F#]beautiful Name it is, nothing [A]compares to this\nWhat a [Bm]beautiful Name it [A]is, the [G]Name of Jesus',
      },
    ],
  },
  {
    id: 'song_great_are_you_lord',
    title: 'Great Are You Lord',
    artist: 'All Sons & Daughters',
    defaultKey: 'G',
    bpm: 48,
    timeSignature: '6/8',
    language: 'English',
    ccliNumber: '6460220',
    tags: ['Adoration', 'Breath', 'Worship'],
    sections: [
      {
        id: 'gayl_v1',
        label: 'Verse',
        lyrics:
          'You give [C]life, You are [Em]love\nYou bring [D]light to the darkness\nYou give [C]hope, You re[Em]store\nEvery [D]heart that is broken\n[C]Great are [Em]You, [D]Lord',
      },
      {
        id: 'gayl_ch',
        label: 'Chorus',
        lyrics:
          'It’s Your [C]breath in our [Em]lungs\nSo we [D]pour out our praise, we pour out our praise\nIt’s Your [C]breath in our [Em]lungs\nSo we [D]pour out our praise to You only',
      },
    ],
  },
  {
    id: 'song_cornerstone',
    title: 'Cornerstone',
    artist: 'Hillsong Worship',
    defaultKey: 'C',
    bpm: 71,
    timeSignature: '4/4',
    language: 'English',
    ccliNumber: '6158927',
    tags: ['Hymn', 'Faith', 'Foundation'],
    sections: [
      {
        id: 'cs_v1',
        label: 'Verse 1',
        lyrics:
          'My [C]hope is built on nothing less\nThan [F]Jesus’ blood and [G]righteousness\nI [Am]dare not trust the [F]sweetest frame\nBut [C]wholly [G]trust in [C]Jesus’ Name',
      },
      {
        id: 'cs_ch',
        label: 'Chorus',
        lyrics:
          '[F]Christ a[Am]lone, [G]Corner[C]stone\n[F]Weak made [Am]strong in the [G]Saviour’s [C]love\n[F]Through the [Am]storm, [G]He is [C]Lord\nLord of [F]all [G] [C]',
      },
    ],
  },
  {
    id: 'song_living_hope',
    title: 'Living Hope',
    artist: 'Phil Wickham',
    defaultKey: 'Eb',
    bpm: 72,
    timeSignature: '4/4',
    language: 'English',
    ccliNumber: '7106807',
    tags: ['Resurrection', 'Grace', 'Communion'],
    sections: [
      {
        id: 'lh_v1',
        label: 'Verse 1',
        lyrics:
          'How [Eb]great the chasm that [Bb]lay between us\nHow [Ab]high the mountain I [Cm]could not [Bb]climb\nIn [Eb]desperation, I [Bb]turned to heaven\nAnd [Ab]spoke Your [Bb]name into the [Eb]night',
      },
      {
        id: 'lh_ch',
        label: 'Chorus',
        lyrics:
          '[Ab]Halle[Eb]lujah, [Bb]praise the [Cm]One who set me [Ab]free\nHalle[Eb]lujah, [Bb]death has [Cm]lost its grip on [Ab]me\nYou have [Fm]broken every [Eb/G]chain, there’s sal[Ab]vation in Your [Cm]name\nJesus [Ab]Christ, my [Bb]living [Eb]hope',
      },
    ],
  },
  {
    id: 'song_amazing_grace_chains',
    title: 'Amazing Grace (My Chains Are Gone)',
    artist: 'Chris Tomlin',
    defaultKey: 'F',
    bpm: 60,
    timeSignature: '4/4',
    language: 'English',
    ccliNumber: '4768151',
    tags: ['Hymn', 'Grace', 'Salvation'],
    sections: [
      {
        id: 'ag_v1',
        label: 'Verse 1',
        lyrics:
          'A[F]mazing grace, how [Bb]sweet the [F]sound\nThat saved a wretch like [C]me\nI [F]once was lost, but [Bb]now I’m [F]found\nWas blind, but [C]now I [F]see',
      },
      {
        id: 'ag_ch',
        label: 'Chorus',
        lyrics:
          'My [Bb]chains are [F]gone, I’ve been set [Bb]free\nMy God, my [F]Savior has [C]ransomed me\nAnd [Bb]like a [F]flood His mercy [Dm]reigns\nUnending [Gm]love, a[C]mazing [F]grace',
      },
    ],
  },
];

const getNextSundayIso = () => {
  const d = new Date();
  const diff = (7 - d.getDay()) % 7;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
};

export const DEFAULT_SERVICE_PLANS: ServicePlanItem[] = [
  {
    id: 'sp_default_sunday_morning',
    title: 'Sunday Morning Worship Service',
    date: getNextSundayIso(),
    startTime: '09:30 AM',
    endTime: '11:30 AM',
    serviceCategory: 'SUNDAY_MORNING',
    themeOrSermonTitle: 'Walking in the Goodness of God',
    notes: 'Band soundcheck at 08:30 AM • Sanctuary doors open at 09:15 AM',
    slots: [
      {
        id: 'slot_def_1',
        timeLabel: '09:30 AM',
        durationMinutes: 6,
        type: 'WORSHIP_SONG',
        title: '10,000 Reasons (Bless the Lord)',
        songId: 'song_10000_reasons',
        songKey: 'G',
        songBpm: 73,
        leaderName: 'Pastor Kevin Thomas',
        notes: 'Congregational call to worship',
      },
      {
        id: 'slot_def_2',
        timeLabel: '09:36 AM',
        durationMinutes: 7,
        type: 'WORSHIP_SONG',
        title: 'Way Maker',
        songId: 'song_way_maker',
        songKey: 'G',
        songBpm: 68,
        leaderName: 'Pastor Kevin Thomas',
        notes: 'Flow into spontaneous chorus',
      },
      {
        id: 'slot_def_3',
        timeLabel: '09:43 AM',
        durationMinutes: 7,
        type: 'WORSHIP_SONG',
        title: 'Goodness of God',
        songId: 'song_goodness_of_god',
        songKey: 'A',
        songBpm: 63,
        leaderName: 'Sister Hannah Mathew',
      },
      {
        id: 'slot_def_4',
        timeLabel: '09:50 AM',
        durationMinutes: 10,
        type: 'PRAYER',
        title: 'Opening Intercessory Prayer & Welcome',
        leaderName: 'Elder Thomas Mathew',
      },
      {
        id: 'slot_def_5',
        timeLabel: '10:00 AM',
        durationMinutes: 10,
        type: 'ANNOUNCEMENT',
        title: 'Church Family News & Tithes / Offerings',
        leaderName: 'Brother Thomas George',
      },
      {
        id: 'slot_def_6',
        timeLabel: '10:10 AM',
        durationMinutes: 5,
        type: 'SCRIPTURE',
        title: 'Scripture Reading — Psalm 23:1-6',
        scriptureRef: 'Psalm 23:1-6',
      },
      {
        id: 'slot_def_7',
        timeLabel: '10:15 AM',
        durationMinutes: 40,
        type: 'SERMON',
        title: 'Walking in the Goodness of God',
        leaderName: 'Pastor Kevin Thomas',
      },
      {
        id: 'slot_def_8',
        timeLabel: '10:55 AM',
        durationMinutes: 15,
        type: 'ALTAR_CALL',
        title: 'Altar Call, Prayer & Benediction',
        songId: 'song_build_my_life',
        songKey: 'D',
        songBpm: 70,
        leaderName: 'Pastor Kevin Thomas',
      },
    ],
    volunteers: [],
    updatedAt: new Date().toISOString(),
  },
];

interface ServicePlanManagerProps {
  members: Member[];
  teams?: ChurchTeam[];
  onSaveTeams?: (teams: ChurchTeam[]) => void;
  onNavigateToTeams?: () => void;
  onNavigateToEvents?: () => void;
  onCreateNewEventInEventsPage?: () => void;
  events?: ChurchEvent[];
  onSaveEvents?: (events: ChurchEvent[]) => void;
  churchName: string;
  servicePlans: ServicePlanItem[];
  onSaveServicePlans: (plans: ServicePlanItem[]) => void;
  worshipSongs: WorshipSongItem[];
  onSaveWorshipSongs: (songs: WorshipSongItem[]) => void;
}

const MUSICAL_KEYS = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
];

const TIME_SIGNATURES = ['4/4', '3/4', '6/8', '2/4', '12/8'];

const SLOT_TYPES: {
  id: ServicePlanSlotItem['type'];
  label: string;
  badgeClass: string;
}[] = [
  {
    id: 'WORSHIP_SONG',
    label: 'Worship Song',
    badgeClass:
      'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
  },
  {
    id: 'PRAYER',
    label: 'Prayer & Intercession',
    badgeClass:
      'bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/30',
  },
  {
    id: 'SCRIPTURE',
    label: 'Scripture Reading',
    badgeClass:
      'bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-500/30',
  },
  {
    id: 'ANNOUNCEMENT',
    label: 'Announcements & Offering',
    badgeClass:
      'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  },
  {
    id: 'SERMON',
    label: 'Word / Sermon',
    badgeClass:
      'bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30',
  },
  {
    id: 'COMMUNION',
    label: 'Holy Communion',
    badgeClass:
      'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border-indigo-500/30',
  },
  {
    id: 'ALTAR_CALL',
    label: 'Altar Call & Benediction',
    badgeClass:
      'bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-500/30',
  },
  {
    id: 'OTHER',
    label: 'Special Item',
    badgeClass:
      'bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700',
  },
];

const BUILTIN_SERVICE_CATEGORIES: { value: string; label: string }[] = [
  { value: 'SUNDAY_MORNING', label: 'Sunday Morning Service' },
  { value: 'SUNDAY_EVENING', label: 'Sunday Evening Service' },
  { value: 'MIDWEEK', label: 'Midweek Service / Bible Study' },
  { value: 'YOUTH_SERVICE', label: 'Youth Worship Service' },
  { value: 'SPECIAL_SERVICE', label: 'Special Service' },
];

const BAND_ROLES = [
  'Worship Leader',
  'Lead Vocalist',
  'Backing Vocals',
  'Soprano / Choir',
  'Alto / Choir',
  'Tenor / Choir',
  'Acoustic Guitar',
  'Electric Guitar',
  'Keys / Piano',
  'Synth / Pads',
  'Bass Guitar',
  'Drums / Percussion',
  'FOH Sound Engineer',
  'Stage Lighting Operator',
  'Lyrics / ProPresenter / LED Wall',
  'Live Stream Director',
  'Camera Operator 1',
  'Camera Operator 2',
  'Sermon Speaker / Preacher',
  'Service Host / MC',
  'Head Usher',
  'Sanctuary Usher',
  'Communion Steward',
];

function transposeChordLine(text: string, semitones: number): string {
  if (!semitones) return text;
  const scale = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const normalizeMap: Record<string, string> = {
    Db: 'C#',
    'D#': 'Eb',
    Gb: 'F#',
    'G#': 'Ab',
    'A#': 'Bb',
  };
  return text.replace(/\[([A-G][#b]?)(.*?)\]/g, (_match, root, suffix) => {
    const normRoot = normalizeMap[root] || root;
    const idx = scale.indexOf(normRoot);
    if (idx === -1) return `[${root}${suffix}]`;
    const nextIdx = (idx + semitones + 120) % 12;
    return `[${scale[nextIdx]}${suffix}]`;
  });
}

function buildChordProFromSong(song: {
  title: string;
  artist?: string;
  defaultKey: string;
  bpm?: number;
  timeSignature?: string;
  ccliNumber?: string;
  sections: WorshipSongSection[];
}): string {
  const lines: string[] = [];
  if (song.title) lines.push(`{title: ${song.title}}`);
  if (song.artist) lines.push(`{artist: ${song.artist}}`);
  if (song.defaultKey) lines.push(`{key: ${song.defaultKey}}`);
  if (song.bpm) lines.push(`{tempo: ${song.bpm}}`);
  if (song.timeSignature) lines.push(`{time: ${song.timeSignature}}`);
  if (song.ccliNumber) lines.push(`{ccli: ${song.ccliNumber}}`);
  lines.push('');
  song.sections.forEach(sec => {
    lines.push(`{comment: ${sec.label}}`);
    lines.push(sec.lyrics);
    lines.push('');
  });
  return lines.join('\n').trim();
}

function parseChordProText(raw: string): {
  title?: string;
  artist?: string;
  defaultKey?: string;
  bpm?: string;
  timeSignature?: string;
  ccliNumber?: string;
  sections: WorshipSongSection[];
} {
  let title: string | undefined;
  let artist: string | undefined;
  let defaultKey: string | undefined;
  let bpm: string | undefined;
  let timeSignature: string | undefined;
  let ccliNumber: string | undefined;

  const sections: WorshipSongSection[] = [];
  let currentLabel = 'Verse 1';
  let currentLines: string[] = [];

  const flushSection = () => {
    const body = currentLines.join('\n').trim();
    if (body) {
      sections.push({
        id: `sec_${Date.now()}_${sections.length + 1}`,
        label: currentLabel,
        lyrics: body,
      });
    }
    currentLines = [];
  };

  raw.split(/\r?\n/).forEach(line => {
    const dirMatch = line.trim().match(/^\{([a-zA-Z_]+)(?::\s*(.*))?\}$/);
    if (dirMatch) {
      const tag = dirMatch[1].toLowerCase();
      const val = (dirMatch[2] || '').trim();
      if (tag === 'title' || tag === 't') title = val;
      else if (tag === 'artist' || tag === 'subtitle' || tag === 'st')
        artist = val;
      else if (tag === 'key') defaultKey = val;
      else if (tag === 'tempo' || tag === 'bpm') bpm = val;
      else if (tag === 'time') timeSignature = val;
      else if (tag === 'ccli') ccliNumber = val;
      else if (
        tag === 'comment' ||
        tag === 'c' ||
        tag === 'start_of_verse' ||
        tag === 'sov' ||
        tag === 'start_of_chorus' ||
        tag === 'soc' ||
        tag === 'start_of_bridge' ||
        tag === 'sob'
      ) {
        flushSection();
        currentLabel =
          val ||
          (tag.includes('chorus') || tag === 'soc'
            ? 'Chorus'
            : tag.includes('bridge') || tag === 'sob'
            ? 'Bridge'
            : `Verse ${sections.length + 1}`);
      } else if (
        tag === 'end_of_verse' ||
        tag === 'eov' ||
        tag === 'end_of_chorus' ||
        tag === 'eoc' ||
        tag === 'end_of_bridge' ||
        tag === 'eob'
      ) {
        flushSection();
      }
      return;
    }

    const bracketHeader = line
      .trim()
      .match(/^\[(Verse\s*\d*|Chorus\s*\d*|Bridge\s*\d*|Intro|Outro|Pre-Chorus)\]$/i);
    if (bracketHeader) {
      flushSection();
      currentLabel = bracketHeader[1];
      return;
    }

    currentLines.push(line);
  });

  flushSection();
  return {
    title,
    artist,
    defaultKey,
    bpm,
    timeSignature,
    ccliNumber,
    sections:
      sections.length > 0
        ? sections
        : [{ id: `sec_${Date.now()}_1`, label: 'Verse 1', lyrics: raw.trim() }],
  };
}

export const ServicePlanManager: React.FC<ServicePlanManagerProps> = ({
  members,
  teams = [],
  onSaveTeams,
  onNavigateToTeams,
  onNavigateToEvents,
  onCreateNewEventInEventsPage,
  events = [],
  onSaveEvents,
  churchName,
  servicePlans: propServicePlans,
  onSaveServicePlans,
  worshipSongs: propWorshipSongs,
  onSaveWorshipSongs,
}) => {
  // Ensure 10 complete worship songs and at least 1 default service plan are available
  const worshipSongs = useMemo(() => {
    if (!propWorshipSongs || propWorshipSongs.length === 0) {
      return DEFAULT_WORSHIP_SONGS;
    }
    const existingIds = new Set(propWorshipSongs.map(s => s.id));
    const existingTitles = new Set(
      propWorshipSongs.map(s => s.title.trim().toLowerCase())
    );
    const missingDefaults = DEFAULT_WORSHIP_SONGS.filter(
      ds =>
        !existingIds.has(ds.id) &&
        !existingTitles.has(ds.title.trim().toLowerCase())
    );
    return propWorshipSongs.length < 10
      ? [...propWorshipSongs, ...missingDefaults]
      : propWorshipSongs;
  }, [propWorshipSongs]);

  const servicePlans = useMemo(() => {
    if (!propServicePlans || propServicePlans.length === 0) {
      return DEFAULT_SERVICE_PLANS;
    }
    return propServicePlans;
  }, [propServicePlans]);

  // Seed defaults into persistent settings once if empty
  const seededOnceRef = useRef(false);
  useEffect(() => {
    if (seededOnceRef.current) return;
    seededOnceRef.current = true;
    if (!propWorshipSongs || propWorshipSongs.length < 10) {
      onSaveWorshipSongs(worshipSongs);
    }
    if (!propServicePlans || propServicePlans.length === 0) {
      onSaveServicePlans(servicePlans);
    }
  }, []);

  const effectiveTeams = useMemo(
    () => (teams && teams.length > 0 ? teams : DEFAULT_CHURCH_TEAMS),
    [teams]
  );

  const [activeTab, setActiveTab] = useState<
    'PLANS' | 'SONGS' | 'VOLUNTEERS' | 'SYNC'
  >('PLANS');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    () => servicePlans[0]?.id || ''
  );
  const [selectedSongId, setSelectedSongId] = useState<string>(
    () => worshipSongs[0]?.id || ''
  );
  const [transposeKey, setTransposeKey] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Drag-and-drop state for Service Order slots
  const [draggedSlotIndex, setDraggedSlotIndex] = useState<number | null>(null);
  const [dragOverSlotIndex, setDragOverSlotIndex] = useState<number | null>(
    null
  );

  // Custom Service Categories state
  const [customServiceCategories, setCustomServiceCategories] = useState<
    string[]
  >(() => {
    try {
      const raw = localStorage.getItem('cfb_custom_service_categories_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [isAddingCustomServiceCat, setIsAddingCustomServiceCat] =
    useState(false);
  const [newCustomServiceCat, setNewCustomServiceCat] = useState('');

  // Full-screen inline workspaces (never modal popups covering sidebar/hamburger)
  const [workspaceMode, setWorkspaceMode] = useState<
    'NONE' | 'EDIT_PLAN' | 'ADD_SLOT' | 'EDIT_SONG'
  >('NONE');

  // Create Service Plan Direct Dropdown Menu & Step State
  const [createPlanStep, setCreatePlanStep] = useState<
    'NEW_EVENT' | 'EXISTING_EVENT' | 'STANDALONE_PLAN' | 'CREATE_TEMPLATE'
  >('NEW_EVENT');
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [isMobileCreateMenuOpen, setIsMobileCreateMenuOpen] = useState(false);
  const createMenuRef = useRef<HTMLDivElement | null>(null);
  const [selectedCascadingEventId, setSelectedCascadingEventId] = useState<string>('');
  const [selectedCascadingDateIso, setSelectedCascadingDateIso] = useState<string>('');
  const [newEventLocation, setNewEventLocation] = useState('Main Sanctuary');
  const [newEventRecurrence, setNewEventRecurrence] = useState<'ONCE' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'>('WEEKLY');
  const [customRecurringDateByEv, setCustomRecurringDateByEv] = useState<
    Record<string, string>
  >({});
  const [selectedChTeamId, setSelectedChTeamId] = useState<string>('');
  const [addingPeopleForChRoleId, setAddingPeopleForChRoleId] = useState<string | null>(null);
  const [chAddPeopleSearch, setChAddPeopleSearch] = useState<string>('');
  const [isCreatingInlineTeam, setIsCreatingInlineTeam] = useState(false);
  const [inlineNewTeamName, setInlineNewTeamName] = useState('');

  // Role Card Drag-and-Drop Reordering + Custom Role Creation + Searchable Leader Combobox State
  const [draggedRoleCardIdx, setDraggedRoleCardIdx] = useState<number | null>(null);
  const [dragOverRoleCardIdx, setDragOverRoleCardIdx] = useState<number | null>(null);
  const [creatingCustomRoleForId, setCreatingCustomRoleForId] = useState<string | null>(null);
  const [newCustomRoleName, setNewCustomRoleName] = useState<string>('');
  const [customTeamRolesByCat, setCustomTeamRolesByCat] = useState<Record<string, string[]>>(() => {
    try {
      const raw = localStorage.getItem('cfb_custom_team_roles_by_cat_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [openLeaderComboKey, setOpenLeaderComboKey] = useState<string | null>(null);
  const [leaderComboQuery, setLeaderComboQuery] = useState<string>('');
  const [availabilitySentRoles, setAvailabilitySentRoles] = useState<Record<string, boolean>>({});
  const blackoutEntries = useMemo(() => loadBlackoutDatesFromStorage(), [activeTab, workspaceMode]);

  // Full 6-Section Event Creation State when creating a New Event from Service Setlist
  const [newEvCheckInEnabled, setNewEvCheckInEnabled] = useState<boolean>(true);
  const [newEvChildTagEnabled, setNewEvChildTagEnabled] = useState<boolean>(true);
  const [newEvRegistrationEnabled, setNewEvRegistrationEnabled] = useState<boolean>(false);
  const [newEvCapacity, setNewEvCapacity] = useState<string>('');
  const [newEvDonationsEnabled, setNewEvDonationsEnabled] = useState<boolean>(true);
  const [newEvDonationCategory, setNewEvDonationCategory] = useState<string>('Tithes & General Offering');

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        createMenuRef.current &&
        !createMenuRef.current.contains(e.target as Node)
      ) {
        setIsCreateMenuOpen(false);
      }
    };
    if (isCreateMenuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isCreateMenuOpen]);

  const formatMonthWeekLabel = (isoDate: string): string => {
    const d = new Date(`${isoDate}T12:00:00`);
    if (isNaN(d.getTime())) return isoDate;
    const monthName = d.toLocaleString('en-US', { month: 'long' });
    const year = d.getFullYear();
    const weekOfMonth = Math.ceil(d.getDate() / 7);
    const ord =
      weekOfMonth === 1
        ? '1st'
        : weekOfMonth === 2
          ? '2nd'
          : weekOfMonth === 3
            ? '3rd'
            : `${weekOfMonth}th`;
    return `${monthName} ${ord} Week, ${year}`;
  };

  // Template Creator State
  const [templateNameInput, setTemplateNameInput] = useState(
    'Sunday Morning Standard Template'
  );
  const [templateCategoryInput, setTemplateCategoryInput] =
    useState<ServicePlanItem['serviceCategory']>('SUNDAY_MORNING');
  const [templateStartTimeInput, setTemplateStartTimeInput] =
    useState('09:30 AM');
  const [templateEndTimeInput, setTemplateEndTimeInput] = useState('11:30 AM');
  const [templateSlotsDraft, setTemplateSlotsDraft] = useState<
    ServicePlanSlotItem[]
  >([]);
  const [newTplSlotTitle, setNewTplSlotTitle] = useState('');
  const [newTplSlotSection, setNewTplSlotSection] =
    useState('Praise & Worship');
  const [newTplSlotType, setNewTplSlotType] =
    useState<ServicePlanSlotItem['type']>('WORSHIP_SONG');
  const [newTplSlotDuration, setNewTplSlotDuration] = useState('10');

  // Team & Volunteers Drag-and-Drop State (Works on Mobile Touch + Desktop Mouse)
  const [volDragItem, setVolDragItem] = useState<{
    kind: 'MEMBER' | 'VOLUNTEER';
    memberId: string;
    memberName: string;
    volunteerId?: string;
    fromRole?: string;
    teamId?: string;
    teamName?: string;
  } | null>(null);
  const [volDropHoveredRole, setVolDropHoveredRole] = useState<string | null>(
    null
  );
  const [volTouchPointerPos, setVolTouchPointerPos] = useState<{
    x: number;
    y: number;
  } | null>(null);

  // Plan Form State
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planLinkedEventId, setPlanLinkedEventId] = useState<string>('');
  const [alsoCreateChurchEvent, setAlsoCreateChurchEvent] =
    useState<boolean>(false);
  const [planTitle, setPlanTitle] = useState('Sunday Morning Worship Service');
  const [planDate, setPlanDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [planStartTime, setPlanStartTime] = useState('09:30 AM');
  const [planEndTime, setPlanEndTime] = useState('11:30 AM');
  const [planCategory, setPlanCategory] =
    useState<ServicePlanItem['serviceCategory']>('SUNDAY_MORNING');
  const [planTheme, setPlanTheme] = useState('');
  const [planNotes, setPlanNotes] = useState('');

  // Slot Form State
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotType, setSlotType] =
    useState<ServicePlanSlotItem['type']>('WORSHIP_SONG');
  const [slotTitle, setSlotTitle] = useState('');
  const [slotTimeLabel, setSlotTimeLabel] = useState('09:30 AM');
  const [slotDuration, setSlotDuration] = useState('5');
  const [slotLeaderId, setSlotLeaderId] = useState('');
  const [slotLeaderName, setSlotLeaderName] = useState('');
  const [slotSongId, setSlotSongId] = useState('');
  const [slotSongKey, setSlotSongKey] = useState('G');
  const [slotSongBpm, setSlotSongBpm] = useState('72');
  const [slotScriptureRef, setSlotScriptureRef] = useState('');
  const [slotNotes, setSlotNotes] = useState('');

  // Song Form State
  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songKey, setSongKey] = useState('G');
  const [songBpm, setSongBpm] = useState('72');
  const [songTimeSig, setSongTimeSig] = useState('4/4');
  const [songLanguage, setSongLanguage] = useState('English');
  const [songCcli, setSongCcli] = useState('');
  const [songTags, setSongTags] = useState('Worship, Praise');
  const [songSections, setSongSections] = useState<WorshipSongSection[]>([
    {
      id: 'sec_1',
      label: 'Verse 1',
      lyrics: '',
    },
    {
      id: 'sec_2',
      label: 'Chorus',
      lyrics: '',
    },
  ]);
  const [songEditorMode, setSongEditorMode] = useState<'SECTIONS' | 'CHORDPRO'>(
    'SECTIONS'
  );
  const [songChordProRaw, setSongChordProRaw] = useState('');
  const [songAttachments, setSongAttachments] = useState<ComposerAttachment[]>(
    []
  );
  const songFileUploadRef = useRef<HTMLInputElement | null>(null);

  // Plan Filter & Expandable State + Templates
  const [planFilterTab, setPlanFilterTab] = useState<'ALL' | 'SINGLE' | 'RECURRING'>('ALL');
  const [expandedPlanIds, setExpandedPlanIds] = useState<Record<string, boolean>>(() => ({
    [servicePlans[0]?.id || 'sp_default_sunday']: true,
  }));
  const [serviceTemplates, setServiceTemplates] = useState<ServicePlanItem[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_service_plan_templates_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [planIsRecurring, setPlanIsRecurring] = useState<boolean>(false);
  const [slotSectionTitle, setSlotSectionTitle] = useState<string>('Praise & Worship');
  const [newSectionTitleInput, setNewSectionTitleInput] = useState<string>('');
  const [renamingSlotId, setRenamingSlotId] = useState<string | null>(null);
  const [renamingSlotTitle, setRenamingSlotTitle] = useState<string>('');

  // Song extra fields + Workspace Preview
  const [songDuration, setSongDuration] = useState<string>('05:00');
  const [songDescription, setSongDescription] = useState<string>('');
  const [songUrl, setSongUrl] = useState<string>('');
  const [isSongPreviewOpen, setIsSongPreviewOpen] = useState<boolean>(false);

  // Needed Positions / Open Slots state
  const [neededRoleInput, setNeededRoleInput] = useState<string>('Keys / Piano');
  const [neededCountInput, setNeededCountInput] = useState<string>('1');
  const [neededTeamIdInput, setNeededTeamIdInput] = useState<string>(
    () => effectiveTeams[0]?.id || 'team_worship'
  );

  // Volunteer assignment form (Connected with Church Teams + open to ANY church member)
  const [volTeamId, setVolTeamId] = useState<string>(
    () => effectiveTeams[0]?.id || 'team_worship'
  );
  const [volMemberId, setVolMemberId] = useState('');
  const [volRole, setVolRole] = useState(BAND_ROLES[0]);
  const [customRoleInput, setCustomRoleInput] = useState('');
  const [isCustomRoleMode, setIsCustomRoleMode] = useState(false);

  // Sync Tab State
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [importJsonText, setImportJsonText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedPlan = useMemo(
    () =>
      servicePlans.find(p => p.id === selectedPlanId) ||
      servicePlans[0] ||
      null,
    [servicePlans, selectedPlanId]
  );

  const selectedSong = useMemo(
    () =>
      worshipSongs.find(s => s.id === selectedSongId) ||
      worshipSongs[0] ||
      null,
    [worshipSongs, selectedSongId]
  );

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const activeEvents = useMemo(
    () => (events || []).filter(ev => !ev.isArchived),
    [events]
  );

  // Two-Way Sync helper: push ServicePlan volunteers to linked ChurchEvent
  const syncVolunteersToLinkedEvent = (
    eventId: string | undefined,
    planVols: ServicePlanVolunteerSlot[]
  ) => {
    if (!eventId || !onSaveEvents || !events) return;
    const targetEv = events.find(e => e.id === eventId);
    if (!targetEv) return;

    const syncedEvVols: ChurchEventVolunteer[] = planVols.map(v => ({
      id: v.id,
      memberId: v.memberId,
      name: v.memberName,
      teamId: v.teamId,
      teamName: v.teamName,
      role: v.role,
      status: v.status,
    }));

    onSaveEvents(
      events.map(ev =>
        ev.id === eventId ? { ...ev, volunteers: syncedEvVols } : ev
      )
    );
  };

  // Link active Service Plan to an existing Church Event and merge volunteers both ways
  const handleLinkPlanToEvent = (eventId: string) => {
    if (!selectedPlan) return;
    if (!eventId) {
      onSaveServicePlans(
        servicePlans.map(p =>
          p.id === selectedPlan.id
            ? {
                ...p,
                linkedEventId: undefined,
                updatedAt: new Date().toISOString(),
              }
            : p
        )
      );
      showToast('Unlinked Service Plan from Event');
      return;
    }

    const ev = activeEvents.find(e => e.id === eventId);
    if (!ev) return;

    // Merge volunteers from Event + Service Plan without duplicates
    const mergedVols = [...selectedPlan.volunteers];
    const seenKeys = new Set(
      mergedVols.map(v => `${v.memberId || v.memberName}_${v.role}`)
    );
    (ev.volunteers || []).forEach((evVol, idx) => {
      const key = `${evVol.memberId || evVol.name}_${evVol.role}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        mergedVols.push({
          id: evVol.id || `spvol_ev_${Date.now()}_${idx}`,
          teamId: evVol.teamId,
          teamName: evVol.teamName || 'Event Serving Team',
          role: evVol.role || 'Volunteer',
          memberId: evVol.memberId || '',
          memberName: evVol.name,
          status: evVol.status || 'CONFIRMED',
        });
      }
    });

    const updatedPlans = servicePlans.map(p =>
      p.id === selectedPlan.id
        ? {
            ...p,
            linkedEventId: ev.id,
            title: p.title || ev.title,
            date: ev.date || p.date,
            volunteers: mergedVols,
            updatedAt: new Date().toISOString(),
          }
        : p
    );
    onSaveServicePlans(updatedPlans);
    syncVolunteersToLinkedEvent(ev.id, mergedVols);
    showToast(`Linked with "${ev.title}" — Teams & Volunteers synced both ways!`);
  };

  const selectedVolTeam = useMemo(
    () => effectiveTeams.find(t => t.id === volTeamId) || null,
    [effectiveTeams, volTeamId]
  );

  const availableRolesForSelectedTeam = useMemo(() => {
    if (!selectedVolTeam) return BAND_ROLES;
    const catRoles =
      ROLE_SUGGESTIONS_BY_CATEGORY[selectedVolTeam.category] || [];
    const teamSpecificRoles = Object.values(
      selectedVolTeam.memberRoles || {}
    ).filter(Boolean);
    return Array.from(new Set([...catRoles, ...teamSpecificRoles, ...BAND_ROLES]));
  }, [selectedVolTeam]);

  const allServiceCategoryOptions = useMemo(() => {
    const customOpts = customServiceCategories.map(c => ({
      value: c,
      label: c,
    }));
    return [...BUILTIN_SERVICE_CATEGORIES, ...customOpts];
  }, [customServiceCategories]);

  const getServiceCategoryLabel = (catValue: string) => {
    const found = allServiceCategoryOptions.find(o => o.value === catValue);
    return found ? found.label : catValue;
  };

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return worshipSongs;
    return worshipSongs.filter(
      s =>
        s.title.toLowerCase().includes(q) ||
        (s.artist || '').toLowerCase().includes(q) ||
        s.defaultKey.toLowerCase().includes(q) ||
        (s.language || '').toLowerCase().includes(q) ||
        (s.tags || []).some(t => t.toLowerCase().includes(q))
    );
  }, [worshipSongs, searchQuery]);

  const showToast = (msg: string) => {
    setSyncToast(msg);
    window.setTimeout(() => setSyncToast(null), 3200);
  };

  // Compute Next N Upcoming Unscheduled Occurrence Dates for a Recurring Event
  const getNextUnscheduledOccurrences = (
    ev: ChurchEvent,
    count = 6
  ): string[] => {
    const scheduledDatesForEv = new Set(
      servicePlans
        .filter(p => p.linkedEventId === ev.id)
        .map(p => p.date)
    );
    const todayIso = new Date().toISOString().slice(0, 10);
    const baseIso =
      ev.date && ev.date >= todayIso ? ev.date : todayIso;
    const baseParts = (ev.date || todayIso).split('-').map(Number);
    const evStartObj =
      baseParts.length === 3
        ? new Date(baseParts[0], baseParts[1] - 1, baseParts[2])
        : new Date();
    const targetDayOfWeek = evStartObj.getDay();

    const results: string[] = [];
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    if (baseIso > todayIso) {
      const p = baseIso.split('-').map(Number);
      if (p.length === 3) {
        cursor.setFullYear(p[0], p[1] - 1, p[2]);
      }
    }

    const fmtIso = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    const rec = ev.recurrence || 'WEEKLY';
    if (rec === 'WEEKLY' || rec === 'BIWEEKLY') {
      // Advance cursor to matching weekday
      while (cursor.getDay() !== targetDayOfWeek) {
        cursor.setDate(cursor.getDate() + 1);
      }
      const stepDays = rec === 'BIWEEKLY' ? 14 : 7;
      let safety = 0;
      while (results.length < count && safety < 52) {
        const iso = fmtIso(cursor);
        if (!scheduledDatesForEv.has(iso)) {
          results.push(iso);
        }
        cursor.setDate(cursor.getDate() + stepDays);
        safety++;
      }
    } else if (rec === 'MONTHLY') {
      const targetDayOfMonth = evStartObj.getDate();
      let safety = 0;
      while (results.length < count && safety < 24) {
        const candidate = new Date(
          cursor.getFullYear(),
          cursor.getMonth() + safety,
          targetDayOfMonth
        );
        const iso = fmtIso(candidate);
        if (iso >= todayIso && !scheduledDatesForEv.has(iso)) {
          results.push(iso);
        }
        safety++;
      }
    } else {
      // DAILY or CUSTOM
      let safety = 0;
      while (results.length < count && safety < 60) {
        const iso = fmtIso(cursor);
        if (!scheduledDatesForEv.has(iso)) {
          results.push(iso);
        }
        cursor.setDate(cursor.getDate() + (rec === 'DAILY' ? 1 : 7));
        safety++;
      }
    }
    return results;
  };

  // Build Default Slots & Needed Positions for a Newly Created Service Plan
  const buildDefaultSlotsForPlan = (startTimeStr: string, themeStr?: string): ServicePlanSlotItem[] => [
    {
      id: `slot_${Date.now()}_1`,
      timeLabel: formatAppTime(startTimeStr) || '09:30 AM',
      durationMinutes: 10,
      type: 'PRAYER',
      title: 'Welcome & Opening Prayer',
      sectionTitle: 'Welcome & Opening',
    },
    {
      id: `slot_${Date.now()}_2`,
      timeLabel: '09:40 AM',
      durationMinutes: 15,
      type: 'WORSHIP_SONG',
      title: worshipSongs[0]?.title || 'Opening Praise & Worship',
      sectionTitle: 'Praise & Worship',
      songId: worshipSongs[0]?.id,
      songKey: worshipSongs[0]?.defaultKey || 'G',
      songBpm: worshipSongs[0]?.bpm || 72,
    },
    {
      id: `slot_${Date.now()}_3`,
      timeLabel: '10:00 AM',
      durationMinutes: 10,
      type: 'ANNOUNCEMENT',
      title: 'Church Announcements & Tithes',
      sectionTitle: 'Announcements',
    },
    {
      id: `slot_${Date.now()}_4`,
      timeLabel: '10:15 AM',
      durationMinutes: 40,
      type: 'SERMON',
      title: themeStr?.trim() || 'Sunday Message',
      sectionTitle: 'Sermon / Word',
    },
  ];

  const buildDefaultNeededPositions = () => [
    {
      id: `np_${Date.now()}_1`,
      teamId: effectiveTeams[0]?.id || 'team_worship',
      teamName: effectiveTeams[0]?.name || 'Worship & Choir',
      role: 'Lead Vocalist',
      countNeeded: 2,
    },
    {
      id: `np_${Date.now()}_2`,
      teamId: effectiveTeams[0]?.id || 'team_worship',
      teamName: effectiveTeams[0]?.name || 'Worship & Choir',
      role: 'Keys / Piano',
      countNeeded: 1,
    },
    {
      id: `np_${Date.now()}_3`,
      teamId: effectiveTeams[1]?.id || 'team_ushers',
      teamName: effectiveTeams[1]?.name || 'Welcome & Ushers',
      role: 'Sanctuary Usher',
      countNeeded: 3,
    },
  ];

  // Immediately Create & Open a Service Plan for a Selected Existing Event (and specific occurrence date)
  const handleSelectExistingEventForPlan = (
    ev: ChurchEvent,
    targetDateIso?: string
  ) => {
    const resolvedDate = targetDateIso || ev.date || getNextSundayIso();
    // Check if a plan already exists for this exact event + date
    const existingPlan = servicePlans.find(
      p => p.linkedEventId === ev.id && p.date === resolvedDate
    );
    if (existingPlan) {
      setSelectedPlanId(existingPlan.id);
      setExpandedPlanIds(prev => ({ ...prev, [existingPlan.id]: true }));
      setWorkspaceMode('NONE');
      setActiveTab('PLANS');
      showToast(`Opened existing Service Plan for ${ev.title} (${formatDateDisplay(resolvedDate)})`);
      return;
    }

    const isRecEv = Boolean(ev.recurrence && ev.recurrence !== 'ONCE');
    const initialVolsFromEvent: ServicePlanVolunteerSlot[] = (
      ev.volunteers || []
    ).map((v, idx) => ({
      id: `spvol_ev_${Date.now()}_${idx}`,
      teamId: v.teamId,
      teamName: v.teamName || 'Event Serving Team',
      role: v.role || 'Volunteer',
      memberId: v.memberId || '',
      memberName: v.name,
      status: v.status || 'CONFIRMED',
    }));

    const startFormatted = ev.startTime
      ? formatAppTime(ev.startTime)
      : '09:30 AM';
    const endFormatted = ev.endTime ? formatAppTime(ev.endTime) : '11:30 AM';

    const newPlan: ServicePlanItem = {
      id: `sp_${Date.now()}`,
      linkedEventId: ev.id,
      isRecurring: isRecEv,
      title: ev.title,
      date: resolvedDate,
      startTime: startFormatted,
      endTime: endFormatted,
      serviceCategory: 'SUNDAY_MORNING',
      themeOrSermonTitle: ev.description || undefined,
      slots: buildDefaultSlotsForPlan(startFormatted, ev.description),
      neededPositions: buildDefaultNeededPositions(),
      volunteers: initialVolsFromEvent,
      updatedAt: new Date().toISOString(),
    };

    onSaveServicePlans([newPlan, ...servicePlans]);
    setSelectedPlanId(newPlan.id);
    setExpandedPlanIds(prev => ({ ...prev, [newPlan.id]: true }));
    setWorkspaceMode('NONE');
    setActiveTab('PLANS');
    showToast(
      `Created Service Plan for "${ev.title}" on ${formatDateDisplay(resolvedDate)}!`
    );
  };

  // Open Create/Edit Plan directly in the selected mode (no intermediate chooser screen)
  const handleOpenCreatePlan = (
    initialStep: 'NEW_EVENT' | 'EXISTING_EVENT' | 'STANDALONE_PLAN' | 'CREATE_TEMPLATE' = 'NEW_EVENT'
  ) => {
    setIsCreateMenuOpen(false);
    setIsMobileCreateMenuOpen(false);
    if (initialStep === 'NEW_EVENT' && onCreateNewEventInEventsPage) {
      onCreateNewEventInEventsPage();
      return;
    }
    setEditingPlanId(null);
    setPlanLinkedEventId('');
    setAlsoCreateChurchEvent(initialStep === 'NEW_EVENT');
    setPlanIsRecurring(initialStep === 'NEW_EVENT');
    setNewEventLocation('Main Sanctuary');
    setNewEventRecurrence('WEEKLY');
    setPlanTitle('Sunday Morning Worship Service');
    setPlanDate(getNextSundayIso());
    setPlanStartTime('09:30 AM');
    setPlanEndTime('11:30 AM');
    setPlanCategory('SUNDAY_MORNING');
    setPlanTheme('');
    setPlanNotes('');
    setTemplateNameInput('Sunday Morning Standard Template');
    setTemplateCategoryInput('SUNDAY_MORNING');
    setTemplateStartTimeInput('09:30 AM');
    setTemplateEndTimeInput('11:30 AM');
    setTemplateSlotsDraft(buildDefaultSlotsForPlan('09:30 AM'));
    if (initialStep === 'EXISTING_EVENT' && activeEvents.length > 0) {
      const firstEv = activeEvents[0];
      setSelectedCascadingEventId(firstEv.id);
      const isRec = Boolean(firstEv.recurrence && firstEv.recurrence !== 'ONCE');
      const dates = isRec
        ? getNextUnscheduledOccurrences(firstEv, 12)
        : [firstEv.date || getNextSundayIso()];
      setSelectedCascadingDateIso(dates[0] || getNextSundayIso());
    }
    setCreatePlanStep(initialStep);
    setWorkspaceMode('EDIT_PLAN');
  };

  const handleOpenEditPlan = (plan: ServicePlanItem) => {
    setEditingPlanId(plan.id);
    setPlanLinkedEventId(plan.linkedEventId || '');
    setAlsoCreateChurchEvent(false);
    setPlanIsRecurring(Boolean(plan.isRecurring));
    setPlanTitle(plan.title);
    setPlanDate(plan.date);
    setPlanStartTime(plan.startTime);
    setPlanEndTime(plan.endTime || '11:30 AM');
    setPlanCategory(plan.serviceCategory);
    setPlanTheme(plan.themeOrSermonTitle || '');
    setPlanNotes(plan.notes || '');
    setCreatePlanStep('NEW_EVENT');
    setWorkspaceMode('EDIT_PLAN');
  };

  const handleSaveNewServiceTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateNameInput.trim()) return;
    const newTpl: ServicePlanItem = {
      id: `sptpl_${Date.now()}`,
      title: templateNameInput.trim(),
      templateName: templateNameInput.trim(),
      date: getNextSundayIso(),
      startTime: formatAppTime(templateStartTimeInput) || '09:30 AM',
      endTime: formatAppTime(templateEndTimeInput) || '11:30 AM',
      serviceCategory: templateCategoryInput,
      slots:
        templateSlotsDraft.length > 0
          ? templateSlotsDraft
          : buildDefaultSlotsForPlan(templateStartTimeInput),
      neededPositions: buildDefaultNeededPositions(),
      volunteers: [],
      updatedAt: new Date().toISOString(),
    };
    const next = [
      newTpl,
      ...serviceTemplates.filter(
        t => (t.templateName || t.title) !== newTpl.templateName
      ),
    ];
    setServiceTemplates(next);
    try {
      localStorage.setItem(
        'cfb_service_plan_templates_v1',
        JSON.stringify(next)
      );
    } catch {
      // ignore
    }
    setWorkspaceMode('NONE');
    showToast(`Created Service Template "${newTpl.templateName}"!`);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim()) return;

    let resolvedEventId = planLinkedEventId || undefined;
    let initialVolsFromEvent: ServicePlanVolunteerSlot[] = [];

    if (
      !editingPlanId &&
      !resolvedEventId &&
      createPlanStep === 'NEW_EVENT' &&
      onSaveEvents
    ) {
      const createdEvId = `ev_sp_${Date.now()}`;
      const newEv: ChurchEvent = {
        id: createdEvId,
        title: planTitle.trim(),
        category: getServiceCategoryLabel(planCategory),
        date: planDate,
        startTime: '09:30',
        endTime: '11:30',
        location: newEventLocation.trim() || 'Main Sanctuary',
        description: planTheme.trim() || planNotes.trim() || undefined,
        recurrence: planIsRecurring ? newEventRecurrence : 'ONCE',
        enableSelfCheckIn: newEvCheckInEnabled,
        enableChildParentTags: newEvChildTagEnabled,
        enableRegistration: newEvRegistrationEnabled,
        maxTickets: newEvCapacity ? parseInt(newEvCapacity, 10) || undefined : undefined,
        enableDonations: newEvDonationsEnabled,
        donationCategory: newEvDonationsEnabled ? newEvDonationCategory : undefined,
        attendees: [],
        volunteers: [],
        createdAt: new Date().toISOString(),
      };
      onSaveEvents([newEv, ...(events || [])]);
      resolvedEventId = createdEvId;
    } else if (resolvedEventId) {
      const matchedEv = activeEvents.find(ev => ev.id === resolvedEventId);
      if (matchedEv && (matchedEv.volunteers || []).length > 0) {
        initialVolsFromEvent = matchedEv.volunteers.map((v, idx) => ({
          id: v.id || `spvol_ev_${Date.now()}_${idx}`,
          teamId: v.teamId,
          teamName: v.teamName || 'Event Serving Team',
          role: v.role || 'Volunteer',
          memberId: v.memberId || '',
          memberName: v.name,
          status: v.status || 'CONFIRMED',
        }));
      }
    }

    if (editingPlanId) {
      const updated = servicePlans.map(p =>
        p.id === editingPlanId
          ? {
              ...p,
              linkedEventId: resolvedEventId,
              isRecurring: planIsRecurring,
              title: planTitle.trim(),
              date: planDate,
              startTime: formatAppTime(planStartTime) || '09:30 AM',
              endTime: formatAppTime(planEndTime) || '11:30 AM',
              serviceCategory: planCategory,
              themeOrSermonTitle: planTheme.trim() || undefined,
              notes: planNotes.trim() || undefined,
              volunteers:
                p.volunteers.length > 0 ? p.volunteers : initialVolsFromEvent,
              updatedAt: new Date().toISOString(),
            }
          : p
      );
      onSaveServicePlans(updated);
      const savedPlan = updated.find(p => p.id === editingPlanId);
      if (savedPlan && resolvedEventId) {
        syncVolunteersToLinkedEvent(resolvedEventId, savedPlan.volunteers);
      }
    } else {
      const newPlan: ServicePlanItem = {
        id: `sp_${Date.now()}`,
        linkedEventId: resolvedEventId,
        isRecurring: planIsRecurring,
        title: planTitle.trim(),
        date: planDate,
        startTime: formatAppTime(planStartTime) || '09:30 AM',
        endTime: formatAppTime(planEndTime) || '11:30 AM',
        serviceCategory: planCategory,
        themeOrSermonTitle: planTheme.trim() || undefined,
        notes: planNotes.trim() || undefined,
        slots: buildDefaultSlotsForPlan(planStartTime, planTheme),
        neededPositions: buildDefaultNeededPositions(),
        volunteers: initialVolsFromEvent,
        updatedAt: new Date().toISOString(),
      };
      onSaveServicePlans([newPlan, ...servicePlans]);
      setSelectedPlanId(newPlan.id);
      setExpandedPlanIds(prev => ({ ...prev, [newPlan.id]: true }));
    }
    setWorkspaceMode('NONE');
    setActiveTab('PLANS');
  };

  // Drag-and-Drop Assignment / Reassignment Handler for Team & Volunteers
  const handleDropVolunteerOntoRole = (
    targetRole: string,
    targetTeamId?: string,
    targetTeamName?: string,
    explicitDragItem?: typeof volDragItem
  ) => {
    const item = explicitDragItem || volDragItem;
    if (!selectedPlan || !item || !targetRole.trim()) return;

    if (item.kind === 'VOLUNTEER' && item.volunteerId) {
      // Reassign existing volunteer to targetRole
      const nextVolunteers = selectedPlan.volunteers.map(v =>
        v.id === item.volunteerId
          ? {
              ...v,
              role: targetRole,
              teamId: targetTeamId || v.teamId,
              teamName: targetTeamName || v.teamName,
            }
          : v
      );
      onSaveServicePlans(
        servicePlans.map(p =>
          p.id === selectedPlan.id
            ? {
                ...p,
                volunteers: nextVolunteers,
                updatedAt: new Date().toISOString(),
              }
            : p
        )
      );
      syncVolunteersToLinkedEvent(selectedPlan.linkedEventId, nextVolunteers);
      showToast(`Moved ${item.memberName} to ${targetRole}`);
    } else if (item.kind === 'MEMBER') {
      // Check if member is already assigned to this exact role
      const alreadyInRole = selectedPlan.volunteers.some(
        v =>
          v.memberId === item.memberId &&
          v.role.toLowerCase() === targetRole.toLowerCase()
      );
      if (alreadyInRole) {
        showToast(`${item.memberName} is already assigned to ${targetRole}`);
        setVolDragItem(null);
        setVolDropHoveredRole(null);
        setVolTouchPointerPos(null);
        return;
      }
      const newVol: ServicePlanVolunteerSlot = {
        id: `spvol_dnd_${Date.now()}`,
        teamId: targetTeamId || item.teamId || effectiveTeams[0]?.id,
        teamName:
          targetTeamName ||
          item.teamName ||
          effectiveTeams[0]?.name ||
          'Service Team',
        role: targetRole,
        memberId: item.memberId,
        memberName: item.memberName,
        status: 'CONFIRMED',
      };
      const nextVolunteers = [...selectedPlan.volunteers, newVol];
      onSaveServicePlans(
        servicePlans.map(p =>
          p.id === selectedPlan.id
            ? {
                ...p,
                volunteers: nextVolunteers,
                updatedAt: new Date().toISOString(),
              }
            : p
        )
      );
      syncVolunteersToLinkedEvent(selectedPlan.linkedEventId, nextVolunteers);
      showToast(`Assigned ${item.memberName} to ${targetRole}`);
    }

    setVolDragItem(null);
    setVolDropHoveredRole(null);
    setVolTouchPointerPos(null);
  };

  // Global Touch/Pointer Move & Up Listener for Mobile Drag-and-Drop in Team & Volunteers
  useEffect(() => {
    if (!volDragItem || !volTouchPointerPos) return;

    const resolveDropRoleAtPoint = (x: number, y: number) => {
      const el = document.elementFromPoint(x, y);
      const dropZone = el?.closest('[data-drop-role]') as HTMLElement | null;
      if (!dropZone) return null;
      return {
        role: dropZone.getAttribute('data-drop-role') || '',
        teamId: dropZone.getAttribute('data-drop-team-id') || undefined,
        teamName: dropZone.getAttribute('data-drop-team-name') || undefined,
      };
    };

    const handlePointerMove = (e: PointerEvent) => {
      setVolTouchPointerPos({ x: e.clientX, y: e.clientY });
      const hit = resolveDropRoleAtPoint(e.clientX, e.clientY);
      setVolDropHoveredRole(hit?.role || null);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      if (e.cancelable) e.preventDefault();
      setVolTouchPointerPos({ x: touch.clientX, y: touch.clientY });
      const hit = resolveDropRoleAtPoint(touch.clientX, touch.clientY);
      setVolDropHoveredRole(hit?.role || null);
    };

    const finishTouchDrag = (x?: number, y?: number) => {
      if (x !== undefined && y !== undefined) {
        const hit = resolveDropRoleAtPoint(x, y);
        if (hit && hit.role) {
          handleDropVolunteerOntoRole(
            hit.role,
            hit.teamId,
            hit.teamName,
            volDragItem
          );
          return;
        }
      } else if (volDropHoveredRole) {
        handleDropVolunteerOntoRole(
          volDropHoveredRole,
          undefined,
          undefined,
          volDragItem
        );
        return;
      }
      setVolDragItem(null);
      setVolDropHoveredRole(null);
      setVolTouchPointerPos(null);
    };

    const handlePointerUp = (e: PointerEvent) => {
      finishTouchDrag(e.clientX, e.clientY);
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const touch = e.changedTouches[0];
      finishTouchDrag(touch?.clientX, touch?.clientY);
    };

    const handleCancel = () => {
      setVolDragItem(null);
      setVolDropHoveredRole(null);
      setVolTouchPointerPos(null);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('touchend', handleTouchEnd);
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('touchcancel', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('touchcancel', handleCancel);
    };
  }, [volDragItem, volTouchPointerPos, volDropHoveredRole, selectedPlan]);

  const handleDeletePlan = (planId: string) => {
    const next = servicePlans.filter(p => p.id !== planId);
    onSaveServicePlans(next);
    if (selectedPlanId === planId) {
      setSelectedPlanId(next[0]?.id || '');
    }
  };

  const handleSavePlanAsTemplate = (plan: ServicePlanItem) => {
    const templateItem: ServicePlanItem = {
      ...plan,
      id: `sptpl_${Date.now()}`,
      templateName: `${plan.title} Template`,
    };
    const next = [templateItem, ...serviceTemplates.filter(t => t.title !== plan.title)];
    setServiceTemplates(next);
    try {
      localStorage.setItem('cfb_service_plan_templates_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast(`Saved "${plan.title}" as a reusable Service Template!`);
  };

  const handleApplyTemplateToPlan = (template: ServicePlanItem, targetPlan: ServicePlanItem) => {
    const clonedSlots: ServicePlanSlotItem[] = template.slots.map((s, idx) => ({
      ...s,
      id: `slot_tpl_${Date.now()}_${idx}`,
    }));
    const clonedNeeded = (template.neededPositions || []).map((np, idx) => ({
      ...np,
      id: `np_tpl_${Date.now()}_${idx}`,
    }));
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === targetPlan.id
          ? {
              ...p,
              slots: clonedSlots,
              neededPositions: clonedNeeded.length > 0 ? clonedNeeded : p.neededPositions,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    showToast(`Applied template "${template.templateName || template.title}" to ${targetPlan.title}!`);
  };

  // Open Create/Edit Slot
  const handleOpenAddSlot = (prefillSong?: WorshipSongItem, defaultSection?: string) => {
    setEditingSlotId(null);
    setSlotSectionTitle(defaultSection || 'Praise & Worship');
    if (prefillSong) {
      setSlotType('WORSHIP_SONG');
      setSlotTitle(prefillSong.title);
      setSlotSongId(prefillSong.id);
      setSlotSongKey(prefillSong.defaultKey);
      setSlotSongBpm(String(prefillSong.bpm || 72));
      setSlotDuration('6');
    } else {
      setSlotType('WORSHIP_SONG');
      setSlotTitle('');
      setSlotSongId('');
      setSlotSongKey('G');
      setSlotSongBpm('72');
      setSlotDuration('5');
    }
    setSlotTimeLabel(selectedPlan?.startTime || '09:30 AM');
    setSlotLeaderId('');
    setSlotLeaderName('');
    setSlotScriptureRef('');
    setSlotNotes('');
    setWorkspaceMode('ADD_SLOT');
  };

  const handleOpenEditSlot = (slot: ServicePlanSlotItem) => {
    setEditingSlotId(slot.id);
    setSlotSectionTitle(slot.sectionTitle || 'Praise & Worship');
    setSlotType(slot.type);
    setSlotTitle(slot.title);
    setSlotTimeLabel(slot.timeLabel || slot.timeSlot || '09:30 AM');
    setSlotDuration(String(slot.durationMinutes || 5));
    setSlotLeaderId(slot.leaderMemberId || '');
    setSlotLeaderName(slot.leaderName || '');
    setSlotSongId(slot.songId || '');
    setSlotSongKey(slot.songKey || 'G');
    setSlotSongBpm(String(slot.songBpm || 72));
    setSlotScriptureRef(slot.scriptureRef || '');
    setSlotNotes(slot.notes || '');
    setWorkspaceMode('ADD_SLOT');
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !slotTitle.trim()) return;
    const chosenMember = activeMembers.find(m => m.id === slotLeaderId);
    const resolvedLeaderName = chosenMember
      ? `${chosenMember.firstName || ''} ${chosenMember.lastName || ''}`.trim() ||
        chosenMember.name
      : slotLeaderName.trim() || undefined;

    const slotPayload: ServicePlanSlotItem = {
      id: editingSlotId || `slot_${Date.now()}`,
      timeLabel: formatAppTime(slotTimeLabel) || '09:30 AM',
      durationMinutes: Math.max(1, parseInt(slotDuration, 10) || 5),
      type: slotType,
      title: slotTitle.trim(),
      sectionTitle: slotSectionTitle.trim() || 'Praise & Worship',
      leaderMemberId: slotLeaderId || undefined,
      leaderName: resolvedLeaderName,
      songId: slotType === 'WORSHIP_SONG' ? slotSongId || undefined : undefined,
      songKey:
        slotType === 'WORSHIP_SONG' ? slotSongKey || undefined : undefined,
      songBpm:
        slotType === 'WORSHIP_SONG'
          ? parseInt(slotSongBpm, 10) || undefined
          : undefined,
      scriptureRef: slotScriptureRef.trim() || undefined,
      notes: slotNotes.trim() || undefined,
    };

    const nextSlots = editingSlotId
      ? selectedPlan.slots.map(s => (s.id === editingSlotId ? slotPayload : s))
      : [...selectedPlan.slots, slotPayload];

    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? { ...p, slots: nextSlots, updatedAt: new Date().toISOString() }
          : p
      )
    );
    setWorkspaceMode('NONE');
  };

  const handleInlineRenameSlot = (planId: string, slotId: string, newTitle: string) => {
    if (!newTitle.trim()) {
      setRenamingSlotId(null);
      return;
    }
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === planId
          ? {
              ...p,
              slots: p.slots.map(s =>
                s.id === slotId ? { ...s, title: newTitle.trim() } : s
              ),
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    setRenamingSlotId(null);
  };

  const handleReorderSlots = (fromIndex: number, toIndex: number) => {
    if (!selectedPlan || fromIndex === toIndex) return;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= selectedPlan.slots.length ||
      toIndex >= selectedPlan.slots.length
    ) {
      return;
    }
    const copy = [...selectedPlan.slots];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? { ...p, slots: copy, updatedAt: new Date().toISOString() }
          : p
      )
    );
  };

  const handleDeleteSlot = (slotId: string) => {
    if (!selectedPlan) return;
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? { ...p, slots: p.slots.filter(s => s.id !== slotId) }
          : p
      )
    );
  };

  // Song Create/Edit
  const handleOpenCreateSong = () => {
    setEditingSongId(null);
    setSongTitle('');
    setSongArtist('');
    setSongKey('G');
    setSongBpm('72');
    setSongTimeSig('4/4');
    setSongLanguage('English');
    setSongCcli('');
    setSongDuration('05:00');
    setSongDescription('');
    setSongUrl('');
    setSongTags('Worship');
    const defaultSections = [
      { id: `sec_${Date.now()}_1`, label: 'Verse 1', lyrics: '' },
      { id: `sec_${Date.now()}_2`, label: 'Chorus', lyrics: '' },
    ];
    setSongSections(defaultSections);
    setSongChordProRaw('');
    setSongAttachments([]);
    setSongEditorMode('SECTIONS');
    setWorkspaceMode('EDIT_SONG');
  };

  const handleOpenEditSong = (song: WorshipSongItem) => {
    setEditingSongId(song.id);
    setSongTitle(song.title);
    setSongArtist(song.artist || '');
    setSongKey(song.defaultKey || 'G');
    setSongBpm(String(song.bpm || 72));
    setSongTimeSig(song.timeSignature || '4/4');
    setSongLanguage(song.language || 'English');
    setSongCcli(song.ccliNumber || '');
    setSongDuration(song.duration || '05:00');
    setSongDescription(song.description || '');
    setSongUrl(song.url || '');
    setSongTags((song.tags || []).join(', '));
    const secs =
      song.sections.length > 0
        ? song.sections
        : [{ id: `sec_${Date.now()}_1`, label: 'Verse 1', lyrics: '' }];
    setSongSections(secs);
    setSongChordProRaw(
      song.chordProText ||
        buildChordProFromSong({
          title: song.title,
          artist: song.artist,
          defaultKey: song.defaultKey || 'G',
          bpm: song.bpm,
          timeSignature: song.timeSignature,
          ccliNumber: song.ccliNumber,
          sections: secs,
        })
    );
    setSongAttachments(song.attachments || []);
    setSongEditorMode('SECTIONS');
    setWorkspaceMode('EDIT_SONG');
  };

  const handleUploadSongFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      const lower = file.name.toLowerCase();
      const isTextOrChordPro =
        lower.endsWith('.cho') ||
        lower.endsWith('.chordpro') ||
        lower.endsWith('.pro') ||
        lower.endsWith('.chopro') ||
        lower.endsWith('.txt');

      if (isTextOrChordPro) {
        const textReader = new FileReader();
        textReader.onload = () => {
          if (typeof textReader.result === 'string') {
            const rawText = textReader.result;
            const parsed = parseChordProText(rawText);
            if (parsed.title) setSongTitle(parsed.title);
            else if (!songTitle.trim()) {
              setSongTitle(file.name.replace(/\.[^/.]+$/, ''));
            }
            if (parsed.artist) setSongArtist(parsed.artist);
            if (parsed.defaultKey) setSongKey(parsed.defaultKey);
            if (parsed.bpm) setSongBpm(parsed.bpm);
            if (parsed.timeSignature) setSongTimeSig(parsed.timeSignature);
            if (parsed.ccliNumber) setSongCcli(parsed.ccliNumber);
            if (parsed.sections.length > 0) setSongSections(parsed.sections);
            setSongChordProRaw(rawText);
            showToast(`Parsed ChordPro chart from "${file.name}"`);
          }
        };
        textReader.readAsText(file);
      }

      const dataUrlReader = new FileReader();
      dataUrlReader.onload = () => {
        if (typeof dataUrlReader.result === 'string') {
          setSongAttachments(prev => [
            ...prev,
            {
              id: `song_att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              type:
                file.type.includes('pdf') || file.name.toLowerCase().endsWith('.pdf')
                  ? 'PDF'
                  : 'IMAGE',
              mimeType: file.type || 'application/octet-stream',
              size: file.size,
              dataUrl: dataUrlReader.result as string,
            },
          ]);
        }
      };
      dataUrlReader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSaveSong = (e: React.FormEvent) => {
    e.preventDefault();
    let finalSections = songSections;
    let finalTitle = songTitle.trim();
    let finalArtist = songArtist.trim();
    let finalKey = songKey;
    let finalBpm = parseInt(songBpm, 10) || undefined;
    let finalTimeSig = songTimeSig || '4/4';
    let finalCcli = songCcli.trim() || undefined;

    if (songEditorMode === 'CHORDPRO' && songChordProRaw.trim()) {
      const parsed = parseChordProText(songChordProRaw);
      if (parsed.title && !finalTitle) finalTitle = parsed.title;
      if (parsed.artist && !finalArtist) finalArtist = parsed.artist;
      if (parsed.defaultKey) finalKey = parsed.defaultKey;
      if (parsed.bpm) finalBpm = parseInt(parsed.bpm, 10) || finalBpm;
      if (parsed.timeSignature) finalTimeSig = parsed.timeSignature;
      if (parsed.ccliNumber) finalCcli = parsed.ccliNumber;
      if (parsed.sections.length > 0) finalSections = parsed.sections;
    }

    if (!finalTitle) return;
    const filteredSecs = finalSections.filter(
      sec => sec.label.trim() || sec.lyrics.trim()
    );
    const payload: WorshipSongItem = {
      id: editingSongId || `song_${Date.now()}`,
      title: finalTitle,
      artist: finalArtist || undefined,
      defaultKey: finalKey,
      bpm: finalBpm,
      timeSignature: finalTimeSig,
      language: songLanguage.trim() || 'English',
      ccliNumber: finalCcli,
      duration: songDuration.trim() || undefined,
      description: songDescription.trim() || undefined,
      url: songUrl.trim() || undefined,
      tags: songTags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean),
      sections: filteredSecs,
      chordProText:
        songChordProRaw.trim() ||
        buildChordProFromSong({
          title: finalTitle,
          artist: finalArtist,
          defaultKey: finalKey,
          bpm: finalBpm,
          timeSignature: finalTimeSig,
          ccliNumber: finalCcli,
          sections: filteredSecs,
        }),
      attachments: songAttachments.length > 0 ? songAttachments : undefined,
      updatedAt: new Date().toISOString(),
    };

    if (editingSongId) {
      onSaveWorshipSongs(
        worshipSongs.map(s => (s.id === editingSongId ? payload : s))
      );
    } else {
      onSaveWorshipSongs([payload, ...worshipSongs]);
      setSelectedSongId(payload.id);
    }
    setWorkspaceMode('NONE');
  };

  const handleDeleteSong = (songId: string) => {
    const next = worshipSongs.filter(s => s.id !== songId);
    onSaveWorshipSongs(next);
    if (selectedSongId === songId) {
      setSelectedSongId(next[0]?.id || '');
    }
  };

  const handleQuickAddSongToActivePlan = (
    song: WorshipSongItem,
    chosenKey?: string
  ) => {
    if (!selectedPlan) return;
    const newSlot: ServicePlanSlotItem = {
      id: `slot_${Date.now()}`,
      timeLabel: selectedPlan.startTime || '09:30 AM',
      durationMinutes: 6,
      type: 'WORSHIP_SONG',
      title: song.title,
      songId: song.id,
      songKey: chosenKey || song.defaultKey,
      songBpm: song.bpm,
    };
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? {
              ...p,
              slots: [...p.slots, newSlot],
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    showToast(`Added "${song.title}" to ${selectedPlan.title}`);
  };

  // Volunteers (Connected with Teams + Open to ANY Member + Two-Way Event Sync)
  const handleAddVolunteer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !volMemberId) return;
    const mem = activeMembers.find(m => m.id === volMemberId);
    if (!mem) return;
    const fullName =
      `${mem.firstName || ''} ${mem.lastName || ''}`.trim() || mem.name;
    const finalRole =
      isCustomRoleMode && customRoleInput.trim()
        ? customRoleInput.trim()
        : volRole;
    const teamObj = effectiveTeams.find(t => t.id === volTeamId);

    const newVol: ServicePlanVolunteerSlot = {
      id: `spvol_${Date.now()}`,
      teamId: teamObj?.id,
      teamName: teamObj?.name || 'General Service Team',
      role: finalRole,
      memberId: mem.id,
      memberName: fullName,
      status: 'CONFIRMED',
    };
    const nextVolunteers = [...selectedPlan.volunteers, newVol];
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? {
              ...p,
              volunteers: nextVolunteers,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    syncVolunteersToLinkedEvent(selectedPlan.linkedEventId, nextVolunteers);
    setVolMemberId('');
    setCustomRoleInput('');
    setIsCustomRoleMode(false);
    showToast(`Assigned ${fullName} as ${finalRole}`);
  };

  const handleImportTeamMembersToPlan = (team: ChurchTeam) => {
    if (!selectedPlan) return;
    const existingMemberIds = new Set(
      selectedPlan.volunteers.map(v => v.memberId)
    );
    const teamMembers = activeMembers.filter(m =>
      (team.memberIds || []).includes(m.id)
    );
    if (teamMembers.length === 0) {
      showToast(`No members are currently in "${team.name}".`);
      return;
    }
    const catRoles =
      ROLE_SUGGESTIONS_BY_CATEGORY[team.category] || ['Team Member'];
    const addedSlots: ServicePlanVolunteerSlot[] = [];
    teamMembers.forEach((m, idx) => {
      if (existingMemberIds.has(m.id)) return;
      const fullName =
        `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name;
      const assignedRole =
        team.memberRoles?.[m.id] ||
        catRoles[idx % catRoles.length] ||
        'Serving Member';
      addedSlots.push({
        id: `spvol_${Date.now()}_${idx}`,
        teamId: team.id,
        teamName: team.name,
        role: assignedRole,
        memberId: m.id,
        memberName: fullName,
        status: 'CONFIRMED',
      });
    });

    if (addedSlots.length === 0) {
      showToast(`All members from "${team.name}" are already scheduled!`);
      return;
    }

    const nextVolunteers = [...selectedPlan.volunteers, ...addedSlots];
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? {
              ...p,
              volunteers: nextVolunteers,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    syncVolunteersToLinkedEvent(selectedPlan.linkedEventId, nextVolunteers);
    showToast(
      `Imported ${addedSlots.length} volunteer(s) from "${team.name}"!`
    );
  };

  const handleToggleVolunteerStatus = (volId: string) => {
    if (!selectedPlan) return;
    const order: ServicePlanVolunteerSlot['status'][] = [
      'CONFIRMED',
      'PENDING',
      'DECLINED',
    ];
    const nextVolunteers = selectedPlan.volunteers.map(v => {
      if (v.id !== volId) return v;
      const nextStatus = order[(order.indexOf(v.status) + 1) % order.length];
      return { ...v, status: nextStatus };
    });
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? {
              ...p,
              volunteers: nextVolunteers,
            }
          : p
      )
    );
    syncVolunteersToLinkedEvent(selectedPlan.linkedEventId, nextVolunteers);
  };

  const handleRemoveVolunteer = (volId: string) => {
    if (!selectedPlan) return;
    const nextVolunteers = selectedPlan.volunteers.filter(v => v.id !== volId);
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? {
              ...p,
              volunteers: nextVolunteers,
            }
          : p
      )
    );
    syncVolunteersToLinkedEvent(selectedPlan.linkedEventId, nextVolunteers);
  };

  // Add Needed Position / Open Slot
  const handleAddNeededPosition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !neededRoleInput.trim()) return;
    const count = Math.max(1, parseInt(neededCountInput, 10) || 1);
    const teamObj = effectiveTeams.find(t => t.id === neededTeamIdInput);
    const existingPositions = selectedPlan.neededPositions || [];
    const nextPositions = [
      ...existingPositions,
      {
        id: `np_${Date.now()}`,
        teamId: teamObj?.id,
        teamName: teamObj?.name || 'Service Team',
        role: neededRoleInput.trim(),
        countNeeded: count,
      },
    ];
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? {
              ...p,
              neededPositions: nextPositions,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    showToast(`Added open slot: ${neededRoleInput.trim()} (${count} needed)`);
  };

  const handleRemoveNeededPosition = (posId: string) => {
    if (!selectedPlan) return;
    const nextPositions = (selectedPlan.neededPositions || []).filter(
      np => np.id !== posId
    );
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? {
              ...p,
              neededPositions: nextPositions,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
  };

  // Auto-Schedule Volunteers by Matching Member Talent Tags, Respecting Blockout Dates & Past History
  const handleAutoScheduleByTalentTags = () => {
    if (!selectedPlan) return;
    const planDateIso = selectedPlan.date;

    // Calculate historical serving frequency across all plans
    const servingCountMap: Record<string, number> = {};
    servicePlans.forEach(plan => {
      plan.volunteers.forEach(v => {
        if (v.memberId) {
          servingCountMap[v.memberId] = (servingCountMap[v.memberId] || 0) + 1;
        }
      });
    });

    const alreadyAssignedIds = new Set(
      selectedPlan.volunteers.map(v => v.memberId)
    );

    const neededList =
      selectedPlan.neededPositions && selectedPlan.neededPositions.length > 0
        ? selectedPlan.neededPositions
        : [
            {
              id: 'np_auto_1',
              teamId: effectiveTeams[0]?.id,
              teamName: effectiveTeams[0]?.name || 'Worship & Choir',
              role: 'Lead Vocalist',
              countNeeded: 2,
            },
            {
              id: 'np_auto_2',
              teamId: effectiveTeams[0]?.id,
              teamName: effectiveTeams[0]?.name || 'Worship & Choir',
              role: 'Keys / Piano',
              countNeeded: 1,
            },
            {
              id: 'np_auto_3',
              teamId: effectiveTeams[0]?.id,
              teamName: effectiveTeams[0]?.name || 'Worship & Choir',
              role: 'Acoustic Guitar',
              countNeeded: 1,
            },
            {
              id: 'np_auto_4',
              teamId: effectiveTeams[0]?.id,
              teamName: effectiveTeams[0]?.name || 'Worship & Choir',
              role: 'Drums / Percussion',
              countNeeded: 1,
            },
            {
              id: 'np_auto_5',
              teamId: effectiveTeams[1]?.id,
              teamName: effectiveTeams[1]?.name || 'Welcome & Ushers',
              role: 'Sanctuary Usher',
              countNeeded: 2,
            },
          ];

    const doesMemberMatchRole = (member: Member, role: string, teamId?: string): boolean => {
      const rLower = role.toLowerCase();
      const tags = (member.talentTags || []).map(t => t.toLowerCase());
      const teamObj = effectiveTeams.find(t => t.id === teamId);
      const memberTeamRole = (teamObj?.memberRoles?.[member.id] || '').toLowerCase();

      // Check direct talentTag match first
      if (tags.length > 0) {
        if (
          rLower.includes('vocal') ||
          rLower.includes('choir') ||
          rLower.includes('soprano') ||
          rLower.includes('alto') ||
          rLower.includes('tenor') ||
          rLower.includes('worship leader')
        ) {
          return tags.some(
            t =>
              t.includes('sing') ||
              t.includes('vocal') ||
              t.includes('choir') ||
              t.includes('worship')
          );
        }
        if (rLower.includes('key') || rLower.includes('piano') || rLower.includes('synth')) {
          return tags.some(t => t.includes('key') || t.includes('piano'));
        }
        if (rLower.includes('guitar')) {
          return tags.some(t => t.includes('guitar'));
        }
        if (rLower.includes('bass')) {
          return tags.some(t => t.includes('bass'));
        }
        if (rLower.includes('drum') || rLower.includes('percussion')) {
          return tags.some(t => t.includes('drum') || t.includes('percussion'));
        }
        if (rLower.includes('sound') || rLower.includes('audio')) {
          return tags.some(t => t.includes('sound') || t.includes('audio'));
        }
        if (
          rLower.includes('media') ||
          rLower.includes('lyrics') ||
          rLower.includes('camera') ||
          rLower.includes('stream') ||
          rLower.includes('light')
        ) {
          return tags.some(
            t =>
              t.includes('media') ||
              t.includes('lyrics') ||
              t.includes('camera') ||
              t.includes('light')
          );
        }
        if (rLower.includes('usher') || rLower.includes('welcome') || rLower.includes('host')) {
          return tags.some(
            t => t.includes('usher') || t.includes('welcome') || t.includes('hospitality')
          );
        }
      }

      // Check team role match
      if (memberTeamRole && (memberTeamRole.includes(rLower) || rLower.includes(memberTeamRole))) {
        return true;
      }
      // Check if in target team
      if (teamObj && (teamObj.memberIds || []).includes(member.id) && tags.length === 0) {
        return true;
      }
      return false;
    };

    const newlyScheduled: ServicePlanVolunteerSlot[] = [];

    neededList.forEach(pos => {
      const currentFilledCount =
        selectedPlan.volunteers.filter(
          v => v.role.toLowerCase() === pos.role.toLowerCase()
        ).length +
        newlyScheduled.filter(
          v => v.role.toLowerCase() === pos.role.toLowerCase()
        ).length;

      const remainingNeeded = Math.max(0, pos.countNeeded - currentFilledCount);
      if (remainingNeeded === 0) return;

      // Filter eligible members: not blocked out on planDateIso, not already assigned, matching talent tag / role
      let candidates = activeMembers.filter(m => {
        if (alreadyAssignedIds.has(m.id)) return false;
        if ((m.blockoutDates || []).includes(planDateIso)) return false;
        return doesMemberMatchRole(m, pos.role, pos.teamId);
      });

      // Fallback to available team members without blockout dates if no strict tag match
      if (candidates.length === 0) {
        const teamObj = effectiveTeams.find(t => t.id === pos.teamId);
        candidates = activeMembers.filter(m => {
          if (alreadyAssignedIds.has(m.id)) return false;
          if ((m.blockoutDates || []).includes(planDateIso)) return false;
          if (( m.talentTags || []).length > 0) return false; // Don't assign a tagged singer to drums
          return teamObj ? (teamObj.memberIds || []).includes(m.id) : true;
        });
      }

      // Sort by lowest historical serving frequency so rotation is fair
      candidates.sort(
        (a, b) => (servingCountMap[a.id] || 0) - (servingCountMap[b.id] || 0)
      );

      candidates.slice(0, remainingNeeded).forEach((chosen, idx) => {
        alreadyAssignedIds.add(chosen.id);
        const fullName =
          `${chosen.firstName || ''} ${chosen.lastName || ''}`.trim() ||
          chosen.name;
        newlyScheduled.push({
          id: `spvol_auto_${Date.now()}_${pos.id}_${idx}`,
          teamId: pos.teamId,
          teamName: pos.teamName || 'Service Team',
          role: pos.role,
          memberId: chosen.id,
          memberName: fullName,
          status: 'CONFIRMED',
        });
      });
    });

    if (newlyScheduled.length === 0) {
      showToast(
        'All open positions are already filled or no available matching members without blockout dates.'
      );
      return;
    }

    const nextVolunteers = [...selectedPlan.volunteers, ...newlyScheduled];
    onSaveServicePlans(
      servicePlans.map(p =>
        p.id === selectedPlan.id
          ? {
              ...p,
              volunteers: nextVolunteers,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    syncVolunteersToLinkedEvent(selectedPlan.linkedEventId, nextVolunteers);
    showToast(
      `Auto-scheduled ${newlyScheduled.length} volunteer(s) matching Talent Tags & Blockout Dates!`
    );
  };

  // Sync Bundle for External Mobile Worship Charts App
  const syncBundleJson = useMemo(() => {
    const bundle = {
      schemaVersion: '1.0',
      appSource: 'ChurchFinBook_ServicePlan',
      churchName,
      exportedAt: new Date().toISOString(),
      servicePlans,
      worshipSongs,
    };
    return JSON.stringify(bundle, null, 2);
  }, [churchName, servicePlans, worshipSongs]);

  const handleCopySyncBundle = async () => {
    try {
      await navigator.clipboard.writeText(syncBundleJson);
      showToast('Copied Worship Charts JSON bundle to clipboard!');
    } catch {
      showToast('Unable to copy automatically — please download JSON file.');
    }
  };

  const handleDownloadSyncBundle = () => {
    const blob = new Blob([syncBundleJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `worship-charts-sync-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded Worship Charts JSON sync file!');
  };

  const handleImportSyncBundle = (rawText: string) => {
    try {
      const parsed = JSON.parse(rawText);
      let importedPlans = 0;
      let importedSongs = 0;
      if (Array.isArray(parsed.worshipSongs)) {
        const map = new Map<string, WorshipSongItem>();
        worshipSongs.forEach(s => map.set(s.id, s));
        parsed.worshipSongs.forEach((s: WorshipSongItem) => {
          if (s && s.id && s.title) {
            map.set(s.id, s);
            importedSongs++;
          }
        });
        onSaveWorshipSongs(Array.from(map.values()));
      }
      if (Array.isArray(parsed.servicePlans)) {
        const map = new Map<string, ServicePlanItem>();
        servicePlans.forEach(p => map.set(p.id, p));
        parsed.servicePlans.forEach((p: ServicePlanItem) => {
          if (p && p.id && p.title) {
            map.set(p.id, p);
            importedPlans++;
          }
        });
        onSaveServicePlans(Array.from(map.values()));
      }
      setImportJsonText('');
      showToast(
        `Synced ${importedPlans} service plan(s) and ${importedSongs} worship song(s)!`
      );
    } catch {
      showToast('Invalid JSON format. Please check your Worship Charts export.');
    }
  };

  // ============================================================================
  // FULL-SCREEN INLINE WORKSPACE: CREATE / EDIT SERVICE PLAN & SERVICE TEMPLATE
  // ============================================================================
  if (workspaceMode === 'EDIT_PLAN') {
    const oneTimeUnscheduledEvents = activeEvents.filter(ev => {
      const isRec = Boolean(ev.recurrence && ev.recurrence !== 'ONCE');
      if (isRec) return false;
      const hasPlan = servicePlans.some(p => p.linkedEventId === ev.id);
      return !hasPlan;
    });

    const recurringEventsList = activeEvents.filter(ev =>
      Boolean(ev.recurrence && ev.recurrence !== 'ONCE')
    );

    const allSelectableEvents = [
      ...recurringEventsList,
      ...oneTimeUnscheduledEvents,
    ];
    const activeCascadingEvent =
      allSelectableEvents.find(e => e.id === selectedCascadingEventId) ||
      allSelectableEvents[0] ||
      null;
    const activeCascadingDates = activeCascadingEvent
      ? Boolean(
          activeCascadingEvent.recurrence &&
            activeCascadingEvent.recurrence !== 'ONCE'
        )
        ? getNextUnscheduledOccurrences(activeCascadingEvent, 12)
        : [activeCascadingEvent.date || getNextSundayIso()]
      : [];
    const effectiveCascadingDate =
      selectedCascadingDateIso &&
      activeCascadingDates.includes(selectedCascadingDateIso)
        ? selectedCascadingDateIso
        : activeCascadingDates[0] || getNextSundayIso();

    return (
      <div className="space-y-4 pb-24 animate-fade-in">
        {/* Clean Outside Header Bar: Standard Back Button + Page Title (No White Header Box, No Subtitles) */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setWorkspaceMode('NONE')}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate">
              {!editingPlanId && createPlanStep === 'EXISTING_EVENT'
                ? 'Select Existing Event'
                : !editingPlanId && createPlanStep === 'CREATE_TEMPLATE'
                  ? 'Create Service Template'
                  : editingPlanId
                    ? 'Edit Service Setlist'
                    : createPlanStep === 'STANDALONE_PLAN'
                      ? 'Create Service Setlist'
                      : 'Create New Event & Service Setlist'}
            </h1>
          </div>
        </div>

        {/* SELECT EXISTING EVENT (CLEAN CASCADING EVENT & WEEK-OF-MONTH SELECTOR WITHOUT SUBTITLES OR EXTRA CREATE BUTTON) */}
        {!editingPlanId && createPlanStep === 'EXISTING_EVENT' && (
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 shadow-xs space-y-5">
            {allSelectableEvents.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-xs sm:text-sm font-bold text-velaza-500 dark:text-neutral-400">
                  No events found.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Cascading Dropdowns Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-velaza-50/60 dark:bg-neutral-950/60 border border-velaza-200 dark:border-neutral-800">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                      1. Event (Date &amp; Time)
                    </label>
                    <CustomSelect
                      value={activeCascadingEvent?.id || ''}
                      onChange={evId => {
                        setSelectedCascadingEventId(evId);
                        const chosenEv = allSelectableEvents.find(
                          e => e.id === evId
                        );
                        if (chosenEv) {
                          const isRec = Boolean(
                            chosenEv.recurrence &&
                              chosenEv.recurrence !== 'ONCE'
                          );
                          const nextDates = isRec
                            ? getNextUnscheduledOccurrences(chosenEv, 12)
                            : [chosenEv.date || getNextSundayIso()];
                          setSelectedCascadingDateIso(
                            nextDates[0] || getNextSundayIso()
                          );
                        }
                      }}
                      options={allSelectableEvents.map(ev => {
                        const isRec = Boolean(
                          ev.recurrence && ev.recurrence !== 'ONCE'
                        );
                        const timeStr = ev.startTime
                          ? ` · ${formatAppTime(ev.startTime)}`
                          : '';
                        return {
                          value: ev.id,
                          label: `${ev.title} (${isRec ? `${ev.recurrence} · ${formatDateDisplay(ev.date)}${timeStr}` : `${formatDateDisplay(ev.date)}${timeStr}`})`,
                        };
                      })}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                      2. Month &amp; Week of Month (1st–5th Week)
                    </label>
                    <CustomSelect
                      value={effectiveCascadingDate}
                      onChange={iso => setSelectedCascadingDateIso(iso)}
                      options={activeCascadingDates.map(iso => ({
                        value: iso,
                        label: `${formatMonthWeekLabel(iso)} — ${formatDateDisplay(iso)}`,
                      }))}
                    />
                  </div>
                </div>

                {/* Custom Date Override + Open Action */}
                {activeCascadingEvent && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                    <div className="space-y-0.5">
                      <p className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white">
                        {activeCascadingEvent.title} —{' '}
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {formatMonthWeekLabel(effectiveCascadingDate)}
                        </span>
                      </p>
                      <p className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400">
                        Scheduled Date: {formatDateDisplay(effectiveCascadingDate)}
                        {activeCascadingEvent.startTime
                          ? ` · ${formatAppTime(activeCascadingEvent.startTime)}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="w-44">
                        <CustomDatePicker
                          value={effectiveCascadingDate}
                          onChange={val => setSelectedCascadingDateIso(val)}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectExistingEventForPlan(
                            activeCascadingEvent,
                            effectiveCascadingDate
                          )
                        }
                        className="px-4 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Open Service Plan for This Week</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* CREATE SERVICE TEMPLATE */}
        {!editingPlanId && createPlanStep === 'CREATE_TEMPLATE' && (
          <form
            onSubmit={handleSaveNewServiceTemplate}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 shadow-xs space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Template Name *
                </label>
                <input
                  type="text"
                  required
                  value={templateNameInput}
                  onChange={e => setTemplateNameInput(e.target.value)}
                  placeholder="e.g., Sunday Morning Standard Order"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Default Service Category
                </label>
                <CustomSelect
                  value={templateCategoryInput}
                  onChange={val =>
                    setTemplateCategoryInput(
                      val as ServicePlanItem['serviceCategory']
                    )
                  }
                  options={allServiceCategoryOptions}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Default Start Time
                </label>
                <CustomTimePicker
                  value={templateStartTimeInput}
                  onChange={setTemplateStartTimeInput}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Default End Time
                </label>
                <CustomTimePicker
                  value={templateEndTimeInput}
                  onChange={setTemplateEndTimeInput}
                />
              </div>
            </div>

            {/* Template Slots Builder */}
            <div className="space-y-3 pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                Template Order of Service Items ({templateSlotsDraft.length})
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={newTplSlotSection}
                    onChange={e => setNewTplSlotSection(e.target.value)}
                    placeholder="Section (e.g. Praise & Worship)"
                    className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-3">
                  <CustomSelect
                    value={newTplSlotType}
                    onChange={val =>
                      setNewTplSlotType(val as ServicePlanSlotItem['type'])
                    }
                    options={SLOT_TYPES.map(t => ({
                      value: t.id,
                      label: t.label,
                    }))}
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={newTplSlotTitle}
                    onChange={e => setNewTplSlotTitle(e.target.value)}
                    placeholder="Item Title (e.g. Opening Prayer)"
                    className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-3 flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={newTplSlotDuration}
                    onChange={e => setNewTplSlotDuration(e.target.value)}
                    className="w-16 px-2.5 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-center text-velaza-900 dark:text-white shrink-0"
                    title="Duration (mins)"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTplSlotTitle.trim()) return;
                      setTemplateSlotsDraft(prev => [
                        ...prev,
                        {
                          id: `tpl_slot_${Date.now()}`,
                          timeLabel: templateStartTimeInput || '09:30 AM',
                          durationMinutes:
                            Math.max(1, parseInt(newTplSlotDuration, 10) || 10),
                          type: newTplSlotType,
                          title: newTplSlotTitle.trim(),
                          sectionTitle:
                            newTplSlotSection.trim() || 'Praise & Worship',
                        },
                      ]);
                      setNewTplSlotTitle('');
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>

              <div className="divide-y divide-velaza-100 dark:divide-neutral-800 rounded-xl border border-velaza-200 dark:border-neutral-800 overflow-hidden">
                {templateSlotsDraft.map((s, idx) => (
                  <div
                    key={s.id}
                    className="p-3 bg-white dark:bg-neutral-900 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-velaza-900 dark:text-white truncate">
                        {idx + 1}. {s.title}
                      </p>
                      <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                        {s.sectionTitle || 'General'} · {s.durationMinutes} min
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setTemplateSlotsDraft(prev =>
                          prev.filter(item => item.id !== s.id)
                        )
                      }
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-velaza-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setWorkspaceMode('NONE')}
                className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Service Template</span>
              </button>
            </div>
          </form>
        )}

        {/* CREATE NEW EVENT OR STANDALONE SERVICE SETLIST (OR EDIT EXISTING SERVICE SETLIST) */}
        {(editingPlanId ||
          createPlanStep === 'NEW_EVENT' ||
          createPlanStep === 'STANDALONE_PLAN') && (
          <form
            onSubmit={handleSavePlan}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 shadow-xs space-y-5"
          >

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  {createPlanStep === 'NEW_EVENT' && !editingPlanId
                    ? 'Event & Service Title *'
                    : 'Service Title *'}
                </label>
                <input
                  type="text"
                  required
                  value={planTitle}
                  onChange={e => setPlanTitle(e.target.value)}
                  placeholder="e.g., Sunday Morning Worship Service"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300">
                    Service Category (Synced to Calendar)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setIsAddingCustomServiceCat(prev => !prev)
                    }
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    + Custom Category
                  </button>
                </div>
                {isAddingCustomServiceCat ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCustomServiceCat}
                      onChange={e => setNewCustomServiceCat(e.target.value)}
                      placeholder="e.g., Fasting Prayer Service"
                      className="flex-1 px-3 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = newCustomServiceCat.trim();
                        if (!trimmed) return;
                        const next = Array.from(
                          new Set([...customServiceCategories, trimmed])
                        );
                        setCustomServiceCategories(next);
                        try {
                          localStorage.setItem(
                            'cfb_custom_service_categories_v1',
                            JSON.stringify(next)
                          );
                        } catch {
                          // ignore
                        }
                        setPlanCategory(trimmed);
                        setNewCustomServiceCat('');
                        setIsAddingCustomServiceCat(false);
                      }}
                      className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddingCustomServiceCat(false)}
                      className="p-2 text-velaza-400 hover:text-velaza-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <CustomSelect
                    value={planCategory}
                    onChange={val =>
                      setPlanCategory(val as ServicePlanItem['serviceCategory'])
                    }
                    options={allServiceCategoryOptions}
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Service Date
                </label>
                <CustomDatePicker value={planDate} onChange={setPlanDate} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                    Start Time
                  </label>
                  <CustomTimePicker
                    value={planStartTime}
                    onChange={setPlanStartTime}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                    End Time
                  </label>
                  <CustomTimePicker
                    value={planEndTime}
                    onChange={setPlanEndTime}
                  />
                </div>
              </div>

              {createPlanStep === 'NEW_EVENT' && !editingPlanId && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                      Event Location
                    </label>
                    <input
                      type="text"
                      value={newEventLocation}
                      onChange={e => setNewEventLocation(e.target.value)}
                      placeholder="e.g., Main Sanctuary"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                      Event Recurrence Frequency
                    </label>
                    <CustomSelect
                      value={planIsRecurring ? newEventRecurrence : 'ONCE'}
                      onChange={val => {
                        if (val === 'ONCE') {
                          setPlanIsRecurring(false);
                          setNewEventRecurrence('ONCE');
                        } else {
                          setPlanIsRecurring(true);
                          setNewEventRecurrence(
                            val as 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'
                          );
                        }
                      }}
                      options={[
                        { value: 'WEEKLY', label: 'Weekly Recurring Event' },
                        { value: 'BIWEEKLY', label: 'Bi-Weekly Recurring Event' },
                        { value: 'MONTHLY', label: 'Monthly Recurring Event' },
                        { value: 'ONCE', label: 'One-Time Single Event' },
                      ]}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Sermon Title / Service Theme
                </label>
                <input
                  type="text"
                  value={planTheme}
                  onChange={e => setPlanTheme(e.target.value)}
                  placeholder="e.g., Walking by Faith"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Director / Stage Notes
                </label>
                <input
                  type="text"
                  value={planNotes}
                  onChange={e => setPlanNotes(e.target.value)}
                  placeholder="Optional stage or transition notes"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
                />
              </div>
            </div>

            {/* Full 6-Section Event Configuration when creating a New Event */}
            {createPlanStep === 'NEW_EVENT' && !editingPlanId && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-velaza-100 dark:border-neutral-800">
                {/* Section 3: Attendance, QR Check-In & Child Security Tags */}
                <div className="p-4 rounded-2xl bg-velaza-50/50 dark:bg-neutral-950/60 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-velaza-800 dark:text-white">
                    Attendance &amp; Check-In
                  </h4>
                  <label className="flex items-center gap-2 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newEvCheckInEnabled}
                      onChange={e => setNewEvCheckInEnabled(e.target.checked)}
                      className="rounded border-velaza-300 text-emerald-600"
                    />
                    <span>Enable QR &amp; Kiosk Check-In</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newEvChildTagEnabled}
                      onChange={e => setNewEvChildTagEnabled(e.target.checked)}
                      className="rounded border-velaza-300 text-emerald-600"
                    />
                    <span>Enable Child &amp; Parent Security Tags</span>
                  </label>
                </div>

                {/* Section 4: Registration & Capacity */}
                <div className="p-4 rounded-2xl bg-velaza-50/50 dark:bg-neutral-950/60 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-velaza-800 dark:text-white">
                    Registration &amp; Tickets
                  </h4>
                  <label className="flex items-center gap-2 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newEvRegistrationEnabled}
                      onChange={e => setNewEvRegistrationEnabled(e.target.checked)}
                      className="rounded border-velaza-300 text-emerald-600"
                    />
                    <span>Require RSVP / Registration</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newEvCapacity}
                    onChange={e => setNewEvCapacity(e.target.value)}
                    placeholder="Max Seat Capacity (Optional)"
                    className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white"
                  />
                </div>

                {/* Section 5: Donations & Event Giving */}
                <div className="p-4 rounded-2xl bg-velaza-50/50 dark:bg-neutral-950/60 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-velaza-800 dark:text-white">
                    Donations &amp; Giving
                  </h4>
                  <label className="flex items-center gap-2 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newEvDonationsEnabled}
                      onChange={e => setNewEvDonationsEnabled(e.target.checked)}
                      className="rounded border-velaza-300 text-emerald-600"
                    />
                    <span>Enable Event Offering / Giving</span>
                  </label>
                  {newEvDonationsEnabled && (
                    <input
                      type="text"
                      value={newEvDonationCategory}
                      onChange={e => setNewEvDonationCategory(e.target.value)}
                      placeholder="Offering Category..."
                      className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white"
                    />
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-velaza-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setWorkspaceMode('NONE')}
                className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {editingPlanId ? 'Save Changes' : 'Create & Open Service Setlist'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  // ============================================================================
  // FULL-SCREEN INLINE WORKSPACE: ADD / EDIT ORDER OF SERVICE SLOT
  // ============================================================================
  if (workspaceMode === 'ADD_SLOT') {
    return (
      <div className="space-y-5 pb-24 animate-fade-in">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setWorkspaceMode('NONE')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Service Plan</span>
          </button>
        </div>

        <form
          onSubmit={handleSaveSlot}
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 shadow-xs space-y-5"
        >
          <h2 className="text-lg sm:text-xl font-black text-velaza-900 dark:text-white">
            {editingSlotId ? 'Edit Service Order Item' : 'Add Service Order Item'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Service Section Heading
              </label>
              <input
                type="text"
                value={slotSectionTitle}
                onChange={e => setSlotSectionTitle(e.target.value)}
                placeholder="e.g., Welcome & Opening, Praise & Worship, Announcements, Sermon"
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Slot Type
              </label>
              <CustomSelect
                value={slotType}
                onChange={val => {
                  const nextType = val as ServicePlanSlotItem['type'];
                  setSlotType(nextType);
                  if (nextType !== 'WORSHIP_SONG' && !slotTitle) {
                    const found = SLOT_TYPES.find(t => t.id === nextType);
                    if (found) setSlotTitle(found.label);
                  }
                }}
                options={SLOT_TYPES.map(t => ({ value: t.id, label: t.label }))}
              />
            </div>

            {slotType === 'WORSHIP_SONG' && (
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Pick from Song Library ({worshipSongs.length} Songs)
                </label>
                <CustomSelect
                  value={slotSongId}
                  onChange={val => {
                    setSlotSongId(val);
                    const found = worshipSongs.find(s => s.id === val);
                    if (found) {
                      setSlotTitle(found.title);
                      setSlotSongKey(found.defaultKey);
                      setSlotSongBpm(String(found.bpm || 72));
                    }
                  }}
                  options={[
                    { value: '', label: 'Custom Song / Enter Title Manually' },
                    ...worshipSongs.map(s => ({
                      value: s.id,
                      label: `${s.title} (${s.defaultKey}${s.bpm ? ` · ${s.bpm} BPM` : ''})`,
                    })),
                  ]}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Item Title *
              </label>
              <input
                type="text"
                required
                value={slotTitle}
                onChange={e => setSlotTitle(e.target.value)}
                placeholder="e.g., Way Maker / Opening Prayer / Sermon"
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Start Time
                </label>
                <CustomTimePicker
                  value={slotTimeLabel}
                  onChange={setSlotTimeLabel}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Duration (Mins)
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={slotDuration}
                  onChange={e => setSlotDuration(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
                />
              </div>
            </div>

            {slotType === 'WORSHIP_SONG' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                    Key
                  </label>
                  <CustomSelect
                    value={slotSongKey}
                    onChange={setSlotSongKey}
                    options={MUSICAL_KEYS.map(k => ({
                      value: k,
                      label: `Key of ${k}`,
                    }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                    Tempo (BPM)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={240}
                    value={slotSongBpm}
                    onChange={e => setSlotSongBpm(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Assigned Lead / Speaker
              </label>
              <CustomSelect
                value={slotLeaderId}
                onChange={setSlotLeaderId}
                options={[
                  { value: '', label: 'Select Church Member (Optional)' },
                  ...activeMembers.map(m => ({
                    value: m.id,
                    label:
                      `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                      m.name,
                  })),
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Notes / Cues
              </label>
              <input
                type="text"
                value={slotNotes}
                onChange={e => setSlotNotes(e.target.value)}
                placeholder="e.g., Soft acoustic intro, flow directly into chorus"
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-velaza-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setWorkspaceMode('NONE')}
              className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save Item</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // FULL-SCREEN INLINE WORKSPACE: CREATE / EDIT WORSHIP SONG (WITH CHORDPRO & FILE UPLOAD)
  // ============================================================================
  if (workspaceMode === 'EDIT_SONG') {
    return (
      <div className="space-y-5 pb-24 animate-fade-in">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setWorkspaceMode('NONE')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Songs &amp; Lyrics</span>
          </button>
        </div>

        <form
          onSubmit={handleSaveSong}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
        >
          {/* Left Column: Song Metadata + ChordPro / File Upload */}
          <div className="lg:col-span-5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-xs">
            <h2 className="text-lg font-black text-velaza-900 dark:text-white">
              {editingSongId ? 'Edit Worship Song' : 'Add Worship Song'}
            </h2>

            {/* Upload ChordPro (.cho / .txt) or PDF Chord Sheet */}
            <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ChordPro (.cho / .txt) or PDF Sheet</span>
                </span>
                <input
                  ref={songFileUploadRef}
                  type="file"
                  multiple
                  accept=".cho,.chordpro,.pro,.chopro,.txt,.pdf,text/plain,application/pdf"
                  className="hidden"
                  onChange={handleUploadSongFile}
                />
                <button
                  type="button"
                  onClick={() => songFileUploadRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload File</span>
                </button>
              </div>
              {songAttachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {songAttachments.map(att => (
                    <span
                      key={att.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-[11px] font-bold text-velaza-800 dark:text-neutral-200"
                    >
                      <FileText className="w-3 h-3 text-emerald-600" />
                      <span className="max-w-[160px] truncate">{att.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSongAttachments(prev =>
                            prev.filter(a => a.id !== att.id)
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
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Song Title *
              </label>
              <input
                type="text"
                required
                value={songTitle}
                onChange={e => setSongTitle(e.target.value)}
                placeholder="e.g., Goodness of God"
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Artist / Songwriter
              </label>
              <input
                type="text"
                value={songArtist}
                onChange={e => setSongArtist(e.target.value)}
                placeholder="e.g., Bethel Music / Sinach"
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Original Key
                </label>
                <CustomSelect
                  value={songKey}
                  onChange={setSongKey}
                  options={MUSICAL_KEYS.map(k => ({ value: k, label: k }))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  BPM
                </label>
                <input
                  type="number"
                  value={songBpm}
                  onChange={e => setSongBpm(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Time Sig
                </label>
                <CustomSelect
                  value={songTimeSig}
                  onChange={setSongTimeSig}
                  options={TIME_SIGNATURES.map(t => ({ value: t, label: t }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Language
                </label>
                <input
                  type="text"
                  value={songLanguage}
                  onChange={e => setSongLanguage(e.target.value)}
                  placeholder="English, Tamil, Hindi..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  CCLI #
                </label>
                <input
                  type="text"
                  value={songCcli}
                  onChange={e => setSongCcli(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Duration (e.g. 05:15)
                </label>
                <input
                  type="text"
                  value={songDuration}
                  onChange={e => setSongDuration(e.target.value)}
                  placeholder="05:00"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Reference URL (YouTube / Spotify)
                </label>
                <input
                  type="url"
                  value={songUrl}
                  onChange={e => setSongUrl(e.target.value)}
                  placeholder="https://youtube.com/..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Song Description / Arrangement Notes
              </label>
              <input
                type="text"
                value={songDescription}
                onChange={e => setSongDescription(e.target.value)}
                placeholder="e.g., Acoustic intro, build on Bridge 2, modulated to A"
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Themes / Tags (comma-separated)
              </label>
              <input
                type="text"
                value={songTags}
                onChange={e => setSongTags(e.target.value)}
                placeholder="Worship, Faith, Communion"
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white"
              />
            </div>
          </div>

          {/* Right Column: Song Sections OR Raw ChordPro Editor */}
          <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-xl bg-velaza-100 dark:bg-neutral-800 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (songEditorMode === 'CHORDPRO' && songChordProRaw.trim()) {
                      const parsed = parseChordProText(songChordProRaw);
                      if (parsed.sections.length > 0) {
                        setSongSections(parsed.sections);
                      }
                    }
                    setSongEditorMode('SECTIONS');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    songEditorMode === 'SECTIONS'
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                      : 'text-velaza-600 dark:text-neutral-400'
                  }`}
                >
                  Structured Sections
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSongChordProRaw(
                      buildChordProFromSong({
                        title: songTitle,
                        artist: songArtist,
                        defaultKey: songKey,
                        bpm: parseInt(songBpm, 10) || undefined,
                        timeSignature: songTimeSig,
                        ccliNumber: songCcli,
                        sections: songSections,
                      })
                    );
                    setSongEditorMode('CHORDPRO');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    songEditorMode === 'CHORDPRO'
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                      : 'text-velaza-600 dark:text-neutral-400'
                  }`}
                >
                  ChordPro Format (.cho)
                </button>
              </div>

              {songEditorMode === 'SECTIONS' && (
                <button
                  type="button"
                  onClick={() =>
                    setSongSections(prev => [
                      ...prev,
                      {
                        id: `sec_${Date.now()}_${prev.length + 1}`,
                        label: `Verse ${prev.length + 1}`,
                        lyrics: '',
                      },
                    ])
                  }
                  className="px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-800 dark:text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Section</span>
                </button>
              )}
            </div>

            {songEditorMode === 'CHORDPRO' ? (
              <div className="space-y-2">
                <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                  Paste or edit standard ChordPro directives (e.g.,{' '}
                  <code>{'{title: Way Maker}'}</code>,{' '}
                  <code>{'{key: G}'}</code>, <code>{'{comment: Chorus}'}</code>,
                  and inline chords like <code>[G]</code>).
                </p>
                <textarea
                  rows={14}
                  value={songChordProRaw}
                  onChange={e => setSongChordProRaw(e.target.value)}
                  placeholder={`{title: Way Maker}\n{artist: Sinach}\n{key: G}\n{tempo: 68}\n\n{comment: Verse 1}\n[C]You are here, moving [G]in our midst`}
                  className="w-full px-3.5 py-3 rounded-xl bg-velaza-50/60 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-mono text-velaza-900 dark:text-white"
                />
              </div>
            ) : (
              <div className="space-y-3">
                {songSections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-950/70 border border-velaza-200 dark:border-neutral-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={sec.label}
                        onChange={e => {
                          const val = e.target.value;
                          setSongSections(prev =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, label: val } : s
                            )
                          );
                        }}
                        placeholder="Verse 1 / Chorus / Bridge"
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                      />
                      {songSections.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSongSections(prev =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={4}
                      value={sec.lyrics}
                      onChange={e => {
                        const val = e.target.value;
                        setSongSections(prev =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, lyrics: val } : s
                          )
                        );
                      }}
                      placeholder="Enter lyrics here. Use brackets like [G] or [Em7] for inline chords synced with your Worship Charts app."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-mono text-velaza-900 dark:text-white"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-velaza-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setWorkspaceMode('NONE')}
                className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Song</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // MAIN SERVICE PLAN PAGE VIEW
  // ============================================================================
  return (
    <div className="space-y-3 sm:space-y-4 pb-24">
      {syncToast && (
        <div className="px-4 py-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{syncToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncToast(null)}
            className="p-1 hover:bg-white/15 rounded-lg"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Unboxed Clean Top Header Bar (Desktop Title + Portaled Mobile/Desktop Top-Right Action Icons) */}
      <div className="flex items-center justify-between gap-2">
        <div className="hidden lg:flex items-center gap-2.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-velaza-900 dark:text-white tracking-tight truncate">
            Service Setlist
          </h1>
          <span className="px-2 py-0.5 bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 text-xs font-semibold rounded-full border border-velaza-200 dark:border-neutral-700 font-mono shrink-0">
            {activeTab === 'SONGS' ? worshipSongs.length : servicePlans.length}
          </span>
        </div>

        <PageTopActions includeThreeDotMenu>
          <button
            type="button"
            onClick={() => setIsSearchOpen(prev => !prev)}
            title="Search"
            aria-label="Search"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
              isSearchOpen || Boolean(searchQuery)
                ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          {activeTab !== 'SONGS' && selectedPlan && (
            <button
              type="button"
              onClick={() => handleSavePlanAsTemplate(selectedPlan)}
              title="Save Template"
              aria-label="Save Template"
              data-mobile-label="Save Template"
              className="w-9 h-9 sm:w-auto sm:px-3 rounded-xl border bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer shrink-0"
            >
              <Bookmark className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Save Template</span>
            </button>
          )}

          {activeTab === 'SONGS' ? (
            <button
              type="button"
              onClick={handleOpenCreateSong}
              title="Add Song"
              aria-label="Add Song"
              data-mobile-label="Add Song"
              className="inline-flex items-center justify-center gap-1.5 w-9 sm:w-auto h-9 sm:px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shadow-2xs shrink-0"
            >
              <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden sm:inline">Add Song</span>
            </button>
          ) : (
            <div
              className={isCreateMenuOpen ? 'col-span-2 relative' : 'relative'}
              ref={createMenuRef}
            >
              <button
                type="button"
                onClick={() => {
                  setIsMobileCreateMenuOpen(false);
                  setIsCreateMenuOpen(prev => !prev);
                }}
                title="Create Service Setlist"
                aria-label="Create Service Setlist"
                data-mobile-label="Create Service Setlist"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shadow-2xs shrink-0"
              >
                <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>Create Service Setlist</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    isCreateMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isCreateMenuOpen && (
                <div className="mt-2 w-full sm:absolute sm:right-0 sm:top-full sm:w-64 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-lg sm:shadow-2xl p-1.5 z-50 space-y-1 animate-fade-in">
                  <button
                    type="button"
                    onClick={() => handleOpenCreatePlan('NEW_EVENT')}
                    className="w-full px-3 py-2 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Plus className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-velaza-900 dark:text-white">
                        Create New Event
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                        New Event + Service Setlist
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenCreatePlan('EXISTING_EVENT')}
                    className="w-full px-3 py-2 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Calendar className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-velaza-900 dark:text-white">
                        Select Existing Event
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                        Pick Event &amp; Week of Month
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenCreatePlan('STANDALONE_PLAN')}
                    className="w-full px-3 py-2 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <ListMusic className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-velaza-900 dark:text-white">
                        Create New Service Setlist
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                        Standalone Service Order
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenCreatePlan('CREATE_TEMPLATE')}
                    className="w-full px-3 py-2 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
                      <Bookmark className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-velaza-900 dark:text-white">
                        Create Service Template
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                        Reusable Order Template
                      </p>
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}
        </PageTopActions>
      </div>

      {isSearchOpen && (
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
          <Search className="w-4 h-4 text-velaza-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search service plans, songs, keys, or artists..."
            className="w-full bg-transparent text-sm text-velaza-900 dark:text-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="p-1 text-velaza-400 hover:text-velaza-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Recessed Segmented Tab Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full gap-1">
        {(
          [
            {
              id: 'PLANS',
              label: 'Service Plans',
              count: servicePlans.length,
              icon: ListMusic,
            },
            {
              id: 'SONGS',
              label: 'Songs & Lyrics',
              count: worshipSongs.length,
              icon: Music,
            },
            {
              id: 'VOLUNTEERS',
              label: 'Team & Volunteers',
              count: selectedPlan?.volunteers.length || 0,
              icon: Users,
            },
            {
              id: 'SYNC',
              label: 'Charts App Sync',
              count: null,
              icon: Smartphone,
            },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`w-full py-2 sm:py-2.5 px-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 touch-manipulation cursor-pointer ${
                isActive
                  ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                  : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">{tab.label}</span>
              {tab.count !== null && (
                <span className="px-1.5 py-0.2 rounded-md text-[10px] font-mono bg-velaza-100/80 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ====================================================================
          TAB 1: SERVICE PLANS (FILTER TABS, TEMPLATES & EXPANDABLE PLANS WITH SECTIONS)
      ==================================================================== */}
      {activeTab === 'PLANS' && (
        <div className="space-y-4">
          {/* Filter Tabs (All Plans / Single Event Plans / Recurring Plans) + Templates Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="grid grid-cols-3 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full sm:w-auto gap-1">
              {(
                [
                  { id: 'ALL', label: 'All Plans' },
                  { id: 'SINGLE', label: 'Single Event' },
                  { id: 'RECURRING', label: 'Recurring' },
                ] as const
              ).map(fTab => (
                <button
                  key={fTab.id}
                  type="button"
                  onClick={() => setPlanFilterTab(fTab.id)}
                  className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-xs font-bold transition-all text-center truncate cursor-pointer ${
                    planFilterTab === fTab.id
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                      : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                  }`}
                >
                  {fTab.label}
                </button>
              ))}
            </div>

            {serviceTemplates.length > 0 && selectedPlan && (
              <div className="flex items-center gap-2 w-full sm:w-auto sm:min-w-[220px]">
                <div className="flex-1">
                  <CustomSelect
                    value=""
                    onChange={tplId => {
                      const found = serviceTemplates.find(t => t.id === tplId);
                      if (found && selectedPlan) {
                        handleApplyTemplateToPlan(found, selectedPlan);
                      }
                    }}
                    options={[
                      {
                        value: '',
                        label: `Apply Template (${serviceTemplates.length})...`,
                      },
                      ...serviceTemplates.map(tpl => ({
                        value: tpl.id,
                        label: `${tpl.templateName || tpl.title} (${tpl.slots.length} items)`,
                      })),
                    ]}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Expandable Service Plans List */}
          <div className="space-y-3">
            {servicePlans
              .filter(plan => {
                const linkedEv = activeEvents.find(e => e.id === plan.linkedEventId);
                const isRec =
                  Boolean(plan.isRecurring) ||
                  Boolean(linkedEv && linkedEv.recurrence && linkedEv.recurrence !== 'ONCE');
                if (planFilterTab === 'SINGLE') return !isRec;
                if (planFilterTab === 'RECURRING') return isRec;
                return true;
              })
              .map(plan => {
                const isExpanded = Boolean(expandedPlanIds[plan.id]);
                const isSelected = selectedPlan?.id === plan.id;
                const linkedEv = activeEvents.find(e => e.id === plan.linkedEventId);
                const isRec =
                  Boolean(plan.isRecurring) ||
                  Boolean(linkedEv && linkedEv.recurrence && linkedEv.recurrence !== 'ONCE');

                // Group slots by sectionTitle while preserving order
                const sectionsOrder: string[] = [];
                const slotsBySection: Record<string, { slot: ServicePlanSlotItem; globalIdx: number }[]> = {};
                plan.slots.forEach((slot, globalIdx) => {
                  const secName =
                    slot.sectionTitle ||
                    (slot.type === 'WORSHIP_SONG'
                      ? 'Praise & Worship'
                      : slot.type === 'ANNOUNCEMENT'
                        ? 'Announcements'
                        : slot.type === 'SERMON'
                          ? 'Sermon / Word'
                          : 'Welcome & Opening');
                  if (!slotsBySection[secName]) {
                    slotsBySection[secName] = [];
                    sectionsOrder.push(secName);
                  }
                  slotsBySection[secName].push({ slot, globalIdx });
                });

                return (
                  <div
                    key={plan.id}
                    className={`bg-white dark:bg-neutral-900 rounded-2xl border transition-all shadow-xs ${
                      isSelected
                        ? 'border-velaza-800 dark:border-emerald-500/70'
                        : 'border-velaza-200 dark:border-neutral-800'
                    }`}
                  >
                    {/* Expandable Plan Header Row */}
                    <div
                      onClick={() => {
                        setSelectedPlanId(plan.id);
                        setExpandedPlanIds(prev => ({
                          ...prev,
                          [plan.id]: !prev[plan.id],
                        }));
                      }}
                      className="p-4 sm:p-5 flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 cursor-pointer hover:bg-velaza-50/40 dark:hover:bg-neutral-800/40 transition-colors rounded-2xl"
                    >
                      <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setSelectedPlanId(plan.id);
                            setExpandedPlanIds(prev => ({
                              ...prev,
                              [plan.id]: !prev[plan.id],
                            }));
                          }}
                          className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 flex items-center justify-center text-velaza-700 dark:text-neutral-200 shrink-0 cursor-pointer mt-0.5 sm:mt-0"
                          title={isExpanded ? 'Collapse Service Plan' : 'Expand Service Plan'}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm sm:text-lg font-black text-velaza-900 dark:text-white">
                              {plan.title}
                            </h3>
                            <span className="px-2 py-0.5 rounded-lg bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-500/30">
                              {getServiceCategoryLabel(plan.serviceCategory)}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border ${
                                isRec
                                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                                  : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                              }`}
                            >
                              {isRec ? 'Recurring Date Plan' : 'Single Event'}
                            </span>
                            {plan.themeOrSermonTitle && (
                              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-500/30">
                                {plan.themeOrSermonTitle}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2.5 sm:gap-3 text-xs font-semibold text-velaza-500 dark:text-slate-400 flex-wrap">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {formatDateDisplay(plan.date)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {plan.startTime}
                              {plan.endTime ? ` – ${plan.endTime}` : ''}
                            </span>
                            <span>
                              {plan.slots.length} items •{' '}
                              {plan.slots.reduce(
                                (acc, s) => acc + (s.durationMinutes || 0),
                                0
                              )}{' '}
                              mins
                            </span>
                            <span>• {plan.volunteers.length} Team &amp; Volunteers</span>
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1.5 sm:gap-2 shrink-0"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlanId(plan.id);
                            handleOpenAddSlot();
                          }}
                          className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Add Item</span>
                          <span className="sm:hidden">Add</span>
                        </button>

                        {/* Desktop Edit & Delete buttons */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditPlan(plan)}
                          className="hidden sm:inline-flex px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-200 items-center gap-1.5 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {servicePlans.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeletePlan(plan.id)}
                            className="hidden sm:inline-flex p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            title="Delete Service Plan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}

                        {/* Mobile 3-Dot Menu for Edit, Save as Template, Delete */}
                        <div className="sm:hidden">
                          <ActionMenu
                            items={[
                              {
                                label: 'Edit Service Plan',
                                icon: Edit3,
                                onClick: () => handleOpenEditPlan(plan),
                              },
                              {
                                label: 'Save as Template',
                                icon: Bookmark,
                                onClick: () => handleSavePlanAsTemplate(plan),
                              },
                              ...(servicePlans.length > 1
                                ? [
                                    {
                                      label: 'Delete Service Plan',
                                      icon: Trash2,
                                      variant: 'danger' as const,
                                      onClick: () => handleDeletePlan(plan.id),
                                    },
                                  ]
                                : []),
                            ]}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Expanded Plan Sections & Order of Service Items */}
                    {isExpanded && (
                      <div className="px-3.5 pb-4 sm:px-6 sm:pb-6 pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-3.5">
                        {/* Grouped Sections (Clean Header without "+ Welcome & Opening" bar or "Add to ..." links) */}
                        {sectionsOrder.map(secTitle => (
                          <div
                            key={secTitle}
                            className="rounded-xl border border-velaza-200/80 dark:border-neutral-800 overflow-hidden"
                          >
                            <div className="px-3.5 py-2 bg-velaza-100/70 dark:bg-neutral-800/80 flex items-center justify-between gap-2">
                              <span className="text-xs font-black uppercase tracking-wider text-velaza-800 dark:text-emerald-300">
                                {secTitle}
                              </span>
                              <span className="text-[11px] font-semibold text-velaza-500 dark:text-slate-400">
                                {slotsBySection[secTitle].length}{' '}
                                {slotsBySection[secTitle].length === 1 ? 'item' : 'items'}
                              </span>
                            </div>

                            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                              {slotsBySection[secTitle].map(({ slot, globalIdx }) => {
                                const typeMeta =
                                  SLOT_TYPES.find(t => t.id === slot.type) ||
                                  SLOT_TYPES[SLOT_TYPES.length - 1];
                                const isRenaming = renamingSlotId === slot.id;

                                return (
                                  <div
                                    key={slot.id}
                                    draggable
                                    onDragStart={e => {
                                      setSelectedPlanId(plan.id);
                                      setDraggedSlotIndex(globalIdx);
                                      e.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onDragOver={e => {
                                      e.preventDefault();
                                      if (dragOverSlotIndex !== globalIdx) {
                                        setDragOverSlotIndex(globalIdx);
                                      }
                                    }}
                                    onDrop={e => {
                                      e.preventDefault();
                                      if (
                                        draggedSlotIndex !== null &&
                                        draggedSlotIndex !== globalIdx
                                      ) {
                                        handleReorderSlots(draggedSlotIndex, globalIdx);
                                      }
                                      setDraggedSlotIndex(null);
                                      setDragOverSlotIndex(null);
                                    }}
                                    className="p-2.5 sm:p-3.5 bg-white dark:bg-neutral-900 hover:bg-velaza-50/40 dark:hover:bg-neutral-950/50 flex items-center justify-between gap-2 sm:gap-3 transition-colors"
                                  >
                                    <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                                      <div
                                        className="p-1 text-velaza-400 hover:text-velaza-700 dark:hover:text-neutral-200 cursor-grab shrink-0 flex items-center justify-center"
                                        title="Drag to reorder"
                                      >
                                        <GripVertical className="w-4 h-4" />
                                      </div>

                                      <div className="px-2 py-1 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-center shrink-0 min-w-[58px] sm:min-w-[70px]">
                                        <p className="text-[11px] sm:text-xs font-black text-velaza-900 dark:text-white tabular-nums leading-tight">
                                          {slot.timeLabel}
                                        </p>
                                        <p className="text-[10px] font-bold text-velaza-500 dark:text-slate-400 leading-tight mt-0.5">
                                          {slot.durationMinutes} min
                                        </p>
                                      </div>

                                      <div className="min-w-0 space-y-0.5 flex-1">
                                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                          <span
                                            className={`px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] font-black uppercase border shrink-0 ${typeMeta.badgeClass}`}
                                          >
                                            {typeMeta.label}
                                          </span>

                                          {isRenaming ? (
                                            <div className="inline-flex items-center gap-1.5 flex-wrap">
                                              <input
                                                type="text"
                                                value={renamingSlotTitle}
                                                onChange={e =>
                                                  setRenamingSlotTitle(e.target.value)
                                                }
                                                className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-950 border border-emerald-500 text-xs font-bold text-velaza-900 dark:text-white"
                                                autoFocus
                                              />
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleInlineRenameSlot(
                                                    plan.id,
                                                    slot.id,
                                                    renamingSlotTitle
                                                  )
                                                }
                                                className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                                              >
                                                Save
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setRenamingSlotId(null)}
                                                className="p-1 text-velaza-400 hover:text-velaza-700"
                                              >
                                                <X className="w-3.5 h-3.5" />
                                              </button>
                                            </div>
                                          ) : (
                                            <h4 className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white truncate">
                                              {slot.title}
                                            </h4>
                                          )}

                                          {slot.songKey && (
                                            <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-[10px] sm:text-[11px] font-mono font-bold border border-emerald-500/30 shrink-0">
                                              Key: {slot.songKey}
                                              {slot.songBpm ? ` · ${slot.songBpm} BPM` : ''}
                                            </span>
                                          )}
                                        </div>
                                        {(slot.leaderName || slot.notes) && (
                                          <p className="text-[11px] sm:text-xs text-velaza-600 dark:text-slate-400 truncate">
                                            {slot.leaderName ? `Lead: ${slot.leaderName}` : ''}
                                            {slot.leaderName && slot.notes ? ' • ' : ''}
                                            {slot.notes || ''}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    {/* Desktop Action Buttons */}
                                    <div className="hidden sm:flex items-center justify-end gap-1.5 shrink-0">
                                      {slot.songId && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedSongId(slot.songId!);
                                            setTransposeKey(slot.songKey || '');
                                            setActiveTab('SONGS');
                                          }}
                                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-bold cursor-pointer hover:bg-emerald-500/25 transition-colors"
                                        >
                                          Lyrics
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setRenamingSlotId(slot.id);
                                          setRenamingSlotTitle(slot.title);
                                        }}
                                        className="px-2 py-1 rounded-lg bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100 cursor-pointer"
                                        title="Rename Item"
                                      >
                                        Rename
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedPlanId(plan.id);
                                          handleOpenEditSlot(slot);
                                        }}
                                        className="p-1.5 rounded-lg text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                                        title="Edit Item"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedPlanId(plan.id);
                                          handleDeleteSlot(slot.id);
                                        }}
                                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                                        title="Delete Item"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    {/* Mobile 3-Dot ActionMenu */}
                                    <div className="sm:hidden shrink-0">
                                      <ActionMenu
                                        items={[
                                          ...(slot.songId
                                            ? [
                                                {
                                                  label: 'View Lyrics & Chords',
                                                  icon: Music,
                                                  onClick: () => {
                                                    setSelectedSongId(slot.songId!);
                                                    setTransposeKey(slot.songKey || '');
                                                    setActiveTab('SONGS');
                                                  },
                                                },
                                              ]
                                            : []),
                                          {
                                            label: 'Rename Item',
                                            icon: Edit3,
                                            onClick: () => {
                                              setRenamingSlotId(slot.id);
                                              setRenamingSlotTitle(slot.title);
                                            },
                                          },
                                          {
                                            label: 'Edit Item Details',
                                            icon: FileText,
                                            onClick: () => {
                                              setSelectedPlanId(plan.id);
                                              handleOpenEditSlot(slot);
                                            },
                                          },
                                          {
                                            label: 'Delete Item',
                                            icon: Trash2,
                                            variant: 'danger' as const,
                                            onClick: () => {
                                              setSelectedPlanId(plan.id);
                                              handleDeleteSlot(slot.id);
                                            },
                                          },
                                        ]}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: SONGS & LYRICS CATALOG (WITH DURATION, DESCRIPTION, URL & WORKSPACE PREVIEW)
      ==================================================================== */}
      {activeTab === 'SONGS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Full-Workspace Song Preview (Covers workspace right of sidebar; NEVER covers left hamburger/sidebar) */}
          {isSongPreviewOpen && selectedSong && (
            <div className="fixed inset-y-0 right-0 left-0 xl:left-72 z-20 bg-white dark:bg-neutral-950 overflow-y-auto p-5 sm:p-8 space-y-6 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-velaza-200 dark:border-neutral-800">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-xl sm:text-2xl font-black text-velaza-900 dark:text-white">
                      {selectedSong.title}
                    </h2>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-mono font-bold border border-emerald-500/30">
                      Key: {transposeKey || selectedSong.defaultKey}
                    </span>
                    {selectedSong.duration && (
                      <span className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 text-xs font-mono font-bold">
                        {selectedSong.duration}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-velaza-500 dark:text-slate-400 mt-1">
                    {selectedSong.artist || 'Worship Catalog'}
                    {selectedSong.bpm ? ` • ${selectedSong.bpm} BPM` : ''}
                    {selectedSong.timeSignature ? ` • ${selectedSong.timeSignature}` : ''}
                    {selectedSong.description ? ` • ${selectedSong.description}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 flex-wrap">
                    {MUSICAL_KEYS.map(k => {
                      const activeKey = transposeKey || selectedSong.defaultKey;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setTransposeKey(k)}
                          className={`w-7 h-7 rounded-lg text-xs font-mono font-bold cursor-pointer ${
                            activeKey === k
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                              : 'bg-velaza-100 dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300'
                          }`}
                        >
                          {k}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSongPreviewOpen(false)}
                    className="px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-neutral-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>Close Preview</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedSong.sections.map(sec => {
                  const origIdx = MUSICAL_KEYS.indexOf(selectedSong.defaultKey);
                  const targetIdx = MUSICAL_KEYS.indexOf(
                    transposeKey || selectedSong.defaultKey
                  );
                  const diff =
                    origIdx !== -1 && targetIdx !== -1 ? targetIdx - origIdx : 0;
                  const transposedLyrics = transposeChordLine(sec.lyrics, diff);
                  return (
                    <div
                      key={sec.id}
                      className="p-5 rounded-2xl bg-velaza-50/70 dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 space-y-2"
                    >
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        {sec.label}
                      </span>
                      <pre className="whitespace-pre-wrap font-mono text-sm sm:text-base text-velaza-900 dark:text-neutral-100 leading-relaxed">
                        {transposedLyrics}
                      </pre>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Left Column: Song List */}
          <div className="lg:col-span-5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                Worship Songs ({filteredSongs.length})
              </h3>
              <button
                type="button"
                onClick={handleOpenCreateSong}
                className="px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Song</span>
              </button>
            </div>

            <div className="space-y-2 max-h-[68vh] overflow-y-auto pr-1">
              {filteredSongs.map(song => {
                const isSelected = selectedSong?.id === song.id;
                return (
                  <div
                    key={song.id}
                    onClick={() => {
                      setSelectedSongId(song.id);
                      setTransposeKey(song.defaultKey);
                    }}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-velaza-50 dark:bg-emerald-950/25 border-velaza-800 dark:border-emerald-500'
                        : 'bg-velaza-50/40 dark:bg-neutral-950/50 border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-black text-velaza-900 dark:text-white truncate">
                        {song.title}
                      </p>
                      <p className="text-xs text-velaza-500 dark:text-slate-400 truncate">
                        {song.artist || 'Church Worship'} • {song.language || 'English'}
                        {song.duration ? ` • ${song.duration}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-mono font-bold border border-emerald-500/30">
                        {song.defaultKey}
                      </span>
                      {song.bpm && (
                        <span className="px-2 py-0.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 text-[11px] font-mono">
                          {song.bpm} BPM
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Selected Song Lyrics, Chords & Key Transposer */}
          <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-xs">
            {selectedSong ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-velaza-100 dark:border-neutral-800">
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-velaza-900 dark:text-white">
                      {selectedSong.title}
                    </h3>
                    <p className="text-xs font-semibold text-velaza-500 dark:text-slate-400">
                      {selectedSong.artist || 'Worship Catalog'} • Original Key:{' '}
                      <strong>{selectedSong.defaultKey}</strong>
                      {selectedSong.bpm ? ` • ${selectedSong.bpm} BPM` : ''}
                      {selectedSong.duration ? ` • Duration: ${selectedSong.duration}` : ''}
                      {selectedSong.timeSignature
                        ? ` • ${selectedSong.timeSignature}`
                        : ''}
                    </p>
                    {selectedSong.description && (
                      <p className="text-xs text-velaza-600 dark:text-slate-300">
                        {selectedSong.description}
                      </p>
                    )}
                    {selectedSong.url && (
                      <a
                        href={selectedSong.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Open Song Reference Link</span>
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setIsSongPreviewOpen(true)}
                      className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-emerald-500/25"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const chordPro =
                          selectedSong.chordProText ||
                          buildChordProFromSong(selectedSong);
                        try {
                          await navigator.clipboard.writeText(chordPro);
                          showToast('Copied ChordPro (.cho) chart to clipboard!');
                        } catch {
                          showToast('ChordPro ready in Edit Song');
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy ChordPro</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickAddSongToActivePlan(
                          selectedSong,
                          transposeKey || selectedSong.defaultKey
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to Active Plan</span>
                    </button>
                    <ActionMenu
                      items={[
                        {
                          label: 'Edit Song & ChordPro',
                          icon: Edit3,
                          onClick: () => handleOpenEditSong(selectedSong),
                        },
                        ...(worshipSongs.length > 1
                          ? [
                              {
                                label: 'Delete Song',
                                icon: Trash2,
                                variant: 'danger' as const,
                                onClick: () =>
                                  handleDeleteSong(selectedSong.id),
                              },
                            ]
                          : []),
                      ]}
                    />
                  </div>
                </div>

                {/* Attached Chord Sheet Files (.pdf / .cho) */}
                {selectedSong.attachments &&
                  selectedSong.attachments.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800">
                      <span className="text-xs font-bold text-velaza-700 dark:text-neutral-300 inline-flex items-center gap-1">
                        <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Attached Chord Sheets:</span>
                      </span>
                      {selectedSong.attachments.map(att => (
                        <a
                          key={att.id}
                          href={att.dataUrl}
                          download={att.name}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          <Download className="w-3 h-3" />
                          <span>{att.name}</span>
                        </a>
                      ))}
                    </div>
                  )}

                {/* Instant Key Transposer Bar */}
                <div className="flex items-center justify-between gap-2 flex-wrap p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800">
                  <span className="text-xs font-bold text-velaza-700 dark:text-neutral-300">
                    Transpose Chart Key:
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {MUSICAL_KEYS.map(k => {
                      const activeKey = transposeKey || selectedSong.defaultKey;
                      const isActive = activeKey === k;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setTransposeKey(k)}
                          className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                              : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300'
                          }`}
                        >
                          {k}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Structured Song Sections */}
                <div className="space-y-3">
                  {selectedSong.sections.map(sec => {
                    const origIdx = MUSICAL_KEYS.indexOf(
                      selectedSong.defaultKey
                    );
                    const targetIdx = MUSICAL_KEYS.indexOf(
                      transposeKey || selectedSong.defaultKey
                    );
                    const diff =
                      origIdx !== -1 && targetIdx !== -1
                        ? targetIdx - origIdx
                        : 0;
                    const transposedLyrics = transposeChordLine(
                      sec.lyrics,
                      diff
                    );
                    return (
                      <div
                        key={sec.id}
                        className="p-4 rounded-xl bg-velaza-50/50 dark:bg-neutral-950/70 border border-velaza-200/80 dark:border-neutral-800 space-y-1.5"
                      >
                        <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          {sec.label}
                        </span>
                        <pre className="whitespace-pre-wrap font-mono text-xs sm:text-sm text-velaza-900 dark:text-neutral-100 leading-relaxed">
                          {transposedLyrics}
                        </pre>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 3: TEAM & VOLUNTEERS (MOBILE & DESKTOP DRAG-AND-DROP ONTO ROLE SLOTS & BETWEEN ROLES)
      ==================================================================== */}
      {activeTab === 'VOLUNTEERS' && selectedPlan && (
        <div className="space-y-4">
          {/* Floating Drag Preview Badge for Mobile Touch / Pointer Drag */}
          {volDragItem &&
            volTouchPointerPos &&
            typeof document !== 'undefined' &&
            createPortal(
              <div
                style={{
                  left: `${volTouchPointerPos.x}px`,
                  top: `${volTouchPointerPos.y}px`,
                }}
                className="fixed z-50 -translate-x-1/2 -translate-y-full pointer-events-none px-3 py-1.5 rounded-xl bg-velaza-900 dark:bg-emerald-600 text-white text-xs font-black shadow-2xl border border-white/20 flex items-center gap-1.5"
              >
                <GripVertical className="w-3.5 h-3.5" />
                <span>{volDragItem.memberName}</span>
                {volDropHoveredRole && (
                  <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px]">
                    → {volDropHoveredRole}
                  </span>
                )}
              </div>,
              document.body
            )}

          {/* Quick Sync Bar from Church Teams + Auto-Schedule Button */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h3 className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white">
                Team &amp; Volunteers
              </h3>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={handleAutoScheduleByTalentTags}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                title="Automatically assign available volunteers matching Talent Tags while respecting Blockout Dates"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Schedule</span>
              </button>
              {effectiveTeams.map(tm => (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => handleImportTeamMembersToPlan(tm)}
                  className="px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-velaza-200 dark:border-neutral-700 hover:border-emerald-500/50 text-[11px] font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title={`Import members from ${tm.name}`}
                >
                  <Plus className="w-3 h-3 text-emerald-600" />
                  <span>{tm.name}</span>
                </button>
              ))}
              {onNavigateToTeams && (
                <button
                  type="button"
                  onClick={onNavigateToTeams}
                  className="px-2.5 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Manage Teams</span>
                </button>
              )}
            </div>
          </div>

          {/* UNIFIED APP-STYLED CHMEETINGS TEAM & ROLE BOARD (Synced with TeamsManager & Service Plan) */}
          {(() => {
            const activeChTeam =
              effectiveTeams.find(t => t.id === selectedChTeamId) ||
              effectiveTeams[0];
            if (!activeChTeam) return null;
            const roleDefs = ensureTeamRoleDefinitions(activeChTeam, activeMembers);

            const persistTeamPatch = (
              teamPatch: Partial<ChurchTeam>,
              nextRoles?: TeamRoleDefinition[]
            ) => {
              const rolesToSave = nextRoles ?? roleDefs;
              const nextMemberIds = new Set<string>(activeChTeam.memberIds || []);
              const nextMemberRoles: Record<string, string> = {
                ...(activeChTeam.memberRoles || {}),
              };
              rolesToSave.forEach(r => {
                if (r.leaderId) {
                  nextMemberIds.add(r.leaderId);
                  if (r.roleName.trim()) nextMemberRoles[r.leaderId] = r.roleName.trim();
                }
                (r.usuallyServedByMemberIds || []).forEach(mId => {
                  nextMemberIds.add(mId);
                  if (r.roleName.trim()) nextMemberRoles[mId] = r.roleName.trim();
                });
              });
              const updatedTeam: ChurchTeam = {
                ...activeChTeam,
                ...teamPatch,
                roleDefinitions: rolesToSave,
                memberIds: Array.from(nextMemberIds),
                memberRoles: nextMemberRoles,
              };
              const nextTeamsList = effectiveTeams.map(t =>
                t.id === updatedTeam.id ? updatedTeam : t
              );
              onSaveTeams?.(nextTeamsList);

              // Sync Regulars & Needed Positions into the active Service Plan
              let nextVols = [...selectedPlan.volunteers];
              const nextNeeded = [...(selectedPlan.neededPositions || [])];
              rolesToSave.forEach(r => {
                const cleanRole = r.roleName.trim();
                if (!cleanRole) return;
                if (r.neededVolunteers > 0) {
                  const existingNeedIdx = nextNeeded.findIndex(
                    np => np.role.toLowerCase() === cleanRole.toLowerCase()
                  );
                  if (existingNeedIdx !== -1) {
                    nextNeeded[existingNeedIdx] = {
                      ...nextNeeded[existingNeedIdx],
                      countNeeded: r.neededVolunteers,
                    };
                  } else {
                    nextNeeded.push({
                      id: `np_${r.id}`,
                      role: cleanRole,
                      countNeeded: r.neededVolunteers,
                      teamId: updatedTeam.id,
                      teamName: updatedTeam.name,
                    });
                  }
                }
                (r.usuallyServedByMemberIds || []).forEach(memId => {
                  const memObj = activeMembers.find(m => m.id === memId);
                  if (!memObj) return;
                  const fullName =
                    `${memObj.firstName || ''} ${memObj.lastName || ''}`.trim() ||
                    memObj.name;
                  const already = nextVols.find(
                    v =>
                      v.memberId === memId &&
                      v.role.toLowerCase() === cleanRole.toLowerCase()
                  );
                  if (!already) {
                    nextVols.push({
                      id: `vol_auto_${r.id}_${memId}`,
                      role: cleanRole,
                      memberId: memId,
                      memberName: fullName,
                      teamId: updatedTeam.id,
                      teamName: updatedTeam.name,
                      status: r.autoConfirmRegulars ? 'CONFIRMED' : 'PENDING',
                    });
                  } else if (r.autoConfirmRegulars && already.status !== 'CONFIRMED') {
                    nextVols = nextVols.map(v =>
                      v.id === already.id ? { ...v, status: 'CONFIRMED' } : v
                    );
                  }
                });
              });

              onSaveServicePlans(
                servicePlans.map(plan =>
                  plan.id === selectedPlan.id
                    ? {
                        ...plan,
                        volunteers: nextVols,
                        neededPositions: nextNeeded,
                        updatedAt: new Date().toISOString(),
                      }
                    : plan
                )
              );
              syncVolunteersToLinkedEvent(selectedPlan.linkedEventId, nextVols);
            };

            const isVocalTeam =
              activeChTeam.name.toLowerCase().includes('choir') ||
              activeChTeam.name.toLowerCase().includes('vocal');
            const baseCatRoles = isVocalTeam
              ? [
                  'Choir',
                  'Lead Vocalist',
                  'Backing Vocals',
                  'Soprano / Choir',
                  'Alto / Choir',
                  'Tenor / Choir',
                  'Bass / Choir',
                  'Worship Leader',
                ]
              : ROLE_SUGGESTIONS_BY_CATEGORY[activeChTeam.category] || [
                  'Team Lead',
                  'Serving Member',
                ];
            const extraCatRoles =
              customTeamRolesByCat[activeChTeam.category] || [];
            const categoryRoleSuggestions = Array.from(
              new Set([
                ...baseCatRoles,
                ...extraCatRoles,
                ...roleDefs.map(r => r.roleName).filter(Boolean),
              ])
            );

            const handleSaveCustomTeamRole = (roleId: string) => {
              const clean = newCustomRoleName.trim();
              if (!clean) return;
              const nextMap = {
                ...customTeamRolesByCat,
                [activeChTeam.category]: Array.from(
                  new Set([
                    ...(customTeamRolesByCat[activeChTeam.category] || []),
                    clean,
                  ])
                ),
              };
              setCustomTeamRolesByCat(nextMap);
              try {
                localStorage.setItem(
                  'cfb_custom_team_roles_by_cat_v1',
                  JSON.stringify(nextMap)
                );
              } catch {
                // ignore
              }
              const nextRoles = roleDefs.map(r =>
                r.id === roleId ? { ...r, roleName: clean } : r
              );
              persistTeamPatch({}, nextRoles);
              setNewCustomRoleName('');
              setCreatingCustomRoleForId(null);
              showToast(`Added role "${clean}" to ${activeChTeam.category}`);
            };

            const handleResetTeamRoleOrder = () => {
              const defaultMatch = DEFAULT_CHURCH_TEAMS.find(
                dt => dt.id === activeChTeam.id
              );
              if (defaultMatch && defaultMatch.roleDefinitions) {
                const ordered = [...roleDefs].sort((a, b) => {
                  const idxA = defaultMatch.roleDefinitions!.findIndex(
                    dr => dr.id === a.id || dr.roleName === a.roleName
                  );
                  const idxB = defaultMatch.roleDefinitions!.findIndex(
                    dr => dr.id === b.id || dr.roleName === b.roleName
                  );
                  return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
                });
                persistTeamPatch({}, ordered);
              } else {
                const ordered = [...roleDefs].sort((a, b) =>
                  a.roleName.localeCompare(b.roleName)
                );
                persistTeamPatch({}, ordered);
              }
              showToast('Reset role order');
            };

            return (
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-5">
                {/* Team Switcher Tabs + Add Team */}
                <div className="flex items-center justify-between gap-2 flex-wrap border-b border-velaza-100 dark:border-neutral-800 pb-3.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {effectiveTeams.map(tm => {
                      const isActive = tm.id === activeChTeam.id;
                      return (
                        <button
                          key={tm.id}
                          type="button"
                          onClick={() => setSelectedChTeamId(tm.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                            isActive
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                              : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100'
                          }`}
                        >
                          {tm.name}
                        </button>
                      );
                    })}
                  </div>

                  {!isCreatingInlineTeam ? (
                    <button
                      type="button"
                      onClick={() => setIsCreatingInlineTeam(true)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Team</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={inlineNewTeamName}
                        onChange={e => setInlineNewTeamName(e.target.value)}
                        placeholder="New Team Name..."
                        className="px-2.5 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-bold text-velaza-900 dark:text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = inlineNewTeamName.trim();
                          if (!clean) return;
                          const created: ChurchTeam = {
                            id: `team_${Date.now()}`,
                            name: clean,
                            category: 'Music & Worship',
                            memberIds: [],
                            roleDefinitions: [
                              {
                                id: `tr_${Date.now()}_1`,
                                roleName: 'Choir',
                                neededVolunteers: 2,
                                usuallyServedByMemberIds: [],
                                autoConfirmRegulars: false,
                              },
                            ],
                          };
                          onSaveTeams?.([...effectiveTeams, created]);
                          setSelectedChTeamId(created.id);
                          setInlineNewTeamName('');
                          setIsCreatingInlineTeam(false);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsCreatingInlineTeam(false)}
                        className="p-1 text-velaza-400 hover:text-velaza-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Top Card: Team Name * + Searchable Leader Combobox */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-velaza-50/40 dark:bg-neutral-950/50 border border-velaza-200/80 dark:border-neutral-800">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                      Team Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={activeChTeam.name}
                      onChange={e => persistTeamPatch({ name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>
                  <div className="relative">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                        Leader
                      </label>
                      {(activeChTeam.leaderId || activeChTeam.leaderName) && (
                        <button
                          type="button"
                          onClick={() =>
                            persistTeamPatch({ leaderId: '', leaderName: '' })
                          }
                          className="text-[10px] font-bold text-velaza-400 hover:text-rose-600 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        value={
                          openLeaderComboKey === `team_${activeChTeam.id}`
                            ? leaderComboQuery
                            : activeChTeam.leaderName || ''
                        }
                        onFocus={() => {
                          setOpenLeaderComboKey(`team_${activeChTeam.id}`);
                          setLeaderComboQuery(activeChTeam.leaderName || '');
                        }}
                        onChange={e => {
                          setOpenLeaderComboKey(`team_${activeChTeam.id}`);
                          setLeaderComboQuery(e.target.value);
                          persistTeamPatch({ leaderName: e.target.value });
                        }}
                        placeholder="Type or search member name..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/30"
                      />
                      {openLeaderComboKey === `team_${activeChTeam.id}` && (
                        <>
                          <div
                            className="fixed inset-0 z-20"
                            onClick={() => setOpenLeaderComboKey(null)}
                          />
                          <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-30 p-1.5 divide-y divide-velaza-100 dark:divide-neutral-800">
                            {activeMembers
                              .filter(m => {
                                const fName =
                                  `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                                  m.name;
                                return (
                                  !leaderComboQuery.trim() ||
                                  fName
                                    .toLowerCase()
                                    .includes(
                                      leaderComboQuery.trim().toLowerCase()
                                    )
                                );
                              })
                              .slice(0, 12)
                              .map(m => {
                                const fName =
                                  `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                                  m.name;
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => {
                                      persistTeamPatch({
                                        leaderId: m.id,
                                        leaderName: fName,
                                      });
                                      setOpenLeaderComboKey(null);
                                    }}
                                    className="w-full px-3 py-2 text-left text-xs font-bold text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 rounded-xl flex items-center justify-between cursor-pointer"
                                  >
                                    <span>{fName}</span>
                                    {activeChTeam.leaderId === m.id && (
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    )}
                                  </button>
                                );
                              })}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Team Roles Header (No Subtitle) + Reset Order + Add Role */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <h4 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                    Team Roles ({roleDefs.length})
                  </h4>
                  <div className="flex items-center gap-2">
                    {roleDefs.length > 1 && (
                      <button
                        type="button"
                        onClick={handleResetTeamRoleOrder}
                        className="px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100 cursor-pointer"
                      >
                        Reset Order
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const nextRoles: TeamRoleDefinition[] = [
                          ...roleDefs,
                          {
                            id: `tr_${Date.now()}`,
                            roleName: categoryRoleSuggestions[0] || 'Choir',
                            neededVolunteers: 1,
                            usuallyServedByMemberIds: [],
                            autoConfirmRegulars: false,
                          },
                        ];
                        persistTeamPatch({}, nextRoles);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Role</span>
                    </button>
                  </div>
                </div>

                {/* Unified ChMeetings-Style Role Cards with 6-Dot Drag Reordering */}
                <div className="space-y-3.5">
                  {roleDefs.map((rDef, rIdx) => {
                    const roleOptionList = Array.from(
                      new Set([
                        ...(rDef.roleName ? [rDef.roleName] : []),
                        ...categoryRoleSuggestions,
                      ])
                    );

                    const regularIds = new Set(rDef.usuallyServedByMemberIds || []);
                    const planVolsForRole = selectedPlan.volunteers.filter(
                      v =>
                        v.role.trim().toLowerCase() ===
                        rDef.roleName.trim().toLowerCase()
                    );
                    planVolsForRole.forEach(pv => {
                      if (pv.memberId) regularIds.add(pv.memberId);
                    });

                    const combinedRoleMembers = Array.from(regularIds)
                      .map(id => activeMembers.find(m => m.id === id))
                      .filter((m): m is Member => Boolean(m));

                    const isDropHovered =
                      volDropHoveredRole === rDef.id ||
                      (rDef.roleName.trim() &&
                        volDropHoveredRole?.toLowerCase() ===
                          rDef.roleName.trim().toLowerCase());
                    const isCardDragHovered = dragOverRoleCardIdx === rIdx;

                    return (
                      <div
                        key={rDef.id}
                        data-drop-role={rDef.roleName.trim() || rDef.id}
                        data-drop-team-id={activeChTeam.id}
                        data-drop-team-name={activeChTeam.name}
                        onDragOver={e => {
                          e.preventDefault();
                          if (draggedRoleCardIdx !== null) {
                            if (dragOverRoleCardIdx !== rIdx) {
                              setDragOverRoleCardIdx(rIdx);
                            }
                            return;
                          }
                          if (volDropHoveredRole !== rDef.id) {
                            setVolDropHoveredRole(rDef.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverRoleCardIdx === rIdx) {
                            setDragOverRoleCardIdx(null);
                          }
                          if (volDropHoveredRole === rDef.id) {
                            setVolDropHoveredRole(null);
                          }
                        }}
                        onDrop={e => {
                          e.preventDefault();
                          setDragOverRoleCardIdx(null);
                          setVolDropHoveredRole(null);
                          if (
                            draggedRoleCardIdx !== null &&
                            draggedRoleCardIdx !== rIdx
                          ) {
                            const reordered = [...roleDefs];
                            const [movedRole] = reordered.splice(
                              draggedRoleCardIdx,
                              1
                            );
                            reordered.splice(rIdx, 0, movedRole);
                            setDraggedRoleCardIdx(null);
                            if (
                              typeof navigator !== 'undefined' &&
                              navigator.vibrate
                            ) {
                              navigator.vibrate(25);
                            }
                            persistTeamPatch({}, reordered);
                            return;
                          }
                          setDraggedRoleCardIdx(null);
                          if (!volDragItem) return;
                          const movedMemberId = volDragItem.memberId;
                          const nextRoles = roleDefs.map(r => {
                            if (r.id === rDef.id) {
                              return {
                                ...r,
                                usuallyServedByMemberIds: Array.from(
                                  new Set([
                                    ...(r.usuallyServedByMemberIds || []),
                                    movedMemberId,
                                  ])
                                ),
                              };
                            }
                            if (
                              volDragItem.fromRole &&
                              (r.id === volDragItem.fromRole ||
                                r.roleName.toLowerCase() ===
                                  volDragItem.fromRole.toLowerCase())
                            ) {
                              return {
                                ...r,
                                usuallyServedByMemberIds: (
                                  r.usuallyServedByMemberIds || []
                                ).filter(id => id !== movedMemberId),
                              };
                            }
                            return r;
                          });
                          persistTeamPatch({}, nextRoles);
                          if (rDef.roleName.trim()) {
                            handleDropVolunteerOntoRole(
                              rDef.roleName.trim(),
                              activeChTeam.id,
                              activeChTeam.name,
                              volDragItem
                            );
                          }
                          setVolDragItem(null);
                        }}
                        className={`rounded-2xl border p-4 sm:p-5 shadow-2xs space-y-4 transition-colors ${
                          isDropHovered || isCardDragHovered
                            ? 'border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/20'
                            : 'border-velaza-200 dark:border-neutral-800 bg-velaza-50/30 dark:bg-neutral-950/60'
                        }`}
                      >
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                          {/* 6-Dot Drag Handle + Single Role Dropdown (Filtered by Team Category + Create New Role) */}
                          <div className="md:col-span-4 flex items-end gap-2.5">
                            <div
                              draggable
                              onDragStart={e => {
                                e.stopPropagation();
                                setDraggedRoleCardIdx(rIdx);
                                if (
                                  typeof navigator !== 'undefined' &&
                                  navigator.vibrate
                                ) {
                                  navigator.vibrate(25);
                                }
                              }}
                              onDragEnd={() => {
                                setDraggedRoleCardIdx(null);
                                setDragOverRoleCardIdx(null);
                              }}
                              onTouchStart={() => {
                                if (
                                  typeof navigator !== 'undefined' &&
                                  navigator.vibrate
                                ) {
                                  navigator.vibrate(25);
                                }
                              }}
                              className="pb-2.5 text-velaza-400 hover:text-velaza-700 dark:hover:text-neutral-200 cursor-grab active:cursor-grabbing shrink-0 flex flex-col items-center gap-0.5"
                              title="Drag 6-dot handle to reorder role"
                            >
                              <GripVertical className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1.5">
                                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                                  Role <span className="text-rose-500">*</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCreatingCustomRoleForId(prev =>
                                      prev === rDef.id ? null : rDef.id
                                    );
                                    setNewCustomRoleName('');
                                  }}
                                  className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                                >
                                  {creatingCustomRoleForId === rDef.id
                                    ? 'Cancel'
                                    : '+ New Role'}
                                </button>
                              </div>
                              {creatingCustomRoleForId === rDef.id ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    autoFocus
                                    value={newCustomRoleName}
                                    onChange={e =>
                                      setNewCustomRoleName(e.target.value)
                                    }
                                    placeholder="New role name..."
                                    className="flex-1 px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-900 dark:text-white outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSaveCustomTeamRole(rDef.id)
                                    }
                                    className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                                  >
                                    Add
                                  </button>
                                </div>
                              ) : (
                                <CustomSelect
                                  value={rDef.roleName || roleOptionList[0]}
                                  onChange={val => {
                                    if (val === '__CREATE_NEW_ROLE__') {
                                      setCreatingCustomRoleForId(rDef.id);
                                      setNewCustomRoleName('');
                                      return;
                                    }
                                    const nextRoles = roleDefs.map(r =>
                                      r.id === rDef.id
                                        ? { ...r, roleName: val }
                                        : r
                                    );
                                    persistTeamPatch({}, nextRoles);
                                  }}
                                  options={[
                                    ...roleOptionList.map(rName => ({
                                      value: rName,
                                      label: rName,
                                    })),
                                    {
                                      value: '__CREATE_NEW_ROLE__',
                                      label: '+ Create New Role...',
                                    },
                                  ]}
                                />
                              )}
                            </div>
                          </div>

                          {/* Role Leader (Searchable Member Combobox) */}
                          <div className="md:col-span-4 relative">
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                                Leader
                              </label>
                              {(rDef.leaderId || rDef.leaderName) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextRoles = roleDefs.map(r =>
                                      r.id === rDef.id
                                        ? {
                                            ...r,
                                            leaderId: undefined,
                                            leaderName: undefined,
                                          }
                                        : r
                                    );
                                    persistTeamPatch({}, nextRoles);
                                  }}
                                  className="text-[10px] font-bold text-velaza-400 hover:text-rose-600 cursor-pointer"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                            <div className="relative">
                              <input
                                type="text"
                                value={
                                  openLeaderComboKey === `role_${rDef.id}`
                                    ? leaderComboQuery
                                    : rDef.leaderName || ''
                                }
                                onFocus={() => {
                                  setOpenLeaderComboKey(`role_${rDef.id}`);
                                  setLeaderComboQuery(rDef.leaderName || '');
                                }}
                                onChange={e => {
                                  const val = e.target.value;
                                  setOpenLeaderComboKey(`role_${rDef.id}`);
                                  setLeaderComboQuery(val);
                                  const nextRoles = roleDefs.map(r =>
                                    r.id === rDef.id
                                      ? { ...r, leaderName: val }
                                      : r
                                  );
                                  persistTeamPatch({}, nextRoles);
                                }}
                                placeholder="Type or search role leader..."
                                className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/30"
                              />
                              {openLeaderComboKey === `role_${rDef.id}` && (
                                <>
                                  <div
                                    className="fixed inset-0 z-20"
                                    onClick={() => setOpenLeaderComboKey(null)}
                                  />
                                  <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-30 p-1.5 divide-y divide-velaza-100 dark:divide-neutral-800">
                                    {activeMembers
                                      .filter(m => {
                                        const fName =
                                          `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                                          m.name;
                                        return (
                                          !leaderComboQuery.trim() ||
                                          fName
                                            .toLowerCase()
                                            .includes(
                                              leaderComboQuery
                                                .trim()
                                                .toLowerCase()
                                            )
                                        );
                                      })
                                      .slice(0, 12)
                                      .map(m => {
                                        const fName =
                                          `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                                          m.name;
                                        return (
                                          <button
                                            key={m.id}
                                            type="button"
                                            onClick={() => {
                                              const nextRoles = roleDefs.map(r =>
                                                r.id === rDef.id
                                                  ? {
                                                      ...r,
                                                      leaderId: m.id,
                                                      leaderName: fName,
                                                    }
                                                  : r
                                              );
                                              persistTeamPatch({}, nextRoles);
                                              setOpenLeaderComboKey(null);
                                            }}
                                            className="w-full px-3 py-2 text-left text-xs font-bold text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 rounded-xl flex items-center justify-between cursor-pointer"
                                          >
                                            <span>{fName}</span>
                                            {rDef.leaderId === m.id && (
                                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                                            )}
                                          </button>
                                        );
                                      })}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Needed Volunteers + Ask Availability / Auto-Confirm + Delete */}
                          <div className="md:col-span-4 flex items-end justify-between gap-2">
                            <div className="flex-1">
                              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                                Needed ({combinedRoleMembers.length}/{rDef.neededVolunteers})
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={99}
                                value={rDef.neededVolunteers}
                                onChange={e => {
                                  const count = Math.max(
                                    0,
                                    parseInt(e.target.value || '0', 10) || 0
                                  );
                                  const nextRoles = roleDefs.map(r =>
                                    r.id === rDef.id
                                      ? { ...r, neededVolunteers: count }
                                      : r
                                  );
                                  persistTeamPatch({}, nextRoles);
                                }}
                                className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white outline-none"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                if (!rDef.autoConfirmRegulars && !availabilitySentRoles[rDef.id]) {
                                  setAvailabilitySentRoles(prev => ({
                                    ...prev,
                                    [rDef.id]: true,
                                  }));
                                  showToast(
                                    `Sent availability check for "${rDef.roleName}" (${combinedRoleMembers.length} member${combinedRoleMembers.length === 1 ? '' : 's'})!`
                                  );
                                  return;
                                }
                                const nextRoles = roleDefs.map(r =>
                                  r.id === rDef.id
                                    ? {
                                        ...r,
                                        autoConfirmRegulars:
                                          !r.autoConfirmRegulars,
                                      }
                                    : r
                                );
                                setAvailabilitySentRoles(prev => ({
                                  ...prev,
                                  [rDef.id]: false,
                                }));
                                persistTeamPatch({}, nextRoles);
                              }}
                              className={`px-2.5 py-2 rounded-xl text-[10px] font-extrabold border transition-all shrink-0 cursor-pointer ${
                                rDef.autoConfirmRegulars
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                                  : availabilitySentRoles[rDef.id]
                                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                                    : 'bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-400 border-velaza-200 dark:border-neutral-800'
                              }`}
                              title="Click to request availability or toggle Auto-Confirm Regulars"
                            >
                              {rDef.autoConfirmRegulars
                                ? '✓ Auto-Confirm'
                                : availabilitySentRoles[rDef.id]
                                  ? '✓ Availability Asked'
                                  : 'Ask Availability'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const nextRoles = roleDefs.filter(
                                  r => r.id !== rDef.id
                                );
                                persistTeamPatch({}, nextRoles);
                              }}
                              className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl cursor-pointer shrink-0"
                              title="Delete Role"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Usually Served By + Member Chips (With Blackout Date Conflict Warning) + Add People */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 pl-6">
                          <span className="text-xs font-extrabold text-velaza-500 dark:text-neutral-400 mr-1">
                            Usually Served By
                          </span>
                          {combinedRoleMembers.map(mem => {
                            const fullName =
                              `${mem.firstName || ''} ${mem.lastName || ''}`.trim() ||
                              mem.name;
                            const planVol = selectedPlan.volunteers.find(
                              v =>
                                v.memberId === mem.id &&
                                v.role.trim().toLowerCase() ===
                                  rDef.roleName.trim().toLowerCase()
                            );
                            const blackoutConflict = getMemberBlackoutConflict(
                              mem.id,
                              fullName,
                              selectedPlan.date,
                              blackoutEntries
                            );
                            const hasLegacyBlockout = (
                              mem.blockoutDates || []
                            ).includes(selectedPlan.date);
                            const isBlockedOut =
                              Boolean(blackoutConflict) || hasLegacyBlockout;

                            return (
                              <div
                                key={mem.id}
                                draggable
                                onDragStart={() =>
                                  setVolDragItem({
                                    kind: planVol ? 'VOLUNTEER' : 'MEMBER',
                                    volunteerId: planVol?.id,
                                    memberId: mem.id,
                                    memberName: fullName,
                                    fromRole: rDef.roleName || rDef.id,
                                    teamId: activeChTeam.id,
                                    teamName: activeChTeam.name,
                                  })
                                }
                                onDragEnd={() => {
                                  setVolDragItem(null);
                                  setVolDropHoveredRole(null);
                                }}
                                title={
                                  isBlockedOut
                                    ? `Blockout Date Conflict on ${formatDateDisplay(selectedPlan.date)}${blackoutConflict?.reason ? `: ${blackoutConflict.reason}` : ''}`
                                    : 'Drag to move to another role'
                                }
                                className={`inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full border text-xs font-bold shadow-2xs cursor-grab active:cursor-grabbing ${
                                  isBlockedOut
                                    ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                                    : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white'
                                }`}
                              >
                                <span
                                  className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                                    fullName
                                  )}`}
                                >
                                  {getMemberInitials(fullName)}
                                </span>
                                <span>{fullName}</span>
                                {isBlockedOut && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-700 dark:text-rose-300 text-[9px] font-black uppercase">
                                    <CalendarOff className="w-2.5 h-2.5" />
                                    <span>Blockout</span>
                                  </span>
                                )}
                                {planVol && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleVolunteerStatus(planVol.id)}
                                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase cursor-pointer ${
                                      planVol.status === 'CONFIRMED'
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                        : planVol.status === 'PENDING'
                                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                    }`}
                                    title="Tap to toggle status"
                                  >
                                    {planVol.status}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextRoles = roleDefs.map(r =>
                                      r.id === rDef.id
                                        ? {
                                            ...r,
                                            usuallyServedByMemberIds: (
                                              r.usuallyServedByMemberIds || []
                                            ).filter(id => id !== mem.id),
                                          }
                                        : r
                                    );
                                    persistTeamPatch({}, nextRoles);
                                    if (planVol) {
                                      handleRemoveVolunteer(planVol.id);
                                    }
                                  }}
                                  className="text-velaza-400 hover:text-rose-600 cursor-pointer ml-0.5"
                                  title="Remove from role"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}

                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => {
                                setAddingPeopleForChRoleId(prev =>
                                  prev === rDef.id ? null : rDef.id
                                );
                                setChAddPeopleSearch('');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline py-1 px-2.5 rounded-full bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add People</span>
                            </button>
                            {addingPeopleForChRoleId === rDef.id && (
                              <div className="absolute left-0 top-full mt-1.5 w-64 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-30 p-2.5 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <input
                                    type="text"
                                    autoFocus
                                    value={chAddPeopleSearch}
                                    onChange={e =>
                                      setChAddPeopleSearch(e.target.value)
                                    }
                                    placeholder="Search member..."
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setAddingPeopleForChRoleId(null)}
                                    className="p-1 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <div className="max-h-48 overflow-y-auto divide-y divide-velaza-100 dark:divide-neutral-800">
                                  {activeMembers
                                    .filter(m => {
                                      const fName =
                                        `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                                        m.name;
                                      return (
                                        !chAddPeopleSearch.trim() ||
                                        fName
                                          .toLowerCase()
                                          .includes(
                                            chAddPeopleSearch
                                              .trim()
                                              .toLowerCase()
                                          )
                                      );
                                    })
                                    .map(m => {
                                      const fName =
                                        `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                                        m.name;
                                      const already = regularIds.has(m.id);
                                      const conflict = getMemberBlackoutConflict(
                                        m.id,
                                        fName,
                                        selectedPlan.date,
                                        blackoutEntries
                                      );
                                      return (
                                        <button
                                          key={m.id}
                                          type="button"
                                          onClick={() => {
                                            const nextIds = already
                                              ? (
                                                  rDef.usuallyServedByMemberIds ||
                                                  []
                                                ).filter(id => id !== m.id)
                                              : [
                                                  ...(rDef.usuallyServedByMemberIds ||
                                                    []),
                                                  m.id,
                                                ];
                                            const nextRoles = roleDefs.map(r =>
                                              r.id === rDef.id
                                                ? {
                                                    ...r,
                                                    usuallyServedByMemberIds:
                                                      nextIds,
                                                  }
                                                : r
                                            );
                                            persistTeamPatch({}, nextRoles);
                                            setAddingPeopleForChRoleId(null);
                                          }}
                                          className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold flex items-center justify-between hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                                        >
                                          <div className="min-w-0 flex items-center gap-1.5">
                                            <span className="truncate text-velaza-900 dark:text-white">
                                              {fName}
                                            </span>
                                            {conflict && (
                                              <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 text-[9px] font-black shrink-0">
                                                Blockout
                                              </span>
                                            )}
                                          </div>
                                          {already ? (
                                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                          ) : (
                                            <Plus className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                          )}
                                        </button>
                                      );
                                    })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ====================================================================
          TAB 4: EXTERNAL WORSHIP CHARTS APP SYNC (JSON BRIDGE)
      ==================================================================== */}
      {activeTab === 'SYNC' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-velaza-900 dark:text-white">
                Export to Worship Charts Mobile App
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySyncBundle}
                  className="px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSyncBundle}
                  className="px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download JSON</span>
                </button>
              </div>
            </div>

            <textarea
              readOnly
              rows={12}
              value={syncBundleJson}
              className="w-full p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 font-mono text-xs text-velaza-800 dark:text-neutral-300"
            />
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-velaza-900 dark:text-white">
                Import from Worship Charts App
              </h3>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      handleImportSyncBundle(reader.result);
                    }
                  };
                  reader.readAsText(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload JSON File</span>
              </button>
            </div>

            <textarea
              rows={10}
              value={importJsonText}
              onChange={e => setImportJsonText(e.target.value)}
              placeholder="Paste JSON bundle exported from your Worship Charts mobile app here..."
              className="w-full p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 font-mono text-xs text-velaza-800 dark:text-neutral-200"
            />

            <button
              type="button"
              disabled={!importJsonText.trim()}
              onClick={() => handleImportSyncBundle(importJsonText)}
              className="w-full py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Sync Imported Service Plans &amp; Songs</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom-Right Floating + Action Button (FAB) */}
      {workspaceMode === 'NONE' &&
        (activeTab === 'PLANS' || activeTab === 'SONGS') &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="sm:hidden fixed bottom-24 right-4 z-40 no-print">
            {activeTab === 'PLANS' && isMobileCreateMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setIsMobileCreateMenuOpen(false)}
                />
                <div className="absolute right-0 bottom-full mb-3 w-64 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-1.5 z-40 space-y-1 animate-fade-in">
                  <button
                    type="button"
                    onClick={() => handleOpenCreatePlan('NEW_EVENT')}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Plus className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-velaza-900 dark:text-white">
                        Create New Event
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                        New Event + Service Setlist
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenCreatePlan('EXISTING_EVENT')}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Calendar className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-velaza-900 dark:text-white">
                        Select Existing Event
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                        Pick Event &amp; Week of Month
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenCreatePlan('STANDALONE_PLAN')}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <ListMusic className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-velaza-900 dark:text-white">
                        Create New Service Setlist
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                        Standalone Service Order
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenCreatePlan('CREATE_TEMPLATE')}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
                      <Bookmark className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-velaza-900 dark:text-white">
                        Create Service Template
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-neutral-400">
                        Reusable Order Template
                      </p>
                    </div>
                  </button>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setIsCreateMenuOpen(false);
                if (activeTab === 'SONGS') {
                  handleOpenCreateSong();
                } else {
                  setIsMobileCreateMenuOpen(prev => !prev);
                }
              }}
              title={
                activeTab === 'SONGS' ? 'Add Worship Song' : 'Create Service Setlist'
              }
              aria-label={
                activeTab === 'SONGS' ? 'Add Worship Song' : 'Create Service Setlist'
              }
              className="w-14 h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 border-2 border-white dark:border-neutral-900 shadow-xl transition-transform hover:scale-105 active:scale-95 touch-manipulation cursor-pointer"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>,
          document.body
        )}
    </div>
  );
};

export default ServicePlanManager;
