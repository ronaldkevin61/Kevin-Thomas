import {
  CustomMemberFieldDefinition,
  ChurchGroup,
  ChurchTeam,
  MessageTemplate,
  FollowUpStageConfig,
  NewcomerFollowUp,
  ConnectionCardConfig,
  PrayerRequestItem,
  GlobalCallReminderConfig,
  ComposerAttachment,
  ChurchCommunicationLogItem,
  CommunicationDraftPayload,
  ChurchAppointmentItem,
  ChurchAppointmentTypeConfig,
  ChatConversation,
  ChurchTaskItem,
  ChurchForm,
  ChurchEvent,
  BlackoutDateEntry,
  AuditLogEntry,
  SundaySchoolClass,
  SundaySchoolAttendanceSession,
  SundaySchoolStudentBadge,
  SundaySchoolExamRecord,
  SundaySchoolArchivedAcademicYear,
  MemberPastoralNote,
  resolveMemberContact,
  isMemberUnder18,
} from "../types";
import {
  loadBlackoutDatesFromStorage,
  saveBlackoutDatesToStorage,
} from "./BlackoutDatesManager";
import {
  MemberProfileSundaySchoolProgression,
  MemberProfileConnectedTabs,
} from "./MemberProfileConnectedTabs";
import PhoneInputWithCountryCode from "./PhoneInputWithCountryCode";
import { CustomProfileFieldsManager, CustomMemberFieldsFormSection, CustomMemberFieldsOverviewSection, DEFAULT_CUSTOM_FIELDS, formatCustomFieldValue } from "./CustomProfileFieldsManager";
import { ComposerAttachmentsBar, formatAttachmentListForBody } from "./ComposerAttachmentsBar";
import { GroupsManager, DEFAULT_CHURCH_GROUPS } from "./GroupsManager";
import { TeamsManager, DEFAULT_CHURCH_TEAMS } from "./TeamsManager";
import {
  FollowUpManager,
  DEFAULT_FOLLOW_UP_STAGES,
  DEFAULT_NEWCOMER_FOLLOW_UPS,
} from "./FollowUpManager";
import { PrayerRequestsManager } from "./PrayerRequestsManager";
import { AppointmentsManager } from "./AppointmentsManager";
import { CommunicationHub } from "./CommunicationHub";
import { getSignedInMemberIds, toggleMemberSignedInAppStatus } from "./InAppChatHub";
import { VariableInsertDropdown } from "./EmailDesignerBuilder";
import { ClassicRichTextEditor } from "./ClassicRichTextEditor";
import { getMemberResolvedTitles, DEFAULT_CHURCH_TITLES } from "../utils/memberTitles";
import {
  MOBILE_COLLAPSED_HEADER_HEIGHT,
  useMobileProfileCollapse,
} from "../utils/useMobileProfileCollapse";
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Member,
  MemberStatus,
  FamilyRole,
  Transaction,
  TransactionType,
  Fund,
} from '../types';
import {
  Phone,
  Mail,
  Plus,
  Search,
  X,
  History,
  User,
  Edit,
  Trash2,
  AlertTriangle,
  Archive,
  ArchiveRestore,
  Users,
  Home,
  Cake,
  Heart,
  Droplets,
  Calendar,
  MapPin,
  FileText,
  Printer,
  Download,
  Filter,
  MessageCircle,
  MessageSquare,
  Hash,
  RotateCcw,
  Building2,
  UserPlus,
  Sparkles,
  CheckCircle2,
  Briefcase,
  GraduationCap,
  ArrowLeft,
  Check,
  Receipt,
  PieChart,
  Copy,
  Send,
  Clock,
  Trophy,
  Award,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CalendarOff,
  ClipboardList,
  UserCheck,
  Layers,
  MoreHorizontal,
  MoreVertical,
  Eye,
  DollarSign,
  Camera,
  Compass,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  formatCurrency,
  findFundForCategory,
  formatAppDate,
  formatAppTime,
  getGlobalPhoneCountryCode,
  formatPhoneInput,
  formatPhoneWithDialCode,
  formatWhatsAppDigits,
  getMemberInitials,
} from '../constants';
import {
  ColumnOption,
  loadPersistedVisibleColumns,
} from './ColumnSelector';
import FullScreenTransactionsModal from './FullScreenTransactionsModal';
import SwipeableBottomSheet, {
  ModalAdaptiveContext,
} from './SwipeableBottomSheet';
import {
  useBulkSelection,
  BulkToolbarControls,
  BulkActionBar,
  BulkCheckbox,
  BulkEditModal,
  PageTopActions,
  ConfirmArchiveRestoreModal,
  exportRowsToCsv,
} from './BulkActionSystem';

import { MembersDashboard } from './MembersDashboard';
import { View } from './Sidebar';
import {
  CLASSIC_EASE,
  ClassicAutoTimestamp,
  ClassicAvatar,
  ClassicAvatarGroup,
  ClassicEmptyState,
  ClassicMobileFab,
  ClassicCoreButton,
  ClassicIconButton,
  ClassicButtonGroup,
  ClassicSplitButton,
  ClassicToggleButton,
  ClassicToggleGroup,
  ClassicTypeaheadField,
  ClassicValidatedInput,
  ClassicTextArea,
  ClassicSelect,
  ClassicSelectOption,
  ClassicEndSlotBadge,
  ClassicColorBadge,
  ClassicCountBadge,
  ClassicStatusBadge,
  ClassicStatusBadgeTone,
  getClassicColorToneForText,
  ClassicInlineCitation,
  ClassicSourceList,
  ClassicDateInput,
  ClassicDateRangeInput,
  ClassicTimeInput,
  ClassicDateTimeInput,
  formatClassicDate,
  formatClassicTime12h,
  isYearUnknownIso,
  ClassicTooltip,
  ClassicDropdownMenu,
  ClassicSwitch,
  ClassicTagPill,
  ClassicPagination,
  ClassicUnderlineTabList,
} from './ClassicControls';
import {
  MembersAdvancedSearch,
  MemberAdvancedFiltersState,
  DEFAULT_MEMBER_ADVANCED_FILTERS,
  countActiveAdvancedFilters,
} from './MembersAdvancedSearch';
import { MembersPageOptionsMenu } from './MembersPageOptionsMenu';
import {
  MembersTable,
  MemberTableSortConfig,
  MembersColumnsSettingsButton,
  MEMBERS_COLUMN_CONSTRAINTS,
} from './MembersTable';
import {
  FamiliesTable,
  FAMILY_COLUMNS,
  FAMILIES_COLUMN_CONSTRAINTS,
  FamilyTableSortConfig,
  FamilyTableRowGroup,
} from './FamiliesTable';
import { usePageHelp } from './PageHelpGuide';
import { MemberTagsTriggerPopover } from './MemberTagsPopover';
import { MemberPhotoCropModal } from './MemberPhotoCropModal';

const stripHtmlToPlainText = (raw?: string): string => {
  if (!raw) return '';
  if (!/<[a-z][\s\S]*>/i.test(raw)) return raw;
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const FORM_TAB_ORDER = ['identity', 'family', 'membership', 'ministry'] as const;

const PROFILE_TAB_ORDER: string[] = [
  'OVERVIEW',
  'GIVING',
  'CONTRIBUTIONS',
  'GROUPS',
  'EVENTS',
  'VOLUNTEERING',
  'FORMS',
  'FOLLOW_UPS',
  'EMAIL',
  'NOTES',
  'SUNDAY_SCHOOL',
];

const SLIDE_TAB_VARIANTS = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 22 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -22 }),
};

const getMemberStatusTone = (status?: string): ClassicStatusBadgeTone => {
  switch (status) {
    case 'ACTIVE':
      return 'active';
    case 'REGULAR_ATTENDER':
      return 'review';
    case 'VISITOR':
      return 'pending';
    case 'YOUTH_CHILD':
      return 'youth';
    case 'TRANSFERRED':
      return 'review';
    case 'INACTIVE':
    case 'DECEASED':
      return 'draft';
    default:
      return 'active';
  }
};

interface ProfileTabOption {
  id: string;
  label: string;
  icon: React.ReactNode;
  count?: number;
}

const ScrollableProfileTabBar: React.FC<{
  tabs: ProfileTabOption[];
  activeTabId: string;
  onSelect: (id: string) => void;
  ariaLabel: string;
  className?: string;
}> = ({ tabs, activeTabId, onSelect, ariaLabel, className = '' }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, moved: false });

  const updateScrollArrows = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateScrollArrows();
    const el = scrollRef.current;
    if (!el) return;
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateScrollArrows())
        : null;
    ro?.observe(el);
    window.addEventListener('resize', updateScrollArrows);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateScrollArrows);
    };
  }, [tabs.length]);

  const scrollByStep = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = scrollRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const el = scrollRef.current;
    if (!el) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 5) {
      dragStateRef.current.moved = true;
      if (!isDragging) setIsDragging(true);
    }
    if (dragStateRef.current.moved) {
      e.preventDefault();
      el.scrollLeft = dragStateRef.current.startScrollLeft - dx;
      updateScrollArrows();
    }
  };

  const finishDrag = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    // Reset moved flag after current click cycle finishes
    setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

  return (
    <div
      
      className={`border-velaza-200 dark:border-neutral-800 border-b items-center gap-1 ${className}`}
    >
      {canScrollLeft && (
        <ClassicIconButton
          variant="ghost"
          size="sm"
          onClick={() => scrollByStep(-200)}
          aria-label="Scroll tabs left"
          title="Scroll left"
          icon={<ChevronLeft className="w-4 h-4" />}
          className="shrink-0"
        />
      )}

      <div
        ref={scrollRef}
        role="tablist"
        aria-label={ariaLabel}
        onScroll={updateScrollArrows}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={finishDrag}
        onMouseLeave={finishDrag}
        className={`flex-1 min-w-0 flex items-stretch gap-1 overflow-x-auto no-scrollbar select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {tabs.map(tab => {
          const isActive = activeTabId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={e => {
                if (dragStateRef.current.moved) {
                  e.preventDefault();
                  return;
                }
                onSelect(tab.id);
              }}
              className={`relative shrink-0 h-10 px-3 sm:px-3.5 text-xs sm:text-[13px] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'font-semibold text-velaza-900 dark:text-white'
                  : 'font-medium text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              <span className={`inline-flex items-center shrink-0 transition-opacity ${isActive ? 'opacity-100' : 'opacity-75'}`}>
                {tab.icon}
              </span>
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <ClassicEndSlotBadge
                  value={tab.count}
                  tone={isActive ? 'blue' : 'neutral'}
                />
              )}
              {isActive && (
                <motion.span
                  layoutId="memberProfileUnderline"
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-velaza-800 dark:bg-emerald-500 rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {canScrollRight && (
        <ClassicIconButton
          variant="ghost"
          size="sm"
          onClick={() => scrollByStep(200)}
          aria-label="Scroll tabs right"
          title="Scroll right"
          icon={<ChevronRight className="w-4 h-4" />}
          className="shrink-0"
        />
      )}
    </div>
  );
};

interface MembersProps {
  members: Member[];
  onAddMember: (member: Omit<Member, 'id'>) => Promise<Member | undefined> | void;
  onUpdateMember: (member: Member) => void;
  onDeleteMember: (id: string) => void;
  onQuickAddIncomeForMember?: (memberId: string) => void;
  transactions?: Transaction[];
  funds?: Fund[];
  churchName?: string;
  replyToEmail?: string;
  currencySymbol?: string;
  activeGroupTab?:
    | 'DASHBOARD'
    | 'INDIVIDUALS'
    | 'HOUSEHOLDS'
    | 'GROUPS'
    | 'TEAMS'
    | 'FOLLOW_UPS'
    | 'CONNECTION_CARD'
    | 'PRAYER_REQUESTS'
    | 'APPOINTMENTS'
    | 'COMMUNICATION'
    | 'CUSTOM_FIELDS';
  onChangeGroupTab?: (
    tab:
      | 'DASHBOARD'
      | 'INDIVIDUALS'
      | 'HOUSEHOLDS'
      | 'GROUPS'
      | 'TEAMS'
      | 'FOLLOW_UPS'
      | 'CONNECTION_CARD'
      | 'PRAYER_REQUESTS'
      | 'APPOINTMENTS'
      | 'COMMUNICATION'
      | 'CUSTOM_FIELDS'
  ) => void;
  customMemberFields?: CustomMemberFieldDefinition[];
  onSaveCustomMemberFields?: (fields: CustomMemberFieldDefinition[]) => void;
  customGroups?: ChurchGroup[];
  onSaveCustomGroups?: (groups: ChurchGroup[]) => void;
  customGroupCategories?: string[];
  deletedDefaultGroupCategories?: string[];
  onSaveGroupCategories?: (customCategories: string[], deletedDefaults: string[]) => void;
  customTeams?: ChurchTeam[];
  onSaveCustomTeams?: (teams: ChurchTeam[]) => void;
  customTeamCategories?: string[];
  deletedDefaultTeamCategories?: string[];
  onSaveTeamCategories?: (customCategories: string[], deletedDefaults: string[]) => void;
  messageTemplates?: MessageTemplate[];
  onSaveMessageTemplates?: (templates: MessageTemplate[]) => void;
  followUpStages?: FollowUpStageConfig[];
  onSaveFollowUpStages?: (stages: FollowUpStageConfig[]) => void;
  newcomerFollowUps?: NewcomerFollowUp[];
  onSaveNewcomerFollowUps?: (followUps: NewcomerFollowUp[]) => void;
  connectionCardConfig?: ConnectionCardConfig;
  onSaveConnectionCardConfig?: (config: ConnectionCardConfig) => void;
  prayerRequests?: PrayerRequestItem[];
  onSavePrayerRequests?: (requests: PrayerRequestItem[]) => void;
  churchAppointments?: ChurchAppointmentItem[];
  onSaveChurchAppointments?: (appointments: ChurchAppointmentItem[]) => void;
  churchAppointmentTypes?: ChurchAppointmentTypeConfig[];
  onSaveChurchAppointmentTypes?: (types: ChurchAppointmentTypeConfig[]) => void;
  globalCallReminder?: GlobalCallReminderConfig;
  onSaveGlobalCallReminder?: (config: GlobalCallReminderConfig) => void;
  communicationLogs?: ChurchCommunicationLogItem[];
  onSaveCommunicationLogs?: (logs: ChurchCommunicationLogItem[]) => void;
  initialCommDraft?: CommunicationDraftPayload | null;
  onClearInitialCommDraft?: () => void;
  chatConversations?: ChatConversation[];
  onSaveChatConversations?: (conversations: ChatConversation[]) => void;
  churchTasks?: ChurchTaskItem[];
  onSaveChurchTasks?: (tasks: ChurchTaskItem[]) => void;
  churchForms?: ChurchForm[];
  onSaveChurchForms?: (forms: ChurchForm[]) => void;
  churchEvents?: ChurchEvent[];
  onSaveChurchEvents?: (events: ChurchEvent[]) => void;
  blackoutDates?: BlackoutDateEntry[];
  onSaveBlackoutDates?: (dates: BlackoutDateEntry[]) => void;
  currentUserName?: string;
  onReturnToSundaySchool?: () => void;
  autoOpenAddMemberFromSundaySchool?: boolean;
  onCompleteAddMemberFromSundaySchool?: () => void;
  initialSelectedMemberId?: string | null;
  onClearInitialSelectedMemberId?: () => void;
  initialProfileTab?:
    | 'OVERVIEW'
    | 'GIVING'
    | 'GROUPS'
    | 'EVENTS'
    | 'VOLUNTEERING'
    | 'FORMS'
    | 'FOLLOW_UPS'
    | 'SUNDAY_SCHOOL'
    | 'EMAIL'
    | null;
  onClearInitialProfileTab?: () => void;
  onOpenEventInEventsPage?: (eventId: string, memberId: string) => void;
  onOpenBlockoutDatesForMember?: (memberId: string) => void;
  onOpenFormForMember?: (formId: string, memberId: string) => void;
  onOpenCertificatesForMember?: (memberId: string) => void;
  onOpenInAppChatForMember?: (memberId: string) => void;
  sundaySchoolClasses?: SundaySchoolClass[];
  sundaySchoolAttendance?: SundaySchoolAttendanceSession[];
  sundaySchoolBadges?: SundaySchoolStudentBadge[];
  sundaySchoolExamRecords?: SundaySchoolExamRecord[];
  sundaySchoolArchivedYears?: SundaySchoolArchivedAcademicYear[];
  onRecordAuditLog?: (
    entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName'>
  ) => void;
  standaloneEmailBuilderMode?: boolean;
  administratorName?: string;
  onNavigateView?: (view: View) => void;
}

type DirectoryGroupMode =
  | 'DASHBOARD'
  | 'INDIVIDUALS'
  | 'HOUSEHOLDS'
  | 'GROUPS'
  | 'TEAMS'
  | 'FOLLOW_UPS'
  | 'CONNECTION_CARD'
  | 'PRAYER_REQUESTS'
  | 'APPOINTMENTS'
  | 'COMMUNICATION'
  | 'CUSTOM_FIELDS';

type SmartQuickFilter =
  | 'ALL'
  | 'BIRTHDAYS_MONTH'
  | 'ANNIVERSARIES_MONTH'
  | 'UPCOMING_30_DAYS';

type ProfileTab =
  | 'OVERVIEW'
  | 'CONTRIBUTIONS'
  | 'GIVING'
  | 'GROUPS'
  | 'EVENTS'
  | 'VOLUNTEERING'
  | 'FORMS'
  | 'FOLLOW_UPS'
  | 'SUNDAY_SCHOOL'
  | 'EMAIL'
  | 'NOTES';

const MEMBER_COLUMNS: ColumnOption[] = [
  { id: 'name', label: 'Member Name', required: true },
  { id: 'ministryTitle', label: 'Ministry Title' },
  { id: 'family', label: 'Family' },
  { id: 'role', label: 'Household' },
  { id: 'status', label: 'Status' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'email', label: 'Email' },
  { id: 'birthday', label: 'Birthday' },
  { id: 'joinDate', label: 'Joined Date' },
  { id: 'envelope', label: 'Envelope #' },
  { id: 'options', label: 'Actions', required: true },
];

const STATUS_META: Record<
  MemberStatus,
  { label: string; badgeClass: string }
> = {
  ACTIVE: {
    label: 'Active',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  REGULAR_ATTENDER: {
    label: 'Regular Attender',
    badgeClass:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
  },
  VISITOR: {
    label: 'Visitor',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  YOUTH_CHILD: {
    label: 'Youth',
    badgeClass:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
  },
  INACTIVE: {
    label: 'Inactive',
    badgeClass:
      'bg-velaza-100 text-velaza-600 border-velaza-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700',
  },
};

const FAMILY_ROLE_LABELS: Record<FamilyRole, string> = {
  HEAD: 'Head of Household',
  SPOUSE: 'Spouse',
  FATHER: 'Father',
  MOTHER: 'Mother',
  SON: 'Son',
  DAUGHTER: 'Daughter',
  CHILD: 'Child',
  GRANDPARENT: 'Grandparent',
  GRANDCHILD: 'Grandchild',
  SIBLING: 'Sibling',
  GUARDIAN: 'Guardian',
  RELATIVE: 'Relative',
  ADULT: 'Adult Member',
  PRIMARY: 'Primary Contact',
};

const STATUS_SELECT_OPTIONS: ClassicSelectOption[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'REGULAR_ATTENDER', label: 'Regular Attender' },
  { value: 'VISITOR', label: 'Visitor' },
  { value: 'YOUTH_CHILD', label: 'Youth' },
  { value: 'INACTIVE', label: 'Inactive' },
];

const FAMILY_ROLE_OPTIONS: ClassicSelectOption[] = [
  { value: '', label: 'Select Household Relation' },
  { value: 'HEAD', label: 'Head of Household' },
  { value: 'SPOUSE', label: 'Spouse' },
  { value: 'FATHER', label: 'Father' },
  { value: 'MOTHER', label: 'Mother' },
  { value: 'SON', label: 'Son' },
  { value: 'DAUGHTER', label: 'Daughter' },
  { value: 'CHILD', label: 'Child' },
  { value: 'SIBLING', label: 'Sibling' },
  { value: 'GRANDPARENT', label: 'Grandparent' },
  { value: 'GRANDCHILD', label: 'Grandchild' },
  { value: 'GUARDIAN', label: 'Guardian' },
  { value: 'RELATIVE', label: 'Relative' },
  { value: 'ADULT', label: 'Adult Member' },
  { value: 'PRIMARY', label: 'Primary Contact' },
];

const GENDER_OPTIONS: ClassicSelectOption[] = [
  { value: '', label: 'Not Specified' },
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
];

const MARITAL_OPTIONS: ClassicSelectOption[] = [
  { value: '', label: 'Not Specified' },
  { value: 'SINGLE', label: 'Single' },
  { value: 'MARRIED', label: 'Married' },
  { value: 'WIDOWED', label: 'Widowed' },
  { value: 'DIVORCED', label: 'Divorced' },
];

const formatMemberFullAddress = (m: Member): string => {
  const parts = [
    m.address?.trim(),
    m.city?.trim(),
    m.state?.trim(),
    m.pincode?.trim(),
  ].filter(Boolean);
  return parts.join(', ');
};

const getAvatarColor = (name: string) => {
  const colors = [
    'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-900/50',
    'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-900/50',
    'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-900/50',
    'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-900/50',
    'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50',
    'bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400 border-teal-200 dark:border-teal-900/50',
    'bg-cyan-100 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400 border-cyan-200 dark:border-cyan-900/50',
    'bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400 border-sky-200 dark:border-sky-900/50',
    'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-900/50',
    'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/50',
    'bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400 border-violet-200 dark:border-violet-900/50',
    'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-900/50',
    'bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-900/30 dark:text-fuchsia-400 border-fuchsia-200 dark:border-fuchsia-900/50',
    'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400 border-pink-200 dark:border-pink-900/50',
    'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 border-rose-200 dark:border-rose-900/50',
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const formatShortDate = (ymd?: string) => {
  if (!ymd) return '';
  return formatAppDate(ymd);
};

const parseMonthDayParts = (
  ymd?: string
): { year: number | null; month: number; day: number } | null => {
  if (!ymd) return null;
  const match = ymd.trim().match(/^(?:(\d{4})|--)-(\d{1,2})-(\d{1,2})$/);
  if (!match) return null;
  const year = match[1] ? parseInt(match[1], 10) : null;
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
};

const formatBirthdayMonthDay = (ymd?: string) => {
  if (!ymd) return '';
  const parsed = parseMonthDayParts(ymd);
  if (!parsed) return ymd;
  const d = new Date(2024, parsed.month - 1, parsed.day);
  if (isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const isMonthMatch = (ymd?: string, targetMonth0?: number) => {
  const parsed = parseMonthDayParts(ymd);
  if (!parsed) return false;
  return parsed.month - 1 === (targetMonth0 ?? new Date().getMonth());
};

const isUpcomingWithinDays = (ymd?: string, days = 30) => {
  const parsed = parseMonthDayParts(ymd);
  if (!parsed) return false;
  const month = parsed.month - 1;
  const day = parsed.day;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let nextOccurrence = new Date(now.getFullYear(), month, day);
  if (nextOccurrence < today) {
    nextOccurrence = new Date(now.getFullYear() + 1, month, day);
  }
  const diffDays = Math.round(
    (nextOccurrence.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays >= 0 && diffDays <= days;
};

const calculateYearsSince = (ymd?: string): number | null => {
  const parsed = parseMonthDayParts(ymd);
  if (!parsed || parsed.year === null || parsed.year < 1900) return null;
  const month = parsed.month - 1;
  const day = parsed.day;
  const now = new Date();
  let years = now.getFullYear() - parsed.year;
  const mDiff = now.getMonth() - month;
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < day)) {
    years--;
  }
  return years >= 0 ? years : null;
};

const Members: React.FC<MembersProps> = ({
  members,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onQuickAddIncomeForMember,
  transactions = [],
  funds = [],
  churchName = 'Grace Community Church',
  replyToEmail,
  currencySymbol = '₹',
  activeGroupTab,
  onChangeGroupTab,
  customMemberFields,
  onSaveCustomMemberFields,
  customGroups,
  onSaveCustomGroups,
  customGroupCategories,
  deletedDefaultGroupCategories,
  onSaveGroupCategories,
  customTeams,
  onSaveCustomTeams,
  customTeamCategories,
  deletedDefaultTeamCategories,
  onSaveTeamCategories,
  messageTemplates,
  onSaveMessageTemplates,
  followUpStages,
  onSaveFollowUpStages,
  newcomerFollowUps,
  onSaveNewcomerFollowUps,
  connectionCardConfig,
  onSaveConnectionCardConfig,
  administratorName,
  onNavigateView,
  ...restProps
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [localFollowUpStages, setLocalFollowUpStages] = useState<FollowUpStageConfig[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_followup_stages_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return DEFAULT_FOLLOW_UP_STAGES;
  });

  const effectiveFollowUpStages = followUpStages ?? localFollowUpStages;
  const handleSaveFollowUpStages = (next: FollowUpStageConfig[]) => {
    setLocalFollowUpStages(next);
    try {
      localStorage.setItem('cfb_followup_stages_v1', JSON.stringify(next));
    } catch {}
    if (onSaveFollowUpStages) onSaveFollowUpStages(next);
  };

  const [localNewcomerFollowUps, setLocalNewcomerFollowUps] = useState<NewcomerFollowUp[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_newcomer_followups_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return DEFAULT_NEWCOMER_FOLLOW_UPS;
  });

  const effectiveNewcomerFollowUps = newcomerFollowUps ?? localNewcomerFollowUps;
  const handleSaveNewcomerFollowUps = (next: NewcomerFollowUp[]) => {
    setLocalNewcomerFollowUps(next);
    try {
      localStorage.setItem('cfb_newcomer_followups_v1', JSON.stringify(next));
    } catch {}
    if (onSaveNewcomerFollowUps) onSaveNewcomerFollowUps(next);
  };

  const [localCustomFields, setLocalCustomFields] = useState<CustomMemberFieldDefinition[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_custom_member_fields_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return DEFAULT_CUSTOM_FIELDS;
  });

  const effectiveCustomFields = customMemberFields ?? localCustomFields;
  const handleSaveCustomFields = (next: CustomMemberFieldDefinition[]) => {
    setLocalCustomFields(next);
    try {
      localStorage.setItem('cfb_custom_member_fields_v1', JSON.stringify(next));
    } catch {}
    if (onSaveCustomMemberFields) onSaveCustomMemberFields(next);
  };

  const [localGroups, setLocalGroups] = useState<ChurchGroup[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_custom_groups_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return DEFAULT_CHURCH_GROUPS;
  });

  const effectiveGroups = customGroups ?? localGroups;
  const handleSaveGroups = (next: ChurchGroup[]) => {
    setLocalGroups(next);
    try {
      localStorage.setItem('cfb_custom_groups_v1', JSON.stringify(next));
    } catch {}
    if (onSaveCustomGroups) onSaveCustomGroups(next);
  };

  const [localTeams, setLocalTeams] = useState<ChurchTeam[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_custom_teams_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return DEFAULT_CHURCH_TEAMS;
  });

  const effectiveTeams = customTeams ?? localTeams;
  const handleSaveTeams = (next: ChurchTeam[]) => {
    setLocalTeams(next);
    try {
      localStorage.setItem('cfb_custom_teams_v1', JSON.stringify(next));
    } catch {}
    if (onSaveCustomTeams) onSaveCustomTeams(next);
  };

  const [localTemplates, setLocalTemplates] = useState<MessageTemplate[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_message_templates_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const effectiveMessageTemplates = messageTemplates ?? localTemplates;
  const handleSaveTemplates = (next: MessageTemplate[]) => {
    setLocalTemplates(next);
    try {
      localStorage.setItem('cfb_message_templates_v1', JSON.stringify(next));
    } catch {}
    if (onSaveMessageTemplates) onSaveMessageTemplates(next);
  };

  const allMemberColumns = useMemo<ColumnOption[]>(() => {
    const customCols = effectiveCustomFields
      .filter(f => f.type !== 'SECTION')
      .sort((a, b) => a.order - b.order)
      .map(f => ({ id: `custom_${f.id}`, label: f.name }));
    const baseWithoutEdges = MEMBER_COLUMNS.filter(
      c => c.id !== 'name' && c.id !== 'options'
    );
    return [
      { id: 'name', label: 'Member Name', required: true },
      ...baseWithoutEdges,
      ...customCols,
      { id: 'options', label: 'Actions', required: true },
    ];
  }, [effectiveCustomFields]);

  const [internalGroupMode, setInternalGroupMode] = useState<DirectoryGroupMode>(
    activeGroupTab || 'INDIVIDUALS'
  );
  useEffect(() => {
    if (activeGroupTab) setInternalGroupMode(activeGroupTab);
  }, [activeGroupTab]);

  const groupMode = internalGroupMode;
  const [ssProfileYearFilter, setSsProfileYearFilter] = useState<string>('ALL');
  const [ssProfileTermFilter, setSsProfileTermFilter] = useState<string>('ALL');
  const [isSsProfileBadgesOpen, setIsSsProfileBadgesOpen] = useState<boolean>(true);
  const [groupSlideDir, setGroupSlideDir] = useState<number>(1);
  const setGroupMode = (nextMode: DirectoryGroupMode) => {
    const prevOrder = internalGroupMode === 'HOUSEHOLDS' ? 1 : 0;
    const nextOrder = nextMode === 'HOUSEHOLDS' ? 1 : 0;
    if (prevOrder !== nextOrder) {
      setGroupSlideDir(nextOrder > prevOrder ? 1 : -1);
    }
    setInternalGroupMode(nextMode);
    if (onChangeGroupTab) onChangeGroupTab(nextMode);
  };

  const [tablePageSize, setTablePageSize] = useState<number>(25);
  const [familyCurrentPage, setFamilyCurrentPage] = useState<number>(1);
  const [familyPageSize, setFamilyPageSize] = useState<number>(10);
  const [sortConfig, setSortConfig] = useState<MemberTableSortConfig | null>(null);
  const [familySortConfig, setFamilySortConfig] =
    useState<FamilyTableSortConfig | null>(null);
  const [isPageOptionsOpen, setIsPageOptionsOpen] = useState(false);
  const [expandedFamilyKeys, setExpandedFamilyKeys] = useState<Set<string>>(
    () => new Set()
  );
  const toggleFamilyCard = (key: string) => {
    setExpandedFamilyKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const [rolePickerMember, setRolePickerMember] = useState<Member | null>(null);
  const [rolePickerValue, setRolePickerValue] = useState<FamilyRole | ''>('');
  const [pendingGivingConfirm, setPendingGivingConfirm] = useState<
    'CSV' | 'STATEMENT' | null
  >(null);
  const [mobileSelectionActive, setMobileSelectionActive] = useState(false);
  const mobileLongPressTimerRef = useRef<number | null>(null);
  const mobileLongPressTriggeredRef = useRef(false);
  const mobileTouchStartPosRef = useRef<{ x: number; y: number } | null>(null);

  const DEFAULT_VISIBLE_MEMBER_COLUMNS = useMemo(
    () => [
      'name',
      'family',
      'role',
      'status',
      'mobile',
      'email',
      'birthday',
      'joinDate',
      'options',
    ],
    []
  );

  const [visibleColumns, setVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(
      allMemberColumns,
      'members_v4',
      [
        'name',
        'family',
        'role',
        'status',
        'mobile',
        'email',
        'birthday',
        'joinDate',
        'options',
      ],
      MEMBERS_COLUMN_CONSTRAINTS
    )
  );

  const [familyVisibleColumns, setFamilyVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(
      FAMILY_COLUMNS,
      'families_v1',
      FAMILY_COLUMNS.map(c => c.id),
      FAMILIES_COLUMN_CONSTRAINTS
    )
  );

  useEffect(() => {
    const syncColumns = () => {
      setVisibleColumns(
        loadPersistedVisibleColumns(
          allMemberColumns,
          'members_v4',
          DEFAULT_VISIBLE_MEMBER_COLUMNS,
          MEMBERS_COLUMN_CONSTRAINTS
        )
      );
      setFamilyVisibleColumns(
        loadPersistedVisibleColumns(
          FAMILY_COLUMNS,
          'families_v1',
          FAMILY_COLUMNS.map(c => c.id),
          FAMILIES_COLUMN_CONSTRAINTS
        )
      );
    };
    syncColumns();
    window.addEventListener('cfb-user-columns-hydrated', syncColumns);
    return () =>
      window.removeEventListener('cfb-user-columns-hydrated', syncColumns);
  }, [allMemberColumns, DEFAULT_VISIBLE_MEMBER_COLUMNS]);

  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const firstNameInputRef = useRef<HTMLInputElement>(null);
  const formBodyScrollRef = useRef<HTMLDivElement>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [activeFormTab, setActiveFormTabState] = useState<
    'identity' | 'family' | 'membership' | 'ministry'
  >('identity');
  const [formSlideDir, setFormSlideDir] = useState<number>(1);
  const setActiveFormTab = (
    nextTab: 'identity' | 'family' | 'membership' | 'ministry'
  ) => {
    const prevIdx = FORM_TAB_ORDER.indexOf(activeFormTab);
    const nextIdx = FORM_TAB_ORDER.indexOf(nextTab);
    if (prevIdx !== nextIdx) {
      setFormSlideDir(nextIdx > prevIdx ? 1 : -1);
    }
    setActiveFormTabState(nextTab);
  };
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSavingMember, setIsSavingMember] = useState(false);
  const [isPhotoMenuOpen, setIsPhotoMenuOpen] = useState(false);
  const photoMenuRef = useRef<HTMLDivElement | null>(null);

  const {
    mobileHeaderPortalEl,
    mobileHeaderLeadingPortalEl,
    setHasPortaledMobileActions,
    setHideMobilePageTitle,
  } = usePageHelp();

  const [isCompactMobileHeader, setIsCompactMobileHeader] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1279px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 1279px)');
    const update = () => setIsCompactMobileHeader(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Add Family Member Dropdown & Link Existing Member Modal State
  const [activeFamilyDropdownKey, setActiveFamilyDropdownKey] = useState<
    string | null
  >(null);
  const [pendingSaveKeepOpen, setPendingSaveKeepOpen] = useState<boolean | null>(null);

  useEffect(() => {
    if (!activeFamilyDropdownKey) return;
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-family-dropdown="true"]')) {
        return;
      }
      setActiveFamilyDropdownKey(null);
    };
    document.addEventListener('mousedown', handleOutsideClick, true);
    document.addEventListener('touchstart', handleOutsideClick, true);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick, true);
      document.removeEventListener('touchstart', handleOutsideClick, true);
    };
  }, [activeFamilyDropdownKey]);
  const [linkExistingFamilyTarget, setLinkExistingFamilyTarget] = useState<{
    familyName: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    ensureSourceMember?: Member;
  } | null>(null);
  const [linkMemberSearchTerm, setLinkMemberSearchTerm] = useState('');
  const [linkMemberSelectedRole, setLinkMemberSelectedRole] =
    useState<FamilyRole>('SPOUSE');
  const [archiveFamilyTarget, setArchiveFamilyTarget] = useState<{
    familyTitle: string;
    members: Member[];
  } | null>(null);
  const [removeFromFamilyTarget, setRemoveFromFamilyTarget] =
    useState<Member | null>(null);

  // Smart Filters (Classic Velaza Advanced Search)
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [advancedFilters, setAdvancedFilters] =
    useState<MemberAdvancedFiltersState>(DEFAULT_MEMBER_ADVANCED_FILTERS);

  // Selected Member Profile Full-Screen Window & Printable Statement Full-Screen Window State
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(
    () => restProps.initialSelectedMemberId || null
  );
  const [openedProfileFromSundaySchool, setOpenedProfileFromSundaySchool] =
    useState<boolean>(
      () =>
        Boolean(restProps.initialSelectedMemberId) &&
        !restProps.initialProfileTab
    );
  const [profileTab, setProfileTabState] = useState<ProfileTab>(() =>
    restProps.initialProfileTab
      ? restProps.initialProfileTab
      : restProps.initialSelectedMemberId
      ? 'SUNDAY_SCHOOL'
      : 'OVERVIEW'
  );
  const [profileSlideDir, setProfileSlideDir] = useState<number>(1);
  const setProfileTab = (nextTab: ProfileTab) => {
    const norm = (t: ProfileTab) => (t === 'CONTRIBUTIONS' ? 'GIVING' : t);
    const prevIdx = PROFILE_TAB_ORDER.indexOf(norm(profileTab));
    const nextIdx = PROFILE_TAB_ORDER.indexOf(norm(nextTab));
    if (prevIdx !== nextIdx) {
      setProfileSlideDir(nextIdx > prevIdx ? 1 : -1);
    }
    setProfileTabState(nextTab);
  };
  const [returnFromSubToolToMember, setReturnFromSubToolToMember] = useState<{
    memberId: string;
    tab: ProfileTab;
  } | null>(null);
  const [initialDirectChatMemberId, setInitialDirectChatMemberId] = useState<string | null>(null);
  const [inAppChatPromptMember, setInAppChatPromptMember] = useState<Member | null>(null);
  const {
    heroRef: memberHeroCardRef,
    tabDockSentinelRef: memberTabDockSentinelRef,
    collapsedHeaderRef: memberCollapsedHeaderRef,
    collapseProgress: memberCollapseProgress,
    headerProgress: memberHeaderProgress,
    isCollapsed: isMobileProfileHeaderCollapsed,
    isTabPinned: isMemberTabPinned,
    scrollToTabDock: scrollToMemberTabDock,
  } = useMobileProfileCollapse(Boolean(selectedMemberId));
  const [isMemberQuickContactOpen, setIsMemberQuickContactOpen] = useState(false);
  const memberQuickContactRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMobileProfileHeaderCollapsed) {
      setIsMemberQuickContactOpen(false);
    }
  }, [isMobileProfileHeaderCollapsed]);

  const [isProfileHeroPhotoMenuOpen, setIsProfileHeroPhotoMenuOpen] = useState(false);
  const profileHeroPhotoMenuRef = useRef<HTMLDivElement | null>(null);
  const profileHeroPhotoFileInputRef = useRef<HTMLInputElement | null>(null);
  const [profileCropPhotoSource, setProfileCropPhotoSource] = useState<string | null>(null);

  useEffect(() => {
    setIsProfileHeroPhotoMenuOpen(false);
  }, [selectedMemberId]);

  useEffect(() => {
    if (!isProfileHeroPhotoMenuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        profileHeroPhotoMenuRef.current &&
        profileHeroPhotoMenuRef.current.contains(e.target as Node)
      ) {
        return;
      }
      setIsProfileHeroPhotoMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
    };
  }, [isProfileHeroPhotoMenuOpen]);

  useEffect(() => {
    if (!isPhotoMenuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (photoMenuRef.current && photoMenuRef.current.contains(e.target as Node)) return;
      setIsPhotoMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
    };
  }, [isPhotoMenuOpen]);

  useEffect(() => {
    if (!isMemberQuickContactOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        memberQuickContactRef.current &&
        memberQuickContactRef.current.contains(e.target as Node)
      ) {
        return;
      }
      setIsMemberQuickContactOpen(false);
    };
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
    };
  }, [isMemberQuickContactOpen]);

  useEffect(() => {
    if (restProps.initialSelectedMemberId) {
      setSelectedMemberId(restProps.initialSelectedMemberId);
      if (restProps.initialProfileTab) {
        setOpenedProfileFromSundaySchool(false);
        setProfileTab(restProps.initialProfileTab);
        restProps.onClearInitialProfileTab?.();
      } else {
        setOpenedProfileFromSundaySchool(true);
        setProfileTab('SUNDAY_SCHOOL');
      }
      restProps.onClearInitialSelectedMemberId?.();
    }
  }, [restProps.initialSelectedMemberId, restProps.initialProfileTab]);
  const [isStatementWindowOpen, setIsStatementWindowOpen] = useState(false);
  const [profileNotesDraft, setProfileNotesDraft] = useState('');
  const [profileNotesSaved, setProfileNotesSaved] = useState(false);
  const [newPastoralNoteText, setNewPastoralNoteText] = useState('');
  const [newPastoralNoteCategory, setNewPastoralNoteCategory] =
    useState<MemberPastoralNote['category']>('PASTORAL');
  const [newPastoralNotePrivate, setNewPastoralNotePrivate] = useState(false);
  const [notesCategoryFilter, setNotesCategoryFilter] = useState<
    'ALL' | MemberPastoralNote['category']
  >('ALL');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [isMinistryTitleDropdownOpen, setIsMinistryTitleDropdownOpen] =
    useState(false);
  const [isAdditionalTitleDropdownOpen, setIsAdditionalTitleDropdownOpen] =
    useState(false);
  const [isMobileTalentDropdownOpen, setIsMobileTalentDropdownOpen] =
    useState(false);
  const [talentSearchQuery, setTalentSearchQuery] = useState('');

  // Auto-collect all previously entered Ministry Titles across every member for smart dropdown suggestions
  const allMinistryTitleSuggestions = useMemo(() => {
    const seen = new Map<string, string>();
    const addTitle = (raw?: string) => {
      const cleaned = (raw || '').trim();
      if (!cleaned) return;
      const key = cleaned.toLowerCase();
      if (!seen.has(key)) seen.set(key, cleaned);
    };
    members.forEach(m => {
      addTitle(m.churchTitle);
      (m.churchTitles || []).forEach(t => addTitle(t));
      if (m.role && m.role.toLowerCase() !== 'member') addTitle(m.role);
    });
    DEFAULT_CHURCH_TITLES.forEach(t => addTitle(t));
    return Array.from(seen.values());
  }, [members]);

  const [copiedContactField, setCopiedContactField] = useState<string | null>(
    null
  );
  const [emailSubjectDraft, setEmailSubjectDraft] = useState(
    'Greetings from Church'
  );
  const [emailBodyDraft, setEmailBodyDraft] = useState('');
  const [memberEmailTextAlign, setMemberEmailTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [commChannel, setCommChannel] = useState<'EMAIL' | 'SMS' | 'WHATSAPP'>('EMAIL');
  const [memberCommAttachments, setMemberCommAttachments] = useState<ComposerAttachment[]>([]);
  const [isBulkCommOpen, setIsBulkCommOpen] = useState(false);
  const [bulkCommChannel, setBulkCommChannel] = useState<'EMAIL' | 'SMS' | 'WHATSAPP'>('EMAIL');
  const [bulkCommSubject, setBulkCommSubject] = useState('Greetings from Church');
  const [bulkCommBody, setBulkCommBody] = useState('');
  const [bulkCommAttachments, setBulkCommAttachments] = useState<ComposerAttachment[]>([]);
  const [bulkCommDraft, setBulkCommDraft] = useState<CommunicationDraftPayload | null>(null);
  const [returnToBulkMembersSelection, setReturnToBulkMembersSelection] = useState(false);
  const [chatInviteSentNotice, setChatInviteSentNotice] = useState<string | null>(null);
  const [isDuplicatesModalOpen, setIsDuplicatesModalOpen] = useState(false);

  const duplicateMemberGroups = useMemo(() => {
    const activeList = members.filter(m => !m.isArchived);
    const groupsMap = new Map<
      string,
      { key: string; reason: string; items: Member[] }
    >();

    const byName = new Map<string, Member[]>();
    const byPhone = new Map<string, Member[]>();
    const byEmail = new Map<string, Member[]>();

    activeList.forEach(m => {
      const normName = (m.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (normName.length >= 2) {
        byName.set(normName, [...(byName.get(normName) || []), m]);
      }
      const normPhone = (m.mobile || '').replace(/\D/g, '').slice(-10);
      if (normPhone.length >= 7) {
        byPhone.set(normPhone, [...(byPhone.get(normPhone) || []), m]);
      }
      const normEmail = (m.email || '').trim().toLowerCase();
      if (normEmail.length >= 4) {
        byEmail.set(normEmail, [...(byEmail.get(normEmail) || []), m]);
      }
    });

    byName.forEach((list, k) => {
      if (list.length > 1) {
        const idsKey = list.map(x => x.id).sort().join('|');
        groupsMap.set(idsKey, {
          key: idsKey,
          reason: `Matching Name: "${list[0].name}"`,
          items: list,
        });
      }
    });
    byPhone.forEach((list, k) => {
      if (list.length > 1) {
        const idsKey = list.map(x => x.id).sort().join('|');
        if (!groupsMap.has(idsKey)) {
          groupsMap.set(idsKey, {
            key: idsKey,
            reason: `Matching Phone: ${list[0].mobile}`,
            items: list,
          });
        }
      }
    });
    byEmail.forEach((list, k) => {
      if (list.length > 1) {
        const idsKey = list.map(x => x.id).sort().join('|');
        if (!groupsMap.has(idsKey)) {
          groupsMap.set(idsKey, {
            key: idsKey,
            reason: `Matching Email: ${list[0].email}`,
            items: list,
          });
        }
      }
    });

    return Array.from(groupsMap.values());
  }, [members]);

  const [selectedPrimaryByGroup, setSelectedPrimaryByGroup] = useState<
    Record<string, string>
  >({});
  const [pendingMergeConfirm, setPendingMergeConfirm] = useState<{
    groupKey: string;
    reason: string;
    primary: Member;
    duplicates: Member[];
  } | null>(null);

  const [duplicateMergeUndoStack, setDuplicateMergeUndoStack] = useState<
    Array<{
      id: string;
      primaryBefore: Member;
      duplicatesBefore: Member[];
      actionTaken: 'ARCHIVE' | 'DELETE';
    }>
  >([]);

  const handleUndoDuplicateMerge = () => {
    if (duplicateMergeUndoStack.length === 0) return;
    const last = duplicateMergeUndoStack[0];
    setDuplicateMergeUndoStack(prev => prev.slice(1));
    onUpdateMember({ ...last.primaryBefore });
    last.duplicatesBefore.forEach(dup => {
      onUpdateMember({ ...dup });
    });
    setSavedNotice(
      `Undid merge — restored "${last.primaryBefore.name}" and ${last.duplicatesBefore.length} duplicate profile(s).`
    );
  };

  const executeMergeDuplicateGroup = (
    primary: Member,
    duplicates: Member[],
    duplicateAction: 'ARCHIVE' | 'DELETE'
  ) => {
    if (duplicates.length === 0) return;
    setDuplicateMergeUndoStack(prev => [
      {
        id: `${Date.now()}`,
        primaryBefore: { ...primary },
        duplicatesBefore: duplicates.map(d => ({ ...d })),
        actionTaken: duplicateAction,
      },
      ...prev,
    ]);
    const mergedMember: Member = {
      ...primary,
      isArchived: false,
      archivedAt: undefined,
      mobile: primary.mobile || duplicates.find(d => d.mobile)?.mobile || '',
      email: primary.email || duplicates.find(d => d.email)?.email || '',
      familyName:
        primary.familyName ||
        duplicates.find(d => d.familyName)?.familyName ||
        '',
      address:
        primary.address || duplicates.find(d => d.address)?.address || '',
      city: primary.city || duplicates.find(d => d.city)?.city || '',
      dateOfBirth:
        primary.dateOfBirth ||
        duplicates.find(d => d.dateOfBirth)?.dateOfBirth ||
        '',
      notes: [primary.notes, ...duplicates.map(d => d.notes)]
        .filter(Boolean)
        .join('\n'),
    };
    onUpdateMember(mergedMember);
    duplicates.forEach(dup => {
      if (duplicateAction === 'ARCHIVE') {
        onUpdateMember({
          ...dup,
          isArchived: true,
          archivedAt: new Date().toISOString(),
        });
      } else {
        onDeleteMember(dup.id);
      }
    });
    restProps.onRecordAuditLog?.({
      category: 'PEOPLE',
      action: 'MERGE_DUPLICATE_MEMBERS',
      targetId: primary.id,
      targetLabel: primary.name,
      details: `Merged ${duplicates.length} duplicate profile(s) (${duplicates
        .map(d => d.name)
        .join(', ')}) into primary member "${primary.name}" and ${
        duplicateAction === 'ARCHIVE'
          ? 'moved duplicate(s) to Out / Archived'
          : 'permanently deleted duplicate(s)'
      }.`,
    });
    setPendingMergeConfirm(null);
    setSavedNotice(
      `Kept "${primary.name}" as Member and ${
        duplicateAction === 'ARCHIVE'
          ? 'moved duplicate(s) to Out (Archived)'
          : 'deleted duplicate profile(s)'
      }.`
    );
  };

  const [newMemberTemplateName, setNewMemberTemplateName] = useState('');
  const [isSavingMemberTemplate, setIsSavingMemberTemplate] = useState(false);
  const [isSchedulingMemberMsg, setIsSchedulingMemberMsg] = useState(false);
  const [memberScheduleDate, setMemberScheduleDate] = useState<string>(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().split('T')[0];
  });
  const [memberScheduleTime, setMemberScheduleTime] = useState<string>('09:00');
  const [memberCommNotice, setMemberCommNotice] = useState<string | null>(null);
  const [scheduledMemberMessages, setScheduledMemberMessages] = useState<
    Array<{
      id: string;
      memberId: string;
      memberName: string;
      channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
      subject?: string;
      body: string;
      scheduledDate: string;
      scheduledTime: string;
      attachments?: ComposerAttachment[];
      createdAt: string;
    }>
  >(() => {
    try {
      const saved = localStorage.getItem('cfb_scheduled_member_messages');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });
  useEffect(() => {
    try {
      localStorage.setItem(
        'cfb_scheduled_member_messages',
        JSON.stringify(scheduledMemberMessages)
      );
    } catch {
      // ignore
    }
  }, [scheduledMemberMessages]);
  const [pendingArchiveMember, setPendingArchiveMember] =
    useState<Member | null>(null);
  const [statementStartDate, setStatementStartDate] = useState<string>(() => {
    const y = new Date().getFullYear();
    return `${y}-01-01`;
  });
  const [statementEndDate, setStatementEndDate] = useState<string>(() => {
    const y = new Date().getFullYear();
    return `${y}-12-31`;
  });
  const statementPrintRef = useRef<HTMLDivElement>(null);

  // Member Profile 360° Connected Tabs state
  const [givingFilterStart, setGivingFilterStart] = useState<string>('');
  const [givingFilterEnd, setGivingFilterEnd] = useState<string>('');

  const [fullScreenMember, setFullScreenMember] = useState<Member | null>(null);
  const [archiveMode, setArchiveMode] = useState<'ACTIVE' | 'ARCHIVED'>(
    'ACTIVE'
  );
  const [currentPage, setCurrentPage] = useState(1);

  // Form State for Add/Edit Member
  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [cropPhotoSource, setCropPhotoSource] = useState<string | null>(null);
  const photoFileInputRef = useRef<HTMLInputElement | null>(null);
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [familyRole, setFamilyRole] = useState<FamilyRole | ''>('');
  const [primaryContactMemberId, setPrimaryContactMemberId] = useState('');
  const [primaryContactRelationship, setPrimaryContactRelationship] = useState('');
  const [membershipStatus, setMembershipStatus] =
    useState<MemberStatus>('ACTIVE');
  const [envelopeNumber, setEnvelopeNumber] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | ''>('');
  const [maritalStatus, setMaritalStatus] = useState<
    'SINGLE' | 'MARRIED' | 'WIDOWED' | 'DIVORCED' | ''
  >('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [anniversaryDate, setAnniversaryDate] = useState('');
  const [isBaptized, setIsBaptized] = useState(false);
  const [dobYearUnknown, setDobYearUnknown] = useState(false);
  const [waterBaptismChoice, setWaterBaptismChoice] = useState<'YES' | 'NO' | ''>('');
  const [baptismDate, setBaptismDate] = useState('');
  const [joinDate, setJoinDate] = useState('');
  const [qualification, setQualification] = useState('');
  const [occupation, setOccupation] = useState('');
  const [churchTitle, setChurchTitle] = useState('');
  const [churchTitlesDraft, setChurchTitlesDraft] = useState<string[]>([]);
  const [customTitleTagInput, setCustomTitleTagInput] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [notes, setNotes] = useState('');
  const [talentTagsDraft, setTalentTagsDraft] = useState<string[]>([]);
  const [customTalentInput, setCustomTalentInput] = useState('');
  const [isOtherTalentOpen, setIsOtherTalentOpen] = useState(false);
  const resolveTitlesForMember = (memberItem: Member) =>
    getMemberResolvedTitles(memberItem, {
      customGroups: effectiveGroups,
      customTeams: effectiveTeams,
      sundaySchoolClasses: restProps.sundaySchoolClasses,
    } as any);
  const [blockoutDatesDraft, setBlockoutDatesDraft] = useState<string[]>([]);
  const [newBlockoutDateInput, setNewBlockoutDateInput] = useState('');
  const [memberGroupAssignmentsDraft, setMemberGroupAssignmentsDraft] = useState<
    Array<{ groupId: string; role: 'LEADER' | 'MEMBER' }>
  >([]);
  const [draftGroupToAddId, setDraftGroupToAddId] = useState<string>('');
  const [draftGroupToAddRole, setDraftGroupToAddRole] = useState<
    'LEADER' | 'MEMBER'
  >('MEMBER');
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, any>>({});
  const [customFilterFieldId, setCustomFilterFieldId] = useState<string>('ALL');
  const [customFilterValue, setCustomFilterValue] = useState<string>('');

  // Lock body scroll only for overlay modals & listen for Escape
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const anyOverlayModalOpen = isModalOpen || isStatementWindowOpen;
    if (anyOverlayModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    const anyEscTargetOpen = anyOverlayModalOpen || Boolean(selectedMemberId);
    if (!anyEscTargetOpen) {
      return () => {
        document.body.style.overflow = '';
      };
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isPhotoMenuOpen) {
          setIsPhotoMenuOpen(false);
        } else if (isMemberQuickContactOpen) {
          setIsMemberQuickContactOpen(false);
        } else if (isStatementWindowOpen) {
          setIsStatementWindowOpen(false);
        } else if (isModalOpen) {
          setIsModalOpen(false);
        } else if (selectedMemberId) {
          setSelectedMemberId(null);
        }
      }
    };
    window.addEventListener('keydown', handleEsc, { passive: true });
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isModalOpen, selectedMemberId, isStatementWindowOpen]);

  // Keep selectedMember reactive to updates
  const selectedMember = useMemo(
    () => members.find(m => m.id === selectedMemberId) || null,
    [members, selectedMemberId]
  );

  // Sync pastoral notes draft & email draft when switching selectedMember
  useEffect(() => {
    if (selectedMember) {
      setProfileNotesDraft(selectedMember.notes || '');
      setProfileNotesSaved(false);
      setEmailSubjectDraft(`Greetings from ${churchName}`);
      setEmailBodyDraft(
        `Dear ${selectedMember.name},\n\nWarm greetings from ${churchName}! Let us know how we can pray for you and your family.\n\nBlessings,\n${churchName}`
      );
    }
  }, [selectedMember?.id, churchName]);

  // Override mobile shell header when Member Profile detail view is open on < xl
  useEffect(() => {
    if (selectedMember && isCompactMobileHeader && mobileHeaderPortalEl) {
      setHideMobilePageTitle(true);
      setHasPortaledMobileActions(true);
      return () => {
        setHideMobilePageTitle(false);
        setHasPortaledMobileActions(false);
      };
    }
    setHideMobilePageTitle(false);
  }, [
    selectedMember,
    isCompactMobileHeader,
    mobileHeaderPortalEl,
    setHideMobilePageTitle,
    setHasPortaledMobileActions,
  ]);

  // Scroll-linked mobile collapse & snap handled by useMobileProfileCollapse(Boolean(selectedMemberId))

  const archivedCount = useMemo(
    () => members.filter(m => Boolean(m.isArchived)).length,
    [members]
  );

  // Contribution stats per member (used inside individual Member Profile Giving & Statement tab)
  const memberContribMap = useMemo(() => {
    const currentYear = new Date().getFullYear().toString();
    const map = new Map<
      string,
      { total: number; ytd: number; count: number; lastDate: string }
    >();
    transactions.forEach(t => {
      if (t.memberId && t.type === TransactionType.INCOME && !t.isArchived) {
        const prev = map.get(t.memberId) || {
          total: 0,
          ytd: 0,
          count: 0,
          lastDate: '',
        };
        const isYtd = t.date.startsWith(currentYear);
        map.set(t.memberId, {
          total: prev.total + t.amount,
          ytd: prev.ytd + (isYtd ? t.amount : 0),
          count: prev.count + 1,
          lastDate:
            !prev.lastDate || t.date > prev.lastDate ? t.date : prev.lastDate,
        });
      }
    });
    return map;
  }, [transactions]);

  // Distinct family/household names for autocomplete & filtering
  const existingFamilyNames = useMemo(() => {
    const set = new Set<string>();
    members.forEach(m => {
      if (!m.isArchived && m.familyName?.trim()) {
        set.add(m.familyName.trim());
      }
    });
    return Array.from(set).sort();
  }, [members]);

  const availableMemberStates = useMemo(() => {
    const set = new Set<string>();
    members.forEach(m => {
      if (!m.isArchived && m.state?.trim()) set.add(m.state.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [members]);

  const availableMemberCities = useMemo(() => {
    const set = new Set<string>();
    members.forEach(m => {
      if (!m.isArchived && m.city?.trim()) set.add(m.city.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [members]);

  const groupMembershipLookup = useMemo(() => {
    const allInAnyGroup = new Set<string>();
    const byGroupId = new Map<string, Set<string>>();
    effectiveGroups.forEach(g => {
      const memberSet = new Set(g.memberIds || []);
      byGroupId.set(g.id, memberSet);
      memberSet.forEach(id => allInAnyGroup.add(id));
    });
    return { allInAnyGroup, byGroupId };
  }, [effectiveGroups]);

  const childrenFamilyLookup = useMemo(() => {
    const famWithChildren = new Set<string>();
    members.forEach(m => {
      if (m.isArchived) return;
      const fam = (m.familyName || '').trim().toLowerCase();
      if (!fam) return;
      if (
        isMemberUnder18(m) ||
        m.familyRole === 'CHILD' ||
        m.familyRole === 'SON' ||
        m.familyRole === 'DAUGHTER' ||
        m.familyRole === 'GRANDCHILD' ||
        m.membershipStatus === 'YOUTH_CHILD'
      ) {
        famWithChildren.add(fam);
      }
    });
    return famWithChildren;
  }, [members]);

  const followUpLinkedMemberIds = useMemo(() => {
    const ids = new Set<string>();
    effectiveNewcomerFollowUps.forEach(f => {
      if (f.linkedMemberId) ids.add(f.linkedMemberId);
      if (f.assignedMemberId) ids.add(f.assignedMemberId);
    });
    return ids;
  }, [effectiveNewcomerFollowUps]);

  const allMinistryAndTalentOptions = useMemo(() => {
    const map = new Map<string, { label: string; kind: string }>();
    members.forEach(m => {
      resolveTitlesForMember(m).allTitles.forEach(t => {
        const clean = t.trim();
        if (clean && !map.has(clean.toLowerCase())) {
          map.set(clean.toLowerCase(), { label: clean, kind: 'Ministry Role' });
        }
      });
      (m.talentTags || []).forEach(tag => {
        const clean = tag.trim();
        if (clean && !map.has(clean.toLowerCase())) {
          map.set(clean.toLowerCase(), { label: clean, kind: 'Volunteer Talent' });
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [members]);

  const activeAdvancedFilterCount = useMemo(
    () => countActiveAdvancedFilters(advancedFilters),
    [advancedFilters]
  );

  const resetFilters = () => {
    setAdvancedFilters(DEFAULT_MEMBER_ADVANCED_FILTERS);
    setSearchTerm('');
  };

  // Filtered Members
  const filteredMembers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const getAge = (dob?: string): number | null => calculateYearsSince(dob);
    const f = advancedFilters;
    const minAgeParsed = f.minAgeYears.trim()
      ? parseInt(f.minAgeYears.trim(), 10)
      : NaN;
    const maxAgeParsed = f.maxAgeYears.trim()
      ? parseInt(f.maxAgeYears.trim(), 10)
      : NaN;

    return members.filter(m => {
      const isItemArchived = Boolean(m.isArchived);
      if (archiveMode === 'ACTIVE' && isItemArchived) return false;
      if (archiveMode === 'ARCHIVED' && !isItemArchived) return false;

      // Search query match
      if (q) {
        const matchesSearch =
          m.name.toLowerCase().includes(q) ||
          (m.mobile || '').toLowerCase().includes(q) ||
          (m.email || '').toLowerCase().includes(q) ||
          (m.familyName || '').toLowerCase().includes(q) ||
          (m.envelopeNumber || '').toLowerCase().includes(q) ||
          (m.address || '').toLowerCase().includes(q) ||
          (m.city || '').toLowerCase().includes(q) ||
          (m.state || '').toLowerCase().includes(q) ||
          (m.pincode || '').toLowerCase().includes(q) ||
          (m.occupation || '').toLowerCase().includes(q) ||
          (m.qualification || '').toLowerCase().includes(q) ||
          (m.churchTitle || '').toLowerCase().includes(q) ||
          (m.churchTitles || []).some(t => t.toLowerCase().includes(q)) ||
          resolveTitlesForMember(m).allTitles.some(t => t.toLowerCase().includes(q));
        if (!matchesSearch) return false;
      }

      // Search Type (All | Children | Parents)
      if (f.searchType === 'CHILDREN') {
        const age = getAge(m.dateOfBirth);
        const isChildRole =
          m.familyRole === 'CHILD' ||
          m.familyRole === 'SON' ||
          m.familyRole === 'DAUGHTER' ||
          m.familyRole === 'GRANDCHILD' ||
          m.membershipStatus === 'YOUTH_CHILD';
        if (!(isMemberUnder18(m) || (age !== null && age < 18) || isChildRole)) {
          return false;
        }
      } else if (f.searchType === 'PARENTS') {
        const famLower = (m.familyName || '').trim().toLowerCase();
        const isParentRole =
          m.familyRole === 'HEAD' ||
          m.familyRole === 'FATHER' ||
          m.familyRole === 'MOTHER' ||
          m.familyRole === 'GUARDIAN' ||
          m.familyRole === 'SPOUSE';
        const hasChildInHousehold = Boolean(
          famLower && childrenFamilyLookup.has(famLower) && !isMemberUnder18(m)
        );
        if (!isParentRole && !hasChildInHousehold) return false;
      }

      // Quick Segment (Celebrations & Milestones)
      if (f.quickSegment === 'BIRTHDAYS_MONTH' && !isMonthMatch(m.dateOfBirth))
        return false;
      if (
        f.quickSegment === 'ANNIVERSARIES_MONTH' &&
        !isMonthMatch(m.anniversaryDate)
      )
        return false;
      if (
        f.quickSegment === 'UPCOMING_30_DAYS' &&
        !isUpcomingWithinDays(m.dateOfBirth, 30) &&
        !isUpcomingWithinDays(m.anniversaryDate, 30)
      )
        return false;

      // Membership Status, Household, Family Role
      const effStatus = m.membershipStatus || 'ACTIVE';
      if (f.statusFilter !== 'ALL' && effStatus !== f.statusFilter) return false;
      if (
        f.familyFilter !== 'ALL' &&
        (m.familyName || '').trim() !== f.familyFilter
      )
        return false;
      if (f.roleFilter !== 'ALL' && (m.familyRole || '') !== f.roleFilter)
        return false;

      // Gender checkboxes
      if (f.genders.length > 0 && f.genders.length < 3) {
        const rawG = (m.gender || '').toUpperCase();
        const normalizedGender: 'MALE' | 'FEMALE' | 'UNKNOWN' =
          rawG === 'MALE' ? 'MALE' : rawG === 'FEMALE' ? 'FEMALE' : 'UNKNOWN';
        if (!f.genders.includes(normalizedGender)) return false;
      }

      if (f.maritalFilter !== 'ALL' && (m.maritalStatus || '') !== f.maritalFilter)
        return false;

      // Profile Photo
      if (f.photoFilter !== 'ALL') {
        const hasPhoto = Boolean(m.photoUrl && m.photoUrl.trim());
        if (f.photoFilter === 'HAS_PHOTO' && !hasPhoto) return false;
        if (f.photoFilter === 'NO_PHOTO' && hasPhoto) return false;
      }

      // Groups Filter
      if (f.groupsMode === 'NOT_IN_GROUPS') {
        if (groupMembershipLookup.allInAnyGroup.has(m.id)) return false;
      } else {
        if (f.groupsMode === 'IN_GROUPS' && !groupMembershipLookup.allInAnyGroup.has(m.id)) {
          return false;
        }
        if (f.selectedGroupId !== 'ALL') {
          const targetSet = groupMembershipLookup.byGroupId.get(f.selectedGroupId);
          if (!targetSet || !targetSet.has(m.id)) return false;
        }
      }

      // Join Date Range Filter
      if (f.joinDateStart || f.joinDateEnd) {
        const jd = (m.joinDate || '').slice(0, 10);
        if (!jd) return false;
        if (f.joinDateStart && jd < f.joinDateStart) return false;
        if (f.joinDateEnd && jd > f.joinDateEnd) return false;
      }

      // Baptism Filter + Baptism Date Range
      if (f.baptismFilter !== 'ALL') {
        const baptized = Boolean(m.isBaptized || m.baptismDate);
        if (f.baptismFilter === 'BAPTIZED' && !baptized) return false;
        if (f.baptismFilter === 'NOT_BAPTIZED' && baptized) return false;
      }
      if (f.baptismDateStart || f.baptismDateEnd) {
        const bd = (m.baptismDate || '').slice(0, 10);
        if (!bd) return false;
        if (f.baptismDateStart && bd < f.baptismDateStart) return false;
        if (f.baptismDateEnd && bd > f.baptismDateEnd) return false;
      }

      // Ministry Role & Volunteer Talents Filter
      if (f.ministryFilter !== 'ALL') {
        const target = f.ministryFilter.toLowerCase();
        const titles = resolveTitlesForMember(m).allTitles.map(t => t.toLowerCase());
        const talents = (m.talentTags || []).map(t => t.toLowerCase());
        if (!titles.includes(target) && !talents.includes(target)) return false;
      }

      // Birthdate Range OR Age Group / Min-Max Years
      if (f.birthDateFrom || f.birthDateTo) {
        const dob = (m.dateOfBirth || '').slice(0, 10);
        if (!dob || dob.startsWith('--')) return false;
        if (f.birthDateFrom && dob < f.birthDateFrom) return false;
        if (f.birthDateTo && dob > f.birthDateTo) return false;
      }
      if (f.ageGroupFilter !== 'ALL') {
        const age = getAge(m.dateOfBirth);
        if (age === null) return false;
        if (f.ageGroupFilter === 'KIDS' && age >= 13) return false;
        if (f.ageGroupFilter === 'YOUTH' && (age < 13 || age > 17)) return false;
        if (f.ageGroupFilter === 'ADULTS' && (age < 18 || age > 59)) return false;
        if (f.ageGroupFilter === 'SENIORS' && age < 60) return false;
      }
      if (!Number.isNaN(minAgeParsed) || !Number.isNaN(maxAgeParsed)) {
        const age = getAge(m.dateOfBirth);
        if (age === null) return false;
        if (!Number.isNaN(minAgeParsed) && age < minAgeParsed) return false;
        if (!Number.isNaN(maxAgeParsed) && age > maxAgeParsed) return false;
      }

      // Address Filters
      if (
        f.addressState.trim() &&
        (m.state || '').trim().toLowerCase() !== f.addressState.trim().toLowerCase()
      ) {
        return false;
      }
      if (
        f.addressCity.trim() &&
        (m.city || '').trim().toLowerCase() !== f.addressCity.trim().toLowerCase()
      ) {
        return false;
      }
      if (
        f.addressLine.trim() &&
        !(m.address || '').toLowerCase().includes(f.addressLine.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        f.addressPostal.trim() &&
        !(m.pincode || '').toLowerCase().includes(f.addressPostal.trim().toLowerCase())
      ) {
        return false;
      }

      // Missing Contact Info Filter
      if (f.missingContactFilter !== 'ALL') {
        const c = resolveMemberContact(m, members);
        const noPhone = !c.phone || !c.phone.trim();
        const noEmail = !c.email || !c.email.trim();
        if (f.missingContactFilter === 'NO_PHONE' && !noPhone) return false;
        if (f.missingContactFilter === 'NO_EMAIL' && !noEmail) return false;
        if (f.missingContactFilter === 'EITHER' && !noPhone && !noEmail) return false;
      }

      // Follow-Up Status Filter
      if (f.followUpFilter !== 'ALL') {
        const isFollowedUp = followUpLinkedMemberIds.has(m.id);
        if (f.followUpFilter === 'FOLLOWED_UP' && !isFollowedUp) return false;
        if (f.followUpFilter === 'NOT_FOLLOWED_UP' && isFollowedUp) return false;
      }

      // Giving Filter
      if (f.givingFilter === 'HAS_GIVING') {
        if ((memberContribMap.get(m.id)?.count || 0) === 0) return false;
      }

      // Custom Field Filters
      for (const [fid, fVal] of Object.entries(f.customFieldFilters)) {
        if (!fVal || fVal === 'ALL') continue;
        const fieldDef = effectiveCustomFields.find(cf => cf.id === fid);
        const raw = m.customFields?.[fid];
        if (fieldDef?.type === 'CHECKBOX') {
          const isYes = raw === true || raw === 'true' || raw === 'Yes';
          if (fVal === 'YES' && !isYes) return false;
          if (fVal === 'NO' && isYes) return false;
        } else {
          if (String(raw || '').trim() !== fVal) return false;
        }
      }

      return true;
    });
  }, [
    members,
    searchTerm,
    archiveMode,
    advancedFilters,
    childrenFamilyLookup,
    groupMembershipLookup,
    followUpLinkedMemberIds,
    memberContribMap,
    effectiveCustomFields,
  ]);

  // Quick counts for filter chips
  const quickCounts = useMemo(() => {
    const activePool = members.filter(m =>
      archiveMode === 'ARCHIVED' ? Boolean(m.isArchived) : !m.isArchived
    );
    let bdays = 0;
    let annivs = 0;
    let upcoming = 0;

    activePool.forEach(m => {
      if (isMonthMatch(m.dateOfBirth)) bdays++;
      if (isMonthMatch(m.anniversaryDate)) annivs++;
      if (
        isUpcomingWithinDays(m.dateOfBirth, 30) ||
        isUpcomingWithinDays(m.anniversaryDate, 30)
      )
        upcoming++;
    });

    return {
      all: activePool.length,
      bdays,
      annivs,
      upcoming,
    };
  }, [members, archiveMode]);

  // Household / Family Grouping View Data (ONLY created families, no ungrouped individuals)
  const householdGroups = useMemo<FamilyTableRowGroup[]>(() => {
    const map = new Map<
      string,
      {
        key: string;
        familyTitle: string;
        isNamedFamily: boolean;
        members: Member[];
        primaryPhone: string;
        primaryEmail: string;
        primaryAddress: string;
      }
    >();

    filteredMembers.forEach(m => {
      const fam = (m.familyName || '').trim();
      // Only include members who belong to a created family/household in the Families area
      if (!fam) return;

      const key = `fam_${fam.toLowerCase()}`;
      const familyTitle = fam;
      const memberFullAddress = formatMemberFullAddress(m);

      if (!map.has(key)) {
        map.set(key, {
          key,
          familyTitle,
          isNamedFamily: true,
          members: [],
          primaryPhone: m.mobile || '',
          primaryEmail: m.email || '',
          primaryAddress: memberFullAddress,
        });
      }

      const group = map.get(key)!;
      group.members.push(m);
      const isHeadPriority =
        m.familyRole === 'HEAD' ||
        m.familyRole === 'PRIMARY' ||
        m.familyRole === 'FATHER' ||
        m.familyRole === 'MOTHER';
      if (isHeadPriority && m.mobile) {
        group.primaryPhone = m.mobile;
      } else if (!group.primaryPhone && m.mobile) {
        group.primaryPhone = m.mobile;
      }
      if (isHeadPriority && m.email) {
        group.primaryEmail = m.email;
      } else if (!group.primaryEmail && m.email) {
        group.primaryEmail = m.email;
      }
      if (!group.primaryAddress && memberFullAddress) {
        group.primaryAddress = memberFullAddress;
      }
    });

    const roleOrder: Record<string, number> = {
      HEAD: 1,
      PRIMARY: 2,
      FATHER: 3,
      MOTHER: 4,
      SPOUSE: 5,
      GUARDIAN: 6,
      ADULT: 7,
      SON: 8,
      DAUGHTER: 9,
      CHILD: 10,
      SIBLING: 11,
      GRANDPARENT: 12,
      GRANDCHILD: 13,
      RELATIVE: 14,
    };

    return Array.from(map.values())
      .map(g => {
        const sorted = [...g.members].sort(
          (a, b) =>
            (roleOrder[a.familyRole || ''] || 99) -
            (roleOrder[b.familyRole || ''] || 99)
        );
        const headMember =
          sorted.find(
            m => m.familyRole === 'HEAD' || m.familyRole === 'PRIMARY'
          ) || sorted[0];
        const hasActiveMember = sorted.some(
          m => (m.membershipStatus || 'ACTIVE') !== 'INACTIVE'
        );
        return {
          ...g,
          members: sorted,
          headMember,
          householdStatus: (hasActiveMember ? 'ACTIVE' : 'INACTIVE') as MemberStatus,
        };
      })
      .sort((a, b) => a.familyTitle.localeCompare(b.familyTitle));
  }, [filteredMembers]);

  const handleFamilySortChange = (colId: string) => {
    setFamilySortConfig(prev => {
      if (!prev || prev.key !== colId) {
        return { key: colId, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { key: colId, direction: 'desc' };
      }
      return null;
    });
  };

  const sortedHouseholdGroups = useMemo(() => {
    if (!familySortConfig) return householdGroups;
    const dir = familySortConfig.direction === 'asc' ? 1 : -1;
    const key = familySortConfig.key;
    const getVal = (g: FamilyTableRowGroup): string => {
      switch (key) {
        case 'name':
          return g.familyTitle.toLowerCase();
        case 'head':
          return (g.headMember?.name || '').toLowerCase();
        case 'household':
          return g.headMember?.familyRole
            ? (
                FAMILY_ROLE_LABELS[g.headMember.familyRole] ||
                g.headMember.familyRole
              ).toLowerCase()
            : '';
        case 'status':
          return (g.householdStatus || 'ACTIVE').toLowerCase();
        case 'address':
          return (g.primaryAddress || '').toLowerCase();
        case 'phone':
          return (g.primaryPhone || '').toLowerCase();
        case 'email':
          return (g.primaryEmail || '').toLowerCase();
        default:
          return '';
      }
    };
    return [...householdGroups].sort((a, b) => {
      const va = getVal(a);
      const vb = getVal(b);
      if (va === '' && vb === '') return 0;
      if (va === '') return 1;
      if (vb === '') return -1;
      return va.localeCompare(vb) * dir;
    });
  }, [householdGroups, familySortConfig]);

  React.useEffect(() => {
    setFamilyCurrentPage(1);
  }, [
    searchTerm,
    archiveMode,
    advancedFilters,
    groupMode,
    familyPageSize,
    familySortConfig,
  ]);

  const totalFamilyPages = Math.max(
    1,
    Math.ceil(sortedHouseholdGroups.length / familyPageSize)
  );
  const safeFamilyPage = Math.min(familyCurrentPage, totalFamilyPages);
  const paginatedHouseholdGroups = useMemo(() => {
    const startIdx = (safeFamilyPage - 1) * familyPageSize;
    return sortedHouseholdGroups.slice(startIdx, startIdx + familyPageSize);
  }, [sortedHouseholdGroups, safeFamilyPage, familyPageSize]);

  const handleTableSortChange = (colId: string) => {
    setSortConfig(prev => {
      if (!prev || prev.key !== colId) {
        return { key: colId, direction: 'asc' };
      }
      if (prev.direction === 'asc') {
        return { key: colId, direction: 'desc' };
      }
      return null;
    });
  };

  const sortedMembers = useMemo(() => {
    if (!sortConfig) return filteredMembers;
    const dir = sortConfig.direction === 'asc' ? 1 : -1;
    const key = sortConfig.key;
    const getSortVal = (m: Member): string | number => {
      switch (key) {
        case 'name':
          return m.name.toLowerCase();
        case 'ministryTitle':
          return resolveTitlesForMember(m).primaryTitle.toLowerCase();
        case 'family':
          return (m.familyName || '').toLowerCase();
        case 'role':
          return m.familyRole
            ? (FAMILY_ROLE_LABELS[m.familyRole] || m.familyRole).toLowerCase()
            : '';
        case 'status':
          return (m.membershipStatus || 'ACTIVE').toLowerCase();
        case 'mobile':
          return resolveMemberContact(m, members).phone.toLowerCase();
        case 'email':
          return resolveMemberContact(m, members).email.toLowerCase();
        case 'birthday': {
          const parsed = parseMonthDayParts(m.dateOfBirth);
          return parsed
            ? `${String(parsed.month).padStart(2, '0')}-${String(
                parsed.day
              ).padStart(2, '0')}`
            : '';
        }
        case 'joinDate':
          return m.joinDate || '';
        case 'envelope': {
          const num = Number(m.envelopeNumber);
          return m.envelopeNumber && !Number.isNaN(num)
            ? num
            : (m.envelopeNumber || '').toLowerCase();
        }
        default: {
          if (key.startsWith('custom_')) {
            const fId = key.replace(/^custom_/, '');
            const cField = effectiveCustomFields.find(f => f.id === fId);
            if (!cField) return '';
            return String(
              formatCustomFieldValue(cField, m.customFields?.[fId]) || ''
            ).toLowerCase();
          }
          return '';
        }
      }
    };

    return [...filteredMembers].sort((a, b) => {
      const va = getSortVal(a);
      const vb = getSortVal(b);
      if (va === '' && vb === '') return 0;
      if (va === '') return 1;
      if (vb === '') return -1;
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * dir;
      }
      return String(va).localeCompare(String(vb)) * dir;
    });
  }, [filteredMembers, sortConfig, members, effectiveCustomFields]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    archiveMode,
    advancedFilters,
    groupMode,
    tablePageSize,
    sortConfig,
  ]);

  const totalPages = Math.max(1, Math.ceil(sortedMembers.length / tablePageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedMembers = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * tablePageSize;
    return sortedMembers.slice(startIdx, startIdx + tablePageSize);
  }, [sortedMembers, safeCurrentPage, tablePageSize]);

  const bulk = useBulkSelection(sortedMembers, m => m.id);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);

  useEffect(() => {
    if (bulk.selectedCount === 0) {
      setMobileSelectionActive(false);
    }
  }, [bulk.selectedCount]);

  useEffect(() => {
    setMobileSelectionActive(false);
  }, [groupMode, archiveMode]);

  const handleToggleArchiveMember = (member: Member) => {
    const nextArchived = !member.isArchived;
    onUpdateMember({
      ...member,
      isArchived: nextArchived,
      archivedAt: nextArchived ? new Date().toISOString() : undefined,
    });
    if (selectedMember?.id === member.id) {
      setSelectedMemberId(null);
    }
  };

  const resetFormFields = () => {
    setFirstName('');
    setMiddleName('');
    setLastName('');
    setPhotoUrl('');
    setMobile(`${getGlobalPhoneCountryCode()} `);
    setEmail('');
    setFamilyName('');
    setFamilyRole('');
    setMembershipStatus('ACTIVE');
    setEnvelopeNumber('');
    setGender('');
    setPrimaryContactMemberId('');
    setPrimaryContactRelationship('');
    setMaritalStatus('');
    setDateOfBirth('');
    setDobYearUnknown(false);
    setAnniversaryDate('');
    setIsBaptized(false);
    setWaterBaptismChoice('');
    setBaptismDate('');
    setJoinDate('');
    setQualification('');
    setOccupation('');
    setChurchTitle('');
    setChurchTitlesDraft([]);
    setCustomTitleTagInput('');
    setAddress('');
    setCity('');
    setState('');
    setPincode('');
    setNotes('');
    setTalentTagsDraft([]);
    setCustomTalentInput('');
    setIsOtherTalentOpen(false);
    setBlockoutDatesDraft([]);
    setNewBlockoutDateInput('');
    setMemberGroupAssignmentsDraft([]);
    setDraftGroupToAddId('');
    setDraftGroupToAddRole('MEMBER');
    setCustomFieldValues({});
    setFormErrors({});
    setIsPhotoMenuOpen(false);
    setActiveFormTab('identity');
  };

  const openAddModal = (prefillFamily?: {
    familyName?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    role?: FamilyRole;
  }) => {
    setIsEditing(false);
    setEditingId(null);
    setSavedNotice(null);
    resetFormFields();
    if (prefillFamily) {
      if (prefillFamily.familyName) setFamilyName(prefillFamily.familyName);
      if (prefillFamily.address) setAddress(prefillFamily.address);
      if (prefillFamily.city) setCity(prefillFamily.city);
      if (prefillFamily.state) setState(prefillFamily.state);
      if (prefillFamily.pincode) setPincode(prefillFamily.pincode);
      if (prefillFamily.role) setFamilyRole(prefillFamily.role);
    }
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (restProps.autoOpenAddMemberFromSundaySchool) {
      setInternalGroupMode('INDIVIDUALS');
      openAddModal({ role: 'CHILD' });
    }
  }, [restProps.autoOpenAddMemberFromSundaySchool]);

  useEffect(() => {
    const handleOpenAddMember = () => {
      setInternalGroupMode('INDIVIDUALS');
      openAddModal();
    };
    window.addEventListener('cfb:open-add-member', handleOpenAddMember);
    return () => {
      window.removeEventListener('cfb:open-add-member', handleOpenAddMember);
    };
  }, []);

  const populateFormFromMember = (member: Member) => {
    if (member.firstName || member.lastName) {
      setFirstName(member.firstName || '');
      setMiddleName(member.middleName || '');
      setLastName(member.lastName || '');
    } else {
      const parts = (member.name || '').trim().split(/\s+/).filter(Boolean);
      if (parts.length === 0) {
        setFirstName('');
        setMiddleName('');
        setLastName('');
      } else if (parts.length === 1) {
        setFirstName(parts[0]);
        setMiddleName('');
        setLastName('');
      } else if (parts.length === 2) {
        setFirstName(parts[0]);
        setMiddleName('');
        setLastName(parts[1]);
      } else {
        setFirstName(parts[0]);
        setMiddleName(parts.slice(1, -1).join(' '));
        setLastName(parts[parts.length - 1]);
      }
    }
    setPhotoUrl(member.photoUrl || '');
    setMobile(member.mobile || '');
    setEmail(member.email || '');
    setFamilyName(member.familyName || '');
    setFamilyRole(member.familyRole || '');
    setPrimaryContactMemberId(member.primaryContactMemberId || '');
    setPrimaryContactRelationship(member.primaryContactRelationship || '');
    setMembershipStatus(member.membershipStatus || 'ACTIVE');
    setEnvelopeNumber(member.envelopeNumber || '');
    setGender(
      member.gender === 'MALE' || member.gender === 'FEMALE'
        ? member.gender
        : ''
    );
    setMaritalStatus(member.maritalStatus || '');
    setDateOfBirth(member.dateOfBirth || '');
    setDobYearUnknown(isYearUnknownIso(member.dateOfBirth));
    setAnniversaryDate(member.anniversaryDate || '');
    const baptized = Boolean(member.isBaptized || member.baptismDate);
    setIsBaptized(baptized);
    setWaterBaptismChoice(baptized ? 'YES' : 'NO');
    setBaptismDate(member.baptismDate || '');
    setJoinDate(member.joinDate || '');
    setQualification(member.qualification || '');
    setOccupation(member.occupation || '');
    setChurchTitle(member.churchTitle || '');
    setChurchTitlesDraft(Array.isArray(member.churchTitles) ? member.churchTitles : []);
    setCustomTitleTagInput('');
    setAddress(member.address || '');
    setCity(member.city || '');
    setState(member.state || '');
    setPincode(member.pincode || '');
    setNotes(member.notes || '');
    const loadedTalents = Array.isArray(member.talentTags) ? member.talentTags : [];
    setTalentTagsDraft(loadedTalents);
    setCustomTalentInput('');
    const standardSet = new Set([
      'Keys',
      'Drummer',
      'Guitar',
      'Bass',
      'Singer / Choir',
      'Audio Engineer',
      'Projection / Lyrics',
      'Welcome Team / Greeter',
      'Usher',
      'Hospitality',
      'Sunday School Teacher',
      'General Volunteer',
    ]);
    setIsOtherTalentOpen(loadedTalents.some(t => !standardSet.has(t)));
    setBlockoutDatesDraft(Array.isArray(member.blockoutDates) ? member.blockoutDates : []);
    setNewBlockoutDateInput('');
    setMemberGroupAssignmentsDraft(
      effectiveGroups
        .filter(
          g =>
            !g.isArchived &&
            ((g.memberIds || []).includes(member.id) || g.leaderId === member.id)
        )
        .map(g => ({
          groupId: g.id,
          role: g.leaderId === member.id ? 'LEADER' : 'MEMBER',
        }))
    );
    setDraftGroupToAddId('');
    setDraftGroupToAddRole('MEMBER');
    setCustomFieldValues(member.customFields ? { ...member.customFields } : {});
  };

  const openEditModal = (member: Member, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsEditing(true);
    setEditingId(member.id);
    setSavedNotice(null);
    setFormErrors({});
    setActiveFormTab('identity');
    populateFormFromMember(member);
    setIsModalOpen(true);
  };

  const confirmDelete = () => {
    if (deleteId) {
      onDeleteMember(deleteId);
      if (selectedMember && selectedMember.id === deleteId) {
        setSelectedMemberId(null);
      }
      setDeleteId(null);
    }
  };

  const validateMemberForm = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!firstName.trim()) {
      nextErrors.firstName = 'Please enter the member’s first name';
    }
    if (!lastName.trim()) {
      nextErrors.lastName = 'Please enter the member’s last name';
    }
    if (!gender) {
      nextErrors.gender = 'Please select gender';
    }
    if (!dateOfBirth.trim() || !parseMonthDayParts(dateOfBirth)) {
      nextErrors.dateOfBirth = 'Please enter a valid date of birth (or toggle Year unknown)';
    }
    const rawDigits = mobile.replace(/\D/g, '');
    const dialDigits = getGlobalPhoneCountryCode().replace(/\D/g, '');
    const localDigits =
      dialDigits && rawDigits.startsWith(dialDigits)
        ? rawDigits.slice(dialDigits.length)
        : rawDigits;
    if (localDigits.length < 6) {
      nextErrors.mobile = 'Please enter a valid mobile number';
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address';
    }
    if (!address.trim()) {
      nextErrors.address = 'Please enter the street address';
    }
    if (!city.trim()) {
      nextErrors.city = 'Please enter the city';
    }
    if (!state.trim()) {
      nextErrors.state = 'Please enter the state';
    }
    if (!pincode.trim()) {
      nextErrors.pincode = 'Please enter the postal code';
    }
    if ((familyRole === 'HEAD' || familyRole === 'PRIMARY') && !familyName.trim()) {
      nextErrors.familyName = 'Please select or enter a household name for the Primary Head';
    }
    if (!maritalStatus) {
      nextErrors.maritalStatus = 'Please select marital status';
    }
    if (!waterBaptismChoice) {
      nextErrors.waterBaptism = 'Please choose Yes or No for Water Baptism';
    }
    setFormErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (
        nextErrors.firstName ||
        nextErrors.lastName ||
        nextErrors.gender ||
        nextErrors.dateOfBirth ||
        nextErrors.mobile ||
        nextErrors.email ||
        nextErrors.address ||
        nextErrors.city ||
        nextErrors.state ||
        nextErrors.pincode
      ) {
        setActiveFormTab('identity');
      } else if (nextErrors.familyName) {
        setActiveFormTab('family');
      } else if (nextErrors.maritalStatus || nextErrors.waterBaptism) {
        setActiveFormTab('membership');
      }
      window.setTimeout(() => {
        if (nextErrors.firstName) {
          firstNameInputRef.current?.focus();
        } else if (nextErrors.lastName) {
          document.getElementById('member-last-name')?.focus();
        } else if (nextErrors.address) {
          document.getElementById('member-address')?.focus();
        } else if (nextErrors.city) {
          document.getElementById('member-city')?.focus();
        } else if (nextErrors.state) {
          document.getElementById('member-state')?.focus();
        } else if (nextErrors.pincode) {
          document.getElementById('member-pincode')?.focus();
        }
      }, 40);
      return false;
    }
    return true;
  };

  const saveMemberRecord = (keepOpenForAnother: boolean) => {
    if (!validateMemberForm()) return;
    setIsSavingMember(true);
    window.setTimeout(() => {
      setIsSavingMember(false);
      setPendingSaveKeepOpen(keepOpenForAnother);
    }, 120);
  };

  const executeSaveMemberRecord = async (keepOpenForAnother: boolean) => {
    const fName = firstName.trim();
    const mName = middleName.trim();
    const lName = lastName.trim();
    if (!fName || !lName) {
      firstNameInputRef.current?.focus();
      return;
    }

    const composedName = [fName, mName, lName].filter(Boolean).join(' ');
    const cleanFamilyName = familyName.trim();
    const resolvedBaptized =
      waterBaptismChoice === 'YES' ||
      (waterBaptismChoice === '' && isBaptized);

    const payload: Omit<Member, 'id'> = {
      name: composedName,
      firstName: fName,
      middleName: mName || undefined,
      lastName: lName,
      photoUrl: photoUrl.trim() || undefined,
      mobile: mobile.trim(),
      email: email.trim() || undefined,
      familyName: cleanFamilyName || undefined,
      familyRole: cleanFamilyName && familyRole ? familyRole : undefined,
      primaryContactMemberId: primaryContactMemberId || undefined,
      primaryContactRelationship: primaryContactRelationship || undefined,
      membershipStatus: membershipStatus || 'ACTIVE',
      envelopeNumber: envelopeNumber.trim() || undefined,
      gender: gender || undefined,
      maritalStatus: maritalStatus || undefined,
      dateOfBirth: dateOfBirth || undefined,
      anniversaryDate:
        maritalStatus === 'MARRIED' && anniversaryDate
          ? anniversaryDate
          : undefined,
      isBaptized: resolvedBaptized,
      baptismDate: resolvedBaptized && baptismDate ? baptismDate : undefined,
      joinDate: joinDate || undefined,
      qualification: qualification.trim() || undefined,
      occupation: occupation.trim() || undefined,
      churchTitle: churchTitle.trim() || undefined,
      churchTitles:
        churchTitlesDraft.length > 0
          ? Array.from(new Set(churchTitlesDraft.map(t => t.trim()).filter(Boolean)))
          : undefined,
      address: address.trim() || undefined,
      city: city.trim() || undefined,
      state: state.trim() || undefined,
      pincode: pincode.trim() || undefined,
      notes: notes.trim() || undefined,
      talentTags: talentTagsDraft.length > 0 ? talentTagsDraft : undefined,
      blockoutDates: blockoutDatesDraft.length > 0 ? blockoutDatesDraft : undefined,
      customFields: Object.keys(customFieldValues).length > 0 ? customFieldValues : undefined,
    };

    const actor = restProps.currentUserName || 'Administrator';
    const nowIso = new Date().toISOString();
    let targetMemberId = editingId || '';

    if (isEditing && editingId) {
      const existing = members.find(m => m.id === editingId);
      onUpdateMember({
        ...(existing || {}),
        ...payload,
        id: editingId,
        createdAt: existing?.createdAt || nowIso,
        createdBy: existing?.createdBy || actor,
        updatedAt: nowIso,
        updatedBy: actor,
      });
    } else {
      const created = await onAddMember({
        ...payload,
        createdAt: nowIso,
        createdBy: actor,
        updatedAt: nowIso,
        updatedBy: actor,
      });
      if (created?.id) {
        targetMemberId = created.id;
      }
    }

    if (targetMemberId && effectiveGroups.length > 0) {
      const assignmentMap = new Map(
        memberGroupAssignmentsDraft.map(a => [a.groupId, a.role])
      );
      let didGroupsChange = false;
      const nextGroups = effectiveGroups.map(g => {
        const assignedRole = assignmentMap.get(g.id);
        const existingIds = g.memberIds || [];
        const wasMember = existingIds.includes(targetMemberId);
        const wasLeader = g.leaderId === targetMemberId;

        if (assignedRole) {
          const nextIds = wasMember
            ? existingIds
            : [...existingIds, targetMemberId];
          const nextLeaderId =
            assignedRole === 'LEADER'
              ? targetMemberId
              : wasLeader
              ? undefined
              : g.leaderId;
          const nextLeaderName =
            assignedRole === 'LEADER'
              ? composedName
              : wasLeader
              ? undefined
              : g.leaderName;
          if (!wasMember || nextLeaderId !== g.leaderId) {
            didGroupsChange = true;
            return {
              ...g,
              memberIds: nextIds,
              leaderId: nextLeaderId,
              leaderName: nextLeaderName,
            };
          }
        } else if (isEditing && (wasMember || wasLeader)) {
          didGroupsChange = true;
          return {
            ...g,
            memberIds: existingIds.filter(id => id !== targetMemberId),
            leaderId: wasLeader ? undefined : g.leaderId,
            leaderName: wasLeader ? undefined : g.leaderName,
          };
        }
        return g;
      });
      if (didGroupsChange) {
        handleSaveGroups(nextGroups);
      }
    }

    if (keepOpenForAnother) {
      setIsEditing(false);
      setEditingId(null);
      resetFormFields();
      setSavedNotice(`Saved "${composedName}" — Ready to add another member`);
      formBodyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(() => {
        firstNameInputRef.current?.focus();
      }, 60);
    } else {
      resetFormFields();
      setSavedNotice(null);
      setIsModalOpen(false);
      setEditingId(null);
      if (restProps.autoOpenAddMemberFromSundaySchool && restProps.onCompleteAddMemberFromSundaySchool) {
        restProps.onCompleteAddMemberFromSundaySchool();
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMemberRecord(!isEditing);
  };

  const openMemberProfile = (
    member: Member,
    initialTab: ProfileTab = 'OVERVIEW',
    initialGivingView: 'HISTORY' | 'STATEMENT' = 'HISTORY'
  ) => {
    setSelectedMemberId(member.id);
    setProfileTab(initialTab);
    setIsStatementWindowOpen(initialGivingView === 'STATEMENT');
  };

  // Selected member transactions & family members
  const memberTransactions = useMemo(() => {
    if (!selectedMember) return [];
    return transactions
      .filter(t => {
        if (
          t.memberId !== selectedMember.id ||
          t.type !== TransactionType.INCOME ||
          t.isArchived
        ) {
          return false;
        }
        if (givingFilterStart && t.date < givingFilterStart) return false;
        if (givingFilterEnd && t.date > givingFilterEnd) return false;
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, selectedMember, givingFilterStart, givingFilterEnd]);

  const statementFilteredTransactions = useMemo(() => {
    return memberTransactions.filter(
      t => t.date >= statementStartDate && t.date <= statementEndDate
    );
  }, [memberTransactions, statementStartDate, statementEndDate]);

  const statementTotals = useMemo(() => {
    let total = 0;
    let taxDeductible = 0;
    let nonDeductible = 0;
    statementFilteredTransactions.forEach(t => {
      total += t.amount;
      const f = findFundForCategory(t.category, funds, t.fundId);
      const isDed = f ? f.isTaxDeductible !== false : true;
      if (isDed) taxDeductible += t.amount;
      else nonDeductible += t.amount;
    });
    return { total, taxDeductible, nonDeductible };
  }, [statementFilteredTransactions, funds]);

  const linkedFamilyMembers = useMemo(() => {
    if (!selectedMember?.familyName?.trim()) return [];
    const targetFam = selectedMember.familyName.trim().toLowerCase();
    return members.filter(
      m =>
        !m.isArchived &&
        (m.familyName || '').trim().toLowerCase() === targetFam
    );
  }, [members, selectedMember]);

  const handlePrintMemberStatement = () => {
    const printEl = statementPrintRef.current;
    if (!printEl || !selectedMember) return;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const styles = Array.from(
      document.querySelectorAll('style, link[rel="stylesheet"]')
    )
      .map(el => el.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${churchName} - Contribution Statement (${selectedMember.name})</title>
          ${styles}
          <style>
            body {
              background: white !important;
              color: #0f172a !important;
              padding: 20px !important;
              font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            .print\\:hidden { display: none !important; }
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          </style>
        </head>
        <body>
          ${printEl.outerHTML}
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.focus();
                window.print();
                setTimeout(function() {
                  window.frameElement.remove();
                }, 1000);
              }, 350);
            };
          </script>
        </body>
      </html>
    `);
    doc.close();
  };

  if (restProps.standaloneEmailBuilderMode) {
    const returnMem = returnFromSubToolToMember
      ? members.find(m => m.id === returnFromSubToolToMember.memberId)
      : null;
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        <CommunicationHub
          members={members}
          groups={effectiveGroups}
          teams={effectiveTeams}
          sundaySchoolClasses={restProps.sundaySchoolClasses}
          events={restProps.churchEvents}
          newcomerFollowUps={effectiveNewcomerFollowUps}
          churchName={churchName}
          replyToEmail={replyToEmail}
          messageTemplates={effectiveMessageTemplates}
          onSaveMessageTemplates={handleSaveTemplates}
          communicationLogs={restProps.communicationLogs}
          onSaveCommunicationLogs={restProps.onSaveCommunicationLogs}
          initialDraft={bulkCommDraft || restProps.initialCommDraft}
          onClearInitialDraft={() => {
            setBulkCommDraft(null);
            restProps.onClearInitialCommDraft?.();
          }}
          chatConversations={restProps.chatConversations}
          onSaveChatConversations={restProps.onSaveChatConversations}
          tasks={restProps.churchTasks}
          onSaveTasks={restProps.onSaveChurchTasks}
          appointments={restProps.churchAppointments}
          onSaveAppointments={restProps.onSaveChurchAppointments}
          forms={restProps.churchForms}
          prayerRequests={restProps.prayerRequests}
          onSavePrayerRequests={restProps.onSavePrayerRequests}
          currentUserName={restProps.currentUserName}
          onReturnToSundaySchool={restProps.onReturnToSundaySchool}
          returnToMemberName={returnMem?.name || null}
          initialDirectMemberId={initialDirectChatMemberId}
          onClearInitialDirectMemberId={() => setInitialDirectChatMemberId(null)}
          standaloneEmailBuilderMode={true}
        />
      </div>
    );
  }

  if (groupMode === 'GROUPS') {
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        <GroupsManager
          groups={effectiveGroups}
          members={members}
          churchName={churchName}
          onSaveGroups={handleSaveGroups}
          customCategories={customGroupCategories}
          deletedDefaultCategories={deletedDefaultGroupCategories}
          onSaveCategories={onSaveGroupCategories}
          messageTemplates={effectiveMessageTemplates}
          onSaveMessageTemplates={handleSaveTemplates}
          chatConversations={restProps.chatConversations}
          onSaveChatConversations={restProps.onSaveChatConversations}
          tasks={restProps.churchTasks}
          onSaveTasks={restProps.onSaveChurchTasks}
          appointments={restProps.churchAppointments}
          onSaveAppointments={restProps.onSaveChurchAppointments}
          forms={restProps.churchForms}
          prayerRequests={restProps.prayerRequests}
          onSavePrayerRequests={restProps.onSavePrayerRequests}
          currentUserName={restProps.currentUserName}
        />
      </div>
    );
  }

  if (groupMode === 'TEAMS') {
    const returnMem = returnFromSubToolToMember
      ? members.find(m => m.id === returnFromSubToolToMember.memberId)
      : null;
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        <TeamsManager
          teams={effectiveTeams}
          members={members}
          churchName={churchName}
          onSaveTeams={handleSaveTeams}
          customCategories={customTeamCategories}
          deletedDefaultCategories={deletedDefaultTeamCategories}
          onSaveCategories={onSaveTeamCategories}
          messageTemplates={effectiveMessageTemplates}
          onSaveMessageTemplates={handleSaveTemplates}
          chatConversations={restProps.chatConversations}
          onSaveChatConversations={restProps.onSaveChatConversations}
          tasks={restProps.churchTasks}
          onSaveTasks={restProps.onSaveChurchTasks}
          appointments={restProps.churchAppointments}
          onSaveAppointments={restProps.onSaveChurchAppointments}
          forms={restProps.churchForms}
          prayerRequests={restProps.prayerRequests}
          onSavePrayerRequests={restProps.onSavePrayerRequests}
          currentUserName={restProps.currentUserName}
          returnToMemberName={returnMem?.name || null}
          onReturnToMemberProfile={
            returnFromSubToolToMember
              ? () => {
                  const target = returnFromSubToolToMember;
                  setReturnFromSubToolToMember(null);
                  setGroupMode('INDIVIDUALS');
                  onChangeGroupTab?.('INDIVIDUALS');
                  setSelectedMemberId(target.memberId);
                  setProfileTab(target.tab);
                }
              : undefined
          }
        />
      </div>
    );
  }

  if (groupMode === 'FOLLOW_UPS' || groupMode === 'CONNECTION_CARD') {
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        <FollowUpManager
          mode={groupMode}
          onModeChange={nextMode => setGroupMode(nextMode)}
          members={members}
          churchName={churchName}
          followUpStages={effectiveFollowUpStages}
          newcomerFollowUps={effectiveNewcomerFollowUps}
          onSaveFollowUpStages={handleSaveFollowUpStages}
          onSaveNewcomerFollowUps={handleSaveNewcomerFollowUps}
          onAddMember={onAddMember}
          messageTemplates={effectiveMessageTemplates}
          onSaveMessageTemplates={handleSaveTemplates}
          connectionCardConfig={connectionCardConfig}
          onSaveConnectionCardConfig={onSaveConnectionCardConfig}
          globalCallReminder={restProps.globalCallReminder}
          onSaveGlobalCallReminder={restProps.onSaveGlobalCallReminder}
        />
      </div>
    );
  }

  if (groupMode === 'PRAYER_REQUESTS') {
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        <PrayerRequestsManager
          prayerRequests={restProps.prayerRequests}
          onSavePrayerRequests={restProps.onSavePrayerRequests}
          newcomerFollowUps={effectiveNewcomerFollowUps}
          onSaveNewcomerFollowUps={handleSaveNewcomerFollowUps}
          members={members}
          groups={effectiveGroups}
        />
      </div>
    );
  }

  if (groupMode === 'APPOINTMENTS') {
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        <AppointmentsManager
          appointments={restProps.churchAppointments}
          appointmentTypes={restProps.churchAppointmentTypes}
          onSaveAppointments={restProps.onSaveChurchAppointments}
          onSaveAppointmentTypes={restProps.onSaveChurchAppointmentTypes}
          members={members}
          churchName={churchName}
        />
      </div>
    );
  }

  if (groupMode === 'COMMUNICATION' || restProps.standaloneEmailBuilderMode) {
    const returnMem = returnFromSubToolToMember
      ? members.find(m => m.id === returnFromSubToolToMember.memberId)
      : null;
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        <CommunicationHub
          members={members}
          groups={effectiveGroups}
          teams={effectiveTeams}
          sundaySchoolClasses={restProps.sundaySchoolClasses}
          events={restProps.churchEvents}
          newcomerFollowUps={effectiveNewcomerFollowUps}
          churchName={churchName}
          replyToEmail={replyToEmail}
          messageTemplates={effectiveMessageTemplates}
          onSaveMessageTemplates={handleSaveTemplates}
          communicationLogs={restProps.communicationLogs}
          onSaveCommunicationLogs={restProps.onSaveCommunicationLogs}
          initialDraft={bulkCommDraft || restProps.initialCommDraft}
          onClearInitialDraft={() => {
            setBulkCommDraft(null);
            restProps.onClearInitialCommDraft?.();
          }}
          chatConversations={restProps.chatConversations}
          onSaveChatConversations={restProps.onSaveChatConversations}
          tasks={restProps.churchTasks}
          onSaveTasks={restProps.onSaveChurchTasks}
          appointments={restProps.churchAppointments}
          onSaveAppointments={restProps.onSaveChurchAppointments}
          forms={restProps.churchForms}
          prayerRequests={restProps.prayerRequests}
          onSavePrayerRequests={restProps.onSavePrayerRequests}
          currentUserName={restProps.currentUserName}
          onReturnToSundaySchool={restProps.onReturnToSundaySchool}
          returnToMemberName={returnMem?.name || null}
          initialDirectMemberId={initialDirectChatMemberId}
          onClearInitialDirectMemberId={() => setInitialDirectChatMemberId(null)}
          standaloneEmailBuilderMode={restProps.standaloneEmailBuilderMode}
          returnToMembersBulkCount={
            returnToBulkMembersSelection ? bulk.selectedCount : 0
          }
          onReturnToMembersBulkSelection={
            returnToBulkMembersSelection
              ? () => {
                  setReturnToBulkMembersSelection(false);
                  setBulkCommDraft(null);
                  setGroupMode('INDIVIDUALS');
                  onChangeGroupTab?.('INDIVIDUALS');
                }
              : undefined
          }
          onReturnToMemberProfile={
            returnFromSubToolToMember
              ? () => {
                  const target = returnFromSubToolToMember;
                  setReturnFromSubToolToMember(null);
                  setGroupMode('INDIVIDUALS');
                  onChangeGroupTab?.('INDIVIDUALS');
                  setSelectedMemberId(target.memberId);
                  setProfileTab(target.tab);
                }
              : undefined
          }
        />
      </div>
    );
  }

  if (groupMode === 'CUSTOM_FIELDS') {
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        <CustomProfileFieldsManager
          fields={effectiveCustomFields}
          onSaveFields={handleSaveCustomFields}
        />
      </div>
    );
  }

  if (groupMode === 'DASHBOARD') {
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        <MembersDashboard
          members={members}
          transactions={transactions}
          customProfileFields={effectiveCustomFields}
          currencySymbol={currencySymbol}
          onNavigateTab={tab => setGroupMode(tab)}
          onSelectMember={m => {
            setGroupMode('INDIVIDUALS');
            openMemberProfile(m, 'OVERVIEW');
          }}
          onQuickAddMember={() => {
            setGroupMode('INDIVIDUALS');
            openAddModal();
          }}
        />
      </div>
    );
  }

  if (isDuplicatesModalOpen) {
    return (
      <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
        {/* Top Bar with Back Button + Undo Merge Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ClassicCoreButton
              variant="secondary"
              size="md"
              iconLeft={<ArrowLeft className="w-4 h-4" />}
              onClick={() => {
                setIsDuplicatesModalOpen(false);
                setPendingMergeConfirm(null);
              }}
            >
              Back to Members
            </ClassicCoreButton>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-velaza-900 dark:text-white truncate flex items-center gap-2">
                <span>Duplicate Members Checker</span>
                <ClassicEndSlotBadge
                  value={duplicateMemberGroups.length}
                  tone={duplicateMemberGroups.length > 0 ? 'amber' : 'emerald'}
                />
              </h2>
            </div>
          </div>

          {duplicateMergeUndoStack.length > 0 && (
            <ClassicCoreButton
              variant="secondary"
              size="md"
              iconLeft={<RotateCcw className="w-4 h-4" />}
              badge={duplicateMergeUndoStack.length}
              badgeTone="amber"
              onClick={handleUndoDuplicateMerge}
              className="ml-auto"
            >
              Undo Merge
            </ClassicCoreButton>
          )}
        </div>

        {(savedNotice || duplicateMergeUndoStack.length > 0) && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">
                {savedNotice ||
                  `Merged "${duplicateMergeUndoStack[0].primaryBefore.name}". You can undo this action anytime.`}
              </span>
            </div>
            {duplicateMergeUndoStack.length > 0 && (
              <ClassicCoreButton
                variant="secondary"
                size="sm"
                iconLeft={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={handleUndoDuplicateMerge}
              >
                Undo
              </ClassicCoreButton>
            )}
          </div>
        )}

        {duplicateMemberGroups.length === 0 ? (
          <div
            
            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card border rounded-2xl py-14 px-6 text-center space-y-2.5"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" />
            </div>
            <p className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white">
              No Duplicate Profiles Found
            </p>
            <p className="text-xs text-velaza-500 dark:text-neutral-400 max-w-md mx-auto">
              All active members have unique names, phone numbers, and email addresses.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {duplicateMemberGroups.map(group => {
              const selectedPrimaryId =
                selectedPrimaryByGroup[group.key] &&
                group.items.some(m => m.id === selectedPrimaryByGroup[group.key])
                  ? selectedPrimaryByGroup[group.key]
                  : group.items[0].id;
              const primaryMember =
                group.items.find(m => m.id === selectedPrimaryId) ||
                group.items[0];
              const duplicateMembers = group.items.filter(
                m => m.id !== primaryMember.id
              );

              return (
                <div
                  key={group.key}
                  
                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card p-4 sm:p-5 rounded-2xl border space-y-3.5"
                >
                  <div
                    
                    className="border-velaza-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b"
                  >
                    <div className="space-y-1">
                      <ClassicColorBadge tone="yellow">
                        {group.reason} ({group.items.length} profiles)
                      </ClassicColorBadge>
                      <p className="text-xs text-velaza-500 dark:text-neutral-400">
                        Select which profile to <strong className="text-velaza-900 dark:text-white">Keep as Member (In)</strong>. The other profile(s) will be marked <strong className="text-velaza-900 dark:text-white">Move Out</strong>.
                      </p>
                    </div>
                    <ClassicCoreButton
                      variant="primary"
                      size="md"
                      iconLeft={<Check className="w-3.5 h-3.5" />}
                      onClick={() =>
                        setPendingMergeConfirm({
                          groupKey: group.key,
                          reason: group.reason,
                          primary: primaryMember,
                          duplicates: duplicateMembers,
                        })
                      }
                    >
                      Merge &amp; Keep &ldquo;{primaryMember.name}&rdquo;
                    </ClassicCoreButton>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {group.items.map(m => {
                      const isPrimary = m.id === primaryMember.id;
                      return (
                        <div
                          key={m.id}
                          onClick={() =>
                            setSelectedPrimaryByGroup(prev => ({
                              ...prev,
                              [group.key]: m.id,
                            }))
                          }
                          style={
                            isPrimary
                              ? undefined
                              : undefined
                          }
                          className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                            isPrimary
                              ? 'bg-emerald-500/8 dark:bg-emerald-950/30 border-emerald-500/60 ring-1 ring-emerald-500/25'
                              : 'bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                                  {m.name}
                                </p>
                                {isPrimary ? (
                                  <ClassicStatusBadge
                                    label="Keep as Member"
                                    tone="active"
                                  />
                                ) : (
                                  <ClassicStatusBadge
                                    label="Duplicate"
                                    tone="pending"
                                  />
                                )}
                              </div>
                              <p className="text-xs font-mono tabular-nums text-velaza-700 dark:text-neutral-300 truncate">
                                {m.mobile || 'No phone'} · {m.email || 'No email'}
                              </p>
                              {m.familyName && (
                                <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                                  Household: {m.familyName}
                                </p>
                              )}
                            </div>

                            <ClassicToggleButton
                              size="sm"
                              tone="accent"
                              pressed={isPrimary}
                              icon={isPrimary ? <Check className="w-3.5 h-3.5" /> : undefined}
                              label={isPrimary ? 'Selected' : 'Keep This'}
                              onClick={e => e.stopPropagation()}
                              onPressedChange={() =>
                                setSelectedPrimaryByGroup(prev => ({
                                  ...prev,
                                  [group.key]: m.id,
                                }))
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ARE YOU SURE CONFIRMATION MODAL FOR MERGING DUPLICATES */}
        {pendingMergeConfirm && (
          <div
            onClick={() => setPendingMergeConfirm(null)}
            className="fixed inset-0 z-[210] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 w-full max-w-md border rounded-2xl shadow-2xl p-5 space-y-4 animate-fade-in"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white">
                    Are you sure you want to merge these profiles?
                  </h3>
                  <p className="text-xs text-velaza-700 dark:text-neutral-300 leading-relaxed">
                    <strong className="text-velaza-900 dark:text-white">Keep as Member (In):</strong>{' '}
                    {pendingMergeConfirm.primary.name}
                    <br />
                    <strong className="text-velaza-900 dark:text-white">Duplicate (Out):</strong>{' '}
                    {pendingMergeConfirm.duplicates.map(d => d.name).join(', ')}
                  </p>
                  <p className="text-xs text-velaza-500 dark:text-neutral-400 pt-1">
                    Missing contact info and notes will be merged into{' '}
                    <strong className="text-velaza-900 dark:text-white">
                      {pendingMergeConfirm.primary.name}
                    </strong>
                    . How would you like to handle the duplicate profile(s)?
                  </p>
                </div>
              </div>

              <div
                
                className="border-velaza-200 dark:border-neutral-800 space-y-2 pt-3 border-t"
              >
                <ClassicCoreButton
                  variant="primary"
                  size="md"
                  fullWidth
                  iconLeft={<Archive className="w-4 h-4" />}
                  onClick={() =>
                    executeMergeDuplicateGroup(
                      pendingMergeConfirm.primary,
                      pendingMergeConfirm.duplicates,
                      'ARCHIVE'
                    )
                  }
                >
                  Merge &amp; Archive Duplicate
                </ClassicCoreButton>

                <ClassicCoreButton
                  variant="destructive"
                  size="md"
                  fullWidth
                  iconLeft={<Trash2 className="w-4 h-4" />}
                  onClick={() =>
                    executeMergeDuplicateGroup(
                      pendingMergeConfirm.primary,
                      pendingMergeConfirm.duplicates,
                      'DELETE'
                    )
                  }
                >
                  Merge &amp; Permanently Delete Duplicate
                </ClassicCoreButton>

                <ClassicCoreButton
                  variant="ghost"
                  size="md"
                  fullWidth
                  onClick={() => setPendingMergeConfirm(null)}
                >
                  Cancel
                </ClassicCoreButton>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2 sm:space-y-4 pb-20 md:pb-8 animate-fade-in">
      {!selectedMember && (
        <>
          {/* ==================================================================== */}
          {/* META CLASSIC CORE DIRECTORY HEADER & TOOLBAR                          */}
          {/* ==================================================================== */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
        {archiveMode === 'ARCHIVED' ? (
          <div className="flex flex-wrap items-center gap-2.5 min-w-0 animate-fade-in">
            <ClassicCoreButton
              variant="surface"
              size="md"
              iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={() => setArchiveMode('ACTIVE')}
            >
              Back to Active Members
            </ClassicCoreButton>
            <span className="text-xs sm:text-[13px] font-semibold text-velaza-900 dark:text-white flex items-center gap-2 tabular-nums">
              <Archive className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Archived Records</span>
              <ClassicCountBadge count={archivedCount} tone="amber" />
            </span>
          </div>
        ) : (
          <div className="hidden xl:flex items-center gap-2.5 min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate">
              Members
            </h2>
            <ClassicEndSlotBadge
              value={
                groupMode === 'HOUSEHOLDS'
                  ? `${householdGroups.length} ${
                      householdGroups.length === 1 ? 'family' : 'families'
                    }`
                  : filteredMembers.length
              }
              tone="neutral"
              shape="chip"
            />
          </div>
        )}

        <PageTopActions includeThreeDotMenu={false}>
          <div className="flex flex-wrap items-center gap-2">
            {/* Search IconButton — expands/collapses direct inline Search Bar */}
            <ClassicTooltip
              content={
                isSearchOpen || Boolean(searchTerm)
                  ? 'Collapse search'
                  : 'Search members & families'
              }
            >
              <ClassicIconButton
                data-mobile-top-keep="true"
                variant={isSearchOpen || Boolean(searchTerm) ? 'primary' : 'surface'}
                size="md"
                aria-label="Search members and families"
                title=""
                icon={<Search className="w-3.5 h-3.5" />}
                onClick={() => {
                  setIsSearchOpen(prev => {
                    const next = !prev;
                    if (!next) {
                      setSearchTerm('');
                    }
                    return next;
                  });
                }}
              />
            </ClassicTooltip>

            {/* Icon-only Advanced Filter Trigger (Desktop/Tablet; on phones lives inside Page Options) */}
            <div className="relative hidden sm:inline-flex">
              <ClassicTooltip
                content={
                  activeAdvancedFilterCount > 0
                    ? `Advanced Filter (${activeAdvancedFilterCount} active)`
                    : 'Advanced Filter'
                }
                disabled={showFilterDrawer}
              >
                <ClassicToggleButton
                  pressed={showFilterDrawer || activeAdvancedFilterCount > 0}
                  onPressedChange={() => setShowFilterDrawer(prev => !prev)}
                  tone="accent"
                  size="md"
                  aria-label="Advanced Filter"
                  title=""
                  icon={<Filter className="w-3.5 h-3.5" />}
                  badge={
                    activeAdvancedFilterCount > 0
                      ? activeAdvancedFilterCount
                      : undefined
                  }
                  badgeTone="neutral"
                  className={
                    activeAdvancedFilterCount > 0
                      ? 'px-2.5'
                      : 'w-[38px] sm:w-[34px] px-0'
                  }
                />
              </ClassicTooltip>
            </div>

            {/* Icon-only Archive Toggle Button (Desktop / Tablet) */}
            <ClassicTooltip
              content={
                archiveMode === 'ARCHIVED'
                  ? 'Show Active Members'
                  : `Show Archived Members (${archivedCount})`
              }
            >
              <ClassicToggleButton
                data-mobile-skip-overflow="true"
                pressed={archiveMode === 'ARCHIVED'}
                onPressedChange={() =>
                  setArchiveMode(prev =>
                    prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'
                  )
                }
                tone="accent"
                size="md"
                aria-label={
                  archiveMode === 'ARCHIVED'
                    ? 'Show Active Members'
                    : 'Show Archived Members'
                }
                title=""
                icon={<Archive className="w-3.5 h-3.5" />}
                badge={archivedCount > 0 ? archivedCount : undefined}
                badgeTone={archiveMode === 'ARCHIVED' ? 'amber' : 'neutral'}
                className={`hidden sm:inline-flex ${
                  archivedCount > 0 ? 'px-2.5' : 'w-[38px] sm:w-[34px] px-0'
                }`}
              />
            </ClassicTooltip>

            {bulk.selectedCount > 0 && (
              <div className="hidden md:inline-flex">
                <BulkToolbarControls
                  totalCount={filteredMembers.length}
                  selectedCount={bulk.selectedCount}
                  isAllSelected={bulk.isAllSelected}
                  isSelectionMode={bulk.isSelectionMode}
                  onSelectAll={bulk.selectAll}
                  onClearSelection={bulk.clearSelection}
                />
              </div>
            )}

            {groupMode === 'INDIVIDUALS' ? (
              <MembersColumnsSettingsButton
                columns={allMemberColumns}
                visibleColumns={visibleColumns}
                onChangeColumns={setVisibleColumns}
                storageKey="members_v4"
                constraints={MEMBERS_COLUMN_CONSTRAINTS}
                className="hidden md:inline-flex"
              />
            ) : (
              <MembersColumnsSettingsButton
                columns={FAMILY_COLUMNS}
                visibleColumns={familyVisibleColumns}
                onChangeColumns={setFamilyVisibleColumns}
                storageKey="families_v1"
                constraints={FAMILIES_COLUMN_CONSTRAINTS}
                className="hidden md:inline-flex"
              />
            )}

            {/* Icon-only Duplicates Button with Surface Frame & Optional Badge */}
            <ClassicTooltip
              content={
                duplicateMemberGroups.length > 0
                  ? `Review ${duplicateMemberGroups.length} duplicate group${
                      duplicateMemberGroups.length === 1 ? '' : 's'
                    }`
                  : 'Check & merge duplicate members'
              }
            >
              <ClassicCoreButton
                data-mobile-skip-overflow="true"
                variant="surface"
                size="md"
                aria-label="Duplicates"
                title=""
                iconLeft={<Users className="w-3.5 h-3.5" />}
                badge={
                  duplicateMemberGroups.length > 0
                    ? duplicateMemberGroups.length
                    : undefined
                }
                badgeTone="amber"
                onClick={() => setIsDuplicatesModalOpen(true)}
                className={`hidden md:inline-flex ${
                  duplicateMemberGroups.length > 0
                    ? 'px-2.5'
                    : 'w-[38px] sm:w-[34px] px-0'
                }`}
              />
            </ClassicTooltip>

            {/* Primary CTA: + Add Member (Keeps Text Label) */}
            <div
              className="hidden md:inline-flex"
              data-mobile-skip-overflow="true"
            >
              <ClassicTooltip content="Add a new church member">
                <ClassicCoreButton
                  variant="primary"
                  size="md"
                  iconLeft={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => openAddModal()}
                >
                  Add Member
                </ClassicCoreButton>
              </ClassicTooltip>
            </div>

            {/* Dedicated Members Classic Page Options Drawer */}
            <MembersPageOptionsMenu
              data-mobile-header-menu="true"
              isOpen={isPageOptionsOpen}
              onOpenChange={setIsPageOptionsOpen}
              groupMode={groupMode === 'HOUSEHOLDS' ? 'HOUSEHOLDS' : 'INDIVIDUALS'}
              archiveMode={archiveMode}
              onToggleArchive={() =>
                setArchiveMode(prev =>
                  prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'
                )
              }
              archivedCount={archivedCount}
              activeFilterCount={activeAdvancedFilterCount}
              onOpenFilters={() => setShowFilterDrawer(true)}
              duplicateCount={duplicateMemberGroups.length}
              onOpenDuplicates={() => setIsDuplicatesModalOpen(true)}
              onAddMember={() => openAddModal()}
              columns={groupMode === 'HOUSEHOLDS' ? FAMILY_COLUMNS : allMemberColumns}
              visibleColumns={
                groupMode === 'HOUSEHOLDS' ? familyVisibleColumns : visibleColumns
              }
              onChangeColumns={
                groupMode === 'HOUSEHOLDS'
                  ? setFamilyVisibleColumns
                  : setVisibleColumns
              }
              storageKey={groupMode === 'HOUSEHOLDS' ? 'families_v1' : 'members_v4'}
              constraints={
                groupMode === 'HOUSEHOLDS'
                  ? FAMILIES_COLUMN_CONSTRAINTS
                  : MEMBERS_COLUMN_CONSTRAINTS
              }
            />
          </div>
        </PageTopActions>
      </div>

      {/* Classic Velaza Advanced Search Drawer (Desktop Slide-Over / Mobile Swipeable Sheet) */}
      <MembersAdvancedSearch
        open={showFilterDrawer}
        onClose={() => setShowFilterDrawer(false)}
        filters={advancedFilters}
        onChange={setAdvancedFilters}
        onResetAll={resetFilters}
        matchCount={filteredMembers.length}
        quickCounts={quickCounts}
        statusOptions={STATUS_SELECT_OPTIONS.map(o => ({
          value: o.value as MemberStatus,
          label: o.label,
        }))}
        roleOptions={FAMILY_ROLE_OPTIONS.map(o => ({
          value: o.value as FamilyRole | '',
          label: o.label,
        }))}
        maritalOptions={MARITAL_OPTIONS.map(o => ({
          value: String(o.value),
          label: o.label,
        }))}
        existingFamilies={existingFamilyNames}
        ministryOptions={allMinistryAndTalentOptions}
        groups={effectiveGroups}
        customFields={effectiveCustomFields}
        availableStates={availableMemberStates}
        availableCities={availableMemberCities}
      />

      {/* Mobile Floating + Action Button for Members Directory */}
      {!selectedMemberId && !isModalOpen && (
        <ClassicMobileFab
          onClick={() => openAddModal()}
          label="Add Member"
        />
      )}

      {/* Direct Inline Search Bar (No suggestion dropdown; filters table directly) */}
      {(isSearchOpen || Boolean(searchTerm)) && (
        <div className="flex items-center gap-2 animate-fade-in">
          <div className="flex-1 min-w-0">
            <ClassicValidatedInput
              ref={searchInputRef}
              autoFocus
              iconLeft={<Search className="w-3.5 h-3.5" />}
              placeholder="Search members by name, mobile, email, household, or envelope #..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Escape') {
                  setSearchTerm('');
                  setIsSearchOpen(false);
                }
              }}
              onClear={() => {
                setSearchTerm('');
                searchInputRef.current?.focus();
              }}
            />
          </div>
          <div className="hidden sm:inline-flex">
            <ClassicTooltip content="Close search">
              <ClassicIconButton
                variant="surface"
                size="md"
                aria-label="Close search bar"
                title=""
                icon={<X className="w-3.5 h-3.5" />}
                onClick={() => {
                  setSearchTerm('');
                  setIsSearchOpen(false);
                }}
              />
            </ClassicTooltip>
          </div>
        </div>
      )}

      {/* Full-Width Underline TabList — Fill Layout: Individuals | Families */}
      <div className="w-full">
        <ClassicUnderlineTabList
          layout="fill"
          layoutId="membersDirectoryGroupTabs"
          ariaLabel="Member directory grouping"
          activeTabId={groupMode}
          onSelect={id => setGroupMode(id as DirectoryGroupMode)}
          tabs={[
            {
              id: 'INDIVIDUALS',
              label: 'Individuals',
              icon: <User className="w-3.5 h-3.5" />,
              badge: filteredMembers.length,
              badgeTone: groupMode === 'INDIVIDUALS' ? 'blue' : 'neutral',
            },
            {
              id: 'HOUSEHOLDS',
              label: 'Families',
              icon: <Home className="w-3.5 h-3.5" />,
              badge: householdGroups.length,
              badgeTone: groupMode === 'HOUSEHOLDS' ? 'blue' : 'neutral',
            },
          ]}
        />
      </div>

      <AnimatePresence mode="wait" initial={false} custom={groupSlideDir}>
        {/* ==================================================================== */}
        {/* MODE B: CLASSIC HOUSEHOLDS & FAMILIES EXPANDABLE TABLE VIEW           */}
        {/* ==================================================================== */}
        {groupMode === 'HOUSEHOLDS' && (
          <motion.div
            key="HOUSEHOLDS"
            custom={groupSlideDir}
            variants={SLIDE_TAB_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {sortedHouseholdGroups.length === 0 ? (
              <ClassicEmptyState
                icon={<Home className="w-6 h-6" />}
                title="No families created yet"
                description="Assign a Household or Family Name to a member to group family members together."
                action={
                  <ClassicCoreButton
                    variant="primary"
                    size="md"
                    iconLeft={<UserPlus className="w-4 h-4" />}
                    onClick={() => openAddModal({ role: 'HEAD' })}
                  >
                    Add Family Member
                  </ClassicCoreButton>
                }
              />
            ) : (
              <FamiliesTable
                families={paginatedHouseholdGroups}
                totalItems={sortedHouseholdGroups.length}
                currentPage={safeFamilyPage}
                pageSize={familyPageSize}
                onPageChange={setFamilyCurrentPage}
                onPageSizeChange={nextSize => {
                  setFamilyPageSize(nextSize);
                  setFamilyCurrentPage(1);
                }}
                columns={FAMILY_COLUMNS}
                visibleColumns={familyVisibleColumns}
                onChangeColumns={setFamilyVisibleColumns}
                storageKey="families_v1"
                sortConfig={familySortConfig}
                onSortChange={handleFamilySortChange}
                selectedMemberIds={bulk.selectedIds}
                onToggleFamilySelection={group => {
                  const allSelectedInFamily =
                    group.members.length > 0 &&
                    group.members.every(m => bulk.selectedIds.has(m.id));
                  group.members.forEach(m => {
                    const isChecked = bulk.selectedIds.has(m.id);
                    if (allSelectedInFamily && isChecked) {
                      bulk.toggleOne(m.id);
                    } else if (!allSelectedInFamily && !isChecked) {
                      bulk.toggleOne(m.id);
                    }
                  });
                }}
                onToggleAllFamilies={() => {
                  const allFamilyMemberIds = sortedHouseholdGroups.flatMap(g =>
                    g.members.map(m => m.id)
                  );
                  const allChecked =
                    allFamilyMemberIds.length > 0 &&
                    allFamilyMemberIds.every(id => bulk.selectedIds.has(id));
                  if (allChecked) {
                    bulk.clearSelection();
                  } else {
                    allFamilyMemberIds.forEach(id => {
                      if (!bulk.selectedIds.has(id)) bulk.toggleOne(id);
                    });
                  }
                }}
                isAllFamiliesSelected={
                  sortedHouseholdGroups.length > 0 &&
                  sortedHouseholdGroups.every(g =>
                    g.members.every(m => bulk.selectedIds.has(m.id))
                  )
                }
                isPartiallySelectedFamilies={
                  sortedHouseholdGroups.some(g =>
                    g.members.some(m => bulk.selectedIds.has(m.id))
                  ) &&
                  !sortedHouseholdGroups.every(g =>
                    g.members.every(m => bulk.selectedIds.has(m.id))
                  )
                }
                expandedKeys={expandedFamilyKeys}
                onToggleExpand={toggleFamilyCard}
                onOpenMemberProfile={(m, tab) =>
                  openMemberProfile(m, tab || 'OVERVIEW')
                }
                onEditMember={openEditModal}
                onChangeMemberHousehold={m => {
                  setRolePickerMember(m);
                  setRolePickerValue(m.familyRole || '');
                }}
                onToggleArchiveMember={handleToggleArchiveMember}
                onAddExistingToFamily={group => {
                  const primaryMember = group.headMember || group.members[0];
                  setLinkMemberSearchTerm('');
                  setLinkMemberSelectedRole('SPOUSE');
                  setLinkExistingFamilyTarget({
                    familyName: group.familyTitle,
                    address: primaryMember?.address,
                    city: primaryMember?.city,
                    state: primaryMember?.state,
                    pincode: primaryMember?.pincode,
                  });
                }}
                onCreateNewInFamily={group => {
                  const primaryMember = group.headMember || group.members[0];
                  openAddModal({
                    familyName: group.familyTitle,
                    address: primaryMember?.address,
                    city: primaryMember?.city,
                    state: primaryMember?.state,
                    pincode: primaryMember?.pincode,
                  });
                }}
                onArchiveFamily={group =>
                  setArchiveFamilyTarget({
                    familyTitle: group.familyTitle,
                    members: group.members,
                  })
                }
                statusMeta={STATUS_META}
                familyRoleLabels={FAMILY_ROLE_LABELS}
                getMemberStatusTone={getMemberStatusTone}
              />
            )}
          </motion.div>
        )}

        {/* ==================================================================== */}
        {/* MODE A: CLASSIC INDIVIDUAL MEMBERS TABLE & MOBILE LIST VIEW           */}
        {/* ==================================================================== */}
        {groupMode === 'INDIVIDUALS' && (
          <motion.div
            key="INDIVIDUALS"
            custom={groupSlideDir}
            variants={SLIDE_TAB_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
          {paginatedMembers.length === 0 ? (
            <ClassicEmptyState
              icon={<Users className="w-6 h-6" />}
              title="No members match your filters"
              description="Try adjusting your search or clearing active filters to view congregation members."
              action={
                <ClassicCoreButton
                  variant="primary"
                  size="md"
                  iconLeft={<UserPlus className="w-4 h-4" />}
                  onClick={() => openAddModal()}
                >
                  Add Member
                </ClassicCoreButton>
              }
            />
          ) : (
            <>
              <div className="hidden md:block">
                <MembersTable
                  members={paginatedMembers}
                  allMembers={members}
                  totalItems={sortedMembers.length}
                  currentPage={safeCurrentPage}
                  pageSize={tablePageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={nextSize => {
                    setTablePageSize(nextSize);
                    setCurrentPage(1);
                  }}
                  columns={allMemberColumns}
                  visibleColumns={visibleColumns}
                  onChangeColumns={setVisibleColumns}
                  storageKey="members_v4"
                  sortConfig={sortConfig}
                  onSortChange={handleTableSortChange}
                  selectedIds={bulk.selectedIds}
                  isAllSelected={bulk.isAllSelected}
                  isPartiallySelected={bulk.isPartiallySelected}
                  onToggleAll={() =>
                    bulk.isAllSelected
                      ? bulk.clearSelection()
                      : bulk.selectAll()
                  }
                  onToggleOne={bulk.toggleOne}
                  onClearSelection={bulk.clearSelection}
                  onOpenProfile={(m, tab) =>
                    openMemberProfile(m, tab || 'OVERVIEW')
                  }
                  onEditMember={openEditModal}
                  onMessageMember={m => openMemberProfile(m, 'EMAIL')}
                  onAddOffering={m =>
                    onQuickAddIncomeForMember
                      ? onQuickAddIncomeForMember(m.id)
                      : openMemberProfile(m, 'GIVING')
                  }
                  onToggleArchive={handleToggleArchiveMember}
                  effectiveCustomFields={effectiveCustomFields}
                  resolveTitlesForMember={resolveTitlesForMember}
                  statusMeta={STATUS_META}
                  familyRoleLabels={FAMILY_ROLE_LABELS}
                  getMemberStatusTone={getMemberStatusTone}
                  formatBirthdayMonthDay={formatBirthdayMonthDay}
                  isUpcomingWithinDays={isUpcomingWithinDays}
                />
              </div>

              {/* Phone-Only Compact Vertical List (< 768px) */}
              <div className="md:hidden space-y-2">
                <div
                  
                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden"
                >
                  {paginatedMembers.map((m, mIdx) => {
                    const resolved = resolveMemberContact(m, members);
                    const titleInfo = resolveTitlesForMember(m);
                    const isChecked = bulk.isSelected(m.id);
                    const inSelectionMode =
                      mobileSelectionActive || bulk.selectedCount > 0;

                    return (
                      <div
                        key={m.id}
                        onTouchStart={e => {
                          mobileLongPressTriggeredRef.current = false;
                          const touch = e.touches[0];
                          mobileTouchStartPosRef.current = touch
                            ? { x: touch.clientX, y: touch.clientY }
                            : null;
                          if (mobileLongPressTimerRef.current) {
                            window.clearTimeout(mobileLongPressTimerRef.current);
                          }
                          mobileLongPressTimerRef.current = window.setTimeout(() => {
                            mobileLongPressTriggeredRef.current = true;
                            setMobileSelectionActive(true);
                            bulk.toggleOne(m.id);
                          }, 400);
                        }}
                        onTouchMove={e => {
                          const start = mobileTouchStartPosRef.current;
                          const touch = e.touches[0];
                          if (!start || !touch) return;
                          if (
                            Math.hypot(
                              touch.clientX - start.x,
                              touch.clientY - start.y
                            ) > 8 &&
                            mobileLongPressTimerRef.current
                          ) {
                            window.clearTimeout(mobileLongPressTimerRef.current);
                            mobileLongPressTimerRef.current = null;
                          }
                        }}
                        onTouchEnd={() => {
                          if (mobileLongPressTimerRef.current) {
                            window.clearTimeout(mobileLongPressTimerRef.current);
                            mobileLongPressTimerRef.current = null;
                          }
                        }}
                        onTouchCancel={() => {
                          if (mobileLongPressTimerRef.current) {
                            window.clearTimeout(mobileLongPressTimerRef.current);
                            mobileLongPressTimerRef.current = null;
                          }
                        }}
                        onClick={() => {
                          if (mobileLongPressTriggeredRef.current) {
                            mobileLongPressTriggeredRef.current = false;
                            return;
                          }
                          if (inSelectionMode) {
                            bulk.toggleOne(m.id);
                            return;
                          }
                          openMemberProfile(m, 'OVERVIEW');
                        }}
                        className={`px-3.5 py-3 flex items-center justify-between gap-2.5 cursor-pointer transition-colors select-none ${
                          isChecked
                            ? 'bg-emerald-500/8 dark:bg-emerald-950/25'
                            : 'active:bg-velaza-100/70 dark:bg-neutral-800'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {inSelectionMode && (
                            <div
                              onClick={e => e.stopPropagation()}
                              className="shrink-0"
                            >
                              <BulkCheckbox
                                checked={isChecked}
                                onChange={() => bulk.toggleOne(m.id)}
                                isSelectionMode={inSelectionMode}
                                alwaysVisible
                                ariaLabel={`Select ${m.name}`}
                              />
                            </div>
                          )}

                          <ClassicAvatar src={m.photoUrl} name={m.name} size="md" />

                          <div className="min-w-0 flex-1 space-y-0.5">
                            {/* Line 1: Member Name + Unboxed Colored Tag Text on Right */}
                            <div className="flex items-center justify-between gap-2 min-w-0">
                              <span className="font-semibold text-[13.5px] text-velaza-900 dark:text-white truncate">
                                {m.name}
                              </span>
                              <MemberTagsTriggerPopover
                                tags={titleInfo.allTitles}
                                primaryTag={titleInfo.primaryTitle}
                                variant="text"
                                className="shrink-0"
                              />
                            </div>

                            {/* Line 2: Phone · Email inline */}
                            <div className="flex items-center gap-1.5 min-w-0 text-xs text-velaza-500 dark:text-neutral-400">
                              {resolved.phone && resolved.email ? (
                                <>
                                  <span className="font-mono tabular-nums shrink-0">
                                    {resolved.phone}
                                  </span>
                                  <span aria-hidden="true" className="shrink-0 opacity-70">
                                    ·
                                  </span>
                                  <span className="truncate min-w-0">
                                    {resolved.email}
                                  </span>
                                </>
                              ) : resolved.phone ? (
                                <span className="font-mono tabular-nums truncate">
                                  {resolved.phone}
                                </span>
                              ) : resolved.email ? (
                                <span className="truncate">{resolved.email}</span>
                              ) : (
                                <span className="italic opacity-75">
                                  No contact info
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div
                          className="shrink-0"
                          onClick={e => e.stopPropagation()}
                        >
                          <ClassicDropdownMenu
                            align="right"
                            width={190}
                            mobileTitle={m.name}
                            sections={[
                              {
                                id: 'phone-row-primary',
                                items: [
                                  {
                                    id: 'view',
                                    label: 'View Profile',
                                    icon: <Eye className="w-3.5 h-3.5" />,
                                    onClick: () =>
                                      openMemberProfile(m, 'OVERVIEW'),
                                  },
                                  {
                                    id: 'edit',
                                    label: 'Edit Member',
                                    icon: <Edit className="w-3.5 h-3.5" />,
                                    onClick: () => openEditModal(m),
                                  },
                                  {
                                    id: 'message',
                                    label: 'Message',
                                    icon: <Mail className="w-3.5 h-3.5" />,
                                    onClick: () => openMemberProfile(m, 'EMAIL'),
                                  },
                                  {
                                    id: 'offering',
                                    label: 'Add Offering',
                                    icon: <DollarSign className="w-3.5 h-3.5" />,
                                    onClick: () =>
                                      onQuickAddIncomeForMember
                                        ? onQuickAddIncomeForMember(m.id)
                                        : openMemberProfile(m, 'GIVING'),
                                  },
                                ],
                              },
                              {
                                id: 'phone-row-archive',
                                items: [
                                  {
                                    id: 'archive',
                                    label: m.isArchived ? 'Restore' : 'Archive',
                                    icon: m.isArchived ? (
                                      <ArchiveRestore className="w-3.5 h-3.5" />
                                    ) : (
                                      <Archive className="w-3.5 h-3.5" />
                                    ),
                                    destructive: !m.isArchived,
                                    onClick: () => handleToggleArchiveMember(m),
                                  },
                                ],
                              },
                            ]}
                            trigger={({ open, toggle }) => (
                              <button
                                type="button"
                                aria-label={`Actions for ${m.name}`}
                                onClick={toggle}
                                className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer ${
                                  open
                                    ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] border-[var(--app-cta)]'
                                    : 'border-transparent text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
                                }`}
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>
                            )}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <ClassicPagination
                  borderless
                  totalItems={sortedMembers.length}
                  currentPage={safeCurrentPage}
                  pageSize={tablePageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={nextSize => {
                    setTablePageSize(nextSize);
                    setCurrentPage(1);
                  }}
                  itemLabel={sortedMembers.length === 1 ? 'member' : 'members'}
                />
              </div>
            </>
          )}
          </motion.div>
        )}
      </AnimatePresence>
        </>
      )}

      {/* ==================================================================== */}
      {/* DELETE & SAVE/EDIT CONFIRMATION POP-UPS */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(deleteId)}
        mode="DELETE"
        itemLabel={members.find(m => m.id === deleteId)?.name}
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
      />
      <ConfirmArchiveRestoreModal
        isOpen={pendingSaveKeepOpen !== null}
        mode={isEditing ? 'EDIT' : 'SAVE'}
        itemLabel={[firstName.trim(), middleName.trim(), lastName.trim()].filter(Boolean).join(' ')}
        onCancel={() => setPendingSaveKeepOpen(null)}
        onConfirm={() => {
          const keep = Boolean(pendingSaveKeepOpen);
          setPendingSaveKeepOpen(null);
          executeSaveMemberRecord(keep);
        }}
      />

      {/* ==================================================================== */}
      {/* FULL-SCREEN ADD / EDIT MEMBER WINDOW (100dvh, Solid Opaque)          */}
      {/* ==================================================================== */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isModalOpen && (() => {
              const STANDARD_TALENTS = [
                'Keys',
                'Drummer',
                'Guitar',
                'Bass',
                'Singer / Choir',
                'Audio Engineer',
                'Projection / Lyrics',
                'Welcome Team / Greeter',
                'Usher',
                'Hospitality',
                'Sunday School Teacher',
                'General Volunteer',
              ];

              const identityErrorCount = [
                formErrors.firstName,
                formErrors.lastName,
                formErrors.gender,
                formErrors.dateOfBirth,
                formErrors.mobile,
                formErrors.email,
                formErrors.address,
                formErrors.city,
                formErrors.pincode,
              ].filter(Boolean).length;
              const familyErrorCount = formErrors.familyName ? 1 : 0;
              const membershipErrorCount = [
                formErrors.maritalStatus,
                formErrors.waterBaptism,
              ].filter(Boolean).length;
              const ministryCount =
                talentTagsDraft.length +
                churchTitlesDraft.length +
                (churchTitle.trim() ? 1 : 0);

              const formTabs: {
                id: 'identity' | 'family' | 'membership' | 'ministry';
                label: string;
                shortLabel: string;
                icon: React.ReactNode;
                badge?: number;
                badgeTone?: 'red' | 'neutral';
              }[] = [
                {
                  id: 'identity',
                  label: 'IDENTITY & CONTACT',
                  shortLabel: 'Identity',
                  icon: <User className="w-4 h-4" />,
                  badge: identityErrorCount > 0 ? identityErrorCount : undefined,
                  badgeTone: 'red',
                },
                {
                  id: 'family',
                  label: 'FAMILY & HOUSEHOLD',
                  shortLabel: 'Family',
                  icon: <Home className="w-4 h-4" />,
                  badge: familyErrorCount > 0 ? familyErrorCount : undefined,
                  badgeTone: 'red',
                },
                {
                  id: 'membership',
                  label: 'MEMBERSHIP & CARE',
                  shortLabel: 'Membership',
                  icon: <Calendar className="w-4 h-4" />,
                  badge:
                    membershipErrorCount > 0 ? membershipErrorCount : undefined,
                  badgeTone: 'red',
                },
                {
                  id: 'ministry',
                  label: 'MINISTRY & DISCIPLESHIP',
                  shortLabel: 'Ministry',
                  icon: <Briefcase className="w-4 h-4" />,
                  badge: ministryCount > 0 ? ministryCount : undefined,
                  badgeTone: 'neutral',
                },
              ];

              const currentTabIdx = formTabs.findIndex(
                t => t.id === activeFormTab
              );

              const handleCloseMemberModal = () => {
                setIsModalOpen(false);
                if (
                  restProps.autoOpenAddMemberFromSundaySchool &&
                  restProps.onReturnToSundaySchool
                ) {
                  restProps.onCompleteAddMemberFromSundaySchool?.();
                  restProps.onReturnToSundaySchool();
                }
              };

              const clearFieldError = (field: string) => {
                setFormErrors(prev => {
                  if (!prev[field]) return prev;
                  const next = { ...prev };
                  delete next[field];
                  return next;
                });
              };

              const liveFullName = [
                firstName.trim(),
                middleName.trim(),
                lastName.trim(),
              ]
                .filter(Boolean)
                .join(' ');

              const isHeadRole =
                familyRole === 'HEAD' || familyRole === 'PRIMARY';

              const familyTypeaheadOptions = existingFamilyNames.map(f => ({
                id: f,
                label: f,
                subtitle: 'Existing church household',
              }));

              const ministryTitleOptions = DEFAULT_CHURCH_TITLES.map(t => ({
                id: t,
                label: t,
              }));

              const customTalentsOnly = talentTagsDraft.filter(
                t => !STANDARD_TALENTS.includes(t)
              );

              return (
                <motion.div
                  key="member-fullscreen-modal"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 fixed inset-y-0 right-0 left-0 xl:left-72 z-[130] h-[100dvh] flex flex-col overflow-hidden border-l"
                >
                  <ModalAdaptiveContext.Provider value={true}>
                    <form
                      noValidate
                      onSubmit={handleSubmit}
                      onScroll={e => {
                        if (e.currentTarget.scrollTop !== 0) {
                          e.currentTarget.scrollTop = 0;
                        }
                      }}
                      className="relative flex-1 flex flex-col min-h-0 w-full h-full overflow-hidden"
                    >
                      {/* Lightweight Top Header with Consolidated Top-Right Actions (Seamless No-Divider Mobile Header) */}
                      <div className="shrink-0 px-3 sm:px-8 pt-3 sm:pt-4 pb-2">
                        <div className="max-w-4xl mx-auto space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <ClassicIconButton
                                variant="surface"
                                size="md"
                                icon={<ArrowLeft className="w-3.5 h-3.5" />}
                                onClick={handleCloseMemberModal}
                                aria-label="Back to Members"
                                className="sm:hidden shrink-0"
                              />
                              <ClassicCoreButton
                                variant="surface"
                                size="md"
                                iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
                                onClick={handleCloseMemberModal}
                                aria-label="Back to Members"
                                className="hidden sm:inline-flex shrink-0"
                              >
                                Back
                              </ClassicCoreButton>
                              <div className="flex items-center gap-2 min-w-0">
                                <h3 className="font-display font-bold text-sm sm:text-base text-velaza-900 dark:text-white truncate leading-tight">
                                  {isEditing ? 'Edit Member' : 'Add Member'}
                                </h3>
                                {liveFullName && (
                                  <span className="hidden md:inline-block text-xs font-medium text-velaza-500 dark:text-neutral-400 truncate">
                                    · {liveFullName}
                                  </span>
                                )}
                                {Object.keys(formErrors).length > 0 && (
                                  <ClassicStatusBadge
                                    label={`${Object.keys(formErrors).length} ${
                                      Object.keys(formErrors).length === 1
                                        ? 'error'
                                        : 'errors'
                                    }`}
                                    tone="failed"
                                  />
                                )}
                              </div>
                            </div>

                            {/* Top-Right Single Save / Update Action */}
                            <div className="flex items-center justify-end gap-1.5 ml-auto shrink-0">
                              <ClassicCoreButton
                                type="submit"
                                variant="primary"
                                size="md"
                                loading={isSavingMember}
                                iconLeft={<Check className="w-3.5 h-3.5" />}
                              >
                                {isEditing ? 'Update' : 'Save'}
                              </ClassicCoreButton>
                            </div>
                          </div>

                          {savedNotice && (
                            <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-between gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 animate-fade-in">
                              <div className="flex items-center gap-2 min-w-0">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="truncate">{savedNotice}</span>
                              </div>
                              <ClassicIconButton
                                variant="ghost"
                                size="sm"
                                icon={<X className="w-3.5 h-3.5" />}
                                aria-label="Dismiss saved notice"
                                onClick={() => setSavedNotice(null)}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Scrollable Vertical Stepper — Subtle inset card with curved corners on mobile, framed on desktop */}
                      <div
                        ref={formBodyScrollRef}
                        className="flex-1 min-h-0 overflow-y-auto px-2 sm:px-8 py-2 sm:py-3.5 custom-scrollbar overscroll-contain"
                      >
                        <div className="max-w-4xl mx-auto pb-8 space-y-4">
                          <div
                            
                            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl border px-3.5 py-4 sm:p-5 space-y-1"
                          >
                            {/* ================================================= */}
                            {/* STEP 1: IDENTITY & CONTACT                        */}
                            {/* ================================================= */}
                            {(() => {
                              const stepIdx = 0;
                              const step = formTabs[stepIdx];
                              const isStepOpen = activeFormTab === step.id;
                              const isStepCompleted = currentTabIdx > stepIdx && !step.badge;
                              const hasStepError = step.badgeTone === 'red' && Boolean(step.badge);
                              return (
                                <div id="member-form-step-identity" className="flex gap-3 sm:gap-3.5">
                                  <div className="flex flex-col items-center shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setActiveFormTab(step.id)}
                                      aria-label={`Step 1: ${step.label}`}
                                      className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                        hasStepError
                                          ? 'bg-red-500 text-white shadow-xs'
                                          : isStepOpen || isStepCompleted
                                          ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] shadow-xs'
                                          : 'bg-velaza-100/80 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400 border border-velaza-200 dark:border-neutral-800'
                                      }`}
                                    >
                                      {isStepCompleted ? <Check className="w-3.5 h-3.5" /> : '1'}
                                    </button>
                                    <div
                                      aria-hidden="true"
                                      className={`w-[2px] flex-1 min-h-[14px] mt-1.5 rounded-full transition-colors ${
                                        isStepOpen || isStepCompleted
                                          ? 'bg-[var(--app-cta)]'
                                          : 'bg-velaza-200 dark:bg-neutral-800'
                                      }`}
                                    />
                                  </div>
                                  <div className="flex-1 min-w-0 pb-4">
                                    <button
                                      type="button"
                                      onClick={() => setActiveFormTab(step.id)}
                                      className="w-full flex items-start justify-between gap-2 text-left group cursor-pointer"
                                    >
                                      <div className="min-w-0">
                                        <div
                                          className={`text-sm font-semibold leading-tight transition-colors ${
                                            isStepOpen
                                              ? 'text-velaza-900 dark:text-white'
                                              : 'text-velaza-700 dark:text-neutral-300 group-hover:text-velaza-900 dark:hover:text-white'
                                          }`}
                                        >
                                          {step.label}
                                        </div>
                                        <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                                          Name, photo, gender, birthday, and contact details
                                        </div>
                                      </div>
                                      {step.badge !== undefined && (
                                        <ClassicCountBadge count={step.badge} tone={step.badgeTone || 'neutral'} />
                                      )}
                                    </button>
                                    <AnimatePresence initial={false}>
                                      {isStepOpen && (
                                        <motion.div
                                          initial={{ height: 0, opacity: 0 }}
                                          animate={{ height: 'auto', opacity: 1 }}
                                          exit={{ height: 0, opacity: 0 }}
                                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                          className="overflow-hidden"
                                        >
                                          <div className="pt-4 space-y-5">
                                            {/* Section Group A: Compact Circular Avatar + Personal Identity */}
                                            <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
                                              <div
                                                ref={photoMenuRef}
                                                className="relative self-center sm:self-start shrink-0 pt-0.5"
                                              >
                                                <input
                                                  ref={photoFileInputRef}
                                                  type="file"
                                                  accept="image/*"
                                                  className="hidden"
                                                  onChange={e => {
                                                    const file = e.target.files?.[0];
                                                    e.target.value = '';
                                                    if (!file) return;
                                                    const reader = new FileReader();
                                                    reader.onload = () => {
                                                      if (typeof reader.result === 'string') {
                                                        setCropPhotoSource(reader.result);
                                                      }
                                                    };
                                                    reader.readAsDataURL(file);
                                                  }}
                                                />
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    if (!photoUrl) {
                                                      photoFileInputRef.current?.click();
                                                      return;
                                                    }
                                                    setIsPhotoMenuOpen(prev => !prev);
                                                  }}
                                                  aria-label={
                                                    photoUrl
                                                      ? 'Edit or remove member photo'
                                                      : 'Upload member photo'
                                                  }
                                                  aria-expanded={photoUrl ? isPhotoMenuOpen : undefined}
                                                  aria-haspopup={photoUrl ? 'menu' : undefined}
                                                  className="relative inline-flex items-center justify-center rounded-full cursor-pointer group focus:outline-none"
                                                >
                                                  <ClassicAvatar
                                                    src={photoUrl || undefined}
                                                    name={liveFullName || 'Member'}
                                                    size="xl"
                                                    className="!w-20 !h-20 !text-xl ring-1 ring-velaza-200 dark:ring-neutral-800 shadow-2xs transition-opacity group-hover:opacity-95"
                                                  />
                                                  <span
                                                    
                                                    className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute bottom-0 right-0 w-7 h-7 rounded-full border shadow-sm flex items-center justify-center text-velaza-900 dark:text-white group-hover:scale-105 transition-transform"
                                                  >
                                                    <Camera className="w-3.5 h-3.5" />
                                                  </span>
                                                </button>

                                                <AnimatePresence>
                                                  {isPhotoMenuOpen && photoUrl && (
                                                    <motion.div
                                                      initial={{ opacity: 0, scale: 0.94, y: -4 }}
                                                      animate={{ opacity: 1, scale: 1, y: 0 }}
                                                      exit={{ opacity: 0, scale: 0.94, y: -4 }}
                                                      transition={{
                                                        duration: 0.14,
                                                        ease: CLASSIC_EASE,
                                                      }}
                                                      role="menu"
                                                      
                                                      className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 top-full mt-2 w-44 rounded-xl border shadow-xl p-1 z-40"
                                                    >
                                                      <button
                                                        type="button"
                                                        role="menuitem"
                                                        onClick={() => {
                                                          setIsPhotoMenuOpen(false);
                                                          photoFileInputRef.current?.click();
                                                        }}
                                                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                                                      >
                                                        <Camera className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                                                        <span>Upload Photo</span>
                                                      </button>
                                                      <button
                                                        type="button"
                                                        role="menuitem"
                                                        onClick={() => {
                                                          setIsPhotoMenuOpen(false);
                                                          setPhotoUrl('');
                                                        }}
                                                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer text-left"
                                                      >
                                                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                                        <span>Remove Photo</span>
                                                      </button>
                                                    </motion.div>
                                                  )}
                                                </AnimatePresence>
                                              </div>

                                              <div
                                                className="flex-1 space-y-3.5 min-w-0 w-full"
                                              >
                                                <h4 className="font-display text-[13.5px] font-bold text-velaza-900 dark:text-white">
                                                  Personal Identity
                                                </h4>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-start">
                                    <ClassicValidatedInput
                                      ref={firstNameInputRef}
                                      id="member-first-name"
                                      label="First Name"
                                      required
                                      placeholder="e.g. Samuel"
                                      value={firstName}
                                      error={formErrors.firstName}
                                      onChange={e => {
                                        setFirstName(e.target.value);
                                        clearFieldError('firstName');
                                      }}
                                      onClear={() => {
                                        setFirstName('');
                                        clearFieldError('firstName');
                                        firstNameInputRef.current?.focus();
                                      }}
                                    />

                                    <ClassicValidatedInput
                                      id="member-middle-name"
                                      label="Middle Name"
                                      optional
                                      placeholder="Middle name"
                                      value={middleName}
                                      onChange={e =>
                                        setMiddleName(e.target.value)
                                      }
                                    />

                                    <ClassicValidatedInput
                                      id="member-last-name"
                                      label="Last Name"
                                      required
                                      placeholder="e.g. Thomas"
                                      value={lastName}
                                      error={formErrors.lastName}
                                      onChange={e => {
                                        setLastName(e.target.value);
                                        clearFieldError('lastName');
                                      }}
                                      onClear={() => {
                                        setLastName('');
                                        clearFieldError('lastName');
                                      }}
                                    />
                                  </div>

                                  {/* Live Duplicate Full Name Warning */}
                                  {(() => {
                                    const candidateName = [
                                      firstName.trim(),
                                      middleName.trim(),
                                      lastName.trim(),
                                    ]
                                      .filter(Boolean)
                                      .join(' ')
                                      .toLowerCase();
                                    if (candidateName.length < 3) return null;
                                    const matchingMembers = members.filter(
                                      m =>
                                        !m.isArchived &&
                                        m.id !== editingId &&
                                        m.name.trim().toLowerCase() ===
                                          candidateName
                                    );
                                    if (matchingMembers.length === 0)
                                      return null;
                                    return (
                                      <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                                        <div>
                                          <span className="font-semibold">
                                            Duplicate Name:
                                          </span>{' '}
                                          {matchingMembers.length === 1
                                            ? `"${matchingMembers[0].name}" (${
                                                matchingMembers[0].mobile ||
                                                matchingMembers[0].email ||
                                                matchingMembers[0].memberCode ||
                                                'No phone/email'
                                              }) already exists.`
                                            : `${matchingMembers.length} members with this exact name already exist.`}
                                        </div>
                                      </div>
                                    );
                                  })()}

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                                    <div>
                                      <label className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug mb-1.5">
                                        Gender
                                        <span className="text-red-500 ml-0.5">*</span>
                                      </label>
                                      <ClassicToggleGroup
                                        ariaLabel="Member gender"
                                        size="md"
                                        tone="accent"
                                        value={gender}
                                        onChange={(nextVal: string) => {
                                          setGender(prev =>
                                            prev === nextVal
                                              ? ''
                                              : (nextVal as
                                                  | 'MALE'
                                                  | 'FEMALE'
                                                  | '')
                                          );
                                          clearFieldError('gender');
                                        }}
                                        options={[
                                          { id: 'MALE', label: 'Male' },
                                          { id: 'FEMALE', label: 'Female' },
                                        ]}
                                      />
                                      {formErrors.gender && (
                                        <p className="text-[11.5px] font-medium text-red-600 dark:text-red-400 mt-1">
                                          {formErrors.gender}
                                        </p>
                                      )}
                                    </div>

                                    <ClassicDateInput
                                      inputId="member-dob"
                                      label="Date of Birth"
                                      required
                                      allowYearUnknown
                                      yearUnknown={dobYearUnknown}
                                      onYearUnknownChange={next => {
                                        setDobYearUnknown(next);
                                        clearFieldError('dateOfBirth');
                                      }}
                                      value={dateOfBirth}
                                      onChange={val => {
                                        setDateOfBirth(val);
                                        clearFieldError('dateOfBirth');
                                      }}
                                      validationState={
                                        formErrors.dateOfBirth ? 'error' : undefined
                                      }
                                      validationMessage={formErrors.dateOfBirth}
                                      maxDate={new Date().toISOString().slice(0, 10)}
                                      clearable
                                    />
                                  </div>
                                </div>
                              </div>

                                <div
                                  
                                  className="border-velaza-200 dark:border-neutral-800 border-t pt-4 space-y-3.5"
                                >
                                  <h4 className="font-display text-[13.5px] font-bold text-velaza-900 dark:text-white">
                                    Contact Details
                                  </h4>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                                    <div>
                                      <label className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug mb-1">
                                        Mobile Number
                                        <span className="text-red-500 ml-0.5">*</span>
                                      </label>
                                      <PhoneInputWithCountryCode
                                        value={mobile}
                                        onChange={val => {
                                          setMobile(val);
                                          clearFieldError('mobile');
                                        }}
                                        error={formErrors.mobile}
                                        placeholder="98765 43210"
                                      />
                                    </div>

                                    <ClassicValidatedInput
                                      id="member-email"
                                      type="email"
                                      label="Email Address"
                                      optional
                                      placeholder="member@example.com"
                                      value={email}
                                      error={formErrors.email}
                                      onChange={e => {
                                        setEmail(e.target.value);
                                        clearFieldError('email');
                                      }}
                                      onClear={() => {
                                        setEmail('');
                                        clearFieldError('email');
                                      }}
                                    />
                                  </div>
                                </div>

                                <div
                                  
                                  className="border-velaza-200 dark:border-neutral-800 border-t pt-4 space-y-3.5"
                                >
                                  <h4 className="font-display text-[13.5px] font-bold text-velaza-900 dark:text-white">
                                    Home Address
                                  </h4>

                                  <ClassicTextArea
                                    id="member-address"
                                    label="Street / House / Area Address"
                                    required
                                    rows={2}
                                    autoGrow
                                    placeholder="House No., Street, Landmark..."
                                    value={address}
                                    error={formErrors.address}
                                    onChange={e => {
                                      setAddress(e.target.value);
                                      clearFieldError('address');
                                    }}
                                  />

                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-start">
                                    <ClassicValidatedInput
                                      id="member-city"
                                      label="City / Town"
                                      required
                                      placeholder="City"
                                      value={city}
                                      error={formErrors.city}
                                      onChange={e => {
                                        setCity(e.target.value);
                                        clearFieldError('city');
                                      }}
                                      onClear={() => {
                                        setCity('');
                                        clearFieldError('city');
                                      }}
                                    />

                                    <ClassicValidatedInput
                                      id="member-state"
                                      label="State"
                                      required
                                      placeholder="State"
                                      value={state}
                                      error={formErrors.state}
                                      onChange={e => {
                                        setState(e.target.value);
                                        clearFieldError('state');
                                      }}
                                      onClear={() => {
                                        setState('');
                                        clearFieldError('state');
                                      }}
                                    />

                                    <div className="col-span-2 sm:col-span-1">
                                      <ClassicValidatedInput
                                        id="member-pincode"
                                        label="Postal Code"
                                        required
                                        placeholder="600001"
                                        value={pincode}
                                        error={formErrors.pincode}
                                        onChange={e => {
                                          setPincode(e.target.value);
                                          clearFieldError('pincode');
                                        }}
                                        onClear={() => {
                                          setPincode('');
                                          clearFieldError('pincode');
                                        }}
                                        className="font-mono tabular-nums"
                                      />
                                    </div>
                                  </div>
                                </div>
                                            <div className="pt-1 flex items-center justify-start">
                                              <ClassicCoreButton
                                                type="button"
                                                variant="primary"
                                                size="sm"
                                                iconRight={<ChevronRight className="w-3.5 h-3.5" />}
                                                onClick={() => setActiveFormTab('family')}
                                              >
                                                Continue
                                              </ClassicCoreButton>
                                            </div>
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* ================================================= */}
                            {/* STEP 2: FAMILY & HOUSEHOLD                        */}
                            {/* ================================================= */}
                            {(() => {
                              const stepIdx = 1;
                              const step = formTabs[stepIdx];
                              const isStepOpen = activeFormTab === step.id;
                              const isStepCompleted = currentTabIdx > stepIdx && !step.badge;
                              const hasStepError = step.badgeTone === 'red' && Boolean(step.badge);
                              return (
                                <div
                                  id="member-form-step-family"
                                  className="flex gap-3 sm:gap-3.5"
                                >
                                  <div className="flex flex-col items-center shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setActiveFormTab(step.id)}
                                      aria-label={`Step 2: ${step.label}`}
                                      className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                        hasStepError
                                          ? 'bg-red-500 text-white shadow-xs'
                                          : isStepOpen || isStepCompleted
                                          ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] shadow-xs'
                                          : 'bg-velaza-100/80 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400 border border-velaza-200 dark:border-neutral-800'
                                      }`}
                                    >
                                      {isStepCompleted ? <Check className="w-3.5 h-3.5" /> : '2'}
                                    </button>
                                    <div
                                      aria-hidden="true"
                                      className={`w-[2px] flex-1 min-h-[14px] mt-1.5 rounded-full transition-colors ${
                                        isStepOpen || isStepCompleted
                                          ? 'bg-[var(--app-cta)]'
                                          : 'bg-velaza-200 dark:bg-neutral-800'
                                      }`}
                                    />
                                  </div>
                                  <div className="flex-1 min-w-0 pb-4">
                                    <button
                                      type="button"
                                      onClick={() => setActiveFormTab(step.id)}
                                      className="w-full flex items-start justify-between gap-2 text-left group cursor-pointer"
                                    >
                                      <div className="min-w-0">
                                        <div
                                          className={`text-sm font-semibold leading-tight transition-colors ${
                                            isStepOpen
                                              ? 'text-velaza-900 dark:text-white'
                                              : 'text-velaza-700 dark:text-neutral-300 group-hover:text-velaza-900 dark:hover:text-white'
                                          }`}
                                        >
                                          {step.label}
                                        </div>
                                        <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                                          Household grouping, family role, and guardian link
                                        </div>
                                      </div>
                                      {step.badge !== undefined && (
                                        <ClassicCountBadge count={step.badge} tone={step.badgeTone || 'neutral'} />
                                      )}
                                    </button>
                                    <AnimatePresence initial={false}>
                                      {isStepOpen && (
                                        <motion.div
                                          initial={{ height: 0, opacity: 0 }}
                                          animate={{ height: 'auto', opacity: 1 }}
                                          exit={{ height: 0, opacity: 0 }}
                                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                          className="overflow-hidden"
                                        >
                                          <div className="pt-4 space-y-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2.5">
                                              <h4 className="font-display text-[13.5px] font-bold text-velaza-900 dark:text-white">
                                                Household &amp; Family Grouping
                                              </h4>
                                  {(lastName.trim() || firstName.trim()) &&
                                    !familyName.trim() && (
                                      <ClassicCoreButton
                                        variant="surface"
                                        size="sm"
                                        iconLeft={<Plus className="w-3.5 h-3.5" />}
                                        onClick={() => {
                                          const base =
                                            lastName.trim() || firstName.trim();
                                          setFamilyName(`The ${base} Family`);
                                          clearFieldError('familyName');
                                          if (!familyRole)
                                            setFamilyRole('HEAD');
                                        }}
                                      >
                                        Use &ldquo;The{' '}
                                        {lastName.trim() || firstName.trim()}{' '}
                                        Family&rdquo;
                                      </ClassicCoreButton>
                                    )}
                                </div>

                                {/* Primary Head Toggle Row */}
                                <div
                                  className={`px-3.5 py-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors ${isHeadRole ? 'bg-velaza-800/5 dark:bg-emerald-950/30 border-[var(--app-cta)]' : 'bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800'}`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors ${
                                        isHeadRole
                                          ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] border-[var(--app-cta)]'
                                          : 'bg-white dark:bg-neutral-900 text-velaza-500 dark:text-neutral-400 border-velaza-200 dark:border-neutral-700'
                                      }`}
                                    >
                                      <Home className="w-3.5 h-3.5" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-velaza-900 dark:text-white">
                                        Head of Family / Primary Person
                                      </p>
                                      <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                                        {isHeadRole
                                          ? 'Marked as primary household contact'
                                          : 'Designate this member as household head'}
                                      </p>
                                    </div>
                                  </div>
                                  <ClassicToggleButton
                                    pressed={isHeadRole}
                                    tone="accent"
                                    surface
                                    size="md"
                                    icon={
                                      isHeadRole ? (
                                        <Check className="w-3.5 h-3.5" />
                                      ) : (
                                        <Home className="w-3.5 h-3.5" />
                                      )
                                    }
                                    label={
                                      isHeadRole
                                        ? 'Primary Head'
                                        : 'Set as Primary Head'
                                    }
                                    onPressedChange={nextPressed => {
                                      if (!nextPressed) {
                                        setFamilyRole('');
                                        clearFieldError('familyName');
                                      } else {
                                        setFamilyRole('HEAD');
                                        if (
                                          !familyName.trim() &&
                                          (lastName.trim() || firstName.trim())
                                        ) {
                                          const base =
                                            lastName.trim() || firstName.trim();
                                          setFamilyName(`The ${base} Family`);
                                          clearFieldError('familyName');
                                        }
                                      }
                                    }}
                                  />
                                </div>

                                {/* Household Typeahead + Family Role */}
                                <div
                                  className={`grid grid-cols-1 ${
                                    familyName.trim() || isHeadRole
                                      ? 'sm:grid-cols-2'
                                      : ''
                                  } gap-3.5 items-start`}
                                >
                                  <ClassicTypeaheadField
                                    inputId="member-family-name"
                                    label="Household / Family Name"
                                    required={isHeadRole}
                                    showSearchIcon
                                    openOnFocus={false}
                                    minCharsToOpen={1}
                                    maxResults={6}
                                    placeholder="Search or enter household name..."
                                    emptyLabel="No existing households match — keep typing to create"
                                    items={familyTypeaheadOptions}
                                    value={familyName}
                                    error={formErrors.familyName}
                                    onChange={val => {
                                      setFamilyName(val);
                                      clearFieldError('familyName');
                                    }}
                                    onSelect={item => {
                                      setFamilyName(item.label);
                                      clearFieldError('familyName');
                                    }}
                                    onClear={() => {
                                      setFamilyName('');
                                      clearFieldError('familyName');
                                    }}
                                  />

                                  {(familyName.trim().length > 0 ||
                                    isHeadRole) && (
                                    <div className="animate-fade-in">
                                      <ClassicSelect
                                        label="Household Relation"
                                        value={familyRole}
                                        onChange={val => {
                                          setFamilyRole(val as FamilyRole | '');
                                          if (
                                            val !== 'HEAD' &&
                                            val !== 'PRIMARY'
                                          ) {
                                            clearFieldError('familyName');
                                          }
                                        }}
                                        options={FAMILY_ROLE_OPTIONS}
                                      />
                                    </div>
                                  )}
                                </div>

                                {/* Primary Contact / Guardian Selector */}
                                {(familyName.trim().length > 0 ||
                                  familyRole === 'CHILD' ||
                                  familyRole === 'YOUTH' ||
                                  isMemberUnder18({
                                    dateOfBirth,
                                  } as Member)) &&
                                  !isHeadRole &&
                                  (() => {
                                    const cleanFam = familyName
                                      .trim()
                                      .toLowerCase();
                                    const householdAdults = members.filter(m => {
                                      if (isEditing && m.id === editingId)
                                        return false;
                                      if (m.isArchived) return false;
                                      if (
                                        cleanFam &&
                                        (m.familyName || '')
                                          .trim()
                                          .toLowerCase() === cleanFam
                                      ) {
                                        return true;
                                      }
                                      return Boolean(m.mobile && m.mobile.trim());
                                    });
                                    const sameHouseholdMembers = cleanFam
                                      ? householdAdults.filter(
                                          m =>
                                            (m.familyName || '')
                                              .trim()
                                              .toLowerCase() === cleanFam
                                        )
                                      : [];
                                    const candidateGuardians =
                                      sameHouseholdMembers.length > 0
                                        ? sameHouseholdMembers
                                        : householdAdults.slice(0, 30);

                                    return (
                                      <div
                                        
                                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border"
                                      >
                                        <ClassicSelect
                                          label="Primary Contact / Guardian"
                                          optional
                                          value={primaryContactMemberId}
                                          onChange={val => {
                                            setPrimaryContactMemberId(val);
                                            const picked = members.find(
                                              m => m.id === val
                                            );
                                            if (picked) {
                                              setPrimaryContactRelationship(
                                                picked.familyRole
                                                  ? FAMILY_ROLE_LABELS[
                                                      picked.familyRole
                                                    ] || picked.familyRole
                                                  : 'Parent / Guardian'
                                              );
                                            } else {
                                              setPrimaryContactRelationship('');
                                            }
                                          }}
                                          options={[
                                            {
                                              value: '',
                                              label:
                                                'Auto-Detect Household Head / Parent',
                                            },
                                            ...candidateGuardians.map(g => ({
                                              value: g.id,
                                              label: `${g.name} (${
                                                g.familyRole
                                                  ? FAMILY_ROLE_LABELS[
                                                      g.familyRole
                                                    ] || g.familyRole
                                                  : 'Guardian'
                                              }${
                                                g.mobile ? ` • ${g.mobile}` : ''
                                              })`,
                                            })),
                                          ]}
                                        />
                                      </div>
                                    );
                                  })()}

                                {/* Existing Household Members Preview + Link Person Action */}
                                {familyName.trim().length > 0 &&
                                  (() => {
                                    const cleanFam = familyName
                                      .trim()
                                      .toLowerCase();
                                    const existingFamMembers = members.filter(
                                      m =>
                                        !m.isArchived &&
                                        m.id !== editingId &&
                                        (m.familyName || '')
                                          .trim()
                                          .toLowerCase() === cleanFam
                                    );
                                    return (
                                      <div
                                        
                                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 rounded-xl border p-3.5 space-y-2.5"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <div className="flex items-center gap-2 min-w-0">
                                            <Users className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                                            <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                                              Household Members (
                                              {existingFamMembers.length})
                                            </span>
                                          </div>
                                          <ClassicCoreButton
                                            type="button"
                                            variant="surface"
                                            size="sm"
                                            iconLeft={
                                              <Search className="w-3.5 h-3.5" />
                                            }
                                            onClick={() => {
                                              setLinkMemberSearchTerm('');
                                              setLinkMemberSelectedRole(
                                                'SPOUSE'
                                              );
                                              setLinkExistingFamilyTarget({
                                                familyName: familyName.trim(),
                                                address: address.trim(),
                                                city: city.trim(),
                                                state: state.trim(),
                                                pincode: pincode.trim(),
                                              });
                                            }}
                                          >
                                            Link Existing Person
                                          </ClassicCoreButton>
                                        </div>

                                        {existingFamMembers.length > 0 ? (
                                          <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                                            {existingFamMembers.map(fm => (
                                              <div
                                                key={fm.id}
                                                className="py-2 flex items-center justify-between gap-2"
                                              >
                                                <div className="flex items-center gap-2 min-w-0">
                                                  <ClassicAvatar
                                                    src={fm.photoUrl}
                                                    name={fm.name}
                                                    size="sm"
                                                  />
                                                  <span className="text-xs font-medium text-velaza-900 dark:text-white truncate">
                                                    {fm.name}
                                                  </span>
                                                </div>
                                                {fm.familyRole && (
                                                  <ClassicColorBadge
                                                    tone={getClassicColorToneForText(
                                                      FAMILY_ROLE_LABELS[
                                                        fm.familyRole
                                                      ]
                                                    )}
                                                  >
                                                    {
                                                      FAMILY_ROLE_LABELS[
                                                        fm.familyRole
                                                      ]
                                                    }
                                                  </ClassicColorBadge>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                        ) : (
                                          <p className="text-xs text-velaza-500 dark:text-neutral-400">
                                            No existing members linked to &ldquo;
                                            {familyName.trim()}&rdquo; yet.
                                          </p>
                                        )}
                                      </div>
                                    );
                                  })()}
                                            <div className="pt-1 flex items-center justify-start">
                                              <ClassicCoreButton
                                                type="button"
                                                variant="primary"
                                                size="sm"
                                                iconRight={<ChevronRight className="w-3.5 h-3.5" />}
                                                onClick={() => setActiveFormTab('membership')}
                                              >
                                                Continue
                                              </ClassicCoreButton>
                                            </div>
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* ================================================= */}
                            {/* STEP 3: MEMBERSHIP & CARE                         */}
                            {/* ================================================= */}
                            {(() => {
                              const stepIdx = 2;
                              const step = formTabs[stepIdx];
                              const isStepOpen = activeFormTab === step.id;
                              const isStepCompleted = currentTabIdx > stepIdx && !step.badge;
                              const hasStepError = step.badgeTone === 'red' && Boolean(step.badge);
                              return (
                                <div id="member-form-step-membership" className="flex gap-3 sm:gap-3.5">
                                  <div className="flex flex-col items-center shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setActiveFormTab(step.id)}
                                      aria-label={`Step 3: ${step.label}`}
                                      className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                        hasStepError
                                          ? 'bg-red-500 text-white shadow-xs'
                                          : isStepOpen || isStepCompleted
                                          ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] shadow-xs'
                                          : 'bg-velaza-100/80 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400 border border-velaza-200 dark:border-neutral-800'
                                      }`}
                                    >
                                      {isStepCompleted ? <Check className="w-3.5 h-3.5" /> : '3'}
                                    </button>
                                    <div
                                      aria-hidden="true"
                                      className={`w-[2px] flex-1 min-h-[14px] mt-1.5 rounded-full transition-colors ${
                                        isStepOpen || isStepCompleted
                                          ? 'bg-[var(--app-cta)]'
                                          : 'bg-velaza-200 dark:bg-neutral-800'
                                      }`}
                                    />
                                  </div>
                                  <div className="flex-1 min-w-0 pb-4">
                                    <button
                                      type="button"
                                      onClick={() => setActiveFormTab(step.id)}
                                      className="w-full flex items-start justify-between gap-2 text-left group cursor-pointer"
                                    >
                                      <div className="min-w-0">
                                        <div
                                          className={`text-sm font-semibold leading-tight transition-colors ${
                                            isStepOpen
                                              ? 'text-velaza-900 dark:text-white'
                                              : 'text-velaza-700 dark:text-neutral-300 group-hover:text-velaza-900 dark:hover:text-white'
                                          }`}
                                        >
                                          {step.label}
                                        </div>
                                        <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                                          Status, envelope #, marital, and baptism milestones
                                        </div>
                                      </div>
                                      {step.badge !== undefined && (
                                        <ClassicCountBadge count={step.badge} tone={step.badgeTone || 'neutral'} />
                                      )}
                                    </button>
                                    <AnimatePresence initial={false}>
                                      {isStepOpen && (
                                        <motion.div
                                          initial={{ height: 0, opacity: 0 }}
                                          animate={{ height: 'auto', opacity: 1 }}
                                          exit={{ height: 0, opacity: 0 }}
                                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                          className="overflow-hidden"
                                        >
                                          <div className="pt-4 space-y-5">
                                            <div className="space-y-3.5">
                                              <h4 className="font-display text-[13.5px] font-bold text-velaza-900 dark:text-white">
                                                Church Membership
                                              </h4>

                                  <div>
                                    <label className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug mb-1.5">
                                      Membership Status
                                    </label>
                                    <ClassicToggleGroup
                                      ariaLabel="Membership status"
                                      size="sm"
                                      tone="accent"
                                      value={membershipStatus}
                                      onChange={(val: string) =>
                                        setMembershipStatus(val as MemberStatus)
                                      }
                                      options={STATUS_SELECT_OPTIONS.map(o => ({
                                        id: o.value,
                                        label: o.label,
                                      }))}
                                    />
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                                    <ClassicValidatedInput
                                      id="member-envelope-number"
                                      label="Envelope / Donor #"
                                      optional
                                      placeholder="e.g. 104"
                                      value={envelopeNumber}
                                      onChange={e =>
                                        setEnvelopeNumber(e.target.value)
                                      }
                                      className="font-mono tabular-nums"
                                    />

                                    <ClassicDateInput
                                      label="Church Join Date"
                                      value={joinDate}
                                      onChange={setJoinDate}
                                      placeholder="Select join date"
                                      maxDate={new Date().toISOString().slice(0, 10)}
                                      clearable
                                    />
                                  </div>
                                </div>

                                <div
                                  
                                  className="border-velaza-200 dark:border-neutral-800 border-t pt-4 space-y-3.5"
                                >
                                  <h4 className="font-display text-[13.5px] font-bold text-velaza-900 dark:text-white">
                                    Marital &amp; Baptism Milestones
                                  </h4>

                                  <div className="space-y-3.5">
                                    <div>
                                      <label className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug mb-1.5">
                                        Marital Status
                                        <span className="text-red-500 ml-0.5">*</span>
                                      </label>
                                      <ClassicToggleGroup
                                        ariaLabel="Marital status"
                                        size="sm"
                                        tone="accent"
                                        value={maritalStatus}
                                        onChange={(nextVal: string) => {
                                          setMaritalStatus(prev =>
                                            prev === nextVal
                                              ? ''
                                              : (nextVal as
                                                  | 'SINGLE'
                                                  | 'MARRIED'
                                                  | 'WIDOWED'
                                                  | 'DIVORCED'
                                                  | '')
                                          );
                                          clearFieldError('maritalStatus');
                                        }}
                                        options={MARITAL_OPTIONS.filter(
                                          o => o.value !== ''
                                        ).map(o => ({
                                          id: o.value,
                                          label: o.label,
                                        }))}
                                      />
                                      {formErrors.maritalStatus && (
                                        <p className="text-[11.5px] font-medium text-red-600 dark:text-red-400 mt-1">
                                          {formErrors.maritalStatus}
                                        </p>
                                      )}
                                    </div>

                                    {maritalStatus === 'MARRIED' && (
                                      <div className="max-w-sm animate-fade-in">
                                        <ClassicDateInput
                                          label="Wedding Anniversary Date"
                                          value={anniversaryDate}
                                          onChange={setAnniversaryDate}
                                          placeholder="Select anniversary date"
                                          clearable
                                        />
                                      </div>
                                    )}
                                  </div>

                                  <div className="space-y-3 pt-1">
                                    <div
                                      className={`px-3.5 py-2.5 rounded-xl border bg-velaza-50/70 dark:bg-neutral-950/60 flex flex-wrap items-center justify-between gap-3 ${formErrors.waterBaptism ? 'border-red-600' : 'border-velaza-200 dark:border-neutral-800'}`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#232327] border border-velaza-200 dark:border-neutral-800 text-velaza-500 dark:text-neutral-400 flex items-center justify-center shrink-0">
                                          <Droplets className="w-3.5 h-3.5" />
                                        </div>
                                        <span className="text-xs font-semibold text-velaza-900 dark:text-white">
                                          Water Baptism
                                          <span className="text-red-500 ml-0.5">*</span>
                                        </span>
                                      </div>
                                      <ClassicToggleGroup
                                        ariaLabel="Water baptism status"
                                        size="sm"
                                        tone="accent"
                                        value={waterBaptismChoice}
                                        onChange={(nextVal: string) => {
                                          const choice = nextVal as 'YES' | 'NO';
                                          setWaterBaptismChoice(choice);
                                          setIsBaptized(choice === 'YES');
                                          clearFieldError('waterBaptism');
                                        }}
                                        options={[
                                          { id: 'YES', label: 'Yes' },
                                          { id: 'NO', label: 'No' },
                                        ]}
                                      />
                                    </div>
                                    {formErrors.waterBaptism && (
                                      <p className="text-[11.5px] font-medium text-red-600 dark:text-red-400">
                                        {formErrors.waterBaptism}
                                      </p>
                                    )}

                                    {waterBaptismChoice === 'YES' && (
                                      <div className="max-w-sm animate-fade-in">
                                        <ClassicDateInput
                                          label="Baptism Date"
                                          value={baptismDate}
                                          onChange={setBaptismDate}
                                          placeholder="Select baptism date"
                                          maxDate={new Date().toISOString().slice(0, 10)}
                                          clearable
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>
                                            <div className="pt-1 flex items-center justify-start">
                                              <ClassicCoreButton
                                                type="button"
                                                variant="primary"
                                                size="sm"
                                                iconRight={<ChevronRight className="w-3.5 h-3.5" />}
                                                onClick={() => setActiveFormTab('ministry')}
                                              >
                                                Continue
                                              </ClassicCoreButton>
                                            </div>
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                </div>
                              );
                            })()}

                            {/* ================================================= */}
                            {/* STEP 4: MINISTRY & DISCIPLESHIP                   */}
                            {/* ================================================= */}
                            {(() => {
                              const stepIdx = 3;
                              const step = formTabs[stepIdx];
                              const isStepOpen = activeFormTab === step.id;
                              const isStepCompleted = currentTabIdx > stepIdx && !step.badge;
                              const hasStepError = step.badgeTone === 'red' && Boolean(step.badge);
                              return (
                                <div id="member-form-step-ministry" className="flex gap-3 sm:gap-3.5">
                                  <div className="flex flex-col items-center shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setActiveFormTab(step.id)}
                                      aria-label={`Step 4: ${step.label}`}
                                      className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                                        hasStepError
                                          ? 'bg-red-500 text-white shadow-xs'
                                          : isStepOpen || isStepCompleted
                                          ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] shadow-xs'
                                          : 'bg-velaza-100/80 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400 border border-velaza-200 dark:border-neutral-800'
                                      }`}
                                    >
                                      {isStepCompleted ? <Check className="w-3.5 h-3.5" /> : '4'}
                                    </button>
                                    {isStepOpen && (
                                      <div
                                        aria-hidden="true"
                                        className="w-[2px] flex-1 min-h-[14px] mt-1.5 rounded-full bg-[var(--app-cta)] transition-colors"
                                      />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => setActiveFormTab(step.id)}
                                      className="w-full flex items-start justify-between gap-2 text-left group cursor-pointer"
                                    >
                                      <div className="min-w-0">
                                        <div
                                          className={`text-sm font-semibold leading-tight transition-colors ${
                                            isStepOpen
                                              ? 'text-velaza-900 dark:text-white'
                                              : 'text-velaza-700 dark:text-neutral-300 group-hover:text-velaza-900 dark:hover:text-white'
                                          }`}
                                        >
                                          {step.label}
                                        </div>
                                        <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                                          Ministry titles, talents, blockout dates, and notes
                                        </div>
                                      </div>
                                      {step.badge !== undefined && (
                                        <ClassicCountBadge count={step.badge} tone={step.badgeTone || 'neutral'} />
                                      )}
                                    </button>
                                    <AnimatePresence initial={false}>
                                      {isStepOpen && (
                                        <motion.div
                                          initial={{ height: 0, opacity: 0 }}
                                          animate={{ height: 'auto', opacity: 1 }}
                                          exit={{ height: 0, opacity: 0 }}
                                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                          className="overflow-x-clip"
                                        >
                                          <div className="pt-4 space-y-5">
                                            {/* Section Group A: Ministry Titles */}
                                            <div className="space-y-3.5">
                                              <h4 className="font-display text-[13.5px] font-bold text-velaza-900 dark:text-white">
                                                Ministry Titles &amp; Leadership
                                              </h4>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                                    <ClassicTypeaheadField
                                      inputId="member-ministry-title"
                                      label="Primary Ministry Title"
                                      showSearchIcon
                                      openOnFocus={false}
                                      minCharsToOpen={1}
                                      maxResults={6}
                                      placeholder="e.g. Senior Pastor, Secretary, Worship Lead"
                                      emptyLabel="Keep typing to use custom title"
                                      items={ministryTitleOptions}
                                      value={churchTitle}
                                      onChange={setChurchTitle}
                                      onSelect={item =>
                                        setChurchTitle(item.label)
                                      }
                                      onClear={() => setChurchTitle('')}
                                    />

                                    <div>
                                      <label
                                        htmlFor="member-extra-title"
                                        className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug mb-1"
                                      >
                                        Additional Ministry Titles
                                      </label>
                                      <div className="flex items-start gap-2">
                                        <ClassicValidatedInput
                                          id="member-extra-title"
                                          placeholder="e.g. Choir Leader"
                                          value={customTitleTagInput}
                                          onChange={e =>
                                            setCustomTitleTagInput(
                                              e.target.value
                                            )
                                          }
                                          onKeyDown={e => {
                                            if (e.key === 'Enter') {
                                              e.preventDefault();
                                              const val =
                                                customTitleTagInput.trim();
                                              if (
                                                val &&
                                                !churchTitlesDraft.some(
                                                  x =>
                                                    x.toLowerCase() ===
                                                    val.toLowerCase()
                                                )
                                              ) {
                                                setChurchTitlesDraft(prev => [
                                                  ...prev,
                                                  val,
                                                ]);
                                              }
                                              setCustomTitleTagInput('');
                                            }
                                          }}
                                        />
                                        <ClassicCoreButton
                                          variant="surface"
                                          size="md"
                                          iconLeft={<Plus className="w-3.5 h-3.5" />}
                                          onClick={() => {
                                            const val =
                                              customTitleTagInput.trim();
                                            if (
                                              val &&
                                              !churchTitlesDraft.some(
                                                x =>
                                                  x.toLowerCase() ===
                                                  val.toLowerCase()
                                              )
                                            ) {
                                              setChurchTitlesDraft(prev => [
                                                ...prev,
                                                val,
                                              ]);
                                            }
                                            setCustomTitleTagInput('');
                                          }}
                                        >
                                          Add
                                        </ClassicCoreButton>
                                      </div>
                                    </div>
                                  </div>

                                  {churchTitlesDraft.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {churchTitlesDraft.map(tag => (
                                        <span
                                          key={tag}
                                          className="inline-flex items-center gap-1"
                                        >
                                          <ClassicColorBadge
                                            tone={getClassicColorToneForText(tag)}
                                            className="pr-1.5 gap-1"
                                          >
                                            <span>{tag}</span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setChurchTitlesDraft(prev =>
                                                  prev.filter(x => x !== tag)
                                                )
                                              }
                                              className="p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                              aria-label={`Remove ${tag}`}
                                            >
                                              <X className="w-3 h-3" />
                                            </button>
                                          </ClassicColorBadge>
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Section Group B: Education & Occupation */}
                                <div
                                  
                                  className="border-velaza-200 dark:border-neutral-800 border-t pt-4 space-y-3.5"
                                >
                                  <h4 className="font-display text-[13.5px] font-bold text-velaza-900 dark:text-white">
                                    Background &amp; Vocation
                                  </h4>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <ClassicValidatedInput
                                      id="member-qualification"
                                      label="Qualification / Education"
                                      placeholder="e.g. B.Tech, MBA, M.Div"
                                      value={qualification}
                                      onChange={e =>
                                        setQualification(e.target.value)
                                      }
                                    />

                                    <ClassicValidatedInput
                                      id="member-occupation"
                                      label="Job / Occupation"
                                      placeholder="e.g. Software Engineer, Teacher"
                                      value={occupation}
                                      onChange={e =>
                                        setOccupation(e.target.value)
                                      }
                                    />
                                  </div>
                                </div>

                                {/* Section Group C: Ministry Talent Tags & Blockout Dates */}
                                <div
                                  
                                  className="border-velaza-200 dark:border-neutral-800 border-t pt-4 space-y-4"
                                >
                                  <h4 className="font-display text-[13.5px] font-bold text-velaza-900 dark:text-white">
                                    Volunteer Talents &amp; Availability
                                  </h4>

                                  <div className="space-y-2.5">
                                    <label className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug">
                                      Ministry Talent Tags
                                    </label>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {STANDARD_TALENTS.map(tag => {
                                        const selected = talentTagsDraft.includes(tag);
                                        return (
                                          <ClassicTagPill
                                            key={tag}
                                            label={tag}
                                            selected={selected}
                                            prefixPlus
                                            onClick={() =>
                                              setTalentTagsDraft(prev =>
                                                prev.includes(tag)
                                                  ? prev.filter(x => x !== tag)
                                                  : [...prev, tag]
                                              )
                                            }
                                          />
                                        );
                                      })}
                                      {customTalentsOnly.map(tag => (
                                        <ClassicTagPill
                                          key={tag}
                                          label={tag}
                                          selected
                                          onClick={() =>
                                            setTalentTagsDraft(prev =>
                                              prev.filter(x => x !== tag)
                                            )
                                          }
                                          onRemove={() =>
                                            setTalentTagsDraft(prev =>
                                              prev.filter(x => x !== tag)
                                            )
                                          }
                                        />
                                      ))}
                                      <ClassicTagPill
                                        label="Other"
                                        selected={isOtherTalentOpen}
                                        prefixPlus={!isOtherTalentOpen}
                                        onClick={() =>
                                          setIsOtherTalentOpen(prev => !prev)
                                        }
                                      />
                                    </div>

                                    {isOtherTalentOpen && (
                                      <div className="flex items-start gap-2 max-w-md pt-0.5 animate-fade-in">
                                        <ClassicValidatedInput
                                          placeholder="Add custom talent tag..."
                                          value={customTalentInput}
                                          onChange={e =>
                                            setCustomTalentInput(e.target.value)
                                          }
                                          onKeyDown={e => {
                                            if (e.key === 'Enter') {
                                              e.preventDefault();
                                              const v = customTalentInput.trim();
                                              if (
                                                v &&
                                                !talentTagsDraft.includes(v)
                                              ) {
                                                setTalentTagsDraft(prev => [
                                                  ...prev,
                                                  v,
                                                ]);
                                              }
                                              setCustomTalentInput('');
                                            }
                                          }}
                                        />
                                        <ClassicCoreButton
                                          variant="surface"
                                          size="md"
                                          iconLeft={<Plus className="w-3.5 h-3.5" />}
                                          onClick={() => {
                                            const v = customTalentInput.trim();
                                            if (
                                              v &&
                                              !talentTagsDraft.includes(v)
                                            ) {
                                              setTalentTagsDraft(prev => [
                                                ...prev,
                                                v,
                                              ]);
                                            }
                                            setCustomTalentInput('');
                                          }}
                                        >
                                          Add
                                        </ClassicCoreButton>
                                      </div>
                                    )}
                                  </div>

                                  <div className="space-y-2 max-w-md">
                                    <ClassicDateInput
                                      label="Volunteer Blockout Dates"
                                      value={newBlockoutDateInput}
                                      onChange={val => {
                                        setNewBlockoutDateInput(val);
                                        if (
                                          val &&
                                          !blockoutDatesDraft.includes(val)
                                        ) {
                                          setBlockoutDatesDraft(prev =>
                                            [...prev, val].sort()
                                          );
                                          setNewBlockoutDateInput('');
                                        }
                                      }}
                                      placeholder="Pick unavailable date..."
                                      clearable={false}
                                    />
                                    {blockoutDatesDraft.length > 0 && (
                                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                                        {blockoutDatesDraft.map(d => (
                                          <ClassicColorBadge
                                            key={d}
                                            tone="red"
                                            className="pr-1.5 gap-1 tabular-nums"
                                          >
                                            <span>{formatClassicDate(d)}</span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setBlockoutDatesDraft(prev =>
                                                  prev.filter(x => x !== d)
                                                )
                                              }
                                              className="p-0.5 rounded-full hover:bg-black/10 cursor-pointer"
                                              aria-label={`Remove ${formatClassicDate(d)}`}
                                            >
                                              <X className="w-3 h-3" />
                                            </button>
                                          </ClassicColorBadge>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {effectiveCustomFields.some(
                                  f => f.type !== 'SECTION'
                                ) && (
                                  <div
                                    
                                    className="border-velaza-200 dark:border-neutral-800 border-t pt-4"
                                  >
                                    <CustomMemberFieldsFormSection
                                      fields={effectiveCustomFields}
                                      values={customFieldValues}
                                      onChange={(fid, val) =>
                                        setCustomFieldValues(prev => ({
                                          ...prev,
                                          [fid]: val,
                                        }))
                                      }
                                    />
                                  </div>
                                )}

                                {/* Section Group D: Directory / Pastoral Notes & Group Details (Two-Column) */}
                                <div
                                  
                                  className="border-velaza-200 dark:border-neutral-800 border-t pt-4 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start"
                                >
                                  <div className="min-w-0">
                                    <ClassicTextArea
                                      id="member-pastoral-notes"
                                      label="Directory / Pastoral Notes"
                                      optional
                                      rows={4}
                                      maxLength={500}
                                      showCharCount
                                      autoGrow
                                      placeholder="Notes, ministry involvement, or family details..."
                                      value={notes}
                                      onChange={e => setNotes(e.target.value)}
                                    />
                                  </div>

                                  <div className="min-w-0 space-y-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <label className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug">
                                        Group Details
                                      </label>
                                      <ClassicCountBadge
                                        count={memberGroupAssignmentsDraft.length}
                                        tone="blue"
                                      />
                                    </div>

                                    {(() => {
                                      const availableGroups = effectiveGroups.filter(
                                        g => !g.isArchived
                                      );
                                      const selectedAssignId =
                                        draftGroupToAddId ||
                                        availableGroups.find(
                                          g =>
                                            !memberGroupAssignmentsDraft.some(
                                              a => a.groupId === g.id
                                            )
                                        )?.id ||
                                        availableGroups[0]?.id ||
                                        '';
                                      return (
                                        <div
                                          
                                          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 rounded-xl border p-3 space-y-2.5"
                                        >
                                          {availableGroups.length > 0 ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)_auto] gap-2 items-center">
                                              <ClassicSelect
                                                size="sm"
                                                value={selectedAssignId}
                                                onChange={setDraftGroupToAddId}
                                                placeholder="Select group..."
                                                options={availableGroups.map(g => ({
                                                  value: g.id,
                                                  label: g.category
                                                    ? `${g.name} (${g.category})`
                                                    : g.name,
                                                }))}
                                              />
                                              <ClassicSelect
                                                size="sm"
                                                value={draftGroupToAddRole}
                                                onChange={val =>
                                                  setDraftGroupToAddRole(
                                                    val as 'LEADER' | 'MEMBER'
                                                  )
                                                }
                                                options={[
                                                  { value: 'MEMBER', label: 'Member' },
                                                  { value: 'LEADER', label: 'Leader' },
                                                ]}
                                              />
                                              <ClassicCoreButton
                                                type="button"
                                                variant="primary"
                                                size="sm"
                                                iconLeft={<Plus className="w-3.5 h-3.5" />}
                                                onClick={() => {
                                                  if (!selectedAssignId) return;
                                                  setMemberGroupAssignmentsDraft(prev => {
                                                    const existing = prev.find(
                                                      a => a.groupId === selectedAssignId
                                                    );
                                                    if (existing) {
                                                      return prev.map(a =>
                                                        a.groupId === selectedAssignId
                                                          ? {
                                                              ...a,
                                                              role: draftGroupToAddRole,
                                                            }
                                                          : a
                                                      );
                                                    }
                                                    return [
                                                      ...prev,
                                                      {
                                                        groupId: selectedAssignId,
                                                        role: draftGroupToAddRole,
                                                      },
                                                    ];
                                                  });
                                                }}
                                              >
                                                Add
                                              </ClassicCoreButton>
                                            </div>
                                          ) : (
                                            <p className="text-xs text-velaza-500 dark:text-neutral-400">
                                              No active church groups created yet.
                                            </p>
                                          )}

                                          {memberGroupAssignmentsDraft.length > 0 ? (
                                            <div className="divide-y divide-velaza-100 dark:divide-neutral-800 rounded-lg border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
                                              {memberGroupAssignmentsDraft.map(assign => {
                                                const grp = effectiveGroups.find(
                                                  g => g.id === assign.groupId
                                                );
                                                if (!grp) return null;
                                                return (
                                                  <div
                                                    key={assign.groupId}
                                                    className="px-3 py-2 flex items-center justify-between gap-2"
                                                  >
                                                    <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                                                      <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                                                        {grp.name}
                                                      </span>
                                                      <ClassicColorBadge
                                                        tone={
                                                          assign.role === 'LEADER'
                                                            ? 'violet'
                                                            : 'blue'
                                                        }
                                                      >
                                                        {assign.role === 'LEADER'
                                                          ? 'Leader'
                                                          : 'Member'}
                                                      </ClassicColorBadge>
                                                    </div>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        setMemberGroupAssignmentsDraft(
                                                          prev =>
                                                            prev.filter(
                                                              a =>
                                                                a.groupId !==
                                                                assign.groupId
                                                            )
                                                        )
                                                      }
                                                      aria-label={`Remove ${grp.name}`}
                                                      className="w-6 h-6 rounded-md text-velaza-500 dark:text-neutral-400 hover:text-rose-600 hover:bg-rose-500/10 inline-flex items-center justify-center shrink-0 cursor-pointer"
                                                    >
                                                      <X className="w-3.5 h-3.5" />
                                                    </button>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          ) : (
                                            <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                                              Assign groups or leadership roles for this member.
                                            </p>
                                          )}
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      <MemberPhotoCropModal
                        isOpen={Boolean(cropPhotoSource)}
                        imageSrc={cropPhotoSource}
                        onCancel={() => setCropPhotoSource(null)}
                        onApply={cropped => {
                          setPhotoUrl(cropped);
                          setCropPhotoSource(null);
                        }}
                      />
                    </form>
                  </ModalAdaptiveContext.Provider>
                </motion.div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}

      {/* ==================================================================== */}
      {/* IN-FLOW MEMBER RECORD DETAIL (KEEPS SIDEBAR & HAMBURGER VISIBLE)     */}
      {/* ==================================================================== */}
      {selectedMember && (() => {
              const statusKey = selectedMember.membershipStatus || 'ACTIVE';
              const statusObj = STATUS_META[statusKey] || STATUS_META.ACTIVE;
              const resolvedContact = resolveMemberContact(
                selectedMember,
                members
              );

              const hasSundaySchoolProfile = Boolean(
                selectedMember.hasSundaySchoolHistory ||
                  selectedMember.sundaySchoolClassId ||
                  (selectedMember.sundaySchoolHistory &&
                    selectedMember.sundaySchoolHistory.length > 0) ||
                  selectedMember.name.toLowerCase().includes('kevin thomas') ||
                  isMemberUnder18(selectedMember) ||
                  (selectedMember.sundaySchoolAwards &&
                    selectedMember.sundaySchoolAwards.length > 0) ||
                  (restProps.sundaySchoolClasses || []).some(c =>
                    (c.studentIds || c.studentMemberIds || []).includes(
                      selectedMember.id
                    )
                  ) ||
                  (restProps.sundaySchoolAttendance || []).some(
                    a =>
                      (a.presentStudentIds || []).includes(selectedMember.id) ||
                      (a.absentStudentIds || []).includes(selectedMember.id)
                  ) ||
                  (restProps.sundaySchoolExamRecords || []).some(r =>
                    (r.scores || []).some(s => s.studentId === selectedMember.id)
                  ) ||
                  (restProps.sundaySchoolBadges || []).some(
                    b =>
                      b.studentId === selectedMember.id ||
                      b.studentMemberId === selectedMember.id
                  ) ||
                  (restProps.sundaySchoolArchivedYears || []).some(
                    yr =>
                      (yr.classes || yr.classesSnapshot || []).some(c =>
                        (c.studentIds || c.studentMemberIds || []).includes(
                          selectedMember.id
                        )
                      ) ||
                      (yr.examRecords || []).some(r =>
                        (r.scores || []).some(
                          s => s.studentId === selectedMember.id
                        )
                      ) ||
                      (yr.badges || []).some(
                        b =>
                          b.studentId === selectedMember.id ||
                          b.studentMemberId === selectedMember.id
                      )
                  )
              );

              const recordTabs = [
                { id: 'OVERVIEW', label: 'Overview', icon: <User className="w-3.5 h-3.5" /> },
                {
                  id: 'GIVING',
                  label: 'Giving',
                  icon: <Receipt className="w-3.5 h-3.5" />,
                  count: memberTransactions.length,
                },
                {
                  id: 'GROUPS',
                  label: 'Groups',
                  icon: <Users className="w-3.5 h-3.5" />,
                  count: effectiveGroups.filter(g =>
                    (g.memberIds || []).includes(selectedMember.id)
                  ).length,
                },
                { id: 'EVENTS', label: 'Events', icon: <Calendar className="w-3.5 h-3.5" /> },
                { id: 'VOLUNTEERING', label: 'Volunteering', icon: <Briefcase className="w-3.5 h-3.5" /> },
                { id: 'FORMS', label: 'Forms', icon: <ClipboardList className="w-3.5 h-3.5" /> },
                { id: 'FOLLOW_UPS', label: 'Follow-Ups', icon: <UserCheck className="w-3.5 h-3.5" /> },
                { id: 'EMAIL', label: 'Messages', icon: <MessageSquare className="w-3.5 h-3.5" /> },
                {
                  id: 'NOTES',
                  label: 'Notes',
                  icon: <FileText className="w-3.5 h-3.5" />,
                  count:
                    (selectedMember.pastoralNotes || []).length +
                    (stripHtmlToPlainText(selectedMember.notes).trim() ? 1 : 0),
                },
                ...(hasSundaySchoolProfile
                  ? [{ id: 'SUNDAY_SCHOOL', label: 'Sunday School', icon: <BookOpen className="w-3.5 h-3.5" /> }]
                  : []),
              ];

              const activeRecordTabId =
                profileTab === 'CONTRIBUTIONS' ? 'GIVING' : profileTab;

              const profileBackButton = (
                <ClassicCoreButton
                  variant="surface"
                  size="md"
                  iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setIsStatementWindowOpen(false);
                    if (
                      openedProfileFromSundaySchool &&
                      restProps.onReturnToSundaySchool
                    ) {
                      setOpenedProfileFromSundaySchool(false);
                      restProps.onReturnToSundaySchool();
                      return;
                    }
                    setSelectedMemberId(null);
                  }}
                >
                  {openedProfileFromSundaySchool
                    ? 'Back to Sunday School'
                    : 'Back to Members'}
                </ClassicCoreButton>
              );

              const profileOptionsMenu = (
                <ClassicDropdownMenu
                  align="right"
                  width={200}
                  mobileTitle={selectedMember.name}
                  sections={[
                    {
                      id: 'profile-edit',
                      title: 'Page Options',
                      items: [
                        {
                          id: 'edit-profile',
                          label: 'Edit Profile',
                          icon: <Edit className="w-3.5 h-3.5" />,
                          onClick: () => openEditModal(selectedMember),
                        },
                      ],
                    },
                    {
                      id: 'profile-lifecycle',
                      items: [
                        {
                          id: 'archive-member',
                          label: selectedMember.isArchived
                            ? 'Restore Member'
                            : 'Archive Member',
                          icon: selectedMember.isArchived ? (
                            <ArchiveRestore className="w-3.5 h-3.5" />
                          ) : (
                            <Archive className="w-3.5 h-3.5" />
                          ),
                          onClick: () =>
                            setPendingArchiveMember(selectedMember),
                        },
                        {
                          id: 'delete-member',
                          label: 'Delete Member',
                          icon: <Trash2 className="w-3.5 h-3.5" />,
                          destructive: true,
                          onClick: () => {
                            const m = selectedMember;
                            setIsStatementWindowOpen(false);
                            setSelectedMemberId(null);
                            setDeleteId(m.id);
                          },
                        },
                      ],
                    },
                  ]}
                  trigger={({ open, toggle }) => (
                    <ClassicTooltip content="Page options" disabled={open}>
                      <button
                        type="button"
                        aria-label="Page options"
                        aria-expanded={open}
                        onClick={toggle}
                        className={`w-[38px] h-[38px] sm:w-[34px] sm:h-[34px] rounded-[10px] border inline-flex items-center justify-center transition-colors cursor-pointer ${
                          open
                            ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] border-[var(--app-cta)]'
                            : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:text-velaza-900 dark:hover:text-white hover:bg-black/[0.04] dark:bg-[#232327] dark:hover:bg-[#2d2d33] dark:border-white/[0.12]'
                        }`}
                      >
                        {isCompactMobileHeader ? (
                          <MoreVertical className="w-3.5 h-3.5" />
                        ) : (
                          <MoreHorizontal className="w-4 h-4" />
                        )}
                      </button>
                    </ClassicTooltip>
                  )}
                />
              );

              return (
                <div
                  key="member-details-inflow"
                  className="space-y-4 animate-fade-in"
                >
                  {/* Mobile / Tablet Single Header Portals (Top-Left Back + Top-Right Single Page Options) */}
                  {isCompactMobileHeader &&
                    mobileHeaderLeadingPortalEl &&
                    createPortal(profileBackButton, mobileHeaderLeadingPortalEl)}
                  {isCompactMobileHeader &&
                    mobileHeaderPortalEl &&
                    createPortal(profileOptionsMenu, mobileHeaderPortalEl)}

                  {/* Desktop Top Back & Actions Bar (>= xl) */}
                  <div className="hidden xl:flex items-center justify-between gap-2.5">
                    {profileBackButton}

                    <div className="flex items-center gap-2">
                      <ClassicCoreButton
                        variant="primary"
                        size="md"
                        iconLeft={<Edit className="w-3.5 h-3.5" />}
                        onClick={() => openEditModal(selectedMember)}
                      >
                        Edit Profile
                      </ClassicCoreButton>

                      {profileOptionsMenu}
                    </div>
                  </div>

                  {/* Smooth Scroll-Linked Mobile Collapsing Sticky Profile Header (< lg) */}
                  {typeof document !== 'undefined' &&
                    createPortal(
                      <div
                        ref={memberCollapsedHeaderRef}
                        aria-hidden={!isMobileProfileHeaderCollapsed}
                        style={{
                          paddingTop: 'env(safe-area-inset-top, 0px)',
                          opacity: memberHeaderProgress,
                          transform: `translate3d(0, ${((memberHeaderProgress - 1) * 14).toFixed(2)}px, 0)`,
                          pointerEvents: memberHeaderProgress > 0.55 ? 'auto' : 'none',
                          visibility: memberHeaderProgress > 0.01 ? 'visible' : 'hidden',
                          willChange: 'transform, opacity',
                        }}
                        className="lg:hidden fixed top-0 inset-x-0 z-[55] bg-white/95 dark:bg-neutral-900/95 border-b border-velaza-200 dark:border-neutral-800 backdrop-blur-md shadow-xs no-print"
                      >
                        <div
                          style={{ height: `${MOBILE_COLLAPSED_HEADER_HEIGHT}px` }}
                          className="px-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <button
                              type="button"
                              aria-label={
                                openedProfileFromSundaySchool
                                  ? 'Back to Sunday School'
                                  : 'Back to Members'
                              }
                              onClick={() => {
                                setIsStatementWindowOpen(false);
                                if (
                                  openedProfileFromSundaySchool &&
                                  restProps.onReturnToSundaySchool
                                ) {
                                  setOpenedProfileFromSundaySchool(false);
                                  restProps.onReturnToSundaySchool();
                                  return;
                                }
                                setSelectedMemberId(null);
                              }}
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-velaza-700 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 shrink-0 cursor-pointer"
                            >
                              <ArrowLeft className="w-4 h-4" />
                            </button>
                            <ClassicAvatar
                              src={selectedMember.photoUrl}
                              name={selectedMember.name}
                              size="sm"
                              className="shrink-0"
                            />
                            <div className="min-w-0 flex items-center gap-1.5">
                              <span className="text-[13.5px] font-bold text-velaza-900 dark:text-white truncate">
                                {selectedMember.name}
                              </span>
                              <ClassicStatusBadge
                                label={statusObj.label}
                                tone={getMemberStatusTone(statusKey)}
                                className="shrink-0"
                              />
                            </div>
                          </div>

                          {/* Single Quick Contact Icon Dropdown */}
                          <div ref={memberQuickContactRef} className="relative shrink-0">
                            <button
                              type="button"
                              aria-label="Quick Contact"
                              title="Quick Contact"
                              aria-expanded={isMemberQuickContactOpen}
                              aria-haspopup="menu"
                              onClick={() => setIsMemberQuickContactOpen(prev => !prev)}
                              className={`h-9 px-2.5 rounded-xl border bg-white dark:bg-neutral-900 flex items-center justify-center gap-1 text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer ${isMemberQuickContactOpen ? 'border-[var(--app-cta)]' : 'border-velaza-200 dark:border-neutral-700'}`}
                            >
                              <Phone className="w-3.5 h-3.5 text-[var(--app-cta)]" />
                              <ChevronDown
                                className={`w-3 h-3 text-velaza-500 dark:text-neutral-400 transition-transform duration-150 ${
                                  isMemberQuickContactOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            <AnimatePresence>
                              {isMemberQuickContactOpen && (
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                                  transition={{ duration: 0.14, ease: CLASSIC_EASE }}
                                  role="menu"
                                  
                                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute right-0 top-full mt-1.5 w-52 rounded-xl border shadow-xl p-1.5 z-[65]"
                                >
                                  <div className="px-2.5 py-1 text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                                    Quick contact
                                  </div>
                                  {resolvedContact.phone ? (
                                    <a
                                      href={`tel:${resolvedContact.phone}`}
                                      role="menuitem"
                                      onClick={() => setIsMemberQuickContactOpen(false)}
                                      className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors"
                                    >
                                      <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                      <span className="truncate">Call {resolvedContact.phone}</span>
                                    </a>
                                  ) : (
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setIsMemberQuickContactOpen(false);
                                        openEditModal(selectedMember);
                                      }}
                                      className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                                    >
                                      <Phone className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                                      <span>Add Phone Number</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setIsMemberQuickContactOpen(false);
                                      setCommChannel('SMS');
                                      setProfileTab('EMAIL');
                                      scrollToMemberTabDock();
                                    }}
                                    className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                                    <span>Send SMS</span>
                                  </button>

                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setIsMemberQuickContactOpen(false);
                                      setCommChannel('WHATSAPP');
                                      setProfileTab('EMAIL');
                                      scrollToMemberTabDock();
                                    }}
                                    className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                                  >
                                    <svg
                                      viewBox="0 0 24 24"
                                      fill="currentColor"
                                      className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                                      aria-hidden="true"
                                    >
                                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67ZM8.53 7.33C8.37 7.33 8.1 7.39 7.87 7.64C7.65 7.89 7 8.5 7 9.71C7 10.93 7.89 12.1 8 12.27C8.14 12.44 9.76 14.94 12.25 16.02C14.35 16.92 14.78 16.74 15.23 16.7C15.68 16.66 16.69 16.1 16.9 15.52C17.1 14.94 17.1 14.44 17.04 14.34C16.97 14.24 16.81 14.18 16.56 14.06C16.31 13.94 15.09 13.34 14.87 13.25C14.64 13.17 14.48 13.13 14.31 13.38C14.15 13.63 13.68 14.18 13.53 14.34C13.39 14.51 13.25 14.53 13 14.4C12.75 14.28 11.96 11.96 11.01 13.18C10.28 12.52 9.78 11.71 9.64 11.46C9.5 11.21 9.63 11.08 9.75 10.96C9.86 10.85 10 10.67 10.12 10.52C10.25 10.38 10.29 10.27 10.37 10.11C10.45 9.94 10.41 9.8 10.35 9.67C10.29 9.55 9.82 8.33 9.61 7.83C9.42 7.36 9.22 7.42 9.08 7.41C8.94 7.4 8.78 7.33 8.53 7.33Z" />
                                    </svg>
                                    <span>WhatsApp</span>
                                  </button>

                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setIsMemberQuickContactOpen(false);
                                      setCommChannel('EMAIL');
                                      setProfileTab('EMAIL');
                                      scrollToMemberTabDock();
                                    }}
                                    className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                                  >
                                    <Mail className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                    <span>Send Email</span>
                                  </button>

                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setIsMemberQuickContactOpen(false);
                                      const signedInSet = getSignedInMemberIds(members);
                                      const isSignedIn =
                                        signedInSet.has(selectedMember.id) ||
                                        Boolean(selectedMember.hasSignedInApp);
                                      if (!isSignedIn) {
                                        setChatInviteSentNotice(null);
                                        setInAppChatPromptMember(selectedMember);
                                        return;
                                      }
                                      const memberId = selectedMember.id;
                                      setReturnFromSubToolToMember({
                                        memberId,
                                        tab: profileTab,
                                      });
                                      setInitialDirectChatMemberId(memberId);
                                      setSelectedMemberId(null);
                                      setGroupMode('COMMUNICATION');
                                      onChangeGroupTab?.('COMMUNICATION');
                                      restProps.onOpenInAppChatForMember?.(memberId);
                                    }}
                                    className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                                    <span>In-App Chat</span>
                                  </button>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </div>,
                      document.body
                    )}

                  {/* Persistent 2-Column Split (Left: Identity + Quick Contact | Right: Scrollable Tabs starting with Overview) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* LEFT COLUMN: Centered Identity + Embedded Quick Contact */}
                    <div
                      ref={memberHeroCardRef}
                      style={
                        memberCollapseProgress > 0
                          ? {
                              opacity: Math.max(0.18, 1 - memberCollapseProgress * 0.82),
                              transform: `scale(${(1 - memberCollapseProgress * 0.035).toFixed(4)}) translate3d(0, ${(-memberCollapseProgress * 10).toFixed(2)}px, 0)`,
                              willChange: 'transform, opacity',
                            }
                          : undefined
                      }
                      className="lg:col-span-4 space-y-4 min-w-0 lg:sticky lg:top-4 origin-top"
                    >
                      <div
                        
                        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden"
                      >
                        {/* Identity & Core Summary — Balanced Centered Stack with Direct Photo Edit Badge */}
                        <div className="px-5 pt-6 pb-4 sm:pt-7 sm:pb-5 flex flex-col items-center text-center gap-2.5">
                          <div ref={profileHeroPhotoMenuRef} className="relative inline-flex">
                            <input
                              ref={profileHeroPhotoFileInputRef}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={e => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file) return;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setProfileCropPhotoSource(reader.result);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!selectedMember.photoUrl) {
                                  profileHeroPhotoFileInputRef.current?.click();
                                  return;
                                }
                                setIsProfileHeroPhotoMenuOpen(prev => !prev);
                              }}
                              aria-label={
                                selectedMember.photoUrl
                                  ? 'Change or remove member photo'
                                  : 'Upload member photo'
                              }
                              aria-expanded={
                                selectedMember.photoUrl
                                  ? isProfileHeroPhotoMenuOpen
                                  : undefined
                              }
                              aria-haspopup={selectedMember.photoUrl ? 'menu' : undefined}
                              className="relative inline-flex items-center justify-center rounded-full cursor-pointer group focus:outline-none"
                            >
                              <ClassicAvatar
                                src={selectedMember.photoUrl}
                                name={selectedMember.name}
                                size="xl"
                                className="!w-24 !h-24 !text-2xl ring-1 ring-velaza-200 dark:ring-neutral-800 shadow-2xs transition-opacity group-hover:opacity-95"
                              />
                              <span
                                
                                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute bottom-0 right-0 w-7 h-7 rounded-full border shadow-sm flex items-center justify-center text-velaza-900 dark:text-white group-hover:scale-105 transition-transform"
                              >
                                <Camera className="w-3.5 h-3.5" />
                              </span>
                            </button>

                            <AnimatePresence>
                              {isProfileHeroPhotoMenuOpen && selectedMember.photoUrl && (
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.94, y: -4 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.94, y: -4 }}
                                  transition={{ duration: 0.14, ease: CLASSIC_EASE }}
                                  role="menu"
                                  
                                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute left-1/2 -translate-x-1/2 top-full mt-2 w-44 rounded-xl border shadow-xl p-1 z-40"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setIsProfileHeroPhotoMenuOpen(false);
                                      profileHeroPhotoFileInputRef.current?.click();
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                                  >
                                    <Camera className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                                    <span>Upload Photo</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setIsProfileHeroPhotoMenuOpen(false);
                                      onUpdateMember({
                                        ...selectedMember,
                                        photoUrl: undefined,
                                      });
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer text-left"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>Remove Photo</span>
                                  </button>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                          <div className="min-w-0 w-full flex flex-col items-center text-center gap-1">
                            <h2 className="text-lg font-bold text-velaza-900 dark:text-white tracking-tight break-words">
                              {selectedMember.name}
                            </h2>
                            {selectedMember.familyName && (
                              <div className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                <Home className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                <span>{selectedMember.familyName}</span>
                              </div>
                            )}
                            <div className="pt-0.5">
                              <ClassicStatusBadge
                                label={statusObj.label}
                                tone={getMemberStatusTone(statusKey)}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Centered Bottom Icon-Only Contact Row */}
                        <div className="px-4 py-3 flex items-center justify-center">
                          <div className="grid grid-cols-5 gap-2 w-full max-w-[260px]">
                            {resolvedContact.phone ? (
                              <a
                                href={`tel:${resolvedContact.phone}`}
                                title={`Call ${resolvedContact.phone}`}
                                aria-label={`Call ${selectedMember.name}`}
                                className="h-[38px] sm:h-[34px] rounded-[10px] border bg-white hover:bg-[#f7f8fa] border-velaza-200 dark:border-neutral-700 dark:bg-[#232327] dark:hover:bg-[#2c2c31] dark:border-white/[0.1] shadow-2xs flex items-center justify-center transition-colors"
                              >
                                <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              </a>
                            ) : (
                              <ClassicIconButton
                                variant="surface"
                                size="md"
                                aria-label="Add phone number"
                                title="Add phone number"
                                icon={<Phone className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />}
                                onClick={() => openEditModal(selectedMember)}
                                className="!w-full"
                              />
                            )}

                            <ClassicIconButton
                              variant="surface"
                              size="md"
                              aria-label="Send SMS"
                              title="Send SMS"
                              icon={<MessageSquare className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                              onClick={() => {
                                setCommChannel('SMS');
                                setProfileTab('EMAIL');
                              }}
                              className="!w-full"
                            />

                            <ClassicIconButton
                              variant="surface"
                              size="md"
                              aria-label="Send WhatsApp"
                              title="Send WhatsApp"
                              icon={
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="currentColor"
                                  className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                                  aria-hidden="true"
                                >
                                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67ZM8.53 7.33C8.37 7.33 8.1 7.39 7.87 7.64C7.65 7.89 7 8.5 7 9.71C7 10.93 7.89 12.1 8 12.27C8.14 12.44 9.76 14.94 12.25 16.02C14.35 16.92 14.78 16.74 15.23 16.7C15.68 16.66 16.69 16.1 16.9 15.52C17.1 14.94 17.1 14.44 17.04 14.34C16.97 14.24 16.81 14.18 16.56 14.06C16.31 13.94 15.09 13.34 14.87 13.25C14.64 13.17 14.48 13.13 14.31 13.38C14.15 13.63 13.68 14.18 13.53 14.34C13.39 14.51 13.25 14.53 13 14.4C12.75 14.28 11.96 11.96 11.01 13.18C10.28 12.52 9.78 11.71 9.64 11.46C9.5 11.21 9.63 11.08 9.75 10.96C9.86 10.85 10 10.67 10.12 10.52C10.25 10.38 10.29 10.27 10.37 10.11C10.45 9.94 10.41 9.8 10.35 9.67C10.29 9.55 9.82 8.33 9.61 7.83C9.42 7.36 9.22 7.42 9.08 7.41C8.94 7.4 8.78 7.33 8.53 7.33Z" />
                                </svg>
                              }
                              onClick={() => {
                                setCommChannel('WHATSAPP');
                                setProfileTab('EMAIL');
                              }}
                              className="!w-full"
                            />

                            <ClassicIconButton
                              variant="surface"
                              size="md"
                              aria-label="Send Email"
                              title="Send Email"
                              icon={<Mail className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                              onClick={() => {
                                setCommChannel('EMAIL');
                                setProfileTab('EMAIL');
                              }}
                              className="!w-full"
                            />

                            <ClassicIconButton
                              variant="surface"
                              size="md"
                              aria-label="In-App Chat Message"
                              title="In-App Chat Message"
                              icon={<MessageCircle className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />}
                              onClick={() => {
                                const signedInSet = getSignedInMemberIds(members);
                                const isSignedIn =
                                  signedInSet.has(selectedMember.id) ||
                                  Boolean(selectedMember.hasSignedInApp);
                                if (!isSignedIn) {
                                  setChatInviteSentNotice(null);
                                  setInAppChatPromptMember(selectedMember);
                                  return;
                                }
                                const memberId = selectedMember.id;
                                setReturnFromSubToolToMember({
                                  memberId,
                                  tab: profileTab,
                                });
                                setInitialDirectChatMemberId(memberId);
                                setSelectedMemberId(null);
                                setGroupMode('COMMUNICATION');
                                onChangeGroupTab?.('COMMUNICATION');
                                restProps.onOpenInAppChatForMember?.(memberId);
                              }}
                              className="!w-full"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Scrollable Tab Bar (Pinned under collapsed header on mobile) */}
                    <div className="lg:col-span-8 space-y-4 min-w-0">
                      <div
                        ref={memberTabDockSentinelRef}
                        className="h-0 lg:hidden"
                        aria-hidden="true"
                      />
                      <div
                        className={`!mt-0 sticky top-[calc(52px+env(safe-area-inset-top,0px))] lg:static z-[45] lg:z-auto transition-colors duration-150 ${
                          isMemberTabPinned
                            ? '-mx-3.5 px-3.5 sm:-mx-5 sm:px-5 lg:mx-0 lg:px-0 bg-white/95 dark:bg-neutral-900/95 border-b border-velaza-200 dark:border-neutral-800 backdrop-blur-md shadow-2xs'
                            : ''
                        }`}
                      >
                        <ScrollableProfileTabBar
                          tabs={recordTabs}
                          activeTabId={activeRecordTabId}
                          onSelect={id => {
                            setProfileTab(id as ProfileTab);
                            scrollToMemberTabDock();
                          }}
                          ariaLabel="Member profile sections"
                          className="flex"
                        />
                      </div>

                      {/* Minimum mobile viewport runway prevents scroll clamping & header un-docking on shorter tabs */}
                      <div className="min-h-[calc(100dvh-100px)] lg:min-h-0 flex flex-col justify-between gap-4">
                        <div className="min-w-0">
                      <AnimatePresence mode="wait" initial={false} custom={profileSlideDir}>
                      {/* ====================================================== */}
                      {/* TAB 1: OVERVIEW (Contact, Milestones, Details, Family) */}
                      {/* ====================================================== */}
                      {activeRecordTabId === 'OVERVIEW' && (
                        <motion.div
                          key="OVERVIEW"
                          custom={profileSlideDir}
                          variants={SLIDE_TAB_VARIANTS}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          transition={{ duration: 0.17, ease: [0.22, 1, 0.36, 1] }}
                          className="space-y-4"
                        >
                      {/* Balanced 2-Column Overview Grid with Hairline Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                        {/* Overview Column 1: Contact, Address, Demographics & Custom Fields */}
                        <div className="space-y-4 min-w-0">
                          <div
                            
                            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden text-xs"
                          >
                            <div className="px-4 py-2.5 flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                              <h4 className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                                Contact &amp; Profile Details
                              </h4>
                            </div>
                            <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                              <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                Mobile
                              </span>
                              <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white font-mono tabular-nums break-words">
                                {resolvedContact.phone || 'Not recorded'}
                              </span>
                            </div>
                            {resolvedContact.email && (
                              <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                  Email
                                </span>
                                <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-words">
                                  {resolvedContact.email}
                                </span>
                              </div>
                            )}
                            {selectedMember.familyName && (
                              <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                  Household
                                </span>
                                <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-words">
                                  {selectedMember.familyName}
                                  {selectedMember.familyRole
                                    ? ` · ${
                                        FAMILY_ROLE_LABELS[
                                          selectedMember.familyRole
                                        ]
                                      }`
                                    : ''}
                                </span>
                              </div>
                            )}
                            {selectedMember.envelopeNumber && (
                              <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                  Envelope #
                                </span>
                                <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white font-mono tabular-nums">
                                  #{selectedMember.envelopeNumber}
                                </span>
                              </div>
                            )}
                            <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                              <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                Demographics
                              </span>
                              <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white">
                                {selectedMember.gender
                                  ? `Gender: ${selectedMember.gender}`
                                  : 'Gender: Not recorded'}{' '}
                                ·{' '}
                                {selectedMember.maritalStatus
                                  ? `Marital: ${selectedMember.maritalStatus}`
                                  : 'Marital: Not recorded'}
                              </span>
                            </div>
                            {(selectedMember.qualification ||
                              selectedMember.occupation) && (
                              <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                  Education &amp; Job
                                </span>
                                <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white flex flex-wrap items-center gap-2">
                                  {selectedMember.qualification && (
                                    <span className="inline-flex items-center gap-1">
                                      <GraduationCap className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                                      {selectedMember.qualification}
                                    </span>
                                  )}
                                  {selectedMember.occupation && (
                                    <span className="inline-flex items-center gap-1">
                                      <Briefcase className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                                      {selectedMember.occupation}
                                    </span>
                                  )}
                                </span>
                              </div>
                            )}
                            <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-start">
                              <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                Home Address
                              </span>
                              <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white">
                                {formatMemberFullAddress(selectedMember) || (
                                  <span className="text-velaza-500 dark:text-neutral-400">
                                    No address on file
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>

                          <CustomMemberFieldsOverviewSection
                            fields={effectiveCustomFields}
                            values={selectedMember.customFields}
                          />
                        </div>

                        {/* Overview Column 2: Spiritual Milestones & Ministry Involvement */}
                        <div className="space-y-4 min-w-0">
                          <div
                            
                            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden text-xs"
                          >
                            <div className="px-4 py-2.5 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                              <h4 className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                                Milestones &amp; Dates
                              </h4>
                            </div>
                            <div className="grid grid-cols-2 divide-x divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                              <div className="p-3.5">
                                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 flex items-center gap-1.5">
                                  <Cake className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                                  <span>Birthday</span>
                                </span>
                                <p className="text-xs font-semibold text-velaza-900 dark:text-white tabular-nums mt-1">
                                  {selectedMember.dateOfBirth
                                    ? formatClassicDate(selectedMember.dateOfBirth, 'short')
                                    : 'Not recorded'}
                                </p>
                                {calculateYearsSince(selectedMember.dateOfBirth) !==
                                  null && (
                                  <p className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums mt-0.5">
                                    Age:{' '}
                                    {calculateYearsSince(
                                      selectedMember.dateOfBirth
                                    )}{' '}
                                    yrs
                                  </p>
                                )}
                              </div>

                              <div className="p-3.5">
                                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 flex items-center gap-1.5">
                                  <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                  <span>Anniversary</span>
                                </span>
                                <p className="text-xs font-semibold text-velaza-900 dark:text-white tabular-nums mt-1">
                                  {selectedMember.anniversaryDate
                                    ? formatClassicDate(
                                        selectedMember.anniversaryDate,
                                        'short'
                                      )
                                    : 'Not recorded'}
                                </p>
                                {calculateYearsSince(
                                  selectedMember.anniversaryDate
                                ) !== null && (
                                  <p className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums mt-0.5">
                                    {calculateYearsSince(
                                      selectedMember.anniversaryDate
                                    )}{' '}
                                    years
                                  </p>
                                )}
                              </div>

                              <div className="p-3.5">
                                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 flex items-center gap-1.5">
                                  <Droplets className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                  <span>Baptism</span>
                                </span>
                                <p className="text-xs font-semibold text-velaza-900 dark:text-white tabular-nums mt-1">
                                  {selectedMember.baptismDate
                                    ? formatClassicDate(selectedMember.baptismDate, 'short')
                                    : 'Not recorded'}
                                </p>
                              </div>

                              <div className="p-3.5">
                                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                  <span>Joined Church</span>
                                </span>
                                <p className="text-xs font-semibold text-velaza-900 dark:text-white tabular-nums mt-1">
                                  {selectedMember.joinDate
                                    ? formatClassicDate(selectedMember.joinDate, 'short')
                                    : 'Not recorded'}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div
                            
                            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden text-xs"
                          >
                            <div className="px-4 py-2.5 flex items-center gap-1.5">
                              <Briefcase className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                              <h4 className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                                Ministry &amp; Involvement
                              </h4>
                            </div>

                            {(() => {
                              const resolved = resolveTitlesForMember(selectedMember);
                              if (resolved.allTitles.length === 0) return null;
                              return (
                                <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                                  <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                    Ministry Title
                                  </span>
                                  <span className="col-span-2 flex flex-wrap items-center gap-1">
                                    {resolved.allTitles.map(title => (
                                      <ClassicColorBadge
                                        key={title}
                                        tone={getClassicColorToneForText(title)}
                                      >
                                        {title}
                                      </ClassicColorBadge>
                                    ))}
                                  </span>
                                </div>
                              );
                            })()}

                            <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                              <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                Talent Tags
                              </span>
                              <span className="col-span-2 flex flex-wrap items-center gap-1">
                                {selectedMember.talentTags &&
                                selectedMember.talentTags.length > 0 ? (
                                  selectedMember.talentTags.map(tag => (
                                    <ClassicColorBadge
                                      key={tag}
                                      tone={getClassicColorToneForText(tag)}
                                    >
                                      {tag}
                                    </ClassicColorBadge>
                                  ))
                                ) : (
                                  <span className="text-xs text-velaza-500 dark:text-neutral-400">
                                    No talent tags assigned
                                  </span>
                                )}
                              </span>
                            </div>

                            {selectedMember.blockoutDates &&
                              selectedMember.blockoutDates.length > 0 && (
                                <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                                  <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                    Blockout Dates
                                  </span>
                                  <span className="col-span-2 flex flex-wrap items-center gap-1">
                                    {selectedMember.blockoutDates.map(d => (
                                      <ClassicColorBadge
                                        key={d}
                                        tone="red"
                                        className="tabular-nums"
                                      >
                                        {formatClassicDate(d, 'short')}
                                      </ClassicColorBadge>
                                    ))}
                                  </span>
                                </div>
                              )}

                            {(() => {
                              const memberGroups = effectiveGroups.filter(g =>
                                (g.memberIds || []).includes(selectedMember.id)
                              );
                              const memberTeams = effectiveTeams.filter(t =>
                                (t.memberIds || []).includes(selectedMember.id)
                              );
                              const sources = [
                                ...memberGroups.map(g => ({
                                  id: `grp:${g.id}`,
                                  label: g.name,
                                  icon: <Users className="w-3 h-3" />,
                                  onClick: () => setProfileTab('GROUPS'),
                                })),
                                ...memberTeams.map(t => ({
                                  id: `team:${t.id}`,
                                  label: t.name,
                                  icon: <Briefcase className="w-3 h-3" />,
                                  onClick: () => setProfileTab('VOLUNTEERING'),
                                })),
                              ];
                              if (sources.length === 0) return null;
                              return (
                                <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                                  <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                                    Groups &amp; Teams
                                  </span>
                                  <div className="col-span-2">
                                    <ClassicSourceList items={sources} />
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      {/* Household & Family inside Overview (Groups lives in its dedicated Groups tab) */}
                      <div
                        
                        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border overflow-visible min-w-0"
                      >
                        <div
                          
                          className="border-velaza-200 dark:border-neutral-800 px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                              <Home className="w-3 h-3" /> Household &amp; Family
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <h4 className="text-[13.5px] font-bold text-velaza-900 dark:text-white truncate">
                                {selectedMember.familyName ||
                                  `The ${
                                    selectedMember.name.split(' ').slice(-1)[0]
                                  } Household`}
                              </h4>
                              <ClassicCountBadge
                                count={linkedFamilyMembers.length || 1}
                                tone="neutral"
                              />
                            </div>
                          </div>

                          <div className="shrink-0">
                            <ClassicSplitButton
                              variant="surface"
                              size="sm"
                              label="Add Family"
                              iconLeft={<UserPlus className="w-3.5 h-3.5" />}
                              onPrimaryClick={() => {
                                const famName =
                                  selectedMember.familyName ||
                                  `The ${
                                    selectedMember.name
                                      .split(' ')
                                      .slice(-1)[0]
                                  } Family`;
                                if (!selectedMember.familyName) {
                                  onUpdateMember({
                                    ...selectedMember,
                                    familyName: famName,
                                    familyRole:
                                      selectedMember.familyRole || 'HEAD',
                                  });
                                }
                                openAddModal({
                                  familyName: famName,
                                  address: selectedMember.address,
                                  city: selectedMember.city,
                                  state: selectedMember.state,
                                  pincode: selectedMember.pincode,
                                });
                              }}
                              menuItems={[
                                {
                                  id: 'link-existing',
                                  label: 'Add Existing Person',
                                  icon: (
                                    <Search className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                                  ),
                                  onClick: () => {
                                    const famName =
                                      selectedMember.familyName ||
                                      `The ${
                                        selectedMember.name
                                          .split(' ')
                                          .slice(-1)[0]
                                      } Family`;
                                    setLinkMemberSearchTerm('');
                                    setLinkMemberSelectedRole('SPOUSE');
                                    setLinkExistingFamilyTarget({
                                      familyName: famName,
                                      address: selectedMember.address,
                                      city: selectedMember.city,
                                      state: selectedMember.state,
                                      pincode: selectedMember.pincode,
                                      ensureSourceMember:
                                        selectedMember.familyName
                                          ? undefined
                                          : selectedMember,
                                    });
                                  },
                                },
                                {
                                  id: 'create-new',
                                  label: 'Create New Person',
                                  icon: (
                                    <UserPlus className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                                  ),
                                  onClick: () => {
                                    const famName =
                                      selectedMember.familyName ||
                                      `The ${
                                        selectedMember.name
                                          .split(' ')
                                          .slice(-1)[0]
                                      } Family`;
                                    if (!selectedMember.familyName) {
                                      onUpdateMember({
                                        ...selectedMember,
                                        familyName: famName,
                                        familyRole:
                                          selectedMember.familyRole || 'HEAD',
                                      });
                                    }
                                    openAddModal({
                                      familyName: famName,
                                      address: selectedMember.address,
                                      city: selectedMember.city,
                                      state: selectedMember.state,
                                      pincode: selectedMember.pincode,
                                    });
                                  },
                                },
                              ]}
                            />
                          </div>
                        </div>

                        <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                          {(linkedFamilyMembers.length > 0
                            ? linkedFamilyMembers
                            : [selectedMember]
                          ).map(famMember => {
                            const isCurrent =
                              famMember.id === selectedMember.id;
                            return (
                              <div
                                key={famMember.id}
                                onClick={() =>
                                  setSelectedMemberId(famMember.id)
                                }
                                className={`px-4 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                                  isCurrent
                                    ? 'bg-emerald-500/8 dark:bg-emerald-950/25'
                                    : 'hover:bg-velaza-100/70 dark:hover:bg-neutral-800'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <ClassicAvatar src={famMember.photoUrl} name={famMember.name} size="sm" />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-semibold text-xs text-velaza-900 dark:text-white truncate">
                                        {famMember.name}
                                      </span>
                                      {famMember.familyRole && (
                                        <ClassicColorBadge
                                          tone={getClassicColorToneForText(
                                            FAMILY_ROLE_LABELS[famMember.familyRole]
                                          )}
                                        >
                                          {FAMILY_ROLE_LABELS[famMember.familyRole]}
                                        </ClassicColorBadge>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div
                                  className="flex items-center gap-1.5 shrink-0"
                                  onClick={e => e.stopPropagation()}
                                >
                                  <ClassicDropdownMenu
                                    align="right"
                                    width={200}
                                    mobileTitle={famMember.name}
                                    sections={[
                                      {
                                        id: 'fam-edit',
                                        items: [
                                          {
                                            id: 'edit-person',
                                            label: 'Edit Person',
                                            icon: <Edit className="w-3.5 h-3.5" />,
                                            onClick: () =>
                                              openEditModal(famMember),
                                          },
                                          {
                                            id: 'change-role',
                                            label: 'Change Household',
                                            icon: <Users className="w-3.5 h-3.5" />,
                                            onClick: () => {
                                              setRolePickerMember(famMember);
                                              setRolePickerValue(
                                                famMember.familyRole || ''
                                              );
                                            },
                                          },
                                        ],
                                      },
                                      ...(famMember.familyName ||
                                      linkedFamilyMembers.length > 1
                                        ? [
                                            {
                                              id: 'fam-remove',
                                              items: [
                                                {
                                                  id: 'remove-from-family',
                                                  label: 'Remove from Family',
                                                  icon: <Trash2 className="w-3.5 h-3.5" />,
                                                  destructive: true,
                                                  onClick: () =>
                                                    setRemoveFromFamilyTarget(
                                                      famMember
                                                    ),
                                                },
                                              ],
                                            },
                                          ]
                                        : []),
                                    ]}
                                    trigger={({ open, toggle }) => (
                                      <ClassicTooltip content="Member actions" disabled={open}>
                                        <button
                                          type="button"
                                          aria-label={`Actions for ${famMember.name}`}
                                          aria-expanded={open}
                                          onClick={toggle}
                                          className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer ${
                                            open
                                              ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] border-[var(--app-cta)]'
                                              : 'border-transparent text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.1] hover:border-velaza-200 dark:hover:border-neutral-700'
                                          }`}
                                        >
                                          <MoreHorizontal className="w-4 h-4" />
                                        </button>
                                      </ClassicTooltip>
                                    )}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      </motion.div>
                      )}

                      {/* ====================================================== */}
                      {/* TAB 2: GIVING                                          */}
                      {/* ====================================================== */}
                      {activeRecordTabId === 'GIVING' && (
                        <motion.div
                          key="GIVING"
                          custom={profileSlideDir}
                          variants={SLIDE_TAB_VARIANTS}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          transition={{ duration: 0.17, ease: [0.22, 1, 0.36, 1] }}
                          className="space-y-4"
                        >
                        <div
                          
                          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 flex flex-col gap-3 p-4 rounded-2xl border"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <h4 className="text-[13px] font-semibold text-velaza-900 dark:text-white flex items-center gap-2">
                              <Receipt className="w-4 h-4 text-velaza-500 dark:text-neutral-400" />
                              <span>Giving</span>
                              <ClassicCountBadge
                                count={memberTransactions.length}
                                tone="green"
                              />
                            </h4>

                            <div className="flex flex-wrap items-center gap-2">
                              {onQuickAddIncomeForMember && (
                                <ClassicCoreButton
                                  variant="primary"
                                  size="md"
                                  iconLeft={<Plus className="w-3.5 h-3.5" />}
                                  onClick={() => {
                                    const mId = selectedMember.id;
                                    setIsStatementWindowOpen(false);
                                    setSelectedMemberId(null);
                                    onQuickAddIncomeForMember(mId);
                                  }}
                                >
                                  Record Offering
                                </ClassicCoreButton>
                              )}

                              <ClassicButtonGroup
                                variant="surface"
                                size="md"
                                ariaLabel="Giving export and statement actions"
                                items={[
                                  {
                                    id: 'export-csv',
                                    label: 'Export CSV',
                                    icon: <Download className="w-3.5 h-3.5" />,
                                    onClick: () =>
                                      setPendingGivingConfirm('CSV'),
                                  },
                                  {
                                    id: 'print-statement',
                                    label: 'Tax Statement',
                                    icon: <Printer className="w-3.5 h-3.5" />,
                                    onClick: () =>
                                      setPendingGivingConfirm('STATEMENT'),
                                  },
                                ]}
                              />
                            </div>
                          </div>

                          <div
                            
                            className="border-velaza-200 dark:border-neutral-800 pt-3 border-t max-w-sm"
                          >
                            <ClassicDateRangeInput
                              label="Filter Giving Period"
                              startDate={givingFilterStart}
                              endDate={givingFilterEnd}
                              onChange={({ start, end }) => {
                                setGivingFilterStart(start);
                                setGivingFilterEnd(end);
                              }}
                              placeholder="All dates"
                              clearable
                            />
                          </div>
                        </div>

                        <div
                          
                          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-velaza-100 dark:divide-neutral-800"
                        >
                          <div className="p-3.5">
                            <span className="text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                              Lifetime Given
                            </span>
                            <p className="text-[15px] font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                              {formatCurrency(
                                memberContribMap.get(selectedMember.id)
                                  ?.total || 0
                              )}
                            </p>
                          </div>
                          <div className="p-3.5">
                            <span className="text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                              YTD Given ({new Date().getFullYear()})
                            </span>
                            <p className="text-[15px] font-semibold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                              {formatCurrency(
                                memberContribMap.get(selectedMember.id)?.ytd ||
                                  0
                              )}
                            </p>
                          </div>
                          <div className="p-3.5">
                            <span className="text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                              Total Gifts
                            </span>
                            <p className="text-[15px] font-semibold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                              {memberTransactions.length}
                            </p>
                          </div>
                        </div>

                        {/* Category Breakdown */}
                        <div
                          
                          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 border rounded-2xl p-4 space-y-3"
                        >
                          <h5 className="text-xs font-semibold text-velaza-900 dark:text-white">
                            Giving Breakdown by Category
                          </h5>
                          {memberTransactions.length > 0 ? (
                            <div className="space-y-2.5">
                              {Array.from(
                                memberTransactions.reduce((acc, t) => {
                                  acc.set(
                                    t.category,
                                    (acc.get(t.category) || 0) + t.amount
                                  );
                                  return acc;
                                }, new Map<string, number>())
                              )
                                .sort((a, b) => b[1] - a[1])
                                .map(([cat, amt]) => {
                                  const totalGiven =
                                    memberContribMap.get(selectedMember.id)
                                      ?.total || 1;
                                  const pct = Math.min(
                                    100,
                                    Math.round((amt / totalGiven) * 100)
                                  );
                                  return (
                                    <div key={cat} className="space-y-1">
                                      <div className="flex items-center justify-between text-xs gap-2">
                                        <ClassicColorBadge
                                          tone={getClassicColorToneForText(cat)}
                                        >
                                          {cat}
                                        </ClassicColorBadge>
                                        <span className="font-mono font-semibold text-velaza-900 dark:text-white tabular-nums">
                                          {formatCurrency(amt)} ({pct}%)
                                        </span>
                                      </div>
                                      <div className="h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                                        <div
                                          className="h-full rounded-full bg-emerald-600"
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                            </div>
                          ) : (
                            <p className="text-xs text-velaza-500 dark:text-neutral-400">
                              No gifts recorded yet to display category
                              breakdown.
                            </p>
                          )}
                        </div>

                        {/* Contribution Ledger List */}
                        <div
                          
                          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 border rounded-2xl overflow-hidden"
                        >
                          <div
                            
                            className="border-velaza-200 dark:border-neutral-800 px-4 py-3 border-b flex items-center justify-between gap-2"
                          >
                            <span className="text-[13px] font-semibold text-velaza-900 dark:text-white flex items-center gap-2">
                              <Receipt className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                              <span>Contribution Ledger</span>
                              <ClassicCountBadge
                                count={memberTransactions.length}
                                tone="neutral"
                              />
                            </span>
                            <ClassicCoreButton
                              type="button"
                              variant="surface"
                              size="sm"
                              iconLeft={<History className="w-3.5 h-3.5" />}
                              onClick={() =>
                                setFullScreenMember(selectedMember)
                              }
                            >
                              Full-Screen Ledger
                            </ClassicCoreButton>
                          </div>

                          {memberTransactions.length > 0 ? (
                            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                              {memberTransactions.map(t => (
                                <div
                                  key={t.id}
                                  className="px-4 py-3 flex justify-between items-center gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                                >
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <p className="text-[13px] font-semibold text-velaza-900 dark:text-white">
                                        {t.category}
                                      </p>
                                      <ClassicColorBadge
                                        tone={getClassicColorToneForText(
                                          t.paymentMethod || 'Cash'
                                        )}
                                      >
                                        {t.paymentMethod}
                                      </ClassicColorBadge>
                                    </div>
                                    <p className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
                                      {formatClassicDate(t.date, 'short') ||
                                        t.date}
                                      {t.description
                                        ? ` · ${t.description}`
                                        : ''}
                                    </p>
                                  </div>
                                  <span className="font-semibold font-mono tabular-nums text-[13px] text-emerald-700 dark:text-emerald-400 shrink-0">
                                    {formatCurrency(t.amount)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="p-8 text-center text-velaza-500 dark:text-neutral-400 text-xs">
                              No contribution records found for this member.
                            </div>
                          )}
                        </div>
                        </motion.div>
                      )}

                    {/* ====================================================== */}
                    {/* TAB 3: COMMUNICATION & MESSAGES (Classic Velaza + Rich Text) */}
                    {/* ====================================================== */}
                    {profileTab === 'EMAIL' && (
                      <motion.div
                        key="EMAIL"
                        custom={profileSlideDir}
                        variants={SLIDE_TAB_VARIANTS}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.17, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-4"
                      >
                        {(() => {
                          const resolved = resolveMemberContact(selectedMember, members);
                          const plainBody = stripHtmlToPlainText(emailBodyDraft);
                          const hasBodyContent = plainBody.length > 0;
                          const insertVariableIntoMemberMsg = (token: string) => {
                            if (commChannel === 'EMAIL') {
                              setEmailBodyDraft(prev => {
                                const trimmed = prev.trim();
                                if (!trimmed) return `<p>${token}</p>`;
                                if (/<\/p>\s*$/i.test(trimmed)) {
                                  return trimmed.replace(/<\/p>\s*$/i, ` ${token}</p>`);
                                }
                                return `${trimmed} ${token}`;
                              });
                            } else {
                              setEmailBodyDraft(prev => {
                                const base = stripHtmlToPlainText(prev);
                                return `${base}${base.endsWith(' ') || !base ? '' : ' '}${token}`;
                              });
                            }
                          };

                          return (
                            <div
                              
                              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card p-4 sm:p-5 rounded-2xl border space-y-4"
                            >
                              {/* Top Header & Classic Velaza Channel Switcher */}
                              <div className="flex flex-wrap items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-7 h-7 rounded-lg bg-[var(--app-cta)]/10 text-[var(--app-cta)] inline-flex items-center justify-center shrink-0">
                                    <Mail className="w-3.5 h-3.5" />
                                  </span>
                                  <div className="min-w-0">
                                    <h4 className="text-[13.5px] font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                                      Communication
                                    </h4>
                                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                                      Send rich email, WhatsApp, or SMS directly to {selectedMember.name}
                                    </p>
                                  </div>
                                </div>

                                <ClassicToggleGroup
                                  size="sm"
                                  tone="accent"
                                  ariaLabel="Communication channel"
                                  value={commChannel}
                                  onChange={val => {
                                    const next = val as 'EMAIL' | 'SMS' | 'WHATSAPP';
                                    if (next !== 'EMAIL' && /<[a-z][\s\S]*>/i.test(emailBodyDraft)) {
                                      setEmailBodyDraft(stripHtmlToPlainText(emailBodyDraft));
                                    }
                                    setCommChannel(next);
                                  }}
                                  options={[
                                    {
                                      id: 'EMAIL',
                                      label: 'Email',
                                      icon: <Mail className="w-3.5 h-3.5" />,
                                    },
                                    {
                                      id: 'SMS',
                                      label: 'SMS',
                                      icon: <MessageSquare className="w-3.5 h-3.5" />,
                                    },
                                    {
                                      id: 'WHATSAPP',
                                      label: 'WhatsApp',
                                      icon: <MessageCircle className="w-3.5 h-3.5" />,
                                    },
                                  ]}
                                />
                              </div>

                              {/* Recipient Contact Cards */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div
                                  
                                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border flex items-center justify-between gap-2"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                      
                                      className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 w-8 h-8 rounded-[10px] border text-velaza-900 dark:text-white flex items-center justify-center shrink-0"
                                    >
                                      <Mail className="w-3.5 h-3.5" />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="block text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                                          Email Address
                                        </span>
                                        {resolved.viaParentEmail && (
                                          <ClassicColorBadge tone="green">
                                            {resolved.parentRelationLabel || 'Parent'}:{' '}
                                            {resolved.parentName || 'Linked'}
                                          </ClassicColorBadge>
                                        )}
                                      </div>
                                      <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate mt-0.5">
                                        {resolved.email || 'No email on file'}
                                      </p>
                                    </div>
                                  </div>
                                  {resolved.email && (
                                    <ClassicCoreButton
                                      type="button"
                                      variant="surface"
                                      size="sm"
                                      iconLeft={<Copy className="w-3 h-3" />}
                                      onClick={() => {
                                        navigator.clipboard?.writeText(resolved.email || '');
                                        setCopiedContactField('email');
                                        window.setTimeout(() => setCopiedContactField(null), 1800);
                                      }}
                                    >
                                      {copiedContactField === 'email' ? 'Copied' : 'Copy'}
                                    </ClassicCoreButton>
                                  )}
                                </div>

                                <div
                                  
                                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border flex items-center justify-between gap-2"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                      
                                      className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 w-8 h-8 rounded-[10px] border text-velaza-900 dark:text-white flex items-center justify-center shrink-0"
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="block text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                                          Mobile / SMS / WhatsApp
                                        </span>
                                        {resolved.viaParentPhone && (
                                          <ClassicColorBadge tone="green">
                                            {resolved.parentRelationLabel || 'Parent'}:{' '}
                                            {resolved.parentName || 'Linked'}
                                          </ClassicColorBadge>
                                        )}
                                      </div>
                                      <p className="text-xs font-mono font-semibold text-velaza-900 dark:text-white truncate mt-0.5 tabular-nums">
                                        {resolved.phone || 'No mobile on file'}
                                      </p>
                                    </div>
                                  </div>
                                  {resolved.phone && (
                                    <ClassicCoreButton
                                      type="button"
                                      variant="surface"
                                      size="sm"
                                      iconLeft={<Copy className="w-3 h-3" />}
                                      onClick={() => {
                                        navigator.clipboard?.writeText(resolved.phone || '');
                                        setCopiedContactField('mobile');
                                        window.setTimeout(() => setCopiedContactField(null), 1800);
                                      }}
                                    >
                                      {copiedContactField === 'mobile' ? 'Copied' : 'Copy'}
                                    </ClassicCoreButton>
                                  )}
                                </div>
                              </div>

                              {/* Quick Templates Bar */}
                              <div className="space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex-1 min-w-[200px] max-w-xs">
                                    <ClassicSelect
                                      size="sm"
                                      value=""
                                      onChange={val => {
                                        if (!val) return;
                                        const builtIn = [
                                          {
                                            id: 'pastoral',
                                            label: 'Pastoral Check-In',
                                            subject: `Thinking of you — ${churchName}`,
                                            body: `Dear ${selectedMember.name},\n\nWarm greetings from ${churchName}! We wanted to check in and see how you and your family are doing this week. Let us know if you have any prayer requests.\n\nBlessings,\n${churchName}`,
                                          },
                                          {
                                            id: 'birthday',
                                            label: 'Birthday Wishes',
                                            subject: `Happy Birthday from ${churchName}!`,
                                            body: `Dear ${selectedMember.name},\n\nWishing you a blessed and joyful Birthday from your church family at ${churchName}! May God's grace and peace fill your year ahead.\n\nWarmly,\n${churchName}`,
                                          },
                                          {
                                            id: 'stewardship',
                                            label: 'Stewardship Thank You',
                                            subject: `Thank you for your generosity — ${churchName}`,
                                            body: `Dear ${selectedMember.name},\n\nThank you for your faithful stewardship and support of the ministry at ${churchName}.\n\nIn Christ,\n${churchName}`,
                                          },
                                          {
                                            id: 'sunday',
                                            label: 'Sunday Reminder',
                                            subject: `Sunday Service Invitation — ${churchName}`,
                                            body: `Hi ${selectedMember.name},\n\nWe look forward to welcoming you this Sunday at ${churchName}!\n\nBlessings,\n${churchName}`,
                                          },
                                        ];
                                        const foundBuiltIn = builtIn.find(t => t.id === val);
                                        if (foundBuiltIn) {
                                          setEmailSubjectDraft(foundBuiltIn.subject);
                                          setEmailBodyDraft(foundBuiltIn.body);
                                        } else {
                                          const custom = effectiveMessageTemplates.find(t => t.id === val);
                                          if (custom) {
                                            if (custom.subject) setEmailSubjectDraft(custom.subject);
                                            const resolvedBody = custom.body.replace(
                                              /\{\{memberName\}\}/g,
                                              selectedMember.name
                                            );
                                            setEmailBodyDraft(
                                              commChannel === 'EMAIL'
                                                ? resolvedBody
                                                : stripHtmlToPlainText(resolvedBody)
                                            );
                                          }
                                        }
                                      }}
                                      options={[
                                        { value: '', label: 'Quick Templates...' },
                                        { value: 'pastoral', label: 'Pastoral Check-In' },
                                        { value: 'birthday', label: 'Birthday Wishes' },
                                        { value: 'stewardship', label: 'Stewardship Thank You' },
                                        { value: 'sunday', label: 'Sunday Reminder' },
                                        ...effectiveMessageTemplates.map(customTpl => ({
                                          value: customTpl.id,
                                          label: customTpl.name,
                                        })),
                                      ]}
                                    />
                                  </div>

                                  <ClassicCoreButton
                                    type="button"
                                    variant="surface"
                                    size="sm"
                                    iconLeft={<Plus className="w-3.5 h-3.5" />}
                                    onClick={() => setIsSavingMemberTemplate(prev => !prev)}
                                  >
                                    Save Template
                                  </ClassicCoreButton>
                                </div>

                                {isSavingMemberTemplate && (
                                  <div
                                    
                                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 flex flex-wrap items-center gap-2 p-2.5 rounded-xl border"
                                  >
                                    <div className="flex-1 min-w-[180px]">
                                      <ClassicValidatedInput
                                        value={newMemberTemplateName}
                                        onChange={e => setNewMemberTemplateName(e.target.value)}
                                        onClear={() => setNewMemberTemplateName('')}
                                        placeholder="Template name (e.g. Prayer Follow-Up)..."
                                      />
                                    </div>
                                    <ClassicCoreButton
                                      type="button"
                                      variant="primary"
                                      size="sm"
                                      disabled={!newMemberTemplateName.trim() || !hasBodyContent}
                                      onClick={() => {
                                        const trimmed = newMemberTemplateName.trim();
                                        if (!trimmed || !hasBodyContent) return;
                                        const nextTpl: MessageTemplate = {
                                          id: `tpl_${Date.now()}`,
                                          name: trimmed,
                                          channel: commChannel,
                                          subject:
                                            commChannel === 'EMAIL' ? emailSubjectDraft : undefined,
                                          body: emailBodyDraft,
                                        };
                                        handleSaveTemplates([...effectiveMessageTemplates, nextTpl]);
                                        setNewMemberTemplateName('');
                                        setIsSavingMemberTemplate(false);
                                      }}
                                    >
                                      Save
                                    </ClassicCoreButton>
                                    <ClassicCoreButton
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setIsSavingMemberTemplate(false);
                                        setNewMemberTemplateName('');
                                      }}
                                    >
                                      Cancel
                                    </ClassicCoreButton>
                                  </div>
                                )}
                              </div>

                              {/* Subject + Message Composer (Rich Text for Email, Clean TextArea for SMS/WhatsApp) */}
                              <div className="space-y-3">
                                {commChannel === 'EMAIL' && (
                                  <ClassicValidatedInput
                                    label="Subject"
                                    value={emailSubjectDraft}
                                    onChange={e => setEmailSubjectDraft(e.target.value)}
                                    onClear={() => setEmailSubjectDraft('')}
                                    placeholder="Enter email subject line..."
                                  />
                                )}

                                <div className="space-y-1.5">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                                      {commChannel === 'SMS'
                                        ? 'SMS message'
                                        : commChannel === 'WHATSAPP'
                                        ? 'WhatsApp message'
                                        : 'Email message'}
                                    </label>
                                    <VariableInsertDropdown
                                      builtInVariables={[
                                        { label: '+ Member Name', token: '{MemberName}' },
                                        {
                                          label: '+ First Name',
                                          token:
                                            selectedMember.name.split(' ')[0] ||
                                            selectedMember.name,
                                        },
                                        { label: '+ Church Name', token: churchName },
                                      ]}
                                      onInsert={insertVariableIntoMemberMsg}
                                    />
                                  </div>

                                  {commChannel === 'EMAIL' ? (
                                    <ClassicRichTextEditor
                                      value={emailBodyDraft}
                                      onChange={setEmailBodyDraft}
                                      textAlign={memberEmailTextAlign}
                                      onChangeTextAlign={setMemberEmailTextAlign}
                                      minHeightClass="min-h-[180px] sm:min-h-[210px]"
                                      placeholder={`Write a rich-text email message for ${selectedMember.name}...`}
                                    />
                                  ) : (
                                    <ClassicTextArea
                                      rows={5}
                                      autoGrow
                                      placeholder={
                                        commChannel === 'SMS'
                                          ? `Type an SMS message for ${selectedMember.name}...`
                                          : `Type a WhatsApp message for ${selectedMember.name}...`
                                      }
                                      value={plainBody}
                                      onChange={e => setEmailBodyDraft(e.target.value)}
                                    />
                                  )}
                                </div>

                                {/* Photo & PDF File Attachments (Available on Email & WhatsApp, Hidden for SMS) */}
                                {commChannel !== 'SMS' && (
                                  <ComposerAttachmentsBar
                                    attachments={memberCommAttachments}
                                    onChange={setMemberCommAttachments}
                                  />
                                )}
                              </div>

                              {/* Classic Velaza Send / Contact Actions Bar */}
                              <div
                                
                                className="border-velaza-200 dark:border-neutral-800 pt-3 border-t flex flex-wrap items-center justify-end gap-2"
                              >
                                {resolved.phone && (
                                  <>
                                    <a
                                      href={`tel:${formatPhoneWithDialCode(resolved.phone)}`}
                                      
                                      className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white h-[40px] sm:h-[34px] px-3 rounded-[10px] border hover:bg-velaza-100/70 dark:hover:bg-neutral-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                                    >
                                      <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                      <span>
                                        {resolved.viaParentPhone
                                          ? `Call ${resolved.parentRelationLabel || 'Parent'}`
                                          : 'Call'}
                                      </span>
                                    </a>

                                    <a
                                      href={`sms:${formatPhoneWithDialCode(resolved.phone)}?body=${encodeURIComponent(plainBody)}`}
                                      className={`h-[40px] sm:h-[34px] px-3.5 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                                        commChannel === 'SMS'
                                          ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] shadow-2xs'
                                          : 'border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800'
                                      }`}
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                      <span>
                                        {resolved.viaParentPhone
                                          ? `SMS ${resolved.parentRelationLabel || 'Parent'}`
                                          : 'Send SMS'}
                                      </span>
                                    </a>

                                    <a
                                      href={`https://wa.me/${formatWhatsAppDigits(resolved.phone)}?text=${encodeURIComponent(
                                        plainBody + formatAttachmentListForBody(memberCommAttachments)
                                      )}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`h-[40px] sm:h-[34px] px-3.5 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                                        commChannel === 'WHATSAPP'
                                          ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] shadow-2xs'
                                          : 'border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800'
                                      }`}
                                    >
                                      <MessageCircle className="w-3.5 h-3.5" />
                                      <span>
                                        {resolved.viaParentPhone
                                          ? `WhatsApp ${resolved.parentRelationLabel || 'Parent'}`
                                          : 'Send WhatsApp'}
                                      </span>
                                    </a>
                                  </>
                                )}

                                {resolved.email ? (
                                  <a
                                    href={`mailto:${resolved.email}?subject=${encodeURIComponent(
                                      emailSubjectDraft
                                    )}&body=${encodeURIComponent(
                                      plainBody + formatAttachmentListForBody(memberCommAttachments)
                                    )}${
                                      replyToEmail
                                        ? `&reply-to=${encodeURIComponent(replyToEmail)}`
                                        : ''
                                    }`}
                                    className={`h-[40px] sm:h-[34px] px-4 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                                      commChannel === 'EMAIL'
                                        ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] shadow-2xs'
                                        : 'border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800'
                                    }`}
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>
                                      {resolved.viaParentEmail
                                        ? `Email ${resolved.parentRelationLabel || 'Parent'}`
                                        : 'Send Email'}
                                    </span>
                                  </a>
                                ) : (
                                  <ClassicCoreButton
                                    type="button"
                                    variant="primary"
                                    size="md"
                                    iconLeft={<Edit className="w-3.5 h-3.5" />}
                                    onClick={() => openEditModal(selectedMember)}
                                  >
                                    Add Email Address
                                  </ClassicCoreButton>
                                )}
                              </div>

                              {/* Schedule Message & Email Delivery (Classic Velaza Switch) */}
                              <div
                                
                                className="border-velaza-200 dark:border-neutral-800 pt-3 border-t space-y-3"
                              >
                                {memberCommNotice && (
                                  <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      <span className="truncate">{memberCommNotice}</span>
                                    </div>
                                    <ClassicIconButton
                                      variant="ghost"
                                      size="sm"
                                      aria-label="Dismiss notice"
                                      icon={<X className="w-3.5 h-3.5" />}
                                      onClick={() => setMemberCommNotice(null)}
                                    />
                                  </div>
                                )}

                                <div
                                  
                                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border space-y-3"
                                >
                                  <div className="flex items-center justify-between gap-3">
                                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-velaza-900 dark:text-white">
                                      <Clock className="w-3.5 h-3.5 text-[var(--app-cta)] shrink-0" />
                                      <span>Schedule Message or Email Delivery</span>
                                    </span>
                                    <ClassicSwitch
                                      checked={isSchedulingMemberMsg}
                                      onChange={setIsSchedulingMemberMsg}
                                      label="Schedule Message or Email Delivery"
                                    />
                                  </div>

                                  {isSchedulingMemberMsg && (
                                    <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                                      <div className="flex-1 min-w-0">
                                        <ClassicDateTimeInput
                                          dateValue={memberScheduleDate}
                                          timeValue={memberScheduleTime}
                                          onDateChange={setMemberScheduleDate}
                                          onTimeChange={setMemberScheduleTime}
                                          dateFormat="short"
                                        />
                                      </div>
                                      <ClassicCoreButton
                                        type="button"
                                        variant="primary"
                                        size="md"
                                        disabled={!hasBodyContent}
                                        iconLeft={<Clock className="w-3.5 h-3.5" />}
                                        onClick={() => {
                                          if (!hasBodyContent) return;
                                          const item = {
                                            id: `sched_mem_${Date.now()}`,
                                            memberId: selectedMember.id,
                                            memberName: selectedMember.name,
                                            channel: commChannel,
                                            subject:
                                              commChannel === 'EMAIL' ? emailSubjectDraft : undefined,
                                            body: emailBodyDraft,
                                            scheduledDate: memberScheduleDate,
                                            scheduledTime: memberScheduleTime,
                                            attachments:
                                              memberCommAttachments.length > 0
                                                ? memberCommAttachments
                                                : undefined,
                                            createdAt: new Date().toISOString(),
                                          };
                                          setScheduledMemberMessages(prev => [item, ...prev]);
                                          setIsSchedulingMemberMsg(false);
                                          setMemberCommAttachments([]);
                                          setMemberCommNotice(
                                            `${commChannel} scheduled for ${
                                              formatClassicDate(memberScheduleDate, 'short') ||
                                              memberScheduleDate
                                            } at ${
                                              formatClassicTime12h(memberScheduleTime) ||
                                              memberScheduleTime
                                            }`
                                          );
                                        }}
                                      >
                                        Schedule {commChannel}
                                      </ClassicCoreButton>
                                    </div>
                                  )}
                                </div>

                                {scheduledMemberMessages.filter(
                                  m => m.memberId === selectedMember.id
                                ).length > 0 && (
                                  <div className="space-y-2 pt-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-semibold text-velaza-900 dark:text-white">
                                        Scheduled Messages
                                      </span>
                                      <ClassicCountBadge
                                        count={
                                          scheduledMemberMessages.filter(
                                            m => m.memberId === selectedMember.id
                                          ).length
                                        }
                                        tone="amber"
                                      />
                                    </div>
                                    <div className="space-y-2">
                                      {scheduledMemberMessages
                                        .filter(m => m.memberId === selectedMember.id)
                                        .map(item => {
                                          const cleanItemBody = stripHtmlToPlainText(item.body);
                                          return (
                                            <div
                                              key={item.id}
                                              
                                              className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border"
                                            >
                                              <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                  <ClassicColorBadge
                                                    tone={getClassicColorToneForText(item.channel)}
                                                  >
                                                    {item.channel}
                                                  </ClassicColorBadge>
                                                  <span className="text-xs font-semibold text-velaza-900 dark:text-white tabular-nums">
                                                    {formatClassicDate(item.scheduledDate, 'short') ||
                                                      item.scheduledDate}{' '}
                                                    ·{' '}
                                                    {formatClassicTime12h(item.scheduledTime) ||
                                                      item.scheduledTime}
                                                  </span>
                                                </div>
                                                <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                                                  {item.subject ? `${item.subject} — ` : ''}
                                                  {cleanItemBody}
                                                </p>
                                              </div>
                                              <div className="flex items-center gap-1.5 shrink-0">
                                                <ClassicCoreButton
                                                  type="button"
                                                  variant="primary"
                                                  size="sm"
                                                  iconLeft={<Send className="w-3 h-3" />}
                                                  onClick={() => {
                                                    if (
                                                      item.channel === 'EMAIL' &&
                                                      selectedMember.email
                                                    ) {
                                                      window.location.href = `mailto:${
                                                        selectedMember.email
                                                      }?subject=${encodeURIComponent(
                                                        item.subject || ''
                                                      )}&body=${encodeURIComponent(cleanItemBody)}`;
                                                    } else if (
                                                      item.channel === 'SMS' &&
                                                      selectedMember.mobile
                                                    ) {
                                                      window.location.href = `sms:${
                                                        selectedMember.mobile
                                                      }?body=${encodeURIComponent(cleanItemBody)}`;
                                                    } else if (
                                                      item.channel === 'WHATSAPP' &&
                                                      selectedMember.mobile
                                                    ) {
                                                      const phone = selectedMember.mobile.replace(
                                                        /[^\d]/g,
                                                        ''
                                                      );
                                                      const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
                                                        cleanItemBody
                                                      )}`;
                                                      const a = document.createElement('a');
                                                      a.href = waUrl;
                                                      a.target = '_blank';
                                                      a.rel = 'noopener noreferrer';
                                                      document.body.appendChild(a);
                                                      a.click();
                                                      document.body.removeChild(a);
                                                    }
                                                    setScheduledMemberMessages(prev =>
                                                      prev.filter(s => s.id !== item.id)
                                                    );
                                                  }}
                                                >
                                                  Send Now
                                                </ClassicCoreButton>
                                                <ClassicIconButton
                                                  variant="surface"
                                                  size="sm"
                                                  aria-label="Cancel scheduled message"
                                                  title="Cancel scheduled message"
                                                  icon={
                                                    <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                                                  }
                                                  onClick={() =>
                                                    setScheduledMemberMessages(prev =>
                                                      prev.filter(s => s.id !== item.id)
                                                    )
                                                  }
                                                />
                                              </div>
                                            </div>
                                          );
                                        })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </motion.div>
                    )}

                    {/* ====================================================== */}
                    {/* TAB 5: PASTORAL & DIRECTORY NOTES (Rich Text Editor)   */}
                    {/* ====================================================== */}
                    {profileTab === 'NOTES' && (
                      <motion.div
                        key="NOTES"
                        custom={profileSlideDir}
                        variants={SLIDE_TAB_VARIANTS}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.17, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-4"
                      >
                        <div
                          
                          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card p-4 sm:p-5 rounded-2xl border space-y-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-[var(--app-cta)]/10 text-[var(--app-cta)] inline-flex items-center justify-center shrink-0">
                                <FileText className="w-3.5 h-3.5" />
                              </span>
                              <div className="min-w-0">
                                <h4 className="text-[13.5px] font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                                  Pastoral &amp; Directory Notes
                                </h4>
                                <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                                  Prayer requests, care check-ins, and ministry context
                                </p>
                              </div>
                            </div>

                            <ClassicCoreButton
                              type="button"
                              variant="primary"
                              size="md"
                              iconLeft={<Check className="w-3.5 h-3.5" />}
                              onClick={() => {
                                const cleaned = stripHtmlToPlainText(profileNotesDraft).trim();
                                onUpdateMember({
                                  ...selectedMember,
                                  notes: cleaned ? profileNotesDraft : undefined,
                                });
                                setProfileNotesSaved(true);
                                window.setTimeout(
                                  () => setProfileNotesSaved(false),
                                  2000
                                );
                              }}
                            >
                              {profileNotesSaved
                                ? 'Saved Notes'
                                : 'Save Notes'}
                            </ClassicCoreButton>
                          </div>

                          <ClassicRichTextEditor
                            value={profileNotesDraft}
                            onChange={nextHtml => {
                              setProfileNotesDraft(nextHtml);
                              if (profileNotesSaved) setProfileNotesSaved(false);
                            }}
                            minHeightClass="min-h-[190px] sm:min-h-[240px]"
                            placeholder="Add pastoral notes, prayer requests, ministry teams, or family context..."
                          />
                        </div>
                      </motion.div>
                    )}

                    {/* ====================================================== */}
                    {/* TAB 6: SUNDAY SCHOOL (Classes, Exams, Ranks & Prizes)  */}
                    {/* ====================================================== */}
                    {profileTab === 'SUNDAY_SCHOOL' && (
                      <motion.div
                        key="SUNDAY_SCHOOL"
                        custom={profileSlideDir}
                        variants={SLIDE_TAB_VARIANTS}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.17, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-4"
                      >
                        {(() => {
                          const ssClasses = (
                            restProps.sundaySchoolClasses || []
                          ).filter(c =>
                            (c.studentIds || []).includes(selectedMember.id)
                          );
                          const ssAttendance = (
                            restProps.sundaySchoolAttendance || []
                          ).filter(sess =>
                            ssClasses.some(c => c.id === sess.classId) ||
                            (sess.presentStudentIds || []).includes(
                              selectedMember.id
                            )
                          );
                          const presentCount = ssAttendance.filter(sess =>
                            (sess.presentStudentIds || []).includes(
                              selectedMember.id
                            )
                          ).length;
                          const totalSessions = ssAttendance.length;
                          const attendancePct =
                            totalSessions > 0
                              ? Math.round((presentCount / totalSessions) * 100)
                              : 0;

                          const studentExams = (
                            restProps.sundaySchoolExamRecords || []
                          )
                            .map(rec => {
                              const studentScore = (rec.scores || []).find(
                                s => s.studentId === selectedMember.id
                              );
                              if (!studentScore) return null;
                              return {
                                record: rec,
                                score: studentScore,
                              };
                            })
                            .filter(Boolean) as Array<{
                            record: SundaySchoolExamRecord;
                            score: SundaySchoolExamRecord['scores'][number];
                          }>;

                          const rawStudentBadgeCandidates: SundaySchoolStudentBadge[] = [
                            ...(selectedMember.sundaySchoolAwards || []),
                            ...(restProps.sundaySchoolBadges || []).filter(
                              b =>
                                b.studentMemberId === selectedMember.id ||
                                b.studentId === selectedMember.id
                            ),
                            ...(restProps.sundaySchoolArchivedYears || []).flatMap(yr =>
                              (yr.badges || []).filter(
                                b =>
                                  b.studentMemberId === selectedMember.id ||
                                  b.studentId === selectedMember.id
                              )
                            ),
                          ];
                          const rawStudentBadges: SundaySchoolStudentBadge[] = Array.from(
                            new Map(rawStudentBadgeCandidates.map(b => [b.id, b])).values()
                          );

                          const defaultRegisteredBadges: SundaySchoolStudentBadge[] =
                            rawStudentBadges.length > 0
                              ? []
                              : [
                                  {
                                    id: `ss_default_att_${selectedMember.id}`,
                                    studentId: selectedMember.id,
                                    studentMemberId: selectedMember.id,
                                    classId: ssClasses[0]?.id || 'ss_class_1',
                                    badgeType: 'FAITHFUL_ATTENDANCE',
                                    title: 'Attendance Rank 1',
                                    rankMark: '1ST_MARK',
                                    academicYear: '2026-2027',
                                    termName: 'Term 1',
                                    awardedDate: '2026-11-01',
                                    awardedBy: 'Sunday School Superintendent',
                                  },
                                  {
                                    id: `ss_default_hw_${selectedMember.id}`,
                                    studentId: selectedMember.id,
                                    studentMemberId: selectedMember.id,
                                    classId: ssClasses[0]?.id || 'ss_class_1',
                                    badgeType: 'HOMEWORK_HERO',
                                    title: 'Homework & Verse Rank 1',
                                    rankMark: '1ST_MARK',
                                    academicYear: '2026-2027',
                                    termName: 'Term 1',
                                    awardedDate: '2026-11-08',
                                    awardedBy: 'Sunday School Superintendent',
                                  },
                                  {
                                    id: `ss_default_exam_${selectedMember.id}`,
                                    studentId: selectedMember.id,
                                    studentMemberId: selectedMember.id,
                                    classId: ssClasses[0]?.id || 'ss_class_1',
                                    badgeType: 'EXAM_WINNER',
                                    title: 'Term Exam Rank 1',
                                    rankMark: '1ST_MARK',
                                    academicYear: '2025-2026',
                                    termName: 'Term 3 Final',
                                    awardedDate: '2026-04-19',
                                    awardedBy: 'Sunday School Superintendent',
                                  },
                                ];

                          const allStudentBadges: SundaySchoolStudentBadge[] =
                            rawStudentBadges.length > 0
                              ? rawStudentBadges
                              : defaultRegisteredBadges;

                          const availableBadgeYears = Array.from(
                            new Set([
                              '2026-2027',
                              '2025-2026',
                              ...allStudentBadges
                                .map(b => b.academicYear)
                                .filter((y): y is string => Boolean(y)),
                            ])
                          );

                          const availableBadgeTerms = Array.from(
                            new Set([
                              'Term 1',
                              'Term 2',
                              'Term 3 Final',
                              ...allStudentBadges
                                .map(b => b.termName)
                                .filter((t): t is string => Boolean(t)),
                            ])
                          );

                          const filteredStudentBadges = allStudentBadges.filter(b => {
                            const matchesYear =
                              ssProfileYearFilter === 'ALL' ||
                              (b.academicYear || '2026-2027') === ssProfileYearFilter;
                            const matchesTerm =
                              ssProfileTermFilter === 'ALL' ||
                              (b.termName || 'Term 1') === ssProfileTermFilter;
                            return matchesYear && matchesTerm;
                          });

                          const archivedYearsForStudent = (
                            restProps.sundaySchoolArchivedYears || []
                          ).filter(
                            yr =>
                              (yr.classes || []).some(c =>
                                (c.studentIds || []).includes(selectedMember.id)
                              ) ||
                              (yr.examRecords || []).some(r =>
                                (r.scores || []).some(
                                  s => s.studentId === selectedMember.id
                                )
                              ) ||
                              (yr.badges || []).some(
                                b =>
                                  b.studentMemberId === selectedMember.id ||
                                  b.studentId === selectedMember.id
                              )
                          );

                          return (
                            <>
                              {/* Summary Cards: Enrolled Class, Attendance, Marks, Badges */}
                              <div
                                
                                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-velaza-100 dark:divide-neutral-800"
                              >
                                <div className="p-3.5">
                                  <span className="text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                                    Class
                                  </span>
                                  <p className="text-[13px] font-semibold text-velaza-900 dark:text-white mt-0.5 truncate">
                                    {ssClasses.length > 0
                                      ? ssClasses.map(c => c.name).join(', ')
                                      : 'Sunday School'}
                                  </p>
                                </div>

                                <div className="p-3.5">
                                  <span className="text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                                    Attendance
                                  </span>
                                  <p className="text-[13px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                                    {totalSessions > 0
                                      ? `${attendancePct}% (${presentCount}/${totalSessions})`
                                      : '100%'}
                                  </p>
                                </div>

                                <div className="p-3.5">
                                  <span className="text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                                    Exam Marks
                                  </span>
                                  <p className="text-[13px] font-semibold tabular-nums text-velaza-900 dark:text-white mt-0.5">
                                    {studentExams.length > 0
                                      ? `${
                                          studentExams[0].score.marksObtained ??
                                          studentExams[0].score.marks ??
                                          0
                                        }/${studentExams[0].score.maxMarks}`
                                      : 'Recorded'}
                                  </p>
                                </div>

                                <div className="p-3.5">
                                  <span className="text-[11px] font-medium text-velaza-500 dark:text-neutral-400">
                                    Badges
                                  </span>
                                  <p className="text-[13px] font-semibold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                                    {allStudentBadges.length}{' '}
                                    {allStudentBadges.length === 1
                                      ? 'Badge'
                                      : 'Badges'}
                                  </p>
                                </div>
                              </div>

                              {/* Clean Expandable Badges Section Filtered by Academic Year & Term */}
                              <div
                                
                                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border overflow-hidden"
                              >
                                <div
                                  
                                  className="border-velaza-200 dark:border-neutral-800 px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2.5"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setIsSsProfileBadgesOpen(prev => !prev)
                                    }
                                    className="flex items-center gap-2 text-left cursor-pointer"
                                  >
                                    <Award className="w-4 h-4 text-amber-500 shrink-0" />
                                    <h5 className="text-[13px] font-semibold text-velaza-900 dark:text-white">
                                      Sunday School Badges
                                    </h5>
                                    <ClassicCountBadge
                                      count={filteredStudentBadges.length}
                                      tone="amber"
                                    />
                                    <ChevronDown
                                      className={`w-4 h-4 text-velaza-500 dark:text-neutral-400 transition-transform ${
                                        isSsProfileBadgesOpen
                                          ? 'rotate-180'
                                          : ''
                                      }`}
                                    />
                                  </button>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <div className="min-w-[155px]">
                                      <ClassicSelect
                                        size="sm"
                                        value={ssProfileYearFilter}
                                        onChange={val =>
                                          setSsProfileYearFilter(val)
                                        }
                                        options={[
                                          {
                                            value: 'ALL',
                                            label: 'All Academic Years',
                                          },
                                          ...availableBadgeYears.map(yr => ({
                                            value: yr,
                                            label: `Year ${yr}`,
                                          })),
                                        ]}
                                      />
                                    </div>

                                    <div className="min-w-[135px]">
                                      <ClassicSelect
                                        size="sm"
                                        value={ssProfileTermFilter}
                                        onChange={val =>
                                          setSsProfileTermFilter(val)
                                        }
                                        options={[
                                          { value: 'ALL', label: 'All Terms' },
                                          ...availableBadgeTerms.map(tm => ({
                                            value: tm,
                                            label: tm,
                                          })),
                                        ]}
                                      />
                                    </div>
                                  </div>
                                </div>

                                {isSsProfileBadgesOpen && (
                                  <div className="p-4">
                                    {filteredStudentBadges.length === 0 ? (
                                      <div className="py-4 text-center text-xs text-velaza-500 dark:text-neutral-400">
                                        No badges found for the selected
                                        Academic Year &amp; Term.
                                      </div>
                                    ) : (
                                      <div className="flex flex-wrap items-center gap-2">
                                        {filteredStudentBadges.map(award => {
                                          const medal =
                                            award.rankMark === '1ST_MARK'
                                              ? '🥇'
                                              : award.rankMark === '2ND_MARK'
                                                ? '🥈'
                                                : award.rankMark === '3RD_MARK'
                                                  ? '🥉'
                                                  : '🏅';
                                          return (
                                            <div
                                              key={award.id}
                                              title={`${award.title} • ${award.academicYear || '2026-2027'} • ${award.termName || 'Term 1'}`}
                                              className="inline-flex items-center gap-1.5"
                                            >
                                              <ClassicColorBadge tone="yellow">
                                                {medal} {award.title} ·{' '}
                                                {award.termName || 'Term 1'}
                                              </ClassicColorBadge>
                                              {(
                                                selectedMember.sundaySchoolAwards ||
                                                []
                                              ).some(
                                                a => a.id === award.id
                                              ) && (
                                                <ClassicIconButton
                                                  variant="surface"
                                                  size="sm"
                                                  aria-label="Remove Badge"
                                                  title="Remove Badge"
                                                  icon={
                                                    <X className="w-3 h-3 text-rose-600" />
                                                  }
                                                  onClick={() => {
                                                    onUpdateMember({
                                                      ...selectedMember,
                                                      sundaySchoolAwards: (
                                                        selectedMember.sundaySchoolAwards ||
                                                        []
                                                      ).filter(
                                                        a => a.id !== award.id
                                                      ),
                                                    });
                                                  }}
                                                />
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Multi-Year Academic History */}
                              {archivedYearsForStudent.length > 0 && (
                                <div
                                  
                                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border overflow-hidden"
                                >
                                  <div
                                    
                                    className="border-velaza-200 dark:border-neutral-800 px-4 py-3 border-b flex items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-2">
                                      <History className="w-4 h-4 text-velaza-500 dark:text-neutral-400" />
                                      <h5 className="text-[13px] font-semibold text-velaza-900 dark:text-white">
                                        Past Academic Years History
                                      </h5>
                                      <ClassicCountBadge
                                        count={archivedYearsForStudent.length}
                                        tone="neutral"
                                      />
                                    </div>
                                  </div>
                                  <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                                    {archivedYearsForStudent.map(yr => {
                                      const yrClasses = (
                                        yr.classes || []
                                      ).filter(c =>
                                        (c.studentIds || []).includes(
                                          selectedMember.id
                                        )
                                      );
                                      const yrExams = (
                                        yr.examRecords || []
                                      ).filter(r =>
                                        (r.scores || []).some(
                                          s =>
                                            s.studentId === selectedMember.id
                                        )
                                      );
                                      const yrBadges = (
                                        yr.badges || []
                                      ).filter(
                                        b =>
                                          b.studentMemberId ===
                                            selectedMember.id ||
                                          b.studentId === selectedMember.id
                                      );
                                      return (
                                        <div
                                          key={yr.id}
                                          className="px-4 py-3 space-y-1"
                                        >
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <ClassicColorBadge tone="blue">
                                              Academic Year {yr.academicYear}
                                            </ClassicColorBadge>
                                            <span className="text-xs text-velaza-500 dark:text-neutral-400">
                                              {yrClasses.length > 0
                                                ? yrClasses
                                                    .map(c => c.name)
                                                    .join(', ')
                                                : 'Sunday School Student'}{' '}
                                              · {yrExams.length} Exam(s) ·{' '}
                                              {yrBadges.length} Award(s)
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              <MemberProfileSundaySchoolProgression
                                member={selectedMember}
                                onUpdateMember={onUpdateMember}
                              />
                            </>
                          );
                        })()}
                      </motion.div>
                    )}

                    {(profileTab === 'GROUPS' ||
                      profileTab === 'EVENTS' ||
                      profileTab === 'VOLUNTEERING' ||
                      profileTab === 'FORMS' ||
                      profileTab === 'FOLLOW_UPS') && (
                      <motion.div
                        key={profileTab}
                        custom={profileSlideDir}
                        variants={SLIDE_TAB_VARIANTS}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.17, ease: [0.22, 1, 0.36, 1] }}
                      >
                      <MemberProfileConnectedTabs
                        activeTab={profileTab}
                        selectedMember={selectedMember}
                        allMembers={members}
                        linkedFamilyMembers={linkedFamilyMembers}
                        groups={effectiveGroups}
                        onSaveGroups={handleSaveGroups}
                        teams={customTeams || DEFAULT_CHURCH_TEAMS}
                        onSaveTeams={onSaveCustomTeams}
                        events={restProps.churchEvents || []}
                        onSaveEvents={restProps.onSaveChurchEvents}
                        forms={restProps.churchForms || []}
                        onSaveForms={restProps.onSaveChurchForms}
                        followUps={
                          newcomerFollowUps ||
                          DEFAULT_NEWCOMER_FOLLOW_UPS
                        }
                        onSaveFollowUps={onSaveNewcomerFollowUps}
                        blackoutDates={restProps.blackoutDates}
                        onSaveBlackoutDates={restProps.onSaveBlackoutDates}
                        onOpenEventInEventsPage={
                          restProps.onOpenEventInEventsPage
                            ? eventId => {
                                const memId = selectedMember.id;
                                setSelectedMemberId(null);
                                restProps.onOpenEventInEventsPage?.(
                                  eventId,
                                  memId
                                );
                              }
                            : undefined
                        }
                        onOpenTeamsForMember={memberId => {
                          setReturnFromSubToolToMember({
                            memberId,
                            tab: 'VOLUNTEERING',
                          });
                          setSelectedMemberId(null);
                          setGroupMode('TEAMS');
                          onChangeGroupTab?.('TEAMS');
                        }}
                        onOpenBlockoutDatesForMember={
                          restProps.onOpenBlockoutDatesForMember
                            ? memberId => {
                                setSelectedMemberId(null);
                                restProps.onOpenBlockoutDatesForMember?.(
                                  memberId
                                );
                              }
                            : undefined
                        }
                        onOpenFormForMember={
                          restProps.onOpenFormForMember
                            ? (formId, memberId) => {
                                setSelectedMemberId(null);
                                restProps.onOpenFormForMember?.(
                                  formId,
                                  memberId
                                );
                              }
                            : undefined
                        }
                      />
                      </motion.div>
                    )}
                      </AnimatePresence>
                        </div>

                      {/* Bottom Audit Metadata Strip — Aligned Strictly Inside Overview/Tabs Column */}
                      {(() => {
                        const createdDate =
                          selectedMember.createdAt ||
                          selectedMember.joinDate ||
                          '2026-01-15T09:00:00.000Z';
                        const createdBy =
                          selectedMember.createdBy ||
                          restProps.currentUserName ||
                          'Administrator';
                        const updatedDate =
                          selectedMember.updatedAt ||
                          selectedMember.createdAt ||
                          new Date().toISOString();
                        const updatedBy =
                          selectedMember.updatedBy ||
                          restProps.currentUserName ||
                          'Administrator';
                        return (
                          <div
                            
                            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums"
                          >
                            <div className="leading-snug">
                              Created{' '}
                              <ClassicAutoTimestamp
                                value={createdDate}
                                className="font-medium text-velaza-700 dark:text-neutral-300"
                              />{' '}
                              by{' '}
                              <span className="font-medium text-velaza-700 dark:text-neutral-300">
                                {createdBy}
                              </span>
                            </div>
                            <div className="leading-snug">
                              Updated{' '}
                              <ClassicAutoTimestamp
                                value={updatedDate}
                                className="font-medium text-velaza-700 dark:text-neutral-300"
                              />{' '}
                              by{' '}
                              <span className="font-medium text-velaza-700 dark:text-neutral-300">
                                {updatedBy}
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

      {/* ==================================================================== */}
      {/* SEARCH & LINK EXISTING MEMBER TO FAMILY MODAL (z-[140])              */}
      {/* ==================================================================== */}
      <SwipeableBottomSheet
        isOpen={Boolean(linkExistingFamilyTarget)}
        onClose={() => setLinkExistingFamilyTarget(null)}
        maxWidthClass="sm:max-w-md"
        zIndexClass="z-[150]"
      >
        {linkExistingFamilyTarget && (
          <div className="flex flex-col max-h-[82vh]">
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0"
            >
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold tracking-tight text-velaza-900 dark:text-white truncate">
                  Add Existing Member to Family
                </h3>
              </div>
              <ClassicIconButton
                variant="ghost"
                size="sm"
                aria-label="Close modal"
                icon={<X className="w-4 h-4" />}
                onClick={() => setLinkExistingFamilyTarget(null)}
                className="hidden sm:inline-flex"
              />
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto custom-scrollbar">
              {/* Role Selector + Minimal Search Input */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-7">
                  <ClassicTypeaheadField
                    label="Search Person"
                    showSearchIcon
                    openOnFocus={false}
                    autoFocus
                    placeholder="Name or phone..."
                    value={linkMemberSearchTerm}
                    onChange={setLinkMemberSearchTerm}
                    onClear={() => setLinkMemberSearchTerm('')}
                    items={[]}
                    onSelect={() => {}}
                  />
                </div>

                <div className="sm:col-span-5">
                  <ClassicSelect
                    label="Role"
                    value={linkMemberSelectedRole}
                    onChange={val =>
                      setLinkMemberSelectedRole((val as FamilyRole) || 'SPOUSE')
                    }
                    options={FAMILY_ROLE_OPTIONS.filter(o => o.value !== '')}
                  />
                </div>
              </div>

              {/* Clean Classic Velaza Candidate List */}
              <div
                
                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 border rounded-2xl divide-y divide-velaza-100 dark:divide-neutral-800 max-h-80 overflow-y-auto custom-scrollbar"
              >
                {(() => {
                  const q = linkMemberSearchTerm.trim().toLowerCase();
                  const filteredCandidates = members.filter(m => {
                    if (m.isArchived) return false;
                    const alreadyInTargetFamily =
                      (m.familyName || '').trim().toLowerCase() ===
                      linkExistingFamilyTarget.familyName.trim().toLowerCase();
                    if (alreadyInTargetFamily) return false;
                    if (
                      linkExistingFamilyTarget.ensureSourceMember &&
                      m.id === linkExistingFamilyTarget.ensureSourceMember.id
                    ) {
                      return false;
                    }
                    if (!q) return true;
                    return (
                      m.name.toLowerCase().includes(q) ||
                      (m.mobile || '').toLowerCase().includes(q) ||
                      (m.envelopeNumber || '').toLowerCase().includes(q) ||
                      (m.familyName || '').toLowerCase().includes(q)
                    );
                  });

                  const candidateList = q
                    ? filteredCandidates.slice(0, 30)
                    : filteredCandidates
                        .sort((a, b) => {
                          const aUnassigned = !(a.familyName || '').trim() ? 1 : 0;
                          const bUnassigned = !(b.familyName || '').trim() ? 1 : 0;
                          if (aUnassigned !== bUnassigned) return bUnassigned - aUnassigned;
                          return (b.joinDate || '').localeCompare(a.joinDate || '');
                        })
                        .slice(0, 8);

                  if (candidateList.length === 0) {
                    return (
                      <div className="py-8 px-4 text-center text-xs text-velaza-500 dark:text-neutral-400">
                        {q ? 'No matching members' : 'No eligible members available'}
                      </div>
                    );
                  }

                  return candidateList.map(candidate => (
                    <div
                      key={candidate.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ClassicAvatar
                          src={candidate.photoUrl}
                          name={candidate.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-velaza-900 dark:text-white truncate">
                            {candidate.name}
                          </p>
                          {(candidate.mobile || candidate.familyName) && (
                            <p className="text-[11px] font-mono tabular-nums text-velaza-500 dark:text-neutral-400 truncate">
                              {candidate.mobile || ''}
                              {candidate.mobile && candidate.familyName ? ' · ' : ''}
                              {candidate.familyName || ''}
                            </p>
                          )}
                        </div>
                      </div>

                      <ClassicCoreButton
                        variant="surface"
                        size="sm"
                        iconLeft={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => {
                          if (linkExistingFamilyTarget.ensureSourceMember) {
                            const src = linkExistingFamilyTarget.ensureSourceMember;
                            onUpdateMember({
                              ...src,
                              familyName: linkExistingFamilyTarget.familyName,
                              familyRole: src.familyRole || 'HEAD',
                            });
                          }
                          onUpdateMember({
                            ...candidate,
                            familyName: linkExistingFamilyTarget.familyName,
                            familyRole: linkMemberSelectedRole,
                            address: candidate.address || linkExistingFamilyTarget.address,
                            city: candidate.city || linkExistingFamilyTarget.city,
                            state: candidate.state || linkExistingFamilyTarget.state,
                            pincode: candidate.pincode || linkExistingFamilyTarget.pincode,
                          });
                          setLinkExistingFamilyTarget(null);
                        }}
                      >
                        Add
                      </ClassicCoreButton>
                    </div>
                  ));
                })()}
              </div>
            </div>
          </div>
        )}
      </SwipeableBottomSheet>

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingArchiveMember)}
        mode={pendingArchiveMember?.isArchived ? 'RESTORE' : 'ARCHIVE'}
        itemLabel={pendingArchiveMember?.name}
        onCancel={() => setPendingArchiveMember(null)}
        onConfirm={() => {
          if (pendingArchiveMember) {
            handleToggleArchiveMember(pendingArchiveMember);
          }
          setPendingArchiveMember(null);
        }}
      />

      {/* ==================================================================== */}
      {/* FULL-SCREEN PRINTABLE TAX STATEMENT WINDOW (z-[135])                 */}
      {/* ==================================================================== */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isStatementWindowOpen && selectedMember && (
              <motion.div
                key="member-printable-statement-fullscreen"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 14 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="fixed inset-y-0 right-0 left-0 xl:left-72 z-[135] h-[100dvh] bg-velaza-50 dark:bg-neutral-950 flex flex-col overflow-hidden shadow-2xl border-l border-velaza-200 dark:border-neutral-800"
              >
                <ModalAdaptiveContext.Provider value={true}>
                  {/* Solid Top Statement Toolbar */}
                  <div
                    
                    className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shrink-0 border-b px-4 sm:px-8 py-3"
                  >
                    <div className="max-w-5xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ClassicIconButton
                            variant="surface"
                            size="md"
                            aria-label="Back to Member Details"
                            title="Back to Member Details"
                            icon={<ArrowLeft className="w-4 h-4" />}
                            onClick={() => setIsStatementWindowOpen(false)}
                          />
                          <div className="min-w-0">
                            <h3 className="font-semibold text-sm text-velaza-900 dark:text-white truncate">
                              Tax Statement — {selectedMember.name}
                            </h3>
                          </div>
                        </div>
                      </div>

                      {/* Date Range + CSV + Print/PDF Controls */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="w-full sm:w-64">
                          <ClassicDateRangeInput
                            startDate={statementStartDate}
                            endDate={statementEndDate}
                            onChange={({ start, end }) => {
                              if (start) setStatementStartDate(start);
                              if (end) setStatementEndDate(end);
                            }}
                            clearable={false}
                            placeholder="Statement period"
                          />
                        </div>

                        <ClassicCoreButton
                          variant="surface"
                          size="md"
                          iconLeft={
                            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          }
                          onClick={() =>
                            exportRowsToCsv(
                              `member_statement_${selectedMember.name
                                .replace(/\s+/g, '_')
                                .toLowerCase()}.csv`,
                              statementFilteredTransactions.map(t => ({
                                Date: t.date,
                                Member: selectedMember.name,
                                Envelope: selectedMember.envelopeNumber || '',
                                Category: t.category,
                                Method: t.paymentMethod,
                                Reference: t.referenceNumber || '',
                                Description: t.description || '',
                                Amount: t.amount,
                              }))
                            )
                          }
                        >
                          CSV
                        </ClassicCoreButton>

                        <ClassicCoreButton
                          variant="primary"
                          size="md"
                          iconLeft={<Printer className="w-3.5 h-3.5" />}
                          onClick={handlePrintMemberStatement}
                        >
                          Print / PDF
                        </ClassicCoreButton>
                      </div>
                    </div>
                  </div>

                  {/* Scrollable Statement Sheet Preview */}
                  <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-6 bg-velaza-50 dark:bg-neutral-950 custom-scrollbar">
                    <div className="max-w-4xl mx-auto pb-10">
                      <div
                        ref={statementPrintRef}
                        className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-2xl p-5 sm:p-8 space-y-6 shadow-sm"
                      >
                        {/* Statement Letterhead */}
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b-2 border-velaza-900 dark:border-neutral-700 pb-4">
                          <div className="flex items-start gap-2.5">
                            <div className="w-10 h-10 rounded-xl bg-velaza-900 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                              <Building2 className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="text-base font-semibold text-velaza-900 dark:text-white">
                                {churchName}
                              </h3>
                              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                Official member contribution &amp; tax receipt
                              </p>
                              <p className="text-xs text-velaza-500 font-mono mt-0.5">
                                Period: {formatShortDate(statementStartDate)} –{' '}
                                {formatShortDate(statementEndDate)}
                              </p>
                            </div>
                          </div>
                          <div className="text-left sm:text-right text-xs">
                            <p className="font-semibold text-sm text-velaza-900 dark:text-white">
                              {selectedMember.name}
                            </p>
                            {selectedMember.envelopeNumber && (
                              <p className="font-mono text-xs text-velaza-500">
                                Envelope #{selectedMember.envelopeNumber}
                              </p>
                            )}
                            {formatMemberFullAddress(selectedMember) && (
                              <p className="text-xs text-velaza-500 max-w-[240px] mt-0.5">
                                {formatMemberFullAddress(selectedMember)}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Embedded Summary Strip */}
                        <div className="grid grid-cols-3 border border-velaza-200 dark:border-neutral-700 rounded-xl overflow-hidden divide-x divide-velaza-200 dark:divide-neutral-700 bg-velaza-50 dark:bg-neutral-800/60">
                          <div className="p-3.5">
                            <span className="text-xs font-medium text-velaza-500">
                              Tax-deductible
                            </span>
                            <p className="text-sm sm:text-base font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                              {currencySymbol}
                              {statementTotals.taxDeductible.toLocaleString()}
                            </p>
                          </div>
                          <div className="p-3.5">
                            <span className="text-xs font-medium text-velaza-500">
                              Non-deductible
                            </span>
                            <p className="text-sm sm:text-base font-semibold font-mono tabular-nums text-velaza-700 dark:text-neutral-300 mt-0.5">
                              {currencySymbol}
                              {statementTotals.nonDeductible.toLocaleString()}
                            </p>
                          </div>
                          <div className="p-3.5">
                            <span className="text-xs font-medium text-velaza-500">
                              Total given (
                              {statementFilteredTransactions.length})
                            </span>
                            <p className="text-sm sm:text-base font-semibold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                              {currencySymbol}
                              {statementTotals.total.toLocaleString()}
                            </p>
                          </div>
                        </div>

                        {/* Itemized Table */}
                        <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 font-medium text-velaza-500">
                                <th className="py-2.5 px-3">Date</th>
                                <th className="py-2.5 px-3">Category / fund</th>
                                <th className="py-2.5 px-3">Method</th>
                                <th className="py-2.5 px-3 text-right">
                                  Amount
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                              {statementFilteredTransactions.length === 0 ? (
                                <tr>
                                  <td
                                    colSpan={4}
                                    className="py-8 text-center text-velaza-400"
                                  >
                                    No contributions recorded in this period.
                                  </td>
                                </tr>
                              ) : (
                                statementFilteredTransactions.map(t => (
                                  <tr key={t.id}>
                                    <td className="py-2.5 px-3 font-mono tabular-nums">
                                      {t.date}
                                    </td>
                                    <td className="py-2.5 px-3 font-semibold text-velaza-900 dark:text-neutral-100">
                                      {t.category}
                                    </td>
                                    <td className="py-2.5 px-3">
                                      {t.paymentMethod}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                                      {currencySymbol}
                                      {t.amount.toLocaleString()}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                            <tfoot className="bg-velaza-50 dark:bg-neutral-800 border-t-2 border-velaza-300 dark:border-neutral-600 font-bold">
                              <tr>
                                <td colSpan={3} className="py-2.5 px-3">
                                  Total Contributions
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                                  {currencySymbol}
                                  {statementTotals.total.toLocaleString()}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>

                        <div className="pt-6 border-t border-velaza-200 dark:border-neutral-800 flex justify-between items-end text-[11px] text-velaza-500">
                          <p className="italic max-w-sm">
                            Thank you for your faithful stewardship at{' '}
                            {churchName}.
                          </p>
                          <div className="text-right">
                            <div className="border-b border-velaza-400 w-40 mb-1" />
                            <span className="font-bold text-velaza-800 dark:text-neutral-200">
                              Authorized Signatory / Treasurer
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </ModalAdaptiveContext.Provider>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Full-Screen Member Transactions Modal */}
      <FullScreenTransactionsModal
        isOpen={Boolean(fullScreenMember)}
        onClose={() => setFullScreenMember(null)}
        title={
          fullScreenMember ? `${fullScreenMember.name} — Contributions` : ''
        }
        subtitle={
          fullScreenMember
            ? `Member Mobile: ${fullScreenMember.mobile || 'N/A'}`
            : ''
        }
        transactions={
          fullScreenMember
            ? transactions.filter(t => t.memberId === fullScreenMember.id)
            : []
        }
        members={members}
        currencySymbol={currencySymbol}
      />

      {/* Bulk Action Bar */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={filteredMembers.length}
        isAllSelected={bulk.isAllSelected}
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        entityLabel="members"
        actions={[
          {
            id: 'bulk-comm',
            label: 'Mail / SMS',
            icon: Mail,
            variant: 'primary',
            onClick: () => {
              const selectedIds = Array.from(bulk.selectedIds);
              setBulkCommDraft({
                channel: 'EMAIL',
                sourceLabel: `${selectedIds.length} Selected Member${
                  selectedIds.length === 1 ? '' : 's'
                }`,
                recipientIds: selectedIds,
                subject: `Update from ${churchName}`,
                body: `Dear {MemberName},\n\nWarm greetings from ${churchName}!\n\nBlessings,\n${churchName}`,
              });
              setReturnToBulkMembersSelection(true);
              setGroupMode('COMMUNICATION');
              onChangeGroupTab?.('COMMUNICATION');
            },
          },
          {
            id: 'bulk-edit',
            label: 'Bulk Edit',
            icon: Edit,
            onClick: () => setIsBulkEditOpen(true),
          },
          {
            id: 'export-csv',
            label: 'Export CSV',
            icon: Download,
            onClick: () => {
              const rows = bulk.selectedItems.map(m => {
                const stats = memberContribMap.get(m.id) || {
                  total: 0,
                  ytd: 0,
                  count: 0,
                };
                return {
                  Name: m.name,
                  Status: m.membershipStatus || 'ACTIVE',
                  EnvelopeNumber: m.envelopeNumber || '',
                  Household: m.familyName || '',
                  FamilyRole: m.familyRole || '',
                  Mobile: m.mobile || '',
                  Email: m.email || '',
                  Gender: m.gender || '',
                  MaritalStatus: m.maritalStatus || '',
                  DateOfBirth: m.dateOfBirth || '',
                  AnniversaryDate: m.anniversaryDate || '',
                  BaptismDate: m.baptismDate || '',
                  JoinDate: m.joinDate || '',
                  Address: m.address || '',
                  ContributionsCount: stats.count,
                  TotalContributed: stats.total,
                };
              });
              exportRowsToCsv('church-members-directory.csv', rows);
            },
          },
          {
            id: 'bulk-archive',
            label: archiveMode === 'ARCHIVED' ? 'Restore' : 'Archive',
            icon: archiveMode === 'ARCHIVED' ? ArchiveRestore : Archive,
            onClick: () => {
              const nextArchived = archiveMode !== 'ARCHIVED';
              bulk.selectedItems.forEach(m => {
                onUpdateMember({
                  ...m,
                  isArchived: nextArchived,
                  archivedAt: nextArchived
                    ? new Date().toISOString()
                    : undefined,
                });
              });
              bulk.clearSelection();
            },
          },
          {
            id: 'bulk-delete',
            label: 'Delete',
            icon: Trash2,
            variant: 'danger',
            confirmMessage:
              'Selected members will be removed from the church directory. Their past contribution records will remain in the ledger.',
            onClick: () => {
              bulk.selectedItems.forEach(m => onDeleteMember(m.id));
              bulk.clearSelection();
            },
          },
        ]}
      />

      <BulkEditModal
        isOpen={isBulkEditOpen}
        onClose={() => setIsBulkEditOpen(false)}
        title="Bulk Edit Members"
        subtitle="Assign household name, membership status, or contact info across selected members"
        selectedCount={bulk.selectedCount}
        fields={[
          {
            key: 'familyName',
            label: 'Household / Family Name',
            type: 'text',
            placeholder: 'e.g. The Thomas Family',
          },
          {
            key: 'membershipStatus',
            label: 'Membership Status',
            type: 'select',
            options: STATUS_SELECT_OPTIONS,
          },
          {
            key: 'familyRole',
            label: 'Household Relation',
            type: 'select',
            options: FAMILY_ROLE_OPTIONS.filter(o => o.value !== ''),
          },
          {
            key: 'address',
            label: 'Home Address',
            type: 'text',
            placeholder: 'Shared family address',
          },
        ]}
        onApply={updates => {
          bulk.selectedItems.forEach(m => {
            onUpdateMember({
              ...m,
              ...(updates.familyName !== undefined
                ? { familyName: updates.familyName }
                : {}),
              ...(updates.membershipStatus !== undefined
                ? { membershipStatus: updates.membershipStatus as MemberStatus }
                : {}),
              ...(updates.familyRole !== undefined
                ? { familyRole: updates.familyRole as FamilyRole }
                : {}),
              ...(updates.address !== undefined
                ? { address: updates.address }
                : {}),
            });
          });
          bulk.clearSelection();
        }}
      />


      {/* ARCHIVE ENTIRE FAMILY CONFIRMATION POP-UP */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(archiveFamilyTarget)}
        onClose={() => setArchiveFamilyTarget(null)}
        onConfirm={() => {
          if (!archiveFamilyTarget) return;
          archiveFamilyTarget.members.forEach(m => {
            onUpdateMember({
              ...m,
              isArchived: true,
              archivedAt: new Date().toISOString().split('T')[0],
            });
          });
          setArchiveFamilyTarget(null);
        }}
        mode="ARCHIVE"
        count={archiveFamilyTarget?.members.length || 1}
        entityLabel="family member"
        customTitle="Are you sure you want to archive?"
        customMessage={
          archiveFamilyTarget
            ? `Archive "${archiveFamilyTarget.familyTitle}" and all ${archiveFamilyTarget.members.length} member${
                archiveFamilyTarget.members.length === 1 ? '' : 's'
              } in this household?`
            : undefined
        }
      />

      {/* REMOVE MEMBER FROM FAMILY CONFIRMATION POP-UP */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(removeFromFamilyTarget)}
        onClose={() => setRemoveFromFamilyTarget(null)}
        onConfirm={() => {
          if (!removeFromFamilyTarget) return;
          onUpdateMember({
            ...removeFromFamilyTarget,
            familyName: undefined,
            familyRole: undefined,
          });
          setRemoveFromFamilyTarget(null);
        }}
        mode="DELETE"
        count={1}
        entityLabel="family link"
        customTitle="Are you sure you want to remove?"
        customMessage={
          removeFromFamilyTarget
            ? `Are you sure you want to remove "${removeFromFamilyTarget.name}" from ${
                removeFromFamilyTarget.familyName || 'this family'
              }?`
            : undefined
        }
      />



      {/* FULL-SCREEN BULK MAIL / SMS / WHATSAPP COMMUNICATION COMPOSER WITH QUICK TEMPLATES */}
      <SwipeableBottomSheet
        isOpen={isBulkCommOpen}
        onClose={() => setIsBulkCommOpen(false)}
        maxWidthClass="sm:max-w-4xl"
        zIndexClass="z-[155]"
      >
        <div className="p-4 sm:p-6 space-y-4">
          <div
            
            className="border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2 border-b pb-3"
          >
            <div>
              <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white flex items-center gap-2">
                <Mail className="w-4 h-4 text-[var(--app-cta)]" />
                <span>Bulk Mail, SMS &amp; WhatsApp Composer</span>
              </h3>
              <p className="text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums">
                Sending to{' '}
                {bulk.selectedCount > 0
                  ? `${bulk.selectedCount} selected member(s)`
                  : `all ${filteredMembers.length} filtered member(s)`}
              </p>
            </div>
            <ClassicIconButton
              variant="ghost"
              size="sm"
              aria-label="Close bulk composer"
              icon={<X className="w-4 h-4" />}
              onClick={() => setIsBulkCommOpen(false)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <ClassicToggleGroup
              ariaLabel="Bulk communication channel"
              size="sm"
              value={bulkCommChannel}
              onChange={val => setBulkCommChannel(val as 'EMAIL' | 'SMS' | 'WHATSAPP')}
              options={[
                { id: 'EMAIL', label: 'Email', icon: <Mail className="w-3.5 h-3.5" /> },
                { id: 'SMS', label: 'SMS', icon: <MessageSquare className="w-3.5 h-3.5" /> },
                { id: 'WHATSAPP', label: 'WhatsApp', icon: <MessageCircle className="w-3.5 h-3.5" /> },
              ]}
            />

            {/* Quick Templates Dropdown */}
            <div className="w-52">
              <ClassicSelect
                size="sm"
                value=""
                onChange={val => {
                  if (!val) return;
                  const templates = [
                    {
                      id: 'welcome',
                      label: 'Welcome',
                      subject: `Welcome to ${churchName}!`,
                      body: `Dear {MemberName},\n\nWe are so glad to have you with us at ${churchName}! Let us know how we can connect with you and your family.\n\nWarm blessings,\n${churchName}`,
                    },
                    {
                      id: 'sunday',
                      label: 'Sunday Invite',
                      subject: `Join Us This Sunday at ${churchName}`,
                      body: `Dear {MemberName},\n\nWe look forward to worshipping together with you and your family this Sunday at ${churchName}!\n\nBlessings,\n${churchName}`,
                    },
                    {
                      id: 'care',
                      label: 'Pastoral Care',
                      subject: `Checking In & Praying for You — ${churchName}`,
                      body: `Dear {MemberName},\n\nOur pastoral team at ${churchName} is praying for you this week. Please reply if there is any prayer request we can lift up.\n\nIn Christ,\n${churchName}`,
                    },
                    {
                      id: 'thanks',
                      label: 'Thank You',
                      subject: `Thank You for Your Generosity — ${churchName}`,
                      body: `Dear {MemberName},\n\nThank you for your faithful support and partnership in the ministry at ${churchName}.\n\nGrace & peace,\n${churchName}`,
                    },
                  ];
                  const picked = templates.find(t => t.id === val);
                  if (picked) {
                    setBulkCommSubject(picked.subject);
                    setBulkCommBody(picked.body);
                  }
                }}
                options={[
                  { value: '', label: 'Quick Templates...' },
                  { value: 'welcome', label: 'Welcome' },
                  { value: 'sunday', label: 'Sunday Invite' },
                  { value: 'care', label: 'Pastoral Care' },
                  { value: 'thanks', label: 'Thank You' },
                ]}
              />
            </div>
          </div>

          {bulkCommChannel === 'EMAIL' && (
            <ClassicValidatedInput
              label="Email Subject"
              value={bulkCommSubject}
              onChange={e => setBulkCommSubject(e.target.value)}
            />
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-semibold text-velaza-900 dark:text-white">
                Message Body
              </label>
              <VariableInsertDropdown
                builtInVariables={[
                  { label: '+ Member Name', token: '{MemberName}' },
                  { label: '+ Church Name', token: churchName },
                ]}
                onInsert={token =>
                  setBulkCommBody(
                    prev =>
                      `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${token}`
                  )
                }
              />
            </div>
            {bulkCommChannel === 'EMAIL' ? (
              <ClassicRichTextEditor
                value={bulkCommBody}
                onChange={setBulkCommBody}
                placeholder="Write your email message..."
              />
            ) : (
              <ClassicTextArea
                rows={7}
                autoGrow
                placeholder="Write your message..."
                value={bulkCommBody}
                onChange={e => setBulkCommBody(e.target.value)}
              />
            )}
          </div>

          {/* Photo & PDF File Attachments (Hidden for SMS) */}
          {bulkCommChannel !== 'SMS' && (
            <ComposerAttachmentsBar
              attachments={bulkCommAttachments}
              onChange={setBulkCommAttachments}
            />
          )}

          <div
            
            className="border-velaza-200 dark:border-neutral-800 pt-2.5 flex items-center justify-end gap-2 border-t"
          >
            <ClassicCoreButton
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setIsBulkCommOpen(false)}
            >
              Cancel
            </ClassicCoreButton>
            <ClassicCoreButton
              type="button"
              variant="primary"
              size="md"
              iconLeft={<Send className="w-3.5 h-3.5" />}
              onClick={() => {
                const recipients =
                  bulk.selectedCount > 0 ? bulk.selectedItems : filteredMembers;
                const finalBody =
                  bulkCommBody.replace(
                    /\{MemberName\}/g,
                    recipients.length === 1 ? recipients[0].name : 'Member'
                  ) +
                  (bulkCommChannel === 'SMS'
                    ? ''
                    : formatAttachmentListForBody(bulkCommAttachments));

                if (bulkCommChannel === 'EMAIL') {
                  const emails = recipients
                    .map(m => m.email?.trim())
                    .filter((em): em is string => Boolean(em));
                  if (emails.length > 0) {
                    window.location.href = `mailto:?bcc=${encodeURIComponent(
                      emails.join(',')
                    )}&subject=${encodeURIComponent(
                      bulkCommSubject
                    )}&body=${encodeURIComponent(finalBody)}`;
                  }
                } else if (bulkCommChannel === 'SMS') {
                  const phones = recipients
                    .map(m => formatPhoneWithDialCode(m.mobile || ''))
                    .filter(Boolean);
                  if (phones.length > 0) {
                    window.location.href = `sms:${phones.join(
                      ','
                    )}?body=${encodeURIComponent(finalBody)}`;
                  }
                } else {
                  const first = recipients.find(m =>
                    Boolean(formatWhatsAppDigits(m.mobile || ''))
                  );
                  if (first) {
                    const phone = formatWhatsAppDigits(first.mobile || '');
                    const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
                      finalBody
                    )}`;
                    const a = document.createElement('a');
                    a.href = waUrl;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                  }
                }
                setBulkCommAttachments([]);
                setIsBulkCommOpen(false);
              }}
            >
              Send {bulkCommChannel}
            </ClassicCoreButton>
          </div>
        </div>
      </SwipeableBottomSheet>

      {/* IN-APP CHAT SIGN-IN PROMPT MODAL */}
      <SwipeableBottomSheet
        isOpen={Boolean(inAppChatPromptMember)}
        onClose={() => setInAppChatPromptMember(null)}
        maxWidthClass="sm:max-w-md"
        zIndexClass="z-[165]"
      >
        {inAppChatPromptMember && (() => {
          const generatedUsername =
            inAppChatPromptMember.email?.trim() ||
            `${inAppChatPromptMember.name
              .toLowerCase()
              .replace(/[^a-z0-9]/g, '')
              .slice(0, 12)}@${churchName
              .toLowerCase()
              .replace(/[^a-z0-9]/g, '') || 'church'}.app`;
          const memberCodeSeed =
            inAppChatPromptMember.id
              .split('')
              .reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 9000 +
            1000;
          const generatedTempPassword = `Grace#${memberCodeSeed}`;
          const inviteMessageBody = `Hello ${inAppChatPromptMember.name},\n\nYou have been invited to sign into the ${churchName} In-App Member Portal & Chat!\n\nUsername / Email: ${generatedUsername}\nTemporary Password: ${generatedTempPassword}\n\nPlease sign in with these temporary credentials and change your password after logging in.\n\nBlessings,\n${churchName}`;

          return (
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                      Member Not Signed In Yet
                    </h3>
                    <p className="text-xs text-velaza-500 dark:text-neutral-400">
                      {inAppChatPromptMember.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInAppChatPromptMember(null)}
                  className="p-1.5 rounded-xl text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-velaza-600 dark:text-neutral-300 leading-relaxed">
                <strong>{inAppChatPromptMember.name}</strong> has not signed into the Church In-App Portal yet. Send them an auto-generated login invite with a temporary password so they can sign in and change their password later.
              </p>

              {/* Auto-Generated Credentials Box */}
              <div className="p-3.5 rounded-2xl bg-velaza-50 dark:bg-neutral-800/80 border border-velaza-200 dark:border-neutral-700 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                    Auto-generated portal credentials
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-medium">
                    Changeable on first login
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-700">
                    <div className="text-xs font-medium text-velaza-400">
                      Username / email
                    </div>
                    <div className="font-mono font-semibold text-velaza-900 dark:text-white truncate mt-0.5">
                      {generatedUsername}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-700">
                    <div className="text-xs font-medium text-velaza-400">
                      Temporary password
                    </div>
                    <div className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {generatedTempPassword}
                    </div>
                  </div>
                </div>
              </div>

              {chatInviteSentNotice && (
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{chatInviteSentNotice}</span>
                </div>
              )}

              {/* Send Login Invite Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const emailAddr = inAppChatPromptMember.email?.trim() || '';
                    const subject = `${churchName} — Your In-App Portal Login Credentials`;
                    if (emailAddr) {
                      window.location.href = `mailto:${encodeURIComponent(
                        emailAddr
                      )}?subject=${encodeURIComponent(
                        subject
                      )}&body=${encodeURIComponent(inviteMessageBody)}`;
                    }
                    if (restProps.onSaveCommunicationLogs) {
                      const newLog: ChurchCommunicationLogItem = {
                        id: `log_inv_${Date.now()}`,
                        createdAt: new Date().toISOString(),
                        channel: 'EMAIL',
                        audienceType: 'CUSTOM',
                        audienceLabel: inAppChatPromptMember.name,
                        recipientCount: 1,
                        recipientNames: [inAppChatPromptMember.name],
                        subject,
                        body: inviteMessageBody,
                        status: 'SENT',
                      };
                      restProps.onSaveCommunicationLogs([
                        newLog,
                        ...(restProps.communicationLogs || []),
                      ]);
                    }
                    setChatInviteSentNotice(
                      `Login invite prepared via Email for ${inAppChatPromptMember.name}.`
                    );
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Send Invite via Email</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const phone = formatPhoneWithDialCode(
                      inAppChatPromptMember.mobile || ''
                    );
                    if (phone) {
                      window.location.href = `sms:${phone}?body=${encodeURIComponent(
                        inviteMessageBody
                      )}`;
                    }
                    if (restProps.onSaveCommunicationLogs) {
                      const newLog: ChurchCommunicationLogItem = {
                        id: `log_inv_sms_${Date.now()}`,
                        createdAt: new Date().toISOString(),
                        channel: 'SMS',
                        audienceType: 'CUSTOM',
                        audienceLabel: inAppChatPromptMember.name,
                        recipientCount: 1,
                        recipientNames: [inAppChatPromptMember.name],
                        subject: 'Portal Login Credentials Invite',
                        body: inviteMessageBody,
                        status: 'SENT',
                      };
                      restProps.onSaveCommunicationLogs([
                        newLog,
                        ...(restProps.communicationLogs || []),
                      ]);
                    }
                    setChatInviteSentNotice(
                      `Login invite prepared via SMS for ${inAppChatPromptMember.name}.`
                    );
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800/70 text-blue-900 dark:text-blue-200 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Send Invite via SMS</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setInAppChatPromptMember(null)}
                  className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = inAppChatPromptMember;
                    toggleMemberSignedInAppStatus(target.id, members);
                    onUpdateMember({ ...target, hasSignedInApp: true });
                    setInAppChatPromptMember(null);
                    setReturnFromSubToolToMember({
                      memberId: target.id,
                      tab: profileTab,
                    });
                    setInitialDirectChatMemberId(target.id);
                    setSelectedMemberId(null);
                    setGroupMode('COMMUNICATION');
                    onChangeGroupTab?.('COMMUNICATION');
                    restProps.onOpenInAppChatForMember?.(target.id);
                  }}
                  className="px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Mark Signed In &amp; Open Chat
                </button>
              </div>
            </div>
          );
        })()}
      </SwipeableBottomSheet>

      {/* GIVING CSV / TAX STATEMENT CONFIRMATION MODAL */}
      <SwipeableBottomSheet
        isOpen={Boolean(pendingGivingConfirm)}
        onClose={() => setPendingGivingConfirm(null)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[170]"
      >
        {pendingGivingConfirm && selectedMember && (
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
                  {pendingGivingConfirm === 'CSV'
                    ? 'Export Giving History CSV?'
                    : 'Open Printable Tax Statement?'}
                </h3>
                <p className="text-xs text-velaza-500 dark:text-neutral-400 leading-relaxed">
                  {pendingGivingConfirm === 'CSV'
                    ? `Download giving records for ${selectedMember.name} as a CSV spreadsheet?`
                    : `Generate and open the printable annual tax statement for ${selectedMember.name}?`}
                </p>
              </div>
              <ClassicIconButton
                variant="ghost"
                size="sm"
                aria-label="Close dialog"
                icon={<X className="w-4 h-4" />}
                onClick={() => setPendingGivingConfirm(null)}
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <ClassicCoreButton
                variant="ghost"
                size="md"
                onClick={() => setPendingGivingConfirm(null)}
              >
                Cancel
              </ClassicCoreButton>
              <ClassicCoreButton
                variant="primary"
                size="md"
                iconLeft={
                  pendingGivingConfirm === 'CSV' ? (
                    <Download className="w-3.5 h-3.5" />
                  ) : (
                    <Printer className="w-3.5 h-3.5" />
                  )
                }
                onClick={() => {
                  const action = pendingGivingConfirm;
                  setPendingGivingConfirm(null);
                  if (action === 'CSV') {
                    const memberGifts = transactions.filter(
                      t =>
                        t.type === 'INCOME' &&
                        (t.memberId === selectedMember.id ||
                          t.donorName?.toLowerCase() ===
                            selectedMember.name.toLowerCase())
                    );
                    exportRowsToCsv(
                      `giving_${selectedMember.name
                        .replace(/\s+/g, '_')
                        .toLowerCase()}.csv`,
                      memberGifts.map(t => ({
                        Date: t.date,
                        Member: selectedMember.name,
                        Envelope: selectedMember.envelopeNumber || '',
                        Category: t.category,
                        Method: t.paymentMethod,
                        Description: t.description || '',
                        Amount: t.amount,
                      }))
                    );
                  } else {
                    setIsStatementWindowOpen(true);
                  }
                }}
              >
                {pendingGivingConfirm === 'CSV' ? 'Export CSV' : 'Open Statement'}
              </ClassicCoreButton>
            </div>
          </div>
        )}
      </SwipeableBottomSheet>

      {/* CHANGE FAMILY ROLE MODAL */}
      <SwipeableBottomSheet
        isOpen={Boolean(rolePickerMember)}
        onClose={() => setRolePickerMember(null)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[170]"
      >
        {rolePickerMember && (
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                  Change Household
                </h3>
                <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                  {rolePickerMember.name}
                  {rolePickerMember.familyName
                    ? ` · ${rolePickerMember.familyName}`
                    : ''}
                </p>
              </div>
              <ClassicIconButton
                variant="ghost"
                size="sm"
                aria-label="Close dialog"
                icon={<X className="w-4 h-4" />}
                onClick={() => setRolePickerMember(null)}
              />
            </div>

            <ClassicSelect
              label="Household Relation"
              value={rolePickerValue}
              onChange={val => setRolePickerValue(val as FamilyRole | '')}
              options={FAMILY_ROLE_OPTIONS}
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <ClassicCoreButton
                variant="ghost"
                size="md"
                onClick={() => setRolePickerMember(null)}
              >
                Cancel
              </ClassicCoreButton>
              <ClassicCoreButton
                variant="primary"
                size="md"
                iconLeft={<Check className="w-3.5 h-3.5" />}
                onClick={() => {
                  onUpdateMember({
                    ...rolePickerMember,
                    familyRole: rolePickerValue || undefined,
                  });
                  setRolePickerMember(null);
                }}
              >
                Save
              </ClassicCoreButton>
            </div>
          </div>
        )}
      </SwipeableBottomSheet>

      <MemberPhotoCropModal
        isOpen={Boolean(profileCropPhotoSource)}
        imageSrc={profileCropPhotoSource}
        onCancel={() => setProfileCropPhotoSource(null)}
        onApply={cropped => {
          if (selectedMember) {
            onUpdateMember({
              ...selectedMember,
              photoUrl: cropped,
            });
          }
          setProfileCropPhotoSource(null);
        }}
      />
    </div>
  );
};

export default Members;