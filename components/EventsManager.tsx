import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  Search,
  MapPin,
  Clock,
  Users,
  CheckCircle2,
  UserCheck,
  Trash2,
  Edit3,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Send,
  Mail,
  MessageSquare,
  MessageCircle,
  Cake,
  HeartHandshake,
  X,
  Check,
  Filter,
  LayoutGrid,
  List as ListIcon,
  Tag,
  ExternalLink,
  Image as ImageIcon,
  FileText,
  Upload,
  Navigation,
  Loader2,
  Sparkles,
  Info,
   UserPlus,
  Download,
  Printer,
  ShieldCheck,
  QrCode,
  Bluetooth,
  Wifi,
} from 'lucide-react';
import {
  CheckInKioskManager,
  getHouseholdGuardiansForMember,
  generateSecurityTagCode,
  printThermalSecuritySticker,
} from './CheckInKioskManager';
import {
  ChurchEvent,
  ChurchEventAttendee,
  ChurchEventVolunteer,
  ChurchEventNoteItem,
  ChurchAppointmentItem,
  ServicePlanItem,
  ChurchFormItem,
  Member,
  CustomGroup,
  CustomTeam,
  ComposerAttachment,
  CommunicationDraftPayload,
  Fund,
  Batch,
  Transaction,
  TransactionType,
  IncomeCategory,
  CustomCategory,
  BlackoutDateEntry,
  SundaySchoolClass,
  ChurchRoomResourceItem,
  resolveMemberContact,
  stripLeadingZeroFromPhone,
} from '../types';
import { DEFAULT_CHURCH_APPOINTMENTS } from './AppointmentsManager';
import { DEFAULT_SERVICE_PLANS } from './ServicePlanManager';
import { loadRoomsResourcesFromStorage } from './RoomsResourcesManager';
import { getMemberBlackoutConflict } from './BlackoutDatesManager';
import PhoneInputWithCountryCode from './PhoneInputWithCountryCode';
import {
  formatAppDate as formatDateDisplay,
  formatAppTime,
  formatPhoneWithDialCode,
  formatWhatsAppDigits,
} from '../constants';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomTimePicker } from './CustomTimePicker';
import { CustomSelect } from './CustomSelect';
import { ActionMenu } from './ActionMenu';
import {
  MobileDetailBottomSheet,
  MobileDetailTriggerButton,
} from './StandardUIControls';
import {
  useBulkSelection,
  BulkCheckbox as BulkSelectCheckbox,
  BulkActionBar,
  MobileHeaderMenu,
  PageTopActions,
  ConfirmArchiveRestoreModal,
  exportRowsToCsv,
} from './BulkActionSystem';
import {
  ColumnSelector,
  ColumnOption,
  DraggableTableHeader,
  loadPersistedVisibleColumns,
  reorderColumnIds,
} from './ColumnSelector';
import {
  ComposerAttachmentsBar,
  formatAttachmentListForBody,
} from './ComposerAttachmentsBar';
import {
  RichEmailHeaderControls,
  RichEmailBodyEditor,
  VariableInsertDropdown,
  htmlToPlainText,
  EmailHeaderConfig,
} from './EmailDesignerBuilder';

interface EventsManagerProps {
  events?: ChurchEvent[];
  onSaveEvents: (events: ChurchEvent[]) => void;
  appointments?: ChurchAppointmentItem[];
  servicePlans?: ServicePlanItem[];
  forms?: ChurchFormItem[];
  onSaveServicePlans?: (plans: ServicePlanItem[]) => void;
  onNavigateToServicePlan?: () => void;
  onNavigateToForms?: () => void;
  members: Member[];
  groups?: CustomGroup[];
  teams?: CustomTeam[];
  funds?: Fund[];
  batches?: Batch[];
  customCategories?: CustomCategory[];
  currencySymbol?: string;
  onAddBatch?: (batch: Omit<Batch, 'id'>) => Promise<Batch | undefined>;
  onAddTransaction?: (tx: Omit<Transaction, 'id'>) => Promise<Transaction | undefined>;
  churchName: string;
  activeTab: 'EVENTS' | 'CALENDAR';
  onChangeTab: (tab: 'EVENTS' | 'CALENDAR') => void;
  onOpenCommunicationDraft?: (draft: CommunicationDraftPayload) => void;
  customEventCategories?: string[];
  onSaveCustomEventCategories?: (categories: string[]) => void;
  initialEventId?: string | null;
  returnToMemberName?: string | null;
  onReturnToMemberProfile?: () => void;
  blackoutDates?: BlackoutDateEntry[];
  sundaySchoolClasses?: SundaySchoolClass[];
  roomsResources?: ChurchRoomResourceItem[];
  initialOpenCreateFromServicePlan?: boolean;
  onClearInitialOpenCreateFromServicePlan?: () => void;
  onReturnToServicePlan?: () => void;
}

const LOCAL_EVENTS_STORAGE_KEY = 'cfb_church_events_v1';

const DEFAULT_EVENT_CATEGORIES = [
  'Sunday Service',
  'Sunday School',
  'Youth Ministry',
  'Prayer & Worship',
  'Outreach & Missions',
  'Leadership & Training',
  'Fellowship & Community',
  'Special Event',
];

const DEFAULT_EVENT_VENUES = [
  'Main Sanctuary',
  'Fellowship Hall',
  'Youth Center',
  'Prayer Chapel',
  'Children Ministry Wing',
  'Outdoor Courtyard',
];

const EVENT_CAT_STORAGE_KEY = 'cfb_event_categories_v1';
const EVENT_VENUE_STORAGE_KEY = 'cfb_event_venues_v1';

const EVENT_TABLE_COLUMNS: ColumnOption[] = [
  { id: 'event', label: 'Event', required: true },
  { id: 'category', label: 'Category' },
  { id: 'datetime', label: 'Date & Time' },
  { id: 'location', label: 'Location' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'attendance', label: 'Checked In / RSVP' },
  { id: 'volunteers', label: 'Volunteers' },
  { id: 'actions', label: 'Actions', required: true },
];

const MONTH_NAMES = [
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

const SHORT_MONTH_NAMES = [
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

/**
 * Flexible date parser that extracts 'MM-DD' from:
 * - ISO 'YYYY-MM-DD' (e.g. '1998-03-21')
 * - Slash/Dash 'DD/MM/YYYY' or 'DD-MM-YYYY' (e.g. '14/11/2025', '21/03/1998')
 * - Human-readable strings (e.g. 'March 21, 1998', '21 March 1998', 'Nov 14 2025')
 */
function extractMonthDay(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const str = raw.trim();
  if (!str) return null;

  // 1. YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY (or MM/DD/YYYY fallback if second number > 12)
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})(?:[-/](\d{2,4}))?$/);
  if (dmyMatch) {
    const first = Number(dmyMatch[1]);
    const second = Number(dmyMatch[2]);
    if (second >= 1 && second <= 12 && first >= 1 && first <= 31) {
      // Treat as DD/MM/YYYY (standard across app, e.g. 14/11/2025 -> Nov 14)
      return `${String(second).padStart(2, '0')}-${String(first).padStart(2, '0')}`;
    }
    if (first >= 1 && first <= 12 && second >= 1 && second <= 31) {
      return `${String(first).padStart(2, '0')}-${String(second).padStart(2, '0')}`;
    }
  }

  // 3. Month name strings like "March 21, 1998" or "21 March 1998"
  const lower = str.toLowerCase();
  for (let i = 0; i < MONTH_NAMES.length; i++) {
    const fullM = MONTH_NAMES[i].toLowerCase();
    const shortM = SHORT_MONTH_NAMES[i].toLowerCase();
    if (lower.includes(fullM) || lower.includes(shortM)) {
      // Find the first 1-2 digit day number (not a 4-digit year)
      const tokens = str.replace(/,/g, ' ').split(/\s+/);
      for (const tok of tokens) {
        const cleanNum = tok.replace(/(st|nd|rd|th)$/i, '');
        if (/^\d{1,2}$/.test(cleanNum)) {
          const dayNum = Number(cleanNum);
          if (dayNum >= 1 && dayNum <= 31) {
            return `${String(i + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
          }
        }
      }
    }
  }

  // 4. Fallback native Date parse
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return `${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(
      parsed.getDate()
    ).padStart(2, '0')}`;
  }

  return null;
}

const DEFAULT_EVENTS: ChurchEvent[] = [
  {
    id: 'evt_default_sunday',
    title: 'Sunday Morning Worship Service',
    category: 'Sunday Service',
    date: new Date().toISOString().slice(0, 10),
    startTime: '09:30 AM',
    endTime: '11:30 AM',
    location: 'Main Sanctuary',
    description:
      'Weekly congregation worship gathering featuring praise & worship, intercessory prayer, and the Sunday message.',
    recurrence: 'WEEKLY',
    recurringDay: 'Sunday',
    attendees: [],
    volunteers: [],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'evt_default_midweek',
    title: 'Midweek Prayer & Worship Night',
    category: 'Prayer & Worship',
    date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
    startTime: '07:00 PM',
    endTime: '08:30 PM',
    location: 'Fellowship Hall',
    description:
      'Midweek corporate prayer, scripture meditation, and acoustic worship night.',
    recurrence: 'WEEKLY',
    recurringDay: 'Wednesday',
    attendees: [],
    volunteers: [],
    createdAt: new Date().toISOString(),
  },
];

const EVENT_QUICK_TEMPLATES = [
  {
    id: 'ev_tpl_reminder',
    name: 'Friendly Event Reminder',
    subject: 'Reminder: {EventTitle} — {ChurchName}',
    body: 'Dear {name},\n\nWarm greetings from {ChurchName}! This is a friendly reminder for "{EventTitle}" on {EventDate} at {EventTime} ({Location}).\n\nWe look forward to seeing you there!',
  },
  {
    id: 'ev_tpl_volunteer',
    name: 'Volunteer Team Call Time',
    subject: 'Serving Team Schedule: {EventTitle}',
    body: 'Hi {name},\n\nThank you for serving on our volunteer team for "{EventTitle}" on {EventDate} at {Location}! Please arrive 20 minutes before {EventTime} for team prayer and briefing.\n\nBlessings,\n{ChurchName}',
  },
  {
    id: 'ev_tpl_invite',
    name: 'Special Event Invitation',
    subject: 'You Are Invited: {EventTitle} at {ChurchName}',
    body: 'Hello {name}!\n\nYou and your family are warmly invited to "{EventTitle}" happening on {EventDate} at {EventTime} in {Location}.\n\nFeel free to invite a friend!',
  },
  {
    id: 'ev_tpl_followup',
    name: 'Thank You for Attending',
    subject: 'Thank You for Joining Us at {EventTitle}!',
    body: 'Dear {name},\n\nThank you so much for being part of "{EventTitle}" at {ChurchName}. It was a joy having you with us!\n\nGrace and peace,\n{ChurchName}',
  },
];

type EventWorkspaceTab =
  | 'OVERVIEW'
  | 'CHECKIN'
  | 'RSVP'
  | 'VOLUNTEERS'
  | 'EMAIL'
  | 'MESSAGE';

type CalendarViewMode = 'ONLY_EVENTS' | 'MONTH' | 'WEEK' | 'DAY';
type CalendarFilterType =
  | 'ALL'
  | 'EVENTS'
  | 'SERVICE_PLAN'
  | 'SUNDAY_SCHOOL'
  | 'BIRTHDAYS'
  | 'ANNIVERSARIES'
  | 'APPOINTMENTS';

interface MapPlaceResult {
  id: string;
  name: string;
  fullAddress: string;
  lat?: string;
  lon?: string;
}

interface CalendarFeedItem {
  id: string;
  title: string;
  time?: string;
  location?: string;
  category?: string;
  type:
    | 'EVENT'
    | 'SERVICE_PLAN'
    | 'SUNDAY_SCHOOL'
    | 'BIRTHDAY'
    | 'ANNIVERSARY'
    | 'APPOINTMENT';
  eventRef?: ChurchEvent;
  servicePlanRef?: ServicePlanItem;
  memberRef?: Member;
  appointmentRef?: ChurchAppointmentItem;
  dateStr: string;
}

const EMPTY_ARRAY: never[] = [];

export const EventsManager: React.FC<EventsManagerProps> = ({
  events = EMPTY_ARRAY,
  onSaveEvents,
  appointments,
  servicePlans,
  forms = EMPTY_ARRAY,
  onSaveServicePlans,
  onNavigateToServicePlan,
  onNavigateToForms,
  members = EMPTY_ARRAY,
  teams = EMPTY_ARRAY,
  funds = EMPTY_ARRAY,
  batches = EMPTY_ARRAY,
  customCategories: propCustomCategories = EMPTY_ARRAY,
  currencySymbol = '₹',
  onAddBatch,
  onAddTransaction,
  churchName,
  activeTab,
  onOpenCommunicationDraft,
  customEventCategories: propCustomEventCategories,
  onSaveCustomEventCategories,
  initialEventId,
  returnToMemberName,
  onReturnToMemberProfile,
  blackoutDates = EMPTY_ARRAY,
  sundaySchoolClasses = EMPTY_ARRAY,
  roomsResources = EMPTY_ARRAY,
  initialOpenCreateFromServicePlan = false,
  onClearInitialOpenCreateFromServicePlan,
  onReturnToServicePlan,
}) => {
  const [cameFromServicePlan, setCameFromServicePlan] = useState(false);
  const [createEventTab, setCreateEventTab] = useState<'DETAILS' | 'REGISTRATION'>('DETAILS');
  const [formCalendarName, setFormCalendarName] = useState<string>('Main Church Calendar');
  const [formRegistrationDeadline, setFormRegistrationDeadline] = useState<string>('');
  const effectiveAppointments = useMemo(
    () =>
      Array.isArray(appointments) && appointments.length > 0
        ? appointments
        : DEFAULT_CHURCH_APPOINTMENTS,
    [appointments]
  );

  const effectiveServicePlans = useMemo(
    () =>
      Array.isArray(servicePlans) && servicePlans.length > 0
        ? servicePlans
        : DEFAULT_SERVICE_PLANS,
    [servicePlans]
  );

  const [localEvents, setLocalEvents] = useState<ChurchEvent[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_EVENTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return Array.isArray(events) && events.length > 0 ? events : DEFAULT_EVENTS;
  });

  useEffect(() => {
    if (Array.isArray(events) && events.length > 0) {
      setLocalEvents(prev => {
        const incomingMap = new Map(events.map(e => [e.id, e]));
        const merged = [...events];
        prev.forEach(localEv => {
          if (!incomingMap.has(localEv.id)) {
            merged.unshift(localEv);
          }
        });
        if (
          prev.length === merged.length &&
          prev.every((item, idx) => item === merged[idx])
        ) {
          return prev;
        }
        return merged;
      });
    }
  }, [events]);

  const eventList = useMemo(() => {
    const rawList =
      Array.isArray(localEvents) && localEvents.length > 0
        ? localEvents
        : Array.isArray(events) && events.length > 0
        ? events
        : DEFAULT_EVENTS;
    return rawList
      .filter((ev): ev is ChurchEvent => Boolean(ev && typeof ev === 'object'))
      .map((ev, idx) => ({
        ...ev,
        id: ev.id || `evt_fallback_${idx}`,
        title: ev.title || 'Untitled Event',
        category: ev.category || 'Sunday Service',
        date: ev.date || new Date().toISOString().slice(0, 10),
        startTime: formatAppTime(ev.startTime || '09:30 AM') || '09:30 AM',
        endTime: ev.endTime ? formatAppTime(ev.endTime) : undefined,
        recurrence: ev.recurrence || 'NONE',
        attendees: Array.isArray(ev.attendees) ? ev.attendees : [],
        volunteers: Array.isArray(ev.volunteers) ? ev.volunteers : [],
        notes: Array.isArray(ev.notes) ? ev.notes : [],
      }));
  }, [localEvents, events]);

  // Persistent custom event categories (synced with App state + localStorage)
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    if (Array.isArray(propCustomEventCategories) && propCustomEventCategories.length > 0) {
      return propCustomEventCategories;
    }
    try {
      const raw = localStorage.getItem(EVENT_CAT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_EVENT_CATEGORIES;
  });

  useEffect(() => {
    if (Array.isArray(propCustomEventCategories) && propCustomEventCategories.length > 0) {
      setCustomCategories(prev =>
        prev.length === propCustomEventCategories.length &&
        prev.every((v, i) => v === propCustomEventCategories[i])
          ? prev
          : propCustomEventCategories
      );
    }
  }, [propCustomEventCategories]);

  const saveEventCategories = (next: string[]) => {
    setCustomCategories(next);
    try {
      localStorage.setItem(EVENT_CAT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onSaveCustomEventCategories?.(next);
  };

  const allCategories = useMemo(() => {
    const set = new Set<string>(['Event', ...customCategories, 'Sunday School']);
    eventList.forEach(ev => {
      if (ev.category) set.add(ev.category);
    });
    return Array.from(set);
  }, [customCategories, eventList]);

  // Persistent custom event venues strictly synced with Rooms & Resources rooms and Sunday School classes (no equipment/resources)
  const [savedVenues, setSavedVenues] = useState<string[]>(() => {
    const roomItems =
      Array.isArray(roomsResources) && roomsResources.length > 0
        ? roomsResources
        : loadRoomsResourcesFromStorage();
    const roomNames = roomItems
      .filter(r => !r.isArchived && r.category !== 'RESOURCE')
      .map(r => r.name);
    const classNames = (sundaySchoolClasses || [])
      .filter(c => !c.isArchived)
      .map(c => c.name);
    return Array.from(new Set([...roomNames, ...classNames, ...DEFAULT_EVENT_VENUES]));
  });

  useEffect(() => {
    const roomItems =
      Array.isArray(roomsResources) && roomsResources.length > 0
        ? roomsResources
        : loadRoomsResourcesFromStorage();
    const roomNames = roomItems
      .filter(r => !r.isArchived && r.category !== 'RESOURCE')
      .map(r => r.name);
    const classNames = (sundaySchoolClasses || [])
      .filter(c => !c.isArchived)
      .map(c => c.name);
    setSavedVenues(prev => {
      const validSet = new Set([...roomNames, ...classNames, ...DEFAULT_EVENT_VENUES]);
      const customKept = prev.filter(v => {
        const isResource = roomItems.some(
          r => r.category === 'RESOURCE' && r.name.toLowerCase() === v.toLowerCase()
        );
        return !isResource && validSet.has(v);
      });
      const next = Array.from(new Set([...roomNames, ...classNames, ...customKept]));
      if (prev.length === next.length && prev.every((v, i) => v === next[i])) {
        return prev;
      }
      return next;
    });
  }, [roomsResources, sundaySchoolClasses]);

  const saveVenuesList = (next: string[]) => {
    setSavedVenues(next);
    try {
      localStorage.setItem(EVENT_VENUE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Search, Filter & View state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [eventTypeTab, setEventTypeTab] = useState<'ALL' | 'ONE_TIME' | 'RECURRING'>('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'TABLE' | 'CARDS'>('TABLE');

  // Custom colors per Event Category (reflected on Calendar)
  const [eventCategoryColors, setEventCategoryColors] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('cfb_event_cat_custom_colors_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return {
      'Sunday Service': 'emerald',
      'Sunday School': 'purple',
      'Youth Ministry': 'blue',
      'Prayer & Worship': 'indigo',
      'Outreach & Missions': 'amber',
      'Leadership & Training': 'rose',
      'Fellowship & Community': 'pink',
      'Special Event': 'emerald',
    };
  });
  const [newCategoryColor, setNewCategoryColor] = useState<string>('emerald');

  const saveEventCategoryColor = (catName: string, colorKey: string) => {
    setEventCategoryColors(prev => {
      const next = { ...prev, [catName]: colorKey };
      try {
        localStorage.setItem('cfb_event_cat_custom_colors_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Column visibility & strict 6-dot handle drag-and-drop column order
  const [visibleColumnIds, setVisibleColumnIds] = useState<string[]>(() =>
    loadPersistedVisibleColumns(EVENT_TABLE_COLUMNS, 'events_table')
  );
  const [draggedColId, setDraggedColId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);

  const visibleOrderedColumns = useMemo(() => {
    const ordered = visibleColumnIds
      .map(id => EVENT_TABLE_COLUMNS.find(c => c.id === id))
      .filter((c): c is ColumnOption => Boolean(c));
    return ordered.length > 0 ? ordered : EVENT_TABLE_COLUMNS;
  }, [visibleColumnIds]);

  const filterPopoverRef = useRef<HTMLDivElement>(null);
  const monthYearPickerRef = useRef<HTMLDivElement>(null);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const venueDropdownRef = useRef<HTMLDivElement>(null);
  const quickAddRecipRef = useRef<HTMLDivElement>(null);
  const volTeamDropdownRef = useRef<HTMLDivElement>(null);

  // Selected Event for Inline Full-Page Workspace
  const [activeEventId, setActiveEventId] = useState<string | null>(
    initialEventId || null
  );
  const [detailTab, setDetailTab] = useState<EventWorkspaceTab>('OVERVIEW');
  const [isMobileEventDetailsOpen, setIsMobileEventDetailsOpen] =
    useState(false);

  useEffect(() => {
    if (initialEventId) {
      setActiveEventId(initialEventId);
      setDetailTab('OVERVIEW');
    }
  }, [initialEventId]);

  // Inline Create / Edit Event Page State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ChurchEvent | null>(null);

  // Adaptable Category Dropdown State inside Create/Edit Event & Calendar
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isNewCategoryColorPickerOpen, setIsNewCategoryColorPickerOpen] = useState(false);
  const [isCalAddCategoryOpen, setIsCalAddCategoryOpen] = useState(false);
  const [editingCategoryOldName, setEditingCategoryOldName] = useState<
    string | null
  >(null);
  const [editingCategoryNewName, setEditingCategoryNewName] = useState('');
  const [eventManagerSearchQuery, setEventManagerSearchQuery] = useState('');
  const [isEventManagerDropdownOpen, setIsEventManagerDropdownOpen] = useState(false);
  const [isSchedulePublishPopoverOpen, setIsSchedulePublishPopoverOpen] = useState(false);

  // Adaptable Venue Dropdown State inside Create/Edit Event
  const [isVenueDropdownOpen, setIsVenueDropdownOpen] = useState(false);
  const [newVenueName, setNewVenueName] = useState('');
  const [editingVenueOldName, setEditingVenueOldName] = useState<string | null>(
    null
  );
  const [editingVenueNewName, setEditingVenueNewName] = useState('');

  // Interactive Google Maps Place Picker Dialog State
  const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);
  const [mapSearchInput, setMapSearchInput] = useState('');
  const [mapPlaceResults, setMapPlaceResults] = useState<MapPlaceResult[]>([]);
  const [isSearchingMap, setIsSearchingMap] = useState(false);
  const [selectedMapPlace, setSelectedMapPlace] = useState<MapPlaceResult>({
    id: 'default_place',
    name: 'Main Sanctuary',
    fullAddress: churchName || 'Main Sanctuary',
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(target)
      ) {
        setIsFilterOpen(false);
      }
      if (
        monthYearPickerRef.current &&
        !monthYearPickerRef.current.contains(target)
      ) {
        setIsMonthYearPickerOpen(false);
      }
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(target)
      ) {
        setIsCategoryDropdownOpen(false);
        setEditingCategoryOldName(null);
      }
      if (
        venueDropdownRef.current &&
        !venueDropdownRef.current.contains(target)
      ) {
        setIsVenueDropdownOpen(false);
        setEditingVenueOldName(null);
      }
      if (
        quickAddRecipRef.current &&
        !quickAddRecipRef.current.contains(target)
      ) {
        setIsQuickAddOpen(false);
      }
      if (
        volTeamDropdownRef.current &&
        !volTeamDropdownRef.current.contains(target)
      ) {
        setIsVolTeamDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reset sub-views whenever user switches between Events and Calendar tabs in sidebar
  useEffect(() => {
    setIsFormOpen(false);
    setActiveEventId(null);
    setIsCategoryDropdownOpen(false);
    setIsVenueDropdownOpen(false);
    setIsMapPickerOpen(false);
  }, [activeTab]);

  // Listen for custom sidebar re-click event ('cfb-events-nav')
  useEffect(() => {
    const handleEventsNavReset = () => {
      setIsFormOpen(false);
      setActiveEventId(null);
      setIsCategoryDropdownOpen(false);
      setIsVenueDropdownOpen(false);
      setIsMapPickerOpen(false);
    };
    window.addEventListener('cfb-events-nav', handleEventsNavReset);
    return () =>
      window.removeEventListener('cfb-events-nav', handleEventsNavReset);
  }, []);

  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<string>('Sunday Service');
  const [formDate, setFormDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [formStartTime, setFormStartTime] = useState('09:30 AM');
  const [formEndTime, setFormEndTime] = useState('11:30 AM');
  const [formIsAllDay, setFormIsAllDay] = useState(false);
  const [formIsMultiDay, setFormIsMultiDay] = useState(false);
  const [formMultiDayTimings, setFormMultiDayTimings] = useState<
    Array<{ date: string; startTime: string; endTime: string }>
  >([]);
  const [formLocation, setFormLocation] = useState('Main Sanctuary');
  const [formMapUrl, setFormMapUrl] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPosterUrl, setFormPosterUrl] = useState('');
  const [formRecurrence, setFormRecurrence] =
    useState<ChurchEvent['recurrence']>('NONE');
  const [formRecurringDay, setFormRecurringDay] = useState('Sunday');
  const [formRepeatEndDate, setFormRepeatEndDate] = useState('');

  // Attendance & Check-In Settings
  const [formEnableSelfCheckIn, setFormEnableSelfCheckIn] = useState(true);
  const [formMandatoryCheckIn, setFormMandatoryCheckIn] = useState(false);
  const [formEnableCheckOut, setFormEnableCheckOut] = useState(false);
  const [formEnableFamilyCheckIn, setFormEnableFamilyCheckIn] = useState(true);

  // Publish Schedule & Manager
  const [formPublishDate, setFormPublishDate] = useState('');
  const [formPublishTime, setFormPublishTime] = useState('08:00 AM');
  const [formEventManagerMemberId, setFormEventManagerMemberId] = useState('');

  // Child & Parent Security Tags
  const [formEnableChildParentTags, setFormEnableChildParentTags] =
    useState(false);
  const [formSecurityCodeDigits, setFormSecurityCodeDigits] = useState<3 | 4 | 6>(
    4
  );
  const [formAllocatedResourceIds, setFormAllocatedResourceIds] = useState<string[]>([]);
  const [formShiftedEquipment, setFormShiftedEquipment] = useState<
    Array<{
      resourceId?: string;
      resourceName?: string;
      equipmentId?: string;
      equipmentName?: string;
      fromRoomId?: string;
      fromRoomName: string;
      toRoomName: string;
      quantity: number;
    }>
  >([]);
  const [isRoomSelectorModalOpen, setIsRoomSelectorModalOpen] = useState(false);
  const [isResourceSelectorModalOpen, setIsResourceSelectorModalOpen] =
    useState(false);
  const [shiftSourceRoomId, setShiftSourceRoomId] = useState<string>('');
  const [shiftEquipmentId, setShiftEquipmentId] = useState<string>('');
  const [shiftQuantity, setShiftQuantity] = useState<number>(1);

  const availableRoomsAndResources = useMemo(() => {
    return loadRoomsResourcesFromStorage().filter(r => !r.isArchived);
  }, [isFormOpen, isRoomSelectorModalOpen, isResourceSelectorModalOpen]);

  // Registration, Tickets & Forms
  const [formEnableRegistration, setFormEnableRegistration] = useState(false);
  const [formAllowGuestRegistration, setFormAllowGuestRegistration] =
    useState(true);
  const [formRegistrationFormId, setFormRegistrationFormId] = useState('');
  const [formIsPaid, setFormIsPaid] = useState(false);
  const [formAllowPayLaterOrFree, setFormAllowPayLaterOrFree] = useState(true);
  const [formRegistrationFee, setFormRegistrationFee] = useState('');
  const [formTicketCapacityMode, setFormTicketCapacityMode] = useState<
    'UNLIMITED' | 'LIMITED'
  >('UNLIMITED');
  const [formMaxTickets, setFormMaxTickets] = useState('100');
  const [formEnableFamilyTickets, setFormEnableFamilyTickets] = useState(false);
  const [formIncomeCategory, setFormIncomeCategory] = useState<string>(
    IncomeCategory.OFFERING
  );
  const [formFundId, setFormFundId] = useState<string>('');

  // Donations
  const [formEnableDonations, setFormEnableDonations] = useState(false);
  const [formDonationTitle, setFormDonationTitle] = useState('Event Offering');
  const [formDonationFundId, setFormDonationFundId] = useState('');
  const [formDonationCategory, setFormDonationCategory] = useState<string>(
    IncomeCategory.OFFERING
  );
  const [formSuggestedAmounts, setFormSuggestedAmounts] =
    useState('100, 500, 1000');

  // Notifications
  const [formNotifyMemberId, setFormNotifyMemberId] = useState('');
  const [formNotifyOnCancellation, setFormNotifyOnCancellation] =
    useState(true);
  const [formNotifyOnNewRegistration, setFormNotifyOnNewRegistration] =
    useState(true);

  // Collapsible Section Cards inside Create / Edit Event (Schedule open by default)
  const [openFormSections, setOpenFormSections] = useState<
    Record<string, boolean>
  >({
    SCHEDULE: true,
    CHECKIN: false,
    REGISTRATION: false,
    DONATIONS: false,
    NOTIFICATIONS: false,
  });

  const toggleFormSection = (key: string) => {
    setOpenFormSections(prev => ({ ...prev, [key]: !prev[key] }));
  };
  const [formNotifyChannels, setFormNotifyChannels] = useState<
    Array<'IN_APP' | 'EMAIL' | 'WHATSAPP' | 'PUSH'>
  >(['IN_APP', 'WHATSAPP']);

  // Bottom Toggle: Also Create Service Plan
  const [formAlsoCreateServicePlan, setFormAlsoCreateServicePlan] =
    useState(false);

  // Child & Parent Security Tag Check-In state
  const [kidsCheckInChildMemberId, setKidsCheckInChildMemberId] = useState('');
  const [kidsCheckInChildName, setKidsCheckInChildName] = useState('');
  const [isKidsChildDropdownOpen, setIsKidsChildDropdownOpen] = useState(false);
  const [kidsCheckInParentName, setKidsCheckInParentName] = useState('');
  const [kidsCheckInParentPhone, setKidsCheckInParentPhone] = useState('');
  const [kidsCheckInGroupTag, setKidsCheckInGroupTag] =
    useState('Sunday School / Kids');
  const [kidsSecurityDigits, setKidsSecurityDigits] = useState<4 | 6>(4);
  const [isKioskDrawerOpen, setIsKioskDrawerOpen] = useState(false);
  const [printedSecurityTag, setPrintedSecurityTag] =
    useState<ChurchEventAttendee | null>(null);

  const [eventNoteInput, setEventNoteInput] = useState('');

  const availableIncomeCategories = useMemo(() => {
    const base = Object.values(IncomeCategory) as string[];
    const extra = propCustomCategories
      .filter(c => c.type === TransactionType.INCOME)
      .map(c => c.name);
    return Array.from(new Set([...base, ...extra]));
  }, [propCustomCategories]);

  // Check-in, RSVP & Volunteer workspace state
  const [memberSearch, setMemberSearch] = useState('');
  const [showRsvpGuide, setShowRsvpGuide] = useState(true);
  const [guestNameInput, setGuestNameInput] = useState('');
  const [guestPhoneInput, setGuestPhoneInput] = useState('');
  const [selectedTeamFilterId, setSelectedTeamFilterId] = useState<string>('');
  const [volMemberId, setVolMemberId] = useState('');
  const [volRoleInput, setVolRoleInput] = useState('Usher / Welcome');
  const [isVolTeamDropdownOpen, setIsVolTeamDropdownOpen] = useState(false);
  const [teamToast, setTeamToast] = useState<string | null>(null);

  // Event Email & Message composer state
  const [commTarget, setCommTarget] = useState<
    'RSVP_GOING' | 'CHECKED_IN' | 'VOLUNTEERS' | 'ALL_MEMBERS'
  >('VOLUNTEERS');
  const [msgChannel, setMsgChannel] = useState<'SMS' | 'WHATSAPP'>('WHATSAPP');
  const [excludedRecipientKeys, setExcludedRecipientKeys] = useState<string[]>(
    []
  );
  const [extraRecipientMemberIds, setExtraRecipientMemberIds] = useState<
    string[]
  >([]);
  const [quickAddSearch, setQuickAddSearch] = useState('');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  const [commSubject, setCommSubject] = useState('');
  const [commMessage, setCommMessage] = useState('');
  const [commAttachments, setCommAttachments] = useState<ComposerAttachment[]>(
    []
  );
  const [isCommScheduled, setIsCommScheduled] = useState(false);
  const [commScheduleDate, setCommScheduleDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [commScheduleTime, setCommScheduleTime] = useState('09:00 AM');
  const [emailHeaderConfig, setEmailHeaderConfig] = useState<EmailHeaderConfig>(
    {
      fromEmail: 'office@gracefellowship.org',
      deliveryMode: 'BCC',
      extraToEmails: '',
      extraBccEmails: '',
    }
  );
  const [emailTextAlign, setEmailTextAlign] = useState<
    'left' | 'center' | 'right'
  >('left');
  const [commSending, setCommSending] = useState(false);
  const [commFeedback, setCommFeedback] = useState<string | null>(null);

  // Calendar state (ChMeetings-style separate ON/OFF switches for Events, Birthdays, Anniversaries)
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [selectedPreviewItem, setSelectedPreviewItem] =
    useState<CalendarFeedItem | null>(null);
  const [calendarViewMode, setCalendarViewMode] =
    useState<CalendarViewMode>('MONTH');
  const [calendarFilter, setCalendarFilter] =
    useState<CalendarFilterType>('ALL');
  const [showCalEvents, setShowCalEvents] = useState<boolean>(true);
  const [showCalServicePlans, setShowCalServicePlans] = useState<boolean>(true);
  const [showCalSundaySchool, setShowCalSundaySchool] = useState<boolean>(true);
  const [showCalBirthdays, setShowCalBirthdays] = useState<boolean>(true);
  const [showCalAnniversaries, setShowCalAnniversaries] =
    useState<boolean>(true);
  const [showCalAppointments, setShowCalAppointments] =
    useState<boolean>(true);
  const [calendarCategoryColors, setCalendarCategoryColors] = useState<{
    events: string;
    servicePlans: string;
    sundaySchool: string;
    birthdays: string;
    anniversaries: string;
    appointments: string;
  }>(() => {
    try {
      const saved = localStorage.getItem('cfb_calendar_cat_colors_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            events: parsed.events || 'emerald',
            servicePlans: parsed.servicePlans || 'indigo',
            sundaySchool: parsed.sundaySchool || 'purple',
            birthdays: parsed.birthdays || 'amber',
            anniversaries: parsed.anniversaries || 'pink',
            appointments: parsed.appointments || 'blue',
          };
        }
      }
    } catch {
      // ignore
    }
    return {
      events: 'emerald',
      servicePlans: 'indigo',
      sundaySchool: 'purple',
      birthdays: 'amber',
      anniversaries: 'pink',
      appointments: 'blue',
    };
  });
  const [activeColorPickerCat, setActiveColorPickerCat] = useState<
    | 'events'
    | 'servicePlans'
    | 'sundaySchool'
    | 'birthdays'
    | 'anniversaries'
    | 'appointments'
    | null
  >(null);

  const updateCalendarCategoryColor = (
    cat:
      | 'events'
      | 'servicePlans'
      | 'sundaySchool'
      | 'birthdays'
      | 'anniversaries'
      | 'appointments',
    colorKey: string
  ) => {
    setCalendarCategoryColors(prev => {
      const next = { ...prev, [cat]: colorKey };
      try {
        localStorage.setItem(
          'cfb_calendar_cat_colors_v1',
          JSON.stringify(next)
        );
      } catch {
        // ignore
      }
      return next;
    });
    setActiveColorPickerCat(null);
  };

  const [isMonthYearPickerOpen, setIsMonthYearPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(() =>
    new Date().getFullYear()
  );
  const [calendarFeedScope, setCalendarFeedScope] = useState<
    'MONTH' | 'SELECTED_DAY'
  >('MONTH');

  // Delete confirmation modal state
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[] | null>(null);
  const [bulkCategoryOpen, setBulkCategoryOpen] = useState(false);

  const activeEvent = useMemo(
    () => eventList.find(e => e.id === activeEventId) || null,
    [eventList, activeEventId]
  );

  // Reset recipient exclusions when switching audience target or event
  useEffect(() => {
    setExcludedRecipientKeys([]);
  }, [commTarget, activeEventId]);

  const filteredEvents = useMemo(() => {
    return eventList.filter(e => {
      const isRecurringEv =
        Boolean(e.recurrence) &&
        e.recurrence !== 'NONE' &&
        e.recurrence !== 'ONCE';
      if (eventTypeTab === 'ONE_TIME' && isRecurringEv) return false;
      if (eventTypeTab === 'RECURRING' && !isRecurringEv) return false;
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          (e.location || '').toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          (e.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [eventList, eventTypeTab, categoryFilter, searchQuery]);

  // Bulk selection hook
  const bulk = useBulkSelection(filteredEvents, e => e.id);

  const persistEvents = (next: ChurchEvent[]) => {
    setLocalEvents(next);
    try {
      localStorage.setItem(LOCAL_EVENTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota issues
    }
    onSaveEvents(next);
  };

  const openCreateModal = (prefillDate?: string) => {
    const defaultDate = prefillDate || new Date().toISOString().slice(0, 10);
    setEditingEvent(null);
    setFormTitle('');
    setFormCategory(allCategories[0] || 'Sunday Service');
    setFormDate(defaultDate);
    setFormStartTime('09:30 AM');
    setFormEndTime('11:30 AM');
    setFormIsAllDay(false);
    setFormIsMultiDay(false);
    setFormMultiDayTimings([
      { date: defaultDate, startTime: '09:30 AM', endTime: '11:30 AM' },
    ]);
    setFormLocation(savedVenues[0] || 'Main Sanctuary');
    setFormAllocatedResourceIds([]);
    setFormShiftedEquipment([]);
    setFormMapUrl('');
    setFormDescription('');
    setFormPosterUrl('');
    setFormRecurrence(eventTypeTab === 'RECURRING' ? 'WEEKLY' : 'NONE');
    setFormRecurringDay('Sunday');
    setFormRepeatEndDate('');
    setFormEnableSelfCheckIn(true);
    setFormMandatoryCheckIn(false);
    setFormEnableCheckOut(false);
    setFormEnableFamilyCheckIn(true);
    setFormPublishDate(defaultDate);
    setFormPublishTime('08:00 AM');
    setFormEventManagerMemberId('');
    setFormEnableChildParentTags(false);
    setFormSecurityCodeDigits(4);
    setFormEnableRegistration(false);
    setFormAllowGuestRegistration(true);
    setFormRegistrationFormId('');
    setFormIsPaid(false);
    setFormAllowPayLaterOrFree(true);
    setFormRegistrationFee('');
    setFormTicketCapacityMode('UNLIMITED');
    setFormMaxTickets('100');
    setFormEnableFamilyTickets(false);
    setFormIncomeCategory(
      availableIncomeCategories[0] || IncomeCategory.OFFERING
    );
    setFormFundId(funds[0]?.id || '');
    setFormEnableDonations(false);
    setFormDonationTitle('Event Offering');
    setFormDonationFundId(funds[0]?.id || '');
    setFormDonationCategory(
      availableIncomeCategories[0] || IncomeCategory.OFFERING
    );
    setFormSuggestedAmounts('100, 500, 1000');
    setFormNotifyMemberId('');
    setFormNotifyOnCancellation(true);
    setFormNotifyOnNewRegistration(true);
    setFormNotifyChannels(['IN_APP', 'WHATSAPP']);
    setFormAlsoCreateServicePlan(false);
    setCreateEventTab('DETAILS');
    setFormCalendarName('Main Church Calendar');
    setFormRegistrationDeadline('');
    setIsCategoryDropdownOpen(false);
    setIsVenueDropdownOpen(false);
    setIsFormOpen(true);
  };

  useEffect(() => {
    if (initialOpenCreateFromServicePlan) {
      openCreateModal();
      setFormAlsoCreateServicePlan(true);
      setCameFromServicePlan(true);
      onClearInitialOpenCreateFromServicePlan?.();
    }
  }, [initialOpenCreateFromServicePlan]);

  const openEditModal = (ev: ChurchEvent) => {
    setEditingEvent(ev);
    setFormTitle(ev.title);
    setFormCategory(ev.category);
    setFormDate(ev.date);
    setFormStartTime(ev.startTime);
    setFormEndTime(ev.endTime || '');
    setFormIsAllDay(Boolean(ev.isAllDay));
    setFormIsMultiDay(Boolean(ev.isMultiDay));
    setFormMultiDayTimings(
      ev.multiDayTimings && ev.multiDayTimings.length > 0
        ? ev.multiDayTimings
        : [{ date: ev.date, startTime: ev.startTime, endTime: ev.endTime || '11:30 AM' }]
    );
    setFormLocation(ev.location || '');
    setFormAllocatedResourceIds(ev.allocatedResourceIds || []);
    setFormShiftedEquipment(ev.shiftedEquipmentAllocations || []);
    setFormMapUrl(ev.mapUrl || '');
    setFormDescription(ev.description || '');
    setFormPosterUrl(ev.posterUrl || '');
    setFormRecurrence(ev.recurrence || 'NONE');
    setFormRecurringDay(ev.recurringDay || 'Sunday');
    setFormRepeatEndDate(ev.repeatEndDate || '');
    setFormEnableSelfCheckIn(ev.enableSelfCheckIn ?? true);
    setFormMandatoryCheckIn(Boolean(ev.mandatoryCheckIn));
    setFormEnableCheckOut(Boolean(ev.enableCheckOut));
    setFormEnableFamilyCheckIn(ev.enableFamilyCheckIn ?? true);
    setFormPublishDate(ev.publishDate || '');
    setFormPublishTime(ev.publishTime || '08:00 AM');
    setFormEventManagerMemberId(ev.eventManagerMemberId || '');
    setFormEnableChildParentTags(Boolean(ev.enableChildParentTags));
    setFormSecurityCodeDigits(ev.securityCodeDigits === 3 ? 3 : 4);
    setFormEnableRegistration(Boolean(ev.enableRegistration));
    setFormAllowGuestRegistration(ev.allowGuestRegistration ?? true);
    setFormRegistrationFormId(ev.registrationFormId || '');
    setFormIsPaid(Boolean(ev.isPaid));
    setFormAllowPayLaterOrFree(ev.allowPayLaterOrFree ?? true);
    setFormRegistrationFee(
      ev.registrationFee !== undefined ? String(ev.registrationFee) : ''
    );
    setFormTicketCapacityMode(ev.ticketCapacityMode || 'UNLIMITED');
    setFormMaxTickets(
      ev.maxTickets !== undefined ? String(ev.maxTickets) : '100'
    );
    setFormEnableFamilyTickets(Boolean(ev.enableFamilyTickets));
    setFormIncomeCategory(
      ev.incomeCategory || availableIncomeCategories[0] || IncomeCategory.OFFERING
    );
    setFormFundId(ev.fundId || funds[0]?.id || '');
    setFormEnableDonations(Boolean(ev.enableDonations));
    setFormDonationTitle(ev.donationTitle || 'Event Offering');
    setFormDonationFundId(ev.donationFundId || funds[0]?.id || '');
    setFormDonationCategory(
      ev.donationCategory || availableIncomeCategories[0] || IncomeCategory.OFFERING
    );
    setFormSuggestedAmounts(
      ev.suggestedDonationAmounts && ev.suggestedDonationAmounts.length > 0
        ? ev.suggestedDonationAmounts.join(', ')
        : '100, 500, 1000'
    );
    setFormNotifyMemberId(ev.notifyMemberId || '');
    setFormNotifyOnCancellation(ev.notifyOnCancellation ?? true);
    setFormNotifyOnNewRegistration(ev.notifyOnNewRegistration ?? true);
    setFormNotifyChannels(
      ev.notifyChannels && ev.notifyChannels.length > 0
        ? ev.notifyChannels
        : ['IN_APP', 'WHATSAPP']
    );
    setFormAlsoCreateServicePlan(false);
    setCreateEventTab('DETAILS');
    setIsCategoryDropdownOpen(false);
    setIsVenueDropdownOpen(false);
    setIsFormOpen(true);
  };

  const handlePosterFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    onResult: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const rawDataUrl = reader.result;
        // Preserve original quality directly when file size is reasonable (<= 2MB)
        if (file.size <= 2 * 1024 * 1024) {
          onResult(rawDataUrl);
          return;
        }
        const img = new Image();
        img.onload = () => {
          try {
            const maxDim = 2400;
            let { width, height } = img;
            if (width <= maxDim && height <= maxDim) {
              onResult(rawDataUrl);
              return;
            }
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              ctx.drawImage(img, 0, 0, width, height);
              const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
              const highQualityDataUrl = canvas.toDataURL(outMime, 0.95);
              onResult(highQualityDataUrl);
              return;
            }
          } catch {
            // fallback to original
          }
          onResult(rawDataUrl);
        };
        img.onerror = () => onResult(rawDataUrl);
        img.src = rawDataUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  // Open Interactive Google Maps Picker Dialog
  const openMapPickerDialog = () => {
    const initialQuery = formLocation.trim() || churchName || 'Church';
    setMapSearchInput(initialQuery);
    setSelectedMapPlace({
      id: 'current_loc',
      name: initialQuery,
      fullAddress: initialQuery,
    });
    setIsMapPickerOpen(true);
    performMapPlaceSearch(initialQuery);
  };

  const performMapPlaceSearch = async (query: string) => {
    const q = query.trim();
    if (!q) {
      setMapPlaceResults([]);
      return;
    }
    setIsSearchingMap(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          q
        )}&limit=6&addressdetails=1`,
        {
          headers: {
            Accept: 'application/json',
          },
        }
      );
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          const mapped: MapPlaceResult[] = data.map(
            (item: any, idx: number) => {
              const displayParts = String(item.display_name || q).split(',');
              return {
                id: String(item.place_id || idx),
                name: displayParts[0]?.trim() || q,
                fullAddress: String(item.display_name || q),
                lat: item.lat,
                lon: item.lon,
              };
            }
          );
          setMapPlaceResults(mapped);
          setSelectedMapPlace(mapped[0]);
          setIsSearchingMap(false);
          return;
        }
      }
    } catch {
      // Fallback if network request is blocked or offline
    }
    const fallbackSuggestions: MapPlaceResult[] = [
      {
        id: `custom_exact_${q}`,
        name: q,
        fullAddress: q,
      },
      ...savedVenues
        .filter(v => v.toLowerCase().includes(q.toLowerCase()) && v !== q)
        .map((v, i) => ({
          id: `venue_sug_${i}`,
          name: v,
          fullAddress: `${v} — ${churchName || 'Church Campus'}`,
        })),
    ];
    setMapPlaceResults(fallbackSuggestions);
    setSelectedMapPlace(fallbackSuggestions[0]);
    setIsSearchingMap(false);
  };

  // Live debounced autocomplete as user types in the Map Search input
  useEffect(() => {
    if (!isMapPickerOpen) return;
    const q = mapSearchInput.trim();
    if (!q) {
      setMapPlaceResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      performMapPlaceSearch(q);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [mapSearchInput, isMapPickerOpen]);

  const handleApplyMapSelection = () => {
    const chosenAddress =
      selectedMapPlace.fullAddress ||
      selectedMapPlace.name ||
      mapSearchInput.trim();
    if (chosenAddress) {
      setFormLocation(chosenAddress);
      const mapUrl =
        selectedMapPlace.lat && selectedMapPlace.lon
          ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${selectedMapPlace.lat},${selectedMapPlace.lon}`
            )}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              chosenAddress
            )}`;
      setFormMapUrl(mapUrl);
    }
    setIsMapPickerOpen(false);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const computedMapUrl =
      formMapUrl.trim() ||
      (formLocation.trim()
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            formLocation.trim()
          )}`
        : '');

    const formattedStart = formIsAllDay
      ? 'All Day'
      : formatAppTime(formStartTime || '09:30 AM') || '09:30 AM';
    const formattedEnd = formIsAllDay
      ? ''
      : formEndTime
      ? formatAppTime(formEndTime)
      : '';
    const parsedFee = formIsPaid
      ? Math.max(0, parseFloat(formRegistrationFee) || 0)
      : 0;
    const chosenFundId = formFundId || funds[0]?.id || undefined;
    const chosenIncomeCat =
      formIncomeCategory || availableIncomeCategories[0] || IncomeCategory.OFFERING;

    const isRecurringEnabled =
      Boolean(formRecurrence) &&
      formRecurrence !== 'NONE' &&
      formRecurrence !== 'ONCE';

    const managerMember = members.find(m => m.id === formEventManagerMemberId);
    const managerName = managerMember
      ? `${managerMember.firstName || ''} ${managerMember.lastName || ''}`.trim() ||
        managerMember.name
      : undefined;

    const notifyMember = members.find(m => m.id === formNotifyMemberId);
    const notifyMemberName = notifyMember
      ? `${notifyMember.firstName || ''} ${notifyMember.lastName || ''}`.trim() ||
        notifyMember.name
      : undefined;

    const parsedSuggestedAmounts = formSuggestedAmounts
      .split(',')
      .map(s => parseFloat(s.trim()))
      .filter(n => !isNaN(n) && n > 0);

    let resolvedBatchId = editingEvent?.batchId;
    if ((formIsPaid || formEnableDonations) && !resolvedBatchId && onAddBatch) {
      try {
        const createdBatch = await onAddBatch({
          name: `Event: ${formTitle.trim()}`,
          date: formDate,
          status: 'OPEN',
          type: TransactionType.INCOME,
          fundId: chosenFundId,
          category: chosenIncomeCat,
          notes: `Auto-created registration batch for event "${formTitle.trim()}"`,
        });
        if (createdBatch?.id) {
          resolvedBatchId = createdBatch.id;
        }
      } catch {
        // ignore
      }
    }

    const targetEventId = editingEvent ? editingEvent.id : `evt_${Date.now()}`;
    let createdServicePlanId = editingEvent?.linkedServicePlanId;

    if (formAlsoCreateServicePlan && onSaveServicePlans) {
      const spId = `sp_ev_${Date.now()}`;
      createdServicePlanId = spId;
      const newPlan: ServicePlanItem = {
        id: spId,
        linkedEventId: targetEventId,
        title: formTitle.trim(),
        date: formDate,
        startTime: formattedStart === 'All Day' ? '09:30 AM' : formattedStart,
        endTime: formattedEnd || '11:30 AM',
        serviceCategory: 'SUNDAY_MORNING',
        isRecurring: isRecurringEnabled,
        slots: [
          {
            id: `slot_${Date.now()}_1`,
            sectionTitle: 'Welcome & Opening',
            timeLabel: formattedStart === 'All Day' ? '09:30 AM' : formattedStart,
            durationMinutes: 10,
            type: 'PRAYER',
            title: 'Welcome & Opening Prayer',
          },
          {
            id: `slot_${Date.now()}_2`,
            sectionTitle: 'Praise & Worship',
            timeLabel: '09:40 AM',
            durationMinutes: 20,
            type: 'WORSHIP_SONG',
            title: 'Praise & Worship Set',
          },
          {
            id: `slot_${Date.now()}_3`,
            sectionTitle: 'Word & Ministry',
            timeLabel: '10:00 AM',
            durationMinutes: 35,
            type: 'SERMON',
            title: 'Message / Word',
          },
        ],
        volunteers: [],
        updatedAt: new Date().toISOString(),
      };
      onSaveServicePlans([newPlan, ...(effectiveServicePlans || [])]);
    }

    const commonFields: Partial<ChurchEvent> = {
      title: formTitle.trim(),
      category: formCategory,
      categoryColor: eventCategoryColors[formCategory] || 'emerald',
      date: formDate,
      startTime: formattedStart,
      endTime: formattedEnd,
      isAllDay: formIsAllDay,
      isMultiDay: formIsMultiDay,
      multiDayTimings: formIsMultiDay ? formMultiDayTimings : undefined,
      location: formLocation.trim(),
      allocatedRoomId: availableRoomsAndResources.find(
        r => r.category !== 'RESOURCE' && r.name === formLocation.trim()
      )?.id,
      allocatedRoomName: formLocation.trim(),
      allocatedResourceIds: formAllocatedResourceIds,
      allocatedResourceNames: availableRoomsAndResources
        .filter(r => formAllocatedResourceIds.includes(r.id))
        .map(r => r.name),
      shiftedEquipmentAllocations:
        formShiftedEquipment.length > 0 ? formShiftedEquipment : undefined,
      mapUrl: computedMapUrl,
      description: formDescription.trim(),
      posterUrl: formPosterUrl || undefined,
      recurrence: formRecurrence,
      recurringDay: isRecurringEnabled ? formRecurringDay || 'Sunday' : undefined,
      repeatEndDate: isRecurringEnabled && formRepeatEndDate ? formRepeatEndDate : undefined,
      enableSelfCheckIn: formEnableSelfCheckIn,
      mandatoryCheckIn: formMandatoryCheckIn,
      enableCheckOut: formEnableCheckOut,
      enableFamilyCheckIn: formEnableFamilyCheckIn,
      publishDate: formPublishDate || undefined,
      publishTime: formPublishDate ? formPublishTime : undefined,
      enableChildParentTags: formEnableChildParentTags,
      securityCodeDigits: formEnableChildParentTags ? formSecurityCodeDigits : undefined,
      eventManagerMemberId: formEventManagerMemberId || undefined,
      eventManagerName: managerName,
      enableRegistration: formEnableRegistration,
      allowGuestRegistration: formAllowGuestRegistration,
      registrationFormId: formRegistrationFormId || undefined,
      isPaid: formIsPaid,
      allowPayLaterOrFree: formIsPaid ? formAllowPayLaterOrFree : undefined,
      registrationFee: formIsPaid ? parsedFee : undefined,
      ticketCapacityMode: formTicketCapacityMode,
      maxTickets:
        formTicketCapacityMode === 'LIMITED'
          ? Math.max(1, parseInt(formMaxTickets, 10) || 100)
          : undefined,
      enableFamilyTickets: formEnableFamilyTickets,
      incomeCategory: formIsPaid ? chosenIncomeCat : undefined,
      fundId: formIsPaid ? chosenFundId : undefined,
      batchId: formIsPaid || formEnableDonations ? resolvedBatchId : editingEvent?.batchId,
      enableDonations: formEnableDonations,
      donationTitle: formEnableDonations ? formDonationTitle.trim() : undefined,
      donationFundId: formEnableDonations ? formDonationFundId || chosenFundId : undefined,
      donationCategory: formEnableDonations ? formDonationCategory : undefined,
      suggestedDonationAmounts:
        formEnableDonations && parsedSuggestedAmounts.length > 0
          ? parsedSuggestedAmounts
          : undefined,
      notifyMemberId: formNotifyMemberId || undefined,
      notifyMemberName,
      notifyOnCancellation: formNotifyOnCancellation,
      notifyOnNewRegistration: formNotifyOnNewRegistration,
      notifyChannels: formNotifyChannels,
      linkedServicePlanId: createdServicePlanId,
    };

    if (editingEvent) {
      const updated: ChurchEvent = {
        ...editingEvent,
        ...commonFields,
      } as ChurchEvent;
      persistEvents(eventList.map(ev => (ev.id === updated.id ? updated : ev)));
      setActiveEventId(updated.id);
    } else {
      const created: ChurchEvent = {
        ...(commonFields as ChurchEvent),
        id: targetEventId,
        attendees: [],
        volunteers: [],
        notes: [],
        createdAt: new Date().toISOString(),
      };
      persistEvents([created, ...eventList]);
      setActiveEventId(created.id);
      setDetailTab('OVERVIEW');
    }
    setIsFormOpen(false);
    if (cameFromServicePlan && onReturnToServicePlan) {
      setCameFromServicePlan(false);
      onReturnToServicePlan();
    }
  };

  // Family Check-In helper (checks in all members of the same household/familyName)
  const handleCheckInFamily = (member: Member) => {
    if (!activeEvent) return;
    const famName = (member.familyName || '').trim();
    const household = famName
      ? members.filter(
          m =>
            !m.isArchived &&
            (m.familyName || '').trim().toLowerCase() === famName.toLowerCase()
        )
      : [member];

    const existingMap = new Map<string, ChurchEventAttendee>();
    activeEvent.attendees.forEach(a => {
      existingMap.set(a.memberId || a.id, a);
    });

    const digits = activeEvent.securityCodeDigits === 3 ? 3 : 4;
    const randomCode =
      digits === 3
        ? String(Math.floor(100 + Math.random() * 900))
        : String(Math.floor(1000 + Math.random() * 9000));

    household.forEach(m => {
      const fullName =
        `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name;
      const isChild =
        m.familyRole === 'CHILD' ||
        m.familyRole === 'SON' ||
        m.familyRole === 'DAUGHTER';
      const existing = existingMap.get(m.id);
      existingMap.set(m.id, {
        ...(existing || {
          id: `att_${Date.now()}_${m.id}`,
          memberId: m.id,
          name: fullName,
          phone: m.mobile || m.phone,
          email: m.email,
          rsvpStatus: 'GOING',
        }),
        checkedIn: true,
        checkedInAt: new Date().toISOString(),
        isChildTag: isChild || undefined,
        parentGuardianName: isChild ? member.name : undefined,
        parentGuardianPhone: isChild ? member.mobile || member.phone : undefined,
        securityTagCode:
          isChild && activeEvent.enableChildParentTags ? randomCode : existing?.securityTagCode,
      });
    });

    const updated = {
      ...activeEvent,
      attendees: Array.from(existingMap.values()),
    };
    persistEvents(eventList.map(e => (e.id === activeEvent.id ? updated : e)));
  };

  // Check-Out Attendee helper
  const handleCheckOutAttendee = (attId: string) => {
    if (!activeEvent) return;
    const nextAttendees = activeEvent.attendees.map(a =>
      a.id === attId || a.memberId === attId
        ? { ...a, checkedOutAt: new Date().toISOString() }
        : a
    );
    const updated = { ...activeEvent, attendees: nextAttendees };
    persistEvents(eventList.map(e => (e.id === activeEvent.id ? updated : e)));
  };

  // Child & Parent Security Name Tag Check-In
  const handleCreateChildParentSecurityTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent || !kidsCheckInChildName.trim()) return;
    const digits: 4 | 6 =
      activeEvent.securityCodeDigits === 6 ? 6 : kidsSecurityDigits;
    const code = generateSecurityTagCode(digits);

    const newAtt: ChurchEventAttendee = {
      id: `att_kid_${Date.now()}`,
      memberId: kidsCheckInChildMemberId || undefined,
      name: kidsCheckInChildName.trim(),
      phone: kidsCheckInParentPhone.trim() || undefined,
      rsvpStatus: 'GOING',
      checkedIn: true,
      checkedInAt: new Date().toISOString(),
      isChildTag: true,
      parentGuardianName: kidsCheckInParentName.trim() || 'Parent / Guardian',
      parentGuardianPhone: kidsCheckInParentPhone.trim() || undefined,
      childGroupTag: kidsCheckInGroupTag.trim() || 'Sunday School / Kids',
      securityTagCode: code,
    };

    const updated = {
      ...activeEvent,
      attendees: [newAtt, ...activeEvent.attendees],
    };
    persistEvents(eventList.map(ev => (ev.id === activeEvent.id ? updated : ev)));
    setPrintedSecurityTag(newAtt);
    setKidsCheckInChildMemberId('');
    setKidsCheckInChildName('');
    setKidsCheckInParentName('');
    setKidsCheckInParentPhone('');
  };

  const handleAddEventNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent || !eventNoteInput.trim()) return;
    const newNote: ChurchEventNoteItem = {
      id: `evnote_${Date.now()}`,
      text: eventNoteInput.trim(),
      createdAt: new Date().toISOString(),
      author: 'Admin',
    };
    const updated: ChurchEvent = {
      ...activeEvent,
      notes: [newNote, ...(activeEvent.notes || [])],
    };
    persistEvents(eventList.map(ev => (ev.id === updated.id ? updated : ev)));
    setEventNoteInput('');
  };

  const handleDeleteEventNote = (noteId: string) => {
    if (!activeEvent) return;
    const updated: ChurchEvent = {
      ...activeEvent,
      notes: (activeEvent.notes || []).filter(n => n.id !== noteId),
    };
    persistEvents(eventList.map(ev => (ev.id === updated.id ? updated : ev)));
  };

  const handleRecordAttendeePayment = async (
    memberOrAtt: { id: string; name: string; memberId?: string }
  ) => {
    if (!activeEvent || !activeEvent.isPaid) return;
    const fee = activeEvent.registrationFee || 0;
    let targetBatchId = activeEvent.batchId;

    if (!targetBatchId && onAddBatch) {
      try {
        const createdBatch = await onAddBatch({
          name: `Event: ${activeEvent.title}`,
          date: activeEvent.date,
          status: 'OPEN',
          type: TransactionType.INCOME,
          fundId: activeEvent.fundId || funds[0]?.id,
          category: activeEvent.incomeCategory || IncomeCategory.OFFERING,
          notes: `Auto-created registration batch for event "${activeEvent.title}"`,
        });
        if (createdBatch?.id) targetBatchId = createdBatch.id;
      } catch {
        // ignore
      }
    }

    let createdTxId: string | undefined;
    if (onAddTransaction && fee > 0) {
      try {
        const tx = await onAddTransaction({
          date: new Date().toISOString().slice(0, 10),
          amount: fee,
          type: TransactionType.INCOME,
          category: activeEvent.incomeCategory || IncomeCategory.OFFERING,
          fundId: activeEvent.fundId || funds[0]?.id || '1',
          batchId: targetBatchId,
          memberId: memberOrAtt.memberId || memberOrAtt.id,
          paymentMethod: 'Cash',
          description: `Event Registration: ${activeEvent.title} (${memberOrAtt.name})`,
        });
        if (tx?.id) createdTxId = tx.id;
      } catch {
        // ignore
      }
    }

    const existingIdx = activeEvent.attendees.findIndex(
      a =>
        (memberOrAtt.memberId && a.memberId === memberOrAtt.memberId) ||
        a.id === memberOrAtt.id
    );
    let nextAttendees = [...activeEvent.attendees];
    if (existingIdx >= 0) {
      nextAttendees[existingIdx] = {
        ...nextAttendees[existingIdx],
        paymentStatus: 'PAID',
        amountPaid: fee,
        transactionId: createdTxId,
      };
    } else {
      nextAttendees.push({
        id: `att_${Date.now()}`,
        memberId: memberOrAtt.memberId || memberOrAtt.id,
        name: memberOrAtt.name,
        rsvpStatus: 'GOING',
        checkedIn: true,
        checkedInAt: new Date().toISOString(),
        paymentStatus: 'PAID',
        amountPaid: fee,
        transactionId: createdTxId,
      });
    }

    const updatedEvent: ChurchEvent = {
      ...activeEvent,
      batchId: targetBatchId || activeEvent.batchId,
      attendees: nextAttendees,
    };
    persistEvents(
      eventList.map(ev => (ev.id === updatedEvent.id ? updatedEvent : ev))
    );
  };

  // Category CRUD inside Adaptable Category Dropdown
  const handleAddEventCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (!allCategories.includes(trimmed)) {
      saveEventCategories([...allCategories, trimmed]);
    }
    setFormCategory(trimmed);
    setNewCategoryName('');
  };

  const handleRenameEventCategory = (oldName: string) => {
    const trimmed = editingCategoryNewName.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingCategoryOldName(null);
      return;
    }
    const nextCats = allCategories.map(c => (c === oldName ? trimmed : c));
    saveEventCategories(Array.from(new Set(nextCats)));
    if (formCategory === oldName) setFormCategory(trimmed);
    if (categoryFilter === oldName) setCategoryFilter(trimmed);
    const updatedEvents = eventList.map(ev =>
      ev.category === oldName ? { ...ev, category: trimmed } : ev
    );
    persistEvents(updatedEvents);
    setEditingCategoryOldName(null);
    setEditingCategoryNewName('');
  };

  const handleDeleteEventCategory = (catName: string) => {
    if (allCategories.length <= 1) return;
    const nextCats = allCategories.filter(c => c !== catName);
    saveEventCategories(nextCats);
    if (formCategory === catName) {
      setFormCategory(nextCats[0] || 'Sunday Service');
    }
    if (categoryFilter === catName) {
      setCategoryFilter('ALL');
    }
  };

  // Venue CRUD inside Adaptable Venue Dropdown
  const handleAddVenue = () => {
    const trimmed = newVenueName.trim();
    if (!trimmed) return;
    if (!savedVenues.includes(trimmed)) {
      saveVenuesList([...savedVenues, trimmed]);
    }
    setFormLocation(trimmed);
    setNewVenueName('');
  };

  const handleRenameVenue = (oldVenue: string) => {
    const trimmed = editingVenueNewName.trim();
    if (!trimmed || trimmed === oldVenue) {
      setEditingVenueOldName(null);
      return;
    }
    const nextVenues = savedVenues.map(v => (v === oldVenue ? trimmed : v));
    saveVenuesList(Array.from(new Set(nextVenues)));
    if (formLocation === oldVenue) setFormLocation(trimmed);
    setEditingVenueOldName(null);
    setEditingVenueNewName('');
  };

  const handleDeleteVenue = (venueName: string) => {
    const nextVenues = savedVenues.filter(v => v !== venueName);
    saveVenuesList(nextVenues);
    if (formLocation === venueName) {
      setFormLocation(nextVenues[0] || '');
    }
  };

  const confirmDeleteEvents = () => {
    if (!deleteTargetIds || deleteTargetIds.length === 0) return;
    const idSet = new Set(deleteTargetIds);
    const next = eventList.filter(e => !idSet.has(e.id));
    persistEvents(next);
    if (activeEventId && idSet.has(activeEventId)) {
      setActiveEventId(null);
    }
    bulk.clearSelection();
    setDeleteTargetIds(null);
  };

  const handleBulkCategoryChange = (newCat: string) => {
    const next = eventList.map(ev =>
      bulk.selectedIds.has(ev.id) ? { ...ev, category: newCat } : ev
    );
    persistEvents(next);
    setBulkCategoryOpen(false);
    bulk.clearSelection();
  };

  // Toggle member check-in
  const toggleCheckInMember = (member: Member) => {
    if (!activeEvent) return;
    const existing = activeEvent.attendees.find(a => a.memberId === member.id);
    let nextAttendees: ChurchEventAttendee[];
    const memberPhone = member.mobile || member.phone;
    if (existing) {
      nextAttendees = activeEvent.attendees.map(a =>
        a.memberId === member.id
          ? {
              ...a,
              checkedIn: !a.checkedIn,
              checkedInAt: !a.checkedIn ? new Date().toISOString() : undefined,
            }
          : a
      );
    } else {
      nextAttendees = [
        ...activeEvent.attendees,
        {
          id: `att_${Date.now()}_${member.id}`,
          memberId: member.id,
          name:
            `${member.firstName || ''} ${member.lastName || ''}`.trim() ||
            member.name,
          phone: memberPhone,
          email: member.email,
          rsvpStatus: 'GOING',
          checkedIn: true,
          checkedInAt: new Date().toISOString(),
        },
      ];
    }
    const updated = { ...activeEvent, attendees: nextAttendees };
    persistEvents(eventList.map(e => (e.id === activeEvent.id ? updated : e)));
  };

  const handleAddGuestCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent || !guestNameInput.trim()) return;
    const nextAttendees: ChurchEventAttendee[] = [
      ...activeEvent.attendees,
      {
        id: `att_guest_${Date.now()}`,
        name: guestNameInput.trim(),
        phone: guestPhoneInput.trim() || undefined,
        rsvpStatus: 'GOING',
        checkedIn: true,
        checkedInAt: new Date().toISOString(),
        isGuest: true,
      },
    ];
    const updated = { ...activeEvent, attendees: nextAttendees };
    persistEvents(eventList.map(e => (e.id === activeEvent.id ? updated : e)));
    setGuestNameInput('');
    setGuestPhoneInput('');
  };

  // Set RSVP status
  const setMemberRsvp = (
    member: Member,
    status: ChurchEventAttendee['rsvpStatus']
  ) => {
    if (!activeEvent) return;
    const existing = activeEvent.attendees.find(a => a.memberId === member.id);
    const memberPhone = member.mobile || member.phone;
    let nextAttendees: ChurchEventAttendee[];
    if (existing) {
      nextAttendees = activeEvent.attendees.map(a =>
        a.memberId === member.id ? { ...a, rsvpStatus: status } : a
      );
    } else {
      nextAttendees = [
        ...activeEvent.attendees,
        {
          id: `att_${Date.now()}_${member.id}`,
          memberId: member.id,
          name:
            `${member.firstName || ''} ${member.lastName || ''}`.trim() ||
            member.name,
          phone: memberPhone,
          email: member.email,
          rsvpStatus: status,
          checkedIn: false,
        },
      ];
    }
    const updated = { ...activeEvent, attendees: nextAttendees };
    persistEvents(eventList.map(e => (e.id === activeEvent.id ? updated : e)));
  };

  const handleBulkSetRsvpForFiltered = (
    status: ChurchEventAttendee['rsvpStatus']
  ) => {
    if (!activeEvent) return;
    const nextMap = new Map<string, ChurchEventAttendee>();
    activeEvent.attendees.forEach(a => {
      nextMap.set(a.memberId || a.id, a);
    });
    filteredMembers.forEach(m => {
      const existing = nextMap.get(m.id);
      const fullName =
        `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name;
      if (existing) {
        nextMap.set(m.id, { ...existing, rsvpStatus: status });
      } else {
        nextMap.set(m.id, {
          id: `att_${Date.now()}_${m.id}`,
          memberId: m.id,
          name: fullName,
          phone: m.mobile || m.phone,
          email: m.email,
          rsvpStatus: status,
          checkedIn: false,
        });
      }
    });
    const updated = {
      ...activeEvent,
      attendees: Array.from(nextMap.values()),
    };
    persistEvents(eventList.map(e => (e.id === activeEvent.id ? updated : e)));
  };

  // Assign individual volunteer
  const handleAddVolunteer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent || !volMemberId || !volRoleInput.trim()) return;
    const m = members.find(mem => mem.id === volMemberId);
    if (!m) return;
    const fullName =
      `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name;
    const alreadyExists = activeEvent.volunteers.some(
      v => v.memberId === m.id && v.role === volRoleInput.trim()
    );
    if (alreadyExists) return;
    const newVol: ChurchEventVolunteer = {
      id: `vol_${Date.now()}`,
      memberId: m.id,
      name: fullName,
      role: volRoleInput.trim(),
      phone: m.mobile || m.phone,
      email: m.email,
      status: 'CONFIRMED',
    };
    const updated = {
      ...activeEvent,
      volunteers: [...activeEvent.volunteers, newVol],
    };
    persistEvents(
      eventList.map(ev => (ev.id === activeEvent.id ? updated : ev))
    );
    setVolMemberId('');
  };

  // Assign entire team from dropdown
  const handleAssignWholeTeam = (team: CustomTeam) => {
    if (!activeEvent) return;
    const roleLabel = volRoleInput.trim() || team.name;
    const existingMemberIds = new Set(
      activeEvent.volunteers.map(v => v.memberId)
    );
    const teamMembers = members.filter(
      m => !m.isArchived && (team.memberIds || []).includes(m.id)
    );
    const availableTeamMembers = teamMembers.filter(
      m => !getMemberBlackoutConflict(m.id, m.name, activeEvent.date, blackoutDates)
    );
    const blockedCount = teamMembers.length - availableTeamMembers.length;
    const newVolunteers: ChurchEventVolunteer[] = availableTeamMembers
      .filter(m => !existingMemberIds.has(m.id))
      .map((m, idx) => ({
        id: `vol_${Date.now()}_${idx}_${m.id}`,
        memberId: m.id,
        name: `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name,
        role: `${team.name}${roleLabel !== team.name ? ` · ${roleLabel}` : ''}`,
        phone: m.mobile || m.phone,
        email: m.email,
        status: 'CONFIRMED',
      }));

    if (newVolunteers.length === 0) {
      setTeamToast(
        teamMembers.length === 0
          ? `No members are assigned to "${team.name}" yet.`
          : blockedCount > 0
            ? `${blockedCount} member(s) skipped due to Blockout Dates on ${formatDateDisplay(activeEvent.date)}.`
            : `All ${teamMembers.length} member(s) from "${team.name}" are already on this event's roster.`
      );
      window.setTimeout(() => setTeamToast(null), 3500);
      return;
    }

    const updated = {
      ...activeEvent,
      volunteers: [...activeEvent.volunteers, ...newVolunteers],
    };
    persistEvents(
      eventList.map(ev => (ev.id === activeEvent.id ? updated : ev))
    );
    setTeamToast(
      `Assigned ${newVolunteers.length} volunteer(s) from "${team.name}"${
        blockedCount > 0
          ? ` (${blockedCount} skipped due to Blockout Dates)`
          : ''
      }!`
    );
    window.setTimeout(() => setTeamToast(null), 3500);
  };

  const removeVolunteer = (volId: string) => {
    if (!activeEvent) return;
    const updated = {
      ...activeEvent,
      volunteers: activeEvent.volunteers.filter(v => v.id !== volId),
    };
    persistEvents(
      eventList.map(ev => (ev.id === activeEvent.id ? updated : ev))
    );
  };

  // Build default reminder message when opening Email or Message tab
  const populateDefaultReminderMessage = (ev: ChurchEvent, isEmail: boolean) => {
    if (isEmail) {
      if (!commSubject.trim()) {
        setCommSubject(`Reminder: ${ev.title} — ${churchName}`);
      }
      if (!commMessage.trim()) {
        setCommMessage(
          `Hi {name}, this is a friendly reminder from ${churchName} for "${ev.title}" on ${formatDateDisplay(ev.date)} at ${ev.startTime} (${ev.location || 'Main Sanctuary'}). We look forward to seeing you!`
        );
      }
    } else {
      // Keep SMS and WhatsApp message boxes completely empty unless user selects a template
      setCommMessage('');
    }
  };

  const applyEventTemplate = (
    tpl: (typeof EVENT_QUICK_TEMPLATES)[number],
    ev: ChurchEvent
  ) => {
    const replaceTokens = (str: string) =>
      str
        .replace(/\{ChurchName\}/g, churchName || 'Our Church')
        .replace(/\{EventTitle\}/g, ev.title)
        .replace(/\{EventDate\}/g, formatDateDisplay(ev.date))
        .replace(/\{EventTime\}/g, ev.startTime)
        .replace(/\{Location\}/g, ev.location || 'Main Sanctuary');
    setCommSubject(replaceTokens(tpl.subject));
    setCommMessage(replaceTokens(tpl.body));
  };

  const insertTokenIntoCommMessage = (token: string) => {
    setCommMessage(
      prev => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${token}`
    );
  };

  // Build active recipients list for Event Email/Message (with support for removing or quick-adding people)
  const getEventRecipients = (ev: ChurchEvent) => {
    const baseList: {
      key: string;
      memberId?: string;
      name: string;
      phone?: string;
      email?: string;
      badge: string;
    }[] = [];

    if (commTarget === 'RSVP_GOING') {
      ev.attendees
        .filter(a => a.rsvpStatus === 'GOING')
        .forEach(a => {
          baseList.push({
            key: a.memberId || a.id,
            memberId: a.memberId,
            name: a.name,
            phone: a.phone,
            email: a.email,
            badge: 'Going (RSVP)',
          });
        });
    } else if (commTarget === 'CHECKED_IN') {
      ev.attendees
        .filter(a => a.checkedIn)
        .forEach(a => {
          baseList.push({
            key: a.memberId || a.id,
            memberId: a.memberId,
            name: a.name,
            phone: a.phone,
            email: a.email,
            badge: 'Checked In',
          });
        });
    } else if (commTarget === 'VOLUNTEERS') {
      ev.volunteers.forEach(v => {
        baseList.push({
          key: v.memberId || v.id,
          memberId: v.memberId,
          name: v.name,
          phone: v.phone,
          email: v.email,
          badge: v.role || 'Volunteer',
        });
      });
    } else {
      members
        .filter(m => !m.isArchived)
        .forEach(m => {
          baseList.push({
            key: m.id,
            memberId: m.id,
            name: `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name,
            phone: m.mobile || m.phone,
            email: m.email,
            badge: m.membershipStatus || 'Member',
          });
        });
    }

    // Add extra quick-added members
    extraRecipientMemberIds.forEach(mId => {
      if (!baseList.some(r => r.key === mId || r.memberId === mId)) {
        const m = members.find(mem => mem.id === mId);
        if (m) {
          baseList.push({
            key: m.id,
            memberId: m.id,
            name: `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name,
            phone: m.mobile || m.phone,
            email: m.email,
            badge: 'Added',
          });
        }
      }
    });

    return baseList.filter(r => !excludedRecipientKeys.includes(r.key));
  };

  // Send or Schedule Event Email / SMS / WhatsApp
  const handleSendEventCommunication = (
    mode: 'EMAIL' | 'SMS' | 'WHATSAPP'
  ) => {
    if (!activeEvent) return;
    setCommSending(true);
    setCommFeedback(null);

    const recipients = getEventRecipients(activeEvent);
    if (recipients.length === 0) {
      setCommFeedback(
        'Please select or add at least one recipient on the left panel.'
      );
      setCommSending(false);
      return;
    }

    const template =
      commMessage.trim() ||
      `Reminder from ${churchName}: "${activeEvent.title}" is happening on ${formatDateDisplay(activeEvent.date)} at ${activeEvent.startTime} (${activeEvent.location || 'Main Sanctuary'}). We look forward to seeing you!`;

    const sampleName =
      recipients.length === 1 ? recipients[0].name || 'Friend' : 'Friend';
    const baseBody = template
      .replace(/\{name\}/gi, sampleName)
      .replace(/\{EventTitle\}/gi, activeEvent.title)
      .replace(/\{EventDate\}/gi, formatDateDisplay(activeEvent.date))
      .replace(/\{EventTime\}/gi, activeEvent.startTime)
      .replace(/\{Location\}/gi, activeEvent.location || 'Main Sanctuary')
      .replace(/\{ChurchName\}/gi, churchName || 'Our Church');

    const personalized =
      mode === 'SMS'
        ? baseBody
        : formatAttachmentListForBody(baseBody, commAttachments);

    if (isCommScheduled) {
      setCommFeedback(
        `Scheduled ${mode} to ${recipients.length} recipient(s) for ${formatDateDisplay(
          commScheduleDate
        )} at ${formatAppTime(commScheduleTime)}.`
      );
      setCommSending(false);
      setIsCommScheduled(false);
      return;
    }

    try {
      if (mode === 'EMAIL') {
        const emails = recipients
          .map(r => (r.email || '').trim())
          .filter(Boolean);
        const extraTo = emailHeaderConfig.extraToEmails
          .split(',')
          .map(s => s.trim())
          .filter(Boolean);
        const extraBcc = emailHeaderConfig.extraBccEmails
          .split(',')
          .map(s => s.trim())
          .filter(Boolean);
        const toList =
          emailHeaderConfig.deliveryMode === 'TO'
            ? [...emails, ...extraTo]
            : extraTo;
        const bccList =
          emailHeaderConfig.deliveryMode === 'BCC'
            ? [...emails, ...extraBcc]
            : extraBcc;

        if (toList.length > 0 || bccList.length > 0) {
          const subjectStr =
            commSubject.trim() ||
            `Reminder: ${activeEvent.title} — ${churchName}`;
          const params: string[] = [];
          if (bccList.length > 0) {
            params.push(`bcc=${encodeURIComponent(bccList.join(','))}`);
          }
          params.push(`subject=${encodeURIComponent(subjectStr)}`);
          params.push(
            `body=${encodeURIComponent(
              `[From: ${emailHeaderConfig.fromEmail}]\n\n${htmlToPlainText(personalized)}`
            )}`
          );
          window.location.href = `mailto:${encodeURIComponent(
            toList.join(',')
          )}?${params.join('&')}`;
          setCommFeedback(
            `Prepared Email for ${emails.length + extraTo.length + extraBcc.length} recipient(s).`
          );
        } else {
          setCommFeedback(
            'No recipients with valid email addresses found in this list.'
          );
        }
      } else if (mode === 'WHATSAPP') {
        const firstWithPhone = recipients.find(r =>
          Boolean(formatWhatsAppDigits(r.phone || ''))
        );
        if (firstWithPhone) {
          const waDigits = formatWhatsAppDigits(firstWithPhone.phone || '');
          window.location.href = `https://wa.me/${waDigits}?text=${encodeURIComponent(
            personalized
          )}`;
          setCommFeedback(
            `Opened WhatsApp message for ${recipients.length} recipient(s).`
          );
        } else {
          setCommFeedback(
            'No recipients with valid phone numbers found in this list.'
          );
        }
      } else {
        const phones = recipients
          .map(r => formatPhoneWithDialCode(r.phone || ''))
          .filter(Boolean);
        if (phones.length > 0) {
          window.location.href = `sms:${phones.join(
            ','
          )}?body=${encodeURIComponent(personalized)}`;
          setCommFeedback(`Prepared SMS for ${phones.length} recipient(s).`);
        } else {
          setCommFeedback(
            'No recipients with valid phone numbers found in this list.'
          );
        }
      }
    } finally {
      setCommSending(false);
    }
  };

  // Calendar items (Church Events + Birthdays + Wedding Anniversaries)
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] =
      [];
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const prevDate = new Date(year, month - 1, d);
      const y = prevDate.getFullYear();
      const m = String(prevDate.getMonth() + 1).padStart(2, '0');
      const dayStr = String(prevDate.getDate()).padStart(2, '0');
      cells.push({
        dateStr: `${y}-${m}-${dayStr}`,
        dayNum: d,
        isCurrentMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = `${year}-${String(month + 1).padStart(2, '0')}-${String(
        d
      ).padStart(2, '0')}`;
      cells.push({ dateStr: dt, dayNum: d, isCurrentMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - (firstDayOfWeek + daysInMonth) + 1;
      const nextDate = new Date(year, month + 1, nextDay);
      const y = nextDate.getFullYear();
      const m = String(nextDate.getMonth() + 1).padStart(2, '0');
      const dayStr = String(nextDate.getDate()).padStart(2, '0');
      cells.push({
        dateStr: `${y}-${m}-${dayStr}`,
        dayNum: nextDate.getDate(),
        isCurrentMonth: false,
      });
    }
    return cells;
  }, [calendarMonth]);

  // All unfiltered items per date (used for accurate card counts and filtered display)
  const allItemsByDateStr = useMemo(() => {
    const map: Record<string, CalendarFeedItem[]> = {};

    const ensureDateList = (dateStr: string) => {
      if (!map[dateStr]) map[dateStr] = [];
      return map[dateStr];
    };

    calendarDays.forEach(cell => {
      const list = ensureDateList(cell.dateStr);
      const cellDate = new Date(`${cell.dateStr}T00:00:00`);
      const dayName = cellDate.toLocaleDateString('en-US', { weekday: 'long' });
      const mmdd = cell.dateStr.slice(5); // MM-DD

      // 1. Church Events & Sunday School Exams/Events
      eventList.forEach(ev => {
        const evMmDd = extractMonthDay(ev.date);
        const isExactDate = ev.date === cell.dateStr;
        const isWeeklyMatch =
          ev.recurrence === 'WEEKLY' &&
          ev.recurringDay?.toLowerCase() === dayName.toLowerCase();
        const isMonthlyMatch =
          ev.recurrence === 'MONTHLY' &&
          evMmDd &&
          evMmDd.slice(3) === mmdd.slice(3);

        if (isExactDate || isWeeklyMatch || isMonthlyMatch) {
          const isSundaySchoolEv =
            ev.category === 'Sunday School' ||
            String(ev.id || '').startsWith('ss_exam_');
          list.push({
            id: `${ev.id}_${cell.dateStr}`,
            title: ev.title,
            time: ev.startTime,
            location: ev.location,
            category: isSundaySchoolEv ? 'Sunday School' : ev.category,
            type: isSundaySchoolEv ? 'SUNDAY_SCHOOL' : 'EVENT',
            eventRef: ev,
            dateStr: cell.dateStr,
          });
        }
      });

      // 2. Member Birthdays & Wedding Anniversaries (supports YYYY-MM-DD, DD/MM/YYYY, and "March 21, 1998")
      members
        .filter(m => !m.isArchived)
        .forEach(m => {
          const fullName =
            `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name;
          const rawDob = m.dateOfBirth || (m as any).dob;
          const dobMmDd = extractMonthDay(rawDob);
          if (dobMmDd && dobMmDd === mmdd) {
            list.push({
              id: `bday_${m.id}_${cell.dateStr}`,
              title: `${fullName}'s Birthday`,
              category: 'Birthday',
              type: 'BIRTHDAY',
              memberRef: m,
              dateStr: cell.dateStr,
            });
          }

          const rawAnniv = m.anniversaryDate || (m as any).anniversary;
          const annivMmDd = extractMonthDay(rawAnniv);
          if (annivMmDd && annivMmDd === mmdd) {
            list.push({
              id: `anniv_${m.id}_${cell.dateStr}`,
              title: `${fullName}'s Anniversary`,
              category: 'Wedding Anniversary',
              type: 'ANNIVERSARY',
              memberRef: m,
              dateStr: cell.dateStr,
            });
          }
        });

      // 3. Scheduled Pastoral Care Visits
      effectiveAppointments.forEach(apt => {
        if (apt.date === cell.dateStr) {
          list.push({
            id: `apt_${apt.id}_${cell.dateStr}`,
            title: `${apt.title} — ${apt.memberName}`,
            time: `${apt.startTime} – ${apt.endTime}`,
            location:
              apt.locationDetail ||
              apt.location ||
              (apt.locationMode === 'PHONE'
                ? 'Phone Call'
                : apt.locationMode === 'ONLINE'
                  ? 'Online Video'
                  : 'In-Person'),
            category: apt.appointmentTypeName || 'Pastoral Care',
            type: 'APPOINTMENT',
            appointmentRef: apt,
            dateStr: cell.dateStr,
          });
        }
      });

      // 4. Scheduled Service Plans (Synced from Service Plan page)
      effectiveServicePlans.forEach(sp => {
        if (sp.date === cell.dateStr) {
          list.push({
            id: `sp_${sp.id}_${cell.dateStr}`,
            title: sp.title,
            time: sp.endTime
              ? `${sp.startTime} – ${sp.endTime}`
              : sp.startTime,
            location: sp.themeOrSermonTitle || 'Main Sanctuary',
            category: sp.serviceCategory || 'Service Plan',
            type: 'SERVICE_PLAN',
            servicePlanRef: sp,
            dateStr: cell.dateStr,
          });
        }
      });
    });

    return map;
  }, [
    calendarDays,
    eventList,
    members,
    effectiveAppointments,
    effectiveServicePlans,
  ]);

  // Filtered items per date based on ON/OFF switches (Events, Service Plans, Sunday School, Birthdays, Anniversaries, Pastoral Care) + dropdown filter
  const getItemsForDateStr = useMemo(() => {
    const filteredMap: Record<string, CalendarFeedItem[]> = {};
    Object.entries(allItemsByDateStr).forEach(([dateStr, items]) => {
      filteredMap[dateStr] = items.filter(item => {
        if (item.type === 'EVENT' && !showCalEvents) return false;
        if (item.type === 'SERVICE_PLAN' && !showCalServicePlans) return false;
        if (item.type === 'SUNDAY_SCHOOL' && !showCalSundaySchool) return false;
        if (item.type === 'BIRTHDAY' && !showCalBirthdays) return false;
        if (item.type === 'ANNIVERSARY' && !showCalAnniversaries) return false;
        if (item.type === 'APPOINTMENT' && !showCalAppointments) return false;
        if (calendarFilter === 'ALL') return true;
        if (calendarFilter === 'EVENTS') return item.type === 'EVENT';
        if (calendarFilter === 'SERVICE_PLAN')
          return item.type === 'SERVICE_PLAN';
        if (calendarFilter === 'SUNDAY_SCHOOL')
          return item.type === 'SUNDAY_SCHOOL';
        if (calendarFilter === 'BIRTHDAYS') return item.type === 'BIRTHDAY';
        if (calendarFilter === 'ANNIVERSARIES')
          return item.type === 'ANNIVERSARY';
        if (calendarFilter === 'APPOINTMENTS')
          return item.type === 'APPOINTMENT';
        return true;
      });
    });
    return filteredMap;
  }, [
    allItemsByDateStr,
    calendarFilter,
    showCalEvents,
    showCalServicePlans,
    showCalSundaySchool,
    showCalBirthdays,
    showCalAnniversaries,
    showCalAppointments,
  ]);

  // Keep Date & Event Preview synced with the currently selected calendar date and active filters
  useEffect(() => {
    const itemsForSelected = getItemsForDateStr[selectedCalendarDate] || [];
    if (itemsForSelected.length === 0) {
      if (selectedPreviewItem !== null) {
        setSelectedPreviewItem(null);
      }
      return;
    }
    const stillValid =
      selectedPreviewItem &&
      selectedPreviewItem.dateStr === selectedCalendarDate &&
      itemsForSelected.some(it => it.id === selectedPreviewItem.id);
    if (!stillValid) {
      setSelectedPreviewItem(itemsForSelected[0]);
    }
  }, [
    selectedCalendarDate,
    getItemsForDateStr,
    selectedPreviewItem,
    showCalEvents,
    showCalServicePlans,
    showCalSundaySchool,
    showCalBirthdays,
    showCalAnniversaries,
    showCalAppointments,
  ]);

  // Counts for the category switches and active month badge
  const monthFilterCounts = useMemo(() => {
    let eventsCount = 0;
    let servicePlansCount = 0;
    let sundaySchoolCount = 0;
    let birthdaysCount = 0;
    let anniversariesCount = 0;
    let appointmentsCount = 0;
    calendarDays
      .filter(c => c.isCurrentMonth)
      .forEach(cell => {
        const list = allItemsByDateStr[cell.dateStr] || [];
        list.forEach(item => {
          if (item.type === 'EVENT') eventsCount++;
          if (item.type === 'SERVICE_PLAN') servicePlansCount++;
          if (item.type === 'SUNDAY_SCHOOL') sundaySchoolCount++;
          if (item.type === 'BIRTHDAY') birthdaysCount++;
          if (item.type === 'ANNIVERSARY') anniversariesCount++;
          if (item.type === 'APPOINTMENT') appointmentsCount++;
        });
      });
    const visibleAll =
      (showCalEvents ? eventsCount : 0) +
      (showCalServicePlans ? servicePlansCount : 0) +
      (showCalSundaySchool ? sundaySchoolCount : 0) +
      (showCalBirthdays ? birthdaysCount : 0) +
      (showCalAnniversaries ? anniversariesCount : 0) +
      (showCalAppointments ? appointmentsCount : 0);
    return {
      all: visibleAll,
      events: eventsCount,
      servicePlans: servicePlansCount,
      sundaySchool: sundaySchoolCount,
      birthdays: birthdaysCount,
      anniversaries: anniversariesCount,
      appointments: appointmentsCount,
    };
  }, [
    calendarDays,
    allItemsByDateStr,
    showCalEvents,
    showCalServicePlans,
    showCalSundaySchool,
    showCalBirthdays,
    showCalAnniversaries,
    showCalAppointments,
  ]);

  // Right-side column feed items (for the active month or selected day)
  const rightColumnFeedItems = useMemo(() => {
    const items: CalendarFeedItem[] = [];

    const cellsToScan =
      calendarFeedScope === 'SELECTED_DAY'
        ? calendarDays.filter(c => c.dateStr === selectedCalendarDate)
        : calendarDays.filter(c => c.isCurrentMonth);

    cellsToScan.forEach(cell => {
      const cellItems = getItemsForDateStr[cell.dateStr] || [];
      cellItems.forEach(item => items.push(item));
    });

    return items.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  }, [
    calendarDays,
    getItemsForDateStr,
    calendarFeedScope,
    selectedCalendarDate,
  ]);

  // Week view days around selectedCalendarDate
  const weekViewDays = useMemo(() => {
    const base = new Date(`${selectedCalendarDate}T00:00:00`);
    if (isNaN(base.getTime())) {
      return calendarDays.slice(0, 7).map(c => ({
        dateStr: c.dateStr,
        dayNum: c.dayNum,
        label: c.dateStr,
      }));
    }
    const dayOfWeek = base.getDay();
    const sunday = new Date(base);
    sunday.setDate(base.getDate() - dayOfWeek);
    const days: { dateStr: string; dayNum: number; label: string }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dayS = String(d.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${dayS}`;
      days.push({
        dateStr,
        dayNum: d.getDate(),
        label: d.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
      });
    }
    return days;
  }, [selectedCalendarDate, calendarDays]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return members
      .filter(m => !m.isArchived)
      .filter(m => {
        if (!q) return true;
        const fullName = `${m.firstName || ''} ${m.lastName || ''}`
          .trim()
          .toLowerCase();
        return (
          fullName.includes(q) ||
          m.name.toLowerCase().includes(q) ||
          (m.mobile || m.phone || '').toLowerCase().includes(q)
        );
      });
  }, [members, memberSearch]);

  // ============================================================================
  // 1. INLINE CREATE / EDIT EVENT PAGE (Centered 2-Column Desktop Layout)
  // ============================================================================
  if (isFormOpen) {
    const activeMapEmbedQuery =
      selectedMapPlace.lat && selectedMapPlace.lon
        ? `${selectedMapPlace.lat},${selectedMapPlace.lon}`
        : selectedMapPlace.fullAddress ||
          mapSearchInput.trim() ||
          formLocation.trim() ||
          churchName ||
          'Church';

    const mapEmbedSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
      activeMapEmbedQuery
    )}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

    return (
      <div className="max-w-5xl mx-auto w-full space-y-4 pb-20">
        {/* Top bar with Back button and Create / Edit Event title inline */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                if (cameFromServicePlan && onReturnToServicePlan) {
                  setCameFromServicePlan(false);
                  onReturnToServicePlan();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-slate-200 transition-colors shadow-2xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to{' '}
              {cameFromServicePlan
                ? 'Service Setlist'
                : activeTab === 'CALENDAR'
                  ? 'Event & Celebration'
                  : 'Events'}
            </button>
            <h2 className="text-base sm:text-lg font-black text-velaza-900 dark:text-white tracking-tight">
              {editingEvent ? 'Edit Event' : 'Create Event'}
            </h2>
          </div>

          {/* Full-Width 2-Tab Switcher Matching Members Individuals/Families */}
          <div className="grid grid-cols-2 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full gap-1">
            {(
              [
                { id: 'DETAILS', label: 'Details' },
                { id: 'REGISTRATION', label: 'Registration' },
              ] as const
            ).map(tab => {
              const isActive = createEventTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCreateEventTab(tab.id)}
                  className={`w-full py-2 sm:py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold text-center transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                      : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Create / Edit Event Workspace */}
        <div className="space-y-4 w-full">
          <form
            onSubmit={handleSaveForm}
            data-skip-global-confirm="true"
            className="space-y-4"
          >
            {createEventTab === 'DETAILS' && (
              <>
            {/* SECTION 1: EVENT DETAILS, SCHEDULE, LOCATION & POSTER (OPEN BY DEFAULT) */}
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-xs overflow-visible">
              <button
                type="button"
                onClick={() => toggleFormSection('SCHEDULE')}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer border-b border-velaza-100 dark:border-neutral-800"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white truncate">
                      Event Details, Schedule &amp; Location
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                    {formRecurrence && formRecurrence !== 'NONE' && formRecurrence !== 'ONCE'
                      ? `Recurring (${formRecurrence})`
                      : 'One-Time'}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-velaza-500 transition-transform ${
                      openFormSections.SCHEDULE ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {openFormSections.SCHEDULE && (
                <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {/* Left Sub-Column: Title, Category, Date, Time, Recurrence */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                        Event Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={formTitle}
                        onChange={e => setFormTitle(e.target.value)}
                        placeholder="e.g., Sunday Morning Worship Service"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="relative" ref={categoryDropdownRef}>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400">
                            Category &amp; Color
                          </label>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsCategoryDropdownOpen(prev => !prev)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 hover:border-emerald-500/60 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center justify-between gap-2 transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 bg-${
                                eventCategoryColors[formCategory] || 'emerald'
                              }-500`}
                            />
                            <span className="truncate">{formCategory}</span>
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-velaza-400 transition-transform ${
                              isCategoryDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {isCategoryDropdownOpen && (
                          <div className="absolute left-0 right-0 sm:w-80 top-full mt-1.5 z-50 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-visible animate-fade-in">
                            <div className="px-3 py-2 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                                Event Categories ({allCategories.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => setIsCategoryDropdownOpen(false)}
                                title="Close category menu"
                                className="p-1 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="p-2 max-h-56 overflow-y-auto divide-y divide-velaza-100 dark:divide-neutral-800/80">
                              {allCategories.map(cat => {
                                const catColor = eventCategoryColors[cat] || 'emerald';
                                return (
                                  <div
                                    key={cat}
                                    className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-velaza-50/80 dark:hover:bg-neutral-800/60 transition-colors"
                                  >
                                    {editingCategoryOldName === cat ? (
                                      <div className="flex items-center gap-1.5 flex-1">
                                        <input
                                          type="text"
                                          autoFocus
                                          value={editingCategoryNewName}
                                          onChange={e =>
                                            setEditingCategoryNewName(e.target.value)
                                          }
                                          onKeyDown={e => {
                                            if (e.key === 'Enter') {
                                              e.preventDefault();
                                              handleRenameEventCategory(cat);
                                            }
                                            if (e.key === 'Escape') {
                                              setEditingCategoryOldName(null);
                                            }
                                          }}
                                          className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-emerald-500 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleRenameEventCategory(cat)
                                          }
                                          className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                                          title="Save"
                                        >
                                          <Check className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setEditingCategoryOldName(null)
                                          }
                                          className="p-1 rounded-lg text-velaza-400 hover:text-velaza-700"
                                          title="Cancel"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setFormCategory(cat);
                                            setIsCategoryDropdownOpen(false);
                                          }}
                                          className="flex items-center gap-2 min-w-0 flex-1 text-left py-0.5 cursor-pointer"
                                        >
                                          <span
                                            className={`w-2.5 h-2.5 rounded-full shrink-0 bg-${catColor}-500`}
                                          />
                                          <span
                                            className={`text-xs truncate ${
                                              formCategory === cat
                                                ? 'font-black text-emerald-700 dark:text-emerald-400'
                                                : 'font-semibold text-velaza-800 dark:text-slate-200'
                                            }`}
                                          >
                                            {cat}
                                          </span>
                                          {formCategory === cat && (
                                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                          )}
                                        </button>

                                        <ActionMenu
                                          items={[
                                            {
                                              label: 'Rename Category',
                                              icon: Edit3,
                                              onClick: () => {
                                                setEditingCategoryOldName(cat);
                                                setEditingCategoryNewName(cat);
                                              },
                                            },
                                            ...(allCategories.length > 1
                                              ? [
                                                  {
                                                    label: 'Delete Category',
                                                    icon: Trash2,
                                                    variant: 'danger' as const,
                                                    skipConfirm: true,
                                                    onClick: () =>
                                                      handleDeleteEventCategory(cat),
                                                  },
                                                ]
                                              : []),
                                          ]}
                                        />
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            <div className="p-2.5 border-t border-velaza-100 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-950/70 rounded-b-2xl space-y-2">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setIsNewCategoryColorPickerOpen(prev => !prev)
                                  }
                                  title="Pick category color"
                                  className="px-2 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 inline-flex items-center gap-1 text-[11px] font-bold text-velaza-700 dark:text-slate-300 shrink-0 cursor-pointer"
                                >
                                  <span
                                    className={`w-3.5 h-3.5 rounded-full bg-${newCategoryColor}-500`}
                                  />
                                  <span>Color</span>
                                </button>
                                <input
                                  type="text"
                                  value={newCategoryName}
                                  onChange={e => setNewCategoryName(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      if (newCategoryName.trim()) {
                                        saveEventCategoryColor(
                                          newCategoryName.trim(),
                                          newCategoryColor
                                        );
                                      }
                                      handleAddEventCategory();
                                    }
                                  }}
                                  placeholder="+ Add new category..."
                                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (newCategoryName.trim()) {
                                      saveEventCategoryColor(
                                        newCategoryName.trim(),
                                        newCategoryColor
                                      );
                                    }
                                    handleAddEventCategory();
                                  }}
                                  className="px-2.5 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Add
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNewCategoryName('');
                                    setIsNewCategoryColorPickerOpen(false);
                                    setIsCategoryDropdownOpen(false);
                                  }}
                                  title="Close"
                                  className="p-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-velaza-500 hover:text-velaza-900 dark:hover:text-white shrink-0 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {isNewCategoryColorPickerOpen && (
                                <div className="flex items-center justify-between px-1 pt-1">
                                  <span className="text-[10px] font-bold text-velaza-500">
                                    Select Color:
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    {[
                                      'emerald',
                                      'blue',
                                      'rose',
                                      'amber',
                                      'purple',
                                      'pink',
                                      'indigo',
                                    ].map(cKey => (
                                      <button
                                        key={cKey}
                                        type="button"
                                        onClick={() => {
                                          setNewCategoryColor(cKey);
                                          setIsNewCategoryColorPickerOpen(false);
                                        }}
                                        className={`w-4 h-4 rounded-full bg-${cKey}-500 cursor-pointer ${
                                          newCategoryColor === cKey
                                            ? 'ring-2 ring-velaza-900 dark:ring-white'
                                            : 'opacity-50 hover:opacity-100'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                          Calendar
                        </label>
                        <CustomSelect
                          value={formCalendarName}
                          onChange={setFormCalendarName}
                          options={[
                            { value: 'Main Church Calendar', label: 'Main Church Calendar' },
                            { value: 'Worship & Services Calendar', label: 'Worship & Services Calendar' },
                            { value: 'Sunday School & Kids Calendar', label: 'Sunday School & Kids Calendar' },
                            { value: 'Youth & Outreach Calendar', label: 'Youth & Outreach Calendar' },
                            { value: 'Leadership & Ministry Calendar', label: 'Leadership & Ministry Calendar' },
                          ]}
                        />
                      </div>
                    </div>

                    <div>
                      <CustomDatePicker
                        label="Event Date"
                        value={formDate}
                        onChange={setFormDate}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFormIsAllDay(prev => !prev)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          formIsAllDay
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-700 dark:text-slate-300 border-velaza-200 dark:border-neutral-800'
                        }`}
                      >
                        {formIsAllDay ? '✓ All-Day Event' : 'All-Day Event'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormIsMultiDay(prev => {
                            const next = !prev;
                            if (next && formMultiDayTimings.length === 0) {
                              setFormMultiDayTimings([
                                {
                                  date: formDate,
                                  startTime: formStartTime || '09:30 AM',
                                  endTime: formEndTime || '11:30 AM',
                                },
                              ]);
                            }
                            return next;
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          formIsMultiDay
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-700 dark:text-slate-300 border-velaza-200 dark:border-neutral-800'
                        }`}
                      >
                        {formIsMultiDay
                          ? '✓ Multiple-Day Event'
                          : 'Multiple-Day Event'}
                      </button>
                    </div>

                    {!formIsAllDay && (
                      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                        <div>
                          <CustomTimePicker
                            label="Start Time"
                            value={formStartTime}
                            onChange={setFormStartTime}
                          />
                        </div>
                        <div>
                          <CustomTimePicker
                            label="Closing / End Time"
                            value={formEndTime}
                            onChange={setFormEndTime}
                          />
                        </div>
                      </div>
                    )}

                    {formIsMultiDay && (
                      <div className="p-3.5 rounded-2xl bg-velaza-50/60 dark:bg-neutral-950/60 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400">
                            Multi-Day Schedule ({formMultiDayTimings.length} Days)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setFormMultiDayTimings(prev => [
                                ...prev,
                                {
                                  date: formDate,
                                  startTime: '09:30 AM',
                                  endTime: '11:30 AM',
                                },
                              ])
                            }
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            + Add Day
                          </button>
                        </div>
                        {formMultiDayTimings.map((row, idx) => (
                          <div
                            key={idx}
                            className="bg-white dark:bg-neutral-900 p-3 rounded-xl border border-velaza-200 dark:border-neutral-800 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-extrabold text-velaza-700 dark:text-slate-300">
                                Day {idx + 1} Schedule
                              </span>
                              {formMultiDayTimings.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFormMultiDayTimings(prev =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  className="px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                                  title="Delete Day"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                              <CustomDatePicker
                                label="Date"
                                value={row.date}
                                onChange={val =>
                                  setFormMultiDayTimings(prev =>
                                    prev.map((r, i) =>
                                      i === idx ? { ...r, date: val } : r
                                    )
                                  )
                                }
                              />
                              <CustomTimePicker
                                label="Start"
                                value={row.startTime}
                                onChange={val =>
                                  setFormMultiDayTimings(prev =>
                                    prev.map((r, i) =>
                                      i === idx ? { ...r, startTime: val } : r
                                    )
                                  )
                                }
                              />
                              <CustomTimePicker
                                label="Close"
                                value={row.endTime}
                                onChange={val =>
                                  setFormMultiDayTimings(prev =>
                                    prev.map((r, i) =>
                                      i === idx ? { ...r, endTime: val } : r
                                    )
                                  )
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Recurring Rules */}
                    <div className="p-3.5 rounded-2xl bg-velaza-50/50 dark:bg-neutral-950/60 border border-velaza-200 dark:border-neutral-800 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                            Recurrence
                          </label>
                          <CustomSelect
                            value={formRecurrence || 'NONE'}
                            onChange={val =>
                              setFormRecurrence(val as ChurchEvent['recurrence'])
                            }
                            options={[
                              { value: 'NONE', label: 'One-Time Event' },
                              { value: 'DAILY', label: 'Daily' },
                              { value: 'WEEKLY', label: 'Weekly' },
                              { value: 'EVERY_2_WEEKS', label: 'Every 2 Weeks' },
                              { value: 'EVERY_4_WEEKS', label: 'Every 4 Weeks' },
                              { value: 'MONTHLY', label: 'Monthly' },
                              { value: 'EVERY_3_MONTHS', label: 'Every 3 Months' },
                              { value: 'EVERY_6_MONTHS', label: 'Every 6 Months' },
                              { value: 'YEARLY', label: 'Yearly' },
                            ]}
                          />
                        </div>

                        {formRecurrence &&
                          formRecurrence !== 'NONE' &&
                          formRecurrence !== 'ONCE' && (
                            <div>
                              <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                                Recurring Day *
                              </label>
                              <CustomSelect
                                value={formRecurringDay || 'Sunday'}
                                onChange={setFormRecurringDay}
                                options={[
                                  'Sunday',
                                  'Monday',
                                  'Tuesday',
                                  'Wednesday',
                                  'Thursday',
                                  'Friday',
                                  'Saturday',
                                ].map(d => ({
                                  value: d,
                                  label: d,
                                }))}
                              />
                            </div>
                          )}
                      </div>

                      {formRecurrence &&
                        formRecurrence !== 'NONE' &&
                        formRecurrence !== 'ONCE' && (
                          <div>
                            <CustomDatePicker
                              label="Repeat End Date (Optional)"
                              value={formRepeatEndDate}
                              onChange={setFormRepeatEndDate}
                            />
                          </div>
                        )}
                    </div>
                  </div>

                  {/* Right Sub-Column: Separate Room/Venue Section + Separate Inventory/Resources Section + Poster + Description */}
                  <div className="space-y-4">
                    {/* SEPARATE SECTION A: ROOM / VENUE SELECTION */}
                    <div className="p-3.5 rounded-2xl bg-velaza-50/60 dark:bg-neutral-950/70 border border-velaza-200 dark:border-neutral-800 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <label className="block text-[11px] font-black uppercase tracking-wider text-velaza-800 dark:text-slate-200">
                            Event Room / Venue
                          </label>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setIsRoomSelectorModalOpen(true)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white hover:bg-velaza-900 dark:hover:bg-emerald-500 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs"
                          >
                            <LayoutGrid className="w-3 h-3" />
                            Select Room
                          </button>
                          <button
                            type="button"
                            onClick={openMapPickerDialog}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-velaza-100 dark:bg-emerald-500/15 text-velaza-800 dark:text-emerald-300 hover:bg-velaza-200 dark:hover:bg-emerald-500/25 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" />
                            Map Location
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="relative" ref={venueDropdownRef}>
                          <div className="relative flex items-center">
                            <input
                              type="text"
                              value={formLocation}
                              onFocus={() => setIsVenueDropdownOpen(true)}
                              onChange={e => {
                                setFormLocation(e.target.value);
                                setIsVenueDropdownOpen(true);
                              }}
                              placeholder="Select or type room / venue..."
                              className="w-full pl-3.5 pr-8 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                            />
                            <button
                              type="button"
                              onClick={() => setIsVenueDropdownOpen(prev => !prev)}
                              title="Open saved venues"
                              className="absolute right-2.5 text-velaza-400 hover:text-velaza-700 dark:hover:text-white cursor-pointer"
                            >
                              <ChevronDown
                                className={`w-4 h-4 transition-transform ${
                                  isVenueDropdownOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          </div>

                          {isVenueDropdownOpen && (
                            <div className="absolute left-0 right-0 sm:w-72 top-full mt-1.5 z-50 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-visible animate-fade-in">
                              <div className="px-3 py-2 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                                  Saved Church Venues ({savedVenues.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setIsVenueDropdownOpen(false)}
                                  className="text-velaza-400 hover:text-velaza-700"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="p-2 max-h-52 overflow-y-auto divide-y divide-velaza-100 dark:divide-neutral-800/80">
                                {savedVenues.length === 0 ? (
                                  <p className="py-4 text-center text-xs text-velaza-400">
                                    No saved venues yet. Add one below!
                                  </p>
                                ) : (
                                  savedVenues.map(venue => (
                                    <div
                                      key={venue}
                                      className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-velaza-50/80 dark:hover:bg-neutral-800/60 transition-colors"
                                    >
                                      {editingVenueOldName === venue ? (
                                        <div className="flex items-center gap-1.5 flex-1">
                                          <input
                                            type="text"
                                            autoFocus
                                            value={editingVenueNewName}
                                            onChange={e =>
                                              setEditingVenueNewName(e.target.value)
                                            }
                                            onKeyDown={e => {
                                              if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleRenameVenue(venue);
                                              }
                                              if (e.key === 'Escape') {
                                                setEditingVenueOldName(null);
                                              }
                                            }}
                                            className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-emerald-500 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none"
                                          />
                                          <button
                                            type="button"
                                            onClick={() => handleRenameVenue(venue)}
                                            className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                                            title="Save"
                                          >
                                            <Check className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setEditingVenueOldName(null)
                                            }
                                            className="p-1 rounded-lg text-velaza-400 hover:text-velaza-700"
                                            title="Cancel"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      ) : (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setFormLocation(venue);
                                              setIsVenueDropdownOpen(false);
                                            }}
                                            className="flex items-center gap-2 min-w-0 flex-1 text-left py-0.5 cursor-pointer"
                                          >
                                            <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                            <span
                                              className={`text-xs truncate ${
                                                formLocation === venue
                                                  ? 'font-black text-emerald-700 dark:text-emerald-400'
                                                  : 'font-semibold text-velaza-800 dark:text-slate-200'
                                              }`}
                                            >
                                              {venue}
                                            </span>
                                            {formLocation === venue && (
                                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                            )}
                                          </button>

                                          <ActionMenu
                                            items={[
                                              {
                                                label: 'Edit Venue',
                                                icon: Edit3,
                                                onClick: () => {
                                                  setEditingVenueOldName(venue);
                                                  setEditingVenueNewName(venue);
                                                },
                                              },
                                              {
                                                label: 'Delete Venue',
                                                icon: Trash2,
                                                variant: 'danger' as const,
                                                skipConfirm: true,
                                                onClick: () =>
                                                  handleDeleteVenue(venue),
                                              },
                                            ]}
                                          />
                                        </>
                                      )}
                                    </div>
                                  ))
                                )}
                              </div>

                              <div className="p-2.5 border-t border-velaza-100 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-950/70 rounded-b-2xl">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={newVenueName}
                                    onChange={e => setNewVenueName(e.target.value)}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddVenue();
                                      }
                                    }}
                                    placeholder="Add new venue..."
                                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                                  />
                                  <button
                                    type="button"
                                    onClick={handleAddVenue}
                                    className="px-2.5 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    Add
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <input
                          type="url"
                          value={formMapUrl}
                          onChange={e => setFormMapUrl(e.target.value)}
                          placeholder="Or paste Google Maps link..."
                          className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      {/* Show selected Room's basic info if matched */}
                      {(() => {
                        const matchedRoom = availableRoomsAndResources.find(
                          r =>
                            r.category !== 'RESOURCE' &&
                            r.name.toLowerCase() === formLocation.trim().toLowerCase()
                        );
                        if (!matchedRoom || !matchedRoom.capacity) return null;
                        return (
                          <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-velaza-600 dark:text-slate-300">
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                              Room Info:
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 font-semibold">
                              Capacity: {matchedRoom.capacity}
                            </span>
                          </div>
                        );
                      })()}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                        Event Poster / Banner Image
                      </label>
                      {formPosterUrl ? (
                        <div className="relative rounded-2xl overflow-hidden border border-velaza-200 dark:border-neutral-800 bg-velaza-50 dark:bg-neutral-950">
                          <img
                            src={formPosterUrl}
                            alt="Event Poster Preview"
                            className="w-full max-h-52 object-contain bg-velaza-100/50 dark:bg-neutral-950"
                          />
                          <div className="p-2.5 flex items-center justify-between bg-white/95 dark:bg-neutral-900/95 border-t border-velaza-200 dark:border-neutral-800">
                            <span className="text-xs font-semibold text-velaza-700 dark:text-slate-300 flex items-center gap-1.5">
                              <ImageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                              Event Poster Attached
                            </span>
                            <button
                              type="button"
                              onClick={() => setFormPosterUrl('')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-500/20"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border-2 border-dashed border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/50 hover:border-velaza-400 dark:hover:border-emerald-500/50 cursor-pointer transition-colors">
                          <Upload className="w-5 h-5 text-velaza-500 dark:text-slate-400" />
                          <p className="text-xs font-bold text-velaza-800 dark:text-slate-200">
                            Upload Event Poster or Flyer
                          </p>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={e =>
                              handlePosterFileChange(e, setFormPosterUrl)
                            }
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                        Description &amp; Notes
                      </label>
                      <textarea
                        rows={3}
                        value={formDescription}
                        onChange={e => setFormDescription(e.target.value)}
                        placeholder="Add event overview, special speakers, or schedule notes..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 2: ATTENDANCE, CHECK-IN & SECURITY TAGS (COLLAPSIBLE CARD + DROPDOWN CONTROLS FOR MOBILE) */}
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-xs overflow-visible">
              <button
                type="button"
                onClick={() => toggleFormSection('CHECKIN')}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                    2
                  </span>
                  <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white truncate">
                    Attendance, Check-In &amp; Security Tags
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2.5 py-0.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 text-[11px] font-bold">
                    {formEnableChildParentTags
                      ? `Tags (${formSecurityCodeDigits}-Digit)`
                      : formEnableSelfCheckIn
                        ? 'Self Check-In'
                        : 'Standard'}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-velaza-500 transition-transform ${
                      openFormSections.CHECKIN ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {openFormSections.CHECKIN && (
                <div className="px-5 pb-5 pt-2 border-t border-velaza-100 dark:border-neutral-800 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                        Who Can Check In
                      </label>
                      <CustomSelect
                        value={
                          formMandatoryCheckIn
                            ? 'MANDATORY'
                            : formEnableSelfCheckIn
                              ? 'SELF_CHECKIN'
                              : 'ADMIN_ONLY'
                        }
                        onChange={val => {
                          if (val === 'MANDATORY') {
                            setFormMandatoryCheckIn(true);
                            setFormEnableSelfCheckIn(true);
                          } else if (val === 'SELF_CHECKIN') {
                            setFormMandatoryCheckIn(false);
                            setFormEnableSelfCheckIn(true);
                          } else {
                            setFormMandatoryCheckIn(false);
                            setFormEnableSelfCheckIn(false);
                          }
                        }}
                        options={[
                          {
                            value: 'SELF_CHECKIN',
                            label: 'Members (Phone QR) + Volunteers at Door',
                          },
                          {
                            value: 'MANDATORY',
                            label: 'Everyone Must Check In at Entrance',
                          },
                          {
                            value: 'ADMIN_ONLY',
                            label: 'Ushers / Volunteers Check In Seniors & Guests',
                          },
                        ]}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                        Family &amp; Seniors Check-In
                      </label>
                      <CustomSelect
                        value={
                          formEnableFamilyCheckIn && formEnableCheckOut
                            ? 'BOTH'
                            : formEnableFamilyCheckIn
                              ? 'FAMILY_ONLY'
                              : formEnableCheckOut
                                ? 'CHECKOUT_ONLY'
                                : 'INDIVIDUAL'
                        }
                        onChange={val => {
                          setFormEnableFamilyCheckIn(
                            val === 'BOTH' || val === 'FAMILY_ONLY'
                          );
                          setFormEnableCheckOut(
                            val === 'BOTH' || val === 'CHECKOUT_ONLY'
                          );
                        }}
                        options={[
                          {
                            value: 'FAMILY_ONLY',
                            label: 'One Person Can Check In Whole Family / Kids / Seniors',
                          },
                          {
                            value: 'BOTH',
                            label: 'Family Check-In + Record Safe Pick-Up / Check-Out',
                          },
                          {
                            value: 'CHECKOUT_ONLY',
                            label: 'One by One + Record Safe Pick-Up / Check-Out',
                          },
                          {
                            value: 'INDIVIDUAL',
                            label: 'One Person at a Time Only',
                          },
                        ]}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                        Child &amp; Parent Security Tag
                      </label>
                      <CustomSelect
                        value={
                          !formEnableChildParentTags
                            ? 'OFF'
                            : formSecurityCodeDigits === 6
                              ? 'CODE_6'
                              : formSecurityCodeDigits === 3
                                ? 'CODE_3'
                                : 'CODE_4'
                        }
                        onChange={val => {
                          if (val === 'OFF') {
                            setFormEnableChildParentTags(false);
                          } else if (val === 'CODE_6') {
                            setFormEnableChildParentTags(true);
                            setFormSecurityCodeDigits(6);
                          } else if (val === 'CODE_3') {
                            setFormEnableChildParentTags(true);
                            setFormSecurityCodeDigits(3);
                          } else {
                            setFormEnableChildParentTags(true);
                            setFormSecurityCodeDigits(4);
                          }
                        }}
                        options={[
                          { value: 'OFF', label: 'No Security Sticker Tags' },
                          {
                            value: 'CODE_4',
                            label: 'Child & Parent Security Sticker (4-Digit AB-4829)',
                          },
                          {
                            value: 'CODE_6',
                            label: 'Child & Parent Security Sticker (6-Digit AB-482917)',
                          },
                        ]}
                      />
                    </div>
                  </div>

                  {/* ChMeetings-Style Visual Child & Parent Security Tag Sticker Preview inside Form */}
                  {formEnableChildParentTags && (
                    <div className="p-4 rounded-2xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          <span className="text-xs font-extrabold text-velaza-900 dark:text-white">
                            Child &amp; Parent Matching Security Sticker Preview
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPrintedSecurityTag({
                              id: 'sample_sticker',
                              name: 'Kevin Thomas Jr.',
                              rsvpStatus: 'GOING',
                              checkedIn: true,
                              checkedInAt: new Date().toISOString(),
                              childGroupTag: 'Primary Sunday School',
                              parentGuardianName: 'Kevin & Grace Thomas',
                              phone: '+91 98400 12345',
                              securityTagCode:
                                formSecurityCodeDigits === 3 ? '742' : '4829',
                            })
                          }
                          className="px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Open Sticker Print &amp; Download</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Child Sticker */}
                        <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border-2 border-dashed border-velaza-300 dark:border-neutral-700 flex items-center justify-between gap-3">
                          <div>
                            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                              CHILD STICKER • {churchName}
                            </span>
                            <p className="text-sm font-black text-velaza-900 dark:text-white mt-0.5">
                              Kevin Thomas Jr.
                            </p>
                            <p className="text-[11px] font-semibold text-velaza-500">
                              Primary Class • {formTitle || 'Sunday Service'}
                            </p>
                          </div>
                          <div className="px-3 py-1.5 rounded-lg bg-velaza-900 dark:bg-emerald-600 text-white text-center shrink-0">
                            <span className="block text-[8px] font-bold uppercase tracking-wider">
                              CODE
                            </span>
                            <span className="text-base font-mono font-black tracking-widest">
                              {formSecurityCodeDigits === 3 ? '742' : '4829'}
                            </span>
                          </div>
                        </div>

                        {/* Parent Pick-Up Stub */}
                        <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border-2 border-dashed border-velaza-300 dark:border-neutral-700 flex items-center justify-between gap-3">
                          <div>
                            <span className="text-[9px] font-black uppercase tracking-widest text-velaza-500">
                              PARENT PICK-UP STUB
                            </span>
                            <p className="text-sm font-black text-velaza-900 dark:text-white mt-0.5">
                              Parent: Kevin &amp; Grace Thomas
                            </p>
                            <p className="text-[11px] font-semibold text-velaza-500">
                              Present this stub at pick-up
                            </p>
                          </div>
                          <div className="px-3 py-1.5 rounded-lg bg-velaza-800 dark:bg-neutral-800 text-white text-center shrink-0">
                            <span className="block text-[8px] font-bold uppercase tracking-wider">
                              MATCH
                            </span>
                            <span className="text-base font-mono font-black tracking-widest">
                              {formSecurityCodeDigits === 3 ? '742' : '4829'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* END OF DETAILS TAB / START OF REGISTRATION TAB OR REMAINING DETAILS CARDS */}
            </>
            )}

            {createEventTab === 'REGISTRATION' && (
              <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-xs overflow-visible p-5 sm:p-6 space-y-5 animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-velaza-100 dark:border-neutral-800 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-xl bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white">
                        Event Registration, Tickets &amp; Forms
                      </h3>
                      <p className="text-xs text-velaza-500 dark:text-slate-400">
                        Configure RSVP rules, ticket capacity, registration deadlines, and custom forms
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-bold ${
                      formEnableRegistration || formIsPaid
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400'
                    }`}
                  >
                    {formIsPaid
                      ? `Paid Registration (${currencySymbol}${formRegistrationFee || '0'})`
                      : formEnableRegistration
                        ? 'Free Registration On'
                        : 'Open Entry (No Registration)'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                      Registration &amp; Ticket Mode
                    </label>
                    <CustomSelect
                      value={
                        formIsPaid
                          ? 'PAID'
                          : formEnableRegistration
                            ? 'FREE_REG'
                            : 'NO_REG'
                      }
                      onChange={val => {
                        if (val === 'PAID') {
                          setFormIsPaid(true);
                          setFormEnableRegistration(true);
                        } else if (val === 'FREE_REG') {
                          setFormIsPaid(false);
                          setFormEnableRegistration(true);
                        } else {
                          setFormIsPaid(false);
                          setFormEnableRegistration(false);
                        }
                      }}
                      options={[
                        {
                          value: 'NO_REG',
                          label: 'Open Entry (No Registration Required)',
                        },
                        {
                          value: 'FREE_REG',
                          label: 'Free Registration / RSVP Enabled',
                        },
                        {
                          value: 'PAID',
                          label: 'Paid Ticket Registration',
                        },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                      Registration Form
                    </label>
                    <CustomSelect
                      value={formRegistrationFormId}
                      onChange={val => {
                        if (val === '__CREATE_NEW_FORM__') {
                          onNavigateToForms?.();
                          return;
                        }
                        setFormRegistrationFormId(val);
                      }}
                      options={[
                        { value: '', label: 'Default Event RSVP Form' },
                        ...forms.map(f => ({
                          value: f.id,
                          label: f.title,
                        })),
                        {
                          value: '__CREATE_NEW_FORM__',
                          label: '+ Create New Form...',
                        },
                      ]}
                    />
                  </div>

                  <div>
                    <CustomDatePicker
                      label="Registration Deadline (Optional)"
                      value={formRegistrationDeadline}
                      onChange={setFormRegistrationDeadline}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                      Ticket / Seat Capacity
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <CustomSelect
                          value={formTicketCapacityMode}
                          onChange={val =>
                            setFormTicketCapacityMode(
                              val as 'UNLIMITED' | 'LIMITED'
                            )
                          }
                          options={[
                            {
                              value: 'UNLIMITED',
                              label: 'Unlimited Capacity',
                            },
                            { value: 'LIMITED', label: 'Capped Seat Limit' },
                          ]}
                        />
                      </div>
                      {formTicketCapacityMode === 'LIMITED' && (
                        <input
                          type="number"
                          min="1"
                          value={formMaxTickets}
                          onChange={e => setFormMaxTickets(e.target.value)}
                          className="w-28 px-3 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                          placeholder="100"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                      Guest &amp; Family Ticket Rules
                    </label>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setFormAllowGuestRegistration(prev => !prev)
                        }
                        className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          formAllowGuestRegistration
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-600 dark:text-slate-400 border-velaza-200 dark:border-neutral-800'
                        }`}
                      >
                        {formAllowGuestRegistration
                          ? '✓ Allow Guests'
                          : 'Allow Guests'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFormEnableFamilyTickets(prev => !prev)
                        }
                        className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          formEnableFamilyTickets
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-600 dark:text-slate-400 border-velaza-200 dark:border-neutral-800'
                        }`}
                      >
                        {formEnableFamilyTickets
                          ? '✓ Family Tickets'
                          : 'Family Tickets'}
                      </button>
                      {formIsPaid && (
                        <button
                          type="button"
                          onClick={() =>
                            setFormAllowPayLaterOrFree(prev => !prev)
                          }
                          className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            formAllowPayLaterOrFree
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-600 dark:text-slate-400 border-velaza-200 dark:border-neutral-800'
                          }`}
                        >
                          {formAllowPayLaterOrFree
                            ? '✓ Pay-Later / Free Option'
                            : 'Pay-Later / Free Option'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {formIsPaid && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                        Ticket Price ({currencySymbol})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={formRegistrationFee}
                        onChange={e => setFormRegistrationFee(e.target.value)}
                        placeholder="e.g. 500"
                        className="w-full px-3 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                        Income Category
                      </label>
                      <CustomSelect
                        value={formIncomeCategory}
                        onChange={setFormIncomeCategory}
                        options={availableIncomeCategories.map(cat => ({
                          value: cat,
                          label: cat,
                        }))}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                        Destination Fund
                      </label>
                      <CustomSelect
                        value={formFundId || funds[0]?.id || ''}
                        onChange={setFormFundId}
                        options={funds.map(f => ({
                          value: f.id,
                          label: f.name,
                        }))}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {createEventTab === 'DETAILS' && (
              <>

            {/* SECTION 4: EVENT DONATIONS & GIVING (COLLAPSIBLE CARD) */}
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-xs overflow-visible">
              <button
                type="button"
                onClick={() => toggleFormSection('DONATIONS')}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                    4
                  </span>
                  <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white truncate">
                    Donations &amp; Event Giving
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                      formEnableDonations
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400'
                    }`}
                  >
                    {formEnableDonations ? 'Donations On' : 'Optional'}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-velaza-500 transition-transform ${
                      openFormSections.DONATIONS ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {openFormSections.DONATIONS && (
                <div className="px-5 pb-5 pt-2 border-t border-velaza-100 dark:border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-velaza-700 dark:text-slate-300">
                      Allow attendees to give a special offering or donation for this event
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormEnableDonations(prev => !prev)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        formEnableDonations
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-700 dark:text-slate-300 border-velaza-200 dark:border-neutral-800'
                      }`}
                    >
                      {formEnableDonations
                        ? '✓ Donations Enabled'
                        : '+ Enable Donations'}
                    </button>
                  </div>

                  {formEnableDonations && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                          Donation Title
                        </label>
                        <input
                          type="text"
                          value={formDonationTitle}
                          onChange={e => setFormDonationTitle(e.target.value)}
                          placeholder="e.g., Special Love Offering"
                          className="w-full px-3 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                          Suggested Amounts ({currencySymbol})
                        </label>
                        <input
                          type="text"
                          value={formSuggestedAmounts}
                          onChange={e => setFormSuggestedAmounts(e.target.value)}
                          placeholder="100, 500, 1000"
                          className="w-full px-3 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                          Category (Auto-Routes to Linked Fund)
                        </label>
                        <CustomSelect
                          value={formDonationCategory}
                          onChange={val => {
                            setFormDonationCategory(val);
                            const matchedCustomCat = propCustomCategories.find(
                              c => c.name === val && c.fundId
                            );
                            if (matchedCustomCat?.fundId) {
                              setFormDonationFundId(matchedCustomCat.fundId);
                            } else if (funds[0]?.id) {
                              setFormDonationFundId(funds[0].id);
                            }
                          }}
                          options={availableIncomeCategories.map(cat => ({
                            value: cat,
                            label: cat,
                          }))}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* SECTION 5: EVENT MANAGER & NOTIFICATION CHANNELS */}
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-xs overflow-visible">
              <button
                type="button"
                onClick={() => toggleFormSection('NOTIFICATIONS')}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                    5
                  </span>
                  <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white truncate">
                    Event Manager &amp; Notifications
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2.5 py-0.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 text-[11px] font-bold">
                    {formNotifyChannels.length} Channel
                    {formNotifyChannels.length === 1 ? '' : 's'}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-velaza-500 transition-transform ${
                      openFormSections.NOTIFICATIONS ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {openFormSections.NOTIFICATIONS && (
                <div className="px-5 pb-5 pt-2 border-t border-velaza-100 dark:border-neutral-800 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    {/* Live Type-and-Search Event Manager Member Selector */}
                    <div className="relative">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                        Event Manager (Search by Name or Phone)
                      </label>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={
                            eventManagerSearchQuery ||
                            (() => {
                              const found = members.find(
                                m => m.id === formEventManagerMemberId
                              );
                              return found ? found.name : '';
                            })()
                          }
                          onFocus={() => setIsEventManagerDropdownOpen(true)}
                          onChange={e => {
                            setEventManagerSearchQuery(e.target.value);
                            setIsEventManagerDropdownOpen(true);
                          }}
                          placeholder="Type manager name or phone..."
                          className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                        />
                        {(eventManagerSearchQuery ||
                          formEventManagerMemberId) && (
                          <button
                            type="button"
                            onClick={() => {
                              setEventManagerSearchQuery('');
                              setFormEventManagerMemberId('');
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {isEventManagerDropdownOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1 p-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-2xl max-h-52 overflow-y-auto z-40 space-y-1">
                          {members
                            .filter(m => !m.isArchived)
                            .filter(m => {
                              const q = eventManagerSearchQuery
                                .trim()
                                .toLowerCase();
                              if (!q) return true;
                              return (
                                m.name.toLowerCase().includes(q) ||
                                (m.mobile || '').toLowerCase().includes(q) ||
                                (m.memberCode || '').toLowerCase().includes(q)
                              );
                            })
                            .slice(0, 12)
                            .map(m => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setFormEventManagerMemberId(m.id);
                                  setEventManagerSearchQuery(m.name);
                                  setIsEventManagerDropdownOpen(false);
                                }}
                                className="w-full px-3 py-2 rounded-lg hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                  {m.name}
                                </span>
                                <span className="text-[10px] font-mono text-velaza-500 shrink-0">
                                  {m.mobile || m.memberCode || 'Select'}
                                </span>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1.5">
                        Notification Channels
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {(
                          [
                            { id: 'IN_APP', label: 'In-App' },
                            { id: 'EMAIL', label: 'Email' },
                            { id: 'WHATSAPP', label: 'WhatsApp' },
                            { id: 'PUSH', label: 'Push' },
                          ] as const
                        ).map(ch => {
                          const active = formNotifyChannels.includes(ch.id);
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() =>
                                setFormNotifyChannels(prev =>
                                  prev.includes(ch.id)
                                    ? prev.filter(x => x !== ch.id)
                                    : [...prev, ch.id]
                                )
                              }
                              className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                                active
                                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                                  : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-600 dark:text-slate-400 border-velaza-200 dark:border-neutral-800'
                              }`}
                            >
                              {active ? `✓ ${ch.label}` : ch.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            </>
            )}

            {/* Sticky / Bottom Submit Bar with Schedule Publish Button */}
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-2 relative">
              {!editingEvent ? (
                <button
                  type="button"
                  onClick={() => setFormAlsoCreateServicePlan(prev => !prev)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    formAlsoCreateServicePlan
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-800 dark:text-emerald-300 border-velaza-200 dark:border-neutral-800'
                  }`}
                >
                  {formAlsoCreateServicePlan
                    ? '✓ Also Create Service Plan'
                    : '+ Also Create Service Plan'}
                </button>
              ) : (
                <div />
              )}

              <div className="flex flex-wrap items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 text-xs font-bold hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>

                {/* Schedule Publish Button + Popover */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setIsSchedulePublishPopoverOpen(prev => !prev)
                    }
                    className="px-4 py-2 rounded-xl border border-emerald-600/50 dark:border-emerald-500/50 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-100/80 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {formPublishDate
                        ? `Scheduled (${formatDateDisplay(formPublishDate)})`
                        : 'Schedule Publish'}
                    </span>
                  </button>

                  {isSchedulePublishPopoverOpen && (
                    <div className="absolute right-0 bottom-full mb-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-4 z-50 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-velaza-900 dark:text-white">
                          Schedule Event Publish
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsSchedulePublishPopoverOpen(false)}
                          className="p-1 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <CustomDatePicker
                        label="Publish Date"
                        value={formPublishDate}
                        onChange={setFormPublishDate}
                      />
                      <CustomTimePicker
                        label="Publish Time"
                        value={formPublishTime}
                        onChange={setFormPublishTime}
                      />
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setFormPublishDate('');
                            setIsSchedulePublishPopoverOpen(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-velaza-500 hover:text-rose-600 cursor-pointer"
                        >
                          Clear
                        </button>
                        <button
                          type="submit"
                          onClick={() => setIsSchedulePublishPopoverOpen(false)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm &amp; Schedule
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
                >
                  {editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* IN-APP GOOGLE MAPS PLACE PICKER DIALOG WITH LIVE AUTOCOMPLETE & "OK" BUTTON */}
        {isMapPickerOpen && (
          <div
            className="fixed inset-x-0 top-14 bottom-0 z-[85] bg-black/50 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4"
            onClick={() => setIsMapPickerOpen(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            >
              {/* Dialog Header */}
              <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                    Select Event Location on Map
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMapPickerOpen(false)}
                  className="p-1 rounded-lg text-velaza-400 hover:text-velaza-800 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search Bar inside Dialog with Live Related Results */}
              <div className="p-3.5 border-b border-velaza-100 dark:border-neutral-800 bg-velaza-50/60 dark:bg-neutral-950/60 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoFocus
                      value={mapSearchInput}
                      onChange={e => setMapSearchInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          performMapPlaceSearch(mapSearchInput);
                        }
                      }}
                      placeholder="Start typing place, church, address, or city..."
                      className="w-full pl-8 pr-8 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                    {mapSearchInput && (
                      <button
                        type="button"
                        onClick={() => setMapSearchInput('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => performMapPlaceSearch(mapSearchInput)}
                    disabled={isSearchingMap}
                    className="px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    {isSearchingMap ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Navigation className="w-3.5 h-3.5" />
                    )}
                    Search
                  </button>
                </div>

                {/* Live Matching Places List (Click a place to pin on map) */}
                {mapPlaceResults.length > 0 && (
                  <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500 px-1">
                      Related Places (Click to pin on map)
                    </p>
                    {mapPlaceResults.map(place => {
                      const isSelected = selectedMapPlace.id === place.id;
                      return (
                        <button
                          key={place.id}
                          type="button"
                          onClick={() => setSelectedMapPlace(place)}
                          className={`w-full text-left px-3 py-1.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-900 dark:text-emerald-200 font-bold'
                              : 'bg-white dark:bg-neutral-900 border-velaza-200/70 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="truncate">{place.fullAddress}</span>
                          </div>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Interactive Embedded Google Map View */}
              <div className="relative flex-1 min-h-[240px] sm:min-h-[280px] bg-velaza-100 dark:bg-neutral-950">
                <iframe
                  title="Google Maps Location Picker"
                  src={mapEmbedSrc}
                  className="w-full h-full min-h-[240px] sm:min-h-[280px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              {/* Selected Place Bar + Cancel & OK Buttons */}
              <div className="p-3.5 border-t border-velaza-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500">
                    Selected Location
                  </p>
                  <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                    {selectedMapPlace.fullAddress ||
                      mapSearchInput.trim() ||
                      'No place selected'}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsMapPickerOpen(false)}
                    className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyMapSelection}
                    className="px-5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    OK
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SEPARATE POPUP MODAL 1: SELECT ROOM / HALL */}
        {isRoomSelectorModalOpen && (
          <div
            className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
            onClick={() => setIsRoomSelectorModalOpen(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            >
              <div className="px-4 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                    Select Event Room / Hall
                  </h3>
                  <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                    Choose a prayer hall, sanctuary, classroom, or off-site venue
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRoomSelectorModalOpen(false)}
                  className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-800 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
                {availableRoomsAndResources
                  .filter(r => r.category !== 'RESOURCE')
                  .map(room => {
                    const isSelected =
                      formLocation.trim().toLowerCase() ===
                      room.name.trim().toLowerCase();
                    return (
                      <div
                        key={room.id}
                        onClick={() => {
                          setFormLocation(room.name);
                          if (room.mapUrl) setFormMapUrl(room.mapUrl);
                          setIsRoomSelectorModalOpen(false);
                        }}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                          isSelected
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500'
                            : 'bg-velaza-50/50 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 hover:border-emerald-500/50'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-black text-velaza-900 dark:text-white">
                              {room.name}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-[10px] font-bold text-velaza-600 dark:text-slate-300">
                              {room.category === 'SUNDAY_SCHOOL'
                                ? 'Sunday School Room'
                                : room.isOffSite
                                ? 'Off-Site Location'
                                : 'Campus Hall / Room'}
                            </span>
                            {room.capacity ? (
                              <span className="text-[11px] font-bold text-velaza-500 dark:text-slate-400">
                                • Cap: {room.capacity}
                              </span>
                            ) : null}
                          </div>
                          {room.locationFloor && (
                            <p className="text-xs text-velaza-500 dark:text-slate-400">
                              {room.locationFloor}
                              {room.addressLocation ? ` — ${room.addressLocation}` : ''}
                            </p>
                          )}
                          {(room.assignedEquipment || []).length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {(room.assignedEquipment || []).map((eq, idx) => (
                                <span
                                  key={
                                    eq.resourceId ||
                                    eq.equipmentId ||
                                    `${eq.name || eq.equipmentName || 'eq'}-${idx}`
                                  }
                                  className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold"
                                >
                                  {eq.quantity}× {eq.name || eq.equipmentName}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
                            isSelected
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-slate-200'
                          }`}
                        >
                          {isSelected ? '✓ Selected' : 'Select Room'}
                        </button>
                      </div>
                    );
                  })}
              </div>

              <div className="p-3.5 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 bg-velaza-50/50 dark:bg-neutral-950/50">
                <button
                  type="button"
                  onClick={() => {
                    setIsRoomSelectorModalOpen(false);
                    openMapPickerDialog();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Pick Off-Site Venue on Map
                </button>
                <button
                  type="button"
                  onClick={() => setIsRoomSelectorModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SEPARATE POPUP MODAL 2: SELECT & SHIFT INVENTORY RESOURCES */}
        {isResourceSelectorModalOpen && (
          <div
            className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
            onClick={() => setIsResourceSelectorModalOpen(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="px-4 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                    Select Inventory Resources &amp; Shift Room Equipment
                  </h3>
                  <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                    Allocate available inventory items or shift speakers/mixers from another hall for {formLocation || 'this event'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsResourceSelectorModalOpen(false)}
                  className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-800 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-5 flex-1">
                {/* Part 1: Available Inventory Resources */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-velaza-700 dark:text-slate-300">
                    A. Available Inventory Resources
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {availableRoomsAndResources
                      .filter(r => r.category === 'RESOURCE')
                      .map(resItem => {
                        const isSelected = formAllocatedResourceIds.includes(
                          resItem.id
                        );
                        return (
                          <button
                            key={resItem.id}
                            type="button"
                            onClick={() =>
                              setFormAllocatedResourceIds(prev =>
                                prev.includes(resItem.id)
                                  ? prev.filter(id => id !== resItem.id)
                                  : [...prev, resItem.id]
                              )
                            }
                            className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                : 'bg-velaza-50/70 dark:bg-neutral-950 text-velaza-800 dark:text-slate-200 border-velaza-200 dark:border-neutral-800 hover:border-emerald-500'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">
                                {resItem.name}
                              </p>
                              <p
                                className={`text-[10px] ${
                                  isSelected
                                    ? 'text-emerald-100'
                                    : 'text-velaza-500 dark:text-slate-400'
                                }`}
                              >
                                {resItem.assignedRoomName
                                  ? `Assigned: ${resItem.assignedRoomName}`
                                  : 'General Pool'}{' '}
                                {resItem.quantity ? `• Qty: ${resItem.quantity}` : ''}
                              </p>
                            </div>
                            <span className="text-xs font-black shrink-0">
                              {isSelected ? '✓ Added' : '+ Add'}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Part 2: Shift Installed Equipment from Another Room (e.g., Main Sanctuary -> Small Hall) */}
                <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 space-y-3">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-300">
                      B. Shift Equipment from Another Hall / Room
                    </h4>
                    <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                      Need extra speakers, mics, or mixer from Main Sanctuary or another hall for this event? Shift them temporarily below:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1">
                        Source Room
                      </label>
                      <CustomSelect
                        value={shiftSourceRoomId}
                        onChange={val => {
                          setShiftSourceRoomId(val);
                          const rm = availableRoomsAndResources.find(
                            r => r.id === val
                          );
                          const firstEq = rm?.assignedEquipment?.[0];
                          setShiftEquipmentId(
                            firstEq?.equipmentId || firstEq?.resourceId || ''
                          );
                          setShiftQuantity(1);
                        }}
                        options={availableRoomsAndResources
                          .filter(
                            r =>
                              r.category !== 'RESOURCE' &&
                              (r.assignedEquipment || []).length > 0
                          )
                          .map(r => ({
                            value: r.id,
                            label: r.name,
                          }))}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1">
                        Equipment Item
                      </label>
                      <CustomSelect
                        value={shiftEquipmentId}
                        onChange={val => {
                          setShiftEquipmentId(val);
                          setShiftQuantity(1);
                        }}
                        options={(
                          availableRoomsAndResources.find(
                            r => r.id === shiftSourceRoomId
                          )?.assignedEquipment || []
                        ).map(eq => ({
                          value: eq.equipmentId || eq.resourceId || '',
                          label: `${eq.equipmentName || eq.name || 'Equipment'} (${eq.quantity} avail)`,
                        }))}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="w-20">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-400 mb-1">
                          Qty
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={
                            availableRoomsAndResources
                              .find(r => r.id === shiftSourceRoomId)
                              ?.assignedEquipment?.find(
                                e =>
                                  (e.equipmentId || e.resourceId) ===
                                  shiftEquipmentId
                              )?.quantity || 10
                          }
                          value={shiftQuantity}
                          onChange={e =>
                            setShiftQuantity(
                              Math.max(1, parseInt(e.target.value, 10) || 1)
                            )
                          }
                          className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const srcRoom = availableRoomsAndResources.find(
                            r => r.id === shiftSourceRoomId
                          );
                          const eq = srcRoom?.assignedEquipment?.find(
                            e =>
                              (e.equipmentId || e.resourceId) ===
                              shiftEquipmentId
                          );
                          if (!srcRoom || !eq) return;
                          setFormShiftedEquipment(prev => [
                            ...prev,
                            {
                              equipmentId:
                                eq.equipmentId || eq.resourceId || `eq_${Date.now()}`,
                              equipmentName:
                                eq.equipmentName || eq.name || 'Equipment',
                              fromRoomName: srcRoom.name,
                              toRoomName: formLocation || 'Event Venue',
                              quantity: Math.min(shiftQuantity, eq.quantity),
                            },
                          ]);
                        }}
                        className="mt-4 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer shrink-0"
                      >
                        + Shift
                      </button>
                    </div>
                  </div>

                  {formShiftedEquipment.length > 0 && (
                    <div className="pt-2 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        Shifted for this Event:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {formShiftedEquipment.map((s, idx) => (
                          <span
                            key={`${s.equipmentId}_${idx}`}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-amber-300 dark:border-amber-700 text-xs font-bold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5"
                          >
                            <span>
                              {s.quantity}× {s.equipmentName} ({s.fromRoomName} →{' '}
                              {s.toRoomName})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setFormShiftedEquipment(prev =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="text-velaza-400 hover:text-rose-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3.5 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-end bg-velaza-50/50 dark:bg-neutral-950/50">
                <button
                  type="button"
                  onClick={() => setIsResourceSelectorModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Done ({formAllocatedResourceIds.length + formShiftedEquipment.length} Selected)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 2. INLINE OPENED EVENT WORKSPACE (Groups-Style Workspace Layout)
  // ============================================================================
  if (activeEvent) {
    const checkedInCount = activeEvent.attendees.filter(a => a.checkedIn).length;
    const goingCount = activeEvent.attendees.filter(
      a => a.rsvpStatus === 'GOING'
    ).length;
    const maybeCount = activeEvent.attendees.filter(
      a => a.rsvpStatus === 'MAYBE'
    ).length;
    const declinedCount = activeEvent.attendees.filter(
      a => a.rsvpStatus === 'DECLINED'
    ).length;

    const eventMapHref =
      activeEvent.mapUrl ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        activeEvent.location || churchName || 'Church'
      )}`;

    const workspaceTabs: {
      id: EventWorkspaceTab;
      label: string;
      icon: React.FC<{ className?: string }>;
    }[] = [
      { id: 'OVERVIEW', label: 'Poster & Notes', icon: ImageIcon },
      { id: 'CHECKIN', label: `Check-In (${checkedInCount})`, icon: UserCheck },
      { id: 'RSVP', label: `RSVP (${goingCount})`, icon: CheckCircle2 },
      {
        id: 'VOLUNTEERS',
        label: `Teams (${activeEvent.volunteers.length})`,
        icon: Users,
      },
      { id: 'EMAIL', label: 'Send Email', icon: Mail },
      { id: 'MESSAGE', label: 'Send Message', icon: MessageSquare },
    ];

    const activeWorkspaceTabLabel =
      workspaceTabs.find(t => t.id === detailTab)?.label || 'Overview';

    const recipientsPreview = getEventRecipients(activeEvent);
    const selectedTeamObj =
      teams.find(t => t.id === selectedTeamFilterId) || null;
    const volunteerPoolMembers = selectedTeamObj
      ? members.filter(
          m => !m.isArchived && (selectedTeamObj.memberIds || []).includes(m.id)
        )
      : members.filter(m => !m.isArchived);

    return (
      <div className="space-y-4">
        {/* Top bar outside above the card: Back button on the left + Return to Member Profile if navigated from Member Profile */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveEventId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-slate-200 transition-colors shadow-2xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to {activeTab === 'CALENDAR' ? 'Calendar' : 'Events'}
            </button>
            {returnToMemberName && onReturnToMemberProfile && (
              <button
                type="button"
                onClick={onReturnToMemberProfile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors shadow-2xs cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Back to {returnToMemberName}&apos;s Profile
              </button>
            )}
          </div>
        </div>

        {/* Compact Groups-Style Workspace Header Card + Lengthy Tabs + Mobile Details Sheet Trigger */}
        <div className="p-3.5 sm:px-5 sm:py-4 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 space-y-3 shadow-xs">
          <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-velaza-900 dark:text-white tracking-tight truncate">
                  {activeEvent.title}
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  {activeEvent.category}
                </span>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap text-xs text-velaza-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <CalendarIcon className="w-3.5 h-3.5 text-velaza-400" />
                  {formatDateDisplay(activeEvent.date)} ({activeEvent.startTime}
                  {activeEvent.endTime ? ` – ${activeEvent.endTime}` : ''})
                </span>
                {activeEvent.location && (
                  <a
                    href={eventMapHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-emerald-600 dark:hover:text-emerald-400 inline-flex items-center gap-1 hover:underline"
                    title="Open in Google Maps"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{activeEvent.location}</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <MobileDetailTriggerButton
                onClick={() => setIsMobileEventDetailsOpen(true)}
                label="Details"
              />
              <ActionMenu
                items={[
                  {
                    label: 'Edit Event',
                    icon: Edit3,
                    onClick: () => openEditModal(activeEvent),
                  },
                  {
                    label: 'Delete Event',
                    icon: Trash2,
                    variant: 'danger',
                    onClick: () => setDeleteTargetIds([activeEvent.id]),
                  },
                ]}
              />
            </div>
          </div>

          {/* Lengthy Segmented Workspace Tabs Mirroring Group Details */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-velaza-50/80 dark:bg-neutral-950/60 border border-velaza-200/80 dark:border-neutral-800 p-1 rounded-xl">
            {workspaceTabs.map(tab => {
              const Icon = tab.icon;
              const isActive = detailTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setDetailTab(tab.id);
                    setCommFeedback(null);
                    if (tab.id === 'EMAIL')
                      populateDefaultReminderMessage(activeEvent, true);
                    if (tab.id === 'MESSAGE')
                      populateDefaultReminderMessage(activeEvent, false);
                  }}
                  title={tab.label}
                  className={`flex-1 min-w-fit h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-xs'
                      : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-neutral-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Two-Column Event Workspace: Left Tabs Content + Right Persistent Event Details Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-4 min-w-0">

        {/* OVERVIEW TAB: Description, Event Notes & Summary Cards on TOP, Event Poster Card at BOTTOM */}
        {detailTab === 'OVERVIEW' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs p-5 sm:p-6 space-y-5">
              {/* 1. Description */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-velaza-500 dark:text-slate-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Event Description
                  </h3>
                  {activeEvent.isPaid && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-black">
                      Paid Event · {currencySymbol}
                      {(activeEvent.registrationFee || 0).toLocaleString()} (
                      {activeEvent.incomeCategory || 'Offering'})
                    </span>
                  )}
                </div>
                {activeEvent.description ? (
                  <p className="text-sm text-velaza-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {activeEvent.description}
                  </p>
                ) : (
                  <p className="text-xs italic text-velaza-400 dark:text-slate-500">
                    No description added for this event yet. Use the 3-dot menu
                    in the top-right to edit event details.
                  </p>
                )}
              </div>

              {/* 2. Event Notes Section (+ Add Note & Saved Notes List) */}
              <div className="pt-4 border-t border-velaza-100 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-velaza-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Event Notes ({(activeEvent.notes || []).length})
                  </h3>
                </div>
                <form
                  onSubmit={handleAddEventNote}
                  data-skip-global-confirm="true"
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={eventNoteInput}
                    onChange={e => setEventNoteInput(e.target.value)}
                    placeholder="Add an event note, logistics update, or planning reminder..."
                    className="flex-1 px-3.5 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Note
                  </button>
                </form>

                {(activeEvent.notes || []).length > 0 && (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {(activeEvent.notes || []).map(note => (
                      <div
                        key={note.id}
                        className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-950/70 border border-velaza-200/70 dark:border-neutral-800 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-semibold text-velaza-900 dark:text-slate-200 whitespace-pre-wrap">
                            {note.text}
                          </p>
                          <p className="text-[10px] text-velaza-400 dark:text-slate-500">
                            {formatDateDisplay(note.createdAt.slice(0, 10))}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteEventNote(note.id)}
                          className="p-1 rounded-lg text-velaza-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0 cursor-pointer"
                          title="Delete Note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Summary Strip: Location Map Link, Check-In, RSVP, Volunteers */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4 border-t border-velaza-100 dark:border-neutral-800">
                <a
                  href={eventMapHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/50 hover:border-emerald-500/40 transition-colors group"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-velaza-500 dark:text-slate-400 mb-1">
                    <span>GOOGLE MAPS VENUE</span>
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="text-sm font-black text-velaza-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                    {activeEvent.location || 'Main Sanctuary'}
                  </p>
                </a>

                <button
                  type="button"
                  onClick={() => setDetailTab('CHECKIN')}
                  className="p-3.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/50 hover:border-emerald-500/40 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs font-bold text-velaza-500 dark:text-slate-400 mb-1">
                    CHECKED IN
                  </p>
                  <p className="text-lg font-black text-emerald-700 dark:text-emerald-400">
                    {checkedInCount} Attendee{checkedInCount === 1 ? '' : 's'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDetailTab('RSVP')}
                  className="p-3.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/50 hover:border-emerald-500/40 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs font-bold text-velaza-500 dark:text-slate-400 mb-1">
                    CONFIRMED RSVP
                  </p>
                  <p className="text-lg font-black text-velaza-900 dark:text-white">
                    {goingCount} Going
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDetailTab('VOLUNTEERS')}
                  className="p-3.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/50 hover:border-emerald-500/40 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs font-bold text-velaza-500 dark:text-slate-400 mb-1">
                    SERVING TEAM
                  </p>
                  <p className="text-lg font-black text-velaza-900 dark:text-white">
                    {activeEvent.volunteers.length} Scheduled
                  </p>
                </button>
              </div>
            </div>

            {/* 4. Event Poster / Banner Image Card at the BOTTOM */}
            {activeEvent.posterUrl && (
              <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
                <div className="px-5 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-velaza-500 dark:text-slate-400 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Event Poster / Flyer
                  </span>
                </div>
                <div className="relative bg-velaza-950/5 dark:bg-black/40 p-3 sm:p-5 flex items-center justify-center">
                  <img
                    src={activeEvent.posterUrl}
                    alt={activeEvent.title}
                    className="w-full max-h-[560px] object-contain rounded-xl"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* CHECK-IN WORKSPACE (Member, Family, Check-Out & Child/Parent Security Tag) */}
        {detailTab === 'CHECKIN' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                    Member &amp; Family Check-In
                  </h3>
                  <div className="relative w-full sm:w-60">
                    <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={e => setMemberSearch(e.target.value)}
                      placeholder="Search member or family..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="divide-y divide-velaza-100 dark:divide-neutral-800 max-h-96 overflow-y-auto">
                  {filteredMembers.length === 0 ? (
                    <p className="text-xs text-velaza-400 dark:text-slate-500 py-6 text-center">
                      No members match your search.
                    </p>
                  ) : (
                    filteredMembers.map(m => {
                      const att = activeEvent.attendees.find(
                        a => a.memberId === m.id
                      );
                      const isCheckedIn = Boolean(att?.checkedIn);
                      const isCheckedOut = Boolean(att?.checkedOutAt);
                      const isPaidAtt = att?.paymentStatus === 'PAID';
                      const fullName =
                        `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                        m.name;
                      return (
                        <div
                          key={m.id}
                          className="py-2.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                              {fullName}
                              {m.familyName && (
                                <span className="ml-1.5 text-[10px] font-semibold text-velaza-500">
                                  ({m.familyName})
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                              {m.mobile || m.phone || m.email || 'Member'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                            {activeEvent.isPaid &&
                              (isPaidAtt ? (
                                <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                                  Paid {currencySymbol}
                                  {(
                                    att?.amountPaid ||
                                    activeEvent.registrationFee ||
                                    0
                                  ).toLocaleString()}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRecordAttendeePayment({
                                      id: m.id,
                                      memberId: m.id,
                                      name: fullName,
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-[11px] font-bold transition-colors cursor-pointer"
                                >
                                  Record Fee ({currencySymbol}
                                  {(
                                    activeEvent.registrationFee || 0
                                  ).toLocaleString()}
                                  )
                                </button>
                              ))}

                            {m.familyName &&
                              (activeEvent.enableFamilyCheckIn ?? true) && (
                                <button
                                  type="button"
                                  onClick={() => handleCheckInFamily(m)}
                                  className="px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-slate-300 hover:border-emerald-500 cursor-pointer"
                                  title="Check in entire family household"
                                >
                                  Family Check-In
                                </button>
                              )}

                            <button
                              type="button"
                              onClick={() => toggleCheckInMember(m)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                isCheckedIn
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                  : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-200 dark:hover:bg-neutral-700'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              {isCheckedIn ? 'Checked In' : 'Check In'}
                            </button>

                            {isCheckedIn &&
                              activeEvent.enableCheckOut &&
                              !isCheckedOut &&
                              att && (
                                <button
                                  type="button"
                                  onClick={() => handleCheckOutAttendee(att.id)}
                                  className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[11px] font-bold cursor-pointer"
                                >
                                  Check Out
                                </button>
                              )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {/* Child & Parent Security Tag Check-In Card */}
                <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-velaza-900 dark:text-white inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Child &amp; Parent Security Tag</span>
                    </h3>
                    <div className="inline-flex rounded-lg bg-velaza-100 dark:bg-neutral-800 p-0.5">
                      {([4, 6] as const).map(d => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setKidsSecurityDigits(d)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                            kidsSecurityDigits === d
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                              : 'text-velaza-600 dark:text-slate-400'
                          }`}
                        >
                          {d}-Digit
                        </button>
                      ))}
                    </div>
                  </div>
                  <form
                    onSubmit={handleCreateChildParentSecurityTag}
                    data-skip-global-confirm="true"
                    className="space-y-2.5"
                  >
                    {/* Searchable Child / Member Input */}
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={kidsCheckInChildName}
                        onFocus={() => setIsKidsChildDropdownOpen(true)}
                        onChange={e => {
                          setKidsCheckInChildName(e.target.value);
                          setKidsCheckInChildMemberId('');
                          setIsKidsChildDropdownOpen(true);
                        }}
                        placeholder="Search Child / Member or type Guest Child *"
                        className="w-full px-3 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                      />
                      {isKidsChildDropdownOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-30"
                            onClick={() => setIsKidsChildDropdownOpen(false)}
                          />
                          <div className="absolute left-0 right-0 top-full mt-1 z-40 max-h-48 overflow-y-auto rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-xl divide-y divide-velaza-100 dark:divide-neutral-800 p-1">
                            {members
                              .filter(m => !m.isArchived)
                              .filter(m => {
                                const q = kidsCheckInChildName.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  m.name.toLowerCase().includes(q) ||
                                  (m.familyName || '').toLowerCase().includes(q)
                                );
                              })
                              .slice(0, 12)
                              .map(m => {
                                const guardians = getHouseholdGuardiansForMember(
                                  m,
                                  members
                                );
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => {
                                      setKidsCheckInChildMemberId(m.id);
                                      setKidsCheckInChildName(m.name);
                                      if (guardians.length > 0) {
                                        setKidsCheckInParentName(guardians[0].member.name);
                                        setKidsCheckInParentPhone(
                                          stripLeadingZeroFromPhone(
                                            guardians[0].member.mobile || guardians[0].member.phone || ''
                                          )
                                        );
                                      } else {
                                        const resolved = resolveMemberContact(m, members);
                                        if (resolved.parentName) {
                                          setKidsCheckInParentName(resolved.parentName);
                                          setKidsCheckInParentPhone(
                                            stripLeadingZeroFromPhone(resolved.phone || '')
                                          );
                                        }
                                      }
                                      setIsKidsChildDropdownOpen(false);
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center justify-between gap-2 cursor-pointer"
                                  >
                                    <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                      {m.name}
                                    </span>
                                    {m.familyName && (
                                      <span className="text-[10px] font-semibold text-velaza-500 truncate">
                                        {m.familyName}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Household Parent / Guardian Quick Switcher */}
                    {(() => {
                      const selectedChildObj = members.find(
                        m => m.id === kidsCheckInChildMemberId
                      );
                      if (!selectedChildObj) return null;
                      const guardians = getHouseholdGuardiansForMember(
                        selectedChildObj,
                        members
                      );
                      if (guardians.length === 0) return null;
                      return (
                        <div className="space-y-1">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500">
                            Household Parent / Guardian
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {guardians.map(g => {
                              const isSelected = kidsCheckInParentName === g.member.name;
                              return (
                                <button
                                  key={g.member.id}
                                  type="button"
                                  onClick={() => {
                                    setKidsCheckInParentName(g.member.name);
                                    setKidsCheckInParentPhone(
                                      stripLeadingZeroFromPhone(g.member.mobile || g.member.phone || '')
                                    );
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300'
                                  }`}
                                >
                                  {g.member.name} ({g.relation})
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    <input
                      type="text"
                      value={kidsCheckInGroupTag}
                      onChange={e => setKidsCheckInGroupTag(e.target.value)}
                      placeholder="Class / Group (e.g. Primary Class)"
                      className="w-full px-3 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                    />
                    <input
                      type="text"
                      value={kidsCheckInParentName}
                      onChange={e => setKidsCheckInParentName(e.target.value)}
                      placeholder="Parent / Guardian Name"
                      className="w-full px-3 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                    />
                    <PhoneInputWithCountryCode
                      value={kidsCheckInParentPhone}
                      onChange={setKidsCheckInParentPhone}
                      placeholder="Parent Phone"
                      compact
                    />
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="submit"
                        className="w-full py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Check In &amp; Print Child + Parent Tags
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsKioskDrawerOpen(prev => !prev)}
                        className="w-full py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        {isKioskDrawerOpen
                          ? 'Hide Full Check-In Kiosk & Printer'
                          : 'Open Full Check-In Kiosk & QR Mode'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* First-Time Guest Check-In */}
                <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 space-y-3 shadow-xs">
                  <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                    Guest Check-In
                  </h3>
                  <form
                    onSubmit={handleAddGuestCheckIn}
                    data-skip-global-confirm="true"
                    className="space-y-2.5"
                  >
                    <input
                      type="text"
                      value={guestNameInput}
                      onChange={e => setGuestNameInput(e.target.value)}
                      placeholder="Guest Full Name"
                      className="w-full px-3 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                    />
                    <PhoneInputWithCountryCode
                      value={guestPhoneInput}
                      onChange={setGuestPhoneInput}
                      placeholder="Phone (Optional)"
                      compact
                    />
                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 text-velaza-900 dark:text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      + Check In Guest
                    </button>
                  </form>

                  <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800">
                    <h4 className="text-xs font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                      Checked-In Roster ({checkedInCount})
                    </h4>
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {activeEvent.attendees
                        .filter(a => a.checkedIn)
                        .map(a => (
                          <div
                            key={a.id}
                            className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950/70 gap-2"
                          >
                            <div className="min-w-0">
                              <span className="text-velaza-900 dark:text-slate-200 font-semibold truncate block">
                                {a.name}
                              </span>
                              {a.securityTagCode && (
                                <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                  Tag #{a.securityTagCode} •{' '}
                                  {a.childGroupTag || 'Kids'}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {a.securityTagCode && (
                                <button
                                  type="button"
                                  onClick={() => setPrintedSecurityTag(a)}
                                  className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold cursor-pointer"
                                >
                                  Print Tag
                                </button>
                              )}
                              {a.isGuest && (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                  Guest
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Printable Child + Parent Security Name Tag Modal */}
            {printedSecurityTag && (
              <div
                onClick={() => setPrintedSecurityTag(null)}
                className="fixed inset-0 z-[150] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <div
                  onClick={e => e.stopPropagation()}
                  className="w-full max-w-md rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-5 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-3">
                    <h4 className="text-sm font-black text-velaza-900 dark:text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Matching Child &amp; Parent Security Tags</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setPrintedSecurityTag(null)}
                      className="p-1 text-velaza-400 hover:text-velaza-900 dark:hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {/* Child Badge */}
                    <div className="p-4 rounded-xl border-2 border-dashed border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          CHILD NAME TAG • {churchName}
                        </span>
                        <p className="text-base font-black text-velaza-900 dark:text-white mt-0.5">
                          {printedSecurityTag.name}
                        </p>
                        <p className="text-xs font-bold text-velaza-600 dark:text-slate-300">
                          {printedSecurityTag.childGroupTag || 'Kids Ministry'} •{' '}
                          {formatDateDisplay(activeEvent.date)} ({activeEvent.startTime})
                        </p>
                      </div>
                      <div className="px-3 py-2 rounded-xl bg-velaza-900 dark:bg-emerald-600 text-white text-center shrink-0">
                        <span className="block text-[9px] font-bold uppercase">
                          SECURITY CODE
                        </span>
                        <span className="text-lg font-mono font-black tracking-widest">
                          {printedSecurityTag.securityTagCode}
                        </span>
                      </div>
                    </div>

                    {/* Parent Pick-Up Receipt Tag */}
                    <div className="p-4 rounded-xl border-2 border-dashed border-velaza-300 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-950 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-velaza-500">
                          PARENT / GUARDIAN PICK-UP TAG
                        </span>
                        <p className="text-sm font-black text-velaza-900 dark:text-white mt-0.5">
                          Parent: {printedSecurityTag.parentGuardianName || 'Guardian'}
                        </p>
                        <p className="text-xs text-velaza-600 dark:text-slate-400">
                          Child: {printedSecurityTag.name} •{' '}
                          {formatDateDisplay(activeEvent.date)}
                        </p>
                      </div>
                      <div className="px-3 py-2 rounded-xl bg-velaza-800 dark:bg-neutral-800 text-white text-center shrink-0">
                        <span className="block text-[9px] font-bold uppercase">
                          MATCH CODE
                        </span>
                        <span className="text-lg font-mono font-black tracking-widest">
                          {printedSecurityTag.securityTagCode}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setPrintedSecurityTag(null)}
                      className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300 cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const code = printedSecurityTag.securityTagCode || '4829';
                        const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
                          <rect width="600" height="360" fill="#f8fafc" rx="16"/>
                          <rect x="20" y="20" width="560" height="150" fill="#ffffff" stroke="#10b981" stroke-width="2" stroke-dasharray="6,6" rx="12"/>
                          <text x="40" y="52" font-family="sans-serif" font-size="12" font-weight="bold" fill="#047857">CHILD SECURITY STICKER • ${(churchName || 'CHURCH').toUpperCase()}</text>
                          <text x="40" y="92" font-family="sans-serif" font-size="24" font-weight="bold" fill="#0f172a">${printedSecurityTag.name}</text>
                          <text x="40" y="125" font-family="sans-serif" font-size="14" fill="#475569">${printedSecurityTag.childGroupTag || 'Kids Ministry'} • ${activeEvent?.date || ''}</text>
                          <rect x="430" y="45" width="125" height="95" fill="#065f46" rx="10"/>
                          <text x="492" y="72" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#a7f3d0">SECURITY CODE</text>
                          <text x="492" y="115" text-anchor="middle" font-family="monospace" font-size="28" font-weight="bold" fill="#ffffff">${code}</text>
                          <rect x="20" y="190" width="560" height="150" fill="#ffffff" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6,6" rx="12"/>
                          <text x="40" y="222" font-family="sans-serif" font-size="12" font-weight="bold" fill="#475569">PARENT / GUARDIAN PICK-UP STUB</text>
                          <text x="40" y="262" font-family="sans-serif" font-size="20" font-weight="bold" fill="#0f172a">Parent: ${printedSecurityTag.parentGuardianName || 'Guardian'}</text>
                          <text x="40" y="295" font-family="sans-serif" font-size="14" fill="#475569">Child: ${printedSecurityTag.name} • Present stub at pick-up</text>
                          <rect x="430" y="215" width="125" height="95" fill="#1e293b" rx="10"/>
                          <text x="492" y="242" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#cbd5e1">MATCH CODE</text>
                          <text x="492" y="285" text-anchor="middle" font-family="monospace" font-size="28" font-weight="bold" fill="#ffffff">${code}</text>
                        </svg>`;
                        const blob = new Blob([svgContent], {
                          type: 'image/svg+xml;charset=utf-8',
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `security-tag-${printedSecurityTag.name.replace(/\s+/g, '-').toLowerCase()}-${code}.svg`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      }}
                      className="px-3.5 py-2 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-emerald-50 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Sticker</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        printThermalSecuritySticker({
                          childName: printedSecurityTag.name,
                          groupOrEventName: `${printedSecurityTag.childGroupTag || 'Kids Ministry'} • ${activeEvent.title}`,
                          guardianName:
                            printedSecurityTag.parentGuardianName || 'Guardian',
                          guardianPhone: printedSecurityTag.parentGuardianPhone,
                          securityCode:
                            printedSecurityTag.securityTagCode || 'AB-4829',
                          dateLabel: formatDateDisplay(activeEvent.date),
                          churchName,
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Thermal / Bluetooth Sticker</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {isKioskDrawerOpen && (
              <div className="pt-4 border-t border-velaza-200 dark:border-neutral-800">
                <CheckInKioskManager
                  members={members}
                  events={eventList}
                  onSaveEvents={persistEvents}
                  churchName={churchName}
                  embedded
                  defaultEventId={activeEvent.id}
                />
              </div>
            )}
          </div>
        )}

        {/* RSVP WORKSPACE WITH HELPER GUIDE BANNER & BULK ACTIONS */}
        {detailTab === 'RSVP' && (
          <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
            {/* Helper Guide Banner explaining how RSVP works */}
            {showRsvpGuide && (
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <p className="font-black text-velaza-900 dark:text-white">
                      How Event RSVP Tracker Works
                    </p>
                    <p className="text-velaza-700 dark:text-slate-300 leading-relaxed">
                      <strong>RSVP</strong> records who plans to attend{' '}
                      <strong>before</strong> the event starts: mark members as{' '}
                      <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                        Going
                      </span>
                      ,{' '}
                      <span className="text-amber-700 dark:text-amber-300 font-bold">
                        Maybe
                      </span>
                      , or{' '}
                      <span className="text-rose-700 dark:text-rose-300 font-bold">
                        Not Going
                      </span>{' '}
                      to plan seating, meals, or materials. Anyone marked{' '}
                      <strong>Going</strong> is automatically added to the{' '}
                      <em>Going (RSVPs)</em> audience in the{' '}
                      <strong>Send Email</strong> and{' '}
                      <strong>Send Message</strong> tabs!
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRsvpGuide(false)}
                  className="text-velaza-400 hover:text-velaza-800 dark:hover:text-white p-1"
                  title="Dismiss guide"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* RSVP Summary Pills + Bulk Status Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-velaza-100 dark:border-neutral-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-black">
                  Going: {goingCount}
                </span>
                <span className="px-3 py-1 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-black">
                  Maybe: {maybeCount}
                </span>
                <span className="px-3 py-1 rounded-xl bg-rose-500/15 text-rose-800 dark:text-rose-300 text-xs font-black">
                  Not Going: {declinedCount}
                </span>
                {!showRsvpGuide && (
                  <button
                    type="button"
                    onClick={() => setShowRsvpGuide(true)}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Info className="w-3 h-3" />
                    How RSVP Works
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleBulkSetRsvpForFiltered('GOING')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Mark All Going
                </button>
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={e => setMemberSearch(e.target.value)}
                    placeholder="Search members..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="divide-y divide-velaza-100 dark:divide-neutral-800 max-h-96 overflow-y-auto">
              {filteredMembers.map(m => {
                const att = activeEvent.attendees.find(
                  a => a.memberId === m.id
                );
                const status = att?.rsvpStatus;
                const fullName =
                  `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.name;
                return (
                  <div
                    key={m.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                        {fullName}
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate">
                        {m.mobile || m.phone || m.email || 'Member'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(['GOING', 'MAYBE', 'DECLINED'] as const).map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setMemberRsvp(m, st)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                            status === st
                              ? st === 'GOING'
                                ? 'bg-emerald-600 text-white'
                                : st === 'MAYBE'
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-rose-600 text-white'
                              : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                          }`}
                        >
                          {st === 'GOING'
                            ? 'Going'
                            : st === 'MAYBE'
                              ? 'Maybe'
                              : 'Not Going'}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VOLUNTEER TEAMS WORKSPACE */}
        {detailTab === 'VOLUNTEERS' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 space-y-3.5 shadow-xs">
              <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                Assign Event Team &amp; Volunteers
              </h3>

              {teamToast && (
                <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  {teamToast}
                </div>
              )}

              <form
                onSubmit={handleAddVolunteer}
                data-skip-global-confirm="true"
                className="space-y-3"
              >
                <div>
                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1">
                    Select Individual Member
                  </label>
                  <CustomSelect
                    value={volMemberId}
                    onChange={setVolMemberId}
                    placeholder="Choose member..."
                    options={[
                      { value: '', label: 'Choose member...' },
                      ...members
                        .filter(m => !m.isArchived)
                        .map(m => {
                          const fullName =
                            `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                            m.name;
                          const conflict = getMemberBlackoutConflict(
                            m.id,
                            fullName,
                            activeEvent.date,
                            blackoutDates
                          );
                          return {
                            value: m.id,
                            label: conflict
                              ? `${fullName} — Not Available (Blockout Date)`
                              : fullName,
                          };
                        }),
                    ]}
                  />
                  {volMemberId &&
                    getMemberBlackoutConflict(
                      volMemberId,
                      undefined,
                      activeEvent.date,
                      blackoutDates
                    ) && (
                      <p className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                        ⚠️ Not Available (Blockout Date:{' '}
                        {getMemberBlackoutConflict(
                          volMemberId,
                          undefined,
                          activeEvent.date,
                          blackoutDates
                        )?.reason || 'Unavailable'}
                        )
                      </p>
                    )}
                </div>
                <div className="relative" ref={volTeamDropdownRef}>
                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1">
                    Serving Role / Team
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={volRoleInput}
                      onFocus={() => {
                        if (teams.length > 0) setIsVolTeamDropdownOpen(true);
                      }}
                      onChange={e => {
                        setVolRoleInput(e.target.value);
                        if (teams.length > 0) setIsVolTeamDropdownOpen(true);
                      }}
                      placeholder="Select a team or type a custom role..."
                      className="w-full pl-3 pr-8 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                    {teams.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setIsVolTeamDropdownOpen(prev => !prev)}
                        title="Show available teams"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {isVolTeamDropdownOpen && teams.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-xl shadow-xl max-h-48 overflow-y-auto p-1 divide-y divide-velaza-100 dark:divide-neutral-800">
                      {teams.map(t => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setVolRoleInput(t.name);
                            setIsVolTeamDropdownOpen(false);
                          }}
                          className="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 text-xs hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <span className="font-bold text-velaza-900 dark:text-white truncate">
                            {t.name}
                          </span>
                          {t.leaderName && (
                            <span className="text-[10px] text-velaza-400 dark:text-slate-400 truncate">
                              {t.leaderName}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  + Assign Member to Roster
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                  Scheduled Volunteers ({activeEvent.volunteers.length})
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {activeEvent.volunteers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCommTarget('VOLUNTEERS');
                        populateDefaultReminderMessage(activeEvent, false);
                        setDetailTab('MESSAGE');
                      }}
                      className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message Volunteers
                    </button>
                  )}
                </div>
              </div>

              {activeEvent.volunteers.length === 0 ? (
                <p className="text-xs text-velaza-400 dark:text-slate-500 py-8 text-center">
                  No volunteers scheduled for this event yet. Select a team or
                  member on the left to assign!
                </p>
              ) : (
                <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {activeEvent.volunteers.map(v => (
                    <div
                      key={v.id}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                          {v.name}
                        </p>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold truncate">
                          {v.role}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeVolunteer(v.id)}
                        className="p-1.5 rounded-lg text-velaza-400 hover:text-rose-500 cursor-pointer"
                        title="Remove volunteer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SEND EMAIL OR SEND MESSAGE WORKSPACE (2-Column Layout with Left Recipient Roster & Communication-Style Composer) */}
        {(detailTab === 'EMAIL' || detailTab === 'MESSAGE') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN: Audience Selector + Live Recipient Roster with Remove & + Quick Add */}
            <div className="lg:col-span-5 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                      1. Event Recipients
                    </h3>
                    <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                      See who you are sending to, remove or quick-add people
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                  {recipientsPreview.length} People
                </span>
              </div>

              {/* 4 Audience Target Buttons */}
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'VOLUNTEERS', label: 'Event Volunteers' },
                  { id: 'RSVP_GOING', label: 'Going (RSVPs)' },
                  { id: 'CHECKED_IN', label: 'Checked-In' },
                  { id: 'ALL_MEMBERS', label: 'All Active Members' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCommTarget(opt.id as typeof commTarget)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      commTarget === opt.id
                        ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white shadow-2xs'
                        : 'bg-velaza-50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:border-emerald-500/50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Cool + Quick Add Person Searchable Dropdown */}
              <div className="relative" ref={quickAddRecipRef}>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <UserPlus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={quickAddSearch}
                      onFocus={() => setIsQuickAddOpen(true)}
                      onChange={e => {
                        setQuickAddSearch(e.target.value);
                        setIsQuickAddOpen(true);
                      }}
                      placeholder="+ Quick add someone from directory..."
                      className="w-full pl-8 pr-8 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                    {quickAddSearch && (
                      <button
                        type="button"
                        onClick={() => setQuickAddSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-velaza-400"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {(excludedRecipientKeys.length > 0 ||
                    extraRecipientMemberIds.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setExcludedRecipientKeys([]);
                        setExtraRecipientMemberIds([]);
                      }}
                      className="px-2.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-800 text-[11px] font-bold text-velaza-600 dark:text-slate-300 hover:bg-velaza-50 cursor-pointer shrink-0"
                    >
                      Reset List
                    </button>
                  )}
                </div>

                {isQuickAddOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl max-h-52 overflow-y-auto divide-y divide-velaza-100 dark:divide-neutral-800 p-1">
                    {members
                      .filter(m => !m.isArchived)
                      .filter(m => {
                        const q = quickAddSearch.trim().toLowerCase();
                        if (!q) return true;
                        const fullName =
                          `${m.firstName || ''} ${m.lastName || ''}`
                            .trim()
                            .toLowerCase() || m.name.toLowerCase();
                        return (
                          fullName.includes(q) ||
                          (m.email || '').toLowerCase().includes(q) ||
                          (m.mobile || m.phone || '').toLowerCase().includes(q)
                        );
                      })
                      .slice(0, 10)
                      .map(m => {
                        const fullName =
                          `${m.firstName || ''} ${m.lastName || ''}`.trim() ||
                          m.name;
                        const isAlreadyInList = recipientsPreview.some(
                          r => r.key === m.id || r.memberId === m.id
                        );
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setExcludedRecipientKeys(prev =>
                                prev.filter(k => k !== m.id)
                              );
                              if (!isAlreadyInList) {
                                setExtraRecipientMemberIds(prev =>
                                  prev.includes(m.id) ? prev : [...prev, m.id]
                                );
                              }
                              setQuickAddSearch('');
                              setIsQuickAddOpen(false);
                            }}
                            className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 text-xs hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-velaza-900 dark:text-white truncate">
                                {fullName}
                              </p>
                              <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate">
                                {detailTab === 'EMAIL'
                                  ? m.email || 'No email'
                                  : m.mobile || m.phone || 'No phone'}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                              {isAlreadyInList ? 'Added' : '+ Add'}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Compact Recipient Pills (Small pill-shape with Name, Badge, and X mark) */}
              <div className="max-h-56 overflow-y-auto rounded-xl border border-velaza-100 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-950/40 p-2.5">
                {recipientsPreview.length === 0 ? (
                  <div className="py-6 text-center space-y-1">
                    <p className="text-xs font-bold text-velaza-500 dark:text-slate-400">
                      No recipients in &ldquo;
                      {commTarget === 'VOLUNTEERS'
                        ? 'Event Volunteers'
                        : commTarget === 'RSVP_GOING'
                          ? 'Going (RSVPs)'
                          : commTarget === 'CHECKED_IN'
                            ? 'Checked-In'
                            : 'All Active Members'}
                      &rdquo; yet.
                    </p>
                    <p className="text-[11px] text-velaza-400 dark:text-slate-500">
                      Use the + Quick Add box above or switch audience group.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {recipientsPreview.map(person => (
                      <span
                        key={person.key}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-[11px] font-bold text-velaza-900 dark:text-white shadow-2xs"
                      >
                        <span className="truncate max-w-[130px]">
                          {person.name}
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[9px] font-black uppercase tracking-wider shrink-0">
                          {person.badge}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setExcludedRecipientKeys(prev => [
                              ...prev,
                              person.key,
                            ])
                          }
                          title={`Remove ${person.name}`}
                          className="text-velaza-400 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Communication-Style Composer (Templates, Variables, Attachments, Schedule, WhatsApp/SMS/Email) */}
            <div className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                <div className="flex items-center gap-2.5 flex-wrap">
                  {detailTab === 'EMAIL' ? (
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white">
                        2. Compose Event Email
                      </h3>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <div className="flex items-center gap-2">
                        {msgChannel === 'WHATSAPP' ? (
                          <MessageCircle className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <MessageSquare className="w-4 h-4 text-blue-600" />
                        )}
                        <h3 className="text-sm sm:text-base font-black text-velaza-900 dark:text-white">
                          2. Compose Event Message
                        </h3>
                      </div>

                      {/* WhatsApp vs SMS Channel Toggle */}
                      <div className="inline-flex rounded-xl bg-velaza-100 dark:bg-neutral-800 p-0.5">
                        <button
                          type="button"
                          onClick={() => setMsgChannel('WHATSAPP')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer ${
                            msgChannel === 'WHATSAPP'
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'text-velaza-600 dark:text-neutral-400'
                          }`}
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMsgChannel('SMS')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer ${
                            msgChannel === 'SMS'
                              ? 'bg-blue-600 text-white shadow-2xs'
                              : 'text-velaza-600 dark:text-neutral-400'
                          }`}
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>SMS</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Templates Dropdown */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                  Quick Templates
                </label>
                <select
                  defaultValue=""
                  onChange={e => {
                    const tpl = EVENT_QUICK_TEMPLATES.find(t => t.id === e.target.value);
                    if (tpl) applyEventTemplate(tpl, activeEvent);
                    e.target.value = '';
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="" disabled>
                    Select a quick template...
                  </option>
                  {EVENT_QUICK_TEMPLATES.map(tpl => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Email Subject when in EMAIL tab (Sender/Delivery controls removed per global Settings) */}
              {detailTab === 'EMAIL' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                    Email Subject
                  </label>
                  <input
                    type="text"
                    value={commSubject}
                    onChange={e => setCommSubject(e.target.value)}
                    placeholder={`Reminder: ${activeEvent.title} — ${churchName}`}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              {/* Message Content + Insert Variable Dropdown + Word/Docs Style Rich Formatting Toolbar for Email */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                    Message Content (Supports &#123;name&#125;)
                  </label>
                  <VariableInsertDropdown
                    builtInVariables={[
                      { label: '+ Recipient Name', token: '{name}' },
                      { label: '+ Event Title', token: activeEvent.title },
                      {
                        label: '+ Event Date',
                        token: formatDateDisplay(activeEvent.date),
                      },
                      { label: '+ Event Time', token: activeEvent.startTime },
                      {
                        label: '+ Venue / Location',
                        token: activeEvent.location || 'Main Sanctuary',
                      },
                      { label: '+ Church Name', token: churchName },
                    ]}
                    onInsert={token => insertTokenIntoCommMessage(token)}
                  />
                </div>
                {detailTab === 'EMAIL' ? (
                  <RichEmailBodyEditor
                    value={commMessage}
                    onChange={setCommMessage}
                    textAlign={emailTextAlign}
                    onChangeTextAlign={setEmailTextAlign}
                    placeholder="Write your event email content here..."
                    minHeightClass="min-h-[160px]"
                  />
                ) : (
                  <textarea
                    rows={5}
                    value={commMessage}
                    onChange={e => setCommMessage(e.target.value)}
                    className="w-full min-h-[110px] px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500 resize-y"
                  />
                )}
              </div>

              {/* Photo & PDF File Attachments (Available for Email and WhatsApp) */}
              {(detailTab === 'EMAIL' || msgChannel === 'WHATSAPP') && (
                <ComposerAttachmentsBar
                  attachments={commAttachments}
                  onChange={setCommAttachments}
                />
              )}

              {/* Schedule Delivery Option */}
              <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950/60 border border-velaza-100 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-velaza-900 dark:text-white">
                      Schedule Delivery
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCommScheduled(prev => !prev)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      isCommScheduled
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                    }`}
                  >
                    {isCommScheduled ? 'Scheduled Mode On' : 'Schedule Send'}
                  </button>
                </div>

                {isCommScheduled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-velaza-200/60 dark:border-neutral-800">
                    <CustomDatePicker
                      label="Delivery Date"
                      value={commScheduleDate}
                      onChange={setCommScheduleDate}
                    />
                    <CustomTimePicker
                      label="Delivery Time"
                      value={commScheduleTime}
                      onChange={setCommScheduleTime}
                    />
                  </div>
                )}
              </div>

              {commFeedback && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300 font-semibold">
                  {commFeedback}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={commSending || recipientsPreview.length === 0}
                  onClick={() =>
                    handleSendEventCommunication(
                      detailTab === 'EMAIL' ? 'EMAIL' : msgChannel
                    )
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 disabled:opacity-50 text-white text-xs sm:text-sm font-black transition-colors shadow-xs cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {commSending
                    ? 'Preparing...'
                    : isCommScheduled
                      ? `Schedule ${detailTab === 'EMAIL' ? 'Email' : msgChannel} (${recipientsPreview.length})`
                      : detailTab === 'EMAIL'
                        ? `Send Email Now (${recipientsPreview.length})`
                        : `Send ${msgChannel} Now (${recipientsPreview.length})`}
                </button>
              </div>
            </div>
          </div>
        )}
          </div>

          {/* Right Persistent Event Details Card (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4 space-y-4">
            <div className="cfb-hover-card bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-velaza-100 dark:border-neutral-800">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Event Details
                </h3>
                <button
                  type="button"
                  onClick={() => openEditModal(activeEvent)}
                  className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Edit
                </button>
              </div>
              <dl className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Category</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white text-right">{activeEvent.category}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Date</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white tabular-nums text-right">{formatDateDisplay(activeEvent.date)}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Time</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white tabular-nums text-right">
                    {activeEvent.startTime}{activeEvent.endTime ? ` – ${activeEvent.endTime}` : ''}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Venue</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white text-right truncate max-w-[60%]">
                    {activeEvent.location || 'Main Sanctuary'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Checked In</dt>
                  <dd className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{checkedInCount}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Confirmed RSVP</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white tabular-nums">{goingCount}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Serving Team</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white tabular-nums">{activeEvent.volunteers.length}</dd>
                </div>
              </dl>

              <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDetailTab('EMAIL');
                    populateDefaultReminderMessage(activeEvent, true);
                  }}
                  className="h-9 px-3 rounded-xl bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Email</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDetailTab('MESSAGE');
                    populateDefaultReminderMessage(activeEvent, false);
                  }}
                  className="h-9 px-3 rounded-xl bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Message</span>
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* Mobile Slide-Up Bottom Sheet for Event Details */}
        <MobileDetailBottomSheet
          isOpen={isMobileEventDetailsOpen}
          onClose={() => setIsMobileEventDetailsOpen(false)}
          title={activeEvent.title}
          subtitle={`${activeEvent.category} · ${formatDateDisplay(activeEvent.date)}`}
          icon={<CalendarIcon className="w-4 h-4" />}
        >
          <div className="space-y-4">
            <dl className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Schedule</dt>
                <dd className="font-bold text-velaza-900 dark:text-white tabular-nums">
                  {formatDateDisplay(activeEvent.date)} · {activeEvent.startTime}
                  {activeEvent.endTime ? ` – ${activeEvent.endTime}` : ''}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Venue</dt>
                <dd className="font-bold text-velaza-900 dark:text-white">
                  {activeEvent.location || 'Main Sanctuary'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Checked In</dt>
                <dd className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{checkedInCount}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Confirmed RSVP</dt>
                <dd className="font-bold text-velaza-900 dark:text-white tabular-nums">{goingCount}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-velaza-500 dark:text-neutral-400 font-medium">Serving Team</dt>
                <dd className="font-bold text-velaza-900 dark:text-white tabular-nums">{activeEvent.volunteers.length}</dd>
              </div>
            </dl>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsMobileEventDetailsOpen(false);
                  openEditModal(activeEvent);
                }}
                className="h-10 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Event</span>
              </button>
              <a
                href={eventMapHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 rounded-xl border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-200 text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                <span>Open Maps</span>
              </a>
            </div>
          </div>
        </MobileDetailBottomSheet>

        <ConfirmArchiveRestoreModal
          isOpen={Boolean(deleteTargetIds && deleteTargetIds.length > 0)}
          mode="DELETE"
          count={deleteTargetIds?.length || 0}
          entityLabel="event"
          onConfirm={confirmDeleteEvents}
          onCancel={() => setDeleteTargetIds(null)}
        />
      </div>
    );
  }

  // ============================================================================
  // 3. CALENDAR TAB VIEW (Show Only Events Default + Category Toggle Switches)
  // ============================================================================
  if (activeTab === 'CALENDAR') {
    const monthLabel = calendarMonth.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    const shortMonthLabel = calendarMonth.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
    const nowLocal = new Date();
    const todayStr = `${nowLocal.getFullYear()}-${String(
      nowLocal.getMonth() + 1
    ).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
    const selectedDayItems = getItemsForDateStr[selectedCalendarDate] || [];
    const activeDatesInMonth = calendarDays.filter(
      c => c.isCurrentMonth && (getItemsForDateStr[c.dateStr]?.length || 0) > 0
    );

    const CALENDAR_COLOR_PALETTE: Record<
      string,
      {
        dot: string;
        pill: string;
        icon: string;
        card: string;
      }
    > = {
      emerald: {
        dot: 'bg-emerald-500',
        pill: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/25',
        icon: 'text-emerald-600 dark:text-emerald-400',
        card: 'bg-emerald-500/10 border-emerald-500/25 hover:border-emerald-500/50',
      },
      blue: {
        dot: 'bg-blue-500',
        pill: 'bg-blue-500/15 border-blue-500/30 text-blue-800 dark:text-blue-300 hover:bg-blue-500/25',
        icon: 'text-blue-600 dark:text-blue-400',
        card: 'bg-blue-500/10 border-blue-500/25 hover:border-blue-500/50',
      },
      rose: {
        dot: 'bg-rose-500',
        pill: 'bg-rose-500/15 border-rose-500/30 text-rose-800 dark:text-rose-300 hover:bg-rose-500/25',
        icon: 'text-rose-600 dark:text-rose-400',
        card: 'bg-rose-500/10 border-rose-500/25 hover:border-rose-500/50',
      },
      amber: {
        dot: 'bg-amber-500',
        pill: 'bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25',
        icon: 'text-amber-600 dark:text-amber-400',
        card: 'bg-amber-500/10 border-amber-500/25 hover:border-amber-500/50',
      },
      purple: {
        dot: 'bg-purple-500',
        pill: 'bg-purple-500/15 border-purple-500/30 text-purple-800 dark:text-purple-300 hover:bg-purple-500/25',
        icon: 'text-purple-600 dark:text-purple-400',
        card: 'bg-purple-500/10 border-purple-500/25 hover:border-purple-500/50',
      },
      pink: {
        dot: 'bg-pink-500',
        pill: 'bg-pink-500/15 border-pink-500/30 text-pink-800 dark:text-pink-300 hover:bg-pink-500/25',
        icon: 'text-pink-600 dark:text-pink-400',
        card: 'bg-pink-500/10 border-pink-500/25 hover:border-pink-500/50',
      },
      indigo: {
        dot: 'bg-indigo-500',
        pill: 'bg-indigo-500/15 border-indigo-500/30 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-500/25',
        icon: 'text-indigo-600 dark:text-indigo-400',
        card: 'bg-indigo-500/10 border-indigo-500/25 hover:border-indigo-500/50',
      },
    };

    const getItemColorTheme = (type: CalendarFeedItem['type']) => {
      const key =
        type === 'EVENT'
          ? calendarCategoryColors.events
          : type === 'SERVICE_PLAN'
            ? calendarCategoryColors.servicePlans
            : type === 'SUNDAY_SCHOOL'
              ? calendarCategoryColors.sundaySchool
              : type === 'BIRTHDAY'
                ? calendarCategoryColors.birthdays
                : type === 'ANNIVERSARY'
                  ? calendarCategoryColors.anniversaries
                  : calendarCategoryColors.appointments;
      return CALENDAR_COLOR_PALETTE[key] || CALENDAR_COLOR_PALETTE.emerald;
    };

    return (
      <div className="space-y-3 sm:space-y-4 pb-20">
        {/* Top Header Bar: Calendar Title (Desktop) + Month/Year Selector & Single 3-Dot Menu in Top Heading Row */}
        <div
          className="relative flex items-center justify-between gap-2"
          ref={monthYearPickerRef}
        >
          <div className="hidden xl:flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white">
              Calendar
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-velaza-100 dark:bg-emerald-500/15 text-velaza-800 dark:text-emerald-300 text-xs font-black border border-velaza-200 dark:border-emerald-500/30 tabular-nums">
              {monthFilterCounts.all}
            </span>
          </div>

          <PageTopActions>
            <div
              data-mobile-top-keep="true"
              data-mobile-skip-overflow="true"
              data-keep-menu-open="true"
              className="relative flex items-center bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-xl p-0.5 shadow-2xs"
            >
              <button
                type="button"
                data-keep-menu-open="true"
                onClick={() =>
                  setCalendarMonth(
                    new Date(
                      calendarMonth.getFullYear(),
                      calendarMonth.getMonth() - 1,
                      1
                    )
                  )
                }
                title="Previous month"
                className="p-1.5 rounded-lg text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-keep-menu-open="true"
                onClick={() => {
                  setPickerYear(calendarMonth.getFullYear());
                  setIsMonthYearPickerOpen(prev => !prev);
                }}
                className="px-2 py-1 rounded-lg text-xs font-black text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="sm:hidden">{shortMonthLabel}</span>
                <span className="hidden sm:inline">{monthLabel}</span>
                <ChevronDown
                  className={`w-3 h-3 text-velaza-400 transition-transform ${
                    isMonthYearPickerOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <button
                type="button"
                data-keep-menu-open="true"
                onClick={() =>
                  setCalendarMonth(
                    new Date(
                      calendarMonth.getFullYear(),
                      calendarMonth.getMonth() + 1,
                      1
                    )
                  )
                }
                title="Next month"
                className="p-1.5 rounded-lg text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              {/* Shared Month & Year Quick Selector Popover (Works on both Mobile and Desktop) */}
              {isMonthYearPickerOpen && (
                <>
                  <div
                    data-keep-menu-open="true"
                    className="fixed inset-0 z-40"
                    onClick={() => setIsMonthYearPickerOpen(false)}
                  />
                  <div
                    data-keep-menu-open="true"
                    className="fixed right-3 top-14 sm:absolute sm:right-0 sm:top-full mt-1.5 w-64 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-3.5 z-50"
                  >
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-velaza-100 dark:border-neutral-800">
                      <button
                        type="button"
                        data-keep-menu-open="true"
                        onClick={() => setPickerYear(y => y - 1)}
                        className="p-1 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-slate-300 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-black text-velaza-900 dark:text-white">
                        {pickerYear}
                      </span>
                      <button
                        type="button"
                        data-keep-menu-open="true"
                        onClick={() => setPickerYear(y => y + 1)}
                        className="p-1 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-slate-300 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SHORT_MONTH_NAMES.map((mName, mIdx) => {
                        const isSelected =
                          calendarMonth.getFullYear() === pickerYear &&
                          calendarMonth.getMonth() === mIdx;
                        return (
                          <button
                            key={mName}
                            type="button"
                            data-keep-menu-open="true"
                            onClick={() => {
                              setCalendarMonth(new Date(pickerYear, mIdx, 1));
                              setSelectedCalendarDate(
                                `${pickerYear}-${String(mIdx + 1).padStart(
                                  2,
                                  '0'
                                )}-01`
                              );
                              setIsMonthYearPickerOpen(false);
                            }}
                            className={`py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-700 dark:text-slate-300 hover:bg-velaza-100 dark:hover:bg-neutral-800'
                            }`}
                          >
                            {mName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            <MobileHeaderMenu
              mobileSections={[
                {
                  id: 'cal-celebrations',
                  title: 'Events & Celebrations',
                  icon: Sparkles,
                  badge: String(monthFilterCounts.all),
                  defaultExpanded: true,
                  content: (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 pb-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                          Categories &amp; Colors
                        </span>
                        <button
                          type="button"
                          data-keep-menu-open="true"
                          onClick={() => setIsCalAddCategoryOpen(prev => !prev)}
                          className="px-2.5 py-1 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-[11px] font-bold text-velaza-800 dark:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
                        >
                          {isCalAddCategoryOpen ? (
                            <>
                              <X className="w-3 h-3" />
                              <span>Close</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3 h-3" />
                              <span>Add Category</span>
                            </>
                          )}
                        </button>
                      </div>

                      {isCalAddCategoryOpen && (
                        <div
                          data-keep-menu-open="true"
                          className="p-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2"
                        >
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={newCategoryName}
                              onChange={e => setNewCategoryName(e.target.value)}
                              placeholder="New category name..."
                              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              data-keep-menu-open="true"
                              onClick={() => {
                                const trimmed = newCategoryName.trim();
                                if (!trimmed) return;
                                saveEventCategoryColor(trimmed, newCategoryColor);
                                handleAddEventCategory();
                                setIsCalAddCategoryOpen(false);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                            >
                              Add
                            </button>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-velaza-500">
                              Color:
                            </span>
                            <div className="flex items-center gap-1.5">
                              {[
                                'emerald',
                                'blue',
                                'rose',
                                'amber',
                                'purple',
                                'pink',
                                'indigo',
                              ].map(cKey => (
                                <button
                                  key={cKey}
                                  type="button"
                                  data-keep-menu-open="true"
                                  onClick={() => setNewCategoryColor(cKey)}
                                  className={`w-4 h-4 rounded-full bg-${cKey}-500 cursor-pointer ${
                                    newCategoryColor === cKey
                                      ? 'ring-2 ring-velaza-900 dark:ring-white'
                                      : 'opacity-60 hover:opacity-100'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {(
                        [
                          {
                            id: 'events' as const,
                            label: 'Event',
                            count: monthFilterCounts.events,
                            isOn: showCalEvents,
                            toggle: () => setShowCalEvents(prev => !prev),
                            colorKey: calendarCategoryColors.events,
                          },
                          {
                            id: 'servicePlans' as const,
                            label: 'Service Setlist',
                            count: monthFilterCounts.servicePlans,
                            isOn: showCalServicePlans,
                            toggle: () => setShowCalServicePlans(prev => !prev),
                            colorKey: calendarCategoryColors.servicePlans,
                          },
                          {
                            id: 'sundaySchool' as const,
                            label: 'Sunday School',
                            count: monthFilterCounts.sundaySchool,
                            isOn: showCalSundaySchool,
                            toggle: () => setShowCalSundaySchool(prev => !prev),
                            colorKey: calendarCategoryColors.sundaySchool,
                          },
                          {
                            id: 'birthdays' as const,
                            label: 'Birthdays',
                            count: monthFilterCounts.birthdays,
                            isOn: showCalBirthdays,
                            toggle: () => setShowCalBirthdays(prev => !prev),
                            colorKey: calendarCategoryColors.birthdays,
                          },
                          {
                            id: 'anniversaries' as const,
                            label: 'Anniversaries',
                            count: monthFilterCounts.anniversaries,
                            isOn: showCalAnniversaries,
                            toggle: () => setShowCalAnniversaries(prev => !prev),
                            colorKey: calendarCategoryColors.anniversaries,
                          },
                          {
                            id: 'appointments' as const,
                            label: 'Pastoral Care',
                            count: monthFilterCounts.appointments,
                            isOn: showCalAppointments,
                            toggle: () => setShowCalAppointments(prev => !prev),
                            colorKey: calendarCategoryColors.appointments,
                          },
                        ]
                      ).map(catSwitch => {
                        const activeTheme =
                          CALENDAR_COLOR_PALETTE[catSwitch.colorKey] ||
                          CALENDAR_COLOR_PALETTE.emerald;
                        const isColorPickerOpen =
                          activeColorPickerCat === catSwitch.id;
                        return (
                          <div key={catSwitch.id} className="space-y-1">
                            <div
                              data-keep-menu-open="true"
                              onClick={catSwitch.toggle}
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer select-none ${
                                catSwitch.isOn
                                  ? 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800'
                                  : 'bg-velaza-50/40 dark:bg-neutral-950/40 border-velaza-100 dark:border-neutral-900 opacity-60'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <button
                                  type="button"
                                  data-keep-menu-open="true"
                                  onClick={e => {
                                    e.stopPropagation();
                                    setActiveColorPickerCat(prev =>
                                      prev === catSwitch.id ? null : catSwitch.id
                                    );
                                  }}
                                  title={`Change ${catSwitch.label} color`}
                                  className={`w-4 h-4 rounded-full ${activeTheme.dot} ring-2 ring-offset-2 ring-offset-white dark:ring-offset-neutral-900 ring-velaza-300 dark:ring-neutral-700 hover:scale-110 transition-transform shrink-0 cursor-pointer`}
                                />
                                <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                  {catSwitch.label}
                                </span>
                                <span className="text-[11px] font-bold text-velaza-500 dark:text-slate-400 tabular-nums">
                                  ({catSwitch.count})
                                </span>
                              </div>
                              <button
                                type="button"
                                data-keep-menu-open="true"
                                role="switch"
                                aria-checked={catSwitch.isOn}
                                onClick={e => {
                                  e.stopPropagation();
                                  catSwitch.toggle();
                                }}
                                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${
                                  catSwitch.isOn
                                    ? activeTheme.dot
                                    : 'bg-velaza-200 dark:bg-neutral-700'
                                }`}
                              >
                                <span
                                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                                    catSwitch.isOn
                                      ? 'translate-x-4'
                                      : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </div>
                            {isColorPickerOpen && (
                              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800">
                                <span className="text-[10px] font-bold text-velaza-500 dark:text-slate-400">
                                  Color:
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {Object.entries(CALENDAR_COLOR_PALETTE).map(
                                    ([cKey, cVal]) => (
                                      <button
                                        key={cKey}
                                        type="button"
                                        data-keep-menu-open="true"
                                        onClick={() =>
                                          updateCalendarCategoryColor(
                                            catSwitch.id,
                                            cKey
                                          )
                                        }
                                        title={cKey}
                                        className={`w-5 h-5 rounded-full ${cVal.dot} flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                                          catSwitch.colorKey === cKey
                                            ? 'ring-2 ring-offset-1 ring-velaza-900 dark:ring-white'
                                            : 'opacity-80 hover:opacity-100'
                                        }`}
                                      >
                                        {catSwitch.colorKey === cKey && (
                                          <Check className="w-3 h-3 text-white" />
                                        )}
                                      </button>
                                    )
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ),
                },
              ]}
            />
          </PageTopActions>
        </div>

        {/* View Switcher Row: Show Only Events (Default) / Month / Week / Day + Today Button */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="w-full sm:w-auto grid grid-cols-4 sm:inline-flex items-center bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-1 rounded-xl shadow-2xs">
            {(
              [
                {
                  id: 'ONLY_EVENTS',
                  label: 'Show Only Events in Month',
                  shortLabel: 'Events in Month',
                },
                { id: 'MONTH', label: 'Month', shortLabel: 'Month' },
                { id: 'WEEK', label: 'Week', shortLabel: 'Week' },
                { id: 'DAY', label: 'Day', shortLabel: 'Day' },
              ] as const
            ).map(mode => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setCalendarViewMode(mode.id)}
                className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap text-center ${
                  calendarViewMode === mode.id
                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                    : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">{mode.label}</span>
                <span className="sm:hidden">{mode.shortLabel}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              setPickerYear(now.getFullYear());
              setSelectedCalendarDate(todayStr);
              const todayItems = getItemsForDateStr[todayStr] || [];
              setSelectedPreviewItem(todayItems[0] || null);
            }}
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-800 dark:text-slate-200 hover:border-emerald-500/50 inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <CalendarIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Today</span>
          </button>
        </div>

        {/* Full-Width Active Calendar View + Date Preview (Events & Celebrations lives in Page Options) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-12 space-y-4">
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 sm:p-5 shadow-xs">
              {/* SHOW ONLY EVENTS VIEW (Google Calendar Vertical Day Strips + Vertical Time Rail) */}
              {calendarViewMode === 'ONLY_EVENTS' && (() => {
                const TIME_SLOTS = [6, 8, 10, 12, 14, 16, 18, 20];
                const parseItemHour = (timeStr?: string): number | null => {
                  if (!timeStr) return null;
                  const m = timeStr.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
                  if (!m) return null;
                  let h = parseInt(m[1], 10);
                  const ampm = m[3]?.toUpperCase();
                  if (ampm === 'PM' && h < 12) h += 12;
                  if (ampm === 'AM' && h === 12) h = 0;
                  return Math.max(6, Math.min(21, h));
                };
                const formatSlotLabel = (h: number) =>
                  h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`;

                return (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-velaza-100 dark:border-neutral-800">
                      <h3 className="text-xs font-black uppercase tracking-wider text-velaza-600 dark:text-slate-300">
                        Active Event Days — {monthLabel}
                      </h3>
                      <span className="text-[11px] font-bold text-velaza-400 dark:text-neutral-500 tabular-nums">
                        {activeDatesInMonth.length} active day{activeDatesInMonth.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    {activeDatesInMonth.length === 0 ? (
                      <div className="py-12 text-center space-y-2">
                        <p className="text-xs font-semibold text-velaza-400 dark:text-slate-500">
                          No dates with events or celebrations in {monthLabel}.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto pb-1">
                        <div className="flex min-w-max border border-velaza-200/80 dark:border-neutral-800 rounded-xl overflow-hidden">
                          {/* Left Vertical Time Rail */}
                          <div className="w-14 shrink-0 bg-velaza-50/70 dark:bg-neutral-950/70 border-r border-velaza-200/80 dark:border-neutral-800">
                            <div className="h-12 border-b border-velaza-200/80 dark:border-neutral-800 flex items-center justify-center text-[10px] font-black uppercase tracking-wider text-velaza-400">
                              Time
                            </div>
                            <div className="min-h-[44px] border-b border-velaza-200/80 dark:border-neutral-800 px-1.5 py-1.5 flex items-center justify-center text-[9px] font-bold uppercase text-velaza-400">
                              All Day
                            </div>
                            {TIME_SLOTS.map(hour => (
                              <div
                                key={hour}
                                className="h-12 border-b last:border-b-0 border-velaza-100 dark:border-neutral-800/80 px-1.5 flex items-start justify-end pt-1 text-[10px] font-semibold text-velaza-400 dark:text-neutral-500 tabular-nums"
                              >
                                {formatSlotLabel(hour)}
                              </div>
                            ))}
                          </div>

                          {/* Vertical Day Columns for Only Active Dates */}
                          <div className="flex flex-1 divide-x divide-velaza-100 dark:divide-neutral-800">
                            {activeDatesInMonth.map(cell => {
                              const dayItems = getItemsForDateStr[cell.dateStr] || [];
                              const allDayItems = dayItems.filter(it => parseItemHour(it.time) === null);
                              const timedItems = dayItems.filter(it => parseItemHour(it.time) !== null);
                              const isToday = cell.dateStr === todayStr;
                              const isSelected = cell.dateStr === selectedCalendarDate;
                              const dateObj = new Date(`${cell.dateStr}T00:00:00`);
                              const wk = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
                              const dayN = dateObj.getDate();

                              return (
                                <div
                                  key={cell.dateStr}
                                  onClick={() => {
                                    setSelectedCalendarDate(cell.dateStr);
                                    setSelectedPreviewItem(dayItems[0] || null);
                                  }}
                                  className={`min-w-[148px] flex-1 cursor-pointer transition-colors ${
                                    isSelected
                                      ? 'bg-emerald-50/35 dark:bg-emerald-950/20'
                                      : 'bg-white dark:bg-neutral-900'
                                  }`}
                                >
                                  <div className="h-12 border-b border-velaza-200/80 dark:border-neutral-800 px-2 flex flex-col items-center justify-center">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400">
                                      {wk}
                                    </span>
                                    <span
                                      className={`text-xs font-black px-2 py-0.5 rounded-full tabular-nums ${
                                        isToday
                                          ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                          : 'text-velaza-900 dark:text-white'
                                      }`}
                                    >
                                      {dayN}
                                    </span>
                                  </div>

                                  <div className="min-h-[44px] border-b border-velaza-200/80 dark:border-neutral-800 p-1 space-y-1 bg-velaza-50/30 dark:bg-neutral-950/30">
                                    {allDayItems.map(item => {
                                      const theme = getItemColorTheme(item.type);
                                      return (
                                        <button
                                          key={item.id}
                                          type="button"
                                          onClick={e => {
                                            e.stopPropagation();
                                            setSelectedCalendarDate(cell.dateStr);
                                            setSelectedPreviewItem(item);
                                          }}
                                          className={`w-full text-left px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate border cursor-pointer ${theme.pill}`}
                                        >
                                          {item.title}
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {TIME_SLOTS.map(hour => {
                                    const slotItems = timedItems.filter(it => {
                                      const h = parseItemHour(it.time) ?? 9;
                                      return h >= hour && h < hour + 2;
                                    });
                                    return (
                                      <div
                                        key={hour}
                                        className="h-12 border-b last:border-b-0 border-velaza-100/80 dark:border-neutral-800/70 p-1 space-y-0.5 overflow-hidden"
                                      >
                                        {slotItems.map(item => {
                                          const theme = getItemColorTheme(item.type);
                                          return (
                                            <button
                                              key={item.id}
                                              type="button"
                                              onClick={e => {
                                                e.stopPropagation();
                                                setSelectedCalendarDate(cell.dateStr);
                                                setSelectedPreviewItem(item);
                                              }}
                                              onDoubleClick={e => {
                                                e.stopPropagation();
                                                if (item.eventRef) {
                                                  setActiveEventId(item.eventRef.id);
                                                  setDetailTab('OVERVIEW');
                                                }
                                              }}
                                              className={`w-full text-left px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate border cursor-pointer ${theme.pill}`}
                                            >
                                              {item.time ? `${item.time} ` : ''}{item.title}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* MONTH VIEW (Compact Viewport-Fit 30/31-Day Grid — No Internal Grid Scroll Needed) */}
              {calendarViewMode === 'MONTH' && (
                <>
                  <div className="grid grid-cols-7 gap-1 mb-1.5">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                      <div
                        key={d}
                        className="text-center text-[11px] font-black uppercase tracking-wider text-velaza-500 dark:text-slate-400 py-1"
                      >
                        {d}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                    {calendarDays.map(cell => {
                      const dayItems = getItemsForDateStr[cell.dateStr] || [];
                      const isToday = cell.dateStr === todayStr;
                      const isSelected = cell.dateStr === selectedCalendarDate;

                      return (
                        <div
                          key={cell.dateStr}
                          onClick={() => {
                            setSelectedCalendarDate(cell.dateStr);
                            const itemsOnDay =
                              getItemsForDateStr[cell.dateStr] || [];
                            setSelectedPreviewItem(itemsOnDay[0] || null);
                          }}
                          className={`h-[54px] sm:h-[74px] lg:h-[82px] rounded-xl p-1 sm:p-1.5 border transition-all cursor-pointer group flex flex-col justify-between overflow-hidden ${
                            cell.isCurrentMonth
                              ? isSelected
                                ? 'bg-emerald-50/50 dark:bg-emerald-950/25 border-emerald-500 ring-1 ring-emerald-500/25 shadow-2xs'
                                : isToday
                                  ? 'bg-emerald-50/30 dark:bg-emerald-950/15 border-emerald-500/50'
                                  : 'bg-velaza-50/40 dark:bg-neutral-950/50 border-velaza-200/70 dark:border-neutral-800/80 hover:border-emerald-500/40'
                              : 'bg-velaza-50/15 dark:bg-neutral-950/20 border-velaza-100/50 dark:border-neutral-900 opacity-40'
                          }`}
                        >
                          <div className="flex flex-col h-full min-h-0">
                            <div className="flex items-center justify-center sm:justify-between mb-0.5 shrink-0">
                              <span
                                className={`text-[11px] font-black px-1.5 py-0.5 rounded-md leading-none tabular-nums ${
                                  isToday
                                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                    : isSelected
                                      ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                                      : 'text-velaza-700 dark:text-slate-300'
                                }`}
                              >
                                {cell.dayNum}
                              </span>
                              {dayItems.length > 2 && (
                                <span className="hidden sm:inline text-[9px] font-bold text-velaza-400 tabular-nums">
                                  +{dayItems.length - 2}
                                </span>
                              )}
                            </div>

                            {/* Mobile Colored Event Dots */}
                            {dayItems.length > 0 && (
                              <div className="flex sm:hidden flex-wrap items-center justify-center gap-0.5 mt-auto pb-0.5">
                                {dayItems.slice(0, 4).map(item => {
                                  const theme = getItemColorTheme(item.type);
                                  return (
                                    <span
                                      key={item.id}
                                      className={`w-1.5 h-1.5 rounded-full ${theme.dot} shrink-0`}
                                      title={item.title}
                                    />
                                  );
                                })}
                                {dayItems.length > 4 && (
                                  <span className="text-[8px] font-black text-velaza-500 leading-none">
                                    +{dayItems.length - 4}
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Desktop & Tablet Compact Event Pills */}
                            <div className="hidden sm:block space-y-0.5 overflow-hidden">
                              {dayItems.slice(0, 2).map(item => {
                                const theme = getItemColorTheme(item.type);
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedCalendarDate(cell.dateStr);
                                      setSelectedPreviewItem(item);
                                    }}
                                    onDoubleClick={e => {
                                      e.stopPropagation();
                                      if (item.eventRef) {
                                        setActiveEventId(item.eventRef.id);
                                        setDetailTab('OVERVIEW');
                                      }
                                    }}
                                    className={`w-full text-left px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate flex items-center gap-1 border transition-colors cursor-pointer leading-tight ${theme.pill}`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${theme.dot} shrink-0`} />
                                    <span className="truncate">{item.title}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* WEEK VIEW (Google Calendar Vertical 7-Day Columns + Vertical Time Rail) */}
              {calendarViewMode === 'WEEK' && (() => {
                const TIME_SLOTS = [6, 8, 10, 12, 14, 16, 18, 20];
                const parseItemHour = (timeStr?: string): number | null => {
                  if (!timeStr) return null;
                  const m = timeStr.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
                  if (!m) return null;
                  let h = parseInt(m[1], 10);
                  const ampm = m[3]?.toUpperCase();
                  if (ampm === 'PM' && h < 12) h += 12;
                  if (ampm === 'AM' && h === 12) h = 0;
                  return Math.max(6, Math.min(21, h));
                };
                const formatSlotLabel = (h: number) =>
                  h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`;

                return (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-velaza-100 dark:border-neutral-800">
                      <span className="text-xs font-black uppercase tracking-wider text-velaza-600 dark:text-slate-300">
                        Week of{' '}
                        {formatDateDisplay(
                          weekViewDays[0]?.dateStr || selectedCalendarDate
                        )}
                      </span>
                    </div>
                    <div className="overflow-x-auto pb-1">
                      <div className="flex min-w-[760px] border border-velaza-200/80 dark:border-neutral-800 rounded-xl overflow-hidden">
                        {/* Left Vertical Time Rail */}
                        <div className="w-14 shrink-0 bg-velaza-50/70 dark:bg-neutral-950/70 border-r border-velaza-200/80 dark:border-neutral-800">
                          <div className="h-12 border-b border-velaza-200/80 dark:border-neutral-800 flex items-center justify-center text-[10px] font-black uppercase tracking-wider text-velaza-400">
                            Time
                          </div>
                          <div className="min-h-[40px] border-b border-velaza-200/80 dark:border-neutral-800 px-1 py-1.5 flex items-center justify-center text-[9px] font-bold uppercase text-velaza-400">
                            All Day
                          </div>
                          {TIME_SLOTS.map(hour => (
                            <div
                              key={hour}
                              className="h-12 border-b last:border-b-0 border-velaza-100 dark:border-neutral-800/80 px-1.5 flex items-start justify-end pt-1 text-[10px] font-semibold text-velaza-400 dark:text-neutral-500 tabular-nums"
                            >
                              {formatSlotLabel(hour)}
                            </div>
                          ))}
                        </div>

                        {/* 7 Vertical Day Columns */}
                        <div className="grid grid-cols-7 flex-1 divide-x divide-velaza-100 dark:divide-neutral-800">
                          {weekViewDays.map(day => {
                            const dayItems = getItemsForDateStr[day.dateStr] || [];
                            const allDayItems = dayItems.filter(it => parseItemHour(it.time) === null);
                            const timedItems = dayItems.filter(it => parseItemHour(it.time) !== null);
                            const isToday = day.dateStr === todayStr;
                            const isSelected = day.dateStr === selectedCalendarDate;
                            const dObj = new Date(`${day.dateStr}T00:00:00`);
                            const wk = dObj.toLocaleDateString('en-US', { weekday: 'short' });
                            const dNum = dObj.getDate();

                            return (
                              <div
                                key={day.dateStr}
                                onClick={() => {
                                  setSelectedCalendarDate(day.dateStr);
                                  setSelectedPreviewItem(dayItems[0] || null);
                                }}
                                className={`cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-emerald-50/35 dark:bg-emerald-950/20'
                                    : isToday
                                      ? 'bg-emerald-50/15 dark:bg-emerald-950/10'
                                      : 'bg-white dark:bg-neutral-900'
                                }`}
                              >
                                <div className="h-12 border-b border-velaza-200/80 dark:border-neutral-800 px-1 flex flex-col items-center justify-center">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400">
                                    {wk}
                                  </span>
                                  <span
                                    className={`text-xs font-black px-2 py-0.5 rounded-full tabular-nums ${
                                      isToday
                                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                        : 'text-velaza-900 dark:text-white'
                                    }`}
                                  >
                                    {dNum}
                                  </span>
                                </div>

                                <div className="min-h-[40px] border-b border-velaza-200/80 dark:border-neutral-800 p-1 space-y-0.5 bg-velaza-50/30 dark:bg-neutral-950/30">
                                  {allDayItems.map(item => {
                                    const theme = getItemColorTheme(item.type);
                                    return (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onClick={e => {
                                          e.stopPropagation();
                                          setSelectedCalendarDate(day.dateStr);
                                          setSelectedPreviewItem(item);
                                        }}
                                        className={`w-full text-left px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate border cursor-pointer ${theme.pill}`}
                                      >
                                        {item.title}
                                      </button>
                                    );
                                  })}
                                </div>

                                {TIME_SLOTS.map(hour => {
                                  const slotItems = timedItems.filter(it => {
                                    const h = parseItemHour(it.time) ?? 9;
                                    return h >= hour && h < hour + 2;
                                  });
                                  return (
                                    <div
                                      key={hour}
                                      className="h-12 border-b last:border-b-0 border-velaza-100/80 dark:border-neutral-800/70 p-1 space-y-0.5 overflow-hidden"
                                    >
                                      {slotItems.map(item => {
                                        const theme = getItemColorTheme(item.type);
                                        return (
                                          <button
                                            key={item.id}
                                            type="button"
                                            onClick={e => {
                                              e.stopPropagation();
                                              setSelectedCalendarDate(day.dateStr);
                                              setSelectedPreviewItem(item);
                                            }}
                                            className={`w-full text-left px-1.5 py-0.5 rounded-md text-[10px] font-bold truncate border cursor-pointer ${theme.pill}`}
                                          >
                                            {item.time ? `${item.time} ` : ''}{item.title}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* DAY VIEW */}
              {calendarViewMode === 'DAY' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-velaza-100 dark:border-neutral-800">
                    <div>
                      <h3 className="text-base font-black text-velaza-900 dark:text-white">
                        {formatDateDisplay(selectedCalendarDate)}
                      </h3>
                      <p className="text-xs text-velaza-500 dark:text-slate-400">
                        {selectedDayItems.length} item
                        {selectedDayItems.length === 1 ? '' : 's'} scheduled
                      </p>
                    </div>
                  </div>

                  {selectedDayItems.length === 0 ? (
                    <p className="text-xs text-velaza-400 dark:text-slate-500 py-10 text-center">
                      No events, birthdays, or anniversaries on this date.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedDayItems.map(item => {
                        const theme = getItemColorTheme(item.type);
                        return (
                          <div
                            key={item.id}
                            onClick={() => setSelectedPreviewItem(item)}
                            className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer ${theme.card}`}
                          >
                            <div className="space-y-0.5">
                              <p className="text-sm font-black text-velaza-900 dark:text-white">
                                {item.title}
                              </p>
                              <p className="text-xs text-velaza-500 dark:text-slate-400">
                                {item.time ? `${item.time} • ` : ''}
                                {item.location || item.category || item.type}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border ${theme.pill}`}
                            >
                              {item.type}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* BOTTOM OF WHOLE CALENDAR: Selected Date & Item Preview Card */}
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-velaza-100 dark:border-neutral-800">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                    Date &amp; Event Preview —{' '}
                    {formatDateDisplay(selectedCalendarDate)}
                  </h3>
                </div>
                {selectedDayItems.length > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 text-[11px] font-bold">
                    {selectedDayItems.length} item{selectedDayItems.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>

              {selectedDayItems.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedDayItems.map(item => {
                    const theme = getItemColorTheme(item.type);
                    const isSelectedItem = selectedPreviewItem?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedPreviewItem(item)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isSelectedItem
                            ? `${theme.pill} ring-2 ring-emerald-500/30 shadow-2xs`
                            : 'bg-velaza-50 dark:bg-neutral-800/70 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${theme.dot} shrink-0`} />
                        <span className="truncate max-w-[180px]">{item.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedPreviewItem ? (
                <div className="p-4 rounded-2xl bg-velaza-50/70 dark:bg-neutral-950/70 border border-velaza-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase border ${
                          getItemColorTheme(selectedPreviewItem.type).pill
                        }`}
                      >
                        {selectedPreviewItem.type}
                      </span>
                      <h4 className="text-base font-black text-velaza-900 dark:text-white">
                        {selectedPreviewItem.title}
                      </h4>
                    </div>
                    <p className="text-xs text-velaza-600 dark:text-slate-300">
                      {formatDateDisplay(selectedPreviewItem.dateStr)}
                      {selectedPreviewItem.time
                        ? ` • ${selectedPreviewItem.time}`
                        : ''}
                      {selectedPreviewItem.location
                        ? ` • ${selectedPreviewItem.location}`
                        : ''}
                    </p>
                    {selectedPreviewItem.eventRef?.description && (
                      <p className="text-xs text-velaza-500 dark:text-slate-400 line-clamp-2">
                        {selectedPreviewItem.eventRef.description}
                      </p>
                    )}
                    {selectedPreviewItem.appointmentRef && (
                      <div className="space-y-1 text-xs text-velaza-600 dark:text-slate-300">
                        <p>
                          Member:{' '}
                          <strong>
                            {selectedPreviewItem.appointmentRef.memberName}
                          </strong>
                          {' • '}Host:{' '}
                          <strong>
                            {selectedPreviewItem.appointmentRef.hostName}
                          </strong>
                          {' • '}Status:{' '}
                          <strong>
                            {selectedPreviewItem.appointmentRef.status}
                          </strong>
                        </p>
                        {selectedPreviewItem.appointmentRef.notes && (
                          <p className="text-velaza-500 dark:text-slate-400 line-clamp-2">
                            {selectedPreviewItem.appointmentRef.notes}
                          </p>
                        )}
                      </div>
                    )}
                    {selectedPreviewItem.memberRef && (
                      <p className="text-xs text-velaza-600 dark:text-slate-300">
                        Member:{' '}
                        <strong>{selectedPreviewItem.memberRef.name}</strong>
                        {selectedPreviewItem.memberRef.mobile ||
                        selectedPreviewItem.memberRef.phone
                          ? ` • ${formatPhoneWithDialCode(
                              selectedPreviewItem.memberRef.mobile ||
                                selectedPreviewItem.memberRef.phone ||
                                ''
                            )}`
                          : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {selectedPreviewItem.servicePlanRef ? (
                      <button
                        type="button"
                        onClick={() => onNavigateToServicePlan?.()}
                        className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Open Service Plan
                      </button>
                    ) : selectedPreviewItem.eventRef ? (
                      <>
                        {(selectedPreviewItem.eventRef.linkedServicePlanId ||
                          effectiveServicePlans.some(
                            sp =>
                              sp.linkedEventId ===
                              selectedPreviewItem.eventRef!.id
                          )) && (
                          <button
                            type="button"
                            onClick={() => onNavigateToServicePlan?.()}
                            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                          >
                            Open Service Plan
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveEventId(selectedPreviewItem.eventRef!.id);
                            setDetailTab('OVERVIEW');
                          }}
                          className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Open Event Workspace
                        </button>
                      </>
                    ) : selectedPreviewItem.appointmentRef ? (
                      <button
                        type="button"
                        onClick={() => {
                          const apt = selectedPreviewItem.appointmentRef!;
                          onOpenCommunicationDraft?.({
                            recipientId: apt.memberId,
                            recipientName: apt.memberName,
                            subject: `Appointment Reminder: ${apt.title} — ${churchName}`,
                            body: `Dear ${apt.memberName},\n\nThis is a friendly reminder for your upcoming "${apt.title}" with ${apt.hostName} on ${formatDateDisplay(apt.date)} at ${apt.startTime} (${apt.locationDetail || apt.locationMode}).\n\nBlessings,\n${churchName}`,
                            channel: 'WHATSAPP',
                          });
                        }}
                        title="Send Message"
                        aria-label="Send Message"
                        className="w-9 h-9 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white inline-flex items-center justify-center shadow-2xs transition-colors cursor-pointer shrink-0"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    ) : selectedPreviewItem.memberRef ? (
                      <button
                        type="button"
                        onClick={() => {
                          const m = selectedPreviewItem.memberRef!;
                          const isBday = selectedPreviewItem.type === 'BIRTHDAY';
                          const draftSubj = isBday
                            ? `Happy Birthday ${m.name}! — ${churchName}`
                            : `Happy Anniversary ${m.name}! — ${churchName}`;
                          const draftBody = isBday
                            ? `Dear ${m.name},\n\nWishing you a very Happy Birthday filled with God's richest blessings, joy, and peace!\n\nWarmest greetings,\n${churchName}`
                            : `Dear ${m.name},\n\nWishing you a very Happy Anniversary! May God continue to bless your marriage and family richly.\n\nWarmest greetings,\n${churchName}`;
                          onOpenCommunicationDraft?.({
                            recipientId: m.id,
                            recipientName: m.name,
                            subject: draftSubj,
                            body: draftBody,
                            channel: 'WHATSAPP',
                          });
                        }}
                        title="Send Message"
                        aria-label="Send Message"
                        className="w-9 h-9 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white inline-flex items-center justify-center shadow-2xs transition-colors cursor-pointer shrink-0"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : selectedDayItems.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedDayItems.map(item => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedPreviewItem(item)}
                      className="p-3 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/50 flex items-center justify-between gap-2 cursor-pointer hover:border-emerald-500/40"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-black text-velaza-900 dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                          {item.time || item.category || item.type}
                        </p>
                      </div>
                      {item.eventRef && (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setActiveEventId(item.eventRef!.id);
                            setDetailTab('OVERVIEW');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-[11px] font-bold shrink-0"
                        >
                          Open
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-velaza-400 dark:text-slate-500 py-4 text-center">
                  Click any date, event, birthday, anniversary, or appointment
                  above to preview its details here.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 4. MAIN EVENTS LIST & CARDS VIEW (Column-Only Drag Reordering via 6-Dot Handle)
  // ============================================================================
  return (
    <div className="space-y-4 pb-20">
      {/* Top Header Bar Matching Members / Finance Pages */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="hidden xl:flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white">
            Events
          </h1>
          <span className="px-2 py-0.5 rounded-full bg-velaza-100 dark:bg-emerald-500/15 text-velaza-800 dark:text-emerald-300 text-xs font-black border border-velaza-200 dark:border-emerald-500/30">
            {filteredEvents.length}
          </span>
        </div>

        <PageTopActions
          viewMode={viewMode === 'TABLE' ? 'LIST' : 'CARDS'}
          onViewModeChange={m =>
            setViewMode(m === 'LIST' ? 'TABLE' : 'CARDS')
          }
          mobileSections={[
            {
              id: 'event-category-filter',
              title: 'Event Category Filter',
              icon: Filter,
              badge: categoryFilter === 'ALL' ? 'All' : categoryFilter,
              content: (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('ALL')}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                      categoryFilter === 'ALL'
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                        : 'bg-white dark:bg-neutral-900 border border-velaza-200/70 dark:border-neutral-800 text-velaza-700 dark:text-slate-300'
                    }`}
                  >
                    <span>All Categories</span>
                    {categoryFilter === 'ALL' && (
                      <Check className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {allCategories.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                          : 'bg-white dark:bg-neutral-900 border border-velaza-200/70 dark:border-neutral-800 text-velaza-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      {categoryFilter === cat && (
                        <Check className="w-3.5 h-3.5" />
                      )}
                    </button>
                  ))}
                </div>
              ),
            },
          ]}
        >
          {/* Search Toggle Button (Opens Full-Width Search Row Below Header Like Members/Groups) */}
          <button
            type="button"
            onClick={() => setIsSearchExpanded(prev => !prev)}
            title="Search events"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors shadow-2xs cursor-pointer ${
              isSearchExpanded || searchQuery
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-600 dark:text-slate-300 hover:text-velaza-900 dark:hover:text-white'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Filter Popover Button (Icon-only on tight screens, label on sm+) */}
          <div
            className="relative"
            ref={filterPopoverRef}
          >
            <button
              type="button"
              onClick={() => setIsFilterOpen(prev => !prev)}
              title="Filter by Category"
              className={`h-9 px-2.5 sm:px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer ${
                categoryFilter !== 'ALL'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              <Filter className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline truncate max-w-[110px]">
                {categoryFilter === 'ALL' ? 'Filter' : categoryFilter}
              </span>
            </button>
            {isFilterOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-xl p-2 z-50">
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                  Category Filter
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('ALL');
                    setIsFilterOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
                    categoryFilter === 'ALL'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                  }`}
                >
                  <span>All Categories</span>
                  {categoryFilter === 'ALL' && (
                    <Check className="w-3.5 h-3.5" />
                  )}
                </button>
                {allCategories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat);
                      setIsFilterOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
                      categoryFilter === cat
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="truncate">{cat}</span>
                    {categoryFilter === cat && (
                      <Check className="w-3.5 h-3.5" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* View Switcher (Table / Cards) */}
          <div
            data-mobile-skip-overflow="true"
            className="inline-flex items-center h-9 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-1 rounded-xl shadow-2xs"
          >
            <button
              type="button"
              onClick={() => setViewMode('TABLE')}
              title="List View"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'TABLE'
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                  : 'text-velaza-500 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('CARDS')}
              title="Cards View"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'CARDS'
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                  : 'text-velaza-500 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Column Selector (Supports 6-Dot Drag Reordering & Visibility) */}
          {viewMode === 'TABLE' && (
            <ColumnSelector
              columns={EVENT_TABLE_COLUMNS}
              visibleColumns={visibleColumnIds}
              onChange={setVisibleColumnIds}
              storageKey="events_table"
            />
          )}

          {/* Desktop Top-Right + Add Event Button (Matches Members & Groups Pages) */}
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event</span>
          </button>

          <MobileHeaderMenu
            viewMode={viewMode === 'TABLE' ? 'LIST' : 'CARDS'}
            onViewModeChange={m =>
              setViewMode(m === 'LIST' ? 'TABLE' : 'CARDS')
            }
            columns={EVENT_TABLE_COLUMNS}
            visibleColumns={visibleColumnIds}
            onChangeColumns={setVisibleColumnIds}
            showColumns={viewMode === 'TABLE'}
            storageKey="events_table"
          />
        </PageTopActions>
      </div>

      {/* Expandable Full-Width Search Row Below Header (Matches Members & Groups Pages) */}
      {(isSearchExpanded || searchQuery) && (
        <div className="relative animate-fade-in">
          <Search className="w-4 h-4 text-velaza-400 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search events by title, category, venue, or description..."
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-medium text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-xs"
          />
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setIsSearchExpanded(false);
            }}
            title="Close search"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Recessed Segmented Tab Bar for All Events / One-Time Events / Recurring Events (Matches Other Pages on Mobile & Desktop) */}
      <div className="grid grid-cols-3 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full gap-1">
        {(
          [
            { id: 'ALL', label: 'All Events' },
            { id: 'ONE_TIME', label: 'One-Time Events' },
            { id: 'RECURRING', label: 'Recurring Events' },
          ] as const
        ).map(tab => {
          const isActive = eventTypeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setEventTypeTab(tab.id)}
              className={`w-full py-2 sm:py-2.5 px-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all flex items-center justify-center gap-2 touch-manipulation cursor-pointer ${
                isActive
                  ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                  : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TABLE VIEW WITH VISIBLE COLUMN TITLES & 6-DOT COLUMN DRAG REORDERING */}
      {viewMode === 'TABLE' ? (
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-velaza-200 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-950/60">
                  {visibleOrderedColumns.map(col => (
                    <DraggableTableHeader
                      key={col.id}
                      colId={col.id}
                      visibleColumns={visibleColumnIds}
                      onReorderColumns={setVisibleColumnIds}
                      storageKey="events_table"
                      align={col.id === 'actions' ? 'right' : 'left'}
                      className="px-3.5 py-3 text-[11px] font-black uppercase tracking-wider text-velaza-600 dark:text-slate-300"
                    >
                      {col.label}
                    </DraggableTableHeader>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800/80 text-xs">
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={visibleOrderedColumns.length}
                      className="py-10 text-center text-velaza-400 dark:text-slate-500"
                    >
                      No events found. Click Add Event to schedule one.
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map(ev => {
                    const checkedIn = ev.attendees.filter(
                      a => a.checkedIn
                    ).length;
                    const rsvpGoing = ev.attendees.filter(
                      a => a.rsvpStatus === 'GOING'
                    ).length;
                    return (
                      <tr
                        key={ev.id}
                        onClick={() => {
                          setActiveEventId(ev.id);
                          setDetailTab('OVERVIEW');
                        }}
                        className="hover:bg-velaza-50/70 dark:hover:bg-neutral-800/40 cursor-pointer transition-colors"
                      >
                        {visibleOrderedColumns.map(col => {
                          switch (col.id) {
                            case 'event':
                              return (
                                <td key={col.id} className="px-3.5 py-3">
                                  <div className="flex items-center gap-2.5">
                                    {ev.posterUrl && (
                                      <img
                                        src={ev.posterUrl}
                                        alt={ev.title}
                                        className="w-10 h-10 rounded-lg object-contain bg-velaza-100/70 dark:bg-neutral-950 shrink-0 border border-velaza-200 dark:border-neutral-800"
                                      />
                                    )}
                                    <span className="font-bold text-velaza-900 dark:text-white">
                                      {ev.title}
                                    </span>
                                  </div>
                                </td>
                              );
                            case 'category':
                              return (
                                <td
                                  key={col.id}
                                  className="px-3.5 py-3 text-velaza-700 dark:text-slate-300 font-medium whitespace-nowrap"
                                >
                                  {ev.category}
                                </td>
                              );
                            case 'datetime':
                              return (
                                <td
                                  key={col.id}
                                  className="px-3.5 py-3 text-velaza-700 dark:text-slate-300 whitespace-nowrap"
                                >
                                  {formatDateDisplay(ev.date)} • {ev.startTime}
                                </td>
                              );
                            case 'location':
                              return (
                                <td
                                  key={col.id}
                                  className="px-3.5 py-3 text-velaza-600 dark:text-slate-400"
                                >
                                  {ev.location || '—'}
                                </td>
                              );
                            case 'schedule':
                              return (
                                <td
                                  key={col.id}
                                  className="px-3.5 py-3 text-velaza-600 dark:text-slate-400 whitespace-nowrap"
                                >
                                  {ev.recurrence === 'WEEKLY'
                                    ? `Every ${ev.recurringDay || 'Week'}`
                                    : ev.recurrence === 'MONTHLY'
                                      ? 'Monthly'
                                      : 'One-Time'}
                                </td>
                              );
                            case 'attendance':
                              return (
                                <td
                                  key={col.id}
                                  className="px-3.5 py-3 text-velaza-700 dark:text-slate-300 font-medium whitespace-nowrap tabular-nums"
                                >
                                  {checkedIn} Checked In / {rsvpGoing} RSVP
                                </td>
                              );
                            case 'volunteers':
                              return (
                                <td
                                  key={col.id}
                                  className="px-3.5 py-3 text-velaza-700 dark:text-slate-300 font-medium whitespace-nowrap tabular-nums"
                                >
                                  {ev.volunteers.length} Scheduled
                                </td>
                              );
                            case 'actions':
                              return (
                                <td
                                  key={col.id}
                                  className="px-3.5 py-3 text-right"
                                  onClick={e => e.stopPropagation()}
                                >
                                  <ActionMenu
                                    items={[
                                      {
                                        label: 'Open Event Workspace',
                                        icon: ImageIcon,
                                        onClick: () => {
                                          setActiveEventId(ev.id);
                                          setDetailTab('OVERVIEW');
                                        },
                                      },
                                      {
                                        label: 'Check-In Roster',
                                        icon: UserCheck,
                                        onClick: () => {
                                          setActiveEventId(ev.id);
                                          setDetailTab('CHECKIN');
                                        },
                                      },
                                      {
                                        label: 'Edit Event',
                                        icon: Edit3,
                                        onClick: () => openEditModal(ev),
                                      },
                                      {
                                        label: 'Delete Event',
                                        icon: Trash2,
                                        variant: 'danger',
                                        onClick: () =>
                                          setDeleteTargetIds([ev.id]),
                                      },
                                    ]}
                                  />
                                </td>
                              );
                            default:
                              return null;
                          }
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* BALANCED 3-COLUMN CARDS VIEW (Full Uncropped Event Poster Image + Even Left-to-Right Distribution) */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {filteredEvents.map(ev => {
            const checkedIn = ev.attendees.filter(a => a.checkedIn).length;
            const rsvpGoing = ev.attendees.filter(
              a => a.rsvpStatus === 'GOING'
            ).length;
            return (
              <div
                key={ev.id}
                onClick={() => {
                  setActiveEventId(ev.id);
                  setDetailTab('OVERVIEW');
                }}
                className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 hover:border-emerald-500/40 rounded-2xl p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 shadow-xs overflow-hidden"
              >
                <div>
                  {ev.posterUrl && (
                    <img
                      src={ev.posterUrl}
                      alt={ev.title}
                      className="w-full h-auto max-h-96 object-contain bg-velaza-50/70 dark:bg-neutral-950 rounded-xl mb-3 border border-velaza-100 dark:border-neutral-800"
                    />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold text-velaza-600 dark:text-slate-400">
                      {ev.category}
                    </span>
                    <div onClick={e => e.stopPropagation()}>
                      <ActionMenu
                        items={[
                          {
                            label: 'Open Event',
                            icon: ImageIcon,
                            onClick: () => {
                              setActiveEventId(ev.id);
                              setDetailTab('OVERVIEW');
                            },
                          },
                          {
                            label: 'Edit Event',
                            icon: Edit3,
                            onClick: () => openEditModal(ev),
                          },
                          {
                            label: 'Delete Event',
                            icon: Trash2,
                            variant: 'danger',
                            onClick: () => setDeleteTargetIds([ev.id]),
                          },
                        ]}
                      />
                    </div>
                  </div>
                  <h3 className="text-sm font-black text-velaza-900 dark:text-white mt-2.5">
                    {ev.title}
                  </h3>
                  {ev.description && (
                    <p className="text-xs text-velaza-600 dark:text-slate-400 line-clamp-2 mt-1">
                      {ev.description}
                    </p>
                  )}
                  <div className="mt-2 space-y-1 text-xs text-velaza-500 dark:text-slate-400">
                    <p className="flex items-center gap-1.5">
                      <CalendarIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {formatDateDisplay(ev.date)} • {ev.startTime}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {ev.location || 'Main Sanctuary'}
                    </p>
                  </div>
                </div>
                <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between text-[11px] font-medium text-velaza-600 dark:text-slate-300 tabular-nums">
                  <span>
                    {checkedIn} Checked In / {rsvpGoing} RSVP
                  </span>
                  <span>{ev.volunteers.length} Scheduled</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mobile-Only Bottom-Right Floating + Button */}
      <button
        type="button"
        onClick={() => openCreateModal()}
        title="Create Event"
        aria-label="Create Event"
        className="sm:hidden fixed bottom-20 right-4 z-40 w-14 h-14 rounded-full bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white border-2 border-white dark:border-neutral-900 shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(deleteTargetIds && deleteTargetIds.length > 0)}
        mode="DELETE"
        count={deleteTargetIds?.length || 0}
        entityLabel="event"
        onConfirm={confirmDeleteEvents}
        onCancel={() => setDeleteTargetIds(null)}
      />
    </div>
  );
};
export default EventsManager;
