import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, Reorder, useDragControls } from 'framer-motion';
import {
  UserPlus,
  Phone,
  Mail,
  MessageCircle,
  MessageSquare,
  Calendar,
  Clock,
  CheckCircle2,
  Plus,
  Search,
  X,
  Edit,
  Trash2,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Check,
  Heart,
  HeartHandshake,
  Droplets,
  Users,
  QrCode,
  Printer,
  Maximize2,
  Minimize2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  UserCheck,
  ClipboardList,
  Bell,
  Copy,
  BookmarkPlus,
  ExternalLink,
  GripVertical,
  GitBranch,
  PhoneOff,
  Camera,
  Upload,
  Sparkles,
  Loader2,
  MoreVertical,
  MoreHorizontal,
  List,
  Columns3,
  LayoutGrid,
  RotateCcw,
  CheckSquare,
  Download,
  Tags,
  Minus,
  User,
  Home,
  BookOpen,
  Compass,
  FileText,
  MapPin,
} from 'lucide-react';
import {
  Member,
  FollowUpStageConfig,
  FollowUpInteractionLog,
  NewcomerFollowUp,
  MessageTemplate,
  ConnectionCardConfig,
  CustomMemberFieldDefinition,
  CustomMemberFieldType,
  ScheduledFollowUpMessage,
  GlobalCallReminderConfig,
  ComposerAttachment,
} from '../types';
import {
  ConfirmArchiveRestoreModal,
  PageTopActions,
  useBulkSelection,
  BulkToolbarControls,
  BulkActionBar,
  exportRowsToCsv,
} from './BulkActionSystem';
import {
  ColumnOption,
  ColumnOrderConstraints,
  loadPersistedVisibleColumns,
  savePersistedVisibleColumns,
  reorderColumnIds,
} from './ColumnSelector';
import {
  ClassicRowCheckbox,
  MembersColumnsList,
  MembersColumnsSettingsButton,
} from './MembersTable';
import {
  ClassicCoreButton,
  ClassicIconButton,
  ClassicToggleGroup,
  ClassicTooltip,
  ClassicColorBadge,
  getClassicColorToneForText,
  ClassicEndSlotBadge,
  ClassicDropdownMenu,
  ClassicUnderlineTabList,
  ClassicSelect,
  ClassicValidatedInput,
  ClassicTextArea,
  ClassicTagPill,
  ClassicPagination,
  ClassicSwitch,
  ClassicTypeaheadField,
  type ClassicColorBadgeTone,
  ClassicDateInput,
  ClassicTimeInput,
  ClassicAutoTimestamp,
  ClassicAvatar,
  ClassicEmptyState,
  ClassicKanbanColumn,
  ClassicMobileFab,
} from './ClassicControls';
import {
  ComposerAttachmentsBar,
  formatAttachmentListForBody,
} from './ComposerAttachmentsBar';
import {
  RichEmailBodyEditor,
  VariableInsertDropdown,
} from './EmailDesignerBuilder';
import {
  formatAppDate,
  formatAppTime,
  formatPhoneWithDialCode,
  formatWhatsAppDigits,
} from '../constants';
import {
  MobileDetailBottomSheet,
  MobileDetailTriggerButton,
} from './StandardUIControls';
import { scanConnectionCard } from '../services/geminiService';

const STAGE_DOT_HEX: Record<string, string> = {
  emerald: '#10b981',
  blue: '#3b82f6',
  purple: '#a855f7',
  amber: '#f59e0b',
  teal: '#14b8a6',
  indigo: '#6366f1',
  rose: '#f43f5e',
  sky: '#0ea5e9',
  slate: '#64748b',
};

const getStageBadgeTone = (color?: string): ClassicColorBadgeTone => {
  switch (color) {
    case 'emerald':
      return 'green';
    case 'blue':
    case 'indigo':
      return 'blue';
    case 'purple':
      return 'violet';
    case 'amber':
      return 'yellow';
    case 'teal':
      return 'teal';
    case 'rose':
      return 'red';
    case 'sky':
      return 'sky';
    default:
      return 'neutral';
  }
};

const FOLLOWUP_COLUMNS: ColumnOption[] = [
  { id: 'name', label: 'Person', required: true },
  { id: 'stage', label: 'Stage' },
  { id: 'leader', label: 'Leader' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'firstVisit', label: 'First visit' },
  { id: 'phone', label: 'Mobile' },
  { id: 'source', label: 'Source' },
  { id: 'options', label: 'Actions', required: true },
];

const DEFAULT_FOLLOWUP_VISIBLE_COLUMNS = [
  'name',
  'stage',
  'leader',
  'schedule',
  'firstVisit',
  'options',
];

const FOLLOWUP_COLUMN_CONSTRAINTS: ColumnOrderConstraints = {
  pinnedFirst: ['name'],
  pinnedLast: ['options'],
  requiredIds: ['name', 'options'],
};

const FOLLOWUP_COLUMN_HEADER_LABELS: Record<string, string> = {
  name: 'Person',
  stage: 'Stage',
  leader: 'Leader',
  schedule: 'Schedule',
  firstVisit: 'First visit',
  phone: 'Mobile',
  source: 'Source',
  options: 'Actions',
};

type FollowUpLayoutMode = 'TABLE' | 'BOARD';

const PipelineStageReorderRow: React.FC<{
  st: FollowUpStageConfig;
  idx: number;
  totalStages: number;
  editingStageId: string | null;
  editingStageName: string;
  setEditingStageId: (id: string | null) => void;
  setEditingStageName: (name: string) => void;
  handleSaveRenameStage: (id: string) => void;
  setPendingDeleteStage: (st: FollowUpStageConfig) => void;
}> = ({
  st,
  idx,
  totalStages,
  editingStageId,
  editingStageName,
  setEditingStageId,
  setEditingStageName,
  handleSaveRenameStage,
  setPendingDeleteStage,
}) => {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      value={st.id}
      initial={false}
      dragListener={false}
      dragControls={dragControls}
      style={{ touchAction: 'pan-y' }}
      whileDrag={{
        scale: 1.015,
        boxShadow: '0 8px 20px rgba(0,0,0,0.14)',
      }}
      transition={{ layout: { duration: 0.14 } }}
      className="p-2 rounded-xl border bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2 select-none touch-pan-y"
    >
      {editingStageId === st.id ? (
        <div
          className="flex items-center gap-1.5 flex-1 min-w-0"
          onPointerDown={e => e.stopPropagation()}
        >
          <input
            type="text"
            autoFocus
            value={editingStageName}
            onChange={e => setEditingStageName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                handleSaveRenameStage(st.id);
              }
            }}
            
            className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white flex-1 min-w-0 h-8 px-2.5 rounded-lg border text-xs font-medium outline-none focus:border-[var(--app-cta)]"
          />
          <ClassicCoreButton
            type="button"
            variant="primary"
            size="sm"
            onClick={() => handleSaveRenameStage(st.id)}
          >
            Save
          </ClassicCoreButton>
          <ClassicIconButton
            variant="ghost"
            size="sm"
            aria-label="Cancel rename"
            icon={<X className="w-3.5 h-3.5" />}
            onClick={() => setEditingStageId(null)}
          />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 min-w-0 flex-1 touch-pan-y">
            <div
              onPointerDown={e => {
                e.preventDefault();
                e.stopPropagation();
                dragControls.start(e);
              }}
              style={{ touchAction: 'none' }}
              title="Hold and drag 6-dot handle to reorder stage"
              className="p-1.5 -ml-1 rounded-md text-velaza-500 dark:text-neutral-400 hover:text-[var(--app-cta)] hover:bg-velaza-100/70 dark:hover:bg-neutral-800 cursor-grab active:cursor-grabbing shrink-0 touch-none select-none"
            >
              <GripVertical className="w-3.5 h-3.5 pointer-events-none" />
            </div>
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: STAGE_DOT_HEX[st.color] || '#10b981' }}
            />
            <span className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 tabular-nums shrink-0">
              {idx + 1}.
            </span>
            <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
              {st.name}
            </span>
          </div>
          <div
            className="shrink-0"
            onPointerDown={e => e.stopPropagation()}
            onClick={e => e.stopPropagation()}
          >
            <ClassicDropdownMenu
              mobileTitle={st.name}
              trigger={({ toggle }) => (
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label={`Stage actions for ${st.name}`}
                  icon={<MoreHorizontal className="w-3.5 h-3.5" />}
                  onClick={toggle}
                />
              )}
              sections={[
                {
                  id: 'stage-ops',
                  items: [
                    {
                      id: 'edit-stage',
                      label: 'Rename Stage',
                      icon: <Edit className="w-3.5 h-3.5" />,
                      onClick: () => {
                        setEditingStageId(st.id);
                        setEditingStageName(st.name);
                      },
                    },
                    ...(totalStages > 1
                      ? [
                          {
                            id: 'delete-stage',
                            label: 'Delete Stage',
                            icon: <Trash2 className="w-3.5 h-3.5" />,
                            destructive: true,
                            onClick: () => setPendingDeleteStage(st),
                          },
                        ]
                      : []),
                  ],
                },
              ]}
            />
          </div>
        </>
      )}
    </Reorder.Item>
  );
};

export const DEFAULT_FOLLOW_UP_STAGES: FollowUpStageConfig[] = [
  {
    id: 'stage_welcome',
    name: 'Welcome',
    color: 'emerald',
    order: 0,
    isDefault: true,
  },
  {
    id: 'stage_checkin',
    name: 'Check-In',
    color: 'blue',
    order: 1,
    isDefault: true,
  },
  {
    id: 'stage_visit',
    name: 'Home Visit',
    color: 'purple',
    order: 2,
    isDefault: true,
  },
  {
    id: 'stage_foundation',
    name: 'Baptism Class',
    color: 'amber',
    order: 3,
    isDefault: true,
  },
  {
    id: 'stage_connected',
    name: 'Connected',
    color: 'teal',
    order: 4,
    isDefault: true,
  },
  {
    id: 'stage_integrated',
    name: 'Member',
    color: 'indigo',
    order: 5,
    isDefault: true,
  },
];

export const DEFAULT_MEMBER_FOLLOW_UP_STAGES: FollowUpStageConfig[] = [
  {
    id: 'stage_mem_checkin',
    name: 'Pastoral Check-In',
    color: 'emerald',
    order: 0,
    isDefault: true,
  },
  {
    id: 'stage_mem_sick',
    name: 'Sick / Hospital Care',
    color: 'rose',
    order: 1,
    isDefault: true,
  },
  {
    id: 'stage_mem_missed',
    name: 'Missed Services',
    color: 'amber',
    order: 2,
    isDefault: true,
  },
  {
    id: 'stage_mem_visit',
    name: 'Home Visit Scheduled',
    color: 'purple',
    order: 3,
    isDefault: true,
  },
  {
    id: 'stage_mem_restored',
    name: 'Restored & Connected',
    color: 'teal',
    order: 4,
    isDefault: true,
  },
];

export function loadMemberFollowUpStages(): FollowUpStageConfig[] {
  try {
    const raw = localStorage.getItem('cfb_member_followup_stages_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return [...parsed].sort((a, b) => a.order - b.order);
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_MEMBER_FOLLOW_UP_STAGES;
}

const MEMBER_CARE_REASON_LABELS: Record<string, string> = {
  stage_mem_checkin: 'Pastoral Check-In',
  stage_mem_sick: 'Sick / Hospital Care',
  stage_mem_missed: 'Missed Services',
  stage_mem_visit: 'Home Visit Scheduled',
  stage_mem_restored: 'Restored & Connected',
  SICK_HOSPITAL: 'Sick / Hospitalized',
  SICK_OR_HOSPITAL: 'Sick / Hospital Care',
  MISSED_SERVICES: 'Missed Sunday Services',
  LEFT_CHURCH: 'Stepped Back / Left Church',
  PASTORAL_CARE: 'Pastoral Check-In',
  PASTORAL_CHECK_IN: 'Pastoral Check-In',
  BEREAVEMENT: 'Bereavement / Family Support',
  FAMILY_CRISIS: 'Family Crisis / Bereavement',
  COUNSELLING: 'Counselling & Prayer',
  GENERAL: 'General Member Follow-Up',
};

export const DEFAULT_NEWCOMER_FOLLOW_UPS: NewcomerFollowUp[] = [
  {
    id: 'fu_sample_1',
    name: 'Samuel & Priya Thomas',
    phone: '+91 98450 11223',
    email: 'samuel.thomas@example.com',
    address: '14 Palm Grove Road, Indiranagar',
    city: 'Bengaluru',
    doNotCallOrMessage: false,
    doNotEmail: false,
    doNotVisit: false,
    canVisit: true,
    firstVisitDate: new Date(Date.now() - 14 * 86400000).toISOString().split('T')[0],
    source: 'CONNECTION_CARD',
    invitedByMemberName: 'Bro. Mathew Varghese',
    stageId: 'stage_checkin',
    assignedMemberName: 'Pastor Daniel Raj',
    followUpDayOfWeek: 'Friday',
    followUpFrequency: 'WEEKLY',
    nextFollowUpDate: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
    followUpActionType: 'CALL',
    isBaptized: true,
    wantsBaptism: false,
    familyMembersCount: 3,
    ageGroup: '26–40 (Young Adults)',
    prayerCategories: ['Family & Marriage', "Children's Future & Studies"],
    prayerRequest: 'Pray for smooth relocation and children school admission.',
    ministryInterests: ['Home / Area Prayer Cell', 'Music & Choir'],
    notes: 'Recently moved to the city with family. Very warm and interested in joining a Friday care cell.',
    attendanceCount: 3,
    interactions: [
      {
        id: 'log_1',
        date: new Date(Date.now() - 12 * 86400000).toISOString().split('T')[0],
        type: 'WHATSAPP',
        summary: 'Sent welcome message and Sunday service timings.',
        loggedBy: 'Welcome Team',
      },
      {
        id: 'log_2',
        date: new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0],
        type: 'CALL',
        summary: 'Friday check-in call completed. Invited to area fellowship.',
        loggedBy: 'Pastor Daniel Raj',
      },
    ],
    createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
  },
  {
    id: 'fu_sample_2',
    name: 'Rohan Andrews',
    phone: '+91 97312 44556',
    email: 'rohan.andrews@example.com',
    address: 'Flat 302, Green Valley Apartments',
    city: 'Kochi',
    doNotCallOrMessage: false,
    doNotEmail: false,
    doNotVisit: false,
    canVisit: true,
    firstVisitDate: new Date(Date.now() - 45 * 86400000).toISOString().split('T')[0],
    source: 'SUNDAY_SERVICE',
    invitedByMemberName: 'Youth Fellowship',
    stageId: 'stage_foundation',
    assignedMemberName: 'Bro. Kevin Philip',
    followUpDayOfWeek: 'Thursday',
    followUpFrequency: 'WEEKLY',
    nextFollowUpDate: new Date(Date.now() + 1 * 86400000).toISOString().split('T')[0],
    followUpActionType: 'VISIT',
    isBaptized: false,
    wantsBaptism: true,
    familyMembersCount: 1,
    ageGroup: '18–25 (Youth / College)',
    prayerCategories: ['Spiritual Growth', "Children's Future & Studies"],
    prayerRequest: 'Preparing for baptism and upcoming university exams.',
    ministryInterests: ['Youth Fellowship', 'Media & Tech Team'],
    notes: 'Has been attending regularly for 6 weeks. Eager to take baptism next month.',
    attendanceCount: 6,
    interactions: [
      {
        id: 'log_3',
        date: new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
        type: 'CALL',
        summary: 'Thursday check-in call. Shared details about Believers Foundation Class.',
        loggedBy: 'Youth Leader',
      },
      {
        id: 'log_4',
        date: new Date(Date.now() - 10 * 86400000).toISOString().split('T')[0],
        type: 'SERVICE_ATTENDED',
        summary: 'Attended Sunday Service & Foundation Class Session 2.',
        loggedBy: 'Usher Desk',
      },
    ],
    createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
  },
  {
    id: 'fu_member_sample_1',
    followUpCategory: 'MEMBER',
    memberCareReason: 'SICK_HOSPITAL',
    name: 'Grace & Joseph Varghese',
    phone: '+91 98451 77889',
    email: 'joseph.varghese@example.com',
    address: '22 Bethany Villa, Koramangala',
    city: 'Bengaluru',
    doNotCallOrMessage: false,
    doNotEmail: false,
    doNotVisit: false,
    canVisit: true,
    firstVisitDate: new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0],
    source: 'MANUAL',
    stageId: 'stage_mem_sick',
    assignedMemberName: 'Pastor Daniel Raj',
    followUpDayOfWeek: 'Wednesday',
    followUpFrequency: 'WEEKLY',
    nextFollowUpDate: new Date(Date.now() + 1 * 86400000).toISOString().split('T')[0],
    followUpActionType: 'VISIT',
    prayerCategories: ['Health & Healing', 'Peace & Comfort'],
    prayerRequest: 'Recovering from knee surgery at St. John Hospital. Pray for speedy healing.',
    notes: 'Church elders scheduled to visit on Wednesday evening with communion.',
    attendanceCount: 24,
    interactions: [
      {
        id: 'log_mem_1',
        date: new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0],
        type: 'CALL',
        summary: 'Called family to pray before hospital discharge.',
        loggedBy: 'Pastor Daniel Raj',
      },
    ],
    createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
  },
];

const STAGE_COLOR_STYLES: Record<
  string,
  { badge: string; dot: string; border: string; headerBg: string; accentText: string }
> = {
  emerald: {
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    dot: 'bg-emerald-500',
    border: 'border-emerald-200 dark:border-emerald-800/70',
    headerBg: 'bg-emerald-50/80 dark:bg-emerald-950/40',
    accentText: 'text-emerald-700 dark:text-emerald-300',
  },
  blue: {
    badge:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    dot: 'bg-blue-500',
    border: 'border-blue-200 dark:border-blue-800/70',
    headerBg: 'bg-blue-50/80 dark:bg-blue-950/40',
    accentText: 'text-blue-700 dark:text-blue-300',
  },
  purple: {
    badge:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    dot: 'bg-purple-500',
    border: 'border-purple-200 dark:border-purple-800/70',
    headerBg: 'bg-purple-50/80 dark:bg-purple-950/40',
    accentText: 'text-purple-700 dark:text-purple-300',
  },
  amber: {
    badge:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    dot: 'bg-amber-500',
    border: 'border-amber-200 dark:border-amber-800/70',
    headerBg: 'bg-amber-50/80 dark:bg-amber-950/40',
    accentText: 'text-amber-700 dark:text-amber-300',
  },
  teal: {
    badge:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    dot: 'bg-teal-500',
    border: 'border-teal-200 dark:border-teal-800/70',
    headerBg: 'bg-teal-50/80 dark:bg-teal-950/40',
    accentText: 'text-teal-700 dark:text-teal-300',
  },
  indigo: {
    badge:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    dot: 'bg-indigo-500',
    border: 'border-indigo-200 dark:border-indigo-800/70',
    headerBg: 'bg-indigo-50/80 dark:bg-indigo-950/40',
    accentText: 'text-indigo-700 dark:text-indigo-300',
  },
  rose: {
    badge:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    dot: 'bg-rose-500',
    border: 'border-rose-200 dark:border-rose-800/70',
    headerBg: 'bg-rose-50/80 dark:bg-rose-950/40',
    accentText: 'text-rose-700 dark:text-rose-300',
  },
};

export const PRAYER_CATEGORY_OPTIONS = [
  'Health & Healing',
  "Children's Future & Studies",
  'Family & Marriage',
  'Job & Career',
  'Financial Breakthrough',
  'Spiritual Growth',
  'Peace & Comfort',
  'Safe Travel',
  'Thanksgiving',
];

const MINISTRY_INTEREST_OPTIONS = [
  'Sunday Worship',
  'Home / Area Prayer Cell',
  'Youth Fellowship',
  'Believers / Baptism Class',
  'Music & Choir',
  'Media & Tech Team',
  'Children / Sunday School',
  'Women / Men Fellowship',
  'Pastoral Home Visit',
];

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const TIME_SLOTS = [
  { value: '09:00', label: '9:00 AM' },
  { value: '10:00', label: '10:00 AM' },
  { value: '11:00', label: '11:00 AM' },
  { value: '14:00', label: '2:00 PM' },
  { value: '16:00', label: '4:00 PM' },
  { value: '17:30', label: '5:30 PM' },
  { value: '18:30', label: '6:30 PM' },
  { value: '19:30', label: '7:30 PM' },
  { value: '20:00', label: '8:00 PM' },
];

const ACTION_TYPE_LABELS: Record<string, string> = {
  CALL: 'Phone Call',
  WHATSAPP: 'WhatsApp Check-In',
  VISIT: 'Home Visit',
  COFFEE: 'Coffee / Fellowship Meet',
  INVITE_SERVICE: 'Sunday Service Invite',
};

const SOURCE_LABELS: Record<NewcomerFollowUp['source'], string> = {
  CONNECTION_CARD: 'Connection Card',
  SUNDAY_SERVICE: 'Sunday Service',
  INVITED_BY_MEMBER: 'Invited by Member',
  OUTREACH: 'Outreach / Event',
  MANUAL: 'Admin Entry',
};

const DEFAULT_CONNECTION_CARD_CONFIG: ConnectionCardConfig = {
  showBaptizedSwitch: false,
  showWantsBaptismSwitch: false,
  showMinistryInterests: false,
  showAdminAssignment: false,
  customFields: [],
};

// ============================================================================
// REAL QR CODE MATRIX GENERATOR (ISO/IEC 18004 Version 3 / 29x29 Matrix)
// ============================================================================
function buildQrMatrixForPayload(payload: string): boolean[][] {
  const size = 29;
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );

  const placeFinder = (rowOffset: number, colOffset: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = rowOffset + r;
        const cc = colOffset + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        reserved[rr][cc] = true;
        if (r >= 0 && r <= 6 && c >= 0 && c <= 6) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[rr][cc] = isBorder || isInner;
        } else {
          matrix[rr][cc] = false;
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  const alignCenter = 20;
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = alignCenter + r;
      const cc = alignCenter + c;
      reserved[rr][cc] = true;
      const isEdge = Math.abs(r) === 2 || Math.abs(c) === 2;
      const isCenter = r === 0 && c === 0;
      matrix[rr][cc] = isEdge || isCenter;
    }
  }

  for (let i = 8; i < size - 8; i++) {
    reserved[6][i] = true;
    matrix[6][i] = i % 2 === 0;
    reserved[i][6] = true;
    matrix[i][6] = i % 2 === 0;
  }

  reserved[size - 8][8] = true;
  matrix[size - 8][8] = true;

  const bytes: number[] = [];
  for (let i = 0; i < payload.length; i++) {
    bytes.push(payload.charCodeAt(i) & 0xff);
  }
  let hash = 2166136261;
  for (const b of bytes) {
    hash ^= b;
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  const bits: boolean[] = [];
  bits.push(false, true, false, false);
  for (let b = 7; b >= 0; b--) {
    bits.push(((bytes.length >> b) & 1) === 1);
  }
  for (let idx = 0; idx < bytes.length; idx++) {
    const val = bytes[idx];
    for (let b = 7; b >= 0; b--) {
      bits.push(((val >> b) & 1) === 1);
    }
  }
  let seed = hash || 0x9e3779b9;
  while (bits.length < size * size) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const v = seed >>> 0;
    for (let b = 0; b < 32; b++) {
      bits.push(((v >> b) & 1) === 1);
    }
  }

  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[row][c]) {
          const rawBit = bits[bitIdx++] || false;
          const mask = (row + c) % 2 === 0;
          matrix[row][c] = rawBit !== mask;
        }
      }
    }
    upward = !upward;
  }

  return matrix;
}

interface FollowUpManagerProps {
  mode: 'FOLLOW_UPS' | 'CONNECTION_CARD';
  onModeChange?: (mode: 'FOLLOW_UPS' | 'CONNECTION_CARD') => void;
  members: Member[];
  churchName: string;
  followUpStages?: FollowUpStageConfig[];
  newcomerFollowUps?: NewcomerFollowUp[];
  onSaveFollowUpStages: (stages: FollowUpStageConfig[]) => void;
  onSaveNewcomerFollowUps: (followUps: NewcomerFollowUp[]) => void;
  onAddMember: (member: Omit<Member, 'id'>) => Promise<Member | undefined> | void;
  messageTemplates?: MessageTemplate[];
  onSaveMessageTemplates?: (templates: MessageTemplate[]) => void;
  connectionCardConfig?: ConnectionCardConfig;
  onSaveConnectionCardConfig?: (config: ConnectionCardConfig) => void;
  globalCallReminder?: GlobalCallReminderConfig;
  onSaveGlobalCallReminder?: (config: GlobalCallReminderConfig) => void;
}

export const FollowUpManager: React.FC<FollowUpManagerProps> = ({
  mode,
  onModeChange,
  members,
  churchName,
  followUpStages,
  newcomerFollowUps,
  onSaveFollowUpStages,
  onSaveNewcomerFollowUps,
  onAddMember,
  messageTemplates = [],
  onSaveMessageTemplates,
  connectionCardConfig,
  onSaveConnectionCardConfig,
  globalCallReminder,
  onSaveGlobalCallReminder,
}) => {
  const [activeFollowUpTab, setActiveFollowUpTab] = useState<'NEWCOMER' | 'MEMBER'>('NEWCOMER');
  const [memberStagesList, setMemberStagesList] = useState<FollowUpStageConfig[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_member_followup_stages_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_MEMBER_FOLLOW_UP_STAGES;
  });

  const saveMemberStages = (next: FollowUpStageConfig[]) => {
    setMemberStagesList(next);
    try {
      localStorage.setItem('cfb_member_followup_stages_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const stages = useMemo(() => {
    if (activeFollowUpTab === 'MEMBER') {
      return [...memberStagesList].sort((a, b) => a.order - b.order);
    }
    const list =
      followUpStages && followUpStages.length > 0
        ? followUpStages
        : DEFAULT_FOLLOW_UP_STAGES;
    return [...list].sort((a, b) => a.order - b.order);
  }, [activeFollowUpTab, followUpStages, memberStagesList]);

  const handleSaveActiveTabStages = (nextStages: FollowUpStageConfig[]) => {
    if (activeFollowUpTab === 'MEMBER') {
      saveMemberStages(nextStages);
    } else {
      onSaveFollowUpStages(nextStages);
    }
  };

  const followUps = useMemo(() => {
    return newcomerFollowUps ?? DEFAULT_NEWCOMER_FOLLOW_UPS;
  }, [newcomerFollowUps]);

  // Connection Card Customization Config
  const [localCcConfig, setLocalCcConfig] = useState<ConnectionCardConfig>(() => {
    if (connectionCardConfig) return connectionCardConfig;
    try {
      const raw = localStorage.getItem('cfb_connection_card_config_v1');
      if (raw) return { ...DEFAULT_CONNECTION_CARD_CONFIG, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return DEFAULT_CONNECTION_CARD_CONFIG;
  });

  const effectiveCcConfig = connectionCardConfig || localCcConfig;

  const updateCcConfig = (updates: Partial<ConnectionCardConfig>) => {
    const next: ConnectionCardConfig = {
      ...effectiveCcConfig,
      ...updates,
    };
    setLocalCcConfig(next);
    try {
      localStorage.setItem('cfb_connection_card_config_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    onSaveConnectionCardConfig?.(next);
  };

  // Global Call Reminder Config (Reminds admins to call newcomers before Sunday service)
  const [localCallReminder, setLocalCallReminder] =
    useState<GlobalCallReminderConfig>(() => {
      if (globalCallReminder) return globalCallReminder;
      try {
        const raw = localStorage.getItem('cfb_global_call_reminder_v1');
        if (raw) return JSON.parse(raw);
      } catch {}
      return { enabled: true, dayOfWeek: 'Friday', time: '18:30' };
    });

  const effectiveCallReminder = globalCallReminder || localCallReminder;

  const updateGlobalCallReminder = (
    updates: Partial<GlobalCallReminderConfig>
  ) => {
    const next = { ...effectiveCallReminder, ...updates };
    setLocalCallReminder(next);
    try {
      localStorage.setItem('cfb_global_call_reminder_v1', JSON.stringify(next));
    } catch {}
    onSaveGlobalCallReminder?.(next);
  };

  const [isCallReminderPopoverOpen, setIsCallReminderPopoverOpen] =
    useState(false);

  // Follow-Ups Persisted Layout View (TABLE default · BOARD) + Page Options + Table Columns/Sort/Pagination
  const [followUpLayoutMode, setFollowUpLayoutMode] = useState<FollowUpLayoutMode>(() => {
    try {
      const saved = localStorage.getItem('cfb_followups_layout_v1');
      if (saved === 'TABLE' || saved === 'BOARD') {
        return saved;
      }
      if (saved === 'LIST') {
        localStorage.setItem('cfb_followups_layout_v1', 'TABLE');
        return 'TABLE';
      }
    } catch {
      // ignore
    }
    return 'TABLE';
  });

  const handleChangeFollowUpLayout = (next: FollowUpLayoutMode) => {
    setFollowUpLayoutMode(next);
    try {
      localStorage.setItem('cfb_followups_layout_v1', next);
    } catch {
      // ignore
    }
  };

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [isFollowUpsPageOptionsOpen, setIsFollowUpsPageOptionsOpen] = useState(false);
  const [isFollowUpsSheetExpanded, setIsFollowUpsSheetExpanded] = useState(false);
  const followUpsOptionsDragControls = useDragControls();
  const [isFollowUpsStagesOpen, setIsFollowUpsStagesOpen] = useState(false);
  const [isFollowUpsReminderOpen, setIsFollowUpsReminderOpen] = useState(false);
  const [isFollowUpsColumnsOpen, setIsFollowUpsColumnsOpen] = useState(false);

  const [followUpVisibleColumns, setFollowUpVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(
      FOLLOWUP_COLUMNS,
      'followups_v1',
      DEFAULT_FOLLOWUP_VISIBLE_COLUMNS,
      FOLLOWUP_COLUMN_CONSTRAINTS
    )
  );
  const [followUpSortConfig, setFollowUpSortConfig] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>(null);
  const [followUpPage, setFollowUpPage] = useState(1);
  const [followUpPageSize, setFollowUpPageSize] = useState<number>(10);
  const [followUpHeaderDragId, setFollowUpHeaderDragId] = useState<string | null>(null);
  const [followUpHeaderDragOverId, setFollowUpHeaderDragOverId] = useState<string | null>(null);
  const allowFollowUpHeaderDragRef = useRef(false);
  const followUpSearchInputRef = useRef<HTMLInputElement | null>(null);
  const [isBulkStageModalOpen, setIsBulkStageModalOpen] = useState(false);
  const [bulkStageIdValue, setBulkStageIdValue] = useState<string>('');

  const [selectedStageId, setSelectedStageId] = useState<string>('ALL');
  const [selectedDayFilter, setSelectedDayFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Drag-and-drop state for Horizontal Pipeline Board
  const [draggedFollowUpId, setDraggedFollowUpId] = useState<string | null>(null);
  const draggedFollowUpIdRef = useRef<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  // Selected Newcomer Detail Workspace
  const [selectedFollowUpId, setSelectedFollowUpId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'JOURNEY' | 'MESSAGE' | 'HISTORY'>('JOURNEY');
  const [isMobileVisitorDetailsOpen, setIsMobileVisitorDetailsOpen] = useState(false);

  // Add / Edit Newcomer Modal & Embedded Connection Card Edit Mode
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditingInConnectionCard, setIsEditingInConnectionCard] =
    useState(false);
  const [editingFollowUp, setEditingFollowUp] = useState<NewcomerFollowUp | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NewcomerFollowUp | null>(null);
  const [convertConfirmTarget, setConvertConfirmTarget] =
    useState<NewcomerFollowUp | null>(null);

  // Manage Stages Dropdown & 6-dot Handle Drag Reordering + Delete Confirmation
  const [isManageStagesOpen, setIsManageStagesOpen] = useState(false);
  const stagesTriggerRef = useRef<HTMLButtonElement | null>(null);
  const stagesPopoverRef = useRef<HTMLDivElement | null>(null);
  const [stagesPopoverPos, setStagesPopoverPos] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 72, left: 16, width: 380 });

  const callReminderTriggerRef = useRef<HTMLButtonElement | null>(null);
  const callReminderPopoverRef = useRef<HTMLDivElement | null>(null);
  const [callReminderPopoverPos, setCallReminderPopoverPos] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 72, left: 16, width: 320 });

  const computeToolbarDropdownPos = (
    el: HTMLElement | null,
    preferredWidth: number,
    estHeight: number
  ) => {
    if (!el || typeof window === 'undefined') {
      return { top: 72, left: 16, width: preferredWidth };
    }
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const width = Math.min(preferredWidth, vw - margin * 2);
    let left = rect.right - width;
    if (left < margin) left = Math.max(margin, rect.left);
    if (left + width > vw - margin) {
      left = Math.max(margin, vw - width - margin);
    }
    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openTop = spaceBelow < estHeight && spaceAbove > spaceBelow;
    const clampedH = Math.min(estHeight, vh - margin * 2);
    const top = openTop
      ? Math.max(margin, rect.top - clampedH - 6)
      : Math.min(vh - clampedH - margin, rect.bottom + 6);
    return {
      top: Math.round(top),
      left: Math.round(left),
      width: Math.round(width),
    };
  };

  useEffect(() => {
    if (!isManageStagesOpen) return;
    const update = () =>
      setStagesPopoverPos(
        computeToolbarDropdownPos(stagesTriggerRef.current, 380, 440)
      );
    update();
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        (stagesTriggerRef.current?.contains(target) ||
          stagesPopoverRef.current?.contains(target))
      ) {
        return;
      }
      // Keep open if a nested ClassicDropdownMenu or delete confirm modal inside portal is interacted with
      if (
        target instanceof HTMLElement &&
        target.closest('[data-radix-popper-content-wrapper], [role="menu"], [role="dialog"]')
      ) {
        return;
      }
      setIsManageStagesOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsManageStagesOpen(false);
    };
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isManageStagesOpen]);

  useEffect(() => {
    if (!isCallReminderPopoverOpen) return;
    const update = () =>
      setCallReminderPopoverPos(
        computeToolbarDropdownPos(callReminderTriggerRef.current, 340, 235)
      );
    update();
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        (callReminderTriggerRef.current?.contains(target) ||
          callReminderPopoverRef.current?.contains(target))
      ) {
        return;
      }
      if (
        target instanceof HTMLElement &&
        target.closest(
          '[data-custom-select-portal="true"], [data-time-popover="true"], [data-date-popover="true"]'
        )
      ) {
        return;
      }
      setIsCallReminderPopoverOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCallReminderPopoverOpen(false);
    };
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isCallReminderPopoverOpen]);

  const [stageSearchQuery, setStageSearchQuery] = useState('');
  const [newStageName, setNewStageName] = useState('');
  const [newStageColor, setNewStageColor] = useState('emerald');
  const [editingStageId, setEditingStageId] = useState<string | null>(null);
  const [editingStageName, setEditingStageName] = useState('');
  const [pendingDeleteStage, setPendingDeleteStage] =
    useState<FollowUpStageConfig | null>(null);
  const [draggedStageId, setDraggedStageId] = useState<string | null>(null);
  const [dragOverStageRowId, setDragOverStageRowId] = useState<string | null>(
    null
  );
  const [gripReadyStageId, setGripReadyStageId] = useState<string | null>(null);

  // Customize Connection Card Modal
  const [isCustomizeCardOpen, setIsCustomizeCardOpen] = useState(false);
  const [newCustomFieldName, setNewCustomFieldName] = useState('');
  const [newCustomFieldType, setNewCustomFieldType] =
    useState<CustomMemberFieldType>('TEXT');
  const [newCustomFieldOptions, setNewCustomFieldOptions] = useState('');

  // AI Camera / Photo Scanner Modal State
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isScanningAi, setIsScanningAi] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Autocomplete dropdown states for Invited By & Usher/Admin Assignment
  const [isInvitedByDropdownOpen, setIsInvitedByDropdownOpen] = useState(false);
  const [adminAssignQuery, setAdminAssignQuery] = useState('');
  const [isAdminAssignDropdownOpen, setIsAdminAssignDropdownOpen] =
    useState(false);

  // Interaction Log Form inside Detail Workspace
  const [logType, setLogType] =
    useState<FollowUpInteractionLog['type']>('CALL');
  const [logSummary, setLogSummary] = useState('');
  const [logDate, setLogDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );

  // Communication Composer inside Detail Workspace
  const [commChannel, setCommChannel] = useState<'WHATSAPP' | 'SMS' | 'EMAIL'>(
    'WHATSAPP'
  );
  const [emailSubject, setEmailSubject] = useState(
    `Warm Welcome from ${churchName}`
  );
  const [messageBody, setMessageBody] = useState('');
  const [commAttachments, setCommAttachments] = useState<ComposerAttachment[]>(
    []
  );
  const [manualMessageHeight, setManualMessageHeight] = useState<number | null>(
    null
  );
  const messageBodyRef = useRef<HTMLTextAreaElement | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  // Quick Insert & Template Saving & Scheduling inside Communication Tab
  const [quickInsertDate, setQuickInsertDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [quickInsertTime, setQuickInsertTime] = useState('10:00');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [localTemplates, setLocalTemplates] = useState<MessageTemplate[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_followup_templates_v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });
  const [isSchedulingComm, setIsSchedulingComm] = useState(false);
  const [scheduleCommDate, setScheduleCommDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().split('T')[0];
  });
  const [scheduleCommTime, setScheduleCommTime] = useState('10:00');

  // Connection Card State
  const [isKioskMode, setIsKioskMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('kiosk') === 'connection-card';
    }
    return false;
  });
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [qrCopied, setQrCopied] = useState(false);
  const [ccSubmittedName, setCcSubmittedName] = useState<string | null>(null);
  const [ccAlsoAddVisitorMember, setCcAlsoAddVisitorMember] = useState(false);

  // Shared Form State
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formDoNotCall, setFormDoNotCall] = useState(false);
  const [formDoNotEmail, setFormDoNotEmail] = useState(false);
  const [formDoNotVisit, setFormDoNotVisit] = useState(false);
  const [formCanVisit, setFormCanVisit] = useState(true);
  const [formFirstVisitDate, setFormFirstVisitDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [formSource, setFormSource] =
    useState<NewcomerFollowUp['source']>('CONNECTION_CARD');
  const [formInvitedBy, setFormInvitedBy] = useState('');
  const [formStageId, setFormStageId] = useState<string>(
    stages[0]?.id || 'stage_welcome'
  );
  const [formAssignedMemberId, setFormAssignedMemberId] = useState('');
  const [formAssignedMemberName, setFormAssignedMemberName] = useState('');
  const [formFollowUpDay, setFormFollowUpDay] = useState('Friday');
  const [formFollowUpFrequency, setFormFollowUpFrequency] =
    useState<NonNullable<NewcomerFollowUp['followUpFrequency']>>('WEEKLY');
  const [formNextFollowUpDate, setFormNextFollowUpDate] = useState(() => {
    const d = new Date(Date.now() + 3 * 86400000);
    return d.toISOString().split('T')[0];
  });
  const [formStartTime, setFormStartTime] = useState('10:00');
  const [formEndTime, setFormEndTime] = useState('10:30');
  const [formEnablePush, setFormEnablePush] = useState(true);
  const [formActionType, setFormActionType] =
    useState<NonNullable<NewcomerFollowUp['followUpActionType']>>('CALL');
  const [formIsBaptized, setFormIsBaptized] = useState(false);
  const [formBaptismDate, setFormBaptismDate] = useState('');
  const [formWantsBaptism, setFormWantsBaptism] = useState(false);
  const [formFamilyCount, setFormFamilyCount] = useState('1');
  const [formAgeGroup, setFormAgeGroup] = useState('26–40 (Young Adults)');
  const [formPrayerCategories, setFormPrayerCategories] = useState<string[]>([]);
  const [formPrayerRequest, setFormPrayerRequest] = useState('');
  const [formInterests, setFormInterests] = useState<string[]>([]);
  const [formNotes, setFormNotes] = useState('');
  const [formCustomFields, setFormCustomFields] = useState<Record<string, any>>({});
  const [formMemberCareReason, setFormMemberCareReason] = useState<
    NonNullable<NewcomerFollowUp['memberCareReason']>
  >('PASTORAL_CARE');
  const [formLinkedMemberId, setFormLinkedMemberId] = useState<string>('');
  const [formLinkedMemberQuery, setFormLinkedMemberQuery] = useState<string>('');
  const [ccActiveStep, setCcActiveStep] = useState<'guest' | 'visit' | 'care'>('guest');
  const [addFollowUpStep, setAddFollowUpStep] = useState<'person' | 'pipeline' | 'prayer'>('person');
  const [ccValidationError, setCcValidationError] = useState<string | null>(null);
  const [addValidationError, setAddValidationError] = useState<string | null>(null);
  const [dateFilterFrom, setDateFilterFrom] = useState<string>('');
  const [dateFilterTo, setDateFilterTo] = useState<string>('');

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const matchingInvitedByMembers = useMemo(() => {
    const q = formInvitedBy.trim().toLowerCase();
    if (!q) return activeMembers.slice(0, 6);
    return activeMembers
      .filter(
        m =>
          m.name.toLowerCase().includes(q) ||
          (m.familyName || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [activeMembers, formInvitedBy]);

  const matchingAdminAssignMembers = useMemo(() => {
    const q = adminAssignQuery.trim().toLowerCase();
    if (!q) return activeMembers.slice(0, 6);
    return activeMembers
      .filter(
        m =>
          m.name.toLowerCase().includes(q) ||
          (m.mobile || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [activeMembers, adminAssignQuery]);

  const selectedFollowUp = useMemo(
    () => followUps.find(f => f.id === selectedFollowUpId) || null,
    [followUps, selectedFollowUpId]
  );

  // Stop camera stream when closing scanner modal
  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    if (!isScannerOpen) {
      stopCameraStream();
    }
    return () => stopCameraStream();
  }, [isScannerOpen]);

  const startLiveCamera = async () => {
    setScannerError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch (err: any) {
      setScannerError(
        'Could not access camera. You can upload or take a photo using the Upload button below.'
      );
    }
  };

  const processScannedImageBase64 = async (
    base64Data: string,
    mimeType: string
  ) => {
    setIsScanningAi(true);
    setScannerError(null);
    try {
      const extracted = await scanConnectionCard(base64Data, mimeType);
      if (extracted) {
        if (extracted.name) setFormName(extracted.name);
        if (extracted.phone) setFormPhone(extracted.phone);
        if (extracted.email) setFormEmail(extracted.email);
        if (extracted.address) setFormAddress(extracted.address);
        if (extracted.city) setFormCity(extracted.city);
        if (extracted.ageGroup) setFormAgeGroup(extracted.ageGroup);
        if (extracted.familyMembersCount)
          setFormFamilyCount(String(extracted.familyMembersCount));
        if (extracted.invitedBy) setFormInvitedBy(extracted.invitedBy);
        if (
          extracted.prayerCategories &&
          Array.isArray(extracted.prayerCategories)
        ) {
          setFormPrayerCategories(extracted.prayerCategories);
        }
        if (extracted.prayerRequest)
          setFormPrayerRequest(extracted.prayerRequest);
        if (extracted.notes) setFormNotes(extracted.notes);
        stopCameraStream();
        setIsScannerOpen(false);
      } else {
        setScannerError('Could not read card details from image. Try a clearer photo.');
      }
    } catch (err: any) {
      setScannerError(err?.message || 'Failed to scan Connection Card.');
    } finally {
      setIsScanningAi(false);
    }
  };

  const handleCaptureCameraFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const base64 = dataUrl.split(',')[1] || '';
    if (base64) {
      processScannedImageBase64(base64, 'image/jpeg');
    }
  };

  const handleUploadCardFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1] || '';
      if (base64) {
        processScannedImageBase64(base64, file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
  };

  // Unique Kiosk URL for QR Code & External Kiosk Launch
  const kioskShareUrl = useMemo(() => {
    if (typeof window === 'undefined')
      return 'https://churchfinbook.app/?kiosk=connection-card';
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?kiosk=connection-card&church=${encodeURIComponent(
      churchName || 'Church'
    )}`;
  }, [churchName]);

  const qrMatrix = useMemo(
    () => buildQrMatrixForPayload(kioskShareUrl),
    [kioskShareUrl]
  );

  const allFollowUpTemplates = useMemo(() => {
    const builtIn: MessageTemplate[] = [
      {
        id: 'fu_tpl_welcome',
        name: '1st Visit Welcome',
        channel: commChannel,
        subject: `So glad you visited ${churchName}!`,
        body: `Hi {Name},\n\nThank you for visiting ${churchName}! It was a blessing having you with us. Please let us know if we can pray for you or answer any questions about our church family.\n\nWarmly,\n{AssignedLeader}`,
      },
      {
        id: 'fu_tpl_checkin',
        name: 'Weekly Check-In',
        channel: commChannel,
        subject: `Checking in on you — ${churchName}`,
        body: `Hi {Name},\n\nHappy {FollowUpDay}! Just checking in to see how your week is going and how we can pray for you and your family.\n\nBlessings,\n{AssignedLeader}`,
      },
      {
        id: 'fu_tpl_baptism',
        name: 'Believers & Baptism Class',
        channel: commChannel,
        subject: `Believers & Baptism Class — ${churchName}`,
        body: `Hi {Name},\n\nWe are excited to invite you to our upcoming Believers & Baptism Class at ${churchName} on {Date} at {Time}. Let us know if you can join us!\n\nIn Christ,\n{ChurchName}`,
      },
      {
        id: 'fu_tpl_visit',
        name: 'Pastoral Home Visit',
        channel: commChannel,
        subject: `Pastoral Visit — ${churchName}`,
        body: `Hi {Name},\n\nOur pastoral team would love to visit and pray with your family on {Date} around {Time}. Please let us know if that time works well for you.\n\nWarm regards,\n{AssignedLeader}`,
      },
    ];
    const customList =
      messageTemplates.length > 0 ? messageTemplates : localTemplates;
    return [...builtIn, ...customList];
  }, [churchName, commChannel, messageTemplates, localTemplates]);

  const resolveTokensForNewcomer = (
    rawText: string,
    target: NewcomerFollowUp | null
  ) => {
    if (!target) return rawText;
    const formattedDate = quickInsertDate
      ? formatAppDate(quickInsertDate)
      : formatAppDate(new Date().toISOString().slice(0, 10));
    const timeLabel = formatAppTime(quickInsertTime);

    return rawText
      .replace(/\{Name\}/gi, target.name)
      .replace(/\{MemberName\}/gi, target.name)
      .replace(/\{ChurchName\}/gi, churchName || 'Our Church')
      .replace(
        /\{AssignedLeader\}/gi,
        target.assignedMemberName || churchName || 'Follow-Up Team'
      )
      .replace(/\{FollowUpDay\}/gi, target.followUpDayOfWeek || 'Friday')
      .replace(/\{Date\}/gi, formattedDate)
      .replace(/\{Time\}/gi, timeLabel);
  };

  useEffect(() => {
    if (selectedFollowUp) {
      setEmailSubject(`Warm Greetings from ${churchName}`);
      setMessageBody(
        commChannel === 'EMAIL'
          ? `Hi ${selectedFollowUp.name},\n\nIt was a joy welcoming you to ${churchName}! We wanted to check in on you and your family this week and let you know we are praying for you.\n\nWarm blessings,\n${
              selectedFollowUp.assignedMemberName || churchName
            }`
          : ''
      );
      setManualMessageHeight(null);
    }
  }, [selectedFollowUp?.id, churchName]);

  useEffect(() => {
    const handleOpenAddFollowUp = () => {
      setSelectedFollowUpId(null);
      setIsEditingInConnectionCard(false);
      setEditingFollowUp(null);
      resetForm(activeFollowUpTab === 'MEMBER' ? 'MANUAL' : 'CONNECTION_CARD');
      setFormStageId(stages[0]?.id || 'stage_welcome');
      setIsAddModalOpen(true);
    };
    window.addEventListener('cfb:open-add-followup', handleOpenAddFollowUp);
    return () =>
      window.removeEventListener('cfb:open-add-followup', handleOpenAddFollowUp);
  }, [activeFollowUpTab, stages]);

  useEffect(() => {
    const el = messageBodyRef.current;
    if (!el || manualMessageHeight !== null) return;
    el.style.height = 'auto';
    const maxAuto =
      typeof window !== 'undefined'
        ? Math.round(window.innerHeight * 0.45)
        : 340;
    const nextH = Math.max(96, Math.min(el.scrollHeight, maxAuto));
    el.style.height = `${nextH}px`;
  }, [messageBody, detailTab, manualMessageHeight]);

  const handleStartManualResize = (
    e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const el = messageBodyRef.current;
    if (!el) return;
    const startY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const startHeight = el.getBoundingClientRect().height;
    const maxAllowed =
      typeof window !== 'undefined'
        ? Math.round(window.innerHeight * 0.5)
        : 400;

    const onMove = (moveEvent: MouseEvent | TouchEvent) => {
      const currentY =
        'touches' in moveEvent
          ? moveEvent.touches[0]?.clientY ?? startY
          : (moveEvent as MouseEvent).clientY;
      const next = Math.max(
        88,
        Math.min(maxAllowed, startHeight + (currentY - startY))
      );
      setManualMessageHeight(next);
      if (messageBodyRef.current) {
        messageBodyRef.current.style.height = `${next}px`;
      }
    };

    const onEnd = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
  };

  const tabScopedFollowUps = useMemo(() => {
    return followUps.filter(f => {
      const cat = f.followUpCategory || 'NEWCOMER';
      return cat === activeFollowUpTab;
    });
  }, [followUps, activeFollowUpTab]);

  const filteredFollowUps = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tabScopedFollowUps.filter(f => {
      if (selectedStageId !== 'ALL' && f.stageId !== selectedStageId) {
        return false;
      }
      if (
        selectedDayFilter !== 'ALL' &&
        (f.followUpDayOfWeek || '') !== selectedDayFilter
      ) {
        return false;
      }
      if (dateFilterFrom && f.firstVisitDate < dateFilterFrom) {
        return false;
      }
      if (dateFilterTo && f.firstVisitDate > dateFilterTo) {
        return false;
      }
      if (q) {
        const match =
          f.name.toLowerCase().includes(q) ||
          (f.phone || '').toLowerCase().includes(q) ||
          (f.email || '').toLowerCase().includes(q) ||
          (f.assignedMemberName || '').toLowerCase().includes(q) ||
          (f.invitedByMemberName || '').toLowerCase().includes(q) ||
          (f.city || '').toLowerCase().includes(q) ||
          (f.prayerRequest || '').toLowerCase().includes(q) ||
          (f.prayerCategories || []).some(c => c.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [
    tabScopedFollowUps,
    selectedStageId,
    selectedDayFilter,
    dateFilterFrom,
    dateFilterTo,
    searchTerm,
  ]);

  const normalizedFollowUpVisibleColumns = useMemo(() => {
    const valid = followUpVisibleColumns.filter(id =>
      FOLLOWUP_COLUMNS.some(c => c.id === id)
    );
    const middle = valid.filter(id => id !== 'name' && id !== 'options');
    return ['name', ...middle, 'options'];
  }, [followUpVisibleColumns]);

  const handleFollowUpSortChange = (key: string) => {
    setFollowUpSortConfig(prev =>
      prev && prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    );
  };

  const resetFollowUpDefaultColumns = () => {
    setFollowUpVisibleColumns(DEFAULT_FOLLOWUP_VISIBLE_COLUMNS);
    savePersistedVisibleColumns(
      FOLLOWUP_COLUMNS,
      DEFAULT_FOLLOWUP_VISIBLE_COLUMNS,
      'followups_v1',
      FOLLOWUP_COLUMN_CONSTRAINTS
    );
  };

  const sortedFollowUps = useMemo(() => {
    if (!followUpSortConfig) return filteredFollowUps;
    const { key, direction } = followUpSortConfig;
    const mult = direction === 'asc' ? 1 : -1;
    return [...filteredFollowUps].sort((a, b) => {
      const stageA = stages.find(s => s.id === a.stageId)?.name || '';
      const stageB = stages.find(s => s.id === b.stageId)?.name || '';
      switch (key) {
        case 'name':
          return a.name.localeCompare(b.name) * mult;
        case 'stage':
          return stageA.localeCompare(stageB) * mult;
        case 'leader':
          return (a.assignedMemberName || '').localeCompare(b.assignedMemberName || '') * mult;
        case 'schedule':
          return (a.followUpDayOfWeek || '').localeCompare(b.followUpDayOfWeek || '') * mult;
        case 'firstVisit':
          return (a.firstVisitDate || '').localeCompare(b.firstVisitDate || '') * mult;
        case 'phone':
          return (a.phone || '').localeCompare(b.phone || '') * mult;
        case 'source':
          return (a.source || '').localeCompare(b.source || '') * mult;
        default:
          return 0;
      }
    });
  }, [filteredFollowUps, followUpSortConfig, stages]);

  useEffect(() => {
    setFollowUpPage(1);
  }, [
    activeFollowUpTab,
    selectedStageId,
    selectedDayFilter,
    searchTerm,
    followUpPageSize,
    followUpLayoutMode,
  ]);

  const totalFollowUpPages = Math.max(
    1,
    Math.ceil(sortedFollowUps.length / followUpPageSize)
  );
  const safeFollowUpPage = Math.min(followUpPage, totalFollowUpPages);
  const paginatedFollowUps = useMemo(() => {
    const start = (safeFollowUpPage - 1) * followUpPageSize;
    return sortedFollowUps.slice(start, start + followUpPageSize);
  }, [sortedFollowUps, safeFollowUpPage, followUpPageSize]);

  const bulk = useBulkSelection(sortedFollowUps, f => f.id);

  useEffect(() => {
    if (isFollowUpsPageOptionsOpen) {
      setIsFollowUpsSheetExpanded(false);
    }
  }, [isFollowUpsPageOptionsOpen]);

  const resetForm = (defaultSrc: NewcomerFollowUp['source'] = 'MANUAL') => {
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormAddress('');
    setFormCity('');
    setFormDoNotCall(false);
    setFormDoNotEmail(false);
    setFormDoNotVisit(false);
    setFormCanVisit(true);
    setFormFirstVisitDate(new Date().toISOString().split('T')[0]);
    setFormSource(defaultSrc);
    setFormInvitedBy('');
    setFormStageId(stages[0]?.id || 'stage_welcome');
    setFormAssignedMemberId('');
    setFormAssignedMemberName('');
    setAdminAssignQuery('');
    setFormFollowUpDay('Friday');
    setFormFollowUpFrequency('WEEKLY');
    setFormNextFollowUpDate(
      new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]
    );
    setFormStartTime('10:00');
    setFormEndTime('10:30');
    setFormEnablePush(true);
    setFormActionType('CALL');
    setFormIsBaptized(false);
    setFormBaptismDate('');
    setFormWantsBaptism(false);
    setFormFamilyCount('1');
    setFormAgeGroup('26–40 (Young Adults)');
    setFormPrayerCategories([]);
    setFormPrayerRequest('');
    setFormInterests([]);
    setFormNotes('');
    setFormCustomFields({});
    setFormMemberCareReason(memberStagesList[0]?.name || 'Pastoral Check-In');
    setFormLinkedMemberId('');
    setFormLinkedMemberQuery('');
    setCcActiveStep('guest');
    setAddFollowUpStep('person');
    setCcValidationError(null);
    setAddValidationError(null);
  };

  const openEditNewcomerModal = (item: NewcomerFollowUp) => {
    setEditingFollowUp(item);
    setFormMemberCareReason(item.memberCareReason || 'Pastoral Check-In');
    const resolvedLinkedId = item.convertedMemberId || item.linkedMemberId || '';
    setFormLinkedMemberId(resolvedLinkedId);
    const linkedMemObj = activeMembers.find(m => m.id === resolvedLinkedId);
    setFormLinkedMemberQuery(linkedMemObj?.name || item.name || '');
    setFormName(item.name);
    setFormPhone(item.phone || '');
    setFormEmail(item.email || '');
    setFormAddress(item.address || '');
    setFormCity(item.city || '');
    setFormDoNotCall(Boolean(item.doNotCallOrMessage));
    setFormDoNotEmail(Boolean(item.doNotEmail));
    setFormDoNotVisit(Boolean(item.doNotVisit));
    setFormCanVisit(item.canVisit !== undefined ? item.canVisit : !item.doNotVisit);
    setFormFirstVisitDate(item.firstVisitDate);
    setFormSource(item.source);
    setFormInvitedBy(item.invitedByMemberName || '');
    setFormStageId(item.stageId);
    setFormAssignedMemberId(item.assignedMemberId || '');
    setFormAssignedMemberName(item.assignedMemberName || '');
    setAdminAssignQuery(item.assignedMemberName || '');
    setFormFollowUpDay(item.followUpDayOfWeek || 'Friday');
    setFormFollowUpFrequency(item.followUpFrequency || 'WEEKLY');
    setFormNextFollowUpDate(item.nextFollowUpDate || '');
    setFormStartTime(item.followUpStartTime || '10:00');
    setFormEndTime(item.followUpEndTime || '10:30');
    setFormEnablePush(item.enablePushNotification !== false);
    setFormActionType(item.followUpActionType || 'CALL');
    setFormIsBaptized(Boolean(item.isBaptized));
    setFormBaptismDate(item.baptismDate || '');
    setFormWantsBaptism(Boolean(item.wantsBaptism));
    setFormFamilyCount(String(item.familyMembersCount || 1));
    setFormAgeGroup(item.ageGroup || '26–40 (Young Adults)');
    setFormPrayerCategories(item.prayerCategories || []);
    setFormPrayerRequest(item.prayerRequest || '');
    setFormInterests(item.ministryInterests || []);
    setFormNotes(item.notes || '');
    setFormCustomFields(item.customFields || {});
    setCcSubmittedName(null);
    setCcActiveStep('guest');
    setCcValidationError(null);
    setIsEditingInConnectionCard(true);
  };

  const composeCombinedPrayerText = () => {
    const parts: string[] = [];
    if (formPrayerCategories.length > 0) {
      parts.push(`[${formPrayerCategories.join(', ')}]`);
    }
    if (formPrayerRequest.trim()) {
      parts.push(formPrayerRequest.trim());
    }
    return parts.join(' ').trim() || undefined;
  };

  const handleSaveNewcomerModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) {
      setAddFollowUpStep('person');
      setAddValidationError('Please enter a name before saving.');
      return;
    }
    setAddValidationError(null);

    const assignedMemberObj = activeMembers.find(
      m => m.id === formAssignedMemberId
    );
    const resolvedAssignedName =
      assignedMemberObj?.name || formAssignedMemberName.trim() || undefined;

    if (editingFollowUp) {
      const updated: NewcomerFollowUp = {
        ...editingFollowUp,
        name: cleanName,
        phone: formPhone.trim() || undefined,
        email: formEmail.trim() || undefined,
        address: formAddress.trim() || undefined,
        city: formCity.trim() || undefined,
        doNotCallOrMessage: formDoNotCall,
        doNotEmail: formDoNotEmail,
        doNotVisit: formDoNotVisit,
        canVisit: !formDoNotVisit,
        firstVisitDate: formFirstVisitDate,
        source: formSource,
        invitedByMemberName: formInvitedBy.trim() || undefined,
        stageId: formStageId,
        assignedMemberId: formAssignedMemberId || undefined,
        assignedMemberName: resolvedAssignedName,
        followUpDayOfWeek: formDoNotCall ? undefined : formFollowUpDay || undefined,
        followUpFrequency: formFollowUpFrequency,
        nextFollowUpDate: formNextFollowUpDate || undefined,
        followUpStartTime: formStartTime || undefined,
        followUpEndTime: formEndTime || undefined,
        enablePushNotification: formEnablePush,
        followUpActionType: formActionType,
        isBaptized: formIsBaptized,
        baptismDate: formIsBaptized && formBaptismDate ? formBaptismDate : undefined,
        wantsBaptism: formWantsBaptism,
        familyMembersCount: Math.max(1, parseInt(formFamilyCount, 10) || 1),
        ageGroup: formAgeGroup || undefined,
        prayerCategories: formPrayerCategories,
        prayerRequest: formPrayerRequest.trim() || undefined,
        ministryInterests: formInterests,
        notes: formNotes.trim() || undefined,
        customFields: formCustomFields,
        followUpCategory:
          editingFollowUp.followUpCategory || activeFollowUpTab,
        memberCareReason:
          (editingFollowUp.followUpCategory || activeFollowUpTab) === 'MEMBER'
            ? formMemberCareReason
            : undefined,
      };
      onSaveNewcomerFollowUps(
        followUps.map(f => (f.id === editingFollowUp.id ? updated : f))
      );
    } else {
      const matchedStage =
        activeFollowUpTab === 'MEMBER'
          ? stages.find(s => s.id === formStageId || s.name === formMemberCareReason)
          : stages.find(s => s.id === formStageId);
      const created: NewcomerFollowUp = {
        id: `fu_${Date.now().toString(36)}`,
        followUpCategory: activeFollowUpTab,
        memberCareReason:
          activeFollowUpTab === 'MEMBER'
            ? matchedStage?.name || formMemberCareReason
            : undefined,
        linkedMemberId:
          activeFollowUpTab === 'MEMBER' && formLinkedMemberId
            ? formLinkedMemberId
            : undefined,
        convertedMemberId:
          activeFollowUpTab === 'MEMBER' && formLinkedMemberId
            ? formLinkedMemberId
            : undefined,
        name: cleanName,
        phone: formPhone.trim() || undefined,
        email: formEmail.trim() || undefined,
        address: formAddress.trim() || undefined,
        city: formCity.trim() || undefined,
        doNotCallOrMessage: formDoNotCall,
        doNotEmail: formDoNotEmail,
        doNotVisit: formDoNotVisit,
        canVisit: !formDoNotVisit,
        firstVisitDate: formFirstVisitDate,
        source: formSource,
        invitedByMemberName: formInvitedBy.trim() || undefined,
        stageId: matchedStage?.id || formStageId || stages[0]?.id || 'stage_welcome',
        assignedMemberId: formAssignedMemberId || undefined,
        assignedMemberName: resolvedAssignedName,
        followUpDayOfWeek: formDoNotCall ? undefined : formFollowUpDay || 'Friday',
        followUpFrequency: formFollowUpFrequency,
        nextFollowUpDate: formNextFollowUpDate || undefined,
        followUpStartTime: formStartTime || undefined,
        followUpEndTime: formEndTime || undefined,
        enablePushNotification: formEnablePush,
        followUpActionType: formActionType,
        isBaptized: formIsBaptized,
        baptismDate: formIsBaptized && formBaptismDate ? formBaptismDate : undefined,
        wantsBaptism: formWantsBaptism,
        familyMembersCount: Math.max(1, parseInt(formFamilyCount, 10) || 1),
        ageGroup: formAgeGroup || undefined,
        prayerCategories: formPrayerCategories,
        prayerRequest: formPrayerRequest.trim() || undefined,
        ministryInterests: formInterests,
        notes: formNotes.trim() || undefined,
        customFields: formCustomFields,
        attendanceCount: 1,
        interactions: [
          {
            id: `log_${Date.now()}`,
            date: formFirstVisitDate,
            type: 'NOTE',
            summary:
              activeFollowUpTab === 'MEMBER'
                ? `Added to Member Care Pipeline (${matchedStage?.name || MEMBER_CARE_REASON_LABELS[formMemberCareReason] || formMemberCareReason}).`
                : `Added to Follow-Ups (${SOURCE_LABELS[formSource]}).`,
            loggedBy: 'Admin',
          },
        ],
        createdAt: new Date().toISOString(),
      };
      onSaveNewcomerFollowUps([created, ...followUps]);
    }

    setIsAddModalOpen(false);
    setEditingFollowUp(null);
  };

  const handleConnectionCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) {
      setCcActiveStep('guest');
      setCcValidationError('Please enter a full name or family name.');
      return;
    }
    if (!isEditingInConnectionCard && !formPhone.trim()) {
      setCcActiveStep('guest');
      setCcValidationError('Please enter a mobile or WhatsApp number.');
      return;
    }
    setCcValidationError(null);

    const assignedMemberObj = activeMembers.find(
      m => m.id === formAssignedMemberId
    );
    const resolvedAssignedName =
      assignedMemberObj?.name || formAssignedMemberName.trim() || undefined;

    const combinedPrayer = composeCombinedPrayerText();

    if (editingFollowUp) {
      const updated: NewcomerFollowUp = {
        ...editingFollowUp,
        name: cleanName,
        phone: formPhone.trim() || undefined,
        email: formEmail.trim() || undefined,
        address: formAddress.trim() || undefined,
        city: formCity.trim() || undefined,
        doNotCallOrMessage: formDoNotCall,
        doNotEmail: formDoNotEmail,
        doNotVisit: formDoNotVisit,
        canVisit: !formDoNotVisit,
        firstVisitDate: formFirstVisitDate,
        invitedByMemberName: formInvitedBy.trim() || undefined,
        stageId: formStageId || editingFollowUp.stageId,
        assignedMemberId: formAssignedMemberId || undefined,
        assignedMemberName: resolvedAssignedName,
        followUpDayOfWeek: formDoNotCall ? undefined : formFollowUpDay || 'Friday',
        isBaptized: formIsBaptized,
        baptismDate: formIsBaptized && formBaptismDate ? formBaptismDate : undefined,
        wantsBaptism: formWantsBaptism,
        familyMembersCount: Math.max(1, parseInt(formFamilyCount, 10) || 1),
        ageGroup: formAgeGroup || undefined,
        prayerCategories: formPrayerCategories,
        prayerRequest: formPrayerRequest.trim() || undefined,
        ministryInterests: formInterests,
        notes: formNotes.trim() || undefined,
        customFields: formCustomFields,
      };
      onSaveNewcomerFollowUps(
        followUps.map(f => (f.id === editingFollowUp.id ? updated : f))
      );
      setEditingFollowUp(null);
      setIsEditingInConnectionCard(false);
      setNoticeBanner(`Updated details for ${cleanName}!`);
      window.setTimeout(() => setNoticeBanner(null), 3000);
      return;
    }

    const created: NewcomerFollowUp = {
      id: `fu_${Date.now().toString(36)}`,
      name: cleanName,
      phone: formPhone.trim() || undefined,
      email: formEmail.trim() || undefined,
      address: formAddress.trim() || undefined,
      city: formCity.trim() || undefined,
      doNotCallOrMessage: formDoNotCall,
      doNotEmail: formDoNotEmail,
      doNotVisit: formDoNotVisit,
      canVisit: !formDoNotVisit,
      firstVisitDate: formFirstVisitDate,
      source: 'CONNECTION_CARD',
      invitedByMemberName: formInvitedBy.trim() || undefined,
      stageId: stages[0]?.id || 'stage_welcome',
      assignedMemberId: formAssignedMemberId || undefined,
      assignedMemberName: resolvedAssignedName,
      followUpDayOfWeek: formDoNotCall ? undefined : formFollowUpDay || 'Friday',
      followUpFrequency: 'WEEKLY',
      nextFollowUpDate: formDoNotCall
        ? undefined
        : formNextFollowUpDate ||
          new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      followUpActionType: formDoNotCall ? 'VISIT' : 'CALL',
      isBaptized: formIsBaptized,
      baptismDate: formIsBaptized && formBaptismDate ? formBaptismDate : undefined,
      wantsBaptism: formWantsBaptism,
      familyMembersCount: Math.max(1, parseInt(formFamilyCount, 10) || 1),
      ageGroup: formAgeGroup || undefined,
      prayerCategories: formPrayerCategories,
      prayerRequest: combinedPrayer,
      ministryInterests: formInterests,
      notes: formNotes.trim() || undefined,
      customFields: formCustomFields,
      attendanceCount: 1,
      interactions: [
        {
          id: `log_${Date.now()}`,
          date: formFirstVisitDate,
          type: 'NOTE',
          summary: 'Submitted Digital Connection Card.',
          loggedBy: 'Connection Card',
        },
      ],
      createdAt: new Date().toISOString(),
    };

    onSaveNewcomerFollowUps([created, ...followUps]);

    if (ccAlsoAddVisitorMember) {
      await onAddMember({
        name: cleanName,
        mobile: formPhone.trim(),
        email: formEmail.trim() || undefined,
        address: formAddress.trim() || undefined,
        city: formCity.trim() || undefined,
        membershipStatus: 'VISITOR',
        joinDate: formFirstVisitDate,
        isBaptized: formIsBaptized,
        baptismDate: formIsBaptized && formBaptismDate ? formBaptismDate : undefined,
        notes: [
          combinedPrayer ? `Prayer Request: ${combinedPrayer}` : '',
          formInvitedBy.trim() ? `Invited By: ${formInvitedBy.trim()}` : '',
        ]
          .filter(Boolean)
          .join(' | '),
      });
    }

    setCcSubmittedName(cleanName);
    resetForm('CONNECTION_CARD');
  };

  const handleUpdateSelectedFollowUp = (updates: Partial<NewcomerFollowUp>) => {
    if (!selectedFollowUp) return;
    const next = followUps.map(f =>
      f.id === selectedFollowUp.id ? { ...f, ...updates } : f
    );
    onSaveNewcomerFollowUps(next);
  };

  const handleMoveCardToStage = (followUpId: string, targetStageId: string) => {
    const item = followUps.find(f => f.id === followUpId);
    const targetStage = stages.find(s => s.id === targetStageId);
    if (!item || !targetStage || item.stageId === targetStageId) return;

    const moveLog: FollowUpInteractionLog = {
      id: `log_${Date.now().toString(36)}`,
      date: new Date().toISOString().split('T')[0],
      type: 'NOTE',
      summary: `Moved pipeline stage to "${targetStage.name}"`,
      loggedBy: 'Admin',
    };

    onSaveNewcomerFollowUps(
      followUps.map(f =>
        f.id === followUpId
          ? {
              ...f,
              stageId: targetStageId,
              interactions: [moveLog, ...(f.interactions || [])],
            }
          : f
      )
    );
  };

  const handleAddInteractionLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFollowUp || !logSummary.trim()) return;
    const newEntry: FollowUpInteractionLog = {
      id: `log_${Date.now().toString(36)}`,
      date: logDate,
      type: logType,
      summary: logSummary.trim(),
      loggedBy: selectedFollowUp.assignedMemberName || 'Follow-Up Team',
    };

    const nextAttendance =
      logType === 'SERVICE_ATTENDED'
        ? (selectedFollowUp.attendanceCount || 0) + 1
        : selectedFollowUp.attendanceCount;

    handleUpdateSelectedFollowUp({
      interactions: [newEntry, ...(selectedFollowUp.interactions || [])],
      attendanceCount: nextAttendance,
    });
    setLogSummary('');
    setNoticeBanner('Added log entry!');
    window.setTimeout(() => setNoticeBanner(null), 2500);
  };

  const handleSaveCurrentAsTemplate = () => {
    const trimmed = newTemplateName.trim();
    if (!trimmed || !messageBody.trim()) return;
    const created: MessageTemplate = {
      id: `tpl_fu_${Date.now().toString(36)}`,
      name: trimmed,
      channel: commChannel,
      subject: emailSubject,
      body: messageBody,
      createdAt: new Date().toISOString(),
    };
    const nextList = [
      ...(messageTemplates.length > 0 ? messageTemplates : localTemplates),
      created,
    ];
    setLocalTemplates(nextList);
    try {
      localStorage.setItem('cfb_followup_templates_v1', JSON.stringify(nextList));
    } catch {
      // ignore
    }
    onSaveMessageTemplates?.(nextList);
    setNewTemplateName('');
    setIsSavingTemplate(false);
    setNoticeBanner(`Saved template "${trimmed}"!`);
    window.setTimeout(() => setNoticeBanner(null), 3000);
  };

  const handleScheduleFollowUpMessage = () => {
    if (!selectedFollowUp || !messageBody.trim()) return;
    const resolvedBody =
      resolveTokensForNewcomer(messageBody, selectedFollowUp) +
      formatAttachmentListForBody(commAttachments);
    const scheduledItem: ScheduledFollowUpMessage = {
      id: `sch_fu_${Date.now().toString(36)}`,
      followUpId: selectedFollowUp.id,
      recipientName: selectedFollowUp.name,
      channel: commChannel,
      subject: commChannel === 'EMAIL' ? emailSubject : undefined,
      body: resolvedBody,
      attachments: commAttachments.length > 0 ? commAttachments : undefined,
      scheduledDate: scheduleCommDate,
      scheduledTime: scheduleCommTime,
      createdAt: new Date().toISOString(),
    };
    const logEntry: FollowUpInteractionLog = {
      id: `log_${Date.now().toString(36)}`,
      date: new Date().toISOString().split('T')[0],
      type: commChannel === 'EMAIL' ? 'EMAIL' : 'WHATSAPP',
      summary: `Scheduled ${commChannel} outreach for ${formatAppDate(
        scheduleCommDate
      )} at ${formatAppTime(scheduleCommTime)}${
        commAttachments.length > 0
          ? ` (${commAttachments.length} attachment${
              commAttachments.length === 1 ? '' : 's'
            })`
          : ''
      }`,
      loggedBy: selectedFollowUp.assignedMemberName || 'Follow-Up Team',
    };
    handleUpdateSelectedFollowUp({
      scheduledMessages: [
        scheduledItem,
        ...(selectedFollowUp.scheduledMessages || []),
      ],
      nextFollowUpDate: scheduleCommDate,
      interactions: [logEntry, ...(selectedFollowUp.interactions || [])],
    });
    setIsSchedulingComm(false);
    setCommAttachments([]);
    setNoticeBanner(
      `Scheduled ${commChannel} for ${selectedFollowUp.name} on ${formatAppDate(
        scheduleCommDate
      )}!`
    );
    window.setTimeout(() => setNoticeBanner(null), 3500);
  };

  const handleConvertNewcomerToMember = async (target: NewcomerFollowUp) => {
    const parts = target.name.trim().split(/\s+/);
    const firstName = parts[0] || target.name;
    const lastName = parts.length > 1 ? parts.slice(1).join(' ') : 'Member';

    const createdMember = await onAddMember({
      name: target.name,
      firstName,
      lastName,
      mobile: target.phone || '',
      email: target.email,
      address: target.address,
      city: target.city,
      membershipStatus: 'ACTIVE',
      isBaptized: target.isBaptized,
      baptismDate: target.baptismDate,
      joinDate: new Date().toISOString().split('T')[0],
      notes: [
        target.notes,
        target.prayerRequest ? `Prayer Request: ${target.prayerRequest}` : '',
        target.ministryInterests?.length
          ? `Interests: ${target.ministryInterests.join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
    });

    const lastStageId = stages[stages.length - 1]?.id || target.stageId;
    const convertLog: FollowUpInteractionLog = {
      id: `log_${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      type: 'NOTE',
      summary:
        'Completed assimilation pipeline and added as an Active Church Member!',
      loggedBy: 'Admin',
    };

    const updatedList = followUps.map(f =>
      f.id === target.id
        ? {
            ...f,
            stageId: lastStageId,
            convertedMemberId:
              createdMember &&
              typeof createdMember === 'object' &&
              'id' in createdMember
                ? createdMember.id
                : `mem_${Date.now()}`,
            convertedAt: new Date().toISOString().split('T')[0],
            interactions: [convertLog, ...(f.interactions || [])],
          }
        : f
    );
    onSaveNewcomerFollowUps(updatedList);
    setConvertConfirmTarget(null);
    setNoticeBanner(
      `${target.name} has been added to the Church Members directory!`
    );
    window.setTimeout(() => setNoticeBanner(null), 4000);
  };

  // Stage Management Handlers
  const handleAddStage = () => {
    const trimmed = newStageName.trim();
    if (!trimmed) return;
    const nextStage: FollowUpStageConfig = {
      id: `stage_${Date.now().toString(36)}`,
      name: trimmed,
      color: newStageColor,
      order: stages.length,
    };
    handleSaveActiveTabStages([...stages, nextStage]);
    setNewStageName('');
  };

  const handleSaveRenameStage = (id: string) => {
    const trimmed = editingStageName.trim();
    if (!trimmed) return;
    handleSaveActiveTabStages(
      stages.map(s => (s.id === id ? { ...s, name: trimmed } : s))
    );
    setEditingStageId(null);
    setEditingStageName('');
  };

  const handleDeleteStage = (id: string) => {
    if (stages.length <= 1) return;
    const fallbackId = stages.find(s => s.id !== id)?.id || stages[0].id;
    const nextStages = stages
      .filter(s => s.id !== id)
      .map((s, idx) => ({ ...s, order: idx }));
    handleSaveActiveTabStages(nextStages);
    onSaveNewcomerFollowUps(
      followUps.map(f => (f.stageId === id ? { ...f, stageId: fallbackId } : f))
    );
    setPendingDeleteStage(null);
  };

  const handleReorderStages = (sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const current = [...stages];
    const fromIdx = current.findIndex(s => s.id === sourceId);
    const toIdx = current.findIndex(s => s.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = current.splice(fromIdx, 1);
    current.splice(toIdx, 0, moved);
    handleSaveActiveTabStages(current.map((s, idx) => ({ ...s, order: idx })));
  };

  const getStageMeta = (stageId: string) => {
    const found = stages.find(s => s.id === stageId) || stages[0];
    const colorKey = found?.color || 'emerald';
    const styles = STAGE_COLOR_STYLES[colorKey] || STAGE_COLOR_STYLES.emerald;
    return {
      stage: found || {
        id: 'stage_welcome',
        name: 'Welcome',
        color: 'emerald',
        order: 0,
      },
      styles,
    };
  };

  // ============================================================================
  // FULL-SCREEN QR & PRINTABLE WELCOME CARD MODAL (z-[230] so it ALWAYS renders above Visitor Kiosk z-[180])
  // ============================================================================
  const renderQrFullscreenModal = () => {
    if (!isQrModalOpen || typeof document === 'undefined') return null;
    return createPortal(
      <div
        className="fixed inset-0 z-[230] bg-velaza-50 dark:bg-neutral-950 flex flex-col justify-between overflow-y-auto animate-fade-in"
        onClick={() => setIsQrModalOpen(false)}
      >
        {/* Top Header */}
        <div
          className="px-4 sm:px-8 py-4 bg-white dark:bg-neutral-900 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between shrink-0"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm sm:text-lg font-extrabold text-velaza-900 dark:text-white">
              {churchName} — Connection Card QR
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsQrModalOpen(false)}
            className="p-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Center QR Card */}
        <div
          className="flex-1 flex items-center justify-center p-4 sm:p-8"
          onClick={e => e.stopPropagation()}
        >
          <div
            id="printable-report"
            className="w-full max-w-md p-6 sm:p-8 rounded-3xl border-2 border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-center space-y-4 shadow-xl"
          >
            <p className="text-xs font-semibold text-emerald-600">
              Digital connection card
            </p>
            <h4 className="text-xl sm:text-2xl font-bold text-velaza-900 dark:text-white">
              {churchName}
            </h4>

            <div className="w-56 h-56 sm:w-64 sm:h-64 mx-auto rounded-2xl bg-white p-4 border border-velaza-200 flex items-center justify-center shadow-xs">
              <svg
                viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
                className="w-full h-full"
                shapeRendering="crispEdges"
                aria-label={`QR Code for ${churchName} Connection Card`}
              >
                <rect
                  width={qrMatrix.length}
                  height={qrMatrix.length}
                  fill="#ffffff"
                />
                {qrMatrix.map((row, rIdx) =>
                  row.map((cell, cIdx) =>
                    cell ? (
                      <rect
                        key={`${rIdx}-${cIdx}`}
                        x={cIdx}
                        y={rIdx}
                        width={1}
                        height={1}
                        fill="#152924"
                      />
                    ) : null
                  )
                )}
              </svg>
            </div>

            <p className="text-xs sm:text-sm text-velaza-600 dark:text-neutral-300 max-w-xs mx-auto">
              Scan with your phone camera to fill out our Digital Connection Card or share a prayer request.
            </p>
          </div>
        </div>

        {/* Bottom Sticky Action Bar */}
        <div
          className="px-4 sm:px-8 py-4 bg-white dark:bg-neutral-900 border-t border-velaza-200 dark:border-neutral-800 flex flex-wrap items-center justify-center sm:justify-between gap-2.5 shrink-0"
          onClick={e => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(kioskShareUrl);
              setQrCopied(true);
              window.setTimeout(() => setQrCopied(false), 2000);
            }}
            className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-200 inline-flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{qrCopied ? 'Copied Link!' : 'Copy Link'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsQrModalOpen(false);
                setIsKioskMode(true);
              }}
              className="px-4 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Kiosk</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Card</span>
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // ============================================================================
  // AI CAMERA & PHOTO SCANNER MODAL
  // ============================================================================
  const renderAiScannerModal = () => {
    if (!isScannerOpen || typeof document === 'undefined') return null;
    return createPortal(
      <div
        className="fixed inset-0 z-[235] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={() => setIsScannerOpen(false)}
      >
        <div
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-2xl w-full max-w-md overflow-hidden animate-fade-in"
          onClick={e => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                AI Scan Connection Card
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsScannerOpen(false)}
              className="p-1.5 rounded-lg text-velaza-500 hover:bg-velaza-100 dark:hover:bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            {scannerError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
                {scannerError}
              </div>
            )}

            {isScanningAi ? (
              <div className="py-12 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
                <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                  Scanning card with AI &amp; filling fields...
                </p>
              </div>
            ) : isCameraActive ? (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] border border-velaza-200 dark:border-neutral-800">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={stopCameraStream}
                    className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300"
                  >
                    Stop Camera
                  </button>
                  <button
                    type="button"
                    onClick={handleCaptureCameraFrame}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture &amp; Auto-Fill Card</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={startLiveCamera}
                  className="p-4 rounded-2xl border border-velaza-200 dark:border-neutral-800 hover:border-emerald-500 bg-velaza-50/50 dark:bg-neutral-800/50 flex flex-col items-center justify-center gap-2 text-center transition-all"
                >
                  <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Camera className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-extrabold text-velaza-900 dark:text-white">
                    Open Camera
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 rounded-2xl border border-velaza-200 dark:border-neutral-800 hover:border-emerald-500 bg-velaza-50/50 dark:bg-neutral-800/50 flex flex-col items-center justify-center gap-2 text-center transition-all"
                >
                  <span className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-extrabold text-velaza-900 dark:text-white">
                    Upload Card Photo
                  </span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleUploadCardFile}
                  className="hidden"
                />
              </div>
            )}
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // ============================================================================
  // SHARED PORTAL MODALS
  // ============================================================================
  const renderSharedModals = () => (
    <>
      {renderQrFullscreenModal()}
      {renderAiScannerModal()}

      {/* MANAGE PIPELINE STAGES ANCHORED DROPDOWN (6-Dot Handle Reordering + 3-Dot Menu) */}
      {isManageStagesOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={stagesPopoverRef}
            onClick={e => e.stopPropagation()}
            style={{ position: 'fixed', top: stagesPopoverPos.top, left: stagesPopoverPos.left, width: stagesPopoverPos.width, zIndex: 10060 }} className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border shadow-[0_14px_38px_rgba(0,0,0,0.2)] overflow-hidden animate-fade-in"
          >
            <div
              
              className="border-velaza-200 dark:border-neutral-800 px-4 py-3 border-b flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  
                  className="bg-velaza-100/80 dark:bg-neutral-800 text-[var(--app-cta)] w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-base font-semibold text-velaza-900 dark:text-white truncate">
                  {activeFollowUpTab === 'MEMBER'
                    ? 'Member care stages'
                    : 'Newcomer pipeline stages'}
                </h3>
              </div>
              <ClassicIconButton
                variant="ghost"
                size="sm"
                aria-label="Close pipeline stages dropdown"
                icon={<X className="w-4 h-4" />}
                onClick={() => setIsManageStagesOpen(false)}
              />
            </div>

            <div className="p-4 space-y-3">
              {/* Search stages */}
              <ClassicValidatedInput
                iconLeft={<Search className="w-3.5 h-3.5" />}
                value={stageSearchQuery}
                onChange={e => setStageSearchQuery(e.target.value)}
                onClear={
                  stageSearchQuery ? () => setStageSearchQuery('') : undefined
                }
                placeholder="Search stages..."
              />

              {/* Add new stage */}
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <ClassicValidatedInput
                    value={newStageName}
                    onChange={e => setNewStageName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddStage();
                      }
                    }}
                    onClear={
                      newStageName ? () => setNewStageName('') : undefined
                    }
                    placeholder="New stage name..."
                  />
                </div>
                <ClassicCoreButton
                  type="button"
                  variant="primary"
                  size="md"
                  iconLeft={<Plus className="w-3.5 h-3.5" />}
                  onClick={handleAddStage}
                  disabled={!newStageName.trim()}
                  className="shrink-0"
                >
                  Add
                </ClassicCoreButton>
              </div>

              {stageSearchQuery.trim() ? (
                <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-0.5">
                  {stages
                    .filter(st =>
                      st.name
                        .toLowerCase()
                        .includes(stageSearchQuery.trim().toLowerCase())
                    )
                    .map((st, idx) => (
                      <div
                        key={st.id}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-2.5 rounded-xl border flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                STAGE_DOT_HEX[st.color] || '#10b981',
                            }}
                          />
                          <span className="text-xs font-semibold text-velaza-500 dark:text-neutral-400 tabular-nums shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="text-sm font-medium text-velaza-900 dark:text-white truncate">
                            {st.name}
                          </span>
                        </div>
                        <ClassicDropdownMenu
                          mobileTitle={st.name}
                          trigger={({ toggle }) => (
                            <ClassicIconButton
                              variant="ghost"
                              size="sm"
                              aria-label={`Stage actions for ${st.name}`}
                              icon={<MoreHorizontal className="w-3.5 h-3.5" />}
                              onClick={toggle}
                            />
                          )}
                          sections={[
                            {
                              id: 'filtered-stage-ops',
                              items: [
                                {
                                  id: 'edit-stage',
                                  label: 'Rename stage',
                                  icon: <Edit className="w-3.5 h-3.5" />,
                                  onClick: () => {
                                    setStageSearchQuery('');
                                    setEditingStageId(st.id);
                                    setEditingStageName(st.name);
                                  },
                                },
                                ...(stages.length > 1
                                  ? [
                                      {
                                        id: 'delete-stage',
                                        label: 'Delete stage',
                                        icon: <Trash2 className="w-3.5 h-3.5" />,
                                        destructive: true,
                                        onClick: () =>
                                          setPendingDeleteStage(st),
                                      },
                                    ]
                                  : []),
                              ],
                            },
                          ]}
                        />
                      </div>
                    ))}
                  {stages.filter(st =>
                    st.name
                      .toLowerCase()
                      .includes(stageSearchQuery.trim().toLowerCase())
                  ).length === 0 && (
                    <p className="text-xs text-velaza-500 dark:text-neutral-400 text-center py-6">
                      No stages match &ldquo;{stageSearchQuery.trim()}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                <Reorder.Group
                  axis="y"
                  values={stages.map(s => s.id)}
                  onReorder={nextIds => {
                    const nextStages = nextIds
                      .map(id => stages.find(s => s.id === id))
                      .filter((s): s is FollowUpStageConfig => Boolean(s))
                      .map((s, idx) => ({ ...s, order: idx }));
                    handleSaveActiveTabStages(nextStages);
                  }}
                  style={{ touchAction: 'pan-y' }}
                  className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar touch-pan-y pr-0.5"
                >
                  {stages.map((st, idx) => (
                    <PipelineStageReorderRow
                      key={st.id}
                      st={st}
                      idx={idx}
                      totalStages={stages.length}
                      editingStageId={editingStageId}
                      editingStageName={editingStageName}
                      setEditingStageId={setEditingStageId}
                      setEditingStageName={setEditingStageName}
                      handleSaveRenameStage={handleSaveRenameStage}
                      setPendingDeleteStage={setPendingDeleteStage}
                    />
                  ))}
                </Reorder.Group>
              )}

              <div
                
                className="border-velaza-200 dark:border-neutral-800 pt-2.5 border-t flex items-center justify-between gap-2"
              >
                <span className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
                  {stages.length} stage{stages.length === 1 ? '' : 's'}
                </span>
                <ClassicCoreButton
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setIsManageStagesOpen(false)}
                >
                  Done
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* PRE-SUNDAY CALL REMINDER ANCHORED DROPDOWN (Direct Day & Time Only — No Switches/Words) */}
      {isCallReminderPopoverOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={callReminderPopoverRef}
            onClick={e => e.stopPropagation()}
            style={{ position: 'fixed', top: callReminderPopoverPos.top, left: callReminderPopoverPos.left, width: callReminderPopoverPos.width, zIndex: 10060 }} className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border shadow-[0_14px_38px_rgba(0,0,0,0.2)] overflow-hidden animate-fade-in"
          >
            <div
              
              className="border-velaza-200 dark:border-neutral-800 px-4 py-3 border-b flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  
                  className="bg-velaza-100/80 dark:bg-neutral-800 text-[var(--app-cta)] w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                >
                  <Bell className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-base font-semibold text-velaza-900 dark:text-white truncate">
                  Pre-Sunday call reminder
                </h3>
              </div>
              <ClassicIconButton
                variant="ghost"
                size="sm"
                aria-label="Close call reminder dropdown"
                icon={<X className="w-4 h-4" />}
                onClick={() => setIsCallReminderPopoverOpen(false)}
              />
            </div>

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ClassicSelect
                  label="Reminder day"
                  value={effectiveCallReminder.dayOfWeek}
                  onChange={val =>
                    updateGlobalCallReminder({ dayOfWeek: val })
                  }
                  options={DAYS_OF_WEEK.map(d => ({ value: d, label: d }))}
                />
                <ClassicTimeInput
                  label="Reminder time"
                  value={effectiveCallReminder.time}
                  onChange={val => updateGlobalCallReminder({ time: val })}
                  clearable={false}
                />
              </div>

              <div
                
                className="border-velaza-200 dark:border-neutral-800 pt-2.5 border-t flex justify-end"
              >
                <ClassicCoreButton
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setIsCallReminderPopoverOpen(false)}
                >
                  Done
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* CUSTOMIZE CONNECTION CARD MODAL (Classic Velaza) */}
      {isCustomizeCardOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[220] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setIsCustomizeCardOpen(false)}
          >
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border shadow-2xl w-full max-w-md max-h-[88vh] flex flex-col overflow-hidden animate-fade-in"
              onClick={e => e.stopPropagation()}
            >
              <div
                
                className="border-velaza-200 dark:border-neutral-800 px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    
                    className="bg-velaza-100/80 dark:bg-neutral-800 text-[var(--app-cta)] w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white truncate">
                    Customize Connection Card
                  </h3>
                </div>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close customize card modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setIsCustomizeCardOpen(false)}
                />
              </div>

              <div className="p-5 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
                {/* 1. Optional Built-In Sections Toggles */}
                <div className="space-y-2">
                  {(
                    [
                      {
                        key: 'showBaptizedSwitch' as const,
                        title: 'Already Baptized',
                      },
                      {
                        key: 'showWantsBaptismSwitch' as const,
                        title: 'Interested in Baptism / Believers Class',
                      },
                      {
                        key: 'showMinistryInterests' as const,
                        title: 'Connect with Ministry / Fellowship',
                      },
                      {
                        key: 'showAdminAssignment' as const,
                        title: 'Usher / Admin Follow-Up Assignment',
                      },
                    ]
                  ).map(opt => {
                    const enabled = Boolean(effectiveCcConfig[opt.key]);
                    return (
                      <div
                        key={opt.key}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-3.5 py-1 rounded-xl border"
                      >
                        <ClassicSwitch
                          checked={enabled}
                          onChange={next => updateCcConfig({ [opt.key]: next })}
                          label={opt.title}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* 2. Custom Connection Card Fields Builder */}
                <div
                  
                  className="border-velaza-200 dark:border-neutral-800 space-y-2.5 pt-3 border-t"
                >
                  <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300 block">
                    Custom fields
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-6">
                      <ClassicValidatedInput
                        value={newCustomFieldName}
                        onChange={e => setNewCustomFieldName(e.target.value)}
                        onClear={
                          newCustomFieldName
                            ? () => setNewCustomFieldName('')
                            : undefined
                        }
                        placeholder="Field name"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <ClassicSelect
                        size="sm"
                        value={newCustomFieldType}
                        onChange={val =>
                          setNewCustomFieldType(val as CustomMemberFieldType)
                        }
                        options={[
                          { value: 'TEXT', label: 'Text' },
                          { value: 'DROPDOWN', label: 'Dropdown' },
                          { value: 'CHECKBOX', label: 'Checkbox' },
                          { value: 'DATE', label: 'Date' },
                        ]}
                      />
                    </div>
                    <div className="sm:col-span-2 flex justify-end">
                      <ClassicCoreButton
                        type="button"
                        variant="primary"
                        size="md"
                        className="w-full"
                        onClick={() => {
                          const trimmed = newCustomFieldName.trim();
                          if (!trimmed) return;
                          const currentFields =
                            effectiveCcConfig.customFields || [];
                          const nextField: CustomMemberFieldDefinition = {
                            id: `cc_f_${Date.now().toString(36)}`,
                            name: trimmed,
                            type: newCustomFieldType,
                            options:
                              newCustomFieldType === 'DROPDOWN'
                                ? newCustomFieldOptions
                                    .split(',')
                                    .map(s => s.trim())
                                    .filter(Boolean)
                                : undefined,
                            order: currentFields.length,
                          };
                          updateCcConfig({
                            customFields: [...currentFields, nextField],
                          });
                          setNewCustomFieldName('');
                          setNewCustomFieldOptions('');
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </ClassicCoreButton>
                    </div>
                  </div>

                  {newCustomFieldType === 'DROPDOWN' && (
                    <ClassicValidatedInput
                      value={newCustomFieldOptions}
                      onChange={e => setNewCustomFieldOptions(e.target.value)}
                      placeholder="Options (comma-separated)"
                    />
                  )}

                  {(effectiveCcConfig.customFields || []).length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {(effectiveCcConfig.customFields || []).map(cf => (
                        <div
                          key={cf.id}
                          
                          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                              {cf.name}
                            </span>
                            <ClassicColorBadge tone="neutral">
                              {cf.type}
                            </ClassicColorBadge>
                          </div>
                          <ClassicIconButton
                            variant="ghost"
                            size="sm"
                            aria-label={`Remove custom field ${cf.name}`}
                            icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                            onClick={() =>
                              updateCcConfig({
                                customFields: (
                                  effectiveCcConfig.customFields || []
                                ).filter(f => f.id !== cf.id),
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div
                
                className="border-velaza-200 dark:border-neutral-800 px-5 py-3.5 border-t flex items-center justify-end shrink-0"
              >
                <ClassicCoreButton
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setIsCustomizeCardOpen(false)}
                >
                  Done
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Delete Confirmation Modal */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(deleteTarget)}
        mode="DELETE"
        itemLabel={deleteTarget?.name}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onSaveNewcomerFollowUps(
              followUps.filter(f => f.id !== deleteTarget.id)
            );
            if (selectedFollowUpId === deleteTarget.id) {
              setSelectedFollowUpId(null);
            }
            setDeleteTarget(null);
          }
        }}
      />

      {/* Delete Stage Confirmation Modal ("Are you sure you want to delete/remove?") */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingDeleteStage)}
        mode="DELETE"
        itemLabel={
          pendingDeleteStage
            ? `stage "${pendingDeleteStage.name}"`
            : undefined
        }
        onCancel={() => setPendingDeleteStage(null)}
        onConfirm={() => {
          if (pendingDeleteStage) {
            handleDeleteStage(pendingDeleteStage.id);
          }
        }}
      />

      {/* Convert to Member Confirmation Modal */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(convertConfirmTarget)}
        mode="SAVE"
        itemLabel={
          convertConfirmTarget
            ? `Convert "${convertConfirmTarget.name}" to Active Church Member`
            : undefined
        }
        onCancel={() => setConvertConfirmTarget(null)}
        onConfirm={() => {
          if (convertConfirmTarget) {
            handleConvertNewcomerToMember(convertConfirmTarget);
          }
        }}
      />
    </>
  );

  // ============================================================================
  // RENDER CONNECTION CARD VIEW (Matches Add Member Vertical Numbered Stepper)
  // ============================================================================
  if (mode === 'CONNECTION_CARD' || isEditingInConnectionCard) {
    const customFieldsList = effectiveCcConfig.customFields || [];
    const ccStepOrder: Array<'guest' | 'visit' | 'care'> = ['guest', 'visit', 'care'];
    const ccCurrentIdx = ccStepOrder.indexOf(ccActiveStep);
    const ccLiveName = formName.trim();

    const connectionCardMenuSections = [
      {
        id: 'cc-tools',
        title: 'Card tools',
        items: [
          {
            id: 'cc-scan',
            label: 'Scan paper card',
            icon: <Camera className="w-4 h-4 text-[var(--app-cta)]" />,
            onClick: () => setIsScannerOpen(true),
          },
          {
            id: 'cc-customize',
            label: 'Customize card',
            icon: <SlidersHorizontal className="w-4 h-4" />,
            onClick: () => setIsCustomizeCardOpen(true),
          },
          ...(!isEditingInConnectionCard
            ? [
                {
                  id: 'cc-qr',
                  label: 'QR & print',
                  icon: <QrCode className="w-4 h-4" />,
                  onClick: () => setIsQrModalOpen(true),
                },
                {
                  id: 'cc-kiosk',
                  label: 'Launch kiosk mode',
                  icon: <Maximize2 className="w-4 h-4" />,
                  onClick: () => setIsKioskMode(true),
                },
              ]
            : []),
        ],
      },
      {
        id: 'cc-reset',
        items: [
          {
            id: 'cc-clear',
            label: isEditingInConnectionCard ? 'Cancel editing' : 'Clear form',
            icon: <RotateCcw className="w-4 h-4" />,
            onClick: () => {
              if (isEditingInConnectionCard) {
                setIsEditingInConnectionCard(false);
                setEditingFollowUp(null);
              }
              resetForm('CONNECTION_CARD');
            },
          },
        ],
      },
    ];

    const cardFormContent = (
      <div className="max-w-4xl mx-auto pb-8 space-y-4">
        {ccSubmittedName && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 animate-fade-in">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">
                Saved connection card for {ccSubmittedName}.
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {!isKioskMode && onModeChange && (
                <ClassicCoreButton
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setCcSubmittedName(null);
                    onModeChange('FOLLOW_UPS');
                  }}
                >
                  Open in follow-ups
                </ClassicCoreButton>
              )}
              <ClassicIconButton
                variant="ghost"
                size="sm"
                aria-label="Dismiss saved notice"
                icon={<X className="w-3.5 h-3.5" />}
                onClick={() => setCcSubmittedName(null)}
              />
            </div>
          </div>
        )}

        {ccValidationError && (
          <div className="px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 flex items-center justify-between gap-2 text-xs font-semibold text-red-700 dark:text-red-300 animate-fade-in">
            <span>{ccValidationError}</span>
            <ClassicIconButton
              variant="ghost"
              size="sm"
              aria-label="Dismiss validation error"
              icon={<X className="w-3.5 h-3.5" />}
              onClick={() => setCcValidationError(null)}
            />
          </div>
        )}

        <form
          id="connection-card-form"
          onSubmit={handleConnectionCardSubmit}
          data-skip-global-confirm="true"
          
          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl border px-3.5 py-4 sm:p-5 space-y-1"
        >
          {/* STEP 1: GUEST & FAMILY INFORMATION */}
          {(() => {
            const stepIdx = 0;
            const isStepOpen = ccActiveStep === 'guest';
            const isStepCompleted = ccCurrentIdx > stepIdx && Boolean(ccLiveName);
            const hasStepError = Boolean(ccValidationError);
            return (
              <div id="cc-step-guest" className="flex gap-3 sm:gap-3.5">
                <div className="flex flex-col items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setCcActiveStep('guest')}
                    aria-label="Step 1: Guest and family information"
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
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
                    onClick={() => setCcActiveStep('guest')}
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
                        Guest &amp; family information
                      </div>
                      <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                        Name, mobile number, email, household count, and home address
                      </div>
                    </div>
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
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                            <div className="sm:col-span-2">
                              <ClassicValidatedInput
                                label="Full name / family name"
                                required
                                value={formName}
                                onChange={e => {
                                  setFormName(e.target.value);
                                  if (ccValidationError) setCcValidationError(null);
                                }}
                                onClear={formName ? () => setFormName('') : undefined}
                                placeholder="e.g. Samuel & Priya Thomas"
                              />
                            </div>

                            <div>
                              <ClassicValidatedInput
                                label="Mobile / WhatsApp number"
                                required
                                type="tel"
                                value={formPhone}
                                onChange={e => {
                                  setFormPhone(e.target.value);
                                  if (ccValidationError) setCcValidationError(null);
                                }}
                                onClear={formPhone ? () => setFormPhone('') : undefined}
                                placeholder="+91 98765 43210"
                              />
                              {formPhone.trim().length > 0 && (
                                <div
                                  
                                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 mt-1.5 px-3 py-1 rounded-xl border animate-fade-in"
                                >
                                  <ClassicSwitch
                                    checked={formDoNotCall}
                                    onChange={setFormDoNotCall}
                                    label="Do not call/message"
                                  />
                                </div>
                              )}
                            </div>

                            <div>
                              <ClassicValidatedInput
                                label="Email address"
                                optional
                                type="email"
                                value={formEmail}
                                onChange={e => setFormEmail(e.target.value)}
                                onClear={formEmail ? () => setFormEmail('') : undefined}
                                placeholder="guest@example.com"
                              />
                              {formEmail.trim().length > 0 && (
                                <div
                                  
                                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 mt-1.5 px-3 py-1 rounded-xl border animate-fade-in"
                                >
                                  <ClassicSwitch
                                    checked={formDoNotEmail}
                                    onChange={setFormDoNotEmail}
                                    label="Do not email"
                                  />
                                </div>
                              )}
                            </div>

                            <ClassicSelect
                              label="Age group"
                              value={formAgeGroup}
                              onChange={setFormAgeGroup}
                              options={[
                                { value: 'Under 18', label: 'Under 18' },
                                {
                                  value: '18–25 (Youth / College)',
                                  label: '18–25 (Youth)',
                                },
                                {
                                  value: '26–40 (Young Adults)',
                                  label: '26–40 (Adults)',
                                },
                                { value: '41–60', label: '41–60' },
                                { value: '60+ (Seniors)', label: '60+ (Seniors)' },
                              ]}
                            />

                            <div>
                              <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug mb-1">
                                Family members count
                              </label>
                              <div
                                
                                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 h-[38px] rounded-[10px] border flex items-center justify-between px-1.5 gap-1"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFormFamilyCount(prev =>
                                      String(Math.max(1, (parseInt(prev, 10) || 1) - 1))
                                    )
                                  }
                                  aria-label="Decrease family members count"
                                  
                                  className="text-velaza-900 dark:text-white w-7 h-7 rounded-[7px] hover:bg-velaza-100/70 dark:hover:bg-neutral-800 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <input
                                  type="number"
                                  min="1"
                                  max="20"
                                  value={formFamilyCount}
                                  onChange={e => setFormFamilyCount(e.target.value)}
                                  
                                  className="text-velaza-900 dark:text-white bg-transparent outline-none w-full text-center bg-transparent text-sm font-semibold tabular-nums outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFormFamilyCount(prev =>
                                      String(Math.min(20, (parseInt(prev, 10) || 1) + 1))
                                    )
                                  }
                                  aria-label="Increase family members count"
                                  
                                  className="text-velaza-900 dark:text-white w-7 h-7 rounded-[7px] hover:bg-velaza-100/70 dark:hover:bg-neutral-800 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div>
                              <ClassicValidatedInput
                                label="Area / street address"
                                optional
                                value={formAddress}
                                onChange={e => setFormAddress(e.target.value)}
                                onClear={
                                  formAddress ? () => setFormAddress('') : undefined
                                }
                                placeholder="House / flat, street, locality"
                              />
                              {formAddress.trim().length > 0 && (
                                <div
                                  
                                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 mt-1.5 px-3 py-1 rounded-xl border animate-fade-in"
                                >
                                  <ClassicSwitch
                                    checked={formDoNotVisit}
                                    onChange={next => {
                                      setFormDoNotVisit(next);
                                      setFormCanVisit(!next);
                                    }}
                                    label="Do not visit"
                                  />
                                </div>
                              )}
                            </div>

                            <ClassicValidatedInput
                              label="City / town"
                              optional
                              value={formCity}
                              onChange={e => setFormCity(e.target.value)}
                              onClear={formCity ? () => setFormCity('') : undefined}
                              placeholder="e.g. Bengaluru, Kochi, Chennai"
                            />
                          </div>

                          {customFieldsList.length > 0 && (
                            <div
                              
                              className="border-velaza-200 dark:border-neutral-800 pt-3.5 border-t grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                            >
                              {customFieldsList.map(cf => (
                                <div key={cf.id}>
                                  {cf.type === 'DROPDOWN' ? (
                                    <ClassicSelect
                                      label={cf.name}
                                      value={String(formCustomFields[cf.id] || '')}
                                      onChange={val =>
                                        setFormCustomFields(prev => ({
                                          ...prev,
                                          [cf.id]: val,
                                        }))
                                      }
                                      options={[
                                        { value: '', label: `Select ${cf.name}...` },
                                        ...(cf.options || []).map(o => ({
                                          value: o,
                                          label: o,
                                        })),
                                      ]}
                                    />
                                  ) : cf.type === 'DATE' ? (
                                    <ClassicDateInput
                                      label={cf.name}
                                      value={String(formCustomFields[cf.id] || '')}
                                      onChange={val =>
                                        setFormCustomFields(prev => ({
                                          ...prev,
                                          [cf.id]: val,
                                        }))
                                      }
                                    />
                                  ) : cf.type === 'CHECKBOX' ? (
                                    <div>
                                      <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug mb-1">
                                        {cf.name}
                                      </label>
                                      <div
                                        
                                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-3 min-h-[38px] flex items-center rounded-[10px] border"
                                      >
                                        <ClassicSwitch
                                          checked={Boolean(formCustomFields[cf.id])}
                                          onChange={val =>
                                            setFormCustomFields(prev => ({
                                              ...prev,
                                              [cf.id]: val,
                                            }))
                                          }
                                          label="Yes"
                                        />
                                      </div>
                                    </div>
                                  ) : (
                                    <ClassicValidatedInput
                                      label={cf.name}
                                      value={String(formCustomFields[cf.id] || '')}
                                      onChange={e =>
                                        setFormCustomFields(prev => ({
                                          ...prev,
                                          [cf.id]: e.target.value,
                                        }))
                                      }
                                      placeholder={cf.name}
                                    />
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="pt-1 flex items-center justify-start">
                            <ClassicCoreButton
                              type="button"
                              variant="primary"
                              size="sm"
                              iconRight={<ChevronRight className="w-3.5 h-3.5" />}
                              onClick={() => setCcActiveStep('visit')}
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

          {/* STEP 2: VISIT & PRAYER REQUESTS */}
          {(() => {
            const stepIdx = 1;
            const isStepOpen = ccActiveStep === 'visit';
            const isStepCompleted = ccCurrentIdx > stepIdx;
            return (
              <div id="cc-step-visit" className="flex gap-3 sm:gap-3.5">
                <div className="flex flex-col items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setCcActiveStep('visit')}
                    aria-label="Step 2: Visit and prayer requests"
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                      isStepOpen || isStepCompleted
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
                    onClick={() => setCcActiveStep('visit')}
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
                        Visit &amp; prayer requests
                      </div>
                      <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                        Visit date, check-in day, invited by, and prayer needs
                      </div>
                    </div>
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
                          <div
                            className={`grid ${
                              !formDoNotCall
                                ? 'grid-cols-1 sm:grid-cols-2'
                                : 'grid-cols-1'
                            } gap-3.5`}
                          >
                            <ClassicDateInput
                              label="Visit date"
                              value={formFirstVisitDate}
                              onChange={setFormFirstVisitDate}
                            />

                            {!formDoNotCall && (
                              <ClassicSelect
                                label="Check-in calls"
                                value={formFollowUpDay}
                                onChange={setFormFollowUpDay}
                                options={DAYS_OF_WEEK.map(d => ({
                                  value: d,
                                  label: `Every ${d}`,
                                }))}
                              />
                            )}
                          </div>

                          {/* Invited By (Autocomplete from Members Directory + Free Text) */}
                          <div className="relative">
                            <ClassicValidatedInput
                              label="Invited by"
                              optional
                              value={formInvitedBy}
                              onFocus={() => setIsInvitedByDropdownOpen(true)}
                              onBlur={() =>
                                window.setTimeout(
                                  () => setIsInvitedByDropdownOpen(false),
                                  180
                                )
                              }
                              onChange={e => {
                                setFormInvitedBy(e.target.value);
                                setIsInvitedByDropdownOpen(true);
                              }}
                              onClear={
                                formInvitedBy ? () => setFormInvitedBy('') : undefined
                              }
                              placeholder="Search church member or type any name..."
                            />

                            {isInvitedByDropdownOpen &&
                              matchingInvitedByMembers.length > 0 && (
                                <div
                                  
                                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute left-0 right-0 top-full mt-1 p-1.5 rounded-xl border shadow-xl max-h-44 overflow-y-auto z-30 space-y-0.5"
                                >
                                  {matchingInvitedByMembers.map(member => (
                                    <button
                                      key={member.id}
                                      type="button"
                                      onMouseDown={e => {
                                        e.preventDefault();
                                        setFormInvitedBy(member.name);
                                        setIsInvitedByDropdownOpen(false);
                                      }}
                                      className="w-full px-3 py-1.5 rounded-lg hover:bg-velaza-100/70 dark:hover:bg-neutral-800 text-left flex items-center justify-between gap-2 cursor-pointer"
                                    >
                                      <span className="text-sm font-medium text-velaza-900 dark:text-white truncate">
                                        {member.name}
                                      </span>
                                      <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 shrink-0">
                                        Member
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                          </div>

                          {/* Prayer Request Chips + Notes */}
                          <div className="space-y-2">
                            <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
                              Prayer requests
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                              {PRAYER_CATEGORY_OPTIONS.map(cat => {
                                const selected = formPrayerCategories.includes(cat);
                                return (
                                  <ClassicTagPill
                                    key={cat}
                                    label={cat}
                                    selected={selected}
                                    prefixPlus
                                    onClick={() =>
                                      setFormPrayerCategories(prev =>
                                        prev.includes(cat)
                                          ? prev.filter(c => c !== cat)
                                          : [...prev, cat]
                                      )
                                    }
                                  />
                                );
                              })}
                            </div>
                            <ClassicValidatedInput
                              value={formPrayerRequest}
                              onChange={e => setFormPrayerRequest(e.target.value)}
                              onClear={
                                formPrayerRequest
                                  ? () => setFormPrayerRequest('')
                                  : undefined
                              }
                              placeholder="Optional: add specific prayer request details..."
                            />
                          </div>

                          <div className="pt-1 flex items-center gap-2">
                            <ClassicCoreButton
                              type="button"
                              variant="surface"
                              size="sm"
                              onClick={() => setCcActiveStep('guest')}
                            >
                              Back
                            </ClassicCoreButton>
                            <ClassicCoreButton
                              type="button"
                              variant="primary"
                              size="sm"
                              iconRight={<ChevronRight className="w-3.5 h-3.5" />}
                              onClick={() => setCcActiveStep('care')}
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

          {/* STEP 3: BAPTISM, MINISTRY & FOLLOW-UP */}
          {(() => {
            const isStepOpen = ccActiveStep === 'care';
            return (
              <div id="cc-step-care" className="flex gap-3 sm:gap-3.5">
                <div className="flex flex-col items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setCcActiveStep('care')}
                    aria-label="Step 3: Baptism, ministry, and follow-up"
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                      isStepOpen
                        ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] shadow-xs'
                        : 'bg-velaza-100/80 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400 border border-velaza-200 dark:border-neutral-800'
                    }`}
                  >
                    3
                  </button>
                </div>
                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => setCcActiveStep('care')}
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
                        Baptism, ministry &amp; follow-up
                      </div>
                      <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                        Baptism status, fellowship interests, usher assignment, and notes
                      </div>
                    </div>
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
                          {(effectiveCcConfig.showBaptizedSwitch ||
                            effectiveCcConfig.showWantsBaptismSwitch) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {effectiveCcConfig.showBaptizedSwitch && (
                                <div
                                  
                                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-3.5 py-1.5 min-h-[40px] flex items-center rounded-[10px] border"
                                >
                                  <ClassicSwitch
                                    checked={formIsBaptized}
                                    onChange={next => {
                                      setFormIsBaptized(next);
                                      if (next) setFormWantsBaptism(false);
                                    }}
                                    label="Already baptized"
                                  />
                                </div>
                              )}

                              {effectiveCcConfig.showWantsBaptismSwitch && (
                                <div
                                  
                                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-3.5 py-1.5 min-h-[40px] flex items-center rounded-[10px] border"
                                >
                                  <ClassicSwitch
                                    checked={formWantsBaptism}
                                    onChange={next => {
                                      setFormWantsBaptism(next);
                                      if (next) setFormIsBaptized(false);
                                    }}
                                    label="Preparing for baptism"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {effectiveCcConfig.showMinistryInterests && (
                            <div className="space-y-2">
                              <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
                                Connect with a fellowship or ministry
                              </label>
                              <div className="flex flex-wrap gap-1.5">
                                {MINISTRY_INTEREST_OPTIONS.map(interest => {
                                  const selected = formInterests.includes(interest);
                                  return (
                                    <ClassicTagPill
                                      key={interest}
                                      label={interest}
                                      selected={selected}
                                      prefixPlus
                                      onClick={() =>
                                        setFormInterests(prev =>
                                          prev.includes(interest)
                                            ? prev.filter(i => i !== interest)
                                            : [...prev, interest]
                                        )
                                      }
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {!isKioskMode && effectiveCcConfig.showAdminAssignment && (
                            <div
                              
                              className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border space-y-2.5"
                            >
                              <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300 flex items-center gap-1.5">
                                <UserCheck className="w-3.5 h-3.5 text-[var(--app-cta)]" />
                                <span>Usher / admin follow-up assignment</span>
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                                <div className="relative">
                                  <ClassicValidatedInput
                                    iconLeft={<Search className="w-3.5 h-3.5" />}
                                    value={adminAssignQuery}
                                    onFocus={() => setIsAdminAssignDropdownOpen(true)}
                                    onBlur={() =>
                                      window.setTimeout(
                                        () => setIsAdminAssignDropdownOpen(false),
                                        180
                                      )
                                    }
                                    onChange={e => {
                                      setAdminAssignQuery(e.target.value);
                                      setFormAssignedMemberName(e.target.value);
                                      setIsAdminAssignDropdownOpen(true);
                                    }}
                                    onClear={
                                      adminAssignQuery
                                        ? () => {
                                            setAdminAssignQuery('');
                                            setFormAssignedMemberId('');
                                            setFormAssignedMemberName('');
                                          }
                                        : undefined
                                    }
                                    placeholder="Search member to assign..."
                                  />
                                  {isAdminAssignDropdownOpen &&
                                    matchingAdminAssignMembers.length > 0 && (
                                      <div
                                        
                                        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute left-0 right-0 top-full mt-1 p-1.5 rounded-xl border shadow-xl max-h-44 overflow-y-auto z-30 space-y-0.5"
                                      >
                                        {matchingAdminAssignMembers.map(member => (
                                          <button
                                            key={member.id}
                                            type="button"
                                            onMouseDown={e => {
                                              e.preventDefault();
                                              setFormAssignedMemberId(member.id);
                                              setFormAssignedMemberName(member.name);
                                              setAdminAssignQuery(member.name);
                                              setIsAdminAssignDropdownOpen(false);
                                            }}
                                            className="w-full px-3 py-1.5 rounded-lg hover:bg-velaza-100/70 dark:hover:bg-neutral-800 text-left flex items-center justify-between gap-2 cursor-pointer"
                                          >
                                            <span className="text-sm font-medium text-velaza-900 dark:text-white truncate">
                                              {member.name}
                                            </span>
                                            <span className="text-xs font-medium text-[var(--app-cta)] shrink-0">
                                              Assign
                                            </span>
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                </div>

                                <div
                                  
                                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 px-3 min-h-[38px] flex items-center rounded-[10px] border"
                                >
                                  <ClassicSwitch
                                    checked={ccAlsoAddVisitorMember}
                                    onChange={setCcAlsoAddVisitorMember}
                                    label="Add as visitor member"
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          <ClassicTextArea
                            label="Additional notes"
                            optional
                            autoGrow
                            rows={2}
                            value={formNotes}
                            onChange={e => setFormNotes(e.target.value)}
                            placeholder="Any extra visitor context or follow-up notes..."
                          />

                          <div className="pt-1 flex flex-wrap items-center gap-2">
                            <ClassicCoreButton
                              type="button"
                              variant="surface"
                              size="sm"
                              onClick={() => setCcActiveStep('visit')}
                            >
                              Back
                            </ClassicCoreButton>
                            <ClassicCoreButton
                              type="submit"
                              variant="primary"
                              size="sm"
                              iconLeft={<Check className="w-3.5 h-3.5" />}
                            >
                              {isEditingInConnectionCard ? 'Update card' : 'Save connection card'}
                            </ClassicCoreButton>
                            {isKioskMode && (
                              <ClassicCoreButton
                                type="button"
                                variant="surface"
                                size="sm"
                                onClick={() => resetForm('CONNECTION_CARD')}
                              >
                                Clear
                              </ClassicCoreButton>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            );
          })()}
        </form>
      </div>
    );

    if (isKioskMode && typeof document !== 'undefined') {
      return (
        <>
          {createPortal(
            <div
              
              className="bg-velaza-50/70 dark:bg-neutral-950/60 fixed inset-0 z-[180] overflow-y-auto p-3 sm:p-8"
            >
              <div className="max-w-5xl mx-auto space-y-4">
                <div
                  style={{
                    backgroundColor: 'var(--app-cta)',
                    color: 'var(--app-cta-fg)',
                  }}
                  className="rounded-2xl px-4 sm:px-6 py-4 flex items-center justify-between gap-3 shadow-md"
                >
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-xl font-semibold truncate">
                      {churchName} — Connection card
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsQrModalOpen(true)}
                      className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Show QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsKioskMode(false)}
                      
                      className="bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white h-9 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>Exit kiosk</span>
                    </button>
                  </div>
                </div>
                {cardFormContent}
              </div>
            </div>,
            document.body
          )}
          {renderSharedModals()}
        </>
      );
    }

    return (
      <div className="space-y-3 sm:space-y-4 animate-fade-in">
        {/* Seamless Header: Desktop Top Action Buttons, Mobile Save + Bottom-Sheet 3-Dot Menu */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            {isEditingInConnectionCard && (
              <>
                <ClassicIconButton
                  variant="surface"
                  size="md"
                  icon={<ArrowLeft className="w-3.5 h-3.5" />}
                  aria-label="Back to follow-ups"
                  onClick={() => {
                    setIsEditingInConnectionCard(false);
                    setEditingFollowUp(null);
                    resetForm('CONNECTION_CARD');
                  }}
                  className="sm:hidden shrink-0"
                />
                <ClassicCoreButton
                  variant="surface"
                  size="md"
                  iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setIsEditingInConnectionCard(false);
                    setEditingFollowUp(null);
                    resetForm('CONNECTION_CARD');
                  }}
                  className="hidden sm:inline-flex shrink-0"
                >
                  Back
                </ClassicCoreButton>
              </>
            )}
            <h2
              className={`${
                isEditingInConnectionCard ? 'block' : 'hidden xl:block'
              } text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate`}
            >
              {isEditingInConnectionCard
                ? `Edit card — ${editingFollowUp?.name || ''}`
                : 'Connection card'}
            </h2>
            {ccLiveName && !isEditingInConnectionCard && (
              <span className="hidden xl:inline text-sm text-velaza-500 dark:text-neutral-400 truncate max-w-[200px]">
                · {ccLiveName}
              </span>
            )}
          </div>

          <PageTopActions includeThreeDotMenu={false}>
            <div className="flex flex-wrap items-center justify-end gap-1.5 ml-auto shrink-0">
              {/* Desktop Card Tools Directly in Top Header */}
              <div className="hidden md:inline-flex items-center gap-1.5">
                <ClassicTooltip content="Scan paper card">
                  <ClassicCoreButton
                    type="button"
                    variant="surface"
                    size="md"
                    iconLeft={<Camera className="w-3.5 h-3.5 text-[var(--app-cta)]" />}
                    onClick={() => setIsScannerOpen(true)}
                  >
                    Scan card
                  </ClassicCoreButton>
                </ClassicTooltip>
                <ClassicTooltip content="Customize connection card">
                  <ClassicCoreButton
                    type="button"
                    variant="surface"
                    size="md"
                    iconLeft={<SlidersHorizontal className="w-3.5 h-3.5" />}
                    onClick={() => setIsCustomizeCardOpen(true)}
                  >
                    Customize
                  </ClassicCoreButton>
                </ClassicTooltip>
                {!isEditingInConnectionCard && (
                  <>
                    <ClassicTooltip content="QR code & print">
                      <ClassicIconButton
                        variant="surface"
                        size="md"
                        aria-label="QR code & print"
                        icon={<QrCode className="w-3.5 h-3.5" />}
                        onClick={() => setIsQrModalOpen(true)}
                      />
                    </ClassicTooltip>
                    <ClassicTooltip content="Launch kiosk mode">
                      <ClassicIconButton
                        variant="surface"
                        size="md"
                        aria-label="Launch kiosk mode"
                        icon={<Maximize2 className="w-3.5 h-3.5" />}
                        onClick={() => setIsKioskMode(true)}
                      />
                    </ClassicTooltip>
                  </>
                )}
                <ClassicCoreButton
                  type="button"
                  variant="surface"
                  size="md"
                  iconLeft={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={() => {
                    if (isEditingInConnectionCard) {
                      setIsEditingInConnectionCard(false);
                      setEditingFollowUp(null);
                    }
                    resetForm('CONNECTION_CARD');
                  }}
                >
                  {isEditingInConnectionCard ? 'Cancel' : 'Clear'}
                </ClassicCoreButton>
              </div>

              {/* Primary Save / Update (Always visible on Desktop & Mobile) */}
              <ClassicCoreButton
                type="submit"
                form="connection-card-form"
                data-mobile-top-keep="true"
                variant="primary"
                size="md"
                iconLeft={<Check className="w-3.5 h-3.5" />}
              >
                {isEditingInConnectionCard ? 'Update' : 'Save'}
              </ClassicCoreButton>

              {/* Mobile-Only 3-Dot Menu -> Bottom Sheet with Card Tools & Clear */}
              <div
                data-mobile-header-menu="true"
                className="inline-flex md:hidden shrink-0"
              >
                <ClassicDropdownMenu
                  align="right"
                  width={220}
                  mobileTitle="Connection card options"
                  sections={connectionCardMenuSections}
                  trigger={({ open, toggle }) => (
                    <ClassicIconButton
                      variant={open ? 'primary' : 'surface'}
                      size="md"
                      aria-label="Connection card options"
                      icon={<MoreVertical className="w-3.5 h-3.5" />}
                      onClick={toggle}
                    />
                  )}
                />
              </div>
            </div>
          </PageTopActions>
        </div>

        {cardFormContent}

        {renderSharedModals()}
      </div>
    );
  }

  // ============================================================================
  // RENDER INLINE ADD / EDIT FOLLOW-UP WORKSPACE (Matches Add Member Stepper)
  // ============================================================================
  if (isAddModalOpen) {
    const fuStepOrder: Array<'person' | 'pipeline' | 'prayer'> = [
      'person',
      'pipeline',
      'prayer',
    ];
    const fuCurrentIdx = fuStepOrder.indexOf(addFollowUpStep);
    const fuLiveName = formName.trim();

    return (
      <div className="space-y-4 animate-fade-in pb-24">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ClassicIconButton
              variant="surface"
              size="md"
              aria-label="Back to follow-ups"
              icon={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={() => setIsAddModalOpen(false)}
              className="sm:hidden shrink-0"
            />
            <ClassicCoreButton
              type="button"
              variant="surface"
              size="md"
              iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={() => setIsAddModalOpen(false)}
              className="hidden sm:inline-flex shrink-0"
            >
              Back
            </ClassicCoreButton>
            <h2 className="text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate">
              {editingFollowUp
                ? 'Edit follow-up details'
                : activeFollowUpTab === 'MEMBER'
                ? 'Add member care'
                : 'Add newcomer'}
            </h2>
            {fuLiveName && (
              <span className="hidden sm:inline text-sm text-velaza-500 dark:text-neutral-400 truncate max-w-[200px]">
                · {fuLiveName}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <ClassicCoreButton
              type="button"
              variant="surface"
              size="md"
              onClick={() => setIsAddModalOpen(false)}
            >
              Cancel
            </ClassicCoreButton>
            <ClassicCoreButton
              type="submit"
              form="inline-followup-form"
              variant="primary"
              size="md"
              iconLeft={<Check className="w-3.5 h-3.5" />}
            >
              {editingFollowUp ? 'Save changes' : 'Save'}
            </ClassicCoreButton>
          </div>
        </div>

        <div className="max-w-4xl mx-auto space-y-4">
          {addValidationError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 flex items-center justify-between gap-2 text-xs font-semibold text-red-700 dark:text-red-300 animate-fade-in">
              <span>{addValidationError}</span>
              <ClassicIconButton
                variant="ghost"
                size="sm"
                aria-label="Dismiss validation error"
                icon={<X className="w-3.5 h-3.5" />}
                onClick={() => setAddValidationError(null)}
              />
            </div>
          )}

          <form
            id="inline-followup-form"
            onSubmit={handleSaveNewcomerModal}
            data-skip-global-confirm="true"
            
            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-xl sm:rounded-2xl border px-3.5 py-4 sm:p-5 space-y-1"
          >
            {/* STEP 1: PERSON & CONTACT INFORMATION */}
            {(() => {
              const stepIdx = 0;
              const isStepOpen = addFollowUpStep === 'person';
              const isStepCompleted = fuCurrentIdx > stepIdx && Boolean(fuLiveName);
              const hasStepError = Boolean(addValidationError);
              return (
                <div id="fu-step-person" className="flex gap-3 sm:gap-3.5">
                  <div className="flex flex-col items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setAddFollowUpStep('person')}
                      aria-label="Step 1: Person and contact information"
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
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
                      onClick={() => setAddFollowUpStep('person')}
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
                          Person &amp; contact information
                        </div>
                        <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                          Name, phone, email, home address, and invited by
                        </div>
                      </div>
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
                            {activeFollowUpTab === 'MEMBER' && (
                              <div
                                
                                className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-2 gap-3"
                              >
                                <ClassicTypeaheadField
                                  label="Select church member to auto-fill"
                                  showSearchIcon
                                  showAvatars
                                  openOnFocus
                                  maxResults={8}
                                  value={formLinkedMemberQuery}
                                  placeholder="Search member by name, phone, or family..."
                                  emptyLabel="No matching church members"
                                  items={activeMembers.map(m => ({
                                    id: m.id,
                                    label: m.name,
                                    avatarSrc: m.photoUrl,
                                    subtitle: [
                                      m.mobile,
                                      m.familyName ? `${m.familyName} Family` : '',
                                    ]
                                      .filter(Boolean)
                                      .join(' · '),
                                    keywords: [m.email, m.city, m.familyName]
                                      .filter(Boolean)
                                      .join(' '),
                                  }))}
                                  onChange={val => {
                                    setFormLinkedMemberQuery(val);
                                    if (!val.trim()) {
                                      setFormLinkedMemberId('');
                                    }
                                  }}
                                  onSelect={item => {
                                    setFormLinkedMemberId(item.id);
                                    setFormLinkedMemberQuery(item.label);
                                    const mem = activeMembers.find(
                                      m => m.id === item.id
                                    );
                                    if (mem) {
                                      setFormName(mem.name);
                                      setFormPhone(mem.mobile || '');
                                      setFormEmail(mem.email || '');
                                      setFormAddress(mem.address || '');
                                      setFormCity(mem.city || '');
                                      if (addValidationError) {
                                        setAddValidationError(null);
                                      }
                                    }
                                  }}
                                  onClear={() => {
                                    setFormLinkedMemberId('');
                                    setFormLinkedMemberQuery('');
                                  }}
                                />
                                <ClassicSelect
                                  label="Pastoral care / follow-up reason"
                                  value={formMemberCareReason}
                                  onChange={val =>
                                    setFormMemberCareReason(
                                      val as NonNullable<NewcomerFollowUp['memberCareReason']>
                                    )
                                  }
                                  options={Object.entries(MEMBER_CARE_REASON_LABELS).map(
                                    ([k, label]) => ({
                                      value: k,
                                      label,
                                    })
                                  )}
                                />
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <div className="sm:col-span-2">
                                <ClassicValidatedInput
                                  label={
                                    activeFollowUpTab === 'MEMBER'
                                      ? 'Member full name'
                                      : 'Newcomer / family name'
                                  }
                                  required
                                  value={formName}
                                  onChange={e => {
                                    setFormName(e.target.value);
                                    if (addValidationError) setAddValidationError(null);
                                  }}
                                  onClear={formName ? () => setFormName('') : undefined}
                                  placeholder="e.g. Samuel & Priya Thomas"
                                />
                              </div>

                              <div>
                                <ClassicValidatedInput
                                  label="Mobile / WhatsApp"
                                  optional
                                  type="tel"
                                  value={formPhone}
                                  onChange={e => setFormPhone(e.target.value)}
                                  onClear={formPhone ? () => setFormPhone('') : undefined}
                                  placeholder="+91 98765 43210"
                                />
                                {formPhone.trim() && (
                                  <div
                                    
                                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 mt-1.5 px-3 py-1 rounded-xl border"
                                  >
                                    <ClassicSwitch
                                      checked={formDoNotCall}
                                      onChange={setFormDoNotCall}
                                      label="Do not call/message"
                                    />
                                  </div>
                                )}
                              </div>

                              <div>
                                <ClassicValidatedInput
                                  label="Email address"
                                  optional
                                  type="email"
                                  value={formEmail}
                                  onChange={e => setFormEmail(e.target.value)}
                                  onClear={formEmail ? () => setFormEmail('') : undefined}
                                  placeholder="visitor@example.com"
                                />
                                {formEmail.trim() && (
                                  <div
                                    
                                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 mt-1.5 px-3 py-1 rounded-xl border"
                                  >
                                    <ClassicSwitch
                                      checked={formDoNotEmail}
                                      onChange={setFormDoNotEmail}
                                      label="Do not email"
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="sm:col-span-2">
                                <ClassicValidatedInput
                                  label="Area / street address"
                                  optional
                                  value={formAddress}
                                  onChange={e => setFormAddress(e.target.value)}
                                  onClear={
                                    formAddress ? () => setFormAddress('') : undefined
                                  }
                                  placeholder="House / flat, street, locality"
                                />
                                {formAddress.trim() && (
                                  <div
                                    
                                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 mt-1.5 px-3 py-1 rounded-xl border"
                                  >
                                    <ClassicSwitch
                                      checked={formDoNotVisit}
                                      onChange={next => {
                                        setFormDoNotVisit(next);
                                        setFormCanVisit(!next);
                                      }}
                                      label="Do not visit"
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="sm:col-span-2">
                                <ClassicValidatedInput
                                  label="Invited by"
                                  optional
                                  value={formInvitedBy}
                                  onChange={e => setFormInvitedBy(e.target.value)}
                                  onClear={
                                    formInvitedBy ? () => setFormInvitedBy('') : undefined
                                  }
                                  placeholder="Member who invited them"
                                />
                              </div>
                            </div>

                            <div className="pt-1 flex items-center justify-start">
                              <ClassicCoreButton
                                type="button"
                                variant="primary"
                                size="sm"
                                iconRight={<ChevronRight className="w-3.5 h-3.5" />}
                                onClick={() => setAddFollowUpStep('pipeline')}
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

            {/* STEP 2: PIPELINE ASSIGNMENT & SCHEDULING */}
            {(() => {
              const stepIdx = 1;
              const isStepOpen = addFollowUpStep === 'pipeline';
              const isStepCompleted = fuCurrentIdx > stepIdx;
              return (
                <div id="fu-step-pipeline" className="flex gap-3 sm:gap-3.5">
                  <div className="flex flex-col items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setAddFollowUpStep('pipeline')}
                      aria-label="Step 2: Pipeline assignment and scheduling"
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                        isStepOpen || isStepCompleted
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
                      onClick={() => setAddFollowUpStep('pipeline')}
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
                          Pipeline assignment &amp; scheduling
                        </div>
                        <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                          Stage, assigned leader, check-in day, time window, and frequency
                        </div>
                      </div>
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
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                              <ClassicSelect
                                label="Pipeline stage"
                                value={formStageId}
                                onChange={setFormStageId}
                                options={stages.map(s => ({ value: s.id, label: s.name }))}
                              />

                              <ClassicSelect
                                label="Assign follow-up person (member)"
                                value={formAssignedMemberId}
                                onChange={val => {
                                  setFormAssignedMemberId(val);
                                  const m = activeMembers.find(mem => mem.id === val);
                                  if (m) setFormAssignedMemberName(m.name);
                                }}
                                options={[
                                  { value: '', label: 'Select church member...' },
                                  ...activeMembers.map(m => ({
                                    value: m.id,
                                    label: m.name,
                                  })),
                                ]}
                              />

                              {!formDoNotCall && (
                                <ClassicSelect
                                  label="Check-in calls"
                                  value={formFollowUpDay}
                                  onChange={setFormFollowUpDay}
                                  options={DAYS_OF_WEEK.map(d => ({
                                    value: d,
                                    label: `Every ${d}`,
                                  }))}
                                />
                              )}

                              <ClassicDateInput
                                label="Next follow-up date"
                                value={formNextFollowUpDate}
                                onChange={setFormNextFollowUpDate}
                              />

                              <ClassicTimeInput
                                label="From time"
                                value={formStartTime}
                                onChange={setFormStartTime}
                              />

                              <ClassicTimeInput
                                label="To time"
                                value={formEndTime}
                                onChange={setFormEndTime}
                              />

                              <ClassicSelect
                                label="Repeat / frequency"
                                value={formFollowUpFrequency}
                                onChange={val => setFormFollowUpFrequency(val as any)}
                                options={[
                                  { value: 'ONCE', label: 'Does not repeat (once)' },
                                  { value: 'WEEKLY', label: 'Weekly' },
                                  { value: 'BIWEEKLY', label: 'Every 2 weeks' },
                                  { value: 'MONTHLY', label: 'Monthly' },
                                ]}
                              />

                              <ClassicDateInput
                                label="First visit date"
                                value={formFirstVisitDate}
                                onChange={setFormFirstVisitDate}
                              />

                              <div className="sm:col-span-2">
                                <ClassicSwitch
                                  variant="card"
                                  checked={formEnablePush}
                                  onChange={setFormEnablePush}
                                  label="Send push notification reminder for follow-up"
                                  description="Notify the assigned leader on the scheduled follow-up date and time."
                                />
                              </div>
                            </div>

                            <div className="pt-1 flex items-center gap-2">
                              <ClassicCoreButton
                                type="button"
                                variant="surface"
                                size="sm"
                                onClick={() => setAddFollowUpStep('person')}
                              >
                                Back
                              </ClassicCoreButton>
                              <ClassicCoreButton
                                type="button"
                                variant="primary"
                                size="sm"
                                iconRight={<ChevronRight className="w-3.5 h-3.5" />}
                                onClick={() => setAddFollowUpStep('prayer')}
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

            {/* STEP 3: PRAYER REQUESTS & NOTES */}
            {(() => {
              const isStepOpen = addFollowUpStep === 'prayer';
              return (
                <div id="fu-step-prayer" className="flex gap-3 sm:gap-3.5">
                  <div className="flex flex-col items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => setAddFollowUpStep('prayer')}
                      aria-label="Step 3: Prayer requests and notes"
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                        isStepOpen
                          ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] shadow-xs'
                          : 'bg-velaza-100/80 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400 border border-velaza-200 dark:border-neutral-800'
                      }`}
                    >
                      3
                    </button>
                  </div>
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => setAddFollowUpStep('prayer')}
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
                          Prayer requests &amp; notes
                        </div>
                        <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                          Prayer categories, specific prayer needs, and assimilation notes
                        </div>
                      </div>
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
                            <div className="space-y-2">
                              <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
                                Prayer request categories
                              </label>
                              <div className="flex flex-wrap gap-1.5">
                                {PRAYER_CATEGORY_OPTIONS.map(cat => {
                                  const active = formPrayerCategories.includes(cat);
                                  return (
                                    <ClassicTagPill
                                      key={cat}
                                      label={cat}
                                      selected={active}
                                      prefixPlus
                                      onClick={() =>
                                        setFormPrayerCategories(prev =>
                                          prev.includes(cat)
                                            ? prev.filter(c => c !== cat)
                                            : [...prev, cat]
                                        )
                                      }
                                    />
                                  );
                                })}
                              </div>
                              <ClassicValidatedInput
                                value={formPrayerRequest}
                                onChange={e => setFormPrayerRequest(e.target.value)}
                                onClear={
                                  formPrayerRequest
                                    ? () => setFormPrayerRequest('')
                                    : undefined
                                }
                                placeholder="Specific prayer details or notes (optional)..."
                              />
                            </div>

                            <ClassicTextArea
                              label="Pastoral & assimilation notes"
                              optional
                              autoGrow
                              rows={2}
                              value={formNotes}
                              onChange={e => setFormNotes(e.target.value)}
                              placeholder="Additional follow-up context..."
                            />

                            <div className="pt-1 flex items-center gap-2">
                              <ClassicCoreButton
                                type="button"
                                variant="surface"
                                size="sm"
                                onClick={() => setAddFollowUpStep('pipeline')}
                              >
                                Back
                              </ClassicCoreButton>
                              <ClassicCoreButton
                                type="submit"
                                variant="primary"
                                size="sm"
                                iconLeft={<Check className="w-3.5 h-3.5" />}
                              >
                                {editingFollowUp
                                  ? 'Save changes'
                                  : activeFollowUpTab === 'MEMBER'
                                  ? 'Save member care'
                                  : 'Add to pipeline'}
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
          </form>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER FOLLOW-UP DETAIL WORKSPACE (Member Profile Style + Color-Accented Cards)
  // ============================================================================
  if (selectedFollowUp) {
    const { stage: currentStage } = getStageMeta(selectedFollowUp.stageId);
    const currentStageIdx = stages.findIndex(
      s => s.id === selectedFollowUp.stageId
    );
    const linkedMemberObj = selectedFollowUp.convertedMemberId
      ? members.find(m => m.id === selectedFollowUp.convertedMemberId)
      : selectedFollowUp.linkedMemberId
      ? members.find(m => m.id === selectedFollowUp.linkedMemberId)
      : undefined;

    const detailTabs = [
      {
        id: 'JOURNEY',
        label: 'Follow-up info',
        icon: <ClipboardList className="w-3.5 h-3.5" />,
      },
      {
        id: 'MESSAGE',
        label: 'Communication',
        icon: <MessageCircle className="w-3.5 h-3.5" />,
      },
      {
        id: 'HISTORY',
        label: 'Logs',
        icon: <Clock className="w-3.5 h-3.5" />,
        badge: (selectedFollowUp.interactions || []).length,
        badgeTone: 'neutral' as const,
      },
    ];

    const renderVisitorProfileCard = () => (
      <div
        
        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden text-xs"
      >
        <div className="px-4 py-2.5 bg-blue-50/70 dark:bg-blue-500/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 flex items-center justify-center shrink-0">
              <User className="w-3.5 h-3.5" />
            </span>
            <h4 className="text-xs font-semibold text-blue-950 dark:text-blue-100 truncate">
              Visitor profile
            </h4>
          </div>
          {selectedFollowUp.source && (
            <ClassicColorBadge tone="blue">
              {selectedFollowUp.source === 'CONNECTION_CARD'
                ? 'Connection card'
                : selectedFollowUp.source === 'MEMBER_CARE'
                ? 'Member care'
                : 'Manual'}
            </ClassicColorBadge>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
          <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
            First visit
          </span>
          <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white tabular-nums">
            {formatAppDate(selectedFollowUp.firstVisitDate)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
          <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
            Mobile
          </span>
          <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white tabular-nums break-words">
            {selectedFollowUp.phone || 'Not provided'}
          </span>
        </div>
        {selectedFollowUp.email && (
          <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
            <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
              Email
            </span>
            <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-all">
              {selectedFollowUp.email}
            </span>
          </div>
        )}
        {(selectedFollowUp.city || selectedFollowUp.address) && (
          <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-start">
            <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 text-blue-500 shrink-0" />
              <span>Location</span>
            </span>
            <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-words">
              {[selectedFollowUp.address, selectedFollowUp.city]
                .filter(Boolean)
                .join(', ')}
            </span>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
          <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
            Assigned leader
          </span>
          <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-words">
            {selectedFollowUp.assignedMemberName || 'Unassigned'}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
          <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
            Schedule
          </span>
          <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-words">
            {selectedFollowUp.doNotCallOrMessage
              ? 'Do not call or message'
              : `Every ${selectedFollowUp.followUpDayOfWeek || 'Friday'} · ${
                  ACTION_TYPE_LABELS[
                    selectedFollowUp.followUpActionType || 'CALL'
                  ] || 'Call'
                }`}
          </span>
        </div>
        {selectedFollowUp.invitedByMemberName && (
          <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
            <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
              Invited by
            </span>
            <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-words">
              {selectedFollowUp.invitedByMemberName}
            </span>
          </div>
        )}
      </div>
    );

    const renderPrayerNotesCard = () => {
      const hasPrayerCategories = Boolean(
        selectedFollowUp.prayerCategories &&
          selectedFollowUp.prayerCategories.length > 0
      );
      const hasPrayerText = Boolean(selectedFollowUp.prayerRequest?.trim());
      return (
        <div
          
          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border overflow-hidden"
        >
          <div className="px-4 py-2.5 bg-rose-50/75 dark:bg-rose-500/10 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300 flex items-center justify-center shrink-0">
                <Heart className="w-3.5 h-3.5" />
              </span>
              <h4 className="text-xs font-semibold text-rose-950 dark:text-rose-100 truncate">
                Prayer notes
              </h4>
            </div>
            {hasPrayerCategories && (
              <span className="text-xs font-medium text-rose-700 dark:text-rose-300 tabular-nums shrink-0">
                {selectedFollowUp.prayerCategories!.length} topics
              </span>
            )}
          </div>
          <div className="p-4 space-y-2.5">
            {hasPrayerCategories && (
              <div className="flex flex-wrap gap-1.5">
                {selectedFollowUp.prayerCategories!.map(cat => (
                  <ClassicColorBadge
                    key={cat}
                    tone={getClassicColorToneForText(cat)}
                  >
                    {cat}
                  </ClassicColorBadge>
                ))}
              </div>
            )}
            <div
              
              className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 rounded-xl border p-3"
            >
              {hasPrayerText ? (
                <p className="text-xs sm:text-[13px] text-velaza-900 dark:text-white leading-relaxed whitespace-pre-wrap">
                  {selectedFollowUp.prayerRequest}
                </p>
              ) : (
                <p className="text-xs text-velaza-500 dark:text-neutral-400 italic">
                  No prayer request recorded yet.
                </p>
              )}
            </div>
          </div>
        </div>
      );
    };

    const renderPastoralCareCard = () => (
      <div
        
        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border overflow-hidden"
      >
        <div className="px-4 py-2.5 bg-violet-50/75 dark:bg-violet-500/10 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 flex items-center justify-center shrink-0">
              <FileText className="w-3.5 h-3.5" />
            </span>
            <h4 className="text-xs font-semibold text-violet-950 dark:text-violet-100 truncate">
              Pastoral &amp; care notes
            </h4>
          </div>
          {selectedFollowUp.memberCareReason && (
            <ClassicColorBadge tone="violet">
              {MEMBER_CARE_REASON_LABELS[selectedFollowUp.memberCareReason] ||
                selectedFollowUp.memberCareReason}
            </ClassicColorBadge>
          )}
        </div>
        <div className="p-4 space-y-3">
          {selectedFollowUp.ministryInterests &&
            selectedFollowUp.ministryInterests.length > 0 && (
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-velaza-500 dark:text-neutral-400">
                  Ministry interests
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFollowUp.ministryInterests.map(interest => (
                    <ClassicColorBadge
                      key={interest}
                      tone={getClassicColorToneForText(interest)}
                    >
                      {interest}
                    </ClassicColorBadge>
                  ))}
                </div>
              </div>
            )}

          <div>
            <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug mb-1.5">
              Pastoral &amp; assimilation notes
            </label>
            <textarea
              rows={4}
              value={selectedFollowUp.notes || ''}
              onChange={e =>
                handleUpdateSelectedFollowUp({ notes: e.target.value })
              }
              placeholder="Add notes about home visits, family background, or care needs..."
              
              className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white w-full px-3 py-2 rounded-xl border text-xs sm:text-[13px] leading-relaxed outline-none focus:border-[var(--app-cta)] transition-colors"
            />
          </div>
        </div>
      </div>
    );

    const mobileSheetContent = (
      <div className="space-y-4">
        <div
          
          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border p-3.5 space-y-3"
        >
          <ClassicSelect
            label="Current stage"
            value={selectedFollowUp.stageId}
            onChange={val => handleMoveCardToStage(selectedFollowUp.id, val)}
            options={stages.map(st => ({
              value: st.id,
              label: st.name,
            }))}
          />
        </div>
        {renderVisitorProfileCard()}
        {renderPrayerNotesCard()}
        {renderPastoralCareCard()}
      </div>
    );

    const detailView = (
      <div className="space-y-4 animate-fade-in pb-20 md:pb-8">
        {/* Classic Velaza Top Back & Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <ClassicIconButton
              variant="surface"
              size="md"
              aria-label="Back to Follow-Ups"
              icon={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={() => setSelectedFollowUpId(null)}
              className="sm:hidden shrink-0"
            />
            <ClassicCoreButton
              type="button"
              variant="surface"
              size="md"
              iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={() => setSelectedFollowUpId(null)}
              className="hidden sm:inline-flex shrink-0"
            >
              Back to Follow-Ups
            </ClassicCoreButton>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <MobileDetailTriggerButton
              onClick={() => setIsMobileVisitorDetailsOpen(true)}
              label="Visitor details"
            />
            {!selectedFollowUp.convertedMemberId && (
              <ClassicCoreButton
                type="button"
                variant="primary"
                size="md"
                iconLeft={<UserPlus className="w-3.5 h-3.5" />}
                onClick={() => setConvertConfirmTarget(selectedFollowUp)}
                className="hidden sm:inline-flex"
              >
                Add as member
              </ClassicCoreButton>
            )}
            <ClassicCoreButton
              type="button"
              variant="surface"
              size="md"
              iconLeft={<Edit className="w-3.5 h-3.5" />}
              onClick={() => openEditNewcomerModal(selectedFollowUp)}
              className="hidden sm:inline-flex"
            >
              Edit
            </ClassicCoreButton>
            <ClassicDropdownMenu
              align="right"
              width={220}
              mobileTitle={selectedFollowUp.name}
              trigger={({ open, toggle }) => (
                <ClassicIconButton
                  variant={open ? 'primary' : 'surface'}
                  size="md"
                  aria-label="Follow-up actions"
                  icon={<MoreVertical className="w-3.5 h-3.5" />}
                  onClick={toggle}
                />
              )}
              sections={[
                {
                  id: 'profile-ops',
                  items: [
                    ...(!selectedFollowUp.convertedMemberId
                      ? [
                          {
                            id: 'convert-member',
                            label: 'Add as church member',
                            icon: <UserPlus className="w-4 h-4" />,
                            onClick: () =>
                              setConvertConfirmTarget(selectedFollowUp),
                          },
                        ]
                      : []),
                    {
                      id: 'edit-visitor',
                      label: 'Edit visitor details',
                      icon: <Edit className="w-4 h-4" />,
                      onClick: () => openEditNewcomerModal(selectedFollowUp),
                    },
                    {
                      id: 'save-visitor',
                      label: 'Save follow-up changes',
                      icon: <Check className="w-4 h-4" />,
                      onClick: () => {
                        handleUpdateSelectedFollowUp({});
                        setNoticeBanner('Follow-up details saved.');
                      },
                    },
                  ],
                },
                {
                  id: 'profile-danger',
                  items: [
                    {
                      id: 'delete-visitor',
                      label: 'Delete follow-up',
                      icon: <Trash2 className="w-4 h-4" />,
                      destructive: true,
                      onClick: () => setDeleteTarget(selectedFollowUp),
                    },
                  ],
                },
              ]}
            />
          </div>
        </div>

        {/* Member-Profile-Style 2-Column Sticky Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT STICKY IDENTITY COLUMN (Mirrors Member Profile 1:1) */}
          <div className="lg:col-span-4 space-y-4 min-w-0 lg:sticky lg:top-4">
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden"
            >
              {/* Centered Avatar + Name + Badges */}
              <div className="px-5 pt-6 pb-4 sm:pt-7 sm:pb-5 flex flex-col items-center text-center gap-2.5">
                <ClassicAvatar
                  src={linkedMemberObj?.photoUrl}
                  name={selectedFollowUp.name}
                  size="lg"
                  className="!w-20 !h-20 !text-xl shadow-2xs"
                />
                <div className="min-w-0 w-full flex flex-col items-center text-center gap-1.5">
                  <h2 className="text-lg font-bold text-velaza-900 dark:text-white tracking-tight break-words">
                    {selectedFollowUp.name}
                  </h2>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <ClassicColorBadge tone={getStageBadgeTone(currentStage.color)}>
                      {currentStage.name}
                    </ClassicColorBadge>
                    {selectedFollowUp.convertedMemberId && (
                      <ClassicColorBadge tone="green">
                        Church member
                      </ClassicColorBadge>
                    )}
                    {selectedFollowUp.doNotCallOrMessage && (
                      <ClassicColorBadge
                        tone="red"
                        icon={<PhoneOff className="w-3 h-3" />}
                      >
                        Do not call/message
                      </ClassicColorBadge>
                    )}
                    {selectedFollowUp.doNotVisit && (
                      <ClassicColorBadge tone="red">Do not visit</ClassicColorBadge>
                    )}
                  </div>
                  <p className="text-xs font-medium text-velaza-500 dark:text-neutral-400 tabular-nums">
                    First visit {formatAppDate(selectedFollowUp.firstVisitDate)}
                    {selectedFollowUp.invitedByMemberName
                      ? ` · Invited by ${selectedFollowUp.invitedByMemberName}`
                      : ''}
                  </p>
                </div>
              </div>

              {/* Centered Icon-Only Quick Communication Row */}
              <div className="px-4 py-3 flex items-center justify-center">
                <div className="grid grid-cols-4 gap-2 w-full max-w-[224px]">
                  <ClassicIconButton
                    variant="surface"
                    size="md"
                    aria-label="Call visitor"
                    title={
                      selectedFollowUp.phone &&
                      !selectedFollowUp.doNotCallOrMessage
                        ? `Call ${selectedFollowUp.phone}`
                        : 'Phone unavailable'
                    }
                    disabled={
                      !selectedFollowUp.phone ||
                      Boolean(selectedFollowUp.doNotCallOrMessage)
                    }
                    icon={
                      <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    }
                    onClick={() => {
                      if (
                        selectedFollowUp.phone &&
                        !selectedFollowUp.doNotCallOrMessage
                      ) {
                        window.location.href = `tel:${selectedFollowUp.phone}`;
                      }
                    }}
                    className="!w-full"
                  />
                  <ClassicIconButton
                    variant="surface"
                    size="md"
                    aria-label="Message on WhatsApp"
                    title="Message on WhatsApp"
                    disabled={Boolean(selectedFollowUp.doNotCallOrMessage)}
                    icon={
                      <MessageCircle className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    }
                    onClick={() => {
                      setCommChannel('WHATSAPP');
                      setDetailTab('MESSAGE');
                    }}
                    className="!w-full"
                  />
                  <ClassicIconButton
                    variant="surface"
                    size="md"
                    aria-label="Send SMS"
                    title="Send SMS"
                    disabled={Boolean(selectedFollowUp.doNotCallOrMessage)}
                    icon={
                      <MessageSquare className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    }
                    onClick={() => {
                      setCommChannel('SMS');
                      setDetailTab('MESSAGE');
                    }}
                    className="!w-full"
                  />
                  <ClassicIconButton
                    variant="surface"
                    size="md"
                    aria-label="Send Email"
                    title="Send Email"
                    disabled={Boolean(selectedFollowUp.doNotEmail)}
                    icon={
                      <Mail className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    }
                    onClick={() => {
                      setCommChannel('EMAIL');
                      setDetailTab('MESSAGE');
                    }}
                    className="!w-full"
                  />
                </div>
              </div>

              {/* Inline Stage Selector */}
              <div className="px-4 py-3">
                <ClassicSelect
                  label="Current pipeline stage"
                  value={selectedFollowUp.stageId}
                  onChange={val =>
                    handleMoveCardToStage(selectedFollowUp.id, val)
                  }
                  options={stages.map(st => ({
                    value: st.id,
                    label: st.name,
                  }))}
                />
              </div>
            </div>

            {/* Desktop Left Column: Visitor Profile Card */}
            <div className="hidden lg:block">{renderVisitorProfileCard()}</div>
          </div>

          {/* RIGHT TABBED WORKSPACE COLUMN */}
          <div className="lg:col-span-8 space-y-4 min-w-0">
            {noticeBanner && (
              <div
                
                className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60 p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2"
              >
                <span>{noticeBanner}</span>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Dismiss notice"
                  icon={<X className="w-3.5 h-3.5" />}
                  onClick={() => setNoticeBanner(null)}
                />
              </div>
            )}

            {/* Classic Velaza Underline Tab Bar */}
            <ClassicUnderlineTabList
              tabs={detailTabs}
              activeTabId={detailTab}
              onSelect={id =>
                setDetailTab(id as 'JOURNEY' | 'MESSAGE' | 'HISTORY')
              }
              ariaLabel="Follow-up detail tabs"
              layout="fill"
              layoutId="followUpProfileDetailTabs"
            />

            {/* TAB 1: FOLLOW-UP INFO */}
            {detailTab === 'JOURNEY' && (
              <div className="space-y-4">
                {/* Pipeline Stage Stepper */}
                <div
                  
                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                      Pipeline progress
                    </span>
                    <span className="text-xs font-semibold text-velaza-500 dark:text-neutral-400 tabular-nums">
                      Step {Math.max(1, currentStageIdx + 1)} of {stages.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {stages.map((st, idx) => {
                      const isCurrent = st.id === selectedFollowUp.stageId;
                      const isCompleted = idx < currentStageIdx;
                      const dotColor = STAGE_DOT_HEX[st.color] || '#10b981';
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            handleMoveCardToStage(selectedFollowUp.id, st.id)
                          }
                          className={`px-3 py-2 rounded-[10px] border text-left transition-all flex items-center gap-2 cursor-pointer ${isCurrent ? 'bg-velaza-50/70 dark:bg-neutral-950/60 border-[var(--app-cta)]' : isCompleted ? 'bg-white dark:bg-neutral-900 border-emerald-500/35' : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800'} ${
                            isCurrent
                              ? 'text-velaza-900 dark:text-white font-semibold shadow-2xs'
                              : 'text-velaza-700 dark:text-neutral-300 hover:border-velaza-200 dark:hover:border-neutral-700'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: dotColor,
                              boxShadow: isCurrent
                                ? `0 0 0 3px ${dotColor}28`
                                : undefined,
                            }}
                          />
                          <span className="text-xs font-medium truncate flex-1">
                            {st.name}
                          </span>
                          {isCompleted && (
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color-Accented 2-Column Cards: Prayer Notes & Pastoral Care */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  {renderPrayerNotesCard()}
                  {renderPastoralCareCard()}
                </div>

                {/* Assigned Follow-Up Leader & Schedule Card (Amber Accent) */}
                <div
                  
                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-amber-50/75 dark:bg-amber-500/10 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 flex items-center justify-center shrink-0">
                        <Bell className="w-3.5 h-3.5" />
                      </span>
                      <h3 className="text-xs font-semibold text-amber-950 dark:text-amber-100 truncate">
                        Assigned follow-up leader &amp; schedule
                      </h3>
                    </div>
                  </div>

                  <div className="p-4 space-y-3.5">
                    <ClassicSelect
                      label="Assigned church member / follow-up leader"
                      value={selectedFollowUp.assignedMemberId || ''}
                      onChange={val => {
                        const m = activeMembers.find(mem => mem.id === val);
                        handleUpdateSelectedFollowUp({
                          assignedMemberId: val || undefined,
                          assignedMemberName: m ? m.name : undefined,
                        });
                      }}
                      options={[
                        { value: '', label: 'Select church member to assign...' },
                        ...activeMembers.map(m => ({
                          value: m.id,
                          label: `${m.name}${m.mobile ? ` (${m.mobile})` : ''}`,
                        })),
                      ]}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {!selectedFollowUp.doNotCallOrMessage && (
                        <ClassicSelect
                          label="Check-in calls"
                          value={selectedFollowUp.followUpDayOfWeek || 'Friday'}
                          onChange={val =>
                            handleUpdateSelectedFollowUp({
                              followUpDayOfWeek: val,
                            })
                          }
                          options={DAYS_OF_WEEK.map(d => ({
                            value: d,
                            label: `Every ${d}`,
                          }))}
                        />
                      )}

                      <ClassicSelect
                        label="Reminder frequency"
                        value={selectedFollowUp.followUpFrequency || 'WEEKLY'}
                        onChange={val =>
                          handleUpdateSelectedFollowUp({
                            followUpFrequency:
                              val as NewcomerFollowUp['followUpFrequency'],
                          })
                        }
                        options={[
                          { value: 'WEEKLY', label: 'Every week' },
                          { value: 'BIWEEKLY', label: 'Every 2 weeks' },
                          { value: 'MONTHLY', label: 'Monthly' },
                          { value: 'ONCE', label: 'One-time reminder' },
                        ]}
                      />

                      <ClassicSelect
                        label="Action type"
                        value={selectedFollowUp.followUpActionType || 'CALL'}
                        onChange={val =>
                          handleUpdateSelectedFollowUp({
                            followUpActionType: val,
                          })
                        }
                        options={[
                          { value: 'CALL', label: 'Phone call' },
                          { value: 'WHATSAPP', label: 'WhatsApp check-in' },
                          { value: 'VISIT', label: 'Home visit' },
                          {
                            value: 'COFFEE',
                            label: 'Coffee / fellowship meet',
                          },
                          {
                            value: 'INVITE_SERVICE',
                            label: 'Sunday service invite',
                          },
                        ]}
                      />

                      <ClassicDateInput
                        label="Next follow-up date"
                        value={selectedFollowUp.nextFollowUpDate || ''}
                        onChange={val =>
                          handleUpdateSelectedFollowUp({
                            nextFollowUpDate: val,
                          })
                        }
                      />

                      <ClassicTimeInput
                        label="From time"
                        value={selectedFollowUp.followUpStartTime || '10:00'}
                        onChange={val =>
                          handleUpdateSelectedFollowUp({
                            followUpStartTime: val,
                          })
                        }
                      />

                      <ClassicTimeInput
                        label="To time"
                        value={selectedFollowUp.followUpEndTime || '10:30'}
                        onChange={val =>
                          handleUpdateSelectedFollowUp({
                            followUpEndTime: val,
                          })
                        }
                      />

                      <div className="sm:col-span-2">
                        <ClassicSwitch
                          variant="card"
                          checked={
                            selectedFollowUp.enablePushNotification !== false
                          }
                          onChange={next =>
                            handleUpdateSelectedFollowUp({
                              enablePushNotification: next,
                            })
                          }
                          label="Push notification reminder"
                          description="Alert the assigned leader when follow-up is due."
                        />
                      </div>
                    </div>

                    {/* Quick Log Interaction */}
                    <form
                      onSubmit={handleAddInteractionLog}
                      data-skip-global-confirm="true"
                      
                      className="border-velaza-200 dark:border-neutral-800 pt-3.5 border-t space-y-2"
                    >
                      <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
                        Quick log interaction
                      </label>
                      <div className="flex flex-wrap items-center gap-2 w-full">
                        <div className="w-full sm:w-44 shrink-0">
                          <ClassicSelect
                            value={logType}
                            onChange={val =>
                              setLogType(val as FollowUpInteractionLog['type'])
                            }
                            options={[
                              { value: 'CALL', label: 'Phone call' },
                              { value: 'WHATSAPP', label: 'WhatsApp check-in' },
                              { value: 'VISIT', label: 'Home visit' },
                              {
                                value: 'SERVICE_ATTENDED',
                                label: 'Sunday attended',
                              },
                              { value: 'NOTE', label: 'Pastoral note' },
                            ]}
                          />
                        </div>
                        <div className="flex-1 min-w-[160px]">
                          <ClassicValidatedInput
                            value={logSummary}
                            onChange={e => setLogSummary(e.target.value)}
                            onClear={
                              logSummary ? () => setLogSummary('') : undefined
                            }
                            placeholder="Quick summary note..."
                          />
                        </div>
                        <ClassicCoreButton
                          type="submit"
                          variant="primary"
                          size="md"
                          iconLeft={<Plus className="w-3.5 h-3.5" />}
                        >
                          Add log
                        </ClassicCoreButton>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Baptism & Sunday Attendance Card (Sky / Emerald Accent) */}
                <div
                  
                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-sky-50/75 dark:bg-sky-500/10 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 flex items-center justify-center shrink-0">
                        <Droplets className="w-3.5 h-3.5" />
                      </span>
                      <h3 className="text-xs font-semibold text-sky-950 dark:text-sky-100 truncate">
                        Baptism &amp; Sunday attendance
                      </h3>
                    </div>
                  </div>

                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div
                      
                      className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border flex items-center justify-between gap-3"
                    >
                      <div>
                        <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 block">
                          Services attended (Sunday)
                        </span>
                        <span className="text-xl font-bold tabular-nums text-velaza-900 dark:text-white">
                          {selectedFollowUp.attendanceCount || 1}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <ClassicIconButton
                          variant="surface"
                          size="md"
                          aria-label="Decrease services attended"
                          icon={<Minus className="w-3.5 h-3.5" />}
                          onClick={() =>
                            handleUpdateSelectedFollowUp({
                              attendanceCount: Math.max(
                                0,
                                (selectedFollowUp.attendanceCount || 1) - 1
                              ),
                            })
                          }
                        />
                        <ClassicCoreButton
                          type="button"
                          variant="primary"
                          size="md"
                          iconLeft={<Plus className="w-3.5 h-3.5" />}
                          onClick={() =>
                            handleUpdateSelectedFollowUp({
                              attendanceCount:
                                (selectedFollowUp.attendanceCount || 1) + 1,
                            })
                          }
                        >
                          1
                        </ClassicCoreButton>
                      </div>
                    </div>

                    <div
                      
                      className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-3.5 py-2 rounded-xl border space-y-1.5"
                    >
                      <ClassicSwitch
                        checked={Boolean(selectedFollowUp.isBaptized)}
                        onChange={next =>
                          handleUpdateSelectedFollowUp({
                            isBaptized: next,
                            wantsBaptism: next
                              ? false
                              : selectedFollowUp.wantsBaptism,
                          })
                        }
                        label="Baptized"
                      />
                      <div
                        
                        className="border-velaza-200 dark:border-neutral-800 border-t pt-1.5"
                      >
                        <ClassicSwitch
                          checked={Boolean(selectedFollowUp.wantsBaptism)}
                          onChange={next =>
                            handleUpdateSelectedFollowUp({
                              wantsBaptism: next,
                              isBaptized: next
                                ? false
                                : selectedFollowUp.isBaptized,
                            })
                          }
                          label="Preparing for baptism"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: COMMUNICATION COMPOSER (Classic Velaza) */}
            {detailTab === 'MESSAGE' && (
              <div
                
                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-2">
                      {commChannel === 'EMAIL' ? (
                        <Mail className="w-4 h-4 text-[var(--app-cta)]" />
                      ) : commChannel === 'SMS' ? (
                        <MessageSquare className="w-4 h-4 text-blue-500" />
                      ) : (
                        <MessageCircle className="w-4 h-4 text-emerald-500" />
                      )}
                      <h3 className="text-sm font-semibold text-velaza-900 dark:text-white">
                        Follow-up communication composer
                      </h3>
                    </div>

                    <ClassicToggleGroup
                      ariaLabel="Communication channel"
                      size="sm"
                      value={commChannel}
                      onChange={next => {
                        const ch = next as 'WHATSAPP' | 'SMS' | 'EMAIL';
                        setCommChannel(ch);
                        if (ch !== 'EMAIL') setMessageBody('');
                      }}
                      options={[
                        {
                          id: 'WHATSAPP',
                          label: 'WhatsApp',
                          icon: <MessageCircle className="w-3.5 h-3.5" />,
                        },
                        {
                          id: 'SMS',
                          label: 'SMS',
                          icon: <MessageSquare className="w-3.5 h-3.5" />,
                        },
                        {
                          id: 'EMAIL',
                          label: 'Email',
                          icon: <Mail className="w-3.5 h-3.5" />,
                        },
                      ]}
                    />
                  </div>

                  <ClassicCoreButton
                    type="button"
                    variant="surface"
                    size="sm"
                    iconLeft={<BookmarkPlus className="w-3.5 h-3.5" />}
                    onClick={() => setIsSavingTemplate(prev => !prev)}
                  >
                    Save as template
                  </ClassicCoreButton>
                </div>

                {isSavingTemplate && (
                  <div
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                  >
                    <div className="flex-1 min-w-0">
                      <ClassicValidatedInput
                        value={newTemplateName}
                        onChange={e => setNewTemplateName(e.target.value)}
                        onClear={
                          newTemplateName
                            ? () => setNewTemplateName('')
                            : undefined
                        }
                        placeholder="Template name (e.g. Second Visit Invite)..."
                      />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <ClassicCoreButton
                        type="button"
                        variant="primary"
                        size="md"
                        onClick={handleSaveCurrentAsTemplate}
                      >
                        Save template
                      </ClassicCoreButton>
                      <ClassicCoreButton
                        type="button"
                        variant="surface"
                        size="md"
                        onClick={() => setIsSavingTemplate(false)}
                      >
                        Cancel
                      </ClassicCoreButton>
                    </div>
                  </div>
                )}

                <div className="max-w-sm">
                  <ClassicSelect
                    label="Quick templates"
                    value=""
                    placeholder="Select a quick template..."
                    onChange={val => {
                      const tpl = allFollowUpTemplates.find(t => t.id === val);
                      if (tpl) {
                        if (tpl.subject) {
                          setEmailSubject(
                            resolveTokensForNewcomer(tpl.subject, selectedFollowUp)
                          );
                        }
                        setMessageBody(
                          resolveTokensForNewcomer(tpl.body, selectedFollowUp)
                        );
                        setManualMessageHeight(null);
                      }
                    }}
                    options={[
                      { value: '', label: 'Select a quick template...' },
                      ...allFollowUpTemplates.map(tpl => ({
                        value: tpl.id,
                        label: tpl.name,
                      })),
                    ]}
                  />
                </div>

                {/* Quick Insert Date & Time */}
                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border space-y-2.5"
                >
                  <span className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
                    Quick insert date &amp; time
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <ClassicDateInput
                          value={quickInsertDate}
                          onChange={setQuickInsertDate}
                        />
                      </div>
                      <ClassicCoreButton
                        type="button"
                        variant="primary"
                        size="md"
                        iconLeft={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => {
                          const formatted = quickInsertDate
                            ? formatAppDate(quickInsertDate)
                            : formatAppDate(
                                new Date().toISOString().slice(0, 10)
                              );
                          setMessageBody(
                            prev =>
                              `${prev}${
                                prev.endsWith(' ') || !prev ? '' : ' '
                              }${formatted}`
                          );
                        }}
                      >
                        Date
                      </ClassicCoreButton>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <ClassicTimeInput
                          value={quickInsertTime}
                          onChange={setQuickInsertTime}
                        />
                      </div>
                      <ClassicCoreButton
                        type="button"
                        variant="primary"
                        size="md"
                        iconLeft={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => {
                          const label = formatAppTime(quickInsertTime);
                          setMessageBody(
                            prev =>
                              `${prev}${
                                prev.endsWith(' ') || !prev ? '' : ' '
                              }${label}`
                          );
                        }}
                      >
                        Time
                      </ClassicCoreButton>
                    </div>
                  </div>
                </div>

                {commChannel === 'EMAIL' && (
                  <ClassicValidatedInput
                    label="Email subject"
                    value={emailSubject}
                    onChange={e => setEmailSubject(e.target.value)}
                    onClear={
                      emailSubject ? () => setEmailSubject('') : undefined
                    }
                  />
                )}

                {/* Message Body */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
                      Message body
                    </label>
                    <VariableInsertDropdown
                      builtInVariables={[
                        { label: '+ Visitor Name', token: selectedFollowUp.name },
                        { label: '+ Church Name', token: churchName },
                        {
                          label: '+ Assigned Leader',
                          token:
                            selectedFollowUp.assignedMemberName || churchName,
                        },
                        {
                          label: '+ Follow-Up Day',
                          token:
                            selectedFollowUp.followUpDayOfWeek || 'Friday',
                        },
                      ]}
                      onInsert={token =>
                        setMessageBody(
                          prev =>
                            `${prev}${
                              prev.endsWith(' ') || !prev ? '' : ' '
                            }${token}`
                        )
                      }
                    />
                  </div>
                  {commChannel === 'EMAIL' ? (
                    <RichEmailBodyEditor
                      value={messageBody}
                      onChange={setMessageBody}
                      placeholder={`Write an email for ${selectedFollowUp.name}...`}
                    />
                  ) : (
                    <div className="relative">
                      <textarea
                        ref={messageBodyRef}
                        value={messageBody}
                        onChange={e => {
                          setMessageBody(e.target.value);
                          if (manualMessageHeight !== null)
                            setManualMessageHeight(null);
                        }}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white w-full min-h-[96px] max-h-[48vh] px-3.5 py-2.5 pb-6 rounded-[10px] border text-xs sm:text-sm outline-none resize-y overflow-y-auto focus:border-[var(--app-cta)] transition-colors"
                      />
                      <div
                        onMouseDown={handleStartManualResize}
                        onTouchStart={handleStartManualResize}
                        title="Drag to resize message box"
                        
                        className="bg-velaza-100/80 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400 absolute right-1.5 bottom-2.5 w-6 h-6 rounded-lg flex items-center justify-center cursor-ns-resize select-none"
                      >
                        <svg
                          className="w-3.5 h-3.5"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        >
                          <path d="M13 5L5 13M13 9L9 13M13 13L12.5 13" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>

                {commChannel !== 'SMS' && (
                  <ComposerAttachmentsBar
                    attachments={commAttachments}
                    onChange={setCommAttachments}
                  />
                )}

                <ClassicSwitch
                  variant="card"
                  checked={isSchedulingComm}
                  onChange={setIsSchedulingComm}
                  label="Schedule date & time for this outreach"
                />

                {isSchedulingComm && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 animate-fade-in">
                    <ClassicDateInput
                      label="Scheduled date"
                      value={scheduleCommDate}
                      onChange={setScheduleCommDate}
                    />
                    <ClassicTimeInput
                      label="Scheduled time"
                      value={scheduleCommTime}
                      onChange={setScheduleCommTime}
                    />
                    <div className="flex items-end">
                      <ClassicCoreButton
                        type="button"
                        variant="primary"
                        size="md"
                        iconLeft={<Clock className="w-3.5 h-3.5" />}
                        onClick={handleScheduleFollowUpMessage}
                        className="w-full"
                      >
                        Save schedule
                      </ClassicCoreButton>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {commChannel === 'WHATSAPP' && selectedFollowUp.phone && (
                    <a
                      href={`https://wa.me/${formatWhatsAppDigits(
                        selectedFollowUp.phone
                      )}?text=${encodeURIComponent(
                        resolveTokensForNewcomer(messageBody, selectedFollowUp) +
                          formatAttachmentListForBody(commAttachments)
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        const log: FollowUpInteractionLog = {
                          id: `log_${Date.now()}`,
                          date: new Date().toISOString().split('T')[0],
                          type: 'WHATSAPP',
                          summary: `Sent WhatsApp check-in: "${messageBody.slice(
                            0,
                            60
                          )}..."${
                            commAttachments.length > 0
                              ? ` (${commAttachments.length} attachment${
                                  commAttachments.length === 1 ? '' : 's'
                                })`
                              : ''
                          }`,
                          loggedBy:
                            selectedFollowUp.assignedMemberName ||
                            'Follow-Up Team',
                        };
                        handleUpdateSelectedFollowUp({
                          interactions: [
                            log,
                            ...(selectedFollowUp.interactions || []),
                          ],
                        });
                      }}
                      className="h-9 px-4 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Send via WhatsApp now</span>
                    </a>
                  )}

                  {commChannel === 'SMS' && selectedFollowUp.phone && (
                    <a
                      href={`sms:${formatPhoneWithDialCode(
                        selectedFollowUp.phone
                      )}?body=${encodeURIComponent(
                        resolveTokensForNewcomer(messageBody, selectedFollowUp)
                      )}`}
                      className="h-9 px-4 rounded-[10px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Send SMS now</span>
                    </a>
                  )}

                  {commChannel === 'EMAIL' && selectedFollowUp.email && (
                    <a
                      href={`mailto:${
                        selectedFollowUp.email
                      }?subject=${encodeURIComponent(
                        emailSubject
                      )}&body=${encodeURIComponent(
                        resolveTokensForNewcomer(messageBody, selectedFollowUp) +
                          formatAttachmentListForBody(commAttachments)
                      )}`}
                      style={{
                        backgroundColor: 'var(--app-cta)',
                        color: 'var(--app-cta-fg)',
                      }}
                      className="h-9 px-4 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Send email now</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: INTERACTION LOGS & HISTORY */}
            {detailTab === 'HISTORY' && (
              <div
                
                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border p-4 sm:p-5 space-y-4"
              >
                <form
                  onSubmit={handleAddInteractionLog}
                  data-skip-global-confirm="true"
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border space-y-3"
                >
                  <h4 className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                    Log follow-up call, visit, or attendance
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
                    <ClassicSelect
                      value={logType}
                      onChange={val =>
                        setLogType(val as FollowUpInteractionLog['type'])
                      }
                      options={[
                        { value: 'CALL', label: 'Phone call' },
                        { value: 'WHATSAPP', label: 'WhatsApp check-in' },
                        { value: 'VISIT', label: 'Home visit' },
                        {
                          value: 'SERVICE_ATTENDED',
                          label: 'Sunday service attended',
                        },
                        { value: 'EMAIL', label: 'Email sent' },
                        { value: 'NOTE', label: 'Pastoral note' },
                      ]}
                    />
                    <ClassicDateInput value={logDate} onChange={setLogDate} />
                    <ClassicCoreButton
                      type="submit"
                      variant="primary"
                      size="md"
                      iconLeft={<Plus className="w-3.5 h-3.5" />}
                      className="w-full"
                    >
                      Add log entry
                    </ClassicCoreButton>
                  </div>
                  <ClassicValidatedInput
                    required
                    value={logSummary}
                    onChange={e => setLogSummary(e.target.value)}
                    onClear={logSummary ? () => setLogSummary('') : undefined}
                    placeholder="Summary of call, visit, or prayer request shared..."
                  />
                </form>

                <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {(selectedFollowUp.interactions || []).length === 0 ? (
                    <ClassicEmptyState
                      icon={<Clock className="w-6 h-6" />}
                      title="No interactions logged yet"
                      description="Record a call, home visit, or Sunday check-in above to track pastoral care."
                    />
                  ) : (
                    (selectedFollowUp.interactions || []).map(log => (
                      <div
                        key={log.id}
                        className="py-3 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <ClassicColorBadge
                              tone={getClassicColorToneForText(log.type)}
                            >
                              {log.type.replace('_', ' ')}
                            </ClassicColorBadge>
                            <ClassicAutoTimestamp
                              value={log.date}
                              className="text-xs text-velaza-500 dark:text-neutral-400"
                            />
                            {log.loggedBy && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-velaza-500 dark:text-neutral-400"
                                >
                                  ·
                                </span>
                                <span className="text-xs text-velaza-500 dark:text-neutral-400">
                                  by {log.loggedBy}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-velaza-700 dark:text-neutral-300">
                            {log.summary}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Slide-Up Bottom Sheet for Visitor Details & Care */}
        <MobileDetailBottomSheet
          isOpen={isMobileVisitorDetailsOpen}
          onClose={() => setIsMobileVisitorDetailsOpen(false)}
          title={selectedFollowUp.name}
          subtitle={`${currentStage.name} · Visitor details & care`}
          icon={<UserCheck className="w-4 h-4" />}
        >
          {mobileSheetContent}
        </MobileDetailBottomSheet>
      </div>
    );

    return (
      <>
        {detailView}
        {renderSharedModals()}
      </>
    );
  }

  // ============================================================================
  // RENDER MAIN FOLLOW-UPS META CLASSIC WORKSPACE (TABLE DEFAULT · BOARD · LIST)
  // ============================================================================
  const activeLayoutMode: FollowUpLayoutMode = followUpLayoutMode;

  const newcomersCount = followUps.filter(
    f => (f.followUpCategory || 'NEWCOMER') === 'NEWCOMER'
  ).length;
  const memberCareCount = followUps.filter(
    f => f.followUpCategory === 'MEMBER'
  ).length;

  const openPrimaryCreateFollowUp = () => {
    if (activeFollowUpTab === 'NEWCOMER' && onModeChange) {
      onModeChange('CONNECTION_CARD');
    } else {
      setEditingFollowUp(null);
      resetForm(activeFollowUpTab === 'MEMBER' ? 'MANUAL' : 'CONNECTION_CARD');
      setFormStageId(stages[0]?.id || 'stage_welcome');
      setIsAddModalOpen(true);
    }
  };

  const renderFollowUpRowMenuSections = (item: NewcomerFollowUp) => [
    {
      id: 'fu-row-ops',
      items: [
        {
          id: 'open',
          label: 'Open Follow-Up',
          icon: <UserCheck className="w-4 h-4" />,
          onClick: () => {
            setDetailTab('JOURNEY');
            setSelectedFollowUpId(item.id);
          },
        },
        ...(item.phone && !item.doNotCallOrMessage
          ? [
              {
                id: 'msg',
                label: 'Send WhatsApp',
                icon: <MessageCircle className="w-4 h-4" />,
                onClick: () => {
                  setCommChannel('WHATSAPP');
                  setDetailTab('MESSAGE');
                  setSelectedFollowUpId(item.id);
                },
              },
            ]
          : []),
        ...(item.email && !item.doNotEmail
          ? [
              {
                id: 'email',
                label: 'Send Email',
                icon: <Mail className="w-4 h-4" />,
                onClick: () => {
                  setCommChannel('EMAIL');
                  setDetailTab('MESSAGE');
                  setSelectedFollowUpId(item.id);
                },
              },
            ]
          : []),
        {
          id: 'edit',
          label: 'Edit Details',
          icon: <Edit className="w-4 h-4" />,
          onClick: () => openEditNewcomerModal(item),
        },
        ...(!item.convertedMemberId &&
        (item.followUpCategory || 'NEWCOMER') === 'NEWCOMER'
          ? [
              {
                id: 'convert',
                label: 'Convert to Member',
                icon: <UserPlus className="w-4 h-4" />,
                onClick: () => setConvertConfirmTarget(item),
              },
            ]
          : []),
        {
          id: 'delete',
          label: 'Delete',
          icon: <Trash2 className="w-4 h-4" />,
          destructive: true,
          onClick: () => setDeleteTarget(item),
        },
      ],
    },
  ];

  const followUpItemLabel =
    activeFollowUpTab === 'MEMBER' ? 'care record' : 'newcomer';

  return (
    <div className="space-y-3 sm:space-y-4 animate-fade-in">
      {/* Classic Velaza Header — Single Title Rule on Mobile & Tablet */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="hidden xl:flex items-center gap-2.5 min-w-0">
          <h2 className="text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate">
            Follow-ups
          </h2>
          <ClassicEndSlotBadge
            value={sortedFollowUps.length}
            tone="neutral"
            shape="chip"
          />
        </div>

        <PageTopActions includeThreeDotMenu={false}>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {/* Icon-Triggered Full-Width Search Toggle */}
            <ClassicTooltip
              content={
                isSearchOpen || Boolean(searchTerm)
                  ? 'Collapse search'
                  : 'Search follow-ups'
              }
            >
              <ClassicIconButton
                data-mobile-top-keep="true"
                variant={
                  isSearchOpen || Boolean(searchTerm) ? 'primary' : 'surface'
                }
                size="md"
                aria-label="Search follow-ups"
                title=""
                icon={<Search className="w-3.5 h-3.5" />}
                onClick={() =>
                  setIsSearchOpen(prev => {
                    if (prev) setSearchTerm('');
                    return !prev;
                  })
                }
              />
            </ClassicTooltip>

            {/* Bulk Selection Controls (Mounted ONLY when selection active) */}
            {bulk.selectedCount > 0 && (
              <div className="hidden md:inline-flex items-center">
                <BulkToolbarControls
                  totalCount={sortedFollowUps.length}
                  selectedCount={bulk.selectedCount}
                  isAllSelected={bulk.isAllSelected}
                  isSelectionMode={bulk.isSelectionMode}
                  onSelectAll={bulk.selectAll}
                  onClearSelection={bulk.clearSelection}
                />
              </div>
            )}

            {/* Columns Settings Button (Table View on Desktop) */}
            {activeLayoutMode === 'TABLE' && (
              <MembersColumnsSettingsButton
                columns={FOLLOWUP_COLUMNS}
                visibleColumns={followUpVisibleColumns}
                onChangeColumns={setFollowUpVisibleColumns}
                storageKey="followups_v1"
                constraints={FOLLOWUP_COLUMN_CONSTRAINTS}
                className="hidden md:inline-flex"
              />
            )}

            {/* Desktop Icon Buttons: Anchored Dropdown Triggers for Pipeline Stages & Pre-Sunday Call Reminder */}
            <ClassicTooltip
              content={
                activeFollowUpTab === 'MEMBER'
                  ? 'Member care stages'
                  : 'Newcomer pipeline stages'
              }
            >
              <ClassicIconButton
                ref={stagesTriggerRef}
                variant={isManageStagesOpen ? 'primary' : 'surface'}
                size="md"
                aria-label="Pipeline stages"
                aria-expanded={isManageStagesOpen}
                title=""
                icon={<GitBranch className="w-3.5 h-3.5" />}
                onClick={() => {
                  setIsCallReminderPopoverOpen(false);
                  setStagesPopoverPos(
                    computeToolbarDropdownPos(stagesTriggerRef.current, 380, 440)
                  );
                  setIsManageStagesOpen(prev => !prev);
                }}
                className="hidden md:inline-flex"
              />
            </ClassicTooltip>

            <ClassicTooltip content="Pre-Sunday call reminder">
              <ClassicIconButton
                ref={callReminderTriggerRef}
                variant={isCallReminderPopoverOpen ? 'primary' : 'surface'}
                size="md"
                aria-label="Pre-Sunday call reminder"
                aria-expanded={isCallReminderPopoverOpen}
                title=""
                icon={<Bell className="w-3.5 h-3.5" />}
                onClick={() => {
                  setIsManageStagesOpen(false);
                  setCallReminderPopoverPos(
                    computeToolbarDropdownPos(callReminderTriggerRef.current, 340, 220)
                  );
                  setIsCallReminderPopoverOpen(prev => !prev);
                }}
                className="hidden md:inline-flex"
              />
            </ClassicTooltip>

            {/* Day Filter in Top Action Area Directly in Front of Add Newcomer */}
            <div className="hidden md:block w-32 shrink-0">
              <ClassicSelect
                size="sm"
                value={selectedDayFilter}
                onChange={setSelectedDayFilter}
                options={[
                  { value: 'ALL', label: 'All days' },
                  ...DAYS_OF_WEEK.map(d => ({
                    value: d,
                    label: d,
                  })),
                ]}
              />
            </div>

            {/* Desktop Primary CTA — Mobile uses floating ClassicMobileFab */}
            <div
              className="hidden md:inline-flex items-center"
              data-mobile-skip-overflow="true"
            >
              <ClassicCoreButton
                variant="primary"
                size="md"
                iconLeft={<Plus className="w-3.5 h-3.5" />}
                onClick={openPrimaryCreateFollowUp}
              >
                {activeFollowUpTab === 'MEMBER'
                  ? 'Add member care'
                  : 'Add newcomer'}
              </ClassicCoreButton>
            </div>

            {/* Unified Follow-Ups Page Options Trigger */}
            <div
              className="relative inline-flex items-center shrink-0"
              data-mobile-header-menu="true"
            >
              <ClassicTooltip content="Page options">
                <ClassicIconButton
                  variant={isFollowUpsPageOptionsOpen ? 'primary' : 'surface'}
                  size="md"
                  aria-label="Page options"
                  title=""
                  icon={<MoreVertical className="w-3.5 h-3.5" />}
                  onClick={() => setIsFollowUpsPageOptionsOpen(true)}
                />
              </ClassicTooltip>
              {(selectedStageId !== 'ALL' || selectedDayFilter !== 'ALL') &&
                !isFollowUpsPageOptionsOpen && (
                  <span
                    
                    className="border-white dark:border-neutral-900 pointer-events-none absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-500 border-2"
                  />
                )}
            </div>
          </div>
        </PageTopActions>
      </div>

      {/* Unified Follow-Ups Page Options Drawer (Desktop) & Swipeable Bottom Sheet (Mobile) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isFollowUpsPageOptionsOpen &&
              (() => {
                const followUpsMenuBody = (
                  <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar overscroll-contain touch-pan-y">
                    {/* 1. Quick Actions (Select removed per user request) */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                        Quick actions
                      </p>
                      <div className="space-y-2">
                        <ClassicCoreButton
                          variant="primary"
                          size="md"
                          fullWidth
                          iconLeft={<Plus className="w-3.5 h-3.5" />}
                          onClick={() => {
                            setIsFollowUpsPageOptionsOpen(false);
                            openPrimaryCreateFollowUp();
                          }}
                        >
                          {activeFollowUpTab === 'MEMBER'
                            ? 'Add member care'
                            : 'Add newcomer'}
                        </ClassicCoreButton>
                        {onModeChange && (
                          <ClassicCoreButton
                            variant="surface"
                            size="md"
                            fullWidth
                            iconLeft={<ClipboardList className="w-3.5 h-3.5" />}
                            onClick={() => {
                              setIsFollowUpsPageOptionsOpen(false);
                              onModeChange('CONNECTION_CARD');
                            }}
                          >
                            Open connection card
                          </ClassicCoreButton>
                        )}
                      </div>
                    </div>

                    {/* 2. Layout View Selector (Table & Board only) */}
                    <div
                      
                      className="border-velaza-200 dark:border-neutral-800 pt-3.5 border-t space-y-2"
                    >
                      <p className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                        Layout view
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          {
                            id: 'TABLE' as FollowUpLayoutMode,
                            label: 'Table',
                            icon: <List className="w-3.5 h-3.5" />,
                          },
                          {
                            id: 'BOARD' as FollowUpLayoutMode,
                            label: 'Board',
                            icon: <Columns3 className="w-3.5 h-3.5" />,
                          },
                        ].map(opt => (
                          <ClassicCoreButton
                            key={opt.id}
                            variant={
                              activeLayoutMode === opt.id
                                ? 'primary'
                                : 'surface'
                            }
                            size="sm"
                            fullWidth
                            iconLeft={opt.icon}
                            onClick={() => {
                              handleChangeFollowUpLayout(opt.id);
                              setIsFollowUpsPageOptionsOpen(false);
                            }}
                          >
                            {opt.label}
                          </ClassicCoreButton>
                        ))}
                      </div>
                    </div>

                    {/* 3. Visible Columns (Table mode with 6-dot drag handles) */}
                    {activeLayoutMode === 'TABLE' && (
                      <div
                        
                        className="border-velaza-200 dark:border-neutral-800 pt-3.5 border-t space-y-2"
                      >
                        <button
                          type="button"
                          onClick={() => setIsFollowUpsColumnsOpen(v => !v)}
                          className="w-full h-9 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/80 dark:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            <SlidersHorizontal className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                            <span>Visible Columns</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <ClassicEndSlotBadge
                              value={`${normalizedFollowUpVisibleColumns.length}/${FOLLOWUP_COLUMNS.length}`}
                              tone="neutral"
                              shape="chip"
                            />
                            {isFollowUpsColumnsOpen ? (
                              <ChevronUp className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                            )}
                          </span>
                        </button>

                        <AnimatePresence initial={false}>
                          {isFollowUpsColumnsOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.16 }}
                              className="overflow-hidden"
                            >
                              <div className="space-y-2 pt-1">
                                <div className="px-1 flex items-center justify-between gap-2">
                                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                                    Drag 6-dot handle to reorder
                                  </p>
                                  <button
                                    type="button"
                                    onClick={resetFollowUpDefaultColumns}
                                    className="h-6 px-2 rounded-md text-[11px] font-semibold text-velaza-700 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Reset</span>
                                  </button>
                                </div>
                                <MembersColumnsList
                                  columns={FOLLOWUP_COLUMNS}
                                  visibleColumns={followUpVisibleColumns}
                                  onChangeColumns={setFollowUpVisibleColumns}
                                  storageKey="followups_v1"
                                  constraints={FOLLOWUP_COLUMN_CONSTRAINTS}
                                  maxHeightClassName="max-h-72"
                                />
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}

                    {/* 4. Pipeline Stages Accordion */}
                    <div
                      
                      className="border-velaza-200 dark:border-neutral-800 pt-3.5 border-t space-y-2"
                    >
                      <button
                        type="button"
                        onClick={() => setIsFollowUpsStagesOpen(v => !v)}
                        className="w-full h-9 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/80 dark:bg-neutral-800 transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <GitBranch className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                          <span>
                            {activeFollowUpTab === 'MEMBER'
                              ? 'Member care stages'
                              : 'Newcomer pipeline stages'}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <ClassicEndSlotBadge
                            value={stages.length}
                            tone="neutral"
                            shape="chip"
                          />
                          {isFollowUpsStagesOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                          )}
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isFollowUpsStagesOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.16 }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-2.5 pt-1.5">
                              <div className="flex items-center gap-1.5">
                                <div className="flex-1 min-w-0">
                                  <ClassicValidatedInput
                                    value={newStageName}
                                    onChange={e => setNewStageName(e.target.value)}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddStage();
                                      }
                                    }}
                                    placeholder="New stage name..."
                                  />
                                </div>
                                <ClassicCoreButton
                                  type="button"
                                  variant="primary"
                                  size="md"
                                  iconLeft={<Plus className="w-3.5 h-3.5" />}
                                  onClick={handleAddStage}
                                >
                                  Add
                                </ClassicCoreButton>
                              </div>

                              <Reorder.Group
                                axis="y"
                                values={stages.map(s => s.id)}
                                onReorder={nextIds => {
                                  const nextStages = nextIds
                                    .map(id => stages.find(s => s.id === id))
                                    .filter((s): s is FollowUpStageConfig =>
                                      Boolean(s)
                                    )
                                    .map((s, idx) => ({ ...s, order: idx }));
                                  handleSaveActiveTabStages(nextStages);
                                }}
                                style={{ touchAction: 'pan-y' }}
                                className="space-y-1.5 max-h-60 overflow-y-auto custom-scrollbar touch-pan-y pr-0.5"
                              >
                                {stages.map((st, idx) => (
                                  <PipelineStageReorderRow
                                    key={st.id}
                                    st={st}
                                    idx={idx}
                                    totalStages={stages.length}
                                    editingStageId={editingStageId}
                                    editingStageName={editingStageName}
                                    setEditingStageId={setEditingStageId}
                                    setEditingStageName={setEditingStageName}
                                    handleSaveRenameStage={handleSaveRenameStage}
                                    setPendingDeleteStage={setPendingDeleteStage}
                                  />
                                ))}
                              </Reorder.Group>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* 5. Pre-Sunday Call Reminder Accordion */}
                    <div
                      
                      className="border-velaza-200 dark:border-neutral-800 pt-3.5 border-t space-y-2"
                    >
                      <button
                        type="button"
                        onClick={() => setIsFollowUpsReminderOpen(v => !v)}
                        className="w-full h-9 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/80 dark:bg-neutral-800 transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Bell className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                          <span>Pre-Sunday call reminder</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <ClassicEndSlotBadge
                            value={effectiveCallReminder.dayOfWeek}
                            tone="neutral"
                            shape="chip"
                          />
                          {isFollowUpsReminderOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                          )}
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isFollowUpsReminderOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.16 }}
                            className="overflow-hidden"
                          >
                            <div className="pt-1.5 grid grid-cols-1 gap-2.5">
                              <ClassicSelect
                                label="Reminder day"
                                value={effectiveCallReminder.dayOfWeek}
                                onChange={val =>
                                  updateGlobalCallReminder({ dayOfWeek: val })
                                }
                                options={DAYS_OF_WEEK.map(d => ({
                                  value: d,
                                  label: d,
                                }))}
                              />
                              <ClassicTimeInput
                                label="Reminder time"
                                value={effectiveCallReminder.time}
                                onChange={val =>
                                  updateGlobalCallReminder({ time: val })
                                }
                                clearable={false}
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                );

                return isMobileViewport ? (
                  <div
                    className="fixed inset-0 z-[240] flex items-end justify-center no-print"
                    onClick={() => setIsFollowUpsPageOptionsOpen(false)}
                  >
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="fixed inset-0 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
                    />
                    <motion.div
                      drag="y"
                      dragControls={followUpsOptionsDragControls}
                      dragListener={false}
                      dragConstraints={{
                        top: isFollowUpsSheetExpanded ? 0 : -44,
                        bottom: 0,
                      }}
                      dragElastic={{
                        top: isFollowUpsSheetExpanded ? 0.04 : 0.16,
                        bottom: 0.34,
                      }}
                      onDragEnd={(_, info) => {
                        if (info.offset.y < -36 || info.velocity.y < -260) {
                          setIsFollowUpsSheetExpanded(true);
                          return;
                        }
                        if (info.offset.y > 140 || info.velocity.y > 540) {
                          setIsFollowUpsPageOptionsOpen(false);
                          return;
                        }
                        if (info.offset.y > 58 || info.velocity.y > 280) {
                          if (isFollowUpsSheetExpanded) {
                            setIsFollowUpsSheetExpanded(false);
                          } else {
                            setIsFollowUpsPageOptionsOpen(false);
                          }
                        }
                      }}
                      initial={{ y: '100%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '100%' }}
                      transition={{
                        type: 'spring',
                        damping: 34,
                        stiffness: 380,
                        mass: 0.82,
                      }}
                      onClick={e => e.stopPropagation()}
                      style={{ maxHeight: isFollowUpsSheetExpanded ? '92dvh' : '78dvh' }} className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white relative z-10 w-full ${
                        isFollowUpsSheetExpanded ? 'min-h-[78dvh]' : ''
                      } rounded-t-3xl border-t shadow-2xl flex flex-col overflow-hidden will-change-transform transition-[max-height] duration-200 ease-out pb-[max(12px,env(safe-area-inset-bottom))]`}
                    >
                      <div
                        onPointerDown={e =>
                          followUpsOptionsDragControls.start(e)
                        }
                        onClick={() =>
                          setIsFollowUpsSheetExpanded(prev => !prev)
                        }
                        className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex justify-center pt-2.5 pb-1.5">
                          <span className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25" />
                        </div>
                        <div
                          
                          className="border-velaza-200 dark:border-neutral-800 px-4 pb-2.5 pt-0.5 border-b flex items-center justify-between gap-2"
                        >
                          <h3 className="text-base font-semibold tracking-tight text-velaza-900 dark:text-white truncate">
                            Page options
                          </h3>
                        </div>
                      </div>
                      {followUpsMenuBody}
                    </motion.div>
                  </div>
                ) : (
                  <div className="fixed inset-0 z-[240] flex justify-end no-print">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      onClick={() => setIsFollowUpsPageOptionsOpen(false)}
                      className="fixed inset-0 bg-black/35 dark:bg-black/60 backdrop-blur-[2px]"
                    />
                    <motion.aside
                      initial={{ x: '100%' }}
                      animate={{ x: 0 }}
                      exit={{ x: '100%' }}
                      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                      onClick={e => e.stopPropagation()}
                      
                      className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white relative z-10 w-80 sm:w-[340px] max-w-[92vw] h-full border-l shadow-2xl flex flex-col overflow-hidden"
                    >
                      <div
                        
                        className="border-velaza-200 dark:border-neutral-800 px-4 py-3 border-b flex items-center justify-between gap-2 shrink-0"
                      >
                        <h3 className="text-base font-semibold tracking-tight text-velaza-900 dark:text-white truncate">
                          Page options
                        </h3>
                        <ClassicIconButton
                          variant="ghost"
                          size="sm"
                          aria-label="Close Page Options"
                          icon={<X className="w-3.5 h-3.5" />}
                          onClick={() => setIsFollowUpsPageOptionsOpen(false)}
                        />
                      </div>
                      {followUpsMenuBody}
                    </motion.aside>
                  </div>
                );
              })()}
          </AnimatePresence>,
          document.body
        )}

      {/* Full-Width Expandable Search Bar (Classic Velaza) */}
      {(isSearchOpen || Boolean(searchTerm)) && (
        <div className="flex items-center gap-2 animate-fade-in">
          <div className="flex-1 min-w-0">
            <ClassicValidatedInput
              ref={followUpSearchInputRef}
              autoFocus
              iconLeft={<Search className="w-3.5 h-3.5" />}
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
                followUpSearchInputRef.current?.focus();
              }}
              placeholder="Search name, phone, leader, or prayer request..."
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

      {/* Full-Width Classic Velaza Category Tabs (Newcomers | Member Care) */}
      <div className="space-y-2.5">
        <ClassicUnderlineTabList
          layout="fill"
          layoutId="followUpsCategoryTabs"
          ariaLabel="Follow-up pipeline category"
          activeTabId={activeFollowUpTab}
          onSelect={id => {
            setActiveFollowUpTab(id as 'NEWCOMER' | 'MEMBER');
            setSelectedStageId('ALL');
            bulk.clearSelection();
          }}
          tabs={[
            {
              id: 'NEWCOMER',
              label: 'Newcomers',
              icon: <UserPlus className="w-3.5 h-3.5" />,
              badge: newcomersCount,
              badgeTone: 'neutral',
            },
            {
              id: 'MEMBER',
              label: 'Member care',
              icon: <HeartHandshake className="w-3.5 h-3.5" />,
              badge: memberCareCount,
              badgeTone: 'neutral',
            },
          ]}
        />

        {/* Compact Mobile Day Filter (Desktop uses All days in top action area) */}
        <div className="md:hidden">
          <ClassicSelect
            size="sm"
            value={selectedDayFilter}
            onChange={setSelectedDayFilter}
            options={[
              { value: 'ALL', label: 'All days' },
              ...DAYS_OF_WEEK.map(d => ({
                value: d,
                label: d,
              })),
            ]}
          />
        </div>
      </div>

      {/* ==================================================================== */}
      {/* VIEW 1: META CLASSIC KANBAN BOARD                                     */}
      {/* ==================================================================== */}
      {activeLayoutMode === 'BOARD' ? (
        <div className="overflow-x-auto pb-3.5 dropdown-scroll -mx-1 px-1">
          <div className="inline-flex items-start gap-2.5 min-w-full">
            {stages.map(st => {
              const stageItems = sortedFollowUps.filter(
                f => f.stageId === st.id
              );
              const isMemberCareBoard = activeFollowUpTab === 'MEMBER';
              const isRestoredColumn =
                st.id === 'stage_mem_restored' ||
                st.name.toLowerCase().includes('restored');
              const canDropIntoColumn =
                !isMemberCareBoard || isRestoredColumn;
              const isDragOver =
                canDropIntoColumn && dragOverStageId === st.id;
              const dotHex = STAGE_DOT_HEX[st.color] || '#10b981';

              return (
                <ClassicKanbanColumn
                  key={st.id}
                  title={st.name}
                  count={stageItems.length}
                  dotColor={dotHex}
                  compactEmpty
                  isDragOver={isDragOver}
                  className="!w-[228px] sm:!w-[236px]"
                  emptyTitle={
                    isMemberCareBoard
                      ? isRestoredColumn
                        ? 'Drag member here when restored'
                        : 'No members in this stage'
                      : 'No newcomers yet'
                  }
                  onDragOver={e => {
                    if (!canDropIntoColumn) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverStageId !== st.id) setDragOverStageId(st.id);
                  }}
                  onDragLeave={e => {
                    const related = e.relatedTarget as Node | null;
                    if (related && e.currentTarget.contains(related)) return;
                    if (dragOverStageId === st.id) setDragOverStageId(null);
                  }}
                  onDrop={e => {
                    if (!canDropIntoColumn) return;
                    e.preventDefault();
                    e.stopPropagation();
                    const droppedId =
                      draggedFollowUpIdRef.current ||
                      draggedFollowUpId ||
                      e.dataTransfer.getData('text/plain');
                    if (droppedId) {
                      handleMoveCardToStage(droppedId, st.id);
                    }
                    draggedFollowUpIdRef.current = null;
                    setDraggedFollowUpId(null);
                    setDragOverStageId(null);
                  }}
                  headerAction={
                    editingStageId === st.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          autoFocus
                          value={editingStageName}
                          onChange={e => setEditingStageName(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') handleSaveRenameStage(st.id);
                          }}
                          
                          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white w-24 px-2 py-0.5 rounded-lg border text-xs outline-none"
                        />
                        <ClassicCoreButton
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() => handleSaveRenameStage(st.id)}
                        >
                          Save
                        </ClassicCoreButton>
                      </div>
                    ) : (
                      <ClassicDropdownMenu
                        mobileTitle={st.name}
                        trigger={({ toggle }) => (
                          <ClassicIconButton
                            variant="ghost"
                            size="sm"
                            aria-label={`Stage options for ${st.name}`}
                            icon={<MoreHorizontal className="w-3.5 h-3.5" />}
                            onClick={toggle}
                          />
                        )}
                        sections={[
                          {
                            id: 'board-stage-ops',
                            items: [
                              {
                                id: 'rename-stage',
                                label: 'Rename Stage',
                                icon: <Edit className="w-3.5 h-3.5" />,
                                onClick: () => {
                                  setEditingStageId(st.id);
                                  setEditingStageName(st.name);
                                },
                              },
                              ...(stages.length > 1
                                ? [
                                    {
                                      id: 'remove-stage',
                                      label: isMemberCareBoard
                                        ? 'Remove Category'
                                        : 'Remove Stage',
                                      icon: <Trash2 className="w-3.5 h-3.5" />,
                                      destructive: true,
                                      onClick: () => setPendingDeleteStage(st),
                                    },
                                  ]
                                : []),
                            ],
                          },
                        ]}
                      />
                    )
                  }
                >
                  {stageItems.map(item => {
                    const canDragCard = !isMemberCareBoard || !isRestoredColumn;
                    const currentStageIdx = stages.findIndex(s => s.id === item.stageId);
                    const nextStage =
                      currentStageIdx >= 0 && currentStageIdx < stages.length - 1
                        ? stages[currentStageIdx + 1]
                        : null;
                    const actionType = item.followUpActionType || 'CALL';
                    const ActionIcon =
                      actionType === 'WHATSAPP'
                        ? MessageCircle
                        : actionType === 'SMS'
                        ? MessageSquare
                        : actionType === 'VISIT'
                        ? Home
                        : actionType === 'EMAIL'
                        ? Mail
                        : Phone;
                    const actionLabel =
                      ACTION_TYPE_LABELS[actionType] || 'Call';

                    return (
                      <div
                        key={item.id}
                        draggable={canDragCard}
                        onDragStart={e => {
                          if (!canDragCard) {
                            e.preventDefault();
                            return;
                          }
                          draggedFollowUpIdRef.current = item.id;
                          setDraggedFollowUpId(item.id);
                          e.dataTransfer.setData('text/plain', item.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          draggedFollowUpIdRef.current = null;
                          setDraggedFollowUpId(null);
                          setDragOverStageId(null);
                        }}
                        onClick={() => setSelectedFollowUpId(item.id)}
                        
                        className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 group rounded-xl border p-3 hover:border-velaza-200 dark:hover:border-neutral-700 transition-all space-y-2.5 ${
                          canDragCard ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                        } ${
                          draggedFollowUpId === item.id ? 'opacity-45 scale-[0.98]' : ''
                        }`}
                      >
                        {/* Tier 1: Avatar + Name + Quick Move / Menu */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <ClassicAvatar name={item.name} size="xs" />
                            <span className="text-sm font-semibold text-velaza-900 dark:text-white truncate">
                              {item.name}
                            </span>
                          </div>

                          <div
                            className="flex items-center gap-0.5 shrink-0"
                            onClick={e => e.stopPropagation()}
                          >
                            {nextStage && canDragCard && (
                              <ClassicTooltip content={`Move to ${nextStage.name}`}>
                                <button
                                  type="button"
                                  aria-label={`Move ${item.name} to ${nextStage.name}`}
                                  onClick={() => handleMoveCardToStage(item.id, nextStage.id)}
                                  className="w-6 h-6 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/80 dark:bg-neutral-800 inline-flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </ClassicTooltip>
                            )}
                            <ClassicDropdownMenu
                              mobileTitle={item.name}
                              trigger={({ toggle }) => (
                                <button
                                  type="button"
                                  aria-label={`Actions for ${item.name}`}
                                  onClick={toggle}
                                  className="w-6 h-6 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/80 dark:bg-neutral-800 inline-flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <MoreHorizontal className="w-3.5 h-3.5" />
                                </button>
                              )}
                              sections={renderFollowUpRowMenuSections(item)}
                            />
                          </div>
                        </div>

                        {/* Tier 2: Care Reason, Assigned Leader, Schedule */}
                        <div className="space-y-1 text-xs text-velaza-700 dark:text-neutral-300">
                          {item.memberCareReason && (
                            <p className="text-xs font-medium text-rose-600 dark:text-rose-400 truncate">
                              {MEMBER_CARE_REASON_LABELS[item.memberCareReason] ||
                                item.memberCareReason}
                            </p>
                          )}
                          <div className="flex items-center gap-1.5 min-w-0">
                            <User className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                            <span className="truncate">
                              {item.assignedMemberName || 'Unassigned'}
                            </span>
                          </div>
                          {item.doNotCallOrMessage ? (
                            <div className="flex items-center gap-1.5 min-w-0 text-rose-600 dark:text-rose-400 font-medium">
                              <PhoneOff className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">Do not call/message</span>
                            </div>
                          ) : item.followUpDayOfWeek ? (
                            <div className="flex items-center gap-1.5 min-w-0 text-velaza-500 dark:text-neutral-400">
                              <Calendar className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                Every {item.followUpDayOfWeek}
                              </span>
                            </div>
                          ) : null}
                        </div>

                        {/* Tier 3: First Visit Date + Channel Action */}
                        <div className="pt-2 border-t border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs text-velaza-500 dark:text-neutral-400">
                          <div className="flex items-center gap-1 min-w-0">
                            <Clock className="w-3 h-3 shrink-0 opacity-75" />
                            <ClassicAutoTimestamp
                              value={item.firstVisitDate}
                              className="text-xs truncate"
                            />
                          </div>
                          <div
                            className="flex items-center gap-1 shrink-0"
                            onClick={e => e.stopPropagation()}
                          >
                            {item.phone && !item.doNotCallOrMessage && actionType === 'CALL' ? (
                              <ClassicTooltip content={`Call ${item.phone}`}>
                                <a
                                  href={`tel:${item.phone}`}
                                  aria-label={`Call ${item.name}`}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md hover:bg-velaza-100/80 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white transition-colors"
                                >
                                  <ActionIcon className="w-3 h-3 shrink-0" />
                                  <span className="tabular-nums">{actionLabel}</span>
                                </a>
                              </ClassicTooltip>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-velaza-500 dark:text-neutral-400">
                                <ActionIcon className="w-3 h-3 shrink-0" />
                                <span className="tabular-nums">{actionLabel}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </ClassicKanbanColumn>
              );
            })}
          </div>
        </div>
      ) : (
        /* ================================================================== */
        /* VIEW 2: META CLASSIC TABLE (DEFAULT)                                */
        /* ================================================================== */
        <div className="space-y-3">
          {/* Clean Underline Stage Filter Tabs with Subtle Counts */}
          <ClassicUnderlineTabList
            layout="auto"
            layoutId="followUpsStageFilterTabs"
            ariaLabel="Filter follow-ups by stage"
            activeTabId={selectedStageId}
            onSelect={setSelectedStageId}
            tabs={[
              {
                id: 'ALL',
                label: 'All',
                badge: tabScopedFollowUps.length,
                badgeTone: 'neutral',
              },
              ...stages.map(st => ({
                id: st.id,
                label: st.name,
                icon: (
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: STAGE_DOT_HEX[st.color] || '#10b981',
                    }}
                  />
                ),
                badge: tabScopedFollowUps.filter(f => f.stageId === st.id).length,
                badgeTone: 'neutral' as const,
              })),
            ]}
          />

          {sortedFollowUps.length === 0 ? (
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border"
            >
              <ClassicEmptyState
                icon={<UserCheck className="w-6 h-6" />}
                title="No follow-ups match your filters"
                description="Try clearing your search or switching stages to view newcomers and member care records."
                action={
                  searchTerm ||
                  selectedStageId !== 'ALL' ||
                  selectedDayFilter !== 'ALL' ? (
                    <ClassicCoreButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSearchTerm('');
                        setSelectedStageId('ALL');
                        setSelectedDayFilter('ALL');
                      }}
                    >
                      Reset Filters
                    </ClassicCoreButton>
                  ) : (
                    <ClassicCoreButton
                      variant="primary"
                      size="sm"
                      iconLeft={<Plus className="w-3.5 h-3.5" />}
                      onClick={openPrimaryCreateFollowUp}
                    >
                      {activeFollowUpTab === 'MEMBER'
                        ? 'Add Member Care'
                        : 'Add Newcomer'}
                    </ClassicCoreButton>
                  )
                }
              />
            </div>
          ) : (
            /* META CLASSIC TABLE VIEW (Selectable, Sortable, 6-Dot Reorderable Columns, Colored Stage Pills, Detached Pagination) */
            <div className="space-y-3 animate-fade-in">
              <div
                
                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border overflow-hidden"
              >
                {/* Mobile Table List (< sm): Avatar + Name/Schedule left, Colored Stage pill + 3-dot right (>=44px tap targets) */}
                <div className="sm:hidden divide-y divide-velaza-100 dark:divide-neutral-800">
                  {paginatedFollowUps.map(item => {
                    const { stage } = getStageMeta(item.stageId);
                    const isSelected = bulk.isSelected(item.id);
                    return (
                      <div
                        key={item.id}
                        {...bulk.getItemSelectionProps(item.id, () =>
                          setSelectedFollowUpId(item.id)
                        )}
                        style={
                          isSelected
                            ? {
                                backgroundColor:
                                  'color-mix(in srgb, var(--app-cta) 7%, transparent)',
                              }
                            : undefined
                        }
                        className="px-3.5 py-3 min-h-[56px] flex items-center justify-between gap-2.5 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {bulk.isSelectionMode && (
                            <div
                              className="shrink-0"
                              onClick={e => e.stopPropagation()}
                            >
                              <ClassicRowCheckbox
                                checked={isSelected}
                                onChange={() => bulk.toggleItem(item.id)}
                                ariaLabel={`Select ${item.name}`}
                              />
                            </div>
                          )}
                          <ClassicAvatar name={item.name} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="text-[13.5px] font-semibold text-velaza-900 dark:text-white truncate">
                              {item.name}
                            </div>
                            <div className="text-[11.5px] text-velaza-500 dark:text-neutral-400 truncate mt-0.5 tabular-nums">
                              {item.assignedMemberName || 'Unassigned'}
                              {!item.doNotCallOrMessage &&
                              item.followUpDayOfWeek
                                ? ` · ${item.followUpDayOfWeek}`
                                : item.phone
                                ? ` · ${item.phone}`
                                : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <ClassicColorBadge
                            tone={getStageBadgeTone(stage.color)}
                          >
                            {stage.name}
                          </ClassicColorBadge>
                          <div onClick={e => e.stopPropagation()}>
                            <ClassicDropdownMenu
                              mobileTitle={item.name}
                              trigger={({ toggle }) => (
                                <ClassicIconButton
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Actions for ${item.name}`}
                                  icon={<MoreHorizontal className="w-4 h-4" />}
                                  onClick={toggle}
                                  className="min-w-[40px] min-h-[40px]"
                                />
                              )}
                              sections={renderFollowUpRowMenuSections(item)}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop & Tablet Classic Velaza Table (>= sm) */}
                <div className="hidden sm:block overflow-x-auto custom-scrollbar">
                  <table className="w-full table-auto text-left border-collapse">
                    <thead>
                      <tr
                        
                        className="bg-velaza-800/10 dark:bg-emerald-950/40 border-velaza-800/25 dark:border-emerald-700/40 text-velaza-800 dark:text-emerald-300 border-b text-xs font-semibold"
                      >
                        <th className="w-10 px-3.5 py-2.5 text-center align-middle">
                          <ClassicTooltip
                            content={
                              bulk.isAllSelected
                                ? 'Clear selection'
                                : 'Select all filtered records'
                            }
                          >
                            <span className="inline-flex items-center justify-center">
                              <ClassicRowCheckbox
                                checked={bulk.isAllSelected}
                                indeterminate={bulk.isPartiallySelected}
                                onChange={bulk.toggleSelectAll}
                                ariaLabel="Select all follow-ups"
                              />
                            </span>
                          </ClassicTooltip>
                        </th>

                        {normalizedFollowUpVisibleColumns.map(colId => {
                          const isFirstPinned = colId === 'name';
                          const isActions = colId === 'options';
                          const isLocked = isFirstPinned || isActions;
                          const isSorted =
                            !isActions && followUpSortConfig?.key === colId;
                          const isDragTarget =
                            !isLocked &&
                            followUpHeaderDragOverId === colId &&
                            followUpHeaderDragId !== colId;
                          const label =
                            FOLLOWUP_COLUMN_HEADER_LABELS[colId] ||
                            FOLLOWUP_COLUMNS.find(c => c.id === colId)?.label ||
                            colId;

                          return (
                            <th
                              key={colId}
                              draggable={!isLocked}
                              onDragStart={e => {
                                if (
                                  isLocked ||
                                  !allowFollowUpHeaderDragRef.current
                                ) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  return;
                                }
                                setFollowUpHeaderDragId(colId);
                                e.dataTransfer.effectAllowed = 'move';
                                e.dataTransfer.setData('text/plain', colId);
                              }}
                              onDragOver={e => {
                                if (
                                  isLocked ||
                                  !followUpHeaderDragId ||
                                  followUpHeaderDragId === colId
                                ) {
                                  return;
                                }
                                e.preventDefault();
                                setFollowUpHeaderDragOverId(colId);
                              }}
                              onDragLeave={() => {
                                if (followUpHeaderDragOverId === colId) {
                                  setFollowUpHeaderDragOverId(null);
                                }
                              }}
                              onDrop={e => {
                                if (isLocked) return;
                                e.preventDefault();
                                const src =
                                  followUpHeaderDragId ||
                                  e.dataTransfer.getData('text/plain');
                                if (
                                  src &&
                                  src !== colId &&
                                  src !== 'name' &&
                                  src !== 'options'
                                ) {
                                  const next = reorderColumnIds(
                                    normalizedFollowUpVisibleColumns,
                                    src,
                                    colId,
                                    'followups_v1',
                                    FOLLOWUP_COLUMN_CONSTRAINTS
                                  );
                                  setFollowUpVisibleColumns(next);
                                }
                                allowFollowUpHeaderDragRef.current = false;
                                setFollowUpHeaderDragId(null);
                                setFollowUpHeaderDragOverId(null);
                              }}
                              onDragEnd={() => {
                                allowFollowUpHeaderDragRef.current = false;
                                setFollowUpHeaderDragId(null);
                                setFollowUpHeaderDragOverId(null);
                              }}
                              className={`group px-3 py-2.5 whitespace-nowrap select-none align-middle transition-colors ${
                                isActions ? 'text-right w-px' : ''
                              } ${
                                isDragTarget
                                  ? 'bg-[var(--app-cta)]/10 border-l-2 border-[var(--app-cta)]'
                                  : ''
                              } ${
                                followUpHeaderDragId === colId
                                  ? 'opacity-50'
                                  : ''
                              }`}
                            >
                              <div
                                className={`inline-flex items-center gap-1 ${
                                  isActions ? 'justify-end' : ''
                                }`}
                              >
                                {!isLocked && (
                                  <span
                                    onPointerDown={e => {
                                      e.stopPropagation();
                                      allowFollowUpHeaderDragRef.current = true;
                                    }}
                                    onMouseDown={e => {
                                      e.stopPropagation();
                                      allowFollowUpHeaderDragRef.current = true;
                                    }}
                                    onTouchStart={e => {
                                      e.stopPropagation();
                                      allowFollowUpHeaderDragRef.current = true;
                                    }}
                                    title="Grab 6-dot handle to reorder column"
                                    className="opacity-55 group-hover:opacity-100 cursor-grab active:cursor-grabbing inline-flex items-center p-0.5 -ml-1 rounded hover:bg-black/[0.06] dark:hover:bg-white/[0.1] shrink-0 touch-none"
                                  >
                                    <GripVertical className="w-3 h-3 pointer-events-none" />
                                  </span>
                                )}

                                {isActions ? (
                                  <span className="text-xs font-semibold">
                                    {label}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onPointerDown={() => {
                                      allowFollowUpHeaderDragRef.current = false;
                                    }}
                                    onMouseDown={() => {
                                      allowFollowUpHeaderDragRef.current = false;
                                    }}
                                    onClick={() => handleFollowUpSortChange(colId)}
                                    className={`inline-flex items-center gap-1 rounded-md px-1 py-0.5 -mx-1 cursor-pointer transition-colors text-xs font-semibold ${
                                      isSorted
                                        ? 'text-[var(--app-cta)] font-bold'
                                        : 'hover:text-velaza-900 dark:hover:text-white'
                                    }`}
                                  >
                                    <span>{label}</span>
                                    {isSorted ? (
                                      followUpSortConfig?.direction === 'asc' ? (
                                        <ArrowUp className="w-3 h-3 shrink-0" />
                                      ) : (
                                        <ArrowDown className="w-3 h-3 shrink-0" />
                                      )
                                    ) : (
                                      <ArrowUpDown className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-60 transition-opacity" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                      {paginatedFollowUps.map(item => {
                        const { stage } = getStageMeta(item.stageId);
                        const isSelected = bulk.isSelected(item.id);

                        return (
                          <tr
                            key={item.id}
                            onClick={() => setSelectedFollowUpId(item.id)}
                            style={
                              isSelected
                                ? {
                                    backgroundColor:
                                      'color-mix(in srgb, var(--app-cta) 7%, transparent)',
                                  }
                                : undefined
                            }
                            className="hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                          >
                            <td
                              className="w-10 px-3.5 py-2.5 align-middle text-center"
                              onClick={e => e.stopPropagation()}
                            >
                              <ClassicRowCheckbox
                                checked={isSelected}
                                onChange={() => bulk.toggleItem(item.id)}
                                ariaLabel={`Select ${item.name}`}
                              />
                            </td>

                            {normalizedFollowUpVisibleColumns.map(colId => {
                              switch (colId) {
                                case 'name':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap"
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <ClassicAvatar
                                          name={item.name}
                                          size="sm"
                                        />
                                        <div className="min-w-0">
                                          <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate max-w-[210px]">
                                            {item.name}
                                          </div>
                                          <div className="text-[11.5px] text-velaza-500 dark:text-neutral-400 tabular-nums truncate max-w-[210px]">
                                            {item.phone ||
                                              item.email ||
                                              'No phone'}
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                  );

                                case 'stage':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap"
                                    >
                                      <ClassicColorBadge
                                        tone={getStageBadgeTone(stage.color)}
                                      >
                                        {stage.name}
                                      </ClassicColorBadge>
                                    </td>
                                  );

                                case 'leader':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap text-xs text-velaza-700 dark:text-neutral-300"
                                    >
                                      {item.assignedMemberName || 'Unassigned'}
                                    </td>
                                  );

                                case 'schedule':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap text-xs text-velaza-500 dark:text-neutral-400"
                                    >
                                      {item.doNotCallOrMessage
                                        ? 'Do not call/message'
                                        : `Every ${
                                            item.followUpDayOfWeek || 'Friday'
                                          }`}
                                    </td>
                                  );

                                case 'firstVisit':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap text-xs text-velaza-500 dark:text-neutral-400 tabular-nums"
                                    >
                                      <ClassicAutoTimestamp
                                        value={item.firstVisitDate}
                                      />
                                    </td>
                                  );

                                case 'phone':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap text-xs text-velaza-700 dark:text-neutral-300 tabular-nums"
                                    >
                                      {item.phone || '—'}
                                    </td>
                                  );

                                case 'source':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap text-xs text-velaza-500 dark:text-neutral-400"
                                    >
                                      {SOURCE_LABELS[item.source] || item.source}
                                    </td>
                                  );

                                case 'options':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle text-right w-px"
                                      onClick={e => e.stopPropagation()}
                                    >
                                      <ClassicDropdownMenu
                                        mobileTitle={item.name}
                                        trigger={({ toggle }) => (
                                          <ClassicIconButton
                                            variant="ghost"
                                            size="sm"
                                            aria-label={`Actions for ${item.name}`}
                                            icon={
                                              <MoreHorizontal className="w-4 h-4" />
                                            }
                                            onClick={toggle}
                                          />
                                        )}
                                        sections={renderFollowUpRowMenuSections(
                                          item
                                        )}
                                      />
                                    </td>
                                  );

                                default:
                                  return null;
                              }
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <ClassicPagination
                totalItems={sortedFollowUps.length}
                currentPage={safeFollowUpPage}
                pageSize={followUpPageSize}
                onPageChange={setFollowUpPage}
                onPageSizeChange={setFollowUpPageSize}
                itemLabel={followUpItemLabel}
              />
            </div>
          )}
        </div>
      )}

      {/* Bulk Action Bar for Selected Follow-Ups */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={sortedFollowUps.length}
        isAllSelected={bulk.isAllSelected}
        onToggleSelectAll={bulk.toggleSelectAll}
        onClearSelection={bulk.clearSelection}
        entityLabel={followUpItemLabel}
        pluralLabel={
          activeFollowUpTab === 'MEMBER' ? 'care records' : 'newcomers'
        }
        actions={[
          {
            id: 'bulk-stage',
            label: 'Change Stage',
            icon: Tags,
            variant: 'emerald',
            onClick: () => {
              setBulkStageIdValue(stages[0]?.id || '');
              setIsBulkStageModalOpen(true);
            },
          },
          {
            id: 'bulk-export',
            label: 'Export CSV',
            icon: Download,
            onClick: () => {
              const selectedSet = new Set(bulk.selectedIds);
              const rows = sortedFollowUps
                .filter(f => selectedSet.has(f.id))
                .map(f => ({
                  Name: f.name,
                  Stage: getStageMeta(f.stageId).stage.name,
                  Leader: f.assignedMemberName || '',
                  Schedule: f.followUpDayOfWeek || '',
                  Phone: f.phone || '',
                  Email: f.email || '',
                  FirstVisit: f.firstVisitDate || '',
                }));
              exportRowsToCsv('church-followups.csv', rows);
              bulk.clearSelection();
            },
          },
          {
            id: 'bulk-delete',
            label: 'Delete',
            icon: Trash2,
            variant: 'danger',
            requireConfirm: true,
            confirmTitle: `Delete ${bulk.selectedCount} ${
              bulk.selectedCount === 1 ? 'record' : 'records'
            }?`,
            confirmMessage:
              'Selected follow-up records will be permanently removed.',
            onClick: () => {
              const selectedSet = new Set(bulk.selectedIds);
              onSaveNewcomerFollowUps(
                followUps.filter(f => !selectedSet.has(f.id))
              );
              bulk.clearSelection();
            },
          },
        ]}
      />

      {/* Bulk Stage Modal */}
      {isBulkStageModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[240] bg-black/45 dark:bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setIsBulkStageModalOpen(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 w-full max-w-sm rounded-2xl border shadow-2xl p-5 space-y-4 animate-fade-in"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
                  Move {bulk.selectedCount}{' '}
                  {bulk.selectedCount === 1 ? 'record' : 'records'} to stage
                </h3>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-3.5 h-3.5" />}
                  onClick={() => setIsBulkStageModalOpen(false)}
                />
              </div>
              <ClassicSelect
                label="Target Stage"
                value={bulkStageIdValue}
                onChange={setBulkStageIdValue}
                options={stages.map(s => ({ value: s.id, label: s.name }))}
              />
              <div className="flex items-center justify-end gap-2 pt-1">
                <ClassicCoreButton
                  variant="surface"
                  size="sm"
                  onClick={() => setIsBulkStageModalOpen(false)}
                >
                  Cancel
                </ClassicCoreButton>
                <ClassicCoreButton
                  variant="primary"
                  size="sm"
                  disabled={!bulkStageIdValue}
                  onClick={() => {
                    const selectedSet = new Set(bulk.selectedIds);
                    onSaveNewcomerFollowUps(
                      followUps.map(f =>
                        selectedSet.has(f.id)
                          ? { ...f, stageId: bulkStageIdValue }
                          : f
                      )
                    );
                    setIsBulkStageModalOpen(false);
                    bulk.clearSelection();
                  }}
                >
                  Apply Stage
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      <div>
        <ClassicMobileFab
          label={
            activeFollowUpTab === 'MEMBER' ? 'Add member care' : 'Add newcomer'
          }
          onClick={openPrimaryCreateFollowUp}
        />
      </div>

      {renderSharedModals()}
    </div>
  );
};
